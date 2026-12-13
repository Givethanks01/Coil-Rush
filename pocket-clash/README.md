# Pocket Clash: Pool × Snooker, in real time

An original real-time billiards game that combines the speed of online 8-ball with the depth of snooker. You can play it in a browser on a phone or a desktop, or install it as an app (PWA).

- **Real 3D table:** WebGL (three.js r149, MIT, bundled in `public/js/vendor/`) with a perspective camera, spotlight and soft shadows, wooden rails and legs, metal pocket caps, textured balls that roll with the physics and a 3D cue. The default camera sits low behind the cue ball while you aim (drag left or right to turn, or tap a spot to aim at it) and swings up to an overview while the balls run; the menu also offers a fixed overview and a top-down camera; the **360°** button frees the camera so you can circle the table, look down from overhead or from below the rails, and pinch or scroll to zoom before you play (taking a shot returns to the play camera); devices without WebGL fall back to the 2D renderer. Physics, rules and online sync are unchanged.
- **3 modes:** 8-Ball, Snooker (6 reds, full-size table), and **Fusion**, a new hybrid with snooker scoring on a fast pool table, ball in hand after every foul and a 25-second shot clock.
- **Real-time online 1v1:** quick match by rating, or private tables with a 5-letter code or invite link. You see your opponent's cue move live as they aim.
- **Server-authoritative:** the server re-simulates every shot with the same deterministic physics, so results can't be faked.
- **Fair:** cues, cloths and table frames are cosmetic only and every cue plays the same. Online, both players get the same aim guide.
- **Aim guide, Easy or Hard:** Easy shows two lines from the ghost ball: where the object ball goes (green when it will drop) and the cue ball's real path after contact, with draw, follow and side spin. Hard shows one line only and pays 50% more venue prizes.
- **Lively but controlled roll:** cloth drag makes balls settle in a few seconds, so the cue ball no longer circles the table.
- **Offline:** play vs the computer (Rookie, Hustler or Master) or pass & play on one device.
- **Feel:** draw, stun, follow and side spin; pocket jaws that can rattle a ball; modelled sound (ball-on-ball clacks built from the contact impulse, brighter and shorter on harder hits, a leather tip strike, damped rubber cushions, pocket drops that run down the ball return, a rolling rumble that follows ball speed, stereo position and room echo); exact instant replay of the last shot.
- **Progression:** Elo rating, XP and levels, streaks, best break, and cosmetic unlocks.
- **3D home screen:** a live 3D table (your equipped cloth and frame) breaks a rack on a loop with the real physics while the camera circles it; tap it for a quick game. Game modes show rendered 3D balls, each venue card shows its own 3D table, and cards tilt toward your finger and press down like physical buttons.
- **Competitive play:** ranks from Bronze to Grand Master driven by your rating, with promotion and demotion moments. Venue games are best-of-3 matches (race to 2) against a named rival for each venue (Dusty Jo, Slick Vinnie, The Countess, Iron Mae), who taunts your fouls and reacts to your big shots. Forfeiting a match costs rating.
- **Big, readable balls:** ball radius is 3.6 cm on both tables (pockets scaled to match), larger than real-world scale so the game reads well on a phone.
- **Coins and venues:** four venues, each with its own cloth, computer opponent, entry fee and prize, from the free Corner Pub to the Grand Hall, which allows only the one-line guide. Coins come from wins, big shots and a daily reward with a streak, and buy cosmetic cues, cloths and table frames (walnut, oak, ebony, mahogany, rosewood, arctic lacquer, neon) in the shop.
- **Trick Shots:** 12 hand-built puzzles (cuts, banks, kicks, combinations, run-outs) with 1 to 3 stars each. Every level is checked solvable by a solver that uses the real physics.
- **Calling the black:** when you're on the 8, every pocket pulses gold until you tap one; the call then locks to that pocket only (a chip at the top shows it and offers *Change*), and you can't shoot until a pocket is called.
- **Table chat:** quick phrases or your own message (up to 80 characters) in iMessage-style bubbles. Online, messages go through the server with a rate limit and a light word filter; against the computer, the venue rival answers in character.
- **Music:** three original tracks synthesized live, with no audio files: *Felt & Smoke* (lounge jazz), *Neon Break* (synthwave) and *Last Frame* (lo-fi). Switch with the ♪ button on the home screen or from the in-game menu.
- **Pause / play:** the ❚❚ button (or P / Esc) pauses offline games: the shot clock, the computer opponent, the balls and the music all stop until you resume, and the game pauses itself if you switch away. Online matches can't be paused.
- **Notifications:** game messages appear in a Dynamic-Island-style black capsule that grows from the top of the screen, with an icon for fouls, success, calls, chat and music.
- **Promo video:** `node tools/promo/render.js` renders a 77-second 3D trailer from the real game (same renderer, same physics for every shot, same sounds and music) into `tools/promo/out/pocket-clash-promo.mp4` (needs ffmpeg and Playwright's Chromium).
- **Juice:** 3D rolling balls with lighting and shadows, a visible cue stroke, impact sparks, screen shake and haptics, crowd reactions, and shot callouts (DOUBLE, BANK, KICK, COMBO, LONG POT, BREAK & RUN, "So close!" on a rattle), plus confetti on wins.

See [RESEARCH.md](RESEARCH.md) for how this compares with iMessage pool games and Miniclip's 8 Ball Pool, and the reasoning behind each design choice.

## Run it

```bash
cd pocket-clash
npm install
npm start            # http://localhost:8080  (PORT=xxxx to change)
```

Open the URL on two devices, or in two browser windows, to play online. Each player chooses **Play online**, then **Quick match**, or one creates a private table and shares the link.

Offline only, with no server: serve the folder with any static server (`python3 -m http.server` from `pocket-clash/`) and open `/public/`. Online play needs the Node server.

## Test

```bash
npm test
```

The 20 tests cover:
- Deterministic physics: a server run and a frame-by-frame client run give identical results.
- Spin: draw and follow.
- No balls lost through the cushions over 500 random shots.
- 8-ball rules: scratch, groups, wrong ball first, early 8, called pocket, no-rail foul.
- Snooker and Fusion rules: scoring, re-spotting, foul values, ball in hand, frame out of reach.
- Shot clock.
- Input sanitising.
- AI legality and strength.
- A live server check: turn order is enforced, illegal placement is rejected, a client-sent result is ignored, a stale move is rejected, and the server's result matches the client's simulation.

`node test/ai-match.js [mode] [games]` runs computer-vs-computer matches. `node test/solve-challenges.js` checks that every trick-shot level can be solved.

## Controls

| | Touch | Keyboard |
|---|---|---|
| Aim | Drag anywhere on the table | ← → (Shift = fine) |
| Fine aim | Ridged strip on the right | |
| Power and shoot | Pull down the bar on the left, release | ↑ ↓ then Space |
| Spin | Tap the white ball, drag the red dot | |
| Ball in hand | Drag the cue ball | |
| Call the 8 | Tap a pocket | |

## Deploy

Any Node 18+ host works (Render, Railway, Fly.io, a VPS). Start command: `npm start`. The server serves the game and the WebSocket on the same port. Health check: `/healthz`. Put it behind HTTPS so the game connects over `wss://`.

## Making money and publishing

- **Store, Season Pass, reward ads, accounts and Stripe payments** are built in. See [docs/MONETIZATION.md](docs/MONETIZATION.md) to switch them on.
- **Web game sites (CrazyGames, Poki, itch.io):** run `npm run build:all` and follow [docs/PUBLISH-WEB-PORTALS.md](docs/PUBLISH-WEB-PORTALS.md) step by step.
- **Docker / Render:** `Dockerfile` and a top-level `render.yaml` are included. Settings are listed in `.env.example`.

## Project layout

```
pocket-clash/
  shared/   physics.js  deterministic simulation (no trig, fixed step) — used by browser AND server
            rules.js    8-Ball / Snooker / Fusion rules engine (pure functions)
            ai.js       computer opponent: geometric shot search + physics look-ahead
            challenges.js  trick-shot levels and their rules
  server/   server.js   static files + WebSocket rooms, matchmaking, shot clock, reconnects
  public/   index.html, css/, js/ (render3d.js WebGL table, home3d.js 3D home screen, render.js 2D fallback renderer, balls3d.js sphere shading, fx.js effects, game.js controller, net.js, audio.js), PWA files
  test/     run-tests.js, ai-match.js, solve-challenges.js, smoke.js
  tools/    build-single.js  offline single-file build (dist/pocket-clash.html)
```

## Known limits and next steps

- Ratings and progression are stored in the browser (localStorage). Ranked play at scale needs accounts and server-side ratings.
- Snooker is shown on a full-size 12 ft table, so on small phones in portrait the balls are small. Landscape is better.
- Roadmap: accounts and leagues, tournaments, spectating, native app plus an iMessage extension (Capacitor), daily trick-shot challenges, more trick-shot packs. See RESEARCH.md §5.
