import React from 'react';
import { Crown, Sparkles, Gem, ShieldCheck, Star } from 'lucide-react';
import { AboutPageProps } from '../types';
import { getOptimizedImageUrl, getOptimizedSrcSet, getIsLowBandwidthMode, handleImageFallbackError } from '../../../utils/lowBandwidthHelper';
import { sanitizeImageUrl, LOCAL_PRODUCT_PLACEHOLDER_PATH } from '../../../utils/image/imagePlaceholder';
import { getIndustryContentDefaults } from '../../../data/industry-profiles/industryContentDefaults';
import { getIndustryFooterDefaults } from '../../../utils/industry/industryFooterDefaults';

export function AboutRoyalLayout({ db, renderLocal }: AboutPageProps) {
  const sections = db.config.pageSections?.about;
  const showHeader = sections?.header !== false;
  const showStory = sections?.story !== false;
  const showValues = sections?.values !== false;
  const showImage = sections?.image !== false;
  const industryDefaults = getIndustryContentDefaults(db.config?.industry || db.config?.industrySector);
  const footerDefaults = getIndustryFooterDefaults(db.config?.industry || db.config?.industrySector, db.config?.title, db.config?.trustPillars);
  const isLowBandwidth = getIsLowBandwidthMode();
  const rawAboutImg = sanitizeImageUrl(db.config.aboutImage) || sanitizeImageUrl(db.config.aboutImageUrl) || sanitizeImageUrl(db.products?.[0]?.images?.[0] || (db.products?.[0] as any)?.image) || sanitizeImageUrl(industryDefaults.aboutImage) || LOCAL_PRODUCT_PLACEHOLDER_PATH;

  return (
    <div className="space-y-16 py-12 pb-24 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-white font-sans text-left max-w-7xl mx-auto px-4 sm:px-6">
      {/* Header Bar */}
      {showHeader && (
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 bg-amber-500/10 border border-amber-500/40 text-amber-400 px-4 py-1.5 rounded-full text-[10px] font-bold tracking-widest uppercase shadow-lg shadow-amber-500/5">
            <Crown className="w-3.5 h-3.5 text-amber-400" />
            <span>{renderLocal(db.config.aboutPageTag) || renderLocal(industryDefaults.aboutPageTag)}</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight">
            {renderLocal(db.config.aboutTitle) || renderLocal(industryDefaults.aboutTitle)}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 font-medium leading-relaxed max-w-2xl mx-auto">
            {renderLocal(db.config.tagline) || renderLocal(db.config.aboutFocusDesc) || renderLocal(industryDefaults.tagline)}
          </p>
        </div>
      )}

      {/* Main Grid */}
      {(showStory || showValues || showImage) && (
        <div className={`grid grid-cols-1 ${showImage && (showStory || showValues) ? 'lg:grid-cols-12' : 'lg:grid-cols-1'} gap-12 items-center`}>
          {(showStory || showValues) && (
            <div className={`${showImage ? 'lg:col-span-7' : 'lg:col-span-12 max-w-4xl mx-auto'} space-y-8 text-slate-300 text-xs sm:text-sm leading-relaxed`}>
              {showStory && (
                <div className="space-y-4">
                  <div className="p-6 bg-slate-900/90 rounded-2xl border border-amber-500/40 shadow-xl space-y-2 relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-4 opacity-10 text-amber-400">
                      <Crown className="w-24 h-24" />
                    </div>
                    <div className="flex items-center gap-2 text-amber-400 text-[11px] font-bold uppercase tracking-wider">
                      <Gem className="w-3.5 h-3.5" />
                      <span>{renderLocal(footerDefaults.footerSubBand.headline)}</span>
                    </div>
                    <p className="text-sm sm:text-base font-bold text-amber-100 leading-snug">
                      {renderLocal(db.config.aboutFocusDesc) || renderLocal(industryDefaults.aboutFocusDesc)}
                    </p>
                  </div>

                  <p className="whitespace-pre-line text-slate-300 leading-relaxed font-normal bg-slate-900/50 p-5 rounded-2xl border border-slate-800">
                    {renderLocal(db.config.aboutText) || renderLocal(industryDefaults.aboutText)}
                  </p>
                </div>
              )}

              {showValues && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <div className="bg-slate-900/80 p-5 rounded-2xl border border-amber-500/30 space-y-2.5">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/40 flex items-center justify-center font-bold">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <h4 className="font-black text-xs sm:text-sm text-white">
                      {renderLocal(db.config.aboutAward1Title) || renderLocal(industryDefaults.aboutAward1Title)}
                    </h4>
                    <p className="text-[11px] text-slate-400 leading-relaxed font-medium">
                      {renderLocal(db.config.aboutAward1Desc) || renderLocal(industryDefaults.aboutAward1Desc)}
                    </p>
                    <div className="pt-2 flex items-center gap-1.5 text-[10px] font-bold text-amber-400">
                      <Star className="w-3.5 h-3.5" />
                      <span>Verified Quality Benchmark</span>
                    </div>
                  </div>

                  <div className="bg-slate-900/80 p-5 rounded-2xl border border-amber-500/30 space-y-2.5">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/40 flex items-center justify-center font-bold">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <h4 className="font-black text-xs sm:text-sm text-white">
                      {renderLocal(db.config.aboutAward2Title) || renderLocal(industryDefaults.aboutAward2Title)}
                    </h4>
                    <p className="text-[11px] text-slate-400 leading-relaxed font-medium">
                      {renderLocal(db.config.aboutAward2Desc) || renderLocal(industryDefaults.aboutAward2Desc)}
                    </p>
                    <div className="pt-2 flex items-center gap-1.5 text-[10px] font-bold text-amber-400">
                      <Star className="w-3.5 h-3.5" />
                      <span>100% Authentic Provenance</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {showImage && (
            <div className={`${(showStory || showValues) ? 'lg:col-span-5' : 'lg:col-span-8 mx-auto'}`}>
              <div className="aspect-[4/5] bg-slate-900 rounded-3xl overflow-hidden border-2 border-amber-500/50 shadow-2xl relative">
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
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent opacity-80" />
                <div className="absolute bottom-4 left-4 right-4 bg-slate-900/90 backdrop-blur-md text-white p-3.5 rounded-2xl border border-amber-500/40">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold text-amber-400 uppercase tracking-wider">
                    <Crown className="w-3.5 h-3.5" />
                    <span>{renderLocal(db.config.aboutPageTag) || renderLocal(industryDefaults.aboutPageTag)}</span>
                  </div>
                  <p className="text-xs font-bold mt-0.5 text-white">{renderLocal(db.config.title) || renderLocal(industryDefaults.title)}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
