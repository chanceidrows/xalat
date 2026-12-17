// config.js - ڕێکخستنە سەرەکییەکان (هاوتاکراو لەگەڵ index.html و script.js نوێ)
const APP_CONFIG = {
  // ناونیشانی سێرڤەری Render بۆ OTP و پشکنینی SMS Forwarder
  SERVER_URL: "https://push-server-6jbz.onrender.com",

  // ژمارەی مۆبایلی وەرگری باڵانس (ئارەزوومەندانەیە - دەتوانیت بەتاڵی بهێڵیتەوە ئەگەر لە ڕێگەی SMS Forwarder + Webhook کاری پێ دەکەیت)
  BALANCE_RECEIVER_PHONE: "",

  // سنووری گشتیی بەرنامە
  MAX_HEARTS: 10,
  MIN_PASSWORD_LEN: 4,
  ENTRY_LOCK_SEC: 15,

  // کلیلی VAPID بۆ نۆتیفیکەیشنی سەر شاشەی مۆبایل (ئەگەر هەتە لێرە دایبنێ)
  FCM_VAPID_KEY: "",

  // ڕێکخستنەکانی Firebase (زانیارییە ڕاستەکانی پرۆژەکەت لێرە دابنێ)
  FIREBASE_CONFIG: {
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_PROJECT.firebaseapp.com",
    databaseURL: "https://YOUR_PROJECT-default-rtdb.firebaseio.com",
    projectId: "YOUR_PROJECT",
    storageBucket: "YOUR_PROJECT.appspot.com",
    messagingSenderId: "YOUR_SENDER_ID",
    appId: "YOUR_APP_ID"
  }
};

const DEFAULT_LEVELS = {
  level1: {
    id: "level1",
    title: "ئاستی یەکەم",
    prize: "خەڵات",
    desc: "پرسیارە گشتییەکان",
    status: "open",
    startTime: "",
    requiredLink: "",
    questions: []
  },
  level2: {
    id: "level2",
    title: "ئاستی دووەم",
    prize: "خەڵات",
    desc: "پرسیارە دیاریکراوەکان",
    status: "scheduled",
    startTime: "",
    requiredLink: "",
    questions: []
  },
  level3: {
    id: "level3",
    title: "ئاستی سێیەم (دڵی سوور)",
    prize: "١ دڵی سوور ❤️",
    desc: "بە وەڵامدانەوەی ٥ پرسیاری دروست ١ دڵی سوور ببەرەوە",
    status: "open",
    startTime: "",
    requiredLink: "",
    questions: []
  }
};

// کاتی خۆکار بۆ هەر پرسیارێک بەپێی درێژیی پرسیارەکە
function calcAutoTime(questionText) {
  const len = String(questionText || "").trim().length;
  if (len <= 35) return 10;
  if (len <= 70) return 14;
  return 18;
}

// دیاریکردنی دۆخی کاتی یارییە کات-دیاریکراوەکان
function getLevelTimeState(startTimeStr) {
  if (!startTimeStr) return { phase: "open", remainingSec: 0 };
  const startMs = new Date(startTimeStr).getTime();
  if (Number.isNaN(startMs)) return { phase: "open", remainingSec: 0 };

  const nowMs = Date.now();
  const diffSec = Math.ceil((startMs - nowMs) / 1000);
  const lockSec = (typeof APP_CONFIG !== "undefined" && APP_CONFIG.ENTRY_LOCK_SEC) ? APP_CONFIG.ENTRY_LOCK_SEC : 15;

  if (diffSec <= 0) return { phase: "started", remainingSec: 0 };
  if (diffSec <= lockSec) return { phase: "lobby_locked", remainingSec: diffSec };
  if (diffSec <= 60) return { phase: "lobby_open", remainingSec: diffSec };
  if (diffSec <= 300) return { phase: "link_window", remainingSec: diffSec };
  return { phase: "waiting_far", remainingSec: diffSec };
}

// داتابەیسی یەکگرتووی Firebase Realtime Database
const DB = {
  _getRef(path) {
    if (typeof firebase !== "undefined" && firebase.database) {
      return firebase.database().ref(path);
    }
    return null;
  },
  async get(path) {
    const ref = this._getRef(path);
    if (!ref) return null;
    const snap = await ref.once("value");
    return snap.val();
  },
  async set(path, data) {
    const ref = this._getRef(path);
    if (!ref) return null;
    await ref.set(data);
    return data;
  },
  async update(path, data) {
    const ref = this._getRef(path);
    if (!ref) return null;
    await ref.update(data);
    return data;
  },
  async addLog(type, message, userId = "", userName = "") {
    const id = "log_" + Date.now() + "_" + Math.floor(Math.random() * 1000);
    return this.set(`logs/${id}`, {
      id,
      type,
      message,
      userId,
      userName,
      timestamp: Date.now()
    });
  }
};
