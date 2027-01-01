const crypto = require('crypto');

// Fail-secure secret resolution: in production (Cloud Run), set HMAC_SECRET and DOWNLOAD_SECRET
// via Cloud Run environment variables. On ephemeral local runs, derive process-scoped CSPRNG secrets.
const HMAC_SECRET = process.env.HMAC_SECRET || crypto.randomBytes(32).toString('hex');
const DOWNLOAD_SECRET = process.env.DOWNLOAD_SECRET || crypto.randomBytes(32).toString('hex');

if (process.env.K_SERVICE && (!process.env.HMAC_SECRET || !process.env.DOWNLOAD_SECRET)) {
  console.warn('[SECURITY] HMAC_SECRET / DOWNLOAD_SECRET not explicitly set; using ephemeral instance keys. Set persistent env vars for multi-instance consistency.');
}

/**
 * Canonicalizes an email address to defeat dot/plus alias tricks (e.g. a.b+1@gmail.com -> ab@gmail.com).
 */
function canonicalizeEmail(raw) {
  const cleaned = String(raw || '').trim().toLowerCase();
  const match = cleaned.match(/^([^@\s]+)@([^@\s]+\.[^@\s]+)$/);
  if (!match) return null;
  let [, local, domain] = match;
  if (domain === 'googlemail.com') domain = 'gmail.com';
  if (domain === 'gmail.com') {
    local = local.split('+')[0].replace(/\./g, '');
  } else {
    local = local.split('+')[0];
  }
  if (!local) return null;
  return `${local}@${domain}`;
}

/**
 * Normalizes an Indian (or E.164) phone number strictly to digits (+91XXXXXXXXXX when 10 digits).
 */
function normalizePhone(raw) {
  const digits = String(raw || '').replace(/[^\d+]/g, '');
  const onlyDigits = digits.replace(/\D/g, '');
  if (/^[6-9]\d{9}$/.test(onlyDigits)) return `+91${onlyDigits}`;
  if (/^91[6-9]\d{9}$/.test(onlyDigits)) return `+${onlyDigits}`;
  if (/^0[6-9]\d{9}$/.test(onlyDigits)) return `+91${onlyDigits.slice(1)}`;
  return null;
}

/**
 * Validates a 12-digit Indian UPI UTR / RRN reference number.
 */
function validateUtr(raw) {
  const cleaned = String(raw || '').trim().replace(/\s+/g, '');
  return /^\d{12}$/.test(cleaned) ? cleaned : null;
}

/**
 * Server-side keyed HMAC-SHA256 blind index for PII deduplication.
 * Prevents exposing raw emails/phones or reversing hashes from a leaked DB snapshot.
 */
function blindHash(namespace, value) {
  return crypto
    .createHmac('sha256', HMAC_SECRET)
    .update(`${namespace}:${String(value)}`)
    .digest('hex');
}

function maskEmail(email) {
  const parts = String(email || '').split('@');
  if (parts.length !== 2) return '***';
  const [l, d] = parts;
  return `${l.slice(0, 2)}***@${d}`;
}

function maskPhone(phone) {
  const s = String(phone || '');
  return s.length >= 6 ? `${s.slice(0, 3)}•••••${s.slice(-4)}` : '••••';
}

const DOWNLOAD_TOKEN_TTL_SECONDS = 3 * 24 * 60 * 60; // 3 days (259,200 seconds)

/**
 * Mints a signed HMAC download token bound to (orderId, uid, expiry). Default TTL: 3 days.
 */
function signDownloadToken(orderId, uid, ttlSeconds = DOWNLOAD_TOKEN_TTL_SECONDS) {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const payload = `${orderId}.${uid}.${exp}`;
  const sig = crypto
    .createHmac('sha256', DOWNLOAD_SECRET)
    .update(payload)
    .digest('base64url');
  return `${exp}.${sig}`;
}

function verifyDownloadToken(orderId, uid, token) {
  if (!token || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [expStr, sig] = parts;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) return false;

  const expected = crypto
    .createHmac('sha256', DOWNLOAD_SECRET)
    .update(`${orderId}.${uid}.${exp}`)
    .digest('base64url');

  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Verifies an optional Razorpay webhook signature using timing-safe HMAC-SHA256.
 */
function verifyRazorpayWebhook(rawBodyBuffer, signatureHeader, secret) {
  if (!secret || !signatureHeader || !rawBodyBuffer) return false;
  const expected = crypto
    .createHmac('sha256', secret)
    .update(rawBodyBuffer)
    .digest('hex');
  const a = Buffer.from(String(signatureHeader));
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Verifies Razorpay Checkout handler signature: HMAC-SHA256(order_id|payment_id, key_secret).
 */
function verifyRazorpayPaymentSignature(razorpayOrderId, razorpayPaymentId, signatureHeader, keySecret) {
  if (!razorpayOrderId || !razorpayPaymentId || !signatureHeader || !keySecret) return false;
  const expected = crypto
    .createHmac('sha256', keySecret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');
  const a = Buffer.from(String(signatureHeader));
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

module.exports = {
  DOWNLOAD_TOKEN_TTL_SECONDS,
  canonicalizeEmail,
  normalizePhone,
  validateUtr,
  blindHash,
  maskEmail,
  maskPhone,
  signDownloadToken,
  verifyDownloadToken,
  verifyRazorpayWebhook,
  verifyRazorpayPaymentSignature
};
