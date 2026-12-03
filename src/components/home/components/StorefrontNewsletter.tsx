import React, { useState } from 'react';
import { Mail, CheckCircle2, Sparkles, Send, Lock } from 'lucide-react';
import { StoreDatabase } from '../../../types';
import { getIndustryProfile } from '../../../data/industry-profiles/storefrontProfiles';
import { usePublicTranslation } from '../../../utils/translations';
import { getHomeSectionVisibilityClass, isHomeSectionVisibleAnywhere } from '../../../utils/storefrontLayoutConfig';

interface StorefrontNewsletterProps {
  db: StoreDatabase;
  renderLocal: (str: any) => string;
  layout?: string;
  primaryColor?: string;
  className?: string;
}

export function StorefrontNewsletter({
  db,
  renderLocal,
  layout = 'emerald',
  primaryColor = '#047857',
  className = ''
}: StorefrontNewsletterProps) {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [consent, setConsent] = useState(true);
  const { t, lang } = usePublicTranslation(undefined, renderLocal);

  if (!isHomeSectionVisibleAnywhere(db.config, 'newsletter')) return null;
  const visibilityClass = getHomeSectionVisibilityClass(db.config, 'newsletter', 'block');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    if (!email || !email.includes('@')) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    if (!consent) {
      setErrorMessage('Please agree to receive promotions and updates.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/v1/newsletter/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), consent: true })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setSubscribed(true);
      } else {
        setErrorMessage(data.message || 'Subscription failed. Please check your email.');
      }
    } catch {
      setErrorMessage('Network connection error. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const norm = (layout || '').toLowerCase();
  const isMinimalist = norm === 'minimalist' || norm === '2';
  const isVintage = norm === 'vintage' || norm === '10';
  const isSharp = isMinimalist || isVintage;
  const isSerif = isMinimalist || isVintage || norm === 'spice' || norm === '4' || norm === 'gold' || norm === '5' || norm === 'royal' || norm === '8';

  const darkSurfaceClass =
    isMinimalist ? 'bg-zinc-950 text-zinc-50 border border-zinc-800 rounded-none' :
    isVintage ? 'bg-[#211812] text-amber-50 border border-amber-800/40 rounded-none' :
    norm === 'royal' || norm === '8' ? 'bg-[#24120E] text-amber-50 border border-amber-500/30 rounded-2xl sm:rounded-3xl' :
    norm === 'ocean' || norm === '9' ? 'bg-[#082438] text-sky-50 border border-sky-700/40 rounded-2xl sm:rounded-3xl' :
    norm === 'nordic' || norm === '6' ? 'bg-[#162E23] text-stone-50 border border-emerald-800/40 rounded-2xl sm:rounded-3xl' :
    norm === 'sage' || norm === '3' ? 'bg-[#123B2B] text-emerald-50 border border-emerald-700/40 rounded-2xl sm:rounded-3xl' :
    norm === 'spice' || norm === '4' ? 'bg-[#361D10] text-amber-50 border border-amber-700/40 rounded-2xl sm:rounded-3xl' :
    norm === 'gold' || norm === '5' || norm === 'amber' || norm === '7' ? 'bg-[#171410] text-amber-50 border border-amber-500/30 rounded-2xl sm:rounded-3xl' :
    'bg-[#063B2B] text-white border border-emerald-800/40 rounded-2xl sm:rounded-3xl';

  const industryKey = db.config?.industry || 'spices_condiments';
  const profile = getIndustryProfile(industryKey);
  const industryName = renderLocal(profile?.name) || 'Store';
  const storeTitle = renderLocal(db.config?.title) || `Ceylon ${industryName}`;
  const couponCode = db.coupons?.[0]?.code || 'WELCOME10';
  const discountVal = db.coupons?.[0]?.discountValue || 10;

  const cfg = db.config as any;
  const clubName = renderLocal(cfg?.newsletterTag) || (lang === 'ta' ? `${industryName} VIP கிளப்` : lang === 'si' ? `${industryName} VIP සමාජය` : `${industryName} VIP Club`);
  const headline = renderLocal(cfg?.newsletterTitle) || (lang === 'ta' ? `முதல் ஆர்டரில் ${discountVal}% தள்ளுபடி பெறுங்கள்` : lang === 'si' ? `පළමු ඇණවුමෙන් ${discountVal}% වට්ටමක් ලබාගන්න` : `Unlock ${discountVal}% Off Your First ${industryName} Order`);
  const subDesc = renderLocal(cfg?.newsletterSubtitle) || t('sourcing_newsletter_desc');
  const welcomeText = renderLocal(cfg?.newsletterWelcome) || (lang === 'ta' ? `${storeTitle} VIP வட்டத்திற்கு நல்வரவு!` : lang === 'si' ? `${storeTitle} VIP කවයට සාදරයෙන් පිළිගනිමු!` : `Welcome to ${storeTitle} VIP Circle!`);

  return (
    <section className={`${visibilityClass} max-w-7xl mx-auto px-4 text-left no-print ${className}`.trim()}>
      <div className={`p-6 sm:p-12 relative overflow-hidden shadow-lg ${darkSurfaceClass}`}>
        <div className="max-w-2xl mx-auto text-center space-y-3 sm:space-y-4">
          <div className="hidden sm:inline-flex items-center gap-2 text-amber-300 text-[10px] font-mono font-semibold uppercase tracking-[0.18em]">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>{clubName}</span>
          </div>

          <h3 className={`text-xl sm:text-3xl font-bold tracking-tight ${isSerif ? 'font-serif' : ''}`}>
            {headline}
          </h3>

          <p className="text-xs sm:text-sm opacity-80 leading-relaxed line-clamp-2 sm:line-clamp-none">
            {subDesc}
          </p>

          {subscribed ? (
            <div className={`bg-emerald-500/20 border border-emerald-500/40 p-4 ${isSharp ? 'rounded-none' : 'rounded-2xl'} animate-fade-in text-center space-y-1`}>
              <div className="flex items-center justify-center gap-2 text-emerald-300 font-bold text-sm">
                <CheckCircle2 className="w-5 h-5" />
                <span>{welcomeText}</span>
              </div>
              <p className="text-xs text-emerald-100">
                Use privilege code <strong className="font-mono text-white bg-black/40 px-2 py-0.5 rounded">{couponCode}</strong> at checkout for {discountVal}% instant discount.
              </p>
            </div>
          ) : (
            <div className="space-y-3 max-w-md mx-auto">
              <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5 sm:gap-3 pt-2">
                <div className="relative flex-1">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    placeholder={t('newsletter_placeholder')}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={isSubmitting}
                    className={`w-full min-h-[44px] bg-white/10 hover:bg-white/15 focus:bg-white/20 border border-white/25 focus:border-white ${isSharp ? 'rounded-none' : 'rounded-xl'} pl-10 pr-4 py-3 text-xs text-white placeholder-slate-300/70 focus:outline-none transition`}
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={`min-h-[44px] bg-white hover:bg-amber-50 text-slate-950 font-bold text-xs px-6 py-3 ${isSharp ? 'rounded-none' : 'rounded-xl'} uppercase tracking-wider transition cursor-pointer shrink-0 flex items-center justify-center gap-2 shadow-md disabled:opacity-50`}
                >
                  {isSubmitting ? (
                    <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <span>{t('subscribe_btn')}</span>
                      <Send className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </form>

              {errorMessage && (
                <p className="text-xs font-semibold text-rose-200 bg-rose-950/60 border border-rose-800/60 px-3 py-1.5 rounded-xl text-center">
                  {errorMessage}
                </p>
              )}

              <label className="flex items-center justify-center gap-2 text-[11px] opacity-80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="rounded border-white/30 text-emerald-600 focus:ring-emerald-500"
                />
                <span>{t('newsletter_consent_label')}</span>
              </label>
            </div>
          )}

          <p className="hidden sm:inline-flex items-center justify-center gap-1.5 text-[10px] opacity-65">
            <Lock className="w-3 h-3 shrink-0" />
            <span>{t('privacy_respect')}</span>
          </p>
        </div>
      </div>
    </section>
  );
}
