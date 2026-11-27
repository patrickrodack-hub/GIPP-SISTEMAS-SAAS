let installed = false;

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
        // Evict non-essential cache keys first to preserve critical app state
        const keysToEvict: string[] = [];
        for (let i = 0; i < this.length; i++) {
          const k = this.key(i);
          if (
            k &&
            k !== key &&
            (k.includes('cache') ||
              k.includes('Cache') ||
              k.includes('preview') ||
              k.includes('ebd_offline_') ||
              k.includes('temp_'))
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

        try {
          window.dispatchEvent(new CustomEvent('gipp_storage_quota_warning', { detail: { key } }));
        } catch {
          // ignore
        }

        return originalSetItem.call(this, key, value);
      } catch {
        console.warn(`[safeStorage] Quota exceeded while saving "${key}".`);
      }
    }
  };
}
