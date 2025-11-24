// sw.js - Service Worker for ORPP Customer Service
const CACHE_NAME = 'orpp-admin-v1.4';
const STATIC_CACHE = 'orpp-static-v1.4';

// Assets to cache immediately on install
const STATIC_ASSETS = [
  './',
  './index.html',
  './admin.html', 
  './officer.html',
  './styles.css',
  './scripts/utils.js',
  './assets/coat-of-arms.png',
  './assets/orpp-logo.png'
];

// URLs that should NEVER be cached
const NETWORK_ONLY_URLS = [
  'firestore.googleapis.com',
  'googleapis.com',
  'gstatic.com',
  'fonts.googleapis.com',
  'fonts.gstatic.com',
  'cdn.jsdelivr.net',
  'cdnjs.cloudflare.com',
  'unpkg.com',
  'localhost:3001' // Add your local MySQL server
];

// URLs that should bypass Service Worker entirely
const BYPASS_SW_URLS = [
  'firestore.googleapis.com',
  'localhost:3001' // Critical: Bypass SW for MySQL sync server
];

self.addEventListener('install', event => {
  console.log('Service Worker: Installing...');
  
  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then(cache => {
        console.log('Service Worker: Caching static assets');
        return cache.addAll(STATIC_ASSETS);
      })
      .then(() => {
        console.log('Service Worker: Skip waiting');
        return self.skipWaiting();
      })
      .catch(error => {
        console.error('Service Worker: Installation failed', error);
      })
  );
});

self.addEventListener('activate', event => {
  console.log('Service Worker: Activated');
  
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheName !== CACHE_NAME && cacheName !== STATIC_CACHE) {
            console.log('Service Worker: Deleting old cache', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => {
      console.log('Service Worker: Claiming clients');
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', event => {
  const url = event.request.url;
  
  // CRITICAL FIX: Bypass Service Worker entirely for Firestore and MySQL sync
  const shouldBypassSW = BYPASS_SW_URLS.some(domain => url.includes(domain));
  
  if (shouldBypassSW) {
    // Let these requests go directly to network - no Service Worker interference
    return;
  }
  
  // Use network only (no caching) for external APIs
  const shouldBypassCache = NETWORK_ONLY_URLS.some(domain => url.includes(domain));
  
  if (shouldBypassCache) {
    event.respondWith(fetch(event.request));
    return;
  }
  
  // For same-origin HTML requests, try network first
  if (event.request.headers.get('accept')?.includes('text/html')) {
    event.respondWith(
      fetch(event.request)
        .then(response => {
          // Only cache successful responses
          if (response.status === 200) {
            const responseClone = response.clone();
            caches.open(CACHE_NAME)
              .then(cache => cache.put(event.request, responseClone));
          }
          return response;
        })
        .catch(() => {
          return caches.match(event.request)
            .then(cachedResponse => {
              if (cachedResponse) {
                return cachedResponse;
              }
              // Fallback to index.html for SPA routing
              return caches.match('./index.html');
            });
        })
    );
    return;
  }
  
  // For other same-origin requests, try cache first
  event.respondWith(
    caches.match(event.request)
      .then(cachedResponse => {
        if (cachedResponse) {
          return cachedResponse;
        }
        
        return fetch(event.request)
          .then(response => {
            // Only cache successful responses
            if (response.status === 200) {
              const responseClone = response.clone();
              caches.open(CACHE_NAME)
                .then(cache => cache.put(event.request, responseClone));
            }
            return response;
          })
          .catch(error => {
            console.log('Service Worker: Fetch failed', error);
            // Provide better fallbacks based on request type
            if (event.request.destination === 'style') {
              return new Response('/* Fallback CSS */', { 
                headers: { 'Content-Type': 'text/css' } 
              });
            }
            if (event.request.destination === 'script') {
              return new Response('// Fallback JS', { 
                headers: { 'Content-Type': 'application/javascript' } 
              });
            }
            throw error;
          });
      })
  );
});