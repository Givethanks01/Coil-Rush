# Pocket Clash launch playbook

This is everything in one place, in the order to do it. Tick the boxes as you go.

Your code lives at **github.com/Givethanks01/PocketClash** (branch `main`).
Your public demo is at **claude.ai/artifact/XDXSVypmzqMn6rAYMaB3Vg**.

---

## 0. What you already have

- **The game:** 3D pool and snooker with 8-Ball, Snooker and Fusion modes.
  - Play vs the computer (4 venues), pass & play, 12 trick shots, and online 1v1.
  - Ranks, chat, 3 music tracks, and pause/play.
- **Money features built in:**
  - **Coin packs:** $0.99 (2,000), $2.99 (6,500), $5.99 (15,000), $12.99 (40,000)
  - **Starter Pack:** $2.99, one per player. 5,000 coins, Neon cue, Violet felt and no ads.
  - **Remove Ads:** $1.99, one per player
  - **Season Pass:** $4.99 each month. 30 tiers with a free and a premium track, plus exclusive cues and cloths.
  - **Reward ads:** free coins (+150, up to 5 a day) and "Double coins" after a win
  - **Ad break between matches:** never before the first match, never for Remove Ads buyers
- **Player accounts:** cloud save, plus a 6-letter code to move to another device.
- **Ready-made portal versions** (attached with this guide):
  - `pocket-clash-crazygames.zip` for CrazyGames
  - `pocket-clash-poki.zip` for Poki
  - `pocket-clash-itch.zip` for itch.io
- **Two promo videos** (sent in chat):
  - landscape 16:9 for YouTube and the portals
  - vertical 9:16 for TikTok, Reels and Shorts

  Save them somewhere safe. The copies on my side are temporary.
- **Two detailed guides in the repo:** `docs/MONETIZATION.md` and
  `docs/PUBLISH-WEB-PORTALS.md`. This playbook is the short version of both.

**The rule I built everything around:** players only ever pay for coins and
looks, never for an advantage. Every cue plays the same. That keeps players
around, and it's what makes them spend.

---

## 1. Accounts you need

Prices are approximate; check each site.

| Account | Cost | What for |
|---|---|---|
| GitHub (you have it) | free | holds the code |
| **Render** (render.com) | about $7 a month (Starter plan) plus about $0.25 a month for the 1 GB disk | runs the server: online play, accounts, payments |
| **Stripe** (stripe.com) | free; about 2.9% + 30¢ per card payment | takes the money |
| **CrazyGames developer** | free | ad money from their players |
| **itch.io** | free | instant public link for testing and feedback |
| **Poki developer** (apply) | free | ad money; selective, apply after you have some traction |
| Domain name (optional) | about $10–15 a year | e.g. `pocketclash.com` |

---

## 2. Put the server online (Render, about 15 minutes)

- [ ] Go to **render.com** and sign up with **GitHub**. When it asks which repos
      it can see, allow **PocketClash**.
- [ ] Click **New → Blueprint**, pick **Givethanks01/PocketClash** and the
      **main** branch.
- [ ] Render reads `render.yaml` and shows:
      - a web service called **pocket-clash** (Starter plan);
      - a **1 GB disk** where player accounts are saved.
- [ ] It asks for `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`. **Leave both
      empty for now** and click **Apply**.
- [ ] Wait for **Live** (3–5 minutes). Your address looks like
      `https://pocket-clash-xxxx.onrender.com`.
- [ ] **Check it works:**
      - open the address: the game loads;
      - add `/healthz` to the end: it says **ok**;
      - add `/api/config` to the end: it shows `"payments":false` (that's
        correct for now).
- [ ] Open the game on **two phones**, then **Play online → Quick match** on
      both. You should get matched into a live game.

**Don't use Render's free plan.** It sleeps when idle, which drops live
matches, and it has no disk, so accounts would be lost.

---

## 3. Switch on payments (Stripe, about 20 minutes)

### 3a. Test mode first: no real money

- [ ] Sign up at **stripe.com**. Keep the **Test mode** switch on (top right).
- [ ] Go to **Developers → API keys** and copy the **Secret key** (starts `sk_test_`).
- [ ] In **Render**, open **pocket-clash → Environment**, paste it into
      **`STRIPE_SECRET_KEY`** and click **Save changes**. Render restarts the
      server, which takes about a minute.
- [ ] Check `/api/config`: it now shows `"payments":true`.
- [ ] In the game, open **Store**. You now see coin packs, Starter Pack,
      Remove Ads and **Unlock Premium** in the Season Pass.
- [ ] **Buy something with the test card.**
      - Card: `4242 4242 4242 4242`
      - Any future date, any 3-digit CVC, any postcode.

      You come back to the game, see **"Thank you!"**, and get the coins.

### 3b. Add the safety-net webhook

The webhook covers players who close the tab during payment.

- [ ] In Stripe, go to **Developers → Webhooks → Add endpoint**.
      - Endpoint URL: `https://YOUR-RENDER-ADDRESS/api/stripe/webhook`
      - Events: `checkout.session.completed` and
        `checkout.session.async_payment_succeeded`
- [ ] Copy the endpoint's **Signing secret** (`whsec_…`) into
      **`STRIPE_WEBHOOK_SECRET`** in Render and save.

### 3c. Go live: real money

- [ ] In Stripe, finish **Activate account**: business details, ID and a bank
      account for payouts.
- [ ] Switch Stripe to **Live mode** and copy the live secret key (`sk_live_`).
      Put it in Render's `STRIPE_SECRET_KEY`.
- [ ] Add the webhook again **in live mode**, with the same URL and events, and
      put its new `whsec_` secret in Render.
- [ ] Optional: turn on **Stripe Tax** to handle sales tax and VAT.
- [ ] Buy one small coin pack yourself with a real card to confirm it works,
      then refund it in Stripe if you like.

**Changing prices:** edit `shared/catalog.js` in the repo. Render redeploys
automatically when `main` changes.

---

## 4. Legal pages (before taking real money)

Stripe and the game portals expect these. Put them on your site, e.g. a simple
page linked from your domain or the itch.io page:

- **Privacy policy:** you store a player name, game progress and purchase
  records, and payments are handled by Stripe. No card numbers touch your server.
- **Terms of use:** coins and items have no cash value; you can't be refunded
  for coins already spent; no cheating; you can ban abusive chat.
- **Refund policy:** for example, "Contact us within 14 days for unused purchases."
- **Contact email.**

Free generators exist (search "privacy policy generator for games"). If you're
selling in the EU or UK, or the game targets kids, it's worth having a lawyer
look over them.

---

## 5. Custom domain (optional, about 15 minutes)

- [ ] Buy a domain from any registrar (Namecheap, Cloudflare, Google/Squarespace).
- [ ] In Render, go to **pocket-clash → Settings → Custom Domains → Add**
      `pocketclash.com` and `www.pocketclash.com`.
- [ ] At your registrar, add the DNS records Render shows you. Render then sets
      up HTTPS by itself.
- [ ] In Render's Environment, set **`PUBLIC_URL`** to `https://pocketclash.com`.
      Stripe's return links then use your domain.

---

## 6. Get on the web game sites

The attached zips are **offline versions**: vs Computer, Pass & play and Trick
Shots, with the portal's ads built in. They don't need your server. Online
matches on portals come later (step 9).

### 6a. itch.io: live in 15 minutes

- [ ] At itch.io, go to **Dashboard → Create new project**.
- [ ] Set **Kind of project: HTML** and upload `pocket-clash-itch.zip`. Tick
      **"This file will be played in the browser"**.
- [ ] Set **Viewport** to 1280 × 720, and tick **Mobile friendly** and
      **Fullscreen button**.
- [ ] Add the cover, screenshots, the landscape video and the description (6d),
      then set it to **Public**.
- [ ] Share the link with friends and in pool and snooker communities to get
      first players and feedback.

### 6b. CrazyGames: ad money, open to everyone

- [ ] Sign up at **developer.crazygames.com**, then click **Submit game**.
- [ ] Choose **HTML5** and upload `pocket-clash-crazygames.zip`.
- [ ] In their **preview / QA tool**, check:
      - the game loads;
      - **Store → Free coins** plays a test ad and gives +150 coins;
      - starting a match, then pausing and resuming, works;
      - the QA panel shows loading, gameplay start/stop and ad events.
- [ ] Fill in the title, description, controls, tags, covers and video.
      Submit.
- [ ] They usually test new games with a small audience first. Good playtime
      and return rates get you a full launch.
- [ ] Read their current **technical and ad requirements** pages once before
      submitting. The game already follows the main rules: only their ads,
      no reward buttons that do nothing, and no outside payments.

### 6c. Poki: bigger audience, you apply

- [ ] Apply at **developers.poki.com**. Include your itch.io link, the promo
      video and any numbers from CrazyGames or itch.io (players, playtime).
- [ ] If they accept, upload `pocket-clash-poki.zip` in their dashboard, test it
      in their inspector, and work through their feedback.
- [ ] Check their terms on **exclusivity** before signing. Some deals ask for
      it, and it affects CrazyGames.

### 6d. What to put on every listing

- **Title:** Pocket Clash: 3D Pool & Snooker
- **Short description:** Real 3D pool and snooker in your browser. 8-Ball,
  Snooker and Fusion, beat four venue rivals, clear 12 trick shots and climb
  from Bronze to Grand Master.
- **Long description:**
  > Pocket Clash is real 3D pool and snooker in your browser. Play 8-Ball,
  > 6-red Snooker, or Fusion, our fast hybrid of the two. Beat the house in four
  > venues from the Corner Pub to the Grand Hall, clear 12 trick shot puzzles,
  > climb the ranks and collect cues and cloths. Drag to aim, pull to shoot, and
  > add spin for screw, stun and side. Smooth physics, a free-look 360° camera
  > and realistic sound.
- **Controls:** Drag to aim · pull the power bar to shoot · tap the white ball
  for spin · 360° button to look around · P to pause
- **Tags:** pool, billiards, snooker, 8 ball, sports, 3D, multiplayer, physics
- **Images:**
  - screenshots from the 3D view (the break, a pocket close-up, the venue cards);
  - check each site's sizes; common ones are 1920×1080, 800×1200 and 800×800.
- **Video:** the landscape promo. Trim to 15–30 seconds if the site asks.

---

## 7. Marketing with the promo videos

- [ ] Post the **vertical video** on **TikTok, Instagram Reels and YouTube
      Shorts**. Put the play link in your bio (itch.io, CrazyGames or your
      domain).
- [ ] Post the **landscape video** on YouTube, and use it on portal pages.
- [ ] Caption ideas:
  - "Called the black, locked the pocket, sank it 🎱 Free in your browser."
  - "Pool and snooker had a baby. It's called Fusion."
  - "Can you clear level 12?"
- [ ] Hashtags: #pool #8ballpool #snooker #billiards #indiegame #browsergame
      #gamedev
- [ ] Short, regular clips work better than one big post. Good ones: a trick
      shot, a close finish, or a new cue from the Season Pass.
- [ ] Post in pool and snooker communities (Reddit, Facebook groups, Discord).
      Ask for feedback rather than just dropping a link.

---

## 8. After launch: the weekly routine

- **Watch these numbers.**
  - **Portal dashboards:** average playtime, day-1 return rate and ads per
    player. These decide whether a portal promotes you.
  - **Stripe dashboard:** how many people buy, and which items.
- **Every month:** a new **Season Pass** starts automatically on the 1st (UTC).
  To keep it fresh, ask me to add new exclusive cues and cloths for the season.
- **Updates:**
  1. Change the code on GitHub; Render redeploys your site automatically.
  2. For portals, rebuild the zips and upload the new version. Ask me and I'll
     make them.
- **Kids and chat:** portals have young players. Chat already masks rude words.
  If a portal asks, I can switch off free-text chat and keep the quick phrases.

---

## 9. Online matches on the portals (after step 2)

Once your server is live, send me your Render address or your domain. I'll
rebuild the CrazyGames, Poki and itch.io zips so they connect to your server.
Players there then get live 1v1 and cloud save too, and you upload those zips as
an update.

If you build them yourself, you need Node.js 18+ on your computer. In the
PocketClash folder, run:
```
npm install
node tools/build-single.js --target=all --server=wss://YOUR-ADDRESS
```

---

## 10. Phone apps (later, once the web version has players)

- Wrap the game with **Capacitor** for the **App Store** ($99 a year) and
  **Google Play** ($25 one-time).
- Inside apps, Apple and Google require **their own payment system** for coins
  and passes, not Stripe. Use **RevenueCat**. The game already has a hook
  (`window.PCNativePay`) for it.
- Full steps are in `docs/MONETIZATION.md`, Part 5. Ask me when you're ready and
  I'll set up the app project.

---

## 11. Never do these

- **Cash prizes or betting on matches.** In many places that's regulated gambling.
- **Paid items that improve aim, power or the guide.** Pay-to-win kills a
  pool game.
- **Real-money purchases on portal versions,** unless that portal approves it
  in writing. The portal zips already have them switched off.
- **Sharing your Stripe secret key** anywhere except Render's Environment page.
  Never put it in the code, a chat or a screenshot.

---

## Quick checklist

- [ ] Render: Blueprint → PocketClash `main` → Apply → game loads
- [ ] Stripe test key in Render → test purchase with 4242 card works
- [ ] Stripe webhook added → `whsec_` in Render
- [ ] Privacy, terms and refund pages up
- [ ] itch.io page live
- [ ] CrazyGames submitted
- [ ] Vertical video posted on TikTok, Reels and Shorts
- [ ] Stripe activated → live keys → real purchase test
- [ ] Send Claude the server address → online-enabled portal zips
- [ ] Apply to Poki
