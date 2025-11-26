// sw.js - Service Worker for ORPP Customer Service
const CACHE_NAME = 'orpp-admin-v1.5';
const STATIC_CACHE = 'orpp-static-v1.5';

// Assets to cache immediately on install
const STATIC_ASSETS = [
  './',
  './index.html',
  './admin.html', 
  './officer.html',
  './styles.css',
  './scripts/utils.js',
  './assets/coat-of-arms.png',
  './assets/orpp-logo.png',
  './manifest.json' // Added manifest file if you have one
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
  'localhost:3001', // Add your local MySQL server
  '/sync/', // Add any sync endpoints
  '/api/'   // Add any API endpoints
];

// URLs that should bypass Service Worker entirely
const BYPASS_SW_URLS = [
  'firestore.googleapis.com',
  'googleapis.com',
  'gstatic.com',
  'localhost:3001', // Critical: Bypass SW for MySQL sync server
  '/sync/', // Critical: Bypass SW for sync endpoints
  '/api/'   // Critical: Bypass SW for API endpoints
];

// Cache strategies
const CACHE_STRATEGIES = {
  NETWORK_ONLY: 'network-only',
  CACHE_FIRST: 'cache-first',
  NETWORK_FIRST: 'network-first',
  STALE_WHILE_REVALIDATE: 'stale-while-revalidate'
};

self.addEventListener('install', event => {
  console.log('Service Worker: Installing...', STATIC_CACHE);
  
  // Force immediate activation
  self.skipWaiting();
  
  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then(cache => {
        console.log('Service Worker: Caching static assets');
        // Use cache.addAll but handle individual failures
        return Promise.allSettled(
          STATIC_ASSETS.map(asset => 
            cache.add(asset).catch(err => 
              console.warn('Service Worker: Failed to cache', asset, err)
            )
          )
        );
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
          // Delete old caches that don't match current version
          if (![CACHE_NAME, STATIC_CACHE].includes(cacheName)) {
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

// Helper function to determine cache strategy
function getCacheStrategy(url) {
  // CRITICAL FIX: Bypass Service Worker entirely for critical endpoints
  if (BYPASS_SW_URLS.some(domain => url.includes(domain))) {
    return CACHE_STRATEGIES.NETWORK_ONLY;
  }
  
  // Network only for external APIs and dynamic data
  if (NETWORK_ONLY_URLS.some(domain => url.includes(domain))) {
    return CACHE_STRATEGIES.NETWORK_ONLY;
  }
  
  // HTML pages - network first for freshness
  if (url.endsWith('.html') || new URL(url).pathname === '/') {
    return CACHE_STRATEGIES.NETWORK_FIRST;
  }
  
  // Static assets - cache first for performance
  if (url.includes('.css') || url.includes('.js') || url.includes('.png') || url.includes('.jpg')) {
    return CACHE_STRATEGIES.CACHE_FIRST;
  }
  
  // Default to network first
  return CACHE_STRATEGIES.NETWORK_FIRST;
}

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = request.url;
  
  // Skip non-GET requests
  if (request.method !== 'GET') {
    return;
  }
  
  const strategy = getCacheStrategy(url);
  
  switch (strategy) {
    case CACHE_STRATEGIES.NETWORK_ONLY:
      // Let these requests go directly to network
      return;
      
    case CACHE_STRATEGIES.NETWORK_FIRST:
      event.respondWith(handleNetworkFirst(request));
      break;
      
    case CACHE_STRATEGIES.CACHE_FIRST:
      event.respondWith(handleCacheFirst(request));
      break;
      
    default:
      event.respondWith(handleNetworkFirst(request));
  }
});

// Network First strategy - for HTML pages
async function handleNetworkFirst(request) {
  try {
    // Try network first
    const networkResponse = await fetch(request);
    
    // Cache successful responses
    if (networkResponse.status === 200) {
      const cache = await caches.open(CACHE_NAME);
      cache.put(request, networkResponse.clone()).catch(err => 
        console.warn('Service Worker: Cache put failed', err)
      );
    }
    
    return networkResponse;
  } catch (error) {
    // Network failed, try cache
    const cachedResponse = await caches.match(request);
    if (cachedResponse) {
      return cachedResponse;
    }
    
    // Special handling for navigation requests
    if (request.mode === 'navigate') {
      return caches.match('./index.html');
    }
    
    throw error;
  }
}

// Cache First strategy - for static assets
async function handleCacheFirst(request) {
  const cachedResponse = await caches.match(request);
  
  if (cachedResponse) {
    // Update cache in background
    fetch(request).then(networkResponse => {
      if (networkResponse.status === 200) {
        caches.open(CACHE_NAME).then(cache => 
          cache.put(request, networkResponse)
        );
      }
    }).catch(() => {
      // Ignore fetch errors for background updates
    });
    
    return cachedResponse;
  }
  
  // Not in cache, try network
  try {
    const networkResponse = await fetch(request);
    
    if (networkResponse.status === 200) {
      const cache = await caches.open(CACHE_NAME);
      cache.put(request, networkResponse.clone());
    }
    
    return networkResponse;
  } catch (error) {
    console.log('Service Worker: Fetch failed', error);
    
    // Provide better fallbacks based on request type
    const url = new URL(request.url);
    const extension = url.pathname.split('.').pop();
    
    switch (extension) {
      case 'css':
        return new Response('/* Fallback CSS */', { 
          headers: { 'Content-Type': 'text/css' } 
        });
      case 'js':
        return new Response('// Fallback JS', { 
          headers: { 'Content-Type': 'application/javascript' } 
        });
      case 'png':
      case 'jpg':
      case 'svg':
        // Return a transparent pixel for images
        return new Response(
          'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMSIgaGVpZ2h0PSIxIiB2aWV3Qm94PSIwIDAgMSAxIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPjwvc3ZnPg==',
          { headers: { 'Content-Type': 'image/svg+xml' } }
        );
      default:
        throw error;
    }
  }
}

// Background sync for offline data
self.addEventListener('sync', event => {
  console.log('Service Worker: Background sync', event.tag);
  
  if (event.tag === 'background-sync') {
    event.waitUntil(doBackgroundSync());
  }
});

async function doBackgroundSync() {
  // Implement background sync logic here if needed
  console.log('Service Worker: Performing background sync');
}

// Handle push notifications
self.addEventListener('push', event => {
  const options = {
    body: event.data?.text() || 'New notification from ORPP',
    icon: './assets/orpp-logo.png',
    badge: './assets/coat-of-arms.png',
    tag: 'orpp-notification',
    renotify: true,
    actions: [
      {
        action: 'open',
        title: 'Open App'
      },
      {
        action: 'close',
        title: 'Close'
      }
    ]
  };

  event.waitUntil(
    self.registration.showNotification('ORPP Customer Service', options)
  );
});

self.addEventListener('notificationclick', event => {
  event.notification.close();

  if (event.action === 'open') {
    event.waitUntil(
      clients.matchAll({ type: 'window' }).then(windowClients => {
        // Focus existing window or open new one
        for (let client of windowClients) {
          if (client.url.includes(self.location.origin) && 'focus' in client) {
            return client.focus();
          }
        }
        if (clients.openWindow) {
          return clients.openWindow('./');
        }
      })
    );
  }
});