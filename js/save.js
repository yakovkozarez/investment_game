// Сохранения: сразу в браузер, а когда доступно, ещё и в облако игрока (личный документ, его видит только он).
const Save = (() => {
  const KEY = 'vsemoe-save', DEV = Math.random().toString(36).slice(2);
  let doc = null, ready = false, busy = false, lastCloud = 0, sent = 0, onRemote = () => {}, state = 'wait';
  const parse = t => { try { const s = JSON.parse(t); return s && s.v === 1 && isFinite(s.cash) ? s : null; } catch { return null; } };
  function local() { try { return parse(localStorage.getItem(KEY)); } catch { return null; } }
  function keep(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; } }
  async function push(s, now) {
    if (!ready || busy || (!now && Date.now() - sent < 20000)) return;
    busy = true; sent = Date.now(); const saved = s.saved;
    try { lastCloud = Math.max(lastCloud, saved); await doc.set({ json: JSON.stringify(s), saved, dev: DEV }); state = 'ok'; } catch { state = 'fail'; }
    busy = false;
  }
  // first(save|null) вызывается один раз, когда облако точно ответило; moved(save) когда играют с другого устройства
  async function connect(first, moved) {
    onRemote = moved;
    try {
      const use = window.claude?.use; if (!use) throw 0;
      const [db, user] = await Promise.all([use('db'), use('user')]); const id = await user?.id(); if (!db || !id) throw 0;
      doc = db.doc('data/users/' + id + '/main');
      doc.onSnapshot(snap => {
        if (snap.metadata?.fromCache && !ready) return;
        const d = snap.exists ? snap.data() : null, s = d && parse(d.json);
        if (!ready) { ready = true; state = 'ok'; lastCloud = d?.saved || 0; first(s); }
        else if (d && s && d.dev !== DEV && d.saved > lastCloud) { lastCloud = d.saved; onRemote(s); }
      }, () => { if (!ready) { state = 'none'; first(null); } else state = 'fail'; });
    } catch { state = 'none'; first(null); }
  }
  return { local, keep, push, connect, parse, get state() { return state; } };
})();
