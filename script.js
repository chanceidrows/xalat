// پەیوەندی بە سێرڤەری Render بۆ ناردن و پشکنینی کۆدی SMS و باڵانس
const OTP_SERVER_URL = (typeof APP_CONFIG !== "undefined" && APP_CONFIG.SERVER_URL)
  ? APP_CONFIG.SERVER_URL.replace(/\/+$/, "")
  : (typeof SERVER_URL !== "undefined" ? SERVER_URL.replace(/\/+$/, "") : "https://push-server-6jbz.onrender.com");

// ژمارەی سابتی مۆبایل کە باڵانسی بۆ دەنێردرێت (دەتوانیت لە config.js بیگۆڕیت یان بەتاڵی بهێڵیتەوە)
const BALANCE_RECEIVER_PHONE = (typeof APP_CONFIG !== "undefined" && APP_CONFIG.BALANCE_RECEIVER_PHONE)
  ? String(APP_CONFIG.BALANCE_RECEIVER_PHONE).trim()
  : "";

function toE164IraqPhone(phone) {
  const clean = String(phone || "").replace(/[^0-9]/g, "");
  if (clean.startsWith("07") && clean.length === 11) {
    return "+964" + clean.slice(1);
  }
  if (clean.startsWith("9647") && clean.length === 13) {
    return "+" + clean;
  }
  return clean.startsWith("+") ? clean : "+" + clean;
}

// بەخەبەرهێنانەوەی سێرڤەری Render لە پاشبنەما
function wakeUpOtpServer() {
  try {
    fetch(`${OTP_SERVER_URL}/`, { method: "GET", mode: "no-cors" }).catch(() => {});
  } catch (e) {}
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 45000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function requestServerOtp(phone, purpose = "register") {
  const cleanPhone = String(phone || "").replace(/[^0-9]/g, "");
  const e164Phone = toE164IraqPhone(cleanPhone);

  let response;
  try {
    response = await fetchWithTimeout(`${OTP_SERVER_URL}/api/send-otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        phone: cleanPhone,
        e164Phone: e164Phone,
        purpose: purpose
      })
    }, 45000);
  } catch (netErr) {
    if (netErr && netErr.name === "AbortError") {
      throw new Error("سێرڤەری SMS کاتی زۆری پێچوو؛ تکایە دووبارە کلیک بکەرەوە چونکە ئێستا سێرڤەرەکە ئامادەیە.");
    }
    throw new Error("پەیوەندی بە سێرڤەری SMS سەرکەوتوو نەبوو؛ تکایە دڵنیابە لە ئینتەرنێت یان دوای چەند چرکەیەک هەوڵبدەرەوە.");
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.success === false) {
    throw new Error(data.message || data.error || "ناردنی کۆدی SMS سەرکەوتوو نەبوو");
  }
  return data;
}

async function verifyServerOtp(phone, code, purpose = "register") {
  const cleanPhone = String(phone || "").replace(/[^0-9]/g, "");
  const e164Phone = toE164IraqPhone(cleanPhone);

  let response;
  try {
    response = await fetchWithTimeout(`${OTP_SERVER_URL}/api/verify-otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        phone: cleanPhone,
        e164Phone: e164Phone,
        code: String(code || "").trim(),
        purpose: purpose
      })
    }, 30000);
  } catch (netErr) {
    throw new Error("پەیوەندی بە سێرڤەری پشکنین سەرکەوتوو نەبوو؛ تکایە دووبارە هەوڵبدەرەوە.");
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.success === false) {
    throw new Error(data.message || data.error || "کۆدی دڵنیایی هەڵەیە یان کاتی بەسەرچووە");
  }
  return data;
}

// ناردنی داواکاریی کڕینی دڵ بە باڵانس بۆ سێرڤەری Render تا لەگەڵ SMS Forwarder و ID بەکارهێنەر بەراورد بکرێت
async function sendBalancePurchaseToServer(payload = {}) {
  const cleanSender = String(payload.senderPhone || "").replace(/[^0-9]/g, "");
  const cleanReceiver = String(payload.receiverPhone || BALANCE_RECEIVER_PHONE || "").replace(/[^0-9]/g, "");

  const bodyData = {
    reqId: payload.reqId || "",
    userId: payload.userId || "",
    userName: payload.userName || "",
    accountPhone: String(payload.accountPhone || "").replace(/[^0-9]/g, ""),
    senderPhone: cleanSender,
    senderE164: cleanSender ? toE164IraqPhone(cleanSender) : "",
    receiverPhone: cleanReceiver,
    receiverE164: cleanReceiver ? toE164IraqPhone(cleanReceiver) : "",
    hearts: Number(payload.hearts || 0),
    amount: Number(payload.amount || 0),
    paymentMethod: payload.paymentMethod || "باڵانس / مۆبایل",
    timestamp: payload.timestamp || Date.now()
  };

  try {
    const response = await fetchWithTimeout(`${OTP_SERVER_URL}/api/heart-balance-request`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(bodyData)
    }, 25000);

    const data = await response.json().catch(() => ({}));
    return {
      ok: response.ok && data.success !== false,
      data
    };
  } catch (err) {
    console.warn("ئاگاداری: ناردنی داواکاری باڵانس بۆ Render سەرکەوتوو نەبوو:", err);
    return { ok: false, error: err };
  }
}

// دیاریکردنی ڕەگەزی ئەڤەتار: گورگ، شێر و پڵینگ بۆ نێر؛ ئەوانی تر بۆ مێ
function detectAvatarGender(avatarValue = "", el = null) {
  const explicitGender = el?.dataset?.gender || el?.getAttribute("data-gender");
  if (explicitGender === "male" || explicitGender === "female") {
    return explicitGender;
  }

  const combinedText = [
    avatarValue,
    el?.textContent || "",
    el?.querySelector("img")?.alt || "",
    el?.querySelector("img")?.getAttribute("src") || "",
    el?.dataset?.avatar || "",
    el?.getAttribute("data-avatar") || ""
  ]
    .join(" ")
    .toLowerCase();

  const maleKeywords = ["wolf", "lion", "tiger", "avatar1", "avatar2", "avatar3", "گورگ", "شێر", "پڵینگ"];
  const isMale = maleKeywords.some((key) => combinedText.includes(key));
  return isMale ? "male" : "female";
}

// هەڵبژاردنی گشتیی ئەڤەتار و ڕێکخستنی لەگەڵ #avatarPickerGrid و #headerAvatarBadge
function initPublicAvatarPicker({
  optionSelector = ".avatar-option",
  previewSelector = "#headerAvatarBadge, #currentAvatarPreview",
  onAvatarSelected = null
} = {}) {
  const attachListeners = () => {
    const options = document.querySelectorAll(optionSelector);
    if (!options.length) return;

    options.forEach((el, index) => {
      if (el.dataset.avatarPickerBound === "1") return;
      el.dataset.avatarPickerBound = "1";

      el.addEventListener("click", async () => {
        const imgEl = el.querySelector("img");
        const selectedAvatar =
          el.dataset.avatar ||
          el.getAttribute("data-avatar") ||
          imgEl?.getAttribute("src") ||
          "";

        const gender = detectAvatarGender(selectedAvatar, el);

        if (!selectedAvatar) return;

        options.forEach((item) => item.classList.remove("active", "selected"));
        el.classList.add("active", "selected");

        const previewEl = document.querySelector(previewSelector);
        if (previewEl) {
          const previewImg = previewEl.tagName === "IMG" ? previewEl : previewEl.querySelector("img");
          if (previewImg) {
            previewImg.style.display = "";
            previewImg.src = selectedAvatar;
          } else if (previewEl.tagName !== "IMG") {
            previewEl.style.backgroundImage = `url("${selectedAvatar}")`;
          }
        }

        localStorage.setItem("selected_avatar", selectedAvatar);
        localStorage.setItem("selected_avatar_gender", gender);

        if (typeof window.selectProfileAvatar === "function") {
          const matchedAvatar = Array.isArray(window.AVATAR_LIST)
            ? window.AVATAR_LIST.find((a) => a.src === selectedAvatar || a.id === selectedAvatar)
            : null;
          if (matchedAvatar) {
            window.selectedAvatarId = matchedAvatar.id;
          }
        }

        if (typeof onAvatarSelected === "function") {
          try {
            await onAvatarSelected(selectedAvatar, el, gender);
          } catch (err) {
            console.error("هەڵە لە خەزنکردنی ئەڤەتار:", err);
          }
        }
      });
    });
  };

  attachListeners();

  const pickerContainer = document.getElementById("avatarPickerGrid") || document.body;
  if (pickerContainer && typeof MutationObserver !== "undefined") {
    const observer = new MutationObserver(() => {
      attachListeners();
    });
    observer.observe(pickerContainer, { childList: true, subtree: true });
  }
}

document.addEventListener("DOMContentLoaded", () => {
  initPublicAvatarPicker({
    optionSelector: ".avatar-option",
    previewSelector: "#headerAvatarBadge, #currentAvatarPreview"
  });
  wakeUpOtpServer();
});
