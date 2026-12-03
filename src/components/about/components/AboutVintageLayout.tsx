import React, { useState } from 'react';
import { Scroll, Award, ShieldCheck, BookOpen, Clock, Check, Sparkles } from 'lucide-react';
import { AboutPageProps } from '../types';
import { getOptimizedImageUrl, getOptimizedSrcSet, getIsLowBandwidthMode, handleImageFallbackError } from '../../../utils/lowBandwidthHelper';
import { sanitizeImageUrl, LOCAL_PRODUCT_PLACEHOLDER_PATH } from '../../../utils/image/imagePlaceholder';
import { getIndustryContentDefaults } from '../../../data/industry-profiles/industryContentDefaults';
import { getIndustryFooterDefaults } from '../../../utils/industry/industryFooterDefaults';

export function AboutVintageLayout({ db, renderLocal, primaryColor }: AboutPageProps) {
  const sections = db.config.pageSections?.about;
  const showHeader = sections?.header !== false;
  const showStory = sections?.story !== false;
  const showValues = sections?.values !== false;
  const showImage = sections?.image !== false;

  const [activeTab, setActiveTab] = useState<'heritage' | 'pharmacopeia' | 'provenance'>('heritage');

  const industryDefaults = getIndustryContentDefaults(db.config?.industry || db.config?.industrySector);
  const footerDefaults = getIndustryFooterDefaults(db.config?.industry || db.config?.industrySector, db.config?.title, db.config?.trustPillars);
  const brandColor = primaryColor || '#78350f';
  const isLowBandwidth = getIsLowBandwidthMode();
  const rawAboutImg = sanitizeImageUrl(db.config.aboutImage) || sanitizeImageUrl(db.config.aboutImageUrl) || sanitizeImageUrl(db.products?.[0]?.images?.[0] || (db.products?.[0] as any)?.image) || sanitizeImageUrl(industryDefaults.aboutImage) || LOCAL_PRODUCT_PLACEHOLDER_PATH;

  return (
    <div className="space-y-16 py-12 pb-24 bg-[#FAF6EE] dark:bg-[#18120c] text-amber-950 dark:text-amber-100 font-serif text-left max-w-7xl mx-auto px-4 sm:px-6 transition-colors">
      {/* Header with Antique Parchment Styling */}
      {showHeader && (
        <div className="text-center max-w-3xl mx-auto space-y-4 border-b-2 border-double border-amber-900/20 dark:border-amber-700/30 pb-8">
          <div className="inline-flex items-center gap-2 bg-amber-100 dark:bg-amber-950/70 border border-amber-800/30 text-amber-900 dark:text-amber-300 px-4 py-1.5 rounded-none text-[10px] font-sans font-bold tracking-widest uppercase">
            <Scroll className="w-3.5 h-3.5 text-amber-800 dark:text-amber-400" />
            <span>{renderLocal(db.config.aboutPageTag) || renderLocal(industryDefaults.aboutPageTag)}</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-amber-950 dark:text-amber-50 tracking-tight leading-tight">
            {renderLocal(db.config.aboutTitle) || renderLocal(industryDefaults.aboutTitle)}
          </h1>
          <p className="text-xs sm:text-sm text-amber-900/80 dark:text-amber-200/80 font-sans leading-relaxed max-w-2xl mx-auto">
            {renderLocal(db.config.tagline) || renderLocal(db.config.aboutFocusDesc) || renderLocal(industryDefaults.tagline)}
          </p>
        </div>
      )}

      {/* Modular Tabbed Navigation for Concepts */}
      <div className="flex justify-center border-b border-amber-900/15 dark:border-amber-800/30 pb-3 gap-2 sm:gap-4 font-sans text-xs">
        <button
          type="button"
          onClick={() => setActiveTab('heritage')}
          className={`px-4 py-2 font-bold uppercase tracking-wider transition border-b-2 cursor-pointer ${
            activeTab === 'heritage'
              ? 'border-amber-900 text-amber-950 dark:text-amber-200 dark:border-amber-400 font-black'
              : 'border-transparent text-amber-800/60 dark:text-amber-400/60 hover:text-amber-900'
          }`}
        >
          I. Trade Heritage
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('pharmacopeia')}
          className={`px-4 py-2 font-bold uppercase tracking-wider transition border-b-2 cursor-pointer ${
            activeTab === 'pharmacopeia'
              ? 'border-amber-900 text-amber-950 dark:text-amber-200 dark:border-amber-400 font-black'
              : 'border-transparent text-amber-800/60 dark:text-amber-400/60 hover:text-amber-900'
          }`}
        >
          II. Quality Doctrines
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('provenance')}
          className={`px-4 py-2 font-bold uppercase tracking-wider transition border-b-2 cursor-pointer ${
            activeTab === 'provenance'
              ? 'border-amber-900 text-amber-950 dark:text-amber-200 dark:border-amber-400 font-black'
              : 'border-transparent text-amber-800/60 dark:text-amber-400/60 hover:text-amber-900'
          }`}
        >
          III. Operations & Hub
        </button>
      </div>

      {/* Main Grid */}
      {(showStory || showValues || showImage) && (
        <div className={`grid grid-cols-1 ${showImage && (showStory || showValues) ? 'lg:grid-cols-12' : 'lg:grid-cols-1'} gap-12 items-center`}>
          {(showStory || showValues) && (
            <div className={`${showImage ? 'lg:col-span-7' : 'lg:col-span-12 max-w-4xl mx-auto'} space-y-8 text-xs sm:text-sm leading-relaxed`}>
              
              {activeTab === 'heritage' && showStory && (
                <div className="space-y-4">
                  <div className="p-6 bg-white dark:bg-[#20170f] border border-amber-900/20 dark:border-amber-800/40 shadow-xs space-y-2">
                    <div className="flex items-center gap-2 text-amber-900 dark:text-amber-400 text-[11px] font-sans font-bold uppercase tracking-wider">
                      <Clock className="w-4 h-4 text-amber-800 dark:text-amber-400" />
                      <span>{renderLocal(footerDefaults.footerSubBand.headline)}</span>
                    </div>
                    <p className="text-sm sm:text-base font-bold text-amber-950 dark:text-amber-100 leading-snug">
                      {renderLocal(db.config.aboutFocusDesc) || renderLocal(industryDefaults.aboutFocusDesc)}
                    </p>
                  </div>

                  <p className="whitespace-pre-line text-amber-900 dark:text-amber-200 leading-relaxed font-normal bg-[#FAF2E4] dark:bg-[#1c130b] p-6 border border-amber-900/15 dark:border-amber-900/40 font-serif">
                    {renderLocal(db.config.aboutText) || renderLocal(industryDefaults.aboutText)}
                  </p>
                </div>
              )}

              {activeTab === 'pharmacopeia' && (
                <div className="space-y-4 font-sans text-xs">
                  <div className="p-6 bg-white dark:bg-[#20170f] border border-amber-900/20 dark:border-amber-800/40 space-y-3">
                    <h3 className="font-serif font-black text-sm text-amber-950 dark:text-amber-100">Quality & Inspection Protocols</h3>
                    <p className="text-amber-800/80 dark:text-amber-300/80 leading-relaxed">
                      {renderLocal(footerDefaults.footerSubBand.subtext)}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                      <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-900/10">
                        <span className="font-bold block text-amber-900 dark:text-amber-200">{renderLocal(db.config.aboutAward1Title) || renderLocal(industryDefaults.aboutAward1Title)}</span>
                        <span className="text-[11px] text-amber-700 dark:text-amber-400">{renderLocal(db.config.aboutAward1Desc) || renderLocal(industryDefaults.aboutAward1Desc)}</span>
                      </div>
                      <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-900/10">
                        <span className="font-bold block text-amber-900 dark:text-amber-200">{renderLocal(db.config.aboutAward2Title) || renderLocal(industryDefaults.aboutAward2Title)}</span>
                        <span className="text-[11px] text-amber-700 dark:text-amber-400">{renderLocal(db.config.aboutAward2Desc) || renderLocal(industryDefaults.aboutAward2Desc)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'provenance' && (
                <div className="space-y-4 font-sans text-xs">
                  <div className="p-6 bg-white dark:bg-[#20170f] border border-amber-900/20 dark:border-amber-800/40 space-y-3">
                    <h3 className="font-serif font-black text-sm text-amber-950 dark:text-amber-100">{renderLocal(footerDefaults.contactOfficeTitle)}</h3>
                    <p className="text-amber-800/80 dark:text-amber-300/80 leading-relaxed">
                      {renderLocal(db.config.footerDescription) || renderLocal(footerDefaults.footerDescription)}
                    </p>
                    <div className="p-3 bg-[#FAF2E4] dark:bg-[#1c130b] border border-amber-900/15 font-mono text-[11px] text-amber-900 dark:text-amber-300">
                      Operations Hub: {db.config.contactAddress || db.config.address || industryDefaults.contactAddress}
                    </div>
                  </div>
                </div>
              )}

              {showValues && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 font-sans">
                  <div className="bg-white dark:bg-[#20170f] p-5 border border-amber-900/20 dark:border-amber-800/40 space-y-2">
                    <div className="w-9 h-9 bg-amber-900 text-amber-50 flex items-center justify-center font-bold">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <h4 className="font-bold text-xs text-amber-950 dark:text-amber-100">
                      {renderLocal(db.config.aboutAward1Title) || renderLocal(industryDefaults.aboutAward1Title)}
                    </h4>
                    <p className="text-[11px] text-amber-800/80 dark:text-amber-300/80 leading-relaxed">
                      {renderLocal(db.config.aboutAward1Desc) || renderLocal(industryDefaults.aboutAward1Desc)}
                    </p>
                  </div>

                  <div className="bg-white dark:bg-[#20170f] p-5 border border-amber-900/20 dark:border-amber-800/40 space-y-2">
                    <div className="w-9 h-9 bg-amber-900 text-amber-50 flex items-center justify-center font-bold">
                      <Award className="w-5 h-5" />
                    </div>
                    <h4 className="font-bold text-xs text-amber-950 dark:text-amber-100">
                      {renderLocal(db.config.aboutAward2Title) || renderLocal(industryDefaults.aboutAward2Title)}
                    </h4>
                    <p className="text-[11px] text-amber-800/80 dark:text-amber-300/80 leading-relaxed">
                      {renderLocal(db.config.aboutAward2Desc) || renderLocal(industryDefaults.aboutAward2Desc)}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {showImage && (
            <div className={`${(showStory || showValues) ? 'lg:col-span-5' : 'lg:col-span-8 mx-auto'}`}>
              <div className="aspect-[4/5] bg-amber-100 rounded-none overflow-hidden border-4 border-double border-amber-900/30 shadow-md relative">
                <img
                  src={getOptimizedImageUrl(rawAboutImg, renderLocal(db.config.title) || renderLocal(industryDefaults.title), isLowBandwidth, 900)}
                  srcSet={getOptimizedSrcSet(rawAboutImg, renderLocal(db.config.title) || renderLocal(industryDefaults.title), isLowBandwidth, [450, 900, 1200])}
                  sizes="(max-width: 1024px) 100vw, 45vw"
                  alt={renderLocal(db.config.title) || renderLocal(industryDefaults.title)}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={handleImageFallbackError}
                  className="w-full h-full object-cover sepia-25"
                />
                <div className="absolute bottom-4 left-4 right-4 bg-[#FAF6EE]/95 dark:bg-[#18120c]/95 p-3.5 border border-amber-900/30 text-amber-950 dark:text-amber-100 font-sans">
                  <p className="text-[10px] font-mono uppercase tracking-wider text-amber-800 dark:text-amber-400">{renderLocal(db.config.aboutPageTag) || renderLocal(industryDefaults.aboutPageTag)}</p>
                  <p className="text-xs font-serif font-bold mt-0.5">{renderLocal(db.config.title) || renderLocal(industryDefaults.title)}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
