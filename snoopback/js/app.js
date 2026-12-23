import { S, load, save, wipe, uid, setPin, checkPin, fileToPhoto, profileById, storageOK } from './store.js';
import { url, isPlaceholder } from './photos.js';
import { DECOYS, render as decoyHTML, esc, tapPoint, screenName, contactCount } from './decoys.js';
import { TONES, VOICES, GOALS, pickTone, script, say, playClip, unlockAudio, primeSpeech, startAlarm, stopAlarm, alarmOn } from './narration.js';
import { openCamera, closeCamera, snap, camState } from './camera.js';

const $ = s => document.querySelector(s), screen = $('#screen'), overlay = $('#overlay'), phone = $('#phone');
const st = () => S.settings;
const FEATURES = [['Alarm mode', 'A wake-up call they can’t ignore'], ['Trap photos', 'Their face, shown right back'], ['Quiet capture', 'The moment, captured calmly'], ['Owner pass', 'Only your PIN or biometrics exit'], ['Tap heatmap', 'See what they went for first']];
let route = 'home', arg = null, mode = 'owner'; // 'owner' | 'decoy' | 'reveal'
let decoy = null, tick = null, run = null, pin = null, rec = null;

/* ---------- small pieces ---------- */
export const logo = (cls = '') => `<svg class="logo ${cls}" viewBox="0 0 160 116" role="img" aria-label="SnoopBack logo"><path d="M31 47C48 12 112 -2 139 42" fill="none" stroke="#F5F7F4" stroke-width="7" stroke-linecap="round"/><path d="M12 53l24-15 4 27z" fill="#F5F7F4"/><ellipse cx="84" cy="78" rx="54" ry="30" fill="none" stroke="#BEF23C" stroke-width="7"/><circle cx="84" cy="78" r="13.500" fill="none" stroke="#BEF23C" stroke-width="10"/></svg>`;
const chev = '<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const tickI = '<svg class="tick" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11"/><path d="M7 12.500l3.500 3.500L17 9" fill="none" stroke="#0B0F0C" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const strip = `<div class="strip"><p>Alarm mode · Trap photos · Quiet capture · Owner pass · Tap heatmap</p><b>All free. No Pro paywall.</b></div>`;
const head = (title, to = 'home', extra = '') => `<header class="bar"><button class="back" data-a="go" data-v="${to}" aria-label="Back"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></svg></button><h1>${title}</h1>${extra}</header>`;
const link = (to, t, sub) => `<button class="line" data-a="go" data-v="${to}"><span><b>${t}</b><small>${sub}</small></span>${chev}</button>`;
const toggle = (k, t, sub, on = k.split('.').reduce((o, x) => o[x], st()), dis = '') => `<label class="line"><span><b>${t}</b><small>${sub}</small></span><input type="checkbox" role="switch" data-a="toggle" data-v="${k}" ${on ? 'checked' : ''} ${dis}></label>`;
const seg = (k, opts, cur = st()[k]) => `<div class="seg" role="group">${opts.map(([v, l]) => `<button data-a="set" data-k="${k}" data-v="${v}" aria-pressed="${String(cur) === String(v)}">${l}</button>`).join('')}</div>`;
const face = (p, cls = '') => `<img class="${cls}" src="${url(p.photos.find(x => !isPlaceholder(x)) || p.photos[0] || p.caughtDemoPhoto)}" alt="">`;
const when = t => new Date(t).toLocaleString([], { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const secs = () => st().fastDemoMode ? 5 : st().timerSeconds;
const current = () => profileById(S.session?.profileId ?? S.ui.profileId) || S.profiles[0];
const alarmText = { 'stopped-by-owner': 'Stopped by owner', sounded: 'Sounded', off: 'Off' };
let toastT;
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2800); }
const hush = () => { clearTimeout(toastT); const t = $('#toast'); t.classList.remove('on'); t.textContent = ''; }; // no owner messages over a decoy
let sheetCb;
function ask(title, text, actions) {
  hush();
  overlay.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${title}"><h2>${title}</h2><p>${text}</p>${actions.map(([l, , c], i) => `<button class="btn ${c || ''}" data-a="sheet" data-v="${i}">${l}</button>`).join('')}</div>`;
  sheetCb = actions.map(a => a[1]);
}
const closeSheet = () => { overlay.innerHTML = ''; pin = null; };

/* ---------- owner screens ---------- */
const views = {
  onboard() {
    const n = S.ui.step;
    if (n === 0) return `<section class="hero">${logo('big')}<h1 class="word">SNOOPBACK</h1><p class="tagl">Your phone snoops back.</p><p class="pos">For partners who can’t resist your phone.</p><div class="grow"></div><p>Arm a screen that looks like your phone. After 15 seconds of snooping, it flips and shows them themselves.</p><p class="dim">SnoopBack is a decoy you set up on your own phone.</p><button class="btn" data-a="step" data-v="1">Set up your first partner</button></section>`;
    const steps = {
      1: ['Everything you need. Nothing locked.', `<div class="feats">${FEATURES.map(([a, b]) => `<div>${tickI}<span><b>${a}</b><small>${b}</small></span></div>`).join('')}</div><div class="pill">All free. No Pro paywall.</div>`, '<button class="btn" data-a="step" data-v="2">Continue</button>'],
      2: ['Camera', `<p>At the reveal, SnoopBack takes one front-camera photo and shows it back to the person holding the phone.</p><p>The camera is on only while a decoy is armed. Your phone’s own camera indicator stays visible. The photo stays on this device.</p><p class="dim">Say no and everything still works, with a sample picture labelled “Demo photo”.</p>`, '<button class="btn" data-a="askcam">Allow camera</button><button class="btn ghost" data-a="step" data-v="3">Not now</button>'],
      3: ['Owner alerts', `<p>When a reveal triggers, an alert is logged in your report with the time, partner profile and decoy.</p><p>In this prototype the alert is simulated inside SnoopBack. It does not send a notification, so there is nothing to allow yet.</p>`, '<button class="btn" data-a="step" data-v="4">Continue</button>'],
      4: ['Your owner pass', `<p>Your demo PIN is</p><p class="demo-pin">1234</p><p>To leave a decoy or a reveal, tap the top-right corner three times and enter it. Or hold that corner for two seconds.</p><p class="dim">Use SnoopBack only on a phone you own, and respect other people’s privacy. It is a playful deterrent. It is not proof, not security, and not a replacement for your phone lock.</p>`, '<button class="btn" data-a="onboarded">Choose a partner</button>'],
    }[n];
    return `<section class="hero step"><div class="mini">${logo()}</div><h1>${steps[0]}</h1>${steps[1]}<div class="grow"></div>${steps[2]}</section>`;
  },
  home() {
    const p = current(), a = !!S.session, unseen = S.reports.filter(r => r.alert && !r.alert.seen);
    return `<header class="brand">${logo()}<b class="word">SNOOPBACK</b></header>
    ${unseen.length ? `<button class="alert" data-a="go" data-v="reports"><b>Owner alert</b><span>${esc(unseen[0].profileName)} decoy triggered, ${DECOYS[unseen[0].decoyType].name.toLowerCase()}, ${when(unseen[0].triggeredAt)}</span></button>` : ''}
    <section class="status ${a ? 'armed' : ''}">${p ? `<div class="ring">${face(p)}</div><h1>${a ? 'Armed' : 'Disarmed'}</h1><p>${esc(p.name)} · ${DECOYS[S.decoy.type].name} · ${secs()}s${st().fastDemoMode ? ' demo' : ''}</p>
      <button class="btn huge" data-a="${a ? 'disarm' : 'arm'}">${a ? 'Disarm' : 'Arm decoy'}</button>${a ? '<button class="btn ghost" data-a="go" data-v="armed">Armed details</button>' : ''}` : `<h1>No partner yet</h1><p>Add a partner profile to arm a decoy.</p><button class="btn huge" data-a="newprofile">Add a partner</button>`}</section>
    <nav class="list">${link('profiles', 'Profiles', `${S.profiles.length} ${S.profiles.length === 1 ? 'partner' : 'partners'}`)}${link('decoy', 'Decoy', DECOYS[S.decoy.type].name)}${link('voice', 'Reveal settings', `${VOICES[st().voice]}, ${st().toneShuffle ? 'shuffled tones' : TONES[st().tonesEnabled[0]].label.toLowerCase()}`)}${link('reports', 'Reports', S.reports.length ? `${S.reports.length} ${S.reports.length === 1 ? 'entry' : 'entries'}` : 'Nothing yet')}${link('settings', 'Settings', 'Timer, alarm, owner pass, privacy')}</nav>${strip}`;
  },
  profiles() {
    return head('Profiles', 'home', '<button class="add" data-a="newprofile">Add</button>') + `<div class="cards">${S.profiles.map(p => { const sel = p.id === current()?.id; return `<article class="pcard ${sel ? 'sel' : ''}"><button class="main" data-a="pick" data-v="${p.id}" aria-label="Use ${esc(p.name)}">${face(p)}<span><b>${esc(p.name)}</b><small>${p.photos.length} photos · ${p.facts.length} facts</small>${sel ? `<i>${S.session ? 'Armed' : 'Selected'}</i>` : ''}</span></button><div><button data-a="go" data-v="edit:${p.id}">Edit</button><button data-a="delprofile" data-v="${p.id}">Delete</button></div></article>`; }).join('') || '<p class="empty">No partners yet. Add one to arm a decoy.</p>'}</div>`;
  },
  edit() {
    const p = profileById(arg); if (!p) return views.profiles();
    const samples = p.photos.some(x => x.source === 'generated-sample');
    return head(esc(p.name || 'New partner'), 'profiles') + `<div class="form"><label class="f"><span>Name</span><input id="pname" value="${esc(p.name)}" maxlength="24" autocomplete="off" placeholder="Their name"></label>
    <h2>Photos</h2>${samples ? '<p class="dim">These are samples. The first photo you add replaces all of them.</p>' : ''}
    <div class="pgrid">${p.photos.map(x => `<figure><img src="${url(x)}" alt="">${`<button data-a="delphoto" data-v="${x.id}" aria-label="Delete photo">×</button>`}</figure>`).join('')}<label class="up"><input type="file" accept="image/*" multiple data-a="upphotos">Add photos</label></div>
    <h2>Facts</h2><p class="dim">Short lines, read aloud in this order.</p>
    <ol class="facts">${p.facts.map((f, i) => `<li><input value="${esc(f)}" data-a="fact" data-v="${i}" maxlength="90" aria-label="Fact ${i + 1}"><button data-a="factup" data-v="${i}" ${i ? '' : 'disabled'} aria-label="Move up">↑</button><button data-a="factdown" data-v="${i}" ${i < p.facts.length - 1 ? '' : 'disabled'} aria-label="Move down">↓</button><button data-a="factdel" data-v="${i}" aria-label="Delete fact">×</button></li>`).join('')}</ol>
    <div class="two"><button class="btn ghost" data-a="factadd">Add a fact</button><button class="btn ghost" data-a="autofill">Auto-fill facts</button></div><p class="dim">Auto-fill uses ready-made lines you can edit. It never looks at anyone’s accounts or data.</p>
    <h2>Demo photo</h2><p class="dim">Shown in the reveal, labelled “Demo photo”, when there is no camera photo.</p>
    <div class="pgrid"><figure><img src="${url(p.caughtDemoPhoto)}" alt=""></figure><label class="up"><input type="file" accept="image/*" data-a="upcaught">Replace</label></div>
    <button class="btn" data-a="go" data-v="profiles">Done</button><button class="btn quiet" data-a="delprofile" data-v="${p.id}">Delete profile</button></div>`;
  },
  decoy() {
    return head('Decoy') + `<div class="dgrid">${Object.entries(DECOYS).map(([k, d]) => `<button data-a="setdecoy" data-v="${k}" aria-pressed="${S.decoy.type === k}"><span class="thumb" data-thumb="${d.first}"></span><b>${d.name}</b></button>`).join('')}</div>
    <div class="form"><h2>Your own decoy pictures</h2><p class="dim">Optional. Your pictures replace the samples and stay on this device.</p>
    ${[['gallery', 'Photo gallery', S.decoy.gallery.length ? `${S.decoy.gallery.length} of yours` : 'Samples', 'multiple'], ['wallpaper', 'Home wallpaper', S.decoy.wallpaper ? 'Yours' : 'Sample', ''], ['avatars', 'Contact pictures', S.decoy.avatars.length ? `${S.decoy.avatars.length} of ${contactCount}` : 'Initials', 'multiple']].map(([k, t, s, m]) => `<div class="line"><span><b>${t}</b><small>${s}</small></span>${S.decoy[k]?.length || (k === 'wallpaper' && S.decoy[k]) ? `<button class="mini-b" data-a="decoyreset" data-v="${k}">Reset</button>` : ''}<label class="mini-b">Choose<input type="file" accept="image/*" ${m} data-a="decoyup" data-v="${k}"></label></div>`).join('')}</div>`;
  },
  armed() {
    const p = current(), s = S.session; if (!s) return views.home();
    const first = st().timerStart === 'first-tap';
    return head('Armed') + `<section class="armedv"><div class="count"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="54"/><circle class="p" cx="60" cy="60" r="54" pathLength="100"/></svg><b id="cd">${Math.ceil(run?.left ?? secs())}</b></div><p id="cdt">${first ? 'Waiting for the first tap in the decoy' : 'seconds until the reveal'}</p>
    <button class="btn huge" data-a="opendecoy">Open ${DECOYS[s.decoyType].name.toLowerCase()}</button><div class="two"><button class="btn ghost" data-a="revealnow">Reveal now</button><button class="btn ghost" data-a="disarm">Disarm</button></div></section>
    <div class="list"><div class="line"><span><b>Timer starts</b><small>${first ? 'Leave the phone. It waits for them.' : 'Counting from the moment you armed.'}</small></span>${seg('timerStart', [['armed', 'Armed'], ['first-tap', 'First tap']])}</div>
    ${toggle('fastDemoMode', 'Fast demo mode', 'Demo only: 5 seconds, for filming')}</div>
    <dl class="facts2"><div><dt>Partner</dt><dd>${esc(p.name)}</dd></div><div><dt>Decoy</dt><dd>${DECOYS[s.decoyType].name}</dd></div><div><dt>Timer</dt><dd>${secs()} seconds${st().fastDemoMode ? ' (demo)' : ''}</dd></div><div><dt>Alarm</dt><dd>${st().alarmEnabled ? `${st().alarmCountdownSeconds} seconds` : 'Off'}</dd></div><div><dt>Camera</dt><dd>${!st().quietCaptureEnabled ? 'Off. Demo photo will show' : camState === 'allowed' ? 'On, indicator visible' : 'Not in use. Demo photo will show'}</dd></div></dl>
    <p class="hint">To disarm from inside the decoy, tap the top-right corner three times and enter your PIN${st().pinIsDemo ? ' (1234)' : ''}.${st().longPressExitEnabled ? ' Or hold that corner for two seconds.' : ''}</p>`;
  },
  voice() {
    const s = st(), clip = S.clips.find(c => c.profileId === clipScope()) , names = [['', 'All partners'], ...S.profiles.map(p => [p.id, p.name])];
    return head('Reveal settings') + `<div class="form"><h2>Voice</h2><div class="opts">${Object.entries(VOICES).map(([k, l]) => `<button data-a="set" data-k="voice" data-v="${k}" aria-pressed="${s.voice === k}"><b>${l}</b></button>`).join('')}</div><button class="btn ghost" data-a="preview">Hear this voice</button>
    ${s.voice === 'owner-recorded' ? `<div class="clip"><label class="f"><span>Recording for</span><select id="cscope" data-a="cscope">${names.map(([v, l]) => `<option value="${v}" ${v === (clipScope() || '') ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
      ${rec ? '<button class="btn" data-a="recstop">Stop recording</button><p class="dim">Recording now.</p>' : `<div class="two"><button class="btn ghost" data-a="recstart">${clip ? 'Record again' : 'Record'}</button><label class="btn ghost">Upload audio<input type="file" accept="audio/*" data-a="upclip"></label></div><p class="dim">Recording asks for your microphone. The clip stays on this device.</p>`}
      ${clip ? `<label class="f"><span>Caption, shown while it plays</span><input id="ccap" data-a="ccap" value="${esc(clip.caption || '')}" maxlength="180" placeholder="Type what you say in the recording"></label><button class="btn quiet" data-a="delclip">Delete recording</button>` : '<p class="dim">No recording yet. The US English voice plays until you add one.</p>'}</div>` : ''}
    <h2>Tone</h2>${toggle('toneShuffle', 'Shuffle tones', 'Never the same show twice in a row')}<div class="opts three">${Object.entries(TONES).map(([k, t]) => `<button data-a="tone" data-v="${k}" aria-pressed="${s.toneShuffle ? s.tonesEnabled.includes(k) : s.tonesEnabled[0] === k}"><b>${t.label}</b></button>`).join('')}</div>
    <h2>Goals</h2><p class="dim">All optional.</p>${Object.entries(GOALS).map(([k, g]) => toggle('goals.' + k, g[0], g[1])).join('')}</div>`;
  },
  reports() {
    S.reports.forEach(r => { if (r.alert) r.alert.seen = true; }); save('reports');
    return head('Reports', 'home', S.reports.length ? '<button class="add" data-a="clearall">Clear all</button>' : '') + (S.reports.map(r => `<article class="rep"><button class="main" data-a="go" data-v="report:${r.id}">${r.trapPhoto ? `<span class="tp"><img src="${url(r.trapPhoto)}" alt="">${r.trapPhotoIsDemo ? '<i>Demo photo</i>' : ''}</span>` : '<span class="tp none">No photo</span>'}<span><b>${esc(r.profileName)} decoy</b><small>${when(r.triggeredAt)}</small><small>${DECOYS[r.decoyType].name} · ${r.durationSeconds}s · ${r.tapCount == null ? 'heatmap off' : r.tapCount + (r.tapCount === 1 ? ' tap' : ' taps')}</small><small>Alarm: ${(alarmText[r.alarmOutcome] || 'Not finished').toLowerCase()}</small></span>${chev}</button></article>`).join('') || '<p class="empty">No reveals yet. When a decoy triggers, it shows up here. Sessions you end yourself before the reveal are never saved.</p>');
  },
  report() {
    const r = S.reports.find(x => x.id === arg); if (!r) return views.reports();
    const h = r.tapHeatmap, ids = h ? [...new Set(h.points.map(p => p.decoyScreenId))] : [], cur = ids.includes(views.scr) ? views.scr : h?.decoyScreenId;
    const pts = h ? h.points.map((p, i) => ({ ...p, i })).filter(p => p.decoyScreenId === cur) : [];
    return head('Report', 'reports') + `<div class="form"><dl class="facts2"><div><dt>Partner profile</dt><dd>${esc(r.profileName)}</dd></div><div><dt>Triggered</dt><dd>${when(r.triggeredAt)}</dd></div><div><dt>Decoy</dt><dd>${DECOYS[r.decoyType].name}</dd></div><div><dt>Alarm</dt><dd>${alarmText[r.alarmOutcome] || 'Not finished'}</dd></div><div><dt>Owner alert</dt><dd>${r.alert ? `${when(r.alert.firedAt)} (simulated)` : 'Off'}</dd></div></dl>
    <h2>Trap photo</h2>${r.trapPhoto ? `<div class="trap"><button data-a="viewphoto" aria-label="View photo"><img src="${url(r.trapPhoto)}" alt="Trap photo">${r.trapPhotoIsDemo ? '<i>Demo photo</i>' : ''}</button><div><p class="dim">${r.trapPhotoIsDemo ? 'No camera photo was taken. This is a sample.' : 'Taken at the reveal. Saved on this device only.'}</p><button class="btn ghost" data-a="deltrap">Delete photo</button></div></div>` : '<p class="dim">No photo saved with this entry.</p>'}
    <h2>Tap heatmap</h2>${h ? `<div class="heat"><div class="hbox"><div class="thumb" data-thumb="${cur}"></div><div class="pts">${pts.slice().reverse().map(p => `<i class="${p.i < 3 ? 'early' : ''}" style="left:${p.x * 100}%;top:${p.y * 100}%;--r:${Math.max(26, 74 - p.i * 7)}px">${p.i < 3 ? `<b>${p.i + 1}</b>` : ''}</i>`).join('')}</div></div><div class="hs"><p><b>${r.tapCount}</b>${r.tapCount === 1 ? 'tap' : 'taps'}</p><p><b>${r.durationSeconds}s</b>in the decoy</p><small>${r.tapCount ? '1, 2 and 3 are the first taps. Bigger means earlier.' : 'No taps before the reveal.'}</small>${ids.length > 1 ? `<div class="chips">${ids.map(id => `<button data-a="heatscr" data-v="${id}" aria-pressed="${id === cur}">${esc(screenName(id))} (${h.points.filter(p => p.decoyScreenId === id).length})</button>`).join('')}</div>` : ''}</div></div><p class="dim">Included free. Tap positions only, never what was typed or read. Deleted with this entry.</p>` : `<p class="dim">Tap heatmap was off. Time in the decoy: ${r.durationSeconds}s.</p>`}
    <button class="btn quiet" data-a="delreport" data-v="${r.id}">Delete this entry</button></div>`;
  },
  settings() {
    const s = st();
    return head('Settings') + `<div class="form"><h2>Timer</h2><div class="line"><span><b>Reveal after</b></span>${seg('timerSeconds', [[10, '10s'], [15, '15s'], [30, '30s'], [60, '60s']])}</div><div class="line"><span><b>Timer starts</b></span>${seg('timerStart', [['armed', 'Armed'], ['first-tap', 'First tap']])}</div>${toggle('fastDemoMode', 'Fast demo mode', 'Demo only: 5 seconds, for filming')}
    <h2>Free features</h2><div class="pill">All free. No Pro paywall.</div>${toggle('alarmEnabled', 'Alarm mode', 'Others charge weekly for this. Free in SnoopBack.')}<div class="line"><span><b>Alarm countdown</b></span>${seg('alarmCountdownSeconds', [[15, '15s'], [30, '30s'], [60, '60s']])}</div>${toggle('trapPhotosEnabled', 'Trap photos', 'Save the photo to your report, on this device')}${toggle('quietCaptureEnabled', 'Quiet auto-capture', 'One photo at the reveal, no shutter sound. Your phone’s camera indicator still shows.')}${toggle('tapHeatmapEnabled', 'Tap heatmap in owner report', 'Included free. Positions only, on this device only.')}
    <h2>Owner pass</h2><button class="line" data-a="changepin"><span><b>Change PIN</b><small>${s.pinIsDemo ? 'Demo PIN: 1234' : 'Your own PIN is set'}</small></span>${chev}</button>${toggle('longPressExitEnabled', 'Hidden long-press exit', 'Hold the top-right corner for two seconds')}${toggle('biometricEnabled', 'Biometric unlock', 'Comes with the native app', false, 'disabled')}
    <h2>Reveal</h2>${link('voice', 'Voice, tone and goals', VOICES[s.voice])}${toggle('ownerAlertEnabled', 'Owner alert', 'Logs an alert in SnoopBack at the reveal. Simulated in this prototype.')}
    <h2>Privacy</h2><div class="line"><span><b>Camera</b><small>${camState[0].toUpperCase() + camState.slice(1)} this visit. Change it in your browser’s site settings.</small></span></div><div class="line"><span><b>Microphone</b><small>Asked only if you record your own voice.</small></span></div><div class="line"><span><b>Demo photos</b><small>Samples show fictional people or placeholders. One used in place of a camera photo is always labelled “Demo photo”.</small></span></div>${storageOK ? '' : '<div class="line"><span><b>Storage is blocked</b><small>This browser is not keeping data. It will be gone when you close the page.</small></span></div>'}${link('notes', 'What SnoopBack can and can’t do', 'Product notes')}<button class="line" data-a="wipe"><span><b>Delete all data</b><small>Profiles, photos, reports, recordings and settings</small></span>${chev}</button>
    <h2>Phone frame</h2><div class="line"><span><b>Style</b><small>Mockup only</small></span>${seg('frame', [['iphone', 'iPhone'], ['android', 'Android']])}</div></div>`;
  },
  notes() {
    const p = (h, t) => `<h2>${h}</h2>${t.map(x => `<p>${x}</p>`).join('')}`;
    return head('Product notes', 'settings') + `<div class="form prose">${p('What it is', ['SnoopBack is a decoy you set up on your own phone. It is a playful deterrent. It is not proof, not security, and not a replacement for your phone lock.', 'Use it only on a device you own, and respect other people’s privacy.'])}${p('What it can’t do', ['It can’t tell that someone unlocked your phone, or who they are. The name in the reveal comes from the profile you chose.', 'It does not recognise, match or store anyone’s face as an identity.', 'It can’t see other apps, messages or photos. It only knows what happens inside its own decoy.', 'It can’t run in the background. The decoy has to be open on screen. Leaving the page pauses the timer, and nothing is captured.'])}${p('Camera', ['The camera is on only while a decoy is armed and you have allowed it. It takes one photo at the reveal, then turns off. Your phone’s camera indicator always shows.', 'Without a camera, the reveal uses a sample labelled “Demo photo”.'])}${p('Alarm', ['Sound depends on your phone’s volume, silent mode and browser. The timing is approximate.'])}${p('Your data', ['Photos, facts, reports, tap positions and recordings stay in this browser on this device. There is no account and no cloud copy. Your browser may clear them if you clear site data.', 'Tap positions never include typed text or content.', 'Deleting a profile, photo, report or recording removes it from storage.'])}${p('On Android', ['Android phones differ by maker and version. This prototype behaves the same on both and uses no Android-only abilities.'])}</div>`;
  },
};
let scope; const clipScope = () => (scope === undefined ? null : scope);

function go(r, a = null) { [route, arg] = r.includes(':') ? [r.split(':')[0], r.slice(r.indexOf(':') + 1)] : [r, a]; views.scr = null; draw(true); }
function draw(top) {
  if (mode !== 'owner') return;
  phone.className = `${st().frame} owner`;
  if (!S.ui.onboarded) route = 'onboard';
  const y = screen.firstElementChild?.scrollTop || 0;
  screen.innerHTML = `<div class="owner-s v-${route}">${views[route]()}</div>`;
  if (!top) screen.firstElementChild.scrollTop = y;
  thumbs(); desk();
}
const desk = () => document.querySelectorAll('#desk button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === st().frame));
// Live, scaled-down copies of the real decoy screens.
function thumbs() {
  screen.querySelectorAll('[data-thumb]').forEach(el => {
    const w = phone.clientWidth, h = phone.clientHeight, k = el.clientWidth / w;
    el.innerHTML = `<div class="mini-scr" inert style="width:${w}px;min-height:${h}px;transform:scale(${k})">${decoyHTML(el.dataset.thumb)}</div>`;
    const m = el.firstElementChild; m.firstElementChild.style.minHeight = h + 'px';
    if (el.closest('.hbox')) el.style.height = m.offsetHeight * k + 'px';
  });
}

/* ---------- arm, decoy, timer ---------- */
async function arm(noCam) {
  unlockAudio(); primeSpeech();
  const p = current(); if (!p) return;
  if (st().quietCaptureEnabled && !noCam && !(await openCamera())) {
    return ask('No camera', camState === 'not allowed' ? 'The camera was not allowed. You can try again, or arm with a sample picture labelled “Demo photo”.' : 'There is no camera available here. You can still arm with a sample picture labelled “Demo photo”.', [['Arm with demo photo', () => arm(true)], ['Try again', () => arm(), 'ghost'], ['Cancel', () => draw(), 'quiet']]);
  }
  S.session = { id: uid(), profileId: p.id, decoyType: S.decoy.type, armedAt: Date.now(), triggeredAt: null, toneUsed: null, outcome: 'armed', tapEvents: [] };
  save('session'); startTimer(); go('armed');
}
function startTimer() {
  clearInterval(tick);
  run = { left: secs(), going: st().timerStart === 'armed', last: performance.now(), since: null };
  tick = setInterval(() => {
    const now = performance.now(), dt = (now - run.last) / 1000; run.last = now;
    if (document.hidden || !run.going || overlay.firstChild) return; // paused in the background and while the PIN pad is up
    run.left -= dt;
    if ($('#cd')) { $('#cd').textContent = Math.max(0, Math.ceil(run.left)); $('.count .p').style.strokeDashoffset = 100 * (1 - run.left / secs()); }
    if (run.left <= 0) trigger();
  }, 100);
}
function openDecoy(id = DECOYS[S.session.decoyType].first) {
  hush(); mode = 'decoy'; decoy = { id, from: S.session.decoyType };
  if (run && !run.since && st().timerStart === 'armed') run.since = Date.now();
  phone.className = `${st().frame} in-decoy`;
  screen.innerHTML = decoyHTML(id, decoy.from);
}
function disarm(msg) {
  clearInterval(tick); tick = run = null; closeCamera(); stopReveal();
  const revealed = S.session?.outcome === 'revealed';
  S.session = null; save('session'); mode = 'owner'; closeSheet();
  go('home'); toast(msg || (revealed ? 'Welcome back. Saved to your report.' : 'Disarmed. Nothing was saved.'));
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
  const p = current(), tone = S.session.toneUsed || 'teasing', t = TONES[tone];
  const own = p.photos.filter(x => !isPlaceholder(x)), pics = own.length ? own : p.photos.length ? p.photos : [p.caughtDemoPhoto];
  const lines = script(p, tone, !!photo);
  hush(); mode = 'reveal';
  show = { stop: new AbortController(), entry };
  phone.className = `${st().frame} in-reveal ${flip ? 'flip' : ''}`;
  screen.innerHTML = `<div class="reveal"><div class="alarm" id="alarm" hidden></div><h1>CAUGHT.</h1><p class="sub">${t.sub}</p>
    <div class="scan"><i></i><i></i><i></i><i></i><img src="${photo ? photo.data : url(p.caughtDemoPhoto)}" alt="">${photo ? '' : '<b class="demo">Demo photo</b>'}</div>
    <div class="two-c"><div><div class="show">${pics.map((x, i) => `<img src="${url(x)}" class="${i ? '' : 'on'}" alt="">`).join('')}</div><b>Their photos</b></div><div><ul>${p.facts.filter(f => f.trim()).map((f, i) => `<li data-f="${i}">${esc(f)}</li>`).join('')}</ul><b>Their facts</b></div></div>
    <p class="cap" id="cap" aria-live="polite"></p>${st().alarmEnabled ? '<button class="code" data-a="pinpad">Owner code</button>' : ''}</div>`;
  if (st().alarmEnabled) runAlarm(entry);
  narrate(p, lines, show.stop.signal, flip ? 1300 : 300);
}
const wait = (ms, sig) => new Promise(r => { const t = setTimeout(r, ms); sig.addEventListener('abort', () => { clearTimeout(t); r(); }); });
let slide = 0;
function advance(fact) {
  const im = screen.querySelectorAll('.show img'); if (!im.length) return;
  im[slide % im.length].classList.remove('on'); slide++; im[slide % im.length].classList.add('on');
  if (fact === undefined) return;
  screen.querySelectorAll('.reveal li').forEach(l => l.classList.toggle('on', +l.dataset.f === fact));
  const li = screen.querySelector(`.reveal li[data-f="${fact}"]`), ul = li?.parentElement; if (ul) ul.scrollTop = li.offsetTop - ul.offsetTop - 30;
}
async function narrate(p, lines, sig, delay) {
  slide = 0; await wait(delay, sig);
  const cap = t => { const c = $('#cap'); if (c) c.textContent = t; };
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
      cap(l.text); advance(l.fact === undefined ? undefined : p.facts.slice(0, l.fact + 1).filter(f => f.trim()).length - 1); seen++;
      await say(l.text, st().voice, sig); await wait(260, sig);
    }
  } while (st().goals.keepBusy && !sig.aborted && seen < 200);
}
function runAlarm(entry) {
  const end = Date.now() + st().alarmCountdownSeconds * 1000, el = $('#alarm'); el.hidden = false;
  const f = () => {
    const x = Math.ceil((end - Date.now()) / 1000);
    if (x > 0) { el.textContent = `Alarm in ${x}s unless the owner enters their code`; return; }
    el.textContent = 'Alarm on until the owner enters their code'; el.classList.add('on');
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
  const t = { exit: 'Owner code', new: 'New PIN', again: 'Same PIN again' }[pin.kind];
  overlay.innerHTML = `<div class="pad ${bad ? 'bad' : ''}" role="dialog" aria-modal="true" aria-label="${t}"><h2>${t}</h2><p class="dots">${[0, 1, 2, 3].map(i => `<i class="${i < pin.v.length ? 'on' : ''}"></i>`).join('')}</p><div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-a="key" data-v="${n}">${n}</button>`).join('')}<button class="t" data-a="padclose">Back</button><button data-a="key" data-v="0">0</button><button class="t" data-a="key" data-v="del">Delete</button></div></div>`;
}
async function key(v) {
  if (!pin || pin.busy) return;
  pin.v = v === 'del' ? pin.v.slice(0, -1) : (pin.v + v).slice(0, 4); drawPin();
  if (pin.v.length < 4) return;
  const me = pin; me.busy = true;
  if (me.kind === 'exit') { const ok = await checkPin(me.v); if (pin !== me) return; if (ok) return disarm(); pin = { v: '', kind: 'exit' }; return drawPin(true); }
  if (me.kind === 'new') { pin = { v: '', kind: 'again', first: me.v }; return drawPin(); }
  if (me.v !== me.first) { pin = { v: '', kind: 'new' }; drawPin(true); return toast('Those did not match. Start again.'); }
  await setPin(me.v); closeSheet(); draw(); toast('PIN changed');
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
const armedBlock = () => S.session && (toast('Disarm first'), true);
const editP = async f => { const p = profileById(arg); f(p); p.updatedAt = Date.now(); await save('profiles'); draw(); };
const audioData = blob => new Promise((r, j) => { const f = new FileReader(); f.onload = () => r(f.result); f.onerror = j; f.readAsDataURL(blob); });
async function saveClip(blob) {
  const id = clipScope(); S.clips = S.clips.filter(c => c.profileId !== id);
  S.clips.push({ id: uid(), profileId: id, data: await audioData(blob), caption: '', createdAt: Date.now() });
  await save('clips'); draw(); toast('Recording saved on this device');
}
const STARTERS = ['Always says “five minutes”', 'Loves food more than plans', 'Cannot keep a surprise secret', 'Has a favourite side of the bed and defends it', 'Laughs at their own jokes first', 'Never charges their phone', 'Knows exactly what they did', 'Status: busted'];
const A = {
  go: v => go(v), sheet: v => { const f = sheetCb[+v]; closeSheet(); f?.(); },
  step: v => { S.ui.step = +v; save('ui'); draw(true); },
  async askcam() { S.ui.step = 2; await save('ui'); const ok = await openCamera(); closeCamera(); toast(ok ? 'Camera allowed' : 'No camera for now. Demo photos will be used.'); A.step(3); },
  onboarded() { S.ui.onboarded = true; save('ui'); go('profiles'); },
  frame(v) { st().frame = v; save('settings'); if (mode === 'decoy') { phone.className = `${v} in-decoy`; screen.innerHTML = decoyHTML(decoy.id, decoy.from); } else if (mode === 'reveal') { phone.classList.remove('iphone', 'android'); phone.classList.add(v); } else draw(); desk(); },
  arm: () => arm(), disarm: () => disarm(), opendecoy: () => openDecoy(),
  revealnow: () => { unlockAudio(); trigger(); },
  set(v, el) {
    const k = el.dataset.k; if (k === 'frame') return A.frame(v);
    st()[k] = isNaN(v) ? v : +v; save('settings'); if (S.session && k.startsWith('timer')) startTimer(); draw();
  },
  toggle(v, el) {
    const [a, b] = v.split('.'); if (b) st()[a][b] = el.checked; else st()[a] = el.checked;
    if (v === 'goals.stop' && el.checked && !st().alarmEnabled) { st().alarmEnabled = true; toast('Alarm mode is on too'); }
    if (v === 'toneShuffle' && el.checked && st().tonesEnabled.length < 2) st().tonesEnabled = Object.keys(TONES);
    save('settings'); if (S.session && v === 'fastDemoMode') startTimer(); draw();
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
  cscope(v, el) { scope = el.value || null; draw(); },
  ccap(v, el) { const c = S.clips.find(x => x.profileId === clipScope()); if (c) { c.caption = el.value; save('clips'); } },
  delclip: () => ask('Delete recording?', 'It is removed from this device.', [['Delete', async () => { S.clips = S.clips.filter(c => c.profileId !== clipScope()); await save('clips'); draw(); }], ['Cancel', null, 'ghost']]),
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
  pick: v => { if (armedBlock()) return; S.ui.profileId = v; save('ui'); go('home'); },
  newprofile() { if (armedBlock()) return; const now = Date.now(), id = uid(); S.profiles.push({ id, name: '', photos: [], facts: [], caughtDemoPhoto: { id: id + '-caught', data: 'sample:partner-caught', source: 'generated-sample', createdAt: now }, createdAt: now, updatedAt: now }); S.ui.profileId = id; save('profiles', 'ui'); go('edit:' + id); },
  delprofile(v) {
    if (armedBlock()) return; const p = profileById(v);
    ask(`Delete ${esc(p.name || 'this partner')}?`, 'This removes their photos, facts, recording and report entries from this device.', [['Delete profile', async () => {
      S.profiles = S.profiles.filter(x => x.id !== v); S.reports = S.reports.filter(r => r.profileId !== v); S.clips = S.clips.filter(c => c.profileId !== v);
      if (S.ui.profileId === v) S.ui.profileId = S.profiles[0]?.id ?? null; if (scope === v) scope = undefined;
      await save('profiles', 'reports', 'clips', 'ui'); go('profiles'); toast('Deleted');
    }], ['Cancel', null, 'ghost']]);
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
  autofill() { editP(p => { const have = p.facts.filter(f => f.trim()), more = STARTERS.filter(f => !have.includes(f)); p.facts = [...have, ...more.slice(0, Math.max(3, 5 - have.length))]; }); toast('Added. Edit them to fit.'); },
  setdecoy(v) { if (armedBlock()) return; S.decoy.type = v; save('decoy'); draw(); },
  async decoyup(v, el) {
    const got = []; for (const f of el.files) { try { got.push(await fileToPhoto(f)); } catch { toast('Some files could not be read as photos'); } }
    if (!got.length) return; S.decoy[v] = v === 'wallpaper' ? got[0] : v === 'avatars' ? got.slice(0, contactCount) : got; await save('decoy'); draw();
  },
  async decoyreset(v) { S.decoy[v] = v === 'wallpaper' ? null : []; await save('decoy'); draw(); },
  viewphoto() { const r = S.reports.find(x => x.id === arg); overlay.innerHTML = `<button class="viewer" data-a="padclose" aria-label="Close photo"><img src="${url(r.trapPhoto)}" alt="Trap photo">${r.trapPhotoIsDemo ? '<i>Demo photo</i>' : ''}</button>`; },
  deltrap: () => ask('Delete this photo?', 'The rest of the entry stays.', [['Delete photo', async () => { const r = S.reports.find(x => x.id === arg); r.trapPhoto = null; r.trapPhotoIsDemo = false; await save('reports'); draw(); toast('Photo deleted'); }], ['Cancel', null, 'ghost']]),
  heatscr: v => { views.scr = v; draw(); },
  delreport: v => ask('Delete this entry?', 'Its photo and tap heatmap are removed too.', [['Delete entry', async () => { S.reports = S.reports.filter(r => r.id !== v); await save('reports'); go('reports'); toast('Deleted'); }], ['Cancel', null, 'ghost']]),
  clearall: () => ask('Clear all reports?', 'Every entry, trap photo and tap heatmap is removed from this device.', [['Clear all', async () => { S.reports = []; await save('reports'); draw(); toast('Cleared'); }], ['Cancel', null, 'ghost']]),
  changepin: () => pinPad('new'), pinpad: () => pinPad('exit'), key, padclose: () => { closeSheet(); if (mode === 'owner') draw(); },
  wipe: () => ask('Delete all data?', 'Profiles, photos, reports, recordings and settings are removed. SnoopBack starts again with the sample partners and PIN 1234.', [['Delete everything', async () => { clearInterval(tick); closeCamera(); await wipe(); scope = undefined; go('home'); toast('All data deleted'); }], ['Cancel', null, 'ghost']]),
};
document.addEventListener('click', e => {
  const g = e.target.closest('[data-go]'); if (g && mode === 'decoy' && !g.closest('[inert]')) { decoy.id = g.dataset.go; screen.innerHTML = decoyHTML(decoy.id, decoy.from); return; }
  const el = e.target.closest('[data-a]'); if (!el || /^(INPUT|SELECT)$/.test(el.tagName)) return;
  A[el.dataset.a]?.(el.dataset.v, el);
});
document.addEventListener('change', e => { const el = e.target; if (el.id === 'pname') { const p = profileById(arg); p.name = el.value.trim(); save('profiles'); return; } if (el.dataset.a) A[el.dataset.a]?.(el.dataset.v, el); });
document.addEventListener('input', e => { if (e.target.dataset.a === 'fact') A.fact(e.target.dataset.v, e.target); if (e.target.id === 'pname') { profileById(arg).name = e.target.value.trim(); save('profiles'); } });
document.addEventListener('keydown', e => { if (pin && /^\d$/.test(e.key)) key(e.key); if (pin && e.key === 'Backspace') key('del'); if (e.key === 'Escape' && overlay.firstChild) A.padclose(); });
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
