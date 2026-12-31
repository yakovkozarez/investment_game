// Игра внутри Телеграма: полный экран, тема, кнопка «Назад», вибрация и хранилище. Вне Телеграма ничего не делает.
const TG = (() => {
  const inside = /tgWebApp/.test(location.hash) || !!window.TelegramWebviewProxy; let app = null, back = () => {};
  const ready = !inside ? Promise.resolve(null) : new Promise(done => {
    const s = document.createElement('script'), end = () => { app = window.Telegram?.WebApp; app = app?.initData ? app : null; try { if (app) setup(); } catch {} done(app); };
    s.src = 'https://telegram.org/js/telegram-web-app.js'; s.onload = end; s.onerror = () => done(null); document.head.append(s); setTimeout(() => done(app), 6000);
  });
  const can = v => app?.isVersionAtLeast?.(v);
  function setup() {
    app.ready(); app.expand();
    if (can('7.7')) app.disableVerticalSwipes(); // иначе прокрутка вниз сворачивает игру
    const paint = () => { const dark = app.colorScheme === 'dark'; document.documentElement.dataset.theme = dark ? 'dark' : 'light'; if (can('6.1')) { app.setHeaderColor(can('6.9') ? (dark ? '#000000' : '#f3f3f1') : 'bg_color'); app.setBackgroundColor(dark ? '#000000' : '#f3f3f1'); } };
    paint(); app.onEvent('themeChanged', paint); if (can('6.1')) app.BackButton.onClick(() => back());
  }
  const buzz = k => { if (can('6.1')) k === 'tap' ? app.HapticFeedback.impactOccurred('light') : app.HapticFeedback.notificationOccurred(k === 'no' ? 'error' : 'success'); };
  const showBack = (on, f) => { back = f; if (can('6.1') && on !== app.BackButton.isVisible) on ? app.BackButton.show() : app.BackButton.hide(); };

  // Хранилище Телеграма: до 4096 знаков на ключ, поэтому сохранение режется на куски.
  // Пишем по очереди в два места и только потом меняем указатель meta: обрыв связи не испортит прогресс.
  const store = () => { if (!can('6.9')) return null;
    const cs = app.CloudStorage, call = (m, ...a) => new Promise((ok, no) => { const t = setTimeout(() => no(Error('timeout')), 10000); cs[m](...a, (e, v) => { clearTimeout(t); e ? no(Error(e)) : ok(v); }); });
    const SIZE = 3500; let slot = 'a';
    const meta = async () => { const t = await call('getItem', 'meta'); return t ? JSON.parse(t) : null; };
    return { every: 30000, meta,
      async read() { const m = await meta(); if (!m) return null; slot = m.slot; const keys = Array.from({ length: m.n }, (_, i) => m.slot + i), v = await call('getItems', keys), json = keys.map(k => v[k]).join(''); if (json.length !== m.len) throw Error('torn'); return { json, saved: m.saved, dev: m.dev }; },
      async write({ json, saved, dev }) { const to = slot === 'a' ? 'b' : 'a', n = Math.ceil(json.length / SIZE); for (let i = 0; i < n; i++) await call('setItem', to + i, json.slice(i * SIZE, (i + 1) * SIZE)); await call('setItem', 'meta', JSON.stringify({ slot: to, n, len: json.length, saved, dev })); slot = to; } };
  };
  const init = () => app?.initData || '', share = (url, text) => app.openTelegramLink('https://t.me/share/url?' + new URLSearchParams({ url, text }).toString().replaceAll('+', '%20')), invoice = (url, f) => app.openInvoice(url, st => f(st === 'paid'));
  return { inside, ready, buzz, showBack, store, init, share, invoice };
})();
