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

    // Leitura síncrona (0ms) do cache L1 se a imagem já tiver sido pré-carregada no IndexedDB
    const [localSrc, setLocalSrc] = useState<string | null>(() => {
      if (!src) return null;
      return getMediaSync(finalKey) || getMediaSync(buildMediaCacheKey(src)) || src;
    });

    useEffect(() => {
      if (!src) {
        setLocalSrc(null);
        return;
      }

      const syncHit = getMediaSync(finalKey) || getMediaSync(buildMediaCacheKey(src));
      if (syncHit) {
        setLocalSrc(syncHit);
        return;
      }

      let isMounted = true;

      getMedia(finalKey)
        .then((cached) => {
          if (!isMounted) return;
          if (cached) {
            setLocalSrc(cached);
          } else {
            setLocalSrc(src);
            ensureOptimizedMediaCached(finalKey, src, inferredCategory)
              .then((optimized) => {
                if (isMounted && optimized) {
                  setLocalSrc(optimized);
                }
              })
              .catch(() => {});
          }
        })
        .catch(() => {
          if (isMounted) setLocalSrc(src);
        });

      return () => {
        isMounted = false;
      };
    }, [src, finalKey, inferredCategory]);

    if (!localSrc) return null;

    return (
      <img
        src={localSrc}
        className={className}
        alt={alt}
        referrerPolicy={referrerPolicy}
        decoding={decoding}
        loading={loading || (priority ? 'eager' : 'lazy')}
        {...props}
      />
    );
  }
);

