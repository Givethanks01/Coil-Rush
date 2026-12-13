/* Pocket Clash — WebSocket client with auto-reconnect and seat resume. */
(function () {
  'use strict';
  var ws = null, handlers = {}, queue = [], wantOpen = false, retry = 0, hello = null, pingT = null;

  function url() {
    var q = new URLSearchParams(location.search).get('server');
    if (q) return q;
    if (window.PC_SERVER) return window.PC_SERVER;
    if (window.PC_STANDALONE) return null;
    if (location.protocol !== 'http:' && location.protocol !== 'https:') return null;
    return (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host;
  }

  function emit(type, data) { (handlers[type] || []).forEach(function (f) { f(data); }); }

  function open() {
    var u = url();
    if (!u) { emit('status', { ok: false, text: 'Online play needs the Pocket Clash server. This copy is offline-only: play vs Computer or Pass & play, or run the server (npm start) for live matches.' }); return; }
    wantOpen = true;
    if (ws && (ws.readyState === 0 || ws.readyState === 1)) return;
    emit('status', { ok: null, text: 'Connecting…' });
    try { ws = new WebSocket(u); } catch (e) { scheduleRetry(); return; }
    ws.onopen = function () {
      retry = 0;
      emit('status', { ok: true, text: 'Connected' });
      var h = hello ? hello() : {};
      var tok = sessionStorage.getItem('pc_token');
      if (tok) h.token = tok;
      h.t = 'hello';
      ws.send(JSON.stringify(h));
      while (queue.length) ws.send(queue.shift());
      clearInterval(pingT);
      var n = 0;
      pingT = setInterval(function () { send({ t: 'ping', n: ++n, at: Date.now() }); }, 5000);
    };
    ws.onmessage = function (e) {
      var m; try { m = JSON.parse(e.data); } catch (err) { return; }
      if (m.room && m.room.token) sessionStorage.setItem('pc_token', m.room.token);
      emit('msg', m); emit(m.t, m);
    };
    ws.onclose = function () {
      clearInterval(pingT);
      emit('status', { ok: false, text: 'Disconnected — reconnecting…' });
      if (wantOpen) scheduleRetry();
    };
    ws.onerror = function () { /* onclose follows */ };
  }

  function scheduleRetry() {
    retry++;
    setTimeout(function () { if (wantOpen) open(); }, Math.min(8000, 500 * Math.pow(1.7, retry)));
  }

  function send(obj) {
    var s = JSON.stringify(obj);
    if (ws && ws.readyState === 1) ws.send(s);
    else if (obj.t !== 'aim' && obj.t !== 'ping') queue.push(s);
  }

  window.PCNet = {
    available: function () { return !!url(); },
    open: open,
    close: function () { wantOpen = false; sessionStorage.removeItem('pc_token'); if (ws) ws.close(); },
    forgetSeat: function () { sessionStorage.removeItem('pc_token'); },
    send: send,
    on: function (type, f) { (handlers[type] = handlers[type] || []).push(f); },
    setHello: function (f) { hello = f; },
    connected: function () { return ws && ws.readyState === 1; }
  };
})();
