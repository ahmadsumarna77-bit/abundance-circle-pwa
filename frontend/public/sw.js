// Abundance Circle Service Worker
const CACHE_NAME = 'abundance-circle-v1';
const STATIC_CACHE = 'abundance-static-v1';

// Files to cache for offline use
const STATIC_FILES = [
  '/',
  '/static/js/bundle.js',
  '/static/css/main.css',
  '/manifest.json',
  '/favicon.ico'
];

// Install event - cache static files
self.addEventListener('install', event => {
  console.log('Service Worker: Installing...');
  
  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then(cache => {
        console.log('Service Worker: Caching static files');
        return cache.addAll(STATIC_FILES);
      })
      .catch(error => {
        console.error('Service Worker: Cache failed', error);
      })
  );
  
  // Force activation of new service worker
  self.skipWaiting();
});

// Activate event - clean up old caches
self.addEventListener('activate', event => {
  console.log('Service Worker: Activating...');
  
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheName !== CACHE_NAME && cacheName !== STATIC_CACHE) {
            console.log('Service Worker: Deleting old cache', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => {
      // Take control of all pages immediately
      return self.clients.claim();
    })
  );
});

// Fetch event - serve from cache when offline
self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  
  // Handle API requests
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(
      fetch(request)
        .then(response => {
          // Clone the response for caching
          const responseClone = response.clone();
          
          // Cache successful GET requests
          if (request.method === 'GET' && response.status === 200) {
            caches.open(CACHE_NAME).then(cache => {
              cache.put(request, responseClone);
            });
          }
          
          return response;
        })
        .catch(() => {
          // Return cached response if available
          return caches.match(request).then(cachedResponse => {
            if (cachedResponse) {
              return cachedResponse;
            }
            
            // Return offline page or empty response for failed API calls
            return new Response(
              JSON.stringify({ 
                error: 'Offline - data served from local storage',
                offline: true 
              }),
              {
                status: 503,
                statusText: 'Service Unavailable',
                headers: { 'Content-Type': 'application/json' }
              }
            );
          });
        })
    );
  }
  // Handle static assets
  else {
    event.respondWith(
      caches.match(request)
        .then(cachedResponse => {
          // Return cached version if available
          if (cachedResponse) {
            return cachedResponse;
          }
          
          // Otherwise fetch from network
          return fetch(request).then(response => {
            // Cache successful responses
            if (response.status === 200) {
              const responseClone = response.clone();
              caches.open(STATIC_CACHE).then(cache => {
                cache.put(request, responseClone);
              });
            }
            
            return response;
          });
        })
        .catch(() => {
          // Return offline fallback for pages
          if (request.destination === 'document') {
            return caches.match('/');
          }
          
          return new Response('Offline', { status: 503 });
        })
    );
  }
});

// Background Sync for data synchronization
self.addEventListener('sync', event => {
  console.log('Service Worker: Background sync triggered', event.tag);
  
  if (event.tag === 'abundance-sync') {
    event.waitUntil(
      performBackgroundSync()
        .then(() => {
          console.log('Background sync completed successfully');
          
          // Notify clients about successful sync
          self.clients.matchAll().then(clients => {
            clients.forEach(client => {
              client.postMessage({ 
                type: 'SYNC_COMPLETE',
                success: true 
              });
            });
          });
        })
        .catch(error => {
          console.error('Background sync failed:', error);
          
          // Notify clients about sync failure
          self.clients.matchAll().then(clients => {
            clients.forEach(client => {
              client.postMessage({ 
                type: 'SYNC_COMPLETE',
                success: false,
                error: error.message 
              });
            });
          });
        })
    );
  }
});

// Perform background sync operation
async function performBackgroundSync() {
  console.log('Service Worker: Performing background sync...');
  
  try {
    // Import localForage to access sync queue
    const localForage = await import('localforage');
    
    const syncQueue = localForage.default.createInstance({
      name: 'AbundanceCircle',
      storeName: 'syncQueue'
    });
    
    const keys = await syncQueue.keys();
    
    for (const key of keys) {
      const queueItem = await syncQueue.getItem(key);
      
      if (queueItem && queueItem.attempts < 3) {
        try {
          await syncQueueItem(queueItem);
          await syncQueue.removeItem(key);
          console.log('Synced item:', queueItem.type, queueItem.action);
        } catch (error) {
          console.error('Failed to sync item:', error);
          
          // Increment attempts
          queueItem.attempts = (queueItem.attempts || 0) + 1;
          await syncQueue.setItem(key, queueItem);
        }
      }
    }
    
    return true;
  } catch (error) {
    console.error('Background sync error:', error);
    throw error;
  }
}

// Sync individual queue item
async function syncQueueItem(queueItem) {
  const { type, action, data } = queueItem;
  const BACKEND_URL = 'https://2e09947b-338a-40b1-9bc2-9663d63cc910.preview.emergentagent.com'; // This should be dynamic
  
  let endpoint = '';
  let payload = {};
  
  switch (type) {
    case 'affirmation':
      endpoint = '/api/affirmations';
      payload = {
        text: data.text,
        category: data.category,
        language: data.language,
        voice_blob_url: data.voiceBlobUrl || null,
        background_music: data.backgroundMusic || null
      };
      break;
      
    case 'journal':
      endpoint = '/api/journal';
      payload = {
        text: data.text,
        mood: data.mood,
        photo_url: data.photoUrl || null,
        language: data.language
      };
      break;
      
    case 'breathSession':
      endpoint = '/api/breath-sessions';
      payload = {
        type: data.type,
        minutes: data.minutes
      };
      break;
      
    case 'challengeParticipation':
      if (action === 'create') {
        endpoint = `/api/challenges/${data.challengeId}/join`;
        payload = {};
      } else if (action === 'update') {
        // Sync each day completion
        for (const day of data.dayIndex) {
          const dayEndpoint = `/api/challenges/${data.challengeId}/complete-day`;
          await fetch(`${BACKEND_URL}${dayEndpoint}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ day })
          });
        }
        return;
      }
      break;
      
    default:
      throw new Error(`Unknown sync type: ${type}`);
  }
  
  const response = await fetch(`${BACKEND_URL}${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  
  if (!response.ok) {
    throw new Error(`Sync failed: ${response.status} ${response.statusText}`);
  }
  
  return await response.json();
}

// Push notifications (for future use)
self.addEventListener('push', event => {
  console.log('Service Worker: Push received', event);
  
  let data = {};
  if (event.data) {
    data = event.data.json();
  }
  
  const options = {
    body: data.body || 'Waktunya latihan syukur dan afirmasi!',
    icon: '/icon-192x192.png',
    badge: '/icon-72x72.png',
    tag: 'abundance-reminder',
    actions: [
      {
        action: 'open',
        title: 'Buka Aplikasi'
      },
      {
        action: 'dismiss',
        title: 'Nanti'
      }
    ]
  };
  
  event.waitUntil(
    self.registration.showNotification(
      data.title || 'Abundance Circle',
      options
    )
  );
});

// Handle notification clicks
self.addEventListener('notificationclick', event => {
  console.log('Service Worker: Notification clicked', event);
  
  event.notification.close();
  
  if (event.action === 'open') {
    event.waitUntil(
      clients.matchAll({ type: 'window' }).then(clientList => {
        // Focus existing window if available
        for (const client of clientList) {
          if (client.url.includes(self.location.origin) && 'focus' in client) {
            return client.focus();
          }
        }
        
        // Open new window if no existing window
        if (clients.openWindow) {
          return clients.openWindow('/');
        }
      })
    );
  }
});

// Handle messages from main thread
self.addEventListener('message', event => {
  console.log('Service Worker: Message received', event.data);
  
  if (event.data && event.data.type === 'TRIGGER_SYNC') {
    // Register for background sync
    self.registration.sync.register('abundance-sync');
  }
});

console.log('Service Worker: Loaded and ready for Abundance Circle PWA');