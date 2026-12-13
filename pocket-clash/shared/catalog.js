/*
 * Pocket Clash — store catalog and Season Pass.
 *
 * Shared by the game and the server so prices, rewards and what a purchase
 * grants can never disagree. Everything sold is cosmetic or coins: no item
 * changes how the balls move, so the game stays fair (never pay-to-win).
 *
 * Prices are in US cents. Change them here; the server charges exactly this.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PCCatalog = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---- real-money products ------------------------------------------------
  // once: can be bought one time per account. pass: unlocks the premium track
  // of the season it was bought in.
  var SKUS = {
    coins_s: { name: 'Handful of Coins', coins: 2000, cents: 99 },
    coins_m: { name: 'Stack of Coins', coins: 6500, cents: 299, tag: 'Popular' },
    coins_l: { name: 'Bag of Coins', coins: 15000, cents: 599 },
    coins_xl: { name: 'Vault of Coins', coins: 40000, cents: 1299, tag: 'Best value' },
    starter: { name: 'Starter Pack', coins: 5000, items: ['neon', 'violet'], noAds: true, cents: 299, once: true, blurb: '5,000 coins + Neon cue + Violet felt + no ads' },
    noads: { name: 'Remove Ads', noAds: true, cents: 199, once: true, blurb: 'No breaks between matches. Reward ads stay optional.' },
    pass: { name: 'Season Pass', pass: true, cents: 499, blurb: 'Unlock the premium track: exclusive cues, felt and 3× the coins' }
  };

  // ---- Season Pass ----------------------------------------------------------
  // A season is one calendar month (UTC). 30 tiers, 100 pass XP each.
  // Pass XP comes from playing: the same XP a match or trick shot gives.
  var TIERS = 30, TIER_XP = 100, EPOCH = { y: 2026, m: 11 }; // Season 1 = December 2026

  function season(now) {
    var d = new Date(now === undefined ? Date.now() : now);
    var y = d.getUTCFullYear(), m = d.getUTCMonth();
    var n = (y - EPOCH.y) * 12 + (m - EPOCH.m) + 1;
    return {
      id: y + '-' + (m < 9 ? '0' : '') + (m + 1), n: Math.max(1, n),
      ends: Date.UTC(m === 11 ? y + 1 : y, (m + 1) % 12, 1)
    };
  }

  // Exclusive items: only from the pass or packs, never sold for coins.
  var EXCLUSIVE = {
    cues: [['aurora', 'Aurora', 'Pass · free tier 20'], ['phantom', 'Phantom', 'Pass · premium tier 15'], ['crown', 'Crown Jewel', 'Pass · premium tier 30']],
    felts: [['sunset', 'Sunset', 'Pass · free tier 10'], ['midnight', 'Midnight', 'Pass · premium tier 5']]
  };

  // reward: { coins } or { item, kind: 'cue'|'felt', name }
  function reward(track, tier) {
    if (track === 'free') {
      if (tier === 10) return { item: 'sunset', kind: 'felt', name: 'Sunset felt' };
      if (tier === 20) return { item: 'aurora', kind: 'cue', name: 'Aurora cue' };
      if (tier === 30) return { coins: 2500 };
      return { coins: tier % 5 === 0 ? 300 : 100 };
    }
    if (tier === 5) return { item: 'midnight', kind: 'felt', name: 'Midnight felt' };
    if (tier === 15) return { item: 'phantom', kind: 'cue', name: 'Phantom cue' };
    if (tier === 30) return { item: 'crown', kind: 'cue', name: 'Crown Jewel cue' };
    return { coins: tier % 5 === 0 ? 1000 : 350 };
  }

  function tierOf(xp) { return Math.min(TIERS, Math.floor((xp || 0) / TIER_XP)); }

  // Fresh pass state for the current season (keeps it if the season matches)
  function passState(p, now) {
    var s = season(now);
    if (!p || p.season !== s.id) p = { season: s.id, xp: 0, premium: false, free: [], prem: [] };
    return p;
  }

  // ---- purchases → profile --------------------------------------------------
  // grant = { id, sku, season } as stored by the server after a verified payment.
  // Applies once (profile.applied remembers ids). Returns a short summary or null.
  function applyGrant(profile, grant, now) {
    var sku = SKUS[grant.sku];
    profile.applied = profile.applied || [];
    if (!sku || profile.applied.indexOf(grant.id) >= 0) return null;
    profile.applied.push(grant.id);
    var got = [];
    if (sku.coins) { profile.coins = (profile.coins || 0) + sku.coins; got.push(sku.coins.toLocaleString('en-US') + ' coins'); }
    (sku.items || []).forEach(function (it) { if (profile.owned.indexOf(it) < 0) profile.owned.push(it); });
    if (sku.items) got.push(sku.items.length + ' items');
    if (sku.noAds) { profile.noAds = true; got.push('no ads'); }
    if (sku.pass) {
      profile.pass = passState(profile.pass, now);
      if (!grant.season || grant.season === profile.pass.season) { profile.pass.premium = true; got.push('Season Pass premium'); }
    }
    return { name: sku.name, got: got.join(' + ') };
  }

  function price(cents) { return '$' + (cents / 100).toFixed(2); }

  return {
    SKUS: SKUS, TIERS: TIERS, TIER_XP: TIER_XP, EXCLUSIVE: EXCLUSIVE,
    season: season, reward: reward, tierOf: tierOf, passState: passState, applyGrant: applyGrant, price: price
  };
});
