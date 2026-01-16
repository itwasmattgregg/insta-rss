const CACHE_NAME = 'insta-rss-v1';
const urlsToCache = [
  '/',
  '/index.html',
  '/manifest.json',
];

// Install event - cache resources
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(urlsToCache);
    })
  );
});

// Fetch event - serve from cache, fallback to network
self.addEventListener('fetch', (event) => {
  // Don't cache RSS feeds - they need to be fresh
  const url = new URL(event.request.url);
  const isRSSFeed = url.pathname.endsWith('.rss') || url.pathname.endsWith('.xml') || 
                    event.request.headers.get('accept')?.includes('application/rss+xml') ||
                    event.request.headers.get('accept')?.includes('application/xml');
  
  if (isRSSFeed) {
    // For RSS feeds, always fetch from network and don't cache
    event.respondWith(
      fetch(event.request, { cache: 'no-store' }).catch(() => {
        // If network fails, don't return a cached version for RSS feeds
        return new Response('Failed to fetch RSS feed', { status: 503 });
      })
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((response) => {
      // Return cached version or fetch from network
      return response || fetch(event.request).then((fetchResponse) => {
        // Cache successful responses (images, CSS, JS, etc.)
        if (fetchResponse && fetchResponse.status === 200 && fetchResponse.type === 'basic') {
          const responseToCache = fetchResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return fetchResponse;
      }).catch(() => {
        // Return offline page if available
        if (event.request.destination === 'document') {
          return caches.match('/index.html');
        }
      });
    })
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});