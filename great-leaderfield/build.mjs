// `node build.mjs --pupils with-pupils.html` adds the pupils' photos. They are git-ignored because this repository is public.
// Builds one self-contained index.html: script, font and photos are all inlined.
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
const b64 = (p, t) => `data:${t};base64,${readFileSync(p).toString('base64')}`;
const js = (await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', write: false, target: 'es2020' })).outputFiles[0].text;
const pupils = process.argv.includes('--pupils');
const out = process.argv.slice(2).find((a) => a.endsWith('.html')) ?? 'index.html';
const html = readFileSync('src/index.html', 'utf8')
  .replace(/<!--PUPILS-->([\s\S]*?)<!--\/PUPILS-->/g, pupils ? '$1' : '')
  .replace('<!--EMBLEM-->', () => readFileSync('src/emblem.svg', 'utf8'))
  .replace('/*CSS*/', () => readFileSync('src/style.css', 'utf8'))
  .replace('%FONT%', b64('node_modules/@fontsource-variable/gabarito/files/gabarito-latin-wght-normal.woff2', 'font/woff2'))
  .replace(/src="img\/(\w+)\.jpg"/g, (_, n) => `src="${b64(`src/img/${n}.jpg`, 'image/jpeg')}"`)
  .replace('/*JS*/', () => js.replace(/<\/script/g, '<\\/script'));
writeFileSync(out, html);
console.log(`${out} ${(html.length / 1024).toFixed(0)} KB`);
