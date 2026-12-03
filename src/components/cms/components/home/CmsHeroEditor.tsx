import React, { useState, useEffect } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { StoreDatabase } from '../../../../types';
import { ConfigService } from '../../../../services/configService';
import { HeroSliderStatusCard } from './hero/HeroSliderStatusCard';
import { HeroCarouselSlidesEditor } from './hero/HeroCarouselSlidesEditor';
import { StaticHeroBannerForm } from './hero/StaticHeroBannerForm';
import { getIndustryFooterDefaults } from '../../../../utils/industry/industryFooterDefaults';
import { getIndustryContentDefaults } from '../../../../data/industry-profiles/industryContentDefaults';
import { generateSlideId } from '../../../../utils/idGenerator';

interface CmsHeroEditorProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  cmsExpandOtherLangs: boolean;
  onTranslateField: (field: string) => void;
  translatingFields: Record<string, boolean>;
}

export const CmsHeroEditor: React.FC<CmsHeroEditorProps> = ({
  db,
  onSaveDb,
  cmsExpandOtherLangs,
  onTranslateField,
  translatingFields
}) => {
  const [sliderStatus, setSliderStatus] = useState<any>(null);
  const [, setLoadingStatus] = useState(false);
  const [statusActionMsg, setStatusActionMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const isSuperAdmin = typeof window !== 'undefined' && sessionStorage.getItem('isSuperAdminLoggedIn') === 'true';

  const [slides, setSlides] = useState<any[]>(() => (
    Array.isArray(db.config.heroSlides) ? db.config.heroSlides : []
  ));
  const [isSavingSlides, setIsSavingSlides] = useState(false);
  const [isSavingStaticHero, setIsSavingStaticHero] = useState(false);

  const fetchSliderStatus = async () => {
    try {
      setLoadingStatus(true);
      const res = await fetch('/api/v1/slider/status');
      const data = await res.json();
      if (res.ok && data.success) {
        setSliderStatus(data);
        if (Array.isArray(data.slides) && data.slides.length > 0) {
          setSlides(data.slides);
        }
      }
    } catch {
      // Fallback to db.config
    } finally {
      setLoadingStatus(false);
    }
  };

  useEffect(() => {
    fetchSliderStatus();
  }, []);

  const handleSliderAction = async (endpoint: string, fallbackErr: string, confirmMsg?: string) => {
    if (confirmMsg && !window.confirm(confirmMsg)) return;
    setStatusActionMsg(null);
    try {
      const token = sessionStorage.getItem('csrlmpToken');
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        credentials: 'include'
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setStatusActionMsg({ text: data.message, type: 'success' });
        fetchSliderStatus();
      } else {
        setStatusActionMsg({ text: data.message || fallbackErr, type: 'error' });
      }
    } catch (err: any) {
      setStatusActionMsg({ text: err.message, type: 'error' });
    }
  };

  const handleSaveStaticHero = async () => {
    setIsSavingStaticHero(true);
    setStatusActionMsg(null);
    try {
      const updateData = {
        heroBadge: db.config.heroBadge,
        title: db.config.title,
        description: db.config.description,
        heroBtnPrimary: db.config.heroBtnPrimary,
        heroBtnSecondary: db.config.heroBtnSecondary,
        heroBannerImage: db.config.heroBannerImage
      };
      await ConfigService.saveStoreConfig(updateData);
      setStatusActionMsg({ text: 'Static Hero headline and banner saved successfully!', type: 'success' });
      setTimeout(() => setStatusActionMsg(null), 4000);
    } catch (err: any) {
      setStatusActionMsg({ text: 'Failed to save hero banner: ' + err.message, type: 'error' });
    } finally {
      setIsSavingStaticHero(false);
    }
  };

  const handleAddSlide = () => {
    const activeInd = db.config?.industry || db.config?.industrySector;
    const footerDefaults = getIndustryFooterDefaults(activeInd, db.config?.title);
    const contentDefaults = getIndustryContentDefaults(activeInd);
    const templateSlide = footerDefaults.heroSlides?.[0];
    const newSlide = {
      id: generateSlideId(),
      title: templateSlide?.title || contentDefaults.title,
      subtitle: templateSlide?.subtitle || contentDefaults.heroSubtext,
      bgImage: templateSlide?.bgImage || contentDefaults.heroBannerImage || '/images/placeholder-product.svg',
      ctaText: templateSlide?.ctaText || contentDefaults.heroBtnPrimary,
      ctaLink: '#catalog',
      order: slides.length,
      enabled: true
    };
    setSlides([...slides, newSlide]);
  };

  const handleMoveSlide = (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= slides.length) return;
    const newSlides = [...slides];
    const [moved] = newSlides.splice(index, 1);
    newSlides.splice(targetIdx, 0, moved);
    setSlides(newSlides.map((s, idx) => ({ ...s, order: idx })));
  };

  const handleToggleSlide = (index: number) => {
    const newSlides = [...slides];
    newSlides[index] = { ...newSlides[index], enabled: newSlides[index].enabled === false };
    setSlides(newSlides);
  };

  const handleDeleteSlide = (index: number) => {
    if (!window.confirm('Delete this slide?')) return;
    setSlides(slides.filter((_, idx) => idx !== index).map((s, idx) => ({ ...s, order: idx })));
  };

  const handleSaveSlides = async () => {
    setIsSavingSlides(true);
    setStatusActionMsg(null);
    try {
      const token = sessionStorage.getItem('csrlmpToken');
      const res = await fetch('/api/v1/slider/slides', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        credentials: 'include',
        body: JSON.stringify({ slides })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setStatusActionMsg({ text: 'Hero slides updated and persisted successfully!', type: 'success' });
        onSaveDb({
          ...db,
          config: {
            ...db.config,
            heroSlides: data.slides,
            heroSliderEnabled: true
          }
        });
        setTimeout(() => setStatusActionMsg(null), 4000);
      } else {
        setStatusActionMsg({ text: data.message || data.error || 'Failed to save slides.', type: 'error' });
      }
    } catch (err: any) {
      setStatusActionMsg({ text: 'Error saving slides: ' + err.message, type: 'error' });
    } finally {
      setIsSavingSlides(false);
    }
  };

  const entitlementStatus = sliderStatus?.entitlementStatus || db.config.heroSliderEntitlementStatus || 'none';
  const isEntitled = sliderStatus?.isEntitled ?? (entitlementStatus === 'active');
  const trialEndsAt = sliderStatus?.trialEndsAt || db.config.heroSliderTrialEndsAt;
  const daysRemaining = sliderStatus?.daysRemaining ?? (trialEndsAt ? Math.max(0, Math.ceil((new Date(trialEndsAt).getTime() - Date.now()) / (86400 * 1000))) : 0);

  return (
    <div className="space-y-6 text-left font-sans">
      {statusActionMsg && (
        <div className={`p-4 rounded-2xl flex items-center gap-2.5 text-xs font-semibold ${
          statusActionMsg.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-800 border border-rose-200'
        }`}>
          {statusActionMsg.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> : <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />}
          <span>{statusActionMsg.text}</span>
        </div>
      )}

      <HeroSliderStatusCard
        isEntitled={isEntitled}
        entitlementStatus={entitlementStatus}
        isSuperAdmin={isSuperAdmin}
        daysRemaining={daysRemaining}
        trialEndsAt={trialEndsAt}
        onRequestUpgrade={() => handleSliderAction('/api/v1/slider/request-upgrade', 'Request failed.')}
        onApproveTrial={() => handleSliderAction('/api/v1/slider/approve', 'Approval failed.')}
        onRevokeTrial={() => handleSliderAction('/api/v1/slider/revoke', 'Revocation failed.', 'Are you sure you want to revoke the Hero Slider entitlement?')}
      />

      {isEntitled && (
        <HeroCarouselSlidesEditor
          slides={slides}
          setSlides={setSlides}
          isSavingSlides={isSavingSlides}
          onAddSlide={handleAddSlide}
          onMoveSlide={handleMoveSlide}
          onToggleSlide={handleToggleSlide}
          onDeleteSlide={handleDeleteSlide}
          onSaveSlides={handleSaveSlides}
        />
      )}

      <StaticHeroBannerForm
        db={db}
        onSaveDb={onSaveDb}
        cmsExpandOtherLangs={cmsExpandOtherLangs}
        onTranslateField={onTranslateField}
        translatingFields={translatingFields}
        isSavingStaticHero={isSavingStaticHero}
        onSaveStaticHero={handleSaveStaticHero}
      />
    </div>
  );
};
