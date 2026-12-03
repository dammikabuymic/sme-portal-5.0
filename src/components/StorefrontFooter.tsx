import React from 'react';
import { StoreDatabase } from '../types';
import { PUBLIC_TRANSLATIONS } from '../utils/translations';
import { ShieldCheck, Truck, MessageSquare, Leaf, Heart, Award, KeyRound, Sparkles } from 'lucide-react';
import { getContentWidthClass } from '../utils/themeController';
import { getIndustryFooterDefaults } from '../utils/industry/industryFooterDefaults';
import { FooterSocialLinks } from './footer/FooterSocialLinks';
import { FooterNewsletterColumn } from './footer/FooterNewsletterColumn';
import { resolveTemplateRenderArchetype } from '../utils/templateHelper';

interface StorefrontFooterProps {
  db: StoreDatabase;
  renderLocal: (str: any) => string;
  footerBg: string;
  layout: string;
  lang: 'en' | 'si' | 'ta';
  setActivePage?: (page: 'home' | 'shop' | 'about' | 'contact') => void;
  setSelectedCategory?: (catId: string) => void;
  onSubscribeNewsletter?: (email: string) => void;
  onAdminToggle?: () => void;
  onServiceToggle?: () => void;
}

export default function StorefrontFooter({
  db,
  renderLocal,
  footerBg,
  layout,
  lang,
  setActivePage,
  setSelectedCategory,
  onAdminToggle,
  onServiceToggle
}: StorefrontFooterProps) {
  const t = (key: string) => PUBLIC_TRANSLATIONS[key]?.[lang] || PUBLIC_TRANSLATIONS[key]?.['en'] || '';

  const normLayout = resolveTemplateRenderArchetype(layout, db?.siteTemplates);
  const isMinimalist = normLayout === 'minimalist';
  const isSage = normLayout === 'sage';
  const isSpice = normLayout === 'spice';
  const isGold = normLayout === 'gold';
  const isNordic = normLayout === 'nordic';
  const isAmber = normLayout === 'amber';
  const isRoyal = normLayout === 'royal';
  const isOcean = normLayout === 'ocean';
  const isVintage = normLayout === 'vintage';

  const openExternalSafely = (rawUrl: string) => {
    const trimmed = rawUrl.trim();
    if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) return;
    const a = document.createElement('a');
    a.href = trimmed;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.click();
  };

  const computedBg = (
    isMinimalist ? 'bg-zinc-950 text-zinc-200 border-t border-zinc-800' :
    isSage ? 'bg-[#0F291F] text-emerald-50 border-t border-emerald-900/40' :
    isSpice ? 'bg-[#15100D] text-amber-50/95 border-t border-amber-900/30' :
    isGold ? 'bg-[#11100E] text-stone-100 border-t border-amber-500/20' :
    isNordic ? 'bg-[#111613] text-stone-100 border-t border-emerald-950' :
    isAmber ? 'bg-[#0D0C0A] text-amber-50 border-t border-amber-500/20 font-mono' :
    isRoyal ? 'bg-[#140F0C] text-amber-50 border-t border-amber-800/30 font-serif' :
    isOcean ? 'bg-[#08131B] text-sky-50 border-t border-sky-900/40' :
    isVintage ? 'bg-[#16110D] text-amber-50 border-t border-amber-900/30 font-serif' :
    (footerBg && footerBg !== 'bg-slate-900' ? footerBg : 'bg-[#0B1110] text-slate-100 border-t border-emerald-950')
  );

  const renderBadgeIcon = (iconName?: string) => {
    switch (iconName) {
      case 'Truck': return <Truck className="w-5 h-5" />;
      case 'ShieldCheck': return <ShieldCheck className="w-5 h-5" />;
      case 'MessageSquare': return <MessageSquare className="w-5 h-5" />;
      case 'Award': return <Award className="w-5 h-5" />;
      case 'Heart': return <Heart className="w-5 h-5" />;
      case 'Leaf':
      default:
        return <Leaf className="w-5 h-5" />;
    }
  };

  const footerDefaults = getIndustryFooterDefaults(
    db.config?.industry || db.config?.industrySector,
    db.config?.title,
    db.config?.trustPillars
  );

  const trustBadges = (db.config.footerTrustBadges && db.config.footerTrustBadges.length > 0)
    ? db.config.footerTrustBadges.filter(b => b.enabled !== false)
    : (db.config.trustPillars && db.config.trustPillars.length > 0
      ? db.config.trustPillars.filter((b: any) => b.enabled !== false)
      : footerDefaults.footerTrustBadges);

  const quickLinks = (db.config.footerQuickLinks && db.config.footerQuickLinks.length > 0)
    ? db.config.footerQuickLinks.filter(item => item.enabled !== false)
    : (db.config.menuManager && db.config.menuManager.length > 0)
      ? db.config.menuManager.filter(m => m.enabled !== false).map(m => ({
          id: m.id,
          title: m.name,
          page: m.id as 'home' | 'shop' | 'about' | 'contact',
          enabled: true
        }))
      : [
          { id: 'home', title: t('home') || 'Home', page: 'home' as const, enabled: true },
          { id: 'shop', title: t('all_products') || 'Shop', page: 'shop' as const, enabled: true },
          { id: 'about', title: t('about_us') || 'About Us', page: 'about' as const, enabled: true },
          { id: 'contact', title: t('contact_us') || 'Contact Us', page: 'contact' as const, enabled: true }
        ];

  const policies = (db.config.footerPolicies && db.config.footerPolicies.length > 0)
    ? db.config.footerPolicies
    : footerDefaults.footerPolicies;

  const brandTitle = renderLocal(db.config.title) || renderLocal(footerDefaults.footerText) || '';
  const cleanTitle = renderLocal(db.config.title) || 'Storefront';
  const brandInitials = (() => {
    const parts = cleanTitle.trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return cleanTitle.substring(0, 2).toUpperCase() || 'ST';
  })();

  const copyrightNotice = db.config.footerText
    ? renderLocal(db.config.footerText)
    : renderLocal(footerDefaults.footerText) || `© ${new Date().getFullYear()} ${cleanTitle}. ${t('all_rights_reserved')}`;

  return (
    <footer className={`${computedBg} text-sm font-sans pt-8 md:pt-12 pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] md:pb-8 transition-colors`}>
      <div className={`${getContentWidthClass(db.config?.maxDesktopContentWidth)} px-4 sm:px-6 lg:px-8 space-y-6 md:space-y-10`}>
        {(db.config.footerSubBand?.enabled !== false) && (() => {
          const subBand = db.config.footerSubBand || footerDefaults.footerSubBand;
          return (
          <div className="bg-white/5 border border-white/10 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-left">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-10 h-10 rounded-xl bg-white/10 text-white flex items-center justify-center shrink-0 border border-white/15"
              >
                <Sparkles className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h4 className="font-bold text-white text-sm sm:text-base leading-snug">
                  {renderLocal(subBand.headline) || renderLocal(footerDefaults.footerSubBand.headline)}
                </h4>
                <p className="text-xs text-slate-300/80 mt-0.5 leading-relaxed">
                  {renderLocal(subBand.subtext) || renderLocal(footerDefaults.footerSubBand.subtext)}
                </p>
              </div>
            </div>
            {subBand.buttonText && (
              <button
                type="button"
                onClick={() => {
                  const link = subBand?.buttonLink;
                  if (link && link.startsWith('http')) {
                    openExternalSafely(link);
                  } else if (link && ['home', 'shop', 'about', 'contact'].includes(link)) {
                    if (link === 'shop' && setSelectedCategory) setSelectedCategory('all');
                    if (setActivePage) setActivePage(link as any);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  } else if (setActivePage) {
                    if (setSelectedCategory) setSelectedCategory('all');
                    setActivePage('shop');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }
                }}
                style={{ backgroundColor: 'var(--color-primary, #059669)' }}
                className="px-4 py-2.5 rounded-xl hover:brightness-110 text-white text-xs font-bold transition shrink-0 cursor-pointer shadow-sm border border-white/15"
              >
                {renderLocal(subBand.buttonText)}
              </button>
            )}
          </div>
          );
        })()}

        {trustBadges.length > 0 && (() => {
          const lgGridColsMap: Record<number, string> = {
            1: 'lg:grid-cols-1',
            2: 'lg:grid-cols-2',
            3: 'lg:grid-cols-3',
            4: 'lg:grid-cols-4'
          };
          const lgColsClass = lgGridColsMap[Math.min(trustBadges.length, 4)] || 'lg:grid-cols-4';
          return (
            <div className={`grid grid-cols-1 sm:grid-cols-2 ${lgColsClass} gap-4 md:gap-6 pb-6 md:pb-10 border-b border-white/10`}>
              {trustBadges.map((badge, idx) => {
                const badgeTitle = renderLocal(badge.title);
                const badgeDesc = renderLocal(badge.desc);
                const colorClasses = ['text-emerald-400', 'text-amber-400', 'text-sky-400', 'text-indigo-400'];
                const colorClass = colorClasses[idx % colorClasses.length];

                return (
                  <div key={badge.id || idx} className="flex items-start gap-3">
                    <div className={`p-2.5 rounded-xl bg-white/10 ${colorClass} shrink-0`}>
                      {renderBadgeIcon(badge.icon)}
                    </div>
                    <div>
                      {badgeTitle && <h5 className="font-bold text-white tracking-tight">{badgeTitle}</h5>}
                      {badgeDesc && <p className="text-xs text-slate-400 mt-0.5">{badgeDesc}</p>}
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })()}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8">
          <div className="space-y-4 text-left">
            <div className="flex items-center gap-2.5">
              <span
                className="px-2 py-1.5 rounded-lg text-white font-extrabold text-xs border border-white/15"
                style={{ backgroundColor: 'var(--color-primary, #059669)' }}
              >
                {brandInitials}
              </span>
              <h4 className="font-bold text-lg text-white">
                {cleanTitle}
              </h4>
            </div>

            {(db.config.footerDescription || footerDefaults.footerDescription) && (
              <p className="text-xs text-slate-400 leading-relaxed font-sans">
                {renderLocal(db.config.footerDescription) || renderLocal(footerDefaults.footerDescription)}
              </p>
            )}

            <FooterSocialLinks config={db.config} />
          </div>

          <div className="space-y-4 text-left">
            <h5 className="font-bold text-white uppercase text-xs tracking-wider opacity-90">
              {renderLocal(db.config.footerQuickLinksTitle) || t('quick_pages_title') || 'Quick Navigation'}
            </h5>
            <ul className="space-y-2 text-xs text-slate-400">
              {quickLinks.map((item, idx) => (
                <li key={item.id || idx}>
                  <button
                    onClick={() => {
                      if (item.page) {
                        if (item.page === 'shop' && setSelectedCategory) {
                          setSelectedCategory('all');
                        }
                        if (setActivePage) {
                          setActivePage(item.page);
                        }
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      } else if (item.url) {
                        openExternalSafely(item.url);
                      }
                    }}
                    className="hover:text-white transition flex items-center gap-1 font-medium cursor-pointer"
                  >
                    {renderLocal(item.title)}
                  </button>
                </li>
              ))}
            </ul>

            {db.categories && db.categories.length > 0 && (
              <>
                <h5 className="font-bold text-white uppercase text-xs tracking-wider opacity-90 pt-1">
                  {renderLocal(db.config.footerCategoriesTitle) || t('product_categories_title') || 'Product Categories'}
                </h5>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {db.categories.map(cat => (
                    <button
                      key={cat.id}
                      onClick={() => {
                        if (setSelectedCategory) setSelectedCategory(cat.id);
                        if (setActivePage) setActivePage('shop');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="bg-white/5 hover:bg-white/10 px-2.5 py-1 rounded text-[10px] text-slate-300 hover:text-white transition cursor-pointer"
                    >
                      {renderLocal(cat.name)}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          <div className="space-y-4 text-left">
            <h5 className="font-bold text-white uppercase text-xs tracking-wider opacity-90">
              {renderLocal(db.config.footerPoliciesTitle) || renderLocal(footerDefaults.footerPoliciesTitle) || t('store_policies_guarantee')}
            </h5>
            <div className="space-y-3">
              {policies.map((policy, idx) => {
                const polTitle = renderLocal(policy.title);
                const polText = renderLocal(policy.text);
                return (
                  <div key={policy.id || idx} className="bg-white/5 border border-white/5 rounded-xl p-3">
                    {polTitle && <span className="font-bold text-xs text-white block">{polTitle}</span>}
                    {polText && <p className="text-[11px] text-slate-400 mt-0.5 leading-normal">{polText}</p>}
                  </div>
                );
              })}
            </div>
          </div>

          <FooterNewsletterColumn config={db.config} renderLocal={renderLocal} t={t} />
        </div>

        <div className="pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-slate-400">
          <p className="text-center sm:text-left">{copyrightNotice}</p>
          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2.5">
            <button
              type="button"
              id="footer-admin-console-btn"
              onClick={() => {
                window.scrollTo({ top: 0, behavior: 'smooth' });
                if (onAdminToggle) onAdminToggle();
              }}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.03] hover:bg-white/[0.08] border border-white/10 hover:border-white/20 text-slate-400 hover:text-slate-200 transition-colors font-medium text-[11px] cursor-pointer whitespace-nowrap"
              title="Merchant Storefront Administration Console"
            >
              <KeyRound className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>{t('admin_console_link') || 'Admin Login'}</span>
            </button>

            <button
              type="button"
              id="footer-service-console-btn"
              onClick={() => {
                window.scrollTo({ top: 0, behavior: 'smooth' });
                if (onServiceToggle) onServiceToggle();
              }}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.03] hover:bg-white/[0.08] border border-white/10 hover:border-white/20 text-slate-400 hover:text-slate-200 transition-colors font-medium text-[11px] cursor-pointer whitespace-nowrap"
              title="Central Service & System Provisioning Console"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>{t('service_console_link') || 'Service Console'}</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
