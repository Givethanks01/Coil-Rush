/* MotoMart — Account, My Garage, favourites & saved searches, notifications, seller profiles, verification. */
(function () {
  var ui = MM.ui, icon = ui.icon, esc = ui.esc, t = MM.t;
  var S = function () { return MM.store.state; };

  /* ---------------- ACCOUNT ---------------- */
  MM.route('/account', function (view) {
    var st = S(), u = st.user, me = st.sellers.ME;
    var trust = MM.store.trustScore(me);
    var unread = st.notifications.filter(function (n) { return !n.read; }).length;
    var pendingOrders = st.orders.filter(function (o) { return (o.buyerId === 'ME' || o.sellerId === 'ME') && o.status !== 'released'; }).length;
    view.innerHTML = '<div class="page narrow">' +
      '<div class="acct-h">' + ui.avatar(me, 64) + '<div><h1>' + esc(u.name) + '</h1><p class="muted">' + icon('pin', 'sm') + esc(MM.LOC.label(u.state, u.lga, u.area)) + '</p><div class="badges">' + ui.sellerBadges(me) + '</div></div><div class="sb-trust">' + ui.trustRing(trust) + '<small>' + t('trust_score') + '</small></div></div>' +
      '<section class="box verify"><h3>' + icon('shield') + 'Verification</h3><p class="muted sm">More verification means a higher trust score, more chats and Safe Pay eligibility.</p>' +
      vrow('phone', 'Phone number', u.verified.phone ? u.phone : 'Required to post ads', u.verified.phone, 'vp') +
      vrow('badge', 'National ID (NIN)', u.verified.nin ? 'Verified · blue badge' : '+20 trust · blue Verified badge', u.verified.nin, 'vn') +
      vrow('shield', 'Business (CAC) — dealers', u.verified.cac ? 'Verified dealer · gold badge' : (st.verifyReqs.some(function (r) { return r.sellerId === 'ME' && r.status === 'pending'; }) ? 'Submitted · awaiting admin review' : 'Optional · gold CAC badge'), u.verified.cac, 'vc') +
      '</section>' +
      '<nav class="menu">' +
      mrow('#/dashboard', 'chart', t('dashboard'), 'Ads, offers, payouts') +
      mrow('#/orders', 'lock', t('orders'), pendingOrders ? pendingOrders + ' in progress' : 'Safe Pay purchases & sales') +
      mrow('#/garage', 'garage', t('my_garage'), st.garage.length ? st.garage.length + ' car(s)' : 'Add your car for fit checks') +
      mrow('#/saved', 'heart', t('favourites') + ' & ' + t('saved_searches'), st.favorites.length + ' saved · ' + st.savedSearches.length + ' alerts') +
      mrow('#/notifications', 'bell', t('notifications'), unread ? unread + ' unread' : 'All caught up') +
      mrow('#/vin', 'doc', 'VIN check', 'Decode any VIN, buy history reports') +
      mrow('#/loc', 'globe', 'Browse by location', 'All 73 LGAs in Lagos, Ogun & Oyo') +
      mrow('#/help/safety', 'shield', 'Safety tips', 'How to buy and sell safely') +
      '</nav>' +
      '<section class="box"><h3>' + icon('globe') + t('language') + '</h3><div class="seg" id="lang"><button class="' + (u.lang === 'en' ? 'on' : '') + '" data-l="en">English</button><button class="' + (u.lang === 'pcm' ? 'on' : '') + '" data-l="pcm">Pidgin</button></div></section>' +
      '<section class="box"><h3>' + icon('user') + 'Profile</h3><label class="fld"><span>Display name</span><input id="nm" value="' + esc(u.name) + '"></label><button class="btn ghost" id="loc">' + icon('pin') + 'Change location</button></section>' +
      '<section class="box"><h3>Demo controls</h3><p class="muted sm">This is a demo. All data lives in your browser. New simulated listings appear about every 75 seconds.</p><button class="btn ghost" id="reset">' + icon('trash') + 'Reset demo data</button></section>' +
      '</div>';
    view.querySelectorAll('#lang button').forEach(function (b) { b.onclick = function () { u.lang = b.getAttribute('data-l'); MM.store.save(); MM.render(); ui.toast(u.lang === 'pcm' ? 'Na Pidgin we dey now!' : 'Language set to English'); }; });
    view.querySelector('#nm').onchange = function () { u.name = this.value || 'Demo User'; me.name = u.name; MM.store.save(); ui.toast('Name updated'); };
    view.querySelector('#loc').onclick = function () { MM.pickLocation(); };
    view.querySelector('#reset').onclick = function () { ui.ask('Reset all demo data? Your ads, chats, orders and garage will be cleared.', 'Reset demo', function () { MM.store.reset(); ui.toast('Demo data reset'); MM.go('#/'); }); };
    var vp = view.querySelector('#vp'); if (vp) vp.onclick = function () { MM.verifyPhone(MM.render); };
    var vn = view.querySelector('#vn'); if (vn) vn.onclick = verifyNin;
    var vc = view.querySelector('#vc'); if (vc) vc.onclick = verifyCac;
  });
  function vrow(ic, label, sub, ok, id) {
    return '<div class="vrow' + (ok ? ' ok' : '') + '">' + icon(ic) + '<span><b>' + esc(label) + '</b><small>' + esc(sub) + '</small></span>' + (ok ? '<span class="vb-ok">' + icon('check') + t('verified') + '</span>' : '<button class="btn sm" id="' + id + '">' + t('verify') + '</button>') + '</div>';
  }
  function mrow(href, ic, label, sub) { return '<a class="mrow" href="' + href + '">' + icon(ic) + '<span><b>' + esc(label) + '</b><small>' + esc(sub) + '</small></span>' + icon('chev') + '</a>'; }

  function verifyNin() {
    var u = S().user;
    ui.modal({
      title: 'Verify your NIN',
      body: '<p class="muted">We match your name and photo with the National Identity database (NIMC). Your NIN is never shown to buyers.</p><label class="fld"><span>11-digit NIN</span><input id="nin" class="mono" inputmode="numeric" maxlength="11" placeholder="12345678901"></label><label class="fld"><span>Date of birth</span><input id="dob" type="date"></label><p class="muted sm">Demo: any 11 digits work.</p>',
      foot: '<button class="btn" id="nin-go">Verify</button>',
      onOpen: function (w) {
        w.querySelector('#nin-go').onclick = function () {
          if (!/^\d{11}$/.test(w.querySelector('#nin').value)) { ui.toast('NIN must be 11 digits', 'error'); return; }
          var b = this; b.disabled = true; b.innerHTML = '<span class="spin"></span> Checking with NIMC…';
          setTimeout(function () { u.verified.nin = true; if (!u.verified.phone) u.verified.phone = true; S().sellers.ME.verified = u.verified; MM.store.save(); ui.close(); ui.toast('NIN verified. You now have the blue badge.'); MM.render(); }, 1500);
        };
      }
    });
  }
  function verifyCac() {
    ui.modal({
      title: 'Verify your business (CAC)',
      body: '<p class="muted">For car dealers and parts shops. Our team checks your CAC certificate within 24 hours (approve it in the Admin panel for this demo).</p><label class="fld"><span>Business name</span><input id="bn" placeholder="e.g. Royal Autos Ltd"></label><label class="fld"><span>RC / BN number</span><input id="rc" class="mono" placeholder="RC-1234567"></label><label class="fld"><span>Upload certificate</span><input type="file" accept="image/*,application/pdf"></label>',
      foot: '<button class="btn" id="cac-go">Submit for review</button>',
      onOpen: function (w) {
        w.querySelector('#cac-go').onclick = function () {
          var st = S(); var bn = w.querySelector('#bn').value.trim(), rc = w.querySelector('#rc').value.trim();
          if (!bn || !rc) { ui.toast('Enter business name and RC number', 'error'); return; }
          st.sellers.ME.shopName = bn; st.sellers.ME.type = 'dealer';
          st.verifyReqs.unshift({ id: MM.store.uid('V'), sellerId: 'ME', kind: 'cac', doc: rc, ts: Date.now(), status: 'pending' });
          MM.store.save(); ui.close(); ui.toast('Submitted. We\'ll notify you after review.'); MM.render();
        };
      }
    });
  }

  /* ---------------- MY GARAGE ---------------- */
  MM.route('/garage', function (view) {
    var st = S();
    var car = MM.store.activeCar();
    view.innerHTML = '<div class="page narrow"><h1 class="page-h">' + icon('garage') + t('my_garage') + '</h1><p class="muted">Save your cars. Every spare part on MotoMart will show <b class="ok-t">✓ Fits</b> or <b class="bad-t">✕ Not for your car</b>.</p>' +
      (st.garage.length ? '<div class="garage-list">' + st.garage.map(function (c) {
        var md = MM.CAT.model(c.make, c.model) || {};
        var n = st.listings.filter(function (l) { return l.status === 'active' && MM.store.fits(l, c) === 'yes'; }).length;
        return '<div class="g-car' + (c.id === st.activeCar ? ' on' : '') + '">' + ui.img(MM.CAT.photo(md.ph || 'sedanDark', 0, 400), '', 'g-img', 'car') +
          '<div class="g-info"><b>' + esc(c.year + ' ' + c.make + ' ' + c.model) + '</b><small>' + esc(c.engine || '') + (md.tyre ? ' · Tyres ' + md.tyre : '') + (c.nick ? ' · “' + esc(c.nick) + '”' : '') + '</small>' +
          '<span class="g-n">' + n + ' exact-fit parts available</span></div>' +
          '<div class="g-act">' + (c.id === st.activeCar ? '<span class="tag ok">' + icon('check') + 'Active</span>' : '<button class="btn sm ghost" data-act="' + c.id + '">Set active</button>') +
          '<a class="btn sm" href="#/search?type=part&fits=1" data-shop="' + c.id + '">Shop parts</a><a class="btn sm ghost" href="#/search?' + MM.buildQuery({ type: 'accessory', cat: 'tyres', q: md.tyre || '' }) + '">Tyres</a>' +
          '<button class="icon-btn" data-rmcar="' + c.id + '" aria-label="Remove">' + icon('trash') + '</button></div></div>';
      }).join('') + '</div>' : '') +
      '<section class="box"><h3>' + icon('plus') + 'Add a car</h3>' +
      '<div class="af-row"><input id="g-vin" class="mono up" placeholder="Paste VIN to auto-fill (optional)"><button class="btn ghost" id="g-dec" type="button">Decode</button></div>' +
      '<div class="form-grid">' +
      '<label class="fld"><span>Make</span><select id="g-make"><option value="">Select</option>' + MM.CAT.makes.map(function (m) { return '<option>' + esc(m.make) + '</option>'; }).join('') + '</select></label>' +
      '<label class="fld"><span>Model</span><select id="g-model" disabled><option>Select make first</option></select></label>' +
      '<label class="fld"><span>Year</span><select id="g-year" disabled><option>—</option></select></label>' +
      '<label class="fld"><span>Engine</span><select id="g-eng" disabled><option>—</option></select></label>' +
      '<label class="fld full"><span>Nickname (optional)</span><input id="g-nick" placeholder="e.g. Mummy\'s car"></label></div>' +
      '<button class="btn block" id="g-add">' + icon('garage') + 'Save to My Garage</button></section></div>';
    var mk = view.querySelector('#g-make'), mo = view.querySelector('#g-model'), yr = view.querySelector('#g-year'), en = view.querySelector('#g-eng');
    function fillModels(sel) {
      var m = MM.CAT.makes.filter(function (x) { return x.make === mk.value; })[0];
      mo.disabled = !m; mo.innerHTML = m ? m.models.map(function (x) { return '<option' + (x.m === sel ? ' selected' : '') + '>' + esc(x.m) + '</option>'; }).join('') : '';
      fillYears();
    }
    function fillYears(ysel, esel) {
      var md = MM.CAT.model(mk.value, mo.value);
      yr.disabled = en.disabled = !md;
      if (!md) return;
      var ys = []; for (var y = md.y[1]; y >= md.y[0]; y--) ys.push(y);
      yr.innerHTML = ys.map(function (y) { return '<option' + (y === ysel ? ' selected' : '') + '>' + y + '</option>'; }).join('');
      en.innerHTML = md.eng.map(function (e) { return '<option' + (e === esel ? ' selected' : '') + '>' + esc(e) + '</option>'; }).join('');
    }
    mk.onchange = function () { fillModels(); };
    mo.onchange = function () { fillYears(); };
    view.querySelector('#g-dec').onclick = function () {
      var r = MM.CAT.decodeVin(view.querySelector('#g-vin').value);
      if (!r.ok) { ui.toast(r.error, 'error'); return; }
      if (r.make) { mk.value = r.make; fillModels(r.model); }
      if (r.model) fillYears(r.year, r.engine);
      ui.toast(r.full ? 'Found: ' + r.year + ' ' + r.make + ' ' + r.model : (r.note || 'Partially decoded'));
    };
    view.querySelector('#g-add').onclick = function () {
      if (!mk.value || mo.disabled) { ui.toast('Choose make and model', 'error'); return; }
      var c = { id: MM.store.uid('G'), make: mk.value, model: mo.value, year: +yr.value, engine: en.value, nick: view.querySelector('#g-nick').value };
      st.garage.push(c); st.activeCar = c.id; MM.store.save();
      ui.toast('Saved. Parts now show if they fit your ' + c.model);
      MM.render();
    };
    view.querySelectorAll('[data-act]').forEach(function (b) { b.onclick = function () { st.activeCar = b.getAttribute('data-act'); MM.store.save(); MM.render(); }; });
    view.querySelectorAll('[data-shop]').forEach(function (b) { b.onclick = function () { st.activeCar = b.getAttribute('data-shop'); MM.store.save(); }; });
    view.querySelectorAll('[data-rmcar]').forEach(function (b) {
      b.onclick = function () { var id = b.getAttribute('data-rmcar'); st.garage = st.garage.filter(function (c) { return c.id !== id; }); if (st.activeCar === id) st.activeCar = st.garage[0] ? st.garage[0].id : null; MM.store.save(); MM.render(); };
    });
  });

  /* ---------------- SAVED ---------------- */
  MM.route('/saved', function (view, _, q) {
    var st = S(), tab = q.tab || 'items';
    var favs = st.favorites.map(MM.store.listing).filter(Boolean);
    view.innerHTML = '<div class="page"><h1 class="page-h">' + t('favourites') + '</h1>' +
      '<div class="type-tabs"><a class="tab' + (tab === 'items' ? ' on' : '') + '" href="#/saved">' + icon('heart', 'sm') + 'Saved ads (' + favs.length + ')</a><a class="tab' + (tab === 'searches' ? ' on' : '') + '" href="#/saved?tab=searches">' + icon('bell', 'sm') + t('saved_searches') + ' (' + st.savedSearches.length + ')</a></div>' +
      (tab === 'items'
        ? (favs.length ? '<div class="grid">' + favs.map(function (l) { return ui.card(l); }).join('') + '</div>' : ui.empty('heart', 'Nothing saved yet', 'Tap ♥ on any ad to save it here. We\'ll alert you if the price drops.', '<a class="btn" href="#/search">Browse</a>'))
        : (st.savedSearches.length ? '<div class="ss-list">' + st.savedSearches.map(function (s) {
          var n = MM.searchListings(s.params).length;
          return '<div class="ss-row"><span class="ss-ic">' + icon('bell') + '</span><a class="ss-main" href="#/search?' + MM.buildQuery(s.params) + '" data-open="' + s.id + '"><b>' + esc(s.name) + '</b><small>' + esc(MM.describeSearch(s.params)) + '</small><small>' + n + ' matches now' + (s.newCount ? ' · <b class="gold-t">' + s.newCount + ' new</b>' : '') + ' · ' + [s.push ? 'Push' : '', s.sms ? 'SMS' : '', 'In-app'].filter(Boolean).join(', ') + '</small></a>' +
            '<button class="icon-btn" data-rmss="' + s.id + '" aria-label="Delete">' + icon('trash') + '</button></div>';
        }).join('') + '</div><p class="muted sm center">' + icon('clock', 'sm') + ' Demo: new listings are simulated every ~75 seconds, and most will match one of your saved searches.</p>'
          : ui.empty('bell', 'No saved searches', 'Search for what you want, then tap "Save search & get alerts". Example: Lexus RX 350 under ₦35m in Lekki.', '<a class="btn" href="#/search?' + MM.buildQuery({ type: 'car', make: 'Lexus', model: 'RX 350', max: 35000000, state: 'lagos' }) + '">Try an example</a>'))) + '</div>';
    view.querySelectorAll('[data-rmss]').forEach(function (b) { b.onclick = function () { st.savedSearches = st.savedSearches.filter(function (s) { return s.id !== b.getAttribute('data-rmss'); }); MM.store.save(); MM.render(); }; });
    view.querySelectorAll('[data-open]').forEach(function (a) { a.addEventListener('click', function () { var s = st.savedSearches.filter(function (x) { return x.id === a.getAttribute('data-open'); })[0]; if (s) { s.newCount = 0; s.lastSeen = Date.now(); MM.store.save(); } }); });
  });

  /* ---------------- NOTIFICATIONS ---------------- */
  MM.route('/notifications', function (view) {
    var st = S();
    var icons = { alert: 'bell', offer: 'tag', order: 'lock', payout: 'cash', approved: 'check', rejected: 'x', inspection: 'wrench', welcome: 'star', info: 'info', verify: 'badge' };
    view.innerHTML = '<div class="page narrow"><div class="dash-h"><h1 class="page-h">' + t('notifications') + '</h1>' + (st.notifications.some(function (n) { return !n.read; }) ? '<button class="btn sm ghost" id="mark">Mark all read</button>' : '') + '</div>' +
      (st.notifications.length ? '<div class="notif-list">' + st.notifications.map(function (n) {
        return '<a class="notif' + (n.read ? '' : ' unread') + '" href="' + (n.link || '#/notifications') + '" data-n="' + n.id + '"><span class="n-ic ' + n.kind + '">' + icon(icons[n.kind] || 'info') + '</span><span><span class="n-t">' + esc(n.text) + '</span><small>' + ui.ago(n.ts) + '</small></span></a>';
      }).join('') + '</div>' : ui.empty('bell', 'No notifications', 'Alerts for saved searches, offers and orders show up here.')) + '</div>';
    var m = view.querySelector('#mark'); if (m) m.onclick = function () { st.notifications.forEach(function (n) { n.read = true; }); MM.store.save(); MM.render(); };
    view.querySelectorAll('[data-n]').forEach(function (a) { a.addEventListener('click', function () { var n = st.notifications.filter(function (x) { return x.id === a.getAttribute('data-n'); })[0]; if (n) { n.read = true; MM.store.save(); } }); });
  });

  /* ---------------- SELLER PROFILE ---------------- */
  MM.route('/s/:id', function (view, p, q) {
    var st = S(), s = MM.store.seller(p.id);
    var list = st.listings.filter(function (l) { return l.sellerId === s.id && l.status === 'active'; }).sort(function (a, b) { return b.createdAt - a.createdAt; });
    var type = q.type || '';
    var shown = type ? list.filter(function (l) { return l.type === type; }) : list;
    var reviews = st.reviews.filter(function (r) { return r.sellerId === s.id; });
    var lga = MM.LOC.lga(s.state, s.lga);
    var dist = [5, 4, 3, 2, 1].map(function (r) { return reviews.filter(function (x) { return x.rating === r; }).length; });
    var since = new Date(s.joined).toLocaleDateString('en-NG', { month: 'short', year: 'numeric' });
    view.innerHTML = '<div class="page">' +
      '<div class="seller-hero">' + ui.avatar(s, 76) + '<div class="sh-main"><h1>' + esc(s.shopName || s.name) + '</h1>' + (s.shopName ? '<p class="muted">Managed by ' + esc(s.name) + '</p>' : '') +
      '<div class="badges">' + ui.sellerBadges(s) + (s.type === 'dealer' ? '<span class="vbadge dim">' + icon('car') + 'Car dealer</span>' : s.type === 'parts_shop' ? '<span class="vbadge dim">' + icon('engine') + 'Parts shop</span>' : '') + '</div>' +
      '<p class="sh-loc">' + icon('pin', 'sm') + '<a href="#/loc/' + s.state + '/' + s.lga + '">' + esc((s.area ? s.area + ', ' : '') + (lga ? lga.name : '') + ', ' + MM.LOC.state(s.state).name) + '</a>' + (s.hub ? ' · ' + icon('star', 'sm') + esc(s.hub) : '') + '</p></div>' +
      '<div class="sh-trust">' + ui.trustRing(MM.store.trustScore(s)) + '<small>' + t('trust_score') + '</small></div></div>' +
      (s.status === 'suspended' ? '<div class="notice warn">' + icon('flag') + 'This seller is suspended after scam reports. Do not transact.</div>' : '') +
      '<div class="kpis">' + kpi(ui.stars(s.rating), (s.rating || '—') + ' (' + s.reviewsCount + ')') + kpi(icon('check'), s.deals + ' deals') + kpi(icon('clock'), 'Replies ~' + s.responseMins + 'm') + kpi(icon('user'), 'Since ' + since) + '</div>' +
      '<div class="type-tabs">' + [['', 'All (' + list.length + ')'], ['car', t('cars')], ['part', t('parts')], ['accessory', t('accessories')]].map(function (x) { return '<a class="tab' + (type === x[0] ? ' on' : '') + '" href="#/s/' + s.id + (x[0] ? '?type=' + x[0] : '') + '">' + x[1] + '</a>'; }).join('') + '</div>' +
      (shown.length ? '<div class="grid">' + shown.map(function (l) { return ui.card(l); }).join('') + '</div>' : ui.empty('tag', 'No active ads', '')) +
      '<section class="sec"><h2>' + t('reviews') + '</h2>' + (reviews.length ? '<div class="rev-wrap"><div class="rev-sum"><b>' + s.rating + '</b>' + ui.stars(s.rating) + '<small>' + s.reviewsCount + ' reviews · only from completed Safe Pay deals</small>' +
        '<div class="rev-bars">' + dist.map(function (n, i) { return '<div><small>' + (5 - i) + '★</small><i><b style="width:' + (reviews.length ? n / reviews.length * 100 : 0) + '%"></b></i></div>'; }).join('') + '</div></div>' +
        '<div class="rev-list">' + reviews.map(function (r) { return '<div class="rev"><div>' + ui.stars(r.rating) + ' <b>' + esc(r.author) + '</b> ' + (r.verifiedDeal ? '<span class="vbadge dim">' + icon('lock') + 'Safe Pay buyer</span>' : '') + '</div><p>' + esc(r.text) + '</p><small>' + ui.ago(r.ts) + '</small></div>'; }).join('') + '</div></div>'
        : '<p class="muted">No reviews yet. Reviews unlock after a completed Safe Pay deal.</p>') + '</section></div>';
  });
  function kpi(ic, label) { return '<div class="kpi">' + ic + '<small>' + label + '</small></div>'; }
})();
