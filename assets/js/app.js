/* MotoMart — App core: router, shell, search engine, home, browse & location pages. */
window.MM = window.MM || {};

(function () {
  var ui = MM.ui, icon = ui.icon, esc = ui.esc, t = MM.t;
  var routes = [];
  MM.route = function (pattern, fn) {
    var keys = [];
    var re = new RegExp('^' + pattern.replace(/:([a-z]+)/gi, function (_, k) { keys.push(k); return '([^/]+)'; }) + '$');
    routes.push({ re: re, keys: keys, fn: fn });
  };

  /* ---------------- query helpers ---------------- */
  MM.parseQuery = function (qs) {
    var o = {};
    (qs || '').split('&').forEach(function (p) {
      if (!p) return;
      var kv = p.split('=');
      o[decodeURIComponent(kv[0])] = decodeURIComponent((kv[1] || '').replace(/\+/g, ' '));
    });
    return o;
  };
  MM.buildQuery = function (o) {
    return Object.keys(o).filter(function (k) { return o[k] !== '' && o[k] != null && o[k] !== false; })
      .map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(o[k]); }).join('&');
  };
  MM.go = function (hash) { if (location.hash === hash) render(); else location.hash = hash; };

  /* ---------------- search engine ---------------- */
  var SYN = { benz: 'mercedes-benz', mercedes: 'mercedes-benz', tokunbo: 'foreign_used', tokumbo: 'foreign_used', tires: 'tyres', tire: 'tyre', 'naija': 'nigerian_used', rover: 'land rover', jeep: 'suv', 'brakepad': 'brake pads' };

  MM.searchListings = function (p) {
    var st = MM.store.state;
    var car = MM.store.activeCar();
    var tokens = (p.q || '').toLowerCase().split(/[\s,]+/).filter(Boolean).map(function (w) { return SYN[w] || w; });
    var min = +p.min || 0, max = +p.max || Infinity;
    var ymin = +p.ymin || 0, ymax = +p.ymax || 9999;
    var res = [];
    st.listings.forEach(function (l) {
      if (l.status !== 'active') return;
      if (p.type && l.type !== p.type) return;
      if (p.cat && l.category !== p.cat) return;
      if (p.make && l.make !== p.make && !(l.compat && Array.isArray(l.compat) && l.compat.some(function (c) { return c.make === p.make; }))) return;
      if (p.model && l.model !== p.model && !(Array.isArray(l.compat) && l.compat.some(function (c) { return c.model === p.model; }))) return;
      if (p.state && l.state !== p.state) return;
      if (p.lga && l.lga !== p.lga) return;
      if (p.area && l.area !== p.area) return;
      if (p.cond && l.condition !== p.cond) return;
      if (l.price < min || l.price > max) return;
      if (l.type === 'car' && (l.year < ymin || l.year > ymax)) return;
      if (p.body && l.body !== p.body) return;
      var s = MM.store.seller(l.sellerId);
      if (s.status === 'suspended') return;
      if (p.verified && !(s.verified && s.verified.nin)) return;
      if (p.safepay && !l.safePay) return;
      if (p.delivery && !(l.delivery && l.delivery.dispatch)) return;
      if (p.fits && car) { var f = MM.store.fits(l, car); if (f !== 'yes' && f !== 'universal') return; }
      var score = 0;
      if (tokens.length) {
        var lga = MM.LOC.lga(l.state, l.lga);
        var cat = MM.CAT.cat(l.category);
        var hay = [l.title, l.make, l.model, l.item, l.body, l.condition, cat && cat.name, l.area, lga && lga.name, l.state, l.brand, l.tyreSize, l.year,
          Array.isArray(l.compat) ? l.compat.map(function (c) { return c.make + ' ' + c.model; }).join(' ') : ''].join(' ').toLowerCase();
        for (var i = 0; i < tokens.length; i++) {
          if (hay.indexOf(tokens[i]) >= 0) score += 10;
          else if (tokens[i].length > 3 && hay.indexOf(tokens[i].slice(0, -1)) >= 0) score += 6;
          else return;
        }
      }
      if (l.boost && l.boost.until > Date.now()) score += l.boost.plan === 'top' ? 8 : l.boost.plan === 'featured' ? 4 : 2;
      if (l.boost && l.boost.plan === 'top' && p.lga && l.lga === p.lga) score += 50;
      score += MM.store.trustScore(s) / 25;
      res.push({ l: l, score: score });
    });
    var sort = p.sort || 'relevance';
    res.sort(function (a, b) {
      if (sort === 'newest') return b.l.createdAt - a.l.createdAt;
      if (sort === 'low') return a.l.price - b.l.price;
      if (sort === 'high') return b.l.price - a.l.price;
      return (b.score - a.score) || (b.l.createdAt - a.l.createdAt);
    });
    return res.map(function (r) { return r.l; });
  };

  MM.describeSearch = function (p) {
    var parts = [];
    if (p.q) parts.push('"' + p.q + '"');
    if (p.type) parts.push(p.type === 'car' ? 'Cars' : p.type === 'part' ? 'Spare parts' : 'Accessories');
    if (p.cat) parts.push((MM.CAT.cat(p.cat) || {}).name);
    if (p.make) parts.push(p.make + (p.model ? ' ' + p.model : ''));
    if (p.cond) parts.push(MM.CAT.condLabel(p.cond));
    if (p.max) parts.push('under ' + ui.nairaShort(+p.max));
    if (p.min) parts.push('over ' + ui.nairaShort(+p.min));
    if (p.lga) { var l = MM.LOC.lga(p.state, p.lga); if (l) parts.push('in ' + (p.area ? p.area + ', ' : '') + l.name); }
    else if (p.state) parts.push('in ' + MM.LOC.state(p.state).name);
    return parts.join(' · ') || 'All listings';
  };

  /* ---------------- shell ---------------- */
  function renderShell() {
    var st = MM.store.state;
    var unreadN = st.notifications.filter(function (n) { return !n.read; }).length;
    var unreadC = st.chats.reduce(function (a, c) { return a + (c.unread || 0); }, 0);
    var u = st.user;
    var lg = MM.LOC.lga(u.state, u.lga);
    document.getElementById('loc-chip').innerHTML = icon('pin') + '<span>' + esc(lg ? lg.name : 'Set location') + '</span>' + icon('chev', 'sm');
    var bell = document.getElementById('bell-count');
    bell.textContent = unreadN > 9 ? '9+' : unreadN; bell.hidden = !unreadN;
    var cc = document.getElementById('chat-count');
    cc.textContent = unreadC; cc.hidden = !unreadC;
    var cc2 = document.getElementById('chat-count-top');
    if (cc2) { cc2.textContent = unreadC; cc2.hidden = !unreadC; }
    var path = (location.hash || '#/').split('?')[0];
    document.querySelectorAll('[data-nav]').forEach(function (a) {
      var n = a.getAttribute('data-nav');
      var on = n === '/' ? path === '#/' || path === '' : path.indexOf('#' + n) === 0;
      a.classList.toggle('on', on);
    });
    document.documentElement.lang = u.lang === 'pcm' ? 'pcm' : 'en';
    document.querySelectorAll('[data-t]').forEach(function (el) { el.textContent = t(el.getAttribute('data-t')); });
    var hs = document.getElementById('head-search-input'); if (hs) hs.placeholder = t('search_ph');
  }
  MM.renderShell = renderShell;

  /* ---------------- render loop ---------------- */
  function render() {
    var hash = location.hash || '#/';
    var raw = hash.slice(1);
    var qi = raw.indexOf('?');
    var path = qi >= 0 ? raw.slice(0, qi) : raw;
    var query = MM.parseQuery(qi >= 0 ? raw.slice(qi + 1) : '');
    if (!path || path.charAt(0) !== '/') path = '/';
    var view = document.getElementById('view');
    for (var i = 0; i < routes.length; i++) {
      var m = path.match(routes[i].re);
      if (m) {
        var params = {};
        routes[i].keys.forEach(function (k, j) { params[k] = decodeURIComponent(m[j + 1]); });
        var prevPath = MM._lastPath;
        try { routes[i].fn(view, params, query); }
        catch (e) { console.error(e); view.innerHTML = ui.empty('info', 'Something went wrong', String(e.message || e), '<a class="btn" href="#/">Go home</a>'); }
        if (prevPath !== path) window.scrollTo(0, 0);
        MM._lastPath = path;
        renderShell();
        return;
      }
    }
    view.innerHTML = ui.empty('search', 'Page not found', 'That page does not exist.', '<a class="btn" href="#/">Go home</a>');
    renderShell();
  }
  MM.render = render;

  /* ---------------- global delegated events ---------------- */
  document.addEventListener('click', function (e) {
    var fav = e.target.closest('[data-fav]');
    if (fav) {
      e.preventDefault(); e.stopPropagation();
      var id = fav.getAttribute('data-fav');
      var st = MM.store.state, i = st.favorites.indexOf(id);
      if (i >= 0) { st.favorites.splice(i, 1); ui.toast('Removed from favourites'); }
      else { st.favorites.unshift(id); var l = MM.store.listing(id); if (l) l.saves++; ui.toast('Saved to favourites'); }
      MM.store.save();
      document.querySelectorAll('[data-fav="' + id + '"]').forEach(function (b) { b.classList.toggle('on', i < 0); });
      return;
    }
    if (e.target.closest('#loc-chip')) { e.preventDefault(); MM.pickLocation(); }
  });

  /* Location picker (state → LGA → area) + near me */
  MM.pickLocation = function (onDone) {
    var u = MM.store.state.user;
    ui.modal({
      title: t('my_location'),
      body: '<p class="muted">We show listings near you first and estimate delivery fees from your LGA.</p>' +
        '<button class="btn ghost block" id="near-me">' + icon('gps') + 'Use my current location</button>' +
        '<div class="or"><span>or choose</span></div>' +
        '<label class="fld"><span>State</span><select id="pl-state">' + ui.stateOptions(u.state) + '</select></label>' +
        '<label class="fld"><span>LGA</span><select id="pl-lga">' + ui.lgaOptions(u.state, u.lga) + '</select></label>' +
        '<label class="fld"><span>Area / town</span><select id="pl-area"></select></label>',
      foot: '<button class="btn" id="pl-save">Save location</button>',
      onOpen: function (w) {
        var sS = w.querySelector('#pl-state'), sL = w.querySelector('#pl-lga'), sA = w.querySelector('#pl-area');
        function areas() {
          var l = MM.LOC.lga(sS.value, sL.value);
          sA.innerHTML = (l ? l.areas : []).map(function (a) { return '<option' + (a === u.area ? ' selected' : '') + '>' + esc(a) + '</option>'; }).join('');
        }
        sS.onchange = function () { sL.innerHTML = ui.lgaOptions(sS.value); areas(); };
        sL.onchange = areas; areas();
        w.querySelector('#near-me').onclick = function () {
          var b = this; b.disabled = true; b.innerHTML = icon('gps') + 'Finding you…';
          if (!navigator.geolocation) { ui.toast('Location not available on this device', 'error'); b.disabled = false; return; }
          navigator.geolocation.getCurrentPosition(function (pos) {
            var n = MM.LOC.nearest(pos.coords.latitude, pos.coords.longitude);
            if (n.km > 120) { ui.toast('You seem to be outside Lagos, Ogun & Oyo — pick manually.', 'error'); b.disabled = false; b.innerHTML = icon('gps') + 'Use my current location'; return; }
            sS.value = n.lga.state; sL.innerHTML = ui.lgaOptions(n.lga.state, n.lga.id); areas();
            b.innerHTML = icon('check') + 'Found: ' + esc(n.lga.name); b.disabled = false;
          }, function () { ui.toast('Could not get your location. Choose manually.', 'error'); b.disabled = false; b.innerHTML = icon('gps') + 'Use my current location'; }, { timeout: 8000 });
        };
        w.querySelector('#pl-save').onclick = function () {
          u.state = sS.value; u.lga = sL.value; u.area = sA.value;
          MM.store.save(); ui.close(); ui.toast('Location set to ' + MM.LOC.label(u.state, u.lga, u.area));
          if (onDone) onDone(); else render();
        };
      }
    });
  };

  /* ---------------- HOME ---------------- */
  MM.route('/', function (view) {
    var st = MM.store.state, u = st.user;
    var active = st.listings.filter(function (l) { return l.status === 'active' && MM.store.seller(l.sellerId).status !== 'suspended'; });
    var featured = active.filter(function (l) { return l.boost && l.boost.until > Date.now() && l.boost.plan !== 'bump'; })
      .sort(function (a, b) { return (b.boost.plan === 'top') - (a.boost.plan === 'top') || b.createdAt - a.createdAt; }).slice(0, 12);
    var me = MM.LOC.lga(u.state, u.lga);
    var near = active.filter(function (l) { return l.sellerId !== 'ME'; }).map(function (l) {
      return { l: l, d: MM.LOC.distanceKm(me, MM.LOC.lga(l.state, l.lga)) };
    }).sort(function (a, b) { return a.d - b.d || b.l.createdAt - a.l.createdAt; }).slice(0, 8);
    var newest = active.slice().sort(function (a, b) { return b.createdAt - a.createdAt; }).slice(0, 8);
    var car = MM.store.activeCar();
    var forCar = car ? active.filter(function (l) { return MM.store.fits(l, car) === 'yes'; }).slice(0, 10) : [];
    var stateObj = MM.LOC.state(u.state);
    var counts = {};
    active.forEach(function (l) { var k = l.state + '/' + l.lga; counts[k] = (counts[k] || 0) + 1; });
    var recent = st.recent.map(MM.store.listing).filter(function (l) { return l && l.status === 'active'; }).slice(0, 8);
    var first = !st.user.seenWelcome;

    var popularMakes = ['Toyota', 'Lexus', 'Honda', 'Mercedes-Benz', 'Hyundai', 'Kia', 'Ford', 'Nissan', 'BMW', 'Land Rover'];

    view.innerHTML =
      '<section class="hero">' +
      '<div class="hero-bg" style="background-image:url(' + MM.CAT.photo('hero', 0, 1400) + ')"></div>' +
      '<div class="hero-in">' +
      '<p class="eyebrow">' + icon('shield') + ' Lagos · Ogun · Oyo — 73 LGAs</p>' +
      '<h1>' + esc(t('tagline')) + '</h1>' +
      '<form class="hero-search" id="hero-search" role="search">' +
      '<div class="seg" role="tablist">' +
      '<button type="button" class="on" data-type="">' + t('all') + '</button><button type="button" data-type="car">' + t('cars') + '</button><button type="button" data-type="part">' + t('parts') + '</button><button type="button" data-type="accessory">' + t('accessories') + '</button></div>' +
      '<div class="hs-row"><span class="hs-ic">' + icon('search') + '</span><input name="q" placeholder="' + esc(t('search_ph')) + '" autocomplete="off" aria-label="Search">' +
      '<button type="button" class="hs-loc" id="hs-loc">' + icon('pin') + '<span>' + esc(me ? me.name : '') + '</span></button>' +
      '<button class="btn" type="submit">' + t('search') + '</button></div>' +
      '</form>' +
      '<div class="trust-row">' +
      '<a href="#/help/safepay" class="trust-pill">' + icon('lock') + '<span><b>Safe Pay escrow</b><small>Seller gets paid only when you confirm</small></span></a>' +
      '<a href="#/help/verified" class="trust-pill">' + icon('badge') + '<span><b>Verified sellers</b><small>NIN &amp; CAC checked dealers</small></span></a>' +
      '<a href="#/vin" class="trust-pill">' + icon('doc') + '<span><b>Inspection &amp; VIN check</b><small>Know the car before you pay</small></span></a>' +
      '</div></div></section>' +

      (first ? '<section class="welcome card-flat"><div><h3>' + esc(t('welcome_title')) + '</h3><p>' + esc(t('welcome_body')) + '</p></div><div class="welcome-actions"><a class="btn" href="#/garage">' + icon('garage') + 'Add my car</a><button class="btn ghost" id="dismiss-welcome">Got it</button></div></section>' : '') +

      '<section class="sec"><div class="sec-h"><h2>Shop by category</h2></div>' +
      '<div class="cat-grid">' +
      '<a class="cat big" href="#/search?type=car"><span class="cat-img" style="background-image:url(' + MM.CAT.photo('toyotaSedan', 0, 500) + ')"></span><b>' + t('cars') + '</b><small>' + active.filter(function (l) { return l.type === 'car'; }).length + ' listings</small></a>' +
      '<a class="cat big" href="#/search?type=part"><span class="cat-img" style="background-image:url(' + MM.CAT.photo('engine', 0, 500) + ')"></span><b>' + t('parts') + '</b><small>' + active.filter(function (l) { return l.type === 'part'; }).length + ' listings</small></a>' +
      '<a class="cat big" href="#/search?type=accessory"><span class="cat-img" style="background-image:url(' + MM.CAT.photo('tyres', 0, 500) + ')"></span><b>' + t('accessories') + '</b><small>' + active.filter(function (l) { return l.type === 'accessory'; }).length + ' listings</small></a>' +
      '</div>' +
      '<div class="chip-scroll">' + popularMakes.map(function (m) { return '<a class="chip" href="#/search?type=car&make=' + encodeURIComponent(m) + '">' + esc(m) + '</a>'; }).join('') + '</div>' +
      '<div class="icon-cats">' + MM.CAT.partCats.concat(MM.CAT.accCats).map(function (c) {
        return '<a href="#/search?type=' + c.type + '&cat=' + c.id + '" class="icat">' + icon(c.icon) + '<span>' + esc(c.name) + '</span></a>';
      }).join('') + '</div></section>' +

      (car ? '<section class="sec"><div class="sec-h"><h2>' + icon('garage') + ' Parts for your ' + esc(car.year + ' ' + car.make + ' ' + car.model) + '</h2><a href="#/search?fits=1&type=part">' + t('see_all') + '</a></div>' +
        (forCar.length ? '<div class="hscroll">' + forCar.map(function (l) { return ui.card(l); }).join('') + '</div>' : '<p class="muted">No exact-fit parts yet. Save a search and we\'ll alert you.</p>') + '</section>'
        : '<section class="garage-cta"><div>' + icon('garage') + '</div><div><h3>Only see parts that fit your car</h3><p>Add your car to My Garage — we\'ll mark every part with ✓ Fits or ✕ Not for your car.</p></div><a class="btn" href="#/garage">Add my car</a></section>') +

      (featured.length ? '<section class="sec"><div class="sec-h"><h2>' + t('featured') + '</h2><a href="#/search?sort=relevance">' + t('see_all') + '</a></div><div class="hscroll">' + featured.map(function (l) { return ui.card(l); }).join('') + '</div></section>' : '') +

      '<section class="sec"><div class="sec-h"><h2>' + t('near_you') + ' · ' + esc(me ? me.name : '') + '</h2><a href="#/search?state=' + u.state + '&lga=' + u.lga + '">' + t('see_all') + '</a></div><div class="grid">' + near.map(function (x) { return ui.card(x.l); }).join('') + '</div></section>' +

      '<section class="sec"><div class="sec-h"><h2>' + t('explore_lga') + ' · ' + esc(stateObj.name) + '</h2><a href="#/loc">All 73 LGAs</a></div>' +
      '<div class="state-tabs">' + MM.LOC.states.map(function (s) { return '<a class="chip' + (s.id === u.state ? ' on' : '') + '" href="#/loc/' + s.id + '">' + s.name + ' <small>' + s.lgas.length + '</small></a>'; }).join('') + '</div>' +
      '<div class="lga-chips">' + stateObj.lgas.map(function (l) { return '<a class="lga-chip" href="#/loc/' + stateObj.id + '/' + l.id + '"><b>' + esc(l.name) + '</b><small>' + (counts[stateObj.id + '/' + l.id] || 0) + ' ads</small></a>'; }).join('') + '</div></section>' +

      '<section class="sp-banner"><div class="sp-img" style="background-image:url(' + MM.CAT.photo('payment', 0, 700) + ')"></div><div class="sp-txt"><p class="eyebrow">' + icon('lock') + ' Safe Pay</p><h2>Pay safely. Your money waits in escrow until you confirm.</h2><ol><li>Pay MotoMart by card, transfer or USSD</li><li>Seller delivers, or you inspect at pickup</li><li>Confirm you\'re happy, then the seller gets paid</li></ol><p class="muted">Not happy? Open a dispute within 48 hours. Free for buyers.</p><a class="btn" href="#/help/safepay">How Safe Pay works</a></div></section>' +

      '<section class="sec"><div class="sec-h"><h2>' + t('newest') + '</h2><a href="#/search?sort=newest">' + t('see_all') + '</a></div><div class="grid">' + newest.map(function (l) { return ui.card(l); }).join('') + '</div></section>' +

      (recent.length ? '<section class="sec"><div class="sec-h"><h2>Recently viewed</h2></div><div class="hscroll">' + recent.map(function (l) { return ui.card(l); }).join('') + '</div></section>' : '') +

      '<section class="sell-cta"><div><h2>Selling a car or parts?</h2><p>Post free in 2 minutes. Type your VIN or plate and we fill in the details for you.</p></div><a class="btn" href="#/sell">' + icon('plus') + t('post_ad') + '</a></section>';

    var form = view.querySelector('#hero-search');
    var type = '';
    form.querySelectorAll('.seg button').forEach(function (b) {
      b.onclick = function () { form.querySelectorAll('.seg button').forEach(function (x) { x.classList.remove('on'); }); b.classList.add('on'); type = b.getAttribute('data-type'); };
    });
    form.onsubmit = function (e) {
      e.preventDefault();
      MM.go('#/search?' + MM.buildQuery({ q: form.q.value.trim(), type: type, state: u.state }));
    };
    view.querySelector('#hs-loc').onclick = function () { MM.pickLocation(); };
    var dw = view.querySelector('#dismiss-welcome');
    if (dw) dw.onclick = function () { st.user.seenWelcome = true; MM.store.save(); dw.closest('.welcome').remove(); };
  });

  /* ---------------- SEARCH ---------------- */
  MM.route('/search', function (view, _, q) {
    var st = MM.store.state;
    var car = MM.store.activeCar();
    var results = MM.searchListings(q);
    var page = +(q.page || 1);
    var shown = results.slice(0, page * 24);
    var activeChips = [];
    var chipKeys = { type: 1, cat: 1, make: 1, model: 1, state: 1, lga: 1, area: 1, cond: 1, min: 1, max: 1, ymin: 1, ymax: 1, verified: 1, safepay: 1, delivery: 1, fits: 1, body: 1 };
    Object.keys(q).forEach(function (k) {
      if (!chipKeys[k] || !q[k]) return;
      var label = q[k];
      if (k === 'type') label = q[k] === 'car' ? t('cars') : q[k] === 'part' ? t('parts') : t('accessories');
      if (k === 'cat') label = (MM.CAT.cat(q[k]) || {}).name;
      if (k === 'state') label = MM.LOC.state(q[k]).name;
      if (k === 'lga') { var lg = MM.LOC.lga(q.state, q[k]); label = lg ? lg.name : q[k]; }
      if (k === 'cond') label = MM.CAT.condLabel(q[k]);
      if (k === 'min') label = 'From ' + ui.nairaShort(+q[k]);
      if (k === 'max') label = 'Up to ' + ui.nairaShort(+q[k]);
      if (k === 'ymin') label = 'From ' + q[k];
      if (k === 'ymax') label = 'To ' + q[k];
      if (k === 'verified') label = t('verified_only');
      if (k === 'safepay') label = 'Safe Pay';
      if (k === 'delivery') label = t('delivery_only');
      if (k === 'fits') label = 'Fits ' + (car ? car.model : 'my car');
      activeChips.push('<button class="chip on" data-rm="' + k + '">' + esc(label) + icon('x', 'sm') + '</button>');
    });
    var already = st.savedSearches.some(function (s) { return MM.buildQuery(s.params) === MM.buildQuery(strip(q)); });

    view.innerHTML =
      '<div class="search-page">' +
      '<aside class="filters" id="filters">' + filtersHtml(q, car) + '</aside>' +
      '<div class="results">' +
      '<form class="search-bar" id="sbar" role="search"><span class="hs-ic">' + icon('search') + '</span><input name="q" value="' + esc(q.q || '') + '" placeholder="' + esc(t('search_ph')) + '" aria-label="Search"><button class="btn sm" type="submit">' + t('search') + '</button></form>' +
      '<div class="type-tabs">' + [['', t('all')], ['car', t('cars')], ['part', t('parts')], ['accessory', t('accessories')]].map(function (x) {
        return '<a class="tab' + ((q.type || '') === x[0] ? ' on' : '') + '" href="#/search?' + MM.buildQuery(Object.assign({}, q, { type: x[0], cat: '', page: '' })) + '">' + x[1] + '</a>';
      }).join('') + '</div>' +
      '<div class="res-bar"><div><b>' + results.length.toLocaleString() + '</b> ' + t('results') + ' <span class="muted">· ' + esc(MM.describeSearch(q)) + '</span></div>' +
      '<div class="res-actions"><button class="btn ghost sm show-m" id="open-filters">' + icon('filter') + t('filters') + '</button>' +
      '<select id="sort" aria-label="' + t('sort') + '">' + [['relevance', t('sort_relevance')], ['newest', t('sort_newest')], ['low', t('sort_low')], ['high', t('sort_high')]].map(function (s) {
        return '<option value="' + s[0] + '"' + ((q.sort || 'relevance') === s[0] ? ' selected' : '') + '>' + s[1] + '</option>';
      }).join('') + '</select></div></div>' +
      (activeChips.length ? '<div class="chips-row">' + activeChips.join('') + '<a class="chip ghost" href="#/search">' + t('reset') + '</a></div>' : '') +
      '<button class="save-search' + (already ? ' done' : '') + '" id="save-search">' + icon(already ? 'check' : 'bell') + (already ? 'Alerts on for this search' : t('save_search')) + '</button>' +
      (car && q.type !== 'car' ? '<div class="garage-strip">' + icon('garage') + '<span>Showing fit for <b>' + esc(car.year + ' ' + car.make + ' ' + car.model) + '</b></span>' +
        (q.fits ? '' : '<a href="#/search?' + MM.buildQuery(Object.assign({}, q, { fits: 1 })) + '">Only show parts that fit</a>') + '</div>' : '') +
      (shown.length ? '<div class="grid">' + shown.map(function (l) { return ui.card(l); }).join('') + '</div>' : ui.empty('search', t('no_results'), 'Save this search and we\'ll alert you the moment a match is posted.', '')) +
      (results.length > shown.length ? '<div class="center"><a class="btn ghost" href="#/search?' + MM.buildQuery(Object.assign({}, q, { page: page + 1 })) + '">Load more (' + (results.length - shown.length) + ' left)</a></div>' : '') +
      '</div></div>';

    bindFilters(view, q);
    if (MM._keepFilters) { MM._keepFilters = false; view.querySelector('#filters').classList.add('open'); document.body.classList.add('no-scroll'); }
    else document.body.classList.remove('no-scroll');
    view.querySelector('#sbar').onsubmit = function (e) { e.preventDefault(); MM.go('#/search?' + MM.buildQuery(Object.assign({}, q, { q: this.q.value.trim(), page: '' }))); };
    view.querySelector('#sort').onchange = function () { MM.go('#/search?' + MM.buildQuery(Object.assign({}, q, { sort: this.value, page: '' }))); };
    view.querySelectorAll('[data-rm]').forEach(function (b) {
      b.onclick = function () {
        var nq = Object.assign({}, q, { page: '' }); var k = b.getAttribute('data-rm'); nq[k] = '';
        if (k === 'state') { nq.lga = ''; nq.area = ''; } if (k === 'lga') nq.area = ''; if (k === 'make') nq.model = ''; if (k === 'type') nq.cat = '';
        MM.go('#/search?' + MM.buildQuery(nq));
      };
    });
    view.querySelector('#open-filters').onclick = function () { document.getElementById('filters').classList.add('open'); document.body.classList.add('no-scroll'); };
    view.querySelector('#save-search').onclick = function () {
      if (already) { MM.go('#/saved?tab=searches'); return; }
      var params = strip(q);
      ui.modal({
        title: 'Save search & get alerts',
        body: '<p class="muted">We\'ll notify you the moment a new listing matches:</p><p class="search-desc">' + esc(MM.describeSearch(params)) + '</p>' +
          '<label class="fld"><span>Name this search</span><input id="ss-name" value="' + esc(MM.describeSearch(params).slice(0, 60)) + '"></label>' +
          '<div class="checks"><label><input type="checkbox" checked disabled> In-app alert</label><label><input type="checkbox" checked id="ss-push"> Push notification</label><label><input type="checkbox" id="ss-sms"> SMS (₦0 during beta)</label></div>',
        foot: '<button class="btn" id="ss-save">' + icon('bell') + 'Turn on alerts</button>',
        onOpen: function (w) {
          w.querySelector('#ss-save').onclick = function () {
            st.savedSearches.unshift({ id: MM.store.uid('SS'), name: w.querySelector('#ss-name').value || MM.describeSearch(params), params: params, createdAt: Date.now(), lastSeen: Date.now(), newCount: 0, push: w.querySelector('#ss-push').checked, sms: w.querySelector('#ss-sms').checked });
            MM.store.save(); ui.close(); ui.toast('Alerts on. We\'ll tell you when new matches appear.');
            if (w.querySelector('#ss-push').checked && 'Notification' in window && Notification.permission === 'default') { try { Notification.requestPermission(); } catch (e) { } }
            render();
          };
        }
      });
    };
  });

  function strip(q) { var o = Object.assign({}, q); delete o.page; delete o.sort; Object.keys(o).forEach(function (k) { if (!o[k]) delete o[k]; }); return o; }
  MM.stripQuery = strip;

  function filtersHtml(q, car) {
    var type = q.type || '';
    var cats = type === 'part' ? MM.CAT.partCats : type === 'accessory' ? MM.CAT.accCats : MM.CAT.partCats.concat(MM.CAT.accCats);
    var mk = q.make ? MM.CAT.makes.filter(function (m) { return m.make === q.make; })[0] : null;
    var lga = q.state && q.lga ? MM.LOC.lga(q.state, q.lga) : null;
    var conds = type === 'car' ? MM.CAT.conditions.car : type ? MM.CAT.conditions.part : MM.CAT.conditions.car.concat(MM.CAT.conditions.part.filter(function (c) { return c.id !== 'foreign_used' && c.id !== 'nigerian_used'; }));
    return '<div class="f-head"><h3>' + icon('filter') + t('filters') + '</h3><button class="icon-btn show-m" id="close-filters" aria-label="Close">' + icon('x') + '</button></div>' +
      '<form id="fform">' +
      '<fieldset><legend>' + t('location') + '</legend>' +
      '<select name="state">' + ui.stateOptions(q.state, true) + '</select>' +
      (q.state ? '<select name="lga">' + ui.lgaOptions(q.state, q.lga, true) + '</select>' : '') +
      (lga ? '<select name="area"><option value="">All areas in ' + esc(lga.name) + '</option>' + lga.areas.map(function (a) { return '<option' + (a === q.area ? ' selected' : '') + '>' + esc(a) + '</option>'; }).join('') + '</select>' : '') +
      '</fieldset>' +
      (type !== 'car' ? '<fieldset><legend>Category</legend><select name="cat"><option value="">All categories</option>' + cats.map(function (c) { return '<option value="' + c.id + '"' + (q.cat === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</select></fieldset>' : '') +
      '<fieldset><legend>' + (type === 'car' ? 'Make & model' : 'For make & model') + '</legend><select name="make"><option value="">Any make</option>' + MM.CAT.makes.map(function (m) { return '<option' + (q.make === m.make ? ' selected' : '') + '>' + esc(m.make) + '</option>'; }).join('') + '</select>' +
      (mk ? '<select name="model"><option value="">Any model</option>' + mk.models.map(function (m) { return '<option' + (q.model === m.m ? ' selected' : '') + '>' + esc(m.m) + '</option>'; }).join('') + '</select>' : '') + '</fieldset>' +
      (type === 'car' ? '<fieldset><legend>Body type</legend><select name="body"><option value="">Any</option>' + ['Sedan', 'SUV', 'Crossover', 'Minivan', 'Pickup', 'Hatchback', 'Coupe'].map(function (b) { return '<option' + (q.body === b ? ' selected' : '') + '>' + b + '</option>'; }).join('') + '</select></fieldset>' +
        '<fieldset><legend>Year</legend><div class="two"><input name="ymin" type="number" inputmode="numeric" placeholder="From" value="' + esc(q.ymin || '') + '"><input name="ymax" type="number" inputmode="numeric" placeholder="To" value="' + esc(q.ymax || '') + '"></div></fieldset>' : '') +
      '<fieldset><legend>' + t('price') + ' (₦)</legend><div class="two"><input name="min" type="number" inputmode="numeric" placeholder="Min" value="' + esc(q.min || '') + '"><input name="max" type="number" inputmode="numeric" placeholder="Max" value="' + esc(q.max || '') + '"></div>' +
      '<div class="quick-prices">' + (type === 'car' ? [[0, 5e6], [5e6, 10e6], [10e6, 20e6], [20e6, 40e6], [40e6, '']] : [[0, 20e3], [20e3, 100e3], [100e3, 500e3], [500e3, '']]).map(function (r) {
        return '<button type="button" class="chip sm" data-pr="' + r[0] + ',' + r[1] + '">' + (r[1] ? (r[0] ? ui.nairaShort(r[0]) + '–' : 'Under ') + ui.nairaShort(r[1]) : ui.nairaShort(r[0]) + '+') + '</button>';
      }).join('') + '</div></fieldset>' +
      '<fieldset><legend>' + t('condition') + '</legend><div class="radios">' + [{ id: '', label: 'Any' }].concat(conds).map(function (c) {
        return '<label class="radio"><input type="radio" name="cond" value="' + c.id + '"' + ((q.cond || '') === c.id ? ' checked' : '') + '><span>' + esc(c.label) + '</span></label>';
      }).join('') + '</div></fieldset>' +
      '<fieldset><legend>Trust &amp; delivery</legend>' +
      '<label class="switch"><input type="checkbox" name="verified" value="1"' + (q.verified ? ' checked' : '') + '><span></span>' + t('verified_only') + '</label>' +
      '<label class="switch"><input type="checkbox" name="safepay" value="1"' + (q.safepay ? ' checked' : '') + '><span></span>' + t('safepay_only') + '</label>' +
      '<label class="switch"><input type="checkbox" name="delivery" value="1"' + (q.delivery ? ' checked' : '') + '><span></span>' + t('delivery_only') + '</label>' +
      (type !== 'car' ? '<label class="switch"><input type="checkbox" name="fits" value="1"' + (q.fits ? ' checked' : '') + (car ? '' : ' disabled') + '><span></span>' + t('fits_my_car') + (car ? ' (' + esc(car.model) + ')' : ' — <a href="#/garage">add car</a>') + '</label>' : '') +
      '</fieldset>' +
      '<input type="hidden" name="type" value="' + esc(type) + '"><input type="hidden" name="q" value="' + esc(q.q || '') + '"><input type="hidden" name="sort" value="' + esc(q.sort || '') + '">' +
      '<div class="f-foot"><a class="btn ghost" href="#/search' + (type ? '?type=' + type : '') + '">' + t('reset') + '</a><button class="btn" type="submit">' + t('apply') + '</button></div>' +
      '</form>';
  }

  function bindFilters(view, q) {
    var f = view.querySelector('#fform');
    function collect() {
      var o = {};
      Array.prototype.forEach.call(f.elements, function (el) {
        if (!el.name) return;
        if (el.type === 'checkbox') { if (el.checked) o[el.name] = '1'; }
        else if (el.type === 'radio') { if (el.checked) o[el.name] = el.value; }
        else o[el.name] = el.value;
      });
      return o;
    }
    var isMobile = function () { return window.innerWidth < 900; };
    f.addEventListener('change', function (e) {
      var o = collect();
      if (e.target.name === 'state') { o.lga = ''; o.area = ''; }
      if (e.target.name === 'lga') o.area = '';
      if (e.target.name === 'make') o.model = '';
      if (!isMobile() || /^(state|lga|make)$/.test(e.target.name)) {
        MM._keepFilters = isMobile();
        MM.go('#/search?' + MM.buildQuery(o));
      }
    });
    f.onsubmit = function (e) { e.preventDefault(); document.body.classList.remove('no-scroll'); MM.go('#/search?' + MM.buildQuery(collect())); };
    f.querySelectorAll('[data-pr]').forEach(function (b) {
      b.onclick = function () { var r = b.getAttribute('data-pr').split(','); f.min.value = r[0] === '0' ? '' : r[0]; f.max.value = r[1]; if (!isMobile()) f.dispatchEvent(new Event('change')); };
    });
    var c = view.querySelector('#close-filters');
    if (c) c.onclick = function () { view.querySelector('#filters').classList.remove('open'); document.body.classList.remove('no-scroll'); };
  }

  /* ---------------- LOCATIONS ---------------- */
  function countMap() {
    var m = {};
    MM.store.state.listings.forEach(function (l) {
      if (l.status !== 'active') return;
      var k = l.state + '/' + l.lga; m[k] = m[k] || { car: 0, part: 0, accessory: 0, total: 0 };
      m[k][l.type]++; m[k].total++;
    });
    return m;
  }

  MM.route('/loc', function (view) {
    var cm = countMap();
    view.innerHTML = '<div class="page"><h1 class="page-h">Explore all ' + MM.LOC.count() + ' LGAs</h1><p class="muted">Every local government area in Lagos, Ogun and Oyo has its own page with listings, sellers and auto hubs.</p>' +
      MM.LOC.states.map(function (s) {
        var tot = s.lgas.reduce(function (a, l) { return a + ((cm[s.id + '/' + l.id] || {}).total || 0); }, 0);
        return '<section class="sec"><div class="sec-h"><h2>' + s.name + ' State <small class="muted">' + s.lgas.length + ' LGAs · ' + tot + ' ads</small></h2><a href="#/loc/' + s.id + '">Open ' + s.name + '</a></div>' +
          '<div class="lga-chips">' + s.lgas.map(function (l) { var c = cm[s.id + '/' + l.id] || {}; return '<a class="lga-chip" href="#/loc/' + s.id + '/' + l.id + '"><b>' + esc(l.name) + '</b><small>' + (c.total || 0) + ' ads' + (l.hubs.length ? ' · ' + icon('star', 'sm') + 'hub' : '') + '</small></a>'; }).join('') + '</div></section>';
      }).join('') + '</div>';
  });

  MM.route('/loc/:state', function (view, p) {
    var s = MM.LOC.state(p.state);
    if (!s) return MM.go('#/loc');
    var cm = countMap();
    var list = MM.searchListings({ state: s.id }).slice(0, 12);
    var hubs = [];
    s.lgas.forEach(function (l) { l.hubs.forEach(function (h) { hubs.push({ h: h, l: l }); }); });
    view.innerHTML = '<div class="page"><nav class="crumbs"><a href="#/loc">All locations</a> / <span>' + s.name + '</span></nav>' +
      '<h1 class="page-h">Cars, spare parts &amp; accessories in ' + s.name + ' State</h1>' +
      '<div class="stat-row"><div class="stat"><b>' + s.lgas.length + '</b><small>LGAs</small></div><div class="stat"><b>' + Object.keys(cm).filter(function (k) { return k.indexOf(s.id + '/') === 0; }).reduce(function (a, k) { return a + cm[k].car; }, 0) + '</b><small>Cars</small></div><div class="stat"><b>' + Object.keys(cm).filter(function (k) { return k.indexOf(s.id + '/') === 0; }).reduce(function (a, k) { return a + cm[k].part + cm[k].accessory; }, 0) + '</b><small>Parts &amp; accessories</small></div></div>' +
      (hubs.length ? '<section class="sec"><h2>Auto hubs</h2><div class="hub-list">' + hubs.map(function (x) { return '<a class="hub" href="#/loc/' + s.id + '/' + x.l.id + '">' + icon('star') + '<span><b>' + esc(x.h) + '</b><small>' + esc(x.l.name) + '</small></span></a>'; }).join('') + '</div></section>' : '') +
      '<section class="sec"><h2>LGAs in ' + s.name + '</h2><div class="lga-table">' + s.lgas.map(function (l) {
        var c = cm[s.id + '/' + l.id] || { car: 0, part: 0, accessory: 0 };
        return '<a href="#/loc/' + s.id + '/' + l.id + '" class="lga-row"><span><b>' + esc(l.name) + '</b><small>HQ: ' + esc(l.hq) + ' · ' + l.areas.length + ' areas</small></span><span class="lga-counts"><i>' + c.car + ' cars</i><i>' + c.part + ' parts</i><i>' + c.accessory + ' acc.</i></span>' + icon('chev') + '</a>';
      }).join('') + '</div></section>' +
      '<section class="sec"><div class="sec-h"><h2>Top listings in ' + s.name + '</h2><a href="#/search?state=' + s.id + '">' + t('see_all') + '</a></div><div class="grid">' + list.map(function (l) { return ui.card(l); }).join('') + '</div></section></div>';
  });

  MM.route('/loc/:state/:lga', function (view, p, q) {
    var s = MM.LOC.state(p.state), l = MM.LOC.lga(p.state, p.lga);
    if (!l) return MM.go('#/loc');
    var type = q.type || '';
    var params = { state: s.id, lga: l.id, type: type, area: q.area || '' };
    var list = MM.searchListings(params);
    var all = MM.searchListings({ state: s.id, lga: l.id });
    var sellers = Object.keys(MM.store.state.sellers).map(function (k) { return MM.store.state.sellers[k]; })
      .filter(function (x) { return x.state === s.id && x.lga === l.id && x.type !== 'individual' && x.id !== 'ME'; });
    var nearby = MM.LOC.allLgas().filter(function (x) { return x !== l; }).map(function (x) { return { x: x, d: MM.LOC.distanceKm(l, x) }; })
      .sort(function (a, b) { return a.d - b.d; }).slice(0, 6);
    view.innerHTML = '<div class="page"><nav class="crumbs"><a href="#/loc">All locations</a> / <a href="#/loc/' + s.id + '">' + s.name + '</a> / <span>' + esc(l.name) + '</span></nav>' +
      '<div class="lga-hero"><div><p class="eyebrow">' + icon('pin') + esc(s.name) + ' State · HQ ' + esc(l.hq) + '</p><h1>Cars &amp; auto parts in ' + esc(l.name) + '</h1>' +
      '<p class="muted">' + all.length + ' active listings · ' + sellers.length + ' dealers &amp; parts shops · delivery &amp; pickup available</p></div>' +
      '<div class="stat-row"><div class="stat"><b>' + all.filter(function (x) { return x.type === 'car'; }).length + '</b><small>Cars</small></div><div class="stat"><b>' + all.filter(function (x) { return x.type === 'part'; }).length + '</b><small>Parts</small></div><div class="stat"><b>' + all.filter(function (x) { return x.type === 'accessory'; }).length + '</b><small>Accessories</small></div></div></div>' +
      (l.hubs.length ? '<div class="hub-list">' + l.hubs.map(function (h) { return '<span class="hub">' + icon('star') + '<span><b>' + esc(h) + '</b><small>Auto hub in ' + esc(l.name) + '</small></span></span>'; }).join('') + '</div>' : '') +
      '<div class="chip-scroll">' + '<a class="chip' + (!q.area ? ' on' : '') + '" href="#/loc/' + s.id + '/' + l.id + (type ? '?type=' + type : '') + '">All areas</a>' + l.areas.map(function (a) { return '<a class="chip' + (q.area === a ? ' on' : '') + '" href="#/loc/' + s.id + '/' + l.id + '?' + MM.buildQuery({ type: type, area: a }) + '">' + esc(a) + '</a>'; }).join('') + '</div>' +
      '<div class="type-tabs">' + [['', t('all')], ['car', t('cars')], ['part', t('parts')], ['accessory', t('accessories')]].map(function (x) {
        return '<a class="tab' + (type === x[0] ? ' on' : '') + '" href="#/loc/' + s.id + '/' + l.id + '?' + MM.buildQuery({ type: x[0], area: q.area || '' }) + '">' + x[1] + '</a>';
      }).join('') + '</div>' +
      (list.length ? '<div class="grid">' + list.map(function (x) { return ui.card(x); }).join('') + '</div>' : ui.empty('search', 'No listings here yet', 'Be the first to sell in ' + (q.area || l.name) + '.', '<a class="btn" href="#/sell">' + t('post_ad') + '</a>')) +
      '<div class="center"><a class="btn ghost" href="#/search?' + MM.buildQuery(params) + '">Filter these results</a></div>' +
      (sellers.length ? '<section class="sec"><h2>Dealers &amp; parts shops in ' + esc(l.name) + '</h2><div class="seller-cards">' + sellers.map(function (x) {
        return '<a class="seller-card" href="#/s/' + x.id + '">' + ui.avatar(x, 44) + '<span><b>' + esc(x.shopName || x.name) + '</b><small>' + esc(x.area) + (x.hub ? ' · ' + esc(x.hub) : '') + '</small><span class="badges">' + ui.sellerBadges(x, true) + ui.stars(x.rating) + '</span></span>' + ui.trustRing(MM.store.trustScore(x)) + '</a>';
      }).join('') + '</div></section>' : '') +
      '<section class="sec"><h2>Nearby LGAs</h2><div class="lga-chips">' + nearby.map(function (n) { return '<a class="lga-chip" href="#/loc/' + n.x.state + '/' + n.x.id + '"><b>' + esc(n.x.name) + '</b><small>' + ui.km(n.d) + ' · ' + MM.LOC.state(n.x.state).name + '</small></a>'; }).join('') + '</div></section></div>';
    document.title = 'Cars & auto parts in ' + l.name + ', ' + s.name + ' — MotoMart';
  });

  /* ---------------- LIVE DEMO FEED ----------------
   * Every ~75s while open, a simulated seller posts a new listing. If you have saved searches,
   * most new listings are generated to match one, so you can see alerts working. */
  MM.checkAlerts = function (l) {
    var st = MM.store.state;
    st.savedSearches.forEach(function (ss) {
      var hit = MM.searchListings(Object.assign({}, ss.params)).some(function (x) { return x.id === l.id; });
      if (hit) {
        ss.newCount = (ss.newCount || 0) + 1;
        MM.store.notify('New match for "' + ss.name + '": ' + l.title + ' — ' + ui.naira(l.price), '#/l/' + l.id, 'alert');
        if (ss.push && 'Notification' in window && Notification.permission === 'granted' && document.hidden) {
          try { new Notification('MotoMart: new match', { body: l.title + ' — ' + ui.naira(l.price), icon: 'assets/icons/icon-192.png' }); } catch (e) { }
        }
        ui.toast('New match for your saved search: ' + l.title);
      }
    });
  };

  function simulateListing() {
    var st = MM.store.state;
    var lgas = MM.LOC.allLgas();
    var target = st.savedSearches.length && Math.random() < 0.7 ? st.savedSearches[Math.floor(Math.random() * st.savedSearches.length)].params : {};
    var lga = target.lga ? MM.LOC.lga(target.state, target.lga) : target.state ? MM.LOC.state(target.state).lgas[Math.floor(Math.random() * MM.LOC.state(target.state).lgas.length)] : lgas[Math.floor(Math.random() * lgas.length)];
    var pool = Object.keys(st.sellers).map(function (k) { return st.sellers[k]; }).filter(function (s) { return s.id !== 'ME' && s.status !== 'suspended'; });
    var seller = pool.filter(function (s) { return s.state === lga.state && s.lga === lga.id; })[0] || pool[Math.floor(Math.random() * pool.length)];
    var type = target.type || (Math.random() < 0.5 ? 'car' : Math.random() < 0.6 ? 'part' : 'accessory');
    // Clone a template listing of the right type and tweak it.
    var templates = st.listings.filter(function (l) {
      return l.type === type && (!target.make || l.make === target.make || (Array.isArray(l.compat) && l.compat.some(function (c) { return c.make === target.make; }))) &&
        (!target.model || l.model === target.model || (Array.isArray(l.compat) && l.compat.some(function (c) { return c.model === target.model; }))) &&
        (!target.cat || l.category === target.cat) && (!target.cond || l.condition === target.cond) &&
        (!target.body || l.body === target.body);
    });
    if (!templates.length) templates = st.listings.filter(function (l) { return l.type === type; });
    var base = templates[Math.floor(Math.random() * templates.length)];
    var l = JSON.parse(JSON.stringify(base));
    l.id = 'L' + (9000 + Math.floor(Math.random() * 90000));
    l.sellerId = seller.id; l.state = lga.state; l.lga = lga.id;
    l.area = target.area || lga.areas[Math.floor(Math.random() * lga.areas.length)];
    l.createdAt = Date.now(); l.views = 1; l.saves = 0; l.chatsCount = 0; l.boost = null; l.status = 'active';
    l.price = Math.round(l.price * (0.9 + Math.random() * 0.15) / 500) * 500;
    if (target.max && l.price > +target.max) l.price = Math.round(+target.max * 0.95 / 500) * 500;
    if (target.min && l.price < +target.min) l.price = Math.round(+target.min * 1.05 / 500) * 500;
    if (target.ymin && l.year < +target.ymin) l.year = +target.ymin;
    if (target.ymax && l.year > +target.ymax) l.year = +target.ymax;
    if (l.type === 'car') l.title = l.title.replace(/^\d{4}/, l.year);
    if (target.safepay) l.safePay = true;
    if (target.delivery) l.delivery.dispatch = true;
    st.listings.push(l);
    MM.checkAlerts(l);
    MM.store.save();
    renderShell();
  }

  /* Pending (user-posted) listings get auto-approved by "moderation" after ~20s unless admin acts first. */
  function moderationTick() {
    var st = MM.store.state, changed = false;
    st.listings.forEach(function (l) {
      if (l.status === 'pending' && l.sellerId === 'ME' && Date.now() - l.createdAt > 20000) {
        l.status = 'active'; changed = true;
        MM.store.notify('Your ad "' + l.title + '" is now live.', '#/l/' + l.id, 'approved');
        ui.toast('Your ad is live: ' + l.title);
        MM.checkAlerts(l);
      }
    });
    if (changed) { MM.store.save(); if (/dashboard|\/l\//.test(location.hash)) render(); else renderShell(); }
  }

  /* ---------------- boot ---------------- */
  function boot() {
    MM.store.load();
    window.addEventListener('hashchange', render);
    window.addEventListener('storage', function (e) {
      if (e.key === MM.store.KEY) { MM.store.load(); render(); }
    });
    var hs = document.getElementById('head-search');
    if (hs) hs.onsubmit = function (e) { e.preventDefault(); MM.go('#/search?' + MM.buildQuery({ q: this.q.value.trim() })); };
    render();
    setInterval(simulateListing, 75000);
    setInterval(moderationTick, 5000);
    setInterval(function () { if (MM.tickOrders) MM.tickOrders(); }, 7000);

    // PWA install prompt
    var deferred = null;
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault(); deferred = e;
      var b = document.getElementById('install-btn'); if (b) b.hidden = false;
    });
    var ib = document.getElementById('install-btn');
    if (ib) ib.onclick = function () { if (deferred) { deferred.prompt(); deferred = null; ib.hidden = true; } };
    if ('serviceWorker' in navigator && location.protocol !== 'file:') {
      navigator.serviceWorker.register('sw.js').catch(function () { });
    }
    window.addEventListener('online', function () { document.body.classList.remove('offline'); ui.toast('Back online'); });
    window.addEventListener('offline', function () { document.body.classList.add('offline'); ui.toast('You are offline — showing saved data', 'error'); });
  }
  MM.boot = boot;
})();
