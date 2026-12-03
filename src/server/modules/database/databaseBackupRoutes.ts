import { Hono } from 'hono';
import { 
  adaptHandler, 
  readDatabase, 
  writeDatabase, 
  isUseNeon, 
  getNeonSql, 
  setCachedDb, 
  setMemoryCachedDb, 
  validateAndCleanDatabase, 
  writeDatabaseFile 
} from '../../kernel';
import { EdgeAuthService } from '../../../services/authService';
import { isProductionEnvironment } from '../../core/environment';
import { seedNeonRelationalTables } from './seedNeonRelational';
import { generateBackupId } from '../../../utils/idGenerator';

export function registerDatabaseBackupRoutes(router: Hono): void {
  /**
   * Super Admin: Generate Database Backup Snapshot
   */
  router.post('/db/backup', EdgeAuthService.middleware('SuperAdmin'), adaptHandler(async (req, res) => {
    try {
      const db = readDatabase();
      const neonSql = getNeonSql();
      let relationalMetadata = { isNeon: isUseNeon(), tableCounts: {} as Record<string, number> };

      if (isUseNeon() && neonSql) {
        try {
          const userCount = await neonSql`SELECT COUNT(*) FROM users;`;
          const productCount = await neonSql`SELECT COUNT(*) FROM products;`;
          const orderCount = await neonSql`SELECT COUNT(*) FROM orders;`;
          relationalMetadata.tableCounts = {
            users: Number(userCount[0]?.count || 0),
            products: Number(productCount[0]?.count || 0),
            orders: Number(orderCount[0]?.count || 0)
          };
        } catch (e: any) {
          console.warn('[Backup] Relational count warning:', e.message);
        }
      }

      const backupTimestamp = new Date().toISOString();
      const backupId = generateBackupId();
      const snapshot = {
        backupId,
        createdAt: backupTimestamp,
        version: '2.4.0',
        relationalMetadata,
        data: db
      };

      try {
        if (typeof process !== 'undefined' && process.release?.name === 'node') {
          const fs = await import('node:fs');
          const path = await import('node:path');
          const backupDir = path.join(process.cwd(), 'data', 'backups');
          if (!fs.existsSync(backupDir)) {
            fs.mkdirSync(backupDir, { recursive: true });
          }
          fs.writeFileSync(path.join(backupDir, `${backupId}.json`), JSON.stringify(snapshot, null, 2), 'utf-8');
        }
      } catch (fErr) {}

      return res.json({
        success: true,
        backupId,
        timestamp: backupTimestamp,
        stats: {
          categories: db.categories?.length || 0,
          products: db.products?.length || 0,
          orders: db.orders?.length || 0,
          customers: db.customers?.length || 0,
          staff: db.staff?.length || 0
        },
        snapshot
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: 'Failed to create backup: ' + err.message });
    }
  }));

  /**
   * Super Admin: List Available Backups
   */
  router.get('/db/backups', EdgeAuthService.middleware('SuperAdmin'), adaptHandler(async (req, res) => {
    try {
      const backups: any[] = [];

      if (typeof process !== 'undefined' && process.release?.name === 'node') {
        const fs = await import('node:fs');
        const path = await import('node:path');
        const backupDir = path.join(process.cwd(), 'data', 'backups');

        if (fs.existsSync(backupDir)) {
          const files = fs.readdirSync(backupDir).filter(f => f.endsWith('.json'));
          for (const file of files) {
            try {
              const stats = fs.statSync(path.join(backupDir, file));
              backups.push({
                fileName: file,
                id: file.replace('.json', ''),
                sizeBytes: stats.size,
                createdAt: stats.mtime.toISOString()
              });
            } catch (e) {}
          }
        }
      }

      return res.json({
        success: true,
        backups: backups.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: 'Failed to list backups: ' + err.message });
    }
  }));

  /**
   * Super Admin: Restore Database from Snapshot
   */
  router.post('/db/restore', EdgeAuthService.middleware('SuperAdmin'), adaptHandler(async (req, res) => {
    try {
      const { backupData, backupId } = req.body || {};
      let snapshotToRestore = backupData;

      if (!snapshotToRestore && backupId && typeof process !== 'undefined' && process.release?.name === 'node') {
        const fs = await import('node:fs');
        const path = await import('node:path');
        const backupPath = path.join(process.cwd(), 'data', 'backups', `${backupId}.json`);
        if (fs.existsSync(backupPath)) {
          snapshotToRestore = JSON.parse(fs.readFileSync(backupPath, 'utf-8'));
        }
      }

      if (!snapshotToRestore || !snapshotToRestore.data) {
        return res.status(400).json({ success: false, error: 'Invalid backup snapshot payload.' });
      }

      if (isProductionEnvironment() || process.env.NODE_ENV === 'production' || process.env.APP_ENV === 'production') {
        const confirmFlag = req.headers['x-confirm-production-restore'];
        if (confirmFlag !== 'RESTORE_DISPOSABLE_VERIFIED') {
          return res.status(403).json({
            success: false,
            error: 'PRODUCTION_RESTORE_BLOCKED',
            message: 'Direct restore to active production database is blocked to safeguard live data. Restores must be executed and verified against a separate disposable database instance, and require header X-Confirm-Production-Restore: RESTORE_DISPOSABLE_VERIFIED.'
          });
        }
      }

      const restoredDb = validateAndCleanDatabase(snapshotToRestore.data);
      const neonSql = getNeonSql();
      if (isUseNeon() && neonSql) {
        await seedNeonRelationalTables(neonSql, restoredDb, { force: true });
      }
      setCachedDb(restoredDb);
      setMemoryCachedDb(restoredDb);
      await writeDatabase(restoredDb);
      await writeDatabaseFile(restoredDb);

      return res.json({
        success: true,
        message: 'Database state successfully restored from snapshot.',
        restoredAt: new Date().toISOString()
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: 'Database restoration failed: ' + err.message });
    }
  }));

  /**
   * Super Admin: Direct JSON Export
   */
  router.get('/db/export', EdgeAuthService.middleware('SuperAdmin'), adaptHandler(async (req, res) => {
    try {
      const db = readDatabase();
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="ceylon-organics-db-${Date.now()}.json"`);
      return res.send(JSON.stringify(db, null, 2));
    } catch (err: any) {
      return res.status(500).json({ success: false, error: 'Database export failed: ' + err.message });
    }
  }));

  /**
   * Super Admin: Direct JSON Import
   */
  router.post('/db/import', EdgeAuthService.middleware('SuperAdmin'), adaptHandler(async (req, res) => {
    try {
      const payload = req.body;
      if (!payload || typeof payload !== 'object') {
        return res.status(400).json({ success: false, error: 'Valid JSON StoreDatabase object required.' });
      }

      const cleaned = validateAndCleanDatabase(payload);
      const neonSql = getNeonSql();
      if (isUseNeon() && neonSql) {
        await seedNeonRelationalTables(neonSql, cleaned, { force: true });
      }
      setCachedDb(cleaned);
      setMemoryCachedDb(cleaned);
      await writeDatabase(cleaned);
      await writeDatabaseFile(cleaned);

      return res.json({
        success: true,
        message: 'Imported database successfully applied.',
        stats: {
          categories: cleaned.categories?.length || 0,
          products: cleaned.products?.length || 0,
          orders: cleaned.orders?.length || 0
        }
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: 'Database import failed: ' + err.message });
    }
  }));
}
