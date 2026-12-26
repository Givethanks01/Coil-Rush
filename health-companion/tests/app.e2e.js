// Drives the built MVP in a real browser. Needs Playwright with Chromium.
// Run: node health-companion/tests/app.e2e.js            (all parts, in parallel)
const { chromium } = require('playwright'); const path = require('path');
const F = 'file://' + path.join(__dirname, '../mvp/firstsign-mvp.html'), NOW = new Date('2026-12-14T09:41:00').getTime();
let fail = 0, pass = 0; const ok = (c, m, x) => { if (c) pass++; else { fail++; console.log('FAIL', m, x ?? ''); } };
async function app(b, sample = true, opts = {}) {
  const c = await b.newContext({ viewport: { width: 393, height: 852 }, locale: 'en-GB', ...opts }), p = await c.newPage(); p.errs = [];
  p.setDefaultTimeout(4000); p.on('pageerror', e => p.errs.push(e.message));
  await p.clock.install({ time: NOW }); await p.goto(F); await p.clock.runFor(1500);
  p.st = () => p.evaluate(() => JSON.parse(localStorage.getItem('firstsign.v1')));
  p.act = a => p.evaluate(a => [...document.querySelectorAll(`[data-act="${a}"]`)].pop().click(), a);
  p.tap = s => p.evaluate(s => document.querySelector(s).click(), s);
  p.txt = s => p.evaluate(s => document.querySelector(s)?.textContent || '', s);
  await p.act(sample ? 'sampleOn' : 'consent'); await p.clock.runFor(500); return p;
}
const parts = {
  async voiceToResult(b) {
    const p = await app(b); await p.act('voice'); await p.clock.runFor(600); await p.tap('[data-vex="0"]');
    ok((await p.txt('#vcBody')).includes('Fever'), 'voice shows what was picked up'); await p.act('vcUse');
    ok((await p.txt('#sheet .snav small')).includes('Tobi'), 'child sentence goes to the child'); await p.tap('#fnext');
    await p.act('breath'); for (let i = 0; i < 46; i++) { await p.tap('#bcBtn'); await p.clock.runFor(1200); } await p.clock.runFor(9000);
    ok((await p.txt('#sheet')).includes('Fast for this age'), 'breath count of 46 is fast at 3 years'); await p.act('brUse');
    for (const _ of [1, 2, 3]) await p.tap('#fnext');
    const e = (await p.st()).entries.at(-1); ok(e.level === 2 && e.breaths === 46 && e.reasons.includes('r_fast_breathing') && e.days === 2, 'result saved with breath count', e);
    ok((await p.txt('.res h2')) === 'See a doctor today', 'result title'); return p;
  },
  async sickleCell(b) {
    const p = await app(b); await p.tap('[data-pick=s_kunle]'); ok((await p.txt('#page')).includes('any fever needs hospital'), 'home warns for SS');
    await p.tap('[data-quick=fever]'); for (const _ of [0, 1, 2, 3]) await p.tap('#fnext');
    const e = (await p.st()).entries.at(-1); ok(e.pid === 's_kunle' && e.level === 3 && e.reasons.join() === 'r_scd_fever', 'SS + fever = hospital', e);
    ok((await p.txt('#sheet .sfoot')).includes('112'), 'main button calls 112'); return p;
  },
  async vaccinesAndMeds(b) {
    const p = await app(b); await p.act('vax'); await p.tap('[data-vaxp=s_ada]');
    ok((await p.txt('.ringh')).includes('12/22') && (await p.txt('.ringh')).includes('5'), 'Ada: 12 of 22 given, 5 due'); await p.tap('[data-vax=penta3]');
    ok((await p.st()).vax.s_ada.penta3 === '2026-12-14', 'dose saved with today’s date'); await p.tap('[data-vax=penta3]'); ok(!(await p.st()).vax.s_ada.penta3, 'dose can be unticked');
    await p.act('close'); await p.act('meds'); await p.act('medAdd'); await p.fill('#mdName', '<img src=x onerror=alert(1)>'); await p.tap('[data-mdt="3"]'); await p.act('medSave');
    const m = (await p.st()).meds.at(-1); ok(m.times.length === 3 && m.skip.length === 1, 'new course skips the 08:00 already gone', m);
    ok(await p.evaluate(() => !document.querySelector('img')), 'medicine name is escaped'); await p.act('close');
    await p.tap('#page [data-dose]'); ok(Object.keys((await p.st()).meds[0].taken).length === 3, 'dose ticked from home');
    await p.clock.runFor(1000); return p;
  },
  async doseReminder(b) {
    const p = await app(b); await p.clock.runFor(3000); await p.clock.setFixedTime(new Date('2026-12-14T20:01:00')); await p.clock.runFor(2500);
    ok((await p.txt('#banner')).includes('Amoxicillin') && (await p.txt('#banner')).includes('FirstSign'), 'banner at 20:00 names the app and the medicine', await p.txt('#banner')); return p;
  },
  async profileAndCard(b) {
    const p = await app(b, false); ok((await p.txt('#page')).includes('Nothing due today'), 'empty home is calm');
    await p.act('settings'); await p.tap('#sheet [data-edit]'); await p.fill('#pn', 'Zainab'); await p.fill('#pdob', '1994-02-03'); await p.tap('[data-psex=f]'); await p.selectOption('#pgeno', 'SC'); await p.selectOption('#pblood', 'AB-'); await p.act('savePerson');
    const u = (await p.st()).profiles[0]; ok(u.ageM === 394 && u.sex === 'f' && u.geno === 'SC' && u.blood === 'AB-', 'profile saved, age from birthday', u);
    await p.act('hcard'); ok((await p.txt('.pass')).includes('AB-'), 'card shows blood group'); ok(await p.evaluate(() => !!document.querySelector('.qr svg path')), 'card has a QR code');
    await p.act('close'); await p.act('voice'); await p.clock.runFor(600); await p.evaluate(() => document.querySelector('[data-act=vcType]').click()); await p.clock.runFor(600); ok(!(await p.evaluate(() => document.body.classList.contains('sheet-open'))), 'type instead closes voice'); return p;
  },
  async mapAndTabs(b) {
    const p = await app(b); for (const t of ['diary', 'conditions', 'care', 'discover']) { await p.tap(`#tabbar [data-tab=${t}]`); ok((await p.txt('#page h1')).length > 2, 'tab ' + t); }
    await p.tap('#tabbar [data-tab=care]'); await p.evaluate(() => document.querySelector('[data-mapstate=Kano]').dispatchEvent(new MouseEvent('click', { bubbles: true }))); ok((await p.txt('#sheet h3')) === 'Kano State', 'tapping the map opens the state');
    await p.tap('#sheet [data-lga="Tarauni"]'); ok((await p.st()).state === 'Kano', 'area saved'); ok(await p.evaluate(() => document.querySelectorAll('.nmap path').length === 37), '37 shapes'); return p;
  },
  async narrowAndOldData(b) {
    const p = await app(b, true, { viewport: { width: 320, height: 600 } });
    for (const t of ['check', 'diary', 'conditions', 'care', 'discover']) { await p.tap(`#tabbar [data-tab=${t}]`); ok(await p.evaluate(() => { const g = document.querySelector('#page'); return g.scrollWidth <= g.clientWidth; }), '320 px: no sideways scroll on ' + t); }
    await p.evaluate(() => localStorage.setItem('firstsign.v1', JSON.stringify({ lang: 'en', consent: true, active: 'me', profiles: [{ id: 'me', name: 'Old', ageM: 400, pregnant: false, cond: '' }], entries: [] }))); await p.reload(); await p.clock.runFor(1500); await p.tap('#tabbar [data-tab=check]');
    ok((await p.txt('#page')).includes('Old'), 'data saved by the previous version still opens', (await p.txt('#page')).slice(0, 200) + '|' + p.errs); return p;
  }
};
(async () => {
  const b = await chromium.launch(), only = process.argv[2];
  await Promise.all(Object.entries(parts).filter(([k]) => !only || k === only).map(async ([k, f]) => { try { const p = await f(b); ok(!p.errs.length, k + ' page errors', p.errs); } catch (e) { ok(false, k, e.message.split('\n')[0]); } }));
  await b.close(); console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
