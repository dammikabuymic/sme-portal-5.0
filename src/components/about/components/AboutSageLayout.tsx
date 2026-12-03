import React from 'react';
import { Flower2, Heart, Sparkles, Sun, Droplet, ShieldCheck } from 'lucide-react';
import { AboutPageProps } from '../types';
import { getOptimizedImageUrl, getOptimizedSrcSet, getIsLowBandwidthMode, handleImageFallbackError } from '../../../utils/lowBandwidthHelper';
import { sanitizeImageUrl, LOCAL_PRODUCT_PLACEHOLDER_PATH } from '../../../utils/image/imagePlaceholder';
import { getIndustryContentDefaults } from '../../../data/industry-profiles/industryContentDefaults';
import { getIndustryFooterDefaults } from '../../../utils/industry/industryFooterDefaults';

export function AboutSageLayout({ db, renderLocal }: AboutPageProps) {
  const sections = db.config.pageSections?.about;
  const showHeader = sections?.header !== false;
  const showStory = sections?.story !== false;
  const showValues = sections?.values !== false;
  const showImage = sections?.image !== false;
  const industryDefaults = getIndustryContentDefaults(db.config?.industry || db.config?.industrySector);
  const footerDefaults = getIndustryFooterDefaults(db.config?.industry || db.config?.industrySector, db.config?.title, db.config?.trustPillars);
  const isLowBandwidth = getIsLowBandwidthMode();
  const rawAboutImg = sanitizeImageUrl(db.config.aboutImage) || sanitizeImageUrl(db.config.aboutImageUrl) || sanitizeImageUrl(industryDefaults.aboutImage) || LOCAL_PRODUCT_PLACEHOLDER_PATH;

  return (
    <div className="space-y-16 py-12 pb-24 bg-[#fbfbfa] dark:bg-[#0c120e] text-stone-800 dark:text-stone-200 font-sans text-left max-w-7xl mx-auto px-4 sm:px-6 transition-colors">
      {/* Sage Botanical Sanctuary Header */}
      {showHeader && (
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 bg-teal-50 dark:bg-teal-950/70 border border-teal-200 dark:border-teal-800 text-teal-800 dark:text-teal-300 px-4 py-1.5 rounded-full text-[10px] font-bold tracking-widest uppercase">
            <Flower2 className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
            <span>{renderLocal(db.config.aboutPageTag) || renderLocal(industryDefaults.aboutPageTag)}</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-serif font-bold text-stone-900 dark:text-stone-50 tracking-tight leading-tight">
            {renderLocal(db.config.aboutTitle) || renderLocal(industryDefaults.aboutTitle)}
          </h1>
          <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 font-medium leading-relaxed max-w-2xl mx-auto">
            {renderLocal(db.config.tagline) || renderLocal(db.config.aboutFocusDesc) || renderLocal(industryDefaults.tagline)}
          </p>
        </div>
      )}

      {/* Main Grid */}
      {(showStory || showValues || showImage) && (
        <div className={`grid grid-cols-1 ${showImage && (showStory || showValues) ? 'lg:grid-cols-12' : 'lg:grid-cols-1'} gap-12 items-center`}>
          {(showStory || showValues) && (
            <div className={`${showImage ? 'lg:col-span-7' : 'lg:col-span-12 max-w-4xl mx-auto'} space-y-8 text-stone-700 dark:text-stone-300 text-xs sm:text-sm leading-relaxed`}>
              {showStory && (
                <div className="space-y-4">
                  <div className="p-6 bg-white dark:bg-stone-900 rounded-3xl border border-teal-100 dark:border-teal-900/60 shadow-xs space-y-2">
                    <div className="flex items-center gap-2 text-teal-700 dark:text-teal-400 text-[11px] font-bold uppercase tracking-wider">
                      <Sun className="w-4 h-4 text-amber-500" />
                      <span>{renderLocal(footerDefaults.footerSubBand.headline)}</span>
                    </div>
                    <p className="text-sm sm:text-base font-bold text-stone-900 dark:text-stone-100 leading-snug">
                      {renderLocal(db.config.aboutFocusDesc) || renderLocal(industryDefaults.aboutFocusDesc)}
                    </p>
                  </div>

                  <p className="whitespace-pre-line text-stone-600 dark:text-stone-300 leading-relaxed font-normal bg-stone-100/60 dark:bg-stone-900/40 p-5 rounded-3xl border border-stone-200/60 dark:border-stone-800">
                    {renderLocal(db.config.aboutText) || renderLocal(industryDefaults.aboutText)}
                  </p>
                </div>
              )}

              {showValues && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <div className="bg-white dark:bg-stone-900 p-5 rounded-2xl border border-teal-100 dark:border-teal-900/60 shadow-2xs space-y-2">
                    <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center font-bold">
                      <Droplet className="w-5 h-5" />
                    </div>
                    <h4 className="font-bold text-xs sm:text-sm text-stone-900 dark:text-stone-100">
                      {renderLocal(db.config.aboutAward1Title) || renderLocal(industryDefaults.aboutAward1Title)}
                    </h4>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400 leading-relaxed">
                      {renderLocal(db.config.aboutAward1Desc) || renderLocal(industryDefaults.aboutAward1Desc)}
                    </p>
                  </div>

                  <div className="bg-white dark:bg-stone-900 p-5 rounded-2xl border border-teal-100 dark:border-teal-900/60 shadow-2xs space-y-2">
                    <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center font-bold">
                      <Heart className="w-5 h-5" />
                    </div>
                    <h4 className="font-bold text-xs sm:text-sm text-stone-900 dark:text-stone-100">
                      {renderLocal(db.config.aboutAward2Title) || renderLocal(industryDefaults.aboutAward2Title)}
                    </h4>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400 leading-relaxed">
                      {renderLocal(db.config.aboutAward2Desc) || renderLocal(industryDefaults.aboutAward2Desc)}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {showImage && (
            <div className="lg:col-span-5 relative">
              <div className="relative rounded-3xl overflow-hidden shadow-2xl border-4 border-white dark:border-stone-800">
                <img
                  src={getOptimizedImageUrl(rawAboutImg, renderLocal(db.config.title) || renderLocal(industryDefaults.title), isLowBandwidth, 900)}
                  srcSet={getOptimizedSrcSet(rawAboutImg, renderLocal(db.config.title) || renderLocal(industryDefaults.title), isLowBandwidth, [450, 900, 1200])}
                  sizes="(max-width: 1024px) 100vw, 45vw"
                  alt={renderLocal(db.config.title) || renderLocal(industryDefaults.title)}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={handleImageFallbackError}
                  className="w-full h-[440px] object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-stone-950/80 via-transparent to-transparent flex items-end p-6">
                  <div className="text-white space-y-1">
                    <span className="text-[10px] font-mono font-bold tracking-widest text-teal-300 uppercase">{renderLocal(db.config.aboutPageTag) || renderLocal(industryDefaults.aboutPageTag)}</span>
                    <p className="text-xs font-bold">{renderLocal(db.config.title) || renderLocal(industryDefaults.title)}</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
