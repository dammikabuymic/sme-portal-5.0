import React from 'react';
import { Waves, Droplets, ShieldCheck, Compass, CheckCircle2, Wind } from 'lucide-react';
import { AboutPageProps } from '../types';
import { getOptimizedImageUrl, getOptimizedSrcSet, getIsLowBandwidthMode, handleImageFallbackError } from '../../../utils/lowBandwidthHelper';
import { sanitizeImageUrl, LOCAL_PRODUCT_PLACEHOLDER_PATH } from '../../../utils/image/imagePlaceholder';
import { getIndustryContentDefaults } from '../../../data/industry-profiles/industryContentDefaults';
import { getIndustryFooterDefaults } from '../../../utils/industry/industryFooterDefaults';

export function AboutOceanLayout({ db, renderLocal, primaryColor }: AboutPageProps) {
  const sections = db.config.pageSections?.about;
  const showHeader = sections?.header !== false;
  const showStory = sections?.story !== false;
  const showValues = sections?.values !== false;
  const showImage = sections?.image !== false;

  const industryDefaults = getIndustryContentDefaults(db.config?.industry || db.config?.industrySector);
  const footerDefaults = getIndustryFooterDefaults(db.config?.industry || db.config?.industrySector, db.config?.title, db.config?.trustPillars);
  const oceanColor = primaryColor || '#0284c7';
  const isLowBandwidth = getIsLowBandwidthMode();
  const rawAboutImg = sanitizeImageUrl(db.config.aboutImage) || sanitizeImageUrl(db.config.aboutImageUrl) || sanitizeImageUrl(db.products?.[0]?.images?.[0] || (db.products?.[0] as any)?.image) || sanitizeImageUrl(industryDefaults.aboutImage) || LOCAL_PRODUCT_PLACEHOLDER_PATH;

  return (
    <div className="space-y-16 py-12 pb-24 bg-gradient-to-b from-sky-50/60 via-white to-sky-50/40 dark:from-[#06141c] dark:via-[#091f2c] dark:to-[#040e14] text-slate-900 dark:text-sky-100 font-sans text-left max-w-7xl mx-auto px-4 sm:px-6 transition-colors">
      {/* Header Bar */}
      {showHeader && (
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 bg-sky-100 dark:bg-sky-950/70 border border-sky-300 dark:border-sky-800 text-sky-900 dark:text-sky-300 px-4 py-1.5 rounded-full text-[10px] font-bold tracking-widest uppercase">
            <Waves className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
            <span>{renderLocal(db.config.aboutPageTag) || renderLocal(industryDefaults.aboutPageTag)}</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-tight">
            {renderLocal(db.config.aboutTitle) || renderLocal(industryDefaults.aboutTitle)}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-sky-200/80 font-medium leading-relaxed max-w-2xl mx-auto">
            {renderLocal(db.config.tagline) || renderLocal(db.config.aboutFocusDesc) || renderLocal(industryDefaults.tagline)}
          </p>
        </div>
      )}

      {/* Main Grid */}
      {(showStory || showValues || showImage) && (
        <div className={`grid grid-cols-1 ${showImage && (showStory || showValues) ? 'lg:grid-cols-12' : 'lg:grid-cols-1'} gap-12 items-center`}>
          {(showStory || showValues) && (
            <div className={`${showImage ? 'lg:col-span-7' : 'lg:col-span-12 max-w-4xl mx-auto'} space-y-8 text-slate-800 dark:text-sky-100 text-xs sm:text-sm leading-relaxed`}>
              {showStory && (
                <div className="space-y-4">
                  <div className="p-6 bg-white dark:bg-[#0d2738] rounded-2xl border-2 border-sky-200/90 dark:border-sky-800/60 shadow-xs space-y-2">
                    <div className="flex items-center gap-2 text-sky-800 dark:text-sky-400 text-[11px] font-bold uppercase tracking-wider">
                      <Wind className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                      <span>{renderLocal(footerDefaults.footerSubBand.headline)}</span>
                    </div>
                    <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug">
                      {renderLocal(db.config.aboutFocusDesc) || renderLocal(industryDefaults.aboutFocusDesc)}
                    </p>
                  </div>

                  <p className="whitespace-pre-line text-slate-700 dark:text-sky-200 leading-relaxed font-normal bg-sky-50/50 dark:bg-[#0a202d] p-5 rounded-2xl border border-sky-100 dark:border-sky-900/50">
                    {renderLocal(db.config.aboutText) || renderLocal(industryDefaults.aboutText)}
                  </p>
                </div>
              )}

              {showValues && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <div className="bg-white dark:bg-[#0d2738] p-5 rounded-2xl border border-sky-200/90 dark:border-sky-800/60 shadow-2xs space-y-2.5">
                    <div className="w-10 h-10 rounded-xl bg-sky-600 text-white flex items-center justify-center font-bold">
                      <Droplets className="w-5 h-5" />
                    </div>
                    <h4 className="font-black text-xs sm:text-sm text-slate-900 dark:text-white">
                      {renderLocal(db.config.aboutAward1Title) || renderLocal(industryDefaults.aboutAward1Title)}
                    </h4>
                    <p className="text-[11px] text-slate-600 dark:text-sky-300 leading-relaxed font-medium">
                      {renderLocal(db.config.aboutAward1Desc) || renderLocal(industryDefaults.aboutAward1Desc)}
                    </p>
                    <div className="pt-2 flex items-center gap-1.5 text-[10px] font-bold text-sky-800 dark:text-sky-400">
                      <CheckCircle2 className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                      <span>Verified Quality Standard</span>
                    </div>
                  </div>

                  <div className="bg-white dark:bg-[#0d2738] p-5 rounded-2xl border border-sky-200/90 dark:border-sky-800/60 shadow-2xs space-y-2.5">
                    <div className="w-10 h-10 rounded-xl bg-sky-600 text-white flex items-center justify-center font-bold">
                      <Compass className="w-5 h-5" />
                    </div>
                    <h4 className="font-black text-xs sm:text-sm text-slate-900 dark:text-white">
                      {renderLocal(db.config.aboutAward2Title) || renderLocal(industryDefaults.aboutAward2Title)}
                    </h4>
                    <p className="text-[11px] text-slate-600 dark:text-sky-300 leading-relaxed font-medium">
                      {renderLocal(db.config.aboutAward2Desc) || renderLocal(industryDefaults.aboutAward2Desc)}
                    </p>
                    <div className="pt-2 flex items-center gap-1.5 text-[10px] font-bold text-sky-800 dark:text-sky-400">
                      <ShieldCheck className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                      <span>Authentic Provenance</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {showImage && (
            <div className={`${(showStory || showValues) ? 'lg:col-span-5' : 'lg:col-span-8 mx-auto'}`}>
              <div className="aspect-[4/5] bg-sky-100 rounded-3xl overflow-hidden border-4 border-sky-300/40 shadow-xl relative">
                <img
                  src={getOptimizedImageUrl(rawAboutImg, renderLocal(db.config.title) || renderLocal(industryDefaults.title), isLowBandwidth, 900)}
                  srcSet={getOptimizedSrcSet(rawAboutImg, renderLocal(db.config.title) || renderLocal(industryDefaults.title), isLowBandwidth, [450, 900, 1200])}
                  sizes="(max-width: 1024px) 100vw, 45vw"
                  alt={renderLocal(db.config.title) || renderLocal(industryDefaults.title)}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={handleImageFallbackError}
                  className="w-full h-full object-cover"
                />
                <div className="absolute bottom-4 left-4 right-4 bg-slate-900/85 backdrop-blur-md text-white p-3.5 rounded-2xl border border-sky-400/30">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-sky-300">{renderLocal(db.config.aboutPageTag) || renderLocal(industryDefaults.aboutPageTag)}</p>
                  <p className="text-xs font-bold mt-0.5">{renderLocal(db.config.title) || renderLocal(industryDefaults.title)}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
