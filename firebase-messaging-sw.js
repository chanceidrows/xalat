/* Service Worker for background mobile push notifications, FCM & PWA - خەڵات */
importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js");

const firebaseConfig = {
  apiKey: "AIzaSyDGCRGaFfeB31tBcoVgGdsU6vJqQnAGIxI",
  authDomain: "prsyar-w-xalat.firebaseapp.com",
  databaseURL: "https://prsyar-w-xalat-default-rtdb.firebaseio.com",
  projectId: "prsyar-w-xalat",
  storageBucket: "prsyar-w-xalat.firebasestorage.app",
  messagingSenderId: "91715305022",
  appId: "1:91715305022:web:a3f9839acc119cb38b1b6f",
  measurementId: "G-F41VETD3CX"
};

if (typeof firebase !== "undefined" && (!firebase.apps || firebase.apps.length === 0)) {
  firebase.initializeApp(firebaseConfig);
  const messaging = firebase.messaging();
  messaging.onBackgroundMessage((payload) => {
    const parsedPayload = parsePushPayload(JSON.stringify(payload));
    return displayAndBroadcastNotification(parsedPayload);
  });
}

const SW_VERSION = "v5";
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
    tag: payload.tag || "xalat-latest-alert",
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

function parsePushPayload(rawEventData) {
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

  if (!rawEventData) return defaults;

  try {
    const jsonData = typeof rawEventData === "string" ? JSON.parse(rawEventData) : rawEventData.json();
    const notif = jsonData.notification || {};
    const dataObj = jsonData.data || {};
    return {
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
    const textBody = typeof rawEventData === "string"
      ? rawEventData
      : (rawEventData && typeof rawEventData.text === "function" ? rawEventData.text() : "");
    return {
      ...defaults,
      body: textBody || defaults.body
    };
  }
}

async function displayAndBroadcastNotification(parsedPayload) {
  const options = buildNotificationOptions(parsedPayload);
  const existingList = await self.registration.getNotifications({ tag: options.tag });
  existingList.forEach((n) => n.close());

  await self.registration.showNotification(parsedPayload.title || "خەڵات", options);

  const clientList = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  clientList.forEach((client) => {
    client.postMessage({
      type: "ADMIN_LIVE_NOTIFICATION",
      payload: {
        title: parsedPayload.title || "خەڵات",
        body: parsedPayload.body || "ئاگادارییەکی نوێ گەیشت!",
        url: parsedPayload.url || "./index.html",
        showCloseAfterMs: Number(parsedPayload.showCloseAfterMs) || 10000,
        autoDismissMs: Number(parsedPayload.autoDismissMs) || 15000
      }
    });
  });
}

self.addEventListener("message", (event) => {
  if (!event.data) return;

  if (event.data.type === "SHOW_SYSTEM_NOTIFICATION") {
    const payload = event.data.payload || {};
    event.waitUntil(displayAndBroadcastNotification(payload));
  } else if (event.data.type === "FCM_TOKEN_SYNC" && event.data.token) {
    // Sync latest FCM token to open clients if needed
    event.waitUntil(
      self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
        clientList.forEach((client) => {
          client.postMessage({
            type: "FCM_TOKEN_UPDATED",
            token: event.data.token
          });
        });
      })
    );
  }
});

self.addEventListener("push", (event) => {
  const parsedPayload = parsePushPayload(event.data);
  event.waitUntil(displayAndBroadcastNotification(parsedPayload));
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
