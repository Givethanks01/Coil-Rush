// Run: node health-companion/tests/data.test.mjs — checks the shared content files are complete and consistent.
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const loc = require('../shared/nigeria-locations.json');
const disc = require('../shared/discover.json');
const strings = require('../shared/strings.json');
const kb = require('../shared/triage-kb.json');
const cond = require('../shared/conditions.json');
const vax = require('../shared/vaccines.json');
const map = require('../shared/nigeria-map.json');
const icons = require('../mvp/src/icons.json');
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } };
// Official per-state LGA counts (INEC): 774 in total.
const LANGS = ['en', 'pcm', 'yo', 'ha', 'ig'];
const official = { Abia:17, Adamawa:21, 'Akwa Ibom':31, Anambra:21, Bauchi:20, Bayelsa:8, Benue:23, Borno:27, 'Cross River':18, Delta:25, Ebonyi:13, Edo:18, Ekiti:16, Enugu:17, FCT:6, Gombe:11, Imo:27, Jigawa:27, Kaduna:23, Kano:44, Katsina:34, Kebbi:21, Kogi:21, Kwara:16, Lagos:20, Nasarawa:13, Niger:25, Ogun:20, Ondo:18, Osun:30, Oyo:33, Plateau:17, Rivers:23, Sokoto:23, Taraba:16, Yobe:17, Zamfara:14 };
ok(loc.states.length === 37, '37 states incl. FCT');
ok(loc.states.reduce((n, s) => n + s.lgas.length, 0) === 774, '774 LGAs');
for (const s of loc.states) {
  ok(official[s.name] === s.lgas.length, `${s.name}: ${s.lgas.length} LGAs, expected ${official[s.name]}`);
  ok(new Set(s.lgas).size === s.lgas.length, `${s.name}: duplicate LGA`);
  ok(s.capital && loc.zones[s.zone] && s.hospitals.length >= 1, `${s.name}: capital/zone/hospitals`);
  ok(s.lgas.every(l => !/\//.test(l) || /^(Abua|Askira|Itas|Kala|Koko|Kabba|Ogori|Ogba|Ogu|Opobo|Obio|Ohaji|Ihitte|Ise|Irepodun|Ile Oluji|Kolokuma|Yamaltu|Birnin Magaji|Urue|Ado-Odo)/.test(l)), `${s.name}: odd LGA name`);
}
for (const r of disc.remedies) ok(r.steps.length >= 2 && r.avoid && r.seek && r.source && LANGS.every(l => r.title[l]), `remedy ${r.id}`);
ok(new Set(disc.remedies.map(r => r.id)).size === disc.remedies.length, 'remedy ids unique');
for (const f of disc.facts) ok(f.text && f.source, 'fact has source');
for (const s of disc.seasonal) ok(s.months.every(m => m >= 1 && m <= 12) && s.focus.every(f => loc.states.some(x => x.name === f)), `season ${s.id}`);
for (const [k, v] of Object.entries(strings)) ok(LANGS.every(l => v[l]), `string ${k} in ${LANGS.length} languages`);
for (const s of kb.symptoms) ok(LANGS.every(l => s.name[l] && s.care[l]?.length === s.care.en.length && s.kw[l]?.length), `symptom ${s.id} translations`);
for (const r of kb.redFlags) ok(LANGS.every(l => r.name[l]), `red flag ${r.id} translations`);
for (const [k, v] of Object.entries(kb.reasons)) ok(LANGS.every(l => v[l]), `reason ${k} translations`);
for (const [k, v] of Object.entries(kb.levelText)) ok(LANGS.every(l => v.title[l] && v.summary[l]), `level ${k} translations`);
ok(LANGS.every(l => kb.watchFor[l]?.length === kb.watchFor.en.length), 'watchFor translations');
// Conditions tab
const GRPS = ['women', 'men', 'kids', 'adults'];
ok(new Set(cond.conditions.map(c => c.id)).size === cond.conditions.length, 'condition ids unique');
for (const g of GRPS) ok(cond.conditions.filter(c => c.groups.includes(g)).length >= 5 && icons[cond.groups[g].icon], `group ${g} has 5+ conditions and an icon`);
for (const c of cond.conditions) {
  ok(LANGS.every(l => c.name[l]), `condition ${c.id} name in ${LANGS.length} languages`);
  ok(c.groups.length && c.groups.every(g => GRPS.includes(g)), `condition ${c.id} groups`);
  ok(icons[c.icon] && c.sf, `condition ${c.id} icons`);
  ok([0, 1, 2, 3].includes(c.level), `condition ${c.id} level`);
  ok(c.sym.every(id => kb.symptoms.some(s => s.id === id)), `condition ${c.id} symptoms exist`);
  ok(c.about && c.signs.length >= 2 && c.care.length >= 2 && c.doctor.length >= 1 && c.urgent && c.prevent.length >= 1 && c.know && c.source, `condition ${c.id} complete`);
}
for (const id of ['hpylori', 'yeast', 'cramps', 'gono']) ok(cond.conditions.some(c => c.id === id), `condition ${id} present`);
// Vaccines: the Nigeria routine schedule
const doses = vax.visits.flatMap(v => v.doses);
ok(new Set(doses.map(d => d.id)).size === doses.length, 'vaccine dose ids unique');
ok(doses.every(d => vax.diseases[d.for]) && Object.values(vax.diseases).every(d => LANGS.every(l => d[l])), 'every vaccine names its disease in every language');
const due = v => v.days ?? v.months * 30.44;
ok(vax.visits.every((v, i) => (v.days === undefined) !== (v.months === undefined) && (!i || due(v) > due(vax.visits[i - 1]))), 'vaccine visits in date order');
for (const id of ['bcg', 'opv0', 'hepb0', 'penta1', 'penta2', 'penta3', 'hpv']) ok(doses.some(d => d.id === id), `vaccine ${id} present`);
ok(vax.source, 'vaccine schedule has a source');
// Breathing cut-offs: WHO IMCI, under 5 only
ok(JSON.stringify(kb.breathing.map(b => [b.maxAgeM, b.min])) === '[[1,60],[11,50],[59,40]]', 'breathing cut-offs are WHO IMCI');
ok(kb.reasons.r_scd_fever && kb.reasons.r_fast_breathing, 'reasons for the new rules');
// Map
ok(Object.keys(map.paths).length === 37 && loc.states.every(x => map.paths[x.name]), 'every state is on the map');
ok(map.credit, 'map credit');
// Every string the apps ask for exists
import { readFileSync, readdirSync } from 'fs';
const here = new URL('..', import.meta.url).pathname, swift = readdirSync(here + 'ios/FirstSign', { recursive: true }).filter(f => f.endsWith('.swift')).map(f => readFileSync(here + 'ios/FirstSign/' + f, 'utf8')).join('\n');
const used = [...swift.matchAll(/\bt\("([a-z0-9_]+)"\)/g), ...readFileSync(here + 'mvp/src/app.html', 'utf8').matchAll(/\bt\('([a-z0-9_]+)'\)/g)].map(m => m[1]);
for (const k of new Set(used)) ok(strings[k], `string ${k} is used but missing`);
console.log(fail ? `${fail} failed` : `data OK: ${loc.states.length} states, 774 LGAs, ${disc.remedies.length} remedies, ${disc.facts.length} facts, ${disc.inventions.length} milestones, ${disc.heroes.length} heroes, ${cond.conditions.length} conditions, ${doses.length} vaccine doses, ${Object.keys(strings).length} strings`);
process.exit(fail ? 1 : 0);
