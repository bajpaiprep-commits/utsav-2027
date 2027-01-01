// Single source of truth for Utsav '27 packs, pricing (INR), and private master asset mapping.
// All master files live ONLY in ../private-assets/ and are NEVER served statically.

const UPI_CONFIG = {
  upiId: 'srijanbajpai24@ybl',
  merchantName: 'Utsav 27 Studio',
  currency: 'INR'
};

const ADMIN_EMAILS = (process.env.ADMIN_EMAILS || 'bajpaiprep@gmail.com,srijancurrentjob@gmail.com')
  .split(',')
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

const PACKS = [
  {
    id: 'pack-18-20',
    category: '18-20',
    age: '18–20',
    title: 'Plot Twist Pack',
    vibe: 'Meme-first, aesthetic & social',
    price: 49,
    mrp: 149,
    rangeNote: 'Pocket-friendly',
    badge: 'Student Pick',
    badgeClass: '',
    previewImage: '/assets/pack-18-20.jpg',
    masterFile: 'pack-18-20.jpg',
    emojis: ['✨', '🎧', '🪩', '☕', '🎬', '🔥', '💀', '🌟', '🎓', '🍕', '🎵', '💫'],
    items: [
      '30 WhatsApp & IG meme stickers',
      '150 Wishes & Blessing Cards (50 EN + 50 Hindi + 50 Combined EN+हिंदी, deity backgrounds)',
      '"2027 Plot Twist" Story & square HD cards',
      'Full 12-month Printable 2027 Calendar',
      'College glow-up 1-page habit tracker + wallpaper',
      'Custom Y2K chrome & pixel emoji sheet'
    ],
    trackerTitle: 'College Glow-Up & Plot Twist Tracker · 2027',
    trackerSections: [
      'Top 3 Main-Character Goals (Skills, GPA, Project)',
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
    price: 99,
    mrp: 249,
    rangeNote: 'Most popular',
    badge: 'Flagship',
    badgeClass: 'tag-accent',
    previewImage: '/assets/pack-20-25.jpg',
    masterFile: 'pack-20-25.jpg',
    emojis: ['🚀', '☕', '📈', '💼', '🗓️', '🎯', '⚡', '🏆', '📚', '💡', '💻', '🔥'],
    items: [
      'Minimalist HD cards (Square + Story + Banner)',
      '150 Wishes & Blessing Cards (50 EN + 50 Hindi + 50 Combined EN+हिंदी, deity backgrounds)',
      'Full 12-month Printable 2027 Calendar',
      '"2027 Career & Side-Hustle" 1-page planner',
      '40 work & weekend reaction emojis',
      'Matching HD phone & desktop wallpapers'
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
    price: 149,
    mrp: 329,
    rangeNote: 'Creator favorite',
    badge: 'Flagship',
    badgeClass: 'tag-forest',
    previewImage: '/assets/pack-25-30.jpg',
    masterFile: 'pack-25-30.jpg',
    emojis: ['🥂', '✈️', '🌿', '🏃', '📸', '💛', '🧭', '✨', '🏔️', '🧘', '🌅', '❤️'],
    items: [
      'Luxury embossed foil-style HD e-cards',
      '150 Wishes & Blessing Cards (50 EN + 50 Hindi + 50 Combined EN+हिंदी, deity backgrounds)',
      'Full 12-month Printable 2027 Calendar',
      '90-day fitness & travel bucket-list cards',
      'Couple & bestie New Year gift coupons',
      'Clean editorial emoji set + HD wallpaper'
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
    price: 199,
    mrp: 399,
    rangeNote: 'Family edition',
    badge: 'Family Ready',
    badgeClass: 'tag-gold',
    previewImage: '/assets/pack-30-35.jpg',
    masterFile: 'pack-30-35.jpg',
    emojis: ['🪔', '🏡', '📊', '🎁', '👨‍👩‍👧', '🌱', '❤️', '🙏', '💰', '🧳', '🎉', '☀️'],
    items: [
      'Classy editable family HD greeting cards',
      '150 Wishes & Blessing Cards (50 EN + 50 Hindi + 50 Combined EN+हिंदी, deity backgrounds)',
      'Full 12-month Printable 2027 Family Calendar',
      '2027 savings & debt-reset tracker',
      'Thoughtful digital gift vouchers',
      'Kids-and-family sticker set + wallpaper'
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
    price: 249,
    mrp: 499,
    rangeNote: 'Logo-ready',
    badge: 'Logo-Ready',
    badgeClass: '',
    previewImage: '/assets/pack-35-40.jpg',
    masterFile: 'pack-35-40.jpg',
    emojis: ['🏛️', '🖋️', '🤝', '⌚', '🧘', '🌐', '✦', '📊', '🎯', '☕', '📘', '🥂'],
    items: [
      'Executive & client-ready logo e-cards (HD)',
      '150 Wishes & Blessing Cards (50 EN + 50 Hindi + 50 Combined EN+हिंदी, deity backgrounds)',
      'Full 12-month Executive 2027 Printable Calendar',
      'Mindfulness & annual health journal kit',
      'Polished LinkedIn & WhatsApp greeting banners',
      'Understated gold-line icon pack + wallpaper'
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
    id: 'pack-cards-mega',
    category: 'cards',
    age: 'Cards Only',
    title: 'All-Cards & Flip Mega Pack',
    vibe: 'Every card + 3D flip + 10 open booklets (no extras)',
    price: 79,
    mrp: 399,
    rangeNote: 'Save 80%',
    badge: 'Cards Mega',
    badgeClass: 'tag-accent',
    cardsOnly: true,
    previewImage: '/assets/wishes-50-both/religious-01-both.jpg',
    masterFile: 'wishes-50-both/religious/religious-01-both.jpg',
    emojis: ['🙏', '🪔', '✨', '💛', '🎉', '🌸', '☀️', '💫', '🎊', '❤️', '🌺', '🕊️'],
    items: [
      'All 50 English HD cards (Happy, Blessings, Fun, Hindu Deity, Unique)',
      'All 50 हिंदी HD cards (sharp Noto Devanagari)',
      'All 50 Combined EN + हिंदी cards on the same page',
      'Interactive offline 3D Flip Card gallery (EN ⇄ हिंदी)',
      'All 10 Open-Booklet Folded Spreads (1440×900)',
      'Zero clutter — cards & flip cards only (no planners)'
    ],
    trackerTitle: 'All-Cards & Flip Collection · 2027',
    trackerSections: [],
    theme: {
      bg: '#faf4ea',
      panel: '#fffcf7',
      ink: '#201a16',
      muted: '#6f5f53',
      accent: '#c44527',
      foil: '#9e7628',
      dark: false
    }
  },
  {
    id: 'pack-mega',
    category: 'bundle',
    age: 'All Ages',
    title: 'All-Age Mega Bundle',
    vibe: 'Every age pack + 50 wish cards + 5 calendars',
    price: 299,
    mrp: 999,
    rangeNote: 'Save 70%',
    badge: 'Best Value',
    badgeClass: 'tag-accent',
    featured: true,
    previewImage: '/assets/pack-mega.jpg',
    masterFile: 'pack-mega.jpg',
    emojis: ['🎉', '✨', '🪔', '🚀', '🥂', '🎁', '💛', '🌟', '📅', '🏡', '💼', '🌿'],
    items: [
      'All 5 age packs (18–20 through 35–40 HD masters)',
      '150 Wishes & Blessing Cards (50 EN + 50 Hindi + 50 Combined EN+हिंदी, deity backgrounds)',
      'ALL 5 themed Printable 2027 Wall/Desk Calendars',
      'Complete transparent sticker sheet + 60+ emojis',
      '5 resolution/wealth planners + gift vouchers',
      'Bonus phone & desktop 2027 wallpapers'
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
    vibe: '25–50 team/client cards + 50 wish cards + branded calendars',
    price: 999,
    mrp: 2499,
    rangeNote: 'Commercial License',
    badge: 'Corporate Bulk',
    badgeClass: 'tag-gold',
    previewImage: '/assets/pack-bulk.jpg',
    masterFile: 'pack-bulk.jpg',
    emojis: ['🏢', '🤝', '🎯', '🥂', '📣', '🌟', '💼', '🎉', '📅', '🏆', '☕', '✨'],
    items: [
      '25–50 customizable team & client HD e-cards',
      '150 Wishes & Blessing Cards (50 EN + 50 Hindi + 50 Combined EN+हिंदी, deity backgrounds)',
      'Branded 2027 Team Wall & Desk Calendar',
      'Slack, Teams & WhatsApp custom emoji suite',
      'All 5 age packs included for staff & families',
      'Commercial usage license key for gyms/offices/colleges'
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

function getPackById(id) {
  return PACKS.find((p) => p.id === id) || null;
}

function getPublicCatalog() {
  // Never leak server filesystem paths (masterFile) to clients
  return PACKS.map(({ masterFile, ...pub }) => pub);
}

module.exports = {
  UPI_CONFIG,
  ADMIN_EMAILS,
  PACKS,
  getPackById,
  getPublicCatalog
};
