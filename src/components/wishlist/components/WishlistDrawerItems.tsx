import React from 'react';
import {
  ShoppingCart,
  Trash2,
  LogIn,
  Sparkles,
  CheckCircle2,
  ExternalLink
} from 'lucide-react';
import { StoreDatabase, Customer, Product } from '../../../types';
import { getOptimizedImageUrl, getIsLowBandwidthMode, handleImageFallbackError } from '../../../utils/lowBandwidthHelper';
import { resolveProductImage } from '../../../utils/image/imagePlaceholder';

export const WishlistAccountBanner: React.FC<{
  loggedCustomer: Customer | null;
  onOpenAuthModal: () => void;
  onRedirectToPortal: () => void;
}> = ({ loggedCustomer, onOpenAuthModal, onRedirectToPortal }) => (
  <div className="p-4 border-b border-slate-100 bg-gradient-to-br from-slate-50 to-white">
    {loggedCustomer ? (
      <div className="p-3.5 bg-emerald-50/80 border border-emerald-200/80 rounded-2xl flex items-start gap-3">
        <div className="p-1.5 bg-emerald-100 rounded-xl text-emerald-700 shrink-0 mt-0.5">
          <CheckCircle2 className="w-4.5 h-4.5" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-black text-emerald-900">
              Wishlist Synced to Your Account
            </span>
            <span className="px-1.5 py-0.2 text-[9px] font-bold bg-emerald-200/70 text-emerald-800 rounded">
              Saved
            </span>
          </div>
          <p className="text-[11px] text-emerald-700 font-medium truncate mt-0.5">
            Connected to <span className="font-bold">{loggedCustomer.name}</span> ({loggedCustomer.email})
          </p>
          <p className="text-[10px] text-emerald-600/90 mt-0.5">
            Your items are permanently preserved in the system and accessible on any device.
          </p>
        </div>
      </div>
    ) : (
      <div className="p-4 bg-gradient-to-r from-rose-50/90 via-amber-50/70 to-emerald-50/80 border border-rose-200/70 rounded-2xl space-y-2.5 shadow-2xs">
        <div className="flex items-start gap-2.5">
          <div className="p-1.5 bg-rose-100 text-rose-700 rounded-xl shrink-0 mt-0.5">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="flex-1">
            <h3 className="text-xs font-black text-slate-900 leading-tight">
              Save Your Wishlist in the System
            </h3>
            <p className="text-[11px] text-slate-600 font-medium leading-relaxed mt-0.5">
              You are browsing as a guest. Your wishlist is temporarily stored in this browser session.
              Log in or create a Customer account to permanently save your items and access them across all your devices!
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={onOpenAuthModal}
            className="flex-1 py-2 px-3 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 shadow-xs cursor-pointer border-0"
            id="wishlist-direct-login-btn"
          >
            <LogIn className="w-3.5 h-3.5 text-emerald-400" />
            <span>Log In / Register to Save</span>
          </button>

          <button
            type="button"
            onClick={onRedirectToPortal}
            className="py-2 px-3 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold rounded-xl border border-slate-200 transition flex items-center justify-center gap-1 cursor-pointer"
            title="Open Customer Portal"
          >
            <span>Portal</span>
            <ExternalLink className="w-3 h-3 text-slate-400" />
          </button>
        </div>
      </div>
    )}
  </div>
);

export const WishlistProductItemRow: React.FC<{
  product: Product;
  db: StoreDatabase;
  renderLocal: (str: any) => string;
  showPrices: boolean;
  isAdded: boolean;
  onSelectProduct?: (product: Product) => void;
  onToggleWishlist: (id: string) => void;
  onAddToCart: (product: Product) => void;
}> = ({
  product,
  db,
  renderLocal,
  showPrices,
  isAdded,
  onSelectProduct,
  onToggleWishlist,
  onAddToCart
}) => {
  const isOutOfStock = (product.stock ?? 0) <= 0;
  const activePrice = product.discountPrice && product.discountPrice < product.price
    ? product.discountPrice
    : product.price;
  const hasDiscount = Boolean(product.discountPrice && product.discountPrice < product.price);
  const rawThumb = resolveProductImage(product, db);
  const thumbnail = getOptimizedImageUrl(rawThumb, renderLocal(product.name), getIsLowBandwidthMode(), 200, 'fill');
  const categoryObj = (db.categories || []).find(c => c.id === product.categoryId);
  const categoryTitle = categoryObj ? renderLocal(categoryObj.name) : (renderLocal(db.config?.title) || 'Storefront');

  return (
    <div className="p-3 bg-white hover:bg-slate-50/70 border border-slate-200/80 rounded-2xl transition flex gap-3.5 items-center group relative shadow-2xs">
      <button
        type="button"
        onClick={() => {
          if (onSelectProduct) onSelectProduct(product);
        }}
        className="w-18 h-18 rounded-xl overflow-hidden bg-slate-100 shrink-0 border border-slate-200/60 cursor-pointer p-0 relative block"
        title="View product details"
      >
        <img
          src={thumbnail}
          alt={renderLocal(product.name)}
          className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={handleImageFallbackError}
        />
        {showPrices && hasDiscount && (
          <span className="absolute top-1 left-1 bg-rose-600 text-white text-[8px] font-black px-1.5 py-0.2 rounded shadow-2xs">
            SALE
          </span>
        )}
      </button>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 mb-0.5">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider truncate">
            {categoryTitle}
          </span>
          {product.weight && (
            <span className="text-[10px] text-slate-400 font-medium">
              • {product.weight}g
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            if (onSelectProduct) onSelectProduct(product);
          }}
          className="text-left font-extrabold text-xs text-slate-900 hover:text-emerald-700 line-clamp-1 cursor-pointer bg-transparent border-0 p-0 block transition"
        >
          {renderLocal(product.name)}
        </button>

        {showPrices ? (
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-xs font-black text-slate-900">
              Rs. {activePrice.toLocaleString()}
            </span>
            {hasDiscount && (
              <span className="text-[10px] text-slate-400 line-through font-semibold">
                Rs. {product.price.toLocaleString()}
              </span>
            )}
          </div>
        ) : (
          <div className="mt-1 text-[10px] font-semibold text-indigo-700">
            Qualification Inquiry Required
          </div>
        )}

        <div className="mt-1">
          {isOutOfStock ? (
            <span className="inline-block text-[9px] font-extrabold px-2 py-0.5 rounded bg-slate-100 text-slate-500">
              Out of Stock
            </span>
          ) : (
            <span className="inline-block text-[9px] font-extrabold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-100">
              In Stock ({product.stock} available)
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-col items-end gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => onToggleWishlist(product.id)}
          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer border-0 bg-transparent"
          title="Remove from wishlist"
          aria-label="Remove item"
        >
          <Trash2 className="w-4 h-4" />
        </button>

        <button
          type="button"
          disabled={showPrices && isOutOfStock}
          onClick={() => onAddToCart(product)}
          className={`px-3 py-1.5 text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer border-0 ${
            isAdded
              ? 'bg-emerald-600 text-white shadow-2xs'
              : (showPrices && isOutOfStock)
              ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
              : 'bg-emerald-700 hover:bg-emerald-800 text-white shadow-3xs'
          }`}
        >
          {!showPrices ? (
            <span>Inquire</span>
          ) : isAdded ? (
            <>
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Added!</span>
            </>
          ) : (
            <>
              <ShoppingCart className="w-3.5 h-3.5" />
              <span>Add</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
