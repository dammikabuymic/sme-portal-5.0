import React, { useState } from 'react';
import { Send, CheckCircle2, Phone, Mail, MapPin } from 'lucide-react';
import { StoreDatabase } from '../../types';
import { getIndustryFooterDefaults } from '../../utils/industry/industryFooterDefaults';

interface FooterNewsletterColumnProps {
  config: StoreDatabase['config'];
  renderLocal: (str: any) => string;
  t: (key: string) => string;
}

export function FooterNewsletterColumn({ config, renderLocal, t }: FooterNewsletterColumnProps) {
  const [emailInput, setEmailInput] = useState('');
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [footerNewsletterError, setFooterNewsletterError] = useState('');

  const handleSubscribeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFooterNewsletterError('');
    const trimmed = emailInput.trim();
    if (!trimmed) return;

    try {
      const res = await fetch('/api/v1/newsletter/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmed, consent: true })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setIsSubscribed(true);
        setEmailInput('');
        setTimeout(() => {
          setIsSubscribed(false);
        }, 6000);
      } else {
        setFooterNewsletterError(data.message || 'Subscription failed');
      }
    } catch {
      setFooterNewsletterError('Network error. Please try again.');
    }
  };

  const footerDef = getIndustryFooterDefaults(config?.industry, config?.title);

  return (
    <div className="space-y-4 text-left">
      <h5 className="font-bold text-white uppercase text-xs tracking-wider opacity-90">
        {renderLocal(config.footerNewsletterTitle) || renderLocal(config.newsletterTitle) || renderLocal(footerDef.footerNewsletterTitle)}
      </h5>

      {(config.footerNewsletterDesc || config.newsletterSubtitle || footerDef.footerNewsletterDesc) && (
        <p className="text-xs text-slate-400 font-sans leading-relaxed">
          {renderLocal(config.footerNewsletterDesc) || renderLocal(config.newsletterSubtitle) || renderLocal(footerDef.footerNewsletterDesc)}
        </p>
      )}

      {isSubscribed ? (
        <div className="bg-emerald-950/80 border border-emerald-500/30 p-3 rounded-xl flex items-center gap-2 text-emerald-300 text-xs animate-fade-in">
          <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-400" />
          <span>{t('newsletter_success') || 'Thank you for subscribing!'}</span>
        </div>
      ) : (
        <form onSubmit={handleSubscribeSubmit} className="space-y-2">
          <div className="flex gap-1">
            <input
              type="email"
              required
              aria-label="Email address for newsletter"
              placeholder={t('newsletter_placeholder') || 'Enter your email address'}
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              className="flex-1 bg-white/5 border border-white/15 text-white placeholder-slate-500 rounded-lg px-2.5 py-1.5 text-xs focus:outline-hidden focus:ring-2 focus:ring-emerald-500 font-sans"
            />
            <button
              type="submit"
              aria-label={t('subscribe_btn')}
              className="bg-emerald-600 hover:bg-emerald-700 text-white p-2 rounded-lg transition shrink-0 cursor-pointer focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:outline-hidden"
              title={t('subscribe_btn')}
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
          {footerNewsletterError && (
            <p className="text-[10px] text-rose-400 font-medium">
              {footerNewsletterError}
            </p>
          )}
          {(config.footerPrivacyNote || footerDef.footerPrivacyNote || t('privacy_respect')) && (
            <p className="text-[10px] text-slate-500">
              {renderLocal(config.footerPrivacyNote) || renderLocal(footerDef.footerPrivacyNote) || t('privacy_respect')}
            </p>
          )}
        </form>
      )}

      {(config.footerContactTitle || config.contactOfficeTitle || config.contactAddress || config.contactPhone || config.contactEmail) && (
        <div className="pt-2 border-t border-white/5 space-y-1">
          <h5 className="text-[11px] font-bold text-slate-300">
            {renderLocal(config.footerContactTitle) || renderLocal(config.contactOfficeTitle) || renderLocal(footerDef.footerContactTitle)}
          </h5>
          {config.contactAddress && (
            <p className="text-[10px] text-slate-400 font-sans leading-relaxed flex items-center gap-1.5">
              <MapPin className="w-3 h-3 text-slate-500 shrink-0" />
              <span>{config.contactAddress}</span>
            </p>
          )}
          {config.contactPhone && (
            <p className="text-[10px] text-slate-400 font-sans leading-relaxed flex items-center gap-1.5">
              <Phone className="w-3 h-3 text-slate-500 shrink-0" />
              <span>{config.contactPhone}</span>
            </p>
          )}
          {config.contactEmail && (
            <p className="text-[10px] text-slate-400 font-sans leading-relaxed flex items-center gap-1.5">
              <Mail className="w-3 h-3 text-slate-500 shrink-0" />
              <span>{config.contactEmail}</span>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
