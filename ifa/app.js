{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const fold = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const now = new Date(), day = Math.floor((now - now.getTimezoneOffset() * 6e4) / 864e5);

/* ---------- drawings ---------- */
const stroke = (x, y, h, w = 9) => `<path d="M${x} ${y}q${w / 4} ${h / 2} 0 ${h}" stroke="#5a3216" stroke-width="${w}" stroke-linecap="round" fill="none"/>`;
const mark = (m, x, y, h = 30) => m === '1' ? stroke(x, y, h) : stroke(x - 12, y, h) + stroke(x + 12, y, h);
const sign = p => `<svg viewBox="0 0 50 92" aria-hidden="true"><rect width="50" height="92" rx="8" fill="#ecd99c"/>${[...p].map((m, i) => (m === '1' ? [25] : [16, 34]).map(x => stroke(x, 9 + i * 20, 13, 5.5)).join('')).join('')}</svg>`;
function tray(r, l, tap) {
  const col = (p, x, side) => [...p].map((m, i) => {
    const y = 122 + i * 46;
    return tap ? `<g role="button" tabindex="0" id="m-${side}${i}" data-s="${side}" data-i="${i}" aria-label="${side === 'r' ? 'Right' : 'Left'} side, mark ${i + 1}: ${m === '1' ? 'single' : 'double'}. Change it"><rect x="${x - 34}" y="${y - 7}" width="68" height="45" rx="10" fill="#0000"/>${mark(m, x, y)}</g>` : mark(m, x, y);
  }).join('');
  const rim = n => [...Array(n)].map((_, i) => `<g transform="rotate(${i * 360 / n} 210 210)"><path d="M198 20l12 17 12-17z" fill="#d79a52"/><path d="M198 45l12-6 12 6-12 7z" fill="#48240e"/></g>`).join('');
  const cowrie = a => `<g transform="rotate(${a} 210 210)"><ellipse cx="210" cy="35" rx="27" ry="19" fill="#5d3013"/><ellipse cx="210" cy="33" rx="20" ry="13" fill="#f4ead2"/><path d="M194 33q16-5 32 0" stroke="#5d3013" stroke-width="4" stroke-dasharray="3 2" fill="none"/></g>`;
  return `<svg class="tray" viewBox="0 0 420 430" ${tap ? 'role="group" aria-label="Study tray"' : 'role="img" aria-label="Carved Ifá tray with the marks of today’s Odù"'}>
  <defs><linearGradient id="wd${tap}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#a9632b"/><stop offset="1" stop-color="#6d3714"/></linearGradient><radialGradient id="du${tap}" cx=".4" cy=".35"><stop stop-color="#f7e9b8"/><stop offset="1" stop-color="#e0c67c"/></radialGradient></defs>
  <circle cx="214" cy="222" r="203" fill="#04210f" opacity=".55"/><circle cx="210" cy="210" r="203" fill="url(#wd${tap})"/><path d="M22 150A198 198 0 0 1 300 34" stroke="#dba262" stroke-width="3" fill="none" opacity=".7"/>
  ${rim(40)}<circle cx="210" cy="210" r="152" fill="#4a260f"/><circle cx="210" cy="213" r="146" fill="url(#du${tap})"/>
  ${[90, 180, 270].map(cowrie).join('')}
  <g><path d="M170 8h80q8 52-40 74-48-22-40-74z" fill="#5d3013"/><path d="M177 10h66q5 44-33 63-38-19-33-63z" fill="#c07a3a"/><path d="M177 10h66l-3 12q-30-9-60 0z" fill="#48240e"/><path d="M184 31q10-8 21 0-10 9-21 0zM215 31q11-8 21 0-11 9-21 0z" fill="#f7e9b8"/><circle cx="195" cy="31" r="3"/><circle cx="225" cy="31" r="3"/><path d="M207 27l-5 20h16l-5-20z" fill="#8a4c1e"/><path d="M197 55q13-5 26 0-13 8-26 0z" fill="#48240e"/></g>
  ${col(l, 158, 'l')}${col(r, 262, 'r')}</svg>`;
}
const beads = c => { let s = ''; for (let i = 0; i < 15; i++) { const t = Math.PI * (i / 14), x = 50 - 38 * Math.cos(t), y = 14 + 66 * Math.sin(t); s += `<circle cx="${x}" cy="${y}" r="6.6" fill="${c[i % 2]}" stroke="#0004"/><circle cx="${x - 2}" cy="${y - 2}" r="1.8" fill="#fff9"/>`; } return `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M12 14C12 100 88 100 88 14" fill="none" stroke="#8a7a55"/>${s}</svg>`; };
function plant(h) {
  const L = (x, y, a, s = 1, w = 13) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})"><path d="M0 0C${-w} -12 ${-w} -30 0 -44C${w} -30 ${w} -12 0 0" fill="#3f9b45"/><path d="M0 0C${w} -12 ${w} -30 0 -44z" fill="#2b7a37"/><path d="M0 0V-38" stroke="#a7db8b" stroke-width="1.2"/></g>`;
  const stem = '<path d="M50 96Q47 60 50 34" stroke="#5f7d35" stroke-width="3" fill="none"/>';
  const g = {
    oval: () => stem + L(49, 78, -65, .85, 17) + L(49, 74, 62, .85, 17) + L(49, 56, -45, .8, 17) + L(49, 54, 45, .8, 17) + L(50, 44, 0, .9, 17),
    lance: () => stem + [[82, .9], [64, .85], [48, .7]].map(([y, s]) => L(49, y, -55, s, 8) + L(49, y - 4, 55, s, 8)).join('') + L(50, 42, 0, .85, 8),
    feather: () => stem + [88, 77, 66, 55, 44].map((y, i) => L(49, y, -68, .66 - i * .06, 10) + L(49, y, 68, .66 - i * .06, 10)).join('') + L(50, 38, 0, .6, 10),
    root: () => L(38, 44, -12, .85, 8) + L(52, 42, 14, .85, 8) + '<path d="M14 66q6-18 24-14 4-14 18-10 12 2 10 14 20-4 21 10 0 14-18 13-4 14-18 11-10-2-12-11-24 4-25-13z" fill="#d79a42"/><path d="M24 62q5 8 2 14M46 48q5 9 1 18M70 60q3 8-1 14" stroke="#a5682a" stroke-width="2" fill="none"/>',
    seed: () => L(30, 50, -38, .9, 15) + L(70, 50, 38, .9, 15) + '<ellipse cx="50" cy="66" rx="29" ry="22" fill="#7a3b1d"/><ellipse cx="44" cy="59" rx="16" ry="8" fill="#a9643a"/><path d="M50 45q-7 21 0 43M23 66q27 7 54 0" stroke="#4d210d" stroke-width="2" fill="none"/>',
    bark: () => L(62, 36, 30, .7, 13) + L(40, 36, -25, .7, 13) + '<path d="M26 34l22-6 6 62-22 4z" fill="#7c5226"/><path d="M48 28l9 3 5 57-8 2z" fill="#e8bd2f"/><path d="M60 40l15 2-3 50-13-2z" fill="#93642f"/><path d="M34 40l4 46M42 38l3 44" stroke="#583816" stroke-width="2"/>'
  }[h.leaf];
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" rx="20" fill="#dcebd0"/>${g()}</svg>`;
}

/* ---------- Ifá ---------- */
let R = 0, L = 0;
const oname = (r, l) => r === l ? (r === 0 ? 'Èjì Ogbè' : ODU[r][0] + ' Méjì') : ODU[r][0] + ' ' + ODU[l][0];
const theme = (r, l) => r === l ? ODU[r][2] : `${ODU[r][0]}: ${ODU[r][2]} ${ODU[l][0]}: ${ODU[l][2]} The pair has verses and a meaning of its own.`;
function drawOdu() { $('#tray').innerHTML = tray(ODU[R][1], ODU[L][1], true); $('#oName').textContent = oname(R, L); $('#oTheme').textContent = theme(R, L); }
function flip(g) {
  const right = g.dataset.s === 'r', p = [...ODU[right ? R : L][1]], i = +g.dataset.i; p[i] = p[i] === '1' ? '2' : '1';
  const n = ODU.findIndex(o => o[1] === p.join('')); right ? R = n : L = n; const id = g.id; drawOdu(); document.getElementById(id).focus({ preventScroll: true });
}
$('#tray').onclick = e => { const g = e.target.closest('[data-s]'); if (g) flip(g); };
$('#tray').onkeydown = e => { const g = e.target.closest('[data-s]'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); flip(g); } };
$('#rand').onclick = () => { const n = (R * 16 + L + 1 + Math.floor(Math.random() * 255)) % 256; R = n >> 4; L = n % 16; drawOdu(); };
$('#meji').onclick = () => { L = R; drawOdu(); };
$('#odus').innerHTML = ODU.map((o, i) => `<button data-o="${i}">${sign(o[1])}<span>${o[0]}</span></button>`).join('');
$('#odus').onclick = e => { const b = e.target.closest('[data-o]'); if (b) { showOdu(+b.dataset.o); } };
function showOdu(i) { R = L = i; drawOdu(); scrollTo(0, 0); }
let ans, right = 0, asked = 0;
function quiz() {
  let n; do n = Math.floor(Math.random() * 16); while (n === ans); ans = n;
  const set = [n]; while (set.length < 4) { const x = Math.floor(Math.random() * 16); if (!set.includes(x)) set.push(x); }
  $('#qzSign').innerHTML = sign(ODU[n][1]); $('#qzOpts').innerHTML = set.sort((a, b) => a - b).map(x => `<button class="ghost" data-a="${x}">${ODU[x][0]}</button>`).join('');
}
$('#qzOpts').onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; asked++; const ok = +b.dataset.a === ans; if (ok) right++; $('#qzOut').textContent = `${ok ? 'Yes, that was' : 'No, that was'} ${ODU[ans][0]}. ${right} of ${asked} right. Here is the next one.`; quiz(); };

/* ---------- lists ---------- */
let me = load('ewe.me', []); if (!Array.isArray(me)) me = [];
const hits = h => me.filter(k => h.flags[k]);
const hItem = h => `<a class="item" href="#ewe-${h.id}">${plant(h)}<span><b>${h.n}</b><span class="sub">${h.en}</span>${h.danger ? '<span class="flag">Dangerous: trained healers only</span>' : hits(h).length ? `<span class="flag">Caution: ${hits(h).map(k => WHO[k].toLowerCase()).join(', ')}</span>` : ''}</span></a>`;
const oItem = o => `<a class="item" href="#orisa-${o[0]}">${beads(o[3])}<span><b>${o[1]}</b><span class="sub">${o[2]}</span></span></a>`;
const hText = h => fold([h.n, h.en, h.sc, h.use].join(' '));
function drawHerbs() { const q = fold($('#hq').value.trim()), r = HERBS.filter(h => hText(h).includes(q)); $('#herbs').innerHTML = r.map(hItem).join(''); $('#hNone').hidden = r.length > 0; }
$('#me').insertAdjacentHTML('beforeend', Object.entries(WHO).map(([k, v]) => `<label><input type="checkbox" id="me-${k}" value="${k}"${me.includes(k) ? ' checked' : ''}>${v}</label>`).join(''));
$('#me').onchange = () => { me = $$('#me input:checked').map(i => i.value); save('ewe.me', me); drawHerbs(); };
$('#hq').oninput = drawHerbs;
$('#oris').innerHTML = ORISA.map(oItem).join('');
$('#q').oninput = () => {
  const q = fold($('#q').value.trim()); $('#daily').hidden = !!q; if (!q) { $('#found').innerHTML = ''; return; }
  const r = HERBS.filter(h => hText(h).includes(q)).map(hItem).concat(ORISA.filter(o => fold(o[1] + ' ' + o[2] + ' ' + o[4]).includes(q)).map(oItem),
    ODU.flatMap((o, i) => fold(o[0] + ' ' + o[2]).includes(q) ? [`<a class="item" href="#ifa" data-odu="${i}">${sign(o[1])}<span><b>${o[0]}</b><span class="sub">${o[2]}</span></span></a>`] : []));
  $('#found').innerHTML = r.join('') || '<p>Nothing found. Try a shorter word; accents are not needed.</p>';
};
$('#found').onclick = e => { const a = e.target.closest('[data-odu]'); if (a) { R = L = +a.dataset.odu; drawOdu(); } };

/* ---------- detail pages ---------- */
function herbPage(h) {
  const mine = hits(h), rest = Object.keys(h.flags).filter(k => !mine.includes(k));
  return `<div class="band field two"><div><a class="back" href="#ewe">Back to herbs</a><h1>${h.n}</h1><p>${h.en}<br><i>${h.sc}</i></p></div><div class="big">${plant(h)}</div></div>
  <div class="band">${h.danger ? '<div class="warn" style="margin-top:0"><h3>Dangerous without a trained healer</h3><p>Do not prepare or take this plant yourself.</p></div>' : ''}${mine.length ? `<div class="warn"><h3>Because of what you ticked</h3><ul>${mine.map(k => `<li><b>${WHO[k]}.</b> ${h.flags[k]}</li>`).join('')}</ul></div>` : ''}
  <div class="two top"><dl><dt>Traditional use</dt><dd>${h.use}</dd><dt>What research shows</dt><dd>${h.know}</dd>${h.note ? `<dt>Good to know</dt><dd>${h.note}</dd>` : ''}${h.ref ? `<dt>Source</dt><dd><a href="${h.ref[1]}">${h.ref[0]}</a></dd>` : ''}</dl>
  <dl>${rest.map(k => `<dt>${WHO[k]}</dt><dd>${h.flags[k]}</dd>`).join('')}<dt>Everyone</dt><dd>Be sure of the plant before use, as names differ by town. Stop and get help if you react badly.</dd></dl></div><div class="row"><a class="btn" href="#consult" data-kind="k2">Ask a herbalist about ${h.n}</a></div></div>`;
}
const orisaPage = o => `<div class="band field two"><div><a class="back" href="#orisa">Back to the òrìṣà</a><h1>${o[1]}</h1><p>${o[2]}</p></div><div class="big">${beads(o[3])}</div></div><div class="band"><p style="font-size:18px">${o[4]}</p><dl><dt>Signs</dt><dd>${o[5]}</dd>${o[6] ? `<dt>Greeting</dt><dd>${o[6]}</dd>` : ''}</dl><p class="sub">Bead colours shown are common ones; houses and countries differ.</p></div>`;

/* ---------- consultation ---------- */
const F = ['date', 'time', 'name', 'phone', 'about', 'meds'];
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
$('#date').min = iso(now);
try { const d = JSON.parse(sessionStorage.getItem('ewe.draft') || '{}'); F.forEach(k => { if (d[k]) $('#' + k).value = d[k]; }); (d.r || []).forEach(i => { const e = document.getElementById(i); if (e) e.checked = true; }); } catch { }
const syncForm = () => { $('#health').hidden = !$('#k2').checked; };
function draft() { syncForm(); try { sessionStorage.setItem('ewe.draft', JSON.stringify({ ...Object.fromEntries(F.map(k => [k, $('#' + k).value])), r: $$('#f input:checked').map(i => i.id) })); } catch { } }
$('#f').addEventListener('input', draft);
let reqs = load('ewe.reqs', []); if (!Array.isArray(reqs)) reqs = [];
const nice = s => new Date(s + 'T12:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const link = t => `https://wa.me/${PRACTICE.whatsapp}?text=${encodeURIComponent(t)}`;
function show(t) { $('#out').hidden = false; $('#msg').textContent = t; $('#wa').href = link(t); $('#said').innerHTML = `<small>${PRACTICE.whatsapp ? 'Your request is not booked until the practice replies.' : 'WhatsApp will ask who to send it to. It is not booked until they reply.'}</small>`; }
function drawReqs() { $('#reqs').innerHTML = reqs.length ? reqs.map((r, i) => `<div style="border-bottom:1px solid var(--line);padding:12px 0"><b>${esc(r.kind)}</b><br><span class="sub">${esc(nice(r.date))}, ${esc(r.time)}</span><div class="row" style="margin-top:8px"><button type="button" class="ghost" data-open="${i}">Show message</button><button type="button" class="ghost" data-del="${i}">Delete</button></div></div>`).join('') : '<p class="sub">Requests you write are listed here, on this device only.</p>'; }
$('#reqs').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.open) { show(reqs[b.dataset.open].text); $('#out').scrollIntoView({ block: 'center' }); } else { reqs.splice(+b.dataset.del, 1); save('ewe.reqs', reqs); $('#out').hidden = true; drawReqs(); } };
$('#f').onsubmit = e => {
  e.preventDefault(); const v = k => $('#' + k).value.trim(), kind = $('[name=kind]:checked').value, herbal = $('#k2').checked;
  const text = [`Ẹ n lẹ́ o${PRACTICE.name ? ', ' + PRACTICE.name : ''}. I would like to request a consultation.`, null, `Service: ${kind}`, `Meeting: ${$('[name=how]:checked').value}`, `Preferred time: ${nice(v('date'))}, ${v('time').toLowerCase()}`, `Name: ${v('name')}`, `Phone: ${v('phone')}`, v('about') && `About: ${v('about')}`, herbal && `Medicines and conditions: ${v('meds') || 'none stated, please ask me'}`, null, 'Please confirm the time and the full cost.'].filter(x => x === null || x).join('\n');
  reqs.unshift({ kind, date: v('date'), time: v('time'), text }); save('ewe.reqs', reqs); drawReqs(); show(text); $('#out').scrollIntoView({ block: 'center' });
};
$('#copy').onclick = async () => { try { await navigator.clipboard.writeText($('#msg').textContent); $('#said').textContent = 'Copied.'; } catch { getSelection().selectAllChildren($('#msg')); $('#said').textContent = 'Message selected. Copy it from here.'; } };
document.addEventListener('click', e => { const a = e.target.closest('[data-kind]'); if (a) { document.getElementById(a.dataset.kind).checked = true; draft(); } });

/* ---------- navigation ---------- */
function route() {
  const [tab, ...rest] = (location.hash.slice(1) || 'home').split('-'), id = rest.join('-');
  const h = tab === 'ewe' && HERBS.find(x => x.id === id), o = tab === 'orisa' && ORISA.find(x => x[0] === id);
  const known = ['home', 'ifa', 'orisa', 'ewe', 'consult'].includes(tab) ? tab : 'home', view = h || o ? 'detail' : known;
  if (h || o) $('#v-detail').innerHTML = h ? herbPage(h) : orisaPage(o);
  $$('#views>section').forEach(s => s.hidden = s.id !== 'v-' + view);
  $$('nav a').forEach(a => a.hash === '#' + known ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  scrollTo(0, 0);
}
addEventListener('hashchange', route);
const T = day % 16; R = L = T;
$('#hTray').innerHTML = tray(ODU[T][1], ODU[T][1], false); $('#hName').textContent = oname(T, T); $('#hTheme').textContent = ODU[T][2];
$('#hStudy').onclick = () => { R = L = T; drawOdu(); };
$('#hItems').innerHTML = hItem(HERBS.filter(h => !h.danger)[day % (HERBS.length - 1)]) + oItem(ORISA[day % ORISA.length]);
drawOdu(); quiz(); drawHerbs(); drawReqs(); syncForm(); route();
if ('serviceWorker' in navigator && self === top) navigator.serviceWorker.register('sw.js').catch(() => { });
}
