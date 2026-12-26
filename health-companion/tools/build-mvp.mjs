// Builds the single-file MVP: inlines the shared engine, knowledge base and strings.
// Run: node health-companion/tools/build-mvp.mjs
import { readFileSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = p => readFileSync(join(root, p), 'utf8');
const json = p => JSON.stringify(JSON.parse(read(p))).replace(/</g, '\\u003c');
const out = read('mvp/src/app.html')
  .replace('/*__ENGINE__*/', () => read('shared/engine.js') + '\n' + read('shared/tracker.js') + '\n' + read('mvp/src/vendor/qr.min.js'))
  .replace('/*__VAX__*/null', () => json('shared/vaccines.json'))
  .replace('/*__MAP__*/null', () => json('shared/nigeria-map.json'))
  .replace('/*__KB__*/null', () => json('shared/triage-kb.json'))
  .replace('/*__STRINGS__*/null', () => json('shared/strings.json'))
  .replace('/*__LOC__*/null', () => json('shared/nigeria-locations.json'))
  .replace('/*__DISC__*/null', () => json('shared/discover.json'))
  .replace('/*__COND__*/null', () => json('shared/conditions.json'))
  .replace('/*__ICONS__*/{}', () => json('mvp/src/icons.json'));
writeFileSync(join(root, 'mvp/firstsign-mvp.html'), out);
console.log('wrote mvp/firstsign-mvp.html', (out.length / 1024).toFixed(0) + ' KB');
