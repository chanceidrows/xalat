(() => {
  const U = window.PUSH_SERVER_URL || "https://push-server-6jbz.onrender.com";
  const S = window.SMS_WEBHOOK_SECRET || "XALAT_SMS_WEBHOOK_SECRET";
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
    return n ? `+964${n}` : "";
  };

  async function P(path, body) {
    const r = await fetch(`${U}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-webhook-secret": S
      },
      body: JSON.stringify(body || {})
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || j.success === false) {
      const e = new Error(j.message || `Request failed (${r.status})`);
      e.data = j;
      throw e;
    }
    return j;
  }

  window.XalatClient = {
    PUSH_SERVER_URL: U,
    normalizeIraqPhone: N,
    toE164Iraq: E,
    sendOtp: (p, purpose = "register") => {
      const n = N(p);
      return P("/api/send-otp", { phone: `0${n}`, e164Phone: E(n), purpose, channel: "whatsapp" });
    },
    verifyOtp: (p, code) => {
      const n = N(p);
      return P("/api/verify-otp", { phone: `0${n}`, e164Phone: E(n), code: String(code || "").trim() });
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
      paymentMethod = "باڵانس / مۆبایل"
    }) =>
      P("/api/heart-balance-request", {
        reqId: reqId || `req_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        userId,
        userName,
        accountPhone: N(accountPhone),
        senderPhone: N(senderPhone),
        receiverPhone: N(receiverPhone),
        hearts: +hearts || 0,
        amount: +amount || 0,
        paymentMethod,
        timestamp: Date.now()
      })
  };
})();
