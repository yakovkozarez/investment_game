// Прогоняет каждый бизнес с четырьмя хозяевами и показывает среднюю прибыль в днях обычной прибыли (1.00 = как в справочнике).
const E = require('../js/engine.js'), D = require('../js/data.js'), C = require('../js/craft.js'), DAYS = +process.argv[2] || 900, RUNS = 6;
const keys = Object.keys, best = (l, f) => l.reduce((a, b) => f(b) > f(a) ? b : a);
// smart: внимательный игрок; rand: жмёт наугад; none: не трогает; dir: директор
const smart = {
  vend: (s, w) => { const e = C.env(s), t = e.wa - s.day < 5 ? e.wn : e.wt; if (w.st < .15 || (w.st < .7 && C.FOOD[w.pr][1] !== e.wt && e.wa - s.day > 6)) C.act(s, 'vend', C.WEATHER[t][1]); },
  taxi: (s, w) => { const [a, z] = C.taxiWant(s), n = s.biz.taxi.n; if (w.wear < .6) C.act(s, 'service'); if ((w.c1 + 1) / n <= a) C.act(s, 'classes', 0); if ((w.c2 + 1) / n <= z) C.act(s, 'classes', 1); },
  coffee: (s, w) => { const o = [...C.DRINKS].sort((a, b) => b.d[C.season(s)] - a.d[C.season(s)]).slice(0, 3).map(d => d.id); w.menu.forEach((d, i) => { if (!o.includes(d)) { const x = o.find(q => !w.menu.includes(q)); if (x) C.act(s, 'menu', i, x); } }); },
  shop: s => { const k = best(keys(C.FASH), k => C.env(s).fa[k]), [a, z] = C.guess(s, k), m = (a + z) / 2 / C.u(s, 'shop'); C.act(s, 'order', k, m > 11 ? 'l' : m > 6 ? 'm' : 's'); },
  wash: (s, w) => { const d = C.washWant(s); for (const k of keys(d)) if (d[k] * 10 - w.x[k] > .8) C.act(s, 'wash', k, 1); },
  build: (s, w) => { if (C.env(s).mat < .85) C.act(s, 'mat', .5); if (w.of.length) C.act(s, 'job', w.of.indexOf(best(w.of, o => (o.pay - o.m) / o.days))); },
  game: (s, w) => { if (!w.dev) C.act(s, 'dev', best(keys(C.GENRE), k => C.env(s).ge[k]), 'm'); else if (C.polish(s, w.dev) > 1.2) C.act(s, 'release'); },
  clinic: (s, w) => { const i = w.of.findIndex(o => o.sk >= 3 && o.pay / o.sk < .012); if (i >= 0) C.act(s, 'hire', i); },
  bank: (s, w) => { const k = C.key(s), d = k - 2, c = k + 5 + Math.round((s.macro - 1) * 5); if (w.d !== d) C.act(s, 'rate', 'd', Math.sign(d - w.d)); if (w.c !== c) C.act(s, 'rate', 'c', Math.sign(c - w.c)); },
  air: (s, w) => { const o = keys(C.ROUTES).sort((a, b) => C.routeLoad(s, b) - C.routeLoad(s, a)).slice(0, 3); for (const k of w.rt) if (w.ld[k] < .35 && !o.includes(k)) C.act(s, 'route', k); for (const k of o) if (!w.rt.includes(k)) C.act(s, 'route', k); if (C.env(s).fuel < .92) C.act(s, 'lock'); },
  space: (s, w) => { if (!w.m) C.act(s, 'mission', 'tour'); else if (C.ready(s, w.m) > .9) C.act(s, 'launch'); },
};
const r = a => a[Math.floor(Math.random() * a.length)];
const rand = { vend: s => C.act(s, 'vend', r(keys(C.FOOD))), taxi: s => { C.act(s, 'service'); C.act(s, 'classes', r([0, 1])); }, coffee: s => C.act(s, 'menu', r([0, 1, 2]), r(C.DRINKS).id), shop: s => C.act(s, 'order', r(keys(C.FASH)), r(['s', 'm', 'l'])), wash: s => C.act(s, 'wash', r(keys(C.WASH)), r([-1, 1])), build: (s, w) => C.act(s, 'job', 0), game: (s, w) => w.dev ? C.act(s, 'release') : C.act(s, 'dev', r(keys(C.GENRE)), r(['s', 'm', 'l'])), clinic: (s, w) => w.docs.length < 3 ? C.act(s, 'hire', 0) : 0, bank: s => C.act(s, 'rate', r(['d', 'c']), r([-1, 1])), air: s => C.act(s, 'route', r(keys(C.ROUTES))), space: (s, w) => w.m ? C.act(s, 'launch') : C.act(s, 'mission', r(keys(C.MISSION))) };
module.exports = { smart, rand };
if (require.main === module) {
  console.log('бизнес'.padEnd(9), ['не трогает', 'наугад', 'директор', 'внимательный'].map(x => x.padStart(13)).join(''), '  действий в 10 мин');
  for (const c of D.BIZ) { const out = []; let acts = 0;
    for (const mode of ['none', 'rand', 'dir', 'smart']) { let sum = 0; for (let q = 0; q < RUNS; q++) {
      const s = E.newGame(); s.cash = c.cost * 1000; s.offers = []; E.openBiz(s, c.id); E.growBiz(s, c.id, 19); const b = s.biz[c.id]; b.ramp = 1; b.dir = mode === 'dir'; s.caseAt = 1e9; let base = 0, was = s.cash, inv = b.inv;
      for (let i = 0; i < DAYS * 2; i++) { E.tick(s, .5, true); base += C.u(s, c.id) * .5 * (b.dir ? 1 / (1 - E.DIR) : 1); E.collect(s, c.id); if (mode === 'smart' && i % 4 === 0) smart[c.id](s, C.W(s, c.id)); if (mode === 'rand' && i % 30 === 0) rand[c.id](s, C.W(s, c.id)); }
      sum += (s.cash - was) / base; if (mode === 'smart') acts += (s.stats.craft || 0) / DAYS * 60; } out.push(sum / RUNS); }
    console.log(c.id.padEnd(9), out.map(v => v.toFixed(2).padStart(13)).join(''), (acts / RUNS).toFixed(1).padStart(12)); }
}
