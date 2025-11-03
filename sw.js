self.addEventListener('install', event => {
  console.log('Service Worker: Installed');
  self.skipWaiting();
});

self.addEventListener('fetch', event => {
  const url = event.request.url;
  // Bypass cache for jsPDF and docx CDNs
  if (url.includes('cdnjs.cloudflare.com') || url.includes('unpkg.com')) {
      event.respondWith(fetch(event.request));
  } else {
      event.respondWith(
          caches.match(event.request).then(response => response || fetch(event.request))
      );
  }
});

self.addEventListener('sync', event => {
  if (event.tag === 'sync-entries') {
      event.waitUntil(syncEntries());
  }
});

function openDB() {
  return new Promise((resolve, reject) => {
      const request = indexedDB.open('customerEntriesDB', 1);
      request.onupgradeneeded = event => {
          const db = event.target.result;
          db.createObjectStore('entries', { keyPath: 'id', autoIncrement: true });
      };
      request.onsuccess = event => resolve(event.target.result);
      request.onerror = event => reject(event.target.error);
  });
}

async function syncEntries() {
  const db = await openDB();
  const tx = db.transaction(['entries'], 'readwrite');
  const store = tx.objectStore('entries');
  const entries = await new Promise((resolve) => {
      store.getAll().onsuccess = event => resolve(event.target.result);
  });
  self.clients.matchAll().then(clients => {
      clients.forEach(client => {
          client.postMessage({ type: 'SYNC_ENTRIES', entries });
      });
  });
}