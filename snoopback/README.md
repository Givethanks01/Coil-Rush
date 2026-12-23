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

## Files

| File | What it does |
|---|---|
| `js/store.js` | Data model (section 10), IndexedDB storage, PIN hash, sample profiles |
| `js/photos.js` | Sample pictures and marked placeholders |
| `js/decoys.js` | The four decoys and tap positions |
| `js/narration.js` | Tones, script assembly, voices, alarm sound |
| `js/camera.js` | Camera on when armed, one photo, camera off |
| `js/app.js` | Owner screens, timer, reveal, owner pass, reports |

### Adding the missing demo pictures

Only three generated photos ship (Marcus: selfie, lifestyle, caught). Everything else is a marked placeholder. To add one, save it as `photos/<slot>.jpg` and add the slot name to `FILES` in `js/photos.js`. Slots: `maya|marcus|sofia` + `-portrait|-selfie|-lifestyle|-dressed-up|-casual|-caught`, and `wallpaper`. For the camera roll, add the file name to `FILES` and `ROLL`. Contact pictures can be uploaded in the app.

## Product notes (sections 11 and 12)

- SnoopBack is a decoy the owner sets up on their own phone. It is a playful deterrent: not proof, not security, not a replacement for the phone lock. Use it only on a device you own and respect other people's privacy.
- It cannot tell that someone unlocked the phone or who they are. The name in the reveal comes from the profile the owner chose. There is no face recognition, enrolment or matching.
- It cannot see other apps, messages or photos, and cannot run in the background. Leaving the page pauses the timer and nothing is captured.
- The camera is on only while a decoy is armed, with permission. The browser and phone camera indicators are untouched.
- When no camera photo exists, a sample labelled "Demo photo" is used. It is never presented as a real capture.
- Alarm sound depends on volume, silent mode and browser. Timing is approximate.
- Photos, facts, reports, tap positions and recordings stay in the browser's storage. Browsers can clear that storage. Delete controls remove the data.
- Tap positions are x, y, time and decoy screen only.
- Android: this prototype uses no Android-only abilities.

## Data model additions

Added to section 10's shapes: `Settings.timerStart`, `tapHeatmapEnabled`, `ownerPinSalt`, `pinIsDemo`; `ReportEntry.profileName`, `alert`; `OwnerVoiceClip.caption`; `DecoyConfig.gallery`, `wallpaper`, `avatars`. `ReportEntry.alarmOutcome` is `null` while a countdown is still running.
