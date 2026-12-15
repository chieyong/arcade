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
