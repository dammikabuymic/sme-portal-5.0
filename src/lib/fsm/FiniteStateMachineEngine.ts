import { StoreDatabase, Order, Product, Coupon, AuditLog } from '../../types';
import { generateAuditLogId } from '../../utils/idGenerator';

export interface FsmEntity {
  id: string;
  currentState: string;
}

export interface ExecutionContext {
  userId: string;
  userRole: string;
  ipAddress: string;
  reason?: string;
}

export interface FsmEvent<T> {
  name: string;
  from: string[];
  to: string;
  guard?: (entity: T, ctx: ExecutionContext, db: StoreDatabase) => Promise<boolean> | boolean;
  onTransition?: (entity: T, ctx: ExecutionContext, db: StoreDatabase) => Promise<{ updatedDb: StoreDatabase; entity: T }>;
}

/**
 * Enterprise Decoupled Finite State Machine (FSM) Engine
 * Designed to govern core workflows for Order Management, Product Management, and Promotion Management.
 * Enforces atomic state changes, strict boundary validations, and audit trailing.
 */
export class FiniteStateMachineEngine<T extends { id: string }> {
  private events: Map<string, FsmEvent<T>> = new Map();

  constructor(private entityType: 'ORDER' | 'PRODUCT' | 'PROMOTION') {}

  /**
   * Register a valid event transition into the engine boundary mapping.
   */
  public registerEvent(event: FsmEvent<T>): void {
    this.events.set(event.name, event);
  }

  /**
   * Evaluates if a transition is valid and executes guards and side effects.
   */
  public async transition(
    entityId: string,
    eventName: string,
    currentState: string,
    db: StoreDatabase,
    ctx: ExecutionContext
  ): Promise<{ updatedDb: StoreDatabase; updatedEntity: T; auditEntry: any }> {
    const event = this.events.get(eventName);
    if (!event) {
      throw new Error(`Transition event "${eventName}" is not defined within the ${this.entityType} state machine.`);
    }

    // 1. Structural State Validation
    if (!event.from.includes(currentState)) {
      const errorPayload = {
        error: "STATE_TRANSITION_DENIED",
        entityId,
        currentStatus: currentState,
        attemptedStatus: event.to,
        failureReason: `Invalid Transition: Entity "${entityId}" is currently in state "${currentState}". Event "${eventName}" only allows source states: [${event.from.join(', ')}].`
      };
      throw new Error(JSON.stringify(errorPayload));
    }

    // Find the entity in the db
    let entity: any;
    if (this.entityType === 'ORDER') {
      entity = db.orders?.find(o => o.id === entityId);
    } else if (this.entityType === 'PRODUCT') {
      entity = db.products?.find(p => p.id === entityId);
    } else if (this.entityType === 'PROMOTION') {
      entity = db.coupons?.find(c => c.id === entityId);
    }

    if (!entity) {
      throw new Error(`Target entity [${this.entityType}] with ID "${entityId}" could not be found.`);
    }

    // 2. Guard Invariant Evaluation
    if (event.guard) {
      const passesGuard = await event.guard(entity, ctx, db);
      if (!passesGuard) {
        const errorPayload = {
          error: "STATE_TRANSITION_DENIED",
          entityId,
          currentStatus: currentState,
          attemptedStatus: event.to,
          failureReason: `GUARD_VIOLATION: Boundary condition check failed for event "${eventName}".`
        };
        throw new Error(JSON.stringify(errorPayload));
      }
    }

    const stateFrom = currentState;
    const stateTo = event.to;

    // Create a copy of the entity with updated state
    const mutatedEntity = { ...entity, currentState: stateTo };
    
    // Maintain backwards compatibility with the existing db fields
    if (this.entityType === 'ORDER') {
      if (stateTo === 'CANCELLED' || stateTo === 'RETURNED' || stateTo === 'REJECTED') {
        mutatedEntity.status = 'cancelled';
        mutatedEntity.fulfillment_status = 'cancelled';
      } else if (stateTo === 'PROCESSING') {
        mutatedEntity.status = 'processing';
        mutatedEntity.fulfillment_status = 'processing';
      } else if (stateTo === 'ON_DELIVERY') {
        mutatedEntity.status = 'shipped';
        mutatedEntity.fulfillment_status = 'on_delivery';
      } else if (stateTo === 'DELIVERED') {
        mutatedEntity.status = 'delivered';
        mutatedEntity.fulfillment_status = 'delivered';
      } else if (stateTo === 'HELD' || stateTo === 'SUSPENDED') {
        mutatedEntity.status = 'pending';
        mutatedEntity.fulfillment_status = 'hold';
      } else if (stateTo === 'APPROVED_COD') {
        mutatedEntity.status = 'processing';
        mutatedEntity.fulfillment_status = 'cod';
      } else if (stateTo === 'PAYMENT_VERIFIED') {
        mutatedEntity.status = 'processing';
        mutatedEntity.fulfillment_status = 'payment_verified';
      } else if (stateTo === 'NEW_ORDER') {
        mutatedEntity.status = 'pending';
        mutatedEntity.fulfillment_status = 'pending_acceptance';
      }
    } else if (this.entityType === 'PRODUCT') {
      if (stateTo === 'SUPPLY_DEPLETED') {
        mutatedEntity.stock = 0;
      }
    } else if (this.entityType === 'PROMOTION') {
      if (stateTo === 'CAMPAIGN_EXPIRED' || stateTo === 'LIMIT_EXHAUSTED') {
        mutatedEntity.isActive = false;
      } else if (stateTo === 'CAMPAIGN_LIVE') {
        mutatedEntity.isActive = true;
      }
    }

    // 3. Side-Effect Execution
    let updatedDb = { ...db };
    let postTransitionEntity = mutatedEntity;

    if (event.onTransition) {
      const effectResult = await event.onTransition(mutatedEntity, ctx, updatedDb);
      updatedDb = effectResult.updatedDb;
      postTransitionEntity = effectResult.entity;
    }

    // Update the entity in the database lists
    if (this.entityType === 'ORDER') {
      updatedDb.orders = (updatedDb.orders || []).map(o => o.id === entityId ? (postTransitionEntity as Order) : o);
    } else if (this.entityType === 'PRODUCT') {
      updatedDb.products = (updatedDb.products || []).map(p => p.id === entityId ? (postTransitionEntity as Product) : p);
    } else if (this.entityType === 'PROMOTION') {
      updatedDb.coupons = (updatedDb.coupons || []).map(c => c.id === entityId ? (postTransitionEntity as Coupon) : c);
    }

    // 4. Record Immutable Audit Log Entry
    const auditLogId = generateAuditLogId();
    const systemSnapshot = {
      entityId,
      entityType: this.entityType,
      stateFrom,
      stateTo,
      timestamp: new Date().toISOString(),
      entitySnapshot: postTransitionEntity
    };

    const detailsText = `[FSM Transition] Moved ${this.entityType} (${entityId}) from "${stateFrom}" to "${stateTo}" successfully. Executed by: ${ctx.userId} (${ctx.userRole}). IP: ${ctx.ipAddress}. Reason: ${ctx.reason || 'None provided'}. Snapshot captured.`;

    const auditEntry: AuditLog = {
      id: auditLogId,
      user: ctx.userId,
      action: `${this.entityType}_STATE_TRANSITION`,
      details: detailsText,
      timestamp: new Date().toISOString()
    };

    (auditEntry as any).fsmMeta = {
      entity_type: this.entityType,
      entity_id: entityId,
      state_from: stateFrom,
      state_to: stateTo,
      executed_by_user_id: ctx.userId,
      user_role: ctx.userRole,
      ip_address: ctx.ipAddress,
      change_reason: ctx.reason,
      system_snapshot: systemSnapshot
    };

    if (!updatedDb.auditLogs) {
      updatedDb.auditLogs = [];
    }
    updatedDb.auditLogs.unshift(auditEntry);

    return {
      updatedDb,
      updatedEntity: postTransitionEntity,
      auditEntry
    };
  }
}
