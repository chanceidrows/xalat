// Client & Firebase configuration for پرسیار و خەڵات / push-server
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

(function () {
  const PUSH_SERVER_URL = "https://push-server-6jbz.onrender.com";
  const SMS_WEBHOOK_SECRET = "XALAT_SMS_WEBHOOK_SECRET";

  const APP_CONFIG = {
    appName: "پرسیار و خەڵات",
    serverUrl: PUSH_SERVER_URL,
    FCM_SERVER_URL: PUSH_SERVER_URL + "/send-notification",
    PUSH_API_URL: PUSH_SERVER_URL + "/api/send-push",
    webhookSecretHeader: "x-webhook-secret",
    smsWebhookSecret: SMS_WEBHOOK_SECRET,
    otp: {
      primaryChannel: "whatsapp",
      fallbackChannel: "sms",
      ttlSeconds: 300
    },
    balanceHearts: {
      matchWindowMinutes: 30,
      currency: "IQD",
      paymentMethod: "باڵانس / مۆبایل"
    },
    phone: {
      countryCode: "+964",
      nationalLength: 10
    }
  };

  window.firebaseConfig = firebaseConfig;
  window.PUSH_SERVER_URL = PUSH_SERVER_URL;
  window.SMS_WEBHOOK_SECRET = SMS_WEBHOOK_SECRET;
  window.XALAT_CONFIG = APP_CONFIG;

  // Initialize Firebase if SDK is loaded (compat mode)
  if (typeof firebase !== "undefined" && typeof firebase.initializeApp === "function") {
    if (!firebase.apps || firebase.apps.length === 0) {
      firebase.initializeApp(firebaseConfig);
    }
    if (typeof firebase.database === "function") {
      window.firebaseDB = firebase.database();
    }
    if (typeof firebase.messaging === "function") {
      try {
        window.firebaseMessaging = firebase.messaging();
      } catch (e) {
        console.warn("FCM Messaging init warning:", e);
      }
    }
  }
})();
