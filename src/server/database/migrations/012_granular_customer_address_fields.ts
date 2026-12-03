import { Migration } from '../migrations';

/**
 * Migration 012: Granular Customer Name & Delivery Address Schema
 * 
 * Separates customer names into First Name and Surname,
 * and breaks down delivery addresses into Home/Apt No, Street/Apt Name,
 * Address Line 1, Address Line 2, and Postal Code.
 */
export const migration012GranularCustomerAddressFields: Migration = {
  version: '012',
  name: 'granular_customer_address_fields',
  up: async (sql: any) => {
    console.log('[Migration 012] Upgrading orders and customers tables with granular name and address columns...');

    // 1. Add granular columns to orders table
    await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS customer_first_name VARCHAR(100);`;
    await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS customer_surname VARCHAR(100);`;
    await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS addr_home_no VARCHAR(100);`;
    await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS addr_street VARCHAR(255);`;
    await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS addr_line1 VARCHAR(255);`;
    await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS addr_line2 VARCHAR(255);`;
    await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS postal_code VARCHAR(50);`;

    // 2. Add granular columns to customers table
    await sql`ALTER TABLE customers ADD COLUMN IF NOT EXISTS first_name VARCHAR(100);`;
    await sql`ALTER TABLE customers ADD COLUMN IF NOT EXISTS surname VARCHAR(100);`;
    await sql`ALTER TABLE customers ADD COLUMN IF NOT EXISTS addr_home_no VARCHAR(100);`;
    await sql`ALTER TABLE customers ADD COLUMN IF NOT EXISTS addr_street VARCHAR(255);`;
    await sql`ALTER TABLE customers ADD COLUMN IF NOT EXISTS addr_line1 VARCHAR(255);`;
    await sql`ALTER TABLE customers ADD COLUMN IF NOT EXISTS addr_line2 VARCHAR(255);`;
    await sql`ALTER TABLE customers ADD COLUMN IF NOT EXISTS postal_code VARCHAR(50);`;

    // 3. Backfill existing orders where customer_first_name is empty
    await sql`
      UPDATE orders
      SET 
        customer_first_name = split_part(customer_name, ' ', 1),
        customer_surname = CASE 
          WHEN position(' ' in customer_name) > 0 THEN substr(customer_name, position(' ' in customer_name) + 1)
          ELSE 'Customer'
        END
      WHERE customer_first_name IS NULL OR customer_first_name = '';
    `;

    // 4. Backfill existing customers where first_name is empty
    await sql`
      UPDATE customers
      SET 
        first_name = split_part(name, ' ', 1),
        surname = CASE 
          WHEN position(' ' in name) > 0 THEN substr(name, position(' ' in name) + 1)
          ELSE 'Customer'
        END
      WHERE first_name IS NULL OR first_name = '';
    `;

    // 5. Index for faster customer search by name & postal code
    await sql`CREATE INDEX IF NOT EXISTS idx_orders_postal_code ON orders(postal_code);`;
    await sql`CREATE INDEX IF NOT EXISTS idx_customers_postal_code ON customers(postal_code);`;

    // 6. Generate authoritative sample customer records with standardized CST-* IDs and resolved tenant_id
    let targetTenantId = 'TNT-DEF-001';
    try {
      const tenantRows = await sql`
        SELECT id FROM tenants
        WHERE id IN ('TNT-DEF-001', 'default-tenant')
        ORDER BY CASE WHEN id = 'TNT-DEF-001' THEN 0 ELSE 1 END
        LIMIT 1;
      `;
      if (tenantRows?.[0]?.id) {
        targetTenantId = String(tenantRows[0].id);
      }
    } catch {
      targetTenantId = 'default-tenant';
    }

    await sql`
      INSERT INTO customers (
        id, tenant_id, name, first_name, surname, email, phone, address, 
        addr_home_no, addr_street, addr_line1, addr_line2, postal_code, wishlist, created_at
      ) VALUES 
      (
        'CST-KIR-0011', ${targetTenantId}, 'Anura Wijesinghe', 'Anura', 'Wijesinghe', 'anura@example.com', '0771234567',
        '128, Kandy Road, Kiribathgoda, 11600', '128', 'Kandy Road', 'Kiribathgoda', 'Gampaha District', '11600',
        '["PRD-SPIC-0001", "PRD-SPIC-0002"]'::jsonb, CURRENT_TIMESTAMP
      ),
      (
        'CST-KLP-0012', ${targetTenantId}, 'Nisha Gunasekara', 'Nisha', 'Gunasekara', 'nisha@example.com', '0719876543',
        '45/2, Alfred House Gardens, Colombo 03, 00300', '45/2', 'Alfred House Gardens', 'Kollupitiya', 'Colombo 03', '00300',
        '["PRD-TEAS-0003", "PRD-COCO-0004"]'::jsonb, CURRENT_TIMESTAMP
      ),
      (
        'CST-HKD-0013', ${targetTenantId}, 'Pathum Jayasekara', 'Pathum', 'Jayasekara', 'pathum@example.com', '0754433221',
        '88, Galle Road, Hikkaduwa, 80240', '88', 'Galle Road', 'Hikkaduwa Town', 'Southern Province', '80240',
        '["PRD-SPIC-0002"]'::jsonb, CURRENT_TIMESTAMP
      ),
      (
        'CST-WTL-0014', ${targetTenantId}, 'Dilani Perera', 'Dilani', 'Perera', 'dilani@example.com', '0721122334',
        '312/A, Negombo Road, Wattala, 11300', '312/A', 'Negombo Road', 'Wattala', 'Western Province', '11300',
        '["PRD-SPIC-0001", "PRD-COCO-0004"]'::jsonb, CURRENT_TIMESTAMP
      ),
      (
        'CST-KND-0015', ${targetTenantId}, 'Kasun Wickramasinghe', 'Kasun', 'Wickramasinghe', 'kasun@example.com', '0768899001',
        '74, Peradeniya Road, Kandy, 20000', '74', 'Peradeniya Road', 'Kandy City', 'Central Province', '20000',
        '["PRD-TEAS-0003", "PRD-SPIC-0001"]'::jsonb, CURRENT_TIMESTAMP
      )
      ON CONFLICT (id) DO UPDATE SET
        first_name = EXCLUDED.first_name,
        surname = EXCLUDED.surname,
        name = EXCLUDED.name,
        email = EXCLUDED.email,
        phone = EXCLUDED.phone,
        addr_home_no = EXCLUDED.addr_home_no,
        addr_street = EXCLUDED.addr_street,
        addr_line1 = EXCLUDED.addr_line1,
        postal_code = EXCLUDED.postal_code;
    `;

    console.log('[Migration 012] Granular customer name & address columns and sample users verified successfully.');
  }
};
