#!/usr/bin/env python3
"""Build a self-contained MotoMart bundle for hosts that block external images/scripts
(e.g. Claude artifacts): inlines CSS/JS, bundles photos locally, disables the service worker.

Output: dist/artifact/index.html (page body, wrapped by the host), dist/artifact/admin.html, dist/artifact/img/*.jpg
Usage:  python3 tools/build_artifact.py
"""
import os, re, subprocess, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'dist' / 'artifact'
IMG = OUT / 'img'
IMG.mkdir(parents=True, exist_ok=True)

JS = ['data-locations', 'data-catalog', 'i18n', 'store', 'ui', 'app', 'listing', 'sell', 'account']
read = lambda p: (ROOT / p).read_text(encoding='utf-8')

catalog = read('assets/js/data-catalog.js')
ids = sorted(set(re.findall(r"'(1\d{9,12}-[0-9a-f]{10,14})'", catalog)))
for i in ids:
    f = IMG / (i + '.jpg')
    if not f.exists() or f.stat().st_size < 2000:
        subprocess.run(['curl', '-sfL', '--max-time', '40', '-o', str(f),
                        f'https://images.unsplash.com/photo-{i}?auto=format&fit=crop&w=900&h=675&q=62&fm=jpg'], check=True)
print(f'{len(ids)} photos bundled')

def js_bundle(names):
    out = []
    for n in names:
        src = read(f'assets/js/{n}.js')
        if n == 'data-catalog':
            src = re.sub(r"var U = function \(id, w\) \{.*?\};", "var U = function (id) { return 'img/' + id + '.jpg'; };", src, count=1)
        if n == 'app':
            src = src.replace("if ('serviceWorker' in navigator && location.protocol !== 'file:')", "if (false)")
        out.append(f'/* ---- {n}.js ---- */\n' + src)
    return '\n'.join(out).replace('</script', '<\\/script')

OVERRIDES = """
/* artifact host overrides: safe areas + 16px gutter */
:root { color-scheme: dark; }
body { background: var(--bg); }
body::before { content: ""; position: fixed; inset: 0 0 auto; height: env(safe-area-inset-top, 0px); z-index: 50; background: var(--bg); }
.top { top: env(safe-area-inset-top, 0px); }
.top-in, .hero-in, .page, .search-page, .detail, .foot, .sec { padding-left: max(16px, env(safe-area-inset-left, 0px)); padding-right: max(16px, env(safe-area-inset-right, 0px)); }
.page .sec { padding-left: 0; padding-right: 0; }
.bottom-nav, .m-bar { padding-left: env(safe-area-inset-left, 0px); padding-right: env(safe-area-inset-right, 0px); }
.filters { padding-left: max(16px, env(safe-area-inset-left, 0px)); padding-right: max(16px, env(safe-area-inset-right, 0px)); }
@media (max-width: 899px) {
  .hscroll { margin-left: -16px; margin-right: -16px; padding-left: 16px; padding-right: 16px; }
  .gallery { margin-left: -16px; margin-right: -16px; }
  .welcome, .garage-cta, .sell-cta, .sp-banner { margin-left: max(16px, env(safe-area-inset-left, 0px)); margin-right: max(16px, env(safe-area-inset-right, 0px)); }
}
"""
FONTS = '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">'
css = read('assets/css/app.css') + OVERRIDES

# ---- marketplace page (host adds doctype/head/body) ----
index = read('index.html')
body = index.split('<body>', 1)[1].split('<script src=', 1)[0]
body = body.replace('<a class="skip" href="#view">Skip to content</a>', '')
body = body.replace('<div><b>Trust</b>', '<div><b>Operations</b><a href="admin.html">Admin panel</a></div>\n      <div><b>Trust</b>')
page = ('<title>MotoMart</title>\n<meta name="claude:viewport-fit-sides" content="cover">\n<meta name="theme-color" content="#0b0b0d">\n'
        + FONTS + '\n<style>\n' + css + '\n</style>\n' + body
        + '<script>\n' + js_bundle(JS) + '\nMM.boot();\n</script>\n')
(OUT / 'index.html').write_text(page, encoding='utf-8')

# ---- admin page (standalone document) ----
adm = read('admin/index.html')
adm = re.sub(r'<link rel="stylesheet" href="\.\./assets/css/app.css">\s*<link rel="stylesheet" href="admin.css">',
             lambda m: '<style>\n' + css + '\n' + read('admin/admin.css') + '\n</style>', adm)
adm = adm.replace('<link rel="icon" href="../assets/icons/icon.svg" type="image/svg+xml">', '')
adm = re.sub(r'(<script src="[^"]+"></script>\s*)+', lambda m: '<script>\n' + js_bundle(['data-locations', 'data-catalog', 'i18n', 'store', 'ui']) + '\n' + read('admin/admin.js').replace('</script', '<\\/script') + '\n</script>\n', adm, count=1)
adm = adm.replace('href="../index.html" target="_blank" rel="noopener"', 'href="index.html"')
admjs_fix = adm.replace("'../index.html#/", "'index.html#/").replace('href="../index.html#/', 'href="index.html#/')
admjs_fix = admjs_fix.replace('" target="_blank" rel="noopener"', '"')
(OUT / 'admin.html').write_text(admjs_fix, encoding='utf-8')

for f in ('index.html', 'admin.html'):
    print(f, round((OUT / f).stat().st_size / 1024), 'KB')
print('images', round(sum(p.stat().st_size for p in IMG.iterdir()) / 1024), 'KB')
