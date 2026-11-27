/* MotoMart Admin — trust & operations console. Shares localStorage state with the marketplace. */
(function () {
  var ui = MM.ui, icon = ui.icon, esc = ui.esc;
  var S = function () { return MM.store.state; };
  var KEY = 'motomart_admin_session';

  var NAV = [
    ['overview', 'chart', 'Overview'],
    ['listings', 'tag', 'Listings & moderation'],
    ['reports', 'flag', 'Scam reports'],
    ['verify', 'badge', 'Dealer verification'],
    ['orders', 'lock', 'Safe Pay & disputes'],
    ['revenue', 'cash', 'Revenue'],
    ['lgas', 'globe', 'States & LGAs'],
    ['sellers', 'user', 'Sellers']
  ];

  function signedIn() { try { return sessionStorage.getItem(KEY) === '1'; } catch (e) { return !!window.__adm; } }

  function boot() {
    MM.store.load();
    var login = document.getElementById('login'), shell = document.getElementById('shell');
    if (!signedIn()) {
      login.hidden = false;
      document.getElementById('login-form').onsubmit = function (e) {
        e.preventDefault();
        if (document.getElementById('pin').value !== '2026') { ui.toast('Wrong PIN. Demo PIN is 2026.', 'error'); return; }
        try { sessionStorage.setItem(KEY, '1'); } catch (err) { window.__adm = true; }
        login.hidden = true; start();
      };
      return;
    }
    start();
    function start() {
      shell.hidden = false;
      window.addEventListener('hashchange', render);
      window.addEventListener('storage', function (e) { if (e.key === MM.store.KEY) { MM.store.load(); render(); } });
      document.getElementById('menu').onclick = function () { document.getElementById('side').classList.toggle('open'); };
      document.getElementById('logout').onclick = function () { try { sessionStorage.removeItem(KEY); } catch (e) { } location.reload(); };
      setInterval(function () { MM.store.load(); renderNav(); }, 10000);
      render();
    }
  }

  function counts() {
    var st = S();
    return {
      listings: st.listings.filter(function (l) { return l.status === 'pending'; }).length,
      reports: st.reports.filter(function (r) { return r.status === 'open'; }).length,
      verify: st.verifyReqs.filter(function (r) { return r.status === 'pending'; }).length,
      orders: st.orders.filter(function (o) { return o.status === 'disputed'; }).length
    };
  }

  function renderNav() {
    var c = counts(), cur = (location.hash.slice(2) || 'overview').split('?')[0];
    document.getElementById('a-nav').innerHTML = NAV.map(function (n) {
      return '<a href="#/' + n[0] + '" class="' + (cur === n[0] ? 'on' : '') + '">' + icon(n[1]) + n[2] + (c[n[0]] ? '<span class="n">' + c[n[0]] + '</span>' : '') + '</a>';
    }).join('');
  }

  function render() {
    MM.store.load();
    var raw = location.hash.slice(2) || 'overview';
    var page = raw.split('?')[0];
    var q = {};
    (raw.split('?')[1] || '').split('&').forEach(function (p) { if (p) { var kv = p.split('='); q[kv[0]] = decodeURIComponent(kv[1] || ''); } });
    var nav = NAV.filter(function (n) { return n[0] === page; })[0] || NAV[0];
    document.getElementById('a-title').textContent = nav[2];
    document.getElementById('side').classList.remove('open');
    renderNav();
    var v = document.getElementById('a-view');
    (PAGES[nav[0]] || PAGES.overview)(v, q);
  }

  function commit(msg) { MM.store.save(); if (msg) ui.toast(msg); render(); }
  function log(action) { var st = S(); st.adminLog.unshift({ ts: Date.now(), action: action }); st.adminLog = st.adminLog.slice(0, 200); }

  /* single-series horizontal bars: one hue, labels in text ink, tooltip on hover */
  function hbars(rows, fmt, unit) {
    var max = Math.max.apply(null, rows.map(function (r) { return r.v; }).concat([1]));
    return '<div class="hbars" role="list">' + rows.map(function (r) {
      var lbl = r.href ? '<a class="lbl" href="' + r.href + '">' + esc(r.k) + '</a>' : '<span class="lbl">' + esc(r.k) + '</span>';
      return '<div class="hbar" role="listitem" title="' + esc(r.k) + ': ' + esc(fmt ? fmt(r.v) : r.v) + (unit ? ' ' + unit : '') + '">' + lbl + '<span class="track"><span class="fill" style="width:' + (r.v / max * 100) + '%"></span></span><span class="val">' + esc(fmt ? fmt(r.v) : r.v) + '</span></div>';
    }).join('') + '</div>';
  }

  function revenue() {
    var st = S();
    var comm = st.orders.filter(function (o) { return o.status === 'released'; }).reduce(function (a, o) { return a + o.commission; }, 0);
    var boosts = st.boosts.reduce(function (a, b) { return a + b.amount; }, 0);
    var insp = st.inspections.reduce(function (a, b) { return a + b.price; }, 0);
    var vin = st.vinReports.reduce(function (a, b) { return a + b.price; }, 0);
    var escrow = st.orders.filter(function (o) { return /paid|dispatched|delivered|disputed/.test(o.status); }).reduce(function (a, o) { return a + o.amount + (o.deliveryFee || 0); }, 0);
    return { comm: comm, boosts: boosts, insp: insp, vin: vin, total: comm + boosts + insp + vin, escrow: escrow };
  }

  function lgaStats() {
    var st = S(), m = {};
    MM.LOC.allLgas().forEach(function (l) { m[l.state + '/' + l.id] = { l: l, total: 0, car: 0, part: 0, accessory: 0, pending: 0, sellers: 0, verified: 0, reports: 0, gmv: 0 }; });
    st.listings.forEach(function (l) { var x = m[l.state + '/' + l.lga]; if (!x) return; if (l.status === 'active') { x.total++; x[l.type]++; } if (l.status === 'pending') x.pending++; });
    Object.keys(st.sellers).forEach(function (k) { var s = st.sellers[k]; var x = m[s.state + '/' + s.lga]; if (!x) return; x.sellers++; if (s.verified && s.verified.nin) x.verified++; });
    st.reports.forEach(function (r) { var l = MM.store.listing(r.listingId); if (l && m[l.state + '/' + l.lga] && r.status === 'open') m[l.state + '/' + l.lga].reports++; });
    st.orders.forEach(function (o) { var l = MM.store.listing(o.listingId); if (l && m[l.state + '/' + l.lga]) m[l.state + '/' + l.lga].gmv += o.amount; });
    return m;
  }

  var PAGES = {};

  /* ---------- OVERVIEW ---------- */
  PAGES.overview = function (v) {
    var st = S(), c = counts(), r = revenue();
    var active = st.listings.filter(function (l) { return l.status === 'active'; });
    var sellers = Object.keys(st.sellers).map(function (k) { return st.sellers[k]; });
    var verifiedPct = Math.round(sellers.filter(function (s) { return s.verified && s.verified.nin; }).length / sellers.length * 100);
    var ls = lgaStats();
    var top = Object.keys(ls).map(function (k) { return ls[k]; }).sort(function (a, b) { return b.total - a.total; }).slice(0, 10);
    var byState = MM.LOC.states.map(function (s) { return { k: s.name, v: active.filter(function (l) { return l.state === s.id; }).length, href: '#/lgas?state=' + s.id }; });
    var byType = [['Cars', 'car'], ['Spare parts', 'part'], ['Accessories', 'accessory']].map(function (x) { return { k: x[0], v: active.filter(function (l) { return l.type === x[1]; }).length, href: '#/listings?type=' + x[1] }; });
    v.innerHTML =
      '<div class="a-kpis">' +
      kpi('Active listings', active.length.toLocaleString(), byType.map(function (x) { return x.v + ' ' + x.k.toLowerCase(); }).join(' · ')) +
      kpi('Awaiting review', c.listings, 'listings in moderation queue', c.listings > 0) +
      kpi('Open scam reports', c.reports, 'target: resolve < 1 hour', c.reports > 0) +
      kpi('Open disputes', c.orders, 'Safe Pay funds frozen', c.orders > 0) +
      kpi('Held in escrow', ui.nairaShort(r.escrow), st.orders.filter(function (o) { return /paid|dispatched|delivered/.test(o.status); }).length + ' orders in progress') +
      kpi('Platform revenue', ui.nairaShort(r.total), 'commission + boosts + services') +
      kpi('Sellers', sellers.length.toLocaleString(), verifiedPct + '% NIN-verified') +
      kpi('Coverage', MM.LOC.count() + ' LGAs', 'Lagos 20 · Ogun 20 · Oyo 33') +
      '</div>' +
      '<div class="a-grid two">' +
      '<section class="panel"><div class="panel-h"><div><h2>Active listings by state</h2><p class="sub">Count of live ads</p></div><a href="#/lgas">All LGAs</a></div>' + hbars(byState, null, 'ads') + '</section>' +
      '<section class="panel"><div class="panel-h"><div><h2>Active listings by category</h2><p class="sub">Count of live ads</p></div><a href="#/listings">Listings</a></div>' + hbars(byType, null, 'ads') + '</section>' +
      '<section class="panel"><div class="panel-h"><div><h2>Top 10 LGAs by live listings</h2><p class="sub">Across Lagos, Ogun &amp; Oyo</p></div><a href="#/lgas">Full table</a></div>' + hbars(top.map(function (x) { return { k: x.l.name + ' (' + MM.LOC.state(x.l.state).name + ')', v: x.total, href: '#/lgas?state=' + x.l.state }; }), null, 'ads') + '</section>' +
      '<section class="panel"><div class="panel-h"><div><h2>Revenue by stream</h2><p class="sub">Naira, all time (demo)</p></div><a href="#/revenue">Details</a></div>' + hbars([{ k: 'Safe Pay commission', v: r.comm }, { k: 'Boosts', v: r.boosts }, { k: 'Inspections', v: r.insp }, { k: 'VIN reports', v: r.vin }], ui.naira) + '</section>' +
      '</div>' +
      '<section class="panel" style="margin-top:14px"><h2>Recent admin activity</h2><p class="sub">Your moderation actions in this session</p>' + (st.adminLog.length ? '<div class="tbl-wrap"><table><tbody>' + st.adminLog.slice(0, 8).map(function (a) { return '<tr><td>' + esc(a.action) + '</td><td class="num"><small>' + ui.ago(a.ts) + '</small></td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="empty-s">No actions yet.</p>') + '</section>';
  };
  function kpi(l, v, sub, alert) { return '<div class="a-kpi' + (alert ? ' alert' : '') + '"><small>' + esc(l) + '</small><b>' + v + '</b><span>' + esc(sub || '') + '</span></div>'; }

  /* ---------- LISTINGS ---------- */
  PAGES.listings = function (v, q) {
    var st = S();
    var status = q.status != null ? q.status : (counts().listings ? 'pending' : '');
    var rows = st.listings.filter(function (l) {
      return (!status || l.status === status) && (!q.type || l.type === q.type) && (!q.state || l.state === q.state) && (!q.lga || l.lga === q.lga) &&
        (!q.q || (l.title + ' ' + l.id).toLowerCase().indexOf(q.q.toLowerCase()) >= 0);
    }).sort(function (a, b) { return (a.status === 'pending' ? -1 : 0) - (b.status === 'pending' ? -1 : 0) || b.createdAt - a.createdAt; });
    var shown = rows.slice(0, 150);
    function link(o) { var m = Object.assign({ status: status, type: q.type || '', state: q.state || '', lga: q.lga || '', q: q.q || '' }, o); return '#/listings?' + Object.keys(m).map(function (k) { return k + '=' + encodeURIComponent(m[k]); }).join('&'); }
    v.innerHTML = '<div class="toolbar">' +
      '<select id="f-status">' + [['', 'All statuses'], ['pending', 'Pending review'], ['active', 'Active'], ['rejected', 'Rejected'], ['removed', 'Removed'], ['sold', 'Sold']].map(function (o) { return '<option value="' + o[0] + '"' + (status === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>' +
      '<select id="f-type"><option value="">All types</option>' + [['car', 'Cars'], ['part', 'Spare parts'], ['accessory', 'Accessories']].map(function (o) { return '<option value="' + o[0] + '"' + (q.type === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>' +
      '<select id="f-state">' + ui.stateOptions(q.state, true) + '</select>' +
      (q.state ? '<select id="f-lga">' + ui.lgaOptions(q.state, q.lga, true) + '</select>' : '') +
      '<input id="f-q" placeholder="Search title or ID" value="' + esc(q.q || '') + '">' +
      '<span class="count-l">' + rows.length + ' listings' + (rows.length > 150 ? ' (showing 150)' : '') + '</span></div>' +
      (shown.length ? '<div class="tbl-wrap"><table><thead><tr><th></th><th>Listing</th><th>Seller</th><th>Location</th><th class="num">Price</th><th>Status</th><th>Actions</th></tr></thead><tbody>' + shown.map(function (l) {
        var s = MM.store.seller(l.sellerId), lg = MM.LOC.lga(l.state, l.lga);
        return '<tr><td>' + ui.img(l.photos[0], '', 'thumb', l.type) + '</td><td><a class="t-title" href="../index.html#/l/' + l.id + '" target="_blank" rel="noopener">' + esc(l.title) + '</a><small>' + l.id + ' · ' + l.type + ' · ' + ui.ago(l.createdAt) + '</small></td>' +
          '<td>' + esc(s.shopName || s.name) + '<br><small>Trust ' + MM.store.trustScore(s) + (s.verified && s.verified.nin ? ' · NIN ✓' : '') + '</small></td>' +
          '<td>' + esc(lg ? lg.name : '') + '<br><small>' + esc(MM.LOC.state(l.state).name) + '</small></td><td class="num">' + ui.naira(l.price) + '</td>' +
          '<td><span class="tag-st ' + l.status + '">' + l.status + '</span>' + (l.boost && l.boost.until > Date.now() ? ' <span class="tag-st pending">' + l.boost.plan + '</span>' : '') + '</td>' +
          '<td><div class="actions">' + (l.status === 'pending' ? '<button class="btn sm" data-ap="' + l.id + '">Approve</button><button class="btn sm ghost" data-rj="' + l.id + '">Reject</button>' : '') +
          (l.status === 'active' ? '<button class="btn sm ghost" data-rm="' + l.id + '">Remove</button>' : '') +
          (l.status === 'removed' || l.status === 'rejected' ? '<button class="btn sm ghost" data-ap="' + l.id + '">Restore</button>' : '') + '</div></td></tr>';
      }).join('') + '</tbody></table></div>' : '<p class="empty-s">' + (status === 'pending' ? 'Moderation queue is empty. 🎉 Post an ad in the marketplace to see it here.' : 'No listings match.') + '</p>');
    v.querySelector('#f-status').onchange = function () { location.hash = link({ status: this.value }); };
    v.querySelector('#f-type').onchange = function () { location.hash = link({ type: this.value }); };
    v.querySelector('#f-state').onchange = function () { location.hash = link({ state: this.value, lga: '' }); };
    var fl = v.querySelector('#f-lga'); if (fl) fl.onchange = function () { location.hash = link({ lga: this.value }); };
    v.querySelector('#f-q').onchange = function () { location.hash = link({ q: this.value }); };
    v.querySelectorAll('[data-ap]').forEach(function (b) {
      b.onclick = function () {
        var l = MM.store.listing(b.getAttribute('data-ap')); l.status = 'active'; l.rejectReason = '';
        if (l.sellerId === 'ME') MM.store.notify('Your ad "' + l.title + '" was approved and is live.', '#/l/' + l.id, 'approved');
        log('Approved ' + l.id + ' — ' + l.title); commit('Listing approved');
      };
    });
    v.querySelectorAll('[data-rj]').forEach(function (b) {
      b.onclick = function () {
        var l = MM.store.listing(b.getAttribute('data-rj'));
        reasonModal('Reject listing', ['Photos look like stock / stolen images', 'Price unrealistic', 'Missing key details', 'Prohibited item', 'Duplicate ad'], function (reason) {
          l.status = 'rejected'; l.rejectReason = reason;
          if (l.sellerId === 'ME') MM.store.notify('Your ad "' + l.title + '" was not approved: ' + reason, '#/dashboard', 'rejected');
          log('Rejected ' + l.id + ' (' + reason + ')'); commit('Listing rejected');
        });
      };
    });
    v.querySelectorAll('[data-rm]').forEach(function (b) {
      b.onclick = function () { var l = MM.store.listing(b.getAttribute('data-rm')); ui.ask('Remove "' + l.title + '" from the marketplace?', 'Remove', function () { l.status = 'removed'; log('Removed ' + l.id); commit('Listing removed'); }); };
    });
  };

  function reasonModal(title, reasons, cb) {
    ui.modal({
      title: title,
      body: '<div class="radios col">' + reasons.map(function (r, i) { return '<label class="radio"><input type="radio" name="rs" value="' + esc(r) + '"' + (i === 0 ? ' checked' : '') + '><span>' + esc(r) + '</span></label>'; }).join('') + '</div>',
      foot: '<button class="btn danger" id="rs-go">Confirm</button>',
      onOpen: function (w) { w.querySelector('#rs-go').onclick = function () { var r = w.querySelector('input[name=rs]:checked').value; ui.close(); cb(r); }; }
    });
  }

  /* ---------- REPORTS ---------- */
  PAGES.reports = function (v) {
    var st = S();
    var list = st.reports.slice().sort(function (a, b) { return (a.status === 'open' ? -1 : 1) - (b.status === 'open' ? -1 : 1) || b.ts - a.ts; });
    v.innerHTML = list.length ? list.map(function (r) {
      var l = MM.store.listing(r.listingId); if (!l) return '';
      var s = MM.store.seller(l.sellerId);
      var others = st.reports.filter(function (x) { var y = MM.store.listing(x.listingId); return y && y.sellerId === s.id; }).length;
      return '<div class="rep-card' + (r.status === 'open' ? '' : ' closed') + '">' + ui.img(l.photos[0], '', '', l.type) +
        '<div><div class="reason">' + icon('flag', 'sm') + ' ' + esc(r.reason) + ' <span class="tag-st ' + r.status + '">' + r.status + '</span></div>' +
        '<a href="../index.html#/l/' + l.id + '" target="_blank" rel="noopener"><b>' + esc(l.title) + '</b></a> · ' + ui.naira(l.price) +
        '<p class="sm">' + esc(r.details || 'No details given.') + '</p>' +
        '<small class="muted">Reported by ' + esc(r.by) + ' · ' + ui.ago(r.ts) + ' · Seller: ' + esc(s.shopName || s.name) + ' (trust ' + MM.store.trustScore(s) + ', ' + others + ' report' + (others === 1 ? '' : 's') + ' total)' + (s.status === 'suspended' ? ' · <b class="pill-bad">SUSPENDED</b>' : '') + '</small></div>' +
        (r.status === 'open' ? '<div class="actions"><button class="btn sm ghost" data-dis="' + r.id + '">Dismiss</button><button class="btn sm ghost" data-rml="' + r.id + '">Remove listing</button><button class="btn sm danger" data-sus="' + r.id + '">Remove &amp; suspend seller</button></div>' : '<div class="actions"><small class="muted">Resolved: ' + esc(r.resolution || '') + '</small></div>') + '</div>';
    }).join('') : '<p class="empty-s">No reports. Use "Report this ad" in the marketplace to file one.</p>';
    function find(id) { return st.reports.filter(function (x) { return x.id === id; })[0]; }
    v.querySelectorAll('[data-dis]').forEach(function (b) { b.onclick = function () { var r = find(b.getAttribute('data-dis')); r.status = 'dismissed'; r.resolution = 'dismissed, no violation'; log('Dismissed report ' + r.id); commit('Report dismissed'); }; });
    v.querySelectorAll('[data-rml]').forEach(function (b) { b.onclick = function () { var r = find(b.getAttribute('data-rml')); var l = MM.store.listing(r.listingId); l.status = 'removed'; r.status = 'closed'; r.resolution = 'listing removed'; log('Removed ' + l.id + ' after report'); commit('Listing removed'); }; });
    v.querySelectorAll('[data-sus]').forEach(function (b) {
      b.onclick = function () {
        var r = find(b.getAttribute('data-sus')); var l = MM.store.listing(r.listingId); var s = MM.store.seller(l.sellerId);
        ui.ask('Suspend ' + (s.shopName || s.name) + (s.id === 'ME' ? ' (the demo user)' : '') + ' and remove all their ads?', 'Suspend seller', function () {
        s.status = 'suspended'; st.listings.forEach(function (x) { if (x.sellerId === s.id && x.status === 'active') x.status = 'removed'; });
        r.status = 'closed'; r.resolution = 'seller suspended, all ads removed';
        log('Suspended seller ' + (s.shopName || s.name)); commit('Seller suspended and all ads removed');
        });
      };
    });
  };

  /* ---------- VERIFICATION ---------- */
  PAGES.verify = function (v) {
    var st = S();
    var list = st.verifyReqs.slice().sort(function (a, b) { return (a.status === 'pending' ? -1 : 1) - (b.status === 'pending' ? -1 : 1) || b.ts - a.ts; });
    v.innerHTML = '<p class="muted sm">Check the CAC certificate against the CAC public search before approving. Approved dealers get the gold badge and +10 trust.</p>' +
      (list.length ? '<div class="tbl-wrap"><table><thead><tr><th>Business</th><th>Owner</th><th>Location</th><th>RC / BN</th><th>Submitted</th><th>Status</th><th>Actions</th></tr></thead><tbody>' + list.map(function (r) {
        var s = MM.store.seller(r.sellerId), lg = MM.LOC.lga(s.state, s.lga);
        return '<tr><td><b>' + esc(s.shopName || '—') + '</b><br><small>' + esc(s.type) + '</small></td><td>' + esc(s.name) + '<br><small>NIN ' + (s.verified.nin ? '✓' : '✗') + '</small></td><td>' + esc(lg ? lg.name : '') + '</td><td class="mono">' + esc(r.doc) + '</td><td><small>' + ui.ago(r.ts) + '</small></td><td><span class="tag-st ' + r.status + '">' + r.status + '</span></td>' +
          '<td>' + (r.status === 'pending' ? '<div class="actions"><button class="btn sm" data-va="' + r.id + '">Approve</button><button class="btn sm ghost" data-vr="' + r.id + '">Reject</button></div>' : '') + '</td></tr>';
      }).join('') + '</tbody></table></div>' : '<p class="empty-s">No verification requests.</p>');
    function find(id) { return st.verifyReqs.filter(function (x) { return x.id === id; })[0]; }
    v.querySelectorAll('[data-va]').forEach(function (b) {
      b.onclick = function () {
        var r = find(b.getAttribute('data-va')), s = MM.store.seller(r.sellerId);
        r.status = 'approved'; s.verified.cac = true;
        if (s.id === 'ME') { st.user.verified.cac = true; MM.store.notify('Your business is verified. You now have the gold CAC dealer badge.', '#/account', 'verify'); }
        log('Approved CAC for ' + (s.shopName || s.name)); commit('Dealer verified');
      };
    });
    v.querySelectorAll('[data-vr]').forEach(function (b) {
      b.onclick = function () {
        var r = find(b.getAttribute('data-vr')), s = MM.store.seller(r.sellerId);
        reasonModal('Reject verification', ['RC number not found on CAC', 'Name mismatch', 'Document unreadable', 'Certificate expired'], function (reason) {
          r.status = 'rejected'; r.reason = reason;
          if (s.id === 'ME') MM.store.notify('CAC verification rejected: ' + reason, '#/account', 'rejected');
          log('Rejected CAC for ' + (s.shopName || s.name)); commit('Verification rejected');
        });
      };
    });
  };

  /* ---------- ORDERS ---------- */
  PAGES.orders = function (v, q) {
    var st = S(), f = q.f || '';
    var list = st.orders.filter(function (o) { return !f || o.status === f; }).sort(function (a, b) { return (a.status === 'disputed' ? -1 : 0) - (b.status === 'disputed' ? -1 : 0) || b.ts - a.ts; });
    var r = revenue();
    v.innerHTML = '<div class="a-kpis">' + kpi('Held in escrow', ui.naira(r.escrow), 'not yet released') + kpi('Open disputes', counts().orders, 'resolve within 72h', counts().orders > 0) +
      kpi('Completed deals', st.orders.filter(function (o) { return o.status === 'released'; }).length, 'released to sellers') + kpi('Commission earned', ui.naira(r.comm), '2.5%, capped at ₦150k') + '</div>' +
      '<div class="toolbar"><select id="of">' + [['', 'All orders'], ['disputed', 'Disputed'], ['paid', 'Paid (escrow)'], ['dispatched', 'Dispatched'], ['delivered', 'Delivered'], ['released', 'Released'], ['refunded', 'Refunded']].map(function (o) { return '<option value="' + o[0] + '"' + (f === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select><span class="count-l">' + list.length + ' orders</span></div>' +
      '<div class="tbl-wrap"><table><thead><tr><th>Order</th><th>Item</th><th>Seller</th><th class="num">Amount</th><th class="num">Fee</th><th>Mode</th><th>Status</th><th>Actions</th></tr></thead><tbody>' + list.map(function (o) {
        var l = MM.store.listing(o.listingId) || { title: '—' }, s = MM.store.seller(o.sellerId);
        return '<tr><td class="mono">' + o.id + '<br><small>' + ui.ago(o.ts) + '</small></td><td><span class="t-title">' + esc(l.title) + '</span>' + (o.dispute ? '<small class="pill-bad">' + esc(o.dispute.reason) + '</small>' : '') + '</td><td>' + esc(s.shopName || s.name) + '</td>' +
          '<td class="num">' + ui.naira(o.amount + (o.deliveryFee || 0)) + '</td><td class="num">' + ui.naira(o.commission) + '</td><td>' + esc(o.deliveryMode || '') + '</td><td><span class="tag-st ' + o.status + '">' + o.status + '</span></td>' +
          '<td>' + (o.status === 'disputed' ? '<div class="actions"><button class="btn sm ghost" data-ref="' + o.id + '">Refund buyer</button><button class="btn sm" data-rel="' + o.id + '">Release to seller</button></div>' : '') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    v.querySelector('#of').onchange = function () { location.hash = '#/orders?f=' + this.value; };
    function find(id) { return st.orders.filter(function (x) { return x.id === id; })[0]; }
    v.querySelectorAll('[data-ref]').forEach(function (b) {
      b.onclick = function () { var o = find(b.getAttribute('data-ref')); o.status = 'refunded'; o.timeline.push({ status: 'refunded', ts: Date.now() }); if (o.buyerId === 'ME') MM.store.notify('Dispute resolved: ' + ui.naira(o.amount + (o.deliveryFee || 0)) + ' refunded (order ' + o.id + ').', '#/order/' + o.id, 'order'); log('Refunded ' + o.id); commit('Buyer refunded'); };
    });
    v.querySelectorAll('[data-rel]').forEach(function (b) {
      b.onclick = function () { var o = find(b.getAttribute('data-rel')); o.status = 'released'; o.timeline.push({ status: 'released', ts: Date.now() }); if (o.buyerId === 'ME') MM.store.notify('Dispute closed: payment released to seller (order ' + o.id + ').', '#/order/' + o.id, 'order'); log('Released ' + o.id + ' after dispute'); commit('Payment released to seller'); };
    });
  };

  /* ---------- REVENUE ---------- */
  PAGES.revenue = function (v) {
    var st = S(), r = revenue();
    var byState = MM.LOC.states.map(function (s) {
      var c = st.orders.filter(function (o) { var l = MM.store.listing(o.listingId); return o.status === 'released' && l && l.state === s.id; }).reduce(function (a, o) { return a + o.commission; }, 0);
      var b = st.boosts.filter(function (x) { var l = MM.store.listing(x.listingId); return l && l.state === s.id; }).reduce(function (a, x) { return a + x.amount; }, 0);
      return { k: s.name, v: c + b };
    });
    var plans = MM.CAT.BOOSTS.map(function (B) { var n = st.boosts.filter(function (x) { return x.plan === B.id; }); return { k: B.name + ' (' + n.length + ')', v: n.reduce(function (a, x) { return a + x.amount; }, 0) }; });
    v.innerHTML = '<div class="a-kpis">' + kpi('Total revenue', ui.naira(r.total), 'all streams') + kpi('Safe Pay commission', ui.naira(r.comm), '2.5%, capped at ₦150k') + kpi('Boosts', ui.naira(r.boosts), st.boosts.length + ' purchases') + kpi('Services', ui.naira(r.insp + r.vin), st.inspections.length + ' inspections · ' + st.vinReports.length + ' VIN reports') + '</div>' +
      '<div class="a-grid two"><section class="panel"><h2>Revenue by stream</h2><p class="sub">Naira</p>' + hbars([{ k: 'Safe Pay commission', v: r.comm }, { k: 'Boosts', v: r.boosts }, { k: 'Inspections', v: r.insp }, { k: 'VIN reports', v: r.vin }], ui.naira) + '</section>' +
      '<section class="panel"><h2>Commission + boosts by state</h2><p class="sub">Naira, by listing location</p>' + hbars(byState, ui.naira) + '</section>' +
      '<section class="panel"><h2>Boost revenue by plan</h2><p class="sub">Naira (number of purchases)</p>' + hbars(plans, ui.naira) + '</section>' +
      '<section class="panel"><h2>Price list</h2><p class="sub">Current pricing</p><div class="tbl-wrap"><table><tbody>' +
      MM.CAT.BOOSTS.map(function (B) { return '<tr><td>Boost: ' + esc(B.name) + ' (' + B.days + 'd)</td><td class="num">' + ui.naira(B.price) + '</td></tr>'; }).join('') +
      MM.CAT.INSPECTIONS.map(function (I) { return '<tr><td>' + esc(I.name) + '</td><td class="num">' + ui.naira(I.price) + '</td></tr>'; }).join('') +
      '<tr><td>VIN history report</td><td class="num">' + ui.naira(MM.CAT.VIN_REPORT_PRICE) + '</td></tr><tr><td>Safe Pay seller fee</td><td class="num">2.5% (max ₦150,000)</td></tr><tr><td>Safe Pay buyer fee</td><td class="num">Free</td></tr></tbody></table></div></section></div>';
  };

  /* ---------- LGAs ---------- */
  PAGES.lgas = function (v, q) {
    var ls = lgaStats(), state = q.state || '';
    var sort = q.sort || 'total';
    var rows = Object.keys(ls).map(function (k) { return ls[k]; }).filter(function (x) { return !state || x.l.state === state; });
    rows.sort(function (a, b) { return sort === 'name' ? a.l.name.localeCompare(b.l.name) : (b[sort] - a[sort]); });
    var tot = function (s, f) { return Object.keys(ls).filter(function (k) { return k.indexOf(s + '/') === 0; }).reduce(function (a, k) { return a + ls[k][f]; }, 0); };
    v.innerHTML = '<div class="state-split" style="margin-bottom:14px">' + MM.LOC.states.map(function (s) { return '<a href="#/lgas?state=' + s.id + '" style="display:block"><div' + (state === s.id ? ' style="outline:1px solid var(--gold)"' : '') + '><b>' + tot(s.id, 'total') + '</b><small>' + s.name + ' · ' + s.lgas.length + ' LGAs · ' + tot(s.id, 'sellers') + ' sellers</small></div></a>'; }).join('') + '</div>' +
      '<div class="toolbar"><select id="ls">' + ui.stateOptions(state, true) + '</select><span class="count-l">' + rows.length + ' LGAs · click a header to sort</span></div>' +
      '<div class="tbl-wrap"><table><thead><tr>' + [['name', 'LGA'], ['state', 'State'], ['total', 'Live ads'], ['car', 'Cars'], ['part', 'Parts'], ['accessory', 'Acc.'], ['pending', 'Pending'], ['sellers', 'Sellers'], ['verified', 'Verified'], ['reports', 'Open reports'], ['gmv', 'Safe Pay GMV']].map(function (h) {
        return '<th class="' + (h[0] !== 'name' && h[0] !== 'state' ? 'num' : '') + '" data-sort="' + h[0] + '">' + h[1] + (sort === h[0] ? ' ▾' : '') + '</th>';
      }).join('') + '</tr></thead><tbody>' + rows.map(function (x) {
        return '<tr><td><a href="../index.html#/loc/' + x.l.state + '/' + x.l.id + '" target="_blank" rel="noopener"><b>' + esc(x.l.name) + '</b></a><br><small>HQ ' + esc(x.l.hq) + (x.l.hubs.length ? ' · ★ ' + esc(x.l.hubs[0]) : '') + '</small></td><td>' + MM.LOC.state(x.l.state).name + '</td>' +
          '<td class="num"><a href="#/listings?status=active&state=' + x.l.state + '&lga=' + x.l.id + '">' + x.total + '</a></td><td class="num">' + x.car + '</td><td class="num">' + x.part + '</td><td class="num">' + x.accessory + '</td><td class="num">' + x.pending + '</td><td class="num">' + x.sellers + '</td><td class="num">' + x.verified + '</td><td class="num' + (x.reports ? ' pill-bad' : '') + '">' + x.reports + '</td><td class="num">' + (x.gmv ? ui.nairaShort(x.gmv) : '—') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    v.querySelector('#ls').onchange = function () { location.hash = '#/lgas?state=' + this.value + '&sort=' + sort; };
    v.querySelectorAll('[data-sort]').forEach(function (th) { th.onclick = function () { var s = th.getAttribute('data-sort'); if (s === 'state') return; location.hash = '#/lgas?state=' + state + '&sort=' + s; }; });
  };

  /* ---------- SELLERS ---------- */
  PAGES.sellers = function (v, q) {
    var st = S();
    var list = Object.keys(st.sellers).map(function (k) { return st.sellers[k]; }).filter(function (s) {
      return (!q.type || s.type === q.type) && (!q.state || s.state === q.state) && (!q.q || ((s.shopName || '') + ' ' + s.name).toLowerCase().indexOf(q.q.toLowerCase()) >= 0);
    }).sort(function (a, b) { return MM.store.trustScore(a) - MM.store.trustScore(b); });
    function link(o) { var m = Object.assign({ type: q.type || '', state: q.state || '', q: q.q || '' }, o); return '#/sellers?' + Object.keys(m).map(function (k) { return k + '=' + encodeURIComponent(m[k]); }).join('&'); }
    v.innerHTML = '<div class="toolbar"><select id="st">' + [['', 'All seller types'], ['dealer', 'Car dealers'], ['parts_shop', 'Parts shops'], ['individual', 'Individuals']].map(function (o) { return '<option value="' + o[0] + '"' + ((q.type || '') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select><select id="ss">' + ui.stateOptions(q.state, true) + '</select><input id="sq" placeholder="Search name" value="' + esc(q.q || '') + '"><span class="count-l">' + list.length + ' sellers · lowest trust first</span></div>' +
      '<div class="tbl-wrap"><table><thead><tr><th>Seller</th><th>Type</th><th>Location</th><th class="num">Trust</th><th>Verification</th><th class="num">Rating</th><th class="num">Live ads</th><th>Status</th><th></th></tr></thead><tbody>' + list.slice(0, 200).map(function (s) {
        var lg = MM.LOC.lga(s.state, s.lga);
        var n = st.listings.filter(function (l) { return l.sellerId === s.id && l.status === 'active'; }).length;
        return '<tr><td><b>' + esc(s.shopName || s.name) + '</b>' + (s.shopName ? '<br><small>' + esc(s.name) + '</small>' : '') + '</td><td>' + esc(s.type.replace('_', ' ')) + '</td><td>' + esc(lg ? lg.name : '') + '</td><td class="num">' + MM.store.trustScore(s) + '</td>' +
          '<td>' + ['phone', 'nin', 'cac'].map(function (k) { return '<small class="' + (s.verified[k] ? 'pill-ok' : '') + '">' + k.toUpperCase() + (s.verified[k] ? ' ✓' : ' ✗') + '</small>'; }).join(' ') + '</td><td class="num">' + (s.rating || '—') + '</td><td class="num">' + n + '</td>' +
          '<td><span class="tag-st ' + (s.status || 'active') + '">' + (s.status || 'active') + '</span></td><td>' + (s.status === 'suspended' ? '<button class="btn sm ghost" data-rein="' + s.id + '">Reinstate</button>' : '<button class="btn sm ghost" data-susp="' + s.id + '">Suspend</button>') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    v.querySelector('#st').onchange = function () { location.hash = link({ type: this.value }); };
    v.querySelector('#ss').onchange = function () { location.hash = link({ state: this.value }); };
    v.querySelector('#sq').onchange = function () { location.hash = link({ q: this.value }); };
    v.querySelectorAll('[data-susp]').forEach(function (b) { b.onclick = function () { var s = MM.store.seller(b.getAttribute('data-susp')); ui.ask('Suspend ' + (s.shopName || s.name) + '? Their ads will be hidden.', 'Suspend', function () { s.status = 'suspended'; log('Suspended ' + (s.shopName || s.name)); commit('Seller suspended'); }); }; });
    v.querySelectorAll('[data-rein]').forEach(function (b) { b.onclick = function () { var s = MM.store.seller(b.getAttribute('data-rein')); s.status = 'active'; log('Reinstated ' + (s.shopName || s.name)); commit('Seller reinstated'); }; });
  };

  boot();
})();
