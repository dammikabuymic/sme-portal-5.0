import React, { useState, useEffect } from 'react';
import { X, Send, CheckCircle2, AlertCircle, User, Phone, Mail, ClipboardCheck } from 'lucide-react';
import { Product, StoreDatabase, Customer } from '../../types';

interface ProductInquiryModalProps {
  product: Product;
  db: StoreDatabase;
  onClose: () => void;
  renderLocal: (str: any) => string;
  loggedCustomer?: Customer | null;
  primaryColor?: string;
}

export function ProductInquiryModal({
  product,
  db,
  onClose,
  renderLocal,
  loggedCustomer,
  primaryColor = '#047857'
}: ProductInquiryModalProps) {
  const [name, setName] = useState(loggedCustomer?.name || '');
  const [phone, setPhone] = useState(loggedCustomer?.phone || '');
  const [email, setEmail] = useState(loggedCustomer?.email || '');
  const [companyOrLocation, setCompanyOrLocation] = useState('');
  const [requirements, setRequirements] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const productTitle = renderLocal(product.name) || product.sku || 'Product / Service';

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim() || name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!phone.trim() || phone.replace(/[^0-9]/g, '').length < 9) {
      setError('Please enter a valid 10-digit mobile contact number.');
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address so our team can respond.');
      return;
    }
    if (!requirements.trim() || requirements.trim().length < 10) {
      setError('Please share brief qualification / requirement details (at least 10 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const messageBody = [
        `Product / Service: ${productTitle} (SKU: ${product.sku || product.id})`,
        companyOrLocation.trim() ? `Location / Organization / Scope: ${companyOrLocation.trim()}` : '',
        `Qualification & Inquiry Details:\n${requirements.trim()}`
      ].filter(Boolean).join('\n\n');

      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          subject: `Qualification Inquiry: ${productTitle}`,
          message: messageBody,
          requestType: 'inquiry',
          category: 'product'
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || data.message || `Failed to submit inquiry (HTTP ${res.status})`);
      }
      setSubmitted(true);
    } catch (err: any) {
      setError(err?.message || 'Unable to submit qualification inquiry. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-inquiry-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[60] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 font-sans text-left"
    >
      <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 dark:bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-xl text-white flex items-center justify-center shrink-0"
              style={{ backgroundColor: primaryColor || '#047857' }}
            >
              <ClipboardCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 id="product-inquiry-modal-title" className="text-sm font-black text-slate-900 dark:text-white">
                Customer Qualification Inquiry
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-xs">
                {productTitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close inquiry modal"
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 border-0 bg-transparent cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {submitted ? (
            <div className="text-center space-y-4 py-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div className="space-y-1.5">
                <h4 className="text-base font-black text-slate-900 dark:text-white">
                  Qualification Inquiry Submitted
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed max-w-sm mx-auto">
                  Thank you, <span className="font-bold">{name}</span>. Our team has received your requirements for <span className="font-bold">{productTitle}</span> and will review qualification & pricing directly with you.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold border-0 cursor-pointer"
              >
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed bg-slate-50 dark:bg-slate-800/70 p-3 rounded-xl border border-slate-200/70 dark:border-slate-700">
                Pricing and availability for this offering are tailored after reviewing your requirements. Share your details below so our team can qualify and prepare a tailored proposal.
              </p>

              {error && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
                    <User className="w-3 h-3 text-slate-400" /> Full Name *
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Kasun Perera"
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
                    <Phone className="w-3 h-3 text-slate-400" /> Phone Number *
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. 0771234567"
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
                    <Mail className="w-3 h-3 text-slate-400" /> Email Address *
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. kasun@example.com"
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Location / Organization / Group Size
                  </label>
                  <input
                    type="text"
                    value={companyOrLocation}
                    onChange={(e) => setCompanyOrLocation(e.target.value)}
                    placeholder="e.g. Colombo 03 / 15 guests"
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Requirements / Timeline / Qualification Notes *
                </label>
                <textarea
                  value={requirements}
                  onChange={(e) => setRequirements(e.target.value)}
                  rows={3}
                  placeholder="Describe your exact scope, preferred schedule, quantity, or site requirements..."
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600"
                  required
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[42px] min-w-0 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold border-0 cursor-pointer flex items-center justify-center"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-[42px] min-w-0 px-5 py-2.5 rounded-xl text-white text-xs font-bold border-0 cursor-pointer flex items-center justify-center gap-2 text-center leading-snug shadow-sm disabled:opacity-60 overflow-hidden"
                  style={{ backgroundColor: primaryColor || '#047857' }}
                >
                  <Send className="w-3.5 h-3.5 shrink-0" />
                  <span className="break-words">{submitting ? 'Submitting...' : 'Submit Qualification Inquiry'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
