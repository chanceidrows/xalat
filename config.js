const SERVER_URL = "https://push-server-6jbz.onrender.com";

const APP_CONFIG = {
  APP_NAME: "خەڵات",
  SERVER_URL: "https://push-server-6jbz.onrender.com",
  ADMIN_PIN: "20202026",
  MIN_PASSWORD_LEN: 4,
  HEART_PRICE: 1000,
  MAX_HEARTS: 10,
  MAX_FRIEND_TRANSFER_HEARTS: 2,
  FIREBASE_DB_URL: "https://prsyar-w-xalat-default-rtdb.firebaseio.com/",
  FIREBASE_CONFIG: {
    apiKey: "AIzaSyDGCRGaFfeB31tBcoVgGdsU6vJqQnAGIxI",
    authDomain: "prsyar-w-xalat.firebaseapp.com",
    databaseURL: "https://prsyar-w-xalat-default-rtdb.firebaseio.com",
    projectId: "prsyar-w-xalat",
    storageBucket: "prsyar-w-xalat.firebasestorage.app",
    messagingSenderId: "91715305022",
    appId: "1:91715305022:web:a3f9839acc119cb38b1b6f",
    measurementId: "G-F41VETD3CX"
  },
  FCM_VAPID_KEY: "BEHUENMHfssQMmFLH2w7fr0CdV-VIkt0RLmp1xy-xgCUMl96CupiyQ3B41LJM1vx_ycqwYM14F8_q9EqUumufEk",
  FCM_SERVER_KEY: "",
  PUSH_RELAY_ENDPOINT: "",
  FIREBASE_MESSAGING_CONFIG: null,

  // ڕێکخستنی کاتەکان (بە چرکە)
  LINK_WINDOW_SEC: 1800,
  LOBBY_AUTO_OPEN_SEC: 60,
  ENTRY_LOCK_SEC: 15,
  PAGE_SIZE: 3
};

const DB = {
  isOnline() {
    return APP_CONFIG.FIREBASE_DB_URL && APP_CONFIG.FIREBASE_DB_URL.trim().startsWith("http");
  },

  baseUrl() {
    return APP_CONFIG.FIREBASE_DB_URL.trim().replace(/\/+$/, "");
  },

  _getLocalRoot() {
    const raw = localStorage.getItem("prsyar_xalat_db");
    return raw ? JSON.parse(raw) : {};
  },

  _saveLocalRoot(root) {
    localStorage.setItem("prsyar_xalat_db", JSON.stringify(root));
  },

  async get(path = "") {
    const cleanPath = path.replace(/^\/+|\/+$/g, "");
    if (this.isOnline()) {
      const url = `${this.baseUrl()}/${cleanPath}.json`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("هەڵە لە پەیوەندی بە داتابەیسەوە");
      return await res.json();
    } else {
      const root = this._getLocalRoot();
      if (!cleanPath) return root;
      const parts = cleanPath.split("/");
      let curr = root;
      for (const p of parts) {
        if (curr == null || typeof curr !== "object") return null;
        curr = curr[p];
      }
      return curr === undefined ? null : curr;
    }
  },

  async queryUsersByField(fieldName, value) {
    if (!value) return null;
    if (this.isOnline()) {
      try {
        const orderBy = encodeURIComponent(`"${fieldName}"`);
        const equalTo = encodeURIComponent(`"${value}"`);
        const url = `${this.baseUrl()}/users.json?orderBy=${orderBy}&equalTo=${equalTo}`;
        const res = await fetch(url);
        if (res.ok) {
          const data = await res.json();
          if (data && typeof data === "object") {
            const entries = Object.entries(data);
            if (entries.length > 0) {
              return { key: entries[0][0], user: entries[0][1] };
            }
          }
        }
      } catch (e) {}
    }
    const allUsers = (await this.get("users")) || {};
    for (const [k, u] of Object.entries(allUsers)) {
      if (u && String(u[fieldName] || "").toLowerCase() === String(value).toLowerCase()) {
        return { key: k, user: u };
      }
    }
    return null;
  },

  async findUserById(userId) {
    const cleanId = String(userId || "").trim().toLowerCase();
    return await this.queryUsersByField("id", cleanId);
  },

  async findUserByPhone(phone) {
    const cleanPhone = String(phone || "").replace(/[^0-9]/g, "");
    if (!cleanPhone) return null;
    const direct = await this.get(`users/${cleanPhone}`);
    if (direct) return { key: cleanPhone, user: direct };
    return await this.queryUsersByField("phone", cleanPhone);
  },

  async findUserByEmail(email) {
    const cleanEmail = String(email || "").trim().toLowerCase();
    return await this.queryUsersByField("email", cleanEmail);
  },

  async set(path, data) {
    const cleanPath = path.replace(/^\/+|\/+$/g, "");
    if (this.isOnline()) {
      const url = `${this.baseUrl()}/${cleanPath}.json`;
      const res = await fetch(url, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
      if (!res.ok) throw new Error("هەڵە لە خەزنکردنی داتا");
      return await res.json();
    } else {
      const root = this._getLocalRoot();
      const parts = cleanPath.split("/");
      let curr = root;
      for (let i = 0; i < parts.length - 1; i++) {
        if (!curr[parts[i]] || typeof curr[parts[i]] !== "object") {
          curr[parts[i]] = {};
        }
        curr = curr[parts[i]];
      }
      curr[parts[parts.length - 1]] = data;
      this._saveLocalRoot(root);
      return data;
    }
  },

  async update(path, partialData) {
    const cleanPath = path.replace(/^\/+|\/+$/g, "");
    if (this.isOnline()) {
      const url = `${this.baseUrl()}/${cleanPath}.json`;
      const res = await fetch(url, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(partialData)
      });
      if (!res.ok) throw new Error("هەڵە لە نوێکردنەوەی داتا");
      return await res.json();
    } else {
      const existing = (await this.get(cleanPath)) || {};
      const merged = { ...existing, ...partialData };
      await this.set(cleanPath, merged);
      return merged;
    }
  },

  async remove(path) {
    const cleanPath = path.replace(/^\/+|\/+$/g, "");
    if (this.isOnline()) {
      const url = `${this.baseUrl()}/${cleanPath}.json`;
      await fetch(url, { method: "DELETE" });
    } else {
      const root = this._getLocalRoot();
      const parts = cleanPath.split("/");
      let curr = root;
      for (let i = 0; i < parts.length - 1; i++) {
        if (!curr[parts[i]]) return;
        curr = curr[parts[i]];
      }
      delete curr[parts[parts.length - 1]];
      this._saveLocalRoot(root);
    }
  },

  async addLog(type, message, userId = "-", userName = "-") {
    const id = "log_" + Date.now() + "_" + Math.floor(Math.random() * 1000);
    await this.set(`logs/${id}`, {
      id,
      type,
      message,
      userId,
      userName,
      timestamp: Date.now()
    });
  }
};

const DEFAULT_LEVELS = {
  level1: {
    id: "level1",
    title: "ئاستی یەکەم",
    prize: "📱 خەڵاتی گرانبەها (مۆبایل)",
    desc: "پێشبڕکێی گەورە تا مانەوەی یەک براوە",
    status: "closed",
    startTime: "",
    questions: [
      { id: "q1", q: "پەیماننامەی (زەهاو) کە بووە هۆی یەکەمین دابەشبوونی فەرمیی خاکی کوردستان لە نێوان دەوڵەتی عوسمانی و سەفەویدا، لە چ ساڵێکدا واژۆ کرا؟", options: ["١٦٣٩ی زایینی", "١٥١٤ی زایینی", "١٩٢٣ی زایینی", "١٨٤٧ی زایینی"], correct: 0, time: 15 },
      { id: "q2", q: "ئەو شاعیرە کلاسیکەی کورد کێ بوو کە بۆ یەکەمجار لە مێژووی ئەدەبی کوردیدا بە زاراوەی سۆرانی شیعری نووسی و بە 'باوکی شیعری سۆرانی' ناسراوە؟", options: ["نالی", "مەلای جزیری", "ئەحمەدی خانی", "فەقێ تەیران"], correct: 0, time: 15 },
      { id: "q3", q: "بەرزترین لوتکە شاخ لە سنووری هەرێمی کوردستانی عێراق کامەیە کە بەرزییەکەی دەگاتە ٣٦١١ مەتر لە ئاستی ڕووی دەریاوە؟", options: ["شێخا دار", "هەڵگورد", "قەندیل", "پیرەمەگروون"], correct: 0, time: 15 },
      { id: "q4", q: "یەکەمین یاسای نووسراو لە مێژووی مرۆڤایەتیدا لە میزۆپۆتامیا (عێراقی ئێستا) لەلایەن چ پاشایەکەوە پێش حاموڕابی دەرکرا؟", options: ["ئور-نامۆ", "سەرجۆنی ئەکەدی", "نەبوخەدنەسر", "ئاشووربانیپاڵ"], correct: 0, time: 15 },
      { id: "q5", q: "هەردوو ڕووباری دیجلە و فورات لە کام ناوچەی باشووری عێراق بەیەک دەگەن و 'شەتولعەرەب' پێکدەهێنن؟", options: ["قوڕنە", "فاو", "ناسریە", "عەمارە"], correct: 0, time: 15 },
      { id: "q6", q: "زانای ناوداری سەردەمی زێڕینی ئیسلامی (ئەبو عەلی حەسەن کوڕی هەیسەم) کە لە بەسرە لەدایکبووە، بە دامەزرێنەری کام زانستە دادەنرێت؟", options: ["زانستی بینایی (Optics)", "زانستی جەبر", "زانستی کیمیا", "زانستی پزیشکیی نەشتەرگەری"], correct: 0, time: 15 },
      { id: "q7", q: "نزمترین خاڵی وشکانی لەسەر ڕووی زەوی دەکەوێتە کام ناوچەی ڕۆژهەڵاتی ناوەڕاستەوە؟", options: ["دەریای مردوو", "دۆڵی ڕافیدەین", "بیابانی نەفوود", "دەشتی بەقاع"], correct: 0, time: 15 },
      { id: "q8", q: "کورتترین جەنگی فەرمی لە مێژووی جیهاندا کە تەنها لە نێوان ٣٨ بۆ ٤٥ خولەکی خایاند، لە نێوان بەریتانیا و کام وڵاتدا ڕوویدا؟", options: ["زەنجبار", "ماڵتا", "پورتوگال", "ئیسپانیا"], correct: 0, time: 15 },
      { id: "q9", q: "کام هەسارەی کۆمەڵەی خۆر ڕۆژەکەی (خولانەوە بە دەوری تەوەرەی خۆیدا) درێژترە لە ساڵەکەی (خولانەوە بە دەوری خۆردا)؟", options: ["ڤینۆس (زەهرە)", "مەریخ", "موشتەری", "عەتارد"], correct: 0, time: 15 },
      { id: "q10", q: "یەکەمین ڕۆژنامەی کوردی بە ناوی (کوردستان) لە ساڵی ١٨٩٨ لە کام شار دەرچوو؟", options: ["قاهیرە", "ئەستەنبوڵ", "سلێمانی", "بەغدا"], correct: 0, time: 15 }
    ]
  },
  level2: {
    id: "level2",
    title: "ئاستی دووەم",
    prize: "💵 خەڵاتی پارە (٥٠ بۆ ١٠٠ هەزار)",
    desc: "پرسیاری هەمەجۆر و زانیاری گشتی",
    status: "closed",
    startTime: "",
    questions: [
      { id: "q1", q: "یەک کیلۆمەتر چەند مەترە؟", options: ["١٠٠ مەتر", "٥٠٠ مەتر", "١٠٠٠ مەتر", "١٠,٠٠٠ مەتر"], correct: 2, time: 10 },
      { id: "q2", q: "لە ساڵێکی ئاساییدا چەند ڕۆژ هەیە؟", options: ["٣٦٠", "٣٦٥", "٣٦٦", "٣٦٤"], correct: 1, time: 10 },
      { id: "q3", q: "کام لەم ئامێرانە بۆ پێوانی پلەی گەرمی لەش یان کەشوهەوا بەکاردەهێنرێت؟", options: ["بارۆمەتر", "تێرمۆمەتر", "ئەمیتەر", "ڤۆڵتمەتر"], correct: 1, time: 15 }
    ]
  },
  level3: {
    id: "level3",
    title: "ئاستی سێیەم",
    prize: "❤️ خەڵاتی ١ دڵی سوور (تا ١٠ دڵ)",
    desc: "بە وەڵامدانەوەی ٥ پرسیاری ڕاست ١ دڵ ❤️ ببەرەوە",
    status: "closed",
    startTime: "",
    questions: [
      { id: "q1", q: "چەند ڕەنگ لە پەلکەزێڕینەدا هەیە؟", options: ["٥ ڕەنگ", "٦ ڕەنگ", "٧ ڕەنگ", "٨ ڕەنگ"], correct: 2, time: 10 },
      { id: "q2", q: "خێراترین ئاژەڵی وشکانی لە جیهاندا کامەیە؟", options: ["شێر", "پڵنگی چیتا", "ئەسپ", "ئاسک"], correct: 1, time: 10 }
    ]
  }
};

function getLevelTimeState(startTimeStr) {
  if (!startTimeStr) {
    return { phase: "none", remainingSec: null, label: "" };
  }
  const targetMs = new Date(startTimeStr).getTime();
  if (isNaN(targetMs)) {
    return { phase: "none", remainingSec: null, label: "" };
  }

  const diffSec = Math.ceil((targetMs - Date.now()) / 1000);

  if (diffSec <= 0) {
    return { phase: "started", remainingSec: 0, label: "دەستی پێکرد" };
  }
  if (diffSec <= APP_CONFIG.ENTRY_LOCK_SEC) {
    return { phase: "lobby_locked", remainingSec: diffSec, label: `چوونەژوورەوە قفڵکرا (${diffSec} چرکە ماوە)` };
  }
  if (diffSec <= APP_CONFIG.LOBBY_AUTO_OPEN_SEC) {
    return { phase: "lobby_open", remainingSec: diffSec, label: `${diffSec} چرکە ماوە بۆ دەستپێک` };
  }
  if (diffSec <= APP_CONFIG.LINK_WINDOW_SEC) {
    const mins = Math.ceil(diffSec / 60);
    return { phase: "link_window", remainingSec: diffSec, label: `${mins} خولەک ماوە` };
  }

  const mins = Math.ceil(diffSec / 60);
  return { phase: "waiting_far", remainingSec: diffSec, label: `${mins} خولەک ماوە` };
}

function calcAutoTime(text) {
  const len = (text || "").trim().length;
  if (len <= 65) return 10;
  if (len <= 125) return 15;
  return 20;
}

function formatKurdishDate(ts) {
  if (!ts) return "-";
  const d = new Date(ts);
  return d.toLocaleDateString("ku-IQ") + " - " + d.toLocaleTimeString("ku-IQ", { hour: "2-digit", minute: "2-digit" });
}
