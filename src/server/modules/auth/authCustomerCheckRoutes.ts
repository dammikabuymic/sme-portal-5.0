import { Hono } from 'hono';
import { adaptHandler, getNeonSql, readDatabase } from '../../kernel';
import { validateCustomerEmail, validateCustomerPhone } from '../../utils/dataValidation';

export function registerAuthCustomerCheckRoutes(router: Hono): void {
  /**
   * Customer Existence Check (Email & Mobile Phone)
   */
  router.post('/customer/check', adaptHandler(async (req, res) => {
    try {
      const { email, phone } = req.body || {};
      const normEmail = email ? String(email).trim().toLowerCase() : '';
      const rawPhone = phone ? String(phone).replace(/[^0-9]/g, '') : '';
      const normPhone = rawPhone.length >= 9 ? rawPhone.slice(-9) : rawPhone;

      if (!normEmail && !normPhone) {
        return res.json({ registered: false });
      }

      const sql = getNeonSql();
      if (sql) {
        if (normEmail) {
          const userMatches = await sql`
            SELECT id, email, name, role FROM users 
            WHERE LOWER(email) = ${normEmail}
            LIMIT 1
          `;
          if (userMatches.length > 0) {
            return res.json({
              registered: true,
              matchedBy: 'email',
              existingName: userMatches[0].name,
              email: userMatches[0].email
            });
          }
        }

        if (normPhone && normPhone.length >= 7) {
          const custPhoneMatches = await sql`
            SELECT id, email, phone, name FROM customers
            WHERE REPLACE(REPLACE(phone, ' ', ''), '-', '') LIKE ${'%' + normPhone}
            LIMIT 1
          `;
          if (custPhoneMatches.length > 0) {
            return res.json({
              registered: true,
              matchedBy: 'phone',
              existingName: custPhoneMatches[0].name,
              email: custPhoneMatches[0].email,
              phone: custPhoneMatches[0].phone
            });
          }
        }
      }

      const db = readDatabase();
      const existingCust = (db.customers || []).find((c: any) => {
        if (normEmail && c.email && c.email.toLowerCase().trim() === normEmail) return true;
        if (normPhone && c.phone) {
          const p = c.phone.replace(/[^0-9]/g, '');
          if (p && (p === rawPhone || (p.length >= 9 && p.slice(-9) === normPhone))) return true;
        }
        return false;
      });

      if (existingCust) {
        const matchedBy = normEmail && existingCust.email?.toLowerCase().trim() === normEmail ? 'email' : 'phone';
        return res.json({
          registered: true,
          matchedBy,
          existingName: existingCust.name,
          email: existingCust.email,
          phone: existingCust.phone
        });
      }

      return res.json({ registered: false });
    } catch (err: any) {
      return res.json({ registered: false, error: err.message });
    }
  }));

  /**
   * Customer Availability Check (Email and/or Phone)
   */
  router.post('/customer/check-availability', adaptHandler(async (req, res) => {
    try {
      const { email, phone, excludeCustomerId } = req.body || {};
      const sql = getNeonSql();
      const db = readDatabase();

      let emailResult: any = undefined;
      let phoneResult: any = undefined;

      if (email !== undefined) {
        const val = validateCustomerEmail(String(email));
        if (!val.isValid) {
          emailResult = {
            available: false,
            valid: false,
            isBogus: val.isBogus || false,
            message: val.error || 'Invalid email format'
          };
        } else {
          const normEmail = val.normalized || String(email).trim().toLowerCase();
          let isTaken = false;

          if (sql) {
            try {
              const uRows = await sql`SELECT id FROM users WHERE LOWER(TRIM(email)) = ${normEmail} LIMIT 1`;
              if (uRows.length > 0 && (!excludeCustomerId || uRows[0].id !== excludeCustomerId)) {
                isTaken = true;
              } else {
                const cRows = await sql`SELECT id FROM customers WHERE LOWER(TRIM(email)) = ${normEmail} LIMIT 1`;
                if (cRows.length > 0 && (!excludeCustomerId || cRows[0].id !== excludeCustomerId)) {
                  isTaken = true;
                }
              }
            } catch (err: any) {
              console.warn('[CheckAvailability] DB check error:', err.message);
            }
          }

          if (!isTaken && db && Array.isArray(db.customers)) {
            const match = db.customers.find((c: any) => 
              (c.email || '').toLowerCase().trim() === normEmail && (!excludeCustomerId || c.id !== excludeCustomerId)
            );
            if (match) isTaken = true;
          }

          emailResult = {
            available: !isTaken,
            valid: true,
            isBogus: false,
            message: isTaken ? 'This email address is already registered.' : 'Email is available.'
          };
        }
      }

      if (phone !== undefined) {
        const val = validateCustomerPhone(String(phone), 'Mobile');
        if (!val.isValid) {
          phoneResult = {
            available: false,
            valid: false,
            isBogus: val.isBogus || false,
            message: val.error || 'Invalid phone format'
          };
        } else {
          const rawDigits = String(phone).replace(/\D/g, '');
          const normPhoneSuffix = rawDigits.length >= 9 ? rawDigits.slice(-9) : rawDigits;
          let isTaken = false;

          if (sql && normPhoneSuffix.length >= 7) {
            try {
              const cRows = await sql`
                SELECT id FROM customers
                WHERE REPLACE(REPLACE(phone, ' ', ''), '-', '') LIKE ${'%' + normPhoneSuffix}
                LIMIT 1
              `;
              if (cRows.length > 0 && (!excludeCustomerId || cRows[0].id !== excludeCustomerId)) {
                isTaken = true;
              }
            } catch (err: any) {
              console.warn('[CheckAvailability] Phone DB check error:', err.message);
            }
          }

          if (!isTaken && db && Array.isArray(db.customers)) {
            const match = db.customers.find((c: any) => {
              if (excludeCustomerId && c.id === excludeCustomerId) return false;
              const p = (c.phone || '').replace(/\D/g, '');
              return p && (p === rawDigits || (p.length >= 9 && p.slice(-9) === normPhoneSuffix));
            });
            if (match) isTaken = true;
          }

          phoneResult = {
            available: !isTaken,
            valid: true,
            isBogus: false,
            message: isTaken ? 'This mobile number is already linked to an account.' : 'Mobile number is available.'
          };
        }
      }

      return res.json({
        success: true,
        email: emailResult,
        phone: phoneResult
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }));
}
