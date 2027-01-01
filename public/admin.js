import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.1.0/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged
} from 'https://www.gstatic.com/firebasejs/11.1.0/firebase-auth.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
const formatINR = (n) => '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');
const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove('show'), 2800);
}

let auth = null;
let user = null;
let allOrders = [];
let activeFilter = 'all';

async function api(url, opts = {}) {
  const headers = { ...(opts.headers || {}) };
  if (user) {
    headers.Authorization = `Bearer ${await user.getIdToken()}`;
  }
  if (opts.body && !headers['Content-Type']) headers['Content-Type'] = 'application/json';
  const res = await fetch(url, { ...opts, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

async function signInSwitch() {
  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    await signInWithPopup(auth, provider);
  } catch (err) {
    toast(err.message || 'Sign-in could not complete.');
  }
}

function renderOrders() {
  const pending = allOrders.filter((o) => o.status === 'pending_verification').length;
  const paid = allOrders.filter((o) => o.status === 'paid');
  const rev = paid.reduce((s, o) => s + Number(o.totalInr || 0), 0);
  $('#statPending').textContent = String(pending);
  $('#statPaid').textContent = String(paid.length);
  $('#statRev').textContent = formatINR(rev);

  const list = activeFilter === 'all' ? allOrders : allOrders.filter((o) => o.status === activeFilter);
  if (!list.length) {
    $('#adminQueueWrap').innerHTML = `<p style="margin:8px 0; color:var(--ink-muted);">No orders in this filter.</p>`;
    return;
  }

  const fmtDeadline = (iso) => {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const due = new Date(d.getTime() + 3 * 24 * 60 * 60 * 1000);
    return `Due ${due.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`;
  };

  $('#adminQueueWrap').innerHTML = `
    <table class="admin-table">
      <thead>
        <tr><th>Order</th><th>Buyer</th><th>Amount</th><th>UTR / Phone</th><th>Status</th><th>Action</th></tr>
      </thead>
      <tbody>
        ${list.map((o) => `
          <tr>
            <td><strong>${esc(o.orderId)}</strong><br/><small>${esc((o.packTitles || []).join(', '))}</small></td>
            <td>${esc(o.buyerEmail)}</td>
            <td class="tabular"><strong>${formatINR(o.totalInr)}</strong></td>
            <td><code>${esc(o.utr || '—')}</code><br/><small>${esc(o.phone || '')}</small></td>
            <td>
              <span class="status-pill status-${esc(o.status)}">${esc(o.status.replace('_', ' '))}</span>
              ${o.status === 'pending_verification' && o.createdAt
                ? `<br/><small style="color:var(--ink-muted);">${esc(fmtDeadline(o.createdAt))} (3d window)</small>`
                : ''}
            </td>
            <td style="white-space:nowrap;">
              ${o.status !== 'paid'
                ? `<button class="btn btn-primary btn-sm" type="button" data-approve="${esc(o.orderId)}">Approve &amp; Unlock</button> `
                : ''}
              ${o.status !== 'rejected' && o.status !== 'paid'
                ? `<button class="btn btn-ghost btn-sm" type="button" data-reject="${esc(o.orderId)}">Reject</button>`
                : `<small style="color:var(--ink-muted);">${esc(o.verifiedBy || '')}</small>`}
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;

  $$('[data-approve]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      btn.textContent = 'Approving…';
      try {
        await api(`/api/admin/orders/${encodeURIComponent(btn.dataset.approve)}/decision`, {
          method: 'POST',
          body: JSON.stringify({ decision: 'approve' })
        });
        toast(`Approved ${btn.dataset.approve} — unlocked for 3+ days!`);
        await loadQueue();
      } catch (err) {
        toast(err.message);
        btn.disabled = false;
        btn.textContent = 'Approve & Unlock';
      }
    });
  });

  $$('[data-reject]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      try {
        await api(`/api/admin/orders/${encodeURIComponent(btn.dataset.reject)}/decision`, {
          method: 'POST',
          body: JSON.stringify({ decision: 'reject', note: 'Payment not found in bank receipt.' })
        });
        toast(`Rejected ${btn.dataset.reject}`);
        await loadQueue();
      } catch (err) {
        toast(err.message);
        btn.disabled = false;
      }
    });
  });
}

async function loadQueue() {
  $('#adminQueueWrap').innerHTML = `<p style="color:var(--ink-muted);">Refreshing queue…</p>`;
  const data = await api('/api/admin/orders');
  allOrders = data.orders || [];
  renderOrders();
}

async function handleUser(u) {
  user = u;
  const authCard = $('#adminAuthCard');
  const dash = $('#adminDashboard');
  const signOutBtn = $('#adminSignOutBtn');

  if (!u) {
    signOutBtn.style.display = 'none';
    dash.style.display = 'none';
    authCard.style.display = 'block';
    authCard.innerHTML = `
      <p style="margin:0 0 14px; font-size:14.5px;">Sign in with your admin Google account (<strong>bajpaiprep@gmail.com</strong> or <strong>srijancurrentjob@gmail.com</strong>) to approve orders &amp; download everything free.</p>
      <button class="btn btn-accent" id="adminSignInBtn" type="button">Sign in with Google</button>
    `;
    $('#adminSignInBtn').addEventListener('click', signInSwitch);
    return;
  }

  signOutBtn.style.display = 'inline-flex';
  try {
    const me = await api('/api/me');
    if (!me.isAdmin) {
      dash.style.display = 'none';
      authCard.style.display = 'block';
      authCard.innerHTML = `
        <div class="claim-result err" style="margin-top:0;">
          Signed in as <strong>${esc(me.email)}</strong>, which does not have Admin access.<br/>
          Click <strong>Switch Account</strong> below and choose <strong>bajpaiprep@gmail.com</strong> or <strong>srijancurrentjob@gmail.com</strong>.
        </div>
        <button class="btn btn-outline btn-sm" id="switchNowBtn" type="button" style="margin-top:12px;">Switch Google Account</button>
      `;
      $('#switchNowBtn').addEventListener('click', async () => {
        await signOut(auth);
        await signInSwitch();
      });
      return;
    }

    authCard.style.display = 'none';
    dash.style.display = 'block';

    const freeCard = $('#adminFreeVaultCard');
    if (freeCard && me.adminDownloadAllUrl) {
      freeCard.style.display = 'block';
      freeCard.innerHTML = `
        <h2>Free Admin Access Unlocked (${esc(me.email)})</h2>
        <p style="margin:0; font-size:13.5px; color:var(--ink-soft);">
          Everything is ₹0 for your admin account — download all 7 packs, all <strong>100 clean HD cards (50 English + 50 Hindi, Hindu deity religious backgrounds)</strong>, 12-month 2027 calendars, emojis, wallpapers, and transparent WhatsApp stickers. Links stay active for 3 days.
        </p>
        <div class="admin-free-actions">
          <a class="btn btn-primary btn-sm" href="${esc(me.adminDownloadAllUrl)}">Download Complete Master Vault (.ZIP — Free)</a>
          ${me.freeSticker?.downloadUrl ? `<a class="btn btn-outline btn-sm" href="${esc(me.freeSticker.downloadUrl)}">Free Firework Sticker PNG</a>` : ''}
          ${me.referral?.bonusDownloadUrl ? `<a class="btn btn-outline btn-sm" href="${esc(me.referral.bonusDownloadUrl)}">Bonus Festive Auto Sticker PNG</a>` : ''}
        </div>
      `;
    }

    await loadQueue();
  } catch (err) {
    dash.style.display = 'none';
    authCard.style.display = 'block';
    authCard.innerHTML = `<div class="claim-result err" style="margin-top:0;">${esc(err.message)}</div>`;
  }
}

async function init() {
  const cfg = await fetch('/api/public-config').then((r) => r.json());
  const app = initializeApp(cfg.firebase);
  auth = getAuth(app);
  onAuthStateChanged(auth, handleUser);

  $('#adminSignOutBtn').addEventListener('click', async () => {
    await signOut(auth);
    await signInSwitch();
  });
  $('#adminRefreshBtn').addEventListener('click', loadQueue);
  $$('#adminFilterBar .filter-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      activeFilter = tab.dataset.af;
      $$('#adminFilterBar .filter-tab').forEach((t) => t.classList.toggle('active', t === tab));
      renderOrders();
    });
  });
}

init().catch((err) => toast(err.message));
