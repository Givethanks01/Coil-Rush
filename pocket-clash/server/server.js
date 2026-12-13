/*
 * Pocket Clash — real-time multiplayer server.
 *
 * - Serves the static game files.
 * - WebSocket rooms (private codes + quick match per mode).
 * - Server-authoritative: every shot is simulated HERE with the same
 *   deterministic physics + rules the clients use, so a modified client
 *   cannot fake pots, positions or scores.
 * - Live aim streaming, shot clock, reconnect with seat tokens, forfeits.
 */
'use strict';
var http = require('http');
var fs = require('fs');
var path = require('path');
var crypto = require('crypto');
var WebSocket = require('ws');
var P = require('../shared/physics.js');
var Rules = require('../shared/rules.js');
var Store = require('./store.js');
var Api = require('./api.js');

var PORT = +process.env.PORT || 8080;
var ROOT = path.join(__dirname, '..', 'public');
var SHARED = path.join(__dirname, '..', 'shared');
var RECONNECT_GRACE = 60 * 1000;
// Accounts, cloud save and payments (see server/api.js). Payments switch on
// when STRIPE_SECRET_KEY is set; accounts persist in DATA_DIR.
var api = new Api(new Store(process.env.DATA_DIR || path.join(__dirname, '..', 'data')), {
  stripeKey: process.env.STRIPE_SECRET_KEY, webhookSecret: process.env.STRIPE_WEBHOOK_SECRET, publicUrl: process.env.PUBLIC_URL || process.env.RENDER_EXTERNAL_URL
});
process.on('SIGTERM', function () { api.store.flush(); process.exit(0); });
process.on('SIGINT', function () { api.store.flush(); process.exit(0); });
var MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png'
};

// ---- static files ------------------------------------------------------
var server = http.createServer(function (req, res) {
  var url = decodeURIComponent((req.url || '/').split('?')[0]);
  if (url === '/healthz') { res.writeHead(200); res.end('ok'); return; }
  if (url.indexOf('/api/') === 0) { api.handle(req, res); return; }
  var base = ROOT, rel = url;
  if (url.indexOf('/shared/') === 0) { base = SHARED; rel = url.slice('/shared'.length); }
  if (rel.endsWith('/')) rel += 'index.html';
  var file = path.normalize(path.join(base, rel));
  if (file.indexOf(base) !== 0) { res.writeHead(403); res.end(); return; }
  fs.readFile(file, function (err, data) {
    if (err) { res.writeHead(404); res.end('Not found'); return; }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(file)] || 'application/octet-stream',
      'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff'
    });
    res.end(data);
  });
});

// ---- rooms -------------------------------------------------------------
var wss = new WebSocket.Server({ server: server, maxPayload: 8 * 1024 });
var rooms = new Map();   // code -> room
var queues = { '8ball': [], snooker: [], fusion: [] };
var byToken = new Map(); // seat token -> { room, seat }

function code() {
  var A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s;
  do { s = ''; for (var i = 0; i < 5; i++) s += A[crypto.randomInt(A.length)]; } while (rooms.has(s));
  return s;
}
function token() { return crypto.randomBytes(16).toString('hex'); }
function send(ws, msg) { if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg)); }
function cleanName(n) { return String(n || 'Player').replace(/[^\p{L}\p{N} _.\-]/gu, '').trim().slice(0, 16) || 'Player'; }

function makeRoom(mode, priv) {
  var r = {
    code: code(), mode: Rules.MODES[mode] ? mode : '8ball', priv: !!priv, seats: [], state: null, seq: 0,
    deadline: 0, timer: null, rematch: [false, false], breaker: crypto.randomInt(2), games: 0, created: Date.now()
  };
  rooms.set(r.code, r);
  return r;
}

function seat(room, ws) {
  var s = { ws: ws, name: ws.meta.name, rating: ws.meta.rating, token: token(), connected: true, leaveTimer: null };
  room.seats.push(s);
  byToken.set(s.token, { room: room, seat: room.seats.length - 1 });
  ws.meta.room = room; ws.meta.seat = room.seats.length - 1;
  return s;
}

function other(room, i) { return room.seats[1 - i]; }

function publicRoom(room, i) {
  return {
    code: room.code, mode: room.mode, you: i, seq: room.seq,
    players: room.seats.map(function (s) { return { name: s.name, rating: s.rating, connected: s.connected }; }),
    state: room.state, clock: room.deadline ? Math.max(0, room.deadline - Date.now()) : 0,
    token: room.seats[i] && room.seats[i].token
  };
}

function startGame(room) {
  var seed = crypto.randomInt(1, 2147483647);
  var names = room.seats.map(function (s) { return s.name; });
  room.state = Rules.newGame(room.mode, seed, names);
  room.state.turn = (room.breaker + room.games) % 2;
  room.state.msg = names[room.state.turn] + ' to break';
  room.games++;
  room.seq = 0; room.rematch = [false, false];
  armClock(room, 0);
  room.seats.forEach(function (s, i) { send(s.ws, { t: 'start', room: publicRoom(room, i) }); });
}

function armClock(room, animMs) {
  clearTimeout(room.timer);
  if (!room.state || room.state.over) { room.deadline = 0; return; }
  var ms = animMs + Rules.MODES[room.mode].clock * 1000 + 1200;
  room.deadline = Date.now() + ms;
  var seq = room.seq;
  room.timer = setTimeout(function () {
    if (room.seq !== seq || !room.state || room.state.over) return;
    room.state = Rules.timeout(room.state);
    room.seq++;
    armClock(room, 0);
    broadcast(room, { t: 'state', state: room.state, seq: room.seq, why: 'timeout', clock: room.deadline - Date.now() });
  }, ms);
}

function broadcast(room, msg, exceptSeat) {
  room.seats.forEach(function (s, i) { if (i !== exceptSeat) send(s.ws, msg); });
}

function endRoom(room) {
  clearTimeout(room.timer);
  room.seats.forEach(function (s) { clearTimeout(s.leaveTimer); byToken.delete(s.token); });
  rooms.delete(room.code);
}

// ---- message handling ----------------------------------------------------
// chat: plain text only, short, no control characters, a light mask on the worst words
var CHAT_MASK = /\b(fuck\w*|shit\w*|cunt\w*|bitch\w*|nigg\w*|fag\w*|retard\w*)\b/gi;
function cleanChat(t) {
  if (typeof t !== 'string') return '';
  t = t.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e]/g, '').replace(/\s+/g, ' ').trim().slice(0, 80);
  return t.replace(CHAT_MASK, function (w) { return w.charAt(0) + new Array(w.length).join('*'); });
}
var handlers = {
  hello: function (ws, m) {
    ws.meta.name = cleanName(m.name);
    ws.meta.rating = Math.max(0, Math.min(4000, m.rating | 0)) || 1000;
    // reconnect?
    var ref = m.token && byToken.get(String(m.token));
    if (ref && rooms.get(ref.room.code) === ref.room) {
      var room = ref.room, s = room.seats[ref.seat];
      if (s.ws && s.ws !== ws) try { s.ws.close(4000, 'replaced'); } catch (e) { /* ignore */ }
      s.ws = ws; s.connected = true; clearTimeout(s.leaveTimer);
      ws.meta.room = room; ws.meta.seat = ref.seat;
      send(ws, { t: 'resume', room: publicRoom(room, ref.seat) });
      broadcast(room, { t: 'opp', connected: true }, ref.seat);
      return;
    }
    send(ws, { t: 'welcome', online: wss.clients.size });
  },
  create: function (ws, m) {
    leave(ws);
    var room = makeRoom(m.mode, true);
    seat(room, ws);
    send(ws, { t: 'room', room: publicRoom(room, 0) });
  },
  join: function (ws, m) {
    var room = rooms.get(String(m.code || '').toUpperCase().trim());
    if (!room) return send(ws, { t: 'error', msg: 'Room not found' });
    if (room.seats.length >= 2) return send(ws, { t: 'error', msg: 'Room is full' });
    leave(ws);
    seat(room, ws);
    startGame(room);
  },
  quick: function (ws, m) {
    leave(ws);
    var mode = Rules.MODES[m.mode] ? m.mode : '8ball', q = queues[mode];
    // pick the waiting player with the closest rating
    var best = -1, bd = 1e9;
    for (var i = 0; i < q.length; i++) {
      if (q[i].readyState !== WebSocket.OPEN) continue;
      var d = Math.abs(q[i].meta.rating - ws.meta.rating);
      if (d < bd) { bd = d; best = i; }
    }
    if (best < 0) { q.push(ws); ws.meta.queued = mode; return send(ws, { t: 'queued', mode: mode }); }
    var opp = q.splice(best, 1)[0];
    opp.meta.queued = null;
    var room = makeRoom(mode, false);
    seat(room, opp); seat(room, ws);
    startGame(room);
  },
  cancel: function (ws) { leave(ws); send(ws, { t: 'left' }); },
  aim: function (ws, m) {
    var room = ws.meta.room;
    if (!room || !room.state || room.state.turn !== ws.meta.seat) return;
    var now = Date.now();
    if (now - (ws.meta.lastAim || 0) < 30) return; // ~33 Hz cap
    ws.meta.lastAim = now;
    var a = { t: 'aim', dx: +m.dx || 0, dy: +m.dy || 0, power: +m.power || 0, spinX: +m.spinX || 0, spinY: +m.spinY || 0 };
    if (m.cue && isFinite(+m.cue.x) && isFinite(+m.cue.y)) a.cue = { x: +m.cue.x, y: +m.cue.y };
    if (m.called !== undefined) a.called = m.called | 0;
    broadcast(room, a, ws.meta.seat);
  },
  shoot: function (ws, m) {
    var room = ws.meta.room;
    if (!room || !room.state || room.state.over) return;
    if (room.state.turn !== ws.meta.seat) return send(ws, { t: 'error', msg: 'Not your turn' });
    if ((m.seq | 0) !== room.seq) return send(ws, { t: 'sync', room: publicRoom(room, ws.meta.seat) });
    var res = Rules.playShot(room.state, m.shot);
    if (!res) return send(ws, { t: 'error', msg: 'Illegal shot', sync: publicRoom(room, ws.meta.seat) });
    room.state = res.state;
    room.seq++;
    var animMs = Math.ceil(res.sim.time * 1000);
    armClock(room, animMs);
    broadcast(room, { t: 'shot', shot: res.shot, seq: room.seq, state: room.state, clock: room.deadline - Date.now() });
  },
  emote: function (ws, m) {
    var room = ws.meta.room, now = Date.now();
    if (!room || now - (ws.meta.lastEmote || 0) < 1500) return;
    ws.meta.lastEmote = now;
    broadcast(room, { t: 'emote', id: Math.max(0, Math.min(11, m.id | 0)), seat: ws.meta.seat });
  },
  chat: function (ws, m) {
    var room = ws.meta.room, now = Date.now();
    if (!room || now - (ws.meta.lastChat || 0) < 900) return;
    var text = cleanChat(m.text);
    if (!text) return;
    ws.meta.lastChat = now;
    broadcast(room, { t: 'chat', text: text, seat: ws.meta.seat });
  },
  concede: function (ws) {
    var room = ws.meta.room;
    if (!room || !room.state || room.state.over) return;
    room.state = Rules.concede(room.state, ws.meta.seat);
    room.seq++; armClock(room, 0);
    broadcast(room, { t: 'state', state: room.state, seq: room.seq, why: 'concede' });
  },
  rematch: function (ws) {
    var room = ws.meta.room;
    if (!room || !room.state || !room.state.over || room.seats.length < 2) return;
    room.rematch[ws.meta.seat] = true;
    broadcast(room, { t: 'rematch', seat: ws.meta.seat });
    if (room.rematch[0] && room.rematch[1]) startGame(room);
  },
  ping: function (ws, m) { send(ws, { t: 'pong', n: m.n }); }
};

function leave(ws) {
  var mq = ws.meta.queued;
  if (mq) { var q = queues[mq], i = q.indexOf(ws); if (i >= 0) q.splice(i, 1); ws.meta.queued = null; }
  var room = ws.meta.room;
  if (!room) return;
  var si = ws.meta.seat;
  ws.meta.room = null; ws.meta.seat = null;
  if (!room.state || room.seats.length < 2) { endRoom(room); return; }
  if (!room.state.over) {
    room.state = Rules.concede(room.state, si);
    room.seq++;
    broadcast(room, { t: 'state', state: room.state, seq: room.seq, why: 'left' }, si);
  }
  broadcast(room, { t: 'opp', connected: false, left: true }, si);
  endRoom(room);
}

wss.on('connection', function (ws) {
  ws.meta = { name: 'Player', rating: 1000, room: null, seat: null, alive: true, msgs: 0, win: Date.now() };
  ws.on('pong', function () { ws.meta.alive = true; });
  ws.on('message', function (data) {
    var now = Date.now();
    if (now - ws.meta.win > 1000) { ws.meta.win = now; ws.meta.msgs = 0; }
    if (++ws.meta.msgs > 60) return; // flood guard
    var m;
    try { m = JSON.parse(data); } catch (e) { return; }
    if (!m || typeof m.t !== 'string' || !Object.prototype.hasOwnProperty.call(handlers, m.t)) return;
    try { handlers[m.t](ws, m); } catch (e) { console.error('handler error', m.t, e); }
  });
  ws.on('close', function () {
    var mq = ws.meta.queued;
    if (mq) { var q = queues[mq], i = q.indexOf(ws); if (i >= 0) q.splice(i, 1); }
    var room = ws.meta.room;
    if (!room) return;
    var si = ws.meta.seat, s = room.seats[si];
    if (!s || s.ws !== ws) return;
    if (!room.state || room.seats.length < 2) { endRoom(room); return; }
    s.connected = false;
    broadcast(room, { t: 'opp', connected: false, grace: RECONNECT_GRACE }, si);
    s.leaveTimer = setTimeout(function () {
      if (s.connected) return;
      if (room.state && !room.state.over) {
        room.state = Rules.concede(room.state, si);
        room.state.reason = s.name + ' disconnected';
        room.state.msg = room.state.reason;
        room.seq++;
        broadcast(room, { t: 'state', state: room.state, seq: room.seq, why: 'disconnect' }, si);
      }
      endRoom(room);
    }, RECONNECT_GRACE);
  });
});

// heartbeat + stale room cleanup
setInterval(function () {
  wss.clients.forEach(function (ws) {
    if (!ws.meta.alive) return ws.terminate();
    ws.meta.alive = false; ws.ping();
  });
  var now = Date.now();
  rooms.forEach(function (r) {
    if (!r.state && now - r.created > 30 * 60 * 1000) endRoom(r);
  });
}, 15000);

if (require.main === module) {
  server.listen(PORT, function () { console.log('Pocket Clash running on http://localhost:' + PORT); });
}
module.exports = { server: server, wss: wss, rooms: rooms, api: api };
