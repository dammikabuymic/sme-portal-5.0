import React from 'react';
import { Award, ShieldCheck, Heart, Leaf } from 'lucide-react';
import { AboutPageProps } from '../types';
import { getOptimizedImageUrl, getOptimizedSrcSet, getIsLowBandwidthMode, handleImageFallbackError } from '../../../utils/lowBandwidthHelper';
import { sanitizeImageUrl, LOCAL_PRODUCT_PLACEHOLDER_PATH } from '../../../utils/image/imagePlaceholder';
import { getIndustryContentDefaults } from '../../../data/industry-profiles/industryContentDefaults';

export function AboutStandardLayout({ db, renderLocal }: AboutPageProps) {
  const sections = db.config.pageSections?.about;
  const showHeader = sections?.header !== false;
  const showStory = sections?.story !== false;
  const showValues = sections?.values !== false;
  const showImage = sections?.image !== false;
  const industryDefaults = getIndustryContentDefaults(db.config?.industry || db.config?.industrySector);
  const isLowBandwidth = getIsLowBandwidthMode();
  const rawAboutImg = sanitizeImageUrl(db.config.aboutImage) || sanitizeImageUrl(db.config.aboutImageUrl) || sanitizeImageUrl(db.products?.[0]?.images?.[0] || (db.products?.[0] as any)?.image) || sanitizeImageUrl(industryDefaults.aboutImage) || LOCAL_PRODUCT_PLACEHOLDER_PATH;

  return (
    <div className="space-y-16 py-12 pb-24 bg-white text-slate-800 font-sans text-left max-w-7xl mx-auto px-4">
      {/* Header */}
      {showHeader && (
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <span className="inline-flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 text-emerald-700 px-4 py-1.5 rounded-full text-[10px] font-bold tracking-widest uppercase">
            {renderLocal(db.config.aboutPageTag) || renderLocal(industryDefaults.aboutPageTag)}
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight">
            {renderLocal(db.config.aboutTitle) || renderLocal(industryDefaults.aboutTitle)}
          </h2>
          <p className="text-xs text-slate-500 leading-relaxed font-medium">
            {renderLocal(db.config.tagline) || renderLocal(db.config.aboutFocusDesc) || renderLocal(industryDefaults.tagline)}
          </p>
        </div>
      )}

      {(showStory || showValues || showImage) && (
        <div className={`grid grid-cols-1 ${showImage && (showStory || showValues) ? 'lg:grid-cols-12' : 'lg:grid-cols-1'} gap-12 items-center`}>
          {(showStory || showValues) && (
            <div className={`${showImage ? 'lg:col-span-6' : 'lg:col-span-12 max-w-3xl mx-auto'} space-y-6 text-slate-600 text-xs leading-relaxed`}>
              {showStory && (
                <>
                  <p className="text-sm font-bold text-slate-800 leading-relaxed border-l-4 border-emerald-600 pl-4">
                    {renderLocal(db.config.aboutFocusDesc) || renderLocal(industryDefaults.aboutFocusDesc)}
                  </p>
                  <p className="whitespace-pre-line text-slate-600 leading-relaxed">
                    {renderLocal(db.config.aboutText) || renderLocal(industryDefaults.aboutText)}
                  </p>
                </>
              )}

              {showValues && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100">
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 flex gap-3">
                    <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-bold text-xs text-slate-800">
                        {renderLocal(db.config.aboutAward1Title) || renderLocal(industryDefaults.aboutAward1Title)}
                      </h4>
                      <p className="text-[10px] text-slate-500 mt-0.5">
                        {renderLocal(db.config.aboutAward1Desc) || renderLocal(industryDefaults.aboutAward1Desc)}
                      </p>
                    </div>
                  </div>

                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 flex gap-3">
                    <Leaf className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-bold text-xs text-slate-800">
                        {renderLocal(db.config.aboutAward2Title) || renderLocal(industryDefaults.aboutAward2Title)}
                      </h4>
                      <p className="text-[10px] text-slate-500 mt-0.5">
                        {renderLocal(db.config.aboutAward2Desc) || renderLocal(industryDefaults.aboutAward2Desc)}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {showImage && (
            <div className={`${(showStory || showValues) ? 'lg:col-span-6' : 'lg:col-span-8 mx-auto'}`}>
              <div className="aspect-video sm:aspect-[4/3] bg-slate-100 rounded-3xl overflow-hidden border border-slate-200/80 shadow-md">
                <img
                  src={getOptimizedImageUrl(rawAboutImg, renderLocal(db.config.title) || renderLocal(industryDefaults.title), isLowBandwidth, 900)}
                  srcSet={getOptimizedSrcSet(rawAboutImg, renderLocal(db.config.title) || renderLocal(industryDefaults.title), isLowBandwidth, [450, 900, 1200])}
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  alt={renderLocal(db.config.title) || renderLocal(industryDefaults.title)}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={handleImageFallbackError}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
