export type DataClassification = 'SYSTEM_BOOTSTRAP' | 'DEMO_TEST' | 'PRODUCTION';

export interface DatabaseInitOptions {
  includeDemoData?: boolean;
}

export interface DatabaseInitResult {
  migrationsApplied: number;
  currentSchemaVersion: string;
  systemBootstrapApplied: boolean;
  demoDataApplied: boolean;
  timestamp: string;
}
