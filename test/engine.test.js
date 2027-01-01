const t = require('node:test'), A = require('node:assert'), E = require('../js/engine.js'), D = require('../js/data.js');
const rich = v => { const s = E.newGame(); s.cash = v; return s; };
t('деньги за покупку и продажу сходятся', () => {
  const s = rich(1e6), r = E.buyAsset(s, 'MOLO', 5e5); A.ok(r.c <= 5e5 + 1 && Math.abs(s.cash + r.c - 1e6) < 1);
  E.sellAsset(s, 'MOLO', 1); A.ok(s.cash < 1e6 && s.cash > .99e6, 'теряем только комиссию: ' + s.cash); A.equal(s.st.MOLO.q, 0);
});
t('дробление крупной заявки не даёт прибыли', () => {
  const s = rich(1e8); E.buyAsset(s, 'MOLO', 1e8); A.ok(Math.abs(E.share(s, 'MOLO') - 1) < 1e-6);
  for (let i = 0; i < 50; i++) E.sellAsset(s, 'MOLO', .3); E.sellAsset(s, 'MOLO', 1); A.ok(s.cash <= 1e8);
});
t('открыть и продать бизнес невыгодно', () => { const s = rich(1e6); E.openBiz(s, 'taxi'); E.growBiz(s, 'taxi', 5); E.sellBiz(s, 'taxi'); A.ok(s.cash < 1e6); });
t('недоступное не покупается', () => { const s = rich(10); A.equal(E.openBiz(s, 'coffee'), false); A.equal(E.promote(s), false); A.equal(E.buyItem(s, 'watch0'), false); A.equal(s.cash, 10); });
t('кредит не больше лимита и не раскручивается', () => { const s = rich(1e5); for (let i = 0; i < 30; i++) E.borrow(s, 1e9); A.ok(s.loan <= E.loanLimit(s) + 1 && s.loan < 61000); });
t('офлайн-доход начисляется и ограничен 12 часами', () => {
  const s = rich(1e7); E.openBiz(s, 'coffee'); E.growBiz(s, 'coffee', 9); const c = s.cash; s.saved = 0;
  const t0 = Date.now(), r = E.catchUp(s, 1e12); A.equal(r.sec, 43200); A.ok(E.tills(s) > 0 && r.till > 0); console.log('12 ч офлайн считаются', Date.now() - t0, 'мс');
});
t('мир не ломается за 60 000 дней', () => {
  const s = rich(1e12); for (const b of D.BIZ) E.openBiz(s, b.id); for (const c of D.STOCKS) E.buyAsset(s, c.id, 1e10);
  for (let i = 0; i < 120000; i++) E.tick(s, .5); const j = JSON.stringify(s); A.ok(!/null,null|NaN/.test(j)); A.ok(isFinite(E.netWorth(s)));
  for (const c of D.STOCKS) A.ok(E.price(s, c.id) > c.p * .3 && E.price(s, c.id) < c.p * 40, c.id + ' ' + E.price(s, c.id)); console.log('сохранение', (j.length / 1024 | 0) + ' КБ');
});
t('пустое сохранение дополняется новыми активами', () => { const s = E.newGame(); delete s.st.ROBO; E.fill(s); A.ok(E.price(s, 'ROBO') > 0); });
t('цели', () => { const s = E.newGame(); for (let i = 0; i < 12; i++) E.work(s); A.equal(E.claim(s, 'tap'), 300); A.equal(E.claim(s, 'tap'), 0); });
t('выписка сходится с балансом', () => {
  const s = rich(1e6), sum = () => s.tx.reduce((a, x) => a + x.v, 0) + Object.values(s.acc).reduce((a, v) => a + v, 0);
  E.openBiz(s, 'taxi'); E.buyAsset(s, 'TRAM', 1e5); E.buyAsset(s, 'BTC', 1e4); E.deposit(s, 1e5); E.borrow(s, 2e5); E.buyRig(s, 3); E.buyItem(s, 'watch0'); E.work(s); E.buyProp(s, s.offers.sort((a, b) => a.ask - b.ask)[0].id);
  for (let i = 0; i < 350; i++) E.tick(s, .1); E.sellAsset(s, 'BTC', .5); E.sellRigs(s); E.sellBiz(s, 'taxi'); E.repay(s, 1e4); E.deposit(s, -s.dep);
  A.ok(Math.abs(1e6 + sum() - s.cash) < 1, 'расхождение ' + (1e6 + sum() - s.cash)); A.ok(s.mon.length === 2 && s.mon[1].in.biz > 0 && s.mon[1].out.biz > 0);
});
t('сохранение первой версии открывается', () => { const s = E.newGame(); for (const k of ['tx', 'acc', 'mon']) delete s[k]; Object.assign(s, { news: [{ t: 'x' }], ev: { i: 0 }, mods: [] }); E.fill(s); for (let i = 0; i < 700; i++) E.tick(s, .1); A.equal(s.ev, undefined); A.ok(s.mon.length > 1); });
t('всегда есть куда вложить', () => { for (const v of [5, 1e4, 1e9]) { const s = rich(v); A.ok(E.ideas(s).length >= 1); } });
t('ремонт занимает время и блокирует продажу', () => {
  const s = rich(1e7); E.buyProp(s, s.offers[0].id); const p = s.props[0]; p.c = .5; A.ok(E.fixProp(s, p.id)); A.equal(E.sellProp(s, p.id), null); A.equal(E.propRent(s, p), 0);
  while (p.fix) E.tick(s, .5, true); A.equal(p.c > .99, true); A.ok(E.sellProp(s, p.id).v > 0);
});
t('облачное сохранение влезает и открывается без графиков', () => {
  const s = rich(1e13); for (const b of D.BIZ) E.openBiz(s, b.id); for (const c of D.STOCKS) E.buyAsset(s, c.id, 1e9); for (let i = 0; i < 40; i++) { if (s.offers[0]) E.buyProp(s, s.offers[0].id); E.tick(s, 5); }
  global.TG = {}; global.document = { addEventListener() {} }; const Save = new Function(require('fs').readFileSync(__dirname + '/../js/save.js', 'utf8') + ';return Save')(), j = Save.slim(s);
  A.ok(j.length < 3500 * 20, 'размер ' + j.length); const b = E.fill(Save.parse(j)); A.ok(Math.abs(E.netWorth(b) / E.netWorth(s) - 1) < 1e-6); E.tick(b, .5); A.ok(b.st.MOLO.h.length > 0); console.log('облачное сохранение', j.length, 'знаков');
});

const CS = require('../js/data-cases.js');
t('дела: у каждого есть бесплатный выход, решения работают', () => {
  for (const id of ['any', ...D.BIZ.map(b => b.id)]) for (const c of CS[id]) A.ok(c.o.some(o => !o[1].c), id + ': ' + c.t);
  const s = rich(1e6); E.openBiz(s, 'coffee'); s.caseAt = 0; const out = E.tick(s, .1); A.ok(out.some(m => m.k === 'case')); const hurt = E.bizFlow(s, 'coffee').revenue; const n = E.caseOf(s, 'coffee').o.findIndex(o => !o[1].c); A.ok(E.solve(s, 'coffee', n)); A.equal(E.caseOf(s, 'coffee'), undefined); A.ok(hurt > 0);
  E.setDir(s, 'coffee'); for (let i = 0; i < 400; i++) A.ok(!E.tick(s, .5).some(m => m.k === 'case'), 'директор решает сам');
});
t('средняя цена вариантов сопоставима: нет очевидно лучшего', () => { // в днях прибыли; день выручки = 2.2 дня прибыли, оценка затухает
  const v = e => -(e.c || 0) + (e.g || 0) + (e.r || 0) * 5 + (e.m ? (e.m[0] - 1) * e.m[1] * 2.2 : 0), ev = e => e.p ? e.p * v(e.ok) + (1 - e.p) * v(e.no) : v(e), all = []; for (const k in CS) for (const c of CS[k]) { const x = c.o.map(o => ev(o[1])); all.push(...x); A.ok(Math.max(...x) - Math.min(...x) < 4.6, c.t + ' ' + x.map(y => y.toFixed(1))); } console.log('среднее дело стоит дней прибыли', (all.reduce((a, b) => a + b) / all.length).toFixed(2));
});
t('новый бизнес сначала в минусе, потом выходит на полную', () => { const s = rich(1e6); E.openBiz(s, 'coffee'); A.ok(E.bizFlow(s, 'coffee').profit < 0); for (let i = 0; i < 70; i++) E.tick(s, .5, true); A.ok(E.bizFlow(s, 'coffee').profit > 0); const r = s.biz.coffee.ramp; E.growBiz(s, 'coffee', 3); A.ok(s.biz.coffee.ramp < r); });
t('кредит: платёж, история и штраф', () => { const s = rich(1e5); E.borrow(s, 1e5); const l = s.loan, c = s.credit; for (let i = 0; i < 61; i++) E.tick(s, .5); A.ok(s.loan < l * .95 && s.credit > c); s.cash = 0; s.dep = 0; const c2 = s.credit; let late = 0; for (let i = 0; i < 62; i++) { late += E.tick(s, .5).filter(m => m.k === 'late').length; s.cash = 0; } A.equal(late, 1); A.ok(s.credit < c2); });
t('долговая яма не ломает игру, банкротство выводит из неё', () => { const s = rich(0); s.loan = 5e6; for (let i = 0; i < 200; i++) E.tick(s, .5); A.ok(E.netWorth(s) < 0 && E.ideas(s).length && E.broke(s)); s.kids = [{ id: 1, n: 'Лев', age: 3, school: 0 }]; A.ok(E.bankrupt(s)); A.ok(E.netWorth(s) > 0 && s.loan === 0 && s.kids.length === 1); for (let i = 0; i < 100; i++) E.tick(s, .5); A.equal(E.bankrupt(s), false); });
