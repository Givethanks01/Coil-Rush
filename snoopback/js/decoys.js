// Snooper-facing decoys. No SnoopBack branding, timer or camera text in here.
// Each screen is .scr > (.top, .body, .foot). render(id) is also used for report thumbnails.
import { S } from './store.js';
import { url, sampleURL, sampleRoll } from './photos.js';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const DECOYS = {
  messages: { name: 'Fake messages', first: 'messages:list' },
  gallery: { name: 'Fake photo gallery', first: 'gallery:grid' },
  notes: { name: 'Fake notes', first: 'notes:list' },
  home: { name: 'Home screen', first: 'home:home' },
};
const droid = () => S.settings.frame === 'android';
const I = (d, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${extra}><path d="${d}"/></svg>`;
const back = () => I(droid() ? 'M20 12H5M11 18l-6-6 6-6' : 'M15 5l-7 7 7 7');
const ago = d => { const t = new Date(Date.now() - d * 864e5); return d === 0 ? '' : d === 1 ? 'Yesterday' : d < 7 ? t.toLocaleDateString('en', { weekday: 'long' }) : t.toLocaleDateString(undefined, { day: 'numeric', month: 'numeric', year: '2-digit' }); };
const clock = min => new Date(Date.now() - min * 6e4).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

const T = [ // name, colour, minutes ago or days ago, unread, messages (">" = sent from this phone)
  ['Tobi', '#5b7fa6', { m: 4 }, 2, ['are you still awake', '>yes why', 'don’t tell anyone yet', '>tell anyone WHAT', 'call me when you’re alone', 'actually no. tomorrow. in person']],
  ['Amara', '#a0688a', { m: 38 }, 0, ['so did you say yes??', '>not over text 😭', 'omg that means yes', '>it means NOT OVER TEXT', 'I’m screaming. what are you wearing', '>the green one', 'good. he’ll faint']],
  ['Mum', '#7d8f58', { m: 95 }, 0, ['Have you eaten', '>yes mum', 'What did you eat', '>rice', 'Rice and what', '>chicken', 'Good. Call your aunty, she says you have forgotten her', '>I spoke to her on Sunday 😩', 'Call her again']],
  ['Unknown number', '#8b8f94', { d: 1 }, 1, ['Hey, it was nice meeting you on Saturday', '>sorry who is this?', 'You left your jacket 🙂']],
  ['Brunch Committee', '#b0783f', { d: 1 }, 0, ['Kemi: 11 or 12?', 'Dre: 12 pls I’m begging', '>12. final answer', 'Kemi: booked for 5 of us', 'Dre: who’s the fifth 👀']],
  ['Dre', '#4f8a83', { d: 2 }, 0, ['bro delete that picture', '>which one', 'YOU KNOW WHICH ONE', '>already saved it twice']],
  ['Landlord', '#6c6f86', { d: 3 }, 0, ['Hello, plumber will come Thursday between 9 and 1.', '>Thank you, someone will be in']],
  ['Kemi', '#9a5d52', { d: 4 }, 0, ['you owe me for the cab', '>how much', 'emotionally? a lot', '>sending now lol']],
  ['Parcel updates', '#7a6b9e', { d: 5 }, 0, ['Your parcel was left with a neighbour at number 14.']],
  ['Zee (gym)', '#54795a', { d: 6 }, 0, ['6am tomorrow?', '>be serious', '7?', '>I’ll see you at 7 (I won’t)']],
];
const NOTES = [
  ['Groceries', 0, 'Rice (big bag)\nTomatoes, 3 tins\nScotch bonnet\nPlantain, ripe ones\nWashing up liquid\nThe good yoghurt, not the other one'],
  ['Things to talk about', 1, 'Holiday dates\nWhose turn it is to call the landlord\nThe jacket\nNew sofa or fix the old one'],
  ['Gift ideas', 2, 'Watch strap, brown\nThat perfume from the airport\nCooking class for two?\nDo NOT get another mug'],
  ['Wi-Fi at the flat', 4, 'On the sticker behind the router. Stop asking me.'],
  ['Books to read', 8, 'The one Amara lent me\nThe one I told Amara I finished\nSomething short'],
  ['Gym plan', 12, 'Mon legs\nWed back\nFri “back”\nStart Monday'],
  ['Recipe: pepper soup', 19, 'Goat meat, onions, spice mix\nBoil until the kitchen smells right\nMore pepper than you think\nScent leaves at the end'],
  ['Meter reading', 25, '48213\nSend before the 5th'],
];
const G = { // generic glyphs, not any real app's icon
  messages: ['Messages', '#3aa757', 'M4 5h16v11H10l-5 4v-4H4z'], gallery: ['Photos', '#e08a3c', 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.500 9h.01'], notes: ['Notes', '#d3a92c', 'M6 3h12v18H6zM9 8h6M9 12h6M9 16h3'],
  phone: ['Phone', '#46a35a', 'M6 3h4l1 5-2 1c1 3 3 5 6 6l1-2 5 1v4c0 2-2 3-4 3C10 20 4 14 3 7c0-2 1-4 3-4z'], calendar: ['Calendar', '#c75b52', 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4'], clock: ['Clock', '#33373d', 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3 2'],
  weather: ['Weather', '#4b8fc9', 'M7 18h10a4 4 0 000-8 6 6 0 00-11 2 3 3 0 001 6z'], maps: ['Maps', '#5c9c8b', 'M12 21s7-6 7-11a7 7 0 10-14 0c0 5 7 11 7 11zM12 10h.01'], mail: ['Mail', '#4a78c4', 'M3 6h18v12H3zM3 7l9 7 9-7'],
  music: ['Music', '#a34e78', 'M9 18V5l10-2v13M9 18a3 3 0 11-6 0 3 3 0 016 0zM19 16a3 3 0 11-6 0 3 3 0 016 0z'], calculator: ['Calculator', '#55595f', 'M6 3h12v18H6zM9 7h6M9 12h.01M12 12h.01M15 12h.01M9 16h.01M12 16h.01M15 16h.01'], browser: ['Browser', '#3f7fae', 'M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18'],
  files: ['Files', '#5c86b8', 'M3 6h6l2 2h10v11H3z'], podcasts: ['Podcasts', '#7a5ca8', 'M12 14v7M12 10a2 2 0 100 4 2 2 0 000-4zM7 16a7 7 0 1110 0'], settings: ['Settings', '#7c8086', 'M4 7h10M18 7h2M4 12h3M11 12h9M4 17h9M17 17h3M16 5v4M9 10v4M15 15v4'], health: ['Steps', '#c4616b', 'M3 12h4l3-7 4 14 3-7h4'],
};
const EMPTY = { phone: ['Recents', ['Mum|Yesterday', 'Amara|Yesterday', 'Unknown|Monday', 'Tobi|Monday']], calendar: ['Today', ['Dentist (moved)|10:30', 'Call aunty|18:00']], clock: ['Alarms', ['6:45|Weekdays', '7:00|Weekdays', '7:10|Weekdays', '9:30|Saturday']], weather: ['Home', ['Now|19°', 'Later|17°', 'Tomorrow|21°']], maps: ['Recent places', ['Home|', 'Work|', 'Barber|']], mail: ['Inbox', ['Your receipt|09:12', 'Parcel update|Yesterday', 'Rent reminder|Monday']], music: ['Recently played', ['Sunday cleaning|Playlist', 'Late drive|Playlist']], calculator: ['Calculator', ['48 ÷ 5|9.6']], browser: ['Tabs', ['how to get turmeric out of sofa|', 'best plantain ripeness|']], files: ['Files', ['Tenancy agreement|2 MB', 'CV final FINAL|180 KB']], podcasts: ['Up next', ['Nothing queued|']], settings: ['Settings', ['Wi-Fi|On', 'Bluetooth|Off', 'Battery|64%', 'Storage|Nearly full']], health: ['Today', ['Steps|3,204', 'Yesterday|8,911']] };

const roll = () => S.decoy.gallery.length ? S.decoy.gallery : sampleRoll();
const avatar = (i, cls = '') => { const p = S.decoy.avatars[i], t = T[i]; return p ? `<img class="av ${cls}" src="${url(p)}" alt="">` : `<span class="av ${cls}" style="background:${t[1]}">${t[0] === 'Unknown number' ? I('M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-5 4-7 8-7s8 2 8 7') : esc(t[0][0])}</span>`; };
const wrap = (cls, top, body, foot = '') => `<div class="scr ${cls} ${droid() ? 'droid' : 'ios'}"><div class="top">${top}</div><div class="body">${body}</div>${foot ? `<div class="foot">${foot}</div>` : ''}</div>`;
const nav = (to, label) => `<button class="back" data-go="${to}">${back()}<span>${label}</span></button>`;
const home = from => from === 'home' ? nav('home:home', 'Home') : '';

export function render(id, from) {
  const [app, view, arg] = id.split(':');
  if (app === 'messages' && view === 'list') return wrap('msgs', `${home(from)}<h1>Messages</h1><div class="search">${I('M11 4a7 7 0 100 14 7 7 0 000-14zM16 16l4 4')}Search</div>`,
    T.map((t, i) => `<button class="row" data-go="messages:thread:${i}">${avatar(i)}<span class="tx"><b>${esc(t[0])}<time>${t[2].m ? clock(t[2].m) : ago(t[2].d)}</time></b><span>${esc(t[4].at(-1).replace(/^>/, ''))}</span></span>${t[3] ? '<i class="dot"></i>' : ''}</button>`).join(''));
  if (app === 'messages') {
    const t = T[arg];
    return wrap('thread', `${nav('messages:list', '')}<div class="who">${avatar(arg, 'sm')}<b>${esc(t[0])}</b></div>`,
      `<time>${t[2].m ? 'Today ' + clock(t[2].m) : ago(t[2].d)}</time>` + t[4].map(m => m[0] === '>' ? `<p class="me">${esc(m.slice(1))}</p>` : `<p>${esc(m)}</p>`).join(''), `<div class="compose">Message</div>`);
  }
  if (app === 'gallery' && view === 'grid') return wrap('grid', `${home(from)}<h1>${droid() ? 'Photos' : 'Recents'}</h1><small>${roll().length} photos</small>`, `<div class="g">${roll().map((p, i) => `<button data-go="gallery:photo:${i}" aria-label="Photo ${i + 1}"><img src="${url(p)}" alt=""></button>`).join('')}</div>`);
  if (app === 'gallery') { const n = roll().length, i = Math.min(+arg, n - 1); return wrap('photo', `${nav('gallery:grid', '')}<b>${ago(1 + i * 2) || 'Today'}</b>`, `<img src="${url(roll()[i])}" alt="">`, `<button data-go="gallery:photo:${(i + n - 1) % n}" aria-label="Previous">${I('M15 5l-7 7 7 7')}</button><button data-go="gallery:photo:${(i + 1) % n}" aria-label="Next">${I('M9 5l7 7-7 7')}</button>`); }
  if (app === 'notes' && view === 'list') return wrap('nlist', `${home(from)}<h1>Notes</h1><small>${NOTES.length} notes</small>`, `<div class="card">${NOTES.map((n, i) => `<button class="row" data-go="notes:note:${i}"><span class="tx"><b>${n[0]}</b><span>${ago(n[1]) || clock(50)}  ${esc(n[2].split('\n')[0])}</span></span></button>`).join('')}</div>`);
  if (app === 'notes') { const n = NOTES[arg]; return wrap('note', nav('notes:list', 'Notes'), `<time>${ago(n[1]) || 'Today ' + clock(50)}</time><h2>${n[0]}</h2>${n[2].split('\n').map(l => `<p>${esc(l)}</p>`).join('')}`); }
  if (view === 'home') {
    const icon = k => `<button class="ic" data-go="${k in DECOYS ? DECOYS[k].first : 'home:app:' + k}"><span style="background:${G[k][1]}">${I(G[k][2])}</span><em>${G[k][0]}</em></button>`;
    const w = S.decoy.wallpaper;
    return `<div class="scr homes ${droid() ? 'droid' : 'ios'}" style="background-image:url(&quot;${w ? url(w) : sampleURL('wallpaper')}&quot;)"><div class="body"><div class="clk"><b>${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}</b><span>${new Date().toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'long' })}</span></div><div class="icons">${['calendar', 'clock', 'weather', 'maps', 'notes', 'calculator', 'files', 'podcasts', 'settings', 'health', 'mail', 'music'].map(icon).join('')}</div></div><div class="foot dock">${['phone', 'messages', 'gallery', 'browser'].map(icon).join('')}</div></div>`;
  }
  const [h, rows] = EMPTY[arg];
  return wrap('plain', `${nav('home:home', 'Home')}<h1>${h}</h1>`, `<div class="card">${rows.map(r => { const [a, b] = r.split('|'); return `<div class="row"><span class="tx"><b>${a}<time>${b}</time></b></span></div>`; }).join('')}</div>`);
}
export const screenName = id => { const [a, v, i] = id.split(':'); return v === 'thread' ? `Chat with ${T[i][0]}` : v === 'list' ? (a === 'notes' ? 'Notes list' : 'Chat list') : v === 'grid' ? 'Camera roll' : v === 'photo' ? `Photo ${+i + 1}` : v === 'note' ? `Note: ${NOTES[i][0]}` : v === 'home' ? 'Home screen' : `${G[i][0]} (placeholder)`; };
export const contactCount = T.length;

// Position of a tap within the whole decoy screen (scrolled content included), 0..1.
// Only this position is used; nothing about what was tapped is kept.
export function tapPoint(root, e) {
  const scr = root.querySelector('.scr'), box = scr.getBoundingClientRect(), k = box.width / scr.offsetWidth;
  let total = 0, y = null;
  for (const part of scr.children) {
    const b = part.getBoundingClientRect(), h = part.classList.contains('body') ? part.scrollHeight : part.offsetHeight;
    if (e.clientY >= b.top && e.clientY <= b.bottom) y = total + (e.clientY - b.top) / k + (part.classList.contains('body') ? part.scrollTop : 0);
    total += h;
  }
  const r = n => Math.round(Math.min(1, Math.max(0, n)) * 1e4) / 1e4;
  return { x: r((e.clientX - box.left) / box.width), y: r((y ?? 0) / total) };
}
