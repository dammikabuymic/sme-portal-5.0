import { getNeonSql, isUseNeon, readDatabase, writeDatabase } from '../../kernel';
import { AuthResponse } from './iamTypes';
import { hashPassword } from './iamCrypto';
import { validatePasswordPolicy, getPasswordExpiryDays } from './iamPolicy';
import { memoryUsers } from './iamMemoryStore';
import { isProductionEnvironment } from '../../core/environment';
import { authenticateUser } from './iamAuthOps';
import { generateUserId } from '../../../utils/idGenerator';

/**
 * Registers a customer account with PostgreSQL database persistence and PBKDF2 hashing.
 */
export async function registerCustomer(data: {
  email: string;
  password: string;
  name?: string;
  firstName?: string;
  surname?: string;
  phone?: string;
  whatsappNumber?: string;
  address?: string;
  tenantId?: string;
}): Promise<AuthResponse> {
  const { 
    email, 
    password, 
    firstName = '', 
    surname = '', 
    phone, 
    whatsappNumber, 
    address, 
    tenantId = 'default-tenant' 
  } = data;

  const finalFirstName = (firstName || (data.name ? data.name.split(' ')[0] : '')).trim();
  const finalSurname = (surname || (data.name && data.name.includes(' ') ? data.name.split(' ').slice(1).join(' ') : '')).trim();
  const finalName = data.name || [finalFirstName, finalSurname].filter(Boolean).join(' ') || 'Customer';

  if (!email || !password || (!finalName && !finalFirstName)) {
    return { success: false, error: 'Name (First Name and Surname), email, and password are required.' };
  }

  const policy = validatePasswordPolicy(password, undefined, { email, name: finalName });
  if (!policy.valid) {
    return { success: false, error: policy.error };
  }

  const normEmail = email.toLowerCase().trim();
  const sql = getNeonSql();
  const isProd = isProductionEnvironment();

  if (sql && isUseNeon()) {
    try {
      const existing = await sql`
        SELECT id FROM users WHERE LOWER(TRIM(email)) = ${normEmail} LIMIT 1;
      `;
      if (existing && existing.length > 0) {
        return { success: false, error: 'An account with this email address already exists.' };
      }

      const userId = generateUserId();
      const passwordHash = await hashPassword(password);
      const expiryDays = await getPasswordExpiryDays();
      const expiresAt = expiryDays > 0 ? new Date(Date.now() + expiryDays * 86400 * 1000) : null;

      await sql`
        INSERT INTO users (id, tenant_id, email, name, role, password_hash, must_change_password, password_expires_at, is_active)
        VALUES (${userId}, ${tenantId}, ${normEmail}, ${finalName}, 'Customer', ${passwordHash}, FALSE, ${expiresAt}, TRUE);
      `;

      await sql`
        INSERT INTO customers (id, tenant_id, name, first_name, surname, email, phone, address, wishlist, created_at)
        VALUES (${userId}, ${tenantId}, ${finalName}, ${finalFirstName}, ${finalSurname}, ${normEmail}, ${phone || ''}, ${address || ''}, '[]'::jsonb, CURRENT_TIMESTAMP)
        ON CONFLICT (id) DO UPDATE SET
          name = EXCLUDED.name,
          first_name = EXCLUDED.first_name,
          surname = EXCLUDED.surname,
          email = EXCLUDED.email,
          phone = EXCLUDED.phone;
      `;

      return authenticateUser(normEmail, password);
    } catch (err: any) {
      if (isProd) {
        throw new Error('FAIL_CLOSED: Authoritative PostgreSQL database write failed during customer registration: ' + err.message);
      }
      return { success: false, error: 'Customer registration failed: ' + err.message };
    }
  } else if (!isProd && !isUseNeon()) {
    const userId = generateUserId();
    const passwordHash = await hashPassword(password);
    memoryUsers.set(normEmail, {
      id: userId,
      tenant_id: tenantId,
      email: normEmail,
      name: finalName,
      role: 'Customer',
      password_hash: passwordHash,
      must_change_password: false,
      password_changed_at: new Date(),
      password_expires_at: null,
      is_active: true
    });

    try {
      const curDb = readDatabase();
      if (curDb) {
        if (!Array.isArray(curDb.customers)) curDb.customers = [];
        const existingIdx = curDb.customers.findIndex((c: any) => c.email && c.email.toLowerCase() === normEmail);
        const custPayload = {
          id: userId,
          name: finalName,
          firstName: finalFirstName,
          surname: finalSurname,
          email: normEmail,
          phone: phone || '',
          address: address || '',
          wishlist: [],
          createdAt: new Date().toISOString()
        };
        if (existingIdx >= 0) {
          curDb.customers[existingIdx] = { ...curDb.customers[existingIdx], ...custPayload };
        } else {
          curDb.customers.unshift(custPayload);
        }
        await writeDatabase(curDb);
      }
    } catch (err: any) {
      console.warn('[IAMAuthOps] Local customers db write error:', err.message);
    }

    return authenticateUser(normEmail, password);
  } else {
    throw new Error('FAIL_CLOSED: Authoritative Neon PostgreSQL database connection is required for customer registration in production.');
  }
}
