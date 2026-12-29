// Логика игры без интерфейса. Работает и в браузере, и в node (см. test/).
// Единица времени: игровой день = DAY секунд. Один tick(s, dt) двигает мир на dt дней.
const D = typeof module !== 'undefined' ? require('./data.js') : DATA;
const Engine = (() => {
  const DAY = 10, OFFLINE_H = 12, MONTH = 30;
  const R = Math.random, rnd = (a, b) => a + R() * (b - a), pick = a => a[Math.floor(R() * a.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const gauss = () => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(2 * Math.PI * R());
  const by = Object.fromEntries([...D.BIZ, ...D.STOCKS, ...D.COINS, ...D.DIST].map(x => [x.id, x]));
  const sig = v => +v.toPrecision(5);

  // ---------- новая игра и загрузка ----------
  const asset = p => ({ f: 1, x: 0, q: 0, cost: 0, h: [p], y: [p] });
  function newGame() {
    const s = { v: 1, created: Date.now(), saved: Date.now(), day: 0, cash: D.START_CASH, dep: 0, loan: 0, job: 0,
      phase: 'calm', phaseEnd: 45, macro: .97, st: {}, cr: {}, biz: {}, mods: [], dist: {}, props: [], offers: [], pid: 1,
      rigs: 0, items: [], fame: 0, goals: [], news: [], newsAt: 6, ev: null, evAt: 25, flip: null, flipAt: 0, hold: null,
      stats: { taps: 0, flips: 0, flipProfit: 0, earned: 0, divs: 0 }, nw: [D.START_CASH], peak: D.START_CASH };
    fill(s); refreshOffers(s, true); return s;
  }
  // Досоздаёт всё, чего нет в старом сохранении: так новые версии игры не ломают прогресс
  function fill(s) {
    for (const c of D.STOCKS) s.st[c.id] ||= { ...asset(c.p), pol: 'mid', an: 1 };
    for (const c of D.COINS) s.cr[c.id] ||= asset(c.p);
    for (const d of D.DIST) s.dist[d.id] ||= { f: 1, x: 0, h: [d.m] };
    return s;
  }

  // ---------- рынок ----------
  const book = (s, id) => s.st[id] || s.cr[id];
  const price = (s, id) => by[id].p * book(s, id).f * Math.exp(book(s, id).x);
  const supply = id => by[id].cap / by[id].p;
  const share = (s, id) => book(s, id).q / supply(id);
  const controls = (s, id) => share(s, id) >= .5;
  const maxShare = (s, id) => s.st[id] ? 1 : .2;
  const IMPACT = .5, FEE = .003;
  // Крупная сделка двигает цену. Интеграл по пути, поэтому дробление заявки ничего не даёт
  const integral = i => Math.abs(i) < 1e-9 ? 1 : (Math.exp(i) - 1) / i;
  function quote(s, id, q) { // q > 0 покупка, q < 0 продажа
    const i = IMPACT * q / supply(id), gross = Math.abs(q) * price(s, id) * integral(i);
    return { gross, fee: gross * FEE, total: q > 0 ? gross * (1 + FEE) : gross * (1 - FEE) };
  }
  function affordable(s, id, money) {
    const left = Math.max(0, (maxShare(s, id) - share(s, id)) * supply(id)); let a = 0, b = Math.min(left, money / price(s, id));
    if (quote(s, id, b).total <= money) return b;
    for (let k = 0; k < 50; k++) { const m = (a + b) / 2; quote(s, id, m).total <= money ? a = m : b = m; }
    return a;
  }
  function buyAsset(s, id, money) {
    const b = book(s, id), q = affordable(s, id, Math.min(money, s.cash)); if (!(q > 0)) return null;
    const c = quote(s, id, q).total; s.cash = Math.max(0, s.cash - c); b.q += q; b.cost += c; b.x += IMPACT * q / supply(id); return { q, c };
  }
  function sellAsset(s, id, part) {
    const b = book(s, id), q = b.q * part; if (!(q > 0)) return null;
    const c = quote(s, id, -q).total, basis = b.cost * part;
    s.cash += c; b.x -= IMPACT * q / supply(id);
    if (part >= 1) b.q = b.cost = 0; else { b.q -= q; b.cost -= basis; }
    return { q, c, profit: c - basis };
  }

  // ---------- бизнес ----------
  const linkOn = (s, l) => !!(s.biz[l.a] && s.biz[l.b]);
  const shelfFull = (s, sh) => sh.it.every((_, i) => s.items.includes(sh.id + i));
  const status = s => s.fame + D.SHELVES.reduce((a, sh) => a + sh.it.reduce((z, it, i) => z + (s.items.includes(sh.id + i) ? it[2] : 0), 0), 0);
  const statusRow = s => { const v = status(s); return D.STATUS.filter(r => r[0] <= v).pop(); };
  const PRICE = { low: { n: 'Низкие', rev: .94, rate: .7, econ: -.8 }, mid: { n: 'Средние', rev: 1, rate: 0, econ: 0 }, high: { n: 'Высокие', rev: 1.17, rate: -1.1, econ: .8 } };
  const step = n => n >= 100 ? 2 : n >= 50 ? 1.6 : n >= 25 ? 1.35 : n >= 10 ? 1.15 : 1;
  const nextStep = n => [10, 25, 50, 100].find(k => k > n);
  function targetRate(b) { return clamp(2.4 + b.team * .5 + PRICE[b.price].rate + (b.ups.includes(2) ? D.UPS[2].rate : 0), 1, 5); }
  function bizFlow(s, id) {
    const c = by[id], b = s.biz[id], base = c.p / .45 * b.n * step(b.n);
    let rev = 1, cut = 0;
    b.ups.forEach(i => { rev += D.UPS[i].rev || 0; cut += D.UPS[i].cut || 0; });
    for (const l of D.LINKS) if ((l.a === id || l.b === id) && linkOn(s, l)) { rev *= 1 + (l.rev || 0); cut += l.cut || 0; }
    rev *= 1 + .04 * D.SHELVES.filter(sh => shelfFull(s, sh)).length;
    const econ = 1 + (s.macro - 1) * c.beta, news = s.mods.reduce((a, m) => m.b === id ? a * m.m : a, 1);
    const rating = .4 + .2 * b.rating, ad = b.ad > s.day ? 1.3 : 1;
    const revenue = base * rev * econ * news * rating * ad * PRICE[b.price].rev * (1 + (s.macro - 1) * PRICE[b.price].econ); // в спад выигрывают низкие цены, на подъёме высокие
    const cost = base * .55 * (1 + .1 * (b.team - 1)) * (1 - cut);
    return { revenue, cost, profit: revenue - cost, econ, news };
  }
  const openCost = id => by[id].cost;
  const growCost = (s, id, k = 1) => { let sum = 0; for (let i = 0; i < k; i++) sum += by[id].cost * .7 * 1.1 ** (s.biz[id].n - 1 + i); return sum; };
  const growMax = (s, id) => { let k = 0, m = s.cash; while (k < 500) { const c = by[id].cost * .7 * 1.1 ** (s.biz[id].n - 1 + k); if (c > m) break; m -= c; k++; } return k; };
  const teamCost = (s, id) => by[id].cost * .5 * s.biz[id].team * Math.sqrt(s.biz[id].n);
  const upCost = (id, i) => by[id].cost * D.UPS[i].k;
  const adCost = (s, id) => Math.max(by[id].p * 2, bizFlow(s, id).revenue * 3);
  const bizValue = (s, id) => s.biz[id].inv * .7;
  const pay = (s, c) => s.cash >= c ? (s.cash -= c, true) : false;
  function openBiz(s, id) { if (s.biz[id] || !pay(s, openCost(id))) return false; s.biz[id] = { n: 1, team: 1, price: 'mid', rating: 3, ups: [], ad: 0, inv: openCost(id) }; return true; }
  function growBiz(s, id, k) { const c = growCost(s, id, k); if (k < 1 || !pay(s, c)) return false; s.biz[id].n += k; s.biz[id].inv += c; return true; }
  function teamBiz(s, id) { const b = s.biz[id], c = teamCost(s, id); if (b.team >= 5 || !pay(s, c)) return false; b.team++; b.inv += c; return true; }
  function upBiz(s, id, i) { const b = s.biz[id], c = upCost(id, i); if (b.ups.includes(i) || !pay(s, c)) return false; b.ups.push(i); b.inv += c; return true; }
  function adBiz(s, id) { const b = s.biz[id]; if (b.ad > s.day || !pay(s, adCost(s, id))) return false; b.ad = s.day + 20; return true; }
  function sellBiz(s, id) { const v = bizValue(s, id); s.cash += v; delete s.biz[id]; return v; }

  // ---------- недвижимость ----------
  const REPAIR = 20, SALE = .95; // ремонт идёт 20 дней, продавец отдаёт 5% посредникам
  const meter = (s, d) => by[d].m * s.dist[d].f * Math.exp(s.dist[d].x);
  const propValue = (s, p) => p.m * meter(s, p.d) * (.55 + .45 * p.c);
  const distCount = (s, d) => s.props.filter(p => p.d === d).length;
  function propRent(s, p) {
    if (p.mode === 'off' || p.fix) return 0;
    const d = by[p.d], v = propValue(s, p), club = distCount(s, p.d) >= 3 ? 1.12 : 1;
    const r = p.mode === 'day' ? .0014 * (d.tour || 1) * (1 + (s.macro - 1) * 2) : .001;
    return v * r * d.rent * club * (p.man ? .88 : 1);
  }
  const fixCost = (s, p) => p.m * meter(s, p.d) * (1 - p.c) * .36 * (s.biz.build ? .65 : 1);
  function makeOffer(s) {
    const lim = netWorth(s) + 9000, want = lim * Math.exp(rnd(Math.log(.06), Math.log(1.1)));
    let best = null, gap = 1e9;
    for (let k = 0; k < 40; k++) {
      const d = pick(D.DIST), t = pick(D.KINDS), m = Math.round(rnd(...t.m)), v = m * meter(s, d.id) * .8, g = Math.abs(Math.log(v / want));
      if (g < gap) { gap = g; best = { d: d.id, k: t.n, m, c: sig(rnd(.35, 1)) }; }
    }
    const v = propValue(s, best);
    return { id: s.pid++, ...best, a: pick(D.STREETS) + ', ' + Math.ceil(rnd(1, 90)), ask: sig(v * rnd(.91, 1.18)), till: s.day + rnd(25, 60) };
  }
  function refreshOffers(s, all) { s.offers = all ? [] : s.offers.filter(o => o.till > s.day); while (s.offers.length < 7) s.offers.push(makeOffer(s)); }
  function buyProp(s, id) {
    const o = s.offers.find(o => o.id === id); if (!o || !pay(s, o.ask)) return false;
    s.offers = s.offers.filter(x => x !== o);
    s.props.push({ id: o.id, d: o.d, k: o.k, m: o.m, c: o.c, a: o.a, paid: o.ask, mode: 'long', man: false }); return true;
  }
  function fixProp(s, id) { const p = s.props.find(p => p.id === id), c = fixCost(s, p); if (p.fix || p.c > .995 || !pay(s, c)) return false; p.fix = s.day + REPAIR; p.paid += c; return true; }
  function sellProp(s, id) { const p = s.props.find(p => p.id === id); if (p.fix) return null; const v = propValue(s, p) * SALE; s.cash += v; s.props = s.props.filter(x => x !== p); return { v, profit: v - p.paid }; }

  // ---------- деньги ----------
  const keyRate = s => D.PHASES[s.phase].rate;
  const loanRate = s => keyRate(s) * 1.5 * (s.biz.bank ? .6 : 1);   // за 30 дней
  const depRate = s => keyRate(s) * .3;
  const rigCost = s => D.RIG.cost * 1.04 ** s.rigs;
  const rigFlow = s => s.rigs * (D.RIG.btc * price(s, 'BTC') - D.RIG.power);
  function flows(s) {
    let biz = 0, rent = 0; for (const id in s.biz) biz += bizFlow(s, id).profit; for (const p of s.props) rent += propRent(s, p);
    const mine = rigFlow(s), stake = s.cr.STB.q * price(s, 'STB') * by.STB.stake / MONTH, dep = s.dep * depRate(s) / MONTH, loan = -s.loan * loanRate(s) / MONTH;
    return { biz, rent, mine, stake, dep, loan, total: biz + rent + mine + stake + dep + loan };
  }
  function parts(s) {
    const sum = (o, l) => l.reduce((a, c) => a + o[c.id].q * price(s, c.id), 0);
    return { cash: s.cash + s.dep, biz: Object.keys(s.biz).reduce((a, id) => a + bizValue(s, id), 0), stocks: sum(s.st, D.STOCKS),
      crypto: sum(s.cr, D.COINS) + s.rigs * D.RIG.cost * .5, realty: s.props.reduce((a, p) => a + propValue(s, p), 0),
      style: s.items.reduce((a, k) => a + itemOf(k)[1] * .8, 0), loan: s.loan };
  }
  function netWorth(s) { const p = parts(s); return p.cash + p.biz + p.stocks + p.crypto + p.realty + p.style - p.loan + (s.hold ? s.hold.paid : 0); }
  const itemOf = k => { const sh = D.SHELVES.find(x => k.startsWith(x.id)); return sh.it[+k.slice(sh.id.length)]; };
  const loanLimit = s => Math.max(500, (netWorth(s) + s.loan) * Math.min(.6, .35 + status(s) * .001));
  function borrow(s, v) { v = Math.min(v, loanLimit(s) - s.loan); if (!(v > 0)) return false; s.loan += v; s.cash += v; return true; }
  function repay(s, v) { v = Math.min(v, s.loan, s.cash); if (!(v > 0)) return false; s.loan -= v; s.cash -= v; if (s.loan < .01) s.loan = 0; return true; }
  function deposit(s, v) { v = clamp(v, -s.dep, s.cash); s.dep += v; s.cash -= v; return v !== 0; }
  function buyRig(s, k = 1) { let n = 0; while (n < k && pay(s, rigCost(s))) { s.rigs++; n++; } return n > 0; }
  function buyItem(s, k) { if (s.items.includes(k) || !pay(s, itemOf(k)[1])) return false; s.items.push(k); return true; }
  function sellItem(s, k) { if (!s.items.includes(k)) return false; s.items = s.items.filter(x => x !== k); s.cash += itemOf(k)[1] * .8; return true; }
  const tapPay = s => D.JOBS[s.job].pay + Math.max(0, flows(s).biz) * .004;
  function work(s) { const v = tapPay(s); s.cash += v; s.stats.taps++; s.stats.earned += v; return v; }
  function promote(s) { const j = D.JOBS[s.job + 1]; if (!j || !pay(s, j.cost)) return false; s.job++; return true; }

  // ---------- перекуп ----------
  function newFlip(s) {
    const cap = Math.max(350, Math.min(netWorth(s) * .3, 30000 + netWorth(s) * .03)), row = D.FLIPS.filter(f => f.lo <= cap && f.lo <= Math.max(s.cash, 80)).pop() || D.FLIPS[0];
    const hi = Math.min(row.hi, Math.max(row.lo * 1.6, cap)), real = rnd(row.lo, hi), spread = rnd(.12, .3);
    // Точная цена скрыта: игрок видит только, за сколько уходили похожие
    const mid = real * rnd(1 - spread * .7, 1 + spread * .7);
    s.flip = { n: pick(row.it), ask: sig(real * rnd(.78, 1.12)), lo: sig(mid * (1 - spread)), hi: sig(mid * (1 + spread)), real, tries: 0 };
  }
  const haggleChance = s => clamp(.6 + status(s) * .001 - (s.flip ? s.flip.tries * .15 : 0), .1, .85);
  function haggle(s) { const f = s.flip; if (!f) return null; if (R() < haggleChance(s)) { f.ask = sig(f.ask * rnd(.86, .94)); f.tries++; return true; } dropFlip(s); return false; }
  function dropFlip(s) { s.flip = null; s.flipAt = s.day + .8; }
  function takeFlip(s) { const f = s.flip; if (!f || s.hold || !pay(s, f.ask)) return false; s.hold = { n: f.n, paid: f.ask, real: f.real, at: s.day + 1.5 }; dropFlip(s); return true; }

  // ---------- время ----------
  function say(s, t, kind) { s.news.unshift({ d: Math.floor(s.day), t, k: kind || 'news' }); s.news.length = Math.min(s.news.length, 30); }
  function stepPhase(s, dt) {
    const p = D.PHASES[s.phase]; s.macro += (p.m - s.macro) * .05 * dt;
    if (s.day >= s.phaseEnd) { s.phase = p.next; const n = D.PHASES[s.phase]; s.phaseEnd = s.day + rnd(...n.len); say(s, 'Экономика: ' + n.n.toLowerCase() + '. ' + n.t, 'econ'); }
  }
  function stepMarket(s, dt) {
    const q = Math.sqrt(dt), slow = (f, cap) => Math.max(0, 1 - Math.log(f) / Math.log(cap));
    for (const c of D.STOCKS) {
      const a = s.st[c.id], g = a.pol === 'grow' && controls(s, c.id), stop = a.pol === 'pay' && controls(s, c.id);
      if (!stop) a.f *= 1 + (g ? .0009 : .0003) * slow(a.f, g ? 25 : 5) * dt;
      const goal = (s.macro - 1) * c.beta;
      a.x += (goal - a.x) * .025 * dt + c.vol * q * gauss();
    }
    for (const c of D.COINS) {
      const a = s.cr[c.id]; a.f *= 1 + c.up * slow(a.f, 8) * dt;
      a.x += -a.x * (c.stake ? .3 : .004) * dt + c.vol * q * gauss() - c.vol ** 2 / 2 * dt; // почти случайное блуждание: дно не обязано отскочить
      if (c.meme && R() < .003 * dt) { a.x -= 2; say(s, c.n + ' обвалился: создатели продали свою долю', 'bad'); }
    }
    for (const d of D.DIST) { const a = s.dist[d.id]; a.f *= 1 + .0002 * slow(a.f, 4) * dt; a.x += ((s.macro - 1) * .7 - a.x) * .015 * dt + d.vol * q * gauss(); }
  }
  function stepNews(s) {
    s.newsAt = s.day + rnd(7, 16);
    const n = pick(D.NEWS); say(s, n.t, (n.j || n.m - 1) > 0 ? 'good' : 'bad');
    if (n.j) { for (const c of D.STOCKS) if (c.id === n.st || (!n.st && c.sec === n.s)) s.st[c.id].x += n.j; if (n.c) s.cr[n.c].x += n.j; if (n.d) s.dist[n.d].x += n.j; }
    if (n.b) s.mods.push({ b: n.b, m: n.m, till: s.day + 25, t: n.t });
  }
  function dividends(s) {
    let sum = 0;
    for (const c of D.STOCKS) { const a = s.st[c.id], own = controls(s, c.id), k = own ? { grow: 0, mid: 1, pay: 2 }[a.pol] : 1; sum += a.q * c.p * a.f * c.div * k; a.an = sig(a.f * rnd(.92, 1.08)); }
    if (sum > 0) { s.cash += sum; s.stats.divs += sum; s.stats.earned += sum; s.lastDiv = sum; say(s, 'Дивиденды пришли', 'div'); s.news[0].v = sum; }
    return sum;
  }
  const every = (s, dt, k) => Math.floor((s.day + 1e-9) / k) > Math.floor((s.day - dt + 1e-9) / k);
  // Возвращает список того, что стоит показать всплывающим сообщением
  function tick(s, dt, offline) {
    const out = [], top = s.news[0]; s.day += dt;
    stepPhase(s, dt); stepMarket(s, dt);
    if (s.day >= s.newsAt) stepNews(s);
    if (s.mods.length) s.mods = s.mods.filter(m => m.till > s.day);
    for (const id in s.biz) { const b = s.biz[id]; b.rating = clamp(b.rating + (targetRate(b) - b.rating) * .06 * dt, 1, 5); }
    for (const p of s.props) if (p.fix && s.day >= p.fix) { p.c = 1; delete p.fix; say(s, `${p.k}, ${p.a}: ремонт закончен`, 'good'); }
    for (const p of s.props) if (!p.man && !p.fix && p.mode !== 'off') p.c = Math.max(.3, p.c - (p.mode === 'day' ? .0009 : .0003) * dt);
    const f = flows(s); s.cash += f.total * dt; if (f.total > 0) s.stats.earned += f.total * dt;
    if (s.cash < 0) { s.loan -= s.cash; s.cash = 0; } // не хватило на расходы: банк добавил в кредит
    if (every(s, dt, MONTH)) { const v = dividends(s); if (v) out.push({ k: 'div', v }); }
    if (every(s, dt, 5)) refreshOffers(s);
    if (every(s, dt, .5)) for (const c of [...D.STOCKS, ...D.COINS]) { const a = book(s, c.id); a.h.push(sig(price(s, c.id))); if (a.h.length > 61) a.h.shift(); }
    if (every(s, dt, 4)) {
      for (const c of [...D.STOCKS, ...D.COINS]) { const a = book(s, c.id); a.y.push(sig(price(s, c.id))); if (a.y.length > 91) a.y.shift(); }
      for (const d of D.DIST) { const a = s.dist[d.id]; a.h.push(sig(meter(s, d.id))); if (a.h.length > 91) a.h.shift(); }
      s.nw.push(sig(netWorth(s))); if (s.nw.length > 120) s.nw = s.nw.filter((_, i) => i % 2 === 1 || i === s.nw.length - 1);
    }
    if (s.hold && s.day >= s.hold.at) {
      const h = s.hold, v = h.real, profit = v - h.paid; s.hold = null; s.cash += v; s.stats.flips++; s.stats.flipProfit += profit;
      say(s, h.n + ': продано', profit >= 0 ? 'good' : 'bad'); s.news[0].v = profit; out.push({ k: 'flip', n: h.n, v: profit });
    }
    if (!s.flip && !s.hold && s.day >= s.flipAt) newFlip(s);
    if (!offline && !s.ev && s.day >= s.evAt) newEvent(s);
    if (s.news[0] !== top && !out.length && !offline) out.push({ k: 'news', t: s.news[0].t, kind: s.news[0].k });
    return out;
  }
  function newEvent(s) {
    const list = D.EVENTS.map((e, i) => ({ e, i })).filter(({ e }) => !e.need || (e.need === 'biz' ? Object.keys(s.biz).length : s.props.length));
    const { e, i } = pick(list); s.evAt = s.day + rnd(25, 50);
    s.ev = { i, b: e.need === 'biz' ? pick(Object.keys(s.biz)) : null, unit: sig(Math.max(40, flows(s).total)) };
  }
  function answer(s, k) {
    const { i, b, unit } = s.ev, o = D.EVENTS[i].o[k]; let r = o; if (o.p) r = R() < o.p ? o.ok : o.bad;
    const money = (r.x || 0) * unit;
    if (money < 0 && !o.p && s.cash < -money) return { poor: true };
    s.cash = Math.max(0, s.cash + money); if (r.rate && s.biz[b]) s.biz[b].rating = clamp(s.biz[b].rating + r.rate, 1, 5);
    if (r.st) s.fame += r.st; if (r.wear) s.props.forEach(p => p.c = Math.max(.3, p.c - r.wear));
    s.ev = null; say(s, r.r, money < 0 ? 'bad' : 'news'); if (money) s.news[0].v = money; return { t: r.r, money };
  }
  // Сколько мира прошло, пока игра была закрыта
  function catchUp(s, now = Date.now()) {
    const sec = clamp((now - s.saved) / 1000, 0, OFFLINE_H * 3600), days = sec / DAY; s.saved = now;
    if (days < .1) return null;
    const a = { cash: s.cash, nw: netWorth(s), loan: s.loan }, st = { ...s.stats }, dt = Math.min(.5, days); let n = Math.floor(days / dt);
    while (n--) tick(s, dt, true);
    return { sec, days, cash: s.cash - a.cash, nw: netWorth(s) - a.nw, divs: s.stats.divs - st.divs, loan: s.loan - a.loan };
  }

  // ---------- цели ----------
  function metric(s, k) {
    if (k.startsWith('biz:')) return s.biz[k.slice(4)]?.n || 0;
    return { taps: () => s.stats.taps, flips: () => s.stats.flips, stocks: () => D.STOCKS.filter(c => s.st[c.id].q > 0).length, bizCount: () => Object.keys(s.biz).length,
      props: () => s.props.length, ups: () => Object.values(s.biz).reduce((a, b) => a + b.ups.length, 0), net: () => netWorth(s), links: () => D.LINKS.filter(l => linkOn(s, l)).length,
      status: () => status(s), control: () => D.STOCKS.filter(c => controls(s, c.id)).length, shelves: () => D.SHELVES.filter(x => shelfFull(s, x)).length }[k]();
  }
  const openGoals = s => D.GOALS.filter(g => !s.goals.includes(g.id)).slice(0, 3);
  function claim(s, id) { const g = D.GOALS.find(g => g.id === id); if (!g || s.goals.includes(id) || metric(s, g.k) < g.v) return 0; s.goals.push(id); s.cash += g.r; return g.r; }

  return { DAY, MONTH, REPAIR, SALE, OFFLINE_H, PRICE, by, newGame, fill, tick, catchUp, price, share, controls, supply, quote, affordable, buyAsset, sellAsset, book, maxShare,
    bizFlow, openCost, growCost, growMax, teamCost, upCost, adCost, bizValue, targetRate, step, nextStep, linkOn, openBiz, growBiz, teamBiz, upBiz, adBiz, sellBiz,
    meter, propValue, propRent, fixCost, distCount, buyProp, fixProp, sellProp, flows, parts, netWorth, loanRate, depRate, loanLimit, borrow, repay, deposit,
    rigCost, rigFlow, buyRig, itemOf, buyItem, sellItem, shelfFull, status, statusRow, tapPay, work, promote, haggleChance, haggle, dropFlip, takeFlip,
    answer, metric, openGoals, claim };
})();
if (typeof module !== 'undefined') module.exports = Engine;
