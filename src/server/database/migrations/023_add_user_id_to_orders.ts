import { Migration } from '../migrations';

export const migration023AddUserIdToOrders: Migration = {
  version: '023',
  name: 'add_user_id_to_orders',
  up: async (sql: any) => {
    await sql`
      ALTER TABLE orders
      ADD COLUMN IF NOT EXISTS user_id VARCHAR(64);
    `;
    await sql`CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id)`;
  }
};
