const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { monitorEventLoopDelay } = require('perf_hooks');
const express = require('express');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const { ZipArchive } = require('archiver');
const QRCode = require('qrcode');
const { initializeApp, getApps } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');

const { UPI_CONFIG, ADMIN_EMAILS, PACKS, getPackById, getPublicCatalog } = require('./lib/catalog');
const { WISHES_50, getPublicWishes } = require('./lib/wishes50');
const { FOLDED_CARDS } = require('./lib/foldedCards');
const { REELS_2027 } = require('./lib/reels');
const {
  buildCalendar2027HTML,
  buildTrackerHTML,
  buildGiftCouponsHTML,
  buildEmojiSheetSVG,
  buildWallpaperSVG
} = require('./lib/generators');
const {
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
} = require('./lib/security');

const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, 'public');
const PRIVATE_ASSETS = path.join(ROOT, 'private-assets');
const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';
const RAZORPAY_KEY_ID = (process.env.RAZORPAY_KEY_ID || '').trim();
const RAZORPAY_KEY_SECRET = (process.env.RAZORPAY_KEY_SECRET || '').trim();
const RAZORPAY_ENABLED = Boolean(RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET);

function razorpayAuthHeader() {
  return 'Basic ' + Buffer.from(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`).toString('base64');
}

// Load Firebase config (public Web SDK keys + named DB ID)
const fbConfigPath = path.join(ROOT, 'firebase-applet-config.json');
if (!fs.existsSync(fbConfigPath)) {
  console.error('Missing firebase-applet-config.json in project root.');
  process.exit(1);
}
const firebaseConfig = JSON.parse(fs.readFileSync(fbConfigPath, 'utf8'));

if (!getApps().length) {
  initializeApp({ projectId: firebaseConfig.projectId });
}
const adminAuth = getAuth();
const db = getFirestore(firebaseConfig.firestoreDatabaseId);

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

// Strict security headers (CSP tuned for Firebase Google Sign-In & Google Fonts)
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: [
          "'self'",
          'https://www.gstatic.com',
          'https://apis.google.com',
          'https://accounts.google.com',
          'https://checkout.razorpay.com'
        ],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        imgSrc: ["'self'", 'data:', 'blob:', 'https://*.googleusercontent.com', 'https://cdn.razorpay.com'],
        mediaSrc: ["'self'", 'blob:'],
        connectSrc: [
          "'self'",
          'https://identitytoolkit.googleapis.com',
          'https://securetoken.googleapis.com',
          'https://www.googleapis.com',
          'https://*.firebaseapp.com',
          'https://api.razorpay.com',
          'https://lumberjack.razorpay.com'
        ],
        frameSrc: [
          "'self'",
          `https://${firebaseConfig.authDomain}`,
          'https://accounts.google.com',
          'https://api.razorpay.com',
          'https://checkout.razorpay.com'
        ],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        frameAncestors: ["'self'"]
      }
    },
    crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
    crossOriginResourcePolicy: { policy: 'same-origin' }
  })
);

// Load-shedding & concurrency protection for single-instance Starter Tier container (--max=1)
const MAX_INFLIGHT_REQUESTS = 35;
const MAX_CONCURRENT_ZIPS = 2;
const MAX_EVENT_LOOP_LAG_MS = 350;
let inflightRequests = 0;
let activeZipStreams = 0;

const loopMonitor = monitorEventLoopDelay({ resolution: 20 });
loopMonitor.enable();
let currentLoopLagMs = 0;
setInterval(() => {
  currentLoopLagMs = Math.round(loopMonitor.mean / 1e6);
  loopMonitor.reset();
}, 1000).unref();

// Health check (always exempt from rate limits & load shedding so Cloud Run probes stay green)
app.get('/healthz', (_req, res) => {
  res.json({
    ok: true,
    service: 'utsav-2027-storefront',
    inflight: inflightRequests,
    activeZips: activeZipStreams,
    eventLoopLagMs: currentLoopLagMs
  });
});

// Reject common vulnerability-scanner & bot probe paths immediately with zero disk/DB work
const BOT_PROBE_RE = /^\/(?:\.env|\.git|\.well-known\/security|wp-admin|wp-login|wp-content|xmlrpc\.php|phpmyadmin|pma|cgi-bin|admin\.php|config\.php)|(?:\.php|\.asp|\.aspx|\.jsp|\.cgi)$/i;
app.use((req, res, next) => {
  if (BOT_PROBE_RE.test(req.path)) {
    return res.status(404).type('text/plain').send('Not found');
  }
  return next();
});

// Global concurrency & event-loop lag shedding middleware (protects against crash under traffic spikes)
app.use((req, res, next) => {
  if (req.path === '/healthz') return next();
  if (inflightRequests >= MAX_INFLIGHT_REQUESTS || currentLoopLagMs > MAX_EVENT_LOOP_LAG_MS) {
    res.setHeader('Retry-After', '3');
    return res.status(503).json({
      error: 'Storefront is handling peak traffic right now. Please retry in a few seconds.'
    });
  }
  inflightRequests += 1;
  let decremented = false;
  const done = () => {
    if (!decremented) {
      decremented = true;
      inflightRequests = Math.max(0, inflightRequests - 1);
    }
  };
  res.on('finish', done);
  res.on('close', done);
  return next();
});

// Multi-tier rate limiters (anti-DDoS, anti-bot-flood, anti-scraping, anti-claim-spam)
const globalPageLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.path === '/healthz',
  message: { error: 'Too many requests from your network. Please wait a minute.' }
});
const mediaLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 45,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many video preview requests. Please wait a moment.' }
});
const apiBurstLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Slow down slightly — too many API requests in 1 minute.' }
});
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 150,
  standardHeaders: true,
  legacyHeaders: false
});
const orderLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 15,
  message: { error: 'Too many order attempts. Please wait a bit before trying again.' }
});
const utrLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 12,
  message: { error: 'Too many UTR submissions. Please wait before retrying.' }
});
const claimLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 8,
  message: { error: 'Too many free sticker claim attempts from this network.' }
});
const downloadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: { error: 'Download limit reached temporarily. Try again in a few minutes.' }
});

app.use(globalPageLimiter);
app.use('/assets/reels', mediaLimiter);
app.use('/api', apiBurstLimiter, apiLimiter);
app.use('/api', (_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  next();
});
app.set('etag', false);

// Raw body capture exclusively for optional Razorpay HMAC webhook
app.post(
  '/api/webhooks/razorpay',
  express.raw({ type: 'application/json', limit: '64kb' }),
  async (req, res) => {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET || '';
    if (!secret) {
      return res.status(503).json({ error: 'Razorpay webhook not configured yet.' });
    }
    const sig = req.get('x-razorpay-signature');
    if (!verifyRazorpayWebhook(req.body, sig, secret)) {
      return res.status(401).json({ error: 'Invalid webhook signature.' });
    }
    try {
      const event = JSON.parse(req.body.toString('utf8'));
      if (event.event === 'payment.captured') {
        const rawOrderId = String(event.payload?.payment?.entity?.notes?.orderId || '').trim().toUpperCase();
        const amountPaise = Number(event.payload?.payment?.entity?.amount || 0);
        if (/^U27-[A-F0-9]{8}$/.test(rawOrderId)) {
          const ref = db.collection('orders').doc(rawOrderId);
          const metaRef = db.collection('adminOrderMeta').doc(rawOrderId);
          await db.runTransaction(async (tx) => {
            const snap = await tx.get(ref);
            if (!snap.exists) return;
            const order = snap.data();
            if (order.status === 'paid') return;
            if (amountPaise >= Math.round(order.totalInr * 100)) {
              const paidUpdate = {
                status: 'paid',
                paymentMethod: 'razorpay_webhook',
                verifiedAt: FieldValue.serverTimestamp(),
                verifiedBy: 'razorpay_hmac',
                updatedAt: FieldValue.serverTimestamp()
              };
              tx.update(ref, paidUpdate);
              tx.update(metaRef, paidUpdate);
            }
          });
        }
      }
      return res.json({ ok: true });
    } catch (err) {
      console.error('Webhook error:', err.message);
      return res.status(400).json({ error: 'Malformed webhook payload.' });
    }
  }
);

app.use(express.json({ limit: '16kb' }));

// Auth middleware (verifies Firebase Google Sign-In ID token strictly on server)
async function requireAuth(req, res, next) {
  const header = req.get('authorization') || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return res.status(401).json({ error: 'Please sign in with Google first.' });
  }
  try {
    const decoded = await adminAuth.verifyIdToken(match[1]);
    if (!decoded.email || decoded.email_verified !== true) {
      return res.status(403).json({ error: 'A verified Google email address is required.' });
    }
    const normAdminSet = new Set(ADMIN_EMAILS.map((e) => canonicalizeEmail(e) || e.toLowerCase()));
    const normEmail = canonicalizeEmail(decoded.email) || decoded.email.toLowerCase();
    req.user = {
      uid: decoded.uid,
      email: decoded.email.toLowerCase(),
      name: String(decoded.name || '').slice(0, 80),
      isAdmin: normAdminSet.has(normEmail)
    };
    return next();
  } catch (err) {
    console.warn('[AUTH] verifyIdToken failed:', err?.code || 'unknown', err?.message || '');
    return res.status(401).json({ error: 'Invalid or expired sign-in session. Please sign in again.' });
  }
}

function requireAdmin(req, res, next) {
  if (!req.user || !req.user.isAdmin) {
    return res.status(403).json({ error: 'Admin access denied.' });
  }
  return next();
}

// Optional auth for Guest Checkout (attaches req.user when a valid Bearer token is present)
async function optionalAuth(req, _res, next) {
  const header = req.get('authorization') || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    req.user = null;
    return next();
  }
  try {
    const decoded = await adminAuth.verifyIdToken(match[1]);
    if (decoded.email && decoded.email_verified === true) {
      const normAdminSet = new Set(ADMIN_EMAILS.map((e) => canonicalizeEmail(e) || e.toLowerCase()));
      const normEmail = canonicalizeEmail(decoded.email) || decoded.email.toLowerCase();
      req.user = {
        uid: decoded.uid,
        email: decoded.email.toLowerCase(),
        name: String(decoded.name || '').slice(0, 80),
        isAdmin: normAdminSet.has(normEmail)
      };
    } else {
      req.user = null;
    }
  } catch {
    req.user = null;
  }
  return next();
}

// Authorizes either the verified Firebase Auth owner OR the CSPRNG guestOrderToken holder
function isOrderAuthorized(order, req) {
  if (req.user && order.ownerId === req.user.uid) return true;
  const guestToken = String(req.get('x-order-token') || req.body?.guestOrderToken || '').trim();
  if (guestToken && order.guestAccessHash) {
    const actual = Buffer.from(blindHash('guest_order', guestToken));
    const expected = Buffer.from(String(order.guestAccessHash));
    if (actual.length === expected.length && crypto.timingSafeEqual(actual, expected)) {
      return true;
    }
  }
  return false;
}

// Clean Razorpay compliance policy routes + dedicated Admin Console route
for (const page of ['privacy', 'terms', 'refunds', 'shipping', 'contact', 'admin']) {
  app.get(`/${page}`, (_req, res) => {
    res.setHeader('Cache-Control', 'no-cache, must-revalidate');
    res.sendFile(path.join(PUBLIC_DIR, `${page}.html`));
  });
}

// Public config & watermarked catalog (no private paths or secrets ever returned)
app.get('/api/public-config', (_req, res) => {
  res.json({
    firebase: {
      apiKey: firebaseConfig.apiKey,
      authDomain: firebaseConfig.authDomain,
      projectId: firebaseConfig.projectId,
      appId: firebaseConfig.appId,
      firestoreDatabaseId: firebaseConfig.firestoreDatabaseId
    },
    upi: {
      upiId: UPI_CONFIG.upiId,
      merchantName: UPI_CONFIG.merchantName,
      currency: UPI_CONFIG.currency
    },
    paymentMode: RAZORPAY_ENABLED ? 'razorpay' : 'upi_fallback',
    catalog: getPublicCatalog()
  });
});

function escHtml(str) {
  return String(str || '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function buildWishesGalleryHTML(buyerEmail) {
  const catMetaEn = {
    happy: 'Happy Wishes (10)',
    blessings: 'Heartfelt Blessings (10)',
    enjoyable: 'Enjoyable & Fun (10)',
    religious: 'Religious · Hindu Deities (10)',
    unique: 'Simple & Unique (10)'
  };
  const catMetaHi = {
    happy: 'खुशियाँ (10)',
    blessings: 'आशीर्वाद (10)',
    enjoyable: 'मस्ती और आनंद (10)',
    religious: 'धार्मिक · देवी-देवता (10)',
    unique: 'सरल व अनोखे (10)'
  };
  const cardsJson = JSON.stringify(
    WISHES_50.map((w) => ({
      id: w.id,
      category: w.category,
      title: w.title,
      eyebrow: w.eyebrow,
      wish: w.wish,
      file: `./${w.category}/${w.id}.jpg`,
      titleHi: w.titleHi,
      eyebrowHi: w.eyebrowHi,
      wishHi: w.wishHi,
      fileHi: `./hindi/${w.category}/${w.id}-hi.jpg`,
      fileBoth: `./both-en-hi/${w.category}/${w.id}-both.jpg`
    }))
  ).replace(/</g, '\\u003c');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>Utsav ’27 — 150 New Year 2027 Wishes &amp; Blessing Cards (EN, हिंदी &amp; Combined)</title>
<style>
  body{margin:0;background:#faf7f2;color:#191614;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','Noto Sans Devanagari',sans-serif;padding:32px 20px}
  .wrap{max-width:1160px;margin:0 auto}
  h1{font-family:Georgia,'Noto Serif Devanagari',serif;font-weight:400;font-size:36px;margin:0 0 6px}
  .sub{color:#6c645b;font-size:14px;margin:0 0 18px}
  .bar{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;margin-bottom:22px}
  .tabs,.lang{display:flex;flex-wrap:wrap;gap:8px}
  .tab,.lbtn{padding:8px 14px;border-radius:999px;border:1px solid rgba(25,22,20,.2);background:#fff;cursor:pointer;font-size:13px;font-weight:600}
  .tab.active{background:#191614;color:#faf7f2;border-color:#191614}
  .lbtn.active{background:#c44527;color:#fff;border-color:#c44527}
  .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:18px}
  .card{background:#fff;border:1px solid rgba(25,22,20,.1);border-radius:12px;overflow:hidden;display:flex;flex-direction:column}
  .flip-scene{perspective:1000px;width:100%;aspect-ratio:1/1;position:relative;cursor:pointer}
  .flip-inner{width:100%;height:100%;position:relative;transform-style:preserve-3d;transition:transform .55s cubic-bezier(.22,.61,.36,1)}
  .flip-scene.flipped .flip-inner{transform:rotateY(180deg)}
  .flip-face{position:absolute;inset:0;backface-visibility:hidden}
  .flip-back{transform:rotateY(180deg)}
  .flip-face img{width:100%;height:100%;object-fit:cover;display:block}
  .card img.single{width:100%;aspect-ratio:1/1;object-fit:cover;display:block}
  .body{padding:14px;flex:1;display:flex;flex-direction:column}
  .cat{font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#c44527;margin-bottom:4px}
  .t{font-family:Georgia,'Noto Serif Devanagari',serif;font-size:20px;margin:0 0 6px}
  .w{font-size:13px;line-height:1.45;color:#433e38;margin:0 0 12px;flex:1}
  .actions{display:flex;gap:6px;flex-wrap:wrap}
  .btn{flex:1;text-align:center;padding:7px 9px;border-radius:6px;border:1px solid rgba(25,22,20,.2);background:#faf7f2;color:#191614;font-size:12px;font-weight:600;text-decoration:none;cursor:pointer;white-space:nowrap}
  .btn:hover{background:#191614;color:#fff}
</style>
</head>
<body>
<div class="wrap">
  <h1>150 New Year 2027 Wishes &amp; Blessing Cards</h1>
  <p class="sub">Clean HD edition (50 English + 50 हिंदी + 50 Combined EN &amp; हिंदी on the same page, with Hindu deity religious backgrounds) licensed to <strong>${escHtml(buyerEmail)}</strong>. Click any card image to <strong>Flip EN ⇄ हिंदी</strong>!</p>
  <div class="bar">
    <div class="tabs" id="tabs">
      <button class="tab active" data-cat="all">All 50</button>
      ${Object.entries(catMetaEn).map(([k, v]) => `<button class="tab" data-cat="${k}">${v}</button>`).join('')}
    </div>
    <div class="lang">
      <button class="lbtn" data-lang="en">English</button>
      <button class="lbtn" data-lang="hi">हिंदी</button>
      <button class="lbtn active" data-lang="both">Both (EN + हिंदी)</button>
    </div>
  </div>
  <div class="grid" id="grid"></div>
</div>
<script>
  const CARDS = ${cardsJson};
  const LABELS_EN = ${JSON.stringify(catMetaEn)};
  const LABELS_HI = ${JSON.stringify(catMetaHi)};
  let curCat = 'all', curLang = 'both';
  function render(){
    const LABELS = curLang === 'hi' ? LABELS_HI : LABELS_EN;
    const list = curCat==='all' ? CARDS : CARDS.filter(c=>c.category===curCat);
    document.getElementById('grid').innerHTML = list.map(c => {
      const t = curLang === 'hi' ? c.titleHi : curLang === 'both' ? (c.title + ' / ' + c.titleHi) : c.title;
      const w = curLang === 'hi' ? c.wishHi : curLang === 'both' ? (c.wish + ' — ' + c.wishHi) : c.wish;
      const f = curLang === 'hi' ? c.fileHi : curLang === 'both' ? c.fileBoth : c.file;
      const media = curLang === 'both'
        ? '<img class="single" src="'+f+'" alt="'+t.replace(/"/g,'&quot;')+'"/>'
        : '<div class="flip-scene '+(curLang==='hi'?'flipped':'')+'" data-flip="'+c.id+'"><div class="flip-inner"><div class="flip-face"><img src="'+c.file+'" alt="'+c.title.replace(/"/g,'&quot;')+'"/></div><div class="flip-face flip-back"><img src="'+c.fileHi+'" alt="'+c.titleHi.replace(/"/g,'&quot;')+'"/></div></div></div>';
      const copyTxt = curLang === 'hi' ? c.wishHi : curLang === 'both' ? (c.wish + '\\n\\n' + c.wishHi) : c.wish;
      return '<article class="card">' + media +
        '<div class="body"><div class="cat">'+(LABELS[c.category]||c.category)+'</div>' +
        '<h2 class="t">'+t+'</h2><p class="w">'+w+'</p>' +
        '<div class="actions"><button class="btn" data-copy="'+c.id+'">Copy</button>' +
        (curLang !== 'both' ? '<button class="btn" data-flipbtn="'+c.id+'">⇄ Flip</button>' : '') +
        '<a class="btn" href="'+f+'" download="'+c.id+(curLang==='hi'?'-hi':curLang==='both'?'-both':'')+'.jpg">Save HD</a></div></div></article>';
    }).join('');
    document.querySelectorAll('[data-copy]').forEach(b=>b.onclick=()=>{
      const found=CARDS.find(x=>x.id===b.dataset.copy);
      const txt=found ? (curLang==='hi'?found.wishHi:curLang==='both'?(found.wish+'\\n\\n'+found.wishHi):found.wish) : '';
      if(txt && navigator.clipboard){ navigator.clipboard.writeText(txt); b.textContent='Copied!'; setTimeout(()=>b.textContent='Copy',1200); }
    });
    document.querySelectorAll('[data-flip],[data-flipbtn]').forEach(el=>el.onclick=()=>{
      const id = el.dataset.flip || el.dataset.flipbtn;
      const sc = document.querySelector('[data-flip="'+id+'"]');
      if(sc) sc.classList.toggle('flipped');
    });
  }
  document.querySelectorAll('.tab').forEach(t=>t.onclick=()=>{
    document.querySelectorAll('.tab').forEach(x=>x.classList.remove('active'));
    t.classList.add('active'); curCat=t.dataset.cat; render();
  });
  document.querySelectorAll('.lbtn').forEach(b=>b.onclick=()=>{
    document.querySelectorAll('.lbtn').forEach(x=>x.classList.remove('active'));
    b.classList.add('active'); curLang=b.dataset.lang; render();
  });
  render();
</script>
</body>
</html>`;
}

// Public watermarked 150 Wishes & Blessing Cards catalog (50 EN + 50 HI + 50 Combined EN+HI; zero master paths exposed)
app.get('/api/wishes-catalog', (_req, res) => {
  res.json({
    count: WISHES_50.length,
    totalCards: WISHES_50.length * 3,
    languages: ['en', 'hi', 'both'],
    categories: ['happy', 'blessings', 'enjoyable', 'religious', 'unique'],
    wishes: getPublicWishes()
  });
});

// Public watermarked 10 Open-Booklet Folded Greeting Card Spreads (1440x900 landscape, EN + Hindi)
app.get('/api/folded-cards', (_req, res) => {
  res.json({
    count: FOLDED_CARDS.length,
    cards: FOLDED_CARDS
  });
});

// Public watermarked 4 Vertical 9:16 New Year 2027 Reels (clean MP4 masters stay in private-assets/reels/)
app.get('/api/reels', (_req, res) => {
  res.json({
    count: REELS_2027.length,
    reels: REELS_2027
  });
});

// Current authenticated user status (isAdmin + adminFreeAccess + free sticker claim status)
app.get('/api/me', requireAuth, async (req, res) => {
  try {
    const uidLock = await db.collection('stickerLocks').doc(blindHash('uid', req.user.uid)).get();
    const claimSnap = await db
      .collection('stickerClaims')
      .where('ownerId', '==', req.user.uid)
      .limit(1)
      .get();

    let freeSticker = { claimed: uidLock.exists };
    if (!claimSnap.empty) {
      const claimDoc = claimSnap.docs[0];
      const token = signDownloadToken(`sticker:${claimDoc.id}`, req.user.uid, DOWNLOAD_TOKEN_TTL_SECONDS);
      freeSticker = {
        claimed: true,
        claimId: claimDoc.id,
        downloadUrl: `/api/free-sticker/download?token=${encodeURIComponent(token)}&claimId=${encodeURIComponent(claimDoc.id)}`
      };
    } else if (req.user.isAdmin) {
      const adminStkToken = signDownloadToken('sticker:ADMIN', req.user.uid, DOWNLOAD_TOKEN_TTL_SECONDS);
      freeSticker = {
        claimed: true,
        claimId: 'ADMIN',
        downloadUrl: `/api/free-sticker/download?token=${encodeURIComponent(adminStkToken)}&claimId=ADMIN&uid=${encodeURIComponent(req.user.uid)}`
      };
    }

    // Per-user deterministic referral code (anti-abuse: only rewards when a distinct person claims/buys)
    const refCode = 'REF-' + blindHash('ref', req.user.uid).slice(0, 6).toUpperCase();
    const refDoc = await db.collection('referrals').doc(refCode).get();
    if (!refDoc.exists) {
      await db.collection('referrals').doc(refCode).set({
        code: refCode,
        ownerId: req.user.uid,
        ownerEmailHash: blindHash('email', canonicalizeEmail(req.user.email) || req.user.email),
        count: 0,
        createdAt: FieldValue.serverTimestamp()
      });
    }
    const refData = refDoc.exists ? refDoc.data() : { count: 0 };
    const refUnlocked = req.user.isAdmin || Number(refData.count || 0) >= 1;
    const bonusToken = refUnlocked
      ? signDownloadToken(req.user.isAdmin && Number(refData.count || 0) < 1 ? 'ref:ADMIN' : `ref:${refCode}`, req.user.uid, DOWNLOAD_TOKEN_TTL_SECONDS)
      : null;
    const bonusDownloadUrl = refUnlocked
      ? (req.user.isAdmin && Number(refData.count || 0) < 1
          ? `/api/referral/download?token=${encodeURIComponent(bonusToken)}&code=ADMIN&uid=${encodeURIComponent(req.user.uid)}`
          : `/api/referral/download?token=${encodeURIComponent(bonusToken)}&code=${encodeURIComponent(refCode)}`)
      : null;

    const adminAllToken = req.user.isAdmin
      ? signDownloadToken('admin:all', req.user.uid, DOWNLOAD_TOKEN_TTL_SECONDS)
      : null;

    res.json({
      uid: req.user.uid,
      email: req.user.email,
      name: req.user.name,
      isAdmin: req.user.isAdmin,
      adminFreeAccess: req.user.isAdmin,
      adminDownloadAllUrl: adminAllToken
        ? `/api/admin/download-all?token=${encodeURIComponent(adminAllToken)}&uid=${encodeURIComponent(req.user.uid)}`
        : null,
      freeSticker,
      referral: {
        code: refCode,
        shareUrl: `https://utsav27.cloud.run/?ref=${refCode}`,
        count: Number(refData.count || 0),
        bonusStickerUnlocked: refUnlocked,
        bonusDownloadUrl
      }
    });
  } catch (err) {
    console.error('/api/me error:', err.message);
    res.status(500).json({ error: 'Could not load account status.' });
  }
});

// Create Order — supports BOTH signed-in Google users AND frictionless Guest Checkout (email + phone)!
// Server strictly computes total INR from catalog — never trusts client prices.
app.post('/api/orders', optionalAuth, orderLimiter, async (req, res) => {
  try {
    const { packIds, giftFree, giftRecipient, guestEmail, guestPhone } = req.body || {};
    if (!Array.isArray(packIds) || packIds.length === 0 || packIds.length > 10) {
      return res.status(400).json({ error: 'Select between 1 and 10 valid packs.' });
    }

    const uniqueIds = [...new Set(packIds.map((id) => String(id)))];
    const resolvedPacks = uniqueIds.map(getPackById);
    if (resolvedPacks.some((p) => !p)) {
      return res.status(400).json({ error: 'One or more selected packs are invalid.' });
    }

    let ownerId = '';
    let buyerEmail = '';
    let buyerName = '';
    let buyerPhone = '';
    let guestOrderToken = null;
    let guestAccessHash = '';

    if (req.user) {
      ownerId = req.user.uid;
      buyerEmail = req.user.email;
      buyerName = req.user.name;
    } else {
      const canonGuest = canonicalizeEmail(guestEmail);
      const normPhone = normalizePhone(guestPhone);
      if (!canonGuest) {
        return res.status(400).json({ error: 'Enter a valid email address for your digital delivery.' });
      }
      if (!normPhone) {
        return res.status(400).json({ error: 'Enter a valid 10-digit Indian mobile number.' });
      }
      ownerId = 'guest:' + blindHash('guest_owner', `${canonGuest}:${Date.now()}:${crypto.randomBytes(6).toString('hex')}`).slice(0, 20);
      buyerEmail = canonGuest;
      buyerName = 'Guest Buyer';
      buyerPhone = normPhone;
      guestOrderToken = crypto.randomBytes(24).toString('hex');
      guestAccessHash = blindHash('guest_order', guestOrderToken);
    }

    const totalInr = resolvedPacks.reduce((sum, p) => sum + p.price, 0);
    const amountPaise = Math.round(totalInr * 100);
    const orderId = 'U27-' + crypto.randomBytes(4).toString('hex').toUpperCase();
    const canonEmail = canonicalizeEmail(buyerEmail);

    // Admins (bajpaiprep@gmail.com, srijancurrentjob@gmail.com) get instant FREE access to everything
    if (req.user && req.user.isAdmin) {
      const adminOrderDoc = {
        orderId,
        ownerId,
        isGuest: false,
        guestAccessHash: '',
        buyerEmailMasked: maskEmail(buyerEmail),
        buyerEmailHash: blindHash('email', canonEmail || buyerEmail),
        buyerName,
        packIds: resolvedPacks.map((p) => p.id),
        packTitles: resolvedPacks.map((p) => p.title),
        totalInr: 0,
        currency: 'INR',
        paymentMode: 'admin_free',
        razorpayOrderId: '',
        upiId: UPI_CONFIG.upiId,
        giftFree: Boolean(giftFree),
        giftRecipient: String(giftRecipient || '').trim().slice(0, 80),
        status: 'paid',
        verifiedBy: req.user.email,
        verifiedAt: FieldValue.serverTimestamp(),
        utrMasked: 'ADMIN-FREE',
        utrHash: '',
        phoneMasked: '',
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp()
      };
      const adminBatch = db.batch();
      adminBatch.set(db.collection('orders').doc(orderId), adminOrderDoc);
      adminBatch.set(db.collection('adminOrderMeta').doc(orderId), {
        orderId,
        ownerId,
        buyerEmail,
        totalInr: 0,
        packTitles: adminOrderDoc.packTitles,
        paymentMode: 'admin_free',
        razorpayOrderId: '',
        status: 'paid',
        utr: 'ADMIN-FREE',
        phone: '',
        verifiedBy: req.user.email,
        verifiedAt: FieldValue.serverTimestamp(),
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp()
      });
      await adminBatch.commit();

      const adminToken = signDownloadToken(orderId, ownerId, DOWNLOAD_TOKEN_TTL_SECONDS);
      return res.status(201).json({
        orderId,
        mode: 'admin_free',
        status: 'paid',
        totalInr: 0,
        packTitles: adminOrderDoc.packTitles,
        downloadUrl: `/api/download/${encodeURIComponent(orderId)}?token=${encodeURIComponent(adminToken)}`
      });
    }

    let razorpayOrder = null;
    if (RAZORPAY_ENABLED) {
      const rpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: razorpayAuthHeader(),
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          amount: amountPaise,
          currency: 'INR',
          receipt: orderId,
          notes: { orderId, ownerId }
        })
      });
      if (!rpRes.ok) {
        const errText = await rpRes.text().catch(() => '');
        console.error('Razorpay order creation failed:', rpRes.status, errText.slice(0, 200));
        return res.status(502).json({ error: 'Payment gateway could not create order. Please retry.' });
      }
      razorpayOrder = await rpRes.json();
    }

    const note = encodeURIComponent(`${orderId} Utsav27`);
    const upiIntentUrl = `upi://pay?pa=${encodeURIComponent(UPI_CONFIG.upiId)}&pn=${encodeURIComponent(UPI_CONFIG.merchantName)}&am=${totalInr.toFixed(2)}&cu=INR&tn=${note}`;
    const qrDataUrl = !RAZORPAY_ENABLED
      ? await QRCode.toDataURL(upiIntentUrl, {
          width: 280,
          margin: 1,
          color: { dark: '#191614', light: '#FFFFFF' }
        })
      : null;

    const orderDoc = {
      orderId,
      ownerId,
      isGuest: !req.user,
      guestAccessHash,
      buyerEmailMasked: maskEmail(buyerEmail),
      buyerEmailHash: blindHash('email', canonEmail || buyerEmail),
      buyerName,
      packIds: resolvedPacks.map((p) => p.id),
      packTitles: resolvedPacks.map((p) => p.title),
      totalInr,
      currency: 'INR',
      paymentMode: RAZORPAY_ENABLED ? 'razorpay' : 'upi_fallback',
      razorpayOrderId: razorpayOrder ? razorpayOrder.id : '',
      upiId: UPI_CONFIG.upiId,
      giftFree: Boolean(giftFree),
      giftRecipient: String(giftRecipient || '').trim().slice(0, 80),
      status: 'awaiting_payment', // awaiting_payment -> pending_verification -> paid | rejected
      utrMasked: '',
      utrHash: '',
      phoneMasked: buyerPhone ? maskPhone(buyerPhone) : '',
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp()
    };

    const batch = db.batch();
    batch.set(db.collection('orders').doc(orderId), orderDoc);
    // Private admin metadata stored separately so buyers cannot view raw admin fields
    batch.set(db.collection('adminOrderMeta').doc(orderId), {
      orderId,
      ownerId,
      buyerEmail,
      totalInr,
      packTitles: orderDoc.packTitles,
      paymentMode: orderDoc.paymentMode,
      razorpayOrderId: orderDoc.razorpayOrderId,
      status: 'awaiting_payment',
      utr: '',
      phone: buyerPhone,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp()
    });
    await batch.commit();

    if (RAZORPAY_ENABLED && razorpayOrder) {
      return res.status(201).json({
        orderId,
        mode: 'razorpay',
        guestOrderToken,
        totalInr,
        packTitles: orderDoc.packTitles,
        razorpay: {
          keyId: RAZORPAY_KEY_ID,
          razorpayOrderId: razorpayOrder.id,
          amountPaise,
          currency: 'INR',
          name: UPI_CONFIG.merchantName,
          description: orderDoc.packTitles.join(', ').slice(0, 200),
          prefill: { name: buyerName, email: buyerEmail, contact: buyerPhone }
        }
      });
    }

    return res.status(201).json({
      orderId,
      mode: 'upi_fallback',
      guestOrderToken,
      totalInr,
      upiId: UPI_CONFIG.upiId,
      upiIntentUrl,
      qrDataUrl,
      status: 'awaiting_payment',
      packTitles: orderDoc.packTitles
    });
  } catch (err) {
    console.error('POST /api/orders error:', err.message);
    res.status(500).json({ error: 'Unable to create order right now.' });
  }
});

// Guest order status check (strictly requires CSPRNG X-Order-Token matching guestAccessHash)
app.get('/api/orders/:orderId/guest-status', optionalAuth, async (req, res) => {
  const orderId = String(req.params.orderId || '').trim().toUpperCase();
  if (!/^U27-[A-F0-9]{8}$/.test(orderId)) return res.status(400).json({ error: 'Invalid order ID.' });
  const snap = await db.collection('orders').doc(orderId).get();
  if (!snap.exists) return res.status(404).json({ error: 'Order not found.' });
  const order = snap.data();
  if (!isOrderAuthorized(order, req)) {
    return res.status(403).json({ error: 'Unauthorized order access.' });
  }
  const canDownload = order.status === 'paid';
  const token = canDownload ? signDownloadToken(order.orderId, order.ownerId, DOWNLOAD_TOKEN_TTL_SECONDS) : null;
  return res.json({
    orderId: order.orderId,
    status: order.status,
    totalInr: order.totalInr,
    packTitles: order.packTitles,
    utrMasked: order.utrMasked || '',
    downloadUrl: canDownload
      ? `/api/download/${encodeURIComponent(order.orderId)}?token=${encodeURIComponent(token)}`
      : null
  });
});

// Instant Razorpay payment verification (HMAC-SHA256 + Razorpay Payments API double-check -> instant ZIP unlock!)
app.post('/api/orders/:orderId/verify-razorpay', optionalAuth, utrLimiter, async (req, res) => {
  if (!RAZORPAY_ENABLED) {
    return res.status(503).json({ error: 'Razorpay is not configured on this server yet.' });
  }
  const orderId = String(req.params.orderId || '').trim().toUpperCase();
  const rpOrderId = String(req.body?.razorpay_order_id || '').trim();
  const rpPaymentId = String(req.body?.razorpay_payment_id || '').trim();
  const rpSig = String(req.body?.razorpay_signature || '').trim();

  if (!/^U27-[A-F0-9]{8}$/.test(orderId) || !rpOrderId || !rpPaymentId || !rpSig) {
    return res.status(400).json({ error: 'Missing Razorpay payment confirmation fields.' });
  }

  // 1) Timing-safe cryptographic HMAC-SHA256 signature verification
  if (!verifyRazorpayPaymentSignature(rpOrderId, rpPaymentId, rpSig, RAZORPAY_KEY_SECRET)) {
    return res.status(401).json({ error: 'Payment signature verification failed.' });
  }

  try {
    const orderRef = db.collection('orders').doc(orderId);
    const metaRef = db.collection('adminOrderMeta').doc(orderId);
    const snap = await orderRef.get();
    if (!snap.exists) return res.status(404).json({ error: 'Order not found.' });
    const order = snap.data();

    if (!isOrderAuthorized(order, req)) {
      return res.status(403).json({ error: 'You do not own this order.' });
    }
    if (!order.razorpayOrderId || order.razorpayOrderId !== rpOrderId) {
      return res.status(400).json({ error: 'Payment does not match this order.' });
    }

    // 2) Server-to-server confirmation against Razorpay Payments API (defeats replay/partial payment)
    const payRes = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(rpPaymentId)}`, {
      headers: { Authorization: razorpayAuthHeader() }
    });
    if (!payRes.ok) {
      return res.status(502).json({ error: 'Could not confirm payment status with Razorpay.' });
    }
    const payment = await payRes.json();
    const expectedPaise = Math.round(order.totalInr * 100);
    if (
      payment.order_id !== rpOrderId ||
      payment.currency !== 'INR' ||
      Number(payment.amount) !== expectedPaise ||
      !['captured', 'authorized'].includes(payment.status)
    ) {
      return res.status(402).json({ error: 'Payment is not captured or amount does not match order.' });
    }

    await db.runTransaction(async (tx) => {
      const fresh = await tx.get(orderRef);
      if (!fresh.exists) return;
      if (fresh.data().status !== 'paid') {
        const paidUpdate = {
          status: 'paid',
          paymentMethod: 'razorpay_instant',
          razorpayPaymentId: rpPaymentId,
          verifiedAt: FieldValue.serverTimestamp(),
          verifiedBy: 'razorpay_hmac',
          updatedAt: FieldValue.serverTimestamp()
        };
        tx.update(orderRef, paidUpdate);
        tx.update(metaRef, paidUpdate);
      }
    });

    const token = signDownloadToken(orderId, order.ownerId, DOWNLOAD_TOKEN_TTL_SECONDS);
    return res.json({
      orderId,
      status: 'paid',
      downloadUrl: `/api/download/${encodeURIComponent(orderId)}?token=${encodeURIComponent(token)}`
    });
  } catch (err) {
    console.error('verify-razorpay error:', err.message);
    return res.status(500).json({ error: 'Payment verification error. Check My Downloads shortly.' });
  }
});

// Submit 12-digit UPI UTR for backend verification (atomic uniqueness check prevents replay!)
app.post('/api/orders/:orderId/utr', optionalAuth, utrLimiter, async (req, res) => {
  const orderId = String(req.params.orderId || '').trim().toUpperCase();
  if (!/^U27-[A-F0-9]{8}$/.test(orderId)) {
    return res.status(400).json({ error: 'Invalid order ID.' });
  }

  const utr = validateUtr(req.body?.utr);
  if (!utr) {
    return res.status(400).json({ error: 'Enter a valid 12-digit UPI UTR / Reference number from GPay, PhonePe, or Paytm.' });
  }

  const phone = normalizePhone(req.body?.phone);
  if (!phone) {
    return res.status(400).json({ error: 'Enter a valid 10-digit Indian mobile number for payment confirmation.' });
  }

  const utrHash = blindHash('utr', utr);
  const phoneHash = blindHash('phone', phone);
  const orderRef = db.collection('orders').doc(orderId);
  const adminMetaRef = db.collection('adminOrderMeta').doc(orderId);
  const utrLockRef = db.collection('utrLocks').doc(utrHash);

  try {
    await db.runTransaction(async (tx) => {
      const [orderSnap, utrLockSnap] = await Promise.all([
        tx.get(orderRef),
        tx.get(utrLockRef)
      ]);
      if (!orderSnap.exists) {
        const e = new Error('Order not found.');
        e.status = 404;
        throw e;
      }
      const order = orderSnap.data();
      if (!isOrderAuthorized(order, req)) {
        const e = new Error('You do not own this order.');
        e.status = 403;
        throw e;
      }
      if (order.status === 'paid') {
        const e = new Error('Order is already verified and unlocked.');
        e.status = 409;
        throw e;
      }
      if (utrLockSnap.exists && utrLockSnap.data().orderId !== orderId) {
        const e = new Error('This 12-digit UTR has already been submitted for another order.');
        e.status = 409;
        throw e;
      }

      tx.set(utrLockRef, {
        orderId,
        ownerId: order.ownerId,
        createdAt: FieldValue.serverTimestamp()
      });
      tx.update(orderRef, {
        status: 'pending_verification',
        utrMasked: `••••••••${utr.slice(-4)}`,
        utrHash,
        phoneMasked: maskPhone(phone),
        phoneHash,
        updatedAt: FieldValue.serverTimestamp()
      });
      tx.update(adminMetaRef, {
        status: 'pending_verification',
        utr,
        phone,
        updatedAt: FieldValue.serverTimestamp()
      });
    });

    res.json({
      orderId,
      status: 'pending_verification',
      message: 'UTR received! Admin approval can take up to 3 days. Once approved, all your packs, 50 wish cards, 2027 calendars, and stickers remain downloadable for at least 3 days.'
    });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message || 'Could not submit UTR.' });
  }
});

// List logged-in buyer's own orders (with short-lived signed download links ONLY when status === 'paid')
app.get('/api/orders/mine', requireAuth, async (req, res) => {
  try {
    const snap = await db
      .collection('orders')
      .where('ownerId', '==', req.user.uid)
      .limit(50)
      .get();

    const orders = snap.docs.map((doc) => {
      const d = doc.data();
      const canDownload = d.status === 'paid';
      const token = canDownload ? signDownloadToken(d.orderId, req.user.uid, DOWNLOAD_TOKEN_TTL_SECONDS) : null;
      return {
        orderId: d.orderId,
        packIds: d.packIds,
        packTitles: d.packTitles,
        totalInr: d.totalInr,
        status: d.status,
        utrMasked: d.utrMasked || '',
        giftFree: Boolean(d.giftFree),
        createdAt: d.createdAt?.toDate ? d.createdAt.toDate().toISOString() : null,
        downloadUrl: canDownload
          ? `/api/download/${encodeURIComponent(d.orderId)}?token=${encodeURIComponent(token)}`
          : null,
        rejectionNote: d.status === 'rejected' ? (d.rejectionNote || '') : ''
      };
    });

    orders.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    res.json({ orders });
  } catch (err) {
    console.error('GET /api/orders/mine error:', err.message);
    res.status(500).json({ error: 'Unable to fetch your orders.' });
  }
});

// Admin: list pending/verified orders (STRICTLY restricted to verified ADMIN_EMAILS)
app.get('/api/admin/orders', requireAuth, requireAdmin, async (_req, res) => {
  try {
    const snap = await db.collection('adminOrderMeta').limit(500).get();
    const orders = snap.docs.map((doc) => {
      const d = doc.data();
      return {
        orderId: d.orderId,
        buyerEmail: d.buyerEmail,
        phone: d.phone || '',
        utr: d.utr || '',
        totalInr: d.totalInr,
        packTitles: d.packTitles || [],
        status: d.status,
        verifiedBy: d.verifiedBy || '',
        rejectionNote: d.rejectionNote || '',
        createdAt: d.createdAt?.toDate ? d.createdAt.toDate().toISOString() : null
      };
    });
    orders.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    res.json({ orders });
  } catch (err) {
    console.error('GET /api/admin/orders error:', err.message);
    res.status(500).json({ error: 'Unable to load admin orders.' });
  }
});

// Admin: approve or reject UTR payment verification
app.post('/api/admin/orders/:orderId/decision', requireAuth, requireAdmin, async (req, res) => {
  const orderId = String(req.params.orderId || '').trim().toUpperCase();
  const decision = String(req.body?.decision || '');
  const note = String(req.body?.note || '').trim().slice(0, 200);
  if (!/^U27-[A-F0-9]{8}$/.test(orderId) || !['approve', 'reject'].includes(decision)) {
    return res.status(400).json({ error: 'Invalid orderId or decision.' });
  }

  const nextStatus = decision === 'approve' ? 'paid' : 'rejected';
  const orderRef = db.collection('orders').doc(orderId);
  const adminMetaRef = db.collection('adminOrderMeta').doc(orderId);

  try {
    await db.runTransaction(async (tx) => {
      const snap = await tx.get(orderRef);
      if (!snap.exists) {
        const e = new Error('Order not found.');
        e.status = 404;
        throw e;
      }
      const updatePayload = {
        status: nextStatus,
        verifiedBy: req.user.email,
        verifiedAt: FieldValue.serverTimestamp(),
        rejectionNote: decision === 'reject' ? note : '',
        updatedAt: FieldValue.serverTimestamp()
      };
      tx.update(orderRef, updatePayload);
      tx.update(adminMetaRef, updatePayload);
    });
    res.json({ orderId, status: nextStatus });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message || 'Could not update order.' });
  }
});

// Strict Free 1-Sticker-Per-Person Claim (validates logged-in email, typed email, phone, and device via HMAC blind indexes)
app.post('/api/free-sticker/claim', requireAuth, claimLimiter, async (req, res) => {
  const { email, phone, deviceId, shareChannel, sharedConfirmed, consentAccepted, refCode } = req.body || {};

  if (!sharedConfirmed) {
    return res.status(400).json({ error: 'Please share Utsav ’27 first and confirm before claiming.' });
  }
  if (!consentAccepted) {
    return res.status(400).json({ error: 'Please accept the privacy notice (DPDP Act 2023) to verify uniqueness.' });
  }

  const canonAuthEmail = canonicalizeEmail(req.user.email);
  const canonInputEmail = canonicalizeEmail(email);
  const normPhone = normalizePhone(phone);
  const cleanDevice = String(deviceId || '').trim();
  const cleanRef = /^REF-[A-F0-9]{6}$/.test(String(refCode || '').trim().toUpperCase())
    ? String(refCode).trim().toUpperCase()
    : '';

  if (!canonInputEmail) {
    return res.status(400).json({ error: 'Enter a valid email address.' });
  }
  if (!normPhone) {
    return res.status(400).json({ error: 'Enter a valid 10-digit Indian mobile number.' });
  }
  if (!/^[a-zA-Z0-9_-]{16,80}$/.test(cleanDevice)) {
    return res.status(400).json({ error: 'Browser verification token missing. Please reload the page.' });
  }

  const allowedChannels = new Set(['whatsapp', 'instagram', 'linkedin', 'copy']);
  const channel = allowedChannels.has(shareChannel) ? shareChannel : 'whatsapp';

  // Unified blind hashes defeat multiple emails/phones belonging to the same person
  const lockSpecs = [
    { key: blindHash('uid', req.user.uid), kind: 'account' },
    { key: blindHash('email', canonAuthEmail), kind: 'google_email' },
    { key: blindHash('email', canonInputEmail), kind: 'email' },
    { key: blindHash('phone', normPhone), kind: 'phone' },
    { key: blindHash('device', cleanDevice), kind: 'device' }
  ];
  const uniqueLocks = [];
  const seenKeys = new Set();
  for (const l of lockSpecs) {
    if (!seenKeys.has(l.key)) {
      seenKeys.add(l.key);
      uniqueLocks.push(l);
    }
  }

  const claimId = 'STK-' + crypto.randomBytes(5).toString('hex').toUpperCase();
  const claimRef = db.collection('stickerClaims').doc(claimId);
  const refDocRef = cleanRef ? db.collection('referrals').doc(cleanRef) : null;

  try {
    await db.runTransaction(async (tx) => {
      const snaps = await Promise.all(
        uniqueLocks.map((l) => tx.get(db.collection('stickerLocks').doc(l.key)))
      );
      const conflictIdx = snaps.findIndex((s) => s.exists);
      if (conflictIdx !== -1) {
        const e = new Error(
          `Free sticker already claimed by this person (matched ${uniqueLocks[conflictIdx].kind.replace('_', ' ')}). Strictly 1 free sticker per person.`
        );
        e.status = 409;
        throw e;
      }

      // Check referral doc before writing
      let validReferrer = false;
      if (refDocRef) {
        const refSnap = await tx.get(refDocRef);
        if (refSnap.exists) {
          const rd = refSnap.data();
          const authHash = blindHash('email', canonAuthEmail);
          const inputHash = blindHash('email', canonInputEmail);
          // Block self-referrals strictly
          if (rd.ownerId !== req.user.uid && rd.ownerEmailHash !== authHash && rd.ownerEmailHash !== inputHash) {
            validReferrer = true;
          }
        }
      }

      for (const l of uniqueLocks) {
        tx.set(db.collection('stickerLocks').doc(l.key), {
          claimId,
          kind: l.kind,
          createdAt: FieldValue.serverTimestamp()
        });
      }

      tx.set(claimRef, {
        claimId,
        ownerId: req.user.uid,
        authEmailMasked: maskEmail(canonAuthEmail),
        inputEmailMasked: maskEmail(canonInputEmail),
        phoneMasked: maskPhone(normPhone),
        shareChannel: channel,
        referredBy: validReferrer ? cleanRef : '',
        createdAt: FieldValue.serverTimestamp()
      });

      if (validReferrer && refDocRef) {
        tx.update(refDocRef, {
          count: FieldValue.increment(1),
          lastReferredAt: FieldValue.serverTimestamp()
        });
      }
    });

    const token = signDownloadToken(`sticker:${claimId}`, req.user.uid, DOWNLOAD_TOKEN_TTL_SECONDS);
    res.status(201).json({
      claimId,
      message: 'Verified! Your 1 free 2027 WhatsApp sticker (512×512 transparent PNG) is unlocked.',
      downloadUrl: `/api/free-sticker/download?token=${encodeURIComponent(token)}&claimId=${encodeURIComponent(claimId)}`
    });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message || 'Could not process free sticker claim.' });
  }
});

// Protected download of the 1 exclusive referral bonus sticker (auto-rickshaw 512x512 transparent PNG)
app.get('/api/referral/download', downloadLimiter, async (req, res) => {
  const code = String(req.query.code || '').trim().toUpperCase();
  const token = String(req.query.token || '');
  const uidParam = String(req.query.uid || '');

  // Verified Admin free shortcut (token signed exclusively in /api/me for ADMIN_EMAILS)
  if (code === 'ADMIN' && uidParam && token) {
    if (!verifyDownloadToken('ref:ADMIN', uidParam, token)) {
      return res.status(403).json({ error: 'Admin sticker link expired. Refresh /admin.' });
    }
    const bonusPath = path.join(PRIVATE_ASSETS, 'referral-bonus-sticker.png');
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Content-Disposition', 'attachment; filename="utsav-2027-referral-auto-sticker.png"');
    res.setHeader('Cache-Control', 'no-store');
    return fs.createReadStream(bonusPath).pipe(res);
  }

  if (!/^REF-[A-F0-9]{6}$/.test(code) || !token) {
    return res.status(403).json({ error: 'Invalid referral sticker link.' });
  }
  try {
    const snap = await db.collection('referrals').doc(code).get();
    if (!snap.exists) return res.status(404).json({ error: 'Referral not found.' });
    const rd = snap.data();
    if (Number(rd.count || 0) < 1) {
      return res.status(403).json({ error: 'Refer at least 1 friend to unlock this bonus sticker.' });
    }
    if (!verifyDownloadToken(`ref:${code}`, rd.ownerId, token)) {
      return res.status(403).json({ error: 'Download link expired. Sign in to refresh.' });
    }
    const bonusPath = path.join(PRIVATE_ASSETS, 'referral-bonus-sticker.png');
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Content-Disposition', 'attachment; filename="utsav-2027-referral-auto-sticker.png"');
    res.setHeader('Cache-Control', 'no-store');
    fs.createReadStream(bonusPath).pipe(res);
  } catch {
    res.status(500).json({ error: 'Download failed.' });
  }
});

// Protected download of the 1 free standalone transparent sticker PNG
app.get('/api/free-sticker/download', downloadLimiter, async (req, res) => {
  const claimId = String(req.query.claimId || '');
  const token = String(req.query.token || '');
  const uidParam = String(req.query.uid || '');

  // Verified Admin free shortcut (token signed exclusively in /api/me for ADMIN_EMAILS)
  if (claimId === 'ADMIN' && uidParam && token) {
    if (!verifyDownloadToken('sticker:ADMIN', uidParam, token)) {
      return res.status(403).json({ error: 'Admin sticker link expired. Refresh /admin.' });
    }
    const stickerPath = path.join(PRIVATE_ASSETS, 'free-reward-sticker.png');
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Content-Disposition', 'attachment; filename="utsav-2027-free-sticker.png"');
    res.setHeader('Cache-Control', 'no-store');
    return fs.createReadStream(stickerPath).pipe(res);
  }

  if (!/^STK-[A-F0-9]{10}$/.test(claimId) || !token) {
    return res.status(403).json({ error: 'Invalid sticker download link.' });
  }
  try {
    const snap = await db.collection('stickerClaims').doc(claimId).get();
    if (!snap.exists) return res.status(404).json({ error: 'Claim not found.' });
    const claim = snap.data();
    if (!verifyDownloadToken(`sticker:${claimId}`, claim.ownerId, token)) {
      return res.status(403).json({ error: 'Download link expired. Sign in to refresh your link.' });
    }
    const stickerPath = path.join(PRIVATE_ASSETS, 'free-reward-sticker.png');
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Content-Disposition', 'attachment; filename="utsav-2027-free-sticker.png"');
    res.setHeader('Cache-Control', 'no-store');
    fs.createReadStream(stickerPath).pipe(res);
  } catch (err) {
    res.status(500).json({ error: 'Download failed.' });
  }
});

async function streamVaultZip(res, opts) {
  if (activeZipStreams >= MAX_CONCURRENT_ZIPS) {
    res.setHeader('Retry-After', '5');
    return res.status(503).json({
      error: 'Another download vault is currently being packaged. Please retry in 5 seconds.'
    });
  }

  activeZipStreams += 1;
  let released = false;
  const releaseZipSlot = () => {
    if (!released) {
      released = true;
      activeZipStreams = Math.max(0, activeZipStreams - 1);
    }
  };

  if (typeof res.setTimeout === 'function') {
    res.setTimeout(120000);
  }

  const { orderId, buyerEmail, totalInr, packTitles, expanded, giftFree, giftRecipient, isBulk, includeBonusAuto } = opts;
  const nonCardPacks = expanded.filter((p) => !p.cardsOnly);
  const cardsOnly = expanded.length > 0 && nonCardPacks.length === 0;

  // Level 1 compression cuts CPU by ~80% because JPEGs & MP4s are already compressed
  const archive = new ZipArchive({ zlib: { level: 1 } });
  archive.on('error', (err) => {
    releaseZipSlot();
    console.error('Archive error:', err.message);
    if (!res.headersSent) res.status(500).json({ error: 'Unable to stream download bundle.' });
    else res.end();
  });
  res.on('finish', releaseZipSlot);
  res.on('close', () => {
    releaseZipSlot();
    if (!res.writableEnded) {
      try { archive.abort(); } catch { /* ignore */ }
    }
  });

  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', `attachment; filename="utsav-2027-${orderId}.zip"`);
  res.setHeader('Cache-Control', 'no-store');
  archive.pipe(res);

  // Master sticker sheets + all 8 standalone transparent 512x512 WhatsApp stickers (included on non-cards-only packs)
  if (!cardsOnly) {
    const stickerEntries = [
      ['stickers.jpg', 'stickers/classic-sticker-sheet-hd.jpg'],
      ['stickers-festive-hd.jpg', 'stickers/festive-indian-sticker-sheet-hd.jpg'],
      ['stickers-hustle-hd.jpg', 'stickers/hustle-travel-sticker-sheet-hd.jpg'],
      ['free-reward-sticker.png', 'stickers/00-firework-burst-512-transparent.png']
    ];
    if (includeBonusAuto) {
      stickerEntries.push(['referral-bonus-sticker.png', 'stickers/00-bonus-festive-auto-512-transparent.png']);
    }
    for (const [srcName, zipName] of stickerEntries) {
      const fp = path.join(PRIVATE_ASSETS, srcName);
      if (fs.existsSync(fp)) archive.file(fp, { name: zipName });
    }
    const stickerDir = path.join(PRIVATE_ASSETS, 'stickers');
    if (fs.existsSync(stickerDir)) {
      for (const f of fs.readdirSync(stickerDir).sort()) {
        if (f.endsWith('.png')) {
          archive.file(path.join(stickerDir, f), { name: `stickers/whatsapp-512-transparent/${f}` });
        }
      }
    }
  }

  // All 150 Clean Unwatermarked New Year 2027 Wishes & Blessing Cards (50 English + 50 Hindi + 50 Combined EN+HI, Hindu deity religious backgrounds)
  for (const card of WISHES_50) {
    const enPath = path.join(PRIVATE_ASSETS, card.masterFile);
    if (fs.existsSync(enPath)) {
      archive.file(enPath, { name: `50-wishes-cards/${card.category}/${card.id}.jpg` });
    }
    if (card.masterFileHi) {
      const hiPath = path.join(PRIVATE_ASSETS, card.masterFileHi);
      if (fs.existsSync(hiPath)) {
        archive.file(hiPath, { name: `50-wishes-cards/hindi/${card.category}/${card.id}-hi.jpg` });
      }
    }
    if (card.masterFileBoth) {
      const bothPath = path.join(PRIVATE_ASSETS, card.masterFileBoth);
      if (fs.existsSync(bothPath)) {
        archive.file(bothPath, { name: `50-wishes-cards/both-en-hi/${card.category}/${card.id}-both.jpg` });
      }
    }
  }
  archive.append(buildWishesGalleryHTML(buyerEmail), {
    name: '50-wishes-cards/INDEX-GALLERY.html'
  });

  // 10 Open-Booklet Folded Greeting Card Spreads (English + Hindi + Crimson/Gold & Hindu Deity art)
  const foldedDir = path.join(PRIVATE_ASSETS, 'folded-cards');
  if (fs.existsSync(foldedDir)) {
    for (const f of fs.readdirSync(foldedDir).sort()) {
      if (f.endsWith('.jpg')) {
        archive.file(path.join(foldedDir, f), { name: `folded-greeting-cards/${f}` });
      }
    }
  }

  // 4 Vertical 9:16 New Year 2027 MP4 Reels (clean unwatermarked HD masters for full packs & Admin Vault)
  if (!cardsOnly) {
    const reelsDir = path.join(PRIVATE_ASSETS, 'reels');
    if (fs.existsSync(reelsDir)) {
      for (const f of fs.readdirSync(reelsDir).sort()) {
        if (f.endsWith('.mp4')) {
          archive.file(path.join(reelsDir, f), { name: `reels-2027/${f}` });
        }
      }
    }
  }

  // Per-pack HD master artwork + 2027 Printable Calendar + Resolution Sheet + Vouchers + Emojis + Wallpapers
  for (const pack of nonCardPacks) {
    const folder = pack.id;
    const artPath = path.join(PRIVATE_ASSETS, pack.masterFile);
    if (fs.existsSync(artPath)) {
      archive.file(artPath, { name: `${folder}/${pack.id}-greeting-card-hd.jpg` });
    }
    archive.append(buildCalendar2027HTML(pack, buyerEmail), {
      name: `${folder}/2027-printable-calendar.html`
    });
    archive.append(buildTrackerHTML(pack, buyerEmail), {
      name: `${folder}/2027-resolution-tracker.html`
    });
    archive.append(buildGiftCouponsHTML(pack), {
      name: `${folder}/2027-gift-coupons.html`
    });
    archive.append(buildEmojiSheetSVG(pack), {
      name: `${folder}/2027-custom-emojis.svg`
    });
    archive.append(buildWallpaperSVG(pack, 'phone'), {
      name: `${folder}/wallpaper-phone-1080x1920.svg`
    });
    archive.append(buildWallpaperSVG(pack, 'desktop'), {
      name: `${folder}/wallpaper-desktop-1920x1080.svg`
    });
  }

  const contentsLines = cardsOnly
    ? [
        '- 150 New Year 2027 Wishes & Blessing Cards (50 English + 50 Hindi + 50 Combined EN+Hindi on the same page, Hindu deity backgrounds on religious cards)',
        '- Interactive offline 3D Flip Card Gallery (50-wishes-cards/INDEX-GALLERY.html — flip EN <-> Hindi)',
        '- 10 Open-Booklet Folded Greeting Card Spreads (1440x900 landscape, crimson & gold festive + Hindu deity editions)'
      ]
    : [
        '- Clean unwatermarked HD greeting card artwork',
        '- 150 New Year 2027 Wishes & Blessing Cards (50 English + 50 Hindi + 50 Combined EN+Hindi on the same page, Hindu deity backgrounds on religious cards) + bilingual 3D-flip INDEX-GALLERY.html',
        '- 10 Open-Booklet Folded Greeting Card Spreads (1440x900 landscape, crimson & gold festive + Hindu deity editions)',
        '- 4 Clean Unwatermarked Vertical 9:16 New Year 2027 MP4 Reels (reels-2027/, H.264 + AAC chime audio)',
        '- Full 12-month Jan-Dec 2027 Printable A4 Landscape Calendar (for every pack!)',
        '- 1-Page tailored 2027 resolution/wealth tracker',
        '- 4 printable couple/bestie/team gift coupons',
        '- Custom emoji suite SVG & WhatsApp/Telegram sticker sheets + transparent 512x512 PNG stickers',
        '- HD Phone (1080x1920) & Desktop (1920x1080) 2027 wallpapers'
      ];

  const licenseText = [
    "UTSAV '27 — VERIFIED LICENSE & RECEIPT",
    `Order ID: ${orderId}`,
    `Status: ${totalInr === 0 ? 'ADMIN FREE ACCESS' : 'PAID & VERIFIED'}`,
    `Amount: INR ${totalInr}`,
    `Packs: ${(packTitles || []).join(', ')}`,
    `Licensed To: ${buyerEmail}`,
    `Buy 1, Gift 1 Free: ${giftFree ? `Yes (${giftRecipient || '1 Bonus Personal Copy'})` : 'No'}`,
    '',
    'CONTENTS INCLUDED:',
    ...contentsLines,
    '',
    isBulk
      ? 'COMMERCIAL BULK LICENSE: Approved for 25-50 team, gym, college, or client greetings.'
      : 'PERSONAL LICENSE: Share freely as personal greetings; redistribution or resale prohibited.'
  ].join('\n');

  archive.append(licenseText, { name: 'LICENSE_AND_RECEIPT.txt' });
  await archive.finalize();
}

// Verified Admin Free Master Vault Download (all non-cards-only packs + 150 EN/HI/Both cards + 10 booklets + all stickers)
app.get('/api/admin/download-all', downloadLimiter, async (req, res) => {
  const token = String(req.query.token || '');
  const uidParam = String(req.query.uid || '');
  if (!token || !uidParam || !verifyDownloadToken('admin:all', uidParam, token)) {
    return res.status(403).json({ error: 'Admin download link expired or invalid. Refresh /admin.' });
  }
  try {
    const fullPacks = PACKS.filter((p) => !p.cardsOnly);
    await streamVaultZip(res, {
      orderId: 'ADMIN-ALL-MASTER',
      buyerEmail: 'Admin Free Access',
      totalInr: 0,
      packTitles: PACKS.map((p) => p.title),
      expanded: fullPacks,
      giftFree: true,
      giftRecipient: 'Admin Team',
      isBulk: true,
      includeBonusAuto: true
    });
  } catch (err) {
    console.error('GET /api/admin/download-all error:', err.message);
    if (!res.headersSent) res.status(500).json({ error: 'Unable to build admin download bundle.' });
  }
});

// Protected download vault for PAID orders ONLY (streams clean HD ZIP straight from private-assets/)
app.get('/api/download/:orderId', downloadLimiter, async (req, res) => {
  const orderId = String(req.params.orderId || '').trim().toUpperCase();
  const token = String(req.query.token || '');
  if (!/^U27-[A-F0-9]{8}$/.test(orderId) || !token) {
    return res.status(403).json({ error: 'Invalid or missing download token.' });
  }

  try {
    const snap = await db.collection('orders').doc(orderId).get();
    if (!snap.exists) return res.status(404).json({ error: 'Order not found.' });
    const order = snap.data();

    // STRICT server-side verification gate
    if (order.status !== 'paid') {
      return res.status(402).json({ error: 'Payment not yet verified. Downloads remain locked.' });
    }
    if (!verifyDownloadToken(orderId, order.ownerId, token)) {
      return res.status(403).json({ error: 'Download link expired. Open My Downloads to refresh.' });
    }

    const metaSnap = await db.collection('adminOrderMeta').doc(orderId).get();
    const buyerEmail = metaSnap.exists ? metaSnap.data().buyerEmail : order.buyerEmailMasked;

    // Expand Mega Bundle & Bulk License to include ALL 5 age packs
    const baseIds = new Set(order.packIds || []);
    const expanded = [];
    if (baseIds.has('pack-mega') || baseIds.has('pack-bulk')) {
      for (const p of PACKS) {
        if (!expanded.some((x) => x.id === p.id)) expanded.push(p);
      }
    } else {
      for (const id of baseIds) {
        const p = getPackById(id);
        if (p) expanded.push(p);
      }
    }

    await streamVaultZip(res, {
      orderId,
      buyerEmail,
      totalInr: order.totalInr,
      packTitles: order.packTitles || [],
      expanded,
      giftFree: Boolean(order.giftFree),
      giftRecipient: order.giftRecipient || '',
      isBulk: baseIds.has('pack-bulk'),
      includeBonusAuto: order.paymentMode === 'admin_free'
    });
  } catch (err) {
    console.error('GET /api/download error:', err.message);
    if (!res.headersSent) res.status(500).json({ error: 'Unable to build download bundle.' });
  }
});

// Serve ONLY public watermarked assets & frontend files
app.use(
  '/assets',
  express.static(path.join(PUBLIC_DIR, 'assets'), {
    maxAge: '1d',
    dotfiles: 'deny',
    index: false
  })
);
app.use(
  express.static(PUBLIC_DIR, {
    maxAge: 0,
    dotfiles: 'deny',
    setHeaders: (res, filePath) => {
      if (/\.(html|js|css)$/i.test(filePath)) {
        res.setHeader('Cache-Control', 'no-cache, must-revalidate');
      }
    }
  })
);

// Express 5 wildcard SPA fallback
app.use((req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'API route not found.' });
  }
  return res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

// Central error handler (catches malformed JSON, oversized payloads, and unexpected errors without crashing)
app.use((err, _req, res, _next) => {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Malformed JSON payload.' });
  }
  if (err && err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request payload too large.' });
  }
  console.error('Unhandled route error:', err?.message || err);
  if (!res.headersSent) {
    return res.status(err?.status || 500).json({ error: 'Unexpected server error. Please retry.' });
  }
  return undefined;
});

const server = app.listen(PORT, HOST, () => {
  console.log(`Utsav '27 Hardened Storefront running at http://localhost:${PORT}`);
});

// Anti-Slowloris & connection-exhaustion timeouts
server.requestTimeout = 20000;
server.headersTimeout = 10000;
server.keepAliveTimeout = 61000;
server.maxRequestsPerSocket = 100;

process.on('unhandledRejection', (reason) => {
  console.error('[GUARD] Unhandled promise rejection:', reason?.message || reason);
});

process.on('uncaughtException', (err) => {
  console.error('[GUARD] Uncaught exception:', err?.message || err);
});

process.on('SIGTERM', () => {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 8000).unref();
});
