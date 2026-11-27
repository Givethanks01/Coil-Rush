/* MotoMart — UI helpers: icons, formatting, toasts, modals, cards. */
window.MM = window.MM || {};

MM.ui = (function () {
  var P = {
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
    bell: '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    heart: '<path d="M12 20s-7-4.4-9.2-8.6C1.2 8.3 3 4.5 6.6 4.5c2 0 3.4 1.1 4.4 2.5 1-1.4 2.4-2.5 4.4-2.5 3.6 0 5.4 3.8 3.8 6.9C19 15.6 12 20 12 20z"/>',
    pin: '<path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
    shield: '<path d="M12 3 4 6v6c0 5 3.4 8.3 8 9 4.6-.7 8-4 8-9V6z"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    badge: '<path d="M12 2.5l2.4 1.8 3-.2.9 2.9 2.5 1.7-1 2.8 1 2.8-2.5 1.7-.9 2.9-3-.2L12 21.5l-2.4-1.8-3 .2-.9-2.9-2.5-1.7 1-2.8-1-2.8 2.5-1.7.9-2.9 3 .2z"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8 6.6 19.7l1.1-6.1L3.2 9.4l6.1-.8z"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
    wa: '<path d="M3.5 20.5 5 16a8.5 8.5 0 1 1 3.2 3.1z"/><path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.6-2-1-1 .8a5 5 0 0 1-2.7-2.7l.8-1-1-2z"/>',
    tag: '<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    car: '<path d="M3 16v-3l2-5a2 2 0 0 1 1.9-1.3h10.2A2 2 0 0 1 19 8l2 5v3"/><path d="M3 16h18v2a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1v-1H7v1a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><circle cx="7" cy="13.5" r="1"/><circle cx="17" cy="13.5" r="1"/>',
    engine: '<path d="M4 10h2V8h3V6h6v2h2l2 3h2v5h-2l-2 3H9l-2-2H4z"/>',
    disc: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',
    spring: '<path d="M7 3h10M7 21h10M8 6l8 2-8 2 8 2-8 2 8 2-8 2"/>',
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
    snow: '<path d="M12 2v20M4 7l16 10M4 17 20 7"/>',
    tyre: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 3v5M12 16v5M3 12h5M16 12h5"/>',
    battery: '<rect x="3" y="7" width="18" height="12" rx="2"/><path d="M7 4v3M17 4v3M7 13h3M14 13h4M16 11v4"/>',
    music: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    seat: '<path d="M7 3h6a2 2 0 0 1 2 2v8l3 1v4H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM9 18v3M16 18v3"/>',
    spray: '<path d="M9 8h6v13H9zM10 8V5h4v3M16 4h2M16 7h3M16 2h1"/>',
    bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3z"/>',
    truck: '<path d="M2 6h12v10H2zM14 9h4l3 3v4h-7"/><circle cx="6" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    chev: '<path d="m9 5 7 7-7 7"/>',
    filter: '<path d="M3 5h18M6 12h12M10 19h4"/>',
    camera: '<path d="M4 7h3l2-3h6l2 3h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="4"/>',
    garage: '<path d="M3 21V9l9-6 9 6v12M7 21v-8h10v8M7 17h10"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    rocket: '<path d="M5 15c-1.5 1.5-2 5-2 5s3.5-.5 5-2M14 4c3-1 6-1 6-1s0 3-1 6l-7 7-5-5z"/><circle cx="15" cy="9" r="1.5"/>',
    share: '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.2 10.8 7.6-4.4M8.2 13.2l7.6 4.4"/>',
    gps: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8"/><path d="M12 1v3M12 20v3M1 12h3M20 12h3"/>',
    doc: '<path d="M6 2h9l5 5v15H6zM14 2v6h6M9 13h8M9 17h8"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    cash: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
    wrench: '<path d="M14.5 5.5a4 4 0 0 0 5 5L12 18l-3 3-3-3 3-3 7.5-7.5"/>'
  };

  function icon(name, cls) {
    return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[name] || P.info) + '</svg>';
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function naira(n) {
    if (n == null || isNaN(n)) return '₦—';
    return '₦' + Math.round(n).toLocaleString('en-NG');
  }
  function nairaShort(n) {
    if (n >= 1e9) return '₦' + (n / 1e9).toFixed(1).replace(/\.0$/, '') + 'b';
    if (n >= 1e6) return '₦' + (n / 1e6).toFixed(n >= 1e7 ? 1 : 2).replace(/\.?0+$/, '') + 'm';
    if (n >= 1e3) return '₦' + Math.round(n / 1e3) + 'k';
    return '₦' + n;
  }

  function ago(ts) {
    var s = Math.max(1, Math.floor((Date.now() - ts) / 1000));
    if (s < 60) return 'just now';
    var m = Math.floor(s / 60); if (m < 60) return m + 'm ago';
    var h = Math.floor(m / 60); if (h < 24) return h + 'h ago';
    var d = Math.floor(h / 24); if (d < 30) return d + 'd ago';
    var mo = Math.floor(d / 30); return mo + 'mo ago';
  }

  function km(n) { return n < 1 ? '<1 km' : Math.round(n) + ' km'; }

  /* image with graceful fallback (offline / blocked CDN) */
  function img(src, alt, cls, type) {
    var fb = fallbackSvg(type);
    return '<img class="' + (cls || '') + '" src="' + esc(src) + '" alt="' + esc(alt || '') + '" loading="lazy" decoding="async" onerror="this.onerror=null;this.src=\'' + fb + '\'">';
  }
  function fallbackSvg(type) {
    var ic = type === 'car' ? P.car : type === 'part' ? P.engine : P.tyre;
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#16161a"/><g transform="translate(150 100) scale(4.2)" fill="none" stroke="#C9A227" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">' + ic + '</g></svg>';
    return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg).replace(/'/g, '%27');
  }

  /* ---------- toast ---------- */
  function toast(msg, kind) {
    var host = document.getElementById('toasts');
    if (!host) return;
    var el = document.createElement('div');
    el.className = 'toast ' + (kind || '');
    el.setAttribute('role', 'status');
    el.innerHTML = icon(kind === 'error' ? 'info' : 'check') + '<span>' + esc(msg) + '</span>';
    host.appendChild(el);
    setTimeout(function () { el.classList.add('out'); }, 2800);
    setTimeout(function () { el.remove(); }, 3300);
  }

  /* ---------- modal / bottom sheet ---------- */
  function modal(opts) {
    close();
    var wrap = document.createElement('div');
    wrap.className = 'modal-wrap';
    wrap.id = 'modal';
    wrap.innerHTML = '<div class="modal-bg" data-close></div><div class="modal ' + (opts.size || '') + '" role="dialog" aria-modal="true" aria-label="' + esc(opts.title || '') + '">' +
      '<div class="modal-head"><h3>' + esc(opts.title || '') + '</h3><button class="icon-btn" data-close aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-body">' + (opts.body || '') + '</div>' +
      (opts.foot ? '<div class="modal-foot">' + opts.foot + '</div>' : '') + '</div>';
    document.body.appendChild(wrap);
    document.body.classList.add('no-scroll');
    wrap.addEventListener('click', function (e) { if (e.target.closest('[data-close]')) close(); });
    requestAnimationFrame(function () { wrap.classList.add('in'); });
    var first = wrap.querySelector('input,select,textarea,button.btn');
    if (first && window.innerWidth > 700) setTimeout(function () { first.focus(); }, 60);
    if (opts.onOpen) opts.onOpen(wrap);
    return wrap;
  }
  function close() {
    var m = document.getElementById('modal');
    if (m) m.remove();
    document.body.classList.remove('no-scroll');
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });

  /* In-page confirmation (native confirm() is unavailable in some embeds). */
  function ask(message, yesLabel, onYes, danger) {
    modal({
      title: 'Please confirm', body: '<p>' + esc(message) + '</p>',
      foot: '<button class="btn ghost" data-close>Cancel</button><button class="btn ' + (danger === false ? '' : 'danger') + '" id="ask-yes">' + esc(yesLabel || 'Yes') + '</button>',
      onOpen: function (w) { w.querySelector('#ask-yes').onclick = function () { close(); onYes(); }; }
    });
  }

  /* ---------- badges & cards ---------- */
  function sellerBadges(s, compact) {
    var v = s.verified || {}, out = [];
    if (v.nin) out.push('<span class="vbadge" title="Identity verified (NIN)">' + icon('badge') + (compact ? '' : 'ID verified') + '</span>');
    if (v.cac) out.push('<span class="vbadge gold" title="Registered business (CAC)">' + icon('shield') + (compact ? '' : 'CAC dealer') + '</span>');
    if (!v.nin && v.phone) out.push('<span class="vbadge dim" title="Phone verified">' + icon('phone') + (compact ? '' : 'Phone only') + '</span>');
    return out.join('');
  }

  function boostTag(l) {
    if (!l.boost || l.boost.until < Date.now()) return '';
    if (l.boost.plan === 'top') return '<span class="tag top">TOP</span>';
    if (l.boost.plan === 'featured') return '<span class="tag feat">Featured</span>';
    return '';
  }

  function card(l, opts) {
    opts = opts || {};
    var st = MM.store.state;
    var s = MM.store.seller(l.sellerId);
    var fav = st.favorites.indexOf(l.id) >= 0;
    var car = MM.store.activeCar();
    var fit = car ? MM.store.fits(l, car) : null;
    var loc = MM.LOC.lga(l.state, l.lga);
    var meta = l.type === 'car'
      ? [l.year, l.mileage != null ? (l.mileage < 100 ? '0 km' : Math.round(l.mileage / 1000) + 'k km') : '', l.transmission].filter(Boolean).join(' · ')
      : (MM.CAT.cat(l.category) || {}).name;
    return '<article class="card" data-id="' + l.id + '">' +
      '<a class="card-link" href="#/l/' + l.id + '" aria-label="' + esc(l.title) + '"></a>' +
      '<div class="card-img">' + img(l.photos[0], l.title, '', l.type) +
      '<div class="card-tags">' + boostTag(l) + '<span class="tag cond">' + esc(shortCond(l.condition)) + '</span></div>' +
      '<button class="fav-btn' + (fav ? ' on' : '') + '" data-fav="' + l.id + '" aria-label="Save">' + icon('heart') + '</button>' +
      (l.safePay ? '<span class="sp-chip">' + icon('lock') + 'Safe Pay</span>' : '') +
      '</div>' +
      '<div class="card-body">' +
      '<div class="price">' + naira(l.price) + (l.negotiable ? '<small>Neg.</small>' : '') + '</div>' +
      '<h4 class="title">' + esc(l.title) + '</h4>' +
      '<div class="meta">' + esc(meta || '') + '</div>' +
      (fit === 'yes' ? '<div class="fit yes">' + icon('check') + 'Fits your ' + esc(car.model) + '</div>' : '') +
      (fit === 'no' ? '<div class="fit no">' + icon('x') + 'Not for your ' + esc(car.model) + '</div>' : '') +
      '<div class="loc">' + icon('pin') + '<span>' + esc(loc && loc.name === l.area ? l.area : l.area + ', ' + (loc ? loc.name : '')) + '</span></div>' +
      '<div class="seller-line">' + sellerBadges(s, true) + '<span class="trust">' + MM.store.trustScore(s) + '</span>' + '<span class="ago">' + ago(l.createdAt) + '</span></div>' +
      '</div></article>';
  }

  function shortCond(c) {
    return { brand_new: 'Brand New', foreign_used: 'Tokunbo', nigerian_used: 'Naija Used', new: 'New', refurbished: 'Refurb' }[c] || c;
  }

  function avatar(s, size) {
    var name = s.shopName || s.name || '?';
    var ini = name.split(/\s+/).map(function (w) { return w.charAt(0); }).slice(0, 2).join('').toUpperCase();
    return '<span class="avatar" style="--av:' + (s.color || '#C9A227') + ';--sz:' + (size || 40) + 'px">' + esc(ini) + '</span>';
  }

  function stars(r) {
    var out = '';
    for (var i = 1; i <= 5; i++) out += '<span class="st' + (r >= i - 0.25 ? ' on' : '') + '">' + icon('star') + '</span>';
    return '<span class="stars" aria-label="' + r + ' out of 5">' + out + '</span>';
  }

  function trustRing(score) {
    var c = 2 * Math.PI * 20, off = c * (1 - score / 100);
    var col = score >= 75 ? 'var(--ok)' : score >= 50 ? 'var(--gold)' : 'var(--bad)';
    return '<span class="ring"><svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="20" class="ring-bg"/><circle cx="24" cy="24" r="20" class="ring-fg" style="stroke:' + col + ';stroke-dasharray:' + c + ';stroke-dashoffset:' + off + '"/></svg><b>' + score + '</b></span>';
  }

  function empty(iconName, title, body, action) {
    return '<div class="empty">' + icon(iconName) + '<h3>' + esc(title) + '</h3><p>' + esc(body || '') + '</p>' + (action || '') + '</div>';
  }

  function lgaOptions(stateId, selected, withAll) {
    var s = MM.LOC.state(stateId);
    if (!s) return '';
    return (withAll ? '<option value="">All LGAs in ' + esc(s.name) + '</option>' : '') +
      s.lgas.map(function (l) { return '<option value="' + l.id + '"' + (l.id === selected ? ' selected' : '') + '>' + esc(l.name) + '</option>'; }).join('');
  }
  function stateOptions(selected, withAll) {
    return (withAll ? '<option value="">All states</option>' : '') + MM.LOC.states.map(function (s) {
      return '<option value="' + s.id + '"' + (s.id === selected ? ' selected' : '') + '>' + s.name + '</option>';
    }).join('');
  }

  /* Compress an uploaded image to a small JPEG data URL. */
  function compress(file, maxW, cb) {
    var reader = new FileReader();
    reader.onload = function () {
      var im = new Image();
      im.onload = function () {
        var scale = Math.min(1, (maxW || 900) / im.width);
        var c = document.createElement('canvas');
        c.width = Math.round(im.width * scale); c.height = Math.round(im.height * scale);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        cb(c.toDataURL('image/jpeg', 0.7));
      };
      im.onerror = function () { cb(null); };
      im.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  return {
    icon: icon, esc: esc, naira: naira, nairaShort: nairaShort, ago: ago, km: km, img: img,
    toast: toast, modal: modal, close: close, ask: ask, card: card, avatar: avatar, stars: stars,
    trustRing: trustRing, sellerBadges: sellerBadges, empty: empty, shortCond: shortCond,
    lgaOptions: lgaOptions, stateOptions: stateOptions, compress: compress, boostTag: boostTag
  };
})();
