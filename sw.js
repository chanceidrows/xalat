// ناوی کاش بۆ کارکردن بە ئۆفلاین و نوێکردنەوە
const CACHE_NAME = 'jcc-app-v1';

// کاتێک Service Worker دادەمەزرێت
self.addEventListener('install', (event) => {
  self.skipWaiting();
});

// کاتێک چالاک دەبێت و کاشە کۆنەکان پاک دەکاتەوە
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            return caches.delete(cache);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// وەرگرتنی نۆتیفیکەیشن لە سێرڤەرەوە (Render) کاتێک بەرنامەکە داخراوە
self.addEventListener('push', function (event) {
  let data = {
    title: 'ئاگادارکردنەوەی نوێ',
    body: 'پەیامێکی نوێت بۆ هاتووە',
    url: './index.html'
  };

  if (event.data) {
    try {
      data = event.data.json();
    } catch (e) {
      data.body = event.data.text();
    }
  }

  const options = {
    body: data.body,
    icon: data.icon || './icon.png',
    badge: data.badge || './icon.png',
    vibrate: [200, 100, 200],
    data: {
      url: data.url || './index.html'
    }
  };

  event.waitUntil(
    self.registration.showNotification(data.title, options)
  );
});

// کاتێک بەکارهێنەر کلیک لە نۆتیفیکەیشنەکە دەکات، بەرنامەکە بکرێتەوە
self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  const targetUrl = event.notification.data?.url || './index.html';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.includes(targetUrl) && 'focus' in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});
