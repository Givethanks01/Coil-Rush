/* MotoMart — State, persistence (localStorage) and demo data seeding.
 * Shared by the marketplace app (/) and the admin panel (/admin/) on the same origin.
 */
window.MM = window.MM || {};

MM.store = (function () {
  var KEY = 'motomart_v1';
  var VERSION = 5;
  var listeners = [];

  /* ---------- deterministic random ---------- */
  function rng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  var R = rng(20261127);
  function pick(a) { return a[Math.floor(R() * a.length)]; }
  function int(a, b) { return Math.floor(a + R() * (b - a + 1)); }
  function chance(p) { return R() < p; }
  function roundPrice(n) {
    if (n >= 1e6) return Math.round(n / 50000) * 50000;
    if (n >= 1e5) return Math.round(n / 5000) * 5000;
    return Math.round(n / 500) * 500;
  }

  var FIRST = ['Tunde', 'Chinedu', 'Bola', 'Kemi', 'Emeka', 'Aisha', 'Segun', 'Ngozi', 'Femi', 'Yetunde', 'Ibrahim', 'Funke', 'Kunle', 'Adaeze', 'Wale', 'Bisi', 'Musa', 'Tola', 'Uche', 'Dayo', 'Sade', 'Gbenga', 'Ifeoma', 'Lanre', 'Toyin', 'Obinna', 'Ronke', 'Sola', 'Halima', 'Jide'];
  var LAST = ['Adeyemi', 'Okafor', 'Balogun', 'Ogunleye', 'Eze', 'Bello', 'Adebayo', 'Nwosu', 'Akinola', 'Ojo', 'Lawal', 'Okeke', 'Afolabi', 'Salami', 'Olawale', 'Ibekwe', 'Oyelaran', 'Sanni', 'Adewale', 'Onuoha'];
  var SHOP_A = ['Royal', 'Kings', 'Prime', 'Topnotch', 'Golden', 'Mega', 'Blessed', 'Grace', 'Elite', 'Trusted', 'Five Star', 'Divine', 'Unique', 'Classic', 'Jubilee'];
  var SHOP_B = { dealer: ['Autos', 'Motors', 'Car Mart', 'Auto Gallery', 'Motor World'], parts_shop: ['Auto Parts', 'Spare Parts Ltd', 'Parts Hub', 'Auto Spares', 'Motor Parts'] };
  var AV = ['#C9A227', '#2E7D5B', '#3B6FB6', '#9B4DCA', '#C2185B', '#E07A2E', '#00897B', '#5C6BC0'];

  function seed() {
    R = rng(20261127);
    var now = Date.now();
    var DAY = 86400000;
    var lgas = MM.LOC.allLgas();
    var sellers = {};
    var sellerList = [];

    /* Sellers: dealers & parts shops pinned to LGAs, plus individuals. */
    var sid = 100;
    lgas.forEach(function (l) {
      var big = l.state === 'lagos' || /ibadan|abeokuta|ota|ifo|obafemi|sagamu|ogbomosho|ijebu ode/i.test(l.name);
      var nDealers = big ? 2 : 1;
      for (var i = 0; i < nDealers; i++) {
        var type = i === 0 ? 'dealer' : 'parts_shop';
        if (!big && chance(0.5)) type = 'parts_shop';
        sellerList.push(mkSeller('S' + (sid++), type, l));
      }
      sellerList.push(mkSeller('S' + (sid++), 'individual', l));
    });
    function mkSeller(id, type, l) {
      var fn = pick(FIRST), ln = pick(LAST);
      var verified = {
        phone: true,
        nin: type !== 'individual' ? chance(0.85) : chance(0.55),
        cac: type !== 'individual' ? chance(0.7) : false
      };
      var s = {
        id: id, type: type, name: fn + ' ' + ln,
        shopName: type === 'individual' ? null : pick(SHOP_A) + ' ' + pick(SHOP_B[type]),
        state: l.state, lga: l.id, area: pick(l.areas),
        verified: verified,
        rating: Math.round((3.6 + R() * 1.4) * 10) / 10,
        reviewsCount: type === 'individual' ? int(0, 9) : int(6, 140),
        deals: type === 'individual' ? int(0, 6) : int(15, 600),
        responseMins: pick([3, 5, 8, 12, 20, 45, 90]),
        joined: now - int(30, 1600) * DAY,
        phone: '080' + int(10000000, 99999999),
        color: pick(AV),
        hub: l.hubs.length && type !== 'individual' && chance(0.6) ? l.hubs[0] : null,
        status: 'active'
      };
      sellers[id] = s;
      return s;
    }

    /* Listings: every LGA gets at least one car, one part, one accessory. */
    var listings = [];
    var lid = 1000;
    var byLga = {};
    sellerList.forEach(function (s) { (byLga[s.state + '/' + s.lga] = byLga[s.state + '/' + s.lga] || []).push(s); });

    lgas.forEach(function (l) {
      var big = l.state === 'lagos' || /ibadan|abeokuta|ota|ifo|obafemi|sagamu|ogbomosho|ijebu ode/i.test(l.name);
      var local = byLga[l.state + '/' + l.id];
      var dealer = local.filter(function (s) { return s.type === 'dealer'; })[0] || local[0];
      var shop = local.filter(function (s) { return s.type === 'parts_shop'; })[0] || local[0];
      var indiv = local.filter(function (s) { return s.type === 'individual'; })[0] || local[0];
      var plan = ['car', 'part', 'accessory'];
      var extra = big ? int(3, 5) : int(0, 2);
      for (var i = 0; i < extra; i++) plan.push(pick(['car', 'car', 'part', 'part', 'accessory']));
      plan.forEach(function (type) {
        var seller = type === 'car' ? (chance(0.65) ? dealer : indiv) : (chance(0.75) ? shop : indiv);
        listings.push(mkListing('L' + (lid++), type, seller, l));
      });
    });

    function mkListing(id, type, s, l) {
      var base = {
        id: id, type: type, sellerId: s.id, state: l.state, lga: l.id,
        area: s.lga === l.id ? s.area : pick(l.areas),
        createdAt: now - Math.floor(R() * 40 * DAY) - int(0, 3600000),
        views: int(12, 2400), saves: int(0, 60), chatsCount: int(0, 35),
        status: 'active', boost: null, negotiable: chance(0.8),
        safePay: s.verified.nin ? chance(0.85) : chance(0.35)
      };
      if (type === 'car') {
        var mk = pick(MM.CAT.makes);
        var md = pick(mk.models);
        var cond = pick(['foreign_used', 'foreign_used', 'foreign_used', 'nigerian_used', 'nigerian_used', 'brand_new']);
        if (cond === 'brand_new' && !md.n) cond = 'foreign_used';
        if (cond === 'foreign_used' && md.local) cond = 'nigerian_used';
        var anchors = Object.keys(md.p).map(Number);
        var lo = Math.max(md.y[0], Math.min.apply(null, anchors) - 1);
        var hi = Math.min(md.y[1], Math.max.apply(null, anchors) + 1, 2024);
        var year = cond === 'brand_new' ? int(2025, 2026) : int(lo, Math.max(lo, hi));
        if (cond === 'nigerian_used' && !md.local) year = Math.min(year, int(lo, Math.max(lo, hi - 3)));
        var age = 2026 - year;
        var price = MM.CAT.carPrice(md, year, cond) * (0.92 + R() * 0.16);
        var mileage = cond === 'brand_new' ? int(0, 50) : int(Math.max(18000, age * 9000), age * 21000 + 25000);
        var engine = pick(md.eng);
        var color = pick(MM.CAT.colors);
        var trans = /Hilux|Mustang/.test(md.m) && chance(0.3) ? 'Manual' : 'Automatic';
        var phg = MM.CAT.PH[md.ph];
        var photos = [];
        for (var p = 0; p < Math.min(3, phg.length); p++) photos.push(MM.CAT.photo(md.ph, p + int(0, 3)));
        photos.push(MM.CAT.photo('engineBay', 0));
        photos.push(MM.CAT.photo('garage', 0));
        return Object.assign(base, {
          title: year + ' ' + mk.make + ' ' + md.m + (chance(0.3) ? ' ' + pick(['LE', 'XLE', 'Sport', 'Limited', 'EX', 'SE', 'Full Option']) : ''),
          make: mk.make, model: md.m, year: year, body: md.body, condition: cond,
          price: roundPrice(price), mileage: mileage, engine: engine, transmission: trans,
          fuel: /Diesel/.test(engine) ? 'Diesel' : 'Petrol', color: color,
          vin: fakeVin(mk.make, year),
          dutyPaid: cond === 'nigerian_used' ? true : chance(0.8),
          accidentFree: chance(0.75),
          registered: cond === 'nigerian_used',
          photos: dedupe(photos),
          delivery: { pickup: true, dispatch: chance(0.3) },
          description: carDesc(mk.make, md.m, year, cond, color, trans, mileage)
        });
      }
      var cats = type === 'part' ? MM.CAT.partCats : MM.CAT.accCats;
      var cat = pick(cats);
      var it = pick(cat.items);
      var pcond = type === 'part' ? pick(['new', 'new', 'foreign_used', 'foreign_used', 'refurbished', 'nigerian_used']) : (chance(0.9) ? 'new' : 'foreign_used');
      var pprice = it[1] + R() * (it[2] - it[1]);
      if (pcond !== 'new') pprice *= 0.7;
      var listing = Object.assign(base, {
        category: cat.id, item: it[0], condition: pcond,
        brand: type === 'part' ? pick(MM.CAT.partBrands) : null,
        price: roundPrice(pprice),
        photos: [MM.CAT.photo(it[3], int(0, 2)), MM.CAT.photo(cat.ph, 1)],
        delivery: { pickup: true, dispatch: chance(0.8) }
      });
      listing.photos = dedupe(listing.photos);
      if (type === 'part') {
        var POPULAR = [['Toyota', 'Camry'], ['Toyota', 'Corolla'], ['Toyota', 'Highlander'], ['Toyota', 'Sienna'], ['Toyota', 'RAV4'], ['Toyota', 'Venza'], ['Lexus', 'RX 350'], ['Lexus', 'ES 350'], ['Honda', 'Accord'], ['Honda', 'CR-V'], ['Mercedes-Benz', 'C300'], ['Hyundai', 'Elantra'], ['Kia', 'Sorento'], ['Ford', 'Explorer']];
        var mk2, md2;
        if (chance(0.65)) { var pp = pick(POPULAR); mk2 = MM.CAT.makes.filter(function (m) { return m.make === pp[0]; })[0]; md2 = MM.CAT.model(pp[0], pp[1]); }
        else { mk2 = pick(MM.CAT.makes.slice(0, 9)); md2 = pick(mk2.models); }
        var from = int(Math.max(md2.y[0], 2006), Math.max(md2.y[0], Math.min(2016, md2.y[1] - 3)));
        var to = Math.min(md2.y[1], from + int(3, 7));
        listing.compat = [{ make: mk2.make, model: md2.m, from: from, to: to }];
        var sib = mk2.models.filter(function (x) { return x.m !== md2.m && x.body === md2.body; })[0];
        if (sib && chance(0.4) && !/bumper|door|bonnet|mirror|grille|lamp/i.test(it[0])) {
          listing.compat.push({ make: mk2.make, model: sib.m, from: Math.max(from, sib.y[0]), to: Math.min(to, sib.y[1]) });
        }
        listing.title = it[0] + ' — ' + mk2.make + ' ' + md2.m + ' ' + from + '–' + to;
        listing.description = it[0] + ' for ' + mk2.make + ' ' + md2.m + ' (' + from + '–' + to + '). ' +
          (pcond === 'new' ? 'Brand new in box, ' + listing.brand + '.' : 'Clean ' + MM.CAT.condLabel(pcond).toLowerCase() + ' part, tested and working.') +
          ' Warranty: ' + (pcond === 'new' ? '3 months' : '2 weeks fitting warranty') + '. Bring your old part for comparison if not sure.';
      } else if (it[4] === 'tyre') {
        var sizes = ['205/55 R16', '215/55 R17', '225/65 R17', '235/60 R18', '245/60 R18', '265/65 R17', '235/55 R20', '225/45 R18'];
        listing.tyreSize = pick(sizes);
        listing.title = it[0].replace('(set of 4)', listing.tyreSize + ' (set of 4)');
        listing.compat = 'tyre';
        listing.description = 'Size ' + listing.tyreSize + '. ' + (pcond === 'new' ? 'Brand new, 2026 manufacturing date. Free fitting and balancing at our shop.' : 'Tokunbo tyres with 80% tread left.');
      } else {
        listing.compat = 'universal';
        listing.title = it[0];
        listing.description = it[0] + '. ' + (pcond === 'new' ? 'Brand new, original packaging.' : 'Fairly used, working perfectly.') + ' Fits most cars. Installation available on request.';
      }
      return listing;
    }

    function carDesc(make, model, year, cond, color, trans, mileage) {
      var c = MM.CAT.condLabel(cond);
      var lines = [
        c + ' ' + year + ' ' + make + ' ' + model + ', ' + color.toLowerCase() + ', ' + trans.toLowerCase() + '.',
        cond === 'brand_new' ? 'Zero mileage, full manufacturer warranty.' : 'Mileage: ' + mileage.toLocaleString() + ' km. ' + pick(['Very clean interior.', 'Thumb-start, reverse camera.', 'Leather seats, sunroof.', 'Cold AC, no issues.', 'Engine and gear perfect.']),
        cond === 'nigerian_used' ? pick(['First body, buy and drive.', 'Registered, all papers complete.', 'Neatly used by one owner.']) : 'Customs duty fully paid. Papers available for verification.',
        'Inspection welcome. Safe Pay accepted.'
      ];
      return lines.join(' ');
    }

    function dedupe(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }

    /* Boosts on a slice of listings so homepage has Featured/Top. */
    listings.forEach(function (x) {
      var r = R();
      if (r < 0.06) x.boost = { plan: 'top', until: now + 10 * DAY };
      else if (r < 0.16) x.boost = { plan: 'featured', until: now + 5 * DAY };
    });

    /* Reviews (only from completed Safe Pay deals or confirmed chats). */
    var reviewTexts = [
      'Car was exactly as described. Inspection report matched. Smooth Safe Pay.',
      'Fast delivery to my area. Original part, fits perfectly.',
      'Seller was patient, allowed my mechanic to check everything.',
      'Good price and honest seller. Will buy again.',
      'Item came a day late but seller kept me updated.',
      'Very professional. Papers were complete.',
      'Part worked but packaging was poor.'
    ];
    var reviews = [];
    sellerList.forEach(function (s) {
      var n = Math.min(4, s.reviewsCount);
      for (var i = 0; i < n; i++) {
        reviews.push({
          id: 'R' + s.id + i, sellerId: s.id, author: pick(FIRST) + ' ' + pick(LAST).charAt(0) + '.',
          rating: Math.max(3, Math.min(5, Math.round(s.rating + (R() - 0.5)))), text: pick(reviewTexts),
          ts: now - int(1, 200) * DAY, verifiedDeal: true
        });
      }
    });

    var me = {
      id: 'ME', name: 'Demo User', phone: '', email: '',
      verified: { phone: false, nin: false, cac: false },
      state: 'lagos', lga: 'ikeja', area: 'Allen Avenue', lang: 'en', joined: now
    };
    sellers.ME = {
      id: 'ME', type: 'individual', name: 'Demo User', shopName: null, state: 'lagos', lga: 'ikeja', area: 'Allen Avenue',
      verified: me.verified, rating: 0, reviewsCount: 0, deals: 0, responseMins: 5, joined: now, phone: '08000000000', color: '#C9A227', status: 'active'
    };

    /* Two of "my" listings + incoming offers so the seller dashboard has life. */
    var mine1 = mkListing('L' + (lid++), 'car', sellers.ME, MM.LOC.lga('lagos', 'ikeja'));
    mine1.sellerId = 'ME'; mine1.views = 342; mine1.chatsCount = 6; mine1.createdAt = now - 4 * DAY; mine1.safePay = true;
    var mine2 = mkListing('L' + (lid++), 'accessory', sellers.ME, MM.LOC.lga('lagos', 'ikeja'));
    mine2.sellerId = 'ME'; mine2.views = 88; mine2.createdAt = now - 2 * DAY; mine2.safePay = true;
    listings.push(mine1, mine2);

    var offers = [
      { id: 'O1', listingId: mine1.id, buyerId: sellerList[5].id, sellerId: 'ME', amount: roundPrice(mine1.price * 0.88), status: 'pending', ts: now - 3 * 3600000, history: [] },
      { id: 'O2', listingId: mine2.id, buyerId: sellerList[9].id, sellerId: 'ME', amount: roundPrice(mine2.price * 0.93), status: 'pending', ts: now - 50 * 60000, history: [] }
    ];

    /* Admin queues: a few scam reports & dealer verification requests. */
    var reports = [
      { id: 'RP1', listingId: listings[7].id, reason: 'Price too good to be true', details: 'Seller asked for "logistics fee" before inspection.', ts: now - 5 * 3600000, status: 'open', by: 'User 3321' },
      { id: 'RP2', listingId: listings[40].id, reason: 'Fake or stolen photos', details: 'Same photos posted under another seller in Ibadan.', ts: now - 26 * 3600000, status: 'open', by: 'User 1187' },
      { id: 'RP3', listingId: listings[91].id, reason: 'Seller unreachable', details: 'Number switched off after I paid deposit outside Safe Pay.', ts: now - 2 * DAY, status: 'open', by: 'User 8820' }
    ];
    var verifyReqs = sellerList.filter(function (s) { return s.type !== 'individual' && !s.verified.cac; }).slice(0, 6).map(function (s, i) {
      return { id: 'V' + i, sellerId: s.id, kind: 'cac', doc: 'RC-' + int(100000, 1999999), ts: now - int(1, 72) * 3600000, status: 'pending' };
    });

    /* Some historical Safe Pay orders for admin revenue view. */
    var orders = [];
    for (var o = 0; o < 24; o++) {
      var L0 = listings[int(0, listings.length - 3)];
      var comm = Math.min(MM.CAT.SAFEPAY_CAP, Math.round(L0.price * MM.CAT.SAFEPAY_RATE));
      var st = pick(['released', 'released', 'released', 'delivered', 'dispatched', 'paid', 'disputed']);
      orders.push({
        id: 'MM' + (52000 + o), listingId: L0.id, buyerId: 'B' + int(1000, 9999), sellerId: L0.sellerId,
        amount: L0.price, deliveryFee: L0.type === 'car' ? 0 : 3000, commission: comm, status: st,
        ts: now - int(1, 30) * DAY, timeline: [{ status: 'paid', ts: now - 30 * DAY }], deliveryMode: L0.type === 'car' ? 'pickup' : 'dispatch'
      });
    }

    return {
      version: VERSION, seededAt: now,
      user: me, sellers: sellers, listings: listings, reviews: reviews,
      favorites: [], savedSearches: [], garage: [], activeCar: null,
      chats: [], offers: offers, orders: orders, notifications: [
        { id: 'N0', ts: now - 60000, kind: 'welcome', text: 'Welcome to MotoMart! Add your car to My Garage to see parts that fit it.', link: '#/garage', read: false },
        { id: 'N1', ts: now - 50 * 60000, kind: 'offer', text: 'New offer on your ad "' + mine2.title + '"', link: '#/dashboard', read: false }
      ],
      reports: reports, verifyReqs: verifyReqs, inspections: [], vinReports: [], boosts: [
        { id: 'BST1', listingId: listings[3].id, plan: 'featured', amount: 5000, ts: now - 3 * DAY },
        { id: 'BST2', listingId: listings[12].id, plan: 'top', amount: 12000, ts: now - 6 * DAY },
        { id: 'BST3', listingId: listings[30].id, plan: 'bump', amount: 1500, ts: now - DAY }
      ],
      recent: [], adminLog: [], seq: 1
    };
  }

  function fakeVin(make, year) {
    var wmi = { 'Toyota': '4T1', 'Lexus': '2T2', 'Honda': '1HG', 'Mercedes-Benz': 'WDD', 'BMW': 'WBA', 'Hyundai': '5NP', 'Kia': 'KNA', 'Ford': '1FM', 'Nissan': '1N4', 'Peugeot': 'VF3', 'Volkswagen': 'WVW', 'Land Rover': 'SAL', 'Audi': 'WAU', 'Innoson': 'LVV' }[make] || 'XXX';
    var chars = 'ABCDEFGHJKLMNPRSTUVWXYZ0123456789';
    var mid = ''; for (var i = 0; i < 6; i++) mid += chars.charAt(Math.floor(R() * chars.length));
    var yc = 'ABCDEFGHJKLMNPRST'.charAt(year - 2010) || String(year - 2000);
    var tail = ''; for (var j = 0; j < 7; j++) tail += j < 1 ? chars.charAt(Math.floor(R() * 23)) : String(Math.floor(R() * 10));
    return (wmi + mid + 'X' + yc + tail).slice(0, 17);
  }

  /* ---------- persistence ---------- */
  var state = null;

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var s = JSON.parse(raw);
        if (s && s.version === VERSION) { state = s; return state; }
      }
    } catch (e) { /* storage unavailable or corrupt → reseed */ }
    state = seed();
    save();
    return state;
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) {
      // Quota hit (likely uploaded photos): drop data-URL photos from oldest own listings and retry once.
      try {
        state.listings.forEach(function (l) { if (l.sellerId === 'ME') l.photos = l.photos.filter(function (p) { return p.indexOf('data:') !== 0; }); });
        localStorage.setItem(KEY, JSON.stringify(state));
      } catch (e2) { /* run in-memory only */ }
    }
    listeners.forEach(function (fn) { try { fn(state); } catch (e) { } });
  }

  function reset() { try { localStorage.removeItem(KEY); } catch (e) { } return load(); }

  function uid(prefix) { state.seq = (state.seq || 1) + 1; return (prefix || 'X') + Date.now().toString(36) + state.seq; }

  /* ---------- helpers shared by app & admin ---------- */
  function listing(id) { for (var i = 0; i < state.listings.length; i++) if (state.listings[i].id === id) return state.listings[i]; return null; }
  function seller(id) { return state.sellers[id] || { id: id, name: 'MotoMart buyer', verified: {}, rating: 0, reviewsCount: 0, deals: 0, color: '#666', type: 'individual', state: 'lagos', lga: 'ikeja' }; }

  function trustScore(s) {
    if (!s) return 0;
    var v = s.verified || {};
    var score = 30 + (v.phone ? 10 : 0) + (v.nin ? 20 : 0) + (v.cac ? 10 : 0);
    score += Math.min(15, Math.round((s.rating || 0) * 3));
    score += Math.min(10, Math.round(Math.log10((s.deals || 0) + 1) * 4));
    score += (s.responseMins || 99) <= 15 ? 5 : 0;
    if (s.status === 'suspended') score = 5;
    return Math.max(0, Math.min(100, score));
  }

  function commission(amount) { return Math.min(MM.CAT.SAFEPAY_CAP, Math.round(amount * MM.CAT.SAFEPAY_RATE)); }

  function fits(l, car) {
    if (!car || !l) return null;
    if (l.type === 'car') return null;
    if (l.compat === 'universal') return 'universal';
    if (l.compat === 'tyre') {
      var md = MM.CAT.model(car.make, car.model);
      return md && md.tyre === l.tyreSize ? 'yes' : 'no';
    }
    if (Array.isArray(l.compat)) {
      for (var i = 0; i < l.compat.length; i++) {
        var c = l.compat[i];
        if (c.make === car.make && c.model === car.model && car.year >= c.from && car.year <= c.to) return 'yes';
      }
      return 'no';
    }
    return null;
  }

  function activeCar() {
    if (!state.activeCar) return null;
    for (var i = 0; i < state.garage.length; i++) if (state.garage[i].id === state.activeCar) return state.garage[i];
    return null;
  }

  function notify(text, link, kind) {
    state.notifications.unshift({ id: uid('N'), ts: Date.now(), kind: kind || 'info', text: text, link: link || '', read: false });
    state.notifications = state.notifications.slice(0, 80);
  }

  return {
    get state() { return state; },
    load: load, save: save, reset: reset, uid: uid,
    listing: listing, seller: seller, trustScore: trustScore, commission: commission,
    fits: fits, activeCar: activeCar, notify: notify,
    onChange: function (fn) { listeners.push(fn); },
    KEY: KEY
  };
})();
