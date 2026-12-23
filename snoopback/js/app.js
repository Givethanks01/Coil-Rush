import { S, load, save, wipe, uid, setPin, checkPin, fileToPhoto, profileById, storageOK } from './store.js';
import { url, isPlaceholder } from './photos.js';
import { DECOYS, render as decoyHTML, esc, tapPoint, screenName, contactCount } from './decoys.js';
import { TONES, VOICES, GOALS, pickTone, script, say, playClip, unlockAudio, primeSpeech, startAlarm, stopAlarm, alarmOn } from './narration.js';
import { openCamera, closeCamera, snap, camState } from './camera.js';

const $ = s => document.querySelector(s), screen = $('#screen'), overlay = $('#overlay'), phone = $('#phone');
const st = () => S.settings;
let route = 'home', arg = null, mode = 'owner'; // 'owner' | 'decoy' | 'reveal'
let decoy = null, tick = null, run = null, pin = null, rec = null;

/* ---------- small pieces ---------- */
const svg = (d, c = '') => `<svg class="${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
export const logo = (cls = '') => `<svg class="logo ${cls}" viewBox="0 0 160 116" role="img" aria-label="SnoopBack" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round"><path d="M31 47C48 12 112 -2 139 42"/><path d="M12 53l24-15 4 27z" fill="currentColor" stroke="none"/><ellipse cx="84" cy="78" rx="54" ry="30"/><circle cx="84" cy="78" r="12" fill="currentColor" stroke="none"/></svg>`;
const chev = svg('M9 5l7 7-7 7', 'chev'), check = svg('M5 12.500l4.500 4.500L19 7', 'check'), gear = svg('M4 7h9M17 7h3M4 17h3M11 17h9M15 5a2 2 0 100 4 2 2 0 000-4zM9 15a2 2 0 100 4 2 2 0 000-4z');
const attr = (a, v) => `data-a="${a}"${v === undefined ? '' : ` data-v="${v}"`}`;
// Navigation bar: back on the left, title in the middle, one action on the right.
const head = (title, to = 'home', extra = '') => `<header class="bar"><button class="back" data-a="pop" data-v="${to}" aria-label="Back">${svg('M15 5l-7 7 7 7')}</button><h1>${title}</h1><span class="end">${extra}</span></header>`;
const group = (rows, title = '', foot = '') => `<section class="grp">${title ? `<h2>${title}</h2>` : ''}<div class="box">${[].concat(rows).filter(Boolean).join('')}</div>${foot ? `<p class="hint">${foot}</p>` : ''}</section>`;
const link = (to, t, val = '', lead = '') => `<button class="line" ${attr('go', to)}>${lead}<span>${t}</span><em>${val}</em>${chev}</button>`;
const act = (a, t, cls = '', v) => `<button class="line ${cls}" ${attr(a, v)}><span>${t}</span></button>`;
const info = (t, v) => `<div class="line"><span>${t}</span><em>${v}</em></div>`;
const toggle = (k, t) => `<label class="line"><span>${t}</span><input type="checkbox" role="switch" data-a="toggle" data-v="${k}" ${k.split('.').reduce((o, x) => o[x], st()) ? 'checked' : ''}></label>`;
// A native select dressed as a settings row, so iPhone shows its own pop-up menu.
const choose = (k, t, opts, cur = st()[k]) => `<label class="line"><span>${t}</span><em>${opts.find(([v]) => String(v) === String(cur))?.[1] ?? ''}</em>${svg('M8 10l4-4 4 4M8 14l4 4 4-4', 'chev')}<select data-a="choose" data-v="${k}" aria-label="${t}">${opts.map(([v, l]) => `<option value="${v}" ${String(v) === String(cur) ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`;
const tickRow = (a, v, t, on, lead = '', end = '') => `<div class="line pickrow">${`<button class="hit" ${attr(a, v)} aria-pressed="${!!on}">${lead}<span>${t}</span>${on ? check : ''}</button>`}${end}</div>`;
const face = (p, cls = '') => { const x = p.photos.find(x => !isPlaceholder(x)); return x ? `<img class="face ${cls}" src="${url(x)}" alt="">` : `<span class="face mono ${cls}">${esc((p.name || '?')[0].toUpperCase())}</span>`; };
const when = t => { const d = new Date(t), h = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }), days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5); return `${days === 0 ? 'Today' : days === 1 ? 'Yesterday' : d.toLocaleDateString([], { day: 'numeric', month: 'short' })}, ${h}`; };
const secs = () => st().fastDemoMode ? 5 : st().timerSeconds;
const current = () => profileById(S.session?.profileId ?? S.ui.profileId) || S.profiles[0];
const alarmText = { 'stopped-by-owner': 'Stopped by you', sounded: 'Sounded', off: 'Off' };
const timerOpts = [[5, '5 sec (demo)'], [10, '10 sec'], [15, '15 sec'], [30, '30 sec'], [60, '1 min']];
let toastT;
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2200); }
const hush = () => { clearTimeout(toastT); const t = $('#toast'); t.classList.remove('on'); t.textContent = ''; }; // no owner messages over a decoy
let sheetCb;
// iPhone-style action sheet. The last action is always the way out.
function ask(title, text, actions) {
  hush();
  overlay.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${title}"><div class="acts"><p><b>${title}</b>${text}</p>${actions.slice(0, -1).map(([l, , c], i) => `<button class="${c || ''}" data-a="sheet" data-v="${i}">${l}</button>`).join('')}</div><button class="cancel" data-a="sheet" data-v="${actions.length - 1}">${actions.at(-1)[0]}</button></div>`;
  sheetCb = actions.map(a => a[1]);
}
const closeSheet = () => { overlay.innerHTML = ''; pin = null; };

/* ---------- owner screens ---------- */
const views = {
  onboard: () => `<section class="hero">${logo()}<h1>SnoopBack</h1><p>Your phone snoops back.</p><div class="grow"></div><p class="fine">A decoy for a phone you own. Playful, not proof, and not a replacement for your phone lock.</p><button class="btn" data-a="onboarded">Continue</button></section>`,
  home() {
    const p = current(), fresh = S.reports.find(r => r.alert && !r.alert.seen);
    return `<header class="bar top"><span></span><button class="end" ${attr('go', 'settings')} aria-label="Settings">${gear}</button></header>
    <section class="status">${p ? `<button ${attr('go', 'profiles')} aria-label="Change who this is for">${face(p, 'big')}<h1>${esc(p.name || 'No name')}</h1><span class="tint">Change</span></button>` : '<h1>No one yet</h1><p>Add someone to begin.</p>'}</section>
    ${group([link('decoy', 'Decoy', DECOYS[S.decoy.type].name), link('reports', 'Activity', S.reports.length ? `${fresh ? '<i class="new" aria-label="New"></i>' : ''}${S.reports.length}` : 'None')])}
    <div class="grow"></div><button class="btn" data-a="${p ? 'ready' : 'newprofile'}">${p ? 'Start' : 'Add someone'}</button>`;
  },
  profiles() {
    return head('Who', 'home', `<button data-a="newprofile" aria-label="Add">${svg('M12 5v14M5 12h14')}</button>`) + (S.profiles.length ? group(S.profiles.map(p => tickRow('pick', p.id, esc(p.name || 'No name'), p.id === current()?.id, face(p), `<button class="inf" ${attr('go', 'edit:' + p.id)} aria-label="Edit ${esc(p.name)}">${svg('M12 3a9 9 0 100 18 9 9 0 000-18zM12 11v5M12 8h.01')}</button>`))) : '<p class="empty">No one yet</p>');
  },
  edit() {
    const p = profileById(arg); if (!p) return views.profiles();
    const own = p.photos.filter(x => !isPlaceholder(x));
    return head(esc(p.name || 'New'), 'profiles') + group(`<label class="line"><input id="pname" value="${esc(p.name)}" maxlength="24" autocomplete="off" placeholder="Name" aria-label="Name"></label>`)
    + group(`<div class="pgrid">${own.map(x => `<figure><img src="${url(x)}" alt=""><button ${attr('delphoto', x.id)} aria-label="Delete photo">${svg('M7 7l10 10M17 7L7 17')}</button></figure>`).join('')}<label class="up" aria-label="Add photos">${svg('M12 5v14M5 12h14')}<input type="file" accept="image/*" multiple data-a="upphotos"></label></div>`, 'Photos')
    + group([...p.facts.map((f, i) => `<div class="line fact"><input value="${esc(f)}" data-a="fact" data-v="${i}" maxlength="90" placeholder="Something true" aria-label="Fact ${i + 1}">${i ? `<button ${attr('factup', i)} aria-label="Move up">${svg('M12 19V6M6 11l6-6 6 6')}</button>` : ''}<button ${attr('factdel', i)} aria-label="Delete fact">${svg('M7 7l10 10M17 7L7 17')}</button></div>`), act('factadd', 'Add a line', 'tint'), act('autofill', 'Suggest lines', 'tint')], 'What it says about them', 'Read aloud in this order.')
    + group(`<label class="line"><span>Picture if there’s no camera</span>${isPlaceholder(p.caughtDemoPhoto) ? '<em>None</em>' : `<img class="face" src="${url(p.caughtDemoPhoto)}" alt="">`}${chev}<input type="file" accept="image/*" data-a="upcaught"></label>`, '', 'Always labelled “Demo photo”.')
    + group(act('delprofile', 'Delete', 'red', p.id));
  },
  decoy() {
    const own = [['gallery', 'Photos', 'multiple'], ['wallpaper', 'Wallpaper', ''], ['avatars', 'Contact pictures', 'multiple']];
    return head('Decoy') + `<div class="dgrid">${Object.entries(DECOYS).map(([k, d]) => `<button data-a="setdecoy" data-v="${k}" aria-pressed="${S.decoy.type === k}"><span class="thumb" data-thumb="${d.first}"></span><b>${d.name}</b></button>`).join('')}</div>`
    + group([...own.map(([k, t, m]) => { const has = k === 'wallpaper' ? S.decoy[k] : S.decoy[k].length; return `<div class="line"><span>${t}</span>${has ? `<button class="tint" ${attr('decoyreset', k)}>Reset</button>` : ''}<label class="tint">${has ? 'Change' : 'Choose'}<input type="file" accept="image/*" ${m} data-a="decoyup" data-v="${k}"></label></div>`; }), choose('frame', 'Looks like', [['iphone', 'iPhone'], ['android', 'Android']])], 'Make it yours');
  },
  voice() {
    const s = st(), clip = S.clips.find(c => c.profileId === clipScope()), names = [['', 'Everyone'], ...S.profiles.map(p => [p.id, esc(p.name)])];
    return head('Voice', 'settings') + group([...Object.entries(VOICES).map(([k, l]) => `<div class="line pickrow"><button class="hit" data-a="set" data-k="voice" data-v="${k}" aria-pressed="${s.voice === k}"><span>${l}</span>${s.voice === k ? check : ''}</button></div>`), act('preview', 'Listen', 'tint')])
    + (s.voice === 'owner-recorded' ? group(rec ? [act('recstop', 'Stop recording', 'red')] : [choose('cscope', 'For', names, clipScope() || ''), act('recstart', clip ? 'Record again' : 'Record', 'tint'), `<label class="line tint"><span>Choose a file</span><input type="file" accept="audio/*" data-a="upclip"></label>`, clip ? `<label class="line"><input id="ccap" data-a="ccap" value="${esc(clip.caption || '')}" maxlength="180" placeholder="What you say, for the caption" aria-label="Caption"></label>` : '', clip ? act('delclip', 'Delete recording', 'red') : ''], '', rec ? 'Recording.' : 'Stays on this phone.') : '')
    + group([...Object.entries(TONES).map(([k, t]) => tickRow('tone', k, t.label, s.toneShuffle ? s.tonesEnabled.includes(k) : s.tonesEnabled[0] === k)), toggle('toneShuffle', 'Shuffle')], 'Mood')
    + group(Object.entries(GOALS).map(([k, g]) => toggle('goals.' + k, g[0])), 'Aim');
  },
  reports() {
    S.reports.forEach(r => { if (r.alert) r.alert.seen = true; }); save('reports');
    return head('Activity', 'home', S.reports.length ? '<button data-a="clearall">Clear</button>' : '') + (S.reports.length ? group(S.reports.map(r => `<button class="line rep" ${attr('go', 'report:' + r.id)}>${r.trapPhoto && !isPlaceholder(r.trapPhoto) ? `<img class="face" src="${url(r.trapPhoto)}" alt="">` : `<span class="face mono">${esc(r.profileName[0] || '?')}</span>`}<span>${esc(r.profileName)}<small>${when(r.triggeredAt)}${r.trapPhotoIsDemo ? ' · Demo photo' : ''}</small></span><em>${r.tapCount == null ? '' : r.tapCount + (r.tapCount === 1 ? ' tap' : ' taps')}</em>${chev}</button>`)) : '<p class="empty">Nothing yet</p>');
  },
  report() {
    const r = S.reports.find(x => x.id === arg); if (!r) return views.reports();
    const h = r.tapHeatmap, ids = h ? [...new Set(h.points.map(p => p.decoyScreenId))] : [], cur = ids.includes(views.scr) ? views.scr : h?.decoyScreenId;
    const pts = h ? h.points.map((p, i) => ({ ...p, i })).filter(p => p.decoyScreenId === cur) : [];
    return head(esc(r.profileName), 'reports') + (r.trapPhoto && !isPlaceholder(r.trapPhoto) ? `<button class="trap" data-a="viewphoto" aria-label="View photo"><img src="${url(r.trapPhoto)}" alt="Photo">${r.trapPhotoIsDemo ? '<i>Demo photo</i>' : ''}</button>` : '')
    + group([info('When', when(r.triggeredAt)), info('Decoy', DECOYS[r.decoyType].name), info('Looked for', `${r.durationSeconds} sec`), r.tapCount == null ? '' : info('Taps', r.tapCount), info('Alarm', alarmText[r.alarmOutcome] || 'Not finished')])
    + (h?.points.length ? `<section class="grp heat"><h2>Where they tapped</h2><div class="hbox"><div class="thumb" data-thumb="${cur}"></div><div class="pts">${pts.slice().reverse().map(p => `<i class="${p.i < 3 ? 'early' : ''}" style="left:${p.x * 100}%;top:${p.y * 100}%;--r:${Math.max(26, 66 - p.i * 6)}px">${p.i < 3 ? `<b>${p.i + 1}</b>` : ''}</i>`).join('')}</div></div>${ids.length > 1 ? `<div class="box">${ids.map(id => tickRow('heatscr', id, `${esc(screenName(id))}`, id === cur)).join('')}</div>` : ''}<p class="hint">1, 2 and 3 came first. Positions only, never what was typed.</p></section>` : '')
    + group([r.trapPhoto && !isPlaceholder(r.trapPhoto) ? act('deltrap', 'Delete photo', 'red') : '', act('delreport', 'Delete all of this', 'red', r.id)]);
  },
  settings() {
    const s = st();
    return head('Settings') + group([choose('timer', 'Reveal after', timerOpts, secs()), choose('timerStart', 'Count from', [['armed', 'Opening'], ['first-tap', 'First tap']]), link('voice', 'Voice', VOICES[s.voice]), choose('alarm', 'Alarm', [[0, 'Off'], [15, 'After 15 sec'], [30, 'After 30 sec'], [60, 'After 1 min']], s.alarmEnabled ? s.alarmCountdownSeconds : 0)])
    + group([toggle('quietCaptureEnabled', 'Take a photo'), toggle('trapPhotosEnabled', 'Keep the photo'), toggle('tapHeatmapEnabled', 'Record taps'), toggle('ownerAlertEnabled', 'Mark new activity')], '', 'One front-camera photo at the reveal. Your phone’s camera light still shows. Everything stays on this phone.')
    + group([`<button class="line" data-a="changepin"><span>Code</span><em>${s.pinIsDemo ? '1234' : 'Set'}</em>${chev}</button>`, toggle('longPressExitEnabled', 'Hold corner to exit')])
    + group([link('notes', 'About'), act('wipe', 'Delete all data', 'red')], '', 'All free. No Pro paywall.');
  },
  notes() {
    const p = (h, ...t) => `<h2>${h}</h2><p>${t.join(' ')}</p>`;
    return head('About', 'settings') + `<div class="prose">${p('What it is', 'A decoy you set up on your own phone. A playful deterrent. It is not proof, not security, and not a replacement for your phone lock. Use it only on a phone you own, and respect other people’s privacy.')}${p('What it can’t do', 'It can’t tell who is holding the phone or that it was unlocked. The name comes from the person you chose. There is no face recognition.', 'It can’t see other apps, messages or photos, and it can’t run in the background. Leave the page and it pauses.')}${p('Camera', 'On only while a decoy is open and you have allowed it. It takes one photo at the reveal, then turns off. Your phone’s camera light always shows. Without a camera, a picture labelled “Demo photo” is used.')}${p('Alarm', 'Depends on your volume, silent mode and browser. Timing is approximate.')}${p('Your data', 'Photos, words, activity, taps and recordings stay in this browser on this phone. No account, no cloud. Deleting removes them. Clearing browser data clears them too.', storageOK ? '' : '<b>This browser is blocking storage, so nothing will be kept when you close the page.</b>')}${p('Android', 'Phones differ by maker and version. This prototype works the same on both.')}${p('Included free', 'Alarm mode · Trap photos · Quiet capture · Owner pass · Tap heatmap')}</div>`;
  },
};
let scope; const clipScope = () => (scope === undefined ? null : scope);

function go(r, a = null, dir = 'push') { [route, arg] = r.includes(':') ? [r.split(':')[0], r.slice(r.indexOf(':') + 1)] : [r, a]; views.scr = null; draw(true, dir); }
const back = {}; // where each screen was scrolled to, so going back returns to the same place
function draw(top, dir = '') {
  if (mode !== 'owner') return;
  phone.className = `${st().frame} owner`;
  if (!S.ui.onboarded) route = 'onboard';
  const old = screen.firstElementChild, y = old?.scrollTop || 0, was = old?.dataset?.r;
  if (was) back[was] = y;
  const el = document.createElement('div'); el.className = `owner-s v-${route}`; el.dataset.r = route; el.innerHTML = views[route]();
  const slide = dir && was && was !== route && !matchMedia('(prefers-reduced-motion:reduce)').matches;
  screen.querySelectorAll('.leaving').forEach(e => e.remove());
  if (slide) {
    old.classList.add('leaving', dir); old.inert = true; old.addEventListener('animationend', () => old.remove(), { once: true }); setTimeout(() => old.remove(), 450);
    el.classList.add('entering', dir); el.addEventListener('animationend', e => e.target === el && el.classList.remove('entering', dir));
    dir === 'pop' ? screen.prepend(el) : screen.append(el);
  } else screen.replaceChildren(el);
  el.scrollTop = !top ? y : dir === 'pop' ? back[route] || 0 : 0;
  thumbs(); desk();
}
const desk = () => document.querySelectorAll('#desk button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === st().frame));
// Live, scaled-down copies of the real decoy screens.
function thumbs() {
  screen.querySelectorAll('[data-thumb]').forEach(el => {
    const w = phone.clientWidth, h = phone.clientHeight, k = el.clientWidth / w;
    if (!w) return; el.innerHTML = `<div class="mini-scr" inert style="width:${w}px;min-height:${h}px;transform:scale(${k})">${decoyHTML(el.dataset.thumb)}</div>`;
    const m = el.firstElementChild; m.firstElementChild.style.minHeight = h + 'px';
    if (el.closest('.hbox')) el.style.height = m.offsetHeight * k + 'px';
  });
}

/* ---------- arm, decoy, timer ---------- */
// Start shows one sheet with the way back in, then goes straight to the decoy. The timer runs from there.
function ready() {
  hush();
  const hold = st().longPressExitEnabled ? ' Or hold it for two seconds.' : '';
  overlay.innerHTML = `<div class="sheet card" role="dialog" aria-modal="true" aria-label="Ready"><i class="grab"></i><h2>To get back in</h2><div class="corner"><i></i></div><p>Tap the top-right corner three times${st().pinIsDemo ? ', then enter <b>1234</b>' : ', then enter your code'}.${hold}</p><button class="btn" data-a="arm">Open ${DECOYS[S.decoy.type].name}</button><button class="btn plain" data-a="revealnow">Reveal now</button></div>`;
}
async function arm(noCam, now) {
  unlockAudio(); primeSpeech();
  const p = current(); if (!p) return;
  if (st().quietCaptureEnabled && !noCam && !(await openCamera())) {
    return ask('No camera', camState === 'not allowed' ? 'Camera access is off. A picture labelled “Demo photo” will show instead.' : 'There is no camera here. A picture labelled “Demo photo” will show instead.', [['Continue without it', () => arm(true, now)], ['Try again', () => arm(false, now)], ['Cancel', () => draw()]]);
  }
  closeSheet();
  S.session = { id: uid(), profileId: p.id, decoyType: S.decoy.type, armedAt: Date.now(), triggeredAt: null, toneUsed: null, outcome: 'armed', tapEvents: [] };
  save('session'); startTimer(); now ? trigger() : openDecoy();
}
function startTimer() {
  clearInterval(tick);
  run = { left: secs(), going: st().timerStart === 'armed', last: performance.now(), since: null };
  tick = setInterval(() => {
    const now = performance.now(), dt = (now - run.last) / 1000; run.last = now;
    if (document.hidden || !run.going || overlay.firstChild) return; // paused in the background and while the PIN pad is up
    run.left -= dt;
    if (run.left <= 0) trigger();
  }, 100);
}
function openDecoy(id = DECOYS[S.session.decoyType].first) {
  hush(); mode = 'decoy'; decoy = { id, from: S.session.decoyType };
  if (run && !run.since && st().timerStart === 'armed') run.since = Date.now();
  phone.className = `${st().frame} in-decoy`;
  screen.innerHTML = decoyHTML(id, decoy.from);
}
function disarm() {
  clearInterval(tick); tick = run = null; closeCamera(); stopReveal();
  const revealed = S.session?.outcome === 'revealed', id = S.session && S.reports.find(r => r.sessionId === S.session.id)?.id;
  S.session = null; save('session'); mode = 'owner'; closeSheet();
  // After a reveal, land on what happened. Otherwise just go home.
  if (revealed && id) { const e = S.reports.find(r => r.id === id); if (e.alert) e.alert.seen = true; save('reports'); go('report:' + id, null, ''); } else go('home', null, '');
}

/* ---------- reveal ---------- */
// The one path for the timer, fast demo mode and Reveal now.
function trigger() {
  clearInterval(tick); tick = null; closeSheet();
  const s = S.session, p = current(), now = Date.now(), shot = st().quietCaptureEnabled ? snap() : null;
  closeCamera();
  const tone = pickTone(), photo = shot ? { id: uid(), data: shot, source: 'trap-capture', createdAt: now } : null;
  Object.assign(s, { triggeredAt: now, toneUsed: tone, outcome: 'revealed' }); S.ui.lastTone = tone;
  const pts = s.tapEvents; s.tapEvents = [];
  const e = {
    id: uid(), sessionId: s.id, profileId: p.id, profileName: p.name, decoyType: s.decoyType, triggeredAt: now,
    durationSeconds: run?.since ? Math.max(1, Math.round((now - run.since) / 1000)) : 0,
    trapPhoto: st().trapPhotosEnabled ? (photo || { ...p.caughtDemoPhoto }) : null, trapPhotoIsDemo: st().trapPhotosEnabled && !photo,
    alarmOutcome: st().alarmEnabled ? null : 'off',
    tapCount: st().tapHeatmapEnabled ? pts.length : null,
    tapHeatmap: st().tapHeatmapEnabled ? { decoyType: s.decoyType, decoyScreenId: pts[0]?.decoyScreenId ?? DECOYS[s.decoyType].first, points: pts } : null,
    alert: st().ownerAlertEnabled ? { firedAt: now, seen: false } : null,
  };
  S.reports.unshift(e); save('reports', 'session', 'ui');
  reveal(e, photo, true);
}
let show = null;
function reveal(entry, photo, flip) {
  const p = current(), tone = S.session.toneUsed || 'teasing';
  const own = p.photos.filter(x => !isPlaceholder(x));
  const lines = script(p, tone, !!photo);
  hush(); mode = 'reveal';
  show = { stop: new AbortController(), entry };
  phone.className = `${st().frame} in-reveal ${flip ? 'flip' : ''}`;
  const shot = photo ? photo.data : isPlaceholder(p.caughtDemoPhoto) ? '' : url(p.caughtDemoPhoto);
  screen.innerHTML = `<div class="reveal">${shot ? `<img class="shot" src="${shot}" alt="">` : `<span class="shot mono">${esc((p.name || '?')[0])}</span>`}
    <div class="tl"><p class="alarm" id="alarm" hidden></p>${photo ? '' : '<b class="demo">Demo photo</b>'}</div>
    ${own.length ? `<div class="show">${own.map((x, i) => `<img src="${url(x)}" class="${i ? '' : 'on'}" alt="">`).join('')}</div>` : ''}
    <div class="low"><h1>Caught.</h1><p class="cap" id="cap" aria-live="polite"></p>${st().alarmEnabled ? '<button class="code" data-a="pinpad">Enter code</button>' : ''}</div></div>`;
  if (st().alarmEnabled) runAlarm(entry);
  narrate(p, lines, show.stop.signal, flip ? 1300 : 300);
}
const wait = (ms, sig) => new Promise(r => { const t = setTimeout(r, ms); sig.addEventListener('abort', () => { clearTimeout(t); r(); }); });
let slide = 0;
function advance(fact) {
  const im = screen.querySelectorAll('.show img'); if (!im.length) return;
  im[slide % im.length].classList.remove('on'); slide++; im[slide % im.length].classList.add('on');
}
async function narrate(p, lines, sig, delay) {
  slide = 0; await wait(delay, sig);
  const cap = (t, fact) => { const c = $('#cap'); if (c) { c.textContent = t; c.classList.toggle('fact', !!fact); } };
  const facts = p.facts.filter(f => f.trim()), clip = st().voice === 'owner-recorded' && (S.clips.find(c => c.profileId === p.id) || S.clips.find(c => !c.profileId));
  if (clip && !sig.aborted) {
    try {
      const { seconds, ended } = await playClip(clip.data, sig); cap(clip.caption || 'A recording from the owner of this phone.');
      let i = 0; const step = Math.max(1500, seconds * 1000 / Math.max(1, facts.length)), iv = setInterval(() => advance(facts.length ? i++ % facts.length : undefined), step);
      sig.addEventListener('abort', () => clearInterval(iv)); advance(facts.length ? i++ : undefined);
      await Promise.race([ended, wait(seconds * 1000 + 800, sig)]); clearInterval(iv); return;
    } catch { /* fall through to a spoken script */ }
  }
  let seen = 0;
  do {
    for (const l of lines) {
      if (sig.aborted) return;
      cap(l.text, l.fact !== undefined); advance(l.fact === undefined ? undefined : p.facts.slice(0, l.fact + 1).filter(f => f.trim()).length - 1); seen++;
      await say(l.text, st().voice, sig); await wait(260, sig);
    }
  } while (st().goals.keepBusy && !sig.aborted && seen < 200);
}
function runAlarm(entry) {
  const end = Date.now() + st().alarmCountdownSeconds * 1000, el = $('#alarm'); el.hidden = false;
  const f = () => {
    const x = Math.ceil((end - Date.now()) / 1000);
    if (x > 0) { el.textContent = `Alarm in ${x}`; return; }
    el.textContent = 'Alarm'; el.classList.add('on');
    if (!alarmOn()) { startAlarm(); entry.alarmOutcome = 'sounded'; save('reports'); }
  };
  f(); show.iv = setInterval(f, 200);
}
function stopReveal() {
  if (!show) return;
  clearInterval(show.iv); show.stop.abort(); stopAlarm();
  if (show.entry && show.entry.alarmOutcome === null) { show.entry.alarmOutcome = 'stopped-by-owner'; save('reports'); }
  show = null;
}

/* ---------- owner pass ---------- */
function pinPad(kind = 'exit') { pin = { v: '', kind }; drawPin(); }
function drawPin(bad) {
  const t = { exit: 'Enter code', new: 'New code', again: 'Once more' }[pin.kind];
  overlay.innerHTML = `<div class="pad ${bad ? 'bad' : ''}" role="dialog" aria-modal="true" aria-label="${t}"><h2>${t}</h2><p class="dots">${[0, 1, 2, 3].map(i => `<i class="${i < pin.v.length ? 'on' : ''}"></i>`).join('')}</p><div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-a="key" data-v="${n}">${n}</button>`).join('')}<button class="t" data-a="padclose">Cancel</button><button data-a="key" data-v="0">0</button><button class="t" data-a="key" data-v="del">Delete</button></div></div>`;
}
async function key(v) {
  if (!pin || pin.busy) return;
  pin.v = v === 'del' ? pin.v.slice(0, -1) : (pin.v + v).slice(0, 4); drawPin();
  if (pin.v.length < 4) return;
  const me = pin; me.busy = true;
  if (me.kind === 'exit') { const ok = await checkPin(me.v); if (pin !== me) return; if (ok) return disarm(); pin = { v: '', kind: 'exit' }; return drawPin(true); }
  if (me.kind === 'new') { pin = { v: '', kind: 'again', first: me.v }; return drawPin(); }
  if (me.v !== me.first) { pin = { v: '', kind: 'new' }; drawPin(true); return toast('Didn’t match. Try again.'); }
  await setPin(me.v); closeSheet(); draw(); toast('Code changed');
}
// Hidden corner: hold two seconds, or tap three times. Taps are also what the heatmap records.
let down = null, hold = null, corner = [];
const inCorner = e => { const b = phone.getBoundingClientRect(); return e.clientX > b.right - 76 && e.clientY < b.top + 76; };
phone.addEventListener('pointerdown', e => {
  if (alarmOn() || mode !== 'owner') unlockAudio();
  if (mode === 'owner' || overlay.contains(e.target)) return;
  down = { x: e.clientX, y: e.clientY, t: Date.now() };
  if (inCorner(e) && st().longPressExitEnabled) hold = setTimeout(() => { down = null; disarm(); }, 2000);
});
const drop = () => { clearTimeout(hold); hold = null; };
phone.addEventListener('pointermove', e => { if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 12) { down = null; drop(); } });
phone.addEventListener('pointercancel', () => { down = null; drop(); });
phone.addEventListener('pointerup', e => {
  drop(); if (!down) return; down = null;
  if (mode === 'decoy' && run) {
    if (!run.going) { run.going = true; run.last = performance.now(); }
    run.since ??= Date.now();
    if (st().tapHeatmapEnabled) { S.session.tapEvents.push({ ...tapPoint(screen, e), timestampMs: Date.now(), decoyScreenId: decoy.id }); save('session'); }
  }
  if (inCorner(e)) { const n = Date.now(); corner = [...corner.filter(t => n - t < 1200), n]; if (corner.length >= 3) { corner = []; setTimeout(pinPad, 30); } }
});
phone.addEventListener('contextmenu', e => { if (mode !== 'owner') e.preventDefault(); });

/* ---------- actions ---------- */
const editP = async f => { const p = profileById(arg); f(p); p.updatedAt = Date.now(); await save('profiles'); draw(); };
const audioData = blob => new Promise((r, j) => { const f = new FileReader(); f.onload = () => r(f.result); f.onerror = j; f.readAsDataURL(blob); });
async function saveClip(blob) {
  const id = clipScope(); S.clips = S.clips.filter(c => c.profileId !== id);
  S.clips.push({ id: uid(), profileId: id, data: await audioData(blob), caption: '', createdAt: Date.now() });
  await save('clips'); draw(); toast('Recording saved on this device');
}
const STARTERS = ['Always says “five minutes”', 'Loves food more than plans', 'Cannot keep a surprise secret', 'Has a favourite side of the bed and defends it', 'Laughs at their own jokes first', 'Never charges their phone', 'Knows exactly what they did', 'Status: busted'];
const A = {
  go: v => go(v), pop: v => go(v, null, 'pop'), sheet: v => { const f = sheetCb[+v]; closeSheet(); f?.(); },
  onboarded() { S.ui.onboarded = true; save('ui'); go('home'); },
  frame(v) { st().frame = v; save('settings'); if (mode === 'decoy') { phone.className = `${v} in-decoy`; screen.innerHTML = decoyHTML(decoy.id, decoy.from); } else if (mode === 'reveal') { phone.classList.remove('iphone', 'android'); phone.classList.add(v); } else draw(); desk(); },
  ready, arm: () => arm(), revealnow: () => arm(false, true),
  choose(k, el) {
    const v = el.value, s = st();
    if (k === 'frame') return A.frame(v); if (k === 'cscope') { scope = v || null; return draw(); }
    if (k === 'timer') { s.fastDemoMode = v === '5'; if (v !== '5') s.timerSeconds = +v; }
    else if (k === 'alarm') { s.alarmEnabled = v !== '0'; if (v !== '0') s.alarmCountdownSeconds = +v; }
    else s[k] = v;
    save('settings'); draw();
  },
  set(v, el) {
    const k = el.dataset.k;
    st()[k] = isNaN(v) ? v : +v; save('settings'); draw();
  },
  toggle(v, el) {
    const [a, b] = v.split('.'); if (b) st()[a][b] = el.checked; else st()[a] = el.checked;
    if (v === 'goals.stop' && el.checked && !st().alarmEnabled) { st().alarmEnabled = true; toast('Alarm turned on'); }
    if (v === 'toneShuffle' && el.checked && st().tonesEnabled.length < 2) st().tonesEnabled = Object.keys(TONES);
    save('settings'); draw();
  },
  tone(v) {
    let t = st().tonesEnabled;
    if (!st().toneShuffle) t = [v, ...t.filter(x => x !== v)]; else if (!t.includes(v)) t = [...t, v]; else if (t.length > 1) t = t.filter(x => x !== v); else toast('Keep at least one tone');
    st().tonesEnabled = t; save('settings'); draw();
  },
  async preview() {
    unlockAudio(); show?.stop.abort(); const c = new AbortController();
    const clip = S.clips.find(x => x.profileId === clipScope());
    if (st().voice === 'owner-recorded' && clip) { try { await playClip(clip.data, c.signal); } catch { toast('This recording can’t be played here'); } return; }
    if (!window.speechSynthesis?.getVoices().length) toast('This browser has no spoken voices. Captions still show.');
    window.speechSynthesis?.cancel(); say(st().voice === 'trailer' ? 'In a world where one partner couldn’t stop snooping… one phone snooped back.' : 'Well, well. Look who couldn’t resist.', st().voice, c.signal);
  },
  ccap(v, el) { const c = S.clips.find(x => x.profileId === clipScope()); if (c) { c.caption = el.value; save('clips'); } },
  delclip: () => ask('Delete recording?', 'It is removed from this device.', [['Delete recording', async () => { S.clips = S.clips.filter(c => c.profileId !== clipScope()); await save('clips'); draw(); }, 'red'], ['Cancel', null]]),
  async recstart() {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true }), r = new MediaRecorder(s), parts = [];
      r.ondataavailable = e => parts.push(e.data);
      r.onstop = () => { s.getTracks().forEach(t => t.stop()); rec = null; saveClip(new Blob(parts, { type: r.mimeType })); };
      r.start(); rec = r; draw();
    } catch { toast('The microphone is not available. You can upload audio instead.'); }
  },
  recstop: () => rec?.stop(),
  upclip: (v, el) => { if (el.files[0]) saveClip(el.files[0]); },
  pick: v => { S.ui.profileId = v; save('ui'); go('home', null, 'pop'); },
  newprofile() { const now = Date.now(), id = uid(); S.profiles.push({ id, name: '', photos: [], facts: [], caughtDemoPhoto: { id: id + '-caught', data: 'sample:partner-caught', source: 'generated-sample', createdAt: now }, createdAt: now, updatedAt: now }); S.ui.profileId = id; save('profiles', 'ui'); go('edit:' + id); },
  delprofile(v) {
    const p = profileById(v);
    ask(`Delete ${esc(p.name || 'this person')}?`, 'Their photos, words, recording and activity go too.', [['Delete profile', async () => {
      S.profiles = S.profiles.filter(x => x.id !== v); S.reports = S.reports.filter(r => r.profileId !== v); S.clips = S.clips.filter(c => c.profileId !== v);
      if (S.ui.profileId === v) S.ui.profileId = S.profiles[0]?.id ?? null; if (scope === v) scope = undefined;
      await save('profiles', 'reports', 'clips', 'ui'); go('profiles', null, 'pop');
    }, 'red'], ['Cancel', null]]);
  },
  async upphotos(v, el) {
    const got = []; let bad = 0; for (const f of el.files) { try { got.push(await fileToPhoto(f)); } catch { bad++; } }
    if (bad) toast(`${bad} ${bad === 1 ? 'file' : 'files'} could not be read as a photo`);
    if (got.length) editP(p => { p.photos = [...p.photos.filter(x => x.source !== 'generated-sample'), ...got]; });
  },
  async upcaught(v, el) { try { const x = await fileToPhoto(el.files[0]); editP(p => { p.caughtDemoPhoto = x; }); } catch { toast('That file could not be read as a photo'); } },
  delphoto: v => editP(p => { p.photos = p.photos.filter(x => x.id !== v); }),
  fact(v, el) { const p = profileById(arg); p.facts[+v] = el.value; p.updatedAt = Date.now(); save('profiles'); },
  factup: v => editP(p => { const i = +v; [p.facts[i - 1], p.facts[i]] = [p.facts[i], p.facts[i - 1]]; }),
  factdown: v => editP(p => { const i = +v; [p.facts[i + 1], p.facts[i]] = [p.facts[i], p.facts[i + 1]]; }),
  factdel: v => editP(p => p.facts.splice(+v, 1)),
  async factadd() { await editP(p => p.facts.push('')); [...screen.querySelectorAll('.facts input')].at(-1)?.focus(); },
  autofill() { editP(p => { const have = p.facts.filter(f => f.trim()), more = STARTERS.filter(f => !have.includes(f)); p.facts = [...have, ...more.slice(0, Math.max(3, 5 - have.length))]; }); },
  setdecoy(v) { S.decoy.type = v; save('decoy'); draw(); },
  async decoyup(v, el) {
    const got = []; for (const f of el.files) { try { got.push(await fileToPhoto(f)); } catch { toast('Some files could not be read as photos'); } }
    if (!got.length) return; S.decoy[v] = v === 'wallpaper' ? got[0] : v === 'avatars' ? got.slice(0, contactCount) : got; await save('decoy'); draw();
  },
  async decoyreset(v) { S.decoy[v] = v === 'wallpaper' ? null : []; await save('decoy'); draw(); },
  viewphoto() { const r = S.reports.find(x => x.id === arg); overlay.innerHTML = `<button class="viewer" data-a="padclose" aria-label="Close photo"><img src="${url(r.trapPhoto)}" alt="Trap photo">${r.trapPhotoIsDemo ? '<i>Demo photo</i>' : ''}</button>`; },
  deltrap: () => ask('Delete this photo?', 'The rest stays.', [['Delete photo', async () => { const r = S.reports.find(x => x.id === arg); r.trapPhoto = null; r.trapPhotoIsDemo = false; await save('reports'); draw(); }, 'red'], ['Cancel', null]]),
  heatscr: v => { views.scr = v; draw(); },
  delreport: v => ask('Delete this entry?', 'The photo and taps go too.', [['Delete entry', async () => { S.reports = S.reports.filter(r => r.id !== v); await save('reports'); go('reports', null, 'pop'); }, 'red'], ['Cancel', null]]),
  clearall: () => ask('Clear all reports?', 'Every photo and tap is removed from this phone.', [['Clear all', async () => { S.reports = []; await save('reports'); draw(); }, 'red'], ['Cancel', null]]),
  changepin: () => pinPad('new'), pinpad: () => pinPad('exit'), key, padclose: () => { closeSheet(); if (mode === 'owner') draw(); },
  wipe: () => ask('Delete all data?', 'SnoopBack starts again from scratch, with code 1234.', [['Delete everything', async () => { clearInterval(tick); closeCamera(); await wipe(); scope = undefined; go('home'); }, 'red'], ['Cancel', null]]),
};
document.addEventListener('click', e => {
  const g = e.target.closest('[data-go]'); if (g && mode === 'decoy' && !g.closest('[inert]')) { decoy.id = g.dataset.go; screen.innerHTML = decoyHTML(decoy.id, decoy.from); return; }
  const el = e.target.closest('[data-a]'); if (!el || /^(INPUT|SELECT)$/.test(el.tagName)) return;
  A[el.dataset.a]?.(el.dataset.v, el);
});
document.addEventListener('change', e => { const el = e.target; if (el.id === 'pname') { const p = profileById(arg); p.name = el.value.trim(); save('profiles'); return; } if (el.dataset.a) A[el.dataset.a]?.(el.dataset.v, el); });
document.addEventListener('input', e => { if (e.target.dataset.a === 'fact') A.fact(e.target.dataset.v, e.target); if (e.target.id === 'pname') { profileById(arg).name = e.target.value.trim(); save('profiles'); } });
document.addEventListener('keydown', e => { if (pin && /^\d$/.test(e.key)) key(e.key); if (pin && e.key === 'Backspace') key('del'); if (e.key === 'Escape' && overlay.firstChild) A.padclose(); });
overlay.addEventListener('click', e => { if (e.target === overlay && mode === 'owner') A.padclose(); }); // tap outside a sheet to close it
addEventListener('resize', () => { if (mode === 'owner') thumbs(); });

/* ---------- start ---------- */
await load();
if (S.session) { // reloaded while armed: stay in the decoy or the reveal, never fall back to the owner screens
  const e = S.reports.find(r => r.sessionId === S.session.id);
  if (S.session.outcome === 'revealed' && e) reveal(e, e.trapPhoto && !e.trapPhotoIsDemo ? e.trapPhoto : null, false);
  else {
    startTimer(); openDecoy();
    const ok = await navigator.permissions?.query({ name: 'camera' }).then(p => p.state === 'granted', () => false);
    if (ok && S.settings.quietCaptureEnabled && mode === 'decoy') openCamera(); // only if already allowed, so no prompt appears in the decoy
  }
} else draw(true);
desk();
