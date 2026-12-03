import React, { useState, useEffect, useMemo } from 'react';
import { CheckCircle2, ShoppingBag, X } from 'lucide-react';
import { StoreDatabase, Product } from '../../../types';
import { getOptimizedImageUrl, getIsLowBandwidthMode, handleImageFallbackError } from '../../../utils/lowBandwidthHelper';
import { resolveProductImage } from '../../../utils/image/imagePlaceholder';
import {
  buildRandomOrderPopupEntry,
  buildSanitizedRecentOrderHighlights,
  formatOrderElapsedTime,
  getRecentOrdersPopupSource,
  isRecentOrdersPopupEnabled,
  shuffleItemsDeterministically
} from '../../../utils/recentOrdersPopupHelper';
import { getHomeSectionVisibilityClass } from '../../../utils/storefrontLayoutConfig';

interface StorefrontSocialProofToastProps {
  db: StoreDatabase;
  renderLocal: (str: any) => string;
  setSelectedProduct?: (product: Product) => void;
  isCartToastActive?: boolean;
}

interface PopupDisplayItem {
  productId: string;
  matchedProduct?: Product;
  productName: string;
  customerDisplayName: string;
  location: string;
  timeLabel: string;
  isVerifiedOrder: boolean;
}

export function StorefrontSocialProofToast({
  db,
  renderLocal,
  setSelectedProduct,
  isCartToastActive = false
}: StorefrontSocialProofToastProps) {
  const [visible, setVisible] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [dismissed, setDismissed] = useState(false);

  const isEnabled = isRecentOrdersPopupEnabled(db?.config);
  const popupSource = getRecentOrdersPopupSource(db?.config);

  // Reset dismissed state & index whenever admin updates enablement or source mode
  useEffect(() => {
    setDismissed(false);
    setCurrentIndex(0);
  }, [isEnabled, popupSource]);

  const popupItems = useMemo<PopupDisplayItem[]>(() => {
    if (!isEnabled) return [];

    const catalogProducts = Array.isArray(db?.products) ? db.products : [];
    const productById = new Map<string, Product>();
    for (const p of catalogProducts) {
      if (p?.id) productById.set(p.id, p);
    }

    if (popupSource === 'actual') {
      const fromOrders = buildSanitizedRecentOrderHighlights(db?.orders, 12);
      const sourceHighlights = fromOrders.length > 0
        ? fromOrders
        : Array.isArray(db?.recentOrderHighlights)
        ? db.recentOrderHighlights
        : [];

      return sourceHighlights.map((item) => {
        const matchedProduct = productById.get(item.productId);
        const productName = matchedProduct
          ? renderLocal(matchedProduct.name)
          : typeof item.productName === 'string'
          ? item.productName
          : renderLocal(item.productName) || 'Store Item';

        return {
          productId: item.productId,
          matchedProduct,
          productName,
          customerDisplayName: item.customerDisplayName || 'Customer',
          location: item.location || 'Sri Lanka',
          timeLabel: formatOrderElapsedTime(item.createdAt),
          isVerifiedOrder: true
        };
      });
    }

    // Default 'random' mode: select active catalog items in shuffled order
    const eligibleProducts = catalogProducts.filter((p) => p && p.stock !== 0);
    const pool = eligibleProducts.length > 0 ? eligibleProducts : catalogProducts;
    if (pool.length === 0) return [];

    const shuffled = shuffleItemsDeterministically(pool).slice(0, 12);
    return shuffled.map((product, idx) => {
      const meta = buildRandomOrderPopupEntry(product, idx);
      return {
        productId: product.id,
        matchedProduct: product,
        productName: renderLocal(product.name) || 'Store Item',
        customerDisplayName: meta.customerDisplayName,
        location: meta.location,
        timeLabel: meta.timeLabel,
        isVerifiedOrder: false
      };
    });
  }, [isEnabled, popupSource, db?.orders, db?.recentOrderHighlights, db?.products, renderLocal]);

  useEffect(() => {
    if (!isEnabled || dismissed || popupItems.length === 0) {
      setVisible(false);
      return;
    }

    // Show initial popup cleanly after 3.5 seconds
    const initialTimer = setTimeout(() => {
      setVisible(true);
    }, 3500);

    // Rotate through items: show for 6s, pause 10s between notifications
    let hideTimer: ReturnType<typeof setTimeout> | undefined;
    const interval = setInterval(() => {
      setVisible(false);
      hideTimer = setTimeout(() => {
        setCurrentIndex((prev) => (prev + 1) % popupItems.length);
        setVisible(true);
      }, 10000);
    }, 16000);

    return () => {
      clearTimeout(initialTimer);
      if (hideTimer) clearTimeout(hideTimer);
      clearInterval(interval);
    };
  }, [isEnabled, dismissed, popupItems.length]);

  if (!isEnabled || dismissed || !visible || popupItems.length === 0 || isCartToastActive) {
    return null;
  }

  const activeEntry = popupItems[currentIndex % popupItems.length];
  if (!activeEntry) {
    return null;
  }

  const isLowBandwidth = getIsLowBandwidthMode();
  const rawProductImage = resolveProductImage(
    activeEntry.matchedProduct || ({ id: activeEntry.productId, name: activeEntry.productName } as any),
    db
  );
  const productImage = getOptimizedImageUrl(rawProductImage, activeEntry.productName, isLowBandwidth, 96, 'fill');

  const visibilityClass = getHomeSectionVisibilityClass(db?.config, 'recentOrdersPopup', 'flex') || 'hidden md:flex';

  return (
    <aside
      aria-live="polite"
      aria-label={activeEntry.isVerifiedOrder ? 'Recent verified order notification' : 'Recently ordered item notification'}
      className={`${visibilityClass} fixed bottom-6 left-5 max-md:bottom-20 max-md:left-4 z-40 w-[290px] sm:w-[300px] max-w-[calc(100vw-2rem)] bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl p-2.5 shadow-xl border border-slate-200/90 dark:border-slate-700/90 items-center gap-2.5 animate-in fade-in slide-in-from-bottom-3 text-left no-print transition-all duration-200`}
    >
      <button
        type="button"
        onClick={() => activeEntry.matchedProduct && setSelectedProduct?.(activeEntry.matchedProduct)}
        className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-slate-800 overflow-hidden shrink-0 border border-slate-200/80 dark:border-slate-700 cursor-pointer p-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
        title={activeEntry.productName}
        aria-label={`View details for ${activeEntry.productName}`}
      >
        <img
          src={productImage}
          alt={activeEntry.productName}
          className="w-full h-full object-cover select-none pointer-events-none"
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={handleImageFallbackError}
        />
      </button>

      <div className="space-y-0.5 flex-1 min-w-0">
        <div className="flex items-center gap-1 text-[9px] font-extrabold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
          {activeEntry.isVerifiedOrder ? (
            <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
          ) : (
            <ShoppingBag className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
          )}
          <span className="truncate">
            {activeEntry.isVerifiedOrder ? 'Verified Order Placed' : 'Recently Ordered'}
          </span>
        </div>

        <button
          type="button"
          onClick={() => activeEntry.matchedProduct && setSelectedProduct?.(activeEntry.matchedProduct)}
          className="block w-full text-left text-xs font-bold text-slate-900 dark:text-slate-100 truncate leading-tight hover:text-emerald-700 dark:hover:text-emerald-400 cursor-pointer bg-transparent border-0 p-0 focus-visible:outline-none focus-visible:underline"
          title={activeEntry.productName}
        >
          {activeEntry.productName}
        </button>

        <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate leading-tight">
          <span className="font-semibold text-slate-700 dark:text-slate-300">{activeEntry.customerDisplayName}</span>{' '}
          in {activeEntry.location} · {activeEntry.timeLabel}
        </p>
      </div>

      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer self-start -mr-0.5 shrink-0 border-0 bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
        aria-label="Dismiss recently ordered item notification"
        title="Dismiss"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </aside>
  );
}
