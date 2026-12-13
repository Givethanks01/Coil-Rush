/*
 * Pocket Clash — HTTP API: accounts, cloud save and payments.
 *
 *   GET  /api/config                 → { payments, season, skus }
 *   POST /api/account                → { id, token }          new account
 *   GET  /api/me                     → { id, profile, savedAt, grants }
 *   PUT  /api/profile   {profile,savedAt}                     cloud save
 *   POST /api/link                   → { code }               move to another device
 *   POST /api/link/claim {code}      → { id, token }
 *   POST /api/checkout  {sku}        → { url }                Stripe Checkout
 *   GET  /api/checkout/verify?session_id=…                    grant after redirect
 *   POST /api/stripe/webhook                                  grant from Stripe
 *
 * Auth: "Authorization: Bearer <token>". CORS is open so builds hosted on
 * game portals can reach it; no cookies are used.
 *
 * Payments are on only when STRIPE_SECRET_KEY is set. Grants are idempotent
 * per Stripe Checkout session, so a webhook and a redirect can't double-grant.
 */
'use strict';
var https = require('https');
var crypto = require('crypto');
var Catalog = require('../shared/catalog.js');

function Api(store, opts) {
  this.store = store;
  this.opts = opts || {};
  this.stripeKey = this.opts.stripeKey || '';
  this.webhookSecret = this.opts.webhookSecret || '';
  this.publicUrl = (this.opts.publicUrl || '').replace(/\/$/, '');
  this.stripe = this.opts.stripe || stripeRequest; // injectable for tests
  this.hits = new Map();
}

function stripeRequest(key, method, path, params) {
  return new Promise(function (resolve, reject) {
    var body = params ? form(params) : '';
    var req = https.request({
      host: 'api.stripe.com', path: '/v1' + path + (method === 'GET' && body ? '?' + body : ''), method: method,
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/x-www-form-urlencoded', 'Content-Length': method === 'GET' ? 0 : Buffer.byteLength(body) }
    }, function (res) {
      var d = ''; res.on('data', function (c) { d += c; });
      res.on('end', function () {
        var j; try { j = JSON.parse(d); } catch (e) { return reject(new Error('stripe: bad json')); }
        if (res.statusCode >= 400) return reject(new Error('stripe: ' + ((j.error && j.error.message) || res.statusCode)));
        resolve(j);
      });
    });
    req.on('error', reject);
    if (method !== 'GET') req.write(body);
    req.end();
  });
}
// Stripe's nested form encoding: a[b][0][c]=v
function form(obj, prefix) {
  return Object.keys(obj).map(function (k) {
    var key = prefix ? prefix + '[' + k + ']' : k, v = obj[k];
    if (v !== null && typeof v === 'object') return form(v, key);
    return encodeURIComponent(key) + '=' + encodeURIComponent(v);
  }).join('&');
}

// Verify Stripe-Signature: t=…,v1=… (HMAC-SHA256 of "t.payload")
function verifySignature(payload, header, secret, now) {
  if (!header || !secret) return false;
  var t = null, sigs = [];
  String(header).split(',').forEach(function (p) {
    var kv = p.split('=');
    if (kv[0] === 't') t = kv[1];
    if (kv[0] === 'v1') sigs.push(kv[1]);
  });
  if (!t || !sigs.length) return false;
  if (Math.abs((now || Date.now()) / 1000 - +t) > 300) return false;
  var want = crypto.createHmac('sha256', secret).update(t + '.' + payload).digest('hex');
  return sigs.some(function (s) {
    return s.length === want.length && crypto.timingSafeEqual(Buffer.from(s), Buffer.from(want));
  });
}

function send(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}

function readBody(req, max) {
  return new Promise(function (resolve, reject) {
    var chunks = [], n = 0;
    req.on('data', function (c) { n += c.length; if (n > max) { reject(new Error('too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', function () { resolve(Buffer.concat(chunks).toString('utf8')); });
    req.on('error', reject);
  });
}

// Simple per-IP limit: n requests per window for a bucket
Api.prototype.limited = function (req, bucket, n, ms) {
  var ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress || '?';
  var k = bucket + ip, now = Date.now(), h = this.hits.get(k);
  if (!h || h.until < now) { h = { c: 0, until: now + ms }; this.hits.set(k, h); }
  if (this.hits.size > 50000) this.hits.clear();
  return ++h.c > n;
};

Api.prototype.handle = function (req, res) {
  var self = this;
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS');
  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }
  var u = new URL(req.url, 'http://x'), p = u.pathname, m = req.method;
  var auth = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  var acc = this.store.byToken(auth);

  function route() {
    if (p === '/api/config' && m === 'GET') {
      return send(res, 200, { payments: !!self.stripeKey, season: Catalog.season(), skus: Catalog.SKUS });
    }
    if (p === '/api/account' && m === 'POST') {
      if (self.limited(req, 'acc', 20, 3600e3)) return send(res, 429, { error: 'slow down' });
      return send(res, 200, self.store.create());
    }
    if (p === '/api/link/claim' && m === 'POST') {
      if (self.limited(req, 'claim', 10, 600e3)) return send(res, 429, { error: 'slow down' });
      return readBody(req, 1024).then(JSON.parse).then(function (b) {
        var r = self.store.claim(b.code);
        send(res, r ? 200 : 404, r || { error: 'Code not found or expired' });
      });
    }
    if (p === '/api/stripe/webhook' && m === 'POST') return self.webhook(req, res);

    // everything below needs an account
    if (!acc) return send(res, 401, { error: 'no account' });
    if (p === '/api/me' && m === 'GET') {
      return send(res, 200, { id: acc.id, profile: acc.profile, savedAt: acc.savedAt, grants: acc.grants });
    }
    if (p === '/api/profile' && m === 'PUT') {
      return readBody(req, 64 * 1024).then(JSON.parse).then(function (b) {
        if (!b || typeof b.profile !== 'object') return send(res, 400, { error: 'bad profile' });
        self.store.saveProfile(acc, b.profile, +b.savedAt || Date.now());
        send(res, 200, { ok: true });
      });
    }
    if (p === '/api/link' && m === 'POST') return send(res, 200, { code: self.store.linkCode(acc) });
    if (p === '/api/checkout' && m === 'POST') return readBody(req, 1024).then(JSON.parse).then(function (b) { return self.checkout(req, res, acc, b); });
    if (p === '/api/checkout/verify' && m === 'GET') return self.verify(res, acc, u.searchParams.get('session_id'));
    send(res, 404, { error: 'not found' });
  }
  Promise.resolve().then(route).catch(function (e) {
    if (!res.headersSent) send(res, 400, { error: String(e.message || e).slice(0, 120) });
  });
};

Api.prototype.checkout = function (req, res, acc, b) {
  var sku = Catalog.SKUS[b && b.sku];
  if (!this.stripeKey) return send(res, 503, { error: 'Payments are not set up on this server' });
  if (!sku) return send(res, 400, { error: 'unknown item' });
  if (sku.once && acc.grants.some(function (g) { return g.sku === b.sku; })) return send(res, 409, { error: 'Already owned' });
  var season = Catalog.season();
  if (sku.pass && acc.grants.some(function (g) { return g.sku === 'pass' && g.season === season.id; })) return send(res, 409, { error: 'Already unlocked this season' });
  var base = this.publicUrl || ((req.headers['x-forwarded-proto'] || 'http') + '://' + req.headers.host);
  var back = String(b.returnUrl || '');
  if (!/^https?:\/\//.test(back)) back = base + '/';
  back = back.split('#')[0].replace(/[?&]paid=[^&]*/g, '');
  var sep = back.indexOf('?') >= 0 ? '&' : '?';
  return this.stripe(this.stripeKey, 'POST', '/checkout/sessions', {
    mode: 'payment',
    client_reference_id: acc.id,
    success_url: back + sep + 'paid={CHECKOUT_SESSION_ID}',
    cancel_url: back + sep + 'paid=cancel',
    metadata: { account: acc.id, sku: b.sku, season: sku.pass ? season.id : '' },
    line_items: { 0: { quantity: 1, price_data: { currency: 'usd', unit_amount: sku.cents, product_data: { name: 'Pocket Clash · ' + sku.name } } } }
  }).then(function (s) { send(res, 200, { url: s.url, id: s.id }); });
};

Api.prototype.fulfil = function (s) {
  if (!s || s.payment_status !== 'paid' || !s.metadata || !Catalog.SKUS[s.metadata.sku]) return false;
  this.store.grant(s.metadata.account || s.client_reference_id, s.id, s.metadata.sku, s.metadata.season || null);
  return true;
};

Api.prototype.verify = function (res, acc, id) {
  var self = this;
  if (!this.stripeKey || !/^cs_[A-Za-z0-9_]+$/.test(id || '')) return send(res, 400, { error: 'bad session' });
  return this.stripe(this.stripeKey, 'GET', '/checkout/sessions/' + id).then(function (s) {
    if ((s.metadata && s.metadata.account) !== acc.id) return send(res, 403, { error: 'not your purchase' });
    var paid = self.fulfil(s);
    send(res, 200, { paid: paid, grants: acc.grants });
  });
};

Api.prototype.webhook = function (req, res) {
  var self = this;
  return readBody(req, 256 * 1024).then(function (raw) {
    if (!verifySignature(raw, req.headers['stripe-signature'], self.webhookSecret)) return send(res, 400, { error: 'bad signature' });
    var ev = JSON.parse(raw);
    if (ev.type === 'checkout.session.completed' || ev.type === 'checkout.session.async_payment_succeeded') self.fulfil(ev.data && ev.data.object);
    send(res, 200, { received: true });
  });
};

Api.verifySignature = verifySignature;
Api.form = form;
module.exports = Api;
