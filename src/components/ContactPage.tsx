import React from 'react';
import { MapPin, Phone, Mail, Calendar, Leaf, Sparkles, ExternalLink, MessageSquare } from 'lucide-react';
import { StoreDatabase } from '../types';
import { PUBLIC_TRANSLATIONS } from '../utils/translations';
import { buildGeneralInquiryWhatsAppUrl, isWhatsAppInquiriesEnabled } from '../utils/whatsappDeepLink';
import { getContactThemeStyles } from './contact/contactThemeStyles';
import { ContactInquiryForm } from './contact/ContactInquiryForm';

interface ContactPageProps {
  db: StoreDatabase;
  layout: string;
  primaryColor: string;
  buttonClass: string;
  lang: 'en' | 'si' | 'ta';
  renderLocal: (str: any) => string;
}

export default function ContactPage({
  db,
  layout,
  primaryColor,
  buttonClass,
  lang,
  renderLocal
}: ContactPageProps) {
  const t = (key: string) => PUBLIC_TRANSLATIONS[key]?.[lang] || PUBLIC_TRANSLATIONS[key]?.['en'] || '';
  const theme = getContactThemeStyles(layout, db?.siteTemplates);

  const {
    isMinimalist,
    isSage,
    isSpice,
    isGold,
    isNordic,
    isAmber,
    isRoyal,
    isOcean,
    isVintage,
    isEmerald,
    cardClass,
    textClass,
    sectionBg,
    mapBorderClass,
    headingFontClass
  } = theme;

  const sections = db.config.pageSections?.contact;
  const showHeader = sections?.header !== false;
  const showOfficeInfo = sections?.officeInfo !== false;
  const showMap = sections?.map !== false;
  const showForm = sections?.form !== false;

  const showLeft = showOfficeInfo || showMap;
  const showRight = showForm;

  const mapAddress = (typeof db.config.contactAddress === 'string' && db.config.contactAddress.trim()) ||
                     (typeof (db.config as any).address === 'string' && (db.config as any).address.trim()) ||
                     '';
  const contactPhoneValue = (typeof db.config.contactPhone === 'string' && db.config.contactPhone.trim()) ||
                            (typeof (db.config as any).phone === 'string' && (db.config as any).phone.trim()) ||
                            '';
  const contactEmailValue = (typeof db.config.contactEmail === 'string' && db.config.contactEmail.trim()) ||
                            (typeof (db.config as any).email === 'string' && (db.config as any).email.trim()) ||
                            '';
  const rawCoords = db.config.contactMapCoords;
  const mapCoords = (typeof rawCoords === 'string'
    ? rawCoords
    : (rawCoords && typeof rawCoords === 'object' ? (rawCoords[lang] || rawCoords.en || '') : '')
  ).trim();
  const locationQuery = mapCoords || mapAddress;
  const embedUrl = locationQuery ? `https://maps.google.com/maps?q=${encodeURIComponent(locationQuery)}&t=&z=14&ie=UTF8&iwloc=&output=embed` : '';
  const externalDirectionsUrl = locationQuery ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(locationQuery)}` : '';

  return (
    <div className={`py-12 pb-24 ${sectionBg}`}>
      <div className="max-w-7xl mx-auto px-4 space-y-12">
        {showHeader && (
          <div className="text-center max-w-2xl mx-auto space-y-4">
            {isMinimalist && (
              <span className="text-[10px] font-black uppercase tracking-widest bg-slate-900 text-white px-3 py-1 inline-block">
                {renderLocal(db.config.contactWelcomeTag) || '02 / COMMUNICATIONS'}
              </span>
            )}
            {isSage && (
              <span className="inline-flex items-center gap-1 bg-[#d8e0da] text-[#1c352d] px-4 py-1.5 rounded-full text-[10px] font-bold tracking-wider uppercase border border-[#b2c8bb]">
                <Leaf className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                <span>{renderLocal(db.config.contactWelcomeTag) || 'AYUBOWAN GREETING'}</span>
              </span>
            )}
            {isSpice && (
              <span className="text-[10px] font-sans font-bold uppercase tracking-widest text-[#934a24] bg-[#ebdcc8]/50 px-3.5 py-1 rounded-full">
                🍂 {renderLocal(db.config.contactWelcomeTag) || t('ayubowan_greeting')}
              </span>
            )}
            {isGold && (
              <span className="inline-flex items-center gap-1 bg-slate-900 border border-amber-500/20 text-amber-400 px-4 py-1 rounded-full text-[10px] font-black tracking-widest uppercase">
                <Sparkles className="w-3.5 h-3.5 shrink-0 animate-spin-slow" />
                <span>{renderLocal(db.config.contactWelcomeTag) || 'EXCLUSIVE PORTAL'}</span>
              </span>
            )}
            {isNordic && (
              <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-800 bg-[#f3f1eb] px-3 py-1 inline-block">
                🌲 {renderLocal(db.config.contactWelcomeTag) || 'NORDIC COMMUNICATIONS'}
              </span>
            )}
            {isAmber && (
              <span className="text-[10px] font-bold uppercase tracking-widest text-amber-500 bg-amber-950/40 border border-amber-500/20 px-3 py-1 inline-block font-mono">
                ⚡ {renderLocal(db.config.contactWelcomeTag) || 'TECHNICAL GRADE TELEMETRY'}
              </span>
            )}
            {isRoyal && (
              <span className="text-[10px] font-bold uppercase tracking-widest text-amber-900 bg-[#F5E6D3] px-3 py-1 inline-block font-sans rounded-full">
                ⚜️ {renderLocal(db.config.contactWelcomeTag) || 'VIP DIPLOMATIC PORTAL'}
              </span>
            )}
            {isOcean && (
              <span className="text-[10px] font-bold uppercase tracking-widest text-sky-800 bg-sky-100 px-3 py-1 inline-block rounded-full">
                🌊 {renderLocal(db.config.contactWelcomeTag) || 'COASTAL FEEDBACK HUB'}
              </span>
            )}
            {isVintage && (
              <span className="text-[10px] font-bold uppercase tracking-widest text-amber-900 bg-amber-900/10 px-3 py-1 inline-block font-sans border border-amber-900/20">
                📜 {renderLocal(db.config.contactWelcomeTag) || 'ESTABLISHED TRADE INQUIRIES'}
              </span>
            )}
            {isEmerald && (
              <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-700">
                {renderLocal(db.config.contactWelcomeTag) || 'COMMUNICATIONS DESK'}
              </span>
            )}

            <h2 className={`text-3xl sm:text-4xl ${textClass} ${headingFontClass}`}>
              {renderLocal(db.config.contactGreetingTitle) || t('contact_greeting_title')}
            </h2>
            <p className="text-xs text-slate-500 leading-normal max-w-lg mx-auto font-sans">
              {renderLocal(db.config.contactGreetingDesc) || t('contact_greeting_desc')}
            </p>
          </div>
        )}

        {(showLeft || showRight) && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            {showLeft && (
              <div className={`${showRight ? 'lg:col-span-5' : 'lg:col-span-8 mx-auto w-full'} space-y-6`}>
                {showOfficeInfo && (
                  <div className={cardClass}>
                    <h3 className={`font-bold text-base mb-6 ${textClass} ${headingFontClass}`}>
                      {renderLocal(db.config.contactOfficeTitle) || `${renderLocal(db.config.title) || 'Enterprise'} Operational Hub`}
                    </h3>

                    <div className="space-y-6 font-sans">
                      {mapAddress && (
                        <div className="flex gap-4 items-start">
                          <div className="w-9 h-9 rounded-full bg-emerald-50 text-emerald-800 flex items-center justify-center shrink-0 mt-0.5" style={{ backgroundColor: isGold ? 'rgba(245,158,11,0.05)' : undefined, color: isGold ? '#f59e0b' : undefined }}>
                            <MapPin className="w-4.5 h-4.5" />
                          </div>
                          <div>
                            <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t('operating_location') || t('sourcing_estate')}</h4>
                            <p className={`text-xs mt-1 leading-relaxed font-medium ${isGold ? 'text-slate-300' : 'text-slate-700'}`}>
                              {mapAddress}
                            </p>
                          </div>
                        </div>
                      )}

                      {contactPhoneValue && (
                        <div className="flex gap-4 items-start">
                          <div className="w-9 h-9 rounded-full bg-emerald-50 text-emerald-800 flex items-center justify-center shrink-0 mt-0.5" style={{ backgroundColor: isGold ? 'rgba(245,158,11,0.05)' : undefined, color: isGold ? '#f59e0b' : undefined }}>
                            <Phone className="w-4.5 h-4.5" />
                          </div>
                          <div>
                            <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t('telephone_support') || 'Telephone Support'}</h4>
                            <p className={`text-xs mt-1 font-medium ${isGold ? 'text-slate-300' : 'text-slate-700'}`}>
                              {contactPhoneValue}
                            </p>
                          </div>
                        </div>
                      )}

                      {contactEmailValue && (
                        <div className="flex gap-4 items-start">
                          <div className="w-9 h-9 rounded-full bg-emerald-50 text-emerald-800 flex items-center justify-center shrink-0 mt-0.5" style={{ backgroundColor: isGold ? 'rgba(245,158,11,0.05)' : undefined, color: isGold ? '#f59e0b' : undefined }}>
                            <Mail className="w-4.5 h-4.5" />
                          </div>
                          <div>
                            <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t('email_address') || 'Email Inquiry'}</h4>
                            <p className={`text-xs mt-1 font-medium break-all ${isGold ? 'text-slate-300' : 'text-slate-700'}`}>
                              {contactEmailValue}
                            </p>
                          </div>
                        </div>
                      )}

                      <div className="flex gap-4 items-start">
                        <div className="w-9 h-9 rounded-full bg-emerald-50 text-emerald-800 flex items-center justify-center shrink-0 mt-0.5" style={{ backgroundColor: isGold ? 'rgba(245,158,11,0.05)' : undefined, color: isGold ? '#f59e0b' : undefined }}>
                          <Calendar className="w-4.5 h-4.5" />
                        </div>
                        <div>
                          <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t('working_hours') || 'Business Hours'}</h4>
                          <p className={`text-xs mt-1 leading-relaxed ${isGold ? 'text-slate-400' : 'text-slate-500'}`}>
                            {renderLocal(db.config.contactHoursDesc) || db.config.contactHours || db.config.workingHours || t('working_hours_desc')}
                          </p>
                        </div>
                      </div>

                      {isWhatsAppInquiriesEnabled(db.config) && (
                        <div className="pt-2 border-t border-slate-200/60 dark:border-slate-800">
                          <a
                            href={buildGeneralInquiryWhatsAppUrl({
                              config: db.config,
                              inquiryType: 'Direct Information / Support Inquiry',
                              topic: renderLocal(db.config.contactOfficeTitle) || 'Communications Desk',
                              additionalDetails: [
                                mapAddress ? `Location: ${mapAddress}` : '',
                                contactPhoneValue ? `Phone: ${contactPhoneValue}` : '',
                                contactEmailValue ? `Email: ${contactEmailValue}` : ''
                              ].filter(Boolean).join(' | '),
                              renderLocal
                            })}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition flex items-center justify-center gap-2 shadow-xs whitespace-nowrap focus-visible:ring-2 focus-visible:ring-emerald-400"
                          >
                            <MessageSquare className="w-4 h-4 shrink-0" />
                            <span>{t('inquire_whatsapp')}</span>
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {showMap && locationQuery && (
                  <div className={`${mapBorderClass} overflow-hidden bg-slate-100 dark:bg-slate-900 flex flex-col shadow-xs`}>
                    <div className="w-full h-60 sm:h-64 relative bg-slate-200 dark:bg-slate-800">
                      <iframe
                        title={renderLocal(db.config.contactMapTitle) || `${renderLocal(db.config.title) || 'Merchant'} Location Map`}
                        src={embedUrl}
                        className="w-full h-full border-0"
                        loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade"
                        aria-label={`Interactive Google Map showing ${mapAddress}`}
                      />
                    </div>
                    <div className="p-3.5 bg-white dark:bg-slate-900/90 border-t border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className={`text-xs font-bold truncate ${isGold ? 'text-white' : 'text-slate-800 dark:text-slate-200'}`}>
                          {renderLocal(db.config.contactMapTitle) || mapAddress}
                        </p>
                        <p className="text-[10px] text-slate-400 font-mono truncate">
                          {mapCoords ? `${mapCoords} · Verified Coordinates` : mapAddress}
                        </p>
                      </div>
                      <a
                        href={externalDirectionsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 rounded-lg transition border border-emerald-200/60 dark:border-emerald-800 shrink-0 self-start sm:self-auto cursor-pointer focus-visible:ring-2 focus-visible:ring-emerald-500"
                      >
                        <span>{t('get_directions')}</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                )}
              </div>
            )}

            {showRight && (
              <ContactInquiryForm
                db={db}
                renderLocal={renderLocal}
                theme={theme}
                showLeft={showLeft}
                primaryColor={primaryColor}
                buttonClass={buttonClass}
                t={t}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
