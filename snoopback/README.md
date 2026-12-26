# SnoopBack, Phase 1

**Your phone snoops back.** For partners who can't resist your phone.

A mobile-first interactive prototype of SnoopBack, built from `snoopback-complete-claude-package-v1.1.pdf`. Plain HTML, CSS and JavaScript modules: no build step, no dependencies, no server code.

## Run it

```bash
cd snoopback && python3 -m http.server 8123   # http://localhost:8123
```

The camera, microphone and PIN hashing need `https://` or `localhost`.

## Test it

With the server running (needs Playwright):

```bash
./test/run.sh            # all of section 14, in parallel, about 30 seconds
./test/run.sh /tmp/shots # also saves screenshots
```

Speech and alarm output are checked through stand-ins, because a headless browser has no voices or speaker. Real sound, the real camera and Safari need a real phone.

## How it is laid out

One home screen, one button. Who it is for, the decoy, activity and settings sit one tap away. Standard iPhone patterns throughout: system font, grouped lists, sheets, native pop-up menus, slide transitions, and light or dark from the phone's own setting. Colours are at the top of `css/app.css`; `--navy` is the only accent.

| File | What it does |
|---|---|
| `js/store.js` | Data model (section 10), storage, code hash, sample people |
| `js/photos.js` | Which pictures ship |
| `js/decoys.js` | The four decoys and tap positions |
| `js/narration.js` | Moods, script, voices, alarm sound |
| `js/camera.js` | Camera on when a decoy opens, one photo, camera off |
| `js/app.js` | Screens, timer, reveal, owner code, activity |

Picture sources and rights are in `photos/SOURCES.md`. Marcus is the only sample person. Someone added without photos shows an initial.

### Where this differs from the build package

- The ink-and-lime brand is retired. The brand is now navy (`#1f3a5f`) on neutral, in the system font, with "Caught." instead of "CAUGHT."
- Marcus is the only sample person.
- Onboarding is one screen. The camera is asked for when a decoy first opens. How to exit is shown each time before a decoy opens.
- There is no separate armed screen. Start opens a sheet, then the decoy, and the timer runs from there.
- The reveal shows the photo full screen with their pictures in the corner. Facts appear one at a time as captions, not as a list. There is no scan ring.
- Biometric unlock is not shown until there is a native app.
- The camera roll uses public-domain photographs, not generated ones.

## Product notes (sections 11 and 12)

- SnoopBack is a decoy the owner sets up on their own phone. It is a playful deterrent: not proof, not security, not a replacement for the phone lock. Use it only on a device you own and respect other people's privacy.
- It cannot tell that someone unlocked the phone or who they are. The name in the reveal comes from the profile the owner chose. There is no face recognition, enrolment or matching.
- It cannot see other apps, messages or photos, and cannot run in the background. Leaving the page pauses the timer and nothing is captured.
- The camera is on only while a decoy is open, with permission. The browser and phone camera indicators are untouched.
- When no camera photo exists, a sample labelled "Demo photo" is used. It is never presented as a real capture.
- Alarm sound depends on volume, silent mode and browser. Timing is approximate.
- Photos, facts, reports, tap positions and recordings stay in the browser's storage. Browsers can clear that storage. Delete controls remove the data.
- Tap positions are x, y, time and decoy screen only.
- Android: this prototype uses no Android-only abilities.

## Data model additions

Added to section 10's shapes: `Settings.timerStart`, `tapHeatmapEnabled`, `ownerPinSalt`, `pinIsDemo`; `ReportEntry.profileName`, `alert`; `OwnerVoiceClip.caption`; `DecoyConfig.gallery`, `wallpaper`, `avatars`. `ReportEntry.alarmOutcome` is `null` while a countdown is still running.
