/* FirstSign tracker logic — vaccine due dates and medicine courses. Pure functions, no storage, no UI.
 * Same rules as ios/FirstSign/Core/Tracker.swift. Keep them in step.
 * All dates are local calendar days: "YYYY-MM-DD".
 */
(function (root) {
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const day = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  // Adding months keeps inside the target month: 31 Jan + 1 month = 28/29 Feb.
  function addMonths(d, n) { const r = new Date(d.getFullYear(), d.getMonth() + n, 1), last = new Date(r.getFullYear(), r.getMonth() + 1, 0).getDate(); r.setDate(Math.min(d.getDate(), last)); return r; }
  function ageMonths(dob, now) { const b = day(dob); let m = (now.getFullYear() - b.getFullYear()) * 12 + now.getMonth() - b.getMonth(); if (now.getDate() < b.getDate()) m--; return Math.max(0, m); }

  // -> [{ visit, due:Date, doses:[{...dose, state:'given'|'due'|'next'|'ask', on}] }]
  // 'ask' = the usual window has closed (birth doses), so a nurse decides, not the app.
  function vaccinePlan(schedule, dob, given, now, sex) {
    const b = day(dob), today = day(iso(now));
    return schedule.visits.filter(v => !v.sex || !sex || v.sex === sex).map(v => {
      const due = v.days != null ? addDays(b, v.days) : addMonths(b, v.months);
      return { visit: v, due, doses: v.doses.map(x => {
        const on = given && given[x.id];
        const state = on ? 'given' : today < due ? 'next' : x.untilDays != null && today > addDays(b, x.untilDays) ? 'ask' : 'due';
        return Object.assign({}, x, { state, on: on || null });
      }) };
    });
  }
  function vaccineSummary(plan) {
    const all = plan.flatMap(v => v.doses);
    const upcoming = plan.find(v => v.doses.some(d => d.state === 'next'));
    return { total: all.length, given: all.filter(d => d.state === 'given').length, due: all.filter(d => d.state === 'due').length, next: upcoming || null };
  }

  const TIMES = { 1: ['08:00'], 2: ['08:00', '20:00'], 3: ['08:00', '14:00', '20:00'], 4: ['06:00', '12:00', '18:00', '23:00'] };
  // med: { id, start:"YYYY-MM-DD", days, times:[...], taken:{ "YYYY-MM-DD@HH:MM": ts } }
  function doses(med) {
    const out = [], s = day(med.start);
    for (let i = 0; i < med.days; i++) for (const t of med.times) { const d = iso(addDays(s, i)), key = d + '@' + t; if (med.skip && med.skip.includes(key)) continue; const [h, m] = t.split(':').map(Number), x = day(d); out.push({ key, day: i + 1, time: t, at: new Date(x.getFullYear(), x.getMonth(), x.getDate(), h, m), taken: !!(med.taken && med.taken[key]) }); }
    return out;
  }
  function course(med, now) {
    const all = doses(med), taken = all.filter(d => d.taken).length;
    const today = all.filter(d => iso(d.at) === iso(now));
    const dayN = Math.round((day(iso(now)) - day(med.start)) / 864e5) + 1;
    return { all, total: all.length, taken, today, day: Math.max(1, Math.min(med.days, dayN)), over: dayN > med.days, next: all.find(d => !d.taken && iso(d.at) >= iso(now)) || null, complete: taken === all.length };
  }
  // Times already gone when a course starts mid-day are skipped, so nobody is told they missed a dose they never had.
  function skipPast(start, times, now) { return start === iso(now) ? times.filter(t => { const [h, m] = t.split(':').map(Number); return h * 60 + m < now.getHours() * 60 + now.getMinutes() - 60; }).map(t => start + '@' + t) : []; }

  const api = { iso, day, addDays, addMonths, ageMonths, vaccinePlan, vaccineSummary, doses, course, skipPast, TIMES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FirstSignTracker = api;
})(this);
