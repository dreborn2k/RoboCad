// ============================================================================
// RoboCAD Design — By DmarchX Robotic
// Offline Service Worker (PWA Caching & Auto-Update Handler)
// ============================================================================

const CACHE_NAME = "robocad-dmarchx-v13";

// Daftar aset inti yang disimpan saat instalasi awal
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json"
];

// 1. INSTALL EVENT: Simpan aset inti ke dalam cache & aktifkan segera
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(CORE_ASSETS);
    }).then(() => {
      return self.skipWaiting();
    })
  );
});

// 2. ACTIVATE EVENT: Hapus cache versi lama & ambil kendali penuh atas klien
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((name) => {
          if (name !== CACHE_NAME) {
            return caches.delete(name);
          }
          return null;
        })
      );
    }).then(() => {
      return self.clients.claim();
    })
  );
});

// 3. FETCH EVENT: Dukungan offline penuh & pembaruan otomatis saat online
self.addEventListener("fetch", (event) => {
  const { request } = event;

  // Abaikan request non-GET atau skema selain http/https (seperti chrome-extension)
  if (request.method !== "GET" || !request.url.startsWith("http")) {
    return;
  }

  // Strategi Network-First untuk dokumen HTML / navigasi halaman
  if (request.mode === "navigate" || (request.headers.get("accept") || "").includes("text/html")) {
    event.respondWith(
      fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return networkResponse;
        })
        .catch(() => {
          return caches.match(request).then((cached) => {
            return cached || caches.match("./index.html");
          });
        })
    );
    return;
  }

  // Strategi Stale-While-Revalidate untuk manifest & aset statis lainnya
  event.respondWith(
    caches.match(request).then((cachedResponse) => {
      const fetchPromise = fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200 && networkResponse.type === "basic") {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return networkResponse;
        })
        .catch(() => cachedResponse);

      return cachedResponse || fetchPromise;
    })
  );
});

// 4. MESSAGE EVENT: Mendukung pemicu skipWaiting dari halaman utama
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});
