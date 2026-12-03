import React from 'react';
import { Info } from 'lucide-react';
import { StoreDatabase } from '../../types';
import { getHomeIndustryContent } from './homeIndustryHelpers';

interface BotanicalAlmanacWidgetProps {
  db: StoreDatabase;
  renderLocal: (val: any) => string;
}

export default function BotanicalAlmanacWidget({ db, renderLocal }: BotanicalAlmanacWidgetProps) {
  if (!db.glossary || db.glossary.length === 0) return null;

  const indContent = getHomeIndustryContent(db, renderLocal);

  return (
    <section className="max-w-7xl mx-auto px-4 py-8">
      <div className="bg-emerald-50 border border-emerald-100 rounded-3xl p-6 sm:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="space-y-4">
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-emerald-600/10 text-emerald-700">
              <Info className="w-6 h-6" />
            </div>
            <h4 className="text-[10px] font-bold uppercase tracking-widest text-emerald-700">
              {indContent.glossarySectionTag}
            </h4>
            <h3 className="text-2xl font-bold text-emerald-950">
              {indContent.glossarySectionTitle}
            </h3>
            <p className="text-xs leading-relaxed text-emerald-900/70">
              {indContent.glossarySectionDesc}
            </p>
          </div>

          <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {db.glossary.slice(0, 2).map(item => (
              <div 
                key={item.id} 
                className="bg-white p-5 border border-emerald-100/50 shadow-2xs rounded-2xl" 
              >
                <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-md font-sans uppercase">
                  {item.category}
                </span>
                <h4 className="font-bold mt-2 text-slate-900">{item.term}</h4>
                <p className="text-xs leading-normal mt-2 text-slate-500">{renderLocal(item.definition)}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
