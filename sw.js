/**
 * ============================================================================
 * SERVICE WORKER - SDN 1 DURIAN PAYUNG SUPER APP (sw.js)
 * ============================================================================
 * Menangani caching offline ringan & persyaratan instalasi PWA Android.
 * Data Google Apps Script selalu mengambil langsung dari jaringan (Network-Only)
 * agar konfigurasi sekolah dan tautan aplikasi selalu terbaru.
 * ============================================================================
 */

const CACHE_NAME = 'sdn1-dp-superapp-v1';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg'
];

// 1. Tahap Instalasi: Simpan aset inti ke cache
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
      .catch((err) => {
        console.warn('[SW] Sebagian aset gagal di-cache saat install:', err);
      })
  );
});

// 2. Tahap Aktivasi: Bersihkan cache versi lama
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((oldKey) => caches.delete(oldKey))
      ))
      .then(() => self.clients.claim())
  );
});

// 3. Tahap Fetch: Strategi Network-First dengan fallback Cache
self.addEventListener('fetch', (event) => {
  const req = event.request;

  // Abaikan request non-GET (seperti POST login/simpan ke Google Apps Script)
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Jangan pernah men-cache API Google Apps Script agar data selalu real-time
  if (
    url.hostname.includes('script.google.com') ||
    url.hostname.includes('script.googleusercontent.com')
  ) {
    return;
  }

  // Untuk navigasi halaman & file aplikasi (same-origin): Network-First, fallback ke Cache
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(req)
        .then((networkRes) => {
          if (networkRes && networkRes.status === 200) {
            const resClone = networkRes.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, resClone));
          }
          return networkRes;
        })
        .catch(() => caches.match(req).then((cached) => cached || caches.match('./index.html')))
    );
  }
});
