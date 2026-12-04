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
export const STORAGE_KEY_SYSTEM_BADGE_96 = 'gipp_official_system_badge_96_v2';
export const BRANDING_SW_CACHE_NAME = 'gipp-branding-v1';
export const SYSTEM_BADGE_URL = '/pwa-badge-v2.png';
export const CHURCH_NOTIF_LOGO_URL = '/church-notification-logo.png';

let currentBlobManifestUrl: string | null = null;
let lastRenderedIconSource = '';
let lastSyncedChurchLogoSource = '';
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

function dataUrlToBlobResponse(dataUrl: string): Response | null {
  try {
    const match = String(dataUrl || '').match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (!match || !match[2]) return null;
    const mime = match[1] || 'image/png';
    const binaryStr = atob(match[2]);
    const bytes = new Uint8Array(binaryStr.length);
    for (let i = 0; i < binaryStr.length; i++) {
      bytes[i] = binaryStr.charCodeAt(i);
    }
    return new Response(bytes.buffer, {
      status: 200,
      headers: {
        'Content-Type': mime,
        'Cache-Control': 'no-cache, must-revalidate',
      },
    });
  } catch {
    return null;
  }
}

async function putDataUrlInBrandingCache(pathname: string, dataUrl: string): Promise<void> {
  if (typeof window === 'undefined' || !('caches' in window)) return;
  const resp = dataUrlToBlobResponse(dataUrl);
  if (!resp) return;
  try {
    const cache = await window.caches.open(BRANDING_SW_CACHE_NAME);
    await cache.put(pathname, resp);
  } catch {
    // ignore cache errors
  }
}

function drawMonochromeTextFallback(shortName: string, size: number): string {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';
    ctx.clearRect(0, 0, size, size);
    const label = String(shortName || 'GIPP').trim().slice(0, 4).toUpperCase() || 'GIPP';
    const fontSize = label.length <= 2 ? Math.round(size * 0.48) : label.length === 3 ? Math.round(size * 0.36) : Math.round(size * 0.30);
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${fontSize}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, size / 2, size / 2 + 2);
    return canvas.toDataURL('image/png');
  } catch {
    return '';
  }
}

/**
 * Generates an Android-compliant transparent-background monochrome PNG badge (96x96)
 * from the official system logo so Android displays the crisp system emblem on the LEFT
 * instead of a solid blank white circle.
 */
export async function renderMonochromeBadgePng(
  src: string,
  shortName = DEFAULT_SYSTEM_NAME,
  size = 96
): Promise<string> {
  if (typeof document === 'undefined') return '';
  return new Promise((resolve) => {
    try {
      const img = new Image();
      if (!src.startsWith('data:')) {
        img.crossOrigin = 'anonymous';
      }
      const timeout = setTimeout(() => resolve(drawMonochromeTextFallback(shortName, size)), 3500);
      img.onload = () => {
        clearTimeout(timeout);
        try {
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (!ctx) {
            resolve(drawMonochromeTextFallback(shortName, size));
            return;
          }
          ctx.clearRect(0, 0, size, size);
          const pad = Math.round(size * 0.06);
          const avail = size - pad * 2;
          const scale = Math.min(avail / (img.naturalWidth || avail), avail / (img.naturalHeight || avail));
          const drawW = Math.max(1, Math.round((img.naturalWidth || avail) * scale));
          const drawH = Math.max(1, Math.round((img.naturalHeight || avail) * scale));
          const drawX = Math.floor((size - drawW) / 2);
          const drawY = Math.floor((size - drawH) / 2);
          ctx.drawImage(img, drawX, drawY, drawW, drawH);

          const imgData = ctx.getImageData(0, 0, size, size);
          const d = imgData.data;

          // Mede transparência APENAS dentro da área desenhada da imagem (ignorando a margem externa)
          let innerTotal = 0;
          let innerTransparent = 0;
          for (let y = drawY; y < drawY + drawH; y++) {
            for (let x = drawX; x < drawX + drawW; x++) {
              innerTotal++;
              const a = d[(y * size + x) * 4 + 3];
              if (a < 30) innerTransparent++;
            }
          }

          let visiblePixels = 0;
          const innerTransparentRatio = innerTotal > 0 ? innerTransparent / innerTotal : 0;

          if (innerTransparentRatio > 0.22) {
            // Logo já possui fundo transparente real dentro da área da arte
            for (let i = 0; i < d.length; i += 4) {
              if (d[i + 3] >= 30) {
                d[i] = 255;
                d[i + 1] = 255;
                d[i + 2] = 255;
                visiblePixels++;
              } else {
                d[i + 3] = 0;
              }
            }
          } else {
            // Logo com fundo opaco (ex: quadrado preto com texto branco "GIPP"):
            // Amostra 8 pontos nas bordas internas da arte para identificar a cor de fundo com precisão
            const inset = Math.max(2, Math.round(Math.min(drawW, drawH) * 0.06));
            const minX = drawX + inset;
            const maxX = Math.max(minX, drawX + drawW - 1 - inset);
            const minY = drawY + inset;
            const maxY = Math.max(minY, drawY + drawH - 1 - inset);
            const midX = Math.floor((minX + maxX) / 2);
            const midY = Math.floor((minY + maxY) / 2);

            const sampleCoords = [
              [minX, minY],
              [maxX, minY],
              [minX, maxY],
              [maxX, maxY],
              [midX, minY],
              [midX, maxY],
              [minX, midY],
              [maxX, midY],
            ];
            let bgR = 0, bgG = 0, bgB = 0, validSamples = 0;
            sampleCoords.forEach(([sx, sy]) => {
              const idx = (sy * size + sx) * 4;
              if (d[idx + 3] >= 120) {
                bgR += d[idx];
                bgG += d[idx + 1];
                bgB += d[idx + 2];
                validSamples++;
              }
            });
            if (validSamples > 0) {
              bgR /= validSamples;
              bgG /= validSamples;
              bgB /= validSamples;
            }

            for (let i = 0; i < d.length; i += 4) {
              if (d[i + 3] < 20) {
                d[i + 3] = 0;
                continue;
              }
              const dr = d[i] - bgR;
              const dg = d[i + 1] - bgG;
              const db = d[i + 2] - bgB;
              const dist = Math.sqrt(dr * dr + dg * dg + db * db);
              if (dist < 48) {
                d[i + 3] = 0;
              } else if (dist < 115) {
                const alpha = Math.min(255, Math.round(((dist - 48) / 67) * 255));
                d[i] = 255;
                d[i + 1] = 255;
                d[i + 2] = 255;
                d[i + 3] = alpha;
                if (alpha > 80) visiblePixels++;
              } else {
                d[i] = 255;
                d[i + 1] = 255;
                d[i + 2] = 255;
                d[i + 3] = 255;
                visiblePixels++;
              }
            }
          }

          // Garante que o resultado não ficou nem vazio (<1.5%) nem um bloco sólido (>72%)
          const fillRatio = innerTotal > 0 ? visiblePixels / innerTotal : 0;
          if (fillRatio < 0.015 || fillRatio > 0.72) {
            resolve(drawMonochromeTextFallback(shortName, size));
            return;
          }

          ctx.putImageData(imgData, 0, 0);
          const result = canvas.toDataURL('image/png');
          resolve(result && result.startsWith('data:image/png') ? result : drawMonochromeTextFallback(shortName, size));
        } catch {
          resolve(drawMonochromeTextFallback(shortName, size));
        }
      };
      img.onerror = () => {
        clearTimeout(timeout);
        resolve(drawMonochromeTextFallback(shortName, size));
      };
      img.src = src;
    } catch {
      resolve(drawMonochromeTextFallback(shortName, size));
    }
  });
}

/**
 * Renders the Church Logo onto a crisp 192x192 PNG with safe white padded framing
 * so it displays cleanly on the RIGHT side of Android / Smartwatch notifications.
 */
async function renderPaddedChurchLogoPng(src: string, size = 192): Promise<string> {
  if (typeof document === 'undefined' || !src) return '';
  return new Promise((resolve) => {
    try {
      const img = new Image();
      if (!src.startsWith('data:')) {
        img.crossOrigin = 'anonymous';
      }
      const timeout = setTimeout(() => resolve(src.startsWith('data:image/') ? src : ''), 3500);
      img.onload = () => {
        clearTimeout(timeout);
        try {
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(src.startsWith('data:image/') ? src : '');
            return;
          }
          // Fundo branco limpo para garantir legibilidade do brasão/logo da igreja no modo claro e escuro
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, size, size);

          const pad = Math.round(size * 0.09);
          const avail = size - pad * 2;
          const scale = Math.min(avail / (img.naturalWidth || avail), avail / (img.naturalHeight || avail));
          const drawW = (img.naturalWidth || avail) * scale;
          const drawH = (img.naturalHeight || avail) * scale;
          ctx.drawImage(img, (size - drawW) / 2, (size - drawH) / 2, drawW, drawH);

          const out = canvas.toDataURL('image/png');
          resolve(out && out.startsWith('data:image/png') ? out : (src.startsWith('data:image/') ? src : ''));
        } catch {
          resolve(src.startsWith('data:image/') ? src : '');
        }
      };
      img.onerror = () => {
        clearTimeout(timeout);
        resolve(src.startsWith('data:image/') ? src : '');
      };
      img.src = src;
    } catch {
      resolve(src.startsWith('data:image/') ? src : '');
    }
  });
}

/**
 * Sincroniza a Logo da Igreja em cache do Service Worker (/church-notification-logo.png)
 * para exibição nítida na DIREITA das notificações Android e Smartwatch.
 */
export async function syncChurchNotificationLogo(churchLogo?: string | null): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  const cleanLogo = typeof churchLogo === 'string' ? churchLogo.trim() : '';

  if (!cleanLogo || cleanLogo.length < 10) {
    lastSyncedChurchLogoSource = '';
    try {
      if ('caches' in window) {
        const cache = await window.caches.open(BRANDING_SW_CACHE_NAME);
        await cache.delete('/church-notification-logo.png');
      }
      if ('serviceWorker' in navigator) {
        const msg = { type: 'GIPP_UPDATE_CHURCH_LOGO', churchLogo: '' };
        navigator.serviceWorker.controller?.postMessage(msg);
      }
    } catch {}
    return false;
  }

  if (lastSyncedChurchLogoSource === cleanLogo) {
    return true;
  }

  const normalizedPng = await renderPaddedChurchLogoPng(cleanLogo, 192);
  if (!normalizedPng || !normalizedPng.startsWith('data:image/')) {
    return false;
  }

  lastSyncedChurchLogoSource = cleanLogo;
  await putDataUrlInBrandingCache('/church-notification-logo.png', normalizedPng);

  try {
    if ('serviceWorker' in navigator) {
      const msg = { type: 'GIPP_UPDATE_CHURCH_LOGO', churchLogo: normalizedPng };
      if (navigator.serviceWorker.controller) {
        navigator.serviceWorker.controller.postMessage(msg);
      } else {
        navigator.serviceWorker.ready
          .then((reg) => reg.active?.postMessage(msg))
          .catch(() => {});
      }
    }
  } catch {}

  return true;
}

/**
 * Garante que o selo monocromático transparente da Logo do Sistema (/pwa-badge-v2.png)
 * esteja pronto e atualizado no cache do Service Worker antes de qualquer notificação.
 */
export async function ensureSystemNotificationBadge(
  rawIcon?: string | null,
  rawName?: string | null
): Promise<string> {
  if (typeof window === 'undefined') return '';
  const resolvedIcon = resolveOfficialSystemIcon(rawIcon);
  const resolvedName = resolveOfficialSystemName(rawName);
  const { shortName } = formatSystemTitles(resolvedName);

  let badge96 = '';
  try {
    badge96 = localStorage.getItem(STORAGE_KEY_SYSTEM_BADGE_96) || '';
  } catch {}

  if (!badge96 || !badge96.startsWith('data:image/png')) {
    badge96 = await renderMonochromeBadgePng(resolvedIcon, shortName, 96);
    if (badge96) {
      try {
        localStorage.setItem(STORAGE_KEY_SYSTEM_BADGE_96, badge96);
      } catch {}
    }
  }

  if (badge96) {
    await putDataUrlInBrandingCache(SYSTEM_BADGE_URL, badge96);
    await putDataUrlInBrandingCache('/pwa-badge-96x96.png', badge96);
  }
  return badge96;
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

  // Generate normalized square PNGs + transparent monochrome Android badge when the source icon changes
  let icon180 = cached180;
  let icon192 = cached192;
  let icon512 = cached512;
  let badge96 = localStorage.getItem(STORAGE_KEY_SYSTEM_BADGE_96) || '';

  if (lastRenderedIconSource !== resolvedIcon || !badge96) {
    lastRenderedIconSource = resolvedIcon;
    const [p180, p192, p512, pBadge] = await Promise.all([
      renderSquarePngIcon(resolvedIcon, 180),
      renderSquarePngIcon(resolvedIcon, 192),
      renderSquarePngIcon(resolvedIcon, 512),
      renderMonochromeBadgePng(resolvedIcon, shortName, 96),
    ]);
    icon180 = p180;
    icon192 = p192;
    icon512 = p512;
    badge96 = pBadge;

    try {
      localStorage.setItem(STORAGE_KEY_SYSTEM_ICON_180, icon180);
      localStorage.setItem(STORAGE_KEY_SYSTEM_ICON_192, icon192);
      if (badge96) {
        localStorage.setItem(STORAGE_KEY_SYSTEM_BADGE_96, badge96);
      }
      if (icon512.length <= 180000) {
        localStorage.setItem(STORAGE_KEY_SYSTEM_ICON_512, icon512);
      }
    } catch {
      // ignore storage errors
    }

    applyDomBrandingTags(icon192, icon180, shortName, fullName, pageTitle);
  }

  // Garante o selo monocromático transparente da logo do sistema disponível imediatamente no cache compartilhado
  if (badge96) {
    await putDataUrlInBrandingCache(SYSTEM_BADGE_URL, badge96);
    await putDataUrlInBrandingCache('/pwa-badge-96x96.png', badge96);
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
        badge96,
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
