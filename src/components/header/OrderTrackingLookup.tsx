import React, { useState, useRef, useEffect } from 'react';
import { Search, AlertCircle } from 'lucide-react';
import { Order } from '../../types';
import { usePublicTranslation } from '../../utils/translations';

interface OrderTrackingLookupProps {
  orders: Order[];
  onSearchInvoice: (order: Order) => void;
}

export const OrderTrackingLookup: React.FC<OrderTrackingLookupProps> = ({
  orders,
  onSearchInvoice,
}) => {
  const [showLookup, setShowLookup] = useState(false);
  const [lookupId, setLookupId] = useState('');
  const [lookupError, setLookupError] = useState('');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { t } = usePublicTranslation();

  useEffect(() => {
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowLookup(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowLookup(false);
    };
    if (showLookup) {
      document.addEventListener('mousedown', handleOutside);
      document.addEventListener('touchstart', handleOutside, { passive: true });
      document.addEventListener('keydown', handleKey);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [showLookup]);

  const handleLookupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError('');
    if (!lookupId.trim()) {
      setLookupError(t('enter_order_id'));
      return;
    }

    const trimmed = lookupId.trim().toLowerCase();
    const found = orders.find(o => o.id.toLowerCase() === trimmed);
    if (found) {
      onSearchInvoice(found);
      setLookupId('');
      setLookupError('');
      setShowLookup(false);
    } else {
      setLookupError(t('no_order_found', { id: lookupId.trim() }));
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setShowLookup(!showLookup);
          setLookupError('');
        }}
        className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
        title={t('search_invoice_tooltip')}
        aria-label={t('search_invoice_tooltip')}
        aria-expanded={showLookup}
      >
        <Search className="w-4 h-4" />
      </button>

      {showLookup && (
        <form 
          onSubmit={handleLookupSubmit}
          className="absolute right-0 mt-2 w-72 bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 p-3 z-50 animate-fade-in text-left space-y-2"
        >
          <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-200">
            {t('track_order_title')}
          </label>
          <div className="flex gap-1.5">
            <input 
              type="text" 
              placeholder={t('track_order_placeholder')}
              value={lookupId}
              onChange={(e) => {
                setLookupId(e.target.value);
                if (lookupError) setLookupError('');
              }}
              className="flex-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl px-2.5 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono"
              autoFocus
            />
            <button
              type="submit"
              className="px-3 py-1.5 bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition cursor-pointer"
            >
              {t('find_btn')}
            </button>
          </div>
          {lookupError && (
            <p className="text-[11px] text-rose-600 dark:text-rose-400 flex items-start gap-1.5 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 rounded-lg p-2">
              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>{lookupError}</span>
            </p>
          )}
        </form>
      )}
    </div>
  );
};
