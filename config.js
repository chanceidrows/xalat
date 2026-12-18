// Client & Firebase configuration for پرسیار و خەڵات / push-server
(function () {
  const PUSH_SERVER_URL = "https://push-server-6jbz.onrender.com";
  const SMS_WEBHOOK_SECRET = "XALAT_SMS_WEBHOOK_SECRET";

  const APP_CONFIG = {
    appName: "پرسیار و خەڵات",
    serverUrl: PUSH_SERVER_URL,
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

  window.PUSH_SERVER_URL = PUSH_SERVER_URL;
  window.SMS_WEBHOOK_SECRET = SMS_WEBHOOK_SECRET;
  window.XALAT_CONFIG = APP_CONFIG;
})();
