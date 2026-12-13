# Putting Pocket Clash on web game sites, step by step

This guide takes the game from this folder to a live page on a web game site,
where players find it and you earn a share of the ad money.

**Which site first?**

| Site | How you get on | How you earn | Notes |
|---|---|---|---|
| **CrazyGames** | Open sign-up, you submit yourself | Share of ad revenue from their SDK | Best first stop: anyone can submit, clear checklist |
| **Poki** | You apply, their team picks games | Share of ad revenue from their SDK | Big audience, selective. Apply after you have some players or a good promo video |
| **itch.io** | Instant, no review | Optional "pay what you want" or tips | Great for a quick public link and feedback. No ad revenue |

Revenue shares, exclusivity and payout rules change. Read each site's current
developer terms before you sign anything.

---

## Part 1. Prepare (once, about 30 minutes)

1. **Install Node.js 18 or newer** from nodejs.org.
2. **Open a terminal in the `pocket-clash` folder** and run:
   ```
   npm install
   npm test
   ```
   You should see `22 passed, 0 failed`.
3. **Build the portal versions:**
   ```
   npm run build:all
   ```
   This creates:
   - `dist/pocket-clash-crazygames.zip` (upload to CrazyGames)
   - `dist/pocket-clash-poki.zip` (upload to Poki)
   - `dist/pocket-clash.html` (a plain web copy, good for itch.io)

   Each is a single `index.html` of about 0.9 MB, well under every site's size limit.
4. **Optional: online 1v1 on portals.** By default the portal copies play vs
   Computer, Pass & play and Trick Shots. For live online matches and cloud save
   there, first put your server online (see `docs/MONETIZATION.md`, Part 1),
   then build with its address:
   ```
   node tools/build-single.js --target=all --server=wss://YOUR-SERVER-ADDRESS
   ```
5. **Make your store assets.** You need these for every site:
   - **Cover images.** Take screenshots from the game's 3D view. Common sizes
     are 1920×1080 landscape, 800×1200 portrait and 800×800 square. Check each
     site's form for the exact sizes.
   - **A short gameplay video.** Use `tools/promo/out/pocket-clash-promo.mp4`
     (landscape) or the vertical cut from `tools/promo/out-vertical/`. Some
     sites ask for 15–30 seconds, so trim it if needed.
   - **Description, about 150 words.** Example:
     > Pocket Clash is real 3D pool and snooker in your browser. Play 8-Ball,
     > 6-red Snooker or Fusion, our fast hybrid of the two. Beat the house in
     > four venues, clear 12 trick shot challenges, climb from Bronze to Grand
     > Master and collect cues and cloths. Drag to aim, pull to shoot, add spin
     > for screw and side.
   - **Controls text:** "Drag to aim · pull the power bar to shoot · tap the
     white ball to add spin · P to pause".
   - **Category and tags:** Sports, Billiards, Pool, Snooker, 3D, Multiplayer.

### What's already built in for portals

- **Ad SDK events.** Each portal's ad SDK is added automatically in its build.
  The game tells it when loading is finished, when gameplay starts and stops
  (including pause), when there's a natural break between matches, and when a
  reward ad is requested.
- **Reward ads.** "Free coins" (+150, up to 5 a day) and "Double coins" after a
  win. They only show when the portal can serve an ad, so there are no
  rewarded buttons that do nothing.
- **No real-money purchases on portal builds.** Portals take their earnings
  through ads, and most don't allow outside payments. The store there shows
  free coins, cosmetics for coins and the Season Pass free track only.
- **Sound mutes during ads.**
- **Blocked ad script.** If an ad blocker blocks the portal's script, the game
  still runs. It just shows no ad buttons.

---

## Part 2. CrazyGames (about 1 hour plus their review)

1. Go to the **CrazyGames Developer Portal** (developer.crazygames.com) and
   create a free developer account.
2. Click **Submit game** (or "Upload new game").
3. **Game type:** HTML5. **Upload:** `dist/pocket-clash-crazygames.zip`.
4. **Orientation / devices:** landscape and portrait both work. Tick desktop
   and mobile.
5. **Test it in their preview.** The portal opens the game inside their QA
   tool. Check that:
   - the game loads to the home screen;
   - "Free coins" in the Store plays a test ad and gives +150 coins;
   - starting a match and pausing works.

   Their QA tool shows which SDK events fired: you should see loading,
   `gameplayStart`, `gameplayStop` and the ad requests.
6. Fill in the **title, description, controls, tags, cover images and video**
   from Part 1.
7. **Submit for review.** CrazyGames usually starts new games in a small test
   release, then gives a full launch if players stay and play. Watch your stats
   on the developer dashboard.
8. **Updating:** run `npm run build:crazygames` again and upload the new zip
   as a new version on the same game page.

Check their current **technical and ad requirements** pages before
submitting. For example, their docs say a "continue without watching" option
must look the same as the reward button, and only ads from their SDK are
allowed. Pocket Clash already follows both.

---

## Part 3. Poki (apply first)

1. Go to **Poki for Developers** (developers.poki.com) and apply with your game.
   Include a playable link to the web copy (see Part 4: itch.io works) and your
   promo video. Strong first-week stats on CrazyGames or itch.io help.
2. If Poki accepts it, you get access to their developer dashboard. Upload
   `dist/pocket-clash-poki.zip`.
3. **Test in their inspector:** load, play a match, pause and resume, and the
   "Free coins" reward ad. The Poki build calls `gameLoadingFinished`,
   `gameplayStart` and `gameplayStop`, `commercialBreak` between matches and
   `rewardedBreak` for rewards, as their SDK docs describe.
4. Work through any feedback from their team, then they schedule the launch.
5. **Updating:** run `npm run build:poki` and upload the new zip.

---

## Part 4. itch.io (instant public link, 15 minutes)

1. Create an account at itch.io, then go to **Dashboard → Create new project**.
2. **Kind of project:** HTML.
3. **Upload** a zip that contains `index.html`. Copy `dist/pocket-clash.html`,
   rename the copy to `index.html` and zip it. Tick **"This file will be played
   in the browser"**.
4. **Viewport:** 1280×720, and tick **"Mobile friendly"** and **"Fullscreen button"**.
5. **Pricing:** "No payments" or "Donate". Add your cover images and video,
   then **Save**. Set it to **Public** when you're ready.

---

## Part 5. Your own website (where real-money purchases work)

Your own site is the only place the full store appears: coin packs, Starter
Pack, Remove Ads and the Season Pass premium track, paid through Stripe. Follow
`docs/MONETIZATION.md` to deploy the server and switch on payments. Then link to
it from your portal pages where their rules allow it.

---

## Part 6. After launch: what to watch

- **Average playtime and day-1 return rate** on the portal dashboard. These
  decide whether a portal promotes you.
- **Reward ads watched per player.** If it's low, make "Double coins" more
  visible, or add a reward (for example, a free retry in Trick Shots).
- **Update often.** A new Season Pass every month, plus new cues and cloths,
  gives portals and players a reason to come back.
- **Kids and chat.** Web game sites have young players. Online chat already
  masks rude words. If a portal asks, you can hide free-text chat and keep the
  quick lines (the `#chat-form` element in `public/index.html`).
