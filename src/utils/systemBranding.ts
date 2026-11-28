/**
 * Central System Branding Authority (GIPP)
 * Ensures the official System Icon (icone_sistema) and System Name (saas_nome_sistema)
 * are strictly enforced and never overwritten across Vercel, GitHub, Developer Mode,
 * Windows, iOS, Android, and all web browsers.
 */

export const DEFAULT_SYSTEM_ICON = 'https://cdn-icons-png.flaticon.com/512/3004/3004613.png';
export const DEFAULT_SYSTEM_NAME = 'GIPP';
export const DEFAULT_SYSTEM_FULL_TITLE = 'Gestão de Igreja - GIPP';

export const STORAGE_KEY_SYSTEM_ICON = 'gipp_official_system_icon';
export const STORAGE_KEY_SYSTEM_NAME = 'gipp_official_system_name';
export const STORAGE_KEY_SYSTEM_ICON_180 = 'gipp_official_system_icon_180';
export const STORAGE_KEY_SYSTEM_ICON_192 = 'gipp_official_system_icon_192';
export const STORAGE_KEY_SYSTEM_ICON_512 = 'gipp_official_system_icon_512';

let currentBlobManifestUrl: string | null = null;
let lastRenderedIconSource = '';
let brandingObserverInstalled = false;
let lockedIconHref = DEFAULT_SYSTEM_ICON;
let lockedAppleIconHref = DEFAULT_SYSTEM_ICON;
let lockedShortName = DEFAULT_SYSTEM_NAME;
let lockedFullTitle = DEFAULT_SYSTEM_FULL_TITLE;

export function getPersistedSystemIcon(): string {
  if (typeof window === 'undefined') return DEFAULT_SYSTEM_ICON;
  try {
    const saved = localStorage.getItem(STORAGE_KEY_SYSTEM_ICON);
    if (saved && saved.trim().length > 10) {
      return saved.trim();
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_SYSTEM_ICON;
}

export function getPersistedSystemName(): string {
  if (typeof window === 'undefined') return DEFAULT_SYSTEM_NAME;
  try {
    const saved = localStorage.getItem(STORAGE_KEY_SYSTEM_NAME);
    if (saved && saved.trim().length > 0) {
      return saved.trim();
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_SYSTEM_NAME;
}

export function resolveOfficialSystemIcon(...candidates: Array<string | undefined | null>): string {
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.trim().length > 10) {
      return candidate.trim();
    }
  }
  return getPersistedSystemIcon();
}

export function resolveOfficialSystemName(...candidates: Array<string | undefined | null>): string {
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.trim().length > 0) {
      return candidate.trim();
    }
  }
  return getPersistedSystemName();
}

export function formatSystemTitles(rawName?: string | null): {
  shortName: string;
  fullName: string;
  pageTitle: string;
} {
  const clean = (rawName || '').trim();
  if (!clean) {
    return {
      shortName: DEFAULT_SYSTEM_NAME,
      fullName: 'GIPP - Gestão Eclesiástica Integrada',
      pageTitle: DEFAULT_SYSTEM_FULL_TITLE,
    };
  }
  const shortName = clean.length <= 12 ? clean : clean.split(/[\s\-–—]+/)[0].slice(0, 12) || DEFAULT_SYSTEM_NAME;
  const fullName = clean.toUpperCase().includes('GIPP') && clean.length > 6
    ? clean
    : `${clean} - Gestão Eclesiástica Integrada`;
  const pageTitle = clean.toUpperCase() === 'GIPP' ? DEFAULT_SYSTEM_FULL_TITLE : clean;
  return { shortName, fullName, pageTitle };
}

/**
 * Normalizes any icon URL or Base64 image into a clean square PNG Data URL
 * of the target size (180x180 for iOS, 192x192 & 512x512 for Android/Windows).
 */
async function renderSquarePngIcon(src: string, size: number): Promise<string> {
  if (typeof document === 'undefined') return src;
  return new Promise((resolve) => {
    try {
      const img = new Image();
      if (!src.startsWith('data:')) {
        img.crossOrigin = 'anonymous';
      }
      const timeout = setTimeout(() => resolve(src), 3500);
      img.onload = () => {
        clearTimeout(timeout);
        try {
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(src);
            return;
          }
          ctx.clearRect(0, 0, size, size);
          const scale = Math.min(size / (img.naturalWidth || size), size / (img.naturalHeight || size));
          const drawW = (img.naturalWidth || size) * scale;
          const drawH = (img.naturalHeight || size) * scale;
          const offsetX = (size - drawW) / 2;
          const offsetY = (size - drawH) / 2;
          ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
          const pngDataUrl = canvas.toDataURL('image/png');
          resolve(pngDataUrl && pngDataUrl.startsWith('data:image/png') ? pngDataUrl : src);
        } catch {
          resolve(src);
        }
      };
      img.onerror = () => {
        clearTimeout(timeout);
        resolve(src);
      };
      img.src = src;
    } catch {
      resolve(src);
    }
  });
}

function upsertHeadLink(rel: string, attrs: Record<string, string>): HTMLLinkElement | null {
  if (typeof document === 'undefined') return null;
  let selector = `link[rel="${rel}"]`;
  if (attrs.id) {
    selector = `link#${attrs.id}`;
  } else if (attrs.sizes) {
    selector = `link[rel="${rel}"][sizes="${attrs.sizes}"]`;
  }
  let el = document.querySelector(selector) as HTMLLinkElement | null;
  if (!el) {
    el = document.querySelector(`link[rel="${rel}"]`) as HTMLLinkElement | null;
  }
  if (!el) {
    el = document.createElement('link');
    el.rel = rel;
    document.head.appendChild(el);
  }
  Object.entries(attrs).forEach(([k, v]) => {
    el!.setAttribute(k, v);
  });
  return el;
}

function upsertHeadMeta(attrName: 'name' | 'property', attrVal: string, content: string): void {
  if (typeof document === 'undefined') return;
  let el = document.querySelector(`meta[${attrName}="${attrVal}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrVal);
    document.head.appendChild(el);
  }
  if (el.getAttribute('content') !== content) {
    el.setAttribute('content', content);
  }
}

function applyDomBrandingTags(
  iconHref: string,
  appleIconHref: string,
  shortName: string,
  fullName: string,
  pageTitle: string
) {
  if (typeof document === 'undefined') return;

  lockedIconHref = iconHref;
  lockedAppleIconHref = appleIconHref;
  lockedShortName = shortName;
  lockedFullTitle = pageTitle;

  if (document.title !== pageTitle) {
    document.title = pageTitle;
  }

  // Browser Favicons (Chrome, Edge, Firefox, Safari, Opera)
  const allIconLinks = document.querySelectorAll("link[rel='icon'], link[rel='shortcut icon']");
  if (allIconLinks.length === 0) {
    upsertHeadLink('icon', { type: 'image/png', href: iconHref });
    upsertHeadLink('shortcut icon', { type: 'image/png', href: iconHref });
  } else {
    allIconLinks.forEach((lnk) => {
      const linkEl = lnk as HTMLLinkElement;
      if (linkEl.getAttribute('href') !== iconHref) {
        linkEl.setAttribute('type', 'image/png');
        linkEl.setAttribute('href', iconHref);
      }
    });
  }

  // iOS / iPadOS Home Screen Icons & Titles
  const allAppleIcons = document.querySelectorAll("link[rel='apple-touch-icon'], link[rel='apple-touch-icon-precomposed']");
  if (allAppleIcons.length === 0) {
    upsertHeadLink('apple-touch-icon', { sizes: '180x180', href: appleIconHref });
  } else {
    allAppleIcons.forEach((lnk) => {
      const linkEl = lnk as HTMLLinkElement;
      if (linkEl.getAttribute('href') !== appleIconHref) {
        linkEl.setAttribute('sizes', '180x180');
        linkEl.setAttribute('href', appleIconHref);
      }
    });
  }

  upsertHeadMeta('name', 'apple-mobile-web-app-title', shortName);
  upsertHeadMeta('name', 'application-name', shortName);

  // Windows 10/11 Tiles & Desktop Taskbar metadata
  upsertHeadMeta('name', 'msapplication-TileImage', iconHref);
  upsertHeadMeta('name', 'msapplication-TileColor', '#0f172a');
  upsertHeadMeta('name', 'msapplication-tooltip', fullName);

  // OpenGraph / Social / Vercel & GitHub Link Previews
  upsertHeadMeta('property', 'og:title', pageTitle);
  upsertHeadMeta('property', 'og:site_name', shortName);
  upsertHeadMeta('property', 'og:image', iconHref);
}

function installBrandingLockObserver() {
  if (brandingObserverInstalled || typeof document === 'undefined' || typeof MutationObserver === 'undefined') {
    return;
  }
  brandingObserverInstalled = true;

  const observer = new MutationObserver(() => {
    if (document.title !== lockedFullTitle) {
      document.title = lockedFullTitle;
    }
    const iconEl = document.querySelector("link[rel~='icon']") as HTMLLinkElement | null;
    if (iconEl && iconEl.getAttribute('href') !== lockedIconHref) {
      iconEl.setAttribute('href', lockedIconHref);
    }
    const appleEl = document.querySelector("link[rel='apple-touch-icon']") as HTMLLinkElement | null;
    if (appleEl && appleEl.getAttribute('href') !== lockedAppleIconHref) {
      appleEl.setAttribute('href', lockedAppleIconHref);
    }
  });

  observer.observe(document.head, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['href', 'content'],
  });
}

function buildDynamicManifestObject(
  shortName: string,
  fullName: string,
  icon192: string,
  icon512: string,
  icon180: string
) {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const startUrl = typeof window !== 'undefined'
    ? window.location.origin + window.location.pathname + window.location.search
    : '/';

  return {
    id: origin ? `${origin}/` : '/',
    name: fullName,
    short_name: shortName,
    description: 'Sistema de Gestão Eclesiástica Integrada GIPP para Igrejas e Membros',
    start_url: startUrl,
    scope: origin ? `${origin}/` : '/',
    display: 'standalone',
    display_override: ['window-controls-overlay', 'standalone', 'minimal-ui'],
    background_color: '#0f172a',
    theme_color: '#0f172a',
    orientation: 'any',
    categories: ['productivity', 'business', 'utilities'],
    icons: [
      {
        src: icon192,
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: icon192,
        sizes: '192x192',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: icon512,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: icon512,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: icon180,
        sizes: '180x180',
        type: 'image/png',
        purpose: 'any',
      },
    ],
  };
}

/**
 * Enforces the official System Icon and System Name across the browser DOM,
 * Web App Manifest, Service Worker, and Backend Server cache.
 */
export async function enforceSystemBranding(
  rawIcon?: string | null,
  rawName?: string | null,
  syncToBackend = false
): Promise<void> {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const resolvedIcon = resolveOfficialSystemIcon(rawIcon);
  const resolvedName = resolveOfficialSystemName(rawName);
  const { shortName, fullName, pageTitle } = formatSystemTitles(resolvedName);

  try {
    if (resolvedIcon && resolvedIcon.length > 10) {
      localStorage.setItem(STORAGE_KEY_SYSTEM_ICON, resolvedIcon);
    }
    if (resolvedName && resolvedName.length > 0) {
      localStorage.setItem(STORAGE_KEY_SYSTEM_NAME, resolvedName);
    }
  } catch {
    // ignore storage quota errors
  }

  // Apply immediate synchronous tags first
  const cached180 = localStorage.getItem(STORAGE_KEY_SYSTEM_ICON_180) || resolvedIcon;
  const cached192 = localStorage.getItem(STORAGE_KEY_SYSTEM_ICON_192) || resolvedIcon;
  const cached512 = localStorage.getItem(STORAGE_KEY_SYSTEM_ICON_512) || resolvedIcon;

  applyDomBrandingTags(cached192, cached180, shortName, fullName, pageTitle);
  installBrandingLockObserver();

  // Generate normalized square PNGs when the source icon changes
  let icon180 = cached180;
  let icon192 = cached192;
  let icon512 = cached512;

  if (lastRenderedIconSource !== resolvedIcon) {
    lastRenderedIconSource = resolvedIcon;
    const [p180, p192, p512] = await Promise.all([
      renderSquarePngIcon(resolvedIcon, 180),
      renderSquarePngIcon(resolvedIcon, 192),
      renderSquarePngIcon(resolvedIcon, 512),
    ]);
    icon180 = p180;
    icon192 = p192;
    icon512 = p512;

    try {
      localStorage.setItem(STORAGE_KEY_SYSTEM_ICON_180, icon180);
      localStorage.setItem(STORAGE_KEY_SYSTEM_ICON_192, icon192);
      if (icon512.length <= 180000) {
        localStorage.setItem(STORAGE_KEY_SYSTEM_ICON_512, icon512);
      }
    } catch {
      // ignore storage errors
    }

    applyDomBrandingTags(icon192, icon180, shortName, fullName, pageTitle);
  }

  // Update dynamic Web App Manifest
  const manifestObj = buildDynamicManifestObject(shortName, fullName, icon192, icon512, icon180);
  try {
    const manifestBlob = new Blob([JSON.stringify(manifestObj)], { type: 'application/manifest+json' });
    const newBlobUrl = URL.createObjectURL(manifestBlob);
    if (currentBlobManifestUrl) {
      URL.revokeObjectURL(currentBlobManifestUrl);
    }
    currentBlobManifestUrl = newBlobUrl;
    upsertHeadLink('manifest', { id: 'gipp-pwa-manifest', href: newBlobUrl });
  } catch {
    upsertHeadLink('manifest', { id: 'gipp-pwa-manifest', href: '/manifest.json' });
  }

  // Notify Service Worker so /manifest.json and icon routes work offline and on static hosts (GitHub/Vercel)
  try {
    if ('serviceWorker' in navigator) {
      const msg = {
        type: 'GIPP_UPDATE_BRANDING',
        icon: icon512 || resolvedIcon,
        icon192,
        icon180,
        shortName,
        fullName,
        manifest: manifestObj,
      };
      if (navigator.serviceWorker.controller) {
        navigator.serviceWorker.controller.postMessage(msg);
      } else {
        navigator.serviceWorker.ready.then((reg) => {
          reg.active?.postMessage(msg);
        }).catch(() => {});
      }
    }
  } catch {
    // ignore SW errors
  }

  // Optionally push updated branding to backend API so HTTP /manifest.json and /apple-touch-icon.png serve it directly
  if (syncToBackend) {
    try {
      fetch('/api/system-branding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          icone_sistema: icon512 || resolvedIcon,
          saas_nome_sistema: resolvedName,
        }),
      }).catch(() => {});
    } catch {
      // ignore network error
    }
  }
}
