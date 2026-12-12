let installed = false;

/**
 * Strips heavy Base64 data URIs (member photos, PDF attachments, canvas snapshots)
 * and oversized inline strings when serializing objects to localStorage cache.
 * Full-resolution assets remain 100% intact in React state and Firebase Firestore.
 */
export function serializeForLocalCache(data: any, stripDuplicateKeys: string[] = []): string {
  const skipSet = new Set(stripDuplicateKeys);
  return JSON.stringify(data, function (key, value) {
    if (skipSet.has(key)) {
      return undefined;
    }
    if (typeof value === 'string') {
      // Preserve system icon and church logo for immediate boot, strip heavier Base64 payloads
      if (value.startsWith('data:')) {
        if (key === 'icone_sistema' && value.length <= 150000) {
          return value;
        }
        if ((key === 'logo' || key === 'logo_url') && value.length <= 40000) {
          return value;
        }
        if (value.length > 2048) {
          return '';
        }
      } else if (value.length > 50000) {
        return value.slice(0, 50000);
      }
    }
    return value;
  });
}

export function installGlobalStorageQuotaGuard(): void {
  if (installed || typeof window === 'undefined' || typeof Storage === 'undefined') return;
  installed = true;

  const originalSetItem = Storage.prototype.setItem;

  Storage.prototype.setItem = function guardedSetItem(key: string, value: string) {
    try {
      return originalSetItem.call(this, key, value);
    } catch (err: any) {
      const isQuota =
        err?.name === 'QuotaExceededError' ||
        err?.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
        err?.code === 22 ||
        err?.code === 1014;

      if (!isQuota) throw err;

      try {
        // 1. Evict non-essential and regenerable local cache keys first to preserve critical app state
        const keysToEvict: string[] = [];
        for (let i = 0; i < this.length; i++) {
          const k = this.key(i);
          if (
            k &&
            k !== key &&
            !k.startsWith('gipp_official_system_') &&
            !k.startsWith('gipp_church_boot_meta_') &&
            (k.includes('cache') ||
              k.includes('Cache') ||
              k.includes('preview') ||
              k.includes('ebd_offline_') ||
              k.includes('temp_') ||
              k === 'gipp_portal_db_cache' ||
              k === 'gipp_financeiro')
          ) {
            keysToEvict.push(k);
          }
        }
        keysToEvict.forEach((k) => {
          try {
            this.removeItem(k);
          } catch {
            // ignore
          }
        });

        // 2. If the incoming payload itself is an oversized JSON cache (> 200KB), compact its Base64 strings automatically
        let finalValue = value;
        if (typeof value === 'string' && value.length > 200000 && (value.startsWith('{') || value.startsWith('['))) {
          try {
            const parsed = JSON.parse(value);
            finalValue = serializeForLocalCache(parsed);
          } catch {
            // keep original value if not valid JSON
          }
        }

        // Silent background recovery — do not spam toast notifications when eviction succeeds
        return originalSetItem.call(this, key, finalValue);
      } catch {
        // Secondary eviction: remove largest non-auth local cache key if still full
        try {
          let largestKey: string | null = null;
          let largestSize = 0;
          for (let i = 0; i < this.length; i++) {
            const k = this.key(i);
            if (
              k &&
              k !== key &&
              !k.startsWith('gipp_official_system_') &&
              !k.startsWith('gipp_church_boot_meta_') &&
              !k.includes('auth') &&
              !k.includes('login') &&
              !k.includes('theme') &&
              !k.includes('firebase')
            ) {
              const v = this.getItem(k) || '';
              if (v.length > largestSize) {
                largestSize = v.length;
                largestKey = k;
              }
            }
          }
          if (largestKey) {
            this.removeItem(largestKey);
            return originalSetItem.call(this, key, value);
          }
        } catch {
          // ignore
        }
        console.warn(`[safeStorage] Quota exceeded while saving "${key}"; relying on online Firestore state.`);
      }
    }
  };
}
