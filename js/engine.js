// Логика игры без интерфейса. Работает и в браузере, и в node (см. test/).
// Единица времени: игровой день = DAY секунд. Один tick(s, dt) двигает мир на dt дней.
const D = typeof module !== 'undefined' ? require('./data.js') : DATA, C = typeof module !== 'undefined' ? require('./data-cases.js') : CASES;
const Engine = (() => {
  const DAY = 10, OFFLINE_H = 12, SLOW = 8, // пока игра закрыта, время в городе идёт в 8 раз медленнее
    MONTH = 30;
  const R = Math.random, rnd = (a, b) => a + R() * (b - a), pick = a => a[Math.floor(R() * a.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const gauss = () => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(2 * Math.PI * R());
  const by = Object.fromEntries([...D.BIZ, ...D.STOCKS, ...D.COINS, ...D.DIST].map(x => [x.id, x]));
  const sig = v => +v.toPrecision(5);

  // Сюда подключается life.js: искусство, спорт, фонд, семья и всё остальное
  const craft = { factor: () => 1, extra: () => 0, tick() {} }; // управление бизнесами, см. craft.js
  const ext = { boost: () => 1, flows: () => [], worth: () => ({}), fill() {}, tick() {}, metric: {} };

  // ---------- новая игра и загрузка ----------
  const asset = p => ({ f: 1, x: 0, q: 0, cost: 0, h: [p], y: [p] });
  function newGame() {
    const s = { v: 1, eco: 2, created: Date.now(), saved: Date.now(), day: 0, cash: D.START_CASH, dep: 0, loan: 0, job: 0,
      phase: 'calm', phaseEnd: 45, macro: .97, st: {}, cr: {}, biz: {}, dist: {}, props: [], offers: [], pid: 1,
      rigs: 0, items: [], fame: 0, goals: [], tx: [], acc: {}, mon: [], flip: null, flipAt: 0, hold: null,
      stats: { taps: 0, flips: 0, flipProfit: 0, earned: 0, divs: 0 }, nw: [D.START_CASH], peak: D.START_CASH };
    fill(s); refreshOffers(s, true); return s;
  }
  // Досоздаёт всё, чего нет в старом сохранении: так новые версии игры не ломают прогресс
  function fill(s) {
    for (const k of ['news', 'newsAt', 'ev', 'evAt', 'mods', 'lastDiv']) delete s[k]; // были в первых версиях
    s.credit ??= 30; s.payAt ??= s.day + MONTH; s.caseAt ??= s.day + 12;
    s.tx ||= []; s.acc ||= {}; if (!s.mon?.length) s.mon = [month(s)];
    for (const c of D.STOCKS) s.st[c.id] ||= { ...asset(c.p), pol: 'mid', an: 1 };
    for (const c of D.COINS) s.cr[c.id] ||= asset(c.p);
    for (const d of D.DIST) s.dist[d.id] ||= { f: 1, x: 0, h: [d.m] };
    // в облачном сохранении графиков нет: начинаем их с текущей цены
    for (const c of [...D.STOCKS, ...D.COINS]) { const a = book(s, c.id); a.h ||= [sig(price(s, c.id))]; a.y ||= [sig(price(s, c.id))]; }
    for (const d of D.DIST) s.dist[d.id].h ||= [sig(meter(s, d.id))];
    if (!s.eco) { // цены стали реалистичными: старые бизнесы возвращаем деньгами по полной цене
      let sum = 0; for (const id in s.biz) sum += s.biz[id].inv; s.biz = {}; s.acc = {}; s.eco = 2; if (sum) { s.cash += sum; log(s, 'Возврат за бизнес: новые цены', sum, 'biz'); }
    }
    ext.fill(s); return s;
  }

  // ---------- журнал операций ----------
  // Каждое движение денег попадает в s.tx (выписка) и в s.mon (итоги по 30 дней).
  const month = s => ({ d: s.day, in: {}, out: {}, inv: 0 });
  const stat = (s, side, c, v) => { const m = s.mon[0][side]; m[c] = (m[c] || 0) + v; };
  function log(s, n, v, c) { // одинаковые операции подряд склеиваются в одну строку
    const a = s.tx[0], now = Date.now();
    if (a && a.n === n && a.c === c && a.v * v > 0 && now - a.t < 60000) { a.v += v; a.t = now; a.k = (a.k || 1) + 1; }
    else { s.tx.unshift({ t: now, n, v, c }); if (s.tx.length > 120) s.tx.length = 120; }
  }
  const earn = (s, v, n, c) => { s.cash += v; s.stats.earned += v; stat(s, 'in', c, v); log(s, n, v, c); };
  // Трата: деньги ушли насовсем. Вложение: деньги превратились в имущество
  const spend = (s, v, n, c) => s.cash >= v ? (s.cash -= v, stat(s, 'out', c, v), log(s, n, -v, c), true) : false;
  const invest = (s, v, n, c) => s.cash >= v ? (s.cash -= v, s.mon[0].inv += v, log(s, n, -v, c), true) : false;
  function back(s, v, basis, n, c) { s.cash += v; s.mon[0].inv -= basis; if (v >= basis) stat(s, 'in', 'trade', v - basis); else stat(s, 'out', 'trade', basis - v); log(s, n, v, c); }
  const PASSIVE = { gsale: ['Продажи игр', 'biz'], rent: ['Аренда', 'realty'], mine: ['Майнинг', 'crypto'], stake: ['Проценты по Якорю', 'crypto'], dep: ['Проценты по вкладу', 'dep'], loan: ['Проценты по кредиту', 'loan'] };
  // Доход капает непрерывно, а в выписку приходит раз в 10 дней одной суммой
  function flush(s) { for (const k in s.acc) if (Math.abs(s.acc[k]) >= .01) { const [n, c] = PASSIVE[k] || [by[k].n, 'biz']; log(s, n, s.acc[k], c); } s.acc = {}; }

  // ---------- рынок ----------
  const book = (s, id) => s.st[id] || s.cr[id];
  const price = (s, id) => by[id].p * book(s, id).f * Math.exp(book(s, id).x);
  const supply = id => by[id].cap / by[id].p;
  const share = (s, id) => book(s, id).q / supply(id);
  const controls = (s, id) => share(s, id) >= .5;
  const maxShare = (s, id) => s.st[id] ? 1 : .2;
  const IMPACT = .5, FEE = .003;
  const fee = s => perk(s, 'fin') ? FEE / 2 : FEE;
  // Крупная сделка двигает цену. Интеграл по пути, поэтому дробление заявки ничего не даёт
  const integral = i => Math.abs(i) < 1e-9 ? 1 : (Math.exp(i) - 1) / i;
  function quote(s, id, q) { // q > 0 покупка, q < 0 продажа
    const i = IMPACT * q / supply(id), gross = Math.abs(q) * price(s, id) * integral(i);
    return { gross, fee: gross * fee(s), total: q > 0 ? gross * (1 + fee(s)) : gross * (1 - fee(s)) };
  }
  function affordable(s, id, money) {
    const left = Math.max(0, (maxShare(s, id) - share(s, id)) * supply(id)); let a = 0, b = Math.min(left, money / price(s, id));
    if (quote(s, id, b).total <= money) return b;
    for (let k = 0; k < 50; k++) { const m = (a + b) / 2; quote(s, id, m).total <= money ? a = m : b = m; }
    return a;
  }
  function buyAsset(s, id, money) {
    const b = book(s, id), q = affordable(s, id, Math.min(money, s.cash)); if (!(q > 0)) return null;
    const c = quote(s, id, q).total; c > s.cash ? s.cash = 0 : s.cash -= c; s.mon[0].inv += c; log(s, 'Покупка: ' + by[id].n, -c, s.st[id] ? 'stock' : 'crypto'); b.q += q; b.cost += c; b.x += IMPACT * q / supply(id); return { q, c };
  }
  function sellAsset(s, id, part) {
    const b = book(s, id), q = b.q * part; if (!(q > 0)) return null;
    const c = quote(s, id, -q).total, basis = b.cost * part;
    back(s, c, basis, 'Продажа: ' + by[id].n, s.st[id] ? 'stock' : 'crypto'); b.x -= IMPACT * q / supply(id);
    if (part >= 1) b.q = b.cost = 0; else { b.q -= q; b.cost -= basis; }
    return { q, c, profit: c - basis };
  }

  // ---------- бизнес ----------
  // Партнёр помогает по своей профессии, если отношения тёплые
  const perk = (s, k) => s.love?.perk === k && s.love.rel >= 50;
  const linkOn = (s, l) => !!(s.biz[l.a] && s.biz[l.b]);
  // Слияние: пара бизнесов становится одной компанией, и помощь друг другу удваивается
  const merged = (s, l) => linkOn(s, l) && !!s.mrg?.includes(l.a + l.b), mergeCost = (s, l) => 14 * (caseUnit(s, l.a) + caseUnit(s, l.b));
  function merge(s, l) { if (!linkOn(s, l) || merged(s, l) || !invest(s, mergeCost(s, l), 'Слияние: ' + by[l.a].n + ' и ' + by[l.b].n.toLowerCase(), 'biz')) return false; (s.mrg ||= []).push(l.a + l.b); return true; }
  const shelfFull = (s, sh) => sh.it.every((_, i) => s.items.includes(sh.id + i));
  const status = s => s.fame + D.SHELVES.reduce((a, sh) => a + sh.it.reduce((z, it, i) => z + (s.items.includes(sh.id + i) ? it[2] : 0), 0), 0);
  const statusRow = s => { const v = status(s); return D.STATUS.filter(r => r[0] <= v).pop(); };
  const PRICE = { low: { n: 'Низкие', rev: .94, rate: .7, econ: -.8 }, mid: { n: 'Средние', rev: 1, rate: 0, econ: 0 }, high: { n: 'Высокие', rev: 1.17, rate: -1.1, econ: .8 } };
  const step = n => n >= 100 ? 2 : n >= 50 ? 1.6 : n >= 25 ? 1.35 : n >= 10 ? 1.15 : 1;
  const nextStep = n => [10, 25, 50, 100].find(k => k > n);
  // Масштаб: город, страна, весь мир. Точка становится в 30 раз дороже и приносит в 9 раз больше
  const LEVELS = ['Город', 'Страна', 'Весь мир'], LVN = 25, LV0 = 5, cs = b => 30 ** (b?.lv || 0), LVP = 9, ps = b => LVP ** (b?.lv || 0);
  const levelCost = (s, id) => { const c = by[id].cost * cs(s.biz[id]) * 30; let v = c; for (let i = 0; i < LV0 - 1; i++) v += c * .7 * 1.1 ** i; return v; };
  const canLevel = (s, id) => (s.biz[id].lv || 0) < 2 && s.biz[id].n >= LVN;
  function levelUp(s, id) { const c = levelCost(s, id), b = s.biz[id]; if (!canLevel(s, id) || !invest(s, c, ['Выход в другие города: ', 'Выход в другие страны: '][b.lv || 0] + by[id].n, 'biz')) return false; b.lv = (b.lv || 0) + 1; b.n = LV0; b.inv += c; b.ramp = .4; if (id === 'taxi' && b.w) b.w = null; return true; }
  function targetRate(b) { return clamp(2.4 + b.team * .5 + PRICE[b.price].rate + (b.ups.includes(2) ? D.UPS[2].rate : 0), 1, 5); }
  // full: сколько приносит, когда клиенты набраны и ничего не горит
  function bizFlow(s, id, full) {
    const c = by[id], b = s.biz[id], base = c.p * ps(b) / .45 * b.n * step(b.n);
    let rev = 1, cut = 0;
    b.ups.forEach(i => { rev += D.UPS[i].rev || 0; cut += D.UPS[i].cut || 0; });
    for (const l of D.LINKS) if ((l.a === id || l.b === id) && linkOn(s, l)) { const k = merged(s, l) ? 2 : 1; rev *= 1 + (l.rev || 0) * k; cut += (l.cut || 0) * k; }
    rev *= 1 + .04 * D.SHELVES.filter(sh => shelfFull(s, sh)).length;
    const econ = 1 + (s.macro - 1) * c.beta;
    rev *= ext.boost(s); const rating = .4 + .2 * b.rating, ad = b.ad > s.day ? 1.3 : 1;
    const revenue = base * rev * econ * rating * ad * PRICE[b.price].rev * (1 + (s.macro - 1) * PRICE[b.price].econ); // в спад выигрывают низкие цены, на подъёме высокие
    let cost = base * .55 * (1 + .1 * (b.team - 1)) * (1 - cut); if (b.dir) cost += Math.max(0, revenue - cost) * DIR;
    if (!full) cost += craft.extra(s, id);
    const now = full ? revenue : revenue * craft.factor(s, id) * (b.ramp ?? 1) * (b.cs ? .75 : 1) * (b.md && b.md.till > s.day ? b.md.x : 1);
    if (s.x2 > s.day && now > cost) { const k = 2 - cost / now; return { revenue: now * k, cost, profit: now * k - cost, econ }; } // удвоение прибыли за рекламу
    return { revenue: now, cost, profit: now - cost, econ };
  }
  // ---------- касса ----------
  // Прибыль копится в кассе бизнеса, пока хозяин её не заберёт. Полная касса: бизнес стоит. Поэтому без игрока капитал не растёт бесконечно
  const TILL = 45, TILLD = 135, tillCap = (s, id) => id === 'rent' ? s.props.reduce((a, p) => a + propRent(s, p), 0) * TILL : caseUnit(s, id) * (s.biz[id].dir ? TILLD : TILL);
  const tillOf = (s, id) => (id === 'rent' ? s.rt : s.biz[id].till) || 0, tills = s => (s.rt || 0) + Object.values(s.biz).reduce((a, b) => a + (b.till || 0), 0), tillFull = (s, id) => tillOf(s, id) >= tillCap(s, id) * .999;
  const power = s => Object.keys(s.biz).reduce((a, id) => a + Math.max(0, bizFlow(s, id, true).profit), 0);
  function collect(s, id) { const v = tillOf(s, id); if (!(v > 0)) return 0; if (id === 'rent') s.rt = 0; else s.biz[id].till = 0; s.cash += v; s.stats.earned += v; s.stats.collects = (s.stats.collects || 0) + 1; log(s, id === 'rent' ? 'Аренда' : 'Выручка: ' + by[id].n, v, id === 'rent' ? 'realty' : 'biz'); return v; }
  // Крупный клиент: ждёт полминуты, потом уходит
  const VIPS = ['Праздник на двести гостей', 'Оптовый заказ', 'Срочный заказ', 'Гости из столицы', 'Заказ от мэрии'];
  function stepVip(s, out) {
    if (s.vip && s.day >= s.vip.till) s.vip = null; if (s.vip || s.day < (s.vipAt ??= s.day + 8)) return; const L = Object.keys(s.biz); if (!L.length) return;
    const id = pick(L.sort((a, b) => caseUnit(s, b) - caseUnit(s, a)).slice(0, 4)); s.vip = { id, n: pick(VIPS), v: sig(caseUnit(s, id) * rnd(5, 12)), till: s.day + 3 }; s.vipAt = s.day + rnd(14, 30); out.push({ k: 'vip', id, n: s.vip.n });
  }
  function takeVip(s) { const x = s.vip; if (!x) return 0; s.vip = null; s.stats.vips = (s.stats.vips || 0) + 1; earn(s, x.v, x.n + ': ' + by[x.id].n, 'biz'); return x.v; }

  // ---------- дела и директора ----------
  const DIR = .12, RAMP = 30, START = .3, FRESH = .5; // новая точка набирает клиентов 30 дней, а расходы платит сразу
  const caseOf = (s, id) => { const c = s.biz[id]?.cs; return c && (c.i < 0 ? C.any[-c.i - 1] : C[id][c.i]); };
  const caseUnit = (s, id) => Math.max(by[id].p * ps(s.biz[id]) * .5, bizFlow(s, id, true).profit); // один день обычной прибыли
  const caseCost = (s, id, k) => (caseOf(s, id).o[k][1].c || 0) * caseUnit(s, id);
  function newCase(s, out) {
    const free = Object.keys(s.biz).filter(id => !s.biz[id].cs && !s.biz[id].dir), open = Object.keys(s.biz).filter(id => s.biz[id].cs).length;
    s.caseAt = s.day + rnd(13, 24); if (!free.length || open >= 3) return;
    const id = pick(free.sort((a, b) => caseUnit(s, b) - caseUnit(s, a)).slice(0, 5)), pool = [...C[id].map((_, i) => i), ...C.any.map((_, i) => -i - 1)].filter(i => !(s.cases ||= []).includes(id + i)), i = pool.length ? pick(pool) : 0;
    s.biz[id].cs = { i }; s.cases.unshift(id + i); s.cases.length = Math.min(s.cases.length, 24); out.push({ k: 'case', id, n: by[id].n, t: caseOf(s, id).t });
  }
  // Возвращает, чем всё кончилось: { luck, c, g, r, m }
  function solve(s, id, k) {
    const b = s.biz[id], e = caseOf(s, id)?.o[k]?.[1], u = e && caseUnit(s, id); if (!e || (e.c || 0) * u > s.cash) return null;
    const luck = e.p ? R() < e.p : null, x = { ...e, ...(e.p ? (luck ? e.ok : e.no) : {}) }, name = by[id].n;
    let c = (x.c || 0) * u; if (c > s.cash) { s.loan += c - s.cash; log(s, 'Взяли кредит', c - s.cash, 'loan'); s.cash = c; }
    if (c) spend(s, c, 'Решение проблемы: ' + name, 'biz'); if (x.g) earn(s, x.g * u, 'Удачное дело: ' + name, 'biz');
    if (x.r) b.rating = clamp(b.rating + x.r, 1, 5); if (x.m) b.md = { x: x.m[0], till: s.day + x.m[1] };
    delete b.cs; s.stats.solved = (s.stats.solved || 0) + 1; return { luck, c, g: (x.g || 0) * u, r: x.r || 0, m: x.m };
  }
  function setDir(s, id) { const b = s.biz[id]; b.dir = !b.dir; if (b.dir) delete b.cs; return b.dir; }
  const help = (s, id) => { const b = s.biz[id]; if ((b.ramp ?? 1) >= 1) return false; b.ramp = Math.min(1, b.ramp + .02 / Math.sqrt(b.n)); return true; }; // хозяин сам встал за прилавок

  const openCost = id => by[id].cost;
  const growCost = (s, id, k = 1) => { let sum = 0; for (let i = 0; i < k; i++) sum += by[id].cost * cs(s.biz[id]) * .7 * 1.1 ** (s.biz[id].n - 1 + i); return sum; };
  const growMax = (s, id) => { let k = 0, m = s.cash; while (k < 500) { const c = by[id].cost * cs(s.biz[id]) * .7 * 1.1 ** (s.biz[id].n - 1 + k); if (c > m) break; m -= c; k++; } return k; };
  const teamCost = (s, id) => by[id].cost * cs(s.biz[id]) * .5 * s.biz[id].team * Math.sqrt(s.biz[id].n);
  const upCost = (id, i, b) => by[id].cost * cs(b) * D.UPS[i].k;
  const adCost = (s, id) => Math.max(by[id].p * ps(s.biz[id]) * 2, bizFlow(s, id).revenue * 3) * (perk(s, 'pr') ? .7 : 1);
  const bizValue = (s, id) => s.biz[id].inv * .7;
  function openBiz(s, id) { if (s.biz[id] || !invest(s, openCost(id), 'Открытие: ' + by[id].n, 'biz')) return false; s.biz[id] = { n: 1, team: 1, price: 'mid', rating: 3, ups: [], ad: 0, inv: openCost(id), ramp: START }; return true; }
  function growBiz(s, id, k) { const c = growCost(s, id, k); if (k < 1 || !invest(s, c, 'Расширение: ' + by[id].n, 'biz')) return false; const b = s.biz[id]; b.ramp = ((b.ramp ?? 1) * b.n + FRESH * k) / (b.n + k); b.n += k; b.inv += c; return true; }
  function teamBiz(s, id) { const b = s.biz[id], c = teamCost(s, id); if (b.team >= 5 || !invest(s, c, 'Команда: ' + by[id].n, 'biz')) return false; b.team++; b.inv += c; return true; }
  function upBiz(s, id, i) { const b = s.biz[id], c = upCost(id, i, b); if (b.ups.includes(i) || !invest(s, c, by[id].ups[i], 'biz')) return false; b.ups.push(i); b.inv += c; return true; }
  function adBiz(s, id) { const b = s.biz[id]; if (b.ad > s.day || !spend(s, adCost(s, id), 'Реклама: ' + by[id].n, 'ads')) return false; b.ad = s.day + 20; return true; }
  function sellBiz(s, id) { collect(s, id); const v = bizValue(s, id); flush(s); back(s, v, s.biz[id].inv, 'Продажа: ' + by[id].n, 'biz'); delete s.biz[id]; s.mrg = (s.mrg || []).filter(k => !D.LINKS.some(l => l.a + l.b === k && (l.a === id || l.b === id))); return v; }

  // ---------- недвижимость ----------
  const REPAIR = 20, SALE = .95; // ремонт идёт 20 дней, продавец отдаёт 5% посредникам
  const meter = (s, d) => by[d].m * s.dist[d].f * Math.exp(s.dist[d].x);
  const propValue = (s, p) => p.m * meter(s, p.d) * (.55 + .45 * p.c);
  const distCount = (s, d) => s.props.filter(p => p.d === d).length;
  function propRent(s, p) {
    if (p.mode === 'off' || p.mode === 'home' || p.fix) return 0;
    const d = by[p.d], v = propValue(s, p), club = distCount(s, p.d) >= 3 ? 1.12 : 1;
    const r = p.mode === 'day' ? .0008 * (d.tour || 1) * (1 + (s.macro - 1) * 2) : .00055;
    return v * r * d.rent * club * (p.man ? .88 : 1);
  }
  const fixCost = (s, p) => p.m * meter(s, p.d) * (1 - p.c) * .36 * (s.biz.build ? .65 : 1) * (perk(s, 'arch') ? .85 : 1);
  function makeOffer(s) {
    const lim = Math.max(0, netWorth(s)) + 9000, want = lim * Math.exp(rnd(Math.log(.06), Math.log(1.1)));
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
    const o = s.offers.find(o => o.id === id); if (!o || !invest(s, o.ask, 'Покупка: ' + o.k.toLowerCase(), 'realty')) return false;
    s.offers = s.offers.filter(x => x !== o);
    s.props.push({ id: o.id, d: o.d, k: o.k, m: o.m, c: o.c, a: o.a, paid: o.ask, mode: 'long', man: false }); return true;
  }
  function fixProp(s, id) { const p = s.props.find(p => p.id === id), c = fixCost(s, p); if (p.fix || p.c > .995 || !invest(s, c, 'Ремонт: ' + p.k.toLowerCase(), 'realty')) return false; p.fix = s.day + REPAIR; p.paid += c; return true; }
  function sellProp(s, id) { const p = s.props.find(p => p.id === id); if (p.fix) return null; const v = propValue(s, p) * SALE; back(s, v, p.paid, 'Продажа: ' + p.k.toLowerCase(), 'realty'); s.props = s.props.filter(x => x !== p); return { v, profit: v - p.paid }; }

  // ---------- деньги ----------
  const keyRate = s => D.PHASES[s.phase].rate;
  // Кредитная история растёт с каждым платежом вовремя: ставка ниже, лимит выше
  const loanRate = s => keyRate(s) * 5 * (1.3 - .006 * (s.credit ?? 30)) * (s.biz.bank ? .6 : 1) * (perk(s, 'law') ? .85 : 1) * (s.team?.law ? .75 : 1);   // за 30 дней
  const depRate = s => keyRate(s) * .3;
  const rigCost = s => D.RIG.cost * 1.04 ** s.rigs;
  const rigFlow = s => s.rigs * (D.RIG.btc * price(s, 'BTC') - D.RIG.power);
  function flows(s, dt) { // с dt ещё и записывает прошедшее в итоги месяца
    let biz = 0, rent = 0, held = 0; const add = (k, v) => { if (dt && v) s.acc[k] = (s.acc[k] || 0) + v * dt; }, st = (side, c, v) => { if (dt && v) stat(s, side, c, v * dt); };
    for (const id in s.biz) { const f = bizFlow(s, id); 
      if (f.profit <= 0) { biz += f.profit; add(id, f.profit); st('in', 'biz', f.revenue); st('out', 'biz', f.cost); continue; }
      const room = tillCap(s, id) - tillOf(s, id); if (room <= tillCap(s, id) * .001) continue; // касса полна
      biz += f.profit; held += f.profit; if (dt) { const k = Math.min(1, room / (f.profit * dt)); s.biz[id].till = tillOf(s, id) + f.profit * dt * k; st('in', 'biz', f.revenue * k); st('out', 'biz', f.cost * k); } }
    for (const p of s.props) rent += propRent(s, p);
    { const cap = rent * TILL, room = cap - (s.rt || 0); if (rent && room <= cap * .001) rent = 0; else if (dt && rent) { const g = Math.min(room, rent * dt); s.rt = (s.rt || 0) + g; st('in', 'realty', g / dt); } held += rent; }
    const mine = rigFlow(s), stake = s.cr.STB.q * price(s, 'STB') * by.STB.stake / MONTH, dep = s.dep * depRate(s) / MONTH, loan = -s.loan * loanRate(s) / MONTH;
    if (dt) { add('mine', mine); add('stake', stake); add('dep', dep); add('loan', loan); st('in', 'crypto', s.rigs * D.RIG.btc * price(s, 'BTC') + stake); st('out', 'crypto', s.rigs * D.RIG.power); st('in', 'dep', dep); st('out', 'loan', -loan); }
    let more = 0; const extra = {}; // [ключ, название, категория, сумма в день]
    for (const [k, n, c, v] of ext.flows(s, biz)) { more += v; extra[k] = v; PASSIVE[k] = [n, c]; add(k, v); st(v > 0 ? 'in' : 'out', c, Math.abs(v)); }
    return { biz, rent, mine, stake, dep, loan, extra, held, total: biz + rent + mine + stake + dep + loan + more };
  }
  function parts(s) {
    const sum = (o, l) => l.reduce((a, c) => a + o[c.id].q * price(s, c.id), 0);
    return { cash: s.cash + s.dep, biz: Object.keys(s.biz).reduce((a, id) => a + bizValue(s, id), 0), stocks: sum(s.st, D.STOCKS),
      crypto: sum(s.cr, D.COINS) + s.rigs * D.RIG.cost * .5, realty: s.props.reduce((a, p) => a + propValue(s, p), 0),
      style: s.items.reduce((a, k) => a + itemOf(k)[1] * .8, 0), loan: s.loan, ...ext.worth(s) };
  }
  function netWorth(s) { const p = parts(s); return p.cash + p.biz + p.stocks + p.crypto + p.realty + p.style + (p.art || 0) + (p.club || 0) + (p.fund || 0) - p.loan + tills(s) + (s.hold ? s.hold.paid : 0); }
  const itemOf = k => { const sh = D.SHELVES.find(x => k.startsWith(x.id)); return sh.it[+k.slice(sh.id.length)]; };
  const loanLimit = s => Math.max(500, (netWorth(s) + s.loan) * Math.min(.6, .12 + .0038 * (s.credit ?? 30) + status(s) * .001));
  const loanPay = s => Math.min(s.loan, Math.max(s.loan * .1, 20)); // платёж раз в 30 дней
  function payDay(s, offline, out) {
    s.payAt = s.day + MONTH; if (s.loan < 1) return; const v = loanPay(s), big = Math.min(1, s.loan / Math.max(1, netWorth(s) * .08));
    if (s.cash >= v) { repay(s, v); s.credit = clamp(s.credit + 4 * big, 0, 100); }
    else if (offline) repay(s, s.cash); // пока игрока нет, банк не наказывает
    else { const f = v * .1; s.loan += f; stat(s, 'out', 'loan', f); s.credit = clamp(s.credit - 15, 0, 100); out.push({ k: 'late', v: f }); }
  }
  function borrow(s, v) { if (s.loan < 1) s.payAt = s.day + MONTH; v = Math.min(v, loanLimit(s) - s.loan); if (!(v > 0)) return false; s.loan += v; s.cash += v; log(s, 'Взяли кредит', v, 'loan'); return true; }
  function repay(s, v) { v = Math.min(v, s.loan, s.cash); if (!(v > 0)) return false; s.loan -= v; s.cash -= v; log(s, 'Погашение кредита', -v, 'loan'); if (s.loan < .01) s.loan = 0; return true; }
  // Банкротство: всё имущество уходит банку, долг списан. Семья и пройденные цели остаются
  const broke = s => s.loan > 1000 && netWorth(s) < 0;
  function bankrupt(s) {
    if (!broke(s)) return false; const n = newGame(); for (const k of ['cash', 'dep', 'loan', 'biz', 'props', 'st', 'cr', 'rigs', 'items', 'hold', 'acc']) s[k] = n[k];
    for (const k of s.kids) k.school = 0; s.mrg = []; s.rt = 0; s.vip = null; s.clubs = {}; s.team = {}; s.fund = null; s.art.own = []; s.art.bid = null; s.credit = 0; s.stats.broke = (s.stats.broke || 0) + 1; log(s, 'Банкротство: долг списан', n.cash, 'loan'); return true;
  }
  function deposit(s, v) { v = clamp(v, -s.dep, s.cash); if (!v) return false; s.dep += v; s.cash -= v; log(s, v > 0 ? 'Перевод на вклад' : 'Снятие со вклада', -v, 'dep'); return true; }
  function buyRig(s, k = 1) { let n = 0; while (n < k && invest(s, rigCost(s), 'Майнинг-машины', 'crypto')) { s.rigs++; n++; } return n > 0; }
  function sellRigs(s) { const v = s.rigs * D.RIG.cost * .5; if (!v) return 0; back(s, v, v, 'Продажа майнинг-машин', 'crypto'); s.rigs = 0; return v; }
  const TAP = .01; // одно нажатие приносит сотую долю дневной прибыли всех бизнесов
  function buyItem(s, k) { if (s.items.includes(k) || !spend(s, itemOf(k)[1], itemOf(k)[0], 'shop')) return false; s.items.push(k); return true; }
  function sellItem(s, k) { if (!s.items.includes(k)) return false; s.items = s.items.filter(x => x !== k); earn(s, itemOf(k)[1] * .8, 'Продажа: ' + itemOf(k)[0], 'shop'); return true; }
  const tapPay = s => D.JOBS[s.job].pay + power(s) * TAP, LUCK = .03;
  function work(s) { const big = R() < LUCK && s.stats.taps > 15, v = tapPay(s) * (big ? 10 : 1); s.lucky = big; s.stats.taps++; earn(s, v, 'Зарплата', 'work'); return v; }
  function promote(s) { const j = D.JOBS[s.job + 1]; if (!j || !spend(s, j.cost, 'Обучение: ' + j.n.toLowerCase(), 'edu')) return false; s.job++; return true; }

  // ---------- перекуп ----------
  function newFlip(s) {
    const cap = Math.max(350, Math.min(netWorth(s) * .3, 30000 + netWorth(s) * .012)), row = D.FLIPS.filter(f => f.lo <= cap && f.lo <= Math.max(s.cash, 80)).pop() || D.FLIPS[0];
    const hi = Math.min(row.hi, Math.max(row.lo * 1.6, cap)), real = rnd(row.lo, hi), spread = rnd(.12, .3);
    // Точная цена скрыта: игрок видит только, за сколько уходили похожие
    const mid = real * rnd(1 - spread * .7, 1 + spread * .7);
    s.flip = { n: pick(row.it), ask: sig(real * rnd(.78, 1.12)), lo: sig(mid * (1 - spread)), hi: sig(mid * (1 + spread)), real, tries: 0 };
  }
  const haggleChance = s => clamp(.6 + status(s) * .001 - (s.flip ? s.flip.tries * .15 : 0), .1, .85);
  function haggle(s) { const f = s.flip; if (!f) return null; if (R() < haggleChance(s)) { f.ask = sig(f.ask * rnd(.86, .94)); f.tries++; return true; } dropFlip(s); return false; }
  function dropFlip(s) { s.flip = null; s.flipAt = s.day + .8; }
  function takeFlip(s) { const f = s.flip; if (!f || s.hold || !invest(s, f.ask, f.n, 'flip')) return false; s.hold = { n: f.n, paid: f.ask, real: f.real, at: s.day + 1.5 }; dropFlip(s); return true; }

  // ---------- время ----------
  function stepPhase(s, dt) {
    const p = D.PHASES[s.phase]; s.macro += (p.m - s.macro) * .05 * dt;
    if (s.day >= s.phaseEnd) { s.phase = p.next; const n = D.PHASES[s.phase]; s.phaseEnd = s.day + rnd(...n.len); }
  }
  function stepMarket(s, dt) {
    const q = Math.sqrt(dt), slow = (f, cap) => Math.max(0, 1 - Math.log(f) / Math.log(cap));
    for (const c of D.STOCKS) {
      const a = s.st[c.id], g = a.pol === 'grow' && controls(s, c.id), stop = a.pol === 'pay' && controls(s, c.id);
      if (!stop) a.f *= 1 + (g ? .0005 : .00015) * slow(a.f, g ? 25 : 5) * dt;
      const goal = (s.macro - 1) * c.beta;
      a.x += (goal - a.x) * .025 * dt + c.vol * q * gauss();
    }
    for (const c of D.COINS) {
      const a = s.cr[c.id]; a.f *= 1 + c.up * slow(a.f, 8) * dt;
      a.x += -a.x * (c.stake ? .3 : .004) * dt + c.vol * q * gauss() - c.vol ** 2 / 2 * dt; // почти случайное блуждание: дно не обязано отскочить
      if (c.meme && R() < .003 * dt) a.x -= 2;
    }
    for (const d of D.DIST) { const a = s.dist[d.id]; a.f *= 1 + .0002 * slow(a.f, 4) * dt; a.x += ((s.macro - 1) * .7 - a.x) * .015 * dt + d.vol * q * gauss(); }
  }
  function dividends(s) {
    let sum = 0;
    for (const c of D.STOCKS) { const a = s.st[c.id], own = controls(s, c.id), k = own ? { grow: 0, mid: 1, pay: 2 }[a.pol] : 1, v = a.q * c.p * a.f * c.div * k; if (v > 0) { sum += v; earn(s, v, 'Дивиденды: ' + c.n, 'stock'); } a.an = sig(a.f * rnd(.92, 1.08)); }
    s.stats.divs += sum;
    return sum;
  }
  const every = (s, dt, k) => Math.floor((s.day + 1e-9) / k) > Math.floor((s.day - dt + 1e-9) / k);
  // Возвращает список того, что стоит показать всплывающим сообщением
  function tick(s, dt, offline) {
    const out = []; s.day += dt;
    stepPhase(s, dt); stepMarket(s, dt);
    for (const id in s.biz) { const b = s.biz[id]; b.rating = clamp(b.rating + (targetRate(b) - b.rating) * .06 * dt, 1, 5); if (b.ramp < 1) b.ramp = Math.min(1, b.ramp + dt * (1 - START) / RAMP); if (b.md && b.md.till <= s.day) delete b.md; }
    if (!offline && s.day >= s.caseAt) newCase(s, out); if (!offline) stepVip(s, out);
    if (s.day >= s.payAt) payDay(s, offline, out);
    for (const p of s.props) if (p.fix && s.day >= p.fix) { p.c = 1; delete p.fix; out.push({ k: 'fix', n: p.k }); }
    for (const p of s.props) if (!p.man && !p.fix && p.mode !== 'off') p.c = Math.max(.3, p.c - (p.mode === 'day' ? .0009 : .0003) * dt);
    const f = flows(s, dt), got = f.total - f.held; s.cash += got * dt; if (got > 0) s.stats.earned += got * dt;
    if (s.cash < 0) { s.loan -= s.cash; s.cash = 0; } // не хватило на расходы: банк добавил в кредит
    if (every(s, dt, MONTH)) { s.mon.unshift(month(s)); s.mon.length = Math.min(s.mon.length, 6); }
    if (!offline && every(s, dt, 10)) flush(s);
    if (every(s, dt, MONTH)) { const v = dividends(s); if (v) out.push({ k: 'div', v }); }
    if (every(s, dt, 5)) refreshOffers(s);
    if (every(s, dt, .5)) for (const c of [...D.STOCKS, ...D.COINS]) { const a = book(s, c.id); a.h.push(sig(price(s, c.id))); if (a.h.length > 61) a.h.shift(); }
    if (every(s, dt, 4)) {
      for (const c of [...D.STOCKS, ...D.COINS]) { const a = book(s, c.id); a.y.push(sig(price(s, c.id))); if (a.y.length > 91) a.y.shift(); }
      for (const d of D.DIST) { const a = s.dist[d.id]; a.h.push(sig(meter(s, d.id))); if (a.h.length > 91) a.h.shift(); }
      s.nw.push(sig(netWorth(s))); if (s.nw.length > 120) s.nw = s.nw.filter((_, i) => i % 2 === 1 || i === s.nw.length - 1);
    }
    if (s.hold && s.day >= s.hold.at) {
      const h = s.hold, v = h.real, profit = v - h.paid; s.hold = null; back(s, v, h.paid, 'Продажа: ' + h.n, 'flip'); s.stats.flips++; s.stats.flipProfit += profit;
      out.push({ k: 'flip', n: h.n, v: profit });
    }
    craft.tick(s, dt, offline, out); ext.tick(s, dt, offline, out);
    if (!s.flip && !s.hold && s.day >= s.flipAt) newFlip(s);
    return out;
  }
  // Сколько мира прошло, пока игра была закрыта
  function catchUp(s, now = Date.now()) {
    const sec = clamp((now - s.saved) / 1000, 0, OFFLINE_H * 3600), days = sec / DAY / SLOW; s.saved = now;
    if (days < .1) return null;
    const a = { till: tills(s), cash: s.cash, nw: netWorth(s), loan: s.loan }, st = { ...s.stats }, dt = Math.min(.5, days); let n = Math.floor(days / dt);
    if (sec > 900) for (const id in s.biz) delete s.biz[id].cs; // за долгое отсутствие сотрудники разбираются сами
    while (n--) tick(s, dt, true); flush(s); s.caseAt = Math.max(s.caseAt, s.day + 6);
    s.vip = null; return { sec, days, till: tills(s) - a.till, full: Object.keys(s.biz).filter(id => tillFull(s, id)).length, cash: s.cash - a.cash, nw: netWorth(s) - a.nw, divs: s.stats.divs - st.divs, loan: s.loan - a.loan };
  }

  // ---------- куда вложить ----------
  // До трёх понятных предложений по карману. Если денег ни на что нет, ближайшая покупка с полосой накопления
  function ideas(s) {
    const o = [];
    // Лучшая окупаемость среди заметных покупок. Если выгоднее подкопить на неё, так и говорим
    const inc = power(s) + tapPay(s) * 4, all = D.BIZ.map(c => { const b = s.biz[c.id]; return { k: 'biz', id: c.id, q: b ? growCost(s, c.id) : c.cost, p: b ? bizFlow(s, c.id, true).profit / b.n : c.p, own: !!b }; }).filter(x => x.p > 0 && x.q > s.cash * .02 && x.q <= s.cash + inc * 45);
    const b = all.sort((x, y) => (x.q + Math.max(0, x.q - s.cash) * .15) / x.p - (y.q + Math.max(0, y.q - s.cash) * .15) / y.p)[0];
    if (b) o.push(b.q > s.cash ? { ...b, wait: 1 } : b);
    const a = D.STOCKS.map(c => ({ k: 'stock', id: c.id, gap: s.st[c.id].an * c.p / price(s, c.id) - 1 })).filter(x => share(s, x.id) < 1).sort((x, y) => y.gap - x.gap)[0];
    if (a && a.gap > .06 && s.cash >= 100) o.push(a);
    const h = s.offers.filter(x => x.ask <= s.cash && x.ask > s.cash * .01).map(x => ({ k: 'offer', id: x.id, q: x.ask, gap: 1 - x.ask / propValue(s, x) })).sort((x, y) => y.gap - x.gap)[0];
    if (h && h.gap > 0) o.push(h);
    if (!o.length) { const n = D.BIZ.map(c => ({ k: 'biz', id: c.id, q: s.biz[c.id] ? growCost(s, c.id) : c.cost, p: s.biz[c.id] ? bizFlow(s, c.id, true).profit / s.biz[c.id].n : c.p, own: !!s.biz[c.id], wait: 1 })).sort((x, y) => x.q - y.q)[0]; o.push(n); }
    return o;
  }

  // ---------- цели ----------
  function metric(s, k) {
    if (ext.metric[k]) return ext.metric[k](s);
    if (k.startsWith('biz:')) return s.biz[k.slice(4)]?.n || 0;
    return { taps: () => s.stats.taps, flips: () => s.stats.flips, stocks: () => D.STOCKS.filter(c => s.st[c.id].q > 0).length, bizCount: () => Object.keys(s.biz).length,
      props: () => s.props.length, ups: () => Object.values(s.biz).reduce((a, b) => a + b.ups.length, 0), net: () => netWorth(s), links: () => D.LINKS.filter(l => linkOn(s, l)).length,
      status: () => status(s), craft: () => s.stats.craft || 0, collects: () => s.stats.collects || 0, vips: () => s.stats.vips || 0, level: () => Math.max(0, ...Object.values(s.biz).map(b => b.lv || 0)), merged: () => (s.mrg || []).length, solved: () => s.stats.solved || 0, dirs: () => Object.values(s.biz).filter(b => b.dir).length, control: () => D.STOCKS.filter(c => controls(s, c.id)).length, shelves: () => D.SHELVES.filter(x => shelfFull(s, x)).length }[k]();
  }
  // Сначала готовые, потом по одной из каждой ветки: дело, вложения, жизнь. Так нелюбимая цель не загораживает остальные
  const BRANCH = { st: 1, realty: 1, art: 1, fund: 1, team: 1, fun: 2, fam: 2, sport: 2, shop: 2 };
  function openGoals(s) { const left = D.GOALS.filter(g => !s.goals.includes(g.id)), done = left.filter(g => metric(s, g.k) >= g.v).slice(0, 3), o = [...done]; for (const k of [0, 1, 2]) { const g = left.find(g => !done.includes(g) && (BRANCH[g.go] || 0) === k); if (g && o.length < 3) o.push(g); } return o; }
  function claim(s, id) { const g = D.GOALS.find(g => g.id === id); if (!g || s.goals.includes(id) || metric(s, g.k) < g.v) return 0; s.goals.push(id); earn(s, g.r, 'Награда за цель', 'goal'); return g.r; }

  return { TILL, TILLD, tillCap, tillOf, tillFull, tills, collect, takeVip, power, LVP, LEVELS, LVN, LV0, SLOW, cs, ps, levelCost, canLevel, levelUp, DAY, MONTH, REPAIR, SALE, OFFLINE_H, PRICE, by, newGame, fill, tick, catchUp, price, share, controls, supply, quote, affordable, buyAsset, sellAsset, book, maxShare,
    bizFlow, openCost, growCost, growMax, teamCost, upCost, adCost, bizValue, targetRate, step, nextStep, linkOn, openBiz, growBiz, teamBiz, upBiz, adBiz, sellBiz,
    meter, propValue, propRent, fixCost, distCount, buyProp, fixProp, sellProp, flows, parts, netWorth, loanRate, depRate, loanLimit, borrow, repay, deposit,
    rigCost, rigFlow, buyRig, itemOf, buyItem, sellItem, shelfFull, status, statusRow, tapPay, work, promote, haggleChance, haggle, dropFlip, takeFlip,
    sellRigs, caseOf, caseCost, caseUnit, craft, merged, mergeCost, merge, broke, bankrupt, solve, setDir, help, DIR, loanPay, ideas, metric, ext, perk, kit: { rnd, pick, clamp, gauss, sig, earn, spend, invest, back, log, stat, every }, openGoals, claim };
})();
if (typeof module !== 'undefined') { module.exports = Engine; require('./life.js'); require('./craft.js'); }
