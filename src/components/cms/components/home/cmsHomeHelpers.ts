import { StoreDatabase, LocalizedString } from '../../../../types';

export function getLocal(fieldVal: any, lang: 'en' | 'si' | 'ta' = 'en'): string {
  if (!fieldVal) return '';
  if (typeof fieldVal === 'string') return lang === 'en' ? fieldVal : '';
  return fieldVal[lang] || '';
}

export function handleTextChange(
  db: StoreDatabase,
  onSaveDb: (newDb: StoreDatabase) => void,
  field: string,
  lang: 'en' | 'si' | 'ta',
  val: string
) {
  const raw = (db.config as any)[field];
  const cur: LocalizedString = typeof raw === 'string' || !raw ? { en: (raw as string) || '', si: '', ta: '' } : { ...raw };
  cur[lang] = val;
  onSaveDb({ ...db, config: { ...db.config, [field]: cur } });
}

export function updateConfigValue(
  db: StoreDatabase,
  onSaveDb: (newDb: StoreDatabase) => void,
  key: string,
  val: any
) {
  onSaveDb({ ...db, config: { ...db.config, [key]: val } });
}
