import React from 'react';
import { Minus, ArrowUpRight, Compass, Shield } from 'lucide-react';
import { AboutPageProps } from '../types';
import { getOptimizedImageUrl, getOptimizedSrcSet, getIsLowBandwidthMode, handleImageFallbackError } from '../../../utils/lowBandwidthHelper';
import { sanitizeImageUrl, LOCAL_PRODUCT_PLACEHOLDER_PATH } from '../../../utils/image/imagePlaceholder';
import { getIndustryContentDefaults } from '../../../data/industry-profiles/industryContentDefaults';

export function AboutMinimalistLayout({ db, renderLocal }: AboutPageProps) {
  const sections = db.config.pageSections?.about;
  const showHeader = sections?.header !== false;
  const showStory = sections?.story !== false;
  const showValues = sections?.values !== false;
  const showImage = sections?.image !== false;
  const industryDefaults = getIndustryContentDefaults(db.config?.industry || db.config?.industrySector);
  const isLowBandwidth = getIsLowBandwidthMode();
  const rawAboutImg = sanitizeImageUrl(db.config.aboutImage) || sanitizeImageUrl(db.config.aboutImageUrl) || sanitizeImageUrl(industryDefaults.aboutImage) || LOCAL_PRODUCT_PLACEHOLDER_PATH;

  return (
    <div className="py-16 pb-32 bg-white dark:bg-black text-slate-900 dark:text-neutral-100 font-sans text-left max-w-6xl mx-auto px-4 sm:px-6 transition-colors">
      {/* Editorial Minimal Header */}
      {showHeader && (
        <div className="border-b border-black/10 dark:border-white/10 pb-12 mb-16 space-y-6">
          <div className="flex items-center gap-2 text-[11px] font-mono tracking-widest uppercase text-slate-400 dark:text-neutral-500">
            <span>[01]</span>
            <Minus className="w-3 h-3" />
            <span>{renderLocal(db.config.aboutPageTag) || renderLocal(industryDefaults.aboutPageTag)}</span>
          </div>
          <h1 className="text-4xl sm:text-6xl font-light tracking-tight text-slate-950 dark:text-white max-w-4xl">
            {renderLocal(db.config.aboutTitle) || renderLocal(industryDefaults.aboutTitle)}
          </h1>
          <p className="text-sm sm:text-base text-slate-500 dark:text-neutral-400 font-normal max-w-2xl leading-relaxed">
            {renderLocal(db.config.tagline) || renderLocal(db.config.aboutFocusDesc) || renderLocal(industryDefaults.tagline)}
          </p>
        </div>
      )}

      {/* Main Content Layout */}
      {(showStory || showValues || showImage) && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-16 items-start">
          {(showStory || showValues) && (
            <div className={`${showImage ? 'md:col-span-7' : 'md:col-span-12'} space-y-12`}>
              {showStory && (
                <div className="space-y-6">
                  <h3 className="text-xs font-mono uppercase tracking-widest text-slate-400 dark:text-neutral-500">
                    Provenance & Standards
                  </h3>
                  <p className="text-base sm:text-lg text-slate-800 dark:text-neutral-200 font-light leading-relaxed">
                    {renderLocal(db.config.aboutFocusDesc) || renderLocal(industryDefaults.aboutFocusDesc)}
                  </p>
                  <div className="text-xs sm:text-sm text-slate-600 dark:text-neutral-400 leading-relaxed font-light whitespace-pre-line border-l border-black/10 dark:border-white/10 pl-6">
                    {renderLocal(db.config.aboutText) || renderLocal(industryDefaults.aboutText)}
                  </div>
                </div>
              )}

              {showValues && (
                <div className="border-t border-black/10 dark:border-white/10 pt-10 space-y-6">
                  <h3 className="text-xs font-mono uppercase tracking-widest text-slate-400 dark:text-neutral-500">
                    Quality Benchmarks
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                    <div className="space-y-2">
                      <span className="text-[10px] font-mono text-slate-400">01 / DISCIPLINE</span>
                      <h4 className="font-medium text-sm text-slate-900 dark:text-white">
                        {renderLocal(db.config.aboutAward1Title) || renderLocal(industryDefaults.aboutAward1Title)}
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-neutral-400 leading-relaxed">
                        {renderLocal(db.config.aboutAward1Desc) || renderLocal(industryDefaults.aboutAward1Desc)}
                      </p>
                    </div>

                    <div className="space-y-2">
                      <span className="text-[10px] font-mono text-slate-400">02 / INTEGRITY</span>
                      <h4 className="font-medium text-sm text-slate-900 dark:text-white">
                        {renderLocal(db.config.aboutAward2Title) || renderLocal(industryDefaults.aboutAward2Title)}
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-neutral-400 leading-relaxed">
                        {renderLocal(db.config.aboutAward2Desc) || renderLocal(industryDefaults.aboutAward2Desc)}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {showImage && (
            <div className="md:col-span-5 space-y-3">
              <div className="border border-black/10 dark:border-white/10 p-2">
                <img
                  src={getOptimizedImageUrl(rawAboutImg, renderLocal(db.config.title) || renderLocal(industryDefaults.title), isLowBandwidth, 900)}
                  srcSet={getOptimizedSrcSet(rawAboutImg, renderLocal(db.config.title) || renderLocal(industryDefaults.title), isLowBandwidth, [450, 900, 1200])}
                  sizes="(max-width: 768px) 100vw, 42vw"
                  alt={renderLocal(db.config.title) || renderLocal(industryDefaults.title)}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={handleImageFallbackError}
                  className="w-full h-[480px] object-cover grayscale contrast-110"
                />
              </div>
              <div className="flex justify-between items-center text-[10px] font-mono text-slate-400 dark:text-neutral-500 px-1 uppercase">
                <span>{renderLocal(db.config.title) || renderLocal(industryDefaults.title)}</span>
                <span>{db.config.contactAddress || industryDefaults.contactAddress}</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
