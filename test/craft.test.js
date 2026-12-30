const T = require('node:test'), A = require('node:assert'), E = require('../js/engine.js'), D = require('../js/data.js'), C = require('../js/craft.js'), { smart, rand } = require('./craft.js');
const rich = () => { const s = E.newGame(); s.cash = 1e13; for (const c of D.BIZ) { E.openBiz(s, c.id); E.growBiz(s, c.id, 24); s.biz[c.id].ramp = 1; } return s; };
T.test('деньги не ломаются при любых нажатиях, старое сохранение открывается', () => {
  let s = rich(); for (let i = 0; i < 6000; i++) { E.tick(s, .5); for (const id in s.biz) (Math.random() < .5 ? smart : rand)[id](s, C.W(s, id)); if (i === 3000) for (const id in s.biz) A.ok(E.levelUp(s, id), id); }
  A.ok(isFinite(s.cash) && isFinite(E.netWorth(s)) && s.cash >= 0); for (const id in s.biz) { const f = C.factor(s, id); A.ok(f >= .88 && f <= 1.3, id + f); }
  const old = JSON.parse(JSON.stringify(rich())); delete old.env; delete old.mrg; for (const id in old.biz) { delete old.biz[id].w; delete old.biz[id].lv; } s = E.fill(old); E.tick(s, 1); A.ok(isFinite(E.netWorth(s)));
});
T.test('без денег ничего не купить', () => { const s = rich(); s.cash = 0; for (const a of [['vend', 'cold'], ['service'], ['classes', 0], ['menu', 0, 'lem'], ['order', 'cla', 's'], ['mat', .5], ['dev', 'puz', 's'], ['route', 'sea'], ['lock'], ['mission', 'sat']]) A.ok(!C.act(s, ...a), a[0]); A.equal(s.cash, 0); });
T.test('масштаб: цена, доход, предел', () => {
  const s = rich(), p = E.bizFlow(s, 'coffee', true).profit; s.biz.coffee.cs = null; A.ok(E.levelUp(s, 'coffee')); A.equal(s.biz.coffee.n, E.LV0); A.ok(E.bizFlow(s, 'coffee', true).profit > p); A.ok(!E.levelUp(s, 'coffee'));
  E.growBiz(s, 'coffee', 20); A.ok(E.levelUp(s, 'coffee')); E.growBiz(s, 'coffee', 20); A.ok(!E.levelUp(s, 'coffee'));
});
T.test('слияние удваивает помощь и пропадает при продаже', () => { const s = rich(), l = D.LINKS[0], p = E.bizFlow(s, l.a, true).profit; A.ok(E.merge(s, l)); A.ok(E.bizFlow(s, l.a, true).profit > p); A.ok(!E.merge(s, l)); E.sellBiz(s, l.a); A.ok(!E.merged(s, l)); });
T.test('закрытая игра идёт медленнее', () => { const s = rich(); s.saved = 0; const d = s.day; E.catchUp(s, 8 * 3600e3); A.ok(Math.abs(s.day - d - 360) < 2, s.day - d); });
