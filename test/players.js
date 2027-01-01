// Боты играют как разные люди и показывают, как ощущается вся игра: темп, паузы между целями, откуда деньги.
// node test/players.js <стиль> <часов> [сессии]. С «сессии» играет по 10 минут, потом 3 часа отдыхает.
const E = require('../js/engine.js'), D = require('../js/data.js'), C = require('../js/craft.js'), F = require('../js/life.js'), { smart, rand } = require('./craft.js');
const [, , style = 'boss', hours = 4, ses] = process.argv, r = a => a[Math.floor(Math.random() * a.length)], can = [], s = E.newGame();
const best = s => { const o = []; for (const c of D.BIZ) { const b = s.biz[c.id]; if (!b) { o.push([c.cost / c.p, c.cost * 1.1, () => E.openBiz(s, c.id)]); continue; } const g = E.growCost(s, c.id), f = E.bizFlow(s, c.id, true).profit, u = E.caseUnit(s, c.id); if (f > 0) o.push([g / (f / b.n), g, () => E.growBiz(s, c.id, 1)]);
  if (b.team < 4) o.push([E.teamCost(s, c.id) / (b.n * c.p * E.ps(b) * .13), E.teamCost(s, c.id), () => E.teamBiz(s, c.id)]); D.UPS.forEach((x, i) => { if (!b.ups.includes(i)) o.push([E.upCost(c.id, i, b) / (b.n * c.p * E.ps(b) * [.55, .18, .27, 1.33][i]), E.upCost(c.id, i, b), () => E.upBiz(s, c.id, i)]); }); }
  for (const id in s.biz) if (E.canLevel(s, id)) { const q = E.levelCost(s, id), b = s.biz[id], g = E.bizFlow(s, id, true).profit / b.n / E.step(b.n) * 14 * E.LV0 - E.bizFlow(s, id, true).profit; if (g > 0) o.push([q / g, q, () => E.levelUp(s, id)]); }
  for (const l of D.LINKS) if (E.linkOn(s, l) && !E.merged(s, l)) o.push([70, E.mergeCost(s, l), () => E.merge(s, l)]); return o; };
const invest = (s, res = 1) => { for (let k = 0; k < 4; k++) { const o = best(s).filter(x => x[1] < Math.max(s.cash * 5, 2600)).sort((a, b) => a[0] - b[0])[0]; if (!o || o[1] > s.cash * res) break; o[2](); } };
const cases = (s, f) => { for (const id in s.biz) if (s.biz[id].cs) { const o = E.caseOf(s, id).o; for (const k of f(o)) if (E.solve(s, id, k)) break; } };
const val = e => { const v = x => -(x.c || 0) + (x.g || 0) + (x.r || 0) * 5 + (x.m ? (x.m[0] - 1) * x.m[1] * 2.2 : 0); return e.p ? e.p * v(e.ok) + (1 - e.p) * v(e.no) : v(e); };
const think = o => o.map((_, i) => i).sort((a, b) => val(o[b][1]) - val(o[a][1]));
const flips = s => { if (s.flip && !s.hold) s.flip.ask < (s.flip.lo + s.flip.hi) / 2 * .97 ? E.takeFlip(s) : E.dropFlip(s); };
const STYLE = {
  // Новичок: жмёт работу, слушает советы игры, на проблемы отвечает наугад
  newbie: (s, t) => { if (Math.random() < (t < 900 ? .9 : .15)) E.work(s); if (t % 9 === 0) { const x = E.ideas(s).find(i => !i.wait), w = E.ideas(s)[0]; if (x && !(w.wait && x.q > s.cash * .3)) x.k === 'biz' ? (x.own ? E.growBiz(s, x.id, 1) : E.openBiz(s, x.id)) : x.k === 'stock' ? E.buyAsset(s, x.id, s.cash * .25) : E.buyProp(s, x.id); } if (t % 40 === 0) cases(s, o => [2, 1, 0].sort(() => Math.random() - .5)); if (t % 45 === 0) { const id = r(Object.keys(s.biz)); if (id) rand[id](s, C.W(s, id)); } if (t % 20 === 0) flips(s); },
  // Хозяин: считает окупаемость и сам ведёт все бизнесы
  boss: (s, t) => { if (t < 1500) { E.work(s); flips(s); } if (t % 5 === 0) invest(s); if (t % 10 === 0) { cases(s, think); for (const id in s.biz) smart[id](s, C.W(s, id)); } if (D.JOBS[s.job + 1] && t < 3600 && D.JOBS[s.job + 1].cost < s.cash * .4) E.promote(s); },
  // Ленивый: всюду директора, раз в минуту расширяет
  lazy: (s, t) => { if (t < 900) E.work(s); if (t % 60 === 0) { invest(s); for (const id in s.biz) if (!s.biz[id].dir) E.setDir(s, id); } },
  // Должник: как хозяин, но всегда набирает кредит до упора
  debt: (s, t) => { STYLE.boss(s, t); if (t % 60 === 30) E.borrow(s, 1e18); },
  // Забывчивый: открывает и не следит
  absent: (s, t) => { if (t < 900) E.work(s); if (t % 60 === 0) invest(s); },
  // Инвестор: только акции и дома
  investor: (s, t) => { if (t < 1500) { E.work(s); flips(s); } if (t % 30) return; for (const c of D.STOCKS) { const g = s.st[c.id].an * c.p / E.price(s, c.id) - 1; if (g < -.04) E.sellAsset(s, c.id, 1); else if (g > .08) E.buyAsset(s, c.id, s.cash * .3); } for (const o of s.offers) if (o.ask < E.propValue(s, o) && o.ask < s.cash * .7) E.buyProp(s, o.id); for (const p of s.props) if (p.c < .8 && !p.fix && E.fixCost(s, p) < s.cash * .5) E.fixProp(s, p.id); },
};
const take = s => { for (const id of [...Object.keys(s.biz), 'rent']) if (E.tillOf(s, id) > E.tillCap(s, id) * .3) E.collect(s, id); if (s.vip) E.takeVip(s); }, EACH = { newbie: 45, boss: 20, lazy: 60, debt: 20, absent: 600, investor: 60, idle: 1e9 }, TAPS = { newbie: .6, boss: 1.5, debt: 1.5 };
STYLE.idle = (s, t) => { if (t < 1800) STYLE.boss(s, t); };
let m = 0, last = 0, act = 0, gaps = [], src = {}, day0 = 0, real = 0, late = 0, broke = 0; const marks = [1e4, 1e5, 1e6, 1e7, 1e8, 1e9, 1e10, 1e11, 1e12], line = [];
for (let t = 0; t < hours * 3600; t++) {
  for (const x of E.tick(s, .1)) if (x.k === 'late') late++; real++; STYLE[style](s, t); if ((t + 1) % EACH[style] === 0 || (style === 'idle' && t < 1800 && t % 20 === 0) || (ses && t % 600 === 1)) take(s); for (let k = TAPS[style] || 0; k > 0 && t > 300; k--) if (Math.random() < k) E.work(s);
  if (E.broke(s)) { broke++; E.bankrupt(s); }
  for (const g of E.openGoals(s)) if (E.claim(s, g.id)) { gaps.push([(t - last) / 60, g.t]); last = t; }
  const n = E.netWorth(s); while (n >= marks[m]) { line.push(marks[m].toExponential(0).replace('+', '') + ':' + (t / 60).toFixed(0) + 'м' + (ses ? '/' + (real / 86400).toFixed(1) + 'д' : '')); m++; }
  if (ses && t % 600 === 599) { s.saved = 0; E.catchUp(s, 3 * 3600e3); real += 3 * 3600; }
}
const p = E.parts(s), f = E.flows(s); gaps.sort((a, b) => b[0] - a[0]);
console.log((style + (ses ? ' сессии' : '')).padEnd(16), line.join(' '), `| итог ${E.netWorth(s).toExponential(1)}, целей ${s.goals.length}, долг ${s.loan.toExponential(1)}, штрафов ${late}, банкротств ${broke}\n   ждёт целей: ${E.openGoals(s).map(g => g.t).join('; ')}\n   самые долгие паузы: ${gaps.slice(0, 3).map(g => g[0].toFixed(0) + 'м до «' + g[1] + '»').join(', ')}\n   ${Object.entries(s.biz).map(([k, b]) => k + b.n + '★'.repeat(b.lv || 0) + ' ' + (E.bizFlow(s, k).profit / Math.max(1, E.power(s)) * 100).toFixed(0) + '%').join(' ')}`);
