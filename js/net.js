// Связь с сервером: вторая копия сохранения, рейтинг, друзья, покупки. Без сервера или вне Телеграма игра работает как раньше.
const Net = (() => {
  const KEY = 'kapital-info', EVERY = 55000; let info = null, sent = 0;
  try { info = JSON.parse(localStorage.getItem(KEY)); } catch {}
  const on = () => !!(CONFIG.api && TG.init());
  const keep = r => { if (r?.info) { info = r.info; try { localStorage.setItem(KEY, JSON.stringify(info)); } catch {} } return r; };
  // Обычный текст вместо JSON в заголовке: так браузер не шлёт лишний проверочный запрос
  async function post(op, data = {}) {
    const body = JSON.stringify({ i: TG.init(), op, ...data }), r = await fetch(CONFIG.api + '/api', { method: 'POST', body, keepalive: body.length < 30000 && document.hidden, signal: AbortSignal.timeout(6000) });
    const j = await r.json(); if (!r.ok) throw Error(j.error); return keep(j);
  }
  // Сохраняем и в Телеграм, и на сервер; читаем то, что свежее. Сбой сервера игре не мешает, пока работает хранилище Телеграма.
  function wrap(tg) {
    if (!on()) return tg;
    return { every: 30000, ...(tg ? { meta: tg.meta } : {}),
      async read() { const [a, b] = await Promise.all([tg ? tg.read() : null, post('load').catch(e => { if (!tg) throw e; return null; })]), s = b?.save; return s && (!a || s.saved > a.saved) ? s : a; },
      async write(d) { const due = document.hidden || Date.now() - sent > EVERY; if (due) sent = Date.now(); const srv = due ? post('save', d).then(r => { if (r.stale && !tg) throw Error('stale'); }) : null; await Promise.all([tg?.write(d), tg ? srv?.catch(() => {}) : srv]); } };
  }
  async function buy(item, done) {
    const { url } = await post('buy', { item });
    TG.invoice(url, async ok => { if (!ok) return done(false); for (let i = 0; i < 6; i++) { await new Promise(r => setTimeout(r, 1500)); await post('load').catch(() => {}); if (info.perks.includes(item)) return done(true); } done(null); });
  }
  return { on, wrap, buy, get info() { return on() ? info : null; } };
})();
