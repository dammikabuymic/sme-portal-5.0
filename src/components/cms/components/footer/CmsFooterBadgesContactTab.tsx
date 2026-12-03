import React from 'react';
import { StoreDatabase } from '../../../../types';
import { CmsFooterTrustBadgesSection } from './CmsFooterTrustBadgesSection';
import { CmsFooterContactSection } from './CmsFooterContactSection';

interface CmsFooterBadgesContactTabProps {
  db: StoreDatabase;
  editLang: 'en' | 'si' | 'ta';
  subTab: 'badges' | 'contact';
  onSave: (updatedConfig: any) => Promise<void> | void;
  isSaving?: boolean;
}

export const CmsFooterBadgesContactTab: React.FC<CmsFooterBadgesContactTabProps> = ({
  db,
  editLang,
  subTab,
  onSave,
  isSaving = false
}) => {
  if (subTab === 'badges') {
    return <CmsFooterTrustBadgesSection db={db} editLang={editLang} onSave={onSave} isSaving={isSaving} />;
  }

  return <CmsFooterContactSection db={db} editLang={editLang} onSave={onSave} isSaving={isSaving} />;
};
