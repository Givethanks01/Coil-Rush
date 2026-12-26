// Run: node health-companion/tests/tracker.test.mjs — vaccines, medicine courses, breathing cut-offs, sickle-cell rule.
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const T = require('../shared/tracker.js'), E = require('../shared/engine.js'), kb = require('../shared/triage-kb.json'), vax = require('../shared/vaccines.json');
let pass = 0, fail = 0;
const eq = (m, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) pass++; else { fail++; console.log('FAIL', m, 'got', JSON.stringify(a), 'want', JSON.stringify(b)); } };
const at = (s, h = 9, m = 41) => { const d = T.day(s); d.setHours(h, m); return d; };
// dates
eq('31 Jan + 1 month', T.iso(T.addMonths(T.day('2026-01-31'), 1)), '2026-02-28');
eq('29 Feb + 108 months', T.iso(T.addMonths(T.day('2024-02-29'), 108)), '2033-02-28');
eq('age day before birthday', T.ageMonths('2023-10-15', at('2026-10-14')), 35);
eq('age on birthday', T.ageMonths('2023-10-15', at('2026-10-15')), 36);
eq('age never negative', T.ageMonths('2027-01-01', at('2026-10-15')), 0);
// vaccines
const st = (dob, given, now, sex) => Object.fromEntries(T.vaccinePlan(vax, dob, given, at(now), sex).flatMap(v => v.doses.map(d => [d.id, d.state])));
eq('ids unique', new Set(vax.visits.flatMap(v => v.doses.map(d => d.id))).size, vax.visits.flatMap(v => v.doses).length);
eq('newborn: birth doses due', ['bcg', 'opv0', 'hepb0', 'opv1'].map(k => st('2026-12-14', {}, '2026-12-14')[k]), ['due', 'due', 'due', 'next']);
eq('6 weeks exactly', st('2026-11-02', {}, '2026-12-14').penta1, 'due');
eq('one day before 6 weeks', st('2026-11-03', {}, '2026-12-14').penta1, 'next');
eq('birth-window doses go to the nurse', ['opv0', 'hepb0', 'bcg'].map(k => st('2026-11-02', {}, '2026-12-14')[k]), ['ask', 'ask', 'due']);
eq('given wins over window', st('2026-11-02', { opv0: '2026-11-02' }, '2026-12-14').opv0, 'given');
eq('HPV shown for girls', 'hpv' in st('2020-01-01', {}, '2026-12-14', 'f'), true);
eq('HPV hidden for boys', 'hpv' in st('2020-01-01', {}, '2026-12-14', 'm'), false);
eq('HPV shown when sex not set', 'hpv' in st('2020-01-01', {}, '2026-12-14'), true);
const sum = T.vaccineSummary(T.vaccinePlan(vax, '2026-03-01', { bcg: 1, opv0: 1, hepb0: 1 }, at('2026-12-14'), 'm'));
eq('summary', [sum.given, sum.due, sum.next.visit.id], [3, 17, 'm15']);
// medicines
const med = { start: '2026-12-13', days: 3, times: T.TIMES[2], taken: { '2026-12-13@08:00': 1, '2026-12-13@20:00': 1, '2026-12-14@08:00': 1 } };
const c = T.course(med, at('2026-12-14'));
eq('course day/total/taken', [c.day, c.total, c.taken, c.complete], [2, 6, 3, false]);
eq('next dose', c.next.key, '2026-12-14@20:00');
eq('today has 2', c.today.length, 2);
eq('course over', T.course(med, at('2026-12-20')).over, true);
eq('start mid-day skips past times', T.skipPast('2026-12-14', T.TIMES[3], at('2026-12-14', 15, 30)), ['2026-12-14@08:00', '2026-12-14@14:00']);
eq('skipped doses are not counted', T.doses({ start: '2026-12-14', days: 2, times: T.TIMES[3], skip: ['2026-12-14@08:00'] }).length, 5);
// breathing: WHO IMCI cut-offs at every boundary
for (const [ageM, rate, fast] of [[0, 59, false], [0, 60, true], [1, 60, true], [2, 49, false], [2, 50, true], [11, 50, true], [12, 39, false], [12, 40, true], [59, 40, true], [60, 80, false], [400, 40, false]]) eq(`breathing ${ageM}m ${rate}`, E.breathing(kb, ageM, rate).fast, fast);
eq('no cut-off from 5 years', E.breathing(kb, 60, 30).cutoff, null);
const ev = x => { const r = E.evaluate(kb, Object.assign({ symptoms: ['cough'] }, x)); return [r.level, r.reasons]; };
eq('cough alone 3y', ev({ ageM: 38 })[0], 0);
eq('cough + fast breathing 3y', ev({ ageM: 38, breaths: 46 }), [2, ['r_fast_breathing']]);
eq('fast breathing under 2 months', ev({ ageM: 1, breaths: 64 })[0], 3);
eq('normal count changes nothing', ev({ ageM: 38, breaths: 28 }), ev({ ageM: 38 }));
// sickle cell
eq('SS + fever = hospital', ev({ ageM: 200, symptoms: ['fever'], scd: true }), [3, ['r_scd_fever']]);
eq('SS + measured 38.0, no symptom ticked', ev({ ageM: 200, temp: 38, scd: true })[0], 3);
eq('AS + fever unchanged', ev({ ageM: 200, symptoms: ['fever'], scd: false })[0], 1);
eq('SS + cough only unchanged', ev({ ageM: 200, scd: true })[0], 0);
for (const [g, txt, want] of [['SS', '', true], ['SC', '', true], ['AS', '', false], ['AA', '', false], ['', 'Sickle cell disease', true], ['', 'sickle cell trait', false], ['', 'HbSS', true], ['', 'asthma', false], ['', 'SCOLIOSIS', false], ['', 'pressure', false], ['', '', false]]) eq(`hasSCD ${g}/${txt}`, E.hasSCD(g, txt), want);
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
