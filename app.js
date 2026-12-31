/* ──────────────────────────────────────────────────────────
   Utsav ’27 — Storefront Logic, Card Studio & ZIP Fulfillment
   ────────────────────────────────────────────────────────── */

/**
 * Payment gateway hook — replace with your live Razorpay, Cashfree,
 * or Cosmofeed key/URL to switch from instant demo UPI to live payments.
 */
const PAYMENT_CONFIG = {
  mode: 'demo', // 'demo' | 'razorpay' | 'cashfree' | 'cosmofeed'
  upiId: 'utsav27@okaxis',
  merchantName: "Utsav '27 Studio",
  siteUrl: 'https://utsav27.shop',
  gatewayKey: ''
};

const PACKS = [
  {
    id: 'pack-18-20',
    category: '18-20',
    age: '18–20',
    title: 'Plot Twist Pack',
    vibe: 'Meme-first, aesthetic & social',
    price: 69,
    mrp: 149,
    rangeNote: '₹49–₹79 tier',
    badge: 'Student Pick',
    badgeClass: '',
    image: 'assets/pack-18-20.jpg',
    emojis: ['✨', '🎧', '🪩', '☕', '🎬', '🔥', '💀', '🌟'],
    items: [
      '30 animated WhatsApp & IG stickers',
      '"2027 Plot Twist" Story & square cards',
      'College glow-up 1-page habit tracker',
      'Custom Y2K chrome & pixel emoji sheet'
    ],
    trackerTitle: 'College Glow-Up & Plot Twist Tracker · 2027',
    trackerSections: [
      'Top 3 Main-Character Goals (Skills, GPA, Creator Project)',
      'Monthly Budget & Pocket-Money Reset',
      'Weekly Glow-Up Habits (Sleep, Water, Reading, Gym)',
      '12-Month Plot Twist Bucket List'
    ],
    theme: {
      bg: '#fbf4ea',
      panel: '#fffcf7',
      ink: '#201a16',
      muted: '#6f5f53',
      accent: '#d6522d',
      foil: '#9d7232',
      dark: false
    }
  },
  {
    id: 'pack-20-25',
    category: '20-25',
    age: '20–25',
    title: 'Main Character Pack',
    vibe: 'Hustle, first job & fresh momentum',
    price: 129,
    mrp: 249,
    rangeNote: '₹99–₹149 tier',
    badge: 'Flagship',
    badgeClass: 'tag-accent',
    image: 'assets/pack-20-25.jpg',
    emojis: ['🚀', '☕', '📈', '💼', '🗓️', '🎯', '⚡', '🏆'],
    items: [
      'Minimalist greeting cards (square + Story)',
      '"2027 Career & Side-Hustle" PDF planner',
      '40 work & weekend reaction emojis',
      'Clean desktop & phone wallpapers'
    ],
    trackerTitle: '2027 Career & Side-Hustle Reset Sheet',
    trackerSections: [
      'Income, Promotion & Skill Milestones (Q1–Q4)',
      'Side-Hustle Launch Checklist (Next 30 Days)',
      'Work-Life Boundaries & Energy Rituals',
      'High-ROI Books, Courses & Mentors'
    ],
    theme: {
      bg: '#f7f2e9',
      panel: '#ffffff',
      ink: '#181614',
      muted: '#615850',
      accent: '#c44527',
      foil: '#9e7628',
      dark: false
    }
  },
  {
    id: 'pack-25-30',
    category: '25-30',
    age: '25–30',
    title: 'Golden Year Pack',
    vibe: 'Intentional living, fitness & travel',
    price: 179,
    mrp: 329,
    rangeNote: '₹149–₹199 tier',
    badge: 'Flagship',
    badgeClass: 'tag-forest',
    image: 'assets/pack-25-30.jpg',
    emojis: ['🥂', '✈️', '🌿', '🏃', '📸', '💛', '🧭', '✨'],
    items: [
      'Luxury embossed foil-style e-cards',
      '90-day fitness & travel bucket-list cards',
      'Couple & bestie New Year gift coupons',
      'Clean editorial emoji & icon set'
    ],
    trackerTitle: '90-Day Fitness, Wellness & Travel Sheet · 2027',
    trackerSections: [
      'Strength, Mobility & Sleep Targets (Days 1–90)',
      '2027 Travel Map (2 Domestic + 1 Dream Trip)',
      'Intentional Spending & Experience Fund',
      'People & Rituals to Protect This Year'
    ],
    theme: {
      bg: '#f4f0e8',
      panel: '#fcfaf5',
      ink: '#172922',
      muted: '#4e635a',
      accent: '#1f4a3b',
      foil: '#9e7628',
      dark: false
    }
  },
  {
    id: 'pack-30-35',
    category: '30-35',
    age: '30–35',
    title: 'Hearth & Wealth Pack',
    vibe: 'Balance, wealth, family & milestones',
    price: 229,
    mrp: 399,
    rangeNote: '₹199–₹249 tier',
    badge: 'Family Ready',
    badgeClass: 'tag-gold',
    image: 'assets/pack-30-35.jpg',
    emojis: ['🪔', '🏡', '📊', '🎁', '👨‍👩‍👧', '🌱', '❤️', '🙏'],
    items: [
      'Classy editable family greeting cards',
      '2027 savings & debt-reset tracker',
      'Thoughtful digital gift vouchers',
      'Kids-and-family WhatsApp sticker set'
    ],
    trackerTitle: 'Family Balance, Savings & Debt-Reset Sheet · 2027',
    trackerSections: [
      'Emergency Fund, SIP & Debt-Payoff Milestones',
      'Family Traditions, Birthdays & Mini-Breaks',
      'Home & Health Check-Up Calendar',
      'Gratitude Notes & 2027 Family Charter'
    ],
    theme: {
      bg: '#f8efe4',
      panel: '#fffbf6',
      ink: '#2b1e16',
      muted: '#6e584a',
      accent: '#b45a35',
      foil: '#a37728',
      dark: false
    }
  },
  {
    id: 'pack-35-40',
    category: '35-40',
    age: '35–40',
    title: 'Executive Crest Pack',
    vibe: 'Elevated, wellness & professional',
    price: 279,
    mrp: 499,
    rangeNote: '₹249–₹299 tier',
    badge: 'Logo-Ready',
    badgeClass: '',
    image: 'assets/pack-35-40.jpg',
    emojis: ['🏛️', '🖋️', '🤝', '⌚', '🧘', '🌐', '✦', '📊'],
    items: [
      'Executive & client-ready logo e-cards',
      'Mindfulness & health journal kit',
      'Polished LinkedIn & WhatsApp banners',
      'Understated gold-line icon pack'
    ],
    trackerTitle: 'Executive Clarity, Health & Legacy Sheet · 2027',
    trackerSections: [
      'Leadership Priorities & Key Relationships',
      'Biomarkers, Cardio & Daily Stillness Habits',
      'Quarterly Deep-Work & Off-Grid Retreats',
      'Strategic Reading & Wealth Review Dates'
    ],
    theme: {
      bg: '#1c1a17',
      panel: '#24211d',
      ink: '#f6f0e6',
      muted: '#bfb3a1',
      accent: '#d8b467',
      foil: '#d8b467',
      dark: true
    }
  },
  {
    id: 'pack-free',
    category: 'all-free',
    age: 'All Ages',
    title: 'Free Viral Drop',
    vibe: 'Zero-risk sample to forward & flex',
    price: 0,
    mrp: 49,
    rangeNote: '₹0 hook tier',
    badge: 'Free ₹0',
    badgeClass: 'tag-forest',
    isFree: true,
    image: 'assets/stickers.jpg',
    emojis: ['🎉', '☕', '👑', '🪩', '✈️', '🍀', '🥂', '☀️'],
    items: [
      '3 die-cut WhatsApp & IG stickers (PNG)',
      '1 watermarked "2027 Wish Card" sample',
      'Subtle utsav27.shop viral share credit',
      'Instant 1-click download, no signup'
    ],
    trackerTitle: 'Starter 2027 Quick-Win Sheet',
    trackerSections: [
      'Top 3 Non-Negotiable Goals for 2027',
      'One Habit to Start on Jan 1',
      'One Habit to Drop Immediately',
      'People to Thank Before Midnight'
    ],
    theme: {
      bg: '#f4f0e8',
      panel: '#ffffff',
      ink: '#181614',
      muted: '#615850',
      accent: '#1f4a3b',
      foil: '#9e7628',
      dark: false
    }
  },
  {
    id: 'pack-mega',
    category: 'bundle',
    age: 'All Ages',
    title: 'All-Age Mega Bundle',
    vibe: 'Every age pack + name-customizable templates',
    price: 299,
    mrp: 885,
    rangeNote: 'Save 66%',
    badge: 'Best Value',
    badgeClass: 'tag-accent',
    featured: true,
    image: 'assets/pack-mega.jpg',
    emojis: ['🎉', '✨', '🪔', '🚀', '🥂', '🎁', '💛', '🌟'],
    items: [
      'All 5 age packs (18–20, 20–25, 25–30, 30–35 & 35–40)',
      'Editable Canva & browser name-customizable templates',
      '100+ WhatsApp, Telegram & IG reaction stickers',
      'All 5 printable 1-page 2027 resolution planners'
    ],
    trackerTitle: 'Complete All-Age 2027 Reset Toolkit',
    trackerSections: [
      'Personal, Career & Side-Hustle Blueprint',
      '90-Day Fitness, Travel & Mindfulness Log',
      'Savings, Debt-Reset & Annual Milestones',
      'Family & Relationship Gifting Calendar'
    ],
    theme: {
      bg: '#f7f2e9',
      panel: '#ffffff',
      ink: '#181614',
      muted: '#615850',
      accent: '#c44527',
      foil: '#9e7628',
      dark: false
    }
  },
  {
    id: 'pack-bulk',
    category: 'bundle',
    age: 'Teams & Groups',
    title: 'Team & Family Bulk License',
    vibe: '25–50 customizable cards + brand & Slack emojis',
    price: 999,
    mrp: 2499,
    rangeNote: 'Commercial License',
    badge: 'Corporate & Gym Bulk',
    badgeClass: 'tag-gold',
    image: 'assets/pack-bulk.jpg',
    emojis: ['🏢', '🤝', '🎯', '🥂', '📣', '🌟', '💼', '🎉'],
    items: [
      '25–50 customizable team & client e-cards',
      'Branded client wishes with your logo slot',
      'Slack, Teams & WhatsApp emoji suite',
      'Ideal for offices, gyms, colleges & coaching centers'
    ],
    trackerTitle: 'Team & Client 2027 Kickoff Sheet',
    trackerSections: [
      'Company / Team Q1 Milestones & OKRs',
      'Client Appreciation & Referral Cadence',
      'Team Wellness & Celebration Calendar',
      'Bulk License Usage & Distribution Checklist'
    ],
    theme: {
      bg: '#1c1a17',
      panel: '#24211d',
      ink: '#f6f0e6',
      muted: '#bfb3a1',
      accent: '#d8b467',
      foil: '#d8b467',
      dark: true
    }
  }
];

const SPRINT_DAYS = [
  {
    day: 'Dec 31',
    title: 'POV: Card by Age (18 vs 25 vs 35)',
    phase: 'Cards',
    goal: 'Viral reach & Free ₹0 Drop signups',
    format: '10-sec Reel / Short',
    cta: 'Comment "2027" for 3 free stickers',
    script: `HOOK (0–2s): "Your New Year 2027 card tells your exact age."
CUT 1 (2–4s): Flash 18–20 Plot Twist card ("meme energy, ₹69").
CUT 2 (4–6s): Flash 20–25 Main Character card ("hustle energy, ₹129").
CUT 3 (6–8s): Flash 35–40 Executive Crest card ("logo-ready, ₹279").
END (8–10s): "Grab 3 free stickers or the full All-Age Mega Bundle at ₹299 — link in bio."`
  },
  {
    day: 'Jan 1',
    title: 'No-Cringe Family & Client Wishes',
    phase: 'Cards',
    goal: 'Convert last-minute WhatsApp impulse buyers',
    format: 'Carousel + WhatsApp Status',
    cta: 'Instant UPI download in 10 seconds',
    script: `CAPTION: "Stop forwarding blurry 'Good Morning' fireworks. Send a personalized 2027 card in 10 seconds — Buy 1, Gift 1 Free today only."
WHATSAPP STATUS: Share your own customized card with the discreet site credit at the bottom so friends tap straight into the storefront.`
  },
  {
    day: 'Jan 2',
    title: 'Pivot: Cards → 2027 Resolution Kits',
    phase: 'Resolutions',
    goal: 'Capture peak New Year planning intent',
    format: '12-sec Desk Flat-Lay Reel',
    cta: 'Download 1-page Career / Fitness Sheet',
    script: `HOOK (0–2s): "Day 2 of 2027: Keep the card energy, now build the year."
BODY (2–9s): Screen-record the printable 1-page tracker for Career & Side-Hustle (20–25) and 90-Day Fitness & Travel (25–30).
END (9–12s): "Comes free inside every age pack — starting ₹49 via UPI."`
  },
  {
    day: 'Jan 3',
    title: 'Couple, Bestie & College Group Flex',
    phase: 'Social',
    goal: 'Trigger "Buy 1, Gift 1 Free" sharing loops',
    format: 'Split-screen Story + Reel',
    cta: 'Tag who gets your free gifted copy',
    script: `HOOK: "Buy one 2027 pack for yourself, gift a second one free to your bestie or cousin."
Show two WhatsApp reaction stickers flying back and forth plus the custom emoji pack preview. Remind college groups that the All-Age Mega Bundle covers everyone for ₹299.`
  },
  {
    day: 'Jan 4',
    title: 'B2B Push: ₹999 Bulk Team & Client Pack',
    phase: 'B2B Bulk',
    goal: 'Close 5–10 high-margin ₹999 orders',
    format: 'LinkedIn Post + Cold DM',
    cta: 'Reply "TEAM" for sample branded card',
    script: `DM / POST: "Still sending plain text Happy New Year messages to clients & gym members? Get 25–50 logo-ready 2027 e-cards + Slack/WhatsApp emoji packs in one ₹999 bulk license — instant delivery, edit names in minutes."`
  },
  {
    day: 'Jan 5',
    title: '30–35 Wealth & Debt-Reset Spotlight',
    phase: 'Resolutions',
    goal: 'Lift average order value (₹199–₹249)',
    format: 'Voiceover Reel',
    cta: 'Grab the Hearth & Wealth Pack (₹229)',
    script: `HOOK: "If you're 30+, the only 2027 graphic that matters is a clean savings & debt-reset tracker."
Walk through the emergency fund, SIP milestone, and family calendar inside the Hearth & Wealth pack.`
  },
  {
    day: 'Jan 6–7',
    title: 'Final Weekend Bundle Closeout',
    phase: 'Closeout',
    goal: 'Sweep fence-sitters with Mega Bundle',
    format: 'Urgency Story Sequence',
    cta: 'All-Age Mega Bundle ₹299 before Jan 7 midnight',
    script: `STORY 1: "Last 36 hours for the Buy 1, Gift 1 Free launch offer."
STORY 2: Screenshot of the pack count (5 age kits + 100+ stickers + 5 planners = ₹299).
STORY 3: Poll — "Did you claim your 3 free stickers yet?" + direct link sticker.`
  }
];

const CALC_PRESETS = {
  organic: { visitors: 5000, conv: 4, avgPrice: 99, bulk: 20, fee: 2.5 },
  viral: { visitors: 20000, conv: 3.5, avgPrice: 129, bulk: 45, fee: 2.5 },
  b2b: { visitors: 12000, conv: 4.5, avgPrice: 149, bulk: 90, fee: 2.5 }
};

/* ── App State ── */
const state = {
  filter: 'all',
  cart: [],
  giftFree: true,
  giftRecipient: '',
  selectedUpi: 'GPay',
  ratio: '1:1',
  studioPackId: 'pack-20-25',
  activeSprintIdx: 0,
  images: {}
};

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

const formatINR = (num) => '₹' + Math.round(num).toLocaleString('en-IN');

function showToast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.remove('show'), 2600);
}

/* ── Catalog Rendering ── */
function renderCatalog() {
  const grid = $('#packGrid');
  const filtered = state.filter === 'all'
    ? PACKS
    : PACKS.filter((p) => p.category === state.filter);

  grid.innerHTML = filtered.map((pack) => `
    <article class="pack-card ${pack.featured && state.filter === 'all' ? 'featured' : ''}" data-pack-id="${pack.id}">
      <div class="pack-media">
        <img src="${pack.image}" alt="${pack.title} — ${pack.age} New Year 2027 digital pack" />
        ${pack.badge ? `<span class="pack-tag ${pack.badgeClass}">${pack.badge}</span>` : ''}
      </div>
      <div class="pack-body">
        <div class="pack-meta">
          <span class="pack-age">${pack.age} · ${pack.rangeNote}</span>
          <span class="pack-price tabular">${pack.isFree ? 'Free' : `<s>${formatINR(pack.mrp)}</s>${formatINR(pack.price)}`}</span>
        </div>
        <h3 class="pack-title">${pack.title}</h3>
        <p class="pack-vibe">${pack.vibe}</p>
        <ul class="pack-list">
          ${pack.items.map((item) => `<li>${item}</li>`).join('')}
        </ul>
        <div class="pack-actions">
          ${pack.isFree
            ? `<button class="btn btn-primary btn-sm" type="button" data-free-download="true">Download Free (₹0)</button>`
            : `<button class="btn btn-primary btn-sm" type="button" data-add-pack="${pack.id}">Add to Bag · ${formatINR(pack.price)}</button>`}
          <button class="btn btn-outline btn-sm" type="button" data-preview-pack="${pack.id}">
            Preview
          </button>
        </div>
      </div>
    </article>
  `).join('');

  grid.querySelectorAll('[data-add-pack]').forEach((btn) => {
    btn.addEventListener('click', () => addToCart(btn.dataset.addPack, true));
  });
  grid.querySelectorAll('[data-free-download]').forEach((btn) => {
    btn.addEventListener('click', () => $('#downloadFreeStickersBtn').click());
  });
  grid.querySelectorAll('[data-preview-pack]').forEach((btn) => {
    btn.addEventListener('click', () => openPreviewModal(btn.dataset.previewPack));
  });
}

function initFilters() {
  $$('.filter-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      state.filter = tab.dataset.filter;
      $$('.filter-tab').forEach((t) => {
        const active = t === tab;
        t.classList.toggle('active', active);
        t.setAttribute('aria-selected', String(active));
      });
      renderCatalog();
    });
  });
}

/* ── Cart & Drawers ── */
function addToCart(packId, openDrawer = false) {
  const pack = PACKS.find((p) => p.id === packId);
  if (!pack) return;
  const existing = state.cart.find((item) => item.id === packId);
  if (existing) {
    existing.qty += 1;
  } else {
    state.cart.push({ id: packId, qty: 1 });
  }
  updateCartUI();
  showToast(`Added ${pack.title} (${formatINR(pack.price)})`);
  if (openDrawer) openCartDrawer();
}

function removeFromCart(packId) {
  state.cart = state.cart.filter((item) => item.id !== packId);
  updateCartUI();
}

function getCartSubtotal() {
  return state.cart.reduce((sum, item) => {
    const pack = PACKS.find((p) => p.id === item.id);
    return sum + (pack ? pack.price * item.qty : 0);
  }, 0);
}

function updateCartUI() {
  const totalQty = state.cart.reduce((sum, item) => sum + item.qty, 0);
  $('#cartCount').textContent = String(totalQty);
  const body = $('#cartBody');
  const subtotal = getCartSubtotal();

  if (state.cart.length === 0) {
    body.innerHTML = `
      <div class="cart-empty">
        <p style="font-size:15px; color:var(--ink); font-weight:600; margin:0 0 6px;">Your bag is empty</p>
        <p style="font-size:13.5px; margin:0 0 18px;">Pick any age pack (₹69–₹279), the All-Age Mega Bundle (₹299), or Team Bulk License (₹999).</p>
        <button class="btn btn-outline btn-sm" type="button" id="emptyBrowseBtn">Browse 2027 Packs</button>
      </div>
    `;
    const btn = $('#emptyBrowseBtn');
    if (btn) btn.addEventListener('click', () => { closeAllOverlays(); location.hash = '#catalog'; });
  } else {
    body.innerHTML = `
      ${state.cart.map((item) => {
        const p = PACKS.find((x) => x.id === item.id);
        if (!p) return '';
        return `
          <div class="cart-item">
            <img src="${p.image}" alt="${p.title}" />
            <div>
              <strong>${p.title}</strong>
              <small>${p.age} · Qty ${item.qty}</small>
              <div>
                <button class="cart-remove" type="button" data-remove="${p.id}">Remove</button>
              </div>
            </div>
            <strong class="tabular">${formatINR(p.price * item.qty)}</strong>
          </div>
        `;
      }).join('')}
      <div class="cart-gift-box">
        <label style="display:flex; align-items:flex-start; gap:10px; cursor:pointer; font-size:13.5px;">
          <input type="checkbox" id="giftFreeCheckbox" ${state.giftFree ? 'checked' : ''} style="margin-top:3px;" />
          <span>
            <strong style="color:var(--forest);">Buy 1, Gift 1 Free (₹0)</strong><br />
            <span style="font-size:12.5px; color:var(--ink-soft);">Include a shareable bonus download link for a friend, cousin, or colleague.</span>
          </span>
        </label>
        ${state.giftFree ? `
          <input id="giftRecipientInput" type="text" placeholder="Friend's name or WhatsApp (optional)" value="${escapeAttr(state.giftRecipient)}" style="margin-top:10px; width:100%; padding:8px 10px; border-radius:6px; border:1px solid rgba(31,74,59,0.25); background:#fff; font-size:13px;" />
        ` : ''}
      </div>
    `;

    body.querySelectorAll('[data-remove]').forEach((btn) => {
      btn.addEventListener('click', () => removeFromCart(btn.dataset.remove));
    });
    const cb = $('#giftFreeCheckbox');
    if (cb) {
      cb.addEventListener('change', (e) => {
        state.giftFree = e.target.checked;
        updateCartUI();
      });
    }
    const gIn = $('#giftRecipientInput');
    if (gIn) {
      gIn.addEventListener('input', (e) => {
        state.giftRecipient = e.target.value;
      });
    }
  }

  $('#cartSubtotal').textContent = formatINR(subtotal);
  $('#cartTotal').textContent = formatINR(subtotal);
  $('#giftDiscountRow').style.display = state.cart.length > 0 && state.giftFree ? 'flex' : 'none';
  $('#checkoutBtn').disabled = state.cart.length === 0;
  $('#checkoutBtn').textContent = state.cart.length > 0
    ? `Pay ${formatINR(subtotal)} via Instant UPI`
    : 'Select a Pack First';
}

function openCartDrawer() {
  closeAllOverlays();
  $('#backdrop').classList.add('open');
  $('#cartDrawer').classList.add('open');
}

function openModal(id) {
  closeAllOverlays();
  $('#backdrop').classList.add('open');
  document.getElementById(id).classList.add('open');
}

function closeAllOverlays() {
  $('#backdrop').classList.remove('open');
  $('#cartDrawer').classList.remove('open');
  $$('.modal').forEach((m) => m.classList.remove('open'));
}

/* ── Pack Preview Modal ── */
function openPreviewModal(packId) {
  const pack = PACKS.find((p) => p.id === packId);
  if (!pack) return;
  $('#previewTitle').textContent = `${pack.title} · ${pack.age}`;
  $('#previewBody').innerHTML = `
    <div class="preview-layout">
      <div>
        <img src="${pack.image}" alt="${pack.title}" />
        <p style="font-size:12.5px; color:var(--ink-muted); margin:10px 0 0;">
          Instant download: High-res PNGs, WhatsApp sticker sheet, custom emojis &amp; printable 1-page tracker.
        </p>
      </div>
      <div>
        <p style="margin:0 0 6px; font-size:13px; color:var(--accent); font-weight:700; text-transform:uppercase; letter-spacing:0.06em;">
          ${pack.vibe}
        </p>
        <p class="tabular" style="font-size:28px; font-weight:700; margin:0 0 14px;">
          ${pack.isFree ? 'Free (₹0)' : `${formatINR(pack.price)} <s style="font-size:15px; color:var(--ink-muted); font-weight:500;">${formatINR(pack.mrp)}</s>`}
        </p>
        <ul class="pack-list" style="margin-bottom:14px;">
          ${pack.items.map((item) => `<li>${item}</li>`).join('')}
        </ul>
        <strong style="font-size:12px; text-transform:uppercase; letter-spacing:0.08em; color:var(--ink-muted);">
          Sample Emoji Moods Included
        </strong>
        <div class="emoji-swatches">
          ${pack.emojis.map((em) => `<span class="emoji-chip">${em}</span>`).join('')}
        </div>
        <div style="display:flex; gap:10px; flex-wrap:wrap; margin-top:18px;">
          <button class="btn btn-accent" type="button" id="modalAddBtn">${pack.isFree ? 'Download Free (₹0)' : `Add to Bag — ${formatINR(pack.price)}`}</button>
          <button class="btn btn-outline" type="button" id="modalCustomizeBtn">Customize in Studio</button>
        </div>
      </div>
    </div>
  `;
  $('#modalAddBtn').addEventListener('click', () => {
    if (pack.isFree) {
      closeAllOverlays();
      $('#downloadFreeStickersBtn').click();
    } else {
      addToCart(pack.id, true);
    }
  });
  $('#modalCustomizeBtn').addEventListener('click', () => {
    closeAllOverlays();
    const mapped = ['18-20', '20-25', '25-30', '30-35', '35-40'].includes(pack.category)
      ? pack.id
      : 'pack-20-25';
    state.studioPackId = mapped;
    $('#styleSelect').value = mapped.replace('pack-', '');
    syncStudioPackButton();
    renderCanvas();
    location.hash = '#studio';
  });
  openModal('previewModal');
}

/* ── Live HTML5 Canvas Card Customizer ── */
function loadImage(src) {
  return new Promise((resolve) => {
    if (state.images[src]) return resolve(state.images[src]);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      state.images[src] = img;
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function getCanvasSize() {
  if (state.ratio === '9:16') return { w: 1080, h: 1920, label: '1080 × 1920 px · Story Card' };
  if (state.ratio === '16:9') return { w: 1280, h: 720, label: '1280 × 720 px · LinkedIn / Banner' };
  return { w: 1080, h: 1080, label: '1080 × 1080 px · Square Card' };
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = String(text || '').split(/\s+/);
  let line = '';
  let curY = y;
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, curY);
      line = words[i];
      curY += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, curY);
  return curY;
}

function drawCoverImage(ctx, img, dx, dy, dw, dh) {
  const ir = img.width / img.height;
  const dr = dw / dh;
  let sx = 0, sy = 0, sw = img.width, sh = img.height;
  if (ir > dr) {
    sw = img.height * dr;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / dr;
    sy = (img.height - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

async function renderCanvas(targetCanvas = $('#cardCanvas'), forceWatermark = null) {
  const pack = PACKS.find((p) => p.id === state.studioPackId) || PACKS[1];
  const { w, h, label } = getCanvasSize();
  const recipient = $('#recipientInput').value.trim() || 'Dear Friend';
  const message = $('#messageInput').value.trim() || 'Wishing you a joyful, bold, and peaceful 2027.';
  const sender = $('#senderInput').value.trim() || 'Warmly';
  const watermark = forceWatermark !== null ? forceWatermark : $('#watermarkToggle').checked;

  targetCanvas.width = w;
  targetCanvas.height = h;
  const ctx = targetCanvas.getContext('2d');
  const t = pack.theme;

  // Base background
  ctx.fillStyle = t.bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle double letterpress frame
  const pad = Math.round(Math.min(w, h) * 0.042);
  ctx.strokeStyle = t.dark ? 'rgba(216,180,103,0.45)' : 'rgba(25,22,20,0.16)';
  ctx.lineWidth = 2;
  ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);

  ctx.strokeStyle = t.dark ? 'rgba(216,180,103,0.22)' : 'rgba(158,118,40,0.28)';
  ctx.lineWidth = 1;
  ctx.strokeRect(pad + 10, pad + 10, w - (pad + 10) * 2, h - (pad + 10) * 2);

  const img = await loadImage(pack.image);

  if (state.ratio === '16:9') {
    // Split horizontal layout
    const artSize = h - pad * 2 - 64;
    const artX = pad + 36;
    const artY = pad + 32;
    if (img) {
      ctx.save();
      drawRoundedRect(ctx, artX, artY, artSize, artSize, 16);
      ctx.clip();
      drawCoverImage(ctx, img, artX, artY, artSize, artSize);
      ctx.restore();
    }
    const tx = artX + artSize + 56;
    const maxW = w - tx - pad - 44;

    ctx.fillStyle = t.accent;
    ctx.font = '700 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('HAPPY NEW YEAR', tx, artY + 66);

    ctx.fillStyle = t.ink;
    ctx.font = 'italic 400 132px "Instrument Serif", Georgia, serif';
    ctx.fillText('2027', tx, artY + 190);

    ctx.fillStyle = t.foil;
    ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`For ${recipient}`, tx, artY + 250);

    ctx.fillStyle = t.muted;
    ctx.font = '400 24px "Plus Jakarta Sans", sans-serif';
    const lastY = wrapText(ctx, message, tx, artY + 310, maxW, 38);

    ctx.fillStyle = t.ink;
    ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`— ${sender}`, tx, Math.min(h - pad - 60, lastY + 72));
  } else if (state.ratio === '9:16') {
    // Tall Story layout
    const artSize = w - pad * 2 - 96;
    const artX = (w - artSize) / 2;
    const artY = pad + 110;

    ctx.textAlign = 'center';
    ctx.fillStyle = t.accent;
    ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`EDITION ${pack.age.toUpperCase()}`, w / 2, pad + 72);

    if (img) {
      ctx.save();
      drawRoundedRect(ctx, artX, artY, artSize, artSize, 22);
      ctx.clip();
      drawCoverImage(ctx, img, artX, artY, artSize, artSize);
      ctx.restore();
    }

    const base = artY + artSize + 125;
    ctx.fillStyle = t.accent;
    ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('HAPPY NEW YEAR', w / 2, base);

    ctx.fillStyle = t.ink;
    ctx.font = 'italic 400 210px "Instrument Serif", Georgia, serif';
    ctx.fillText('2027', w / 2, base + 190);

    ctx.fillStyle = t.foil;
    ctx.font = '600 32px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`For ${recipient}`, w / 2, base + 270);

    ctx.fillStyle = t.muted;
    ctx.font = '400 30px "Plus Jakarta Sans", sans-serif';
    const lastY = wrapText(ctx, message, w / 2, base + 345, w - 180, 48);

    ctx.fillStyle = t.ink;
    ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`— ${sender}`, w / 2, Math.min(h - pad - 96, lastY + 88));
    ctx.textAlign = 'left';
  } else {
    // Classic Square 1:1 editorial card
    const artSize = Math.round(w * 0.48);
    const artX = (w - artSize) / 2;
    const artY = pad + 44;

    if (img) {
      ctx.save();
      drawRoundedRect(ctx, artX, artY, artSize, artSize, 16);
      ctx.clip();
      drawCoverImage(ctx, img, artX, artY, artSize, artSize);
      ctx.restore();
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = t.accent;
    ctx.font = '700 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('HAPPY NEW YEAR', w / 2, artY + artSize + 62);

    ctx.fillStyle = t.ink;
    ctx.font = 'italic 400 124px "Instrument Serif", Georgia, serif';
    ctx.fillText('2027', w / 2, artY + artSize + 168);

    ctx.fillStyle = t.foil;
    ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`For ${recipient}`, w / 2, artY + artSize + 220);

    ctx.fillStyle = t.muted;
    ctx.font = '400 22px "Plus Jakarta Sans", sans-serif';
    const lastY = wrapText(ctx, message, w / 2, artY + artSize + 270, w - 200, 34);

    ctx.fillStyle = t.ink;
    ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`— ${sender}`, w / 2, Math.min(h - pad - 54, lastY + 58));
    ctx.textAlign = 'left';
  }

  // Optional subtle free watermark credit
  if (watermark) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = t.dark ? 'rgba(246,240,230,0.62)' : 'rgba(25,22,20,0.48)';
    ctx.font = '600 17px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Made free on utsav27.shop · Unlock clean HD pack', w / 2, h - pad - 18);
    ctx.restore();
  }

  if (targetCanvas === $('#cardCanvas')) {
    $('#canvasMeta').textContent = label;
    $('#watermarkStatus').textContent = watermark
      ? 'Free watermark enabled (₹0)'
      : 'Clean HD export preview';
  }
}

function syncStudioPackButton() {
  const pack = PACKS.find((p) => p.id === state.studioPackId);
  if (!pack) return;
  $('#addStudioPackBtn').textContent = `Add ${pack.title} to Bag — ${formatINR(pack.price)}`;
}

function initStudio() {
  $('#styleSelect').addEventListener('change', (e) => {
    state.studioPackId = 'pack-' + e.target.value;
    syncStudioPackButton();
    renderCanvas();
  });

  $$('#ratioGroup button').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.ratio = btn.dataset.ratio;
      $$('#ratioGroup button').forEach((b) => b.classList.toggle('active', b === btn));
      renderCanvas();
    });
  });

  ['#recipientInput', '#messageInput', '#senderInput', '#watermarkToggle'].forEach((sel) => {
    $(sel).addEventListener('input', () => renderCanvas());
    $(sel).addEventListener('change', () => renderCanvas());
  });

  $('#downloadCardBtn').addEventListener('click', async () => {
    await renderCanvas();
    const canvas = $('#cardCanvas');
    canvas.toBlob((blob) => {
      if (!blob) return;
      triggerDownload(blob, `utsav-2027-${state.studioPackId}-${state.ratio.replace(':', 'x')}.png`);
      showToast('Downloaded your 2027 greeting card PNG');
    }, 'image/png');
  });

  $('#downloadTrackerBtn').addEventListener('click', () => {
    const pack = PACKS.find((p) => p.id === state.studioPackId) || PACKS[1];
    const html = buildTrackerHTML(pack);
    triggerDownload(new Blob([html], { type: 'text/html;charset=utf-8' }), `utsav-2027-tracker-${pack.age}.html`);
    showToast('Downloaded 1-page printable tracker (Cmd/Ctrl+P for PDF)');
  });

  $('#addStudioPackBtn').addEventListener('click', () => addToCart(state.studioPackId, true));
  syncStudioPackButton();
  renderCanvas();
}

/* ── Asset Generators (Tracker HTML, Emoji SVG, Free Sticker Sheet) ── */
function buildTrackerHTML(pack) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${pack.trackerTitle}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background:#faf7f2; color:#191614; margin:0; padding:32px; }
  .sheet { max-width:780px; margin:0 auto; background:#fff; border:1px solid #ddd6ca; border-radius:12px; padding:36px 40px; }
  header { border-bottom:2px solid #191614; padding-bottom:14px; margin-bottom:24px; display:flex; justify-content:space-between; align-items:flex-end; }
  h1 { font-family:Georgia, serif; font-size:30px; margin:0; font-weight:400; }
  .tag { font-size:12px; text-transform:uppercase; letter-spacing:0.1em; color:#c44527; font-weight:700; }
  .grid { display:grid; grid-template-columns:1fr 1fr; gap:18px; }
  .box { border:1px solid #e2dbd0; border-radius:8px; padding:16px; min-height:150px; }
  .box h2 { font-size:13px; text-transform:uppercase; letter-spacing:0.06em; margin:0 0 12px; color:#c44527; }
  .line { border-bottom:1px dashed #cfc7ba; height:28px; }
  .footer { margin-top:24px; font-size:11.5px; color:#6c645b; display:flex; justify-content:space-between; }
  @media print { body { background:#fff; padding:0; } .sheet { border:none; } }
</style>
</head>
<body>
  <div class="sheet">
    <header>
      <div>
        <div class="tag">Utsav ’27 · ${pack.age} Edition</div>
        <h1>${pack.trackerTitle}</h1>
      </div>
      <div style="font-size:12px; color:#6c645b;">Print or save as PDF</div>
    </header>
    <div class="grid">
      ${pack.trackerSections.map((sec) => `
        <div class="box">
          <h2>${sec}</h2>
          <div class="line"></div>
          <div class="line"></div>
          <div class="line"></div>
          <div class="line"></div>
        </div>
      `).join('')}
    </div>
    <div class="footer">
      <span>Word for 2027: ________________________</span>
      <span>Utsav ’27 Digital Pack</span>
    </div>
  </div>
</body>
</html>`;
}

function buildEmojiSheetSVG(pack) {
  const cells = pack.emojis.map((em, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const x = 60 + col * 145;
    const y = 110 + row * 145;
    return `
      <rect x="${x}" y="${y}" width="120" height="120" rx="22" fill="${pack.theme.panel}" stroke="#dfd6c9" stroke-width="2" />
      <text x="${x + 60}" y="${y + 78}" font-size="56" text-anchor="middle">${em}</text>
    `;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="680" height="430" viewBox="0 0 680 430">
    <rect width="680" height="430" fill="${pack.theme.bg}" />
    <text x="60" y="64" font-family="Georgia, serif" font-size="30" fill="${pack.theme.ink}">${pack.title} — Custom 2027 Emoji Set</text>
    ${cells}
  </svg>`;
}

/* ── Minimal Zero-Dependency ZIP Packager (Store + CRC32) ── */
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function createZipBlob(files) {
  const enc = new TextEncoder();
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  files.forEach(({ name, data }) => {
    const nameBytes = enc.encode(name);
    const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
    const crc = crc32(bytes);
    const size = bytes.length;

    const lh = new ArrayBuffer(30);
    const lv = new DataView(lh);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0, true);
    lv.setUint16(8, 0, true); // store
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localParts.push(new Uint8Array(lh), nameBytes, bytes);

    const ch = new ArrayBuffer(46);
    const cv = new DataView(ch);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralParts.push(new Uint8Array(ch), nameBytes);

    offset += 30 + nameBytes.length + size;
  });

  const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
  const eocd = new ArrayBuffer(22);
  const ev = new DataView(eocd);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  return new Blob([...localParts, ...centralParts, new Uint8Array(eocd)], { type: 'application/zip' });
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

async function downloadOrderZip(orderPacks, licenseCode) {
  const enc = new TextEncoder();
  const files = [];

  // Render clean un-watermarked HD card using offscreen canvas
  const offCanvas = document.createElement('canvas');
  const prevPackId = state.studioPackId;
  state.studioPackId = orderPacks[0].id === 'pack-mega' || orderPacks[0].id === 'pack-bulk'
    ? 'pack-20-25'
    : orderPacks[0].id;
  await renderCanvas(offCanvas, false);
  state.studioPackId = prevPackId;

  const cardBlob = await new Promise((res) => offCanvas.toBlob(res, 'image/png'));
  if (cardBlob) {
    files.push({
      name: 'utsav-2027-hd-card.png',
      data: new Uint8Array(await cardBlob.arrayBuffer())
    });
  }

  // Include sticker sheet asset
  try {
    const stickerRes = await fetch('assets/stickers.jpg');
    if (stickerRes.ok) {
      files.push({
        name: 'whatsapp-stickers-2027.jpg',
        data: new Uint8Array(await stickerRes.arrayBuffer())
      });
    }
  } catch { /* ignore if offline */ }

  // Per-pack artwork, tracker, and emoji SVG
  for (const pack of orderPacks) {
    files.push({
      name: `${pack.id}/resolution-tracker-2027.html`,
      data: enc.encode(buildTrackerHTML(pack))
    });
    files.push({
      name: `${pack.id}/custom-emojis-2027.svg`,
      data: enc.encode(buildEmojiSheetSVG(pack))
    });
    try {
      const artRes = await fetch(pack.image);
      if (artRes.ok) {
        files.push({
          name: `${pack.id}/artwork-square.jpg`,
          data: new Uint8Array(await artRes.arrayBuffer())
        });
      }
    } catch { /* ignore */ }
  }

  const readme = [
    `UTSAV '27 — DIGITAL ORDER FULFILLMENT`,
    `License / Order ID: ${licenseCode}`,
    `Packs Included: ${orderPacks.map((p) => `${p.title} (${p.age})`).join(', ')}`,
    `Buy 1, Gift 1 Free: ${state.giftFree ? `Active (${state.giftRecipient || '1 Bonus Copy Included'})` : 'Not selected'}`,
    ``,
    `HOW TO USE:`,
    `1. Share utsav-2027-hd-card.png directly on WhatsApp, Instagram, or LinkedIn.`,
    `2. Import whatsapp-stickers-2027.jpg into WhatsApp Sticker Maker / Telegram.`,
    `3. Open resolution-tracker-2027.html in any browser and press Print -> Save as PDF.`,
    `4. Bulk/Corporate buyers (${PAYMENT_CONFIG.merchantName}): licensed for 25-50 team/client cards.`
  ].join('\n');

  files.push({ name: 'LICENSE_AND_README.txt', data: enc.encode(readme) });

  const zipBlob = createZipBlob(files);
  triggerDownload(zipBlob, `utsav-2027-bundle-${licenseCode}.zip`);
}

/* ── Instant UPI Checkout Modal ── */
function openCheckoutModal() {
  if (state.cart.length === 0) return;
  const subtotal = getCartSubtotal();
  const body = $('#checkoutBody');
  $('#checkoutTitle').textContent = 'Instant UPI Checkout';

  body.innerHTML = `
    <div class="demo-note">
      <strong>Demo Checkout Mode:</strong> No real money is charged. Connect live Razorpay, Cashfree, or Cosmofeed keys inside <code>PAYMENT_CONFIG</code> in <code>app.js</code>.
    </div>
    <div class="qr-box">
      <svg viewBox="0 0 80 80" aria-label="Sample UPI QR code">
        <rect width="80" height="80" fill="#fff"/>
        <rect x="6" y="6" width="22" height="22" fill="none" stroke="#191614" stroke-width="4"/>
        <rect x="13" y="13" width="8" height="8" fill="#191614"/>
        <rect x="52" y="6" width="22" height="22" fill="none" stroke="#191614" stroke-width="4"/>
        <rect x="59" y="13" width="8" height="8" fill="#191614"/>
        <rect x="6" y="52" width="22" height="22" fill="none" stroke="#191614" stroke-width="4"/>
        <rect x="13" y="59" width="8" height="8" fill="#191614"/>
        <rect x="36" y="10" width="6" height="6" fill="#191614"/>
        <rect x="36" y="24" width="6" height="12" fill="#191614"/>
        <rect x="36" y="44" width="12" height="6" fill="#191614"/>
        <rect x="54" y="40" width="8" height="8" fill="#191614"/>
        <rect x="64" y="56" width="8" height="16" fill="#191614"/>
        <rect x="40" y="62" width="14" height="8" fill="#191614"/>
      </svg>
      <div>
        <strong class="tabular" style="font-size:20px; display:block;">${formatINR(subtotal)}</strong>
        <span style="font-size:12.5px; color:var(--ink-muted);">UPI ID: ${PAYMENT_CONFIG.upiId}</span><br />
        <span style="font-size:12px; color:var(--forest); font-weight:600;">ZIP downloads in ~10 seconds</span>
      </div>
    </div>

    <label style="font-size:12px; font-weight:700; text-transform:uppercase; letter-spacing:0.06em; color:var(--ink-soft);">Choose UPI App</label>
    <div class="upi-apps" id="upiApps">
      ${['GPay', 'PhonePe', 'Paytm', 'BHIM'].map((app) => `
        <button type="button" class="upi-app ${state.selectedUpi === app ? 'active' : ''}" data-upi="${app}">${app}</button>
      `).join('')}
    </div>

    <div class="field" style="margin-bottom:18px;">
      <label for="buyerEmail">Email or WhatsApp for Backup Link</label>
      <input id="buyerEmail" type="email" placeholder="you@example.com" />
    </div>

    <button class="btn btn-accent btn-full btn-lg" id="confirmDemoPayBtn" type="button">
      Complete ${state.selectedUpi} Payment — ${formatINR(subtotal)}
    </button>
  `;

  body.querySelectorAll('[data-upi]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.selectedUpi = btn.dataset.upi;
      body.querySelectorAll('[data-upi]').forEach((b) => b.classList.toggle('active', b === btn));
      $('#confirmDemoPayBtn').textContent = `Complete ${state.selectedUpi} Payment — ${formatINR(subtotal)}`;
    });
  });

  $('#confirmDemoPayBtn').addEventListener('click', () => renderOrderSuccess());
  openModal('checkoutModal');
}

function renderOrderSuccess() {
  const orderPacks = state.cart.map((c) => PACKS.find((p) => p.id === c.id)).filter(Boolean);
  const licenseCode = 'U27-' + Math.random().toString(36).slice(2, 8).toUpperCase();
  const giftShareText = encodeURIComponent(
    `Happy New Year 2027! I unlocked an Utsav '27 pack — here's your free bonus greeting card & sticker pack: ${PAYMENT_CONFIG.siteUrl}?ref=${licenseCode}`
  );

  $('#checkoutTitle').textContent = 'Order Unlocked!';
  $('#checkoutBody').innerHTML = `
    <div class="success-banner">
      <strong>Payment Verified · ${licenseCode}</strong>
      <span>Your HD greeting card, sticker sheet, custom emojis &amp; printable 2027 tracker are packaged and ready.</span>
    </div>
    <button class="btn btn-primary btn-full btn-lg" id="downloadZipBtn" type="button" style="margin-bottom:12px;">
      Download Complete .ZIP Bundle
    </button>
    <a class="btn btn-outline btn-full" href="https://wa.me/?text=${giftShareText}" target="_blank" rel="noopener noreferrer" style="margin-bottom:12px;">
      Share Gift 1 Free on WhatsApp
    </a>
    <p style="font-size:12.5px; color:var(--ink-muted); margin:8px 0 0; text-align:center;">
      ${state.giftFree ? `Gift copy reserved${state.giftRecipient ? ' for ' + escapeHtml(state.giftRecipient) : ''}.` : 'Thank you for celebrating 2027 with us.'}
    </p>
  `;

  $('#downloadZipBtn').addEventListener('click', async () => {
    const btn = $('#downloadZipBtn');
    btn.disabled = true;
    btn.textContent = 'Packaging .ZIP...';
    await downloadOrderZip(orderPacks, licenseCode);
    btn.disabled = false;
    btn.textContent = 'Download Complete .ZIP Bundle Again';
    showToast('Downloaded your 2027 pack .ZIP bundle');
  });

  state.cart = [];
  updateCartUI();
}

/* ── Profit & Volume Estimator ── */
function updateCalculator() {
  const visitors = Number($('#visitorsRange').value);
  const conv = Number($('#convRange').value);
  const avgPrice = Number($('#avgPriceRange').value);
  const bulk = Number($('#bulkCountRange').value);
  const feePct = Number($('#feeRange').value);

  const soloOrders = Math.round(visitors * (conv / 100));
  const soloRev = soloOrders * avgPrice;
  const bulkRev = bulk * 999;
  const gross = soloRev + bulkRev;
  const fee = gross * (feePct / 100);
  const net = gross - fee;
  const margin = gross > 0 ? (net / gross) * 100 : 0;

  $('#visitorsVal').textContent = visitors.toLocaleString('en-IN');
  $('#convVal').textContent = conv.toFixed(1) + '%';
  $('#avgPriceVal').textContent = formatINR(avgPrice);
  $('#bulkCountVal').textContent = String(bulk);
  $('#feeVal').textContent = feePct.toFixed(1) + '%';

  $('#netProfitOut').textContent = formatINR(net);
  $('#marginOut').textContent = `${margin.toFixed(1)}% margin`;
  $('#grossOut').textContent = formatINR(gross);
  $('#feeOut').textContent = formatINR(fee);
  $('#soloCountLabel').textContent = `Solo Orders (${soloOrders.toLocaleString('en-IN')})`;
  $('#soloRevOut').textContent = formatINR(soloRev);
  $('#bulkCountLabel').textContent = `Bulk Orders (${bulk})`;
  $('#bulkRevOut').textContent = formatINR(bulkRev);

  const soloPct = gross > 0 ? ((soloRev * (1 - feePct / 100)) / gross) * 100 : 0;
  const bulkPct = gross > 0 ? ((bulkRev * (1 - feePct / 100)) / gross) * 100 : 0;
  const feeBarPct = gross > 0 ? feePct : 0;

  $('#barSolo').style.width = `${soloPct}%`;
  $('#barBulk').style.width = `${bulkPct}%`;
  $('#barFee').style.width = `${feeBarPct}%`;
}

function initCalculator() {
  ['#visitorsRange', '#convRange', '#avgPriceRange', '#bulkCountRange', '#feeRange'].forEach((sel) => {
    $(sel).addEventListener('input', () => {
      $$('.preset-btn').forEach((b) => b.classList.remove('active'));
      updateCalculator();
    });
  });

  $$('.preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = CALC_PRESETS[btn.dataset.preset];
      if (!preset) return;
      $('#visitorsRange').value = preset.visitors;
      $('#convRange').value = preset.conv;
      $('#avgPriceRange').value = preset.avgPrice;
      $('#bulkCountRange').value = preset.bulk;
      $('#feeRange').value = preset.fee;
      $$('.preset-btn').forEach((b) => b.classList.toggle('active', b === btn));
      updateCalculator();
    });
  });

  updateCalculator();
}

/* ── 7-Day Sprint Playbook ── */
function renderSprint() {
  const list = $('#sprintDayList');
  list.innerHTML = SPRINT_DAYS.map((d, idx) => `
    <button type="button" class="day-btn ${idx === state.activeSprintIdx ? 'active' : ''}" data-day-idx="${idx}" role="tab" aria-selected="${idx === state.activeSprintIdx}">
      <div>
        <strong>${d.day}</strong>
        <small>${d.title}</small>
      </div>
      <span class="phase-label">${d.phase}</span>
    </button>
  `).join('');

  list.querySelectorAll('[data-day-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeSprintIdx = Number(btn.dataset.dayIdx);
      renderSprint();
    });
  });

  const active = SPRINT_DAYS[state.activeSprintIdx];
  $('#sprintDetail').innerHTML = `
    <span class="section-kicker" style="margin-bottom:4px; display:block;">${active.day} · ${active.phase} Focus</span>
    <h3>${active.title}</h3>
    <div class="sprint-meta-row">
      <div><span>Format</span><strong>${active.format}</strong></div>
      <div><span>Goal</span><strong>${active.goal}</strong></div>
      <div><span>Call to Action</span><strong>${active.cta}</strong></div>
    </div>
    <strong style="font-size:12px; text-transform:uppercase; letter-spacing:0.08em; color:var(--ink-muted);">Ready-to-Post Hook &amp; Script</strong>
    <div class="sprint-script">${escapeHtml(active.script)}</div>
    <button class="btn btn-outline btn-sm" type="button" id="copyScriptBtn">Copy Script</button>
  `;

  $('#copyScriptBtn').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(active.script);
      showToast(`Copied ${active.day} script`);
    } catch {
      showToast('Copy ready — select text above');
    }
  });
}

/* ── Free Drop Actions ── */
function initFreeDrop() {
  $('#downloadFreeStickersBtn').addEventListener('click', async () => {
    const res = await fetch('assets/stickers.jpg');
    const blob = await res.blob();
    triggerDownload(blob, 'utsav-2027-free-stickers.jpg');
    showToast('Downloaded free 2027 sticker sheet');
  });

  $('#whatsappShareBtn').addEventListener('click', () => {
    const text = encodeURIComponent(
      `Grab 3 free New Year 2027 WhatsApp stickers + custom wish cards made for your age (₹49–₹299): ${PAYMENT_CONFIG.siteUrl}`
    );
    window.open(`https://wa.me/?text=${text}`, '_blank', 'noopener,noreferrer');
  });

  $('#copyShareLinkBtn').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(PAYMENT_CONFIG.siteUrl);
      showToast(`Copied ${PAYMENT_CONFIG.siteUrl}`);
    } catch {
      showToast(PAYMENT_CONFIG.siteUrl);
    }
  });
}

/* ── Escaping Helpers ── */
function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function escapeAttr(str) {
  return escapeHtml(str);
}

/* ── Boot ── */
function init() {
  initFilters();
  renderCatalog();
  updateCartUI();
  initStudio();
  initFreeDrop();
  initCalculator();
  renderSprint();

  $('#openCartBtn').addEventListener('click', openCartDrawer);
  $('#closeCartBtn').addEventListener('click', closeAllOverlays);
  $('#backdrop').addEventListener('click', closeAllOverlays);
  $('#checkoutBtn').addEventListener('click', openCheckoutModal);

  $$('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', closeAllOverlays);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAllOverlays();
  });
}

init();
