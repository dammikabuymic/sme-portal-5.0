import React from 'react';
import { BookOpen } from 'lucide-react';
import { StoreDatabase } from '../../../../../types';
import { getLocal, handleTextChange } from '../cmsHomeHelpers';
import { getIndustryFooterDefaults } from '../../../../../utils/industry/industryFooterDefaults';

interface CmsGlossaryEditorProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
}

export const CmsGlossaryEditor: React.FC<CmsGlossaryEditorProps> = ({
  db,
  onSaveDb
}) => {
  const footerDefaults = getIndustryFooterDefaults(db.config?.industry || db.config?.industrySector, db.config?.title);

  return (
    <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-6">
      <div className="border-b border-slate-100 pb-4">
        <h3 className="text-base font-black text-slate-800 flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-teal-600" />
          Domain Terminology & Specialized Glossary Section
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">Educates consumers on specialized terminology, authentic materials, specifications, and care guides for the active industry.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2 p-4 bg-slate-50 rounded-2xl border border-slate-200/60">
          <label className="text-xs font-bold text-slate-700">Section Eyebrow Tag</label>
          <input
            type="text"
            value={getLocal(db.config.glossarySectionTag, 'en')}
            onChange={(e) => handleTextChange(db, onSaveDb, 'glossarySectionTag', 'en', e.target.value)}
            placeholder={`e.g. ${footerDefaults.glossarySectionTag?.en || 'KNOWLEDGE BASE'}`}
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none"
          />
        </div>

        <div className="space-y-2 p-4 bg-slate-50 rounded-2xl border border-slate-200/60">
          <label className="text-xs font-bold text-slate-700">Section Title</label>
          <input
            type="text"
            value={getLocal(db.config.glossarySectionTitle, 'en')}
            onChange={(e) => handleTextChange(db, onSaveDb, 'glossarySectionTitle', 'en', e.target.value)}
            placeholder={`e.g. ${footerDefaults.glossarySectionTitle?.en || 'Industry Guide & Glossary'}`}
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-extrabold focus:outline-none"
          />
        </div>

        <div className="space-y-2 p-4 bg-slate-50 rounded-2xl border border-slate-200/60 md:col-span-2">
          <label className="text-xs font-bold text-slate-700">Section Subtitle / Description</label>
          <textarea
            rows={2}
            value={getLocal(db.config.glossarySectionDesc, 'en')}
            onChange={(e) => handleTextChange(db, onSaveDb, 'glossarySectionDesc', 'en', e.target.value)}
            placeholder={`e.g. ${footerDefaults.glossarySectionDesc?.en || 'Explore key product standards, materials, and specifications.'}`}
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
};
