/*
 * Pocket Clash — platform layer: ads, payments and cloud save.
 *
 * One API for every place the game can live. The build picks the target:
 *   web         your own site (npm start / Docker). Stripe payments + accounts.
 *   poki        Poki SDK ads. No real-money purchases (portal rules).
 *   crazygames  CrazyGames SDK v3 ads. No real-money purchases by default.
 *   app         Store app wrapper; purchases go through window.PCNativePay if present.
 *
 * Demo mode (localhost, or ?demoads=1 / ?demopay=1) fakes ads and purchases
 * so every flow can be tried without an ad network or a card.
 */
(function () {
  'use strict';
  var TARGET = window.PC_TARGET || 'web';
  var qs = new URLSearchParams(location.search);
  var LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  var DEMO_ADS = qs.get('demoads') === '1' || (LOCAL && TARGET === 'web');
  var DEMO_PAY = qs.get('demopay') === '1';
  var muteHook = function () {}, sdk = null, sdkReady = false, inGameplay = false;

  // ---- portal SDKs ------------------------------------------------------------
  function initSdk() {
    if (TARGET === 'poki' && window.PokiSDK) {
      return window.PokiSDK.init().then(function () { sdk = window.PokiSDK; sdkReady = true; }, function () { sdk = window.PokiSDK; sdkReady = true; /* ad blocker: game still runs */ });
    }
    if (TARGET === 'crazygames' && window.CrazyGames && window.CrazyGames.SDK) {
      return window.CrazyGames.SDK.init().then(function () { sdk = window.CrazyGames.SDK; sdkReady = true; }, function () { /* SDK disabled */ });
    }
    return Promise.resolve();
  }

  function safe(f) { try { return f(); } catch (e) { return null; } }

  var P = {
    target: TARGET,
    demo: { ads: DEMO_ADS, pay: DEMO_PAY },
    onMute: function (fn) { muteHook = fn; },
    loadingDone: function () {
      if (TARGET === 'poki' && sdk) safe(function () { sdk.gameLoadingFinished(); });
      if (TARGET === 'crazygames' && sdk) safe(function () { sdk.game.loadingStop(); });
    },
    gameplayStart: function () {
      if (inGameplay) return; inGameplay = true;
      if (TARGET === 'poki' && sdk) safe(function () { sdk.gameplayStart(); });
      if (TARGET === 'crazygames' && sdk) safe(function () { sdk.game.gameplayStart(); });
    },
    gameplayStop: function () {
      if (!inGameplay) return; inGameplay = false;
      if (TARGET === 'poki' && sdk) safe(function () { sdk.gameplayStop(); });
      if (TARGET === 'crazygames' && sdk) safe(function () { sdk.game.gameplayStop(); });
    },
    happy: function () { if (TARGET === 'crazygames' && sdk) safe(function () { sdk.game.happytime(); }); }
  };

  // ---- ads --------------------------------------------------------------------
  function demoAd(kind) {
    return new Promise(function (resolve) {
      var el = document.createElement('div');
      el.className = 'demo-ad';
      var buy = kind === 'purchase';
      el.innerHTML = '<div><small>' + (buy ? 'Test purchase' : kind === 'rewarded' ? 'Reward ad' : 'Ad break') + ' · demo</small><b>' +
        (buy ? 'The real payment sheet opens here. No money is taken in demo mode.' : 'Your ad network plays a video here') +
        '</b><span class="demo-ad-n">3</span><button class="chip ghost">Close</button></div>';
      document.body.appendChild(el);
      var n = 3, closeBtn = el.querySelector('button'), num = el.querySelector('.demo-ad-n');
      muteHook(true);
      var iv = setInterval(function () {
        n--; num.textContent = n > 0 ? n : '✓';
        if (n <= 0) { clearInterval(iv); finish(true); }
      }, 1000);
      function finish(ok) { clearInterval(iv); el.remove(); muteHook(false); resolve(ok); }
      closeBtn.onclick = function () { finish(n <= 0); };
    });
  }

  P.ads = {
    // Can we offer "watch an ad for a reward" buttons right now?
    rewardedAvailable: function () {
      if (TARGET === 'poki' || TARGET === 'crazygames') return sdkReady;
      return DEMO_ADS;
    },
    // Resolves true only if the player watched to the end (grant the reward then).
    rewarded: function () {
      var wasPlaying = inGameplay; P.gameplayStop();
      var done = function (ok) { muteHook(false); if (wasPlaying) P.gameplayStart(); return !!ok; };
      if (TARGET === 'poki' && sdk) return sdk.rewardedBreak(function () { muteHook(true); }).then(done, function () { return done(false); });
      if (TARGET === 'crazygames' && sdk) {
        return new Promise(function (resolve) {
          sdk.ad.requestAd('rewarded', {
            adStarted: function () { muteHook(true); },
            adFinished: function () { resolve(done(true)); },
            adError: function () { resolve(done(false)); }
          });
        });
      }
      if (DEMO_ADS) return demoAd('rewarded').then(done);
      return Promise.resolve(false);
    },
    // Natural break (between matches). Skipped for players who bought "Remove ads".
    // On portals the SDK decides whether an ad actually shows.
    breakNow: function (noAds) {
      if (noAds) return Promise.resolve();
      if (TARGET === 'poki' && sdk) return sdk.commercialBreak(function () { muteHook(true); }).then(function () { muteHook(false); }, function () { muteHook(false); });
      if (TARGET === 'crazygames' && sdk) {
        return new Promise(function (resolve) {
          sdk.ad.requestAd('midgame', { adStarted: function () { muteHook(true); }, adFinished: function () { muteHook(false); resolve(); }, adError: function () { muteHook(false); resolve(); } });
        });
      }
      if (DEMO_ADS && Math.random() < 0.34) return demoAd('break');
      return Promise.resolve();
    }
  };

  // ---- cloud save + accounts -------------------------------------------------
  function apiBase() {
    if (window.PC_API) return String(window.PC_API).replace(/\/$/, '');
    var q = qs.get('server');
    if (q) return q.replace(/^ws(s?):/, 'http$1:').replace(/\/$/, '');
    if (window.PC_STANDALONE) return null;
    return /^https?:$/.test(location.protocol) ? location.origin : null;
  }
  var BASE = apiBase(), acct = null, config = null, pushT = null;
  try { acct = JSON.parse(localStorage.getItem('pc_account')); } catch (e) { acct = null; }

  function req(method, path, body) {
    var ctl = window.AbortController ? new AbortController() : null;
    var t = setTimeout(function () { if (ctl) ctl.abort(); }, 8000);
    var h = { 'Content-Type': 'application/json' };
    if (acct && acct.token) h.Authorization = 'Bearer ' + acct.token;
    return fetch(BASE + path, { method: method, headers: h, body: body ? JSON.stringify(body) : undefined, signal: ctl && ctl.signal })
      .then(function (r) { clearTimeout(t); return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || r.status); return j; }); });
  }

  P.cloud = {
    online: function () { return !!config; },
    accountId: function () { return acct && acct.id; },
    // → { profile, savedAt, grants } or null when there's no server
    start: function () {
      if (!BASE) return Promise.resolve(null);
      return req('GET', '/api/config').then(function (c) {
        config = c;
        if (acct && acct.token) return null;
        return req('POST', '/api/account').then(function (a) { acct = a; localStorage.setItem('pc_account', JSON.stringify(a)); });
      }).then(function () { return req('GET', '/api/me'); }).catch(function (e) {
        if (/no account/.test(e.message)) { localStorage.removeItem('pc_account'); acct = null; }
        return null;
      });
    },
    me: function () { return config ? req('GET', '/api/me') : Promise.resolve(null); },
    push: function (profile) {
      if (!config || !acct) return;
      clearTimeout(pushT);
      pushT = setTimeout(function () { req('PUT', '/api/profile', { profile: profile, savedAt: profile.savedAt || Date.now() }).catch(function () {}); }, 1500);
    },
    linkCode: function () { return req('POST', '/api/link').then(function (r) { return r.code; }); },
    claim: function (code) {
      return req('POST', '/api/link/claim', { code: code }).then(function (a) {
        acct = a; localStorage.setItem('pc_account', JSON.stringify(a)); return req('GET', '/api/me');
      });
    }
  };

  // ---- payments ---------------------------------------------------------------
  P.pay = {
    // Real-money store shown only where it's allowed and set up
    available: function () {
      if (DEMO_PAY) return true;
      if (TARGET === 'app') return !!window.PCNativePay;
      if (TARGET !== 'web') return false;
      return !!(config && config.payments);
    },
    // Web: redirects to Stripe Checkout; the grant arrives via returnFromCheckout().
    // Demo/app: resolves { grant } right away.
    buy: function (sku) {
      if (DEMO_PAY) return demoAd('purchase').then(function () { return { grant: { id: 'demo_' + Date.now(), sku: sku } }; });
      if (TARGET === 'app' && window.PCNativePay) return window.PCNativePay.buy(sku).then(function (g) { return { grant: g }; });
      return req('POST', '/api/checkout', { sku: sku, returnUrl: location.href }).then(function (r) { location.href = r.url; return { redirect: true }; });
    },
    // Call once at start: finishes a Stripe redirect. → { grants } | { cancelled } | null
    returnFromCheckout: function () {
      var id = qs.get('paid');
      if (!id) return Promise.resolve(null);
      var clean = location.pathname + location.search.replace(/[?&]paid=[^&]*/, '').replace(/^&/, '?') + location.hash;
      try { history.replaceState(null, '', clean); } catch (e) { /* ignore */ }
      if (id === 'cancel') return Promise.resolve({ cancelled: true });
      return req('GET', '/api/checkout/verify?session_id=' + encodeURIComponent(id)).catch(function () { return null; });
    }
  };

  P.ready = initSdk();
  window.PCPlatform = P;
})();
