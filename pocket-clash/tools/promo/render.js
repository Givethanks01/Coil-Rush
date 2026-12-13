#!/usr/bin/env node
/* Renders the Pocket Clash promo video.
 *   node tools/promo/render.js [outDir]
 * 1. opens promo.html in headless Chromium and saves every frame as a JPEG
 * 2. replays the logged sound events plus a soundtrack in an OfflineAudioContext
 * 3. encodes video + audio with ffmpeg (H.264 / AAC) */
'use strict';
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const OUT = path.resolve(process.argv[2] || path.join(__dirname, 'out'));
const FR = path.join(OUT, 'frames');
const page = 'file://' + path.join(__dirname, 'promo.html');

(async () => {
  fs.mkdirSync(FR, { recursive: true });
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] });
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(page); await p.waitForFunction(() => window.PROMO);
  const n = await p.evaluate(() => PROMO.frames);
  const only = process.env.FRAMES ? process.env.FRAMES.split(',').map(Number) : null;
  const t0 = Date.now();
  for (let f = 0; f < n; f++) {
    const url = await p.evaluate(f => PROMO.renderFrame(f), f);
    if (only && !only.includes(f)) continue;
    fs.writeFileSync(path.join(FR, String(f).padStart(5, '0') + '.jpg'), Buffer.from(url.split(',')[1], 'base64'));
    if (f % 150 === 0) console.log('frame', f, '/', n, ((Date.now() - t0) / 1000).toFixed(0) + 's', errs.slice(0, 3));
  }
  const sounds = await p.evaluate(() => PROMO.sounds());
  console.log('shots found:', JSON.stringify(await p.evaluate(() => PROMO.info())));
  fs.writeFileSync(path.join(OUT, 'sounds.json'), JSON.stringify(sounds));
  await p.close();
  if (only) { await browser.close(); console.log(errs); return; }

  // ---- audio pass
  const a = await browser.newPage();
  a.on('pageerror', e => errs.push('audio: ' + e.message));
  const DUR = n / 30;
  await a.addInitScript(DUR => {
    const OC = window.OfflineAudioContext;
    window.AudioContext = function () {
      const c = new OC(2, Math.ceil(44100 * DUR), 44100), res = c.resume.bind(c);
      c.resume = () => res().catch(() => {});
      window.__oc = c; return c;
    };
  }, DUR);
  await a.goto('file://' + path.join(__dirname, 'audio.html'));
  const pcm = await a.evaluate(async ([sounds, DUR]) => {
    const A = PCAudio; A.unlock(); const c = window.__oc;
    PCMusic.setVolume(0.3); PCMusic.play(1);
    const byFrame = {};
    sounds.forEach(s => { const f = Math.round(s.t * 30); (byFrame[f] = byFrame[f] || []).push(s); });
    const frames = Math.floor(DUR * 30);
    for (let f = 1; f < frames; f++) {
      c.suspend(f / 30).then(() => {
        (byFrame[f] || []).forEach(s => {
          if (s.type === 'cue') A.cue(s.speed, s.pan);
          else if (s.type === 'ball') A.ball(s.speed, s.pan);
          else if (s.type === 'rail') A.rail(s.speed, s.pan);
          else if (s.type === 'pot') A.pot(s.pan);
          else if (s.type === 'cheer') A.crowd('cheer', 1);
          else if (s.type === 'roll') A.rolling(s.speed, 0, s.speed / 4);
        });
        if (!(byFrame[f] || []).some(s => s.type === 'roll')) A.rolling(0, 0, 0);
        if (f === Math.round((DUR - 2) * 30)) PCMusic.setVolume(0);
        PCMusic.pump();
        c.resume();
      });
    }
    const buf = await c.startRendering();
    const L = buf.getChannelData(0), R = buf.getChannelData(1), o = new Int16Array(L.length * 2);
    let pk = 0; for (let i = 0; i < L.length; i++) pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i]));
    const g = pk > 0.95 ? 0.95 / pk : 1;
    for (let i = 0; i < L.length; i++) { o[2 * i] = L[i] * g * 32767; o[2 * i + 1] = R[i] * g * 32767; }
    return Array.from(new Uint8Array(o.buffer));
  }, [sounds, DUR]);
  const data = Buffer.from(pcm), h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22);
  h.writeUInt32LE(44100, 24); h.writeUInt32LE(44100 * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(data.length, 40);
  fs.writeFileSync(path.join(OUT, 'audio.wav'), Buffer.concat([h, data]));
  await browser.close();

  // ---- encode
  const mp4 = path.join(OUT, 'pocket-clash-promo.mp4');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', path.join(FR, '%05d.jpg'), '-i', path.join(OUT, 'audio.wav'),
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '19', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', mp4]);
  console.log('wrote', mp4, 'errors:', errs.slice(0, 5));
})();
