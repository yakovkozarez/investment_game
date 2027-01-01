// Вторая часть логики: всё, что подключается к движку через Engine.ext.
const Life = (() => {
  const E = typeof module !== 'undefined' ? require('./engine.js') : Engine, D = typeof module !== 'undefined' ? require('./data.js') : DATA, L = typeof module !== 'undefined' ? require('./data-life.js') : LIFE;
  const { rnd, pick, clamp, gauss, sig, earn, spend, invest, back, log, stat, every } = E.kit, R = Math.random;
  const YEAR = 60, MATCH = 6, SEASON = 12, SHOTS = 3; // ребёнок взрослеет на год за 60 дней; матч раз в 6 дней
  const find = (l, id) => l.find(x => x.id == id);

  function fill(s) {
    s.art ||= { mk: {}, lots: [], own: [], bid: null, id: 1 }; s.clubs ||= {}; s.team ||= {}; s.fund ||= null; s.love ||= null; s.kids ||= []; s.mood ??= 50; s.dates ||= []; s.board ||= {}; s.bj ||= null;
    for (const k of ['outs', 'games', 'cups', 'casino']) s.stats[k] ||= 0;
    for (const a of L.ARTISTS) { const m = s.art.mk[a.id] ||= { f: 1, x: 0 }; m.h ||= [idx(s, a.id)]; }
  }

  // ---------- настроение ----------
  const heirs = s => s.kids.filter(k => k.age >= 18);
  const boost = s => (.94 + (s.mood ?? 50) * .0012) * (1 + heirs(s).reduce((a, k) => a + L.SCHOOL[k.school][2], 0));
  const home = s => s.props.find(p => p.mode === 'home');
  function moodBase(s) { const h = home(s); return clamp(38 + (h ? Math.min(14, 4 + Math.log10(E.propValue(s, h) / 2e4 + 1) * 4) : 0) + (s.love ? s.love.rel * .15 : 0) + Math.min(3, s.kids.length) * 3 + Math.min(6, s.art.own.filter(w => !w.rent).length * 1.5) + (E.perk(s, 'doc') ? 8 : 0), 0, 85); }
  function fun(s, id) {
    const f = find(L.FUN, id), two = !!s.love, c = f.c * (two ? 2 : 1); if (!spend(s, c, f.n, 'fun')) return null;
    s.stats.outs++; const m0 = s.mood; if (s.mood < f.cap) s.mood = Math.min(f.cap, s.mood + f.up);
    let rel = 0; if (two) { const like = s.love.like === f.k, cap = Math.min(100, f.cap + (like ? 12 : 0)); if (s.love.rel < cap) { rel = Math.min(cap - s.love.rel, f.up * (like ? 1.6 : .8)); s.love.rel += rel; } }
    return { mood: s.mood - m0, rel };
  }

  // ---------- семья ----------
  function meet(s, g) { if (s.love || !spend(s, 200, 'Знакомства', 'family')) return false; s.dates = L.LOVE.filter(p => !g || p.g === g).sort(() => R() - .5).slice(0, 3).map(p => p.n); return true; }
  function date(s, n) { const p = L.LOVE.find(p => p.n === n); if (s.love || !p) return false; s.love = { n: p.n, perk: p.perk, like: p.like, rel: 30, married: false, since: s.day }; s.dates = []; return true; }
  function wed(s, i) { if (!s.love || s.love.married || s.love.rel < 80 || !spend(s, L.RINGS[i][1], L.RINGS[i][0], 'family')) return false; s.love.married = true; s.love.rel = Math.min(100, s.love.rel + 10); s.mood = Math.min(100, s.mood + 15 + i * 8); s.fame += [0, 2, 8][i]; return true; }
  const splitCost = s => s.love?.married ? s.cash * .3 : 0;
  function split(s) { const c = splitCost(s); if (c > 0) spend(s, c, 'Развод', 'family'); s.love = null; s.mood = Math.max(5, s.mood - 25); }
  const kidOk = s => !s.love?.married ? 'Сначала свадьба' : s.love.rel < 60 ? 'Отношения должны быть не ниже 60' : !home(s) ? 'Нужен свой дом: поселитесь в одном из объектов' : s.kids.length >= 5 ? 'Пять детей, больше не помещается' : '';
  function kid(s) { if (kidOk(s) || !spend(s, 8000, 'Рождение ребёнка', 'family')) return false; const free = L.KIDS.filter(n => !s.kids.some(k => k.n === n)); s.kids.push({ id: s.pid++, n: pick(free), age: 0, school: 0 }); s.mood = Math.min(100, s.mood + 20); return true; }

  // ---------- искусство ----------
  const idx = (s, a) => { const m = s.art.mk[a]; return m.f * Math.exp(m.x); };
  const artValue = (s, w) => w.base * idx(s, w.a) * (w.fake ? .04 : 1);
  const artLooks = (s, w) => w.base * idx(s, w.a); // сколько стоила бы, будь она настоящей
  function newLot(s) {
    const a = pick(L.ARTISTS), want = Math.max(700, Math.min(1.5e9, E.netWorth(s)) * Math.exp(rnd(Math.log(.02), Math.log(.45)))) * a.k ** .3, base = sig(clamp(want / idx(s, a.id), 500, 1.2e8)), v = base * idx(s, a.id), mid = v * rnd(.92, 1.08);
    return { id: s.art.id++, a: a.id, t: pick(L.TITLES.filter(t => ![...s.art.lots, ...s.art.own].some(w => w.t === t)).concat(s.art.own.length > 9 ? L.TITLES : [])) || L.TITLES[0], seed: Math.floor(R() * 1e6), base, fake: R() < L.FAKE, lo: sig(mid * .85), hi: sig(mid * 1.15), known: false, till: s.day + rnd(30, 60), top: rnd(.86, 1.3) };
  }
  const knows = (s, w) => w.known || !!s.team.art;
  const checkCost = (s, w) => Math.max(100, artLooks(s, w) * .015);
  function check(s, id) { const w = find(s.art.lots, id) || find(s.art.own, id); if (!w || w.known || !spend(s, checkCost(s, w), 'Экспертиза картины', 'art')) return false; w.known = true; return true; }
  const bidNext = s => sig(s.art.bid.price * 1.07);
  function bidStart(s, id) { const w = find(s.art.lots, id); if (!w || s.art.bid) return false; s.art.bid = { id, price: sig(w.lo * .75), me: false, n: 0 }; return true; }
  // Ход торгов: вы ставите, соперник либо перебивает, либо сдаётся
  function bid(s) {
    const b = s.art.bid, w = b && find(s.art.lots, b.id), my = b && bidNext(s); if (!w || s.cash < my) return null;
    b.price = my; b.n++; const max = artLooks(s, w) * w.top, up = my * rnd(1.03, 1.09);
    if (up < max) { b.price = sig(up); return { win: false }; }
    invest(s, my, 'Картина: ' + w.t, 'art'); s.art.lots = s.art.lots.filter(x => x !== w); s.art.own.push({ id: w.id, a: w.a, t: w.t, seed: w.seed, base: w.base, fake: w.fake, known: w.known, paid: my, rent: false }); s.art.bid = null; return { win: true, w };
  }
  function bidStop(s) { const b = s.art.bid; if (b) { if (b.n) s.art.lots = s.art.lots.filter(x => x.id !== b.id); s.art.bid = null; } }
  function artSell(s, id) { const w = find(s.art.own, id), v = artValue(s, w) * .88; back(s, v, w.paid, 'Продажа: ' + w.t, 'art'); s.art.own = s.art.own.filter(x => x !== w); return { v, profit: v - w.paid, fake: w.fake }; }

  // ---------- спорт ----------
  const club = id => find(L.CLUBS, id);
  const clubValue = (s, id) => s.clubs[id].inv * .8 * Math.min(1.6, s.clubs[id].fans ** .35);
  function clubFlow(s, id) { const c = club(id), k = s.clubs[id], b = c.price / 800; return { in: b * k.fans * (1 + (k.stad - 1) * .25), out: b * .62 * (k.str / 50) }; }
  const strCost = (s, id) => club(id).price * .05 * (1 + Math.max(0, s.clubs[id].str - 50) / 25), stadCost = (s, id) => club(id).price * .35 * s.clubs[id].stad;
  function clubBuy(s, id) { const c = club(id); if (s.clubs[id] || !invest(s, c.price, 'Клуб «' + c.n + '»', 'sport')) return false; s.clubs[id] = { str: 50, opp: 50, fans: 1, stad: 1, pts: 0, g: 0, w: 0, cups: 0, inv: c.price, next: s.day + MATCH, foe: pick(L.RIVALS), last: null }; return true; }
  function clubUp(s, id, k) { const c = s.clubs[id], q = k === 'str' ? strCost(s, id) : stadCost(s, id); if ((k === 'stad' && c.stad >= 6) || (k === 'str' && c.str >= 99) || !invest(s, q, (k === 'str' ? 'Новые игроки: ' : 'Стадион: ') + club(id).n, 'sport')) return false; if (k === 'str') c.str = Math.min(99, c.str + 4); else c.stad++; c.inv += q * (k === 'str' ? .5 : 1); return true; }
  function clubSell(s, id) { const v = clubValue(s, id); back(s, v, s.clubs[id].inv, 'Продажа клуба «' + club(id).n + '»', 'sport'); delete s.clubs[id]; return v; }
  const winChance = (k, there) => 1 / (1 + Math.exp((k.opp - k.str) / 11 - (there ? .35 : 0)));
  // Счёт по ходу матча: [минута, кто, очки]. Подгоняем под уже решённый исход
  function script(kind, res) {
    for (;;) {
      const ev = []; let a = 0, b = 0;
      if (kind === 'vol') { for (let i = 0; a < 3 && b < 3; i++) { const me = R() < (res > 0 ? .65 : .35); me ? a++ : b++; ev.push([(i + 1) * 18, me ? 0 : 1, 1]); } }
      else { const n = kind === 'foot' ? Math.floor(rnd(0, 6)) : kind === 'hock' ? Math.floor(rnd(2, 9)) : 14, len = kind === 'foot' ? 90 : kind === 'hock' ? 60 : 48; for (let i = 0; i < n; i++) { const me = R() < (res > 0 ? .62 : res < 0 ? .38 : .5), p = kind === 'bask' ? Math.floor(rnd(5, 15)) : 1; me ? a += p : b += p; ev.push([Math.ceil(len * (i + rnd(.1, .95)) / n), me ? 0 : 1, p]); } }
      if (Math.sign(a - b) === res) return { ev, a, b };
    }
  }
  function outcome(kind, p) { const x = R(); if (kind === 'foot' && Math.abs(x - p) < .12) return 0; return x < p ? 1 : -1; }
  const EARLY = 3; // за сколько дней до матча открывают ложу
  const attend = (s, id) => s.clubs[id] && s.clubs[id].next - s.day <= EARLY ? play(s, id, true) : null;
  function play(s, id, there) {
    const c = club(id), k = s.clubs[id], foe = k.foe, res = outcome(c.kind, winChance(k, there)), m = there ? script(c.kind, res) : null;
    k.g++; k.pts += res > 0 ? 3 : res === 0 ? 1 : 0; if (res > 0) k.w++; k.fans = clamp(k.fans * (res > 0 ? 1.025 : res < 0 ? .98 : 1.002), .4, 3); k.last = res; k.foe = pick(L.RIVALS); k.next = Math.max(k.next, s.day) + MATCH;
    let cup = null;
    if (k.g >= SEASON) { // конец сезона: место в таблице из десяти команд
      const others = Array.from({ length: 9 }, () => clamp(16 + gauss() * 5, 3, 36)), place = 1 + others.filter(o => o > k.pts).length, prize = c.price * ([.05, .025, .012][place - 1] || 0);
      if (prize) earn(s, prize, 'Призовые: ' + c.n, 'sport'); if (place === 1) { k.cups++; s.stats.cups++; s.fame += 2; k.opp = Math.min(95, k.opp + 6); } else if (place > 7) k.opp = Math.max(35, k.opp - 5); k.str = Math.max(30, k.str - 3); // игроки стареют
      cup = { place, prize }; k.g = k.pts = k.w = 0; k.place = place;
    }
    if (there) { s.stats.games++; s.mood = Math.min(100, s.mood + (res > 0 ? 9 : 3)); if (s.love && s.love.like === 'sport') s.love.rel = Math.min(100, s.love.rel + 5); }
    return { home: c.n, foe, kind: c.kind, res, cup, ...m };
  }
  const TICKETS = [['Место на трибуне', 60, 5], ['Ложа с угощением', 3500, 12]];
  function watch(s, id, i) { const c = club(id); if (!spend(s, TICKETS[i][1] * (s.love ? 2 : 1), 'Билеты: ' + c.n, 'fun')) return null; const res = outcome(c.kind, .5); s.stats.games++; s.stats.outs++; const top = i ? 85 : 65; if (s.mood < top) s.mood = Math.min(top, s.mood + TICKETS[i][2]); if (s.love && s.love.rel < top) s.love.rel = Math.min(top, s.love.rel + (s.love.like === 'sport' ? 7 : 3)); return { home: c.n, foe: pick(L.RIVALS), kind: c.kind, res, ...script(c.kind, res) }; }

  // ---------- совет директоров: компании, где у вас от 50% ----------
  const cap = (s, id) => E.price(s, id) * E.supply(id);
  const BOARD = {
    boss: { n: 'Сменить директора', t: 'Новый может оказаться лучше или хуже', c: .01, wait: 60 }, prod: { n: 'Запустить новый продукт', t: 'Повезёт: компания +22%. Нет: −5%', c: .04, wait: 60 },
    buy: { n: 'Купить конкурента', t: 'Надёжный рост на 9%', c: .06, wait: 90 }, div: { n: 'Забрать деньги из компании', t: 'Вам 10% её стоимости на вашу долю, компания подешевеет на 12%', c: 0, wait: 90 },
  };
  const boardCost = (s, id, k) => cap(s, id) * BOARD[k].c, boardWait = (s, id, k) => Math.max(0, (s.board[id + k] || 0) - s.day);
  function board(s, id, k) {
    const a = s.st[id], d = BOARD[k], c = boardCost(s, id, k); if (!E.controls(s, id) || boardWait(s, id, k) || (a.f > 30 && k !== 'div')) return null;
    if (k === 'div') { const v = cap(s, id) * .1 * E.share(s, id); earn(s, v, 'Деньги из компании: ' + E.by[id].n, 'stock'); a.f *= .88; s.board[id + k] = s.day + d.wait; return { t: 'На карту пришло', v }; }
    if (!spend(s, c, d.n + ': ' + E.by[id].n, 'stock')) return null; s.board[id + k] = s.day + d.wait;
    const g = k === 'boss' ? rnd(-.05, .1) : k === 'prod' ? (R() < .55 ? .22 : -.05) : .09; a.f *= 1 + g; return { g };
  }

  // ---------- свой фонд ----------
  const FUND_NEED = 1e7, FUND_FEE = 5e5, HOLD = 90;
  const fundTotal = f => f.cash + f.deals.reduce((a, d) => a + d.paid, 0), fundMine = s => s.fund ? fundTotal(s.fund) * s.fund.own : 0;
  const lpRate = f => 1 + (f ? f.rep : 40) / 33; // сколько чужих денег приходит на каждый ваш доллар
  function fundOpen(s) { if (s.fund || E.netWorth(s) < FUND_NEED || !spend(s, FUND_FEE, 'Регистрация фонда', 'fund')) return false; s.fund = { cash: 0, own: 1, rep: 40, deals: [], offers: [], done: 0, at: 0 }; return true; }
  function fundAdd(s, v) { const f = s.fund; if (!(v >= 1e6) || !invest(s, v, 'Взнос в свой фонд', 'fund')) return false; const t = fundTotal(f), mine = t * f.own + v, lp = v * lpRate(f); f.cash += v + lp; f.own = mine / (t + v + lp); if (!f.offers.length) fundOffers(s); return lp; }
  function fundOffers(s) { const f = s.fund, t = Math.max(fundTotal(f), 1e6); const names = L.PE.NAMES.filter(n => !f.deals.some(d => d.n === n)).sort(() => R() - .5); f.offers = Array.from({ length: 3 }, (_, i) => ({ id: s.pid++, n: names[i], sec: pick(L.PE.SECT), flaw: pick(L.PE.FLAW), q: sig(t * rnd(.15, .4)), luck: rnd(-.03, .03) })); f.at = s.day + 30; }
  function fundBuy(s, id, plan) { const f = s.fund, o = find(f.offers, id), p = L.PE.PLANS[plan]; if (!o || f.deals.length >= SHOTS || f.cash < o.q) return false; f.cash -= o.q; f.offers = f.offers.filter(x => x !== o); let m = p.m + o.luck + gauss() * p.sd; if (s.team.law && m < 1) m = 1 - (1 - m) * .7; f.deals.push({ id, n: o.n, sec: o.sec, paid: o.q, plan, from: s.day, at: s.day + HOLD * (p.fast || 1) * rnd(.85, 1.15), m: clamp(m, .5, 1.8) }); return true; }
  function fundTick(s, out) {
    const f = s.fund; if (!f) return; if (f.offers.length < 3 && s.day >= f.at) fundOffers(s);
    for (const d of f.deals.filter(d => s.day >= d.at)) { const got = d.paid * d.m, pr = got - d.paid, carry = Math.max(0, pr * .2 * (1 - f.own)); f.deals = f.deals.filter(x => x !== d); f.cash += got - carry; f.done++; f.rep = clamp(f.rep + (d.m - 1) * 40, 5, 100); if (carry) earn(s, carry, 'Ваш процент со сделки: ' + d.n, 'fund'); out.push({ k: 'deal', n: d.n, v: pr, m: d.m }); }
  }
  function fundClose(s) { const f = s.fund; if (!f || f.deals.length) return false; const v = fundMine(s); if (v > 0) back(s, v, v, 'Закрытие фонда', 'fund'); s.fund = null; return true; }

  // ---------- советники ----------
  const wage = (s, t, biz) => Math.max(t.min, biz * t.share);
  function hire(s, id) { const t = find(L.TEAM, id); if (s.team[id]) { delete s.team[id]; return false; } if (E.netWorth(s) < t.need) return null; s.team[id] = { did: '' }; return true; }
  function teamWork(s) {
    const say = (k, t) => { s.team[k].did = t; };
    if (s.team.biz) { const c = Object.keys(s.biz).map(id => ({ id, q: E.growCost(s, id), p: E.bizFlow(s, id, true).profit / s.biz[id].n })).filter(x => x.p > 0 && x.q <= s.cash * .25 && (s.biz[x.id].ramp ?? 1) > .8).sort((a, b) => a.q / a.p - b.q / b.p)[0]; if (c && E.growBiz(s, c.id, 1)) say('biz', 'Расширила: ' + E.by[c.id].n.toLowerCase()); }
    if (s.team.st) {
      const gap = c => s.st[c.id].an * c.p / E.price(s, c.id) - 1, mine = D.STOCKS.filter(c => !E.controls(s, c.id));
      for (const c of mine) if (s.st[c.id].q && gap(c) < -.08) { E.sellAsset(s, c.id, 1); say('st', 'Продал: ' + c.n); }
      const b = mine.sort((x, y) => gap(y) - gap(x))[0]; if (b && gap(b) > .1 && s.cash > 1000) { E.buyAsset(s, b.id, Math.min(s.cash * .15, cap(s, b.id) * .03)); say('st', 'Купил: ' + b.n); }
    }
  }

  // ---------- казино ----------
  const RED = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36];
  function settle(s, bet, get, n) { s.cash -= bet; s.cash += get; s.stats.casino += get - bet; const d = get - bet; if (d) { stat(s, d > 0 ? 'in' : 'out', 'casino', Math.abs(d)); log(s, n, d, 'casino'); } s.mood = clamp(s.mood + (d > 0 ? 1.5 : d < 0 ? -.8 : 0), 0, 100); return d; }
  function roulette(s, bet, on) { if (!(bet > 0) || bet > s.cash) return null; const n = Math.floor(R() * 37), red = RED.includes(n), win = n && (on === 'red' ? red : on === 'black' ? !red : on === 'even' ? n % 2 === 0 : on === 'odd' ? n % 2 === 1 : false), zero = on === 'zero' && n === 0; return { n, c: n ? (red ? 'red' : 'black') : 'zero', d: settle(s, bet, win ? bet * 2 : zero ? bet * 36 : 0, 'Рулетка') }; }
  const SYM = ['lemon', 'cherry', 'bell', 'star', 'seven'], PAYS = [4, 8, 16, 40, 120], ODDS = [.34, .27, .2, .13, .06];
  function slots(s, bet) { if (!(bet > 0) || bet > s.cash) return null; const one = () => { let x = R(); for (let i = 0; i < 5; i++) if ((x -= ODDS[i]) < 0) return i; return 0; }, r = [one(), one(), one()], k = r[0] === r[1] && r[1] === r[2] ? PAYS[r[0]] : r[0] === r[1] || r[1] === r[2] ? 1 : 0; return { r, d: settle(s, bet, bet * k, 'Игровой автомат') }; }
  const card = () => Math.floor(R() * 52), pts = h => { let t = 0, a = 0; for (const c of h) { const v = c % 13; t += v === 0 ? 11 : v > 8 ? 10 : v + 1; if (v === 0) a++; } while (t > 21 && a--) t -= 10; return t; };
  function bjStart(s, bet) { if ((s.bj && !s.bj.end) || !(bet > 0) || bet > s.cash) return false; s.cash -= bet; s.bj = { bet, me: [card(), card()], di: [card(), card()], end: null }; if (pts(s.bj.me) === 21) bjStand(s); return true; }
  function bjHit(s) { const g = s.bj; if (!g || g.end) return; g.me.push(card()); const p = pts(g.me); if (p > 21) bjEnd(s, 0); else if (p === 21) bjStand(s); }
  function bjStand(s) { const g = s.bj; if (!g || g.end) return; const m = pts(g.me), nat = m === 21 && g.me.length === 2; if (!nat) while (pts(g.di) < 17) g.di.push(card()); const d = pts(g.di); bjEnd(s, nat && !(d === 21 && g.di.length === 2) ? 2.5 : d > 21 || m > d ? 2 : m === d ? 1 : 0); }
  function bjEnd(s, k) { const g = s.bj; s.cash += g.bet; g.end = { d: settle(s, g.bet, g.bet * k, 'Блэкджек') }; }

  // ---------- подключение ----------
  Object.assign(E.ext, {
    fill, boost,
    flows(s, biz) {
      const o = []; for (const id in s.clubs) { const f = clubFlow(s, id); o.push(['club' + id, 'Клуб «' + club(id).n + '»', 'sport', f.in - f.out]); }
      let w = 0; for (const t of L.TEAM) if (s.team[t.id]) w += wage(s, t, Math.max(0, biz)); if (w) o.push(['team', 'Зарплаты советников', 'team', -w]);
      const k = s.kids.reduce((a, x) => a + (x.age < 18 ? L.SCHOOL[x.school][1] : 0), 0); if (k && s.cash > 0) o.push(['kids', 'Дети: школа и жизнь', 'family', -k]);
      const r = s.art.own.reduce((a, w) => a + (w.rent ? artValue(s, w) * .0004 : 0), 0); if (r) o.push(['artrent', 'Музеи за картины', 'art', r]);
      if (s.fund) { const t = fundTotal(s.fund) * (1 - s.fund.own) * .00006; if (t) o.push(['fundfee', 'Плата за управление фондом', 'fund', t]); }
      return o;
    },
    worth: s => s.art ? { art: s.art.own.reduce((a, w) => a + (knows(s, w) && w.fake ? artValue(s, w) : artLooks(s, w)) * .88, 0), club: Object.keys(s.clubs).reduce((a, id) => a + clubValue(s, id), 0), fund: fundMine(s) } : {},
    tick(s, dt, offline, out) {
      const q = Math.sqrt(dt);
      for (const a of L.ARTISTS) { const m = s.art.mk[a.id]; m.f *= 1 + .0004 * Math.max(0, 1 - Math.log(m.f) / Math.log(6)) * dt; m.x += -m.x * .004 * dt + a.vol * q * gauss() - a.vol ** 2 / 2 * dt; if (every(s, dt, 4)) { m.h.push(sig(idx(s, a.id))); if (m.h.length > 91) m.h.shift(); } }
      if (every(s, dt, 5)) { s.art.lots = s.art.lots.filter(w => w.till > s.day || s.art.bid?.id === w.id); while (s.art.lots.length < 5) s.art.lots.push(newLot(s)); if (!offline) teamWork(s); }
      for (const id in s.clubs) if (s.day >= s.clubs[id].next) { const r = play(s, id); if (r.cup && !offline) out.push({ k: 'cup', n: r.home, place: r.cup.place, v: r.cup.prize }); }
      fundTick(s, out);
      if (offline) return; // пока игрока нет, семья и настроение ждут: иначе за ночь дети состарятся
      s.mood += (moodBase(s) - s.mood) * .006 * dt;
      if (s.love) { s.love.rel -= .11 * dt; if (s.love.rel <= 0) { const n = s.love.n, m = s.love.married; split(s); out.push({ k: 'left', n, m }); } }
      for (const k of s.kids) { const a = k.age; k.age += dt / YEAR; if (a < 18 && k.age >= 18) out.push({ k: 'heir', n: k.n }); }
    },
    metric: { outs: s => s.stats.outs, home: s => home(s) ? 1 : 0, love: s => s.love ? 1 : 0, married: s => s.love?.married ? 1 : 0, art: s => s.art.own.length, team: s => Object.keys(s.team).length, clubs: s => Object.keys(s.clubs).length, games: s => s.stats.games, kids: s => s.kids.length, fund: s => s.fund ? 1 : 0, cups: s => s.stats.cups, heirs: s => heirs(s).length },
  });
  return { YEAR, MATCH, SEASON, TICKETS, BOARD, FUND_NEED, FUND_FEE, SHOTS, SYM, PAYS, find, boost, home, moodBase, fun, meet, date, wed, split, splitCost, kidOk, kid, idx, artValue, artLooks, knows, checkCost, check, bidStart, bidNext, bid, bidStop, artSell,
    club, clubValue, clubFlow, strCost, stadCost, clubBuy, clubUp, clubSell, winChance, EARLY, play, attend, watch, board, boardCost, boardWait, fundTotal, fundMine, lpRate, fundOpen, fundAdd, fundBuy, fundClose, wage, hire, roulette, slots, pts, bjStart, bjHit, bjStand };
})();
if (typeof module !== 'undefined') module.exports = Life;
