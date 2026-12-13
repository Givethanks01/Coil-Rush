/*
 * Builds the game into one self-contained index.html for each place it ships.
 *
 *   node tools/build-single.js                      → dist/pocket-clash.html (offline web copy)
 *   node tools/build-single.js --target=poki        → dist/poki/index.html + dist/pocket-clash-poki.zip
 *   node tools/build-single.js --target=crazygames  → dist/crazygames/index.html + dist/pocket-clash-crazygames.zip
 *   node tools/build-single.js --target=all
 *
 * Add --server=wss://your-server.example.com so the portal copy can play
 * online and use cloud save (your server from DEPLOY.md). Without it the
 * portal copy is offline-only (vs Computer, Pass & play, Trick Shots).
 */
'use strict';
var fs = require('fs'), path = require('path'), cp = require('child_process');
var root = path.join(__dirname, '..'), pub = path.join(root, 'public'), dist = path.join(root, 'dist');

var args = {};
process.argv.slice(2).forEach(function (a) { var m = /^--([^=]+)=?(.*)$/.exec(a); if (m) args[m[1]] = m[2] || true; });
var TARGETS = {
  web: { file: 'pocket-clash.html', sdk: null },
  poki: { dir: 'poki', sdk: 'https://game-cdn.poki.com/scripts/v2/poki-sdk.js' },
  crazygames: { dir: 'crazygames', sdk: 'https://sdk.crazygames.com/crazygames-sdk-v3.js' }
};
var list = args.target === 'all' ? Object.keys(TARGETS) : [args.target || 'web'];
var server = typeof args.server === 'string' ? args.server.replace(/\/$/, '') : '';
if (server && !/^wss?:\/\//.test(server)) { console.error('--server must start with wss:// (or ws:// for local tests)'); process.exit(1); }

function inline() {
  var html = fs.readFileSync(path.join(pub, 'index.html'), 'utf8');
  html = html.replace(/<link rel="manifest"[^>]*>\n?/, '');
  html = html.replace(/<link rel="stylesheet" href="([^"]+)">/, function (_, href) {
    return '<style>\n' + fs.readFileSync(path.join(pub, href), 'utf8') + '\n</style>';
  });
  html = html.replace(/<script src="([^"]+)"><\/script>/g, function (_, src) {
    var code = fs.readFileSync(path.join(pub, src), 'utf8').replace(/<\/script/gi, '<\\/script');
    return '<script>\n' + code + '\n</script>';
  });
  return html;
}

list.forEach(function (name) {
  var t = TARGETS[name];
  if (!t) { console.error('unknown target ' + name + ' (web, poki, crazygames, all)'); process.exit(1); }
  var cfg = 'window.PC_STANDALONE = true; window.PC_TARGET = ' + JSON.stringify(name) + ';';
  if (server) cfg += ' window.PC_SERVER = ' + JSON.stringify(server) + '; window.PC_API = ' + JSON.stringify(server.replace(/^ws/, 'http')) + ';';
  var head = (t.sdk ? '<script src="' + t.sdk + '"></script>\n' : '') + '<script>' + cfg + '</script>\n';
  var html = inline();
  var first = html.indexOf('<script>');
  html = html.slice(0, first) + head + html.slice(first);
  var out = t.file ? path.join(dist, t.file) : path.join(dist, t.dir, 'index.html');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html);
  console.log('wrote', path.relative(root, out), (html.length / 1024).toFixed(0) + ' KB' + (server ? ' · online via ' + server : ' · offline modes only'));
  if (t.dir) {
    var zip = path.join(dist, 'pocket-clash-' + t.dir + '.zip');
    try { fs.unlinkSync(zip); } catch (e) { /* none yet */ }
    try {
      cp.execFileSync('zip', ['-q', '-j', zip, out]);
      console.log('wrote', path.relative(root, zip), '(upload this to ' + name + ')');
    } catch (e) {
      console.log('  (zip tool not found: zip ' + path.relative(root, out) + ' yourself before uploading)');
    }
  }
});
