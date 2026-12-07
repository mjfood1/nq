const CACHE_NAME = 'wallet-demo-v2';
const urlsToCache = [
  '/',
  '/login',
  '/css/styles.css',
  '/js/app.js',
  '/js/movements.js',
  '/assets/icons/192.png',
  '/assets/icons/512.png',
  '/assets/fonts/Manrope-Regular.ttf',
  '/assets/fonts/Manrope-Medium.ttf',
  '/assets/fonts/Manrope-Bold.ttf',
  '/offline'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CACHE_NAME))
  );
});

self.addEventListener('fetch', (event) => {
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});