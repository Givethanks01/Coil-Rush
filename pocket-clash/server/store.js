/*
 * Pocket Clash — tiny account store.
 *
 * One JSON file (DATA_DIR/accounts.json), kept in memory and written
 * atomically a moment after each change. Plenty for a launch (tens of
 * thousands of players). Swap for Postgres/Redis later behind the same API.
 *
 * Tokens are stored only as SHA-256 hashes.
 */
'use strict';
var fs = require('fs');
var path = require('path');
var crypto = require('crypto');

function Store(dir) {
  this.file = dir ? path.join(dir, 'accounts.json') : null;
  this.db = { accounts: {}, tokens: {}, sessions: {}, links: {} };
  this.timer = null;
  if (this.file) {
    fs.mkdirSync(dir, { recursive: true });
    try { this.db = JSON.parse(fs.readFileSync(this.file, 'utf8')); } catch (e) { /* new store */ }
    ['accounts', 'tokens', 'sessions', 'links'].forEach(function (k) { this.db[k] = this.db[k] || {}; }, this);
  }
}

function hash(t) { return crypto.createHash('sha256').update(String(t)).digest('hex'); }

Store.prototype.save = function () {
  if (!this.file || this.timer) return;
  var self = this;
  this.timer = setTimeout(function () { self.flush(); }, 250);
};
Store.prototype.flush = function () {
  clearTimeout(this.timer); this.timer = null;
  if (!this.file) return;
  var tmp = this.file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(this.db));
  fs.renameSync(tmp, this.file);
};

Store.prototype.create = function () {
  var id = 'u_' + crypto.randomBytes(8).toString('hex'), tok = crypto.randomBytes(24).toString('hex');
  this.db.accounts[id] = { id: id, created: Date.now(), profile: null, savedAt: 0, grants: [] };
  this.db.tokens[hash(tok)] = id;
  this.save();
  return { id: id, token: tok };
};

Store.prototype.byToken = function (tok) {
  if (!tok) return null;
  var id = this.db.tokens[hash(tok)];
  return id ? this.db.accounts[id] || null : null;
};

Store.prototype.saveProfile = function (acc, profile, savedAt) {
  acc.profile = profile; acc.savedAt = savedAt || Date.now(); this.save();
};

// Idempotent: the same payment (session id) is only ever granted once.
Store.prototype.grant = function (accId, grantId, sku, season) {
  var acc = this.db.accounts[accId];
  if (!acc) return false;
  if (this.db.sessions[grantId]) return false;
  this.db.sessions[grantId] = accId;
  acc.grants.push({ id: grantId, sku: sku, season: season || null, at: Date.now() });
  this.save();
  return true;
};

// Short code to move an account to another device (valid 15 minutes, single use)
Store.prototype.linkCode = function (acc) {
  var A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', c, now = Date.now();
  Object.keys(this.db.links).forEach(function (k) { if (this.db.links[k].exp < now) delete this.db.links[k]; }, this);
  do { c = ''; for (var i = 0; i < 6; i++) c += A[crypto.randomInt(A.length)]; } while (this.db.links[c]);
  this.db.links[c] = { id: acc.id, exp: now + 15 * 60 * 1000 };
  this.save();
  return c;
};
Store.prototype.claim = function (code) {
  var l = this.db.links[String(code || '').toUpperCase()];
  if (!l || l.exp < Date.now() || !this.db.accounts[l.id]) return null;
  delete this.db.links[String(code).toUpperCase()];
  var tok = crypto.randomBytes(24).toString('hex');
  this.db.tokens[hash(tok)] = l.id;
  this.save();
  return { id: l.id, token: tok };
};

module.exports = Store;
