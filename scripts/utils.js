// scripts/utils.js
// Shared IndexedDB + sync helpers (Firebase init moved to admin.html)

// --- IndexedDB Helpers ---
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

// --- Firestore Save (using global db) ---
async function saveEntryToFirestore(entry) {
  const copy = { ...entry };
  if (copy.createdAt) delete copy.createdAt;
  await window.db.collection("customerEntries").add({
    ...copy,
    createdAt: window.firebase.firestore.FieldValue.serverTimestamp()
  });
}

// --- Offline Sync ---
async function syncOfflineEntries() {
  if (!navigator.onLine) return;
  const queued = await readAllOfflineEntries();
  if (!queued || queued.length === 0) return;
  for (const q of queued) {
    try {
      const localId = q.id;
      const copy = { ...q };
      delete copy.id;
      if (copy.createdAt && typeof copy.createdAt !== "object") delete copy.createdAt;
      await window.db.collection("customerEntries").add({
        ...copy,
        createdAt: window.firebase.firestore.FieldValue.serverTimestamp()
      });
      await deleteOfflineEntry(localId);
    } catch (err) {
      console.error("syncOfflineEntries error for local id", q.id, err);
    }
  }
}

// --- Expose ---
window.saveEntryOffline = saveEntryOffline;
window.saveEntryToFirestore = saveEntryToFirestore;
window.syncOfflineEntries = syncOfflineEntries;

// Listen for SW sync
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.addEventListener("message", (evt) => {
    if (evt.data?.type === "SYNC_ENTRIES" || evt.data?.type === "RUN_OFFLINE_SYNC") {
      syncOfflineEntries().catch(e => console.error("syncOfflineEntries failed after SW message", e));
    }
  });
}

window.addEventListener("online", () => {
  syncOfflineEntries().catch(e => console.debug("sync after online failed", e));
});

// --- Charts ---
function renderDailyTrendChart(labels, data) {
  const ctx = document.getElementById("dailyTrendChart").getContext("2d");
  new Chart(ctx, {
    type: "line",
    data: {
      labels,
      datasets: [{
        label: "Daily Customer Count",
        data,
        borderColor: "#1A56DB",
        backgroundColor: "rgba(26, 86, 219, 0.2)",
        fill: true,
        tension: 0.4
      }]
    },
    options: {
      responsive: true,
      scales: {
        x: { title: { display: true, text: "Date" } },
        y: { title: { display: true, text: "Customers" }, beginAtZero: true }
      }
    }
  });
}

function renderRatingsChart(levels, ratingsData, canvasId = "ratingsChart") {
  const ctx = document.getElementById(canvasId).getContext("2d");
  new Chart(ctx, {
    type: "bar",
    data: {
      labels: levels,
      datasets: [
        { label: "Adequacy", data: ratingsData.adequacy, backgroundColor: "#1A56DB" },
        { label: "Ease", data: ratingsData.ease, backgroundColor: "#28a745" },
        { label: "Speed", data: ratingsData.speed, backgroundColor: "#dc3545" }
      ]
    },
    options: {
      responsive: true,
      scales: {
        x: { title: { display: true, text: "Rating" } },
        y: { title: { display: true, text: "Count" }, beginAtZero: true }
      }
    }
  });
}

// --- Debounce ---
function debounce(func, wait) {
  let timeout;
  return function (...args) {
    clearTimeout(timeout);
    timeout = setTimeout(() => func.apply(this, args), wait);
  };
}

// --- Rating Validation & Submission Handler ---
document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("customerForm");
  const alertBox = document.getElementById("ratingAlert");

  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    // Rating groups
    const ratingGroups = [
      { id: "adequacy", label: "Adequacy of Information" },
      { id: "ease", label: "Ease of Process" },
      { id: "speed", label: "Speed" }
    ];

    let missingGroups = [];

    ratingGroups.forEach(group => {
      const groupEl = document.getElementById(group.id + "Group");
      const selected = form.querySelector(`input[name="${group.id}"]:checked`);
      if (!selected) {
        missingGroups.push(group.label);
        if (groupEl) groupEl.classList.add("rating-missing");
      } else if (groupEl) {
        groupEl.classList.remove("rating-missing");
      }
    });

    if (missingGroups.length > 0) {
      alertBox.style.display = "block";
      alertBox.innerText =
        missingGroups.length === ratingGroups.length
          ? "All ratings are required — please rate to proceed."
          : `Please provide ratings for: ${missingGroups.join(", ")}.`;
      return;
    } else {
      alertBox.style.display = "none";
    }

    // Gather data
    const entry = Object.fromEntries(new FormData(form).entries());
    entry.timestamp = new Date().toISOString();

    try {
      await window.saveEntryToFirestore(entry);
      form.reset();
      alertBox.style.display = "none";
      alert("Thank you! Your feedback has been recorded.");
    } catch (err) {
      console.error("Save failed, offline fallback:", err);
      await window.saveEntryOffline(entry);
      alert("No internet. Your feedback will sync automatically when online.");
    }
  });
});