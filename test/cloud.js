// Облако понарошку: два «устройства» с общим документом. Проверяем перенос прогресса и паузу.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), A = require('assert');
const root = path.join(__dirname, '..'), T = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };
let cloud = null; const pages = [];
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(root, q.url === '/' ? 'index.html' : q.url); fs.existsSync(f) ? r.writeHead(200, { 'content-type': T[path.extname(f)] }).end(fs.readFileSync(f)) : r.writeHead(404).end(); }).listen(0);
  const b = await chromium.launch(), url = 'http://localhost:' + srv.address().port;
  const device = async (delay = 0) => { const p = await (await b.newContext()).newPage(); pages.push(p);
    await p.exposeFunction('_set', async d => { cloud = d; for (const x of pages) await x.evaluate(d => window._cb?.({ exists: true, data: () => d, metadata: { fromCache: false } }), d).catch(() => {}); }); await p.exposeFunction('_get', () => cloud);
    await p.addInitScript(delay => { window.claude = { use: async n => { await new Promise(r => setTimeout(r, delay)); return n === 'user' ? { id: async () => 'u1' } : { doc: () => ({ set: d => _set(d), onSnapshot: cb => { window._cb = cb; _get().then(d => cb({ exists: !!d, data: () => d, metadata: { fromCache: false } })); } }) }; } }; }, delay);
    await p.goto(url); await p.waitForSelector('.hero', { timeout: 15000 }); await p.click('.quick [data-id=earn]'); return p; };
  const one = await device(); for (let i = 0; i < 90; i++) await one.click('.work'); await one.evaluate(() => dispatchEvent(new Event('pagehide'))); await one.waitForTimeout(300);
  A.ok(JSON.parse(cloud.json).cash > 1000, 'облако получило прогресс');
  const two = await device(300); A.ok((await two.evaluate(() => JSON.parse(localStorage['vsemoe-save']).stats.taps)) === 90, 'второе устройство продолжило игру');
  await one.waitForSelector('[data-a=resume]', { timeout: 3000 }); for (let i = 0; i < 10; i++) await two.click('.work'); await two.evaluate(() => dispatchEvent(new Event('pagehide'))); await two.waitForTimeout(200);
  await one.click('[data-a=resume]'); await two.waitForSelector('[data-a=resume]', { timeout: 3000 }); await one.waitForTimeout(300);
  A.equal(await one.evaluate(() => JSON.parse(localStorage['vsemoe-save']).stats.taps), 100, 'первое забрало свежий прогресс');
  console.log('облако: всё сходится'); await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
