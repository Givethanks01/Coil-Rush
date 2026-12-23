// Demo pictures. Every sample slot has a name; if photos/<name>.jpg is listed in FILES it is used,
// otherwise a drawn placeholder, visibly marked, stands in. To add a generated picture later:
// drop photos/<slot>.jpg in and add the slot name here. Nothing else changes.
const FILES = new Set(['marcus-selfie', 'marcus-lifestyle', 'marcus-caught']);

const svg = (w, h, body) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`);
const tag = (w, h, size = 15) => `<text x="${w / 2}" y="${h - size}" font-family="Helvetica,Arial,sans-serif" font-size="${size}" text-anchor="middle" fill="#fff" fill-opacity=".72">Placeholder</text>`;

function person(slot, caught) {
  const [who, ...r] = slot.split('-'), name = who[0].toUpperCase() + who.slice(1), kind = r.join(' ');
  const mouth = caught ? '<ellipse cx="180" cy="286" rx="13" ry="17" fill="#0B0F0C"/><circle cx="152" cy="232" r="13" fill="#0B0F0C"/><circle cx="208" cy="232" r="13" fill="#0B0F0C"/>' : '';
  return svg(360, 540, `<rect width="360" height="540" fill="#1b231d"/><circle cx="180" cy="245" r="84" fill="#58685a"/><path d="M30 540c0-130 66-186 150-186s150 56 150 186z" fill="#58685a"/>${mouth}
  <text x="180" y="52" font-family="Helvetica,Arial,sans-serif" font-size="26" font-weight="700" text-anchor="middle" fill="#F5F7F4">${name}</text><text x="180" y="80" font-family="Helvetica,Arial,sans-serif" font-size="18" text-anchor="middle" fill="#a9b5aa">${kind}</text>${tag(360, 540, 18)}`);
}
const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const heads = (list) => list.map(([x, y, r, skin, top]) => `<path d="M${x - r * 1.9} 400c0-${400 - y - r * 1.2} ${r * .7}-${400 - y - r * 1.2} ${r * 1.9}-${400 - y - r * 1.2}s${r * 1.9} 0 ${r * 1.9} ${400 - y - r * 1.2}z" fill="${top}"/><circle cx="${x}" cy="${y - r * .25}" r="${r * 1.12}" fill="#1d1512"/><ellipse cx="${x}" cy="${y}" rx="${r * .82}" ry="${r}" fill="${skin}"/>`).join('');
const SCENES = {
  beach: s => { const r = rnd(s + 9), y = 170 + r() * 40; return `<defs><linearGradient id="a" x2="0" y2="1"><stop stop-color="${s % 2 ? '#6db9dd' : '#e58a5c'}"/><stop offset="1" stop-color="${s % 2 ? '#d9eef3' : '#f7d9a0'}"/></linearGradient></defs><rect width="400" height="400" fill="url(#a)"/><circle cx="${90 + r() * 220}" cy="${y - 50}" r="24" fill="#fff4d2"/><rect y="${y}" width="400" height="230" fill="${s % 2 ? '#2f8fae' : '#7a5b71'}"/>${many(14, () => `<rect x="${r() * 380}" y="${y + 6 + r() * 95}" width="${20 + r() * 60}" height="2" fill="#fff" opacity=".35"/>`)}<path d="M0 ${y + 120}q100-26 200 0t200-8V400H0z" fill="#f7f2e6"/><path d="M0 ${y + 130}q100-26 200 0t200-8V400H0z" fill="#dcc193"/>`; },
  city: s => { const r = rnd(s + 31); return `<rect width="400" height="400" fill="#0e1424"/>${many(13, i => { const h = 110 + r() * 200, x = i * 32 - 6, f = r() > .5 ? '#182036' : '#1f2942'; return `<rect x="${x}" y="${400 - h}" width="36" height="${h}" fill="${f}"/>` + many(Math.floor(h / 15) * 3, j => r() > .45 ? `<rect x="${x + 5 + (j % 3) * 10}" y="${408 - h + Math.floor(j / 3) * 15}" width="5" height="7" fill="${r() > .3 ? '#ffd98a' : '#a8d3ff'}" opacity="${.4 + r() * .6}"/>` : ''); })}<rect y="352" width="400" height="48" fill="#0a0d15"/>${many(16, () => `<circle cx="${r() * 400}" cy="${362 + r() * 30}" r="${3 + r() * 7}" fill="${r() > .5 ? '#ff6b4a' : '#ffe7b0'}" opacity=".6"/>`)}`; },
  coffee: s => `<rect width="400" height="400" fill="${s % 2 ? '#b58a63' : '#e4ded4'}"/>${many(7, i => `<rect y="${i * 60}" width="400" height="1.5" fill="#000" opacity=".12"/>`)}<ellipse cx="212" cy="222" rx="136" ry="132" fill="#000" opacity=".16"/><circle cx="200" cy="205" r="130" fill="#f8f6f1"/><circle cx="200" cy="205" r="100" fill="#e9e4da"/><rect x="286" y="188" width="66" height="30" rx="15" fill="#fff"/><circle cx="200" cy="205" r="88" fill="#fff"/><circle cx="200" cy="205" r="78" fill="#8d5a34"/><path d="M200 262c-62-44-52-96-24-96 14 0 24 14 24 24 0-10 10-24 24-24 28 0 38 52-24 96z" fill="#f1ddc0"/>`,
  jollof: s => { const r = rnd(s + 77); return `<rect width="400" height="400" fill="#3c2a22"/><circle cx="208" cy="212" r="168" fill="#000" opacity=".3"/><circle cx="200" cy="200" r="166" fill="#f4f0e8"/><circle cx="200" cy="200" r="136" fill="#e6dfd2"/><circle cx="184" cy="204" r="108" fill="#c4491c"/>${many(260, () => { const a = r() * 6.3, d = Math.sqrt(r()) * 104; return `<ellipse cx="${184 + Math.cos(a) * d}" cy="${204 + Math.sin(a) * d}" rx="6" ry="2.4" transform="rotate(${r() * 180} ${184 + Math.cos(a) * d} ${204 + Math.sin(a) * d})" fill="${['#e2672a', '#d9581f', '#ee8440', '#b23c14'][Math.floor(r() * 4)]}"/>`; })}${many(5, i => `<ellipse cx="${282 + (i % 2) * 22}" cy="${128 + i * 34}" rx="29" ry="17" transform="rotate(${-24 + i * 12} ${282 + (i % 2) * 22} ${128 + i * 34})" fill="#d99a2b" stroke="#8f5510" stroke-width="4"/>`)}<path d="M112 128q46-36 92 2t-22 52q-64 6-70-54z" fill="#8a4a1e"/>`; },
  brunch: s => { const r = rnd(s + 51); return `<rect width="400" height="400" fill="#efe9de"/><circle cx="150" cy="235" r="122" fill="#fff"/><circle cx="150" cy="235" r="96" fill="#e9eef0"/>${[0, 1, 2].map(i => `<circle cx="${150 - i * 4}" cy="${242 - i * 12}" r="70" fill="${['#b87432', '#cf8d43', '#e3ab62'][i]}"/>`).join('')}${many(9, () => `<circle cx="${118 + r() * 60}" cy="${188 + r() * 56}" r="8" fill="${r() > .5 ? '#33416f' : '#c22f3c'}"/>`)}<circle cx="318" cy="98" r="58" fill="#fff"/><circle cx="318" cy="98" r="48" fill="#f0912b"/><circle cx="318" cy="98" r="34" fill="#f7ab45"/><rect x="296" y="220" width="10" height="150" rx="5" fill="#a7adb1"/><rect x="328" y="220" width="10" height="150" rx="5" fill="#a7adb1"/>`; },
  friends: s => `<defs><linearGradient id="a" x2="1" y2="1"><stop stop-color="${['#f0b071', '#9cc7c0', '#6b5a8c'][s % 3]}"/><stop offset="1" stop-color="${['#c86b4f', '#4e8a7f', '#2c2546'][s % 3]}"/></linearGradient></defs><rect width="400" height="400" fill="url(#a)"/>${heads([[92, 210, 42, '#6b432d', '#f1ece2'], [306, 204, 43, '#8c5a3b', '#33475e'], [200, 226, 52, '#4e2f20', s % 2 ? '#d7a13b' : '#a33d34']])}`,
};
const ROLL = ['friends', 'jollof', 'city', 'marcus-lifestyle', 'beach', 'coffee', 'brunch', 'friends', 'city', 'marcus-selfie', 'coffee', 'beach', 'jollof', 'friends', 'brunch', 'city', 'beach', 'coffee'];
const cache = {};

export function sampleURL(slot) {
  if (FILES.has(slot)) return `photos/${slot}.jpg`;
  if (cache[slot]) return cache[slot];
  const m = slot.match(/^roll-(\d+)-(.+)$/);
  if (m) return FILES.has(m[2]) ? `photos/${m[2]}.jpg` : cache[slot] = svg(400, 400, SCENES[m[2]](+m[1]) + tag(400, 400));
  if (slot === 'wallpaper') return cache[slot] = svg(400, 860, `<defs><linearGradient id="a" x2="0" y2="1"><stop stop-color="#38507d"/><stop offset=".45" stop-color="#c9788a"/><stop offset=".75" stop-color="#f2b880"/></linearGradient></defs><rect width="400" height="860" fill="url(#a)"/><circle cx="296" cy="330" r="34" fill="#ffe9c2"/><g transform="translate(0 460)">${heads([[148, 186, 62, '#5b3725', '#f3eee4'], [256, 160, 66, '#7a4b31', '#22384a']])}</g><text x="200" y="548" font-family="Helvetica,Arial,sans-serif" font-size="13" text-anchor="middle" fill="#fff" fill-opacity=".8">Placeholder couple selfie</text>`);
  return cache[slot] = person(slot, slot.endsWith('caught'));
}
export const url = p => p.data.startsWith('sample:') ? sampleURL(p.data.slice(7)) : p.data;
export const isPlaceholder = p => p.data.startsWith('sample:') && !FILES.has(p.data.slice(7));
export const sampleRoll = () => ROLL.map((k, i) => ({ id: 'r' + i, data: `sample:roll-${i}-${k}` }));
