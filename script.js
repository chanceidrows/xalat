(() => {
  const CFG = window.APP_CONFIG || window.XALAT_CONFIG || {};
  const U = String(window.PUSH_SERVER_URL || CFG.serverUrl || "https://push-server-6jbz.onrender.com").replace(/\/+$/, "");
  const S = String(window.SMS_WEBHOOK_SECRET || CFG.smsWebhookSecret || "XALAT_SMS_WEBHOOK_SECRET");
  const H = String(CFG.webhookSecretHeader || "x-webhook-secret");
  const PRIMARY_CHANNEL = (CFG.otp && CFG.otp.primaryChannel) || "whatsapp";
  const DEFAULT_PAYMENT_METHOD = (CFG.balanceHearts && CFG.balanceHearts.paymentMethod) || "باڵانس / مۆبایل";
  const DEFAULT_RECEIVER_PHONE = String(CFG.BALANCE_RECEIVER_PHONE || "");

  const D = (v) => String(v || "").replace(/[^0-9]/g, "");

  function N(p) {
    const d = D(p);
    if (!d) return "";
    if (d.startsWith("9647") && d.length === 13) return d.slice(-10);
    if (d.startsWith("07") && d.length === 11) return d.slice(-10);
    if (d.startsWith("7") && d.length === 10) return d;
    return d.length >= 10 ? d.slice(-10) : d;
  }

  const E = (p) => {
    const n = N(p);
    return n.length === 10 && n.startsWith("7") ? `+964${n}` : "";
  };

  async function P(path, body, timeoutMs = 25000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const r = await fetch(`${U}${path}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          [H]: S
        },
        body: JSON.stringify(body || {}),
        signal: controller.signal
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || j.success === false) {
        const e = new Error(j.message || `Request failed (${r.status})`);
        e.data = j;
        e.status = r.status;
        throw e;
      }
      return j;
    } catch (err) {
      if (err.name === "AbortError") {
        throw new Error("پەیوەندی بە سێرڤەرەوە درێژەی کێشا، تکایە دووبارە هەوڵبدەوە.");
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  function ensureValidPhone(p) {
    const n = N(p);
    if (!n || n.length !== 10 || !n.startsWith("7")) {
      throw new Error("تکایە ژمارەی مۆبایلێکی دروست بنووسە (١١ ژمارە و بە 07 دەست پێ بکات).");
    }
    return n;
  }

  window.XalatClient = {
    PUSH_SERVER_URL: U,
    normalizeIraqPhone: N,
    toE164Iraq: E,
    sendOtp: (p, purpose = "register") => {
      const n = ensureValidPhone(p);
      return P("/api/send-otp", {
        phone: `0${n}`,
        e164Phone: E(n),
        purpose,
        channel: PRIMARY_CHANNEL
      });
    },
    verifyOtp: (p, code, purpose = "register") => {
      const n = ensureValidPhone(p);
      const cleanCode = String(code || "").replace(/[^0-9]/g, "").trim();
      if (!cleanCode || cleanCode.length < 4) {
        return Promise.reject(new Error("تکایە کۆدی دڵنیایی بە دروستی بنووسە."));
      }
      return P("/api/verify-otp", {
        phone: `0${n}`,
        e164Phone: E(n),
        code: cleanCode,
        purpose
      });
    },
    submitHeartBalanceRequest: ({
      reqId,
      userId,
      userName = "",
      accountPhone = "",
      senderPhone = "",
      receiverPhone = "",
      hearts,
      amount,
      paymentMethod = DEFAULT_PAYMENT_METHOD
    }) =>
      P("/api/heart-balance-request", {
        reqId: reqId || `req_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        userId: String(userId || ""),
        userName: String(userName || ""),
        accountPhone: N(accountPhone),
        senderPhone: N(senderPhone),
        receiverPhone: N(receiverPhone || DEFAULT_RECEIVER_PHONE),
        hearts: Number(hearts) || 0,
        amount: Number(amount) || 0,
        paymentMethod,
        timestamp: Date.now()
      })
  };
})();
