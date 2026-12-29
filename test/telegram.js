// Настоящий SDK Телеграма, а вместо клиента заглушка: хранит CloudStorage и нажимает «Назад».
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), A = require('assert');
const root = path.join(__dirname, '..'), sdk = fs.readFileSync(process.argv[2]), T = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' }, kv = {}; let calls = [];
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(root, q.url === '/' ? 'index.html' : q.url); fs.existsSync(f) ? r.writeHead(200, { 'content-type': T[path.extname(f)] }).end(fs.readFileSync(f)) : r.writeHead(404).end(); }).listen(0);
  const b = await chromium.launch(), theme = JSON.stringify({ bg_color: '#17212b', text_color: '#ffffff' });
  const url = `http://localhost:${srv.address().port}/#` + new URLSearchParams({ tgWebAppData: 'user=%7B%22id%22%3A1%7D&hash=x', tgWebAppVersion: '8.0', tgWebAppPlatform: 'ios', tgWebAppThemeParams: theme });
  const errs = [], device = async () => { const p = await (await b.newContext({ viewport: { width: 390, height: 760 } })).newPage(); p.on('pageerror', e => errs.push(e.message)); await p.route('https://telegram.org/**', r => r.fulfill({ contentType: 'text/javascript', body: sdk }));
    await p.exposeFunction('_tg', (type, data) => { data = data && JSON.parse(data); calls.push(type); if (type !== 'web_app_invoke_custom_method') return null; const { method: m, params: a } = data; let result = true;
      if (m === 'saveStorageValue') { if (a.value.length > 4096) return { req_id: data.req_id, error: 'VALUE_TOO_LONG' }; kv[a.key] = a.value; } if (m === 'getStorageValues') result = Object.fromEntries(a.keys.filter(k => k in kv).map(k => [k, kv[k]])); return { req_id: data.req_id, result }; });
    await p.addInitScript(() => { window.TelegramWebviewProxy = { postEvent: (t, d) => _tg(t, d).then(r => r && Telegram.WebView.receiveEvent('custom_method_invoked', r)) }; });
    await p.goto(url); await p.waitForSelector('.hero', { timeout: 15000 }); return p; };
  const taps = p => p.evaluate(() => JSON.parse(localStorage['vsemoe-save']).stats.taps), leave = async p => { await p.evaluate(() => dispatchEvent(new Event('pagehide'))); await p.waitForTimeout(500); };
  const one = await device(); for (const c of ['web_app_ready', 'web_app_expand', 'web_app_setup_swipe_behavior']) A.ok(calls.includes(c), c); A.equal(await one.evaluate(() => document.documentElement.dataset.theme), 'dark');
  await one.click('.quick [data-id=earn]'); for (let i = 0; i < 40; i++) await one.click('.work'); A.ok(calls.includes('web_app_trigger_haptic_feedback'), 'вибрация');
  await one.evaluate(() => Telegram.WebView.receiveEvent('back_button_pressed')); await one.waitForSelector('.quick'); // «Назад» вернула на главную
  await leave(one); A.ok(kv.meta, 'сохранилось в Телеграм');
  const two = await device(); A.equal(await taps(two), 40, 'второй телефон продолжил'); await two.click('.quick [data-id=earn]'); for (let i = 0; i < 5; i++) await two.click('.work'); await leave(two);
  await one.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await one.waitForSelector('[data-a=resume]', { timeout: 4000 }); await one.click('[data-a=resume]'); A.equal(await taps(one), 45, 'первый забрал свежий прогресс');
  A.deepEqual(errs, []); if (process.argv[3]) await two.screenshot({ path: process.argv[3] }); console.log('телеграм: всё сходится, ключей', Object.keys(kv).length); await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
