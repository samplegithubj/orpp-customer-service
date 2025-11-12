// sw.js - Service Worker for ORPP Customer Service
const CACHE_NAME = 'orpp-admin-v1';
const EXTERNAL_RESOURCES = [
  'cdn.jsdelivr.net',
  'cdnjs.cloudflare.com',
  'unpkg.com',
  'firestore.googleapis.com',
  'googleapis.com',
  'gstatic.com'
];

self.addEventListener('install', event => {
  console.log('Service Worker: Installed');
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  console.log('Service Worker: Activated');
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', event => {
  const url = event.request.url;
  
  // Bypass cache for external CDN resources and Firestore - FIXED VERSION
  const shouldBypass = EXTERNAL_RESOURCES.some(domain => url.includes(domain));
  
  if (shouldBypass) {
    // For external resources, don't intercept - let browser handle normally
    return;
  }
  
  // For all other requests, try network first
  event.respondWith(
    fetch(event.request).catch(() => {
      return caches.match(event.request);
    })
  );
});

self.addEventListener('sync', event => {
  if (event.tag === 'sync-entries') {
    console.log('Service Worker: Background sync triggered');
    event.waitUntil(syncEntries());
  }
});

async function syncEntries() {
  try {
    // Get all clients and notify them to sync
    const clients = await self.clients.matchAll();
    clients.forEach(client => {
      client.postMessage({ 
        type: 'SYNC_ENTRIES'
      });
    });
    
    console.log('Service Worker: Notified clients to sync');
  } catch (error) {
    console.error('Service Worker: Sync error', error);
  }
}