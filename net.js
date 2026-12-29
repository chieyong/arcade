// Online play for two devices: both share one "room" in Firebase Realtime Database.
// Uses the REST API (fetch to write, EventSource to listen), so no library is needed.
// Room: rooms/<CODE>  { game, t, s: state from the host, g: input from the guest }
const ArcadeNet = (() => {
  // the database lives in Belgium (europe-west1); the US address is a fallback
  let DBS = ['https://arcade-cabinet-5f38b-default-rtdb.europe-west1.firebasedatabase.app', 'https://arcade-cabinet-5f38b-default-rtdb.firebaseio.com'], DB = DBS[0];
  try { const o = localStorage.getItem('arcade-db'); if (o) DBS = [DB = o] } catch (e) {}
  const url = p => DB + '/rooms/' + p + '.json';
  async function first(path) { // the first read also picks the address that works
    let err;
    for (const d of DBS) { DB = d; try { const v = await req(path, 'GET'); DBS = [d]; return v } catch (e) { err = e } }
    throw err;
  }
  const CH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O or 1/I mix-ups
  const newCode = () => Array.from({ length: 4 }, () => CH[Math.random() * CH.length | 0]).join('');
  async function req(path, method, body) {
    const r = await fetch(url(path), { method, body: body === undefined ? undefined : JSON.stringify(body), keepalive: method === 'DELETE' });
    if (!r.ok) throw new Error('db ' + r.status);
    return r.json();
  }
  function room(code, role) {
    const ess = [], out = {};
    return {
      code, role,
      // listen to one child; fn gets the whole value (or null when it is gone)
      on(child, fn) {
        let val = null;
        const es = new EventSource(url(code + '/' + child));
        const apply = (path, data, patch) => {
          const keys = path.split('/').filter(Boolean);
          if (!keys.length) { val = patch ? Object.assign(val || {}, data) : data; return }
          val = val || {};
          let o = val;
          for (let i = 0; i < keys.length - 1; i++) o = o[keys[i]] = o[keys[i]] || {};
          const k = keys[keys.length - 1];
          if (patch) o[k] = Object.assign(o[k] || {}, data); else if (data === null) delete o[k]; else o[k] = data;
        };
        es.addEventListener('put', e => { const d = JSON.parse(e.data); apply(d.path, d.data); fn(val) });
        es.addEventListener('patch', e => { const d = JSON.parse(e.data); apply(d.path, d.data, true); fn(val) });
        es.addEventListener('cancel', () => fn(null));
        ess.push(es);
      },
      // send the latest value; while a write is under way only the newest one waits
      send(child, v) {
        const o = out[child] = out[child] || {};
        o.next = v;
        if (o.busy) return;
        const go = () => {
          if (o.next === undefined) { o.busy = false; return }
          const body = o.next; o.next = undefined; o.busy = true;
          req(code + '/' + child, 'PUT', body).catch(() => {}).then(go);
        };
        go();
      },
      leave() {
        ess.forEach(es => es.close());
        try { fetch(url(role === 'host' ? code : code + '/g'), { method: 'DELETE', keepalive: true }) } catch (e) {}
      }
    };
  }
  return {
    async host(game) {
      for (let i = 0; i < 6; i++) {
        const code = newCode();
        if (await first(code) === null) { await req(code, 'PUT', { game, t: Date.now() }); return room(code, 'host') }
      }
      throw new Error('no free code');
    },
    async join(game, code) {
      code = (code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (code.length !== 4) throw new Error('Enter the 4-letter code');
      const r = await first(code);
      if (!r || r.game !== game) throw new Error('No game with code ' + code);
      return room(code, 'guest');
    },
    link(game, code) { return location.origin + location.pathname.replace(/[^/]*$/, '') + game + '.html#join=' + code }
  };
})();

// Online mode for a game, shared by all games except Pong (which has its own).
// The host runs the game as "2 players" and sends what it shows; the guest is player 2, sends its input and only draws.
// c: { game, name:[p1,p2], canvas, flip, msg, show(a,b,c), choices(rows,go), rows(), tap(), pause(), setTwo(), reset(), layout(),
//      snap(), apply(v), onEv(e), input(), onInput(v), beep(...args), playing() }
ArcadeNet.play = function (c) {
  if (!document.getElementById('netCss')) {
    const st = document.createElement('style'); st.id = 'netCss';
    st.textContent = '.opts input.code{flex:1;min-width:0;min-height:36px;font:700 18px system-ui,sans-serif;letter-spacing:5px;text-align:center;text-transform:uppercase;border:2px solid currentColor;border-radius:8px;background:rgba(0,0,0,.35);color:inherit;padding:0 4px}';
    document.head.append(st);
  }
  const o = { online: false, role: '', peer: false, err: '', net: null };
  let seen = { go: 0, pz: 0, e: 0 }, gIn = { go: 0, pz: 0, e: [0] }, lastIn = 0, lastSent = 0, lastKey = '', msgKey = '', sfx = [], sfxN = 0, sfxSeen = 0, lost = false;
  const el = (t, x) => { const e = document.createElement(t); if (x != null) e.textContent = x; return e };
  const btn = (t, fn, cls) => { const b = el('button', t); if (cls) b.className = cls; b.onclick = e => { e.stopPropagation(); fn() }; return b };
  o.guest = () => o.role === 'guest';
  o.host = () => o.role === 'host';
  o.set = v => { if (o.online === v) return; if (v) c.setTwo(); o.online = v; if (!v) o.leave(); c.layout && c.layout() };
  o.leave = txt => {
    if (o.net) o.net.leave();
    o.net = null; o.role = ''; o.peer = false; seen = { go: 0, pz: 0, e: 0 }; msgKey = ''; lost = false;
    c.canvas.style.transform = '';
    if (/join=/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
    if (txt !== undefined) { o.err = txt; c.layout && c.layout(); c.reset() }
  };
  // the start card while online
  o.card = () => {
    if (!o.net) {
      c.show('Play online', 'Play a friend on their own phone', o.err);
      c.choices(c.rows(), () => {});
      const box = c.msg.querySelector('.opts'); box.querySelector('.go').remove();
      const row = el('p'); row.className = 'row';
      const inp = el('input'); inp.className = 'code'; inp.placeholder = 'CODE'; inp.maxLength = 4; inp.autocapitalize = 'characters'; inp.autocomplete = 'off'; inp.spellcheck = false;
      inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') o.join(inp.value) };
      row.append(inp, btn('Join', () => o.join(inp.value)));
      box.append(btn('Create game', o.create, 'go'), row);
      return;
    }
    const box = el('div'); box.className = 'opts'; box.addEventListener('pointerdown', e => e.stopPropagation());
    if (!o.peer) {
      c.show('Your code: ' + o.net.code, 'Send the link to a friend', 'Waiting for your friend…');
      const link = ArcadeNet.link(c.game, o.net.code);
      box.append(btn(navigator.share ? 'Share link' : 'Copy link', () => {
        if (navigator.share) navigator.share({ title: document.title, text: 'Play ' + document.title + ' with me! Code ' + o.net.code, url: link }).catch(() => {});
        else { navigator.clipboard && navigator.clipboard.writeText(link); const s = c.msg.querySelector('small'); if (s) s.textContent = 'Link copied · waiting…' }
      }, 'go'));
    } else {
      c.show(o.host() ? 'Friend joined!' : 'Joined ' + o.net.code, 'You are ' + c.name[o.host() ? 0 : 1], o.host() ? 'Your friend plays ' + c.name[1] : 'Wait for the start or tap Start');
      box.append(btn('Start ▶', o.go, 'go'));
    }
    box.append(btn('Leave', () => o.leave('')));
    (c.msg.querySelector('div') || c.msg).append(box);
  };
  o.create = async () => {
    o.err = '';
    try { o.net = await ArcadeNet.host(c.game) } catch (e) { o.err = 'Online is not available (' + e.message + ')'; c.reset(); return }
    o.role = 'host'; c.layout && c.layout(); c.reset();
    o.net.on('g', v => {
      if (!o.net) return;
      if (!v) { if (o.peer) o.leave('Your friend left'); return }
      lastIn = Date.now();
      if (!o.peer) { o.peer = true; seen = { go: v.go || 0, pz: v.pz || 0, e: (v.e || [0])[0] }; c.reset() }
      if (lost) { lost = false; if (c.playing()) c.show('Pause', '', 'Tap to continue'); else c.reset() }
      if (c.onInput && v.i != null) c.onInput(v.i);
      const e = v.e || [0], n = e[0] - seen.e;
      if (n > 0) { e.slice(1).slice(-n).forEach(x => c.onEv(x)); seen.e = e[0] }
      if ((v.go || 0) !== seen.go) { seen.go = v.go || 0; c.tap() }
      if ((v.pz || 0) !== seen.pz) { seen.pz = v.pz || 0; c.pause() }
    });
  };
  o.join = async code => {
    o.err = '';
    try { o.net = await ArcadeNet.join(c.game, code) } catch (e) { o.err = e.message; c.reset(); return }
    o.role = 'guest'; o.peer = true; o.gotS = false; gIn = { go: 0, pz: 0, e: [0] }; lastIn = Date.now();
    if (c.flip) c.canvas.style.transform = 'rotate(180deg)';
    c.layout && c.layout();
    o.net.on('s', v => {
      if (!o.net) return;
      if (!v) { if (o.gotS) o.leave('Your friend left'); return }
      o.gotS = true; lastIn = Date.now(); lost = false;
      c.apply(v.d);
      (v.f || []).forEach(([n, a]) => { if (n > sfxSeen) { sfxSeen = n; c.beep(...a) } });
      // messages: the host's text, or our own card while the host shows its start card
      const k = JSON.stringify(v.m);
      if (k !== msgKey) { msgKey = k; if (v.m === 1) { c.msg.innerHTML = ''; o.card() } else if (!v.m) c.msg.innerHTML = ''; else c.show(...v.m) }
    });
    o.tick(true); c.reset();
  };
  // guest: tap = start / next round / resume (the host decides)
  o.go = () => { if (o.guest()) gIn.go++; else if (o.peer) c.tap() };
  o.pz = () => { gIn.pz++ };
  o.ev = e => { const a = gIn.e; a.push(e); a[0]++; if (a.length > 11) a.splice(1, 1) };
  o.rec = a => { if (o.host() && o.peer) { sfx.push([++sfxN, [...a]]); if (sfx.length > 12) sfx.shift() } };
  function msgNow() {
    const m = c.msg;
    if (!m.textContent.trim()) return 0;
    if (m.querySelector('.opts')) return 1;
    return [...m.querySelectorAll('b,span,small')].map(x => x.textContent).slice(0, 3);
  }
  o.tick = force => {
    if (!o.net) return;
    const now = Date.now();
    if (o.host() && o.peer) { sfx = sfx.filter(([n]) => n > sfxN - 12); o.net.send('s', { d: c.snap(), m: msgNow(), f: sfx, t: now }) }
    if (o.guest()) {
      if (c.input) gIn.i = c.input();
      const k = JSON.stringify(gIn);
      if (force || k !== lastKey || now - lastSent > 1000) { lastKey = k; lastSent = now; o.net.send('g', Object.assign({ t: now }, gIn)) }
    }
    // no news for 6 s: say so (the host also pauses)
    if (o.peer && !lost && now - lastIn > 6000 && lastIn) {
      lost = true; msgKey = '';
      if (o.host()) c.pause(true);
      c.show('Connection lost', '', 'Waiting for your friend…');
    }
  };
  addEventListener('pagehide', () => { if (o.net) o.net.leave() });
  // a shared link (game.html#join=CODE) joins straight away
  o.auto = () => { const m = location.hash.match(/join=([A-Za-z0-9]{4})/); if (m) { o.set(true); o.join(m[1]) } };
  return o;
};

// Screen lock for every game: the page never scrolls, bounces or zooms, also with two fingers.
// iPhone ignores user-scalable=no and overflow:hidden for this, so the browser gestures are stopped here.
// Pointer events (the controls) keep working.
(() => {
  const st = document.createElement('style');
  st.textContent = 'html,body{overflow:hidden;overscroll-behavior:none;touch-action:none}body{position:fixed;inset:0;width:100%}';
  document.head.append(st);
  const stop = e => { if (e.cancelable) e.preventDefault() };
  document.addEventListener('touchmove', e => {
    // one finger on a normal button, link or field: leave it alone, so a slightly moving tap still counts
    if (e.touches.length === 1 && e.target.closest && e.target.closest('#bar,.opts,a,input')) return;
    stop(e);
  }, { passive: false });
  for (const t of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(t, stop, { passive: false });
  // the keyboard (game code field) can push the page up: put it back
  document.addEventListener('focusout', () => setTimeout(() => scrollTo(0, 0), 50));
})();

// Every game opens in full screen (body.fs, see arcadeFs() in the game). The browser only allows its own
// full screen after a tap, so on a phone the first tap asks for that too.
(() => {
  document.body.classList.add('fs');
  const st = document.createElement('style');
  // exit button: a solid white tab on the left edge, above the middle so it stays clear of the maze side exit
  st.textContent = 'html body.fs #fsBtn{top:38%;left:env(safe-area-inset-left);min-width:28px;min-height:56px;border-radius:0 12px 12px 0;background:#fff;color:#111;opacity:1;box-shadow:0 0 0 2px #111,0 2px 10px rgba(0,0,0,.5)}'
    + 'html body.fs #fsBtn .off{width:22px;height:22px;stroke-width:3}';
  document.head.append(st);
  const first = e => {
    if (e.pointerType === 'mouse') return;
    removeEventListener('pointerup', first, true);
    if (e.target.closest && e.target.closest('#fsBtn')) return; // this tap leaves full screen
    if (document.body.classList.contains('fs')) arcadeFs(true);
  };
  addEventListener('pointerup', first, true);
})();

// Restart button for every game: hold it (or the R key) to start all over with the same settings.
// A short tap only shows "Hold to restart", so it never happens by accident.
// can() = is there a game to restart, go() = restart it
function arcadeRestart(can, go) {
  const HOLD = 800, st = document.createElement('style');
  st.textContent = '#rsBtn{position:absolute;top:max(6px,env(safe-area-inset-top));left:50px;z-index:6;min-height:40px;min-width:40px;display:flex;align-items:center;justify-content:center;color:inherit;opacity:.85;cursor:pointer;touch-action:none;-webkit-touch-callout:none;user-select:none;-webkit-user-select:none}'
    // full screen: a dark tab above the white exit tab
    + 'body.fs #rsBtn{position:fixed;top:calc(38% - 86px);left:env(safe-area-inset-left);min-width:28px;min-height:44px;border-radius:0 12px 12px 0;background:#111;color:#fff;box-shadow:0 0 0 2px rgba(255,255,255,.6)}'
    + '#rsBtn[hidden]{display:none}'
    + '#rsTip{position:absolute;left:0;top:calc(100% + 6px);padding:10px 14px;border-radius:10px;background:#111;color:#fff;box-shadow:0 0 0 2px #fff,0 2px 12px rgba(0,0,0,.5);font:700 15px system-ui,sans-serif;letter-spacing:0;white-space:nowrap;overflow:hidden;pointer-events:none}'
    + 'body.fs #rsTip{left:calc(100% + 26px);top:50%;transform:translateY(-50%)}'
    + '#rsTip[hidden]{display:none}#rsTip i{position:absolute;left:0;bottom:0;height:5px;width:0;background:#3df57a}';
  const b = document.createElement('a'), tip = document.createElement('span'), bar = document.createElement('i');
  b.id = 'rsBtn'; b.setAttribute('role', 'button'); b.setAttribute('aria-label', 'Hold to restart'); b.title = 'Hold to restart (R)'; b.hidden = true;
  b.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19.5 12a7.5 7.5 0 1 1-2.3-5.4L20 9.2"/><path d="M20 4v5.2h-5.2"/></svg>';
  tip.id = 'rsTip'; tip.hidden = true; tip.append('Hold to restart', bar); b.append(tip);
  document.head.append(st); document.body.append(b);
  let t0 = 0, raf = 0, hide = 0, sx = 0, sy = 0;
  const frame = () => {
    if (!can()) return stop();
    const p = Math.min(1, (performance.now() - t0) / HOLD);
    bar.style.width = p * 100 + '%';
    if (p < 1) { raf = requestAnimationFrame(frame); return }
    t0 = 0; tip.hidden = true; go();
  };
  const begin = () => { if (t0 || !can()) return; clearTimeout(hide); t0 = performance.now(); tip.hidden = false; raf = requestAnimationFrame(frame) };
  const stop = () => { if (!t0) return; t0 = 0; cancelAnimationFrame(raf); bar.style.width = 0; hide = setTimeout(() => { tip.hidden = true }, 1200) };
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); sx = e.clientX; sy = e.clientY; try { b.setPointerCapture(e.pointerId) } catch (x) {} begin() });
  b.addEventListener('pointermove', e => { if (Math.hypot(e.clientX - sx, e.clientY - sy) > 30) stop() }); // slid off: not meant
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, stop);
  b.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('keydown', e => { if (e.code === 'KeyR' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && e.target.tagName !== 'INPUT') begin() });
  addEventListener('keyup', e => { if (e.code === 'KeyR') stop() });
  addEventListener('blur', stop);
  setInterval(() => { const h = !can(); if (b.hidden !== h) b.hidden = h }, 200);
}
