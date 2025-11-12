// scripts/utils.js
// Optimized IndexedDB + sync helpers for ORPP Kiosk

const IDB_NAME = "customerEntriesDB";
const IDB_STORE = "entries";

function openIDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = (e) => {
      const idb = e.target.result;
      if (!idb.objectStoreNames.contains(IDB_STORE)) {
        idb.createObjectStore(IDB_STORE, { keyPath: "id", autoIncrement: true });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveEntryOffline(entry) {
  // Validate reason for visit
  const reason = entry.reasonForVisit?.trim().toLowerCase();
  if (reason === 'personal') {
    throw new Error('Invalid reason: cannot be "Personal". Please specify the exact reason for visit.');
  }

  const idb = await openIDB();
  return new Promise((resolve, reject) => {
    const tx = idb.transaction([IDB_STORE], "readwrite");
    tx.objectStore(IDB_STORE).add(entry);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function readAllOfflineEntries() {
  const idb = await openIDB();
  return new Promise((resolve, reject) => {
    const tx = idb.transaction([IDB_STORE], "readonly");
    const req = tx.objectStore(IDB_STORE).getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
}

async function deleteOfflineEntry(localId) {
  const idb = await openIDB();
  return new Promise((resolve, reject) => {
    const tx = idb.transaction([IDB_STORE], "readwrite");
    tx.objectStore(IDB_STORE).delete(localId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// Connection health check
async function checkFirestoreConnection() {
  if (!window.db) return false;
  
  return new Promise((resolve) => {
    const timeout = setTimeout(() => resolve(false), 3000);
    
    window.db.collection("customerEntries").limit(1).get()
      .then(() => {
        clearTimeout(timeout);
        resolve(true);
      })
      .catch(() => {
        clearTimeout(timeout);
        resolve(false);
      });
  });
}

// Retry mechanism for Firestore operations
async function firestoreWithRetry(operation, maxRetries = 2) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await operation();
    } catch (error) {
      console.warn(`Firestore operation attempt ${i + 1} failed:`, error);
      if (i === maxRetries - 1) throw error;
      await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1)));
    }
  }
}

// Save to Firestore - OPTIMIZED VERSION
async function saveEntryToFirestore(entry) {
  const operation = async () => {
    const copy = { ...entry };
    delete copy.id;
    
    const firestoreData = {
      ticketNumber: copy.ticketNumber,
      name: copy.name,
      idNo: copy.idNo,
      phoneNumber: copy.phoneNumber,
      hqRegion: copy.hqRegion,
      floor: copy.floor,
      department: copy.department,
      personToSee: copy.personToSee,
      reasonForVisit: copy.reasonForVisit,
      timeIn: copy.timeIn,
      date: copy.date,
      email: copy.email || '',
      customerComments: copy.customerComments || '',
      status: 'Pending',
      serviceRating: '',
      officerRemarks: '',
      timeOut: '',
      serviceTimeMinutes: 0,
      auditHistory: [],
      createdAt: window.firebase.firestore.FieldValue.serverTimestamp()
    };
    
    await window.db.collection("customerEntries").add(firestoreData);
  };
  
  return await firestoreWithRetry(operation);
}

// Sync offline entries - OPTIMIZED VERSION
async function syncOfflineEntries() {
  if (!navigator.onLine) return;
  
  const connectionOk = await checkFirestoreConnection();
  if (!connectionOk) return;
  
  const queued = await readAllOfflineEntries();
  if (!queued || queued.length === 0) return;

  for (const q of queued) {
    try {
      const localId = q.id;
      const copy = { ...q };
      delete copy.id;
      
      const firestoreData = {
        ticketNumber: copy.ticketNumber,
        name: copy.name,
        idNo: copy.idNo,
        phoneNumber: copy.phoneNumber,
        hqRegion: copy.hqRegion,
        floor: copy.floor,
        department: copy.department,
        personToSee: copy.personToSee,
        reasonForVisit: copy.reasonForVisit,
        timeIn: copy.timeIn,
        date: copy.date,
        email: copy.email || '',
        customerComments: copy.customerComments || '',
        status: 'Pending',
        serviceRating: '',
        officerRemarks: '',
        timeOut: '',
        serviceTimeMinutes: 0,
        auditHistory: [],
        createdAt: window.firebase.firestore.FieldValue.serverTimestamp()
      };
      
      await window.db.collection("customerEntries").add(firestoreData);
      await deleteOfflineEntry(localId);
    } catch (err) {
      console.error("Sync failed for local entry:", q.id, err);
      // Don't break the loop on single failure
    }
  }
}

// Performance monitoring
function logPerformance(operation, startTime) {
  const duration = Date.now() - startTime;
  console.log(`⚡ ${operation} took ${duration}ms`);
  return duration;
}

// Debounce utility
function debounce(func, wait) {
  let timeout;
  return function (...args) {
    clearTimeout(timeout);
    timeout = setTimeout(() => func.apply(this, args), wait);
  };
}

// Format ticket number
function formatTicket(num) {
  return `TICKET #${num.toString().padStart(2, '0')}`;
}

// Format location
function formatLocation(entry) {
  if (entry.hqRegion === 'HQ') {
    return `${entry.hqRegion} - ${entry.floor}`;
  }
  return entry.hqRegion;
}

// Validate required fields
function validateEntry(entry) {
  const required = ['ticketNumber', 'name', 'idNo', 'phoneNumber', 'hqRegion', 'floor', 'department', 'personToSee', 'reasonForVisit'];
  const missing = required.filter(field => !entry[field] || entry[field].toString().trim() === '');
  
  if (missing.length > 0) {
    throw new Error(`Missing required fields: ${missing.join(', ')}`);
  }
  
  // Validate phone number format (Kenyan format)
  const phoneRegex = /^(07\d{8}|01\d{8}|\+2547\d{8})$/;
  if (!phoneRegex.test(entry.phoneNumber.replace(/\s/g, ''))) {
    throw new Error('Please enter a valid Kenyan phone number (e.g., 0712345678)');
  }
  
  // Validate ID number (Kenyan format)
  if (entry.idNo && !/^\d{1,9}$/.test(entry.idNo)) {
    throw new Error('Please enter a valid ID number (numbers only, max 9 digits)');
  }
  
  return true;
}

// Generate ticket number (1-100)
function generateTicketNumber() {
  return Math.floor(Math.random() * 100) + 1;
}

// Get current date in YYYY-MM-DD format
function getCurrentDate() {
  return new Date().toISOString().split('T')[0];
}

// Get current time in HH:MM format
function getCurrentTime() {
  return new Date().toLocaleTimeString('en-GB', { 
    hour: '2-digit', 
    minute: '2-digit',
    hour12: false 
  });
}

// Sanitize input data
function sanitizeEntry(entry) {
  const sanitized = { ...entry };
  
  // Trim all string fields
  Object.keys(sanitized).forEach(key => {
    if (typeof sanitized[key] === 'string') {
      sanitized[key] = sanitized[key].trim();
    }
  });
  
  // Capitalize name
  if (sanitized.name) {
    sanitized.name = sanitized.name.replace(/\b\w/g, l => l.toUpperCase());
  }
  
  return sanitized;
}

// Check if online and Firestore is available
function isFirestoreAvailable() {
  return navigator.onLine && window.db && window.firebase;
}

// Enhanced save function that handles both online and offline
async function saveCustomerEntry(entryData) {
  const startTime = Date.now();
  
  try {
    // Validate entry
    validateEntry(entryData);
    
    // Sanitize data
    const sanitizedData = sanitizeEntry(entryData);
    
    // Add timestamp and other metadata
    const completeEntry = {
      ...sanitizedData,
      date: getCurrentDate(),
      timeIn: getCurrentTime(),
      createdAt: new Date().toISOString()
    };
    
    const connectionOk = await checkFirestoreConnection();
    
    if (connectionOk) {
      // Save directly to Firestore with retry
      await saveEntryToFirestore(completeEntry);
      logPerformance('Online save', startTime);
      return { success: true, online: true };
    } else {
      // Save to offline storage
      await saveEntryOffline(completeEntry);
      logPerformance('Offline save', startTime);
      return { success: true, online: false };
    }
  } catch (error) {
    console.error('Error saving customer entry:', error);
    logPerformance('Save failed', startTime);
    throw error;
  }
}

// Enhanced sync with progress tracking
async function syncOfflineEntriesWithProgress() {
  const startTime = Date.now();
  
  if (!navigator.onLine) {
    return { success: false, message: 'No internet connection' };
  }
  
  const connectionOk = await checkFirestoreConnection();
  if (!connectionOk) {
    return { success: false, message: 'Firestore connection unavailable' };
  }
  
  const queued = await readAllOfflineEntries();
  if (!queued || queued.length === 0) {
    return { success: true, message: 'No offline entries to sync', synced: 0 };
  }
  
  let syncedCount = 0;
  let errors = [];
  
  for (let i = 0; i < queued.length; i++) {
    const q = queued[i];
    try {
      const localId = q.id;
      const copy = { ...q };
      delete copy.id;
      
      const firestoreData = {
        ticketNumber: copy.ticketNumber,
        name: copy.name,
        idNo: copy.idNo,
        phoneNumber: copy.phoneNumber,
        hqRegion: copy.hqRegion,
        floor: copy.floor,
        department: copy.department,
        personToSee: copy.personToSee,
        reasonForVisit: copy.reasonForVisit,
        timeIn: copy.timeIn,
        date: copy.date,
        email: copy.email || '',
        customerComments: copy.customerComments || '',
        status: 'Pending',
        serviceRating: '',
        officerRemarks: '',
        timeOut: '',
        serviceTimeMinutes: 0,
        auditHistory: [],
        createdAt: window.firebase.firestore.FieldValue.serverTimestamp()
      };
      
      await window.db.collection("customerEntries").add(firestoreData);
      await deleteOfflineEntry(localId);
      syncedCount++;
      
    } catch (err) {
      console.error(`Sync failed for local entry ${q.id}:`, err);
      errors.push({ id: q.id, error: err.message });
    }
  }
  
  const duration = logPerformance(`Synced ${syncedCount}/${queued.length} entries`, startTime);
  
  return {
    success: errors.length === 0,
    synced: syncedCount,
    total: queued.length,
    errors: errors,
    duration: duration
  };
}

// Initialize Firestore with optimal settings
async function initializeFirestore() {
  if (!window.firebase) {
    console.error('Firebase not loaded');
    return false;
  }
  
  try {
    // Enable offline persistence
    await window.db.enablePersistence({
      synchronizeTabs: true
    }).catch(err => {
      console.warn('Offline persistence failed:', err);
    });
    
    // Optimize Firestore settings
    window.db.settings({
      cacheSizeBytes: window.firebase.firestore.CACHE_SIZE_UNLIMITED
    });
    
    console.log('Firestore initialized with offline support');
    return true;
  } catch (error) {
    console.error('Firestore initialization failed:', error);
    return false;
  }
}

// Expose all utilities
window.utils = {
  formatTicket,
  formatLocation,
  debounce,
  validateEntry,
  generateTicketNumber,
  getCurrentDate,
  getCurrentTime,
  sanitizeEntry,
  isFirestoreAvailable,
  checkFirestoreConnection,
  saveCustomerEntry,
  syncOfflineEntriesWithProgress,
  openIDB,
  saveEntryOffline,
  readAllOfflineEntries,
  deleteOfflineEntry,
  saveEntryToFirestore,
  syncOfflineEntries,
  initializeFirestore,
  logPerformance
};

// Auto-sync when coming online with debouncing
const debouncedSync = debounce(() => {
  console.log('Connection restored, syncing offline entries...');
  syncOfflineEntriesWithProgress().then(result => {
    if (result.synced > 0) {
      console.log(`✅ Successfully synced ${result.synced} offline entries`);
    }
  }).catch(error => {
    console.error('Auto-sync failed:', error);
  });
}, 2000);

window.addEventListener('online', debouncedSync);

// Listen for sync from Service Worker
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.addEventListener("message", (evt) => {
    if (evt.data?.type === "SYNC_ENTRIES") {
      syncOfflineEntries().catch(e => console.error("Sync failed after SW message", e));
    }
  });
}

// Initialize when document is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 ORPP Utils initialized');
  });
} else {
  console.log('🚀 ORPP Utils initialized');
}