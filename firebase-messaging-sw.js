/* Service Worker for background mobile push notifications & PWA - خەڵات */
const SW_VERSION = "v4";
const SW_CACHE_NAME = `xalat-pwa-${SW_VERSION}`;
const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./admin.html",
  "./config.js",
  "./script.js",
  "./manifest.json",
  "./app-icon-192.png",
  "./app-icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(SW_CACHE_NAME).then((cache) =>
      Promise.allSettled(
        PRECACHE_URLS.map((url) =>
          cache.add(url).catch((err) => console.warn("Precache skip:", url, err))
        )
      )
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => (k.startsWith("prsyar-w-xalat-") || k.startsWith("xalat-pwa-")) && k !== SW_CACHE_NAME)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

function buildNotificationOptions(payload = {}) {
  const iconUrl = payload.icon || "./app-icon-192.png";
  const badgeUrl = payload.badge || "./app-icon-192.png";
  return {
    body: payload.body || "ئاگادارییەکی نوێ گەیشت!",
    icon: iconUrl,
    badge: badgeUrl,
    tag: "xalat-latest-alert",
    renotify: true,
    dir: "rtl",
    lang: "ku",
    vibrate: [200, 100, 200],
    data: {
      url: payload.url || "./index.html",
      autoDismissMs: Number(payload.autoDismissMs) || 15000,
      showCloseAfterMs: Number(payload.showCloseAfterMs) || 10000,
      sentAt: Date.now()
    }
  };
}

self.addEventListener("message", (event) => {
  if (!event.data || event.data.type !== "SHOW_SYSTEM_NOTIFICATION") return;
  const payload = event.data.payload || {};
  const title = payload.title || "خەڵات";
  const options = buildNotificationOptions(payload);

  event.waitUntil(
    self.registration.getNotifications({ tag: options.tag }).then((existingList) => {
      existingList.forEach((n) => n.close());
      return self.registration.showNotification(title, options);
    })
  );
});

self.addEventListener("push", (event) => {
  const defaults = {
    title: "خەڵات",
    body: "ئاگادارییەکی نوێ گەیشت!",
    icon: "./app-icon-192.png",
    badge: "./app-icon-192.png",
    tag: "xalat-latest-alert",
    url: "./index.html",
    showCloseAfterMs: 10000,
    autoDismissMs: 15000
  };

  let parsedPayload = { ...defaults };

  if (event.data) {
    try {
      const jsonData = event.data.json();
      const notif = jsonData.notification || {};
      const dataObj = jsonData.data || {};
      parsedPayload = {
        ...defaults,
        ...dataObj,
        title: notif.title || dataObj.title || jsonData.title || defaults.title,
        body: notif.body || dataObj.body || dataObj.message || jsonData.body || defaults.body,
        icon: notif.icon || dataObj.icon || jsonData.icon || defaults.icon,
        badge: notif.badge || dataObj.badge || jsonData.badge || defaults.badge,
        tag: dataObj.tag || jsonData.tag || defaults.tag,
        url: dataObj.url || (jsonData.fcmOptions && jsonData.fcmOptions.link) || defaults.url
      };
    } catch (e) {
      const textBody = event.data.text();
      if (textBody) parsedPayload.body = textBody;
    }
  }

  const options = buildNotificationOptions(parsedPayload);

  event.waitUntil(
    Promise.all([
      self.registration.getNotifications({ tag: options.tag }).then((existingList) => {
        existingList.forEach((n) => n.close());
        return self.registration.showNotification(parsedPayload.title, options);
      }),
      self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
        clientList.forEach((client) => {
          client.postMessage({
            type: "ADMIN_LIVE_NOTIFICATION",
            payload: {
              title: parsedPayload.title,
              body: parsedPayload.body,
              url: parsedPayload.url,
              showCloseAfterMs: 10000,
              autoDismissMs: 15000
            }
          });
        });
      })
    ])
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || "./index.html";

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ("focus" in client) {
          if (typeof client.navigate === "function") {
            client.navigate(targetUrl).catch(() => {});
          }
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
