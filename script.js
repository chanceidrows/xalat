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
// هەڵبژاردنی گشتیی ئەڤەتار بۆ هەر بەکارهێنەرێک بە ئارەزووی خۆی
function initPublicAvatarPicker({
  optionSelector = ".avatar-option", // کلاس یاخود سێلەکتەری هەر کارتێکی ئەڤەتار
  previewSelector = "#currentAvatarPreview", // وێنەی سەرەکی پرۆفایل (ئەگەر هەبێت)
  onAvatarSelected = null // فەنکشنی خەزنکردن لە Firebase یان state
} = {}) {
  const options = document.querySelectorAll(optionSelector);
  if (!options.length) return;

  options.forEach((el) => {
    el.addEventListener("click", async () => {
      const selectedAvatar =
        el.dataset.avatar ||
        el.getAttribute("data-avatar") ||
        el.querySelector("img")?.getAttribute("src") ||
        "";

      if (!selectedAvatar) return;

      // لابردنی نیشانەی چالاک لە هەمووان و دانانی لەسەر هەڵبژێردراوەکە
      options.forEach((item) => item.classList.remove("active", "selected"));
      el.classList.add("active", "selected");

      // نوێکردنەوەی وێنەی پیشاندانی پرۆفایل لە ڕووکاردا
      const previewEl = document.querySelector(previewSelector);
      if (previewEl) {
        if (previewEl.tagName === "IMG") {
          previewEl.src = selectedAvatar;
        } else {
          previewEl.style.backgroundImage = `url("${selectedAvatar}")`;
        }
      }

      // خەزنکردنی کاتی لە localStorage
      localStorage.setItem("selected_avatar", selectedAvatar);

      // بانگکردنی فەنکشنی خەزنکردن لە بنکەدراوە (Firebase) ئەگەر درابێت
      if (typeof onAvatarSelected === "function") {
        try {
          await onAvatarSelected(selectedAvatar, el);
        } catch (err) {
          console.error("هەڵە لە خەزنکردنی ئەڤەتار:", err);
        }
      }
    });
  });
}
// هەڵبژاردنی گشتیی ئەڤەتار بۆ هەر بەکارهێنەرێک بە ئارەزووی خۆی
function initPublicAvatarPicker({
  optionSelector = ".avatar-option",
  previewSelector = "#currentAvatarPreview",
  onAvatarSelected = null
} = {}) {
  const options = document.querySelectorAll(optionSelector);
  console.log("ژمارەی ئەڤەتارە دۆزراوەکان:", options.length);
  if (!options.length) return;

  options.forEach((el) => {
    el.addEventListener("click", async () => {
      const selectedAvatar =
        el.dataset.avatar ||
        el.getAttribute("data-avatar") ||
        el.querySelector("img")?.getAttribute("src") ||
        "";

      console.log("ئەڤەتاری هەڵبژێردراو:", selectedAvatar);
      if (!selectedAvatar) return;

      // لابردنی نیشانەی چالاک لە هەمووان و دانانی لەسەر هەڵبژێردراوەکە
      options.forEach((item) => item.classList.remove("active", "selected"));
      el.classList.add("active", "selected");

      // نوێکردنەوەی وێنەی پیشاندانی پرۆفایل لە ڕووکاردا
      const previewEl = document.querySelector(previewSelector);
      if (previewEl) {
        if (previewEl.tagName === "IMG") {
          previewEl.src = selectedAvatar;
        } else {
          previewEl.style.backgroundImage = `url("${selectedAvatar}")`;
        }
      }

      // خەزنکردنی کاتی لە localStorage
      localStorage.setItem("selected_avatar", selectedAvatar);

      // بانگکردنی فەنکشنی خەزنکردن لە بنکەدراوە (Firebase) ئەگەر درابێت
      if (typeof onAvatarSelected === "function") {
        try {
          await onAvatarSelected(selectedAvatar, el);
        } catch (err) {
          console.error("هەڵە لە خەزنکردنی ئەڤەتار:", err);
        }
      }
    });
  });
}

// بانگکردنی فەنکشنەکە کاتێک پەڕەکە تەواو دەبێت
document.addEventListener("DOMContentLoaded", () => {
  initPublicAvatarPicker({
    optionSelector: ".avatar-option",
    previewSelector: "#currentAvatarPreview"
  });
});

wakeUpOtpServer();
wakeUpOtpServer();