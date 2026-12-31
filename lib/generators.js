// Generators for rich, printable digital deliverables bundled into verified buyer ZIPs.
// Every pack includes a complete 12-month Jan-Dec 2027 Printable Calendar, tailored resolution
// sheet, gift vouchers, custom emoji SVG sheet, and phone/desktop wallpaper SVG.

const FIXED_MILESTONES_2027 = {
  '0-1': 'New Year',
  '0-26': 'Republic Day',
  '2-8': "Women's Day",
  '3-22': 'Earth Day',
  '7-15': 'Independence Day',
  '8-5': "Teachers' Day",
  '9-2': 'Gandhi Jayanti',
  '9-10': 'Mental Health Day',
  '10-14': "Children's Day",
  '11-25': 'Christmas',
  '11-31': "New Year's Eve"
};

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function esc(s) {
  return String(s || '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function buildCalendar2027HTML(pack, buyerEmail = '') {
  const t = pack.theme;
  const monthCards = MONTH_NAMES.map((mName, mIdx) => {
    const firstDay = new Date(2027, mIdx, 1).getDay();
    const daysInMonth = new Date(2027, mIdx + 1, 0).getDate();
    const cells = [];

    for (let i = 0; i < firstDay; i++) {
      cells.push('<span class="d empty"></span>');
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const key = `${mIdx}-${d}`;
      const dow = (firstDay + d - 1) % 7;
      const isWeekend = dow === 0 || dow === 6;
      const milestone = FIXED_MILESTONES_2027[key];
      const cls = ['d', isWeekend ? 'wknd' : '', milestone ? 'hl' : ''].filter(Boolean).join(' ');
      cells.push(`<span class="${cls}" title="${esc(milestone || '')}">${d}</span>`);
    }

    const monthHighlights = Object.entries(FIXED_MILESTONES_2027)
      .filter(([k]) => k.startsWith(`${mIdx}-`))
      .map(([k, label]) => `${k.split('-')[1]} ${mName.slice(0, 3)}: ${label}`)
      .join(' · ');

    return `
      <section class="month">
        <div class="month-head">
          <h2>${mName}</h2>
          <span class="m-num">${String(mIdx + 1).padStart(2, '0')}</span>
        </div>
        <div class="dow">${WEEKDAYS.map((w) => `<span>${w}</span>`).join('')}</div>
        <div class="days">${cells.join('')}</div>
        <div class="note">${esc(monthHighlights || 'Focus: Monthly review & reset')}</div>
      </section>
    `;
  }).join('');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>2027 Printable Calendar — ${esc(pack.title)}</title>
<style>
  @page { size: A4 landscape; margin: 10mm; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 24px;
    background: ${t.bg};
    color: ${t.ink};
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  }
  .sheet {
    max-width: 1120px;
    margin: 0 auto;
    background: ${t.panel};
    border: 1px solid ${t.dark ? 'rgba(216,180,103,0.35)' : 'rgba(25,22,20,0.14)'};
    border-radius: 14px;
    padding: 28px 32px;
  }
  header {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    border-bottom: 2px solid ${t.accent};
    padding-bottom: 14px;
    margin-bottom: 20px;
    gap: 16px;
  }
  .eyebrow {
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: ${t.accent};
    margin: 0 0 4px;
  }
  h1 {
    font-family: Georgia, serif;
    font-size: 34px;
    font-weight: 400;
    margin: 0;
    line-height: 1.05;
  }
  .meta {
    text-align: right;
    font-size: 12px;
    color: ${t.muted};
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 14px;
  }
  .month {
    border: 1px solid ${t.dark ? 'rgba(255,255,255,0.12)' : 'rgba(25,22,20,0.1)'};
    border-radius: 10px;
    padding: 10px 12px;
    background: ${t.dark ? 'rgba(255,255,255,0.03)' : '#ffffff'};
  }
  .month-head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    margin-bottom: 6px;
    border-bottom: 1px solid ${t.dark ? 'rgba(216,180,103,0.22)' : 'rgba(25,22,20,0.08)'};
    padding-bottom: 4px;
  }
  .month h2 {
    font-family: Georgia, serif;
    font-size: 16px;
    font-weight: 400;
    margin: 0;
  }
  .m-num {
    font-size: 11px;
    font-weight: 700;
    color: ${t.foil};
  }
  .dow, .days {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: 2px;
    text-align: center;
  }
  .dow span {
    font-size: 9.5px;
    font-weight: 700;
    color: ${t.muted};
    padding: 2px 0;
  }
  .d {
    font-size: 11px;
    padding: 3px 0;
    border-radius: 4px;
    font-variant-numeric: tabular-nums;
  }
  .d.wknd { color: ${t.muted}; }
  .d.hl {
    background: ${t.accent};
    color: ${t.dark ? '#191614' : '#ffffff'};
    font-weight: 700;
  }
  .note {
    margin-top: 6px;
    font-size: 9.5px;
    color: ${t.muted};
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  footer {
    margin-top: 16px;
    display: flex;
    justify-content: space-between;
    font-size: 11px;
    color: ${t.muted};
    border-top: 1px solid ${t.dark ? 'rgba(255,255,255,0.12)' : 'rgba(25,22,20,0.1)'};
    padding-top: 10px;
  }
  .print-btn {
    margin-bottom: 14px;
    padding: 8px 14px;
    background: ${t.accent};
    color: ${t.dark ? '#191614' : '#fff'};
    border: 0;
    border-radius: 6px;
    font-weight: 600;
    cursor: pointer;
  }
  @media print {
    body { padding: 0; background: #fff; }
    .print-btn { display: none; }
    .sheet { border: none; padding: 8px; }
  }
</style>
</head>
<body>
  <div class="sheet">
    <button class="print-btn" onclick="window.print()">Print / Save as A4 PDF</button>
    <header>
      <div>
        <p class="eyebrow">Utsav ’27 · ${esc(pack.age)} Edition · Full Year</p>
        <h1>2027 Calendar — ${esc(pack.title)}</h1>
      </div>
      <div class="meta">
        <strong>Licensed HD Edition</strong><br/>
        ${buyerEmail ? `Issued to: ${esc(buyerEmail)}` : 'Print A4 Landscape or keep on desktop'}
      </div>
    </header>
    <div class="grid">${monthCards}</div>
    <footer>
      <span>Highlighted dates mark fixed national &amp; global milestones in 2027.</span>
      <span>My Word for 2027: ________________________</span>
    </footer>
  </div>
</body>
</html>`;
}

function buildTrackerHTML(pack, buyerEmail = '') {
  const t = pack.theme;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${esc(pack.trackerTitle)}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background:${t.bg}; color:${t.ink}; margin:0; padding:32px; }
  .sheet { max-width:780px; margin:0 auto; background:${t.panel}; border:1px solid ${t.dark ? 'rgba(216,180,103,0.35)' : '#ddd6ca'}; border-radius:12px; padding:36px 40px; }
  header { border-bottom:2px solid ${t.accent}; padding-bottom:14px; margin-bottom:24px; display:flex; justify-content:space-between; align-items:flex-end; }
  h1 { font-family:Georgia, serif; font-size:28px; margin:0; font-weight:400; }
  .tag { font-size:12px; text-transform:uppercase; letter-spacing:0.1em; color:${t.accent}; font-weight:700; }
  .grid { display:grid; grid-template-columns:1fr 1fr; gap:18px; }
  .box { border:1px solid ${t.dark ? 'rgba(255,255,255,0.14)' : '#e2dbd0'}; border-radius:8px; padding:16px; min-height:155px; }
  .box h2 { font-size:12.5px; text-transform:uppercase; letter-spacing:0.06em; margin:0 0 12px; color:${t.accent}; }
  .line { border-bottom:1px dashed ${t.dark ? 'rgba(255,255,255,0.22)' : '#cfc7ba'}; height:28px; }
  .footer { margin-top:24px; font-size:11.5px; color:${t.muted}; display:flex; justify-content:space-between; }
  .print-btn { margin-bottom:12px; padding:8px 14px; background:${t.accent}; color:${t.dark ? '#191614' : '#fff'}; border:0; border-radius:6px; font-weight:600; cursor:pointer; }
  @media print { body { background:#fff; padding:0; } .sheet { border:none; } .print-btn { display:none; } }
</style>
</head>
<body>
  <div class="sheet">
    <button class="print-btn" onclick="window.print()">Print / Save as PDF</button>
    <header>
      <div>
        <div class="tag">Utsav ’27 · ${esc(pack.age)} Edition</div>
        <h1>${esc(pack.trackerTitle)}</h1>
      </div>
      <div style="font-size:12px; color:${t.muted};">${buyerEmail ? esc(buyerEmail) : '1-Page Reset'}</div>
    </header>
    <div class="grid">
      ${pack.trackerSections.map((sec) => `
        <div class="box">
          <h2>${esc(sec)}</h2>
          <div class="line"></div>
          <div class="line"></div>
          <div class="line"></div>
          <div class="line"></div>
        </div>
      `).join('')}
    </div>
    <div class="footer">
      <span>Word for 2027: ________________________</span>
      <span>Utsav ’27 Licensed Pack</span>
    </div>
  </div>
</body>
</html>`;
}

function buildGiftCouponsHTML(pack) {
  const t = pack.theme;
  const coupons = [
    ['One Guilt-Free Coffee / Chai Date', 'Redeem anytime in Q1 2027 · My treat'],
    ['Phone-Free Dinner & Catch-Up', 'Two full hours, zero notifications'],
    ['1 Weekend Mini-Roadtrip Vote', 'You pick the destination & playlist'],
    ['Emergency Hype-Up Call', 'Valid 24/7 whenever you need a boost']
  ];
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8" /><title>2027 Gift Coupons — ${esc(pack.title)}</title>
<style>
  body { font-family:-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background:${t.bg}; color:${t.ink}; padding:32px; }
  .grid { max-width:780px; margin:0 auto; display:grid; grid-template-columns:1fr 1fr; gap:18px; }
  .c { background:${t.panel}; border:2px dashed ${t.accent}; border-radius:12px; padding:22px; }
  .k { font-size:11px; text-transform:uppercase; letter-spacing:0.12em; color:${t.accent}; font-weight:700; }
  h3 { font-family:Georgia, serif; font-size:22px; font-weight:400; margin:8px 0; }
  p { font-size:13px; color:${t.muted}; margin:0 0 12px; }
  small { font-size:11px; color:${t.foil}; }
</style></head><body>
  <div class="grid">
    ${coupons.map(([title, desc], i) => `
      <div class="c">
        <div class="k">Utsav ’27 Voucher #0${i + 1}</div>
        <h3>${esc(title)}</h3>
        <p>${esc(desc)}</p>
        <small>To: ____________ · From: ____________</small>
      </div>
    `).join('')}
  </div>
</body></html>`;
}

function buildEmojiSheetSVG(pack) {
  const t = pack.theme;
  const cols = 4;
  const rows = Math.ceil(pack.emojis.length / cols);
  const w = 680;
  const h = 130 + rows * 140;
  const cells = pack.emojis.map((em, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = 60 + col * 145;
    const y = 110 + row * 140;
    return `
      <rect x="${x}" y="${y}" width="120" height="120" rx="22" fill="${t.panel}" stroke="${t.foil}" stroke-opacity="0.45" stroke-width="2" />
      <text x="${x + 60}" y="${y + 78}" font-size="56" text-anchor="middle">${em}</text>
    `;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    <rect width="${w}" height="${h}" fill="${t.bg}" />
    <text x="60" y="64" font-family="Georgia, serif" font-size="28" fill="${t.ink}">${esc(pack.title)} — Custom 2027 Emoji Suite</text>
    ${cells}
  </svg>`;
}

function buildWallpaperSVG(pack, mode = 'phone') {
  const t = pack.theme;
  const w = mode === 'phone' ? 1080 : 1920;
  const h = mode === 'phone' ? 1920 : 1080;
  const cx = w / 2;
  const cy = h / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    <rect width="${w}" height="${h}" fill="${t.bg}" />
    <rect x="48" y="48" width="${w - 96}" height="${h - 96}" fill="none" stroke="${t.foil}" stroke-opacity="0.45" stroke-width="3" />
    <circle cx="${cx}" cy="${cy - 40}" r="${Math.min(w, h) * 0.24}" fill="none" stroke="${t.accent}" stroke-opacity="0.24" stroke-width="4" />
    <circle cx="${cx}" cy="${cy - 40}" r="${Math.min(w, h) * 0.19}" fill="none" stroke="${t.foil}" stroke-opacity="0.35" stroke-width="2" />
    <text x="${cx}" y="${cy - 105}" text-anchor="middle" font-family="-apple-system, sans-serif" font-size="${mode === 'phone' ? 32 : 28}" font-weight="700" letter-spacing="8" fill="${t.accent}">MAKE IT COUNT</text>
    <text x="${cx}" y="${cy + 30}" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="${mode === 'phone' ? 210 : 190}" fill="${t.ink}">2027</text>
    <text x="${cx}" y="${cy + 115}" text-anchor="middle" font-family="-apple-system, sans-serif" font-size="${mode === 'phone' ? 28 : 26}" fill="${t.muted}">${esc(pack.title)} · ${esc(pack.age)}</text>
    <text x="${cx}" y="${h - 96}" text-anchor="middle" font-family="-apple-system, sans-serif" font-size="22" letter-spacing="4" fill="${t.foil}">UTSAV ’27</text>
  </svg>`;
}

module.exports = {
  buildCalendar2027HTML,
  buildTrackerHTML,
  buildGiftCouponsHTML,
  buildEmojiSheetSVG,
  buildWallpaperSVG
};
