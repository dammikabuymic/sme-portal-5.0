import React, { useState } from 'react';
import { 
  Layers, 
  ShieldCheck, 
  Tag, 
  MessageSquareQuote, 
  Mail, 
  Package, 
  BookOpen 
} from 'lucide-react';
import { StoreDatabase } from '../../../types';
import { resolveCanonicalTemplateId } from '../../../utils/templateHelper';
import { CmsHeroEditor } from './home/CmsHeroEditor';
import { CmsPillarsEditor } from './home/CmsPillarsEditor';
import { CmsPromoEditor } from './home/CmsPromoEditor';
import { CmsTestimonialsEditor } from './home/CmsTestimonialsEditor';
import { 
  CmsNewsletterEditor, 
  CmsLatestProductsEditor, 
  CmsGlossaryEditor 
} from './home/CmsMiscHomeEditors';

interface CmsHomeSectionProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  cmsExpandOtherLangs: boolean;
  onTranslateField: (field: string) => void;
  translatingFields: Record<string, boolean>;
}

export function CmsHomeSection({
  db,
  onSaveDb,
  cmsExpandOtherLangs,
  onTranslateField,
  translatingFields
}: CmsHomeSectionProps) {
  const [activeSection, setActiveSection] = useState<'hero' | 'pillars' | 'promo' | 'testimonials' | 'newsletter' | 'latest' | 'glossary'>('hero');

  const activeTemplate = resolveCanonicalTemplateId(db.config.layoutTemplate || 'emerald', db.siteTemplates);
  const customSiteTemplate = Array.isArray(db.siteTemplates)
    ? db.siteTemplates.find((t: any) => String(t?.template_id || '').trim().toLowerCase() === activeTemplate)
    : undefined;
  const templateNames: Record<string, string> = {
    emerald: 'High-Density Essentials Grid',
    minimalist: 'Minimalist High-End Showcase',
    sage: 'Social-First Conversational Catalog',
    spice: 'The Editorial Storyteller',
    gold: 'The Classic Dynamic Boutique',
    nordic: 'Nordic Clean Cabin Studio',
    amber: 'Amber Monospace Precision Lab',
    royal: 'Royal Signature Heritage',
    ocean: 'Ocean Breeze Lifestyle',
    vintage: 'Vintage Artisan Catalog'
  };
  const resolvedTemplateLabel = customSiteTemplate?.template_name || templateNames[activeTemplate] || activeTemplate;

  const navTabs = [
    { id: 'hero', label: 'Hero Headline & Banner', icon: Layers },
    { id: 'pillars', label: 'Trust Pillars (4 Badges)', icon: ShieldCheck },
    { id: 'promo', label: 'Mid-Page Promo Banner', icon: Tag },
    { id: 'testimonials', label: 'Customer Reviews & Proof', icon: MessageSquareQuote },
    { id: 'newsletter', label: 'VIP Newsletter Box', icon: Mail },
    { id: 'latest', label: 'Featured Arrivals Shelf', icon: Package },
    { id: 'glossary', label: 'Industry Glossary & Knowledge', icon: BookOpen },
  ];

  return (
    <div className="space-y-6">
      {/* Active Theme Notice */}
      <div className="p-4 bg-emerald-50/70 border border-emerald-200/80 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-black">
            ✦
          </div>
          <div>
            <span className="font-bold text-slate-800">
              Active Storefront Layout Engine: <strong className="text-emerald-800 font-black">{resolvedTemplateLabel}</strong>
            </span>
            <p className="text-[11px] text-slate-500">The sections below dynamically render into this layout blueprint across Desktop, Tablet and Mobile viewports.</p>
          </div>
        </div>

        <span className="px-3 py-1 bg-white border border-emerald-300 rounded-lg text-emerald-800 font-mono font-bold text-[11px] shrink-0 self-start sm:self-auto">
          theme: {activeTemplate}
        </span>
      </div>

      {/* Internal Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 pb-1">
        {navTabs.map(tab => {
          const Icon = tab.icon;
          const isActive = activeSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSection(tab.id as any)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer border whitespace-normal sm:whitespace-nowrap text-left ${
                isActive
                  ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-emerald-400' : 'text-slate-400'}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. HERO SECTION */}
      {activeSection === 'hero' && (
        <CmsHeroEditor
          db={db}
          onSaveDb={onSaveDb}
          cmsExpandOtherLangs={cmsExpandOtherLangs}
          onTranslateField={onTranslateField}
          translatingFields={translatingFields}
        />
      )}

      {/* 2. TRUST PILLARS */}
      {activeSection === 'pillars' && (
        <CmsPillarsEditor
          db={db}
          onSaveDb={onSaveDb}
        />
      )}

      {/* 3. PROMO BANNER */}
      {activeSection === 'promo' && (
        <CmsPromoEditor
          db={db}
          onSaveDb={onSaveDb}
        />
      )}

      {/* 4. TESTIMONIALS & SOCIAL PROOF */}
      {activeSection === 'testimonials' && (
        <CmsTestimonialsEditor
          db={db}
          onSaveDb={onSaveDb}
        />
      )}

      {/* 5. VIP NEWSLETTER CAPTURE */}
      {activeSection === 'newsletter' && (
        <CmsNewsletterEditor
          db={db}
          onSaveDb={onSaveDb}
        />
      )}

      {/* 6. FRESH ARRIVALS SHELF */}
      {activeSection === 'latest' && (
        <CmsLatestProductsEditor
          db={db}
          onSaveDb={onSaveDb}
        />
      )}

      {/* 7. BOTANICAL WISDOM / GLOSSARY */}
      {activeSection === 'glossary' && (
        <CmsGlossaryEditor
          db={db}
          onSaveDb={onSaveDb}
        />
      )}
    </div>
  );
}
