import React, { useState, useEffect, useRef } from 'react';
import { 
  LOCAL_PRODUCT_PLACEHOLDER_PATH, 
  INLINE_PRODUCT_PLACEHOLDER_DATA_URI, 
  sanitizeImageUrl 
} from '../../utils/image/imagePlaceholder';

export interface ProductImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  containerClassName?: string;
  aspectRatio?: 'square' | 'video' | 'portrait' | 'auto';
  fit?: 'cover' | 'contain';
  loading?: 'lazy' | 'eager';
  decoding?: 'async' | 'sync' | 'auto';
  srcSet?: string;
  sizes?: string;
  fetchPriority?: 'high' | 'low' | 'auto';
  onError?: (e: React.SyntheticEvent<HTMLImageElement, Event>) => void;
  onLoad?: (e: React.SyntheticEvent<HTMLImageElement, Event>) => void;
  style?: React.CSSProperties;
}

/**
 * Reusable Product Image component with infinite-loop protected fallback,
 * responsive sizing, standardized aspect ratios, and anti-layout-shift container.
 */
export const ProductImage: React.FC<ProductImageProps> = ({
  src,
  alt,
  className = '',
  containerClassName = '',
  aspectRatio = 'square',
  fit = 'cover',
  loading = 'lazy',
  decoding = 'async',
  srcSet,
  sizes,
  fetchPriority,
  onError,
  onLoad,
  style
}) => {
  const sanitized = sanitizeImageUrl(src);
  const [currentSrc, setCurrentSrc] = useState<string>(sanitized || LOCAL_PRODUCT_PLACEHOLDER_PATH);
  const [fallbackAttempt, setFallbackAttempt] = useState<number>(sanitized ? 0 : 1);
  const [isLoaded, setIsLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);

  // Sync if source prop changes dynamically
  useEffect(() => {
    const nextSanitized = sanitizeImageUrl(src);
    if (nextSanitized) {
      setCurrentSrc(nextSanitized);
      setFallbackAttempt(0);
      setIsLoaded(false);
    } else {
      setCurrentSrc(LOCAL_PRODUCT_PLACEHOLDER_PATH);
      setFallbackAttempt(1);
      setIsLoaded(true);
    }
  }, [src]);

  // Handle cached or failed-before-hydration images
  useEffect(() => {
    const el = imgRef.current;
    if (!el || !el.complete) return;
    if (el.naturalWidth > 0) {
      setIsLoaded(true);
    } else if (fallbackAttempt === 0) {
      setFallbackAttempt(1);
      setCurrentSrc(LOCAL_PRODUCT_PLACEHOLDER_PATH);
    } else if (fallbackAttempt === 1) {
      setFallbackAttempt(2);
      setCurrentSrc(INLINE_PRODUCT_PLACEHOLDER_DATA_URI);
    }
  }, [currentSrc, fallbackAttempt]);

  const handleError = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
    if (fallbackAttempt === 0) {
      // Step 1 fallback: Try local SVG asset
      setFallbackAttempt(1);
      setCurrentSrc(LOCAL_PRODUCT_PLACEHOLDER_PATH);
    } else if (fallbackAttempt === 1) {
      // Step 2 fallback: Try inline Data URI (immune to local asset 404s/network drops)
      setFallbackAttempt(2);
      setCurrentSrc(INLINE_PRODUCT_PLACEHOLDER_DATA_URI);
    } else {
      // Step 3: Hard stop to prevent infinite re-render loops
      setFallbackAttempt(3);
    }

    if (onError) {
      onError(e);
    }
  };

  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
    setIsLoaded(true);
    if (onLoad) {
      onLoad(e);
    }
  };

  const aspectClass = 
    aspectRatio === 'square' ? 'aspect-square' :
    aspectRatio === 'video' ? 'aspect-video' :
    aspectRatio === 'portrait' ? 'aspect-[3/4]' : '';

  const fitClass = fit === 'contain' ? 'object-contain' : 'object-cover';

  return (
    <div className={`relative overflow-hidden bg-slate-100 dark:bg-slate-800 ${aspectClass} ${containerClassName}`}>
      <img
        ref={imgRef}
        src={currentSrc}
        srcSet={fallbackAttempt === 0 ? srcSet : undefined}
        sizes={fallbackAttempt === 0 ? sizes : undefined}
        alt={alt || 'Product image'}
        loading={loading}
        decoding={decoding}
        fetchPriority={fetchPriority}
        referrerPolicy="no-referrer"
        onError={handleError}
        onLoad={handleImageLoad}
        className={`w-full h-full ${fitClass} transition-opacity duration-300 ${isLoaded ? 'opacity-100' : 'opacity-90'} ${className}`}
        style={style}
      />
    </div>
  );
};
