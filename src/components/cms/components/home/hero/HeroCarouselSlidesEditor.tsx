import React from 'react';
import { Layers, Plus, Save, ArrowUp, ArrowDown, Trash2 } from 'lucide-react';

interface HeroCarouselSlidesEditorProps {
  slides: any[];
  setSlides: (slides: any[]) => void;
  isSavingSlides: boolean;
  onAddSlide: () => void;
  onMoveSlide: (index: number, direction: 'up' | 'down') => void;
  onToggleSlide: (index: number) => void;
  onDeleteSlide: (index: number) => void;
  onSaveSlides: () => void;
}

export const HeroCarouselSlidesEditor: React.FC<HeroCarouselSlidesEditorProps> = ({
  slides,
  setSlides,
  isSavingSlides,
  onAddSlide,
  onMoveSlide,
  onToggleSlide,
  onDeleteSlide,
  onSaveSlides
}) => {
  return (
    <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-base font-black text-slate-800 flex items-center gap-2">
            <Layers className="w-4 h-4 text-emerald-600" />
            <span>Configured Hero Carousel Slides ({slides.length})</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">Order, toggle visibility, and update titles, imagery, and button targets.</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onAddSlide}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition cursor-pointer flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Slide</span>
          </button>
          <button
            type="button"
            onClick={onSaveSlides}
            disabled={isSavingSlides}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition cursor-pointer flex items-center gap-1.5 shadow-xs disabled:opacity-50"
          >
            {isSavingSlides ? (
              <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            <span>Save Slides</span>
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {slides.map((slide, idx) => {
          const isEnabled = slide.enabled !== false;
          return (
            <div key={slide.id || idx} className={`p-4 rounded-2xl border transition ${isEnabled ? 'bg-slate-50 border-slate-200/80' : 'bg-slate-50/50 border-slate-200/40 opacity-60'} space-y-3`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono font-bold bg-slate-200 px-2 py-0.5 rounded text-slate-700">Slide #{idx + 1}</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => onMoveSlide(idx, 'up')}
                      className="p-1 hover:bg-slate-200 rounded text-slate-600 disabled:opacity-30 cursor-pointer"
                      title="Move Up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === slides.length - 1}
                      onClick={() => onMoveSlide(idx, 'down')}
                      className="p-1 hover:bg-slate-200 rounded text-slate-600 disabled:opacity-30 cursor-pointer"
                      title="Move Down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleSlide(idx)}
                    className={`px-2 py-1 text-[10px] font-bold rounded-lg cursor-pointer transition ${isEnabled ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}
                  >
                    {isEnabled ? 'Active' : 'Disabled'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteSlide(idx)}
                    className="p-1.5 text-slate-400 hover:text-red-500 rounded-lg transition cursor-pointer"
                    title="Delete Slide"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Headline (English)</label>
                  <input
                    type="text"
                    value={typeof slide.title === 'string' ? slide.title : slide.title?.en || ''}
                    onChange={(e) => {
                      const newSlides = [...slides];
                      newSlides[idx] = { ...newSlides[idx], title: { ...(newSlides[idx].title || {}), en: e.target.value } };
                      setSlides(newSlides);
                    }}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Background Image URL</label>
                  <input
                    type="url"
                    value={slide.bgImage || ''}
                    onChange={(e) => {
                      const newSlides = [...slides];
                      newSlides[idx] = { ...newSlides[idx], bgImage: e.target.value };
                      setSlides(newSlides);
                    }}
                    placeholder="https://images.unsplash.com/..."
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Subtitle / Value Proposition</label>
                <input
                  type="text"
                  value={typeof slide.subtitle === 'string' ? slide.subtitle : slide.subtitle?.en || ''}
                  onChange={(e) => {
                    const newSlides = [...slides];
                    newSlides[idx] = { ...newSlides[idx], subtitle: { ...(newSlides[idx].subtitle || {}), en: e.target.value } };
                    setSlides(newSlides);
                  }}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">CTA Button Label</label>
                  <input
                    type="text"
                    value={typeof slide.ctaText === 'string' ? slide.ctaText : slide.ctaText?.en || ''}
                    onChange={(e) => {
                      const newSlides = [...slides];
                      newSlides[idx] = { ...newSlides[idx], ctaText: { ...(newSlides[idx].ctaText || {}), en: e.target.value } };
                      setSlides(newSlides);
                    }}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">CTA Target Link</label>
                  <input
                    type="text"
                    value={slide.ctaLink || ''}
                    onChange={(e) => {
                      const newSlides = [...slides];
                      newSlides[idx] = { ...newSlides[idx], ctaLink: e.target.value };
                      setSlides(newSlides);
                    }}
                    placeholder="#catalog or /shop"
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
