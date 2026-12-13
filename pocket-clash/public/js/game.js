/* Pocket Clash — game controller. */
(function () {
  'use strict';
  var P = window.PCPhysics, Rules = window.PCRules, AI = window.PCAI, Audio = window.PCAudio, NET = window.PCNet;
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };

  // ---------------------------------------------------------------- profile & economy
  var FX = window.PCFX, CH = window.PCChallenges;
  // [id, name, price in coins, level needed] — cosmetic only, every cue plays the same
  var CUE_SHOP = [['classic', 'Classic', 0, 1], ['maple', 'Maple', 300, 1], ['ebony', 'Ebony Gold', 900, 2], ['neon', 'Neon', 1800, 4], ['carbon', 'Carbon', 3500, 6], ['dragon', 'Dragon', 7500, 9]];
  var FELT_SHOP = [['royal', 'Royal Blue', 0, 1], ['emerald', 'Emerald', 0, 1], ['crimson', 'Crimson', 600, 2], ['charcoal', 'Charcoal', 900, 3], ['violet', 'Violet', 1500, 5], ['tournament', 'Tournament', 3000, 7]];
  var CAT = window.PCCatalog, PF = window.PCPlatform;
  // Season Pass exclusives: earned, never sold for coins (price -1, 5th field says where from)
  CAT.EXCLUSIVE.cues.forEach(function (e) { CUE_SHOP.push([e[0], e[1], -1, 1, e[2]]); });
  CAT.EXCLUSIVE.felts.forEach(function (e) { FELT_SHOP.push([e[0], e[1], -1, 1, e[2]]); });
  var FRAME_SHOP = [['f-walnut', 'Walnut & Brass', 0, 1], ['f-oak', 'Golden Oak', 300, 1], ['f-ebony', 'Ebony Chrome', 800, 2], ['f-mahogany', 'Mahogany Gold', 1600, 3], ['f-rosewood', 'Rosewood', 2400, 5], ['f-arctic', 'Arctic Lacquer', 3500, 6], ['f-neon', 'Neon Night', 6000, 8]];
  var VENUES = [
    { id: 'pub', name: 'The Corner Pub', desc: 'Friendly locals, sticky floors. Free to play.', fee: 0, prize: 60, ai: 1, rival: 'Dusty Jo', felt: 'royal', frame: 'f-oak', balls: ['#f2c12e', '#d8262b', '#111'], bg: 'linear-gradient(135deg,#3b2414,#1d120a)' },
    { id: 'backroom', name: 'The Back Room', desc: 'Cash games under one bare bulb. The Hustler doesn’t miss easy ones.', fee: 100, prize: 250, ai: 2, rival: 'Slick Vinnie', felt: 'emerald', frame: 'f-ebony', balls: ['#1f4fc4', '#f07c1a', '#138a46'], bg: 'linear-gradient(135deg,#14254a,#0a1226)', level: 1 },
    { id: 'velvet', name: 'Velvet Club', desc: 'Red leather and high rollers. Master-level opponent.', fee: 400, prize: 1000, ai: 3, rival: 'The Countess', felt: 'crimson', frame: 'f-mahogany', balls: ['#5b2a86', '#d8262b', '#f2c12e'], bg: 'linear-gradient(135deg,#4a0f1d,#22060d)', level: 2 },
    { id: 'grand', name: 'The Grand Hall', desc: 'Championship table, short aim guide. Only the best walk out richer.', fee: 1500, prize: 4000, ai: 3, rival: 'Iron Mae', felt: 'tournament', frame: 'f-rosewood', short: true, balls: ['#111', '#f2c12e', '#1f4fc4'], bg: 'linear-gradient(135deg,#0f3f37,#06201c)', level: 4 }
  ];
  var EMOTES = ['Nice shot!', 'Good game', 'Unlucky!', 'Wow!', 'Thanks!', 'Oops', 'Hurry up 😅', 'Well played', '🔥', '😂', '😮', '👏'];

  var profile = loadProfile();
  function loadProfile() {
    var d = { name: 'Player' + Math.floor(100 + Math.random() * 900), xp: 0, rating: 1000, games: 0, wins: 0, streak: 0, bestStreak: 0, bestBreak: 0, cue: 'classic', felt: 'royal', frame: 'f-walnut', sound: true, guide: 'easy', mode: '8ball', aiLevel: 2, coins: 500, owned: ['classic', 'royal', 'emerald'], stars: {}, daily: '', dailyStreak: 0, trickShots: 0, music: 0, noAds: false, pass: null, applied: [], skus: [], adDay: '', adN: 0, savedAt: 0 };
    try { var s = JSON.parse(localStorage.getItem('pc_profile_v1')); if (s) for (var k in s) d[k] = s[k]; } catch (e) { /* ignore */ }
    if (d.guide !== 'easy' && d.guide !== 'hard') d.guide = d.guide === 'short' ? 'hard' : 'easy';
    if (!d.owned) d.owned = ['classic', 'royal', 'emerald'];
    // royal blue became the house cloth: move players still on the old default over once
    if (!d.blueDefault) { if (d.felt === 'emerald') d.felt = 'royal'; if (d.owned.indexOf('royal') < 0) d.owned.push('royal'); d.blueDefault = true; }
    if (d.owned.indexOf(d.cue) < 0) d.owned.push(d.cue);
    if (d.owned.indexOf(d.felt) < 0) d.owned.push(d.felt);
    if (!d.frame) d.frame = 'f-walnut';
    if (d.owned.indexOf(d.frame) < 0) d.owned.push(d.frame);
    return d;
  }
  function saveProfile() {
    profile.savedAt = Date.now();
    try { localStorage.setItem('pc_profile_v1', JSON.stringify(profile)); } catch (e) { /* ignore */ }
    if (PF) PF.cloud.push(profile);
  }
  function level(xp) { return Math.floor(Math.sqrt((xp || 0) / 60)) + 1; }
  function levelXp(l) { return (l - 1) * (l - 1) * 60; }
  function fmt(n) { return Number(n).toLocaleString('en-US'); }
  function coinHtml(n) { return '<span class="price"><span class="coin"></span>' + fmt(n) + '</span>'; }
  function addCoins(n) {
    profile.coins = Math.max(0, (profile.coins || 0) + n); saveProfile();
    var el = $('#btn-coins'); el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
    countTo($('#home-coins'), profile.coins);
  }
  function countTo(el, to) {
    var from = +(el.dataset.v || to), t0 = performance.now();
    el.dataset.v = to;
    (function step(now) {
      var k = Math.min(1, (now - t0) / 700);
      el.textContent = fmt(Math.round(from + (to - from) * k));
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }
  function today() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  Audio.enabled = profile.sound;

  // ---------------------------------------------------------------- screens
  function show(id) { $$('.screen').forEach(function (s) { s.classList.toggle('active', s.id === id); }); }
  function modal(id, on) { $('#' + id).classList.toggle('hidden', !on); }
  var toastT = null;
  // notifications live in a Dynamic-Island-style capsule: it grows out of a small black pill
  // at the top of the screen, shows an icon and the message, then shrinks back and fades
  var ISLAND_ICON = { foul: '!', good: '✓', call: '🎱', chat: '💬', music: '♪' };
  function toast(text, cls, ms) {
    var t = $('#toast'), k = cls || '';
    var lead = /^(\p{Extended_Pictographic}|🎱|🔒)\s*/u.exec(text), ic = ISLAND_ICON[k] || '●';
    if (lead) { ic = lead[1]; text = text.slice(lead[0].length); }
    t.innerHTML = '<span class="di-ic"></span><span class="di-tx"></span>';
    t.firstChild.textContent = ic; t.lastChild.textContent = text;
    t.className = 'toast ' + k;
    void t.offsetWidth;
    t.className = 'toast show ' + k;
    document.body.classList.add('di-on');
    clearTimeout(toastT); toastT = setTimeout(function () { t.className = 'toast ' + k; document.body.classList.remove('di-on'); }, ms || 2200);
  }

  // competitive ranks from rating
  var TIERS = [['Bronze', 0, '#d08b4f'], ['Silver', 950, '#cfd8e0'], ['Gold', 1100, '#f5c542'], ['Platinum', 1250, '#7fe0d6'], ['Diamond', 1400, '#8fb8ff'], ['Master', 1550, '#d08bff'], ['Grand Master', 1700, '#ff6b6b']];
  function rankOf(r) {
    var i = 0; while (i + 1 < TIERS.length && r >= TIERS[i + 1][1]) i++;
    var lo = TIERS[i][1], hi = i + 1 < TIERS.length ? TIERS[i + 1][1] : lo + 200;
    return { i: i, name: TIERS[i][0], color: TIERS[i][2], pct: Math.max(0, Math.min(1, (r - lo) / (hi - lo))), next: i + 1 < TIERS.length ? TIERS[i + 1][0] : null };
  }
  function rankHtml(r) { var k = rankOf(r); return '<span class="rank" style="--rk:' + k.color + '"><i></i>' + k.name + '</span>'; }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function rivalSays(list, chance) {
    if (G.kind !== 'ai' || !G.venue || Math.random() > (chance || 1)) return;
    setTimeout(function () { var l = pick(list); bubble(1, l); if (typeof chatLog === 'function') chatLog(1, l); }, 700);
  }
  function totalStars() { var n = 0; for (var k in profile.stars) n += profile.stars[k]; return n; }

  function refreshHome() {
    $('#home-level').innerHTML = rankHtml(profile.rating) + ' Lv ' + level(profile.xp);
    $('#home-avatar').textContent = profile.name.charAt(0).toUpperCase();
    var hc = $('#home-coins'); hc.textContent = fmt(profile.coins); hc.dataset.v = profile.coins;
    $('#home-stats').textContent = profile.name + ' · Rating ' + profile.rating + ' · ' + profile.wins + '/' + profile.games + ' wins' + (profile.streak > 1 ? ' · 🔥 ' + profile.streak + ' streak' : '');
    $$('#modes .mode').forEach(function (b) { b.classList.toggle('active', b.dataset.mode === profile.mode); });
    $$('#guide-pick button').forEach(function (b) { b.classList.toggle('active', b.dataset.g === profile.guide); });
    $('#trick-sub').textContent = CH.LEVELS.length + ' levels · ' + totalStars() + '/' + CH.LEVELS.length * 3 + ' ★';
    $('#daily').classList.toggle('hidden', profile.daily === today());
    $('#pass-dot').classList.toggle('hidden', !passClaimable());
    $('#daily-sub').textContent = 'Day ' + (Math.min(7, (profile.dailyStreak || 0) + 1)) + ' · ' + dailyAmount() + ' coins';
    var lv = level(profile.xp);
    $('#venues').innerHTML = VENUES.map(function (v, i) {
      var locked = v.level && lv < v.level;
      var balls = v.balls.map(function (c, k) { return '<i style="background:' + c + ';left:' + (22 + k * 30) + 'px;top:' + (30 + (k % 2) * 16) + 'px"></i>'; }).join('');
      var fr = window.PCRender.FRAMES[v.frame], mt = window.PCRender.METALS[fr.metal];
      var railCss = '--wood:linear-gradient(180deg,' + fr.wood[0] + ',' + fr.wood[1] + ' 60%,' + fr.wood[2] + ');--metal:radial-gradient(circle at 35% 30%,' + mt[0] + ',' + mt[1] + ' 50%,' + mt[2] + ')';
      return '<button class="venue' + (locked ? ' locked' : '') + '" data-v="' + i + '"><div class="art" style="background:' + v.bg + '">' + balls + (locked ? '<span class="lock">🔒 Level ' + v.level + '</span>' : '') + '</div><div class="rail" style="' + railCss + '"></div>' +
        '<div class="info"><b>' + v.name + '</b><small>vs ' + AI.LEVELS[v.ai].name + '</small>' +
        '<div class="stake"><span>' + (v.fee ? '<span class="coin"></span>' + fmt(v.fee) : 'FREE') + '</span><span>→ <span class="coin"></span>' + fmt(v.prize) + '</span></div></div></button>';
    }).join('');
    $$('#venues .venue').forEach(function (b) { b.onclick = function () { openVenue(+b.dataset.v); }; });
  }
  function setGuide(m) {
    profile.guide = m; saveProfile(); Audio.ui();
    $$('#guide-pick button').forEach(function (b) { b.classList.toggle('active', b.dataset.g === m); });
  }
  $$('#guide-pick button').forEach(function (b) { b.onclick = function () { setGuide(b.dataset.g); }; });
  function dailyAmount() { return 100 + Math.min(6, profile.dailyStreak || 0) * 50; }

  $$('#modes .mode').forEach(function (b) {
    b.onclick = function () { profile.mode = b.dataset.mode; saveProfile(); refreshHome(); Audio.ui(); };
  });
  $('#btn-local').onclick = function () { Audio.unlock(); G.venue = null; startLocal('local'); };
  $('#btn-online').onclick = function () { Audio.unlock(); openLobby(); };
  $('#btn-howto').onclick = function () { modal('howto', true); };
  $('#btn-profile').onclick = function () { openProfile(); };
  $('#btn-shop').onclick = function () { Audio.unlock(); openStore(); };
  $('#btn-coins').onclick = function () { Audio.unlock(); openStore(); };
  $('#btn-pass').onclick = function () { Audio.unlock(); openPass(); };
  $('#btn-trick').onclick = function () { Audio.unlock(); openLevels(); };
  $('#daily').onclick = function () {
    Audio.unlock();
    var y = new Date(); y.setDate(y.getDate() - 1);
    var yesterday = y.getFullYear() + '-' + (y.getMonth() + 1) + '-' + y.getDate();
    profile.dailyStreak = profile.daily === yesterday ? (profile.dailyStreak || 0) + 1 : 0;
    var amt = dailyAmount();
    profile.daily = today(); addPassXp(20); saveProfile();
    addCoins(amt); Audio.coin(6); FX.confetti(1600);
    toast('+' + amt + ' coins! Come back tomorrow for more', 'good', 2600);
    refreshHome();
  };
  $$('[data-close]').forEach(function (b) { b.onclick = function () { b.closest('.modal').classList.add('hidden'); refreshHome(); }; });
  $$('[data-back]').forEach(function (b) { b.onclick = function () { NET.send({ t: 'cancel' }); show('home'); refreshHome(); }; });

  function openVenue(i) {
    var v = VENUES[i], lv = level(profile.xp);
    if (v.level && lv < v.level) { toast('Reach level ' + v.level + ' to play here'); return; }
    Audio.ui();
    $('#vm-art').style.background = v.bg;
    $('#vm-art').innerHTML = v.balls.map(function (c, k) { return '<i style="position:absolute;width:34px;height:34px;border-radius:50%;background:' + c + ';left:' + (30 + k * 46) + '%;top:' + (30 + (k % 2) * 22) + '%;box-shadow:0 4px 8px #0009, inset -4px -4px 7px #0006, inset 4px 4px 7px #fff5"></i>'; }).join('');
    $('#vm-name').textContent = v.name;
    $('#vm-desc').textContent = v.desc + ' Game: ' + Rules.MODES[profile.mode].label + '.';
    $('#vm-fee').innerHTML = v.fee ? '<span class="coin"></span>' + fmt(v.fee) : 'Free';
    $('#vm-prize').innerHTML = '<span class="coin"></span>' + fmt(v.prize);
    $('#vm-go').onclick = function () {
      if (profile.coins < v.fee) { toast('Not enough coins. Win at the Corner Pub or try Trick Shots', 'foul', 3000); return; }
      modal('venue-modal', false);
      if (v.fee) { addCoins(-v.fee); Audio.coin(2); }
      G.venue = v; profile.aiLevel = v.ai; saveProfile();
      G.match = { target: 2, score: [0, 0], frame: 1 };
      startLocal('ai');
      setTimeout(function () { FX.callout('Race to 2', 'vs ' + v.rival, 'cool'); }, 300);
    };
    modal('venue-modal', true);
  }

  function openLevels() {
    var grid = $('#level-grid');
    grid.innerHTML = CH.LEVELS.map(function (lv, i) {
      var st = profile.stars[i] || 0, locked = i > 0 && !profile.stars[i - 1] && !st;
      var stars = [1, 2, 3].map(function (k) { return k <= st ? '★' : '<span class="off">★</span>'; }).join('');
      return '<button class="lvl' + (locked ? ' locked' : '') + '" data-l="' + i + '"><b>' + (i + 1) + '</b><small>' + lv.name + '</small><span class="st">' + stars + '</span></button>';
    }).join('');
    $$('#level-grid .lvl').forEach(function (b) {
      b.onclick = function () {
        if (b.classList.contains('locked')) { toast('Clear the previous level first'); return; }
        modal('levels', false); startTrick(+b.dataset.l);
      };
    });
    modal('levels', true);
  }

  function openProfile(shop) {
    $('#p-name').value = profile.name;
    $('#p-name').oninput = function () { profile.name = $('#p-name').value.replace(/[^\p{L}\p{N} _.\-]/gu, '').slice(0, 16) || 'Player'; saveProfile(); };
    var lv = level(profile.xp);
    $('#p-stats').innerHTML = [
      ['Level', lv], ['Coins', fmt(profile.coins)], ['Rating', profile.rating], ['Win rate', profile.games ? Math.round(100 * profile.wins / profile.games) + '%' : '–'],
      ['Best streak', profile.bestStreak], ['Trick stars', totalStars()]
    ].map(function (s) { return '<div><b>' + s[1] + '</b>' + s[0] + '</div>'; }).join('');
    var a = levelXp(lv), b = levelXp(lv + 1);
    $('#p-xp').style.width = Math.round(100 * (profile.xp - a) / (b - a)) + '%';
    function swatches(el, list, key, colorOf) {
      el.innerHTML = '';
      list.forEach(function (it) {
        var d = document.createElement('button');
        var owned = profile.owned.indexOf(it[0]) >= 0, excl = it[2] < 0, locked = !owned && !excl && lv < it[3];
        d.className = 'swatch' + (profile[key] === it[0] ? ' sel' : '') + (locked ? ' locked' : '');
        d.innerHTML = '<div class="sw" style="background:' + colorOf(it[0]) + '"></div>' + it[1] + '<br>' +
          (owned ? '<small>' + (profile[key] === it[0] ? 'Equipped' : 'Owned') + '</small>' : excl ? '<small class="excl">🎟 ' + it[4] + '</small>' : locked ? '<small>🔒 Level ' + it[3] + '</small>' : coinHtml(it[2]));
        if (excl && !owned) d.classList.add('exclusive');
        d.onclick = function () {
          if (owned) { profile[key] = it[0]; saveProfile(); Audio.ui(); openProfile(shop); return; }
          if (excl) { modal('profile', false); openPass(); return; }
          if (locked) return toast('Unlocks at level ' + it[3]);
          if (profile.coins < it[2]) { Audio.foul(); return toast('Need ' + fmt(it[2] - profile.coins) + ' more coins', 'foul'); }
          addCoins(-it[2]); profile.owned.push(it[0]); profile[key] = it[0]; saveProfile();
          Audio.coin(4); toast('Unlocked ' + it[1] + '!', 'good'); openProfile(shop);
        };
        el.appendChild(d);
      });
    }
    swatches($('#p-cues'), CUE_SHOP, 'cue', function (k) { var c = window.PCRender.CUES[k]; return 'linear-gradient(90deg,' + c.butt[0] + ' 0 45%,' + c.ring + ' 45% 50%,' + c.shaft[0] + ' 50%)'; });
    swatches($('#p-felts'), FELT_SHOP, 'felt', function (k) { var f = window.PCRender.FELTS[k]; return 'radial-gradient(' + f[0] + ',' + f[1] + ')'; });
    swatches($('#p-frames'), FRAME_SHOP, 'frame', function (k) { var f = window.PCRender.FRAMES[k], m = window.PCRender.METALS[f.metal]; return 'radial-gradient(circle at 50% 50%, #1d8a4e 0 34%, ' + m[1] + ' 34% 40%, ' + f.wood[0] + ' 40%, ' + f.wood[2] + ' 100%)'; });
    modal('profile', true);
    if (shop) setTimeout(function () { $('#p-cues').scrollIntoView({ block: 'start' }); }, 30);
  }

  // ---------------------------------------------------------------- store, Season Pass, accounts
  // Everything sold is coins or cosmetics. Real-money buttons only appear where
  // payments are set up and allowed (see public/js/platform.js).
  var FREE_AD_COINS = 150, FREE_AD_DAILY = 5;
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function addPassXp(n) {
    profile.pass = CAT.passState(profile.pass);
    var before = CAT.tierOf(profile.pass.xp);
    profile.pass.xp += n;
    var after = CAT.tierOf(profile.pass.xp);
    if (after > before) setTimeout(function () { toast('🎟 Season Pass tier ' + after + '! Rewards waiting', 'good', 2800); }, 2400);
  }
  function passClaimable() {
    var p = CAT.passState(profile.pass), t = CAT.tierOf(p.xp);
    for (var i = 1; i <= t; i++) {
      if (p.free.indexOf(i) < 0) return true;
      if (p.premium && p.prem.indexOf(i) < 0) return true;
    }
    return false;
  }

  function applyGrants(grants) {
    var got = [];
    (grants || []).forEach(function (g) {
      var r = CAT.applyGrant(profile, g);
      if (r) { got.push(r); if (profile.skus.indexOf(g.sku) < 0) profile.skus.push(g.sku); }
    });
    if (!got.length) return;
    saveProfile(); refreshHome();
    Audio.coin(8); FX.confetti(2400);
    toast('Thank you! ' + got.map(function (r) { return r.got; }).join(' + '), 'good', 3600);
    if (!$('#store').classList.contains('hidden')) openStore();
    if (!$('#pass').classList.contains('hidden')) openPass();
  }

  function buy(sku) {
    Audio.ui();
    PF.pay.buy(sku).then(function (r) { if (r && r.grant) applyGrants([r.grant]); })
      .catch(function (e) { toast(String(e.message || 'Purchase failed'), 'foul', 3000); });
  }

  function freeCoins(btn) {
    if (profile.adDay !== today()) { profile.adDay = today(); profile.adN = 0; }
    if (profile.adN >= FREE_AD_DAILY) return toast('That’s all the free coins for today. Back tomorrow!');
    if (btn) btn.disabled = true;
    PF.ads.rewarded().then(function (ok) {
      if (btn) btn.disabled = false;
      if (!ok) return toast('Watch the whole ad to get the coins');
      profile.adN++; addCoins(FREE_AD_COINS); Audio.coin(5);
      toast('+' + FREE_AD_COINS + ' coins', 'good');
      if (!$('#store').classList.contains('hidden')) openStore();
    });
  }

  function openStore() {
    var body = $('#st-body'), html = '';
    var pass = CAT.passState(profile.pass), se = CAT.season();
    html += '<button class="st-pass" id="st-pass"><span class="tk">🎟</span><span><b>Season ' + se.n + ' Pass</b><small>Tier ' + CAT.tierOf(pass.xp) + '/' + CAT.TIERS + ' · ' + Math.max(1, Math.ceil((se.ends - Date.now()) / 864e5)) + ' days left' + (pass.premium ? ' · Premium ✓' : '') + '</small></span><span class="go">Open</span></button>';
    if (PF.ads.rewardedAvailable()) {
      if (profile.adDay !== today()) { profile.adDay = today(); profile.adN = 0; }
      var left = FREE_AD_DAILY - profile.adN;
      html += '<button class="st-free" id="st-free"' + (left ? '' : ' disabled') + '><span class="tv">▶</span><span><b>Free coins</b><small>' + (left ? 'Watch a short ad · ' + left + ' left today' : 'Come back tomorrow') + '</small></span><span class="price"><span class="coin"></span>+' + FREE_AD_COINS + '</span></button>';
    }
    if (PF.pay.available()) {
      var offers = ['starter', 'noads'].filter(function (k) { return profile.skus.indexOf(k) < 0 && !(k === 'noads' && profile.noAds); });
      if (offers.length) {
        html += '<h3 class="label">Offers</h3><div class="st-offers">' + offers.map(function (k) {
          var it = CAT.SKUS[k];
          return '<button class="st-offer ' + k + '" data-sku="' + k + '"><b>' + esc(it.name) + '</b><small>' + esc(it.blurb) + '</small><span class="buy">' + CAT.price(it.cents) + '</span></button>';
        }).join('') + '</div>';
      }
      html += '<h3 class="label">Coins</h3><div class="st-packs">' + ['coins_s', 'coins_m', 'coins_l', 'coins_xl'].map(function (k, i) {
        var it = CAT.SKUS[k];
        return '<button class="st-pack" data-sku="' + k + '">' + (it.tag ? '<i class="tag">' + it.tag + '</i>' : '') + '<span class="pile p' + i + '">' + '<span class="coin"></span>'.repeat(i + 1) + '</span><b>' + fmt(it.coins) + '</b><small>' + esc(it.name) + '</small><span class="buy">' + CAT.price(it.cents) + '</span></button>';
      }).join('') + '</div>';
      if (PF.demo.pay) html += '<p class="st-note">Demo store: purchases are simulated, nothing is charged.</p>';
    }
    html += '<button class="play wide st-cos" id="st-cos"><b>Cues, cloths &amp; frames</b><small>Spend coins on new looks. Cosmetic only, every cue plays the same.</small></button>';
    if (PF.cloud.online()) {
      html += '<h3 class="label">Your account</h3><div class="st-acct"><p>Purchases and progress are saved to your account. Playing on another phone or computer? Get a code here and enter it there.</p>' +
        '<div class="st-row"><button class="chip" id="st-code">Get device code</button><span id="st-code-out" class="code-out"></span></div>' +
        '<div class="st-row"><input id="st-claim" maxlength="6" placeholder="CODE" autocomplete="off" autocapitalize="characters"><button class="chip" id="st-claim-go">Use code</button></div></div>';
    }
    body.innerHTML = html;
    $('#st-pass').onclick = function () { modal('store', false); openPass(); };
    if ($('#st-free')) $('#st-free').onclick = function () { freeCoins($('#st-free')); };
    $$('#st-body [data-sku]').forEach(function (b) { b.onclick = function () { buy(b.dataset.sku); }; });
    $('#st-cos').onclick = function () { modal('store', false); openProfile(true); };
    if ($('#st-code')) {
      $('#st-code').onclick = function () {
        PF.cloud.linkCode().then(function (c) { $('#st-code-out').textContent = c + ' · valid 15 min'; }, function () { toast('Could not reach the server', 'foul'); });
      };
      $('#st-claim-go').onclick = function () {
        var c = $('#st-claim').value.trim().toUpperCase();
        if (c.length !== 6) return toast('Codes have 6 letters and numbers');
        PF.cloud.claim(c).then(function (me) {
          if (me && me.profile) { for (var k in me.profile) profile[k] = me.profile[k]; }
          applyGrants(me && me.grants); saveProfile(); refreshHome(); openStore();
          toast('Account moved to this device', 'good');
        }, function (e) { toast(String(e.message || 'Code not found'), 'foul'); });
      };
    }
    modal('store', true);
  }

  function rewardHtml(r) {
    if (r.coins) return '<span class="coin"></span>' + fmt(r.coins);
    var sw = r.kind === 'cue' ? window.PCRender.CUES[r.item] : window.PCRender.FELTS[r.item];
    var bg = r.kind === 'cue' ? 'linear-gradient(90deg,' + sw.butt[0] + ' 0 45%,' + sw.ring + ' 45% 52%,' + sw.shaft[0] + ' 52%)' : 'radial-gradient(' + sw[0] + ',' + sw[1] + ')';
    return '<span class="rw-sw ' + r.kind + '" style="background:' + bg + '"></span>' + esc(r.name);
  }
  function claim(track, t) {
    var p = profile.pass, list = track === 'free' ? p.free : p.prem;
    if (list.indexOf(t) >= 0 || t > CAT.tierOf(p.xp) || (track === 'prem' && !p.premium)) return false;
    var r = CAT.reward(track, t);
    list.push(t);
    if (r.coins) profile.coins += r.coins;
    else if (profile.owned.indexOf(r.item) < 0) profile.owned.push(r.item);
    return r;
  }
  function openPass() {
    profile.pass = CAT.passState(profile.pass);
    var p = profile.pass, se = CAT.season(), tier = CAT.tierOf(p.xp), canBuy = !p.premium && PF.pay.available();
    var showPrem = p.premium || PF.pay.available();
    var into = p.xp - tier * CAT.TIER_XP, days = Math.max(1, Math.ceil((se.ends - Date.now()) / 864e5));
    var html = '<div class="ps-head"><div><b>Season ' + se.n + '</b><small>' + days + ' days left · earn pass XP from every match</small></div><div class="ps-tier"><small>Tier</small><b>' + tier + '</b></div></div>' +
      '<div class="xpbar ps-xp"><div style="width:' + (tier >= CAT.TIERS ? 100 : Math.round(100 * into / CAT.TIER_XP)) + '%"></div></div>' +
      '<small class="ps-sub">' + (tier >= CAT.TIERS ? 'Season complete!' : (CAT.TIER_XP - into) + ' XP to tier ' + (tier + 1) + ' · win ≈ 60 XP, loss 20, trick shot 25, daily reward 20') + '</small>';
    if (canBuy) html += '<button class="st-offer pass-buy" data-sku="pass"><b>Unlock Premium</b><small>' + esc(CAT.SKUS.pass.blurb) + '. Rewards you’ve already reached unlock right away.</small><span class="buy">' + CAT.price(CAT.SKUS.pass.cents) + '</span></button>';
    html += '<div class="ps-cols' + (showPrem ? '' : ' free-only') + '"><span></span><span>Free</span>' + (showPrem ? '<span>Premium' + (p.premium ? ' ✓' : ' 🔒') + '</span>' : '') + '</div><div class="ps-list">';
    for (var t = 1; t <= CAT.TIERS; t++) {
      var reached = t <= tier;
      var cell = function (track) {
        var got = (track === 'free' ? p.free : p.prem).indexOf(t) >= 0;
        var ok = reached && !got && (track === 'free' || p.premium);
        return '<button class="rw ' + track + (got ? ' got' : ok ? ' ready' : '') + '" data-tr="' + track + '" data-t="' + t + '"' + (ok ? '' : ' disabled') + '>' + rewardHtml(CAT.reward(track, t)) + (got ? '<i>✓</i>' : ok ? '<i>Claim</i>' : '') + '</button>';
      };
      html += '<div class="ps-row' + (reached ? ' reached' : '') + (t === tier + 1 ? ' next' : '') + (showPrem ? '' : ' free-only') + '"><b class="tn">' + t + '</b>' + cell('free') + (showPrem ? cell('prem') : '') + '</div>';
    }
    html += '</div>';
    if (passClaimable()) html += '<button class="play primary wide ps-all" id="ps-all"><b>Claim all rewards</b></button>';
    $('#pass-body').innerHTML = html;
    $('#pass-title').textContent = 'Season Pass';
    $$('#pass-body .rw.ready').forEach(function (b) {
      b.onclick = function () {
        var r = claim(b.dataset.tr, +b.dataset.t);
        if (!r) return;
        saveProfile(); Audio.coin(r.coins ? 4 : 7);
        toast(r.coins ? '+' + fmt(r.coins) + ' coins' : 'Unlocked ' + r.name + '! Equip it in Cues & cloths', 'good', 2600);
        if (!r.coins) FX.confetti(1400);
        refreshHome(); openPass();
      };
    });
    if ($('#ps-all')) $('#ps-all').onclick = function () {
      var coins = 0, items = [];
      for (var i = 1; i <= tier; i++) ['free', 'prem'].forEach(function (tr) { var r = claim(tr, i); if (r) { if (r.coins) coins += r.coins; else items.push(r.name); } });
      saveProfile(); Audio.coin(8); FX.confetti(1800); refreshHome();
      toast([coins ? '+' + fmt(coins) + ' coins' : '', items.join(', ')].filter(Boolean).join(' + '), 'good', 3200);
      openPass();
    };
    if ($('#pass-body [data-sku]')) $('#pass-body [data-sku]').onclick = function () { buy('pass'); };
    modal('pass', true);
    var nx = $('#pass-body .ps-row.next') || $('#pass-body .ps-row.reached:last-of-type');
    if (nx) setTimeout(function () { nx.scrollIntoView({ block: 'center' }); }, 30);
  }

  // ---- start-up: portal SDK, cloud save, returning from checkout
  PF.onMute(function (m) {
    var c = Audio.context && Audio.context();
    try { if (c) { if (m) c.suspend(); else c.resume(); } } catch (e) { /* ignore */ }
  });
  PF.ready.then(function () { PF.loadingDone(); refreshHome(); });
  PF.cloud.start().then(function (me) {
    if (me) {
      if (me.profile && (me.profile.savedAt || 0) > (profile.savedAt || 0)) { for (var k in me.profile) profile[k] = me.profile[k]; }
      applyGrants(me.grants);
      saveProfile(); refreshHome();
    }
    return PF.pay.returnFromCheckout();
  }).then(function (r) {
    if (!r) return;
    if (r.cancelled) toast('Purchase cancelled. You weren’t charged.');
    else if (r.grants) applyGrants(r.grants);
  });

  // ---------------------------------------------------------------- game session
  var cv = $('#cv');
  var R = window.PCRender3D && window.PCRender3D.supported() ? new window.PCRender3D.Renderer(cv) : new window.PCRender.Renderer(cv);
  if (!R.setView) document.body.classList.add('no3d');
  if (profile.view !== 'top' && profile.view !== '3d') profile.view = 'follow';
  if (R.setView) R.setView(profile.view);
  var G = {
    kind: null, mode: '8ball', state: null, me: 0, seq: 0, phase: 'idle',
    ang: 0, power: 0, spinX: 0, spinY: 0, called: null,
    anim: null, sinking: [], aiGen: null, aiShot: null, aiAnim: null, oppAim: null,
    lastShot: null, clockEnd: 0, clockTotal: 1, placeBad: false, ratings: [1000, 1000], replay: null, breaker: 0, pendingState: null,
    stroke: null, follow: null, venue: null, trick: null, run: { p: -1, n: 0 }, shotsBy: [0, 0]
  };

  function legal(st) {
    if (st.challenge) {
      var lv = CH.LEVELS[st.challenge.level];
      var left = lv.targets.filter(function (id) { return st.challenge.potted.indexOf(id) < 0; });
      if (lv.eightLast && left.length > 1) left = left.filter(function (id) { return id !== 8; });
      return left;
    }
    return Rules.legalTargets(st);
  }
  function ballById(balls, id) { for (var i = 0; i < balls.length; i++) if (balls[i].id === id) return balls[i]; return null; }
  function felt() { return G.kind === 'ai' && G.venue ? G.venue.felt : profile.felt; }
  function frameStyle() { return G.kind === 'ai' && G.venue ? G.venue.frame : profile.frame; }

  function table() { return Rules.tableOf(G.state); }

  // A natural ad break between matches (never before the first one, never for "Remove ads")
  function startLocal(kind) {
    if (!G.played) { startLocalNow(kind); return; }
    PF.ads.breakNow(profile.noAds).then(function () { startLocalNow(kind); });
  }
  function startLocalNow(kind) {
    G.kind = kind; G.mode = profile.mode;
    var names = kind === 'ai' ? [profile.name, G.venue && G.venue.rival ? G.venue.rival : AI.LEVELS[profile.aiLevel].name + ' Bot'] : ['Player 1', 'Player 2'];
    if (kind !== 'ai' || !G.venue) G.match = null;
    G.ratings = [profile.rating, kind === 'ai' ? AI.LEVELS[profile.aiLevel].rating : 1000];
    var st = Rules.newGame(G.mode, (Math.random() * 2147483647) | 0, names);
    st.turn = G.breaker % 2; G.breaker++;
    st.msg = st.players[st.turn].name + ' to break';
    G.me = 0; G.seq = 0; G.lastShot = null; G.trick = null;
    enterGame(st);
  }

  function startTrick(i) {
    G.kind = 'trick'; G.mode = '8ball'; G.venue = null; G.match = null;
    var attempts = G.trick && G.trick.level === i ? G.trick.attempts + 1 : 1;
    G.trick = { level: i, attempts: attempts };
    G.me = 0; G.seq = 0; G.lastShot = null;
    enterGame(CH.makeState(i));
    if (attempts === 1) setTimeout(function () { FX.callout('Level ' + (i + 1), CH.LEVELS[i].name, 'cool'); }, 250);
  }

  function enterGame(st) {
    show('game'); PF.gameplayStart();
    modal('result', false);
    $('#menu').classList.add('hidden');
    $('#m-concede').classList.toggle('hidden', G.kind === 'local');
    $('#btn-emote').classList.toggle('hidden', G.kind !== 'online' && G.kind !== 'ai');
    $('#chat-log').innerHTML = ''; $('#chat').classList.add('hidden');
    $('#hud-mode').textContent = G.kind === 'trick' ? 'Trick Shot ' + (G.trick.level + 1) + ' · ' + CH.LEVELS[G.trick.level].name
      : Rules.MODES[st.mode].label + (G.kind === 'ai' ? ' · ' + (G.venue ? G.venue.name : 'vs ' + AI.LEVELS[profile.aiLevel].name) : G.kind === 'online' ? ' · Online' : ' · Pass & play')
      + (G.match && G.kind === 'ai' ? ' · Frame ' + G.match.frame + ' · ' + G.match.score[0] + '–' + G.match.score[1] : '');
    $('#pl1').style.visibility = G.kind === 'trick' ? 'hidden' : '';
    $('#m-concede').classList.toggle('hidden', G.kind === 'local' || G.kind === 'trick');
    var goal = $('#goal');
    goal.classList.toggle('hidden', G.kind !== 'trick');
    if (G.kind === 'trick') goal.textContent = CH.LEVELS[G.trick.level].hint + (G.trick.attempts > 1 ? ' · Attempt ' + G.trick.attempts : '');
    G.look = null; $('#cam-btn').classList.remove('on');
    if (G.paused) { G.paused = null; modal('pause', false); }
    $('#btn-pause').textContent = '❚❚'; $('#btn-pause').classList.remove('on'); $('#btn-pause').classList.toggle('hidden', G.kind === 'online');
    G.sinking = []; G.anim = null; G.replay = null; G.pendingState = null; G.stroke = null; G.follow = null; R.roll = {};
    G.run = { p: -1, n: 0 }; G.shotsBy = [0, 0];
    R.spheres.reset(); FX.clear();
    setState(st, true);
  }

  function myTurn() {
    if (!G.state || G.state.over) return false;
    if (G.kind === 'local') return true;
    return G.state.turn === G.me;
  }

  function setState(st, fresh) {
    var prev = G.state;
    G.state = st;
    updateHud();
    if (!fresh && st.foul) { toast(st.foul.split(' · ')[0], 'foul'); Audio.foul(); FX.buzz([40, 40, 40]); }
    if (!fresh && prev && !st.over) {
      if (st.foul && prev.turn === 0) rivalSays(['Thanks for that!', 'Ball in hand, cheers 😏', 'Nerves getting to you?', 'I\'ll take it.'], 0.6);
      else if (prev.turn === 1 && st.turn === 1 && !st.foul) rivalSays(['Watch and learn.', 'Too easy.', 'Keep up!', 'Next.'], 0.3);
      else if (prev.turn === 1 && st.turn === 0 && !st.foul) rivalSays(['Rolled off…', 'Your shot.', 'Unlucky me.', 'Hmm.'], 0.3);
    }
    if (st.over) return endGame();
    beginTurn();
  }

  function beginTurn() {
    var st = G.state;
    G.power = 0; G.spinX = 0; G.spinY = 0; G.called = null; G.oppAim = null; G.aiAnim = null;
    updateSpinUi(); updatePowerUi();
    aimAtBest();
    if (G.kind === 'ai' && st.turn === 1) {
      G.phase = 'ai';
      G.aiGen = AI.think(st, profile.aiLevel);
      G.aiThinkStart = performance.now();
    } else if (G.kind === 'online' && st.turn !== G.me) {
      G.phase = 'wait';
    } else {
      G.phase = 'aim';
      if (G.kind === 'local' && !G.state.isBreak) toast(st.players[st.turn].name + "'s turn", '', 1200);
      if (Rules.needsCall(st)) { G.called = null; toast('🎱 On the black — tap the pocket you’re calling', 'call', 3200); }
    }
    if (G.kind === 'trick') { G.clockEnd = 0; }
    else if (G.kind !== 'online') {
      var secs = Rules.MODES[st.mode].clock * (G.kind === 'local' ? 1.5 : 1);
      G.clockTotal = secs * 1000; G.clockEnd = (G.phase === 'aim') ? performance.now() + G.clockTotal : 0;
    }
    setControls(G.phase === 'aim');
    sendAim(true);
  }

  function setControls(on) {
    ['#power', '#fine', '#spin-btn'].forEach(function (s) { $(s).classList.toggle('disabled', !on); });
    $('#btn-replay').classList.toggle('hidden', !(G.lastShot && (G.phase === 'aim' || G.phase === 'wait')));
    if (!on) $('#spin-pad').classList.add('hidden');
  }

  function aimAtBest() {
    var st = G.state, cue = st.balls[0], lg = legal(st), best = null, bd = 1e9;
    st.balls.forEach(function (b) {
      if (!b.on || lg.indexOf(b.id) < 0) return;
      var d = (b.x - cue.x) * (b.x - cue.x) + (b.y - cue.y) * (b.y - cue.y);
      if (d < bd) { bd = d; best = b; }
    });
    if (best) G.ang = Math.atan2(best.y - cue.y, best.x - cue.x);
  }

  // ---------------------------------------------------------------- aim prediction
  function predict(balls, dx, dy) {
    var t = table(), Rr = t.R, cue = balls[0], cx = cue.x, cy = cue.y, best = Infinity, hit = null;
    for (var i = 1; i < balls.length; i++) {
      var b = balls[i]; if (!b.on) continue;
      var fx = b.x - cx, fy = b.y - cy, proj = fx * dx + fy * dy;
      if (proj <= 0) continue;
      var perp2 = fx * fx + fy * fy - proj * proj, D2 = 4 * Rr * Rr;
      if (perp2 >= D2) continue;
      var tt = proj - Math.sqrt(D2 - perp2);
      if (tt < best) { best = tt; hit = b; }
    }
    var tx = dx > 0 ? (t.L - Rr - cx) / dx : dx < 0 ? (Rr - cx) / dx : Infinity;
    var ty = dy > 0 ? (t.W - Rr - cy) / dy : dy < 0 ? (Rr - cy) / dy : Infinity;
    var tr = Math.min(tx, ty);
    if (!hit || tr < best) {
      return { x: cx + dx * tr, y: cy + dy * tr, rx: tx < ty ? -dx : dx, ry: tx < ty ? dy : -dy };
    }
    var px = cx + dx * best, py = cy + dy * best;
    var nx = (hit.x - px) / (2 * Rr), ny = (hit.y - py) / (2 * Rr);
    var cosA = dx * nx + dy * ny;
    var tdx = dx - cosA * nx, tdy = dy - cosA * ny, tl = Math.sqrt(tdx * tdx + tdy * tdy) || 1;
    return { x: px, y: py, hit: hit, nx: nx, ny: ny, power: cosA, tx: tdx / tl, ty: tdy / tl, tpower: tl, bad: legal(G.state).indexOf(hit.id) < 0 };
  }

  function predictedPocket() {
    var p = predict(G.state.balls, Math.cos(G.ang), Math.sin(G.ang)), t = table();
    var ox, oy, vx, vy;
    if (p.hit) { ox = p.hit.x; oy = p.hit.y; vx = p.nx; vy = p.ny; }
    else { var e = G.state.balls.filter(function (b) { return b.kind === 'eight'; })[0]; ox = e.x; oy = e.y; vx = 1; vy = 0; }
    var best = 0, bv = -1e9;
    t.mouths.forEach(function (m, i) {
      var mx = m.x - ox, my = m.y - oy, ml = Math.sqrt(mx * mx + my * my) || 1;
      var v = (mx * vx + my * vy) / ml - ml / 1000;
      if (v > bv) { bv = v; best = i; }
    });
    return best;
  }

  // Aim guide. 'easy' = two lines from the ghost ball (object ball direction and
  // cue ball tangent). 'hard' = one line to the ghost ball only.
  // Online, everyone gets the same two-line guide at a shorter length.
  function guideMode() {
    if (G.kind === 'online' || G.kind === 'trick') return 'easy';
    if (G.kind === 'ai' && G.venue && G.venue.short) return 'hard';
    return profile.guide;
  }
  function guideLen() { return G.kind === 'online' ? 32 : 42; }
  function aimFor(balls, dx, dy, power, spinX, spinY, show) {
    var pred = predict(balls, dx, dy), mode = guideMode(), a = { dx: dx, dy: dy, power: power, showGuide: show, guideLen: guideLen(), pred: pred, guideMode: mode };
    return a;
  }

  // ---------------------------------------------------------------- shooting
  function buildShot() {
    var st = G.state;
    var shot = { dx: Math.cos(G.ang), dy: Math.sin(G.ang), power: G.power, spinX: G.spinX, spinY: G.spinY };
    if (st.inHand) shot.cue = { x: st.balls[0].x, y: st.balls[0].y };
    if (Rules.needsCall(st)) shot.called = G.called === null ? predictedPocket() : G.called;
    return P.quantizeShot(P.sanitizeShot(shot));
  }

  // black-ball call: a chip shows the state; once a pocket is locked it only unlocks from here
  var callKey = '';
  function updateCallChip(st) {
    var mine = G.phase === 'aim' && !G.anim && !G.replay && Rules.needsCall(st);
    var key = !mine ? '' : G.called === null ? 'pick' : 'lock' + G.called;
    if (key === callKey) return;
    callKey = key;
    var c = $('#call-chip');
    c.classList.toggle('hidden', !key);
    c.classList.toggle('locked', key.indexOf('lock') === 0);
    c.innerHTML = key === 'pick' ? '<b>🎱</b> Tap a pocket to call the black' : '<b>🔒</b> Pocket locked <span>Change</span>';
  }
  $('#call-chip').onclick = function () {
    if (G.called === null || G.phase !== 'aim') return;
    G.called = null; Audio.ui(); sendAim(true);
    toast('Pick a new pocket for the black', 'call', 1800);
  };
  function shoot() {
    if (G.phase !== 'aim' || G.power < 0.02) return;
    if (Rules.needsCall(G.state) && G.called === null) { toast('Pick a pocket for the black first', 'foul'); G.power = 0; return; }
    if (G.look) { G.look = null; $('#cam-btn').classList.remove('on'); }
    var st = G.state;
    if (st.inHand && !Rules.placeOK(st, st.balls[0].x, st.balls[0].y)) { toast('Place the cue ball in a free spot', 'foul'); return; }
    var shot = buildShot();
    if (G.kind === 'online') NET.send({ t: 'shoot', shot: shot, seq: G.seq });
    beginStroke(st, shot, null, G.kind === 'online');
  }

  /** the cue thrusts forward before the ball moves */
  function beginStroke(pre, shot, auth, awaitAuth) {
    G.stroke = { t0: performance.now(), pre: pre, shot: shot, auth: auth, awaitAuth: awaitAuth, ang: Math.atan2(shot.dy, shot.dx), power: shot.power };
    G.ang = G.stroke.ang; G.power = shot.power;
    if (shot.cue && pre.inHand) { pre.balls[0].x = shot.cue.x; pre.balls[0].y = shot.cue.y; }
    G.phase = 'stroke'; G.clockEnd = 0; G.oppAim = null;
    setControls(false);
    $('#spin-pad').classList.add('hidden');
  }
  function stepStroke() {
    var s = G.stroke, k = (performance.now() - s.t0) / (70 + 60 * (1 - s.power));
    if (k < 1) return;
    G.stroke = null;
    var cue = s.shot.cue && s.pre.inHand ? s.shot.cue : s.pre.balls[0];
    FX.chalk(cue.x - s.shot.dx * table().R, cue.y - s.shot.dy * table().R, s.shot.dx, s.shot.dy, s.power);
    if (s.power > 0.75) { FX.shake(2 + s.power * 5); FX.buzz(25); }
    G.follow = { t0: performance.now(), ang: s.ang, power: s.power };
    startAnim(s.pre, s.shot, s.auth, s.awaitAuth);
  }

  function startAnim(pre, shot, auth, awaitAuth) {
    var balls = Rules.prepare(pre, shot);
    if (!balls) { if (auth) { setState(auth); } else { toast('Illegal shot', 'foul'); beginTurn(); } return; }
    var sim = new P.Sim(Rules.tableOf(pre), balls);
    sim.strike(shot);
    G.anim = { pre: pre, shot: shot, sim: sim, auth: auth, awaitAuth: awaitAuth, ev: 0, waitStart: 0 };
    G.lastShot = { pre: pre, shot: shot };
    G.phase = 'anim'; G.clockEnd = 0; G.oppAim = null;
    setControls(false);
    Audio.cue(sim.events[0].speed, panAt(balls[0].x, balls[0].y));
  }

  function panAt(x, y) {
    if (!R.toScreen || !R.w) return 0;
    var p = R.toScreen(x, y);
    return Math.max(-0.8, Math.min(0.8, (p.x / R.w) * 2 - 1)) * 0.7;
  }
  function processEvents(sim, from, quiet) {
    for (var i = from; i < sim.events.length; i++) {
      var e = sim.events[i], b;
      if (e.type === 'hit') {
        var A = ballById(sim.balls, e.a), B = ballById(sim.balls, e.b);
        Audio.ball(e.speed, panAt((A.x + B.x) / 2, (A.y + B.y) / 2));
        if (quiet) continue;
        FX.hit((A.x + B.x) / 2, (A.y + B.y) / 2, e.speed);
        if (e.speed > 380) FX.shake(Math.min(7, e.speed / 120));
      } else if (e.type === 'rail') { b = ballById(sim.balls, e.a); Audio.rail(e.speed, b ? panAt(b.x, b.y) : 0); }
      else if (e.type === 'pot') {
        b = ballById(sim.balls, e.a);
        var pk = sim.t.pockets[e.pocket];
        Audio.pot(panAt(pk.x, pk.y));
        G.sinking.push({ id: b.id, kind: b.kind, n: b.n, colour: b.colour, x: pk.x, y: pk.y, age: 0 });
        if (quiet) continue;
        FX.pocket(pk.x, pk.y, b.id !== 0);
        if (b.id === 0) FX.float(pk.x, pk.y, 'SCRATCH', '#ff7b7b');
        else if (b.val) FX.float(pk.x, pk.y, '+' + b.val, '#ffe08a');
        else if (b.n) FX.float(pk.x, pk.y, String(b.n), '#ffffff');
        FX.buzz(18);
      }
    }
    return sim.events.length;
  }

  /** Spot the shots worth celebrating. */
  function analyzeShot(pre, sim, next) {
    var ev = sim.events, out = [], t = sim.t, me = pre.turn;
    var good = next.challenge ? !next.challenge.failed : (!next.foul && (next.turn === me || (next.over && next.winner === me)));
    var pots = ev.filter(function (e) { return e.type === 'pot' && e.a !== 0; });
    G.shotsBy[me]++;
    if (!good || !pots.length) {
      if (G.run.p === me) G.run = { p: -1, n: 0 };
      // near miss: an object ball rattled in the jaws but stayed out
      var jaw = ev.some(function (e) { return e.type === 'rail' && e.a !== 0 && e.seg >= 6 && e.speed > 40 && !pots.some(function (p) { return p.a === e.a; }); });
      if (jaw) { Audio.crowd('ooh', 0.7); FX.callout('So close!', null, 'bad'); }
      return out;
    }
    G.run = G.run.p === me ? { p: me, n: G.run.n + 1 } : { p: me, n: 1 };
    if (pots.length >= 2) out.push({ text: pots.length === 2 ? 'DOUBLE!' : pots.length === 3 ? 'TRIPLE!' : 'MULTI POT ×' + pots.length, big: pots.length });
    var firstCueHit = -1;
    for (var i = 0; i < ev.length; i++) if (ev[i].type === 'hit' && (ev[i].a === 0 || ev[i].b === 0)) { firstCueHit = i; break; }
    var kick = firstCueHit > 0 && ev.slice(0, firstCueHit).some(function (e) { return e.type === 'rail' && e.a === 0; });
    var bank = false, combo = false, long = false;
    pots.forEach(function (p) {
      var pi = ev.indexOf(p), id = p.a;
      var hitIdx = -1;
      for (var k = 0; k < pi; k++) if (ev[k].type === 'hit' && (ev[k].a === id || ev[k].b === id)) { hitIdx = k; break; }
      if (hitIdx >= 0 && ev.slice(hitIdx, pi).some(function (e) { return e.type === 'rail' && e.a === id && e.seg < 6; })) bank = true;
      if (id !== sim.firstHit && ev.slice(0, pi).some(function (e) { return e.type === 'hit' && e.a !== 0 && e.b !== 0 && (e.a === id || e.b === id); })) combo = true;
      var b0 = ballById(pre.balls, id), pk = t.pockets[p.pocket];
      if (b0 && Math.sqrt((b0.x - pk.x) * (b0.x - pk.x) + (b0.y - pk.y) * (b0.y - pk.y)) > t.L * 0.55) long = true;
    });
    if (kick) out.push({ text: 'KICK SHOT!', big: 3 });
    if (bank) out.push({ text: 'BANK SHOT!', big: 3 });
    if (combo) out.push({ text: 'COMBO!', big: 3 });
    if (long && !bank) out.push({ text: 'LONG POT!', big: 2 });
    if (pre.isBreak && pots.length >= 2) out.push({ text: 'MONSTER BREAK!', big: 3 });
    if (next.mode !== '8ball' && !next.challenge) {
      [20, 30, 40, 50, 75, 100].forEach(function (m) { if (pre.brk < m && next.brk >= m) out.push({ text: 'BREAK OF ' + next.brk + '!', big: 3 }); });
    }
    if (next.over && next.winner === me && !next.challenge) {
      out.unshift({ text: G.shotsBy[1 - me] === 0 ? 'BREAK & RUN!' : next.mode === '8ball' ? 'GAME BALL!' : 'FRAME!', big: 4 });
    } else if (G.run.n >= 3 && !next.challenge) out.push({ text: 'ON FIRE ×' + G.run.n, big: 2, tone: 'bad' });
    return out;
  }

  function celebrate(list, pre) {
    if (!list.length) return;
    var mine = G.kind === 'trick' || G.kind === 'local' || pre.turn === G.me;
    var best = Math.max.apply(null, list.map(function (c) { return c.big || 1; }));
    var reward = 0;
    if (mine && G.kind !== 'local') reward = list.filter(function (c) { return c.big >= 3; }).length * 15;
    list.slice(0, 2).forEach(function (c, i) {
      setTimeout(function () {
        var who = !mine ? (G.state.players[pre.turn].name + ' · ') : '';
        FX.callout(c.text, i === 0 && reward ? '+' + reward + ' coins' : who ? who.slice(0, -3) : null, c.tone);
      }, i * 650);
    });
    if (mine && best >= 3 && pre.turn === 0) rivalSays(['Lucky!', 'Fluke!', 'Nice shot…', 'Not bad, kid.', 'Hm. Impressive.'], 0.7);
    if (reward) { addCoins(reward); profile.trickShots = (profile.trickShots || 0) + 1; saveProfile(); setTimeout(function () { Audio.coin(3); }, 400); }
    Audio.crowd(best >= 3 ? 'cheer' : 'applause', best >= 3 ? 0.9 : 0.5);
    FX.buzz([20, 30, 20]);
  }

  function stepAnim(dt) {
    var a = G.anim;
    if (!a.sim.done) {
      // catch up faster if we're behind the server clock in online play
      var speed = G.kind === 'online' && a.auth && a.sim.time > 6 ? 2 : 1;
      a.sim.advance(dt * speed);
      a.ev = processEvents(a.sim, a.ev, false);
    }
    if (!a.sim.done) return;
    if (a.awaitAuth && !a.auth) {
      if (!a.waitStart) a.waitStart = performance.now();
      if (performance.now() - a.waitStart > 8000) { G.anim = null; toast('Connection slow — resyncing…'); }
      return;
    }
    var next = a.auth || (G.kind === 'trick' ? CH.resolve(a.pre, a.shot, a.sim.summary(), a.sim.balls) : Rules.resolve(a.pre, a.shot, a.sim.summary(), a.sim.balls));
    G.anim = null;
    celebrate(analyzeShot(a.pre, a.sim, next), a.pre);
    if (G.kind === 'online') {
      G.seq++;
      if (G.pendingState) { next = G.pendingState.state; G.seq = G.pendingState.seq; G.pendingState = null; }
    }
    setState(next);
  }

  // ---------------------------------------------------------------- AI turn
  function stepAI() {
    if (G.aiGen) {
      var t0 = performance.now(), r;
      do { r = G.aiGen.next(); } while (!r.done && performance.now() - t0 < 10);
      if (r.done) {
        G.aiGen = null;
        var shot = P.quantizeShot(P.sanitizeShot(r.value));
        var target = Math.atan2(shot.dy, shot.dx);
        var delay = Math.max(0, 650 - (performance.now() - G.aiThinkStart));
        G.aiAnim = { shot: shot, from: G.ang, to: target, t0: performance.now() + delay };
        if (shot.cue && G.state.inHand) { G.state.balls[0].x = shot.cue.x; G.state.balls[0].y = shot.cue.y; }
        if (shot.called !== undefined) G.called = shot.called;
      }
      return;
    }
    var a = G.aiAnim;
    if (!a) return;
    var k = (performance.now() - a.t0) / 700;
    if (k < 0) return;
    var d = a.to - a.from;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    var e = Math.min(1, k); e = e * e * (3 - 2 * e);
    G.ang = a.from + d * e;
    if (k > 1) G.power = Math.min(a.shot.power, (k - 1) / 0.5 * a.shot.power);
    if (k > 1.7) { G.aiAnim = null; G.ang = a.to; beginStroke(G.state, a.shot, null, false); }
  }

  // ---------------------------------------------------------------- input
  var drag = null;
  function evtWorld(e) { var r = cv.getBoundingClientRect(); return R.toWorld(e.clientX - r.left, e.clientY - r.top); }

  cv.addEventListener('pointerdown', function (e) {
    Audio.unlock();
    $('#spin-pad').classList.add('hidden'); $('#emote-bar').classList.add('hidden'); $('#menu').classList.add('hidden'); $('#chat').classList.add('hidden');
    if (G.look) { lookDown(e); return; }
    if (G.phase !== 'aim') return;
    var w = evtWorld(e), st = G.state, t = table(), cue = st.balls[0];
    cv.setPointerCapture(e.pointerId);
    var dc = Math.sqrt((w.x - cue.x) * (w.x - cue.x) + (w.y - cue.y) * (w.y - cue.y));
    if (st.inHand && dc < t.R * 4) { drag = { type: 'place', good: { x: cue.x, y: cue.y } }; return; }
    if (Rules.needsCall(st) && G.called === null) {
      for (var i = 0; i < t.pockets.length; i++) {
        var p = t.pockets[i], dp = Math.sqrt((w.x - p.x) * (w.x - p.x) + (w.y - p.y) * (w.y - p.y));
        if (dp < p.r * 2.6) { G.called = i; Audio.ui(); toast('🔒 Pocket locked for the black', 'good', 1600); sendAim(true); return; }
      }
    }
    if (R.followActive) { drag = { type: 'turn', x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, w: w }; return; }
    drag = { type: 'aim' };
    aimToward(w);
  });
  cv.addEventListener('pointermove', function (e) {
    if (G.look) { lookMove(e); return; }
    if (!drag || G.phase !== 'aim') return;
    var w = evtWorld(e), st = G.state;
    if (drag.type === 'place') {
      var t = table(), x = P.clamp(w.x, t.R, t.L - t.R), y = P.clamp(w.y, t.R, t.W - t.R);
      st.balls[0].x = x; st.balls[0].y = y;
      G.placeBad = !Rules.placeOK(st, x, y);
      if (!G.placeBad) drag.good = { x: x, y: y };
      sendAim();
    } else if (drag.type === 'turn') {
      G.ang += (e.clientX - drag.x) * 0.0032 * (e.pointerType === 'mouse' ? 0.8 : 1);
      drag.x = e.clientX; sendAim();
    } else aimToward(w);
  });
  function endDrag(e) {
    if (e && lookPtrs[e.pointerId]) { delete lookPtrs[e.pointerId]; lookPinch = 0; }
    if (drag && drag.type === 'turn' && e && Math.abs(e.clientX - drag.x0) + Math.abs(e.clientY - drag.y0) < 8) aimToward(drag.w);
    if (drag && drag.type === 'place' && G.placeBad) {
      G.state.balls[0].x = drag.good.x; G.state.balls[0].y = drag.good.y; G.placeBad = false;
      if (!Rules.placeOK(G.state, drag.good.x, drag.good.y)) { var c = Rules.defaultCue(G.state); G.state.balls[0].x = c.x; G.state.balls[0].y = c.y; }
      sendAim(true);
    }
    drag = null;
  }
  cv.addEventListener('pointerup', endDrag);
  // ---- 360 camera: drag to circle the table and tilt from overhead down to below the rails,
  // pinch or scroll to zoom. Shooting still works; taking a shot returns to the play camera.
  var lookPtrs = {}, lookPinch = 0;
  function lookDist(t) { return Math.max(t.L, t.W * 1.6) * (R.rot ? 1.85 : 1.05); }
  function setLook(on) {
    if (on && !R.setView) return toast('360° view needs 3D on this device');
    if (on) {
      var t = table(), a = G.ang || 0;
      G.look = { yaw: Math.atan2(-Math.cos(a), -Math.sin(a)), pitch: 0.55, dist: lookDist(t) };
      toast('360°: drag to look · pinch to zoom');
    } else G.look = null;
    lookPtrs = {}; lookPinch = 0;
    $('#cam-btn').classList.toggle('on', !!G.look);
    Audio.ui();
  }
  function lookDown(e) {
    cv.setPointerCapture(e.pointerId);
    lookPtrs[e.pointerId] = { x: e.clientX, y: e.clientY };
    lookPinch = 0;
  }
  function lookMove(e) {
    var p = lookPtrs[e.pointerId]; if (!p) return;
    var ids = Object.keys(lookPtrs), L = G.look, t = table();
    if (ids.length >= 2) {
      p.x = e.clientX; p.y = e.clientY;
      var a = lookPtrs[ids[0]], b = lookPtrs[ids[1]], d = Math.hypot(a.x - b.x, a.y - b.y);
      if (lookPinch) L.dist = P.clamp(L.dist * lookPinch / d, lookDist(t) * 0.35, lookDist(t) * 1.8);
      lookPinch = d; return;
    }
    L.yaw -= (e.clientX - p.x) * 0.006;
    L.pitch = P.clamp(L.pitch + (e.clientY - p.y) * 0.005, -0.45, 1.5);
    p.x = e.clientX; p.y = e.clientY;
  }
  cv.addEventListener('wheel', function (e) {
    if (!G.look) return;
    e.preventDefault();
    var t = table();
    G.look.dist = P.clamp(G.look.dist * Math.exp(e.deltaY * 0.0012), lookDist(t) * 0.35, lookDist(t) * 1.8);
  }, { passive: false });
  $('#cam-btn').onclick = function () { setLook(!G.look); };
  cv.addEventListener('pointercancel', endDrag);

  function aimToward(w) {
    if (!w || w.x < -900) return;
    var cue = G.state.balls[0], dx = w.x - cue.x, dy = w.y - cue.y;
    if (dx * dx + dy * dy < table().R * table().R * 0.25) return;
    G.ang = Math.atan2(dy, dx);
    sendAim();
  }

  // power bar
  (function () {
    var el = $('#power'), track = el.querySelector('.ptrack'), d = null;
    el.addEventListener('pointerdown', function (e) {
      if (G.phase !== 'aim') return;
      Audio.unlock();
      el.setPointerCapture(e.pointerId);
      d = { y0: e.clientY, h: track.clientHeight };
    });
    el.addEventListener('pointermove', function (e) {
      if (!d) return;
      G.power = P.clamp((e.clientY - d.y0) / (d.h * 0.92), 0, 1);
      updatePowerUi(); sendAim();
    });
    function up() { if (!d) return; d = null; if (G.power >= 0.02) shoot(); else { G.power = 0; updatePowerUi(); } }
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', function () { d = null; G.power = 0; updatePowerUi(); });
  })();
  function updatePowerUi() {
    var pct = Math.round(G.power * 100);
    $('#power .pfill').style.height = pct + '%';
    $('#power .pcue').style.transform = 'translateY(' + (G.power * 92) + '%)';
    $('#power span').textContent = pct > 0 ? pct + '%' : 'PULL';
  }

  // fine aim strip
  (function () {
    var el = $('#fine'), ridges = el.querySelector('.ridges'), d = null, off = 0;
    el.addEventListener('pointerdown', function (e) { if (G.phase !== 'aim') return; el.setPointerCapture(e.pointerId); d = { y: e.clientY }; });
    el.addEventListener('pointermove', function (e) {
      if (!d) return;
      var dy = e.clientY - d.y; d.y = e.clientY;
      G.ang += dy * 0.0016 * (R.rot ? -1 : 1);
      off = (off + dy) % 10; ridges.style.transform = 'translateY(' + off + 'px)';
      sendAim();
    });
    el.addEventListener('pointerup', function () { d = null; });
    el.addEventListener('pointercancel', function () { d = null; });
  })();

  // spin
  $('#spin-btn').onclick = function () { if (G.phase === 'aim') $('#spin-pad').classList.toggle('hidden'); };
  (function () {
    var ball = $('#spin-pad .ball'), d = false;
    function set(e) {
      var r = ball.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1;
      var l = Math.sqrt(x * x + y * y), m = 0.82;
      if (l > m) { x = x / l * m; y = y / l * m; }
      G.spinX = x / m; G.spinY = -y / m;
      updateSpinUi(); sendAim();
    }
    ball.addEventListener('pointerdown', function (e) { ball.setPointerCapture(e.pointerId); d = true; set(e); });
    ball.addEventListener('pointermove', function (e) { if (d) set(e); });
    ball.addEventListener('pointerup', function () { d = false; });
    ball.addEventListener('dblclick', function () { G.spinX = G.spinY = 0; updateSpinUi(); });
  })();
  function updateSpinUi() {
    var pd = $('#spin-pad .dot'), bd = $('#spin-btn .dot');
    pd.style.left = (50 + G.spinX * 41) + '%'; pd.style.top = (50 - G.spinY * 41) + '%';
    bd.style.left = (50 + G.spinX * 38) + '%'; bd.style.top = (50 - G.spinY * 38) + '%';
  }

  // keyboard
  window.addEventListener('keydown', function (e) {
    if (!$('#game').classList.contains('active') || G.phase !== 'aim' || G.paused) return;
    if (e.target && e.target.tagName === 'INPUT') return;
    var step = e.shiftKey ? 0.0015 : 0.012;
    if (e.key === 'ArrowLeft') { G.ang -= step; sendAim(); e.preventDefault(); }
    else if (e.key === 'ArrowRight') { G.ang += step; sendAim(); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { G.power = P.clamp(G.power + 0.05, 0, 1); updatePowerUi(); sendAim(); e.preventDefault(); }
    else if (e.key === 'ArrowDown') { G.power = P.clamp(G.power - 0.05, 0, 1); updatePowerUi(); sendAim(); e.preventDefault(); }
    else if (e.key === ' ') { if (G.power < 0.02) { G.power = 0.5; updatePowerUi(); } shoot(); e.preventDefault(); }
  });

  // ---------------------------------------------------------------- HUD
  function updateHud() {
    var st = G.state;
    [0, 1].forEach(function (i) {
      var p = st.players[i], el = $('#pl' + i);
      el.classList.toggle('turn', st.turn === i && !st.over);
      el.querySelector('.pname').textContent = p.name;
      $('#av' + i + ' span').textContent = p.name.charAt(0).toUpperCase();
      $('#av' + i).style.background = i === 0 ? '#f5c542' : '#46c6d8';
      var sub = el.querySelector('.psub'), balls = el.querySelector('.pballs');
      balls.innerHTML = '';
      if (st.challenge) {
        if (i === 0) {
          var ch = st.challenge, lv = CH.LEVELS[ch.level];
          sub.textContent = ch.shotsLeft + ' shot' + (ch.shotsLeft === 1 ? '' : 's') + ' left';
          lv.targets.forEach(function (id) {
            var d = document.createElement('i'), b = ballById(st.balls, id) || { kind: id > 8 ? 'stripe' : id === 8 ? 'eight' : 'solid', n: id };
            var col = window.PCRender.ballColour(b);
            d.style.background = id > 8 ? 'linear-gradient(#f7f5ee 0 25%,' + col + ' 25% 75%,#f7f5ee 75%)' : col;
            if (ch.potted.indexOf(id) >= 0) d.className = 'gone';
            balls.appendChild(d);
          });
        }
      } else if (st.mode === '8ball') {
        sub.textContent = p.group ? (p.group === 'solids' ? 'Solids' : 'Stripes') + (Rules.onEight(st, i) ? ' · on the 8' : '') : (G.kind === 'online' ? 'Rating ' + G.ratings[i] : 'Open table');
        if (p.group) {
          st.balls.forEach(function (b) {
            if (Rules.groupOf(b) !== p.group) return;
            var d = document.createElement('i');
            var col = window.PCRender.ballColour(b);
            d.style.background = p.group === 'stripes' ? 'linear-gradient(#f7f5ee 0 25%,' + col + ' 25% 75%,#f7f5ee 75%)' : col;
            if (!b.on) d.className = 'gone';
            balls.appendChild(d);
          });
          if (Rules.onEight(st, i)) { var e = document.createElement('i'); e.style.background = '#111'; e.style.boxShadow = 'inset 0 0 0 3px #111, inset 0 0 0 6px #eee'; balls.appendChild(e); }
        }
      } else {
        sub.innerHTML = '<b>' + p.score + '</b>' + (st.turn === i && st.brk ? ' · break ' + st.brk : '');
      }
    });
    var msg = st.msg || '';
    if (st.mode !== '8ball' && !st.over) {
      var on = st.on === 'colour' ? 'any colour' : st.on;
      msg = 'On: ' + on + ' · ' + Rules.remainingPoints(st) + ' left';
    }
    $('#hud-msg').textContent = msg;
  }

  function updateClock() {
    var st = G.state; if (!st) return;
    [0, 1].forEach(function (i) {
      var av = $('#av' + i), c = av.querySelector('circle');
      var active = st.turn === i && !st.over && G.clockEnd > 0;
      var frac = active ? Math.min(1, Math.max(0, (G.clockEnd - performance.now()) / G.clockTotal)) : 0;
      c.style.strokeDashoffset = String(113.1 * (1 - frac));
      av.classList.toggle('low', active && frac < 0.25);
    });
    if (G.kind !== 'online' && G.phase === 'aim' && G.clockEnd && performance.now() > G.clockEnd) {
      G.clockEnd = 0;
      toast('Time!', 'foul');
      setState(Rules.timeout(G.state));
    }
  }

  // ---------------------------------------------------------------- menu & emotes
  $('#btn-menu').onclick = function () { $('#menu').classList.toggle('hidden'); syncMenu(); };
  function syncMenu() {
    $('#m-sound').textContent = 'Sound: ' + (profile.sound ? 'on' : 'off');
    $('#m-music').textContent = '♪ Music: ' + musicName();
    $('#m-view').textContent = 'Camera: ' + (!R.setView ? '2D' : profile.view === 'top' ? 'Top down' : profile.view === '3d' ? 'Overview' : 'Behind the cue ball');
    $('#m-guide').textContent = 'Aim guide: ' + (G.kind === 'online' ? 'two lines (same for both)' : guideMode() === 'easy' ? 'Easy · two lines' : 'Hard · one line');
  }
  $('#m-view').onclick = function () {
    if (!R.setView) return toast('3D needs WebGL on this device');
    profile.view = profile.view === 'follow' ? '3d' : profile.view === '3d' ? 'top' : 'follow'; saveProfile(); R.setView(profile.view); syncMenu();
  };
  // ---- music: three tracks, cycled from the menu or the ♪ button on the home screen
  function musicName() { return profile.music >= 0 && window.PCMusic ? PCMusic.names[profile.music] : 'off'; }
  function nextMusic() {
    if (!window.PCMusic) return;
    profile.music = profile.music >= 2 ? -1 : (profile.music === undefined ? 0 : profile.music) + 1;
    saveProfile(); PCMusic.play(profile.music); syncMusic();
    toast(profile.music >= 0 ? 'Now playing · ' + PCMusic.names[profile.music] : 'Music off', 'music', 1800);
  }
  function syncMusic() { var b = $('#btn-music'); b.classList.toggle('off', !(profile.music >= 0)); b.title = 'Music: ' + musicName(); if ($('#m-music')) $('#m-music').textContent = '♪ Music: ' + musicName(); }
  $('#m-music').onclick = nextMusic;
  $('#btn-music').onclick = function (e) { e.stopPropagation(); Audio.unlock(); nextMusic(); };
  document.addEventListener('pointerdown', function startMusic() {
    document.removeEventListener('pointerdown', startMusic, true);
    if (window.PCMusic && profile.music >= 0 && PCMusic.current < 0) { Audio.unlock(); PCMusic.play(profile.music); }
  }, true);
  syncMusic();
  $('#m-sound').onclick = function () { profile.sound = !profile.sound; Audio.enabled = profile.sound; saveProfile(); syncMenu(); };
  $('#m-guide').onclick = function () {
    if (G.kind === 'online' || G.kind === 'trick' || (G.venue && G.venue.short)) return toast('The guide is fixed for this table');
    setGuide(profile.guide === 'easy' ? 'hard' : 'easy'); syncMenu();
  };
  $('#m-close').onclick = function () { $('#menu').classList.add('hidden'); };
  $('#m-concede').onclick = function () {
    $('#menu').classList.add('hidden');
    if (!G.state || G.state.over || G.anim) return;
    if (G.kind === 'online') NET.send({ t: 'concede' });
    else setState(Rules.concede(G.state, G.me));
  };
  // ---- pause / play (offline games: the clocks, the computer and the balls all stop)
  function canPause() { return G.state && G.kind !== 'online' && $('#game').classList.contains('active') && G.phase !== 'over'; }
  function pauseGame(auto) {
    if (G.paused) return;
    if (!canPause()) { if (!auto && G.kind === 'online') toast('Online matches can’t be paused', 'foul'); return; }
    G.paused = { at: performance.now(), music: window.PCMusic ? PCMusic.current : -1 };
    if (window.PCMusic && PCMusic.current >= 0) PCMusic.play(-1);
    $('#pause-sub').textContent = auto ? 'Paused while you were away.' : 'The table will wait for you.';
    $('#p-sound').textContent = 'Sound: ' + (profile.sound ? 'on' : 'off');
    $('#p-music').textContent = '♪ ' + (profile.music >= 0 && window.PCMusic ? PCMusic.names[profile.music] : 'Music off');
    $('#btn-pause').textContent = '▶'; $('#btn-pause').classList.add('on');
    $('#menu').classList.add('hidden'); $('#chat').classList.add('hidden');
    modal('pause', true); PF.gameplayStop();
  }
  function resumeGame() {
    var p = G.paused; if (!p) return;
    var d = performance.now() - p.at;
    if (G.clockEnd) G.clockEnd += d;
    if (G.aiThinkStart) G.aiThinkStart += d;
    if (G.stroke) G.stroke.t0 += d;
    if (G.follow) G.follow.t0 += d;
    if (G.aiAnim) G.aiAnim.t0 += d;
    if (G.anim && G.anim.waitStart) G.anim.waitStart += d;
    G.paused = null; lastT = performance.now();
    if (window.PCMusic && profile.music >= 0) PCMusic.play(profile.music);
    $('#btn-pause').textContent = '❚❚'; $('#btn-pause').classList.remove('on');
    modal('pause', false); Audio.ui(); PF.gameplayStart();
  }
  $('#btn-pause').onclick = function (e) { e.stopPropagation(); Audio.unlock(); if (G.paused) resumeGame(); else pauseGame(false); };
  $('#p-resume').onclick = resumeGame;
  $('#p-sound').onclick = function () { profile.sound = !profile.sound; Audio.enabled = profile.sound; saveProfile(); syncMenu(); $('#p-sound').textContent = 'Sound: ' + (profile.sound ? 'on' : 'off'); };
  $('#p-music').onclick = function () {
    profile.music = profile.music >= 2 ? -1 : (profile.music === undefined ? 0 : profile.music) + 1; saveProfile(); syncMusic();
    $('#p-music').textContent = '♪ ' + (profile.music >= 0 && window.PCMusic ? PCMusic.names[profile.music] : 'Music off');
  };
  $('#p-quit').onclick = function () { G.paused = null; modal('pause', false); $('#btn-pause').textContent = '❚❚'; $('#btn-pause').classList.remove('on'); $('#m-quit').onclick(); };
  document.addEventListener('visibilitychange', function () { if (document.hidden && canPause() && !G.paused) pauseGame(true); });
  window.addEventListener('keydown', function (e) {
    if (e.target && e.target.tagName === 'INPUT') return;
    if ((e.key === 'p' || e.key === 'P' || e.key === 'Escape') && $('#game').classList.contains('active')) {
      if (G.paused) resumeGame(); else if (e.key !== 'Escape' || canPause()) pauseGame(false);
      e.preventDefault();
    }
  });
  $('#m-quit').onclick = function () {
    $('#menu').classList.add('hidden');
    if (G.kind === 'online') { if (G.state && !G.state.over) NET.send({ t: 'concede' }); NET.send({ t: 'cancel' }); NET.forgetSeat(); }
    G.phase = 'idle'; G.state = null; G.anim = null; G.aiGen = null;
    PF.gameplayStop(); show('home'); refreshHome();
  };
  // ---- table chat: quick lines or free text; online it goes through the server,
  // against the computer the rival answers in character
  function seatName(seat) { var st = G.state; return st && st.players[seat] ? st.players[seat].name : 'Player'; }
  function chatLog(seat, text) {
    var log = $('#chat-log'), row = document.createElement('div');
    row.className = 'msg ' + (seat === (G.kind === 'online' ? G.me : 0) ? 'me' : 'them');
    var who = document.createElement('small'); who.textContent = seatName(seat);
    var tx = document.createElement('span'); tx.textContent = text;
    row.appendChild(who); row.appendChild(tx); log.appendChild(row);
    while (log.children.length > 40) log.removeChild(log.firstChild);
    log.scrollTop = log.scrollHeight;
  }
  function chatIn(seat, text) {
    bubble(seat, text); chatLog(seat, text);
    if ($('#chat').classList.contains('hidden')) { $('#chat-dot').classList.remove('hidden'); Audio.ui(); }
  }
  var RIVAL_REPLY = [
    [/\b(nice|good|great|well played|wp|gg|shot|wow|amazing|beautiful)\b|👏|🔥/i, ['Cheers. Don’t get used to it.', 'Thanks — you’re not bad yourself.', 'I’ve been practising. Can you tell?', 'Appreciate it. Now watch this one.']],
    [/\b(luck|lucky|fluke|jammy)\b/i, ['Luck? That was all skill, love.', 'Call it what you like, it went in.', 'The table likes me tonight.']],
    [/\b(hurry|slow|quick|come on|waiting)\b/i, ['Patience wins frames.', 'Good things take time.', 'Measure twice, pot once.']],
    [/\b(hi|hello|hey|yo|sup)\b|👋/i, ['Evening. Ready to lose?', 'Hey there. Rack ’em up.', 'Hello! Pull up a stool.']],
    [/\b(sorry|oops|my bad)\b/i, ['No harm done… for me anyway.', 'Happens to the best of us. Mostly you.']],
    [/\b(win|beat|lose|easy|destroy|crush)\b/i, ['Big words. Let’s see the cue do the talking.', 'Talk is cheap — the black ball isn’t.', 'We’ll see who’s buying the next round.']],
    [/\?/, ['Ask me after the frame.', 'Maybe. Maybe not.', 'That’s for me to know.']],
    [/😂|😅|lol|haha/i, ['😄', 'Ha! Keep laughing, I’ll keep potting.']]
  ];
  function rivalReply(text) {
    if (G.kind !== 'ai') return;
    var lines = null;
    for (var i = 0; i < RIVAL_REPLY.length && !lines; i++) if (RIVAL_REPLY[i][0].test(text)) lines = RIVAL_REPLY[i][1];
    if (!lines) lines = ['Mm-hm.', 'Less chat, more chalk.', 'Is that right?', 'Focus on your cue action, friend.', '😏'];
    var line = pick(lines);
    setTimeout(function () { if (G.kind === 'ai' && G.state) chatIn(1, line); }, 900 + Math.random() * 1100);
  }
  function chatSend(text) {
    text = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 80);
    if (!text) return;
    var me = G.kind === 'online' ? G.me : 0;
    if (G.kind === 'online') NET.send({ t: 'chat', text: text });
    bubble(me, text); chatLog(me, text); Audio.ui();
    rivalReply(text);
  }
  (function () {
    var quick = $('#chat-quick');
    EMOTES.forEach(function (t) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = t;
      b.onclick = function () { chatSend(t); };
      quick.appendChild(b);
    });
    $('#btn-emote').onclick = function (e) { e.stopPropagation(); var c = $('#chat'); c.classList.toggle('hidden'); $('#chat-dot').classList.add('hidden'); if (!c.classList.contains('hidden')) $('#chat-log').scrollTop = 1e6; };
    $('#chat-close').onclick = function () { $('#chat').classList.add('hidden'); };
    $('#chat-form').onsubmit = function (e) { e.preventDefault(); var i = $('#chat-input'); chatSend(i.value); i.value = ''; };
    $('#chat-input').addEventListener('keydown', function (e) { e.stopPropagation(); });
  })();
  function bubble(seat, text) {
    // seat 0 is always drawn on the left
    var el = $('#bubble' + seat);
    el.textContent = text; el.classList.add('show');
    clearTimeout(el._t); el._t = setTimeout(function () { el.classList.remove('show'); }, 2500);
  }

  // replay
  $('#btn-replay').onclick = startReplay;
  $('#btn-res-replay').onclick = function () { modal('result', false); startReplay(true); };
  function startReplay(fromResult) {
    if (!G.lastShot || G.anim || G.replay || G.stroke) return;
    var balls = Rules.prepare(G.lastShot.pre, G.lastShot.shot);
    if (!balls) return;
    var sim = new P.Sim(Rules.tableOf(G.lastShot.pre), balls);
    sim.strike(G.lastShot.shot);
    G.replay = { sim: sim, ev: 0, back: G.phase, fromResult: fromResult };
    G.phase = 'replay'; R.roll = {};
    setControls(false);
    toast('Replay', '', 1200);
  }

  // ---------------------------------------------------------------- results
  function showResult(o) {
    G.played = (G.played || 0) + 1; PF.gameplayStop();
    if (o.coins && o.icon !== '😤') PF.happy();
    setTimeout(function () {
      var dbl = $('#btn-double');
      dbl.classList.toggle('hidden', !(o.coins > 0 && PF.ads.rewardedAvailable()));
      dbl.disabled = false;
      dbl.onclick = function () {
        dbl.disabled = true;
        PF.ads.rewarded().then(function (ok) {
          if (!ok) { dbl.disabled = false; toast('Watch the whole ad to double your coins'); return; }
          addCoins(o.coins); dbl.classList.add('hidden'); Audio.coin(6);
          var b = $('#res-coins b'); b.textContent = '+' + fmt(o.coins * 2);
          toast('Coins doubled! +' + fmt(o.coins), 'good');
        });
      };
      $('#res-icon').textContent = o.icon;
      $('#res-title').textContent = o.title;
      $('#res-reason').textContent = o.reason || '';
      var stars = $('#res-stars');
      stars.classList.toggle('hidden', o.stars === undefined);
      if (o.stars !== undefined) {
        stars.innerHTML = [1, 2, 3].map(function (k) { return '<i class="' + (k <= o.stars ? 'on' : '') + '">★</i>'; }).join('');
      }
      var rc = $('#res-coins');
      rc.classList.toggle('hidden', !o.coins);
      if (o.coins) { var b = rc.querySelector('b'); b.dataset.v = 0; countTo(b, o.coins); b.textContent = '+0'; setTimeout(function () { b.textContent = '+' + fmt(o.coins); }, 750); }
      $('#res-stats').innerHTML = (o.stats || []).map(function (s) { return '<div><b>' + s[1] + '</b>' + s[0] + '</div>'; }).join('');
      $('#btn-rematch').disabled = false;
      $('#btn-rematch b').textContent = o.again || 'Rematch';
      $('#btn-home b').textContent = o.home || 'Home';
      $('#btn-res-replay').classList.toggle('hidden', !G.lastShot);
      modal('result', true);
      if (o.coins) Audio.coin(Math.min(8, Math.ceil(o.coins / 100)));
    }, o.delay || 900);
  }

  function endGame() {
    var st = G.state;
    G.phase = 'over'; G.clockEnd = 0;
    setControls(false);
    if (G.kind === 'trick') return endTrick(st);
    if (G.kind === 'ai' && G.match && !G.match.pending) {
      G.match.score[st.winner]++;
      if (G.match.score[st.winner] < G.match.target) {
        G.match.pending = true;
        var mineF = st.winner === G.me;
        if (mineF) { Audio.crowd('applause', 0.7); rivalSays(['Lucky frame.', 'That won\'t happen again.', 'Rack \'em.'], 0.9); }
        else { Audio.lose(); rivalSays(['One more and I\'m done.', 'Better luck next frame.', 'Too easy.'], 0.9); }
        showResult({ icon: mineF ? '🔥' : '😤', title: mineF ? 'Frame to you!' : 'Frame to ' + st.players[st.winner].name,
          reason: (st.reason || '') + ' · Race to ' + G.match.target,
          stats: [['Match', G.match.score[0] + '–' + G.match.score[1]], ['Next', 'Frame ' + (G.match.frame + 1)]],
          again: 'Next frame ▶', home: 'Forfeit match', delay: 900 });
        return;
      }
      G.match.done = true;
    }
    var won = G.kind === 'local' ? null : st.winner === G.me;
    var o = { stats: [] };
    var rankBefore = rankOf(profile.rating);
    if (G.match && G.match.done) o.stats.push(['Match', G.match.score[0] + '–' + G.match.score[1]]);
    if (G.kind === 'local') { o.title = st.players[st.winner].name + ' wins!'; o.icon = '🏆'; }
    else {
      o.title = G.match && G.match.done ? (won ? 'Match won!' : 'Match lost') : won ? 'You win!' : 'You lose';
      o.icon = won ? '🏆' : '🎱';
      var opp = G.ratings[1 - G.me], exp = 1 / (1 + Math.pow(10, (opp - profile.rating) / 400));
      var dr = Math.round(32 * ((won ? 1 : 0) - exp));
      var xp = won ? 60 : 20;
      if (st.mode !== '8ball') xp += Math.floor(st.players[G.me].score / 5);
      var before = level(profile.xp);
      profile.rating = Math.max(100, profile.rating + dr);
      profile.xp += xp; profile.games++; addPassXp(xp);
      if (won) { profile.wins++; profile.streak++; profile.bestStreak = Math.max(profile.bestStreak, profile.streak); } else profile.streak = 0;
      if (st.best) profile.bestBreak = Math.max(profile.bestBreak, st.best[G.me] || 0);
      var coins = 0;
      if (won) coins = G.kind === 'ai' && G.venue ? G.venue.prize : G.kind === 'online' ? 150 : 40;
      if (won && G.kind === 'ai' && G.venue && !G.venue.short && guideMode() === 'hard') { var hb = Math.round(coins * 0.5); coins += hb; o.stats.push(['Hard guide bonus', '+' + fmt(hb)]); }
      if (won && profile.streak >= 3) { coins += 50 * Math.min(5, profile.streak - 2); o.stats.push(['Streak bonus', '🔥 ' + profile.streak]); }
      if (coins) { profile.coins += coins; o.coins = coins; }
      saveProfile();
      o.stats.push(['Rating', (dr >= 0 ? '+' : '') + dr]);
      var rankAfter = rankOf(profile.rating);
      o.stats.push(['Rank', '<span style="color:' + rankAfter.color + '">' + rankAfter.name + '</span>']);
      if (rankAfter.i > rankBefore.i) setTimeout(function () { FX.callout('PROMOTED!', rankAfter.name, 'cool'); Audio.crowd('cheer', 0.8); }, 1000);
      else if (rankAfter.i < rankBefore.i) setTimeout(function () { FX.callout('Demoted', rankAfter.name, 'bad'); }, 1000);
      if (G.kind === 'ai' && G.venue) rivalSays(won ? ['Rematch. Now.', 'You got lucky.', 'Fine. You win this one.'] : ['Come back when you\'re ready.', 'Thanks for the coins!', 'Better luck next time.'], 1);
      o.stats.push(['XP', '+' + xp]);
      if (level(profile.xp) > before) { o.stats.push(['Level up!', level(profile.xp)]); setTimeout(function () { toast('Level ' + level(profile.xp) + '! New venues and items unlocked', 'good', 3000); }, 1400); }
      if (G.kind === 'ai' && G.venue && !won && G.venue.fee) o.reason = (st.reason || '') + ' · Entry fee lost';
    }
    if (!o.reason) o.reason = st.reason || '';
    if (st.mode !== '8ball') o.stats.unshift(['Score', st.players[0].score + '–' + st.players[1].score]);
    if (won !== false) { Audio.win(); FX.confetti(3200); FX.buzz([30, 60, 30, 60, 80]); } else { Audio.lose(); }
    showResult(o);
  }

  function endTrick(st) {
    var ch = st.challenge, i = ch.level, att = G.trick.attempts;
    if (ch.done) {
      var stars = CH.stars(att), old = profile.stars[i] || 0;
      var coins = old ? Math.max(0, stars - old) * 40 : 60 + stars * 40;
      if (stars > old) profile.stars[i] = stars;
      profile.coins += coins; profile.xp += old ? 5 : 25; addPassXp(old ? 5 : 25); saveProfile();
      Audio.win(); FX.confetti(2600);
      var last = i + 1 >= CH.LEVELS.length;
      showResult({ icon: '🎯', title: 'Level ' + (i + 1) + ' cleared!', reason: att === 1 ? 'First try!' : 'Cleared in ' + att + ' attempts', stars: stars, coins: coins, again: last ? 'Play again' : 'Next level ▶', home: 'Levels', delay: 700 });
    } else {
      Audio.lose();
      showResult({ icon: '😬', title: 'Not this time', reason: ch.failed || st.msg, again: 'Try again', home: 'Levels', delay: 600 });
    }
  }

  $('#btn-rematch').onclick = function () {
    if (G.kind === 'online') { NET.send({ t: 'rematch' }); $('#btn-rematch b').textContent = 'Waiting for opponent…'; $('#btn-rematch').disabled = true; return; }
    if (G.kind === 'trick') {
      var i = G.trick.level;
      if (G.state && G.state.challenge && G.state.challenge.done) { G.trick = null; startTrick(i + 1 < CH.LEVELS.length ? i + 1 : i); }
      else startTrick(i);
      return;
    }
    if (G.kind === 'ai' && G.match && G.match.pending) {
      G.match.pending = false; G.match.frame++;
      startLocal('ai');
      setTimeout(function () { FX.callout('Frame ' + G.match.frame, G.match.score[0] + '–' + G.match.score[1], 'cool'); }, 300);
      return;
    }
    if (G.kind === 'ai' && G.venue) {
      if (profile.coins < G.venue.fee) { toast('Not enough coins for ' + G.venue.name, 'foul'); return; }
      if (G.venue.fee) addCoins(-G.venue.fee);
      G.match = { target: 2, score: [0, 0], frame: 1 };
    }
    startLocal(G.kind);
  };
  $('#btn-home').onclick = function () {
    modal('result', false);
    if (G.match && G.match.pending) { profile.games++; profile.streak = 0; profile.rating = Math.max(100, profile.rating - 12); saveProfile(); toast('Match forfeited', 'foul'); }
    G.match = null;
    if (G.kind === 'online') { NET.send({ t: 'cancel' }); NET.forgetSeat(); }
    var wasTrick = G.kind === 'trick';
    G.phase = 'idle'; G.state = null; show('home'); refreshHome();
    if (wasTrick) openLevels();
  };

  // ---------------------------------------------------------------- online
  var lastAimSent = 0, aimDirty = false;
  function sendAim(force) {
    if (G.kind !== 'online' || G.phase !== 'aim') return;
    aimDirty = true;
    var now = performance.now();
    if (!force && now - lastAimSent < 50) return;
    lastAimSent = now; aimDirty = false;
    var cue = G.state.balls[0];
    NET.send({ t: 'aim', dx: Math.cos(G.ang), dy: Math.sin(G.ang), power: G.power, spinX: G.spinX, spinY: G.spinY, cue: G.state.inHand ? { x: cue.x, y: cue.y } : undefined, called: G.called === null ? undefined : G.called });
  }

  function openLobby() {
    show('lobby');
    $('#lobby-mode').textContent = Rules.MODES[profile.mode].label;
    $('#waiting').classList.add('hidden');
    NET.setHello(function () { return { name: profile.name, rating: profile.rating }; });
    NET.open();
  }
  NET.on('status', function (s) {
    var el = $('#net-status');
    el.textContent = s.text; el.className = 'net-status ' + (s.ok === true ? 'ok' : s.ok === false ? 'bad' : '');
  });
  NET.on('welcome', function (m) { $('#net-status').textContent = 'Connected · ' + m.online + ' online'; });
  $('#btn-quick').onclick = function () {
    NET.send({ t: 'quick', mode: profile.mode });
    waiting('Finding an opponent…', false);
  };
  $('#btn-create').onclick = function () { NET.send({ t: 'create', mode: profile.mode }); waiting('Creating table…', false); };
  $('#btn-join').onclick = function () {
    var c = $('#join-code').value.trim().toUpperCase();
    if (c.length < 4) return toast('Enter a room code');
    NET.send({ t: 'join', code: c });
    waiting('Joining ' + c + '…', false);
  };
  $('#btn-cancel').onclick = function () { NET.send({ t: 'cancel' }); $('#waiting').classList.add('hidden'); };
  $('#btn-copy').onclick = function () {
    var link = location.origin + location.pathname + '?room=' + $('#room-code').textContent;
    (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(function () { toast('Invite link copied'); }, function () { prompt('Share this link', link); });
    if (navigator.share) navigator.share({ title: 'Pocket Clash', text: 'Play me at Pocket Clash!', url: link }).catch(function () { });
  };
  function waiting(text, share) {
    $('#waiting').classList.remove('hidden');
    $('#waiting-text').textContent = text;
    $('#room-share').classList.toggle('hidden', !share);
  }
  NET.on('room', function (m) {
    $('#room-code').textContent = m.room.code;
    $('#lobby-mode').textContent = Rules.MODES[m.room.mode].label;
    waiting('Waiting for your friend to join…', true);
  });
  NET.on('queued', function () { waiting('Finding an opponent…', false); });
  NET.on('error', function (m) {
    toast(m.msg, 'foul');
    if ($('#lobby').classList.contains('active')) $('#waiting').classList.add('hidden');
    if (m.sync) resync(m.sync);
  });
  function onlineStart(room) {
    G.match = null;
    G.kind = 'online'; G.mode = room.mode; G.me = room.you; G.seq = room.seq;
    G.ratings = room.players.map(function (p) { return p.rating; });
    G.lastShot = null;
    enterGame(room.state);
    setServerClock(room.clock);
    if (room.state.turn === G.me && !room.state.over) toast('You break!', 'good'); else if (!room.state.over) toast(room.players[1 - G.me].name + ' breaks');
  }
  NET.on('start', function (m) { onlineStart(m.room); });
  NET.on('resume', function (m) { onlineStart(m.room); toast('Reconnected'); });
  NET.on('sync', function (m) { resync(m.room); });
  function resync(room) {
    G.anim = null; G.seq = room.seq;
    G.state = null;
    setState(room.state, true);
    setServerClock(room.clock);
  }
  function setServerClock(ms) {
    if (!ms || ms <= 0) { G.clockEnd = 0; return; }
    G.clockTotal = Rules.MODES[G.mode].clock * 1000;
    G.clockEnd = performance.now() + ms;
    G.serverClock = true;
  }
  NET.on('shot', function (m) {
    if (G.kind !== 'online' || !G.state) return;
    var mine = G.anim || G.stroke;
    if (mine && mine.awaitAuth && !mine.auth && m.seq === G.seq + 1) {
      // our own shot echoed back by the server
      mine.auth = m.state;
      G.pendingClock = performance.now() + (m.clock || 0);
      return;
    }
    if (m.seq !== G.seq + 1 || G.anim || G.stroke) { G.stroke = null; G.pendingState = null; G.anim = null; G.seq = m.seq; G.state = null; setState(m.state, true); setServerClock(m.clock); return; }
    if (G.replay) { G.replay = null; }
    G.pendingClock = performance.now() + (m.clock || 0);
    beginStroke(G.state, m.shot, m.state, false);
  });
  NET.on('state', function (m) {
    if (G.kind !== 'online') return;
    if (G.anim || G.stroke) { G.pendingState = { state: m.state, seq: m.seq }; G.pendingClock = performance.now() + (m.clock || 0); return; }
    G.seq = m.seq;
    setState(m.state);
    setServerClock(m.clock);
  });
  NET.on('aim', function (m) {
    if (G.kind !== 'online' || G.phase !== 'wait') return;
    G.oppAim = m;
    if (m.cue && G.state.inHand) { G.state.balls[0].x = m.cue.x; G.state.balls[0].y = m.cue.y; }
    if (m.called !== undefined) G.called = m.called;
  });
  NET.on('emote', function (m) { if (m.seat !== G.me) chatIn(m.seat, EMOTES[m.id] || '👋'); });
  NET.on('chat', function (m) { if (m.seat !== G.me && typeof m.text === 'string') chatIn(m.seat, m.text.slice(0, 80)); });
  NET.on('opp', function (m) {
    if (m.left) toast('Opponent left the table');
    else if (m.connected) toast('Opponent reconnected', 'good');
    else toast('Opponent disconnected — waiting ' + Math.round((m.grace || 60000) / 1000) + 's', 'foul', 4000);
  });
  NET.on('rematch', function (m) { if (m.seat !== G.me) toast('Opponent wants a rematch!', 'good', 3000); });

  // ---------------------------------------------------------------- main loop
  var lastT = performance.now();
  // follow cam: behind the cue ball while someone aims (and through the stroke),
  // overview while the balls run, while placing ball in hand, and for calling the 8
  function camFor(aim, balls) {
    var st = G.state;
    if (G.look) return { mode: 'look', yaw: G.look.yaw, pitch: G.look.pitch, dist: G.look.dist };
    if (!aim || !st || G.replay || (G.anim && !G.follow)) return { mode: 'overview' };
    if (st.inHand && G.phase === 'aim') return { mode: 'overview' };
    if (Rules.needsCall(st) && G.called === null && G.phase === 'aim') return { mode: 'overview' };
    var c = aim.origin || balls[0];
    return { mode: 'follow', x: c.x, y: c.y, dx: aim.dx, dy: aim.dy };
  }
  function frame(now) {
    var dt = Math.min(0.1, (now - lastT) / 1000); lastT = now;
    if (G.paused) { if (Audio.rolling) Audio.rolling(0, 0, 0); requestAnimationFrame(frame); return; }
    if (G.state && $('#game').classList.contains('active')) {
      R.layout(table(), G.state.mode, felt(), frameStyle());
      FX.update(dt);
      if (G.stroke) stepStroke();
      if (G.anim) stepAnim(dt);
      if (G.anim === null && G.pendingClock !== undefined && G.phase !== 'anim') { setServerClock(G.pendingClock - performance.now()); G.pendingClock = undefined; }
      if (G.phase === 'ai') stepAI();
      if (aimDirty && G.phase === 'aim') sendAim();
      var balls = G.state.balls, aim = null;
      if (G.replay) {
        var rp = G.replay;
        if (!rp.sim.done) { rp.sim.advance(dt); rp.ev = processEvents(rp.sim, rp.ev, true); }
        balls = rp.sim.balls;
        if (rp.sim.done) {
          rp.hold = (rp.hold || 0) + dt;
          if (rp.hold > 0.8) {
            G.replay = null; G.phase = rp.back; R.roll = {};
            setControls(G.phase === 'aim');
            if (rp.fromResult) modal('result', true);
          }
        }
      } else if (G.anim) {
        balls = G.anim.sim.balls;
        // follow-through: the cue keeps moving a little and fades out
        if (G.follow) {
          var fk = (now - G.follow.t0) / 320;
          if (fk < 1) {
            var R0 = table().R, cb = G.anim.pre.balls[0], sb = ballById(balls, 0);
            aim = { dx: Math.cos(G.follow.ang), dy: Math.sin(G.follow.ang), power: 0, pull: R0 * 1.1 - fk * R0 * (2 + G.follow.power * 5), cueAlpha: 1 - fk, showGuide: false };
            aim.origin = { x: G.anim.shot.cue && G.anim.pre.inHand ? G.anim.shot.cue.x : cb.x, y: G.anim.shot.cue && G.anim.pre.inHand ? G.anim.shot.cue.y : cb.y };
            void sb;
          } else G.follow = null;
        }
      } else if (G.stroke) {
        var sk = Math.min(1, (now - G.stroke.t0) / (70 + 60 * (1 - G.stroke.power))), Rr = table().R;
        var from = Rr * 1.25 + G.stroke.power * Rr * 9;
        aim = { dx: Math.cos(G.stroke.ang), dy: Math.sin(G.stroke.ang), power: G.stroke.power, pull: from + (Rr * 1.05 - from) * sk * sk, showGuide: false };
      } else if (G.phase === 'aim' || G.phase === 'ai') {
        var dx = Math.cos(G.ang), dy = Math.sin(G.ang);
        aim = aimFor(balls, dx, dy, G.power, G.spinX, G.spinY, G.phase === 'aim' || (G.aiAnim && G.kind === 'ai'));
        if (G.phase === 'ai' && !G.aiAnim) aim = null;
      } else if (G.phase === 'wait' && G.oppAim) {
        // smooth the opponent's streamed aim
        var target = Math.atan2(G.oppAim.dy, G.oppAim.dx), d = target - G.ang;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        G.ang += d * Math.min(1, dt * 14);
        G.power += (G.oppAim.power - G.power) * Math.min(1, dt * 14);
        var ddx = Math.cos(G.ang), ddy = Math.sin(G.ang);
        aim = aimFor(balls, ddx, ddy, G.power, 0, 0, true);
      }
      G.sinking.forEach(function (s) { s.age += dt; });
      G.sinking = G.sinking.filter(function (s) { return s.age < 0.4; });
      var st = G.state;
      updateCallChip(st);
      var rollLvl = 0, rollTop = 0, rx = 0, ry = 0;
      if (G.anim || G.replay) balls.forEach(function (bb) {
        if (!bb.on) return;
        var sp = Math.sqrt(bb.vx * bb.vx + bb.vy * bb.vy);
        rollLvl += sp; rx += bb.x * sp; ry += bb.y * sp; if (sp > rollTop) rollTop = sp;
      });
      if (Audio.rolling) Audio.rolling(rollLvl, rollLvl > 1 ? panAt(rx / rollLvl, ry / rollLvl) : 0, rollTop);
      R.draw({
        cam: camFor(aim, balls), dt: dt, balls: balls, aim: aim, sinking: G.sinking, cueSkin: profile.cue,
        zone: !G.anim && !G.replay && st.inHand && !st.over && G.phase !== 'over' ? st.inHand : null,
        placeBad: G.placeBad, needsCall: !G.anim && !G.replay && Rules.needsCall(st) && (G.phase === 'aim' || G.phase === 'wait' || G.phase === 'ai'),
        called: G.called, legal: G.phase === 'aim' ? legal(st) : null, showHints: G.kind === 'trick' || (G.kind !== 'online' && guideMode() === 'easy')
      });
      updateClock();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.addEventListener('resize', function () { R.key = ''; });

  // ---------------------------------------------------------------- boot
  (function heroBall() {
    var cvh = $('#hero-ball'), hc = cvh.getContext('2d'), sp = new window.PCBalls.Spheres();
    var b = { id: 8, kind: 'eight', n: 8, x: 0, y: 0, sx: 0, sy: 0, w: 0 }, t = 0;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    cvh.width = cvh.height = Math.round(40 * dpr);
    (function spin(now) {
      if ($('#home').classList.contains('active')) {
        t = now / 1000;
        b.sx = Math.cos(t * 0.7) * 9; b.sy = Math.sin(t * 0.5) * 6;
        sp.roll(b, 1 / 60, 10);
        hc.clearRect(0, 0, cvh.width, cvh.height);
        sp.draw(hc, b, cvh.width / 2, cvh.height / 2, cvh.width / 2 - 1, false, 1, 0);
      }
      requestAnimationFrame(spin);
    })(performance.now());
  })();
  refreshHome();
  var qRoom = new URLSearchParams(location.search).get('room');
  if (qRoom && NET.available()) {
    openLobby();
    $('#join-code').value = qRoom.toUpperCase();
    setTimeout(function () { NET.send({ t: 'join', code: qRoom.toUpperCase() }); waiting('Joining ' + qRoom.toUpperCase() + '…', false); }, 300);
    history.replaceState(null, '', location.pathname);
  } else if (sessionStorage.getItem('pc_token') && NET.available()) {
    // rejoin a live online game after a refresh
    NET.setHello(function () { return { name: profile.name, rating: profile.rating }; });
    NET.open();
  }
  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) navigator.serviceWorker.register('sw.js').catch(function () { });
  window.PocketClash = G; // handy for debugging
  window.PocketClashData = { VENUES: VENUES };
})();
