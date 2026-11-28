const CACHE_NAME = 'gipp-cache-v4';
const BRANDING_CACHE_NAME = 'gipp-branding-v1';
const DEFAULT_ICON_URL = 'https://cdn-icons-png.flaticon.com/512/3004/3004613.png';

let swCustomIconUrl = DEFAULT_ICON_URL;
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

self.addEventListener('message', event => {
  const data = event.data;
  if (!data || data.type !== 'GIPP_UPDATE_BRANDING') return;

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
    const notificationTitle = payload.notification?.title || `Mensagem do ${swCustomAppName}`;
    const systemIcon = payload.notification?.icon || swCustomIconUrl || DEFAULT_ICON_URL;
    const systemBadge = payload.notification?.badge || systemIcon;

    const notificationOptions = {
      body: payload.notification?.body || 'Você possui uma nova atualização.',
      icon: systemIcon,
      badge: systemBadge,
      data: {
        url: payload.data?.url || '/'
      }
    };

    self.registration.showNotification(notificationTitle, notificationOptions);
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

  // Intercept official system branding assets (manifest & icons) across all hosts (Vercel, GitHub, Cloud Run, Localhost)
  const brandingPaths = [
    '/manifest.json',
    '/apple-touch-icon.png',
    '/pwa-192x192.png',
    '/pwa-512x512.png',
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

// --- PUSH NOTIFICATION LISTENERS ---
self.addEventListener('push', event => {
  let data = { title: `Alerta ${swCustomAppName}`, body: 'Mensagem urgente da secretaria' };
  if (event.data) {
    try {
      data = event.data.json();
    } catch (e) {
      data = { title: `Alerta ${swCustomAppName}`, body: event.data.text() };
    }
  }

  let title = data.title || `Alerta ${swCustomAppName}`;
  let body = data.body || 'Mensagem urgente da secretaria';
  let customIcon = data.icon || (data.notification && data.notification.icon);
  let customBadge = data.badge || (data.notification && data.notification.badge);
  let clickUrl = data.url || (data.notification && data.notification.data && data.notification.data.url) || '/';

  const systemIcon = customIcon || swCustomIconUrl || DEFAULT_ICON_URL;
  const systemBadge = customBadge || systemIcon;

  const options = {
    body: body,
    icon: systemIcon,
    badge: systemBadge,
    vibrate: [150, 80, 150],
    data: {
      url: clickUrl
    }
  };

  event.waitUntil(
    self.registration.showNotification(title, options)
  );
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const urlToOpen = event.notification.data?.url || '/';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      .then(windowClients => {
        for (let i = 0; i < windowClients.length; i++) {
          const client = windowClients[i];
          if (client.url.includes(urlToOpen) && 'focus' in client) {
            return client.focus();
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(urlToOpen);
        }
      })
  );
});
