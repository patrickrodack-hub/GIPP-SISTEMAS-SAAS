// Safe browser storage helpers & global localStorage quota guard.
// Prevents QuotaExceededError or sandboxed Storage SecurityError from crashing React flows.

const memoryFallbackStore = new Map<string, string>();
let quotaGuardInstalled = false;

const PRUNABLE_CACHE_PATTERNS = [
  /cache/i,
  /backup/i,
  /ebd_.*(revista|licao|cover|capa)/i,
  /optimization/i,
  /telemetry/i,
  /preview/i,
  /draft/i,
  /logs$/i,
];

function isQuotaError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { name?: string; code?: number; message?: string };
  return (
    e.name === 'QuotaExceededError' ||
    e.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    e.code === 22 ||
    e.code === 1014 ||
    (typeof e.message === 'string' && /quota/i.test(e.message))
  );
}

function pruneDisposableCacheKeys(storage: Storage, protectedKey: string): number {
  let removed = 0;
  try {
    const keys: string[] = [];
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i);
      if (k && k !== protectedKey) keys.push(k);
    }

    // Remove disposable/regenerable caches largest-first
    const candidates = keys
      .filter((k) => PRUNABLE_CACHE_PATTERNS.some((rx) => rx.test(k)))
      .map((k) => {
        let len = 0;
        try {
          len = (storage.getItem(k) || '').length;
        } catch {
          len = 0;
        }
        return { key: k, len };
      })
      .sort((a, b) => b.len - a.len);

    for (const item of candidates) {
      try {
        storage.removeItem(item.key);
        removed++;
      } catch {
        // ignore individual removal errors
      }
    }
  } catch {
    // ignore iteration errors
  }
  return removed;
}

export function installGlobalStorageQuotaGuard(): void {
  if (quotaGuardInstalled || typeof window === 'undefined') return;
  quotaGuardInstalled = true;

  try {
    const storageProto = window.Storage?.prototype;
    if (!storageProto) return;

    const nativeSetItem = storageProto.setItem;
    const nativeGetItem = storageProto.getItem;
    const nativeRemoveItem = storageProto.removeItem;

    if (typeof nativeSetItem === 'function') {
      storageProto.setItem = function patchedSetItem(this: Storage, key: string, value: string): void {
        const strKey = String(key);
        const strVal = String(value);
        try {
          nativeSetItem.call(this, strKey, strVal);
          memoryFallbackStore.delete(strKey);
        } catch (err) {
          if (isQuotaError(err)) {
            const pruned = pruneDisposableCacheKeys(this, strKey);
            if (pruned > 0) {
              try {
                nativeSetItem.call(this, strKey, strVal);
                memoryFallbackStore.delete(strKey);
                return;
              } catch {
                // fall through to graceful fallback
              }
            }
            memoryFallbackStore.set(strKey, strVal);
            console.warn(
              `[GIPP Storage Guard] Limite de armazenamento do navegador atingido ao salvar "${strKey}". Mantido em memória temporária.`
            );
            try {
              window.dispatchEvent(
                new CustomEvent('gipp_storage_quota_warning', { detail: { key: strKey } })
              );
            } catch {
              // ignore event dispatch failure
            }
            return;
          }
          // SecurityError in strict iframes: keep in memory silently
          memoryFallbackStore.set(strKey, strVal);
        }
      };
    }

    if (typeof nativeGetItem === 'function') {
      storageProto.getItem = function patchedGetItem(this: Storage, key: string): string | null {
        const strKey = String(key);
        try {
          const val = nativeGetItem.call(this, strKey);
          if (val !== null) return val;
          return memoryFallbackStore.has(strKey) ? memoryFallbackStore.get(strKey)! : null;
        } catch {
          return memoryFallbackStore.has(strKey) ? memoryFallbackStore.get(strKey)! : null;
        }
      };
    }

    if (typeof nativeRemoveItem === 'function') {
      storageProto.removeItem = function patchedRemoveItem(this: Storage, key: string): void {
        const strKey = String(key);
        memoryFallbackStore.delete(strKey);
        try {
          nativeRemoveItem.call(this, strKey);
        } catch {
          // ignore
        }
      };
    }
  } catch (err) {
    console.warn('[GIPP Storage Guard] Não foi possível inicializar o protetor de quota:', err);
  }
}

export function safeGetItem(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return memoryFallbackStore.get(key) ?? null;
  }
}

export function safeSetItem(key: string, value: string): boolean {
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    memoryFallbackStore.set(key, value);
    return false;
  }
}

export function safeRemoveItem(key: string): void {
  memoryFallbackStore.delete(key);
  try {
    window.localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

export function safeGetJSON<T>(key: string, fallback: T): T {
  const raw = safeGetItem(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function safeSetJSON(key: string, value: unknown): boolean {
  try {
    return safeSetItem(key, JSON.stringify(value));
  } catch {
    return false;
  }
}
