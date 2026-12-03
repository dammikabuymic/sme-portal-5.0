import React, { useState } from 'react';
import { Check, Loader2, AlertCircle, MessageSquare } from 'lucide-react';
import { StoreDatabase } from '../../types';
import { buildGeneralInquiryWhatsAppUrl, isWhatsAppInquiriesEnabled } from '../../utils/whatsappDeepLink';
import { ContactThemeStyles } from './contactThemeStyles';

const EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

interface ContactInquiryFormProps {
  db: StoreDatabase;
  renderLocal: (str: any) => string;
  theme: ContactThemeStyles;
  showLeft: boolean;
  primaryColor: string;
  buttonClass: string;
  t: (key: string) => string;
}

export function ContactInquiryForm({
  db,
  renderLocal,
  theme,
  showLeft,
  primaryColor,
  buttonClass,
  t
}: ContactInquiryFormProps) {
  const [inquiryName, setInquiryName] = useState('');
  const [inquiryEmail, setInquiryEmail] = useState('');
  const [inquirySubject, setInquirySubject] = useState('');
  const [inquiryMsg, setInquiryMsg] = useState('');
  const [inquirySuccess, setInquirySuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const { isMinimalist, isGold, isSage, isSpice, cardClass, inputClass, textClass, labelClass, headingFontClass } = theme;

  return (
    <div className={`${cardClass} ${showLeft ? 'lg:col-span-7' : 'lg:col-span-8 mx-auto w-full'}`}>
      <h3 className={`text-base font-bold mb-6 ${textClass} ${headingFontClass}`}>{t('send_inquiry')}</h3>

      {inquirySuccess ? (
        <div
          className={`p-6 text-center space-y-3 animate-fade-in ${
            isGold
              ? 'bg-amber-950/20 border border-amber-500/20 text-amber-200'
              : isSage
              ? 'bg-[#eef3f0] border border-[#dee6e1] text-[#1c352d]'
              : isSpice
              ? 'bg-[#faf6f0] border border-[#ebdcc8] text-[#723214]'
              : isMinimalist
              ? 'bg-white border-2 border-slate-950 text-slate-950'
              : 'bg-emerald-50 border border-emerald-200 text-emerald-900'
          }`}
          style={{ borderRadius: isMinimalist ? '0px' : '20px' }}
        >
          <Check className={`w-10 h-10 mx-auto ${isGold ? 'text-amber-500' : 'text-emerald-700'}`} />
          <h4 className={`font-bold text-sm ${headingFontClass}`}>{t('inquiry_success_title')}</h4>
          <p className="text-xs leading-normal font-sans">
            {t('inquiry_success_desc')}
          </p>
          <button
            onClick={() => {
              setInquirySuccess(false);
              setInquiryName('');
              setInquiryEmail('');
              setInquirySubject('');
              setInquiryMsg('');
            }}
            className={`text-xs px-5 py-2.5 font-bold mt-2 cursor-pointer ${buttonClass}`}
            style={{ backgroundColor: primaryColor }}
          >
            {t('send_another_msg')}
          </button>
        </div>
      ) : (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setErrorMessage('');

            const trimmedName = inquiryName.trim();
            const trimmedEmail = inquiryEmail.trim();
            const trimmedMsg = inquiryMsg.trim();

            if (!trimmedName) {
              setErrorMessage('Please provide your name.');
              return;
            }
            if (!trimmedEmail) {
              setErrorMessage('Email address is required.');
              return;
            }
            if (!EMAIL_REGEX.test(trimmedEmail)) {
              setErrorMessage('Please enter a valid email format (e.g. yourname@domain.com).');
              return;
            }
            if (!trimmedMsg) {
              setErrorMessage('Please enter your inquiry message.');
              return;
            }

            setIsSubmitting(true);
            try {
              const res = await fetch('/api/inquiries', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  name: trimmedName,
                  email: trimmedEmail,
                  subject: inquirySubject.trim() || 'General Customer Inquiry',
                  message: trimmedMsg,
                  requestType: 'inquiry',
                  category: 'general'
                })
              });

              const data = await res.json().catch(() => ({}));
              if (!res.ok) {
                throw new Error(data.message || data.error || `Server responded with HTTP ${res.status}`);
              }

              setInquirySuccess(true);
            } catch (err: any) {
              setErrorMessage(err.message || 'Failed to submit inquiry. Please try again.');
            } finally {
              setIsSubmitting(false);
            }
          }}
          className="space-y-5"
        >
          {errorMessage && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="contact-inquiry-name" className={labelClass}>{t('your_name')}</label>
              <input
                id="contact-inquiry-name"
                type="text"
                required
                value={inquiryName}
                onChange={(e) => {
                  setInquiryName(e.target.value);
                  if (errorMessage) setErrorMessage('');
                }}
                className={inputClass}
                style={{ borderRadius: isMinimalist ? '0' : undefined }}
              />
            </div>
            <div>
              <label htmlFor="contact-inquiry-email" className={labelClass}>{t('email_address')}</label>
              <input
                id="contact-inquiry-email"
                type="email"
                required
                value={inquiryEmail}
                onChange={(e) => {
                  setInquiryEmail(e.target.value);
                  if (errorMessage) setErrorMessage('');
                }}
                className={inputClass}
                style={{ borderRadius: isMinimalist ? '0' : undefined }}
              />
            </div>
          </div>

          <div>
            <label htmlFor="contact-inquiry-subject" className={labelClass}>{t('subject')}</label>
            <input
              id="contact-inquiry-subject"
              type="text"
              value={inquirySubject}
              onChange={(e) => setInquirySubject(e.target.value)}
              placeholder={t('subject_placeholder')}
              className={inputClass}
              style={{ borderRadius: isMinimalist ? '0' : undefined }}
            />
          </div>

          <div>
            <label htmlFor="contact-inquiry-msg" className={labelClass}>{t('message_content')}</label>
            <textarea
              id="contact-inquiry-msg"
              rows={4}
              required
              value={inquiryMsg}
              onChange={(e) => {
                setInquiryMsg(e.target.value);
                if (errorMessage) setErrorMessage('');
              }}
              placeholder={t('message_placeholder')}
              className={`${inputClass} leading-normal`}
              style={{ borderRadius: isMinimalist ? '0' : undefined }}
            />
          </div>

          <div className="pt-2 flex flex-col sm:flex-row sm:items-center gap-3">
            <button
              type="submit"
              disabled={isSubmitting}
              className={`${buttonClass} w-full sm:w-auto font-black uppercase tracking-wider cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed`}
              style={{ backgroundColor: primaryColor }}
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{isSubmitting ? 'Submitting...' : t('submit_inquiry_btn')}</span>
            </button>

            {isWhatsAppInquiriesEnabled(db.config) && (
              <a
                href={buildGeneralInquiryWhatsAppUrl({
                  config: db.config,
                  inquiryType: 'Direct Customer Inquiry',
                  topic: 'Contact Page Inquiry Form',
                  subject: inquirySubject.trim() || 'General Inquiry',
                  customerName: inquiryName,
                  customerEmail: inquiryEmail,
                  message: inquiryMsg,
                  renderLocal
                })}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto py-3 px-5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition flex items-center justify-center gap-2 shadow-xs whitespace-nowrap focus-visible:ring-2 focus-visible:ring-emerald-400"
              >
                <MessageSquare className="w-4 h-4 shrink-0" />
                <span>{t('send_via_whatsapp')}</span>
              </a>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
