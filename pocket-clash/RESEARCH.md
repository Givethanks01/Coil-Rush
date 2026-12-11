# Pocket Clash: research and design notes

This compares the two games we're up against: the iMessage pool and snooker games (GamePigeon's 8 Ball is the best known) and Miniclip's *8 Ball Pool*. It covers what each does well, where players complain, and how Pocket Clash answers each point.

> Sources: hands-on knowledge of both games' public features plus a scan of player reviews and complaints from December 2026 ([Trustpilot: 8ballpool.com](https://uk.trustpilot.com/review/8ballpool.com), [Sikayetvar: Miniclip / 8 Ball Pool complaints](https://www.sikayetvar.com/en/miniclip-us/miniclip-fails-to-fix-cheating-issues-in-8-ball-pool), [App Store: 8 Ball Pool](https://apps.apple.com/us/app/8-ball-pool/id543186831)). Review sites are anecdotal: treat them as signals of what players feel, not as measured facts. Nothing here copies either game's name, art, layouts or assets. Pocket Clash is an original game in the same genre.

## 1. iMessage pool and snooker (GamePigeon-style)

| What works | What doesn't |
|---|---|
| No setup: you challenge someone who is already in your chat | **Turn-based and asynchronous.** One shot per message, so a game can last hours or stall |
| Your opponents are friends, so it's social and there's little cheating | iPhone only: Android friends can't play |
| Simple controls: drag to aim, slider for power, a spin dot | No live presence: you never see your opponent line up a shot |
| A long aim guide makes it friendly for casual players | No rankings, progression or reason to improve |
| Short sessions fit around a conversation | Simple physics: thin spin model, few real fouls |

**Takeaway:** players love being able to start a game with someone they know instantly. They lose interest because nothing happens in real time and nothing is at stake.

## 2. Miniclip *8 Ball Pool*

| What works | What doesn't (main complaint themes) |
|---|---|
| Real-time 1v1 matchmaking, huge player pool | **Cheating:** players report aim-assist hacks and say reports go unanswered |
| Clear 8-ball rules: ball in hand on any foul, call pocket on the 8 | **Pay-to-win perception:** cues with stats (aim, power, spin, time) change the game; buying wins power |
| Progression: levels, cities/tables, leagues, pass | **Coins and wagers:** lost coins, "luck over skill", entry fees |
| Polished feel: guideline, spin, shot clock | **Disconnects** count as losses and cost coins and rank |
| Emotes and quick chat instead of free text | Little rule variety; no snooker-style scoring |

**Takeaway:** the real-time core loop is excellent. Trust is the weak spot: fairness, cheating and paying for an edge.

## 3. Design goals for Pocket Clash

1. **Real time, like 8 Ball Pool. Easy to start with a friend, like iMessage.** Live 1v1 with streamed aim: you watch the opponent's cue move as they line up. Invite links and 5-letter room codes work on any device with a browser, including Android and desktop.
2. **Fair by design.**
   - **The server is authoritative.** The client sends only the shot (direction, power, spin, cue position and called pocket). The server re-runs the same deterministic physics and rules, so pots, scores and wins can't be faked. Tests check that a client-sent "I won" is ignored.
   - **Cues are cosmetic.** Every cue plays the same. Unlocks come from level, not money.
   - **Same guide for both players online.** In online play, aim-guide length is fixed for both players.
   - Inputs are validated: power and spin are clamped, ball-in-hand placement and turn order are checked, the move sequence must match, and message floods are capped.
3. **Disconnects aren't instant losses.** You have a 60-second reconnect grace period. A page refresh resumes your seat with a token, and the opponent is told what's happening.
4. **Pool's speed with snooker's depth.**
   - **8-Ball:** the familiar online ruleset.
   - **Snooker (6 reds):** real ball-on logic, free nomination by first contact, re-spotting, foul values, and the frame ends early once it can't be won.
   - **Fusion (new mode):** snooker scoring with 10 reds on a pool table with big pockets, ball in hand anywhere after every foul (+4 to the opponent) and a 25-second shot clock. Pool's aggression, snooker's planning and break-building.
5. **Physics that rewards skill.** A sliding-then-rolling model with real draw, stun and follow; side spin changes the rebound angle off cushions; the pocket jaws are modelled as geometry, so balls can rattle. The simulation is deterministic, so instant replays are exact.
6. **Progression without a casino.** Elo rating, XP and levels, win streaks, best break, and cosmetic cues and cloths. There are no coin wagers.
7. **Respectful social features.** Preset emotes only, no free-text chat, so there's nothing toxic to moderate.

## 4. Feature comparison

| | iMessage pool | 8 Ball Pool | **Pocket Clash** |
|---|---|---|---|
| Real-time play | ✗ (async) | ✓ | ✓ with live aim streaming |
| Play a friend instantly | ✓ (iMessage) | via friends list | ✓ link / code, any device |
| Cross-platform | iPhone only | ✓ (app) | ✓ (web/PWA, installable) |
| Snooker scoring | separate apps | ✗ | ✓ Snooker + Fusion |
| Server-verified results | n/a | unknown to players | ✓ deterministic re-simulation |
| Pay-to-win stats | ✗ | cues with stats | ✗ cosmetic only |
| Reconnect grace | n/a | complaints | ✓ 60 s + seat resume |
| Exact instant replay | ✗ | ✗ | ✓ |
| Offline vs computer | ✗ | limited | ✓ 3 levels, works offline |

## 5. Next steps to beat them at scale

- **Accounts and server-side ratings.** Ratings are stored on the device today; ranked play needs accounts and server-held Elo or Glicko.
- **An iMessage / native wrapper.** Wrap the web game with Capacitor for App Store and Play Store, and add an iMessage extension whose message opens the same live room. That gives you iMessage's instant start with real-time play.
- Leagues and seasons, tournaments (8-player brackets), spectator mode (the server already broadcasts every shot), and a daily trick-shot challenge (deterministic physics makes them easy to verify).
- Anti-cheat analytics: flag accounts whose shot accuracy distribution is superhuman (aim bots can't fake the server, but they can play perfect angles).
- Horizontal scaling: rooms are independent, so shard by room code behind a sticky load balancer.
