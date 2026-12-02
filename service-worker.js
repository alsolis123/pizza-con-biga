'use strict';

// Cambiar VERSION cuando se publiquen modificaciones en la aplicación o sus recursos.
const VERSION = 'v1';
const CACHE_PREFIX = `pizza-biga:${encodeURIComponent(self.registration.scope)}:`;
const CACHE_NAME = `${CACHE_PREFIX}${VERSION}`;
const ASSETS = [
  './', './index.html', './manifest.json', './icons/pizza.svg',
  './icons/icon-192.png', './icons/icon-512.png',
  './icons/icon-maskable-512.png', './icons/apple-touch-icon.png'
];
const assetURLs = new Set(ASSETS.map(path => new URL(path, self.registration.scope).href));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // La instalación solo termina si todos los recursos están disponibles sin conexión.
    await cache.addAll(ASSETS);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  // No interceptar otros proyectos de GitHub Pages ni recursos ajenos a esta aplicación.
  url.search = '';
  url.hash = '';
  if (!assetURLs.has(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const isPage = url.href === self.registration.scope || url.href === new URL('./index.html', self.registration.scope).href;
    if (isPage) {
      // El documento se mantiene coherente con el conjunto de recursos de esta versión.
      return (await cache.match('./index.html')) || fetch(event.request);
    }
    return (await cache.match(url.href)) || fetch(event.request);
  })());
});
