import React from 'react';
import { Hammer, Award, ShieldCheck, Sparkles, Clock, CheckCircle } from 'lucide-react';
import { AboutPageProps } from '../types';
import { getOptimizedImageUrl, getOptimizedSrcSet, getIsLowBandwidthMode, handleImageFallbackError } from '../../../utils/lowBandwidthHelper';
import { sanitizeImageUrl, LOCAL_PRODUCT_PLACEHOLDER_PATH } from '../../../utils/image/imagePlaceholder';
import { getIndustryContentDefaults } from '../../../data/industry-profiles/industryContentDefaults';
import { getIndustryFooterDefaults } from '../../../utils/industry/industryFooterDefaults';

export function AboutAmberLayout({ db, renderLocal, primaryColor }: AboutPageProps) {
  const sections = db.config.pageSections?.about;
  const showHeader = sections?.header !== false;
  const showStory = sections?.story !== false;
  const showValues = sections?.values !== false;
  const showImage = sections?.image !== false;

  const industryDefaults = getIndustryContentDefaults(db.config?.industry || db.config?.industrySector);
  const footerDefaults = getIndustryFooterDefaults(db.config?.industry || db.config?.industrySector, db.config?.title, db.config?.trustPillars);
  const amberColor = primaryColor || '#b45309';
  const isLowBandwidth = getIsLowBandwidthMode();
  const rawAboutImg = sanitizeImageUrl(db.config.aboutImage) || sanitizeImageUrl(db.config.aboutImageUrl) || sanitizeImageUrl(db.products?.[0]?.images?.[0] || (db.products?.[0] as any)?.image) || sanitizeImageUrl(industryDefaults.aboutImage) || LOCAL_PRODUCT_PLACEHOLDER_PATH;

  return (
    <div className="space-y-16 py-12 pb-24 bg-[#fbf9f4] dark:bg-[#120d06] text-slate-900 dark:text-amber-100 font-sans text-left max-w-7xl mx-auto px-4 sm:px-6 transition-colors">
      {/* Header Bar */}
      {showHeader && (
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 bg-amber-100/80 dark:bg-amber-950/70 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-300 px-4 py-1.5 rounded-full text-[10px] font-mono font-bold tracking-widest uppercase">
            <Hammer className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
            <span>{renderLocal(db.config.aboutPageTag) || renderLocal(industryDefaults.aboutPageTag)}</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-slate-950 dark:text-white tracking-tight leading-tight">
            {renderLocal(db.config.aboutTitle) || renderLocal(industryDefaults.aboutTitle)}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-amber-200/80 font-medium leading-relaxed max-w-2xl mx-auto">
            {renderLocal(db.config.tagline) || renderLocal(db.config.aboutFocusDesc) || renderLocal(industryDefaults.tagline)}
          </p>
        </div>
      )}

      {/* Main Grid */}
      {(showStory || showValues || showImage) && (
        <div className={`grid grid-cols-1 ${showImage && (showStory || showValues) ? 'lg:grid-cols-12' : 'lg:grid-cols-1'} gap-12 items-center`}>
          {(showStory || showValues) && (
            <div className={`${showImage ? 'lg:col-span-7' : 'lg:col-span-12 max-w-4xl mx-auto'} space-y-8 text-slate-800 dark:text-amber-100 text-xs sm:text-sm leading-relaxed`}>
              {showStory && (
                <div className="space-y-4">
                  <div className="p-5 bg-white dark:bg-[#1a1208] rounded-2xl border-2 border-amber-200/80 dark:border-amber-900/60 shadow-xs space-y-2">
                    <div className="flex items-center gap-2 text-amber-800 dark:text-amber-400 text-[11px] font-mono font-bold uppercase tracking-wider">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{renderLocal(footerDefaults.footerSubBand.headline)}</span>
                    </div>
                    <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug">
                      {renderLocal(db.config.aboutFocusDesc) || renderLocal(industryDefaults.aboutFocusDesc)}
                    </p>
                  </div>

                  <p className="whitespace-pre-line text-slate-700 dark:text-stone-300 leading-relaxed font-normal bg-amber-50/40 dark:bg-[#181109] p-5 rounded-2xl border border-amber-100 dark:border-amber-950">
                    {renderLocal(db.config.aboutText) || renderLocal(industryDefaults.aboutText)}
                  </p>
                </div>
              )}

              {showValues && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <div className="bg-white dark:bg-[#1a1208] p-5 rounded-2xl border border-amber-200/90 dark:border-amber-900/60 shadow-2xs space-y-2.5">
                    <div className="w-10 h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center font-bold">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <h4 className="font-black text-xs sm:text-sm text-slate-900 dark:text-white">
                      {renderLocal(db.config.aboutAward1Title) || renderLocal(industryDefaults.aboutAward1Title)}
                    </h4>
                    <p className="text-[11px] text-slate-600 dark:text-stone-400 leading-relaxed font-medium">
                      {renderLocal(db.config.aboutAward1Desc) || renderLocal(industryDefaults.aboutAward1Desc)}
                    </p>
                    <div className="pt-2 flex items-center gap-1.5 text-[10px] font-mono font-bold text-amber-800 dark:text-amber-400">
                      <CheckCircle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                    </div>
                  </div>

                  <div className="bg-white dark:bg-[#1a1208] p-5 rounded-2xl border border-amber-200/90 dark:border-amber-900/60 shadow-2xs space-y-2.5">
                    <div className="w-10 h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center font-bold">
                      <Award className="w-5 h-5" />
                    </div>
                    <h4 className="font-black text-xs sm:text-sm text-slate-900 dark:text-white">
                      {renderLocal(db.config.aboutAward2Title) || renderLocal(industryDefaults.aboutAward2Title)}
                    </h4>
                    <p className="text-[11px] text-slate-600 dark:text-stone-400 leading-relaxed font-medium">
                      {renderLocal(db.config.aboutAward2Desc) || renderLocal(industryDefaults.aboutAward2Desc)}
                    </p>
                    <div className="pt-2 flex items-center gap-1.5 text-[10px] font-mono font-bold text-amber-800 dark:text-amber-400">
                      <Sparkles className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                      <span>100% Quality Verified</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {showImage && (
            <div className={`${(showStory || showValues) ? 'lg:col-span-5' : 'lg:col-span-8 mx-auto'}`}>
              <div className="aspect-[4/5] bg-amber-100 rounded-3xl overflow-hidden border-4 border-amber-400/40 shadow-xl relative">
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
                <div className="absolute bottom-4 left-4 right-4 bg-slate-950/85 backdrop-blur-md text-white p-3.5 rounded-2xl border border-amber-400/30">
                  <p className="text-[10px] font-mono uppercase tracking-wider text-amber-300">{renderLocal(db.config.aboutPageTag) || renderLocal(industryDefaults.aboutPageTag)}</p>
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
