/**
 * Cache de inicialização instantânea (0ms) para identidade da igreja,
 * plano de fundo (papel_parede), logo e preferências visuais de login.
 *
 * - Metadados leves + URLs externas ficam no localStorage (leitura síncrona no 1º frame).
 * - Imagens Base64 pesadas (papel_parede / logo em alta resolução) ficam no IndexedDB
 *   sem estourar a quota de 5MB do localStorage e carregam em ~5-15ms antes mesmo do Auth.
 */

const IDB_NAME = 'gipp_instant_boot_media_v1';
const IDB_STORE = 'church_media';
const IDB_VERSION = 1;
const META_PREFIX = 'gipp_church_boot_meta_v1_';

export interface ChurchBootMeta {
  nome?: string;
  pastor?: string;
  pastor_presidente?: string;
  endereco?: string;
  cidade?: string;
  uf?: string;
  telefone?: string;
  whatsapp?: string;
  email?: string;
  site?: string;
  instagram?: string;
  cor_tema?: string;
  papel_parede?: string | null;
  papel_parede_opacidade?: number;
  tipo_animacao?: string;
  login_premium?: boolean;
  saas_nome_sistema?: string;
  logo?: string | null;
  member_auto_login?: boolean;
  updatedAt?: number;
}

export interface ChurchBootMedia {
  appId: string;
  papel_parede?: string | null;
  logo?: string | null;
  icone_sistema?: string | null;
  updatedAt: number;
}

const isCompactForLocalStorage = (val: unknown, maxLen = 45000): val is string => {
  if (typeof val !== 'string' || !val) return false;
  if (val.startsWith('http://') || val.startsWith('https://') || val.startsWith('/')) {
    return val.length <= 2048;
  }
  return val.length <= maxLen;
};

export const preloadImageAsset = (src?: string | null): void => {
  if (typeof window === 'undefined' || typeof src !== 'string' || !src) return;
  if (!src.startsWith('http://') && !src.startsWith('https://')) return;
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = src;
  } catch {
    // ignore preload errors
  }
};

export const readBootMetaSync = (appId: string): ChurchBootMeta | null => {
  if (typeof window === 'undefined' || !appId) return null;
  try {
    const raw = localStorage.getItem(`${META_PREFIX}${appId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      if (parsed.papel_parede) preloadImageAsset(parsed.papel_parede);
      if (parsed.logo) preloadImageAsset(parsed.logo);
      return parsed as ChurchBootMeta;
    }
  } catch {
    // ignore corrupted cache
  }
  return null;
};

export const saveBootMetaSync = (appId: string, igreja: any): void => {
  if (typeof window === 'undefined' || !appId || !igreja || typeof igreja !== 'object') return;
  try {
    const meta: ChurchBootMeta = {
      nome: igreja.nome,
      pastor: igreja.pastor,
      pastor_presidente: igreja.pastor_presidente,
      endereco: igreja.endereco,
      cidade: igreja.cidade,
      uf: igreja.uf,
      telefone: igreja.telefone,
      whatsapp: igreja.whatsapp,
      email: igreja.email,
      site: igreja.site,
      instagram: igreja.instagram,
      cor_tema: igreja.cor_tema,
      papel_parede_opacidade: igreja.papel_parede_opacidade,
      tipo_animacao: igreja.tipo_animacao,
      login_premium: igreja.login_premium,
      saas_nome_sistema: igreja.saas_nome_sistema,
      member_auto_login: igreja.member_auto_login,
      updatedAt: Date.now(),
    };

    if (igreja.papel_parede === null) {
      meta.papel_parede = null;
    } else if (isCompactForLocalStorage(igreja.papel_parede, 45000)) {
      meta.papel_parede = igreja.papel_parede;
      preloadImageAsset(igreja.papel_parede);
    }

    if (igreja.logo === null) {
      meta.logo = null;
    } else if (isCompactForLocalStorage(igreja.logo, 45000)) {
      meta.logo = igreja.logo;
      preloadImageAsset(igreja.logo);
    }

    localStorage.setItem(`${META_PREFIX}${appId}`, JSON.stringify(meta));
  } catch {
    // ignore storage quota errors
  }
};

const openMediaDb = (): Promise<IDBDatabase | null> => {
  if (typeof window === 'undefined' || typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE, { keyPath: 'appId' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
};

export const readBootMediaFromIdb = async (appId: string): Promise<ChurchBootMedia | null> => {
  if (!appId) return null;
  const db = await openMediaDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(appId);
      req.onsuccess = () => {
        const result = req.result as ChurchBootMedia | undefined;
        resolve(result || null);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
};

export const saveBootMediaToIdb = async (appId: string, igreja: any): Promise<void> => {
  if (!appId || !igreja || typeof igreja !== 'object') return;
  const hasAny =
    igreja.papel_parede !== undefined ||
    igreja.logo !== undefined ||
    igreja.icone_sistema !== undefined;
  if (!hasAny) return;

  const db = await openMediaDb();
  if (!db) return;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      const payload: ChurchBootMedia = {
        appId,
        papel_parede: igreja.papel_parede ?? null,
        logo: igreja.logo ?? null,
        icone_sistema: igreja.icone_sistema ?? null,
        updatedAt: Date.now(),
      };
      store.put(payload);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
};
