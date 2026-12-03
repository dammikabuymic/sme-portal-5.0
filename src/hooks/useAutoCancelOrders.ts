import { useEffect } from 'react';
import { StoreDatabase, Order } from '../types';
import { adjustInventoryStock } from '../utils/inventory';

export const useAutoCancelOrders = (
  db: StoreDatabase,
  onSaveDb: (newDb: StoreDatabase) => void,
  triggerStatus: (text: string, type: 'success' | 'error') => void
) => {
  useEffect(() => {
    const nowTime = new Date().getTime();
    const TIMEOUT_LIMIT = 48 * 60 * 60 * 1000;
    
    const bankTransferOrders = (db.orders || []).filter(o => 
      o.paymentMethod === 'bank_transfer' && 
      (o.payment_status || 'pending') !== 'verified' &&
      o.fulfillment_status !== 'cancelled' &&
      o.fulfillment_status !== 'delivered' &&
      o.createdAt
    );

    let dbChanged = false;
    let updatedProducts = [...(db.products || [])];
    let updatedOrders = [...(db.orders || [])];

    bankTransferOrders.forEach(o => {
      const orderTime = new Date(o.createdAt).getTime();
      if (nowTime - orderTime > TIMEOUT_LIMIT) {
        dbChanged = true;
        const wasInactive = o.fulfillment_status === 'hold' || o.fulfillment_status === 'amendment_pending';
        if (!wasInactive) updatedProducts = adjustInventoryStock(updatedProducts, o.items, 1);

        const historyEntry = {
          status: 'cancelled' as const,
          fulfillment_status: 'cancelled' as const,
          timestamp: new Date().toISOString(),
          note: 'Automatically cancelled due to 48-hour bank transfer payment verification timeout. Stock returned to inventory.'
        };
        updatedOrders = updatedOrders.map(ord => 
          ord.id === o.id ? { ...ord, status: 'cancelled', fulfillment_status: 'cancelled', statusHistory: [...(ord.statusHistory || []), historyEntry] } as Order : ord
        );
      }
    });

    if (dbChanged) {
      onSaveDb({ ...db, products: updatedProducts, orders: updatedOrders });
      triggerStatus('Outstanding unverified bank transfer orders were automatically cancelled.', 'success');
    }
  }, [db, onSaveDb, triggerStatus]);
};
