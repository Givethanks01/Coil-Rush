// Run: node health-companion/tests/engine.test.mjs
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const E = require('../shared/engine.js');
const kb = require('../shared/triage-kb.json');
let pass = 0, fail = 0;
const t = (name, input, want) => {
  const r = E.evaluate(kb, input);
  if (r.level === want) pass++; else { fail++; console.log('FAIL', name, '→ got', r.level, 'want', want, r.reasons); }
};
const ADULT = 360, CHILD3 = 36, BABY2M = 2, BABY8M = 8, ELDER = 840;
// Danger signs always win
t('red flag adult cold', { ageM: ADULT, symptoms: ['cold'], redFlags: ['rf_breath'] }, 3);
t('red flag alone', { ageM: ADULT, redFlags: ['rf_convulsion'] }, 3);
t('chest pain', { ageM: ADULT, symptoms: ['chest'] }, 3);
t('breathing', { ageM: CHILD3, symptoms: ['breathing'] }, 3);
// Fever
t('adult fever day 1 → pharmacist (malaria test)', { ageM: ADULT, symptoms: ['fever'], days: 1 }, 1);
t('baby 2m fever → hospital', { ageM: BABY2M, symptoms: ['fever'] }, 3);
t('baby 2m measured 38 → hospital', { ageM: BABY2M, symptoms: ['cold'], temp: 38 }, 3);
t('child 3y fever 2 days → doctor', { ageM: CHILD3, symptoms: ['fever'], days: 2 }, 2);
t('adult fever 3 days → doctor', { ageM: ADULT, symptoms: ['fever'], days: 3 }, 2);
t('temp 40 → hospital', { ageM: ADULT, symptoms: ['fever'], temp: 40 }, 3);
t('temp 39.6 → doctor', { ageM: ADULT, symptoms: ['fever'], temp: 39.6 }, 2);
t('elder fever → doctor', { ageM: ELDER, symptoms: ['fever'] }, 2);
t('pregnant fever → doctor', { ageM: ADULT, pregnant: true, symptoms: ['fever'] }, 2);
// Home care
t('adult cold mild → home', { ageM: ADULT, symptoms: ['cold'], days: 1, severity: 1 }, 0);
t('adult cough 2 days → home', { ageM: ADULT, symptoms: ['cough'], days: 2 }, 0);
t('adult diarrhoea today → home', { ageM: ADULT, symptoms: ['diarrhoea'] }, 0);
// Escalations
t('cough 14 days → doctor (TB)', { ageM: ADULT, symptoms: ['cough'], days: 14 }, 2);
t('infant diarrhoea → doctor', { ageM: 4, symptoms: ['diarrhoea'] }, 2);
t('child diarrhoea 2 days → doctor', { ageM: CHILD3, symptoms: ['diarrhoea'], days: 2 }, 2);
t('infant vomiting → doctor', { ageM: BABY8M, symptoms: ['vomiting'] }, 2);
t('rash + fever → doctor', { ageM: ADULT, symptoms: ['rash', 'fever'] }, 2);
t('severe injury → hospital', { ageM: ADULT, symptoms: ['injury'], severity: 3 }, 3);
t('dog bite → doctor', { ageM: ADULT, symptoms: ['bite'] }, 2);
t('4 symptoms → doctor', { ageM: ADULT, symptoms: ['cold', 'cough', 'headache', 'throat'] }, 2);
t('elder severe anything → doctor', { ageM: ELDER, symptoms: ['cold'], severity: 3 }, 2);
t('pregnant headache → doctor', { ageM: ADULT, pregnant: true, symptoms: ['headache'] }, 2);
// Parser: English, Pidgin, Yoruba (with and without tone marks)
const p = (txt, wantSym, extra = {}) => {
  const r = E.parse(kb, txt);
  const ok = wantSym.every(s => r.symptoms.includes(s)) && Object.entries(extra).every(([k, v]) => r[k] === v);
  if (ok) pass++; else { fail++; console.log('PARSE FAIL', JSON.stringify(txt), r); }
};
p('My son has had a fever and cough for 2 days', ['fever', 'cough'], { days: 2, hint: 'child' });
p('my pikin body dey hot and e dey purge', ['fever', 'diarrhoea'], { hint: 'child' });
p('Belle dey pain me since yesterday', ['belly'], { days: 1 });
p('I no fit breathe well', ['breathing']);
p('Ara mi gbóná, orí ń fọ́ mi', ['fever', 'headache']);
p('ara mi gbona ori n fo mi', ['fever', 'headache']);
p('Ọmọ mi ní ikọ́ àti ibà fún ọjọ́ 3', ['cough', 'fever'], { days: 3, hint: 'child' });
p('temperature 39.5 and vomiting', ['vomiting', 'fever'], { temp: 39.5 });
// Hausa (with hooked letters ɓ ɗ ƙ and without) and Igbo (with and without dots)
p('Ɗana yana da zazzaɓi da tari tsawon kwana 2', ['fever', 'cough'], { days: 2, hint: 'child' });
p('dana yana da zazzabi da tari kwana 2', ['fever', 'cough'], { days: 2, hint: 'child' });
p('Ina ciwon kai da amai tun jiya', ['headache', 'vomiting'], { days: 1 });
p('Mahaifiya ta tana ciwon ƙirji', ['chest'], { hint: 'elder' });
p('yarona yana gudawa mako 2', ['diarrhoea'], { days: 14 });
p('Nwa m nwere ahụ ọkụ na ụkwara ụbọchị 3', ['fever', 'cough'], { days: 3, hint: 'child' });
p('nwa m nwere ahu oku na ukwara ubochi 3', ['fever', 'cough'], { days: 3 });
p('Isi na-awa m, afọ ọsịsa kemgbe unyaahụ', ['headache', 'diarrhoea'], { days: 1 });
p('Nne m nwere obi mgbu', ['chest'], { hint: 'elder' });
// No false positives on everyday Hausa / Igbo sentences
for (const txt of ['Oko mi wa nile', 'Imi mi dara', 'Ina kwana, yaya aiki?', 'Mai ciki ce', 'Kedu ka ị mere? Afọ ọhụrụ', 'Ọ dị mma, daalụ']) {
  const f = E.parse(kb, txt).symptoms;
  if (f.length === 0) pass++; else { fail++; console.log('FALSE POSITIVE', txt, f); }
}
// No false positives on common Yoruba words
const fp = E.parse(kb, 'Emi ati aya mi wa nile').symptoms;
if (fp.length === 0) pass++; else { fail++; console.log('FALSE POSITIVE', fp); }
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
