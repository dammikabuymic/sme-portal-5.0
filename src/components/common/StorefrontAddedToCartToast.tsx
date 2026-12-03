import React, { useState, useEffect, useRef } from 'react';
import { CheckCircle2, ShoppingCart, ArrowRight, Plus, Minus, X } from 'lucide-react';
import { AddedToCartToastInfo, StoreDatabase, Product } from '../../types';
import { getIsLowBandwidthMode, getOptimizedImageUrl, handleImageFallbackError } from '../../utils/lowBandwidthHelper';
import { resolveProductImage } from '../../utils/image/imagePlaceholder';

interface StorefrontAddedToCartToastProps {
  item: AddedToCartToastInfo | null;
  onClose: () => void;
  onViewCart: () => void;
  onUpdateQuantity?: (delta: number) => void;
  renderLocal: (str: any) => string;
  onSelectProduct?: (product: Product) => void;
  db?: StoreDatabase | null;
  cartCount?: number;
}

/**
 * Plays a subtle, pleasant chime when an item is added to the cart
 */
function playAddToCartChime() {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    // Pleasant melodic two-tone chime (587Hz -> 880Hz)
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.08);

    gain.gain.setValueAtTime(0.1, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.25);
  } catch (err) {
    // Silently ignore if blocked by browser policy
  }
}

export function StorefrontAddedToCartToast({
  item,
  onClose,
  onViewCart,
  onUpdateQuantity,
  renderLocal,
  onSelectProduct,
  db,
  cartCount
}: StorefrontAddedToCartToastProps) {
  const [progress, setProgress] = useState(100);
  const [isHovered, setIsHovered] = useState(false);
  const lastItemIdRef = useRef<string | null>(null);

  const durationMs = 5000;
  const tickIntervalMs = 50;

  // Trigger sound and reset progress whenever a new item is added or updated
  useEffect(() => {
    if (!item) return;

    if (item.id !== lastItemIdRef.current) {
      lastItemIdRef.current = item.id;
      playAddToCartChime();
    }
    setProgress(100);
  }, [item?.id]);

  // Countdown timer with pause-on-hover capability
  useEffect(() => {
    if (!item) return;

    const interval = setInterval(() => {
      if (isHovered) return;

      setProgress((prev) => {
        const step = (tickIntervalMs / durationMs) * 100;
        const next = prev - step;
        if (next <= 0) {
          clearInterval(interval);
          onClose();
          return 0;
        }
        return next;
      });
    }, tickIntervalMs);

    return () => clearInterval(interval);
  }, [item, isHovered, onClose]);

  if (!item) return null;

  const productName = typeof item.name === 'string' ? item.name : renderLocal(item.name) || 'Product';
  const totalItemCost = item.price * item.quantity;
  const isLowBandwidth = getIsLowBandwidthMode();
  const matchedProduct = db?.products?.find((p) => p.id === item.productId);
  const rawToastImg = resolveProductImage(matchedProduct || item, db);
  const productImage = getOptimizedImageUrl(
    rawToastImg,
    productName,
    isLowBandwidth,
    120,
    'fill'
  );

  const handleProductClick = () => {
    if (matchedProduct && onSelectProduct) {
      onSelectProduct(matchedProduct);
      onClose();
    }
  };

  return (
    <aside
      aria-live="polite"
      aria-label="Added to shopping cart notification"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="fixed bottom-20 right-2 sm:bottom-6 sm:right-6 z-50 max-w-[265px] sm:max-w-[340px] w-auto bg-white/95 backdrop-blur-md rounded-xl sm:rounded-2xl shadow-xl sm:shadow-2xl border border-emerald-500/30 ring-1 ring-emerald-500/20 flex flex-col text-left no-print transition-all duration-200 animate-in fade-in slide-in-from-bottom-3 overflow-hidden"
    >
      {/* Toast Content Area */}
      <div className="p-2 sm:p-3.5 space-y-1.5 sm:space-y-2.5">
        {/* Top Header Row with Live Badge & Dismiss */}
        <div className="flex items-center justify-between gap-1 border-b border-emerald-100/70 pb-1.5 sm:pb-2">
          <div className="flex items-center gap-1 sm:gap-1.5 text-[7.5px] sm:text-[9.5px] font-black text-emerald-800 uppercase tracking-wider">
            <span className="relative flex h-1.5 w-1.5 sm:h-2 sm:w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-1.5 w-1.5 sm:h-2 sm:w-2 bg-emerald-600"></span>
            </span>
            <CheckCircle2 className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-emerald-600 shrink-0" />
            <span className="truncate">Added to your cart</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-0.5 sm:p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md sm:rounded-lg transition cursor-pointer border-0 bg-transparent shrink-0"
            aria-label="Close notification"
            title="Dismiss"
          >
            <X className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
          </button>
        </div>

        {/* Product Details Section */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Thumbnail */}
          <div
            onClick={handleProductClick}
            className={`w-9 h-9 sm:w-13 sm:h-13 rounded-lg sm:rounded-xl bg-slate-100 overflow-hidden shrink-0 border border-slate-200/80 ${
              matchedProduct ? 'cursor-pointer hover:opacity-90 transition' : ''
            }`}
            title={productName}
          >
            <img
              src={productImage}
              alt={productName}
              onError={handleImageFallbackError}
              className="w-full h-full object-cover select-none"
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
            />
          </div>

          {/* Titles & Cost */}
          <div className="flex-1 min-w-0 space-y-0.5">
            <h5
              onClick={handleProductClick}
              className={`text-[11px] sm:text-xs font-bold text-slate-900 truncate leading-snug ${
                matchedProduct ? 'cursor-pointer hover:text-emerald-700 transition' : ''
              }`}
              title={productName}
            >
              {productName}
            </h5>

            {item.variantName && (
              <div className="inline-block px-1 py-0.2 sm:px-1.5 sm:py-0.5 bg-slate-100 text-slate-600 rounded text-[8px] sm:text-[9.5px] font-medium truncate max-w-full">
                {item.variantName}
              </div>
            )}

            <div className="flex items-baseline gap-1 pt-0.5">
              <span className="text-[11px] sm:text-sm font-black font-mono text-emerald-700">
                LKR {totalItemCost.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </span>
              {item.quantity > 1 && (
                <span className="text-[8.5px] sm:text-[10px] text-slate-400 font-medium">
                  ({item.quantity}×)
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Interactive Controls: Quick Stepper + View Cart Button */}
        <div className="flex items-center gap-1.5 sm:gap-2 pt-0.5 sm:pt-1">
          {onUpdateQuantity && (
            <div className="flex items-center bg-slate-100 rounded-lg sm:rounded-xl p-0.5 border border-slate-200/80 shrink-0">
              <button
                type="button"
                onClick={() => onUpdateQuantity(-1)}
                className="w-5 h-5 sm:w-6 sm:h-6 rounded-md sm:rounded-lg bg-white hover:bg-slate-200 active:scale-95 text-slate-700 flex items-center justify-center transition border-0 cursor-pointer shadow-2xs"
                title="Decrease quantity"
                aria-label="Decrease quantity"
              >
                <Minus className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
              </button>
              <span className="w-4 sm:w-6 text-center text-[10px] sm:text-xs font-black text-slate-800 font-mono">
                {item.quantity}
              </span>
              <button
                type="button"
                onClick={() => onUpdateQuantity(1)}
                className="w-5 h-5 sm:w-6 sm:h-6 rounded-md sm:rounded-lg bg-white hover:bg-slate-200 active:scale-95 text-slate-700 flex items-center justify-center transition border-0 cursor-pointer shadow-2xs"
                title="Increase quantity"
                aria-label="Increase quantity"
              >
                <Plus className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              onClose();
              onViewCart();
            }}
            className="flex-1 py-1 sm:py-1.5 px-2 sm:px-3 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold text-[10px] sm:text-xs rounded-lg sm:rounded-xl transition flex items-center justify-center gap-1 sm:gap-1.5 shadow-xs cursor-pointer border-0"
          >
            <ShoppingCart className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
            <span>Shopping Cart {cartCount ? `(${cartCount})` : ''}</span>
            <ArrowRight className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" />
          </button>
        </div>
      </div>

      {/* Auto-dismissing Progress Bar */}
      <div className="h-0.5 sm:h-1 w-full bg-emerald-100/60 overflow-hidden">
        <div
          className="h-full bg-emerald-500 transition-all ease-linear"
          style={{ width: `${progress}%` }}
        />
      </div>
    </aside>
  );
}

export default StorefrontAddedToCartToast;
