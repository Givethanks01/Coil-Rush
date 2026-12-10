/* Ilera triage engine — safety-first, deterministic, explainable.
 * Same rules as ios/Ilera/Triage/TriageEngine.swift. Keep them in step.
 * input: { ageM, pregnant, redFlags:[id], symptoms:[id], days, severity(1-3), temp(°C|null) }
 * output: { level(0-3), levelKey, reasons:[key], flags:[id] }
 */
(function (root) {
  function holds(c, x) {
    if (c.minAgeM != null && !(x.ageM >= c.minAgeM)) return false;
    if (c.maxAgeM != null && !(x.ageM <= c.maxAgeM)) return false;
    if (c.minDays != null && !(x.days >= c.minDays)) return false;
    if (c.minSeverity != null && !(x.severity >= c.minSeverity)) return false;
    if (c.minTemp != null && !(x.temp != null && x.temp >= c.minTemp)) return false;
    if (c.pregnant != null && !!x.pregnant !== c.pregnant) return false;
    if (c.with != null && !(x.symptoms || []).includes(c.with)) return false;
    if (c.minSymptoms != null && !((x.symptoms || []).length >= c.minSymptoms)) return false;
    return true;
  }

  function evaluate(kb, x) {
    x = Object.assign({ ageM: 360, pregnant: false, redFlags: [], symptoms: [], days: 0, severity: 1, temp: null }, x);
    const hits = []; // {level, why}
    if (x.redFlags.length) hits.push({ level: 3, why: 'r_redflag' });
    for (const id of x.symptoms) {
      const s = kb.symptoms.find(s => s.id === id);
      if (!s) continue;
      hits.push({ level: s.base, why: s.baseWhy });
      for (const r of s.rules) if (holds(r.if, x)) hits.push({ level: r.level, why: r.why });
    }
    for (const r of kb.globalRules) if (holds(r.if, x)) hits.push({ level: r.level, why: r.why });
    const level = hits.reduce((m, h) => Math.max(m, h.level), 0);
    // Explain with the reasons that set the final level, strongest first, no duplicates.
    const reasons = [...new Set(hits.filter(h => h.level === level).map(h => h.why))];
    return { level, levelKey: kb.levels[level].key, reasons, flags: x.redFlags.slice() };
  }

  function norm(s) {
    return (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
      .replace(/[^a-z0-9.\s]/g, ' ').replace(/\s+/g, ' ').trim();
  }

  // Free text in English, Pidgin or Yoruba (with or without tone marks) -> pre-filled check.
  function parse(kb, text) {
    const t = ' ' + norm(text) + ' ';
    const symptoms = [];
    for (const s of kb.symptoms) {
      const kws = [].concat(s.kw.en, s.kw.pcm, s.kw.yo).map(norm).filter(k => k.length > 2);
      if (kws.some(k => t.includes(' ' + k + ' ') || t.includes(' ' + k) && k.length > 4)) symptoms.push(s.id);
    }
    let days = null;
    const d = t.match(/(\d+)\s*(day|days|dey|ojo|week|weeks|wk|ose)/);
    const d2 = !d && t.match(/\b(ojo|ose)\s*(\d+)/);
    if (d) days = /w|ose/.test(d[2]) ? +d[1] * 7 : +d[1];
    else if (d2) days = d2[1] === 'ose' ? +d2[2] * 7 : +d2[2];
    if (/\b(yesterday|ana)\b/.test(t)) days = days ?? 1;
    if (/\b(today|this morning|lonii|today today)\b/.test(t)) days = days ?? 0;
    let temp = null;
    const m = t.match(/\b(3[5-9]|4[0-2])(\.\d)?\s*(c|deg|degrees)?\b/);
    if (m && (m[3] || m[2])) temp = parseFloat(m[1] + (m[2] || ''));
    const child = /\b(son|daughter|baby|child|kid|pikin|omo|omo mi|my boy|my girl)\b/.test(t);
    const elder = /\b(mum|mom|mother|dad|father|grandma|grandpa|mama|papa|baba|iya|grandmother|grandfather)\b/.test(t);
    return { symptoms, days, temp, hint: child ? 'child' : elder ? 'elder' : null };
  }

  function bucketDays(n) { if (n == null) return null; return n >= 14 ? 14 : n >= 7 ? 7 : n >= 3 ? 3 : n; }

  const api = { evaluate, parse, holds, norm, bucketDays };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.IleraEngine = api;
})(this);
