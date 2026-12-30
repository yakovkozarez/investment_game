// Управление каждым бизнесом. У каждого своя механика; общее только одно: хозяин, который следит, зарабатывает заметно больше.
// Суммы считаются в «днях прибыли» u, поэтому баланс не зависит от размера бизнеса. Директор ведёт дело сам и держит средний результат.
const Craft = (() => {
  const E = typeof module !== 'undefined' ? require('./engine.js') : Engine;
  const { rnd, pick, clamp, gauss, earn, spend } = E.kit, R = Math.random, DIRK = 1.03, FLOOR = .88;
  const u = (s, id) => E.caseUnit(s, id), drift = (v, to, back, vol, dt) => v + (to - v) * back * dt + vol * Math.sqrt(dt) * gauss();

  // ---------- город: погода, сезоны, мода, цены. Общие для всех ----------
  const WEATHER = { heat: ['Жара', 'cold'], cold: ['Холод', 'hot'], mild: ['Обычная погода', 'snack'] };
  const FOOD = { snack: ['Снеки', 'mild'], cold: ['Холодные напитки', 'heat'], hot: ['Горячие супы', 'cold'] };
  const SEASONS = ['Зима', 'Весна', 'Лето', 'Осень'], SEASON = 40, season = s => Math.floor(s.day / SEASON) % 4;
  // Спрос на напиток по сезонам: зима, весна, лето, осень
  const DRINKS = [
    { id: 'esp', n: 'Эспрессо', t: 'Крепкий, на бегу', d: [.6, .6, .5, .6] }, { id: 'cap', n: 'Капучино', t: 'С мягкой пенкой', d: [.7, .7, .3, .8] }, { id: 'ice', n: 'Айс-латте', t: 'Со льдом', d: [.05, .5, 1, .2] }, { id: 'cho', n: 'Горячий шоколад', t: 'Согревает', d: [1, .3, .05, .7] },
    { id: 'lem', n: 'Лимонад с мятой', t: 'Освежает', d: [.05, .6, .95, .15] }, { id: 'pum', n: 'Тыквенный латте', t: 'С корицей', d: [.6, .1, .05, 1] }, { id: 'mat', n: 'Матча с сиренью', t: 'Лёгкая и цветочная', d: [.2, 1, .5, .3] }, { id: 'ras', n: 'Раф с мёдом', t: 'Сладкий и густой', d: [.85, .5, .1, .75] },
  ];
  const FASH = { cla: 'Классика', spo: 'Спорт', eve: 'Вечернее' }, BATCH = { s: ['Маленькая', 4], m: ['Средняя', 8], l: ['Большая', 13] };
  const WASH = { exp: ['Экспресс', 'Сполоснуть и уехать'], ful: ['Комплекс', 'Кузов и салон'], det: ['Детейлинг', 'Дорого и до блеска'] };
  const BUILD = [['Частный дом', 9, 12, 1.3], ['Школа', 14, 19, 1.31], ['Офис', 22, 29, 1.32], ['Торговый центр', 38, 48, 1.33]];
  const GENRE = { puz: 'Головоломка', act: 'Боевик', sim: 'Симулятор', hor: 'Ужастик' }, SCOPE = { s: ['Маленькая', 4, 14, 2.1], m: ['Средняя', 9, 28, 2.15], l: ['Огромная', 17, 50, 2.2] };
  const ROUTES = { sea: ['Тёплое море', [.2, .6, 1.15, .5]], ski: ['Горные курорты', [1.15, .4, .15, .4]], cap: ['Столица', [.7, .7, .6, .75]], isl: ['Острова', [.8, .5, .6, .8]], fes: ['Город фестивалей', [.3, 1, .75, .6]] };
  const MISSION = { sat: ['Спутник связи', 3, 6, 8.4], tour: ['Туристы на орбиту', 7, 13, 18.5], moon: ['Посадка на Луну', 14, 26, 39] };
  const DOCS = ['Анна Грач', 'Олег Бинт', 'Мила Шовная', 'Фёдор Пульс', 'Инга Рентген', 'Пётр Градус', 'Лия Капля', 'Борис Нерв', 'Ева Прививка', 'Семён Укол'];
  const newW = not => pick(Object.keys(WEATHER).filter(k => k !== not));

  function env(s) {
    if (s.env) return s.env; const now = newW();
    return s.env = { wt: now, wn: newW(now), wa: s.day + 20, hit: pick(DRINKS).id, ha: s.day + 45, fa: { cla: 1, spo: 1, eve: 1 }, ge: { puz: 1, act: 1, sim: 1, hor: 1 }, mat: 1, fuel: 1, wd: { exp: 0, ful: 0, det: 0 }, rt: { sea: 0, ski: 0, cap: 0, isl: 0, fes: 0 } };
  }
  function envTick(s, dt) {
    const e = env(s); if (s.day >= e.wa) { e.wt = e.wn; e.wn = newW(e.wt); e.wa = s.day + rnd(18, 32); } if (s.day >= e.ha) { e.hit = pick(DRINKS.filter(d => d.id !== e.hit)).id; e.ha = s.day + rnd(40, 60); }
    for (const k in e.fa) e.fa[k] = clamp(drift(e.fa[k], 1, .02, .05, dt), .5, 1.6); for (const k in e.ge) e.ge[k] = clamp(drift(e.ge[k], 1, .015, .045, dt), .5, 1.6);
    e.mat = clamp(drift(e.mat, 1 + (s.macro - 1) * .7, .04, .055, dt), .6, 1.6); e.fuel = clamp(drift(e.fuel, 1, .02, .045, dt), .6, 1.7);
    for (const k in e.wd) e.wd[k] = clamp(drift(e.wd[k], 0, .012, .11, dt), -1.3, 1.3); for (const k in e.rt) e.rt[k] = clamp(drift(e.rt[k], 0, .04, .05, dt), -.3, .3);
  }

  // ---------- состояние ----------
  const INIT = {
    vend: () => ({ st: .6, pr: 'snack' }), taxi: () => ({ c1: 0, c2: 0, wear: 1 }), coffee: () => ({ menu: ['esp', 'cap', 'cho'] }), shop: () => ({ job: null, last: null }), wash: () => ({ x: { exp: 4, ful: 3, det: 3 } }), build: () => ({ mat: 0, jobs: [], of: [], at: 0 }),
    game: () => ({ dev: null, sale: [], last: null }), clinic: () => ({ docs: [], of: [], at: 0 }), bank: () => ({ d: 5, c: 12, a: .5, l: .5 }), air: () => ({ rt: ['cap'], ld: { cap: .6 }, lock: null }), space: () => ({ m: null, last: null }),
  };
  const W = (s, id) => s.biz[id].w ||= INIT[id]();

  // ---------- правила по бизнесам ----------
  const taxiWant = s => [clamp(.35 + (s.macro - 1) * .8, .1, .6), clamp(.15 + (s.macro - 1) * .5, .04, .3)];
  const washWant = s => { const e = env(s), base = { exp: .4 + (e.wt === 'cold' ? .12 : 0), ful: .35, det: Math.max(.08, .25 + (s.macro - 1) * .9) }; let t = 0; const o = {}; for (const k in base) t += o[k] = base[k] * Math.exp(e.wd[k]); for (const k in o) o[k] /= t; return o; };
  const drinkPull = (s, id) => Math.min(1.25, DRINKS.find(d => d.id === id).d[season(s)] + (env(s).hit === id ? .4 : 0));
  // Банк: ставка по вкладам привлекает деньги, ставка по кредитам отпугивает заёмщиков, в спад часть долгов не вернут
  const key = s => s.phase === 'hot' ? 13 : s.phase === 'down' ? 10 : s.phase === 'up' ? 8 : 6;
  const pullD = (s, d) => clamp(.5 + (d - (key(s) - 2)) * .13, .08, 1.2), pullC = (s, c) => clamp(.6 + (key(s) + 5 - c) * .09 + (s.macro - 1) * .6, .08, 1.2), bad = s => Math.max(0, (1 - s.macro) * 22);
  const bankPay = (s, a, l, d, c) => Math.min(a, l) * (c - bad(s)) - a * d;
  let bk = '', bb = 1; const bankBest = s => { const k = s.phase + s.macro.toFixed(2); if (k !== bk) { bk = k; bb = .5; for (let d = 1; d <= 15; d++) for (let c = 4; c <= 25; c++) bb = Math.max(bb, bankPay(s, pullD(s, d), pullC(s, c), d, c)); } return bb; };
  const routeLoad = (s, k) => clamp(ROUTES[k][1][season(s)] + env(s).rt[k] + (s.macro - 1) * .6, 0, 1.25);
  const ready = (s, m) => Math.min(.97, 1 - .6 * Math.exp(-(s.day - m.from) / MISSION[m.k][2]));
  const polish = (s, g) => clamp((s.day - g.from) / g.days, 0, 1.5); // 1: игра готова, до 1.5 её полируют
  const quality = (s, g) => { const p = polish(s, g); return p < 1 ? .45 * p : .85 + .3 * (1 - Math.exp(-(p - 1) * 5)); };

  const FACTOR = {
    vend: (s, w) => .9 + (w.st > .01 ? (env(s).wt === FOOD[w.pr][1] ? .3 : .13) : 0),
    taxi: (s, w, b) => { const [a, z] = taxiWant(s), x = w.c1 / b.n, y = w.c2 / b.n; return .95 + .15 * Math.min(1, x / a) + .15 * Math.min(1, y / z) - .35 * Math.max(0, x - a) - .5 * Math.max(0, y - z) - .16 * (1 - w.wear); },
    coffee: (s, w) => .55 + .67 * Math.min(1.05, w.menu.reduce((a, d) => a + drinkPull(s, d), 0) / 3),
    shop: () => .98, build: () => .98, game: () => .97, space: () => .97,
    wash: (s, w) => { const d = washWant(s); let e = 0; for (const k in d) e += Math.sqrt(d[k] * w.x[k] / 10); return .8 + .38 * clamp((e - .92) / .08, 0, 1); },
    clinic: (s, w) => .92 + w.docs.reduce((a, d) => a + d.sk * .029, 0),
    bank: (s, w) => .76 + .44 * clamp(bankPay(s, w.a, w.l, w.d, w.c) / bankBest(s), -.4, 1),
    air: (s, w) => .82 + w.rt.reduce((a, k) => a + Math.max(-.03, (w.ld[k] ?? 0) * .24 - .07), 0) - ((w.lock ? w.lock.p : env(s).fuel) - 1) * .22,
  };
  const factor = (s, id) => { const b = s.biz[id]; return b.dir ? DIRK : clamp(FACTOR[id](s, W(s, id), b), FLOOR, 1.3); };
  // Постоянные расходы сверх обычных: зарплаты главных врачей
  const extra = (s, id) => id === 'clinic' && !s.biz.clinic.dir ? W(s, id).docs.reduce((a, d) => a + d.pay, 0) * E.bizFlow(s, id, true).revenue : 0;

  // ---------- ход времени ----------
  const STEP = {
    vend(s, w, dt) { w.st = Math.max(0, w.st - dt / 28); }, taxi(s, w, dt, b) { w.wear = Math.max(0, w.wear - .011 * dt); w.c1 = Math.min(w.c1, b.n - w.c2); },
    shop(s, w, dt, b, out) { const j = w.job; if (j && s.day >= j.at) { w.job = null; const sold = Math.min(j.q, j.need), got = sold * 1.95 + (j.q - sold) * .35; earn(s, got, 'Коллекция: ' + FASH[j.k].toLowerCase(), 'biz'); w.last = { k: j.k, d: got - j.q, more: j.need > j.q * 1.05, left: j.q > j.need * 1.05 }; out.push({ k: 'work', id: 'shop', t: 'коллекция распродана', v: got - j.q }); } },
    build(s, w, dt, b, out) {
      for (const j of w.jobs.filter(j => s.day >= j.at)) { w.jobs = w.jobs.filter(x => x !== j); earn(s, j.pay, 'Построено: ' + j.n.toLowerCase(), 'biz'); out.push({ k: 'work', id: 'build', t: j.n.toLowerCase() + ', сдано', v: j.pay }); }
      if (s.day >= w.at) { w.at = s.day + 15; const q = u(s, 'build'); w.of = [...BUILD].sort(() => R() - .5).slice(0, 3).map(([n, m, d, k]) => { const mm = m * rnd(.85, 1.15); return { n, m: mm * q, days: d * rnd(.85, 1.15), pay: mm * q * k * rnd(.92, 1.08) }; }); }
    },
    game(s, w, dt, b, out) { let v = 0; for (const x of w.sale) { const g = x.left * Math.min(1, .09 * dt); x.left -= g; v += g; } if (v) { s.cash += v; s.stats.earned += v; E.kit.stat(s, 'in', 'biz', v); s.acc.gsale = (s.acc.gsale || 0) + v; } w.sale = w.sale.filter(x => x.left > x.all * .02); },
    clinic(s, w, dt, b, out, off) { if (!off) for (const d of w.docs.filter(d => s.day >= d.till)) { w.docs = w.docs.filter(x => x !== d); out.push({ k: 'quit', id: 'clinic', t: d.n }); }
      if (s.day >= w.at) { w.at = s.day + 18; w.of = [...DOCS].filter(n => !w.docs.some(d => d.n === n)).sort(() => R() - .5).slice(0, 3).map(n => { const sk = Math.ceil(rnd(.5, 5)); return { n, sk, pay: sk * .0105 * rnd(.5, 1.7) }; }); } },
    bank(s, w, dt) { w.a += (pullD(s, w.d) - w.a) * Math.min(1, .09 * dt); w.l += (pullC(s, w.c) - w.l) * Math.min(1, .09 * dt); },
    air(s, w, dt) { for (const k of w.rt) w.ld[k] = (w.ld[k] ?? 0) + (routeLoad(s, k) - (w.ld[k] ?? 0)) * Math.min(1, .12 * dt); if (w.lock && s.day >= w.lock.till) w.lock = null; },
    coffee() {}, wash() {}, space() {},
  };
  function tick(s, dt, offline, out) { envTick(s, dt); for (const id in s.biz) STEP[id](s, W(s, id), dt, s.biz[id], out, offline); }

  // ---------- действия хозяина ----------
  const pay = (s, v, n) => spend(s, v, n, 'biz');
  const fillCost = s => u(s, 'vend') * (.4 + 2 * (1 - W(s, 'vend').st)), serviceCost = s => u(s, 'taxi') * 3.2 * (1 - W(s, 'taxi').wear), classCost = (i, s) => E.by.taxi.cost * E.cs(s.biz.taxi) * [.3, .6][i];
  const slots = s => Math.min(3, 1 + Math.floor(s.biz.build.n / 15));
  const lockCost = s => u(s, 'air') * 1.2, routeCost = s => u(s, 'air') * 1.5, menuCost = s => u(s, 'coffee') * .5;
  const guess = (s, k) => { const e = env(s).fa[k] * (1 + (s.macro - 1) * 1.5) * 9 * u(s, 'shop'); return [e * .72, e * 1.28]; };
  const ACT = {
    vend: (s, w, pr) => { if (!pay(s, fillCost(s), 'Закупка: ' + FOOD[pr][0].toLowerCase())) return false; w.st = 1; w.pr = pr; return true; },
    service: (s, w) => { if (w.wear > .97 || !pay(s, serviceCost(s), 'Ремонт машин')) return false; w.wear = 1; return true; },
    classes: (s, w, i) => { const n = s.biz.taxi.n; if (w.c1 + w.c2 >= n && !(i && w.c1)) return false; if (!E.kit.invest(s, classCost(+i, s), ['Машины: комфорт', 'Машины: бизнес-класс'][i], 'biz')) return false; if (+i && w.c1 + w.c2 >= n) w.c1--; +i ? w.c2++ : w.c1++; s.biz.taxi.inv += classCost(+i, s); return true; },
    menu: (s, w, slot, d) => { if (w.menu.includes(d) || !pay(s, menuCost(s), 'Новое меню')) return false; w.menu[slot] = d; return true; },
    order: (s, w, k, q) => { const v = BATCH[q][1] * u(s, 'shop'); if (w.job || !pay(s, v, 'Пошив: ' + FASH[k].toLowerCase())) return false; const [a, z] = guess(s, k); w.job = { k, q: v, from: s.day, at: s.day + 22, need: rnd(a, z) }; return true; },
    wash: (s, w, k, d) => { d = +d; const o = Object.keys(w.x).filter(x => x !== k); if (d > 0 ? w.x[k] >= 8 : w.x[k] <= 1) return false; const t = o.sort((a, b) => d > 0 ? w.x[b] - w.x[a] : w.x[a] - w.x[b])[0]; if (d > 0 && w.x[t] <= 1) return false; w.x[k] += d; w.x[t] -= d; return true; },
    mat: (s, w, part) => { const cap = 60 * u(s, 'build'), v = Math.min(cap - w.mat, cap * part), c = v * env(s).mat; if (v < cap * .005 || !pay(s, c, 'Стройматериалы')) return false; w.mat += v; return true; },
    job: (s, w, i) => { const o = w.of[i]; if (!o || w.jobs.length >= slots(s)) return false; const need = Math.max(0, o.m - w.mat); if (need > 0 && !pay(s, need * env(s).mat * 1.07, 'Материалы срочно')) return false; w.mat = Math.max(0, w.mat - o.m); w.jobs.push({ n: o.n, pay: o.pay, from: s.day, at: s.day + o.days }); w.of.splice(i, 1); return true; },
    dev: (s, w, k, z) => { const v = SCOPE[z][1] * u(s, 'game'); if (w.dev || !pay(s, v, 'Разработка игры')) return false; w.dev = { k, z, cost: v, from: s.day, days: SCOPE[z][2] }; return true; },
    release: (s, w) => { const g = w.dev; if (!g || polish(s, g) < 1) return null; const q = quality(s, g), luck = rnd(.75, 1.25), all = g.cost * SCOPE[g.z][3] * q * env(s).ge[g.k] * luck; w.dev = null; w.sale.push({ all, left: all }); w.last = { k: g.k, mark: clamp(Math.round(q * luck * 8.2 * 10) / 10, 1, 10), d: all - g.cost }; return w.last; },
    hire: (s, w, i) => { const o = w.of[i]; if (!o || w.docs.length >= 3) return false; w.docs.push({ ...o, till: s.day + rnd(70, 130) }); w.of.splice(i, 1); return true; }, fire: (s, w, i) => { w.docs.splice(i, 1); return true; },
    rate: (s, w, k, d) => { const v = w[k] + +d; if (v < 1 || v > 25) return false; w[k] = v; return true; },
    route: (s, w, k) => { if (w.rt.includes(k)) { w.rt = w.rt.filter(x => x !== k); delete w.ld[k]; return true; } if (w.rt.length >= 3 || !pay(s, routeCost(s), 'Новый маршрут: ' + ROUTES[k][0])) return false; w.rt.push(k); w.ld[k] = routeLoad(s, k) * .3; return true; },
    lock: (s, w) => { if (w.lock || !pay(s, lockCost(s), 'Договор на топливо')) return false; w.lock = { p: env(s).fuel, till: s.day + 60 }; return true; },
    mission: (s, w, k) => { const v = MISSION[k][1] * u(s, 'space'); if (w.m || !pay(s, v, 'Подготовка: ' + MISSION[k][0].toLowerCase())) return false; w.m = { k, cost: v, from: s.day, pay: MISSION[k][3] * u(s, 'space') }; return true; },
    launch: (s, w) => { const m = w.m; if (!m) return null; const p = ready(s, m), ok = R() < p; w.m = null; if (ok) earn(s, m.pay, 'Запуск: ' + MISSION[m.k][0].toLowerCase(), 'biz'); else s.biz.space.rating = Math.max(1, s.biz.space.rating - .4); w.last = { ok, p, k: m.k, d: (ok ? m.pay : 0) - m.cost }; return w.last; },
  };
  const OF = { vend: 'vend', service: 'taxi', classes: 'taxi', menu: 'coffee', order: 'shop', wash: 'wash', mat: 'build', job: 'build', dev: 'game', release: 'game', hire: 'clinic', fire: 'clinic', rate: 'bank', route: 'air', lock: 'air', mission: 'space', launch: 'space' };
  function act(s, a, ...x) { const id = OF[a], b = s.biz[id]; if (!b || b.dir) return false; const r = ACT[a](s, W(s, id), ...x); if (r) s.stats.craft = (s.stats.craft || 0) + 1; return r; }

  // Что простаивает прямо сейчас: одна короткая фраза или пусто
  const IDLE = {
    vend: (s, w) => w.st < .1 ? 'Автоматы почти пустые' : FOOD[w.pr][1] !== env(s).wt && w.st < .6 ? 'Товар не по погоде' : '', taxi: (s, w) => w.wear < .45 ? 'Машины просят ремонта' : '', coffee: (s, w) => FACTOR.coffee(s, w) < 1.02 ? 'Меню не по сезону' : '',
    shop: (s, w) => w.job ? '' : 'Пора шить коллекцию', wash: (s, w) => FACTOR.wash(s, w) < 1.02 ? 'Боксы стоят не там' : '', build: (s, w) => w.jobs.length < slots(s) && w.of.length ? 'Есть свободная бригада' : '', game: (s, w) => !w.dev ? 'Студия без проекта' : polish(s, w.dev) >= 1 ? 'Игру можно выпускать' : '',
    clinic: (s, w) => w.docs.length < 3 && w.of.length ? 'Нужны главные врачи' : '', bank: (s, w) => FACTOR.bank(s, w) < 1 ? 'Ставки невыгодные' : '', air: (s, w) => w.rt.length < 3 ? 'Мало маршрутов' : w.rt.some(k => w.ld[k] < .32) ? 'Рейс летает пустым' : '', space: (s, w) => !w.m ? 'Площадка пустует' : ready(s, w.m) > .9 ? 'Ракета готова' : '',
  };
  const idle = (s, id) => s.biz[id].dir ? '' : IDLE[id](s, W(s, id));

  Object.assign(E.craft, { factor, extra, tick, on: true });
  return { W, env, u, idle, act, factor, WEATHER, FOOD, SEASONS, SEASON, season, DRINKS, FASH, BATCH, WASH, BUILD, GENRE, SCOPE, ROUTES, MISSION, taxiWant, washWant, drinkPull, key, bad, pullD, pullC, bankPay, bankBest, routeLoad, ready, polish, quality, fillCost, serviceCost, classCost, slots, lockCost, routeCost, menuCost, guess };
})();
if (typeof module !== 'undefined') module.exports = Craft;
