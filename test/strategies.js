// Одна стратегия на прогон, старт с одинаковой суммы. Ищем то, что ломает баланс.
const E = require('../js/engine.js'), D = require('../js/data.js');
const H = 3, RUNS = 8, DT = .2, STEPS = H * 360 / DT;
const fairGap = (s, c) => s.st[c.id].an * c.p / E.price(s, c.id) - 1;
const S = {
  'ничего не делать': () => {},
  'вклад': (s, i) => { if (!i) E.deposit(s, s.cash); },
  'кредит на весь лимит во вклад': (s, i) => { if (i % 50 === 0) { E.borrow(s, 1e18); E.deposit(s, s.cash); } },
  'акции: купил и держишь': (s, i) => { if (!i) D.STOCKS.forEach((c, k) => E.buyAsset(s, c.id, s.cash / (10 - k))); },
  'акции: по советам аналитиков': (s, i) => { if (i % 5) return; for (const c of D.STOCKS) if (s.st[c.id].q && fairGap(s, c) < 0) E.sellAsset(s, c.id, 1); const b = D.STOCKS.slice().sort((x, y) => fairGap(s, y) - fairGap(s, x))[0]; if (fairGap(s, b) > .1) E.buyAsset(s, b.id, s.cash); },
  'крипта: купил дно, продал верх': (s, i) => { if (i % 5) return; for (const c of D.COINS) { if (c.stake) continue; const p = E.price(s, c.id) / c.p; if (s.cr[c.id].q && p > 1.2) E.sellAsset(s, c.id, 1); else if (p < .75) E.buyAsset(s, c.id, s.cash / 2); } },
  'дома: сдавать': s => { const o = s.offers.find(o => o.ask < s.cash && o.ask < E.propValue(s, o)); if (o) E.buyProp(s, o.id); },
  'дома: купил, починил, продал': s => { for (const p of [...s.props]) { E.fixProp(s, p.id); if (p.c > .995) E.sellProp(s, p.id); } const o = s.offers.filter(o => o.ask + E.fixCost(s, o) < s.cash * .98 && (E.propValue(s, { ...o, c: 1 }) * E.SALE) > (o.ask + E.fixCost(s, o)) * 1.02)[0]; if (o) E.buyProp(s, o.id); },
  'перекуп': s => { const f = s.flip; if (!f || s.hold) return; f.ask < (f.lo + f.hi) / 2 * .97 ? E.takeFlip(s) : E.dropFlip(s); },
  'бизнес: расширение и масштаб': (s, i) => { if (i % 5) return; for (const id in s.biz) if (E.canLevel(s, id) && E.levelCost(s, id) < s.cash) E.levelUp(s, id); let b = null; for (const c of D.BIZ) { const o = !s.biz[c.id], q = o ? c.cost : E.growCost(s, c.id), g = o ? c.p : E.bizFlow(s, c.id).profit / s.biz[c.id].n, r = q / g; if (g > 0 && q < s.cash && (!b || r < b[0])) b = [r, o, c.id]; } if (b) b[1] ? E.openBiz(s, b[2]) : E.growBiz(s, b[2], 1); },
};
const med = a => a.sort((x, y) => x - y)[a.length >> 1];
for (const start of [1e5, 1e8, 1e11]) { console.log(`\nстарт $${start.toExponential(0)}, ${H} ч игры, во сколько раз вырос капитал (медиана, худший, лучший)`);
  for (const [n, f] of Object.entries(S)) { const r = []; for (let k = 0; k < RUNS; k++) { const s = E.newGame(); s.cash = start; s.offers = []; for (let i = 0; i < STEPS; i++) { f(s, i); E.tick(s, DT, true); for (const id of [...Object.keys(s.biz), 'rent']) E.collect(s, id); } r.push(E.netWorth(s) / start); } const m = med(r); console.log(n.padEnd(34), [m, r[0], r.at(-1)].map(v => v.toFixed(2).padStart(10)).join('')); } }
// Цены и команда: есть ли в бизнесе выбор или один ответ всегда лучший
console.log('\nприбыль кофейни в день: цены × уровень команды, спад / подъём');
for (const macro of [.8, 1.2]) for (const pr of ['low', 'mid', 'high']) console.log(macro, pr.padEnd(5), [1, 2, 3, 4, 5].map(t => { const s = E.newGame(); s.macro = macro; s.biz.coffee = { n: 10, team: t, price: pr, ups: [], ad: 0, inv: 0 }; s.biz.coffee.rating = E.targetRate(s.biz.coffee); return E.bizFlow(s, 'coffee').profit.toFixed(0).padStart(6); }).join(''));
