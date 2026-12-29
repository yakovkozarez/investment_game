// Прогоняет игру в браузере и снимает экраны: node test/shots.js <папка>
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), out = process.argv[2], E = require('../js/engine.js'), D = require('../js/data.js');
const T = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };
const mid = () => { const s = E.newGame(); s.cash = 4e10; for (let i = 0; i < 500; i++) E.tick(s, .5); D.BIZ.slice(0, 9).forEach((b, i) => { E.openBiz(s, b.id); E.growBiz(s, b.id, 20 - i * 2); });
  for (let i = 0; i < 12; i++) E.buyProp(s, s.offers[0].id) , E.tick(s, 5); E.buyAsset(s, 'MOLO', 9e6); E.buyAsset(s, 'BTC', 1e8); ['watch0', 'car1', 'yacht1', 'yacht2', 'jet1', 'art0', 'art1', 'art2'].forEach(k => E.buyItem(s, k)); s.goals = D.GOALS.slice(0, 12).map(g => g.id); for (let i = 0; i < 400; i++) E.tick(s, .1); s.saved = Date.now(); return s; };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(root, q.url === '/' ? 'index.html' : q.url.split('?')[0]); fs.existsSync(f) ? r.writeHead(200, { 'content-type': T[path.extname(f)] }).end(fs.readFileSync(f)) : r.writeHead(404).end(); }).listen(0);
  const url = 'http://localhost:' + srv.address().port, b = await chromium.launch(), errs = [];
  const page = async (w, h, dark, s) => { const c = await b.newContext({ viewport: { width: w, height: h }, colorScheme: dark ? 'dark' : 'light' }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/Failed to load/.test(m.text()) && errs.push(m.text()));
    if (s) await p.addInitScript(x => localStorage['vsemoe-save'] ||= x, JSON.stringify(s)); await p.goto(url); await p.waitForSelector('.hero'); return p; };
  const wide = async (p, n) => { const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (o > 0) errs.push(n + ': шире экрана на ' + o); };
  const tab = (p, t) => p.click(`#nav [data-id=${t}]`), sub = async (p, t) => { await tab(p, 'invest'); await p.click(`.item[data-id=${t}]`); }, shot = (p, n, full) => p.screenshot({ path: `${out}/${n}.png`, fullPage: !!full });
  const fresh = async () => { // настоящий старт: зарабатываем и открываем кофейню
    const p = await page(390, 844, 0); await shot(p, 'new', 1); await p.click('.quick [data-id=earn]'); await shot(p, 'earn'); for (let i = 0; i < 70; i++) await p.click('.work'); await tab(p, 'home'); await p.click('[data-a=claim]');
    await sub(p, 'biz'); await p.click('.item[data-id=coffee]'); await p.click('[data-a=open]'); await p.waitForTimeout(3000); await shot(p, 'coffee'); if ((await p.evaluate(() => JSON.parse(localStorage['vsemoe-save']).biz.coffee?.n)) !== 1) errs.push('кофейня не открылась');
    await p.reload(); await p.waitForSelector('.hero'); if (!(await p.evaluate(() => JSON.parse(localStorage['vsemoe-save']).biz.coffee))) errs.push('сохранение потерялось'); await shot(p, 'early', 1);
    await p.click('[data-a=sound]'); if (await p.evaluate(() => Sound.on)) errs.push('звук не выключился'); };
  const s = mid();
  const walk = async () => { const p = await page(390, 844, 0, s); await shot(p, 'home', 1); for (const t of ['invest', 'earn', 'shop', 'hist']) { await tab(p, t); await p.waitForTimeout(100); await wide(p, t); await shot(p, t + '2'); } for (const t of ['biz', 'realty', 'st', 'cr']) { await sub(p, t); await wide(p, t); await shot(p, t); }
    for (const c of D.COINS) { await p.click(`.item[data-id=${c.id}]`); await p.click('[data-a=buy]'); await p.click('[data-a=sell]'); await p.keyboard.press('Escape'); }
    await sub(p, 'st'); await p.click('.item[data-id=MOLO]'); await p.hover('.chart'); await shot(p, 'asset'); await p.click('[data-a=close]');
    await sub(p, 'realty'); await p.click('[data-k=realty][data-v=own]'); await p.click('.item[data-k=prop]'); await shot(p, 'prop'); await p.click('[data-a=man]'); await p.click('[data-a=propsell]');
    await tab(p, 'home'); await p.click('.quick [data-k=dep]'); await p.click('[data-a=dep]'); await shot(p, 'dep'); await p.click('[data-a=close]'); await p.click('.quick [data-k=loan]'); await p.click('[data-a=loan]'); await p.click('[data-a=repay]'); await p.keyboard.press('Escape'); };
  const other = async () => { let p = await page(1280, 860, 0, s); await shot(p, 'desk'); p = await page(720, 860, 1, s); await shot(p, 'dark'); await wide(p, 'dark'); p = await page(340, 640, 0, s); for (const t of ['home', 'invest', 'earn', 'shop', 'hist']) { await tab(p, t); await wide(p, '340 ' + t); }
    p = await page(390, 844, 0, { ...s, saved: Date.now() - 5 * 3600e3 }); await p.waitForTimeout(200); await shot(p, 'back'); };
  await Promise.all([fresh(), walk(), other()]);
  console.log(errs.length ? 'ОШИБКИ\n' + errs.join('\n') : 'ошибок нет'); await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
