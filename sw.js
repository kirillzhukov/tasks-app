/* ============================================================
   Service Worker — кэширует файлы для офлайн-работы.
   ВАЖНО: при каждом обновлении содержимого сайта
   поднимайте версию ниже (v3 → v4 → v5 ...),
   иначе телефон будет отдавать старую версию из кэша.
   ============================================================ */

const CACHE_NAME = 'tasks-app-v3';

const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './tasks.txt',
  './sound.mp3',
  './sound.ogg',
  './icon-192.png',
  './icon-512.png'
];

/* Установка: кэшируем файлы */
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      // addAll падает, если хоть один файл не найден.
      // Поэтому добавляем по одному и игнорируем ошибки.
      Promise.all(
        ASSETS.map(url =>
          cache.add(url).catch(() => console.warn('[SW] не закэширован:', url))
        )
      )
    )
  );
  self.skipWaiting();
});

/* Активация: удаляем старые кэши */
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

/* Запросы: сначала из кэша, потом из сети */
self.addEventListener('fetch', (event) => {
  // Запросы к tasks.txt всегда идут в сеть (чтобы видеть свежий список)
  if (event.request.url.includes('tasks.txt')) {
    event.respondWith(
      fetch(event.request).catch(() => caches.match(event.request))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      return cached || fetch(event.request).then((resp) => {
        if (resp && resp.status === 200 && resp.type === 'basic') {
          const clone = resp.clone();
          caches.open(CACHE_NAME).then(c => c.put(event.request, clone));
        }
        return resp;
      }).catch(() => caches.match('./index.html'));
    })
  );
});