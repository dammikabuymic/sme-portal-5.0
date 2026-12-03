import React from 'react';
import { Info, MessageSquare } from 'lucide-react';
import { StoreDatabase } from '../../types';
import { getHomeIndustryContent } from './homeIndustryHelpers';
import { getDynamicGridColsClass } from './homeGridHelpers';
import { buildGeneralInquiryWhatsAppUrl, isWhatsAppInquiriesEnabled } from '../../utils/whatsappDeepLink';
import { usePublicTranslation } from '../../utils/translations';

interface HomeGlossarySectionProps {
  db: StoreDatabase;
  renderLocal: (str: any) => string;
}

export default function HomeGlossarySection({ db, renderLocal }: HomeGlossarySectionProps) {
  const indContent = getHomeIndustryContent(db, renderLocal);
  const { t } = usePublicTranslation(undefined, renderLocal);

  return (
    <section className="max-w-7xl mx-auto px-4">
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

          {(() => {
            const glossaryItems = (db.glossary || []).slice(0, 2);
            return (
              <div className={`lg:col-span-2 grid ${getDynamicGridColsClass(glossaryItems.length, 2)} gap-4`}>
                {glossaryItems.map(item => {
                  const definitionText = renderLocal(item.definition);
                  const waInfoUrl = buildGeneralInquiryWhatsAppUrl({
                    config: db.config,
                    inquiryType: 'Additional Information Inquiry',
                    topic: item.term,
                    categoryName: item.category,
                    additionalDetails: definitionText,
                    renderLocal
                  });
                  return (
                    <div 
                      key={item.id} 
                      className="bg-white p-5 border border-emerald-100/50 shadow-2xs rounded-2xl flex flex-col justify-between gap-3" 
                    >
                      <div>
                        <span className="text-[11px] font-semibold text-emerald-700 font-sans uppercase tracking-wider">
                          {item.category}
                        </span>
                        <h4 className="font-bold mt-1.5 text-slate-900">{item.term}</h4>
                        <p className="text-xs leading-normal mt-2 text-slate-500">{definitionText}</p>
                      </div>
                      {isWhatsAppInquiriesEnabled(db.config) && (
                        <a
                          href={waInfoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline pt-2 border-t border-slate-100 w-fit"
                        >
                          <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                          <span>{t('ask_info_whatsapp')}</span>
                        </a>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })()}
        </div>
      </div>
    </section>
  );
}
