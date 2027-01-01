// Бот-игрок: жадно вкладывает в самое окупаемое. Показывает, за сколько минут реального времени растёт капитал.
const E = require('../js/engine.js'), D = require('../js/data.js'), s = E.newGame(), marks = [1e4, 1e5, 1e6, 1e7, 1e8, 1e9, 1e10, 1e11, 1e12, 1e13]; let m = 0;
const H = +process.argv[2] || 40, taps = +process.argv[3] || 1.5;
for (let sec = 0; sec < H * 3600; sec++) {
  E.tick(s, .1); if (sec < 3600 * 2) for (let i = 0; i < taps; i++) if (Math.random() < taps / Math.ceil(taps)) E.work(s);
  for (const id in s.biz) if (s.biz[id].cs) for (const k of [2, 1, 0]) if (E.caseOf(s, id)?.o[k] && E.solve(s, id, k)) break;
  for (const g of E.openGoals(s)) E.claim(s, g.id); if (sec % 30 === 0) for (const id of [...Object.keys(s.biz), 'rent']) E.collect(s, id); if (s.vip) E.takeVip(s);
  if (s.flip && !s.hold && s.flip.ask < (s.flip.lo + s.flip.hi) / 2 * .97) E.takeFlip(s); else if (s.flip && !s.hold) E.dropFlip(s);
  if (sec % 5 === 0) {
    const o = []; for (const c of D.BIZ) {
      if (!s.biz[c.id]) o.push([c.cost / c.p, c.cost, () => E.openBiz(s, c.id)]);
      else { const b = s.biz[c.id], g = E.growCost(s, c.id), f = E.bizFlow(s, c.id, true).profit / b.n; if (f > 0) o.push([g / f, g, () => E.growBiz(s, c.id, 1)]);
        if (b.team < 4) o.push([E.teamCost(s, c.id) / (b.n * c.p * .13), E.teamCost(s, c.id), () => E.teamBiz(s, c.id)]);
        D.UPS.forEach((u, i) => { if (!b.ups.includes(i)) o.push([E.upCost(c.id, i, b) / (b.n * c.p * [.55, .18, .27, 1.33][i]), E.upCost(c.id, i, b), () => E.upBiz(s, c.id, i)]); }); } }
    const near = o.filter(x => x[1] < Math.max(s.cash * 6, 2000)).sort((a, b) => a[0] - b[0]); if (near[0] && near[0][1] <= s.cash) near[0][2]();
    if (D.JOBS[s.job + 1] && sec < 3600 && D.JOBS[s.job + 1].cost < s.cash * .5) E.promote(s);
  }
  const n = E.netWorth(s); while (n >= marks[m]) { console.log(marks[m].toExponential(0), (sec / 60).toFixed(0) + ' мин', 'день', s.day | 0, Object.entries(s.biz).map(([k, b]) => k + b.n).join(' ')); m++; }
}
console.log('итог', E.netWorth(s).toExponential(2), 'доход/день', E.flows(s).total.toExponential(2));
