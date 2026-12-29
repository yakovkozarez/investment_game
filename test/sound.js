// Слушаем то, что уходит в колонки: море должно быть слышно, а после выключения стихнуть.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), A = require('assert');
(async () => { const b = await chromium.launch({ args: ['--autoplay-policy=user-gesture-required'] }), p = await b.newPage();
  await p.route('http://game.test/', r => r.fulfill({ contentType: 'text/html', body: '<button onclick="Sound.wake()">x</button>' })); await p.goto('http://game.test/');
  await p.evaluate(() => { const c = AudioNode.prototype.connect; AudioNode.prototype.connect = function (n, ...a) { if (n === this.context.destination) { window.an ||= Object.assign(this.context.createAnalyser(), { fftSize: 8192 }); c.call(this, an); } return c.call(this, n, ...a); }; });
  await p.addScriptTag({ content: fs.readFileSync(path.join(__dirname, '../js/sound.js'), 'utf8') + ';window.Sound=Sound' });
  const level = () => p.evaluate(async () => { let m = 0, pk = 0, n = 0; for (let k = 0; k < 20; k++) { const d = new Float32Array(8192); an.getFloatTimeDomainData(d); for (const v of d) { m += v * v; n++; pk = Math.max(pk, Math.abs(v)); } await new Promise(r => setTimeout(r, 150)); } return [Math.sqrt(m / n), pk]; });
  await p.click('button'); await p.waitForTimeout(1500); const on = await level(); await p.evaluate(() => Sound.toggle()); await p.waitForTimeout(1400); const off = await level();
  console.log('море: громкость', on[0].toFixed(3), 'пик', on[1].toFixed(2), 'после выключения', off[0].toFixed(4)); A.ok(on[0] > .01 && on[1] < 1, 'слышно и без хрипа'); A.ok(off[0] < on[0] / 5); await b.close(); })().catch(e => { console.error(e); process.exit(1); });
