// Builds one self-contained index.html: script, font and photos are all inlined.
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
const b64 = (p, t) => `data:${t};base64,${readFileSync(p).toString('base64')}`;
const js = (await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', write: false, target: 'es2020' })).outputFiles[0].text;
const html = readFileSync('src/index.html', 'utf8')
  .replace('/*CSS*/', () => readFileSync('src/style.css', 'utf8'))
  .replace('%FONT%', b64('node_modules/@fontsource-variable/gabarito/files/gabarito-latin-wght-normal.woff2', 'font/woff2'))
  .replace(/src="img\/(\w+)\.jpg"/g, (_, n) => `src="${b64(`src/img/${n}.jpg`, 'image/jpeg')}"`)
  .replace('/*JS*/', () => js.replace(/<\/script/g, '<\\/script'));
writeFileSync('index.html', html);
console.log(`index.html ${(html.length / 1024).toFixed(0)} KB`);
