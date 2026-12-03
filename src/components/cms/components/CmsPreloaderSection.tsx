import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  Image as ImageIcon,
  Info,
  Layout,
  Plus,
  RefreshCw,
  Rocket,
  Save,
  Sliders,
  Sparkles,
  Trash2,
  Upload,
  X
} from 'lucide-react';
import {
  ConfigPreloaderConfig,
  ConfigPreloaderMessage,
  PreloaderTransitionStyle,
  PreloaderVisualStyle,
  StoreDatabase
} from '../../../types';
import { ConfigService } from '../../../services/configService';
import {
  PRELOADER_ARTWORK_PRESETS,
  PreloaderSnapshot,
  buildDefaultPreloaderMessages,
  buildPreloaderSnapshot,
  resolvePreloaderConfig,
  resolveSlideImageUrl,
  sanitizePreloaderImageUrl,
  sanitizePreloaderText,
  syncPreloaderSnapshotToStorage
} from '../../../utils/preloaderHelper';
import { StorefrontLaunchExperience } from '../../common/StorefrontLaunchExperience';

interface CmsPreloaderSectionProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  triggerStatus: (msg: string, type: 'success' | 'error') => void;
  cmsExpandOtherLangs?: boolean;
  activeLanguage?: 'en' | 'si' | 'ta';
  t?: (key: string) => string;
}

interface GalleryOption {
  label: string;
  group: string;
  url: string;
}

export function CmsPreloaderSection({
  db,
  onSaveDb,
  triggerStatus,
  cmsExpandOtherLangs = false,
  activeLanguage = 'en'
}: CmsPreloaderSectionProps) {
  const initialConfig = useMemo(
    () => resolvePreloaderConfig(db, activeLanguage),
    [db, activeLanguage]
  );

  const [enabled, setEnabled] = useState(initialConfig.enabled);
  const [showBrandLogo, setShowBrandLogo] = useState(initialConfig.showBrandLogo);
  const [showPortfolioChips, setShowPortfolioChips] = useState(initialConfig.showPortfolioChips);
  const [showSlideIndicators, setShowSlideIndicators] = useState(initialConfig.showSlideIndicators !== false);
  const [allowSkip, setAllowSkip] = useState(initialConfig.allowSkip);
  const [visualStyle, setVisualStyle] = useState<PreloaderVisualStyle>(initialConfig.visualStyle || 'editorial-split');
  const [transitionStyle, setTransitionStyle] = useState<PreloaderTransitionStyle>(
    initialConfig.transitionStyle || 'slide-fade'
  );
  const [rotationIntervalMs, setRotationIntervalMs] = useState(initialConfig.rotationIntervalMs);
  const [minHoldMs, setMinHoldMs] = useState(initialConfig.minHoldMs);
  const [messages, setMessages] = useState<ConfigPreloaderMessage[]>(initialConfig.messages);

  const [showMultilingual, setShowMultilingual] = useState(cmsExpandOtherLangs);
  const [openGalleryIndex, setOpenGalleryIndex] = useState<number | null>(null);
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);
  const [slideUploadErrors, setSlideUploadErrors] = useState<Record<number, string>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveBanner, setSaveBanner] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const categories = useMemo(() => {
    return Array.isArray(db.categories) ? db.categories : [];
  }, [db.categories]);

  // Aggregate selectable images from Storefront Config, Categories, Products, CMS Media Library, & Curated Artwork
  const galleryOptions: GalleryOption[] = useMemo(() => {
    const items: GalleryOption[] = [];
    const seen = new Set<string>();
    const addOption = (url: any, label: string, group: string) => {
      const clean = sanitizePreloaderImageUrl(url);
      if (clean && !seen.has(clean)) {
        seen.add(clean);
        items.push({ url: clean, label, group });
      }
    };

    for (const preset of PRELOADER_ARTWORK_PRESETS) {
      addOption(preset.url, preset.label, 'Curated Artwork');
    }

    const cfg: any = db.config || {};
    if (cfg.heroImage) addOption(cfg.heroImage, 'Store Hero Banner', 'Storefront Media');
    if (cfg.aboutImage) addOption(cfg.aboutImage, 'Brand Story Image', 'Storefront Media');

    for (const cat of categories as any[]) {
      const catName = typeof cat?.name === 'string' ? cat.name : cat?.name?.en || cat?.id || 'Category';
      addOption(cat?.image || cat?.imageUrl, catName, 'Categories');
    }

    for (const prod of (Array.isArray(db.products) ? db.products : []) as any[]) {
      const prodName = typeof prod?.name === 'string' ? prod.name : prod?.name?.en || prod?.id || 'Product';
      addOption(prod?.image || prod?.imageUrl || prod?.images?.[0], prodName, 'Catalog Products');
      if (items.length >= 24) break;
    }

    for (const media of (Array.isArray(cfg.uploadedImages) ? cfg.uploadedImages : []) as any[]) {
      const mName = typeof media?.name === 'string' ? media.name : media?.name?.en || 'Uploaded Media';
      addOption(media?.url, mName, 'Media Library');
      if (items.length >= 30) break;
    }

    return items;
  }, [db.config, db.products, categories]);

  // Build live snapshot for interactive preview on the right column
  const livePreviewSnapshot: PreloaderSnapshot = useMemo(() => {
    const draftConfig: ConfigPreloaderConfig = {
      enabled,
      showBrandLogo,
      showPortfolioChips,
      showSlideIndicators,
      allowSkip,
      visualStyle,
      transitionStyle,
      rotationIntervalMs,
      minHoldMs,
      messages,
      updatedAt: new Date().toISOString()
    };
    const draftDb: StoreDatabase = {
      ...db,
      config: {
        ...db.config,
        preloaderConfig: draftConfig
      }
    };
    return buildPreloaderSnapshot(draftDb, activeLanguage);
  }, [
    db,
    enabled,
    showBrandLogo,
    showPortfolioChips,
    showSlideIndicators,
    allowSkip,
    visualStyle,
    transitionStyle,
    rotationIntervalMs,
    minHoldMs,
    messages,
    activeLanguage
  ]);

  const handleAutoGenerate = () => {
    const generated = buildDefaultPreloaderMessages(db, activeLanguage);
    setMessages(generated);
    setOpenGalleryIndex(null);
    triggerStatus('Generated marketing slides and graphics tailored to your store.', 'success');
  };

  const handleAddMessage = () => {
    if (messages.length >= 6) {
      triggerStatus('Maximum 6 showcase slides allowed for optimal loading smoothness.', 'error');
      return;
    }
    const nextIdx = messages.length;
    const newMsg: ConfigPreloaderMessage = {
      id: `preloader-msg-${Date.now()}`,
      kicker: 'Featured Highlight',
      headline: 'Crafted to Inspire Every Visit',
      subtext: 'Small-batch favorites curated fresh for your arrival.',
      ctaLabel: 'Explore Store',
      imageUrl: resolveSlideImageUrl(undefined, db, undefined, nextIdx),
      enabled: true,
      order: nextIdx + 1
    };
    setMessages([...messages, newMsg]);
  };

  const handleRemoveMessage = (index: number) => {
    if (messages.length <= 1) {
      triggerStatus('At least one preloader showcase slide is required.', 'error');
      return;
    }
    const next = messages.filter((_, i) => i !== index).map((m, i) => ({ ...m, order: i + 1 }));
    setMessages(next);
    if (openGalleryIndex === index) setOpenGalleryIndex(null);
  };

  const handleMoveMessage = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= messages.length) return;
    const next = [...messages];
    const temp = next[index];
    next[index] = next[targetIndex];
    next[targetIndex] = temp;
    setMessages(next.map((m, i) => ({ ...m, order: i + 1 })));
    setOpenGalleryIndex(null);
  };

  const handleUpdateMessageField = (index: number, field: keyof ConfigPreloaderMessage, value: any) => {
    setMessages((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  const handleUpdateLocalizedField = (
    index: number,
    field: 'kicker' | 'headline' | 'subtext' | 'ctaLabel',
    lang: 'en' | 'si' | 'ta',
    text: string
  ) => {
    setMessages((prev) => {
      const next = [...prev];
      const cur = next[index][field];
      if (typeof cur === 'object' && cur !== null) {
        next[index] = {
          ...next[index],
          [field]: { ...cur, [lang]: text }
        };
      } else {
        next[index] = {
          ...next[index],
          [field]: { en: typeof cur === 'string' ? cur : '', [lang]: text }
        };
      }
      return next;
    });
  };

  const getLocalizedFieldVal = (val: any, lang: 'en' | 'si' | 'ta') => {
    if (!val) return '';
    if (typeof val === 'string') return lang === 'en' ? val : '';
    return val[lang] || '';
  };

  const handleSlideImageUpload = async (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setSlideUploadErrors((prev) => ({ ...prev, [index]: '' }));
    if (!file.type.startsWith('image/')) {
      setSlideUploadErrors((prev) => ({ ...prev, [index]: 'Please select a JPEG, PNG, WebP, or SVG image.' }));
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setSlideUploadErrors((prev) => ({ ...prev, [index]: 'Image file must be 10MB or smaller.' }));
      return;
    }

    setUploadingIndex(index);
    try {
      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read selected file.'));
        reader.readAsDataURL(file);
      });

      const token = sessionStorage.getItem('csrlmpToken');
      const res = await fetch('/api/v1/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        credentials: 'include',
        body: JSON.stringify({ image: base64Data, folder: 'preloader-slides' })
      });
      const data = await res.json();
      if (res.ok && data.url) {
        handleUpdateMessageField(index, 'imageUrl', data.url);
        triggerStatus(`Uploaded visual for slide #${index + 1}.`, 'success');
      } else {
        setSlideUploadErrors((prev) => ({
          ...prev,
          [index]: data.message || data.error || 'Image upload failed.'
        }));
      }
    } catch (err: any) {
      setSlideUploadErrors((prev) => ({
        ...prev,
        [index]: err?.message || 'Upload failed.'
      }));
    } finally {
      setUploadingIndex(null);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    setSaveBanner(null);

    try {
      const cleanMessages = messages.map((m, idx) => ({
        id: m.id || `preloader-msg-${idx + 1}`,
        kicker: typeof m.kicker === 'string' ? sanitizePreloaderText(m.kicker, 48) : m.kicker,
        headline: typeof m.headline === 'string' ? sanitizePreloaderText(m.headline, 95) : m.headline,
        subtext: typeof m.subtext === 'string' ? sanitizePreloaderText(m.subtext, 180) : m.subtext,
        ctaLabel: typeof m.ctaLabel === 'string' ? sanitizePreloaderText(m.ctaLabel, 40) : m.ctaLabel,
        imageUrl: sanitizePreloaderImageUrl(m.imageUrl) || undefined,
        targetCategoryId: m.targetCategoryId || undefined,
        enabled: m.enabled !== false,
        order: idx + 1
      }));

      const preloaderConfig: ConfigPreloaderConfig = {
        enabled,
        showBrandLogo,
        showPortfolioChips,
        showSlideIndicators,
        allowSkip,
        visualStyle,
        transitionStyle,
        rotationIntervalMs,
        minHoldMs,
        messages: cleanMessages,
        updatedAt: new Date().toISOString()
      };

      const updatedDb: StoreDatabase = {
        ...db,
        config: {
          ...db.config,
          preloaderConfig
        }
      };

      await ConfigService.saveStoreConfig({ preloaderConfig });
      onSaveDb(updatedDb);
      syncPreloaderSnapshotToStorage(updatedDb, activeLanguage);

      setSaveBanner({ text: 'Launch experience settings saved successfully!', type: 'success' });
      triggerStatus('Storefront preloader visuals & marketing copy saved.', 'success');
    } catch (err: any) {
      console.error('[CmsPreloaderSection] Save failed:', err);
      const errMsg = err?.message || 'Failed to save preloader configuration.';
      setSaveBanner({ text: errMsg, type: 'error' });
      triggerStatus(errMsg, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Action Header */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="p-2.5 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 rounded-2xl shrink-0">
            <Rocket className="w-6 h-6" />
          </span>
          <div className="text-left">
            <h2 className="text-xl font-black text-slate-800 dark:text-slate-100 tracking-tight">
              Storefront Launch Preloader &amp; Visual Story
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              Keep visitors intrigued while loading with serene visuals, sliding/fading transitions, and tailored marketing copy.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <button
            type="button"
            onClick={handleAutoGenerate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition border-0 cursor-pointer whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5 shrink-0" />
            <span>Auto-Generate Slides</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition shadow-xs border-0 cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Save className="w-4 h-4 shrink-0" />
            <span>{isSaving ? 'Saving...' : 'Save Preloader'}</span>
          </button>
        </div>
      </div>

      {saveBanner && (
        <div
          role="alert"
          className={`p-4 rounded-2xl flex items-center gap-2.5 text-xs font-semibold ${
            saveBanner.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800'
              : 'bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-800'
          }`}
        >
          {saveBanner.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
          )}
          <span>{saveBanner.text}</span>
        </div>
      )}

      {/* Main 2-Column Responsive Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.12fr)_minmax(360px,0.88fr)] gap-6 items-start">
        {/* Left Column: Visual Style, Motion, Behavior, & Slide Visual Editors */}
        <div className="space-y-6 min-w-0">
          {/* Visual Style & Motion */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-5 text-left">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <Layout className="w-4 h-4 text-emerald-600" />
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                Visual Layout &amp; Animation Style
              </h3>
            </div>

            <div className="space-y-3">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Graphical Presentation Layout
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  {
                    id: 'editorial-split' as PreloaderVisualStyle,
                    title: 'Editorial Split',
                    desc: 'Clean visual side-by-side with display headline'
                  },
                  {
                    id: 'cinematic-backdrop' as PreloaderVisualStyle,
                    title: 'Cinematic Backdrop',
                    desc: 'Full-frame visual with soft contrast scrim'
                  },
                  {
                    id: 'minimal-spotlight' as PreloaderVisualStyle,
                    title: 'Minimal Spotlight',
                    desc: 'Centered framed image with calm teaser copy'
                  }
                ].map((opt) => {
                  const active = visualStyle === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setVisualStyle(opt.id)}
                      className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                        active
                          ? 'bg-emerald-50/70 dark:bg-emerald-950/40 border-emerald-500 text-slate-900 dark:text-white'
                          : 'bg-slate-50/50 dark:bg-slate-800/30 border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <span className="text-xs font-bold block">{opt.title}</span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-1 leading-snug">
                        {opt.desc}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Transition Effect
                </label>
                <select
                  value={transitionStyle}
                  onChange={(e) => setTransitionStyle(e.target.value as PreloaderTransitionStyle)}
                  className="w-full text-xs font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="slide-fade">Slide &amp; Crossfade (Recommended)</option>
                  <option value="crossfade">Gentle Crossfade</option>
                  <option value="ken-burns">Slow Zoom &amp; Fade</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Slide Rotation Pace
                </label>
                <select
                  value={rotationIntervalMs}
                  onChange={(e) => setRotationIntervalMs(Number(e.target.value))}
                  className="w-full text-xs font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                >
                  <option value={1800}>1.8 seconds (Crisp)</option>
                  <option value={2600}>2.6 seconds (Balanced)</option>
                  <option value={4000}>4.0 seconds (Calm)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Load Completion Hold
                </label>
                <select
                  value={minHoldMs}
                  onChange={(e) => setMinHoldMs(Number(e.target.value))}
                  className="w-full text-xs font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                >
                  <option value={0}>Instant (Close when ready)</option>
                  <option value={1200}>Brief showcase (1.2s min)</option>
                  <option value={2000}>Extended showcase (2.0s min)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Behavior & Simplicity Toggles */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-5 text-left">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <Sliders className="w-4 h-4 text-slate-500" />
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                Display Controls &amp; Distraction Safeguards
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <label className="flex items-start gap-3 p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 cursor-pointer bg-slate-50/50 dark:bg-slate-800/30">
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={(e) => setEnabled(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 shrink-0"
                />
                <div>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                    Enable Launch Preloader
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
                    Displays branded graphical slides while the storefront loads.
                  </span>
                </div>
              </label>

              <label className="flex items-start gap-3 p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 cursor-pointer bg-slate-50/50 dark:bg-slate-800/30">
                <input
                  type="checkbox"
                  checked={showBrandLogo}
                  onChange={(e) => setShowBrandLogo(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 shrink-0"
                />
                <div>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                    Show Store Logo
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
                    Renders your header logo cleanly at the top-left corner.
                  </span>
                </div>
              </label>

              <label className="flex items-start gap-3 p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 cursor-pointer bg-slate-50/50 dark:bg-slate-800/30">
                <input
                  type="checkbox"
                  checked={showSlideIndicators}
                  onChange={(e) => setShowSlideIndicators(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 shrink-0"
                />
                <div>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                    Show Subtle Slide Dots
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
                    Minimal dots beside the loading line when multiple slides rotate.
                  </span>
                </div>
              </label>

              <label className="flex items-start gap-3 p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 cursor-pointer bg-slate-50/50 dark:bg-slate-800/30">
                <input
                  type="checkbox"
                  checked={allowSkip}
                  onChange={(e) => setAllowSkip(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 shrink-0"
                />
                <div>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                    Allow Visitor Skip Link
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
                    Keeps a quiet Skip option visible when showcase hold is active.
                  </span>
                </div>
              </label>

              <label className="flex items-start gap-3 p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 cursor-pointer bg-slate-50/50 dark:bg-slate-800/30 sm:col-span-2">
                <input
                  type="checkbox"
                  checked={showPortfolioChips}
                  onChange={(e) => setShowPortfolioChips(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 shrink-0"
                />
                <div>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                    Include Quiet Category Shortcuts (Editorial Split only)
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
                    Off by default to keep visitors focused solely on your image and teaser copy. Enable to show subtle text links for top categories.
                  </span>
                </div>
              </label>
            </div>

            <div className="flex items-center gap-2 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-200 text-xs">
              <Info className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>
                Preloader is automatically bypassed for Store Administrators, SuperAdmins, and Staff portals.
              </span>
            </div>
          </div>

          {/* Marketing Highlight Slides & Graphics Manager */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-5 text-left">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-600" />
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  Showcase Slides &amp; Graphics ({messages.length} / 6)
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowMultilingual((v) => !v)}
                  className="text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0"
                >
                  {showMultilingual ? 'Hide SI / TA' : 'Show SI / TA'}
                </button>

                <button
                  type="button"
                  onClick={handleAddMessage}
                  disabled={messages.length >= 6}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-xl text-xs font-bold transition hover:opacity-90 disabled:opacity-40 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5 shrink-0" />
                  <span>Add Slide</span>
                </button>
              </div>
            </div>

            <div className="space-y-4">
              {messages.map((msg, index) => {
                const enHeadline = typeof msg.headline === 'string' ? msg.headline : msg.headline?.en || '';
                const enKicker = typeof msg.kicker === 'string' ? msg.kicker : msg.kicker?.en || '';
                const enSubtext = typeof msg.subtext === 'string' ? msg.subtext : msg.subtext?.en || '';
                const effectiveImage = resolveSlideImageUrl(msg.imageUrl, db, msg.targetCategoryId, index);
                const isExplicitImage = Boolean(sanitizePreloaderImageUrl(msg.imageUrl));
                const isGalleryOpen = openGalleryIndex === index;
                const isUploadingSlide = uploadingIndex === index;
                const slideErr = slideUploadErrors[index];

                return (
                  <div
                    key={msg.id || index}
                    className="p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/20 space-y-4"
                  >
                    {/* Slide Controls Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-xs font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                          #{String(index + 1).padStart(2, '0')}
                        </span>
                        <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={msg.enabled !== false}
                            onChange={(e) => handleUpdateMessageField(index, 'enabled', e.target.checked)}
                            className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                          />
                          <span>Active</span>
                        </label>
                      </div>

                      <div className="flex flex-wrap items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleMoveMessage(index, 'up')}
                          disabled={index === 0}
                          aria-label="Move slide up"
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-700 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveMessage(index, 'down')}
                          disabled={index === messages.length - 1}
                          aria-label="Move slide down"
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-700 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveMessage(index)}
                          aria-label="Delete slide"
                          className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer ml-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Slide Graphic Visual Picker */}
                    <div className="grid grid-cols-1 sm:grid-cols-[160px_minmax(0,1fr)] gap-3.5 items-start p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                      <div className="aspect-[16/10] w-full rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800 relative border border-slate-200/60 dark:border-slate-700">
                        <img
                          src={effectiveImage}
                          alt={enHeadline || `Slide ${index + 1} graphic`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <div className="space-y-2.5 min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                            Slide Image {isExplicitImage ? '(Custom)' : '(Auto-Matched to Store)'}
                          </span>
                          {isExplicitImage && (
                            <button
                              type="button"
                              onClick={() => handleUpdateMessageField(index, 'imageUrl', undefined)}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 bg-transparent border-0 cursor-pointer p-0"
                            >
                              <X className="w-3 h-3" />
                              <span>Reset to Auto</span>
                            </button>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold cursor-pointer transition whitespace-nowrap">
                            <Upload className="w-3.5 h-3.5 shrink-0" />
                            <span>{isUploadingSlide ? 'Uploading...' : 'Upload Image'}</span>
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp,image/svg+xml"
                              disabled={isUploadingSlide}
                              onChange={(e) => handleSlideImageUpload(index, e)}
                              className="sr-only"
                            />
                          </label>

                          <button
                            type="button"
                            onClick={() => setOpenGalleryIndex(isGalleryOpen ? null : index)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-[11px] font-bold border-0 cursor-pointer transition whitespace-nowrap"
                          >
                            <ImageIcon className="w-3.5 h-3.5 shrink-0" />
                            <span>{isGalleryOpen ? 'Close Picker' : 'Store & Artwork Library'}</span>
                          </button>
                        </div>

                        <input
                          type="url"
                          value={msg.imageUrl || ''}
                          onChange={(e) => handleUpdateMessageField(index, 'imageUrl', e.target.value || undefined)}
                          placeholder="Paste image URL or choose from Store & Artwork Library..."
                          className="w-full text-[11px] font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                        />

                        {slideErr && (
                          <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                            {slideErr}
                          </p>
                        )}
                      </div>

                      {isGalleryOpen && (
                        <div className="sm:col-span-2 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                            <span>Select Store Visual or Curated Editorial Artwork</span>
                            <button
                              type="button"
                              onClick={() => setOpenGalleryIndex(null)}
                              className="text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 bg-transparent border-0 cursor-pointer"
                            >
                              Done
                            </button>
                          </div>
                          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2 max-h-48 overflow-y-auto pr-1">
                            {galleryOptions.map((opt) => {
                              const selected = msg.imageUrl === opt.url;
                              return (
                                <button
                                  key={opt.url}
                                  type="button"
                                  onClick={() => {
                                    handleUpdateMessageField(index, 'imageUrl', opt.url);
                                    setOpenGalleryIndex(null);
                                  }}
                                  title={`${opt.group}: ${opt.label}`}
                                  className={`group rounded-lg overflow-hidden border text-left cursor-pointer transition p-0.5 bg-white dark:bg-slate-800 ${
                                    selected
                                      ? 'border-emerald-500 ring-2 ring-emerald-500/30'
                                      : 'border-slate-200 dark:border-slate-700 hover:border-slate-400'
                                  }`}
                                >
                                  <div className="aspect-[16/10] w-full rounded-md overflow-hidden bg-slate-100 dark:bg-slate-900">
                                    <img
                                      src={opt.url}
                                      alt={opt.label}
                                      referrerPolicy="no-referrer"
                                      className="w-full h-full object-cover"
                                    />
                                  </div>
                                  <span className="block text-[10px] font-medium text-slate-600 dark:text-slate-300 truncate px-1 py-0.5">
                                    {opt.label}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Marketing Text Inputs */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                          Eyebrow Label (EN)
                        </label>
                        <input
                          type="text"
                          value={enKicker}
                          onChange={(e) => handleUpdateMessageField(index, 'kicker', e.target.value)}
                          placeholder="e.g. Inside This Season or Exclusive Perk"
                          className="w-full text-xs font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                          Matched Category Visual (Optional)
                        </label>
                        <select
                          value={msg.targetCategoryId || ''}
                          onChange={(e) => handleUpdateMessageField(index, 'targetCategoryId', e.target.value || undefined)}
                          className="w-full text-xs font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                        >
                          <option value="">General Storefront</option>
                          {categories.map((cat) => (
                            <option key={cat.id} value={cat.id}>
                              {typeof cat.name === 'string' ? cat.name : cat.name?.en || cat.id}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                        Curiosity Headline (EN)
                      </label>
                      <input
                        type="text"
                        value={enHeadline}
                        onChange={(e) => handleUpdateMessageField(index, 'headline', e.target.value)}
                        placeholder="e.g. Discover Small-Batch Ceylon Botanicals"
                        className="w-full text-xs font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                        Short Teaser Copy (EN)
                      </label>
                      <textarea
                        rows={2}
                        value={enSubtext}
                        onChange={(e) => handleUpdateMessageField(index, 'subtext', e.target.value)}
                        placeholder="e.g. Handpicked forest-garden harvests—now unveiling inside."
                        className="w-full text-xs font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>

                    {/* Multilingual SI & TA */}
                    {showMultilingual && (
                      <div className="pt-3 border-t border-slate-200/60 dark:border-slate-700/60 grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
                        <div className="space-y-2 p-2.5 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                          <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider block">
                            Sinhala (SI)
                          </span>
                          <input
                            type="text"
                            value={getLocalizedFieldVal(msg.headline, 'si')}
                            onChange={(e) => handleUpdateLocalizedField(index, 'headline', 'si', e.target.value)}
                            placeholder="Headline (Sinhala)"
                            className="w-full text-xs font-medium bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1 text-slate-800 dark:text-slate-200"
                          />
                          <input
                            type="text"
                            value={getLocalizedFieldVal(msg.subtext, 'si')}
                            onChange={(e) => handleUpdateLocalizedField(index, 'subtext', 'si', e.target.value)}
                            placeholder="Teaser (Sinhala)"
                            className="w-full text-xs font-medium bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1 text-slate-800 dark:text-slate-200"
                          />
                        </div>

                        <div className="space-y-2 p-2.5 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                          <span className="text-[10px] font-bold text-indigo-700 dark:text-indigo-400 uppercase tracking-wider block">
                            Tamil (TA)
                          </span>
                          <input
                            type="text"
                            value={getLocalizedFieldVal(msg.headline, 'ta')}
                            onChange={(e) => handleUpdateLocalizedField(index, 'headline', 'ta', e.target.value)}
                            placeholder="Headline (Tamil)"
                            className="w-full text-xs font-medium bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1 text-slate-800 dark:text-slate-200"
                          />
                          <input
                            type="text"
                            value={getLocalizedFieldVal(msg.subtext, 'ta')}
                            onChange={(e) => handleUpdateLocalizedField(index, 'subtext', 'ta', e.target.value)}
                            placeholder="Teaser (Tamil)"
                            className="w-full text-xs font-medium bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1 text-slate-800 dark:text-slate-200"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Live Animated Preview */}
        <div className="space-y-4 xl:sticky xl:top-6 min-w-0">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4 text-left">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Eye className="w-4 h-4 text-emerald-600" />
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  Live Visual Preview
                </h3>
              </div>
              <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {livePreviewSnapshot.transitionStyle} · {livePreviewSnapshot.rotationIntervalMs}ms
              </span>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Watch how visitors see your storefront opening screen while catalog data loads. Click any slide dot below to jump between visuals.
            </p>

            <div className="rounded-2xl overflow-hidden shadow-xs border border-slate-200/80 dark:border-slate-800">
              <StorefrontLaunchExperience
                snapshot={livePreviewSnapshot}
                previewMode={true}
                progressPercent={68}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
