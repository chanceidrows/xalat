// پەیوەندی بە سێرڤەری Render بۆ ناردن و پشکنینی کۆدی SMS
const OTP_SERVER_URL = (typeof APP_CONFIG !== "undefined" && APP_CONFIG.SERVER_URL)
  ? APP_CONFIG.SERVER_URL.replace(/\/+$/, "")
  : (typeof SERVER_URL !== "undefined" ? SERVER_URL.replace(/\/+$/, "") : "https://push-server-6jbz.onrender.com");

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

// بەخەبەرهێنانەوەی سێرڤەری Render لە پاشبنەما بۆ ئەوەی ناردنی SMS خێرا بێت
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
    console.log("ژمارەی ئەڤەتارە دۆزراوەکان:", options.length);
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

        console.log(`کلیک کرا لە ئەڤەتاری #${index + 1}:`, {
          selectedAvatar,
          gender,
          label: (el.textContent || "").trim()
        });

        if (!selectedAvatar) {
          console.warn("هیچ بەهایەک بۆ ئەم ئەڤەتارە نەدۆزرایەوە.");
          return;
        }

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

  // چاودێریکردنی دروستبوونی دووبارەی کارتەکان لەناو #avatarPickerGrid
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