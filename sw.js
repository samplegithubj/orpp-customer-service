// sw.js - Service Worker for ORPP Customer Service
const CACHE_NAME = 'orpp-admin-v1.6';
const STATIC_CACHE = 'orpp-static-v1.6';

// Assets to cache immediately on install
const STATIC_ASSETS = [
  './',
  './index.html',
  './admin.html', 
  './officer.html',
  './developer.html',
  './dashboard.html',
  './styles.css',
  './scripts/utils.js',
  './assets/coat-of-arms.png',
  './assets/orpp-logo.png'
];

// URLs that should NEVER be cached or intercepted
const BYPASS_SW_URLS = [
  // Firebase services
  'firestore.googleapis.com',
  'firebasestorage.googleapis.com',
  'firebaseapp.com',
  'googleapis.com',
  'gstatic.com',
  
  // External CDNs
  'cdn.jsdelivr.net',
  'cdnjs.cloudflare.com',
  'bootstrapcdn.com',
  'unpkg.com',
  
  // Fonts
  'fonts.googleapis.com',
  'fonts.gstatic.com',
  
  // Backend APIs - CRITICAL: Bypass entirely
  'your-backend-domain.com', // Your MySQL sync server
  'localhost:3001', // Local dev server
  
  // API endpoints
  '/sync/',
  '/api/',
  
  // Firebase Auth
  'identitytoolkit.googleapis.com',
  'securetoken.googleapis.com'
];

// URLs that should use network only (but still go through SW)
const NETWORK_ONLY_URLS = [
  // Add any other dynamic endpoints here
];

// IMPORTANT: Add your exact Firebase project URLs
const FIREBASE_PROJECT_URLS = [
  'orpp-customer-service.firebaseapp.com',
  'orpp-customer-service.web.app',
  'orpp-customer-service.firebasestorage.app'
];

self.addEventListener('install', event => {
  console.log('Service Worker: Installing...', STATIC_CACHE);
  
  // Force immediate activation
  self.skipWaiting();
  
  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then(cache => {
        console.log('Service Worker: Caching static assets');
        // Cache each asset individually to prevent single failure from breaking all
        const cachePromises = STATIC_ASSETS.map(asset => {
          return cache.add(asset).catch(error => {
            console.warn(`Service Worker: Could not cache ${asset}`, error);
            // Don't throw - continue with other assets
            return Promise.resolve();
          });
        });
        
        return Promise.all(cachePromises);
      })
      .then(() => {
        console.log('Service Worker: All assets cached successfully');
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

// Helper function to check if URL should bypass Service Worker
function shouldBypassServiceWorker(url) {
  // Check if URL matches any bypass pattern
  const shouldBypass = BYPASS_SW_URLS.some(pattern => url.includes(pattern));
  
  // Check if it's a Firebase project URL (but not our static HTML)
  const isFirebaseUrl = FIREBASE_PROJECT_URLS.some(domain => url.includes(domain));
  const isStaticAsset = url.endsWith('.html') || url.endsWith('.css') || url.endsWith('.js') || 
                       url.includes('/assets/') || url === self.location.origin + '/' ||
                       url === self.location.origin + '/dashboard.html' ||
                       url === self.location.origin + '/index.html' ||
                       url === self.location.origin + '/admin.html' ||
                       url === self.location.origin + '/officer.html' ||
                       url === self.location.origin + '/developer.html';
  
  // If it's a Firebase URL but not a static asset, bypass
  if (isFirebaseUrl && !isStaticAsset) {
    return true;
  }
  
  return shouldBypass;
}

// Helper function to determine cache strategy
function getCacheStrategy(url) {
  // First check if we should bypass entirely
  if (shouldBypassServiceWorker(url)) {
    return 'bypass';
  }
  
  // Network only for dynamic data
  if (NETWORK_ONLY_URLS.some(pattern => url.includes(pattern))) {
    return 'network-only';
  }
  
  // HTML pages - network first for freshness
  if (url.endsWith('.html') || new URL(url).pathname === '/') {
    return 'network-first';
  }
  
  // Static assets - cache first for performance
  if (url.includes('.css') || url.includes('.js') || 
      url.includes('.png') || url.includes('.jpg') || 
      url.includes('.svg') || url.includes('/assets/')) {
    return 'cache-first';
  }
  
  // Default to network first
  return 'network-first';
}

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = request.url;
  
  // Skip non-GET requests
  if (request.method !== 'GET') {
    return;
  }
  
  // Check if this is a navigation request
  const isNavigation = request.mode === 'navigate';
  
  const strategy = getCacheStrategy(url);
  
  console.log('Service Worker: Fetch', {
    url: url,
    strategy: strategy,
    isNavigation: isNavigation
  });
  
  switch (strategy) {
    case 'bypass':
      // Let these requests go directly to network without interception
      console.log('Service Worker: Bypassing', url);
      return;
      
    case 'network-only':
      event.respondWith(fetch(request));
      break;
      
    case 'network-first':
      event.respondWith(handleNetworkFirst(request, isNavigation));
      break;
      
    case 'cache-first':
      event.respondWith(handleCacheFirst(request));
      break;
      
    default:
      // Default to network first
      event.respondWith(handleNetworkFirst(request, isNavigation));
  }
});

// Network First strategy - for HTML pages
async function handleNetworkFirst(request, isNavigation = false) {
  try {
    // Try network first with a timeout
    const networkPromise = fetch(request);
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Network timeout')), 5000)
    );
    
    const networkResponse = await Promise.race([networkPromise, timeoutPromise]);
    
    // Cache successful responses
    if (networkResponse && networkResponse.status === 200) {
      const cache = await caches.open(CACHE_NAME);
      cache.put(request, networkResponse.clone()).catch(err => 
        console.warn('Service Worker: Cache put failed (non-critical)', err)
      );
    }
    
    return networkResponse;
  } catch (error) {
    console.log('Service Worker: Network failed, trying cache', error.message);
    
    // Network failed, try cache
    const cachedResponse = await caches.match(request);
    if (cachedResponse) {
      return cachedResponse;
    }
    
    // Special handling for navigation requests
    if (isNavigation) {
      // Try to serve index.html as fallback
      const fallbackResponse = await caches.match('./index.html');
      if (fallbackResponse) {
        return fallbackResponse;
      }
      
      // If no cache, create a basic offline page
      return new Response(
        `
        <!DOCTYPE html>
        <html>
        <head>
          <title>ORPP - Offline</title>
          <style>
            body { font-family: Arial, sans-serif; text-align: center; padding: 50px; }
            h1 { color: #0d47a1; }
            p { color: #666; }
          </style>
        </head>
        <body>
          <h1>You're Offline</h1>
          <p>Please check your internet connection and try again.</p>
          <p>ORPP Customer Service</p>
        </body>
        </html>
        `,
        { 
          headers: { 'Content-Type': 'text/html; charset=utf-8' } 
        }
      );
    }
    
    // For non-navigation requests, re-throw the error
    throw error;
  }
}

// Cache First strategy - for static assets
async function handleCacheFirst(request) {
  const cachedResponse = await caches.match(request);
  
  if (cachedResponse) {
    // Update cache in background (don't wait for it)
    fetch(request).then(networkResponse => {
      if (networkResponse.status === 200) {
        caches.open(CACHE_NAME).then(cache => 
          cache.put(request, networkResponse)
        ).catch(err => 
          console.warn('Service Worker: Background cache update failed', err)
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
      cache.put(request, networkResponse.clone()).catch(err => 
        console.warn('Service Worker: Cache put failed', err)
      );
    }
    
    return networkResponse;
  } catch (error) {
    console.log('Service Worker: Fetch failed for', request.url, error);
    
    // Provide appropriate fallbacks
    const url = new URL(request.url);
    const pathname = url.pathname;
    
    // Check if it's an asset we should have cached
    if (pathname.includes('/assets/')) {
      // Return placeholder for missing assets
      if (pathname.endsWith('.png') || pathname.endsWith('.jpg')) {
        return new Response(
          'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgdmlld0JveD0iMCAwIDEwMCAxMDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHJlY3Qgd2lkdGg9IjEwMCIgaGVpZ2h0PSIxMDAiIGZpbGw9IiNmMGYwZjAiLz48dGV4dCB4PSI1MCIgeT0iNTAiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZm9udC1zaXplPSIxMiIgZmlsbD0iIzY2NiIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPk9SUFA8L3RleHQ+PC9zdmc+',
          { headers: { 'Content-Type': 'image/svg+xml' } }
        );
      }
    }
    
    // For CSS and JS, return empty but valid content
    if (pathname.endsWith('.css')) {
      return new Response('/* Fallback CSS for ORPP */', { 
        headers: { 'Content-Type': 'text/css' } 
      });
    }
    
    if (pathname.endsWith('.js')) {
      return new Response('// Fallback JavaScript for ORPP', { 
        headers: { 'Content-Type': 'application/javascript' } 
      });
    }
    
    // For everything else, throw the error
    throw error;
  }
}

// Handle messages from the main thread
self.addEventListener('message', event => {
  console.log('Service Worker: Message received', event.data);
  
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// Background sync for offline data (optional - can be removed if not needed)
self.addEventListener('sync', event => {
  console.log('Service Worker: Background sync', event.tag);
  
  if (event.tag === 'sync-customer-data') {
    event.waitUntil(syncCustomerData());
  }
});

async function syncCustomerData() {
  console.log('Service Worker: Syncing customer data');
  // Implement your sync logic here if needed
  return Promise.resolve();
}

// Handle push notifications (optional - can be removed if not needed)
self.addEventListener('push', event => {
  const options = {
    body: event.data?.text() || 'New update from ORPP Customer Service',
    icon: './assets/orpp-logo.png',
    badge: './assets/coat-of-arms.png',
    tag: 'orpp-notification',
    renotify: true,
    actions: [
      {
        action: 'open',
        title: 'Open Dashboard'
      }
    ]
  };

  event.waitUntil(
    self.registration.showNotification('ORPP Customer Service', options)
  );
});

self.addEventListener('notificationclick', event => {
  event.notification.close();

  if (event.action === 'open' || !event.action) {
    event.waitUntil(
      clients.matchAll({ 
        type: 'window',
        includeUncontrolled: true 
      }).then(windowClients => {
        // Check if there's already a window open
        for (let client of windowClients) {
          if (client.url.includes(self.location.origin)) {
            return client.focus();
          }
        }
        // If no window is open, open the dashboard
        return clients.openWindow('./dashboard.html');
      })
    );
  }
});