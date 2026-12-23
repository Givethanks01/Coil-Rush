// Script assembly and speech. The script comes only from the armed profile: name + facts + tone template.
import { S } from './store.js';

export const TONES = {
  romantic: {
    label: 'Romantic', sub: 'Caught you, beautiful.',
    intro: [
      (n, cam) => ['Caught you, beautiful.', cam ? 'This phone only has eyes for you, and now it has your picture too.' : 'This phone only has eyes for you.', `Hello, ${n}.`],
      (n) => [`${n}. My favourite person to be caught by.`, 'You came looking for secrets. You found a love letter.'],
    ],
    lead: ['I know this about you.', 'I also know this.', 'And this, by heart.', 'And this one is adorable.', 'And finally.'],
    outro: [n => `You could have just asked, ${n}. The answer was always you.`, n => `Keep looking, ${n}. It is you all the way down.`],
  },
  teasing: {
    label: 'Teasing', sub: 'Nice try, bae.',
    intro: [
      (n) => ['Well, well. Look who couldn’t resist.', `We know exactly who you are, ${n}. Somebody wrote it all down.`],
      (n) => [`Oh, ${n}. A few seconds. That is all it took.`, 'Were the messages good? They were fake.'],
    ],
    lead: ['For the record.', 'Also.', 'It gets worse.', 'Everybody knows this one.', 'And last but not least.'],
    outro: [n => `Same time tomorrow, ${n}?`, n => `Ten out of ten snooping, ${n}. Zero out of ten subtlety.`],
  },
  dramatic: {
    label: 'Dramatic', sub: 'One phone snooped back.',
    intro: [
      (n) => ['In a world where one partner couldn’t stop snooping…', 'one phone snooped back.', `Starring ${n}.`],
      (n) => ['This season.', 'One phone. One decoy. One very curious partner.', `${n}, as themself.`],
    ],
    lead: ['They said it couldn’t be true.', 'The rumours were real.', 'Critics are calling it unforgettable.', 'No one saw this coming.', 'The final twist.'],
    outro: [n => `${n}. Coming soon, to an apology near you.`, n => `${n} will return. We both know it.`],
  },
};
export const VOICES = { us: 'US English', uk: 'UK English', trailer: 'Dramatic trailer', 'owner-recorded': 'Owner-recorded' };
export const GOALS = {
  stop: ['Stop them', 'Shorter reveal. Turns alarm mode on.', 'Now put the phone down. Gently.'],
  catch: ['Catch them', 'Leans dramatic and points at the scan.', 'Smile. This is your close-up.'],
  laugh: ['Make them laugh', 'Leans teasing, with an extra joke.', 'Be honest. You expected better gossip.'],
  keepBusy: ['Keep them busy', 'Longest reveal. Uses every fact and loops.', 'Stay a while. I have more.'],
};

export function pickTone() {
  const { tonesEnabled, toneShuffle, goals } = S.settings, on = tonesEnabled.length ? tonesEnabled : ['teasing'];
  if (!toneShuffle) return on[0];
  const pool = on.length > 1 ? on.filter(t => t !== S.ui.lastTone) : on; // never the same tone twice running
  const bag = pool.flatMap(t => Array(1 + (goals.laugh && t === 'teasing' ? 2 : 0) + (goals.catch && t === 'dramatic' ? 2 : 0)).fill(t));
  return bag[Math.floor(Math.random() * bag.length)];
}
export function script(profile, tone, hasCapture) {
  const t = TONES[tone], g = S.settings.goals, any = a => a[Math.floor(Math.random() * a.length)];
  const n = profile.name, max = g.keepBusy ? 99 : g.stop ? 2 : 4;
  return [
    ...any(t.intro)(n, hasCapture).map(text => ({ text })),
    ...profile.facts.map((f, i) => ({ f, i })).filter(x => x.f.trim()).slice(0, max).map(({ f, i }, k) => ({ text: `${t.lead[k % t.lead.length]} ${f.trim().replace(/[.!?…]*$/, m => m || '.')}`, fact: i })),
    ...Object.keys(GOALS).filter(k => g[k]).map(k => ({ text: GOALS[k][2] })),
    { text: any(t.outro)(n) },
  ];
}

let ctx;
export const audio = () => ctx ||= new (window.AudioContext || window.webkitAudioContext)();
// Browsers only allow sound after a tap, so call this from tap handlers.
export function unlockAudio() {
  try { const a = audio(); if (a.state !== 'running') a.resume(); } catch { /* no audio here */ }
}
export function primeSpeech() {
  try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch { /* captions still run */ }
}
const voiceFor = lang => {
  const v = window.speechSynthesis?.getVoices() ?? [], f = v.filter(x => x.lang.replace('_', '-').startsWith(lang));
  return f.find(x => /enhanced|premium|natural/i.test(x.name)) || f.find(x => x.default) || f[0] || null;
};
if (window.speechSynthesis) speechSynthesis.getVoices();

// Speak one caption. Resolves when it has been said, or after a reading-time fallback.
export function say(text, voice, signal) {
  return new Promise(done => {
    const read = 900 + text.split(/\s+/).length * (voice === 'trailer' ? 520 : 390);
    let started = false, timer = setTimeout(() => { if (!started) { window.speechSynthesis?.cancel(); finish(); } }, read);
    const cap = setTimeout(() => finish(), read * 3);
    const finish = () => { clearTimeout(timer); clearTimeout(cap); signal?.removeEventListener('abort', stop); done(); };
    const stop = () => { window.speechSynthesis?.cancel(); finish(); };
    signal?.addEventListener('abort', stop);
    if (!window.speechSynthesis) return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = voice === 'uk' ? 'en-GB' : 'en-US'; u.voice = voiceFor(u.lang);
    if (voice === 'trailer') { u.pitch = .4; u.rate = .78; }
    u.onstart = () => { started = true; };
    u.onend = () => { if (started) finish(); };
    speechSynthesis.speak(u);
    say.current = u; // keep a reference: some browsers drop the end event otherwise
  });
}
export async function playClip(data, signal) {
  const a = audio(), buf = await a.decodeAudioData(Uint8Array.from(atob(data.split(',')[1]), c => c.charCodeAt(0)).buffer);
  const s = a.createBufferSource(); s.buffer = buf; s.connect(a.destination); s.start();
  signal?.addEventListener('abort', () => { try { s.stop(); } catch { /* already ended */ } });
  return { seconds: buf.duration, ended: new Promise(r => { s.onended = r; }) };
}

let siren;
export function startAlarm() {
  if (siren) return;
  try {
    const a = audio(), o = a.createOscillator(), lfo = a.createOscillator(), depth = a.createGain(), g = a.createGain();
    o.type = 'square'; o.frequency.value = 900; lfo.type = 'square'; lfo.frequency.value = 2.2; depth.gain.value = 260; g.gain.value = .35;
    lfo.connect(depth).connect(o.frequency); o.connect(g).connect(a.destination); o.start(); lfo.start();
    siren = () => { o.stop(); lfo.stop(); g.disconnect(); };
  } catch { siren = () => {}; }
}
export function stopAlarm() { siren?.(); siren = null; }
export const alarmOn = () => !!siren;
