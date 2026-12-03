const crypto = require("crypto");

const ACTIVE_EVENTS = new Set([
  "order_approved",
  "paid",
  "approved",
  "subscription_renewed"
]);

const REVOKED_EVENTS = new Set([
  "order_refunded",
  "refunded",
  "chargedback",
  "subscription_canceled",
  "subscription_late",
  "canceled"
]);

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a || ""), "utf8");
  const bufB = Buffer.from(String(b || ""), "utf8");
  if (bufA.length === 0 || bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function verifyKiwifyAuth(req, rawBody, secret) {
  if (!secret) return false;
  const headerToken =
    req.headers["x-webhook-token"] ||
    req.headers["x-kiwify-token"] ||
    "";
  const queryToken = (req.query && req.query.token) || "";
  const bodyToken = (req.body && (req.body.token || req.body.webhook_token)) || "";

  if (safeEqual(headerToken, secret) || safeEqual(queryToken, secret) || safeEqual(bodyToken, secret)) {
    return true;
  }

  // Suporte opcional à assinatura HMAC-SHA1 enviada pela Kiwify (?signature=... ou header x-kiwify-signature)
  const sig =
    req.headers["x-kiwify-signature"] ||
    (req.query && req.query.signature) ||
    "";
  if (sig && rawBody) {
    const hmac = crypto.createHmac("sha1", secret).update(rawBody).digest("hex");
    if (safeEqual(sig, hmac)) return true;
  }

  return false;
}

function isValidEmail(email) {
  return typeof email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 254;
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  const webhookToken = process.env.KIWIFY_WEBHOOK_TOKEN;
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!webhookToken || !supabaseUrl || !serviceRoleKey) {
    return res.status(500).json({ error: "Server configuration incomplete" });
  }

  const payload = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
  const rawBody = typeof req.body === "string" ? req.body : JSON.stringify(payload);

  if (!verifyKiwifyAuth(req, rawBody, webhookToken)) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const rawEmail =
    (payload.Customer && payload.Customer.email) ||
    (payload.customer && payload.customer.email) ||
    (payload.buyer && payload.buyer.email) ||
    payload.email ||
    "";
  const email = String(rawEmail).trim().toLowerCase();

  if (!isValidEmail(email)) {
    return res.status(400).json({ error: "Invalid customer email" });
  }

  const eventName = String(
    payload.webhook_event_type ||
    payload.order_status ||
    payload.status ||
    ""
  ).trim().toLowerCase();

  let status = null;
  if (ACTIVE_EVENTS.has(eventName)) {
    status = "active";
  } else if (REVOKED_EVENTS.has(eventName)) {
    status = eventName.includes("refund") || eventName === "chargedback" ? "refunded" : "canceled";
  } else {
    return res.status(200).json({ ok: true, ignored: true, event: eventName });
  }

  const orderId = String(payload.order_id || payload.id || "").slice(0, 120) || null;
  const subscriptionId = String(payload.subscription_id || "").slice(0, 120) || null;
  const expiresAt = payload.next_payment || payload.expires_at || null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const cleanBase = supabaseUrl.replace(/\/+$/, "");
    const resp = await fetch(`${cleanBase}/rest/v1/subscriptions?on_conflict=email`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
        Prefer: "resolution=merge-duplicates,return=minimal"
      },
      body: JSON.stringify({
        email,
        status,
        plan_name: "BrilhaCash Premium",
        kiwify_order_id: orderId,
        kiwify_subscription_id: subscriptionId,
        expires_at: expiresAt,
        updated_at: new Date().toISOString()
      }),
      signal: controller.signal
    });

    if (!resp.ok) {
      return res.status(502).json({ error: "Upstream database error" });
    }

    return res.status(200).json({ ok: true, status });
  } catch (err) {
    return res.status(504).json({ error: "Upstream timeout" });
  } finally {
    clearTimeout(timeout);
  }
};
