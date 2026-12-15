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

async function requestServerOtp(phone, purpose = "register") {
  const cleanPhone = String(phone || "").replace(/[^0-9]/g, "");
  const e164Phone = toE164IraqPhone(cleanPhone);

  let response;
  try {
    response = await fetch(`${OTP_SERVER_URL}/api/send-otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        phone: cleanPhone,
        e164Phone: e164Phone,
        purpose: purpose
      })
    });
  } catch (netErr) {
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
    response = await fetch(`${OTP_SERVER_URL}/api/verify-otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        phone: cleanPhone,
        e164Phone: e164Phone,
        code: String(code || "").trim(),
        purpose: purpose
      })
    });
  } catch (netErr) {
    throw new Error("پەیوەندی بە سێرڤەری پشکنین سەرکەوتوو نەبوو؛ تکایە دووبارە هەوڵبدەرەوە.");
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.success === false) {
    throw new Error(data.message || data.error || "کۆدی دڵنیایی هەڵەیە یان کاتی بەسەرچووە");
  }
  return data;
}
