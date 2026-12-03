import { Migration } from '../migrations';

export const migration032CategoryIconAndVisualType: Migration = {
  version: '032',
  name: 'category_icon_and_visual_type',
  up: async (sql: any) => {
    const statements = [
      () => sql`ALTER TABLE categories ADD COLUMN IF NOT EXISTS icon VARCHAR(100);`,
      () => sql`ALTER TABLE categories ADD COLUMN IF NOT EXISTS visual_type VARCHAR(20) DEFAULT 'icon';`
    ];
    for (const stmt of statements) {
      try {
        await stmt();
      } catch {}
    }
  }
};
