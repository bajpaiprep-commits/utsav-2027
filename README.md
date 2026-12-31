# Utsav ’27 — Digital New Year 2027 Pack Storefront

A zero-dependency, editorial storefront built to sell age-segmented **New Year 2027 digital packs** (greeting cards, WhatsApp/Telegram stickers, custom emojis, and 1-page resolution toolkits) with impulse UPI pricing (`₹49–₹299`) and corporate/family bulk licensing (`₹999`).

## Features

- **Age-Segmented Catalog & Instant Filter Tabs:** 18–20, 20–25 (Flagship), 25–30 (Flagship), 30–35, 35–40, All-Age Mega Bundle (`₹299`), and Team & Family Bulk License (`₹999`) with bespoke editorial artwork.
- **Interactive Pack Preview Modal:** Inspect each pack's greeting card aesthetic, sticker set, custom emoji swatches, 1-page resolution sheet preview, and full deliverables checklist before buying.
- **Live Card Customizer Studio:** Personalize recipient name, sender/brand name, message, aspect ratio (`1:1`, `9:16`, `16:9`), and toggle watermark (`₹0` Free Hook) vs. clean HD export. Downloads real high-resolution PNG cards directly via HTML5 Canvas.
- **Free Hook (`₹0` Viral Drop):** Instant download for 3 free stickers + 1 watermarked 2027 Wish Card with subtle site URL and 1-click WhatsApp share trigger.
- **Instant UPI Checkout Flow & Real `.ZIP` Fulfillment:** Cart drawer with `"Buy 1, Gift 1 Free"` toggle, demo UPI checkout selector (GPay, PhonePe, Paytm, BHIM), and a pure-JS client-side ZIP packager that generates real downloadable PNG cards, sticker sheets, emoji SVG sheets, printable HTML resolution trackers, and a license key immediately upon checkout.
- **Interactive Profit & Volume Estimator:** Pre-loaded with the Organic Launch baseline (5,000 visitors, 4% conversion, ₹99 avg solo price, 20 bulk packs at ₹999, 2.5% gateway fee) plus Viral Reels & Creator/B2B presets.
- **7-Day New Year Content Sprint Playbook:** Daily Reel hooks and caption templates covering Dec 31 – Jan 7 (including the Jan 2 pivot from greeting cards to resolution kits).

## Run Locally

```bash
npm start
```

Open `http://localhost:8080`.

## Connecting a Live Payment Gateway

In `app.js`, find `PAYMENT_CONFIG` to plug in your **Razorpay**, **Cashfree**, or **Cosmofeed** checkout key/URL and webhook endpoint.
