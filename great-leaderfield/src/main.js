import { createWorld } from './world.js';

const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const story = $('#story'), header = $('header'), sections = $$('.text section');
const BG = ['#bfe6f8', '#ffd557', '#f4bcb2', '#ffa877', '#0d2c45'];
const LAST = BG.length - 1;

let world = null;
const wide = matchMedia('(min-width:861px)');
let centres = [];
function measure() {
  centres = sections.map((s) => { const r = s.getBoundingClientRect(); return r.top + scrollY + Math.min(r.height, innerHeight * 1.35) / 2; });
}
// Scroll position expressed in stations: 0 = first island, 4 = lighthouse at night.
function progress() {
  const y = scrollY + innerHeight * (wide.matches ? 0.5 : 0.73);
  if (y <= centres[0]) return 0;
  for (let i = 0; i < LAST; i++) if (y < centres[i + 1]) return i + (y - centres[i]) / (centres[i + 1] - centres[i]);
  return LAST;
}
let station = -1;
function onScroll() {
  const p = progress(), s = Math.round(p);
  world?.setProgress(p);
  if (s !== station) {
    station = s;
    story.style.backgroundColor = BG[s];
    story.classList.toggle('night', s === LAST);
  }
  const inStory = story.getBoundingClientRect().bottom > 76;
  header.classList.toggle('night', inStory && s === LAST);
  // The name steps aside on wide screens while the form scrolls beneath it
  header.classList.toggle('tuck', wide.matches && s === LAST && $('#register h2').getBoundingClientRect().top < 66);
  header.style.visibility = !inStory ? 'hidden' : '';
}
function refresh() { measure(); onScroll(); }

$$('[data-hop]').forEach((b) => {
  const at = sections.indexOf(b.closest('section'));
  const hop = () => world?.hop(at, +b.dataset.hop);
  b.addEventListener('click', hop);
  b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hop(); });
});

const level = $('#level'), levels = $$('[data-level]');
const pick = (v) => { level.value = v; levels.forEach((b) => b.setAttribute('aria-pressed', b.dataset.level === v)); };
levels.forEach((b) => b.addEventListener('click', () => pick(b.dataset.level)));
level.addEventListener('change', () => pick(level.value));

$('#form').addEventListener('submit', (e) => {
  e.preventDefault();
  const f = new FormData(e.target), v = (k) => String(f.get(k)).trim();
  const body = [`Hello,`, ``, `I would like to register my child for ${v('level')}.`, ``, `Name: ${v('parent')}`, `Phone: ${v('phone')}`, ...(v('note') ? [``, v('note')] : [])].join('\r\n');
  $('#status').textContent = 'Not sent yet. Press send in your email app. If it did not open, copy this message and email it to greatleaderfieldschools@gmail.com.';
  $('#message').value = body; $('#ready').hidden = false; $('#copy').textContent = 'Copy message';
  location.href = `mailto:greatleaderfieldschools@gmail.com?subject=${encodeURIComponent('Registration: ' + v('level'))}&body=${encodeURIComponent(body)}`;
});

$('#copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($('#message').value); $('#copy').textContent = 'Copied'; }
  catch { $('#message').select(); $('#copy').textContent = 'Press and hold the message to copy'; }
});

addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', refresh);
new ResizeObserver(refresh).observe(story);
refresh();

document.fonts.load('700 40px Gabarito').catch(() => {}).then(() => {
  try { world = createWorld($('#scene'), wide); onScroll(); world.start(); }
  catch (err) { console.warn('3D unavailable', err); document.documentElement.classList.add('nogl'); refresh(); }
});
