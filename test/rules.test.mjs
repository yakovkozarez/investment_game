import T from 'node:test'; import A from 'node:assert'; import { createRequire } from 'node:module'; import { plausible, dayOf } from '../server/src/rules.js';
const R = createRequire(import.meta.url), E = R('../js/engine.js'), D = R('../js/data.js');
// Честный, но очень удачливый и быстрый игрок не должен попасть под подозрение: бизнес, масштаб и возвращения после перерывов
T.test('честный рост проходит проверку', () => {
  for (let run = 0; run < 4; run++) { const s = E.newGame(); let was = null, real = 0, seen = 0, day0 = 0;
    for (let t = 0; t < 4 * 3600; t++) { real++; E.tick(s, .1); E.work(s); E.work(s); E.work(s); if (t % 5 === 0) { for (const c of D.BIZ) { if (!s.biz[c.id]) E.openBiz(s, c.id); else { if (E.canLevel(s, c.id)) E.levelUp(s, c.id); if (E.growCost(s, c.id) < s.cash * .5) E.growBiz(s, c.id, 1); } if (s.biz[c.id]?.cs) E.solve(s, c.id, 0); } for (const g of E.openGoals(s)) E.claim(s, g.id);  for (const id of Object.keys(s.biz)) E.collect(s, id); }
      if (t % 600 === 599) { s.saved = 0; E.catchUp(s, 12 * 36e5); real += 12 * 3600; }
      if (t % 60 === 0) { const v = E.netWorth(s); A.ok(plausible({ v, day: s.day, was, mins: (real - seen) / 60 }), `${v} день ${s.day}`); was = v; seen = real; } } }
});
T.test('подделки не проходят', () => { A.ok(!plausible({ v: 1e12, day: 10, was: null, mins: 0 })); A.ok(!plausible({ v: 1e13, day: 9999, was: 2e6, mins: 1 })); A.ok(plausible({ v: 5e5, day: 0, was: null, mins: 0 })); });
T.test('сутки меняются в полночь по Москве', () => { const m = Date.UTC(2026, 0, 1, 21); A.equal(dayOf(m) - dayOf(m - 1), 1); });
