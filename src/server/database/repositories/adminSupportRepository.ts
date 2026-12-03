import { getCachedDb, readDatabase, writeDatabase, isUseNeon, getNeonSql } from '../../kernel';
import { isProductionEnvironment } from '../../core/environment';
import { ensureSupportAndInquiriesSchema } from '../migrations';
import { AdminSupportTicket, SupportThreadMessage } from '../../../types';
import { generateSupportTicketId, generateRawUuid, resolveCanonicalTenantId } from '../../../utils/idGenerator';

function parseThreadMessages(raw: any, fallbackTicket?: {
  id: string;
  adminName: string;
  adminEmail: string;
  message: string;
  createdAt: string;
  replyMessage?: string;
  lastRepliedAt?: string;
  lastRepliedBy?: string;
}): SupportThreadMessage[] {
  let list: SupportThreadMessage[] = [];
  if (Array.isArray(raw)) {
    list = raw;
  } else if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) list = parsed;
    } catch {}
  }

  if (list.length === 0 && fallbackTicket?.message) {
    list.push({
      id: `MSG-${generateRawUuid().slice(0, 8).toUpperCase()}`,
      senderRole: 'MerchantAdmin',
      senderName: fallbackTicket.adminName || 'Store Admin',
      senderEmail: fallbackTicket.adminEmail,
      message: fallbackTicket.message,
      createdAt: fallbackTicket.createdAt || new Date().toISOString()
    });
    if (fallbackTicket.replyMessage) {
      list.push({
        id: `MSG-${generateRawUuid().slice(0, 8).toUpperCase()}`,
        senderRole: 'SuperAdmin',
        senderName: fallbackTicket.lastRepliedBy || 'Platform Support',
        message: fallbackTicket.replyMessage,
        createdAt: fallbackTicket.lastRepliedAt || fallbackTicket.createdAt || new Date().toISOString()
      });
    }
  }
  return list;
}

function mapRowToTicket(row: any): AdminSupportTicket {
  const createdAt = row.created_at
    ? new Date(row.created_at).toISOString()
    : (row.createdAt || new Date().toISOString());
  const updatedAt = row.updated_at
    ? new Date(row.updated_at).toISOString()
    : (row.updatedAt || createdAt);
  const lastRepliedAt = row.last_replied_at
    ? new Date(row.last_replied_at).toISOString()
    : row.lastRepliedAt;
  const resolvedAt = row.resolved_at
    ? new Date(row.resolved_at).toISOString()
    : row.resolvedAt;

  const adminName = row.admin_name || row.adminName || 'Store Admin';
  const adminEmail = row.admin_email || row.adminEmail || '';
  const message = row.message || '';
  const replyMessage = row.reply_message ?? row.replyMessage ?? undefined;
  const lastRepliedBy = row.last_replied_by ?? row.lastRepliedBy ?? undefined;

  return {
    id: row.id,
    ticketNumber: row.ticket_number || row.ticketNumber || row.id,
    tenantId: resolveCanonicalTenantId(row.tenant_id || row.tenantId),
    tenantName: row.tenant_name || row.tenantName || undefined,
    adminUserId: row.admin_user_id || row.adminUserId || undefined,
    adminName,
    adminEmail,
    requestType: row.request_type || row.requestType || 'support',
    category: row.category || 'technical',
    priority: row.priority || 'normal',
    status: row.status || 'open',
    subject: row.subject || 'Platform Support Request',
    message,
    internalNotes: row.internal_notes ?? row.internalNotes ?? undefined,
    replyMessage: replyMessage || undefined,
    messages: parseThreadMessages(row.thread_messages ?? row.messages, {
      id: row.id,
      adminName,
      adminEmail,
      message,
      createdAt,
      replyMessage: replyMessage || undefined,
      lastRepliedAt,
      lastRepliedBy
    }),
    lastRepliedAt,
    lastRepliedBy,
    resolvedAt,
    createdAt,
    updatedAt
  };
}

function isMissingRelationOrColumnError(err: any): boolean {
  const code = String(err?.code || '');
  const msg = String(err?.message || '').toLowerCase();
  return code === '42P01' || code === '42703' || msg.includes('does not exist') || msg.includes('no such table');
}

function assertDbAvailableInProd(): { useNeon: boolean; neonSql: any } {
  const isProd = isProductionEnvironment();
  const useNeon = isUseNeon();
  const neonSql = getNeonSql();
  if (isProd && (!useNeon || !neonSql)) {
    const err: any = new Error('Authoritative database connection is unavailable in production.');
    err.statusCode = 503;
    err.code = 'DATABASE_UNAVAILABLE';
    throw err;
  }
  return { useNeon, neonSql };
}

export class AdminSupportRepository {
  static sanitizeForMerchant(ticket: AdminSupportTicket): AdminSupportTicket {
    const { internalNotes: _redacted, ...safe } = ticket;
    return safe;
  }

  static async listTickets(filters: {
    tenantId?: string;
    status?: string;
    priority?: string;
    category?: string;
    search?: string;
  } = {}): Promise<AdminSupportTicket[]> {
    const { useNeon, neonSql } = assertDbAvailableInProd();
    const isProd = isProductionEnvironment();
    const canonicalTenantFilter = filters.tenantId && filters.tenantId !== 'all'
      ? resolveCanonicalTenantId(filters.tenantId)
      : undefined;

    let tickets: AdminSupportTicket[] = [];

    if (useNeon && neonSql) {
      const runQuery = async () => {
        if (canonicalTenantFilter) {
          return await neonSql`
            SELECT * FROM admin_support_tickets
            WHERE tenant_id = ${canonicalTenantFilter}
            ORDER BY created_at DESC
            LIMIT 300
          `;
        }
        return await neonSql`
          SELECT * FROM admin_support_tickets
          ORDER BY created_at DESC
          LIMIT 300
        `;
      };

      try {
        const rows = await runQuery();
        tickets = (Array.isArray(rows) ? rows : []).map(mapRowToTicket);
      } catch (err: any) {
        if (isMissingRelationOrColumnError(err)) {
          await ensureSupportAndInquiriesSchema(neonSql);
          const rows = await runQuery().catch(() => []);
          tickets = (Array.isArray(rows) ? rows : []).map(mapRowToTicket);
        } else if (isProd) {
          const readErr: any = new Error(`Failed to query durable admin_support_tickets table: ${err.message}`);
          readErr.statusCode = 500;
          readErr.code = 'DURABLE_READ_FAILED';
          throw readErr;
        }
      }
    }

    if (tickets.length === 0 && !isProd) {
      const db = getCachedDb() || readDatabase();
      const mem: AdminSupportTicket[] = Array.isArray(db.adminSupportTickets) ? db.adminSupportTickets : [];
      tickets = mem
        .map(mapRowToTicket)
        .filter((t: AdminSupportTicket) => !canonicalTenantFilter || resolveCanonicalTenantId(t.tenantId) === canonicalTenantFilter);
    }

    if (filters.status && filters.status !== 'all') {
      tickets = tickets.filter((t) => t.status === filters.status);
    }
    if (filters.priority && filters.priority !== 'all') {
      tickets = tickets.filter((t) => t.priority === filters.priority);
    }
    if (filters.category && filters.category !== 'all') {
      tickets = tickets.filter((t) => t.category === filters.category);
    }
    if (filters.search && filters.search.trim()) {
      const q = filters.search.toLowerCase().trim();
      tickets = tickets.filter((t) =>
        (t.id && t.id.toLowerCase().includes(q)) ||
        (t.ticketNumber && t.ticketNumber.toLowerCase().includes(q)) ||
        (t.subject && t.subject.toLowerCase().includes(q)) ||
        (t.message && t.message.toLowerCase().includes(q)) ||
        (t.adminName && t.adminName.toLowerCase().includes(q)) ||
        (t.adminEmail && t.adminEmail.toLowerCase().includes(q)) ||
        (t.tenantName && t.tenantName.toLowerCase().includes(q)) ||
        (t.tenantId && t.tenantId.toLowerCase().includes(q))
      );
    }

    return tickets.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  static async getTicketById(id: string): Promise<AdminSupportTicket | null> {
    const { useNeon, neonSql } = assertDbAvailableInProd();
    const isProd = isProductionEnvironment();

    if (useNeon && neonSql) {
      try {
        const rows = await neonSql`SELECT * FROM admin_support_tickets WHERE id = ${id} LIMIT 1`;
        if (Array.isArray(rows) && rows.length > 0) {
          return mapRowToTicket(rows[0]);
        }
      } catch (err: any) {
        if (isMissingRelationOrColumnError(err)) {
          await ensureSupportAndInquiriesSchema(neonSql);
          const rows = await neonSql`SELECT * FROM admin_support_tickets WHERE id = ${id} LIMIT 1`.catch(() => []);
          if (Array.isArray(rows) && rows.length > 0) {
            return mapRowToTicket(rows[0]);
          }
        } else if (isProd) {
          const readErr: any = new Error(`Failed to fetch durable support ticket: ${err.message}`);
          readErr.statusCode = 500;
          readErr.code = 'DURABLE_READ_FAILED';
          throw readErr;
        }
      }
    }

    if (!isProd) {
      const db = getCachedDb() || readDatabase();
      const mem = Array.isArray(db.adminSupportTickets) ? db.adminSupportTickets : [];
      const found = mem.find((t: any) => t.id === id);
      if (found) return mapRowToTicket(found);
    }

    return null;
  }

  static async createTicket(input: {
    tenantId: string;
    tenantName?: string;
    adminUserId?: string;
    adminName: string;
    adminEmail: string;
    requestType?: 'inquiry' | 'support' | string;
    category: string;
    priority: string;
    subject: string;
    message: string;
  }): Promise<AdminSupportTicket> {
    const { useNeon, neonSql } = assertDbAvailableInProd();
    const now = new Date().toISOString();
    const id = generateSupportTicketId();
    const canonicalTenantId = resolveCanonicalTenantId(input.tenantId);

    const initialMessage: SupportThreadMessage = {
      id: `MSG-${generateRawUuid().slice(0, 8).toUpperCase()}`,
      senderRole: 'MerchantAdmin',
      senderName: input.adminName,
      senderEmail: input.adminEmail,
      message: input.message,
      createdAt: now
    };

    const ticket: AdminSupportTicket = {
      id,
      ticketNumber: id,
      tenantId: canonicalTenantId,
      tenantName: input.tenantName || canonicalTenantId,
      adminUserId: input.adminUserId,
      adminName: input.adminName,
      adminEmail: input.adminEmail,
      requestType: input.requestType || 'support',
      category: input.category || 'technical',
      priority: input.priority || 'normal',
      status: 'open',
      subject: input.subject,
      message: input.message,
      messages: [initialMessage],
      createdAt: now,
      updatedAt: now
    };

    if (useNeon && neonSql) {
      const threadJson = JSON.stringify(ticket.messages);
      const runInsert = async () => {
        await neonSql`
          INSERT INTO admin_support_tickets (
            id, ticket_number, tenant_id, tenant_name, admin_user_id, admin_name, admin_email,
            request_type, category, priority, status, subject, message, thread_messages, created_at, updated_at
          ) VALUES (
            ${ticket.id}, ${ticket.ticketNumber}, ${ticket.tenantId}, ${ticket.tenantName || null},
            ${ticket.adminUserId || null}, ${ticket.adminName}, ${ticket.adminEmail},
            ${ticket.requestType}, ${ticket.category}, ${ticket.priority}, ${ticket.status},
            ${ticket.subject}, ${ticket.message}, ${threadJson}::jsonb, ${ticket.createdAt}, ${ticket.updatedAt}
          )
        `;
      };
      try {
        await runInsert();
      } catch (err: any) {
        if (isMissingRelationOrColumnError(err)) {
          await ensureSupportAndInquiriesSchema(neonSql);
          await runInsert();
        } else {
          const persistErr: any = new Error(`Durable database persistence failed: ${err.message}`);
          persistErr.statusCode = 500;
          persistErr.code = 'DURABLE_PERSISTENCE_FAILED';
          throw persistErr;
        }
      }
    }

    const db = getCachedDb() || readDatabase();
    if (!Array.isArray(db.adminSupportTickets)) db.adminSupportTickets = [];
    db.adminSupportTickets.unshift(ticket);
    await writeDatabase(db);

    return ticket;
  }

  static async saveUpdatedTicket(ticket: AdminSupportTicket): Promise<AdminSupportTicket> {
    const { useNeon, neonSql } = assertDbAvailableInProd();
    const updatedAt = ticket.updatedAt || new Date().toISOString();
    const threadJson = JSON.stringify(ticket.messages || []);

    if (useNeon && neonSql) {
      const runUpdate = async () => {
        await neonSql`
          UPDATE admin_support_tickets
          SET status = ${ticket.status},
              priority = ${ticket.priority},
              category = ${ticket.category},
              internal_notes = ${ticket.internalNotes || null},
              reply_message = ${ticket.replyMessage || null},
              thread_messages = ${threadJson}::jsonb,
              last_replied_at = ${ticket.lastRepliedAt || null},
              last_replied_by = ${ticket.lastRepliedBy || null},
              resolved_at = ${ticket.resolvedAt || null},
              updated_at = ${updatedAt}
          WHERE id = ${ticket.id}
        `;
      };
      try {
        await runUpdate();
      } catch (err: any) {
        if (isMissingRelationOrColumnError(err)) {
          await ensureSupportAndInquiriesSchema(neonSql);
          await runUpdate();
        } else {
          const updErr: any = new Error(`Failed to update durable support ticket: ${err.message}`);
          updErr.statusCode = 500;
          updErr.code = 'DURABLE_UPDATE_FAILED';
          throw updErr;
        }
      }
    }

    const db = getCachedDb() || readDatabase();
    if (!Array.isArray(db.adminSupportTickets)) db.adminSupportTickets = [];
    const idx = db.adminSupportTickets.findIndex((t: any) => t.id === ticket.id);
    if (idx !== -1) {
      db.adminSupportTickets[idx] = ticket;
    } else {
      db.adminSupportTickets.unshift(ticket);
    }
    await writeDatabase(db);

    return ticket;
  }
}
