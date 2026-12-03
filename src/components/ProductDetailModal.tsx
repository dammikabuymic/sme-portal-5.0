import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Star, X, CheckCircle2 } from 'lucide-react';
import { Product, ProductVariant, StoreDatabase } from '../types';
import { getIsLowBandwidthMode, getOptimizedImageUrl, getOptimizedSrcSet } from '../utils/lowBandwidthHelper';
import { getIndustryProfile } from '../data/industry-profiles/storefrontProfiles';
import { usePublicTranslation } from '../utils/translations';
import { resolveProductImage, sanitizeImageUrl } from '../utils/image/imagePlaceholder';
import { isProductPricesVisible } from '../utils/industry/storefrontModeHelper';
import { buildProductInquiryWhatsAppUrl, resolveMerchantWhatsAppPhone } from '../utils/whatsappDeepLink';
import { ProductDetailGallery } from './product/ProductDetailGallery';
import { ProductDetailSpecs } from './product/ProductDetailSpecs';
import { ProductDetailPurchaseActions } from './product/ProductDetailPurchaseActions';

interface ProductDetailModalProps {
  product: Product;
  db: StoreDatabase;
  onClose: () => void;
  renderLocal: (str: any) => string;
  addToCart: (product: Product, quantity?: number, variant?: ProductVariant) => void;
  toggleWishlist: (id: string) => void;
  wishlist: string[];
  primaryColor: string;
  layout: string;
}

export default function ProductDetailModal({
  product,
  db,
  onClose,
  renderLocal,
  addToCart,
  toggleWishlist,
  wishlist,
  primaryColor,
  layout
}: ProductDetailModalProps) {
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [inquiryNote, setInquiryNote] = useState('');

  const isWish = wishlist.includes(product.id);
  const isLowBandwidth = getIsLowBandwidthMode();
  const { t } = usePublicTranslation(undefined, renderLocal);

  const profile = getIndustryProfile(db.config?.industry);
  const defaultUnit = db.config?.defaultUnit || profile?.defaultUnit || 'Unit';
  const showPrices = isProductPricesVisible(db?.config);
  const isQuoteWorkflow = db.config?.workflowType === 'quote' || profile?.workflowType === 'quote';
  const isBookingWorkflow = db.config?.workflowType === 'booking' || profile?.workflowType === 'booking';

  const hasVariants = Boolean(product.variants && product.variants.length > 0);
  const selectedVariant: ProductVariant | null = hasVariants ? product.variants![selectedVariantIdx] || null : null;

  const activePrice = selectedVariant
    ? (selectedVariant.price ?? product.discountPrice ?? product.price)
    : (product.discountPrice || product.price);

  const originalPrice = selectedVariant
    ? selectedVariant.originalPrice
    : (product.discountPrice ? product.price : undefined);

  const activeSku = selectedVariant ? selectedVariant.sku : product.sku;
  const activeStock = selectedVariant ? selectedVariant.stock : product.stock;
  const maxQty = activeStock > 0 ? activeStock : 99;
  const isSharpCorner = layout === 'minimalist' || layout === 'vintage';

  useEffect(() => {
    setActiveImageIdx(0);
    setSelectedVariantIdx(0);
    setQuantity(1);
  }, [product.id]);

  useEffect(() => {
    setQuantity((prev) => Math.min(Math.max(1, prev), maxQty));
  }, [selectedVariantIdx, maxQty]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    const origOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = origOverflow;
    };
  }, [onClose]);

  const handleAddToCartWithVariant = () => {
    if (selectedVariant) {
      addToCart(product, quantity, selectedVariant);
    } else {
      addToCart(product, quantity);
    }
    onClose();
  };

  const categoryName = renderLocal(db.categories.find(c => c.id === product.categoryId)?.name) || t('shop');
  const whatsappInquiryUrl = buildProductInquiryWhatsAppUrl({
    config: db.config,
    product,
    categoryName,
    variant: selectedVariant,
    quantity,
    customNote: inquiryNote,
    renderLocal
  });

  const handleWhatsAppQuickOrder = () => {
    const title = renderLocal(product.name) || product.sku;
    const variantInfo = selectedVariant ? ` Variant: ${selectedVariant.name}` : '';
    const cleanPhone = resolveMerchantWhatsAppPhone(db.config);
    const messageText = showPrices
      ? `Hello, I would like to order: ${quantity}x ${title}${variantInfo} (SKU: ${activeSku}) - Unit Price: Rs. ${activePrice.toLocaleString()}. Please process my order.`
      : `Hello, I would like to inquire and get qualified for: ${title}${variantInfo} (SKU: ${activeSku}). Please share tailored pricing and availability.`;
    const message = encodeURIComponent(messageText);
    const waUrl = cleanPhone ? `https://wa.me/${cleanPhone}?text=${message}` : `https://wa.me/?text=${message}`;
    const link = document.createElement('a');
    link.href = waUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.click();
  };

  const productImagesList = Array.isArray(product.images)
    ? product.images.map((i) => sanitizeImageUrl(i)).filter((i): i is string => Boolean(i))
    : [];
  const rawActiveImg = productImagesList[activeImageIdx] || resolveProductImage(product, db);
  const primaryImageSrc = getOptimizedImageUrl(rawActiveImg, renderLocal(product.name), isLowBandwidth, 800);
  const primaryImageSrcSet = getOptimizedSrcSet(rawActiveImg, renderLocal(product.name), isLowBandwidth, [400, 800, 1200]);

  const primaryCtaLabel = !showPrices
    ? t('inquire_get_qualified')
    : activeStock === 0
    ? t('out_of_stock')
    : isQuoteWorkflow
    ? t('request_quotation')
    : isBookingWorkflow
    ? t('book_and_reserve')
    : quantity > 1
    ? t('add_qty_to_cart', { qty: quantity })
    : t('add_to_cart');

  const discountPercent =
    showPrices && originalPrice && originalPrice > activePrice
      ? Math.round(((originalPrice - activePrice) / originalPrice) * 100)
      : 0;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-detail-modal-name"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[60] overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 font-sans text-left"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className={`modal-container bg-white dark:bg-slate-900 ${
          isSharpCorner ? 'rounded-none' : 'rounded-3xl'
        } max-w-5xl w-full max-h-[calc(100dvh-1.5rem)] sm:max-h-[min(92dvh,calc(100dvh-3rem))] overflow-y-auto grid grid-cols-1 md:grid-cols-12 shadow-2xl relative border border-slate-200/80 dark:border-slate-800`}
      >
        {/* Sticky Accessible Close Button */}
        <button
          id="product-detail-modal-close"
          type="button"
          onClick={onClose}
          aria-label="Close product details dialog"
          className={`absolute top-3.5 right-3.5 sm:top-4 sm:right-4 w-9 h-9 bg-white/95 dark:bg-slate-800/95 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 ${
            isSharpCorner ? 'rounded-none' : 'rounded-full'
          } shadow-md border border-slate-200 dark:border-slate-700 z-20 transition flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500`}
        >
          <X className="w-4 h-4" />
        </button>

        <ProductDetailGallery
          product={product}
          productImagesList={productImagesList}
          activeImageIdx={activeImageIdx}
          setActiveImageIdx={setActiveImageIdx}
          primaryImageSrc={primaryImageSrc}
          primaryImageSrcSet={primaryImageSrcSet}
          discountPercent={discountPercent}
          isLowBandwidth={isLowBandwidth}
          isSharpCorner={isSharpCorner}
          layout={layout}
          renderLocal={renderLocal}
          dataSaverLabel={t('data_saver_active')}
        />

        {/* Right Contiguous Purchase Module */}
        <div className="md:col-span-7 p-5 sm:p-7 lg:p-8 flex flex-col justify-between gap-6 bg-white dark:bg-slate-900 min-w-0">
          <div className="space-y-4 min-w-0">
            {/* Unboxed Metadata Line (with right clearance for close button) */}
            <div className="pr-10 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              <span>{categoryName}</span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
              <span className="font-mono text-slate-500 dark:text-slate-400 normal-case tracking-normal">
                SKU {activeSku}
              </span>
              {hasVariants && (
                <>
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                  <span className="text-slate-500 dark:text-slate-400">
                    {product.variants!.length} Options
                  </span>
                </>
              )}
            </div>

            <div className="pr-8 space-y-2">
              <h3
                id="product-detail-modal-name"
                className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white leading-snug"
              >
                {renderLocal(product.name)}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {renderLocal(product.description)}
              </p>
            </div>

            {/* Key Stats Strip */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800 tabular-nums">
              <span>
                {t('unit_label')}{' '}
                <strong className="text-slate-800 dark:text-slate-200">{product.weight || 1} {defaultUnit}</strong>
              </span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
              <span className="inline-flex items-center gap-1">
                {t('rating_label')}{' '}
                <strong className="text-slate-800 dark:text-slate-200 inline-flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> {product.rating || '4.9'}
                </strong>
              </span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
              <span className={activeStock > 0 ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : 'text-rose-600 dark:text-rose-400 font-semibold'}>
                {activeStock > 0 ? t('in_stock_count', { count: activeStock }) : t('out_of_stock')}
              </span>
            </div>

            {/* Variable Product Variant Selector */}
            {hasVariants && (
              <div className="space-y-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider text-[11px]">
                    {t('select_variant_size')}
                  </span>
                  {selectedVariant && (
                    <span className="text-emerald-700 dark:text-emerald-400 font-semibold font-mono">
                      {selectedVariant.name}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {product.variants!.map((v, idx) => {
                    const isSelected = selectedVariantIdx === idx;
                    const vPrice = v.price ?? product.price;

                    return (
                      <button
                        key={v.id || idx}
                        type="button"
                        onClick={() => setSelectedVariantIdx(idx)}
                        className={`w-full min-w-0 min-h-[48px] px-3.5 py-2.5 ${
                          isSharpCorner ? 'rounded-none' : 'rounded-xl'
                        } border text-left transition flex items-center justify-between gap-2.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                          isSelected
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-600 ring-1 ring-emerald-600/30 text-slate-900 dark:text-white'
                            : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-xs truncate">{v.name}</p>
                          {showPrices && (
                            <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                              Rs. {vPrice.toLocaleString()}
                            </p>
                          )}
                        </div>
                        {isSelected && <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <ProductDetailSpecs
              product={product}
              selectedVariant={selectedVariant}
              profileName={profile?.name}
              renderLocal={renderLocal}
            />
          </div>

          <ProductDetailPurchaseActions
            product={product}
            db={db}
            selectedVariant={selectedVariant}
            selectedVariantIdx={selectedVariantIdx}
            activePrice={activePrice}
            originalPrice={originalPrice}
            activeStock={activeStock}
            maxQty={maxQty}
            quantity={quantity}
            setQuantity={setQuantity}
            showPrices={showPrices}
            isQuoteWorkflow={isQuoteWorkflow}
            isSharpCorner={isSharpCorner}
            isWish={isWish}
            primaryColor={primaryColor}
            primaryCtaLabel={primaryCtaLabel}
            inquiryNote={inquiryNote}
            setInquiryNote={setInquiryNote}
            whatsappInquiryUrl={whatsappInquiryUrl}
            onAddToCart={handleAddToCartWithVariant}
            onToggleWishlist={toggleWishlist}
            onWhatsAppQuickOrder={handleWhatsAppQuickOrder}
            renderLocal={renderLocal}
            t={t}
          />
        </div>
      </motion.div>
    </motion.div>
  );
}
