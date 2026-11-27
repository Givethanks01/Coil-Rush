/* MotoMart — Listing detail, chat, offers, Safe Pay escrow, inspection, VIN check, reports, help. */
(function () {
  var ui = MM.ui, icon = ui.icon, esc = ui.esc, t = MM.t;
  var S = function () { return MM.store.state; };

  /* ---------------- delivery quotes ---------------- */
  MM.deliveryQuote = function (l, user) {
    var from = MM.LOC.lga(l.state, l.lga), to = MM.LOC.lga(user.state, user.lga);
    var d = from && to ? MM.LOC.distanceKm(from, to) : 30;
    var interstate = l.state !== user.state;
    if (l.type === 'car') {
      return { km: d, fee: Math.round((15000 + d * 350) / 1000) * 1000, eta: d < 40 ? 'Same day' : '1–2 days', label: 'MotoMart driver delivery', interstate: interstate };
    }
    var fee = l.lga === user.lga && l.state === user.state ? 1500 : Math.min(12000, Math.round((1500 + d * 90) / 500) * 500);
    return { km: d, fee: fee, eta: l.lga === user.lga ? 'Within 3 hours' : d < 35 ? 'Same day' : interstate ? '1–2 days' : 'Next day', label: interstate ? 'Interstate dispatch' : 'Same-state dispatch', interstate: interstate };
  };

  /* ---------------- LISTING DETAIL ---------------- */
  MM.route('/l/:id', function (view, p) {
    var st = S(), l = MM.store.listing(p.id);
    if (!l) { view.innerHTML = ui.empty('search', 'Listing not found', 'It may have been sold or removed.', '<a class="btn" href="#/search">Browse listings</a>'); return; }
    var s = MM.store.seller(l.sellerId);
    var mine = l.sellerId === 'ME';
    if (!mine && l.status === 'active') {
      l.views++;
      st.recent = [l.id].concat(st.recent.filter(function (x) { return x !== l.id; })).slice(0, 20);
      MM.store.save();
    }
    var lga = MM.LOC.lga(l.state, l.lga), stt = MM.LOC.state(l.state);
    var car = MM.store.activeCar();
    var fit = car ? MM.store.fits(l, car) : null;
    var dq = MM.deliveryQuote(l, st.user);
    var fav = st.favorites.indexOf(l.id) >= 0;
    var trust = MM.store.trustScore(s);
    var reviews = st.reviews.filter(function (r) { return r.sellerId === s.id; });
    var similar = MM.searchListings(l.type === 'car' ? { type: 'car', make: l.make } : { type: l.type, cat: l.category })
      .filter(function (x) { return x.id !== l.id; }).slice(0, 8);
    var myOffer = st.offers.filter(function (o) { return o.listingId === l.id && o.buyerId === 'ME'; }).sort(function (a, b) { return b.ts - a.ts; })[0];
    var buyPrice = myOffer && myOffer.status === 'accepted' ? myOffer.amount : myOffer && myOffer.status === 'countered' ? null : l.price;

    var specs = [];
    if (l.type === 'car') {
      specs = [['Year', l.year], ['Condition', MM.CAT.condLabel(l.condition)], ['Mileage', l.mileage < 100 ? 'Brand new (0 km)' : l.mileage.toLocaleString() + ' km'],
        ['Transmission', l.transmission], ['Engine', l.engine], ['Fuel', l.fuel], ['Colour', l.color], ['Body', l.body],
        ['Customs duty', l.dutyPaid ? '✓ Paid (papers available)' : 'Not stated'], ['Registered', l.registered ? 'Yes' : 'No (unregistered)'],
        ['Accident history', l.accidentFree ? 'Seller says accident-free' : 'Minor repairs declared'], ['VIN', l.vin ? l.vin.slice(0, 11) + '••••••' : '—']];
    } else {
      var cat = MM.CAT.cat(l.category);
      specs = [['Category', cat ? cat.name : ''], ['Condition', MM.CAT.condLabel(l.condition)]];
      if (l.brand) specs.push(['Brand', l.brand]);
      if (l.tyreSize) specs.push(['Tyre size', l.tyreSize]);
      specs.push(['Compatibility', Array.isArray(l.compat) ? l.compat.map(function (c) { return c.make + ' ' + c.model + ' ' + c.from + '–' + c.to; }).join('; ') : l.compat === 'tyre' ? 'Any car with ' + l.tyreSize + ' tyres' : 'Universal — fits most cars']);
    }

    var fitBox = '';
    if (l.type !== 'car') {
      if (car) {
        var cls = fit === 'yes' || fit === 'universal' ? 'yes' : 'no';
        var msg = fit === 'yes' ? '✓ Fits your ' + car.year + ' ' + car.make + ' ' + car.model : fit === 'universal' ? '✓ Universal — works with your ' + car.model : '✕ Does not fit your ' + car.year + ' ' + car.make + ' ' + car.model;
        fitBox = '<div class="fit-box ' + cls + '">' + icon('garage') + '<div><b>' + esc(msg) + '</b><small>' + (cls === 'no' ? 'Ask the seller or <a href="#/search?type=part&fits=1&cat=' + (l.category || '') + '">see parts that fit</a>' : 'Based on My Garage. Confirm part number with seller if unsure.') + '</small></div><a href="#/garage" class="muted sm">Change car</a></div>';
      } else {
        fitBox = '<div class="fit-box">' + icon('garage') + '<div><b>Will this fit your car?</b><small>Add your car to My Garage to check instantly.</small></div><a class="btn sm" href="#/garage">Add car</a></div>';
      }
    }

    view.innerHTML =
      '<div class="detail">' +
      '<div class="d-top"><button class="icon-btn" onclick="history.length>1?history.back():location.hash=\'#/\'" aria-label="Back">' + icon('back') + '</button>' +
      '<nav class="crumbs"><a href="#/loc/' + l.state + '">' + stt.name + '</a> / <a href="#/loc/' + l.state + '/' + l.lga + '">' + esc(lga.name) + '</a> / <a href="#/search?type=' + l.type + '">' + (l.type === 'car' ? t('cars') : l.type === 'part' ? t('parts') : t('accessories')) + '</a></nav>' +
      '<div class="d-top-act"><button class="icon-btn" id="share" aria-label="Share">' + icon('share') + '</button><button class="icon-btn fav-btn' + (fav ? ' on' : '') + '" data-fav="' + l.id + '" aria-label="Save">' + icon('heart') + '</button></div></div>' +
      (l.status !== 'active' ? '<div class="notice ' + (l.status === 'sold' ? '' : 'warn') + '">' + icon('info') + (l.status === 'sold' ? 'This item has been sold.' : l.status === 'pending' ? 'This ad is under review and only visible to you. Usually approved in under 10 minutes.' : 'This ad was ' + l.status + (l.rejectReason ? ': ' + esc(l.rejectReason) : '') + '.') + '</div>' : '') +
      '<div class="d-grid"><div class="d-main">' +
      '<div class="gallery"><div class="g-track" id="gtrack">' + l.photos.map(function (ph, i) { return '<div class="g-slide">' + ui.img(ph, l.title + ' photo ' + (i + 1), '', l.type) + '</div>'; }).join('') + '</div>' +
      '<span class="g-count" id="gcount">1 / ' + l.photos.length + '</span>' + '<div class="g-tags">' + ui.boostTag(l) + '</div>' +
      (l.photos.length > 1 ? '<button class="g-nav prev" aria-label="Previous photo">' + icon('back') + '</button><button class="g-nav next" aria-label="Next photo">' + icon('chev') + '</button>' : '') + '</div>' +
      (l.photos.length > 1 ? '<div class="g-thumbs">' + l.photos.map(function (ph, i) { return '<button data-g="' + i + '" class="' + (i === 0 ? 'on' : '') + '">' + ui.img(ph, '', '', l.type) + '</button>'; }).join('') + '</div>' : '') +

      '<div class="d-head-m">' + priceBlock() + '</div>' +

      fitBox +
      '<section class="box"><h3>Details</h3><dl class="specs">' + specs.map(function (x) { return '<div><dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd></div>'; }).join('') + '</dl></section>' +
      '<section class="box"><h3>' + t('description') + '</h3><p class="desc">' + esc(l.description || '') + '</p></section>' +

      (l.type === 'car' ? '<section class="box trust-tools"><h3>Check before you buy</h3>' +
        '<a class="tool" href="#/inspect/' + l.id + '">' + icon('wrench') + '<span><b>' + t('book_inspection') + '</b><small>A certified mechanic checks it at the seller\'s location. From ' + ui.naira(MM.CAT.INSPECTIONS[0].price) + '</small></span>' + icon('chev') + '</a>' +
        '<a class="tool" href="#/vin?vin=' + encodeURIComponent(l.vin || '') + '&l=' + l.id + '">' + icon('doc') + '<span><b>' + t('vin_check') + '</b><small>Customs, accident, mileage &amp; stolen-car check · ' + ui.naira(MM.CAT.VIN_REPORT_PRICE) + '</small></span>' + icon('chev') + '</a></section>' : '') +

      '<section class="box"><h3>' + t('delivery') + ' &amp; ' + t('pickup') + '</h3><div class="deliv">' +
      (l.delivery.pickup ? '<div class="dopt">' + icon('pin') + '<span><b>' + (l.type === 'car' ? 'Inspect &amp; pick up' : 'Pick up from seller') + '</b><small>' + esc(l.area + ', ' + lga.name) + ' · ' + ui.km(dq.km) + ' from you · Free</small></span></div>' : '') +
      (l.delivery.dispatch ? '<div class="dopt">' + icon('truck') + '<span><b>' + esc(dq.label) + ' to ' + esc(MM.LOC.lga(st.user.state, st.user.lga).name) + '</b><small>' + ui.naira(dq.fee) + ' · ' + esc(dq.eta) + ' · tracked</small></span></div>' : '<div class="dopt dim">' + icon('truck') + '<span><b>No delivery</b><small>Seller offers pickup only</small></span></div>') +
      '</div><button class="link-btn" id="change-loc">' + icon('pin') + 'Delivering to ' + esc(MM.LOC.label(st.user.state, st.user.lga, st.user.area)) + ' — change</button></section>' +

      '<section class="box safety"><h3>' + icon('shield') + t('safety_title') + '</h3><ul><li>' + t('safety_1') + '</li><li>' + t('safety_2') + '</li><li>' + t('safety_3') + '</li></ul>' +
      '<button class="link-btn danger" id="report">' + icon('flag') + t('report') + '</button></section>' +
      '</div>' +

      '<aside class="d-side"><div class="sticky">' +
      '<div class="d-head-d">' + priceBlock() + '</div>' +
      (mine ? '<div class="box owner"><b>This is your ad</b><p class="muted">' + l.views + ' views · ' + (l.saves || 0) + ' saves · ' + (l.chatsCount || 0) + ' chats</p><a class="btn block" href="#/dashboard">Manage in dashboard</a><a class="btn ghost block" href="#/boost/' + l.id + '">' + icon('rocket') + 'Boost this ad</a></div>' :
        '<div class="box contact">' +
        (l.safePay && l.status === 'active' ? '<a class="btn block gold" href="#/checkout/' + l.id + (buyPrice && buyPrice !== l.price ? '?amount=' + buyPrice : '') + '">' + icon('lock') + t('buy_safepay') + (buyPrice && buyPrice !== l.price ? ' · ' + ui.naira(buyPrice) : '') + '</a>' : '') +
        '<div class="c-row"><button class="btn ghost" id="chat-btn">' + icon('chat') + t('chat') + '</button><button class="btn ghost" id="offer-btn">' + icon('tag') + t('make_offer') + '</button></div>' +
        '<div class="c-row"><button class="btn ghost" id="call-btn">' + icon('phone') + t('call') + '</button><button class="btn ghost wa" id="wa-btn">' + icon('wa') + 'WhatsApp</button></div>' +
        (myOffer ? offerStatus(myOffer) : '') +
        '<div class="quick-q">' + ['is_available', 'last_price', 'where_located', 'can_deliver'].map(function (k) { return '<button class="chip sm" data-qq="' + k + '">' + esc(t(k)) + '</button>'; }).join('') + '</div>' +
        '</div>') +
      '<a class="box seller-box" href="#/s/' + s.id + '">' + ui.avatar(s, 52) + '<div class="sb-main"><b>' + esc(s.shopName || s.name) + '</b>' + (s.shopName ? '<small>' + esc(s.name) + '</small>' : '') +
      '<div class="badges">' + ui.sellerBadges(s) + '</div>' +
      '<div class="sb-stats"><span>' + ui.stars(s.rating) + ' ' + (s.rating || '—') + ' (' + s.reviewsCount + ')</span><span>' + icon('clock') + 'Replies ~' + s.responseMins + ' min</span><span>' + s.deals + ' deals</span>' + (s.hub ? '<span>' + icon('star') + esc(s.hub) + '</span>' : '') + '</div></div>' +
      '<div class="sb-trust">' + ui.trustRing(trust) + '<small>' + t('trust_score') + '</small></div></a>' +
      (l.safePay ? '<div class="box sp-mini">' + icon('lock') + '<div><b>Safe Pay protected</b><small>Your money is held by MotoMart and released only after you confirm. Free for buyers.</small></div></div>' : '<div class="box sp-mini warn">' + icon('info') + '<div><b>Safe Pay not enabled</b><small>Inspect in person before paying. Never send a "deposit" or "logistics fee".</small></div></div>') +
      '<p class="muted sm center">Ad ID ' + l.id + ' · Posted ' + ui.ago(l.createdAt) + ' · ' + l.views + ' views</p>' +
      '</div></aside></div>' +

      (similar.length ? '<section class="sec"><div class="sec-h"><h2>Similar listings</h2></div><div class="hscroll">' + similar.map(function (x) { return ui.card(x); }).join('') + '</div></section>' : '') +

      (!mine && l.status === 'active' ? '<div class="m-bar">' +
        '<button class="mb" id="m-call">' + icon('phone') + '<span>' + t('call') + '</span></button>' +
        '<button class="mb" id="m-chat">' + icon('chat') + '<span>' + t('chat') + '</span></button>' +
        '<button class="mb" id="m-offer">' + icon('tag') + '<span>Offer</span></button>' +
        (l.safePay ? '<a class="btn gold" href="#/checkout/' + l.id + (buyPrice && buyPrice !== l.price ? '?amount=' + buyPrice : '') + '">' + icon('lock') + 'Safe Pay</a>' : '<button class="btn gold" id="m-wa">' + icon('wa') + 'WhatsApp</button>') +
        '</div>' : '') +
      '</div>';

    function guideLine() {
      if (l.type !== 'car') return '';
      var g = MM.CAT.priceGuide(l.make, l.model, l.year, l.condition);
      if (!g) return '';
      var verdict = l.price < g.low ? ['good', 'Good price'] : l.price > g.high ? ['high', 'Above typical'] : ['fair', 'Fair price'];
      return '<div class="pguide ' + verdict[0] + '"><span class="pg-tag">' + verdict[1] + '</span><span>Typical ' + esc(ui.shortCond(l.condition)) + ' ' + l.year + ' ' + esc(l.model) + ': <b>' + ui.nairaShort(g.low) + ' – ' + ui.nairaShort(g.high) + '</b></span></div>';
    }
    function priceBlock() {
      var lg = MM.LOC.lga(l.state, l.lga);
      return '<div class="d-price">' + ui.naira(l.price) + (l.negotiable ? '<span class="neg">Negotiable</span>' : '<span class="neg">Fixed</span>') + '</div>' +
        '<h1 class="d-title">' + esc(l.title) + '</h1>' +
        '<div class="d-meta">' + icon('pin') + '<a href="#/loc/' + l.state + '/' + l.lga + '">' + esc(MM.LOC.label(l.state, l.lga, l.area)) + '</a><span>·</span><span>' + ui.ago(l.createdAt) + '</span></div>' +
        '<div class="d-chips"><span class="tag cond">' + esc(MM.CAT.condLabel(l.condition)) + '</span>' + (l.safePay ? '<span class="tag sp">' + icon('lock') + 'Safe Pay</span>' : '') + (l.delivery.dispatch ? '<span class="tag">' + icon('truck') + 'Delivery</span>' : '') + (s.verified.nin ? '<span class="tag ok">' + icon('badge') + 'Verified seller</span>' : '') + '</div>' + guideLine();
    }

    // gallery
    var track = view.querySelector('#gtrack');
    var count = view.querySelector('#gcount');
    function goTo(i) { track.scrollTo({ left: i * track.clientWidth, behavior: 'smooth' }); }
    track.addEventListener('scroll', function () {
      var i = Math.round(track.scrollLeft / track.clientWidth);
      count.textContent = (i + 1) + ' / ' + l.photos.length;
      view.querySelectorAll('[data-g]').forEach(function (b, j) { b.classList.toggle('on', j === i); });
    }, { passive: true });
    view.querySelectorAll('[data-g]').forEach(function (b) { b.onclick = function () { goTo(+b.getAttribute('data-g')); }; });
    var pv = view.querySelector('.g-nav.prev'), nx = view.querySelector('.g-nav.next');
    if (pv) pv.onclick = function () { goTo(Math.max(0, Math.round(track.scrollLeft / track.clientWidth) - 1)); };
    if (nx) nx.onclick = function () { goTo(Math.min(l.photos.length - 1, Math.round(track.scrollLeft / track.clientWidth) + 1)); };

    function on(id, fn) { var el = view.querySelector('#' + id); if (el) el.onclick = fn; }
    on('chat-btn', function () { MM.openChat(l.id); });
    on('m-chat', function () { MM.openChat(l.id); });
    on('offer-btn', function () { MM.makeOffer(l); });
    on('m-offer', function () { MM.makeOffer(l); });
    on('call-btn', function () { MM.maskedCall(l, s); });
    on('m-call', function () { MM.maskedCall(l, s); });
    on('wa-btn', function () { MM.whatsapp(l, s); });
    on('m-wa', function () { MM.whatsapp(l, s); });
    on('report', function () { MM.reportListing(l); });
    on('change-loc', function () { MM.pickLocation(); });
    on('share', function () {
      var url = location.href;
      if (navigator.share) navigator.share({ title: l.title, text: l.title + ' — ' + ui.naira(l.price) + ' on MotoMart', url: url }).catch(function () { });
      else if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { ui.toast('Link copied'); });
    });
    view.querySelectorAll('[data-qq]').forEach(function (b) { b.onclick = function () { MM.openChat(l.id, t(b.getAttribute('data-qq'))); }; });
    document.title = l.title + ' — ' + ui.naira(l.price) + ' | MotoMart';
  });

  function offerStatus(o) {
    var m = {
      pending: ['Your offer of ' + ui.naira(o.amount) + ' is waiting for the seller.', ''],
      accepted: ['Offer accepted at ' + ui.naira(o.amount) + '! Buy with Safe Pay to lock it in.', 'ok'],
      countered: ['Seller countered at ' + ui.naira(o.counter) + '.', 'warn'],
      rejected: ['Seller declined your offer of ' + ui.naira(o.amount) + '.', 'bad']
    }[o.status] || ['', ''];
    return '<div class="offer-status ' + m[1] + '">' + icon('tag') + '<span>' + esc(m[0]) + '</span>' +
      (o.status === 'countered' ? '<span class="os-act"><button class="btn sm" data-accept-counter="' + o.id + '">Accept ' + ui.nairaShort(o.counter) + '</button></span>' : '') + '</div>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-accept-counter]');
    if (!b) return;
    var o = S().offers.filter(function (x) { return x.id === b.getAttribute('data-accept-counter'); })[0];
    if (!o) return;
    o.amount = o.counter; o.status = 'accepted'; o.history.push({ by: 'ME', action: 'accepted counter', ts: Date.now() });
    MM.store.save(); ui.toast('Counter-offer accepted. Complete with Safe Pay.');
    MM.go('#/checkout/' + o.listingId + '?amount=' + o.amount);
  });

  /* ---------------- contact actions ---------------- */
  MM.maskedCall = function (l, s) {
    var ext = String(1000 + (parseInt(l.id.replace(/\D/g, ''), 10) * 7) % 9000);
    ui.modal({
      title: 'Call ' + (s.shopName || s.name.split(' ')[0]),
      body: '<div class="call-card">' + icon('shield') + '<p>For your safety, calls go through the <b>MotoMart Secure Line</b>. Neither of you sees the other\'s real number.</p>' +
        '<div class="call-num"><small>Dial</small><b>0700 668 6627</b><small>then extension</small><b class="ext">' + ext + '</b></div>' +
        '<p class="muted sm">Available 7am – 9pm. Calls may be recorded to resolve disputes. (Demo number.)</p></div>',
      foot: '<a class="btn block" href="tel:07006686627,' + ext + '">' + icon('phone') + 'Call now</a>'
    });
    l.chatsCount++; MM.store.save();
  };

  MM.whatsapp = function (l, s) {
    var msg = 'Hello ' + (s.name.split(' ')[0]) + ', I saw your ad on MotoMart: ' + l.title + ' (' + ui.naira(l.price) + '). Is it still available? ' + location.href.split('#')[0] + '#/l/' + l.id;
    var phone = '234' + String(s.phone || '').replace(/^0/, '');
    ui.modal({
      title: 'Chat on WhatsApp',
      body: '<p>We\'ll open WhatsApp with this message ready:</p><blockquote class="wa-msg">' + esc(msg) + '</blockquote><p class="muted sm">' + icon('shield', 'sm') + ' Tip: keep payment on Safe Pay, even if you chat on WhatsApp. (Demo seller number.)</p>',
      foot: '<a class="btn block wa" target="_blank" rel="noopener" href="https://wa.me/' + phone + '?text=' + encodeURIComponent(msg) + '">' + icon('wa') + 'Open WhatsApp</a>'
    });
  };

  MM.reportListing = function (l) {
    var reasons = ['Scam / asked for payment outside Safe Pay', 'Price too good to be true', 'Fake or stolen photos', 'Item already sold', 'Wrong category or location', 'Seller unreachable', 'Offensive content', 'Other'];
    ui.modal({
      title: 'Report this ad',
      body: '<p class="muted">Reports are anonymous. Our trust team reviews every report within 1 hour.</p><div class="radios col">' + reasons.map(function (r, i) {
        return '<label class="radio"><input type="radio" name="rr" value="' + esc(r) + '"' + (i === 0 ? ' checked' : '') + '><span>' + esc(r) + '</span></label>';
      }).join('') + '</div><label class="fld"><span>What happened? (optional)</span><textarea id="rr-d" rows="3" placeholder="E.g. seller asked me to pay a deposit before inspection"></textarea></label>',
      foot: '<button class="btn danger" id="rr-send">' + icon('flag') + 'Send report</button>',
      onOpen: function (w) {
        w.querySelector('#rr-send').onclick = function () {
          S().reports.unshift({ id: MM.store.uid('RP'), listingId: l.id, reason: w.querySelector('input[name=rr]:checked').value, details: w.querySelector('#rr-d').value, ts: Date.now(), status: 'open', by: 'Demo User' });
          MM.store.save(); ui.close(); ui.toast('Thanks — our trust team will review this ad.');
        };
      }
    });
  };

  /* ---------------- OFFERS ---------------- */
  MM.makeOffer = function (l) {
    var suggestions = [0.95, 0.9, 0.85].map(function (r) { return Math.round(l.price * r / (l.price > 1e6 ? 50000 : 500)) * (l.price > 1e6 ? 50000 : 500); });
    ui.modal({
      title: 'Make an offer',
      body: '<div class="offer-head">' + ui.img(l.photos[0], '', 'thumb', l.type) + '<div><b>' + esc(l.title) + '</b><small>Asking ' + ui.naira(l.price) + '</small></div></div>' +
        '<label class="fld"><span>Your offer (₦)</span><input id="of-amt" type="number" inputmode="numeric" value="' + suggestions[1] + '"></label>' +
        '<div class="quick-prices">' + suggestions.map(function (v, i) { return '<button type="button" class="chip sm" data-of="' + v + '">' + ['−5%', '−10%', '−15%'][i] + ' · ' + ui.nairaShort(v) + '</button>'; }).join('') + '</div>' +
        '<p class="muted sm" id="of-hint"></p>' +
        '<label class="fld"><span>Message (optional)</span><input id="of-msg" placeholder="I can pay today with Safe Pay"></label>',
      foot: '<button class="btn" id="of-send">' + icon('tag') + 'Send offer</button>',
      onOpen: function (w) {
        var amt = w.querySelector('#of-amt'), hint = w.querySelector('#of-hint');
        function upd() {
          var r = +amt.value / l.price;
          hint.textContent = !amt.value ? '' : r >= 0.95 ? 'Strong offer — very likely to be accepted.' : r >= 0.8 ? 'Fair offer — the seller may counter.' : 'Low offer — likely to be declined. Sellers on MotoMart reply faster to fair offers.';
          hint.className = 'muted sm ' + (r >= 0.95 ? 'ok-t' : r >= 0.8 ? '' : 'bad-t');
        }
        amt.oninput = upd; upd();
        w.querySelectorAll('[data-of]').forEach(function (b) { b.onclick = function () { amt.value = b.getAttribute('data-of'); upd(); }; });
        w.querySelector('#of-send').onclick = function () {
          var v = +amt.value;
          if (!v || v < l.price * 0.3) { ui.toast('Enter a realistic offer', 'error'); return; }
          if (v >= l.price) { ui.toast('That\'s the full price — just Buy with Safe Pay', 'error'); return; }
          var o = { id: MM.store.uid('O'), listingId: l.id, buyerId: 'ME', sellerId: l.sellerId, amount: v, status: 'pending', ts: Date.now(), history: [{ by: 'ME', action: 'offered', amount: v, ts: Date.now() }] };
          S().offers.unshift(o);
          var chat = MM.getChat(l.id);
          chat.messages.push({ from: 'ME', ts: Date.now(), offer: v, text: w.querySelector('#of-msg').value || '' });
          MM.store.save(); ui.close(); ui.toast('Offer sent. Sellers usually reply within minutes.');
          setTimeout(function () { sellerRespondsToOffer(o.id); }, 3500 + Math.random() * 3000);
          MM.render();
        };
      }
    });
  };

  function sellerRespondsToOffer(id) {
    var st = S(), o = st.offers.filter(function (x) { return x.id === id; })[0];
    if (!o || o.status !== 'pending') return;
    var l = MM.store.listing(o.listingId); if (!l) return;
    var r = o.amount / l.price, chat = MM.getChat(l.id), text;
    var step = l.price > 1e6 ? 50000 : 500;
    if (r >= 0.94) { o.status = 'accepted'; text = 'Okay, I accept ' + ui.naira(o.amount) + '. Pay with Safe Pay and I will get it ready.'; }
    else if (r >= 0.78) { o.counter = Math.round((l.price + o.amount) / 2 / step) * step; o.status = 'countered'; text = 'Can\'t do ' + ui.naira(o.amount) + '. My last is ' + ui.naira(o.counter) + '.'; }
    else { o.status = 'rejected'; text = 'Sorry, ' + ui.naira(o.amount) + ' is too low for this one.'; }
    o.history.push({ by: l.sellerId, action: o.status, amount: o.counter || o.amount, ts: Date.now() });
    chat.messages.push({ from: l.sellerId, ts: Date.now(), text: text, offerReply: o.status, offerId: o.id });
    chat.unread = (chat.unread || 0) + 1;
    MM.store.notify('Offer ' + o.status + ': ' + l.title, '#/l/' + l.id, 'offer');
    MM.store.save();
    ui.toast('Seller replied to your offer: ' + o.status);
    MM.render();
  }

  /* ---------------- CHAT ---------------- */
  MM.getChat = function (listingId) {
    var st = S(), l = MM.store.listing(listingId);
    var c = st.chats.filter(function (x) { return x.listingId === listingId && x.buyerId === 'ME'; })[0];
    if (!c) {
      c = { id: MM.store.uid('C'), listingId: listingId, sellerId: l.sellerId, buyerId: 'ME', messages: [], unread: 0, ts: Date.now() };
      st.chats.unshift(c); l.chatsCount++;
    }
    return c;
  };
  MM.openChat = function (listingId, preset) {
    var c = MM.getChat(listingId);
    MM.store.save();
    MM._chatPreset = preset || '';
    MM.go('#/chat/' + c.id);
  };

  function autoReply(l, text) {
    var s = MM.store.seller(l.sellerId);
    var lg = MM.LOC.lga(l.state, l.lga);
    var low = text.toLowerCase();
    if (/available|still dey|still there/.test(low)) return 'Yes, it\'s still available. When would you like to come and see it?';
    if (/last|final|price|reduce|discount/.test(low)) return 'Last price is ' + ui.naira(Math.round(l.price * 0.95 / 500) * 500) + '. You can use Make Offer or pay with Safe Pay.';
    if (/where|locat|address/.test(low)) return 'We are at ' + l.area + ', ' + lg.name + (s.hub ? ' (' + s.hub + ')' : '') + '. I\'ll share the exact pin once you\'re ready to come.';
    if (/deliver|dispatch|send/.test(low)) return l.delivery.dispatch ? 'Yes, we deliver. Fee to your area is about ' + ui.naira(MM.deliveryQuote(l, S().user).fee) + '. Pay with Safe Pay and it goes out today.' : 'Sorry, pickup only for this item. You can book a MotoMart inspection before you come.';
    if (/inspect|mechanic|check/.test(low)) return 'You\'re welcome to inspect. Bring your mechanic or book a MotoMart inspection from the ad page.';
    if (/fit|compatible|work for/.test(low)) return 'Send me your car model and year, or the part number on your old part, and I\'ll confirm.';
    if (/deposit|account|transfer/.test(low)) return 'Please use Safe Pay on MotoMart — your money stays protected until you receive it.';
    return ['Okay, noted 👍', 'Sure. Anything else you\'d like to know?', 'Alright. You can come anytime between 9am and 6pm.'][Math.floor(Math.random() * 3)];
  }

  MM.route('/chats', function (view) {
    var st = S();
    var list = st.chats.slice().sort(function (a, b) { return lastTs(b) - lastTs(a); });
    function lastTs(c) { return c.messages.length ? c.messages[c.messages.length - 1].ts : c.ts; }
    view.innerHTML = '<div class="page narrow"><h1 class="page-h">' + t('chats') + '</h1>' +
      (list.length ? '<div class="chat-list">' + list.map(function (c) {
        var l = MM.store.listing(c.listingId); if (!l) return '';
        var other = MM.store.seller(c.buyerId === 'ME' ? c.sellerId : c.buyerId);
        var last = c.messages[c.messages.length - 1];
        return '<a class="chat-row' + (c.unread ? ' unread' : '') + '" href="#/chat/' + c.id + '">' + ui.img(l.photos[0], '', 'thumb', l.type) +
          '<span class="cr-main"><b>' + esc(other.shopName || other.name) + '</b><small class="cr-title">' + esc(l.title) + '</small><small class="cr-last">' + esc(last ? (last.offer ? 'Offer: ' + ui.naira(last.offer) : last.text) : 'Start the conversation') + '</small></span>' +
          '<span class="cr-meta"><small>' + (last ? ui.ago(last.ts) : '') + '</small>' + (c.unread ? '<i class="dot-n">' + c.unread + '</i>' : '') + '</span></a>';
      }).join('') + '</div>' : ui.empty('chat', t('chats'), t('empty_chats'), '<a class="btn" href="#/search">Browse listings</a>')) + '</div>';
  });

  MM.route('/chat/:id', function (view, p) {
    var st = S();
    var c = st.chats.filter(function (x) { return x.id === p.id; })[0];
    if (!c) return MM.go('#/chats');
    var l = MM.store.listing(c.listingId);
    var otherId = c.buyerId === 'ME' ? c.sellerId : c.buyerId;
    var other = MM.store.seller(otherId);
    c.unread = 0; MM.store.save();
    view.innerHTML = '<div class="chat-page">' +
      '<div class="chat-head"><a class="icon-btn" href="#/chats" aria-label="Back">' + icon('back') + '</a>' + ui.avatar(other, 38) +
      '<div class="ch-who"><b>' + esc(other.shopName || other.name) + '</b><small>' + (other.verified && other.verified.nin ? icon('badge', 'sm') + 'Verified · ' : '') + 'Replies in ~' + (other.responseMins || 10) + ' min</small></div>' +
      '<button class="icon-btn" id="ch-call" aria-label="Call">' + icon('phone') + '</button></div>' +
      '<a class="chat-item" href="#/l/' + l.id + '">' + ui.img(l.photos[0], '', 'thumb', l.type) + '<span><b>' + esc(l.title) + '</b><small>' + ui.naira(l.price) + '</small></span>' +
      (l.safePay && c.buyerId === 'ME' ? '<span class="btn sm gold">' + icon('lock') + 'Safe Pay</span>' : '') + '</a>' +
      '<div class="chat-safety">' + icon('shield', 'sm') + 'Never pay a "deposit" or "logistics fee" outside Safe Pay. MotoMart staff will never ask for your PIN or OTP.</div>' +
      '<div class="msgs" id="msgs"></div>' +
      '<div class="quick-q" id="qq">' + (c.buyerId === 'ME' ? ['is_available', 'last_price', 'where_located', 'can_deliver'].map(function (k) { return '<button class="chip sm" data-q="' + esc(t(k)) + '">' + esc(t(k)) + '</button>'; }).join('') + '<button class="chip sm" id="ch-offer">' + icon('tag', 'sm') + t('make_offer') + '</button>' : '') + '</div>' +
      '<form class="composer" id="composer"><input name="m" placeholder="Type a message…" autocomplete="off" aria-label="Message"><button class="btn" type="submit" aria-label="' + t('send') + '">' + icon('chev') + '</button></form>' +
      '</div>';
    var msgs = view.querySelector('#msgs');
    function draw(typing) {
      msgs.innerHTML = c.messages.map(function (m) {
        var me = m.from === 'ME';
        var body = m.offer ? '<div class="offer-bubble">' + icon('tag') + '<span>Offer<br><b>' + ui.naira(m.offer) + '</b></span></div>' + (m.text ? '<p>' + esc(m.text) + '</p>' : '') : '<p>' + esc(m.text) + '</p>';
        if (m.offerReply === 'accepted' && c.buyerId === 'ME') body += '<a class="btn sm gold" href="#/checkout/' + l.id + '?amount=' + (st.offers.filter(function (o) { return o.id === m.offerId; })[0] || {}).amount + '">' + icon('lock') + 'Pay with Safe Pay</a>';
        if (m.offerReply === 'countered' && c.buyerId === 'ME') { var o = st.offers.filter(function (x) { return x.id === m.offerId; })[0]; if (o && o.status === 'countered') body += '<button class="btn sm" data-accept-counter="' + o.id + '">Accept ' + ui.naira(o.counter) + '</button>'; }
        return '<div class="msg ' + (me ? 'me' : 'them') + '">' + body + '<small>' + ui.ago(m.ts) + (me ? ' · ✓✓' : '') + '</small></div>';
      }).join('') + (typing ? '<div class="msg them typing"><p><i></i><i></i><i></i></p></div>' : '') + (c.messages.length ? '' : '<p class="muted center sm">Say hello! Sellers with a trust score above 70 reply fastest.</p>');
      msgs.scrollTop = msgs.scrollHeight;
      window.scrollTo(0, document.body.scrollHeight);
    }
    function send(text) {
      text = (text || '').trim(); if (!text) return;
      c.messages.push({ from: 'ME', text: text, ts: Date.now() });
      MM.store.save(); draw(true);
      var replyTo = text;
      setTimeout(function () {
        var reply = c.buyerId === 'ME' ? autoReply(l, replyTo) : 'Thanks! I\'ll pay with Safe Pay once you confirm it\'s available.';
        c.messages.push({ from: otherId, text: reply, ts: Date.now() });
        MM.store.save();
        if (location.hash === '#/chat/' + c.id) draw(false);
        else { c.unread = (c.unread || 0) + 1; MM.store.save(); MM.renderShell(); ui.toast('New message from ' + (other.shopName || other.name)); }
      }, 1200 + Math.random() * 1600);
    }
    draw(false);
    var form = view.querySelector('#composer');
    form.onsubmit = function (e) { e.preventDefault(); send(form.m.value); form.m.value = ''; };
    view.querySelectorAll('[data-q]').forEach(function (b) { b.onclick = function () { send(b.getAttribute('data-q')); }; });
    var co = view.querySelector('#ch-offer'); if (co) co.onclick = function () { MM.makeOffer(l); };
    view.querySelector('#ch-call').onclick = function () { MM.maskedCall(l, other); };
    if (MM._chatPreset) { var pr = MM._chatPreset; MM._chatPreset = ''; send(pr); }
    document.body.classList.add('chat-mode');
  });
  window.addEventListener('hashchange', function () { if (!/#\/chat\//.test(location.hash)) document.body.classList.remove('chat-mode'); });

  /* ---------------- SAFE PAY CHECKOUT ---------------- */
  MM.route('/checkout/:id', function (view, p, q) {
    var st = S(), l = MM.store.listing(p.id);
    if (!l || l.status !== 'active') { view.innerHTML = ui.empty('lock', 'Not available', 'This item can\'t be bought right now.', '<a class="btn" href="#/">Home</a>'); return; }
    if (l.sellerId === 'ME') { MM.go('#/l/' + l.id); return; }
    var amount = +q.amount || l.price;
    var s = MM.store.seller(l.sellerId);
    var dq = MM.deliveryQuote(l, st.user);
    var mode = l.delivery.dispatch ? 'dispatch' : 'pickup';
    var pay = 'card';
    function draw() {
      var fee = mode === 'dispatch' ? dq.fee : 0;
      view.innerHTML = '<div class="page narrow checkout">' +
        '<a class="back-link" href="#/l/' + l.id + '">' + icon('back') + 'Back to ad</a>' +
        '<h1 class="page-h">' + icon('lock') + 'Safe Pay checkout</h1>' +
        '<div class="steps-mini"><span class="on">1 Delivery</span><span class="on">2 Payment</span><span>3 Escrow</span></div>' +
        '<div class="box co-item">' + ui.img(l.photos[0], '', 'thumb', l.type) + '<div><b>' + esc(l.title) + '</b><small>Sold by ' + esc(s.shopName || s.name) + ' · ' + esc(l.area) + '</small>' + (amount !== l.price ? '<small class="ok-t">Agreed offer price (was ' + ui.naira(l.price) + ')</small>' : '') + '</div><b>' + ui.naira(amount) + '</b></div>' +
        '<section class="box"><h3>How do you want to receive it?</h3><div class="radios col">' +
        '<label class="radio card-radio"><input type="radio" name="mode" value="pickup"' + (mode === 'pickup' ? ' checked' : '') + '><span>' + icon('pin') + '<b>' + (l.type === 'car' ? 'Inspect &amp; pick up at seller' : 'Pick up from seller') + '</b><small>' + esc(l.area + ', ' + MM.LOC.lga(l.state, l.lga).name) + ' · Free. Money is released only after you confirm pickup.</small></span></label>' +
        (l.delivery.dispatch ? '<label class="radio card-radio"><input type="radio" name="mode" value="dispatch"' + (mode === 'dispatch' ? ' checked' : '') + '><span>' + icon('truck') + '<b>' + esc(dq.label) + '</b><small>' + ui.naira(dq.fee) + ' · ' + esc(dq.eta) + ' · to ' + esc(MM.LOC.label(st.user.state, st.user.lga, st.user.area)) + '</small></span></label>' : '') +
        '</div>' + (mode === 'dispatch' ? '<label class="fld"><span>Delivery address</span><input id="addr" placeholder="House number, street, landmark" value="' + esc(st.user.address || '') + '"></label><button class="link-btn" id="chg">' + icon('pin') + 'Change area</button>' : '') + '</section>' +
        '<section class="box"><h3>Payment method</h3><div class="pay-grid">' + [['card', 'Debit card', 'cash'], ['transfer', 'Bank transfer', 'doc'], ['ussd', 'USSD', 'phone']].map(function (m) {
          return '<label class="pay-opt"><input type="radio" name="pay" value="' + m[0] + '"' + (pay === m[0] ? ' checked' : '') + '><span>' + icon(m[2]) + m[1] + '</span></label>';
        }).join('') + '</div><p class="muted sm">Processed securely by Paystack / Flutterwave (simulated in this demo).</p></section>' +
        '<section class="box summary"><div><span>Item</span><b>' + ui.naira(amount) + '</b></div><div><span>Delivery</span><b>' + (fee ? ui.naira(fee) : 'Free') + '</b></div><div><span>Safe Pay buyer protection</span><b class="ok-t">Free</b></div><div class="total"><span>Total</span><b>' + ui.naira(amount + fee) + '</b></div></section>' +
        '<div class="sp-how">' + icon('shield') + '<div><b>How your money is protected</b><ol><li>Your payment is held in a MotoMart escrow account.</li><li>The seller ' + (mode === 'pickup' ? 'hands over the item when you come' : 'dispatches; you track it') + '.</li><li>You check it and tap <b>Confirm &amp; release</b>. Only then is the seller paid.</li><li>Problem? Open a dispute within 48 hours and get a refund if the item isn\'t as described.</li></ol></div></div>' +
        '<button class="btn gold block lg" id="pay-now">' + icon('lock') + 'Pay ' + ui.naira(amount + fee) + ' into escrow</button></div>';
      view.querySelectorAll('input[name=mode]').forEach(function (r) { r.onchange = function () { mode = r.value; draw(); }; });
      view.querySelectorAll('input[name=pay]').forEach(function (r) { r.onchange = function () { pay = r.value; }; });
      var chg = view.querySelector('#chg'); if (chg) chg.onclick = function () { MM.pickLocation(function () { dq = MM.deliveryQuote(l, st.user); draw(); }); };
      view.querySelector('#pay-now').onclick = function () {
        var addr = view.querySelector('#addr');
        if (mode === 'dispatch' && addr && addr.value.trim().length < 5) { ui.toast('Enter your delivery address', 'error'); addr.focus(); return; }
        if (addr) st.user.address = addr.value.trim();
        payFlow(pay, amount + fee, function () {
          var o = {
            id: 'MM' + (60000 + Math.floor(Math.random() * 39999)), listingId: l.id, buyerId: 'ME', sellerId: l.sellerId,
            amount: amount, deliveryFee: fee, commission: MM.store.commission(amount), status: 'paid', deliveryMode: mode, payMethod: pay,
            address: st.user.address || '', ts: Date.now(), timeline: [{ status: 'paid', ts: Date.now() }]
          };
          st.orders.unshift(o);
          MM.store.notify('Payment of ' + ui.naira(amount + fee) + ' is safe in escrow (order ' + o.id + ').', '#/order/' + o.id, 'order');
          MM.store.save();
          MM.go('#/order/' + o.id);
        });
      };
    }
    draw();
  });

  function payFlow(method, total, done) {
    var body = method === 'card'
      ? '<label class="fld"><span>Card number</span><input value="4084 0840 8408 4081" inputmode="numeric"></label><div class="two"><label class="fld"><span>Expiry</span><input value="12/28"></label><label class="fld"><span>CVV</span><input value="408" inputmode="numeric"></label></div><p class="muted sm">Paystack test card prefilled for the demo.</p>'
      : method === 'transfer'
        ? '<div class="bank-box"><small>Transfer exactly</small><b>' + ui.naira(total) + '</b><small>to</small><b>MotoMart Escrow · Wema Bank</b><b class="mono">7821 004 512</b><small>Account expires in 30 minutes (demo)</small></div>'
        : '<div class="bank-box"><small>Dial on your phone</small><b class="mono">*737*000*' + Math.round(total / 1000) + '#</b><small>GTBank · or choose another bank in the real app</small></div>';
    ui.modal({
      title: 'Pay ' + ui.naira(total),
      body: body,
      foot: '<button class="btn gold block" id="pf-go">' + (method === 'card' ? 'Pay now' : 'I have paid') + '</button>',
      onOpen: function (w) {
        w.querySelector('#pf-go').onclick = function () {
          var b = this; b.disabled = true; b.innerHTML = '<span class="spin"></span> Confirming payment…';
          setTimeout(function () { ui.close(); ui.toast('Payment received — held safely in escrow'); done(); }, 1600);
        };
      }
    });
  }

  /* ---------------- ORDERS ---------------- */
  var FLOW = ['paid', 'dispatched', 'delivered', 'released'];
  MM.tickOrders = function () {
    var st = S(), changed = false;
    st.orders.forEach(function (o) {
      var age = Date.now() - (o.timeline[o.timeline.length - 1] || {}).ts;
      if (o.buyerId === 'ME') {
        if (o.status === 'paid' && age > 8000) { advance(o, 'dispatched'); MM.store.notify((o.deliveryMode === 'pickup' ? 'Seller is ready for pickup: ' : 'Your order is on the way: ') + o.id, '#/order/' + o.id, 'order'); changed = true; }
        else if (o.status === 'dispatched' && age > 15000) { advance(o, 'delivered'); MM.store.notify((o.deliveryMode === 'pickup' ? 'Pickup marked complete' : 'Delivered') + ' — please confirm order ' + o.id + ' to release payment.', '#/order/' + o.id, 'order'); changed = true; }
      } else if (o.sellerId === 'ME') {
        if (o.status === 'dispatched' && age > 10000) { advance(o, 'delivered'); changed = true; }
        else if (o.status === 'delivered' && age > 8000) {
          advance(o, 'released');
          MM.store.notify('Buyer confirmed! ' + ui.naira(o.amount - o.commission) + ' paid out to your bank (order ' + o.id + ').', '#/dashboard', 'payout');
          var l = MM.store.listing(o.listingId); if (l) l.status = 'sold';
          changed = true;
        }
      }
    });
    if (changed) { MM.store.save(); if (/#\/(order|orders|dashboard)/.test(location.hash)) MM.render(); else MM.renderShell(); }
  };
  function advance(o, s) { o.status = s; o.timeline.push({ status: s, ts: Date.now() }); }
  MM.advanceOrder = advance;

  MM.route('/orders', function (view) {
    var st = S();
    var mine = st.orders.filter(function (o) { return o.buyerId === 'ME' || o.sellerId === 'ME'; });
    view.innerHTML = '<div class="page narrow"><h1 class="page-h">' + t('orders') + '</h1>' +
      (mine.length ? '<div class="order-list">' + mine.map(function (o) {
        var l = MM.store.listing(o.listingId) || { title: 'Item', photos: [''], type: 'part' };
        return '<a class="order-row" href="#/order/' + o.id + '">' + ui.img(l.photos[0], '', 'thumb', l.type) + '<span><b>' + esc(l.title) + '</b><small>' + (o.sellerId === 'ME' ? 'Sale' : 'Purchase') + ' · ' + o.id + ' · ' + ui.ago(o.ts) + '</small></span><span class="o-r"><b>' + ui.naira(o.amount + (o.deliveryFee || 0)) + '</b><span class="st-pill ' + o.status + '">' + statusLabel(o) + '</span></span></a>';
      }).join('') + '</div>' : ui.empty('lock', 'No orders yet', 'When you buy with Safe Pay, your orders and escrow status appear here.', '<a class="btn" href="#/search?safepay=1">Shop Safe Pay items</a>')) + '</div>';
  });

  function statusLabel(o) {
    return { paid: 'In escrow', dispatched: o.deliveryMode === 'pickup' ? 'Ready for pickup' : 'On the way', delivered: o.deliveryMode === 'pickup' ? 'Picked up' : 'Delivered', released: 'Completed', disputed: 'Disputed', refunded: 'Refunded' }[o.status] || o.status;
  }
  MM.orderStatusLabel = statusLabel;

  MM.route('/order/:id', function (view, p) {
    var st = S(), o = st.orders.filter(function (x) { return x.id === p.id; })[0];
    if (!o) return MM.go('#/orders');
    var l = MM.store.listing(o.listingId);
    var isBuyer = o.buyerId === 'ME';
    var s = MM.store.seller(isBuyer ? o.sellerId : o.buyerId);
    var idx = FLOW.indexOf(o.status);
    var steps = [
      ['paid', 'Paid into escrow', 'MotoMart is holding ' + ui.naira(o.amount + (o.deliveryFee || 0))],
      ['dispatched', o.deliveryMode === 'pickup' ? 'Ready for pickup' : 'Dispatched', o.deliveryMode === 'pickup' ? 'Go to ' + l.area + ' to inspect & collect' : 'Rider is on the way · tracking MMX' + o.id.slice(-4)],
      ['delivered', o.deliveryMode === 'pickup' ? 'Picked up' : 'Delivered', 'Check the item carefully'],
      ['released', 'Confirmed & paid out', isBuyer ? 'Seller has been paid. Enjoy!' : 'Payout sent: ' + ui.naira(o.amount - o.commission)]
    ];
    var reviewed = o.reviewed;
    view.innerHTML = '<div class="page narrow">' +
      '<a class="back-link" href="#/orders">' + icon('back') + t('orders') + '</a>' +
      '<h1 class="page-h">Order ' + o.id + '</h1>' +
      '<a class="box co-item" href="#/l/' + l.id + '">' + ui.img(l.photos[0], '', 'thumb', l.type) + '<div><b>' + esc(l.title) + '</b><small>' + (isBuyer ? 'Seller: ' : 'Buyer: ') + esc(s.shopName || s.name) + '</small></div><b>' + ui.naira(o.amount) + '</b></a>' +
      (o.status === 'disputed' ? '<div class="notice warn">' + icon('info') + 'Dispute open. Our resolution team will contact both parties within 24 hours. Funds stay frozen in escrow.</div>' : '') +
      '<section class="box"><h3>' + icon('lock') + 'Escrow status</h3><ol class="timeline">' + steps.map(function (sp, i) {
        var done = idx >= i && o.status !== 'disputed', cur = idx === i;
        var tl = o.timeline.filter(function (x) { return x.status === sp[0]; })[0];
        return '<li class="' + (done ? 'done' : '') + (cur ? ' cur' : '') + '"><span class="tl-dot">' + (done ? icon('check') : '') + '</span><div><b>' + esc(sp[1]) + '</b><small>' + esc(sp[2]) + (tl ? ' · ' + ui.ago(tl.ts) : '') + '</small></div></li>';
      }).join('') + '</ol>' +
      (isBuyer && o.status === 'delivered' ? '<div class="confirm-box"><p><b>Is everything as described?</b> Confirming releases payment to the seller. You can\'t undo this.</p><button class="btn gold block" id="release">' + icon('check') + 'Confirm &amp; release payment</button><button class="btn ghost block" id="dispute">' + icon('flag') + 'Something is wrong — open dispute</button></div>' : '') +
      (isBuyer && (o.status === 'paid' || o.status === 'dispatched') ? '<p class="muted sm">' + icon('clock', 'sm') + ' Demo: status updates automatically every few seconds.</p><button class="btn ghost block" id="dispute">' + icon('flag') + 'Cancel / open dispute</button>' : '') +
      (!isBuyer && o.status === 'paid' ? '<div class="confirm-box"><p><b>Buyer has paid into escrow.</b> ' + (o.deliveryMode === 'pickup' ? 'Hand over the item when they arrive.' : 'Dispatch the item now.') + '</p><button class="btn gold block" id="dispatch">' + icon('truck') + (o.deliveryMode === 'pickup' ? 'Mark ready for pickup' : 'Mark as dispatched') + '</button></div>' : '') +
      '</section>' +
      '<section class="box summary"><div><span>Item</span><b>' + ui.naira(o.amount) + '</b></div><div><span>Delivery</span><b>' + (o.deliveryFee ? ui.naira(o.deliveryFee) : 'Pickup (free)') + '</b></div>' +
      (isBuyer ? '<div class="total"><span>You paid</span><b>' + ui.naira(o.amount + (o.deliveryFee || 0)) + '</b></div>' : '<div><span>Safe Pay fee (2.5%, max ₦150k)</span><b class="bad-t">−' + ui.naira(o.commission) + '</b></div><div class="total"><span>Your payout</span><b>' + ui.naira(o.amount - o.commission) + '</b></div>') + '</section>' +
      (isBuyer && o.status === 'released' && !reviewed ? '<section class="box"><h3>Rate ' + esc(s.shopName || s.name) + '</h3><p class="muted sm">Only buyers with a completed Safe Pay deal can review. That keeps ratings honest.</p><div class="rate" id="rate">' + [1, 2, 3, 4, 5].map(function (i) { return '<button data-r="' + i + '" aria-label="' + i + ' stars">' + icon('star') + '</button>'; }).join('') + '</div><label class="fld"><textarea id="rv" rows="3" placeholder="How was the item and the seller?"></textarea></label><button class="btn" id="rv-send">Post review</button></section>' : '') +
      (reviewed ? '<div class="notice">' + icon('check') + 'Thanks for your review!</div>' : '') +
      (isBuyer ? '<a class="btn ghost block" href="#/chat/' + MM.getChat(l.id).id + '">' + icon('chat') + 'Message seller</a>' : '') +
      '</div>';
    function on(id, fn) { var el = view.querySelector('#' + id); if (el) el.onclick = fn; }
    on('release', function () {
      advance(o, 'released'); l.status = 'sold';
      var sel = MM.store.seller(o.sellerId); sel.deals = (sel.deals || 0) + 1;
      MM.store.notify('Payment released for order ' + o.id + '. Please rate the seller.', '#/order/' + o.id, 'order');
      MM.store.save(); ui.toast('Payment released. Thank you for using Safe Pay!'); MM.render();
    });
    on('dispute', function () {
      ui.modal({
        title: 'Open a dispute', body: '<p class="muted">Your money stays frozen in escrow while we investigate. Most disputes are resolved within 72 hours.</p><label class="fld"><span>What\'s wrong?</span><select id="dr"><option>Item not as described</option><option>Item not received</option><option>Wrong part / doesn\'t fit</option><option>Damaged item</option><option>I want to cancel</option></select></label><label class="fld"><span>Details</span><textarea id="dd" rows="3"></textarea></label><label class="fld"><span>Photos (optional)</span><input type="file" accept="image/*" multiple></label>',
        foot: '<button class="btn danger" id="d-go">Open dispute</button>',
        onOpen: function (w) {
          w.querySelector('#d-go').onclick = function () {
            advance(o, 'disputed'); o.dispute = { reason: w.querySelector('#dr').value, details: w.querySelector('#dd').value, ts: Date.now() };
            MM.store.save(); ui.close(); ui.toast('Dispute opened. Funds are frozen.'); MM.render();
          };
        }
      });
    });
    on('dispatch', function () { advance(o, 'dispatched'); MM.store.save(); ui.toast('Buyer notified.'); MM.render(); });
    var rating = 0;
    view.querySelectorAll('[data-r]').forEach(function (b) {
      b.onclick = function () { rating = +b.getAttribute('data-r'); view.querySelectorAll('[data-r]').forEach(function (x) { x.classList.toggle('on', +x.getAttribute('data-r') <= rating); }); };
    });
    on('rv-send', function () {
      if (!rating) { ui.toast('Tap the stars to rate', 'error'); return; }
      var sel = MM.store.seller(o.sellerId);
      st.reviews.unshift({ id: MM.store.uid('R'), sellerId: o.sellerId, author: st.user.name, rating: rating, text: view.querySelector('#rv').value || 'Good deal.', ts: Date.now(), verifiedDeal: true });
      sel.rating = Math.round(((sel.rating * sel.reviewsCount) + rating) / (sel.reviewsCount + 1) * 10) / 10; sel.reviewsCount++;
      o.reviewed = true; MM.store.save(); ui.toast('Review posted'); MM.render();
    });
  });

  /* ---------------- INSPECTION ---------------- */
  MM.route('/inspect/:id', function (view, p) {
    var st = S(), l = MM.store.listing(p.id);
    if (!l) return MM.go('#/');
    var pkg = 'basic';
    var days = [];
    for (var i = 1; i <= 7; i++) { var d = new Date(Date.now() + i * 86400000); days.push(d); }
    var existing = st.inspections.filter(function (x) { return x.listingId === l.id; })[0];
    view.innerHTML = '<div class="page narrow">' +
      '<a class="back-link" href="#/l/' + l.id + '">' + icon('back') + 'Back to ad</a>' +
      '<h1 class="page-h">' + icon('wrench') + 'Book a car inspection</h1>' +
      '<div class="box co-item">' + ui.img(l.photos[0], '', 'thumb', 'car') + '<div><b>' + esc(l.title) + '</b><small>' + esc(MM.LOC.label(l.state, l.lga, l.area)) + '</small></div><b>' + ui.naira(l.price) + '</b></div>' +
      (existing ? '<div class="notice">' + icon('check') + 'Inspection booked for ' + esc(existing.when) + '. <button class="link-btn" id="sample">View sample report</button></div>' : '') +
      '<section class="box"><h3>Choose a package</h3><div class="radios col">' + MM.CAT.INSPECTIONS.map(function (x, i) {
        return '<label class="radio card-radio"><input type="radio" name="pkg" value="' + x.id + '"' + (i === 0 ? ' checked' : '') + '><span><b>' + esc(x.name) + ' · ' + ui.naira(x.price) + '</b><small>' + x.points + '-point check. ' + esc(x.desc) + '</small></span></label>';
      }).join('') + '</div></section>' +
      '<section class="box"><h3>When?</h3><div class="day-picker">' + days.map(function (d, i) {
        return '<label class="day"><input type="radio" name="day" value="' + d.toDateString() + '"' + (i === 0 ? ' checked' : '') + '><span><small>' + d.toLocaleDateString('en-NG', { weekday: 'short' }) + '</small><b>' + d.getDate() + '</b><small>' + d.toLocaleDateString('en-NG', { month: 'short' }) + '</small></span></label>';
      }).join('') + '</div><div class="slot-row">' + ['9:00 am', '11:00 am', '1:00 pm', '3:00 pm', '5:00 pm'].map(function (s, i) { return '<label class="slot"><input type="radio" name="slot" value="' + s + '"' + (i === 1 ? ' checked' : '') + '><span>' + s + '</span></label>'; }).join('') + '</div></section>' +
      '<section class="box"><h3>Where?</h3><p>' + icon('pin', 'sm') + esc(MM.LOC.label(l.state, l.lga, l.area)) + ' <span class="muted">(seller\'s location)</span></p><label class="switch"><input type="checkbox" id="attend" checked><span></span>I will attend</label><label class="fld"><span>Your phone for updates</span><input id="ph" inputmode="tel" placeholder="080…" value="' + esc(st.user.phone || '') + '"></label></section>' +
      '<p class="muted sm">' + icon('shield', 'sm') + ' Mechanics are MotoMart-certified and independent of the seller. Report in 24 hours with photos.</p>' +
      '<button class="btn gold block lg" id="book">' + icon('lock') + 'Pay &amp; book inspection</button></div>';
    view.querySelectorAll('input[name=pkg]').forEach(function (r) { r.onchange = function () { pkg = r.value; }; });
    var sample = view.querySelector('#sample'); if (sample) sample.onclick = function () { sampleReport(l); };
    view.querySelector('#book').onclick = function () {
      var P = MM.CAT.INSPECTIONS.filter(function (x) { return x.id === pkg; })[0];
      var when = view.querySelector('input[name=day]:checked').value + ', ' + view.querySelector('input[name=slot]:checked').value;
      payFlow('card', P.price, function () {
        st.inspections.unshift({ id: MM.store.uid('INS'), listingId: l.id, pkg: pkg, price: P.price, when: when, ts: Date.now(), status: 'scheduled' });
        st.user.phone = view.querySelector('#ph') ? view.querySelector('#ph').value : st.user.phone;
        MM.store.notify('Inspection booked: ' + l.title + ' — ' + when, '#/inspect/' + l.id, 'inspection');
        MM.store.save(); ui.toast('Inspection booked for ' + when); MM.render();
        setTimeout(function () { sampleReport(l); }, 400);
      });
    };
  });

  function sampleReport(l) {
    var items = [['Engine', 'Good', 'ok'], ['Gearbox', 'Smooth shifting', 'ok'], ['Suspension', 'Front links worn', 'warn'], ['Brakes', 'Pads at 60%', 'ok'], ['Body & paint', 'Rear bumper repainted', 'warn'], ['Electricals', 'All working', 'ok'], ['AC', 'Cold', 'ok'], ['OBD scan', 'No fault codes', 'ok'], ['Flood check', 'No signs', 'ok'], ['Tyres', 'Replace within 6 months', 'warn']];
    ui.modal({
      title: 'Inspection report (sample)', size: 'lg',
      body: '<div class="report-h"><b>' + esc(l.title) + '</b><span class="score">82<small>/100</small></span></div><p class="muted sm">Inspected by: Certified Mechanic #A-213 · ' + new Date().toLocaleDateString('en-NG') + '</p><div class="report-list">' + items.map(function (x) { return '<div class="ri ' + x[2] + '"><span>' + icon(x[2] === 'ok' ? 'check' : 'info') + esc(x[0]) + '</span><small>' + esc(x[1]) + '</small></div>'; }).join('') + '</div><p class="sm"><b>Verdict:</b> Good buy. Budget about ₦180,000 for front links and tyres. Use the report to negotiate.</p>',
      foot: '<button class="btn" data-close>Close</button>'
    });
  }

  /* ---------------- VIN CHECK ---------------- */
  MM.route('/vin', function (view, _, q) {
    var st = S();
    var l = q.l ? MM.store.listing(q.l) : null;
    view.innerHTML = '<div class="page narrow">' + (l ? '<a class="back-link" href="#/l/' + l.id + '">' + icon('back') + 'Back to ad</a>' : '') +
      '<h1 class="page-h">' + icon('doc') + 'VIN history check</h1><p class="muted">Know the car\'s story before you pay: customs status, accident records, mileage history and stolen-vehicle check.</p>' +
      '<form class="box" id="vf"><label class="fld"><span>Vehicle Identification Number (17 characters)</span><input name="vin" maxlength="17" class="mono up" placeholder="e.g. 4T1BF1FK5CU512345" value="' + esc(q.vin || '') + '"></label>' +
      '<p class="muted sm">Find it on the dashboard by the windscreen, the driver\'s door frame, or customs papers. Try a sample: ' + MM.CAT.sampleVins.slice(0, 3).map(function (v) { return '<button type="button" class="link-btn mono" data-v="' + v + '">' + v + '</button>'; }).join(' ') + '</p>' +
      '<button class="btn block" type="submit">Decode VIN (free)</button></form><div id="vres"></div></div>';
    var f = view.querySelector('#vf'), out = view.querySelector('#vres');
    view.querySelectorAll('[data-v]').forEach(function (b) { b.onclick = function () { f.vin.value = b.getAttribute('data-v'); f.dispatchEvent(new Event('submit')); }; });
    f.onsubmit = function (e) {
      e.preventDefault();
      var r = MM.CAT.decodeVin(f.vin.value);
      if (!r.ok) { out.innerHTML = '<div class="notice warn">' + icon('info') + esc(r.error) + '</div>'; return; }
      var paid = st.vinReports.filter(function (x) { return x.vin === r.vin; })[0];
      out.innerHTML = '<section class="box"><h3>Decoded</h3><dl class="specs">' +
        [['VIN', r.vin], ['Make', r.make || 'Unknown'], ['Model', r.model || '—'], ['Year', r.year || '—'], ['Engine', r.engine || '—'], ['Made in', r.origin || (r.vin.charAt(0) === 'J' ? 'Japan' : /[1-5]/.test(r.vin.charAt(0)) ? 'North America' : r.vin.charAt(0) === 'W' ? 'Germany' : r.vin.charAt(0) === 'K' ? 'South Korea' : '—')]].map(function (x) { return '<div><dt>' + x[0] + '</dt><dd class="' + (x[0] === 'VIN' ? 'mono' : '') + '">' + esc(x[1]) + '</dd></div>'; }).join('') + '</dl>' +
        (l && l.type === 'car' && r.make && r.make !== l.make ? '<div class="notice warn">' + icon('info') + 'Warning: VIN says <b>' + esc(r.make) + '</b> but the ad says <b>' + esc(l.make) + '</b>. Ask the seller.</div>' : '') +
        '</section>' + (paid ? historyHtml(r) : '<section class="box locked"><h3>' + icon('lock') + 'Full history report</h3><ul class="lock-list"><li>Nigeria Customs duty status</li><li>Accident &amp; salvage auction records</li><li>Odometer readings over time</li><li>Stolen-vehicle database check</li><li>Number of previous owners</li></ul><button class="btn gold block" id="buy-vin">Unlock full report · ' + ui.naira(MM.CAT.VIN_REPORT_PRICE) + '</button></section>');
      var bv = out.querySelector('#buy-vin');
      if (bv) bv.onclick = function () {
        payFlow('card', MM.CAT.VIN_REPORT_PRICE, function () {
          st.vinReports.unshift({ id: MM.store.uid('VR'), vin: r.vin, ts: Date.now(), price: MM.CAT.VIN_REPORT_PRICE, listingId: l ? l.id : null });
          MM.store.save(); f.dispatchEvent(new Event('submit'));
        });
      };
    };
    if (q.vin) f.dispatchEvent(new Event('submit'));
  });

  function historyHtml(r) {
    var h = 0; for (var i = 0; i < r.vin.length; i++) h = (h * 31 + r.vin.charCodeAt(i)) >>> 0;
    var acc = h % 4 === 0, owners = 1 + (h % 3), y = r.year || 2014;
    var miles = []; var m = 8000 + (h % 7000);
    for (var yy = y + 1; yy <= Math.min(2026, y + 6); yy++) { miles.push([yy, m]); m += 12000 + (h % 9000); }
    return '<section class="box"><h3>' + icon('check') + 'Full history report</h3><div class="report-list">' +
      '<div class="ri ok"><span>' + icon('check') + 'Customs duty</span><small>Paid — Apapa port, ' + Math.min(2026, y + 2) + '</small></div>' +
      '<div class="ri ok"><span>' + icon('check') + 'Stolen vehicle check</span><small>Not reported stolen (Interpol / NPF demo)</small></div>' +
      '<div class="ri ' + (acc ? 'warn' : 'ok') + '"><span>' + icon(acc ? 'info' : 'check') + 'Accident records</span><small>' + (acc ? '1 record: front-end damage, ' + (y + 3) + ' (repaired)' : 'No accidents recorded') + '</small></div>' +
      '<div class="ri ok"><span>' + icon('user') + 'Previous owners</span><small>' + owners + ' abroad' + '</small></div></div>' +
      '<h4>Odometer history</h4><div class="odo">' + miles.map(function (x) { return '<div><small>' + x[0] + '</small><b>' + Math.round(x[1] / 1000) + 'k km</b></div>'; }).join('') + '</div>' +
      '<p class="muted sm">Demo data generated from the VIN. In production this is sourced from customs and international history providers.</p></section>';
  }

  /* ---------------- HELP ---------------- */
  MM.route('/help/:topic', function (view, p) {
    var pages = {
      safepay: ['How Safe Pay works', [
        ['lock', 'Pay into escrow', 'You pay MotoMart by card, transfer or USSD. The seller can see the money is secured, but can\'t touch it.'],
        ['truck', 'Receive or inspect', 'The seller dispatches, or you inspect the car or part at pickup. Rider tracking for deliveries.'],
        ['check', 'Confirm & release', 'Happy? Tap Confirm and the seller is paid immediately. Not happy? Open a dispute within 48 hours.'],
        ['cash', 'Fair fees', 'Free for buyers. Sellers pay 2.5%, capped at ₦150,000, only when a sale completes.']]],
      verified: ['Verified sellers', [
        ['phone', 'Phone verified', 'Every seller confirms their phone number with an OTP.'],
        ['badge', 'ID verified (NIN)', 'Sellers with the blue badge have matched their National Identity Number.'],
        ['shield', 'CAC dealer', 'Gold badge: registered business. CAC certificate checked by our team.'],
        ['star', 'Trust score', 'Combines verification, ratings from real Safe Pay deals, response time and history. 75+ is excellent.']]],
      safety: ['Safety tips', [
        ['lock', 'Use Safe Pay', 'Never pay a "deposit", "logistics fee" or "clearing fee" outside Safe Pay.'],
        ['pin', 'Meet safely', 'Meet in a busy public place, during the day, or at a known auto market.'],
        ['wrench', 'Inspect first', 'Book a MotoMart inspection or bring your mechanic. Run a VIN check.'],
        ['flag', 'Report', 'Seen something suspicious? Tap Report on the ad. We review within 1 hour.']]]
    };
    var pg = pages[p.topic] || pages.safety;
    view.innerHTML = '<div class="page narrow"><h1 class="page-h">' + esc(pg[0]) + '</h1><div class="help-steps">' + pg[1].map(function (x, i) {
      return '<div class="hstep"><span class="hs-n">' + icon(x[0]) + '</span><div><b>' + (i + 1) + '. ' + esc(x[1]) + '</b><p>' + esc(x[2]) + '</p></div></div>';
    }).join('') + '</div><div class="center"><a class="btn" href="#/search' + (p.topic === 'safepay' ? '?safepay=1' : p.topic === 'verified' ? '?verified=1' : '') + '">Browse ' + (p.topic === 'safepay' ? 'Safe Pay listings' : p.topic === 'verified' ? 'verified sellers' : 'listings') + '</a></div></div>';
  });
})();
