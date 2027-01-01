import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.1.0/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged
} from 'https://www.gstatic.com/firebasejs/11.1.0/firebase-auth.js';

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));
const formatINR = (num) => '₹' + Math.round(num).toLocaleString('en-IN');

function escapeHtml(str) {
  return String(str || '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function showToast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.remove('show'), 2800);
}

// Persistent device token (used purely as a server-hashed anti-abuse lock for 1 free sticker per person)
function getOrCreateDeviceId() {
  try {
    let id = localStorage.getItem('u27_dev_id');
    if (!id || id.length < 16) {
      const bytes = new Uint8Array(18);
      crypto.getRandomValues(bytes);
      id = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
      localStorage.setItem('u27_dev_id', id);
    }
    return id;
  } catch {
    return 'fallback-' + Math.random().toString(36).slice(2, 18);
  }
}

const state = {
  packs: [],
  wishes: [],
  foldedCards: [],
  reels: [],
  wishFilter: 'all',
  wishLang: 'both',
  showAllWishes: false,
  upi: { upiId: 'srijanbajpai24@ybl', merchantName: 'Utsav 27 Studio' },
  filter: 'all',
  cart: [],
  giftFree: true,
  giftRecipient: '',
  ratio: '1:1',
  studioPackId: 'pack-20-25',
  images: {},
  auth: null,
  user: null,
  isAdmin: false,
  sharedChannel: '',
  deviceId: getOrCreateDeviceId()
};

const CALC_PRESETS = {
  organic: { visitors: 5000, conv: 4, avgPrice: 99, bulk: 20, fee: 0 },
  viral: { visitors: 20000, conv: 3.5, avgPrice: 129, bulk: 45, fee: 0 },
  b2b: { visitors: 12000, conv: 4.5, avgPrice: 149, bulk: 90, fee: 0 }
};

async function apiFetch(url, options = {}, retried = false) {
  const headers = { ...(options.headers || {}) };
  if (state.user) {
    const idToken = await state.user.getIdToken(retried);
    headers.Authorization = `Bearer ${idToken}`;
  }
  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  const res = await fetch(url, { ...options, headers });
  if (res.status === 401 && state.user && !retried) {
    return apiFetch(url, options, true);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

/* ── Firebase Auth (Google Sign-In via signInWithPopup ONLY) ── */
function ensureLocalhostForAuth() {
  const u = new URL(window.location.href);
  if (u.hostname === '127.0.0.1') {
    u.hostname = 'localhost';
    window.location.replace(u.toString());
    return true;
  }
  return false;
}

async function promptGoogleSignIn() {
  if (!state.auth) {
    showToast('Authentication is still initializing. Please wait a second.');
    return null;
  }
  if (ensureLocalhostForAuth()) return null;

  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const cred = await signInWithPopup(state.auth, provider);
    showToast(`Signed in as ${cred.user.email}`);
    return cred.user;
  } catch (err) {
    const code = err?.code || '';
    if (
      window.self !== window.top ||
      ['auth/popup-blocked', 'auth/popup-closed-by-user', 'auth/cancelled-popup-request', 'auth/unauthorized-domain'].includes(code)
    ) {
      const box = $('#claimResult');
      if (box) {
        box.style.display = 'block';
        box.className = 'claim-result err';
        box.innerHTML = `Sign-in popup could not complete (${escapeHtml(code || 'blocked')}). <a class="inline-browser-fallback" href="${escapeHtml(window.location.href)}" target="_blank" rel="noopener noreferrer">Open in Browser to Sign In</a>`;
      }
      showToast('Open the app in a full browser tab to sign in with Google.');
    } else {
      showToast(err.message || 'Google Sign-In failed.');
    }
    return null;
  }
}

async function refreshAccountStatus() {
  if (!state.user) {
    state.isAdmin = false;
    state.referral = null;
    $('#authBtn').textContent = 'Sign in';
    $('#myOrdersBtn').style.display = 'none';
    $('#adminBtn').style.display = 'none';
    $('#claimSubmitBtn').textContent = 'Sign in & Claim 1 Free Sticker';
    const refBox = $('#referralBox');
    if (refBox) refBox.style.display = 'none';
    const cmPrice = $('#cardsMegaPriceLabel');
    const cmBtn = $('#buyCardsMegaBtn');
    const cmTop = $('#buyCardsMegaTopBtn');
    if (cmPrice) cmPrice.textContent = '₹79';
    if (cmBtn) cmBtn.textContent = 'Buy All Cards & Flip Pack — ₹79';
    if (cmTop) cmTop.textContent = 'Buy Cards Mega — ₹79';
    return;
  }

  $('#authBtn').textContent = state.user.email.split('@')[0].slice(0, 12) + ' · Out';
  $('#myOrdersBtn').style.display = 'inline-flex';
  if (!$('#claimEmail').value) $('#claimEmail').value = state.user.email || '';
  $('#claimSubmitBtn').textContent = 'Claim 1 Free Sticker';

  try {
    const me = await apiFetch('/api/me');
    state.isAdmin = Boolean(me.isAdmin);
    state.referral = me.referral || null;
    $('#adminBtn').style.display = state.isAdmin ? 'inline-flex' : 'none';
    const cmPrice = $('#cardsMegaPriceLabel');
    const cmBtn = $('#buyCardsMegaBtn');
    const cmTop = $('#buyCardsMegaTopBtn');
    if (cmPrice) cmPrice.textContent = state.isAdmin ? '₹0' : '₹79';
    if (cmBtn) cmBtn.textContent = state.isAdmin ? 'Unlock All Cards Free (Admin)' : 'Buy All Cards & Flip Pack — ₹79';
    if (cmTop) cmTop.textContent = state.isAdmin ? 'Unlock Cards Free (Admin)' : 'Buy Cards Mega — ₹79';
    updateCartUI();
    if (me.freeSticker?.claimed && me.freeSticker.downloadUrl) {
      const box = $('#claimResult');
      box.style.display = 'block';
      box.className = 'claim-result ok';
      box.innerHTML = `
        <strong>Free Golden Firework sticker unlocked!</strong><br/>
        <a class="btn btn-primary btn-sm" style="margin-top:8px;" href="${escapeHtml(me.freeSticker.downloadUrl)}">Download Golden Firework PNG</a>
      `;
    }
    if (me.referral) {
      const refBox = $('#referralBox');
      refBox.style.display = 'block';
      refBox.innerHTML = `
        <strong>Your Referral Link (${me.referral.count} friend${me.referral.count === 1 ? '' : 's'} joined)</strong>
        <span style="color:var(--ink-soft);">Share this link — when 1 friend claims a free sticker, you unlock the exclusive <strong>Festive Auto</strong> 512×512 PNG!</span>
        <div class="referral-link-row">
          <input type="text" readonly value="${escapeHtml(me.referral.shareUrl)}" id="myRefLinkInput" />
          <button class="btn btn-outline btn-sm" type="button" id="copyMyRefBtn">Copy</button>
        </div>
        ${me.referral.bonusStickerUnlocked && me.referral.bonusDownloadUrl
          ? `<a class="btn btn-accent btn-sm" style="margin-top:8px;" href="${escapeHtml(me.referral.bonusDownloadUrl)}">Download Bonus Festive Auto PNG</a>`
          : ''}
      `;
      $('#copyMyRefBtn').addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(me.referral.shareUrl); } catch { /* ignore */ }
        showToast('Referral link copied!');
      });
    }
  } catch (err) {
    console.warn('Account status error:', err.message);
  }
}

/* ── Catalog ── */
function renderCatalog() {
  const grid = $('#packGrid');
  const filtered = state.filter === 'all'
    ? state.packs
    : state.packs.filter((p) => p.category === state.filter);

  grid.innerHTML = filtered.map((pack) => `
    <article class="pack-card ${pack.featured && state.filter === 'all' ? 'featured' : ''}" data-pack-id="${pack.id}">
      <div class="pack-media protected-wrap">
        <img class="protected-img" src="${pack.previewImage}" alt="${escapeHtml(pack.title)} watermarked preview" draggable="false" />
        ${pack.badge ? `<span class="pack-tag ${pack.badgeClass}">${escapeHtml(pack.badge)}</span>` : ''}
      </div>
      <div class="pack-body">
        <div class="pack-meta">
          <span class="pack-age">${escapeHtml(pack.age)} · ${escapeHtml(pack.rangeNote)}</span>
          <span class="pack-price tabular"><s>${formatINR(pack.mrp)}</s>${formatINR(pack.price)}</span>
        </div>
        <h3 class="pack-title">${escapeHtml(pack.title)}</h3>
        <p class="pack-vibe">${escapeHtml(pack.vibe)}</p>
        <ul class="pack-list">
          ${pack.items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
        </ul>
        <div class="pack-actions">
          <button class="btn btn-primary btn-sm" type="button" data-add-pack="${pack.id}">Buy · ${formatINR(pack.price)}</button>
          <button class="btn btn-outline btn-sm" type="button" data-preview-pack="${pack.id}">Preview</button>
        </div>
      </div>
    </article>
  `).join('');

  grid.querySelectorAll('[data-add-pack]').forEach((btn) => {
    btn.addEventListener('click', () => addToCart(btn.dataset.addPack, true));
  });
  grid.querySelectorAll('[data-preview-pack]').forEach((btn) => {
    btn.addEventListener('click', () => openPreviewModal(btn.dataset.previewPack));
  });
}

function initFilters() {
  $('#catalog .filter-bar').querySelectorAll('.filter-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      state.filter = tab.dataset.filter;
      $('#catalog .filter-bar').querySelectorAll('.filter-tab').forEach((t) => {
        const active = t === tab;
        t.classList.toggle('active', active);
        t.setAttribute('aria-selected', String(active));
      });
      renderCatalog();
    });
  });
}

/* ── 100 New Year 2027 Wishes & Blessing Cards Gallery (50 English + 50 Hindi) ── */
const WISH_CAT_LABELS = {
  happy: 'Happy',
  blessings: 'Blessings',
  enjoyable: 'Enjoyable',
  religious: 'Religious',
  unique: 'Simple & Unique'
};
const WISH_CAT_LABELS_HI = {
  happy: 'खुशियाँ',
  blessings: 'आशीर्वाद',
  enjoyable: 'मस्ती',
  religious: 'धार्मिक',
  unique: 'सरल व अनोखे'
};

function renderWishesGallery() {
  const grid = $('#wishesGrid');
  const moreRow = $('#wishesMoreRow');
  const toggleBtn = $('#toggleAllWishesBtn');
  if (!grid) return;

  const lang = state.wishLang; // 'en' | 'hi' | 'both'
  const isHi = lang === 'hi';
  const isBoth = lang === 'both';
  const labels = isHi ? WISH_CAT_LABELS_HI : WISH_CAT_LABELS;

  const filtered = state.wishFilter === 'all'
    ? state.wishes
    : state.wishes.filter((w) => w.category === state.wishFilter);

  const visible = state.wishFilter === 'all' && !state.showAllWishes
    ? filtered.slice(0, 12)
    : filtered;

  if (!visible.length) {
    grid.innerHTML = `<p style="grid-column:1/-1; color:var(--ink-muted);">Loading 150 New Year 2027 wishes &amp; blessing cards (EN, हिंदी &amp; Combined Both)…</p>`;
    if (moreRow) moreRow.style.display = 'none';
    return;
  }

  grid.innerHTML = visible.map((w) => {
    const title = isHi ? (w.titleHi || w.title) : w.title;
    const wish = isHi ? (w.wishHi || w.wish) : w.wish;
    const imgFront = isBoth ? (w.previewImageBoth || w.previewImage) : w.previewImage;
    const frontTag = isBoth ? 'EN+हिंदी' : (WISH_CAT_LABELS[w.category] || w.category);
    const backImg = w.previewImageHi || w.previewImage;
    const backTag = WISH_CAT_LABELS_HI[w.category] || w.category;
    const mediaHtml = `
      <div class="flip-scene ${isHi ? 'flipped' : ''}" data-card-flip="${escapeHtml(w.id)}">
        <div class="flip-inner">
          <div class="flip-face protected-wrap">
            <img class="protected-img" src="${escapeHtml(imgFront)}" alt="${escapeHtml(w.title)} front preview" draggable="false" />
            <span class="wish-cat-tag cat-${escapeHtml(w.category)}">${escapeHtml(frontTag)}</span>
          </div>
          <div class="flip-face flip-back protected-wrap">
            <img class="protected-img" src="${escapeHtml(backImg)}" alt="${escapeHtml(w.titleHi || w.title)} Hindi back preview" draggable="false" />
            <span class="wish-cat-tag cat-${escapeHtml(w.category)}">${escapeHtml(backTag)}</span>
          </div>
        </div>
        <button class="flip-pill-btn" type="button" data-quick-flip="${escapeHtml(w.id)}" aria-label="Flip card EN to Hindi">⇄ Flip Card</button>
      </div>`;
    return `
      <article class="wish-card-wrap">
        ${mediaHtml}
        <button class="wish-body-btn" type="button" data-open-wish="${escapeHtml(w.id)}">
          <h3 class="wish-title ${isHi ? 'hi' : ''}">${escapeHtml(title)}</h3>
          <p class="wish-snippet ${isHi ? 'hi' : ''}">${escapeHtml(isBoth ? (w.wish + ' — ' + (w.wishHi || '')) : wish)}</p>
        </button>
      </article>
    `;
  }).join('');

  grid.querySelectorAll('[data-open-wish]').forEach((el) => {
    el.addEventListener('click', () => openWishModal(el.dataset.openWish));
  });
  grid.querySelectorAll('[data-card-flip]').forEach((scene) => {
    scene.addEventListener('click', (e) => {
      if (e.target.closest('[data-quick-flip]')) return;
      scene.classList.toggle('flipped');
    });
  });
  grid.querySelectorAll('[data-quick-flip]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.dataset.quickFlip;
      const scene = grid.querySelector(`[data-card-flip="${id}"]`);
      if (scene) scene.classList.toggle('flipped');
    });
  });

  if (moreRow && toggleBtn) {
    if (state.wishFilter === 'all' && filtered.length > 12) {
      moreRow.style.display = 'flex';
      toggleBtn.textContent = state.showAllWishes
        ? (isHi ? 'कम कार्ड दिखाएँ' : 'Show Fewer Cards')
        : (isHi ? `सभी ${filtered.length} हिंदी कार्ड देखें` : isBoth ? `Show All ${filtered.length} Combined Cards` : `Show All ${filtered.length} Cards`);
    } else {
      moreRow.style.display = 'none';
    }
  }
}

function openWishModal(wishId, langOverride = null) {
  const wish = state.wishes.find((w) => w.id === wishId);
  if (!wish) return;
  const lang = langOverride || state.wishLang; // 'en' | 'hi' | 'both'
  const isHi = lang === 'hi';
  const isBoth = lang === 'both';
  const catLabel = (isHi ? WISH_CAT_LABELS_HI : WISH_CAT_LABELS)[wish.category] || wish.category;
  const title = isHi ? (wish.titleHi || wish.title) : wish.title;
  const eyebrow = isHi ? (wish.eyebrowHi || wish.eyebrow) : wish.eyebrow;

  const mediaBlock = isBoth
    ? `<img class="protected-img" src="${escapeHtml(wish.previewImageBoth || wish.previewImage)}" alt="${escapeHtml(wish.title)} combined EN+Hindi preview" draggable="false" />`
    : `<div class="flip-scene modal-size ${isHi ? 'flipped' : ''}" id="modalFlipScene">
         <div class="flip-inner">
           <div class="flip-face protected-wrap">
             <img class="protected-img" src="${escapeHtml(wish.previewImage)}" alt="${escapeHtml(wish.title)} English preview" draggable="false" />
           </div>
           <div class="flip-face flip-back protected-wrap">
             <img class="protected-img" src="${escapeHtml(wish.previewImageHi || wish.previewImage)}" alt="${escapeHtml(wish.titleHi || wish.title)} Hindi preview" draggable="false" />
           </div>
         </div>
       </div>
       <div style="text-align:center; margin-top:12px;">
         <button class="btn btn-outline btn-sm" type="button" id="modalFlipBtn">⇄ Flip Card (EN ⇄ हिंदी)</button>
       </div>`;

  const quoteHtml = isBoth
    ? `<blockquote class="wish-modal-quote">“${escapeHtml(wish.wish)}”<div style="margin-top:12px; padding-top:12px; border-top:1px solid var(--line); font-family:'Noto Serif Devanagari',serif; font-size:20px; line-height:1.45;">“${escapeHtml(wish.wishHi || '')}”</div></blockquote>`
    : `<blockquote class="wish-modal-quote ${isHi ? 'hi' : ''}">“${escapeHtml(isHi ? (wish.wishHi || wish.wish) : wish.wish)}”</blockquote>`;

  const copyPayload = isBoth ? `${wish.wish}\n\n${wish.wishHi || ''}` : isHi ? (wish.wishHi || wish.wish) : wish.wish;

  $('#previewTitle').textContent = isBoth ? `${wish.title} · EN + हिंदी` : `${title} · ${catLabel}`;
  $('#previewBody').innerHTML = `
    <div class="preview-layout">
      <div>
        ${mediaBlock}
        <p style="font-size:12px; color:var(--accent); font-weight:600; margin:10px 0 0; text-align:center;">
          Watermarked preview. All 150 clean HD cards (EN, हिंदी &amp; Combined Both) + 10 open booklets unlock in any pack ZIP.
        </p>
      </div>
      <div>
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
          <p style="margin:0; font-size:12px; color:var(--accent); font-weight:700; text-transform:uppercase; letter-spacing:0.08em;">
            ${escapeHtml(catLabel)} · ${escapeHtml(eyebrow)}
          </p>
          <div class="wish-lang-toggle" role="group" aria-label="Switch card view">
            <button class="wish-lang-btn ${lang === 'en' ? 'active' : ''}" type="button" data-modal-lang="en">EN</button>
            <button class="wish-lang-btn ${lang === 'hi' ? 'active' : ''}" type="button" data-modal-lang="hi">हिंदी</button>
            <button class="wish-lang-btn ${lang === 'both' ? 'active' : ''}" type="button" data-modal-lang="both">Both</button>
          </div>
        </div>
        ${quoteHtml}
        <div style="display:flex; gap:10px; flex-wrap:wrap; margin-top:16px;">
          <button class="btn btn-outline" type="button" id="copyWishTextBtn">${isBoth ? 'Copy Both Wishes' : isHi ? 'शुभकामना कॉपी करें' : 'Copy Wish Text'}</button>
          <button class="btn btn-accent" type="button" id="unlockAll50Btn">${state.isAdmin ? 'Free Admin Unlock' : 'Unlock All 150 HD'}</button>
        </div>
        <p style="font-size:12.5px; color:var(--ink-muted); margin:12px 0 0;">
          Every pack (from ₹49) includes 50 English + 50 हिंदी + 50 Combined EN+हिंदी cards, Hindu deity backgrounds, 10 folded open-booklet spreads, the 12-month 2027 calendar &amp; stickers!
        </p>
      </div>
    </div>
  `;
  $('#previewBody').querySelectorAll('[data-modal-lang]').forEach((btn) => {
    btn.addEventListener('click', () => openWishModal(wishId, btn.dataset.modalLang));
  });
  $('#modalFlipBtn')?.addEventListener('click', () => {
    document.getElementById('modalFlipScene')?.classList.toggle('flipped');
  });
  $('#modalFlipScene')?.addEventListener('click', () => {
    document.getElementById('modalFlipScene')?.classList.toggle('flipped');
  });
  $('#copyWishTextBtn').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(copyPayload); } catch { /* ignore */ }
    showToast(isBoth ? 'English + Hindi wish copied!' : isHi ? 'शुभकामना कॉपी हो गई!' : 'Wish text copied!');
  });
  $('#unlockAll50Btn').addEventListener('click', () => {
    closeAllOverlays();
    addToCart('pack-cards-mega', true);
  });
  openModal('previewModal');
}

function renderFoldedSpreads() {
  const grid = $('#foldedGrid');
  if (!grid || !state.foldedCards.length) return;
  grid.innerHTML = state.foldedCards.map((fc) => `
    <button class="folded-card" type="button" data-folded-id="${escapeHtml(fc.id)}">
      <div class="protected-wrap">
        <img class="protected-img" src="${escapeHtml(fc.previewImage)}" alt="${escapeHtml(fc.title)} folded spread preview" draggable="false" />
      </div>
      <div class="folded-card-meta">
        <strong>${escapeHtml(fc.title)}</strong>
        <span>${fc.kind === 'deity' ? 'Deity Booklet' : 'Festive Spread'} · EN + हिंदी</span>
      </div>
    </button>
  `).join('');
  grid.querySelectorAll('[data-folded-id]').forEach((btn) => {
    btn.addEventListener('click', () => openFoldedModal(btn.dataset.foldedId));
  });
}

function renderReelsSection() {
  const grid = $('#reelsGrid');
  if (!grid) return;
  if (!state.reels.length) {
    grid.innerHTML = `<p style="grid-column:1/-1; color:var(--ink-muted);">Loading 4 vertical New Year 2027 Reels…</p>`;
    return;
  }
  grid.innerHTML = state.reels.map((reel) => `
    <article class="reel-card">
      <div class="reel-media">
        <video
          controls
          playsinline
          preload="metadata"
          poster="${escapeHtml(reel.poster)}"
          controlsList="nodownload"
          aria-label="${escapeHtml(reel.title)} preview video"
        >
          <source src="${escapeHtml(reel.previewVideo)}" type="video/mp4" />
        </video>
        <span class="reel-badge">${escapeHtml(reel.vibe)}</span>
      </div>
      <div class="reel-body">
        <span class="reel-dur tabular">${escapeHtml(reel.duration)}</span>
        <h3 class="reel-title">${escapeHtml(reel.title)}</h3>
        <p class="reel-caption">${escapeHtml(reel.caption)}</p>
        <div class="reel-actions">
          <button class="btn btn-outline btn-sm" type="button" data-copy-reel="${escapeHtml(reel.id)}">Copy Caption &amp; Tags</button>
        </div>
      </div>
    </article>
  `).join('');

  grid.querySelectorAll('[data-copy-reel]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const reel = state.reels.find((r) => r.id === btn.dataset.copyReel);
      if (!reel) return;
      try {
        await navigator.clipboard.writeText(reel.caption);
      } catch {
        const ta = document.createElement('textarea');
        ta.value = reel.caption;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      const prev = btn.textContent;
      btn.textContent = 'Copied Caption!';
      showToast('Reel caption & hashtags copied!');
      setTimeout(() => { btn.textContent = prev; }, 1600);
    });
  });
}

function openFoldedModal(id) {
  const fc = state.foldedCards.find((x) => x.id === id);
  if (!fc) return;
  $('#previewTitle').textContent = `${fc.title} · Open Booklet`;
  $('#previewBody').innerHTML = `
    <div>
      <img class="protected-img" src="${escapeHtml(fc.previewImage)}" alt="${escapeHtml(fc.title)}" style="width:100%; border-radius:10px; border:1px solid var(--line);" draggable="false" />
      <blockquote class="wish-modal-quote" style="margin-top:16px;">
        “${escapeHtml(fc.enWish)}”
        <div style="margin-top:10px; padding-top:10px; border-top:1px solid var(--line); font-family:'Noto Serif Devanagari',serif; font-size:20px; line-height:1.45;">“${escapeHtml(fc.hiWish)}”</div>
      </blockquote>
      <div style="display:flex; gap:10px; flex-wrap:wrap;">
        <button class="btn btn-outline" type="button" id="copyFoldedBtn">Copy Both Wishes</button>
        <button class="btn btn-accent" type="button" id="unlockFoldedBtn">${state.isAdmin ? 'Unlock All Cards Free (Admin)' : 'Buy Cards Mega — ₹79'}</button>
      </div>
    </div>
  `;
  $('#copyFoldedBtn').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(`${fc.enWish}\n\n${fc.hiWish}`); } catch { /* ignore */ }
    showToast('English + Hindi wish copied!');
  });
  $('#unlockFoldedBtn').addEventListener('click', () => {
    closeAllOverlays();
    addToCart('pack-cards-mega', true);
  });
  openModal('previewModal');
}

function renderFlipShowcase() {
  const grid = $('#flipShowcaseGrid');
  if (!grid || !state.wishes.length) return;
  const picks = ['religious-01', 'religious-04', 'happy-01']
    .map((id) => state.wishes.find((w) => w.id === id))
    .filter(Boolean);

  grid.innerHTML = picks.map((w) => `
    <div class="flip-demo-card">
      <div class="flip-scene" data-demo-flip="${escapeHtml(w.id)}" role="button" tabindex="0" aria-label="Flip ${escapeHtml(w.title)} between English and Hindi">
        <div class="flip-inner">
          <div class="flip-face protected-wrap">
            <img class="protected-img" src="${escapeHtml(w.previewImage)}" alt="${escapeHtml(w.title)} English front" draggable="false" />
            <span class="wish-cat-tag cat-${escapeHtml(w.category)}">English</span>
          </div>
          <div class="flip-face flip-back protected-wrap">
            <img class="protected-img" src="${escapeHtml(w.previewImageHi || w.previewImage)}" alt="${escapeHtml(w.titleHi || w.title)} Hindi back" draggable="false" />
            <span class="wish-cat-tag cat-${escapeHtml(w.category)}">हिंदी</span>
          </div>
        </div>
        <button class="flip-pill-btn" type="button">⇄ Flip EN ⇄ हिंदी</button>
      </div>
      <div class="flip-demo-caption">
        <strong>${escapeHtml(w.title)}</strong>
        <span>Tap card to flip</span>
      </div>
    </div>
  `).join('');

  grid.querySelectorAll('[data-demo-flip]').forEach((scene) => {
    const flip = () => scene.classList.toggle('flipped');
    scene.addEventListener('click', flip);
    scene.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); }
    });
  });
}

function initWishesGallery() {
  const bar = $('#wishesFilterBar');
  if (!bar) return;
  bar.querySelectorAll('.filter-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      state.wishFilter = tab.dataset.wishFilter;
      bar.querySelectorAll('.filter-tab').forEach((t) => {
        const active = t === tab;
        t.classList.toggle('active', active);
        t.setAttribute('aria-selected', String(active));
      });
      renderWishesGallery();
    });
  });
  const langToggle = $('#wishLangToggle');
  if (langToggle) {
    langToggle.querySelectorAll('.wish-lang-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.wishLang = btn.dataset.wishLang;
        langToggle.querySelectorAll('.wish-lang-btn').forEach((b) => b.classList.toggle('active', b === btn));
        renderWishesGallery();
      });
    });
  }
  $('#flipAllDemoBtn')?.addEventListener('click', () => {
    const scenes = Array.from(document.querySelectorAll('#flipShowcaseGrid .flip-scene'));
    const shouldFlip = scenes.some((s) => !s.classList.contains('flipped'));
    scenes.forEach((s, i) => setTimeout(() => s.classList.toggle('flipped', shouldFlip), i * 110));
  });
  $('#flipAllGridBtn')?.addEventListener('click', () => {
    const scenes = Array.from(document.querySelectorAll('#wishesGrid .flip-scene'));
    const shouldFlip = scenes.some((s) => !s.classList.contains('flipped'));
    scenes.forEach((s, i) => setTimeout(() => s.classList.toggle('flipped', shouldFlip), Math.min(i * 45, 450)));
  });
  $('#toggleAllWishesBtn')?.addEventListener('click', () => {
    state.showAllWishes = !state.showAllWishes;
    renderWishesGallery();
  });
}

/* ── 2027 Printable Calendar Preview Grid ── */
function renderCalendarPeek() {
  const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const HL = new Set(['0-1', '0-26', '2-8', '3-22', '7-15', '8-5', '9-2', '9-10', '10-14', '11-25', '11-31']);
  const grid = $('#calMiniGrid');
  grid.innerHTML = MONTH_NAMES.map((m, mIdx) => {
    const first = new Date(2027, mIdx, 1).getDay();
    const total = new Date(2027, mIdx + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < first; i++) cells.push('<span></span>');
    for (let d = 1; d <= total; d++) {
      cells.push(`<span class="${HL.has(`${mIdx}-${d}`) ? 'hl' : ''}">${d}</span>`);
    }
    return `
      <div class="cal-mini-month">
        <h4>${m} 2027 <span>${String(mIdx + 1).padStart(2, '0')}</span></h4>
        <div class="cal-mini-dow"><span>S</span><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span></div>
        <div class="cal-mini-days">${cells.join('')}</div>
      </div>
    `;
  }).join('');
}

/* ── Cart Drawer ── */
function addToCart(packId, openDrawer = false) {
  const pack = state.packs.find((p) => p.id === packId);
  if (!pack) return;
  if (!state.cart.includes(packId)) state.cart.push(packId);
  updateCartUI();
  showToast(`Added ${pack.title} (${formatINR(pack.price)})`);
  if (openDrawer) openCartDrawer();
}

function removeFromCart(packId) {
  state.cart = state.cart.filter((id) => id !== packId);
  updateCartUI();
}

function getCartSubtotal() {
  return state.cart.reduce((sum, id) => {
    const p = state.packs.find((x) => x.id === id);
    return sum + (p ? p.price : 0);
  }, 0);
}

function updateCartUI() {
  $('#cartCount').textContent = String(state.cart.length);
  const body = $('#cartBody');
  const subtotal = getCartSubtotal();

  if (state.cart.length === 0) {
    body.innerHTML = `<div class="cart-empty"><p>Your bag is empty. Pick any 2027 pack (every pack includes the full 12-month 2027 calendar!).</p></div>`;
  } else {
    body.innerHTML = `
      ${state.cart.map((id) => {
        const p = state.packs.find((x) => x.id === id);
        if (!p) return '';
        return `
          <div class="cart-item">
            <img class="protected-img" src="${p.previewImage}" alt="${escapeHtml(p.title)}" draggable="false" />
            <div>
              <strong>${escapeHtml(p.title)}</strong>
              <small>${p.cardsOnly ? '150 Cards + 3D Flip + 10 Booklets' : `${escapeHtml(p.age)} · + 2027 Calendar`}</small>
              <div><button class="cart-remove" type="button" data-remove="${p.id}">Remove</button></div>
            </div>
            <strong class="tabular">${formatINR(p.price)}</strong>
          </div>
        `;
      }).join('')}
      <div class="cart-gift-box">
        <label style="display:flex; gap:10px; align-items:flex-start; cursor:pointer; font-size:13px;">
          <input id="giftFreeCheckbox" type="checkbox" ${state.giftFree ? 'checked' : ''} style="margin-top:3px;" />
          <span><strong style="color:var(--forest);">Buy 1, Gift 1 Free (₹0)</strong><br/>Include a bonus personal copy to share.</span>
        </label>
        ${state.giftFree ? `<input id="giftRecipientInput" type="text" placeholder="Friend's name (optional)" value="${escapeHtml(state.giftRecipient)}" style="margin-top:8px; width:100%; padding:8px 10px; border-radius:6px; border:1px solid rgba(31,74,59,0.25); background:#fff; font-size:13px;" />` : ''}
      </div>
    `;
    body.querySelectorAll('[data-remove]').forEach((b) => b.addEventListener('click', () => removeFromCart(b.dataset.remove)));
    $('#giftFreeCheckbox')?.addEventListener('change', (e) => { state.giftFree = e.target.checked; updateCartUI(); });
    $('#giftRecipientInput')?.addEventListener('input', (e) => { state.giftRecipient = e.target.value; });
  }

  $('#cartSubtotal').textContent = formatINR(subtotal);
  $('#cartTotal').textContent = state.isAdmin && state.cart.length > 0 ? '₹0 (Admin Free)' : formatINR(subtotal);
  $('#giftDiscountRow').style.display = state.cart.length > 0 && state.giftFree ? 'flex' : 'none';
  $('#checkoutBtn').disabled = state.cart.length === 0;
  $('#checkoutBtn').textContent = state.cart.length > 0
    ? (state.isAdmin
        ? 'Unlock All Packs Free (Admin)'
        : state.paymentMode === 'razorpay'
          ? `Pay ${formatINR(subtotal)} Instantly (UPI / Cards)`
          : `Pay ${formatINR(subtotal)} via ${state.upi.upiId}`)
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

/* ── Preview Modal ── */
function openPreviewModal(packId) {
  const pack = state.packs.find((p) => p.id === packId);
  if (!pack) return;
  $('#previewTitle').textContent = `${pack.title} · ${pack.age}`;
  $('#previewBody').innerHTML = `
    <div class="preview-layout">
      <div>
        <img class="protected-img" src="${pack.previewImage}" alt="${escapeHtml(pack.title)}" draggable="false" />
        <p style="font-size:12px; color:var(--accent); font-weight:600; margin:10px 0 0;">
          Watermarked preview only. Clean HD ZIP unlocks after UPI verification.
        </p>
      </div>
      <div>
        <p style="margin:0 0 6px; font-size:12.5px; color:var(--accent); font-weight:700; text-transform:uppercase;">${escapeHtml(pack.vibe)}</p>
        <p class="tabular" style="font-size:28px; font-weight:700; margin:0 0 12px;">
          ${formatINR(pack.price)} <s style="font-size:15px; color:var(--ink-muted);">${formatINR(pack.mrp)}</s>
        </p>
        <ul class="pack-list" style="margin-bottom:14px;">
          ${pack.items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
        </ul>
        <strong style="font-size:11.5px; text-transform:uppercase; letter-spacing:0.08em; color:var(--ink-muted);">Sample Emoji Set</strong>
        <div class="emoji-swatches">
          ${pack.emojis.slice(0, 8).map((em) => `<span class="emoji-chip">${em}</span>`).join('')}
        </div>
        <div style="display:flex; gap:10px; flex-wrap:wrap; margin-top:16px;">
          <button class="btn btn-accent" type="button" id="modalAddBtn">Buy Now — ${formatINR(pack.price)}</button>
          <button class="btn btn-outline" type="button" id="modalStudioBtn">Preview Card</button>
        </div>
      </div>
    </div>
  `;
  $('#modalAddBtn').addEventListener('click', () => addToCart(pack.id, true));
  $('#modalStudioBtn').addEventListener('click', () => {
    closeAllOverlays();
    const mapped = ['pack-18-20', 'pack-20-25', 'pack-25-30', 'pack-30-35', 'pack-35-40'].includes(pack.id) ? pack.id : 'pack-20-25';
    state.studioPackId = mapped;
    $('#styleSelect').value = mapped;
    syncStudioPackButton();
    renderCanvas();
    location.hash = '#studio';
  });
  openModal('previewModal');
}

/* ── Watermarked Live Card Studio ── */
function loadImage(src) {
  return new Promise((resolve) => {
    if (state.images[src]) return resolve(state.images[src]);
    const img = new Image();
    img.onload = () => { state.images[src] = img; resolve(img); };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function getCanvasSize() {
  if (state.ratio === '9:16') return { w: 1080, h: 1920, label: '1080 × 1920 px · Story Preview' };
  if (state.ratio === '16:9') return { w: 1280, h: 720, label: '1280 × 720 px · Banner Preview' };
  return { w: 1080, h: 1080, label: '1080 × 1080 px · Square Preview' };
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
    } else line = test;
  }
  if (line) ctx.fillText(line, x, curY);
  return curY;
}

async function renderCanvas() {
  const pack = state.packs.find((p) => p.id === state.studioPackId) || state.packs[1];
  if (!pack) return;
  const canvas = $('#cardCanvas');
  const { w, h, label } = getCanvasSize();
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const t = pack.theme;
  const pad = Math.round(Math.min(w, h) * 0.042);

  ctx.fillStyle = t.bg;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = t.dark ? 'rgba(216,180,103,0.45)' : 'rgba(25,22,20,0.16)';
  ctx.lineWidth = 2;
  ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);

  const img = await loadImage(pack.previewImage);
  const recipient = $('#recipientInput').value.trim() || 'Dear Friend';
  const message = $('#messageInput').value.trim() || 'Wishing you a joyful 2027.';
  const sender = $('#senderInput').value.trim() || 'Warmly';

  if (state.ratio === '16:9') {
    const artSize = h - pad * 2 - 64;
    if (img) ctx.drawImage(img, pad + 32, pad + 32, artSize, artSize);
    const tx = pad + 32 + artSize + 52;
    ctx.fillStyle = t.accent;
    ctx.font = '700 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('HAPPY NEW YEAR', tx, pad + 96);
    ctx.fillStyle = t.ink;
    ctx.font = 'italic 400 128px "Instrument Serif", Georgia, serif';
    ctx.fillText('2027', tx, pad + 218);
    ctx.fillStyle = t.foil;
    ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`For ${recipient}`, tx, pad + 276);
    ctx.fillStyle = t.muted;
    ctx.font = '400 23px "Plus Jakarta Sans", sans-serif';
    const ly = wrapText(ctx, message, tx, pad + 334, w - tx - pad - 36, 36);
    ctx.fillStyle = t.ink;
    ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`— ${sender}`, tx, Math.min(h - pad - 54, ly + 66));
  } else {
    const artSize = state.ratio === '9:16' ? w - pad * 2 - 120 : Math.round(w * 0.48);
    const artX = (w - artSize) / 2;
    const artY = state.ratio === '9:16' ? pad + 110 : pad + 44;
    if (img) ctx.drawImage(img, artX, artY, artSize, artSize);
    ctx.textAlign = 'center';
    ctx.fillStyle = t.accent;
    ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('HAPPY NEW YEAR', w / 2, artY + artSize + 72);
    ctx.fillStyle = t.ink;
    ctx.font = `italic 400 ${state.ratio === '9:16' ? 200 : 124}px "Instrument Serif", Georgia, serif`;
    ctx.fillText('2027', w / 2, artY + artSize + (state.ratio === '9:16' ? 248 : 174));
    ctx.fillStyle = t.foil;
    ctx.font = '600 26px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`For ${recipient}`, w / 2, artY + artSize + (state.ratio === '9:16' ? 320 : 226));
    ctx.fillStyle = t.muted;
    ctx.font = '400 24px "Plus Jakarta Sans", sans-serif';
    const ly = wrapText(ctx, message, w / 2, artY + artSize + (state.ratio === '9:16' ? 390 : 276), w - 180, 38);
    ctx.fillStyle = t.ink;
    ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`— ${sender}`, w / 2, Math.min(h - pad - 60, ly + 64));
    ctx.textAlign = 'left';
  }

  // Always enforce diagonal BUY NOW ribbon on public preview canvas
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate(-Math.PI / 7);
  ctx.fillStyle = 'rgba(25,22,20,0.74)';
  ctx.fillRect(-w, -34, w * 2, 68);
  ctx.fillStyle = '#faf7f2';
  ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`PREVIEW ONLY  •  BUY NOW (${formatINR(pack.price)}) TO UNLOCK HD`, 0, 10);
  ctx.restore();

  $('#canvasMeta').textContent = label;
}

function syncStudioPackButton() {
  const pack = state.packs.find((p) => p.id === state.studioPackId);
  if (pack) $('#addStudioPackBtn').textContent = `Buy ${pack.title} — ${formatINR(pack.price)}`;
}

function loadRazorpaySdk() {
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.async = true;
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.head.appendChild(s);
  });
}

function saveGuestOrder(orderId, token) {
  if (!orderId || !token) return;
  try {
    const list = JSON.parse(localStorage.getItem('u27_guest_orders') || '[]');
    const next = [{ orderId, token }, ...list.filter((x) => x.orderId !== orderId)].slice(0, 10);
    localStorage.setItem('u27_guest_orders', JSON.stringify(next));
  } catch { /* ignore */ }
}

function getGuestOrderToken(orderId) {
  try {
    const list = JSON.parse(localStorage.getItem('u27_guest_orders') || '[]');
    return list.find((x) => x.orderId === orderId)?.token || '';
  } catch {
    return '';
  }
}

/* ── Instant Razorpay Checkout (Guest OR Signed-In, zero login wall!) ── */
async function startCheckout(guestDetails = null) {
  if (state.cart.length === 0) return;

  const hasGuest = Boolean(guestDetails && typeof guestDetails === 'object' && typeof guestDetails.guestEmail === 'string');
  const safeGuest = hasGuest ? guestDetails : null;

  // If not signed in and guest details not provided yet, collect email + mobile inline (NO forced login!)
  if (!state.user && !safeGuest) {
    const subtotal = getCartSubtotal();
    $('#checkoutTitle').textContent = 'Quick Checkout';
    $('#checkoutBody').innerHTML = `
      <p style="font-size:13.5px; color:var(--ink-soft); margin:0 0 16px;">
        No account required — enter your email &amp; mobile for instant receipt and delivery.
      </p>
      <form id="guestCheckoutForm">
        <div class="field" style="margin-bottom:12px;">
          <label for="guestEmailInput">Email Address</label>
          <input id="guestEmailInput" type="email" placeholder="you@gmail.com" required />
        </div>
        <div class="field" style="margin-bottom:16px;">
          <label for="guestPhoneInput">Mobile Number (+91)</label>
          <input id="guestPhoneInput" type="tel" maxlength="14" placeholder="9876543210" required />
        </div>
        <button class="btn btn-accent btn-full btn-lg" type="submit">
          Continue to Pay ${formatINR(subtotal)}
        </button>
      </form>
      <div style="text-align:center; margin-top:14px;">
        <button class="btn btn-ghost btn-sm" id="guestSwitchGoogleBtn" type="button">
          Or sign in with Google to sync downloads
        </button>
      </div>
    `;
    $('#guestCheckoutForm').addEventListener('submit', (e) => {
      e.preventDefault();
      startCheckout({
        guestEmail: $('#guestEmailInput').value.trim(),
        guestPhone: $('#guestPhoneInput').value.trim()
      });
    });
    $('#guestSwitchGoogleBtn').addEventListener('click', async () => {
      const signed = await promptGoogleSignIn();
      if (signed) startCheckout(null);
    });
    openModal('checkoutModal');
    return;
  }

  $('#checkoutTitle').textContent = 'Instant UPI Checkout';
  $('#checkoutBody').innerHTML = `<p style="text-align:center; padding:24px 0; color:var(--ink-muted);">Preparing your secure checkout…</p>`;
  openModal('checkoutModal');

  try {
    const order = await apiFetch('/api/orders', {
      method: 'POST',
      body: JSON.stringify({
        packIds: state.cart,
        giftFree: state.giftFree,
        giftRecipient: state.giftRecipient,
        ...(safeGuest || {})
      })
    });

    if (order.guestOrderToken) {
      saveGuestOrder(order.orderId, order.guestOrderToken);
    }
    const orderHeaders = order.guestOrderToken ? { 'X-Order-Token': order.guestOrderToken } : {};

    // Admin Free Access shortcut (bajpaiprep@gmail.com, srijancurrentjob@gmail.com)
    if (order.mode === 'admin_free' && order.downloadUrl) {
      state.cart = [];
      updateCartUI();
      $('#checkoutTitle').textContent = 'Admin Free Access — Unlocked!';
      $('#checkoutBody').innerHTML = `
        <div class="success-banner">
          <strong>Order ${escapeHtml(order.orderId)} · ₹0 (Admin Free)</strong>
          <span>All packs, all 100 clean HD cards (50 English + 50 Hindi, Hindu deity religious backgrounds), 12-month 2027 calendars, emojis &amp; stickers are ready immediately. Link valid 3 days!</span>
        </div>
        <a class="btn btn-primary btn-full btn-lg" href="${escapeHtml(order.downloadUrl)}">
          Download Clean HD .ZIP Vault
        </a>
        <a class="btn btn-outline btn-full" href="/admin" style="margin-top:10px;">
          Open Admin Console
        </a>
      `;
      return;
    }

    // Primary path: Razorpay Instant UPI (Zero UTR, ~2 sec cryptographic auto-unlock!)
    if (order.mode === 'razorpay' && order.razorpay) {
      const ok = await loadRazorpaySdk();
      if (!ok) {
        $('#checkoutBody').innerHTML = `<div class="claim-result err">Could not load Razorpay Checkout. Check your network and retry.</div>`;
        return;
      }

      $('#checkoutBody').innerHTML = `
        <div class="success-banner" style="background:var(--bg); border-color:var(--line); color:var(--ink);">
          <strong>Order ${escapeHtml(order.orderId)} · ${formatINR(order.totalInr)}</strong>
          <span>Tap below to pay via GPay, PhonePe, Paytm, or Cards. Your clean HD .ZIP vault unlocks automatically in ~2 seconds — no UTR needed.</span>
        </div>
        <button class="btn btn-accent btn-full btn-lg" id="launchRazorpayBtn" type="button">
          Pay ${formatINR(order.totalInr)} Instantly
        </button>
      `;

      const openPopup = () => {
        const rzp = new window.Razorpay({
          key: order.razorpay.keyId,
          amount: order.razorpay.amountPaise,
          currency: order.razorpay.currency,
          name: order.razorpay.name,
          image: `${window.location.origin}/assets/logo.png`,
          description: order.razorpay.description,
          order_id: order.razorpay.razorpayOrderId,
          prefill: order.razorpay.prefill,
          theme: { color: '#c44527' },
          handler: async (resp) => {
            $('#checkoutTitle').textContent = 'Verifying Payment…';
            $('#checkoutBody').innerHTML = `<p style="text-align:center; padding:24px 0; color:var(--ink-muted);">Confirming payment signature with Razorpay…</p>`;
            try {
              const verified = await apiFetch(`/api/orders/${encodeURIComponent(order.orderId)}/verify-razorpay`, {
                method: 'POST',
                headers: orderHeaders,
                body: JSON.stringify(resp)
              });
              state.cart = [];
              updateCartUI();
              $('#checkoutTitle').textContent = 'Payment Verified — Unlocked!';
              $('#checkoutBody').innerHTML = `
                <div class="success-banner">
                  <strong>Order ${escapeHtml(verified.orderId)} · Paid &amp; Verified</strong>
                  <span>Zero waiting! Your clean HD cards, full 12-month 2027 Printable Calendar, stickers, emojis, gift coupons &amp; wallpapers are ready.</span>
                </div>
                <a class="btn btn-primary btn-full btn-lg" href="${escapeHtml(verified.downloadUrl)}">
                  Download Clean HD .ZIP Vault
                </a>
                <button class="btn btn-outline btn-full" id="goMyOrdersAfterPayBtn" type="button" style="margin-top:10px;">
                  View Order Status
                </button>
              `;
              $('#goMyOrdersAfterPayBtn').addEventListener('click', openMyOrdersModal);
            } catch (verErr) {
              $('#checkoutTitle').textContent = 'Verification Delayed';
              $('#checkoutBody').innerHTML = `
                <div class="claim-result err">${escapeHtml(verErr.message)}</div>
                <p style="font-size:13px; color:var(--ink-soft); margin-top:10px;">If money was debited, check <strong>My Downloads</strong> in a moment to retrieve your unlocked ZIP.</p>
                <button class="btn btn-primary btn-full" id="goMyOrdersFallbackBtn" type="button">Open My Downloads</button>
              `;
              $('#goMyOrdersFallbackBtn').addEventListener('click', openMyOrdersModal);
            }
          }
        });
        rzp.on('payment.failed', (fail) => {
          showToast(fail?.error?.description || 'Payment failed or cancelled.');
        });
        rzp.open();
      };

      $('#launchRazorpayBtn').addEventListener('click', openPopup);
      openPopup();
      return;
    }

    // Graceful fallback while Razorpay keys are not yet attached
    $('#checkoutTitle').textContent = 'Pay via UPI';
    $('#checkoutBody').innerHTML = `
      <div class="demo-note" style="background:#fdeee9; color:#9e3118; border:1px solid rgba(196,69,39,0.22);">
        <strong>Instant Razorpay checkout awaits API keys.</strong> Until Razorpay keys are added to Cloud Run, payments use direct UPI (<code>${escapeHtml(order.upiId)}</code>) with backend approval.
      </div>
      <div class="qr-box">
        <img class="upi-qr-img" src="${escapeHtml(order.qrDataUrl)}" alt="UPI QR for ${escapeHtml(order.upiId)}" />
        <div>
          <strong class="tabular" style="font-size:24px; display:block;">${formatINR(order.totalInr)}</strong>
          <span style="font-size:12.5px; color:var(--ink-soft);">UPI: <code>${escapeHtml(order.upiId)}</code></span><br/>
          <span style="font-size:12px; color:var(--ink-muted);">Order: <strong>${escapeHtml(order.orderId)}</strong></span><br/>
          <a class="btn btn-outline btn-sm" href="${escapeHtml(order.upiIntentUrl)}" style="margin-top:8px;">Open UPI App</a>
        </div>
      </div>

      <form id="utrForm">
        <div class="field" style="margin-bottom:12px;">
          <label for="utrInput">12-Digit UPI UTR / Reference Number</label>
          <input id="utrInput" type="text" inputmode="numeric" pattern="\\d{12}" maxlength="12" placeholder="e.g. 636512345678" required />
        </div>
        <div class="field" style="margin-bottom:14px;">
          <label for="orderPhoneInput">Mobile Number (+91)</label>
          <input id="orderPhoneInput" type="tel" maxlength="14" placeholder="9876543210" value="${escapeHtml(guestDetails?.guestPhone || '')}" required />
        </div>
        <button class="btn btn-accent btn-full btn-lg" type="submit" id="submitUtrBtn">
          Submit UTR for Verification
        </button>
      </form>
      <div id="utrResult" style="margin-top:12px;"></div>
    `;

    $('#utrForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = $('#submitUtrBtn');
      btn.disabled = true;
      btn.textContent = 'Submitting…';
      try {
        const res = await apiFetch(`/api/orders/${encodeURIComponent(order.orderId)}/utr`, {
          method: 'POST',
          headers: orderHeaders,
          body: JSON.stringify({
            utr: $('#utrInput').value.trim(),
            phone: $('#orderPhoneInput').value.trim()
          })
        });
        state.cart = [];
        updateCartUI();
        $('#checkoutTitle').textContent = 'Payment Submitted';
        $('#checkoutBody').innerHTML = `
          <div class="success-banner">
            <strong>Order ${escapeHtml(res.orderId)} · Pending Verification</strong>
            <span>${escapeHtml(res.message)}</span>
          </div>
          <button class="btn btn-primary btn-full" id="goMyOrdersBtn" type="button">Check Order Status</button>
        `;
        $('#goMyOrdersBtn').addEventListener('click', openMyOrdersModal);
      } catch (err) {
        $('#utrResult').innerHTML = `<div class="claim-result err">${escapeHtml(err.message)}</div>`;
        btn.disabled = false;
        btn.textContent = 'Submit UTR for Verification';
      }
    });
  } catch (err) {
    $('#checkoutBody').innerHTML = `<div class="claim-result err">${escapeHtml(err.message)}</div>`;
  }
}

/* ── Buyer Downloads Vault (supports signed-in orders + guest local orders) ── */
async function openMyOrdersModal() {
  $('#ordersBody').innerHTML = '<p style="color:var(--ink-muted);">Loading your orders…</p>';
  openModal('ordersModal');

  try {
    let orders = [];
    if (state.user) {
      const data = await apiFetch('/api/orders/mine');
      orders = data.orders || [];
    } else {
      const saved = JSON.parse(localStorage.getItem('u27_guest_orders') || '[]');
      for (const item of saved.slice(0, 5)) {
        try {
          const g = await apiFetch(`/api/orders/${encodeURIComponent(item.orderId)}/guest-status`, {
            headers: { 'X-Order-Token': item.token || getGuestOrderToken(item.orderId) }
          });
          orders.push(g);
        } catch { /* ignore stale token */ }
      }
    }

    if (!orders.length) {
      $('#ordersBody').innerHTML = `<p style="color:var(--ink-muted);">No orders found on this browser yet. Sign in with Google to view synced account orders.</p>`;
      return;
    }

    $('#ordersBody').innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
        <span style="font-size:12.5px; color:var(--ink-muted);">${state.user ? `Signed in as <strong>${escapeHtml(state.user.email)}</strong>` : 'Guest orders on this browser'}</span>
        <button class="btn btn-outline btn-sm" id="refreshOrdersBtn" type="button">Refresh Status</button>
      </div>
      ${orders.map((o) => `
        <div class="order-row">
          <div class="order-row-top">
            <div>
              <strong>${escapeHtml(o.orderId)}</strong> · <span class="tabular">${formatINR(o.totalInr)}</span>
              <div style="font-size:12.5px; color:var(--ink-muted);">${escapeHtml((o.packTitles || []).join(', '))}</div>
            </div>
            <span class="status-pill status-${escapeHtml(o.status)}">${escapeHtml(o.status.replace('_', ' '))}</span>
          </div>
          ${o.status === 'paid' && o.downloadUrl
            ? `<a class="btn btn-primary btn-sm" href="${escapeHtml(o.downloadUrl)}">Download Clean HD .ZIP Vault</a>
               <span style="font-size:11.5px; color:var(--ink-muted); margin-left:8px;">Link valid 3 days · All packs &amp; 50 cards kept 3+ days</span>`
            : o.status === 'pending_verification'
              ? `<span style="font-size:12.5px; color:#7a5815;">Pending admin approval (up to 3 days · UTR ${escapeHtml(o.utrMasked)}). Refresh after approval.</span>`
              : o.status === 'rejected'
                ? `<span style="font-size:12.5px; color:#9e3118;">Rejected: ${escapeHtml(o.rejectionNote || 'Payment not found.')}</span>`
                : `<span style="font-size:12.5px; color:var(--ink-muted);">Awaiting payment completion.</span>`
          }
        </div>
      `).join('')}
    `;
    $('#refreshOrdersBtn')?.addEventListener('click', openMyOrdersModal);
  } catch (err) {
    $('#ordersBody').innerHTML = `<div class="claim-result err">${escapeHtml(err.message)}</div>`;
  }
}

/* ── Owner Admin Approval Panel ── */
async function openAdminModal() {
  $('#adminBody').innerHTML = '<p style="color:var(--ink-muted);">Loading verification queue…</p>';
  openModal('adminModal');
  try {
    const data = await apiFetch('/api/admin/orders');
    if (!data.orders.length) {
      $('#adminBody').innerHTML = '<p style="color:var(--ink-muted);">No orders submitted yet.</p>';
      return;
    }
    $('#adminBody').innerHTML = `
      <div style="overflow-x:auto;">
        <table class="admin-table">
          <thead>
            <tr><th>Order</th><th>Buyer</th><th>Amount</th><th>UTR / Phone</th><th>Status</th><th>Action</th></tr>
          </thead>
          <tbody>
            ${data.orders.map((o) => `
              <tr>
                <td><strong>${escapeHtml(o.orderId)}</strong><br/><small>${escapeHtml((o.packTitles || []).join(', '))}</small></td>
                <td>${escapeHtml(o.buyerEmail)}</td>
                <td class="tabular"><strong>${formatINR(o.totalInr)}</strong></td>
                <td><code>${escapeHtml(o.utr || '—')}</code><br/><small>${escapeHtml(o.phone || '')}</small></td>
                <td><span class="status-pill status-${escapeHtml(o.status)}">${escapeHtml(o.status.replace('_', ' '))}</span></td>
                <td>
                  ${o.status === 'pending_verification' || o.status === 'awaiting_payment'
                    ? `<button class="btn btn-primary btn-sm" type="button" data-admin-approve="${escapeHtml(o.orderId)}">Approve</button>
                       <button class="btn btn-ghost btn-sm" type="button" data-admin-reject="${escapeHtml(o.orderId)}">Reject</button>`
                    : `<small style="color:var(--ink-muted);">${escapeHtml(o.verifiedBy || '—')}</small>`}
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
    $('#adminBody').querySelectorAll('[data-admin-approve]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        await apiFetch(`/api/admin/orders/${encodeURIComponent(btn.dataset.adminApprove)}/decision`, {
          method: 'POST',
          body: JSON.stringify({ decision: 'approve' })
        });
        showToast(`Approved ${btn.dataset.adminApprove} — download unlocked!`);
        openAdminModal();
      });
    });
    $('#adminBody').querySelectorAll('[data-admin-reject]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        await apiFetch(`/api/admin/orders/${encodeURIComponent(btn.dataset.adminReject)}/decision`, {
          method: 'POST',
          body: JSON.stringify({ decision: 'reject', note: 'UTR not matched in bank statement.' })
        });
        showToast(`Rejected ${btn.dataset.adminReject}`);
        openAdminModal();
      });
    });
  } catch (err) {
    $('#adminBody').innerHTML = `<div class="claim-result err">${escapeHtml(err.message)}</div>`;
  }
}

/* ── Share + Strict 1-Free-Sticker Claim ── */
function initFreeStickerFlow() {
  const shareUrl = window.location.origin;
  const markShared = (channel) => {
    state.sharedChannel = channel;
    const st = $('#shareStatus');
    st.textContent = `Shared via ${channel}! Complete the form below to unlock your 1 free sticker.`;
    st.classList.add('done');
  };

  $('#shareWaBtn').addEventListener('click', () => {
    const text = encodeURIComponent(`Check out Utsav '27 — age-segmented New Year 2027 cards, stickers, emojis & full 12-month calendars starting ₹49: ${shareUrl}`);
    window.open(`https://wa.me/?text=${text}`, '_blank', 'noopener,noreferrer');
    markShared('whatsapp');
  });
  $('#shareLiBtn').addEventListener('click', () => {
    window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`, '_blank', 'noopener,noreferrer');
    markShared('linkedin');
  });
  $('#shareCopyBtn').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(shareUrl); } catch { /* ignore */ }
    showToast('Store link copied!');
    markShared('copy');
  });

  $('#stickerClaimForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const resBox = $('#claimResult');
    if (!state.sharedChannel) {
      resBox.style.display = 'block';
      resBox.className = 'claim-result err';
      resBox.textContent = 'Please share Utsav ’27 via WhatsApp, LinkedIn, or Copy Link first.';
      return;
    }
    if (!state.user) {
      const signed = await promptGoogleSignIn();
      if (!signed) return;
    }

    const btn = $('#claimSubmitBtn');
    btn.disabled = true;
    btn.textContent = 'Validating PII locks…';
    try {
      const data = await apiFetch('/api/free-sticker/claim', {
        method: 'POST',
        body: JSON.stringify({
          email: $('#claimEmail').value.trim(),
          phone: $('#claimPhone').value.trim(),
          deviceId: state.deviceId,
          shareChannel: state.sharedChannel,
          sharedConfirmed: true,
          consentAccepted: $('#claimConsent').checked,
          refCode: localStorage.getItem('u27_ref') || ''
        })
      });
      resBox.style.display = 'block';
      resBox.className = 'claim-result ok';
      resBox.innerHTML = `
        <strong>${escapeHtml(data.message)}</strong><br/>
        <a class="btn btn-primary btn-sm" style="margin-top:8px;" href="${escapeHtml(data.downloadUrl)}">Download Golden Firework PNG</a>
      `;
    } catch (err) {
      resBox.style.display = 'block';
      resBox.className = 'claim-result err';
      resBox.textContent = err.message;
    } finally {
      btn.disabled = false;
      btn.textContent = 'Claim 1 Free Sticker';
    }
  });
}

/* ── Boot ── */
async function init() {
  // Capture ?ref=REF-XXXXXX referral code from URL
  try {
    const refParam = new URLSearchParams(window.location.search).get('ref');
    if (refParam && /^REF-[A-F0-9]{6}$/i.test(refParam.trim())) {
      localStorage.setItem('u27_ref', refParam.trim().toUpperCase());
    }
  } catch { /* ignore */ }

  // Subtle right-click deterrence on watermarked preview images (layered over baked server-side watermarks)
  document.addEventListener('contextmenu', (e) => {
    if (e.target.closest('.protected-img, #cardCanvas')) {
      e.preventDefault();
      showToast('Preview protected — purchase a pack to unlock clean HD downloads.');
    }
  });

  const [cfg, wishesResp, foldedResp, reelsResp] = await Promise.all([
    fetch('/api/public-config').then((r) => r.json()),
    fetch('/api/wishes-catalog').then((r) => r.ok ? r.json() : { wishes: [] }).catch(() => ({ wishes: [] })),
    fetch('/api/folded-cards').then((r) => r.ok ? r.json() : { cards: [] }).catch(() => ({ cards: [] })),
    fetch('/api/reels').then((r) => r.ok ? r.json() : { reels: [] }).catch(() => ({ reels: [] }))
  ]);
  state.packs = cfg.catalog;
  state.wishes = Array.isArray(wishesResp.wishes) ? wishesResp.wishes : [];
  state.foldedCards = Array.isArray(foldedResp.cards) ? foldedResp.cards : [];
  state.reels = Array.isArray(reelsResp.reels) ? reelsResp.reels : [];
  state.upi = cfg.upi;
  state.paymentMode = cfg.paymentMode || 'upi_fallback';

  // Initialize Firebase Auth
  const fbApp = initializeApp(cfg.firebase);
  state.auth = getAuth(fbApp);
  onAuthStateChanged(state.auth, (user) => {
    state.user = user;
    refreshAccountStatus();
  });

  initFilters();
  renderCatalog();
  initWishesGallery();
  renderFlipShowcase();
  renderWishesGallery();
  renderFoldedSpreads();
  renderReelsSection();
  renderCalendarPeek();
  updateCartUI();
  syncStudioPackButton();
  renderCanvas();
  initFreeStickerFlow();

  // Studio events
  $('#styleSelect').addEventListener('change', (e) => {
    state.studioPackId = e.target.value;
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
  ['#recipientInput', '#messageInput', '#senderInput'].forEach((sel) => $(sel).addEventListener('input', renderCanvas));
  $('#addStudioPackBtn').addEventListener('click', () => addToCart(state.studioPackId, true));
  $('#addMegaFromCalBtn').addEventListener('click', () => addToCart('pack-mega', true));
  $('#buyCardsMegaBtn')?.addEventListener('click', () => addToCart('pack-cards-mega', true));
  $('#buyCardsMegaTopBtn')?.addEventListener('click', () => addToCart('pack-cards-mega', true));
  $('#unlockReelsBtn')?.addEventListener('click', () => {
    document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
  });

  // Nav & Overlay events
  $('#authBtn').addEventListener('click', async () => {
    if (state.user) {
      await signOut(state.auth);
      showToast('Signed out');
    } else {
      await promptGoogleSignIn();
    }
  });
  $('#myOrdersBtn').addEventListener('click', openMyOrdersModal);
  $('#openCartBtn').addEventListener('click', openCartDrawer);
  $('#closeCartBtn').addEventListener('click', closeAllOverlays);
  $('#backdrop').addEventListener('click', closeAllOverlays);
  $('#checkoutBtn').addEventListener('click', () => startCheckout(null));
  $$('[data-close-modal]').forEach((btn) => btn.addEventListener('click', closeAllOverlays));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAllOverlays(); });
}

init().catch((err) => {
  console.error('Init failed:', err);
  showToast('Failed to load storefront configuration.');
});
