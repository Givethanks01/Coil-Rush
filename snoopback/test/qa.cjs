// QA run for section 14. Usage: serve this folder on :8123, then run each part, in parallel if you like:
//   for p in setup loop repeat decoys alarm alarm2 voices deletes denied upgrade layout; do node test/qa.cjs $p [screenshot dir] & done; wait
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const URL_ = 'http://localhost:8123/', part = process.argv[2], out = process.argv[3]; let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
// Records what is spoken and any oscillator started, since headless Chromium has no voices or speakers.
const spy = () => {
  window.__said = []; window.__osc = 0; window.__stop = 0;
  const S = { speak(u) { if (u.text.trim()) __said.push({ text: u.text, lang: u.lang, pitch: u.pitch, rate: u.rate }); setTimeout(() => u.onstart?.(), 5); S.t = setTimeout(() => u.onend?.(), 350); }, cancel() { clearTimeout(S.t); }, getVoices: () => [{ name: 'a', lang: 'en-US' }, { name: 'b', lang: 'en-GB' }] };
  Object.defineProperty(window, 'speechSynthesis', { value: S });
  window.SpeechSynthesisUtterance = function (t) { this.text = t; this.pitch = 1; this.rate = 1; };
  const o = OscillatorNode.prototype, a = o.start, b = o.stop; o.start = function () { __osc++; return a.call(this); }; o.stop = function () { __stop++; return b.call(this); };
};
(async () => {
  const b = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const mk = async (perm = ['camera', 'microphone'], vp = { width: 390, height: 664 }, motion) => {
    const c = await b.newContext({ viewport: vp, hasTouch: true, isMobile: vp.width < 600, permissions: perm, deviceScaleFactor: 1, reducedMotion: motion ? 'no-preference' : 'reduce', colorScheme: process.env.DARK ? 'dark' : 'light' }); await c.addInitScript(spy);
    if (!perm.length) await c.addInitScript(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('no', 'NotAllowedError')); });
    const p = await c.newPage(); p.setDefaultTimeout(8000); p.errs = []; p.reqs = [];
    p.on('console', m => m.type() === 'error' && p.errs.push(m.text())); p.on('pageerror', e => p.errs.push(e.message)); p.on('request', r => p.reqs.push(r.url())); p.on('response', r => r.status() >= 400 && p.errs.push(r.status() + r.url()));
    await p.goto(URL_); await p.waitForSelector('.owner-s'); return p;
  };
  const shot = async (p, n) => { if (out) await p.screenshot({ path: path.join(out, n + '.png') }); };
  const T = (p, t) => (async () => { const o = p.locator(`#overlay button:has-text("${t}")`); return (await o.count() ? o : p.locator(`#screen button:has-text("${t}")`)).first().click(); })();
  const a = (p, x, v) => p.locator(`#phone [data-a="${x}"]${v === undefined ? '' : `[data-v="${v}"]`}`).first().click();
  const pin = async (p, s) => { for (const d of s) await p.locator(`.keys [data-v="${d}"]`).click(); };
  const corner = async p => { for (let i = 0; i < 3; i++) { await p.mouse.click(365, 25); } await p.waitForSelector('.pad'); };
  const db = (p, k) => p.evaluate(k => new Promise(r => { const q = indexedDB.open('snoopback', 1); q.onsuccess = () => { const g = q.result.transaction('kv').objectStore('kv').get(k); g.onsuccess = () => { q.result.close(); r(g.result); }; }; }), k);
  const over = async (p, n) => { const r = await p.evaluate(() => { const s = document.querySelector('#screen'), w = document.querySelector('#phone').getBoundingClientRect(); return { doc: document.documentElement.scrollWidth > innerWidth, bad: [...s.querySelectorAll('*')].filter(e => { if (e.closest('.mini-scr,.pts,.show')) return false; const b = e.getBoundingClientRect(); return b.width && (b.right > w.right + 1 || b.left < w.left - 1); }).map(e => e.tagName + '.' + e.className).slice(0, 3), img: [...document.images].filter(i => i.complete && !i.naturalWidth).length }; }); if (r.doc || r.bad.length || r.img) ok(false, `layout ${n}: ${JSON.stringify(r)}`); };

  const ready = async (perm, vp) => { const p = await mk(perm, vp); await T(p, 'Continue'); await p.waitForSelector('.status'); return p; };
  const home = async p => { for (let i = 0; i < 4 && !await p.locator('.status').count(); i++) await p.locator('.owner-s .back').click(); await p.waitForSelector('.status'); };
  const to = async (p, ...x) => { await home(p); for (const r of x) await a(p, 'go', r); };
  const start = async (p, how = 'arm') => { await home(p); await a(p, 'ready'); await a(p, how); await p.waitForSelector(how === 'arm' ? '.scr' : '.reveal'); };
  const leave = async p => { await corner(p); await pin(p, '1234'); await p.waitForSelector('.owner-s'); };
  const pick = (p, k, v) => p.selectOption(`#phone select[data-v="${k}"]`, String(v));
  const clean = p => { ok(p.reqs.every(u => u.startsWith(URL_) || /^(data|blob):/.test(u)), 'nothing requested outside the page itself'); ok(!p.errs.length, 'no console errors ' + p.errs.join(' | ')); };
  let p, r;
  const parts = {
  async setup() {
  p = await mk(); const t0 = await p.evaluate(() => performance.getEntriesByType('navigation')[0].loadEventEnd); console.log('load ms (local)', Math.round(t0));
  await shot(p, '01-welcome'); await over(p, 'welcome'); await T(p, 'Continue'); await shot(p, '02-home'); await over(p, 'home'); await a(p, 'ready'); await shot(p, '03-ready'); await over(p, 'ready'); await p.mouse.click(190, 40); ok(await p.locator('.sheet').count() === 0, 'one tap from welcome to home; tapping outside closes the sheet'); await to(p, 'profiles');
  // profiles
  await shot(p, '05-profiles'); await over(p, 'profiles');
  const prof = await db(p, 'profiles') || await p.evaluate(async () => (await import('/js/store.js')).S.profiles);
  ok(prof.length === 1 && prof[0].name === 'Marcus' && prof[0].caughtDemoPhoto, 'Marcus is the only sample person');
  await a(p, 'newprofile'); await p.fill('#pname', 'Ada <b>x</b>'); await p.locator('[data-a="upphotos"]').setInputFiles([path.join(__dirname, '../photos/marcus-selfie.jpg'), path.join(__dirname, '../photos/marcus-lifestyle.jpg')]); await p.waitForFunction(() => document.querySelectorAll('.pgrid')[0].querySelectorAll('figure').length === 2);
  await a(p, 'autofill'); await p.locator('.fact input').first().fill('Edited fact one'); await a(p, 'factup', '1'); await p.waitForTimeout(150); await shot(p, '06-edit'); await over(p, 'edit');
  let ada = (await db(p, 'profiles'))[1]; ok(ada.name === 'Ada <b>x</b>' && ada.photos.length === 2 && ada.facts[1] === 'Edited fact one', 'create, upload, auto-fill, edit and reorder facts');
  await a(p, 'delprofile'); await T(p, 'Delete profile'); await p.waitForTimeout(200);
  ok((await db(p, 'profiles')).length === 1, 'delete profile removes it from storage');
  await a(p, 'go', 'edit:marcus'); await p.locator('[data-a="upphotos"]').setInputFiles(path.join(__dirname, '../photos/marcus-selfie.jpg')); await p.waitForTimeout(500);
  ok((await db(p, 'profiles'))[0].photos.every(x => x.source === 'user-upload'), 'an upload replaces all samples for that profile');
  await p.locator('.back').click(); await a(p, 'pick', 'marcus'); await p.waitForSelector('.status'); ok(/Marcus/.test(await p.textContent('.status')), 'picking someone returns home with them chosen');
  await to(p, 'settings', 'notes'); const free = await p.textContent('.prose'); await shot(p, '08-notes'); await over(p, 'notes'); await to(p, 'settings'); ok(/Alarm mode · Trap photos · Quiet capture · Owner pass · Tap heatmap/.test(free) && /All free\. No Pro paywall\./.test(await p.textContent('.v-settings')), 'five free features listed, nothing locked');
  await shot(p, '08-settings'); await over(p, 'settings'); await a(p, 'go', 'voice'); await shot(p, '08-voice'); await over(p, 'voice'); await to(p, 'decoy'); await p.waitForTimeout(250); await shot(p, '08-decoy'); await over(p, 'decoy'); await to(p, 'reports'); await shot(p, '08-activity'); await over(p, 'activity');
  clean(p);
  },
  async loop() {
  p = await ready();
  // PIN exit from a decoy leaves nothing
  await start(p); await p.waitForTimeout(100); ok(!/snoopback|camera|reveal/i.test(await p.locator('#phone').innerText()), 'messages decoy has no branding, timer or camera text');
  await p.mouse.click(150, 300); await corner(p); await shot(p, '10-pin'); await pin(p, '9999'); await p.waitForSelector('.pad.bad'); await pin(p, '1234'); await p.waitForSelector('.status');
  ok(!(await db(p, 'reports') || []).length && !(await db(p, 'session')), 'PIN 1234 exits a decoy (wrong PIN refused); owner session leaves no entry or taps');
  // long press
  await start(p); await p.mouse.move(365, 25); await p.mouse.down(); await p.waitForTimeout(2150); await p.mouse.up(); ok(await p.locator('.status').count() === 1 && !(await db(p, 'reports') || []).length, 'long-press exits, no entry');
  // full 15 s run, real (fake-device) capture, taps
  await start(p); const t1 = Date.now(); await p.waitForTimeout(200); await shot(p, '11-messages'); await over(p, 'messages');
  await p.locator('.row').nth(1).click(); await p.waitForTimeout(100); await shot(p, '12-thread'); await over(p, 'thread'); await p.mouse.click(120, 200); await p.locator('.back').click(); await p.locator('.row').nth(3).click(); await p.locator('.back').click(); await p.mouse.click(200, 330);
  const live = await p.evaluate(() => document.querySelector('video.cam')?.srcObject?.active); ok(live === true, 'camera stream is live only inside the armed decoy');
  const inthread = await p.locator('#screen').innerText(); await p.waitForSelector('.reveal', { timeout: 20000 }); const dt = (Date.now() - t1) / 1000; ok(Math.abs(dt - 15) < .8, `reveal fires at 15 s (measured ${dt.toFixed(1)} s from arming)`);
  await p.waitForTimeout(1900); await shot(p, '13-reveal'); await over(p, 'reveal');
  ok(await p.locator('video.cam').count() === 0, 'camera is off after the capture'); ok(await p.locator('.demo').count() === 0 && (await p.getAttribute('img.shot', 'src')).startsWith('data:image/jpeg'), 'captured photo shown full screen, not labelled demo');
  const caps = []; for (let i = 0; i < 40; i++) { const c = await p.textContent('#cap'); if (c && caps.at(-1) !== c) caps.push(c); await p.waitForTimeout(120); }
  const said = (await p.evaluate(() => __said)).map(x => x.text); ok(caps.length > 2 && caps.every(c => said.includes(c)), `captions match narration (${caps.length} checked)`);
  ok(await p.locator('.show img').count() === 2 && await p.locator('.cap').count() === 1, 'their photos play in the corner'); const facts = await p.evaluate(async () => (await import('/js/store.js')).S.profiles[0].facts); ok(facts.some(f => said.some(x => x.includes(f))), 'their facts are captioned and spoken one at a time');
  await leave(p); ok(await p.locator('.v-report').count() === 1, 'after a reveal the code opens that entry'); await p.waitForTimeout(200); await shot(p, '14-report'); await over(p, 'report');
  r = (await db(p, 'reports'))[0]; ok(r.tapCount === 6 && r.tapHeatmap.points.length === 6, `tap count correct (${r.tapCount} of 6)`); ok(r.durationSeconds >= 14 && r.durationSeconds <= 15, `duration ${r.durationSeconds}s`);
  ok(r.tapHeatmap.points.every(q => Object.keys(q).sort().join() === 'decoyScreenId,timestampMs,x,y' && q.x >= 0 && q.x <= 1 && q.y >= 0 && q.y <= 1), 'heatmap stores only x, y, timestamp, decoy screen'); ok(!r.trapPhotoIsDemo && r.trapPhoto.source === 'trap-capture' && r.profileId === 'marcus' && r.decoyType === 'messages' && r.alert.firedAt === r.triggeredAt, 'report and alert have the right profile, decoy, time and trap photo');
  await to(p, 'reports'); await shot(p, '15-activity'); await over(p, 'activity+1'); await p.locator('.rep').click(); await p.waitForTimeout(200); await p.locator('.heat').scrollIntoViewIfNeeded(); await p.evaluate(() => document.querySelector('.owner-s').scrollTo(0, 560)); await p.waitForTimeout(100); await shot(p, '17-taps');
  const live_ = await p.evaluate(async () => { const { render } = await import('/js/decoys.js'), ph = document.querySelector('#phone'), out = []; for (const id of ['messages:list', 'messages:thread:2', 'gallery:grid', 'notes:list', 'notes:note:0', 'home:home']) { const t = document.querySelector('.hbox .thumb'), m = document.createElement('div'); m.className = 'mini-scr'; m.style.width = ph.clientWidth + 'px'; m.innerHTML = render(id); t.append(m); const l = document.createElement('div'); l.style.cssText = 'position:absolute;inset:0;visibility:hidden'; l.innerHTML = render(id); ph.append(l); const h = e => [...e.querySelectorAll('.scr>*:not(.body), .scr>.body>*')].map(x => x.offsetHeight).join(); if (h(m) !== h(l)) out.push(id + ' ' + h(m).slice(0, 60) + ' / ' + h(l).slice(0, 60)); m.remove(); l.remove(); } return out; }); ok(!live_.length, 'report thumbnails lay out exactly like the live decoys ' + live_.join(' | '));
  // heatmap dots sit on the rows that were tapped
  const hit = await p.evaluate(() => { const rows = [...document.querySelectorAll('.hbox .row')].map(e => e.getBoundingClientRect()), d = [...document.querySelectorAll('.pts .early')].map(e => { const b = e.getBoundingClientRect(); return b.top + b.height / 2; }); return d.map(y => rows.findIndex(r => y >= r.top && y <= r.bottom)); }); ok(hit.includes(1), `first dot lands on the chat that was tapped (rows ${hit})`);
  // reload persistence
  await p.reload(); await p.waitForSelector('.status'); ok((await db(p, 'reports')).length === 1 && /Marcus/.test(await p.textContent('.status')), 'profiles, settings and reports survive a reload');
  clean(p);
  },
  async repeat() {
  p = await ready();
  // fast demo + tones + reveal now
  const tones = []; await to(p, 'settings'); await pick(p, 'timer', 5); await home(p);
  await start(p); const t2 = Date.now(); await p.waitForSelector('.reveal'); const fd = (Date.now() - t2) / 1000; ok(Math.abs(fd - 5) < .8, `fast demo reveal at ${fd.toFixed(1)} s`); tones.push((await db(p, 'session')).toneUsed); await leave(p);
  for (let i = 0; i < 5; i++) { await start(p, 'revealnow'); await p.waitForTimeout(120); tones.push((await db(p, 'session')).toneUsed); await leave(p); }
  ok(tones.every((t, i) => !i || t !== tones[i - 1]) && new Set(tones).size > 1, 'tones differ on every repeat: ' + tones.join(', ')); r = await db(p, 'reports'); ok(r.length === 6 && r[0].trapPhoto && r[0].tapHeatmap, 'Reveal now writes the same kind of entry');
  clean(p);
  },
  async decoys() {
  p = await ready();
  // decoys, both frames
  for (const f of ['iphone', 'android']) { await to(p, 'decoy'); await pick(p, 'frame', f);
    for (const d of ['messages', 'gallery', 'notes', 'home']) { await to(p, 'decoy'); await a(p, 'setdecoy', d); await start(p); await p.waitForTimeout(250); await shot(p, `20-${f}-${d}`); await over(p, d); const t = await p.locator('#phone').innerText(); if (/snoopback|nothing was saved|enter/i.test(t)) ok(false, 'branding in ' + d); await p.locator('#screen [data-go]').nth(4).click(); await p.waitForTimeout(200); await shot(p, `21-${f}-${d}-open`); await over(p, d + ' open'); await leave(p); await p.waitForSelector('.status'); } }
  ok(true, 'four decoys open in both frames with no branding');
  clean(p);
  },
  async alarm() { await parts.alarms([15]); },
  async alarm2() { await parts.alarms([30, 60]); },
  async alarms(list) {
  p = await ready();
  // alarm
  for (const s of list) { await to(p, 'settings'); await pick(p, 'alarm', s); await start(p, 'revealnow'); await p.waitForSelector('#alarm:not([hidden])'); const x = await p.textContent('#alarm'); ok(x === `Alarm in ${s}`, `alarm banner starts at ${s}s`);
    if (s === 15) { await p.waitForTimeout(1500); await shot(p, '22-alarm'); await over(p, 'alarm'); await p.waitForSelector('#alarm.on', { timeout: 16000 }); ok(await p.evaluate(() => __osc) >= 2, 'alarm sounds at zero'); await a(p, 'pinpad'); await pin(p, '1234'); await p.waitForSelector('.v-report'); ok(await p.evaluate(() => __stop) >= 2, 'owner code stops the alarm'); ok((await db(p, 'reports'))[0].alarmOutcome === 'sounded', 'outcome: sounded'); }
    else { await a(p, 'pinpad'); await pin(p, '1234'); await p.waitForSelector('.v-report'); if (s === 30) ok((await db(p, 'reports'))[0].alarmOutcome === 'stopped-by-owner', 'outcome: stopped by owner'); } }
  clean(p);
  },
  async voices() {
  p = await ready();
  // voices
  await to(p, 'settings', 'voice'); for (const [v, l] of [['us', 'en-US'], ['uk', 'en-GB'], ['trailer', 'en-US']]) { await p.locator(`[data-k="voice"][data-v="${v}"]`).click(); await a(p, 'preview'); const u = await p.evaluate(() => __said.at(-1)); ok(u.lang === l && (v !== 'trailer' || u.pitch < .6), `voice ${v}: ${u.lang}, pitch ${u.pitch}`); }
  await p.locator('[data-k="voice"][data-v="owner-recorded"]').click(); await a(p, 'recstart'); await p.waitForTimeout(1500); await a(p, 'recstop'); await p.waitForSelector('#ccap'); await p.fill('#ccap', 'Hi. It is me. Put it down.'); await p.locator('#ccap').blur(); await p.waitForTimeout(200); await shot(p, '23-recorded'); await over(p, 'recorded'); await start(p, 'revealnow'); await p.waitForFunction(() => document.querySelector('#cap')?.textContent.startsWith('Hi. It is me'), null, { timeout: 6000 }).then(() => ok(true, 'owner recording plays with its caption'), () => ok(false, 'owner recording'));
  await p.reload(); await p.waitForSelector('.reveal'); ok(true, 'reload during a reveal stays in the reveal'); await leave(p);
  clean(p);
  },
  async deletes() {
  p = await ready(); for (let i = 0; i < 2; i++) { await start(p, 'revealnow'); await leave(p); }
  // deletes
  await to(p, 'reports'); const n0 = (await db(p, 'reports')).length; await p.locator('.rep').first().click(); await a(p, 'viewphoto'); await p.waitForSelector('.viewer'); await p.locator('.viewer').click(); await a(p, 'deltrap'); await p.locator('.sheet button').first().click(); await p.waitForTimeout(200); ok(!(await db(p, 'reports'))[0].trapPhoto, 'trap photo viewable, then deleted from storage');
  await a(p, 'delreport'); await p.locator('.sheet button').first().click(); await p.waitForTimeout(200); ok((await db(p, 'reports')).length === n0 - 1, 'single entry (with heatmap) deleted'); await a(p, 'clearall'); await p.locator('.sheet button').first().click(); await p.waitForTimeout(200); ok((await db(p, 'reports')).length === 0, 'clear all empties storage');
  const s1 = await db(p, 'settings'); ok(!JSON.stringify(s1).includes('1234') && s1.ownerPinHash.length === 64, 'PIN stored only as a salted hash');
  await to(p, 'settings'); await a(p, 'changepin'); await pin(p, '2580'); await pin(p, '2580'); await p.waitForTimeout(400); await start(p); await corner(p); await pin(p, '1234'); await p.waitForSelector('.pad.bad'); await pin(p, '2580'); await p.waitForSelector('.status'); ok(true, 'PIN change works');
  await to(p, 'settings'); await a(p, 'wipe'); await p.locator('.sheet button').first().click(); await p.waitForSelector('.hero'); ok(!(await db(p, 'reports')) && !(await db(p, 'profiles')), 'delete all data empties storage');
  clean(p);
  },
  async upgrade() {
  p = await ready(); // a phone that saved the old samples: one untouched, one the owner edited
  await p.evaluate(async () => { const { S, save } = await import('/js/store.js'), mk = (id, name, updatedAt) => ({ ...S.profiles[0], id, name, updatedAt, photos: S.profiles[0].photos }); S.profiles = [mk('maya', 'Maya', 0), S.profiles[0], mk('sofia', 'Sofia', 5)]; S.ui.profileId = 'maya'; await save('profiles', 'ui'); });
  await p.reload(); await p.waitForSelector('.status'); const n = (await db(p, 'profiles')).map(x => x.id).join(); ok(n === 'marcus,sofia', 'untouched old samples removed, edited ones kept: ' + n); ok(/Marcus/.test(await p.textContent('.status')), 'home falls back to Marcus'); clean(p);
  },
  async denied() {
  p = await ready([]); await a(p, 'ready'); await a(p, 'revealnow'); await p.waitForSelector('.acts'); await shot(p, '30-denied'); await T(p, 'Continue without it'); await p.waitForSelector('.reveal'); await p.waitForTimeout(3800); ok(await p.textContent('.demo') === 'Demo photo', 'camera denied: reveal completes with labelled demo photo'); await shot(p, '31-demo-reveal'); await over(p, 'demo reveal'); await leave(p); ok(await p.textContent('.trap i') === 'Demo photo', 'entry labels the demo photo'); await to(p, 'reports'); ok(/Demo photo/.test(await p.textContent('.rep')), 'list labels the demo photo');
  // someone with no pictures at all
  await to(p, 'profiles'); await a(p, 'newprofile'); await p.fill('#pname', 'Maya'); await p.locator('#pname').blur(); await home(p); await a(p, 'ready'); await a(p, 'revealnow'); await T(p, 'Continue without it'); await p.waitForTimeout(1800); await shot(p, '34-no-pictures'); await over(p, 'no pictures'); ok(await p.locator('.demo').count() === 1, 'no pictures: initial shown, still labelled'); await leave(p); ok(!p.errs.length, 'no console errors (denied) ' + p.errs.join(' | '));
  // waits for the first tap
  await to(p, 'settings'); await pick(p, 'timerStart', 'first-tap'); await pick(p, 'timer', 5); await home(p); await a(p, 'ready'); await a(p, 'arm'); await T(p, 'Continue without it'); await p.waitForSelector('.scr'); await p.waitForTimeout(6000); ok(await p.locator('.reveal').count() === 0, 'first-tap mode waits'); await p.mouse.click(200, 300); await p.waitForSelector('.reveal', { timeout: 6000 }); ok(true, 'first-tap mode reveals after the first tap');
  },
  async layout() {
  p = await ready([], { width: 320, height: 568 }); await over(p, '320 home'); await shot(p, '32-small-home'); for (const r of [['profiles', 'edit:marcus'], ['decoy'], ['settings'], ['settings', 'voice']]) { await to(p, ...r); await over(p, '320 ' + r); } await home(p); await a(p, 'ready'); await over(p, '320 ready'); await a(p, 'revealnow'); await T(p, 'Continue without it'); await p.waitForTimeout(1500); await over(p, '320 reveal'); await shot(p, '32-small');
  p = await mk(undefined, undefined, true); await T(p, 'Continue'); await p.waitForTimeout(600); await a(p, 'go', 'settings'); await p.waitForTimeout(150); const mid = await p.locator('.owner-s').count(); await p.waitForTimeout(500); ok(mid === 2 && await p.locator('.owner-s').count() === 1, 'screens slide in and leave nothing behind'); await p.evaluate(() => document.querySelector('.owner-s').scrollTo(0, 180)); await a(p, 'go', 'notes'); await p.waitForTimeout(600); await p.locator('.back').click(); await p.waitForTimeout(600); ok(await p.evaluate(() => document.querySelector('.owner-s').scrollTop) > 100, 'going back returns to the same place'); ok(!p.errs.length, 'no console errors ' + p.errs.join(' | '));
  p = await mk([], { width: 1200, height: 900 }); await T(p, 'Continue'); await shot(p, '33-desktop'); await p.locator('#desk [data-v="android"]').click(); ok(await p.locator('#phone.android').count() === 1, 'desktop phone frame toggles to Android');
  const src = ['js/app.js', 'js/decoys.js', 'js/narration.js', 'js/photos.js', 'index.html'].map(f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8')).join(''); ok(!/snooptrap|peekproof|taptrap|bae trap/i.test(src), 'no competitor names in the product'); ok(!/\$\d|\btrial\b|subscri/i.test(src), 'no pricing, trials or subscriptions');
  },
  };
  await parts[part](); await b.close(); console.log(part, fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error('CRASH', e.message.slice(0, 900), e.stack.split('\n').filter(l => /qa\.cjs/.test(l))[0]); process.exit(2); });
