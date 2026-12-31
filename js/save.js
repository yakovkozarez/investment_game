// Сохранения: сразу в браузер, а когда доступно, ещё и в облако. Облако своё у каждой площадки: Телеграм или claude.ai.
const Save = (() => {
  const KEY = 'vsemoe-save', DEV = Math.random().toString(36).slice(2);
  let cloud = null, ready = false, busy = false, lastCloud = 0, sent = 0, moved = () => {}, state = 'wait';
  const parse = t => { try { const s = JSON.parse(t); return s && s.v === 1 && isFinite(s.cash) ? s : null; } catch { return null; } };
  function local() { try { return parse(localStorage.getItem(KEY)); } catch { return null; } }
  function keep(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; } }
  // В облако не кладём графики цен: они большие, а игра накопит их заново
  const slim = s => JSON.stringify({ ...s, tx: s.tx.slice(0, 40) }, (k, v) => (k === 'h' || k === 'y') && Array.isArray(v) ? undefined : typeof v === 'number' && !Number.isInteger(v) ? +v.toPrecision(12) : v);

  // Облако claude.ai: личный документ игрока, об изменениях сообщает само
  async function claudeCloud(onChange) {
    const use = window.claude?.use; if (!use) return null;
    const [db, user] = await Promise.all([use('db'), use('user')]), id = await user?.id(); if (!db || !id) return null;
    const doc = db.doc('data/users/' + id + '/main');
    return { every: 20000, write: d => doc.set(d), read: () => new Promise((ok, no) => { let first = true; doc.onSnapshot(snap => { if (first && snap.metadata?.fromCache) return; const d = snap.exists ? snap.data() : null; if (first) { first = false; ok(d); } else if (d) onChange(d); }, no); }) };
  }
  function changed(d) { const s = d.dev !== DEV && d.saved > lastCloud && parse(d.json); if (s) { lastCloud = d.saved; moved(s); } return !!s; }
  // Телеграм сам не сообщает об изменениях, поэтому сверяемся перед записью и при возвращении в игру
  async function check() { if (!ready || !cloud?.meta) return false; const m = await cloud.meta(); return m && m.dev !== DEV && m.saved > lastCloud ? changed(await cloud.read()) : false; }
  async function push(s, now) {
    if (!ready || busy || (!now && Date.now() - sent < cloud.every)) return;
    busy = true; sent = Date.now(); const saved = s.saved, json = slim(s);
    try { if (!await check()) { await cloud.write({ json, saved, dev: DEV }); lastCloud = Math.max(lastCloud, saved); } state = 'ok'; } catch { state = 'fail'; }
    busy = false;
  }
  // first(save|null) вызывается один раз, когда облако точно ответило; onMoved(save) когда играют с другого устройства
  async function connect(first, onMoved) {
    moved = onMoved;
    try {
      cloud = await TG.ready ? Net.wrap(TG.store()) : await claudeCloud(changed); if (!cloud) throw 0;
      const d = await cloud.read(); lastCloud = d?.saved || 0; if (d && !parse(d.json)) throw 0; ready = true; state = 'ok'; first(d && parse(d.json));
    } catch { state = 'none'; first(null); }
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check().catch(() => {}); });
  return { local, keep, push, connect, parse, slim, get state() { return state; } };
})();
