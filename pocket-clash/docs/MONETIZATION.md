# Making money with Pocket Clash: what's built and how to switch it on

## What's in the game

| Feature | Where | Earns from |
|---|---|---|
| **Coin packs** $0.99 / $2.99 / $5.99 / $12.99 | Store (your website) | Stripe |
| **Starter Pack** $2.99, one per player: 5,000 coins, Neon cue, Violet felt, no ads | Store | Stripe |
| **Remove Ads** $1.99, one per player | Store | Stripe |
| **Season Pass** $4.99 a month: 30 tiers, a free and a premium track, exclusive cues and felt | Home → Season Pass | Stripe |
| **Free coins** reward ad: +150, 5 a day | Store | Ad network / portal |
| **Double coins** reward ad after a win | Result screen | Ad network / portal |
| **Ad break between matches**: never before the first match, never for Remove Ads buyers | Automatic | Ad network / portal |
| **Accounts, cloud save, move to another device** (6-letter code) | Store → Your account | (keeps buyers' purchases safe) |

Everything sold is coins or cosmetics. No item changes how the balls move, so
the game is never pay-to-win.

Prices and pack contents live in **`shared/catalog.js`**. Change them there.
The server charges exactly what that file says, so the game and the server
can't disagree.

**How purchases are kept safe**
- A purchase only counts after the server confirms it with Stripe, either
  through Stripe's signed webhook or when the player returns from checkout.
- Each payment is granted exactly once, even if both of those arrive.
- One-time items can't be bought twice.
- Coins earned in offline play are stored on the player's device. Like most
  casual games, that's not cheat-proof, but real-money purchases are.

---

## Part 1. Put the server online (about 20 minutes)

The server runs online matches, accounts and payments. A `render.yaml` at
the **top of the repo** sets it up on **Render** (render.com) in one click. Any
Node or Docker host works too (Fly.io, Railway, a $5 VPS).

1. **Log in to render.com with GitHub.** Let Render see the
   `givethanks01/coil-rush` repo when it asks.
2. **Start the deploy.** Choose **New → Blueprint**, then pick the repo and the
   branch that holds Pocket Clash. Render reads `render.yaml` and creates:
   - a web service named `pocket-clash` (Starter plan, about $7 a month);
   - a 1 GB disk for accounts.
3. **Leave the two Stripe fields empty for now** (Part 2 fills them), then
   click **Apply**. The first deploy takes a few minutes.
4. **Check it.** Open the address Render shows, for example
   `https://pocket-clash-xxxx.onrender.com`. The game should load.
   `/healthz` should say `ok`, and `/api/config` should show `"payments":false`.
5. **Optional:** add your own domain in Render (Settings → Custom domain).
   Return links use your Render address automatically, so set `PUBLIC_URL` only
   if you add a custom domain.

**Without Render**
```
docker build -t pocket-clash .
docker run -p 8080:8080 -v pocket-data:/data --env-file .env pocket-clash
```
See `.env.example` for every setting.

---

## Part 2. Switch on payments with Stripe (about 30 minutes)

1. Create an account at **stripe.com**. Stay in **Test mode** (toggle top right) for now.
2. **Developers → API keys:** copy the **Secret key** (`sk_test_…`). In Render,
   open the `pocket-clash` service → **Environment** and set **`STRIPE_SECRET_KEY`** to it.
   Purchases work with this alone, because the game confirms each payment when the player returns.
   The webhook in step 3 is a backup for players who close the tab mid-payment.
3. **Developers → Webhooks → Add endpoint**:
   - URL: `https://YOUR-ADDRESS/api/stripe/webhook`
   - Events: `checkout.session.completed` and `checkout.session.async_payment_succeeded`
   - Save, then copy the **Signing secret** (`whsec_…`) into **`STRIPE_WEBHOOK_SECRET`**.
4. **Save changes** (Render redeploys). `/api/config` now shows `"payments":true`, and the Store shows the coin packs, offers and the Season Pass
   unlock button.
5. **Test a purchase** with Stripe's test card `4242 4242 4242 4242`, any
   future date and any CVC. You land back in the game with a "Thank you!"
   message and the coins.
6. **Go live:**
   1. In Stripe, finish **account activation**: business details and a bank account.
   2. Swap in the `sk_live_…` key.
   3. Add a live-mode webhook with the same URL and events, and use its secret.
   4. Turn on **Stripe Tax** if you need sales tax or VAT handled.
7. Add a **privacy policy, terms and refund policy** page and link it from
   your site. Stripe and app stores require these.

**Try every flow without a card or an ad network**
- Open the game with `?demopay=1` to simulate purchases.
- Open it with `?demoads=1` to simulate ads.
- Demo ads are on automatically on `localhost`.

---

## Part 3. Ads

- **On CrazyGames and Poki:** their SDK serves the ads and pays you a share.
  Nothing to set up beyond the builds in `docs/PUBLISH-WEB-PORTALS.md`.
- **On your own site:** the game calls `PCPlatform.ads.rewarded()` and
  `PCPlatform.ads.breakNow()` in `public/js/platform.js`. To earn from ads
  there, sign up with a web game ad network (for example AdinPlay or Google
  AdSense for Games / H5 Games Ads). Then fill in those two functions for the
  `web` target, following the network's docs. Until you do, your site shows no
  ads: only purchases.

---

## Part 4. Season Pass

- A new season starts automatically on the 1st of each month (UTC), and
  progress resets. Players keep the items they unlocked.
- Pass XP comes from playing: about 60 for a win, 20 for a loss, 25 for a trick
  shot and 20 for the daily reward. 100 XP is one tier.
- Rewards are in `reward()` in `shared/catalog.js`. To add new exclusive items
  for a season:
  1. Add their look to `CUES` or `FELTS` in `public/js/render.js`.
  2. List them in `EXCLUSIVE` in `shared/catalog.js`.
  3. Return them from `reward()`.

  The test suite checks every exclusive item has a look.

---

## Part 5. Phone apps (App Store / Google Play)

The game already runs on phones in the browser and installs as a web app. To
sell it in the app stores:

1. Wrap `public/` with **Capacitor** (capacitorjs.com): `npx cap init`, then
   `npx cap add ios` and `npx cap add android`.
2. Build with `window.PC_TARGET = 'app'`. Apple and Google require **their
   own billing** for coins and passes inside apps, so Stripe isn't used there.
   Add a native billing plugin (RevenueCat is the easiest) and expose
   `window.PCNativePay.buy(sku)`. It should resolve to `{ id, sku }` once the
   store confirms the purchase. The game already calls it and applies the
   purchase through the same code path.
3. For full safety, verify app store receipts on the server: RevenueCat
   webhooks can call a new endpoint that uses `store.grant()`, like the Stripe
   webhook does.
4. Developer accounts cost $99 a year for Apple and a $25 one-time fee for
   Google. Both review the app before it goes live.

---

## Things to avoid

- **Cash prizes or betting on matches.** In many places that's regulated
  gambling.
- **Paid items that change aim, power or the guide.** Pay-to-win drives
  players away. Keep everything paid cosmetic.
- **Real-money purchases on portal builds,** unless that portal has approved
  it in writing.
