import React, { useState, useEffect, memo } from 'react';
import {
  getMedia,
  getMediaSync,
  buildMediaCacheKey,
  ensureOptimizedMediaCached,
  MobileMediaCategory,
} from '../lib/indexedDbService';

export interface CachedImageProps {
  src?: string | null;
  cacheKey?: string;
  mediaType?: MobileMediaCategory;
  priority?: boolean;
  fallback?: React.ReactNode;
  className?: string;
  alt?: string;
  referrerPolicy?: React.HTMLAttributeReferrerPolicy;
  decoding?: 'sync' | 'async' | 'auto';
  loading?: 'eager' | 'lazy';
  [key: string]: any;
}

export const CachedImage = memo(
  ({
    src,
    cacheKey,
    mediaType,
    priority = false,
    fallback = null,
    className,
    alt = '',
    referrerPolicy = 'no-referrer',
    decoding = 'async',
    loading,
    ...props
  }: CachedImageProps) => {
    const finalKey = buildMediaCacheKey(src || '', cacheKey);
    const inferredCategory: MobileMediaCategory =
      mediaType ||
      (finalKey.includes('logo') || finalKey.includes('icon') || finalKey.includes('assinatura')
        ? 'logo'
        : finalKey.includes('user_') || finalKey.includes('foto') || finalKey.includes('avatar')
          ? 'avatar'
          : 'general');

    // Leitura síncrona (0ms) do cache L1 (funciona mesmo quando src vem vazio do cache local do localStorage)
    const [localSrc, setLocalSrc] = useState<string | null>(() => {
      if (finalKey) {
        const fromKey = getMediaSync(finalKey);
        if (fromKey) return fromKey;
      }
      if (src) {
        return getMediaSync(buildMediaCacheKey(src)) || src;
      }
      return null;
    });

    useEffect(() => {
      if (!src && !finalKey) {
        setLocalSrc(null);
        return;
      }

      const syncHit =
        (finalKey ? getMediaSync(finalKey) : null) ||
        (src ? getMediaSync(buildMediaCacheKey(src)) : null);

      if (syncHit && (!src || syncHit !== src)) {
        setLocalSrc(syncHit);
      } else if (src) {
        setLocalSrc(src);
      }

      let isMounted = true;

      if (finalKey) {
        getMedia(finalKey)
          .then((cached) => {
            if (!isMounted) return;
            if (cached && !src) {
              // Foto recuperada diretamente do IndexedDB antes mesmo do Firestore terminar de baixar a coleção
              setLocalSrc(cached);
            } else if (src) {
              ensureOptimizedMediaCached(finalKey, src, inferredCategory)
                .then((optimized) => {
                  if (isMounted && optimized) {
                    setLocalSrc(optimized);
                  }
                })
                .catch(() => {});
            } else if (cached) {
              setLocalSrc(cached);
            } else {
              setLocalSrc(null);
            }
          })
          .catch(() => {
            if (isMounted) setLocalSrc(src || null);
          });
      }

      return () => {
        isMounted = false;
      };
    }, [src, finalKey, inferredCategory]);

    if (!localSrc) return <>{fallback}</>;

    return (
      <img
        src={localSrc}
        className={className}
        alt={alt}
        referrerPolicy={referrerPolicy}
        decoding={decoding}
        loading={loading || (priority ? 'eager' : 'lazy')}
        onError={() => setLocalSrc(null)}
        {...props}
      />
    );
  }
);


