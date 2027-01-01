// Ролики за награду (Adsgram, работает в Телеграме). Пока в config.js нет ads, кнопок в игре не видно.
const Ads = (() => {
  const GAP = 180000; let last = 0, sdk = null, busy = false;
  const load = () => sdk ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://sad.adsgram.ai/js/sad.min.js'; s.onload = () => ok(window.Adsgram.init({ blockId: CONFIG.ads })); s.onerror = () => { sdk = null; no(Error('ads')); }; document.head.append(s); });
  const on = () => !!(CONFIG.ads && TG.init()), ready = () => on() && !busy && Date.now() - last > GAP;
  // true: досмотрел, false: закрыл, null: показать нечего
  async function show() { if (busy) return null; busy = true; try { const r = await (await load()).show(); if (r?.done) last = Date.now(); return !!r?.done; } catch (e) { return e?.done === false && !e.error ? false : null; } finally { busy = false; } }
  return { on, ready, show };
})();
