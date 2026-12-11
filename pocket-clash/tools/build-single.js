// Builds dist/pocket-clash.html: one self-contained file (offline modes; online needs the server).
'use strict';
var fs = require('fs'), path = require('path');
var root = path.join(__dirname, '..'), pub = path.join(root, 'public');
var html = fs.readFileSync(path.join(pub, 'index.html'), 'utf8');
html = html.replace(/<link rel="manifest"[^>]*>\n?/, '');
html = html.replace(/<link rel="stylesheet" href="([^"]+)">/, function (_, href) {
  return '<style>\n' + fs.readFileSync(path.join(pub, href), 'utf8') + '\n</style>';
});
html = html.replace(/<script src="([^"]+)"><\/script>/g, function (_, src) {
  var code = fs.readFileSync(path.join(pub, src), 'utf8').replace(/<\/script/gi, '<\\/script');
  return '<script>\n' + code + '\n</script>';
});
html = html.replace('<script>', '<script>window.PC_STANDALONE = true;</script>\n<script>');
var out = path.join(root, 'dist', 'pocket-clash.html');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, html);
console.log('wrote', out, (html.length / 1024).toFixed(0) + ' KB');
