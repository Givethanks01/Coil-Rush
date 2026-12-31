# MotoMart

**Cars, spare parts & accessories you can trust** — a marketplace demo covering all **73 LGAs** in **Lagos (20), Ogun (20) and Oyo (33)**.

Mobile-first, installable (PWA), dark black-and-gold design. No build step and no server required: plain HTML/CSS/JS with sample data stored in the browser.

## Run it

```bash
python3 -m http.server 8080
# Marketplace:  http://localhost:8080/
# Admin panel:  http://localhost:8080/admin/   (demo PIN: 2026)
```

You can also open `index.html` directly, but install-as-app and offline caching need a server (GitHub Pages works: Settings → Pages → deploy from branch).

## What's in the demo

### Buyers
- **Search & filters**: type, category, make/model, body, year, price, condition (Brand New / Tokunbo / Nigerian Used), state → LGA → area, verified sellers only, Safe Pay only, delivery available.
- **My Garage**: save your car (or decode its VIN) and every part is marked **✓ Fits your car** or **✕ Not for your car**; tyres are matched by size.
- **Saved searches & alerts**: e.g. "Toyota under ₦15m in Lagos". In-app, push and SMS options. In the demo, a new listing is simulated about every 75 seconds, and most of them match your saved searches.
- **Contact options**: in-app chat with quick replies ("Is it still available?", "Last price?"), WhatsApp with a pre-filled message, masked calls through the MotoMart Secure Line, and **Make offer** (seller accepts, counters or declines).
- **Safe Pay escrow**: pay by card, transfer or USSD. Money is held until the buyer confirms, with a dispute option, then the seller is paid. Free for buyers.
- **Delivery & pickup**: fee and ETA estimated from your LGA to the seller's (same LGA, same state, interstate). Driver delivery is available for cars.
- **Car inspection booking** (₦15k basic / ₦35k comprehensive) with a sample report.
- **VIN check**: free decode, plus a ₦3,500 history report (customs, accidents, odometer, stolen check).
- **Trust**: phone/NIN/CAC badges, a 0–100 trust score, reviews only from completed Safe Pay deals, one-tap scam reports, and safety tips in every chat.
- **LGA pages**: `#/loc/lagos/ikeja` etc. Each LGA has its own landing page with areas, auto hubs (Ladipo, Berger, ASPAMDA, Owode Onirin…), dealers and nearby LGAs.
- **English / Nigerian Pidgin** toggle.

### Sellers
- **Post-ad wizard**: auto-fill from **VIN or plate number**, a **guided photo checklist** (front ¾, back, interior, odometer, engine…), a fitment builder for parts, a price guide from similar ads, an auto-written description and an ad quality meter.
- **Seller dashboard**: views, chats, offers (accept, counter or decline), Safe Pay sales with payout breakdown, boosts.
- **Boosts**: Bump ₦1,500 (1 day), Featured ₦5,000 (7 days), Top Spot in LGA ₦12,000 (14 days).
- **Fees**: free listing; Safe Pay commission **2.5%, capped at ₦150,000**; inspection and VIN report fees.

### Admin (`/admin/`, separate from the marketplace)
Overview KPIs and charts, listing moderation (approve, reject with reason, remove), scam reports (dismiss, remove, suspend seller), CAC dealer verification, Safe Pay orders and dispute resolution (refund or release), revenue by stream, state and plan, a sortable table of all 73 LGAs, and a sellers list. It shares data live with the marketplace open in the same browser.

### Demo shortcuts
| Thing | Value |
|---|---|
| Sample VINs | `4T1BF1FK5CU512345` (Camry 2012), `2T2BK1BA5FC123456` (RX 350), `5TDYK3DC8DS123456` (Sienna) |
| Sample plates | `KJA-542HL`, `LSR-118BC`, `ABC-777XY`, `IBD-204KD` |
| Phone OTP | `123456` |
| NIN | any 11 digits |
| Admin PIN | `2026` |
| Reset data | Account → Reset demo data |

## Project layout
```
index.html                 app shell
assets/css/app.css         theme & layout
assets/js/data-locations.js   3 states, 73 LGAs, towns, coordinates, auto hubs
assets/js/data-catalog.js     makes/models, parts & accessories, VIN/plate decoding, pricing rules
assets/js/store.js            state, sample data seeding, trust score, fitment, commission
assets/js/ui.js               icons, cards, modals, toasts
assets/js/app.js              router, home, search engine, LGA pages, live simulation
assets/js/listing.js          ad page, chat, offers, Safe Pay, orders, inspection, VIN check
assets/js/sell.js             post-ad wizard, boosts, seller dashboard
assets/js/account.js          account & verification, My Garage, saved, notifications, seller profiles
admin/                        admin console
sw.js, manifest.webmanifest   PWA
```

## Going to production — what's simulated today
Payments (Paystack/Flutterwave escrow), SMS/OTP (e.g. Termii), NIN (NIMC/Prembly/Dojah), CAC lookup, VIN history provider, masked calling, push notifications, image hosting, and a real backend and database. Town lists and "auto hub" labels should be verified locally before launch. Photos are from Unsplash.

## Also in this repository

- [`ifa/`](ifa/README.md): Ewé àti Ifá, a separate app for Yoruba herbs, Ifá, the òrìṣà and consultation requests.
