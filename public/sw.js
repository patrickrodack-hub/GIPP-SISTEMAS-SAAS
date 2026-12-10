const CACHE_NAME = 'gipp-cache-v5';
const BRANDING_CACHE_NAME = 'gipp-branding-v1';
const DEFAULT_ICON_URL = 'https://cdn-icons-png.flaticon.com/512/3004/3004613.png';

let swCustomIconUrl = DEFAULT_ICON_URL;
let swCustomChurchLogoUrl = '';
let swCustomAppName = 'GIPP';

const urlsToCache = [
  '/',
  '/index.html',
  '/manifest.json'
];

function dataUrlToResponse(dataUrl) {
  try {
    const match = String(dataUrl || '').match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (!match || !match[2]) return null;
    const mime = match[1] || 'image/png';
    const binaryStr = atob(match[2]);
    const len = binaryStr.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryStr.charCodeAt(i);
    }
    return new Response(bytes.buffer, {
      status: 200,
      headers: {
        'Content-Type': mime,
        'Cache-Control': 'no-cache, must-revalidate'
      }
    });
  } catch (e) {
    return null;
  }
}

const WATCH_VIBRATE_MAP = {
  agenda: [160, 70, 160],
  escala: [240, 80, 240, 80, 240],
  aviso: [140, 60, 140],
  mural: [120, 60, 120],
  departamento: [180, 70, 180],
  teste: [150, 70, 150, 70, 250],
};

function buildWatchNotificationOptions(rawPayload) {
  const notif = (rawPayload && rawPayload.notification) || rawPayload || {};
  const extraData = (rawPayload && rawPayload.data) || notif.data || {};
  const category = String(extraData.category || rawPayload?.category || 'aviso').toLowerCase();

  // POSIÇÃO DIREITA (Android icon): Logo da Igreja em alta nitidez (/church-notification-logo.png)
  // POSIÇÃO ESQUERDA (Android badge): Logo do Sistema monocromática transparente (/pwa-badge-96x96.png)
  const rightChurchIcon =
    notif.icon && notif.icon !== '/pwa-192x192.png' && notif.icon !== DEFAULT_ICON_URL
      ? notif.icon
      : rawPayload?.icon && rawPayload.icon !== '/pwa-192x192.png' && rawPayload.icon !== DEFAULT_ICON_URL
        ? rawPayload.icon
        : '/church-notification-logo.png';
  const leftSystemBadge = '/pwa-badge-v2.png';

  const vibrate = Array.isArray(rawPayload?.vibrate)
    ? rawPayload.vibrate
    : Array.isArray(extraData.vibrate)
      ? extraData.vibrate
      : WATCH_VIBRATE_MAP[category] || WATCH_VIBRATE_MAP.aviso;

  const actions = Array.isArray(rawPayload?.actions)
    ? rawPayload.actions.slice(0, 2)
    : Array.isArray(extraData.actions)
      ? extraData.actions.slice(0, 2)
      : category === 'agenda' || category === 'escala'
        ? [
            { action: 'confirmar_presenca', title: 'Confirmar' },
            { action: 'abrir_portal', title: 'Abrir Portal' },
          ]
        : [{ action: 'abrir_portal', title: 'Abrir no Portal' }];

  const title = String(notif.title || rawPayload?.title || `Alerta ${swCustomAppName}`).slice(0, 80);
  const body = String(notif.body || rawPayload?.body || 'Nova atualização no Portal do Membro.').slice(0, 240);

  return {
    title,
    options: {
      body,
      icon: rightChurchIcon,
      badge: leftSystemBadge,
      vibrate,
      tag: extraData.tag || rawPayload?.tag || `gipp-${category}`,
      renotify: true,
      requireInteraction: category === 'escala',
      timestamp: Date.now(),
      actions,
      data: {
        url: extraData.url || rawPayload?.url || '/#portal_home',
        category,
        eventId: extraData.eventId || '',
        taskId: extraData.taskId || '',
        watchActionView: extraData.watchActionView || (category === 'agenda' ? 'portal_agenda' : category === 'escala' ? 'portal_tarefas' : 'portal_home'),
      },
    },
  };
}

self.addEventListener('message', event => {
  const data = event.data;
  if (!data) return;

  if (data.type === 'GIPP_WATCH_NOTIFY' && data.payload) {
    const built = buildWatchNotificationOptions(data.payload);
    event.waitUntil(
      self.registration.showNotification(built.title, built.options).catch(() => {})
    );
    return;
  }

  if (data.type === 'GIPP_UPDATE_CHURCH_LOGO') {
    swCustomChurchLogoUrl = data.churchLogo || '';
    event.waitUntil(
      caches.open(BRANDING_CACHE_NAME).then(async cache => {
        if (!data.churchLogo) {
          await cache.delete('/church-notification-logo.png');
          return;
        }
        const respChurch = dataUrlToResponse(data.churchLogo);
        if (respChurch) {
          await cache.put('/church-notification-logo.png', respChurch);
        }
      }).catch(() => {})
    );
    return;
  }

  if (data.type !== 'GIPP_UPDATE_BRANDING') return;

  if (data.icon) swCustomIconUrl = data.icon;
  if (data.shortName) swCustomAppName = data.shortName;

  event.waitUntil(
    caches.open(BRANDING_CACHE_NAME).then(async cache => {
      if (data.manifest) {
        const manifestResp = new Response(JSON.stringify(data.manifest), {
          status: 200,
          headers: {
            'Content-Type': 'application/manifest+json; charset=utf-8',
            'Cache-Control': 'no-cache, must-revalidate'
          }
        });
        await cache.put('/manifest.json', manifestResp);
      }
      const resp180 = dataUrlToResponse(data.icon180 || data.icon);
      if (resp180) {
        await cache.put('/apple-touch-icon.png', resp180);
      }
      const resp192 = dataUrlToResponse(data.icon192 || data.icon);
      if (resp192) {
        await cache.put('/pwa-192x192.png', resp192.clone());
        await cache.put('/favicon.ico', resp192);
      }
      const resp512 = dataUrlToResponse(data.icon);
      if (resp512) {
        await cache.put('/pwa-512x512.png', resp512.clone());
        await cache.put('/api/system-icon.png', resp512);
      }
      const respBadge = dataUrlToResponse(data.badge96);
      if (respBadge) {
        await cache.put('/pwa-badge-v2.png', respBadge.clone());
        await cache.put('/pwa-badge-96x96.png', respBadge);
      }
    }).catch(() => {})
  );
});

// Importar scripts do Firebase compat para suporte a FCM em segundo plano
try {
  importScripts('https://www.gstatic.com/firebasejs/10.13.0/firebase-app-compat.js');
  importScripts('https://www.gstatic.com/firebasejs/10.13.0/firebase-messaging-compat.js');

  firebase.initializeApp({
    apiKey: "AIzaSyBFdfMUErNmooLwIosiacr5gRrlrSefdMk",
    authDomain: "gipp-sistemas.firebaseapp.com",
    projectId: "gipp-sistemas",
    storageBucket: "gipp-sistemas.firebasestorage.app",
    messagingSenderId: "229490807877",
    appId: "1:229490807877:web:9ef442ee1012050fcbbf2c"
  });

  const messaging = firebase.messaging();

  messaging.onBackgroundMessage((payload) => {
    console.log('[sw.js FCM] Mensagem recebida em segundo plano: ', payload);
    const built = buildWatchNotificationOptions(payload);
    self.registration.showNotification(built.title, built.options);
  });
} catch (e) {
  console.warn("FCM Compat imports skipped inside sw.js:", e);
}

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        return Promise.allSettled(urlsToCache.map(url => cache.add(url)));
      })
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheName !== CACHE_NAME && cacheName !== BRANDING_CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);

  // Intercept official system branding & church notification logo assets across all hosts
  const brandingPaths = [
    '/manifest.json',
    '/apple-touch-icon.png',
    '/pwa-192x192.png',
    '/pwa-512x512.png',
    '/pwa-badge-v2.png',
    '/pwa-badge-96x96.png',
    '/church-notification-logo.png',
    '/favicon.ico',
    '/api/system-icon.png'
  ];

  if (url.origin === self.location.origin && brandingPaths.includes(url.pathname)) {
    event.respondWith(
      caches.open(BRANDING_CACHE_NAME).then(async cache => {
        const cachedBranding = await cache.match(url.pathname);
        if (cachedBranding) {
          return cachedBranding;
        }
        // Se a igreja ainda não cadastrou logo própria, faz fallback limpo para o ícone do sistema
        if (url.pathname === '/church-notification-logo.png') {
          const fallbackSys = await cache.match('/pwa-192x192.png');
          if (fallbackSys) return fallbackSys;
        }
        return fetch(event.request);
      })
    );
    return;
  }
  
  // Nunca interceptar requisições em ambiente de desenvolvimento, Vite, APIs ou serviços externos
  if (url.hostname === 'localhost' ||
      url.hostname.includes('run.app') ||
      url.pathname.startsWith('/@') ||
      url.pathname.startsWith('/src/') ||
      url.pathname.startsWith('/node_modules/') ||
      url.pathname.startsWith('/api/') ||
      url.hostname.includes('firestore.googleapis.com') ||
      url.hostname.includes('firebase') ||
      url.hostname.includes('google')) {
      return;
  }
  
  event.respondWith(
    caches.match(event.request)
      .then(response => {
        if (response) {
          return response;
        }
        
        return fetch(event.request).then(
          response => {
            if(!response || response.status !== 200 || response.type !== 'basic') {
              return response;
            }

            var responseToCache = response.clone();

            caches.open(CACHE_NAME)
              .then(cache => {
                cache.put(event.request, responseToCache);
              });

            return response;
          }
        ).catch(() => {
          if (event.request.mode === 'navigate') {
            return caches.match('/index.html');
          }
        });
      })
  );
});

// --- PUSH NOTIFICATION LISTENERS (SMARTWATCH & MOBILE MIRRORING) ---
self.addEventListener('push', event => {
  let data = { title: `Alerta ${swCustomAppName}`, body: 'Nova atualização da igreja' };
  if (event.data) {
    try {
      data = event.data.json();
    } catch (e) {
      data = { title: `Alerta ${swCustomAppName}`, body: event.data.text() };
    }
  }

  const built = buildWatchNotificationOptions(data);
  event.waitUntil(
    self.registration.showNotification(built.title, built.options)
  );
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const notifData = event.notification.data || {};
  const action = event.action || 'abrir_portal';

  let targetUrl = notifData.url || '/';
  if (action === 'confirmar_presenca') {
    const params = new URLSearchParams();
    params.set('watchAction', 'confirmar');
    if (notifData.eventId) params.set('eventId', notifData.eventId);
    if (notifData.taskId) params.set('taskId', notifData.taskId);
    if (notifData.watchActionView) params.set('view', notifData.watchActionView);
    targetUrl = `/?${params.toString()}`;
  } else if (notifData.watchActionView && targetUrl === '/') {
    targetUrl = `/?view=${encodeURIComponent(notifData.watchActionView)}`;
  }

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      .then(windowClients => {
        for (let i = 0; i < windowClients.length; i++) {
          const client = windowClients[i];
          if ('focus' in client) {
            try {
              client.postMessage({
                type: 'GIPP_WATCH_ACTION',
                action,
                eventId: notifData.eventId || '',
                taskId: notifData.taskId || '',
                view: notifData.watchActionView || 'portal_home',
              });
            } catch (_) {}
            return client.focus();
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
      })
  );
});
