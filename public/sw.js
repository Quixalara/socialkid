// Basic Service Worker for SocialKid PWA
const CACHE_NAME = 'socialkid-v1';

self.addEventListener('install', (event) => {
  console.log('SW Installed');
});

self.addEventListener('activate', (event) => {
  console.log('SW Activated');
});

self.addEventListener('fetch', (event) => {
  // Simple pass-through for now
  event.respondWith(fetch(event.request));
});
