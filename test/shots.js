// Прогоняет игру в браузере и снимает экраны: node test/shots.js <папка>
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), out = process.argv[2], E = require('../js/engine.js'), D = require('../js/data.js');
const T = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };
const mid = () => { const s = E.newGame(); s.cash = 4e10; for (let i = 0; i < 500; i++) E.tick(s, .5); D.BIZ.slice(0, 9).forEach((b, i) => { E.openBiz(s, b.id); E.growBiz(s, b.id, 20 - i * 2); });
  for (let i = 0; i < 12; i++) E.buyProp(s, s.offers[0].id) , E.tick(s, 5); E.buyAsset(s, 'MOLO', 9e6); E.buyAsset(s, 'BTC', 1e8); ['watch0', 'car1', 'yacht1', 'yacht2', 'jet1', 'art0', 'art1', 'art2'].forEach(k => E.buyItem(s, k)); s.goals = D.GOALS.slice(0, 12).map(g => g.id); while (!s.ev) E.tick(s, .5); s.saved = Date.now(); return s; };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(root, q.url === '/' ? 'index.html' : q.url.split('?')[0]); fs.existsSync(f) ? r.writeHead(200, { 'content-type': T[path.extname(f)] }).end(fs.readFileSync(f)) : r.writeHead(404).end(); }).listen(0);
  const url = 'http://localhost:' + srv.address().port, b = await chromium.launch(), errs = [];
  const page = async (w, h, dark, s) => { const c = await b.newContext({ viewport: { width: w, height: h }, colorScheme: dark ? 'dark' : 'light' }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/Failed to load/.test(m.text()) && errs.push(m.text()));
    if (s) await p.addInitScript(x => localStorage['vsemoe-save'] ||= x, JSON.stringify(s)); await p.goto(url); await p.waitForSelector('.work'); return p; };
  const wide = async (p, n) => { const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (o > 0) errs.push(n + ': шире экрана на ' + o); };
  let p = await page(390, 844, 0); await p.screenshot({ path: out + '/new.png' });
  // настоящий старт: зарабатываем и открываем кофейню
  for (let i = 0; i < 70; i++) await p.click('.work'); await p.click('[data-a=claim]'); await p.click('#nav [data-id=biz]'); await p.click('.item[data-id=coffee]'); await p.click('[data-a=open]'); await p.waitForTimeout(1200);
  const got = await p.evaluate(() => JSON.parse(localStorage['vsemoe-save']).biz.coffee?.n); if (got !== 1) errs.push('кофейня не открылась'); await p.screenshot({ path: out + '/coffee.png' });
  await p.reload(); await p.waitForSelector('.work'); if (!(await p.evaluate(() => JSON.parse(localStorage['vsemoe-save']).biz.coffee))) errs.push('сохранение потерялось');
  const s = mid(); p = await page(390, 844, 0, s); await p.screenshot({ path: out + '/home.png', fullPage: true });
  for (const t of ['biz', 'market', 'realty', 'style']) { await p.click(`#nav [data-id=${t}]`); await p.waitForTimeout(150); await wide(p, t); await p.screenshot({ path: `${out}/${t}.png` }); }
  await p.click('#nav [data-id=market]'); await p.click('.item[data-id=MOLO]'); await p.waitForTimeout(150); await p.hover('.chart'); await p.screenshot({ path: out + '/asset.png' }); await p.click('[data-a=close]');
  await p.click('[data-k=market][data-v=cr]'); for (const c of D.COINS) { await p.click(`.item[data-id=${c.id}]`); await p.click('[data-a=buy]'); await p.click('[data-a=sell]'); await p.keyboard.press('Escape'); }
  await p.click('#nav [data-id=realty]'); await p.click('[data-k=realty][data-v=own]'); await p.click('.item[data-k=prop]'); await p.screenshot({ path: out + '/prop.png' }); await p.click('[data-a=man]'); await p.click('[data-a=propsell]');
  await p.click('#nav [data-id=home]'); await p.click('.ev button:not(:disabled)'); await p.click('[data-k=gear]'); await p.keyboard.press('Escape');
  p = await page(1280, 860, 0, s); await p.screenshot({ path: out + '/desk.png' }); p = await page(720, 860, 1, s); await p.screenshot({ path: out + '/dark.png' }); await wide(p, 'dark');
  p = await page(340, 640, 0, s); await wide(p, '340'); s.saved = Date.now() - 5 * 3600e3; p = await page(390, 844, 0, s); await p.waitForTimeout(200); await p.screenshot({ path: out + '/back.png' });
  console.log(errs.length ? 'ОШИБКИ\n' + errs.join('\n') : 'ошибок нет'); await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
