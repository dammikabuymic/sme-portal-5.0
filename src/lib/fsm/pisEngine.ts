import { Product } from '../../types';
import { FiniteStateMachineEngine } from './FiniteStateMachineEngine';

export const pisEngine = new FiniteStateMachineEngine<Product>('PRODUCT');

pisEngine.registerEvent({
  name: 'submit_review',
  from: ['DRAFT'],
  to: 'UNDER_REVIEW'
});

pisEngine.registerEvent({
  name: 'approve_product',
  from: ['UNDER_REVIEW', 'DRAFT'],
  to: 'ACTIVE_LIVE'
});

pisEngine.registerEvent({
  name: 'deplete_supply',
  from: ['ACTIVE_LIVE'],
  to: 'SUPPLY_DEPLETED',
  onTransition: async (product, ctx, db) => {
    const updatedProduct = { ...product, stock: 0 };
    return { updatedDb: db, entity: updatedProduct };
  }
});

pisEngine.registerEvent({
  name: 'archive_product',
  from: ['ACTIVE_LIVE', 'SUPPLY_DEPLETED', 'UNDER_REVIEW', 'DRAFT'],
  to: 'ARCHIVED'
});

pisEngine.registerEvent({
  name: 'restore_draft',
  from: ['ARCHIVED'],
  to: 'DRAFT'
});
