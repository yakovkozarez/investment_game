// Интерфейс: экраны собираются в HTML-строку, а morph() меняет на странице только то, что изменилось.
{
  const E = Engine, $ = q => document.querySelector(q), NB = '\u00a0';
  let S = null, tab = 'home', sheet = null, paused = null, last = Date.now(), seg = { market: 'st', realty: 'buy', chart: 'h', grow: 1 }, dist = null, sure = null;

  // ---------- числа ----------
  const UN = [[1e18, 'квинт.'], [1e15, 'квадр.'], [1e12, 'трлн'], [1e9, 'млрд'], [1e6, 'млн']];
  const loc = (v, d) => v.toLocaleString('ru-RU', { maximumFractionDigits: d, minimumFractionDigits: 0 });
  function money(v, sign) {
    const a = Math.abs(v), g = v < -.004 ? '−' : sign && v > .004 ? '+' : '', u = UN.find(u => a >= u[0] * .99995);
    if (u) { const x = a / u[0]; return g + '$' + loc(x, x < 10 ? 2 : x < 100 ? 1 : 0) + NB + u[1]; }
    return g + '$' + loc(a, a < 1 ? 3 : a < 100 ? 2 : 0);
  }
  const pct = (v, sign, d = 1) => (v < 0 ? '−' : sign && v > 0 ? '+' : '') + loc(Math.abs(v) * 100, d) + '%';
  const qty = v => v >= 1e6 ? money(v).slice(1) : loc(v, v < 1 ? 5 : v < 100 ? 2 : 0);
  const word = (n, w) => { const a = n % 100, b = n % 10; return a > 10 && a < 20 ? w[2] : b === 1 ? w[0] : b > 1 && b < 5 ? w[1] : w[2]; };
  const tone = v => v > 0 ? 'good' : v < 0 ? 'bad' : 'dim';
  const span = d => { const sec = Math.max(0, d) * E.DAY; return sec < 60 ? Math.ceil(sec) + NB + 'с' : Math.ceil(sec / 60) + NB + 'мин'; };

  // ---------- кирпичики ----------
  const ICON = {
    home: 'M3 21V9l6-3v15M9 21V3l7 3v15M16 10l5 2v9M2 21h20', biz: 'M4 10v10h16V10M3 10l2-6h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0zM10 20v-5h4v5', market: 'M4 19V9M4 6v0M9 20V5M14 17V8M19 20V3M3 9h2M8 12h2M13 14h2M18 7h2',
    realty: 'M3 11 12 4l9 7M5 10v10h14V10M10 20v-6h4v6', style: 'M6 4h12l4 6-10 11L2 10zM2 10h20M9 10l3 10 3-10-3-6z', x: 'M6 6l12 12M18 6 6 18', gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5',
    coffee: 'M4 9h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM16 10h2a2.500 2.500 0 0 1 0 5h-2M8 3v3M12 3v3', wash: 'M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11zM9 15a3 3 0 0 0 3 3', taxi: 'M3 17v-4l3-1 2-5h8l2 5 3 1v4zM10 4h4M7 17v2M17 17v2M6 12h12', shop: 'M9 4 3 7l2 5 2-1v9h10v-9l2 1 2-5-6-3a3 3 0 0 1-6 0z',
    build: 'M6 21V4h2v17M4 7h16M8 4l10 3M17 7v5M15 12h4v3h-4zM3 21h9', game: 'M7 7h10a5 5 0 0 1 4 7l-1 3a2 2 0 0 1-4 0l-1-2H9l-1 2a2 2 0 0 1-4 0l-1-3a5 5 0 0 1 4-7zM8 10v3M6.500 11.500h3M16 11.500h.1', clinic: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z', bank: 'M3 9l9-6 9 6zM5 9v9M10 9v9M14 9v9M19 9v9M3 20h18',
    air: 'M21 4c-1-1-3 0-4 1l-4 4-9-3-1 2 7 4-3 4H4l-1 1 4 2 2 4 1-1v-3l4-3 4 7 2-1-3-9 4-4c1-1 2-3 1-4z', space: 'M12 2c4 3 5 8 4 13H8C7 10 8 5 12 2zM8 11l-4 5 4-1M16 11l4 5-4-1M10 18l2 4 2-4M12 8v1',
  };
  const ic = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${(ICON[k] || '').replace(/(\.\d)00/g, '$1')}"/></svg>`;
  const act = (a, o = {}) => `data-a="${a}"` + Object.entries(o).map(([k, v]) => ` data-${k}="${v}"`).join('');
  const btn = (t, a, o = {}, ok = true, c = 'b2') => `<button class="${c}" ${act(a, o)} ${ok ? '' : 'disabled'}>${t}</button>`;
  const segm = (k, list) => `<div class="seg">${list.map(([v, t]) => `<button ${act('seg', { k, v })} aria-pressed="${seg[k] === v}">${t}</button>`).join('')}</div>`;
  const fact = (t, v) => `<div><span>${t}</span><b>${v}</b></div>`;
  const stars = v => `<span class="nw"><span class="stars" style="--v:${v / 5 * 100}%"></span> ${loc(v, 1)}</span>`;
  const bar = v => `<div class="bar"><i style="width:${Math.max(0, Math.min(100, v * 100))}%"></i></div>`;
  const row = (icon, t, sub, right, rsub, a, off) => `<button class="item ${off ? 'off' : ''}" ${a}><span class="ic ${icon.length < 5 ? 't' : ''}">${icon}</span><span class="g" style="flex:1"><b>${t}</b><br><span class="sm dim">${sub}</span></span><span class="r"><b class="nw">${right}</b><br><span class="sm nw">${rsub}</span></span></button>`;
  const delta = (a, b) => { const v = a / b - 1; return `<span class="${tone(v)}">${pct(v, 1)}</span>`; };

  let charts = {};
  function chart(id, data, days) {
    const lo = Math.min(...data), hi = Math.max(...data), k = hi - lo || hi * .01 || 1, n = Math.max(1, data.length - 1);
    charts[id] = { data, days };
    const pts = data.map((v, i) => `${(i / n * 100).toFixed(2)} ${(140 - (v - lo) / k * 130).toFixed(1)}`).join('L');
    return `<div class="chart" data-chart="${id}"><svg viewBox="0 0 100 150" preserveAspectRatio="none" aria-label="График: от ${money(data[0])} до ${money(data.at(-1))}"><path class="ar" d="M${pts}L100 150L0 150z"/><path class="ln" d="M${pts}"/></svg><div data-keep></div>
      <div class="row sb sm dim"><span>${span2(n * days)} назад</span><span>от ${money(lo)} до ${money(hi)}</span><span>сейчас</span></div></div>`;
  }
  const span2 = d => { d = Math.round(d); return d + NB + word(d, ['день', 'дня', 'дней']); };

  // ---------- экраны ----------
  const TABS = [['home', 'Город'], ['biz', 'Бизнес'], ['market', 'Рынки'], ['realty', 'Дома'], ['style', 'Вещи']];
  const phase = () => D.PHASES[S.phase].n;
  const head = t => { const f = E.flows(S).total; return `<header class="head"><div class="row sb"><h1 style="font-size:20px">${t}</h1><div class="r"><div class="num nw">${money(S.cash)}</div><div class="sm nw ${tone(f)}">${money(f, 1)} в день</div></div></div></header>`; };

  const V = {
    home() {
      const nw = E.netWorth(S), f = E.flows(S), p = E.parts(S), j = D.JOBS[S.job + 1], fl = S.flip;
      const where = [['Наличные и вклад', p.cash], ['Бизнесы', p.biz], ['Акции', p.stocks], ['Крипта', p.crypto], ['Недвижимость', p.realty], ['Вещи', p.style]].filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]), top = where[0]?.[1] || 1;
      const list = [...D.RICH.map(r => ({ n: r[0], v: r[1] })), { n: 'Вы', v: nw, me: 1 }].sort((a, b) => b.v - a.v), me = list.findIndex(x => x.me), near = list.slice(Math.max(0, me - 2), me + 3);
      return `<section class="sky ${S.phase}"><div class="top"><div><p>Ваш капитал</p><h1 class="num">${money(nw)}</h1><p class="nw" style="margin-top:6px"><b>${money(S.cash)}</b> на руках</p><p class="nw"><b>${money(f.total, 1)}</b> в день</p></div>
        <div class="stack" style="justify-items:end;align-content:start;gap:8px"><button class="chip" ${act('sheet', { k: 'econ' })}>${phase()}</button><button class="chip" ${act('sheet', { k: 'gear' })} aria-label="Настройки и сохранение">${ic('gear')}</button></div></div><div style="display:contents" data-city></div></section>
      <div class="pad gap">${S.ev ? eventBox() : ''}
        <div class="two">
          <section class="stack"><h2>Работа и сделки</h2>
            <button class="work" ${act('work')}><span class="num">${money(E.tapPay(S), 1)}</span><span>${D.JOBS[S.job].n}. Нажимайте</span></button>
            ${j ? btn(`${j.n}: ${money(j.pay)} за раз<span class="nw">за ${money(j.cost)}</span>`, 'promote', {}, S.cash >= j.cost, 'b2 full') : ''}
            <div class="box">${S.hold ? `<h3>${S.hold.n}</h3><p class="dim">Ищем покупателя, осталось ${span(S.hold.at - S.day)}. Вы отдали ${money(S.hold.paid)}.</p>${bar(1 - (S.hold.at - S.day) / 1.5)}`
              : fl ? `<div><h3>${fl.n}</h3><p class="dim">Похожие уходили за ${money(fl.lo)}–${money(fl.hi)}</p></div><div class="row sb"><span class="num" style="font-size:22px">${money(fl.ask)}</span><span class="sm dim r">Уступит с шансом ${pct(E.haggleChance(S), 0, 0)},<br>иначе уйдёт</span></div><div class="eq">${btn('Купить', 'flip', {}, S.cash >= fl.ask, 'b')}${btn('Торговаться', 'haggle')}${btn('Не надо', 'noflip')}</div>`
              : `<h3>Перекуп</h3><p class="dim">Ищем следующего продавца…</p>`}</div></section>
          <section class="stack"><h2>Цели</h2>${E.openGoals(S).map(g => { const v = E.metric(S, g.k), ok = v >= g.v, m = g.k === 'net'; return `<div class="box"><div class="row"><span class="g"><h3>${g.t}</h3><p class="sm dim">${ok ? 'Готово' : (m ? money(v) + ' из ' + money(g.v) : v + ' из ' + g.v)}. Награда ${money(g.r)}</p></span>${ok ? btn('Забрать', 'claim', { id: g.id }, true, 'b') : g.go && g.go !== 'home' ? btn('Перейти', 'tab', { id: g.go }) : ''}</div>${bar(v / g.v)}</div>`; }).join('') || '<div class="box"><h3>Все цели закрыты</h3><p class="dim">Город ваш.</p></div>'}</section>
          <section class="stack"><h2>Где лежат деньги</h2><div class="stack">${where.map(([t, v]) => `<div><div class="row sb"><span>${t}</span><b class="nw">${money(v)}</b></div>${bar(v / top)}</div>`).join('')}${S.loan ? `<div class="row sb bad"><span>Кредит</span><b class="nw">${money(-S.loan)}</b></div>` : ''}</div>
            ${S.nw.length > 3 ? `<h3>Рост капитала</h3>` + chart('nw', [...S.nw, nw], S.day / S.nw.length) : ''}</section>
          <section class="stack"><h2>Банк</h2><div class="box"><div class="facts">${fact('На вкладе', money(S.dep))}${fact('Ставка вклада', pct(E.depRate(S), 0, 2) + ' за 30 дней')}</div><div class="eq">${btn('Положить всё', 'dep', { v: 1 }, S.cash > 1)}${btn('Положить половину', 'dep', { v: .5 }, S.cash > 1)}${btn('Снять', 'dep', { v: -1 }, S.dep > 0)}</div></div>
            <div class="box"><div class="facts">${fact('Кредит', money(S.loan))}${fact('Ставка кредита', pct(E.loanRate(S), 0, 2) + ' за 30 дней')}</div><p class="sm dim">Банк готов дать ещё ${money(Math.max(0, E.loanLimit(S) - S.loan))}</p><div class="eq">${btn('Взять половину', 'loan', { v: .5 }, E.loanLimit(S) - S.loan > 1)}${btn('Взять всё', 'loan', { v: 1 }, E.loanLimit(S) - S.loan > 1)}${btn('Погасить', 'repay', {}, S.loan > 0 && S.cash > 0)}</div></div></section>
          <section class="stack"><h2>Богачи города</h2><div class="list">${near.map(x => `<div class="item" style="${x.me ? 'background:var(--main);color:var(--on)' : ''}"><b style="width:28px">${list.indexOf(x) + 1}</b><span class="g" style="flex:1">${x.n}</span><b class="nw">${money(x.v)}</b></div>`).join('')}</div></section>
          <section class="stack"><h2>Новости</h2>${news(6)}</section>
        </div></div>`;
    },
    biz() {
      const own = D.BIZ.filter(b => S.biz[b.id]), nxt = D.BIZ.filter(b => !S.biz[b.id]);
      return head('Бизнес') + `<div class="pad gap">${own.length ? `<section class="stack"><h2>Ваши компании</h2><div class="list">${own.map(c => { const b = S.biz[c.id], f = E.bizFlow(S, c.id); return row(ic(c.id), c.n, `${b.n} ${word(b.n, c.unit)}, ${stars(b.rating)}`, `<span class="${tone(f.profit)}">${money(f.profit, 1)}</span>`, 'в день', act('sheet', { k: 'biz', id: c.id })); }).join('')}</div></section>` : `<div class="box"><h2>Своего дела пока нет</h2><p>Начните с кофейни. Она стоит ${money(D.BIZ[0].cost)}, а эти деньги легко собрать на работе и перекупе.</p></div>`}
        <section class="stack"><h2>Можно открыть</h2><div class="list">${nxt.map(c => row(ic(c.id), c.n, c.about, money(c.cost), `<span class="dim">около ${money(c.p, 1)} в день</span>`, act('sheet', { k: 'biz', id: c.id }), S.cash < c.cost)).join('') || '<p class="item">Вы открыли все виды бизнеса.</p>'}</div></section>
        <section class="stack"><h2>Связки</h2><p class="dim">Владейте двумя подходящими бизнесами, и оба станут сильнее.</p><div class="list">${D.LINKS.map(l => { const on = E.linkOn(S, l); return `<div class="item"><span class="ic">${ic(l.a)}</span><span class="ic">${ic(l.b)}</span><span class="g" style="flex:1"><b>${l.n}</b><br><span class="sm dim">${E.by[l.a].n} и ${E.by[l.b].n.toLowerCase()}. ${l.t}</span></span>${on ? '<b class="good">Работает</b>' : ''}</div>`; }).join('')}</div></section></div>`;
    },
    market() {
      const st = seg.market === 'st', L = st ? D.STOCKS : D.COINS, p = E.parts(S);
      return head('Рынки') + `<div class="pad gap"><section class="stack">${segm('market', [['st', 'Акции'], ['cr', 'Крипта']])}<p class="dim">${st ? `Ваши акции стоят <b class="nw">${money(p.stocks)}</b>. От 50% компании вы управляете её дивидендами.` : `Ваша крипта стоит <b class="nw">${money(p.crypto)}</b>. Растёт и падает в разы.`}</p>
        <div class="list">${L.map(c => { const a = E.book(S, c.id), P = E.price(S, c.id); return row(c.id, c.n, a.q ? `У вас ${money(a.q * P)}${st && E.share(S, c.id) >= .001 ? `, это ${pct(E.share(S, c.id))} компании` : ''}` : st ? c.sec : 'Нет в портфеле', money(P), delta(P, a.h[0]) + ' <span class="dim">за 30 дн.</span>', act('sheet', { k: 'asset', id: c.id })); }).join('')}</div></section>
        ${st ? '' : `<section class="stack"><h2>Майнинг-ферма</h2><div class="box"><div class="facts">${fact('Машин в работе', S.rigs)}${fact('Доход в день', `<span class="${tone(E.rigFlow(S))}">${money(E.rigFlow(S), 1)}</span>`)}</div><p class="sm dim">Каждая добывает ${loc(D.RIG.btc, 6)} BTC в день и сразу продаёт. Свет стоит ${money(D.RIG.power)} на машину. Если биткоин упадёт, ферма уйдёт в минус.</p><div class="eq">${btn('Купить за ' + money(E.rigCost(S)), 'rig', { v: 1 }, S.cash >= E.rigCost(S), 'b')}${btn('Купить 10', 'rig', { v: 10 }, S.cash >= E.rigCost(S))}${btn('Продать все', 'rigsell', {}, S.rigs > 0)}</div></div></section>`}</div>`;
    },
    realty() {
      const buy = seg.realty === 'buy', L = (buy ? S.offers : S.props).filter(p => !dist || p.d === dist), F = E.flows(S).rent;
      return head('Дома') + `<div class="pad gap"><section class="stack"><h2>Районы</h2><div class="map">${D.DIST.map(d => { const m = E.meter(S, d.id), n = E.distCount(S, d.id); return `<button ${act('dist', { id: d.id })} aria-pressed="${dist === d.id}"><b>${d.n}</b><span class="nw">${money(m)} за м²</span><span class="sm">${delta(m, S.dist[d.id].h.at(-8) || S.dist[d.id].h[0])} <span class="dim">за 30 дн.</span></span><span class="sm dim">${n ? 'Ваших: ' + n : 'Пока чужой'}</span></button>`; }).join('')}</div>
        <p class="dim">${dist ? E.by[dist].about + ' ' : ''}Три объекта в одном районе поднимают там аренду на 12%.</p></section>
        <section class="stack">${segm('realty', [['buy', 'Продаются'], ['own', `Мои (${S.props.length})`]])}${!buy && S.props.length ? `<div class="row sb wrap"><span>Аренда приносит <b class="nw good">${money(F, 1)}</b> в день</span>${btn(S.props.every(p => p.man) ? 'Уволить управляющих' : 'Управляющий для всех', 'manall')}</div>` : ''}
        <div class="list">${L.slice(0, 60).map(p => { const v = E.propValue(S, p); return buy ? row(ic('realty'), `${p.k}, ${loc(p.m, 0)} м²`, `${E.by[p.d].n}, ${p.a}. Состояние ${pct(p.c, 0, 0)}`, money(p.ask), p.ask < v ? `<span class="good">ниже оценки на ${pct(1 - p.ask / v, 0, 0)}</span>` : `<span class="dim">дороже на ${pct(p.ask / v - 1, 0, 0)}</span>`, act('sheet', { k: 'offer', id: p.id }), S.cash < p.ask)
          : row(ic('realty'), `${p.k}, ${loc(p.m, 0)} м²`, `${E.by[p.d].n}, ${p.a}. Состояние ${pct(p.c, 0, 0)}`, money(v), p.fix ? '<span class="dim">ремонт</span>' : p.mode === 'off' ? '<span class="dim">пустует</span>' : `<span class="good">${money(E.propRent(S, p), 1)} в день</span>`, act('sheet', { k: 'prop', id: p.id })); }).join('') || `<p class="item">${buy ? 'Здесь сейчас никто не продаёт. Новые объявления появляются каждые пять дней.' : 'Здесь у вас ничего нет.'}</p>`}</div></section></div>`;
    },
    style() {
      const v = E.status(S), r = E.statusRow(S), nx = D.STATUS.find(x => x[0] > v);
      return head('Вещи') + `<div class="pad gap"><section class="box"><div class="row sb"><h2>${r[1]}</h2><b class="nw">${v} ${word(v, ['очко', 'очка', 'очков'])}</b></div>${nx ? bar(v / nx[0]) + `<p class="sm dim">До звания «${nx[1]}» осталось ${nx[0] - v}</p>` : ''}<p>Статус помогает торговаться и поднимает кредитный лимит. Полная полка даёт всем бизнесам +4% к выручке.</p></section>
        ${D.SHELVES.map(sh => `<section class="stack"><div class="row sb"><h2>${sh.n}</h2>${E.shelfFull(S, sh) ? '<b class="good">Полка собрана</b>' : ''}</div><div class="shelf">${sh.it.map((it, i) => { const k = sh.id + i, own = S.items.includes(k); return `<div class="thing ${own ? '' : 'no'}">${City.thing(sh.id, i)}<div><b>${it[0]}</b><br><span class="sm dim">Статус +${it[2]}</span></div>${own ? btn(sure === k ? 'Точно продать?' : `Продать за ${money(it[1] * .8)}`, 'itemsell', { id: k }) : btn(money(it[1]), 'item', { id: k }, S.cash >= it[1], 'b')}</div>`; }).join('')}</div></section>`).join('')}</div>`;
    },
  };
  const news = n => `<div class="list">${S.news.slice(0, n).map(x => `<div class="item"><span class="g" style="flex:1">${x.t}<br><span class="sm dim">День ${x.d}</span></span>${x.v ? `<b class="nw ${tone(x.v)}">${money(x.v, 1)}</b>` : ''}</div>`).join('') || '<p class="item dim">Пока тихо. Первые новости появятся через минуту.</p>'}</div>`;
  function eventBox() {
    const e = D.EVENTS[S.ev.i], b = S.ev.b && S.biz[S.ev.b] ? E.by[S.ev.b].n + ': ' : '';
    return `<section class="box ev"><div><h2>${e.t}</h2><p style="margin-top:6px">${b}${b ? e.d[0].toLowerCase() + e.d.slice(1) : e.d}</p></div><div class="eq">${e.o.map((o, k) => { const c = o.x < 0 ? -o.x * S.ev.unit : 0; return btn(`<span>${o.n}${c ? `<br><span class="sm nw">${money(c)}</span>` : o.p ? `<br><span class="sm">риск${o.bad.x ? ' ' + money(-o.bad.x * S.ev.unit) : ''}</span>` : ''}</span>`, 'answer', { v: k }, S.cash >= c); }).join('')}</div></section>`;
  }

  // ---------- карточки поверх экрана ----------
  const T = {
    biz(id) {
      const c = E.by[id], b = S.biz[id];
      if (!b) return [c.n, `<p>${c.about}</p><div class="facts">${fact('Открыть', money(c.cost))}${fact('Прибыль на старте', 'около ' + money(c.p) + ' в день')}${fact('Окупится за', span2(c.cost / c.p))}${fact('Зависит от экономики', c.beta < .6 ? 'слабо' : c.beta < 1.2 ? 'средне' : 'сильно')}</div>${btn('Открыть за ' + money(c.cost), 'open', { id }, S.cash >= c.cost, 'b full')}`];
      const f = E.bizFlow(S, id), k = seg.grow === 'max' ? Math.max(1, E.growMax(S, id)) : seg.grow, g = E.growCost(S, id, k), ns = E.nextStep(b.n), tr = E.targetRate(b), md = S.mods.filter(m => m.b === id);
      return [c.n, `<div class="facts">${fact('Прибыль в день', `<span class="${tone(f.profit)}">${money(f.profit, 1)}</span>`)}${fact('Рейтинг', stars(b.rating))}${fact('Выручка', money(f.revenue))}${fact('Расходы', money(f.cost))}${fact('Спрос из-за экономики', `<span class="${tone(f.econ - 1)}">${pct(f.econ - 1, 1, 0)}</span>`)}${fact('Продать можно за', money(E.bizValue(S, id)))}</div>
        ${md.map(m => `<p class="box"><span>${m.t}. Выручка <b class="${tone(m.m - 1)}">${pct(m.m - 1, 1, 0)}</b> ещё ${span(m.till - S.day)}.</span></p>`).join('')}
        <section class="stack"><h3>${b.n} ${word(b.n, c.unit)}</h3>${ns ? `<p class="sm dim">На ${ns} сработает эффект масштаба: выручка и расходы сети вырастут до ×${loc(E.step(ns), 2)}</p>` : ''}${segm('grow', [[1, '+1'], [10, '+10'], ['max', 'Сколько хватит']])}${btn(`Добавить ${k} за ${money(g)}`, 'grow', { id, v: k }, S.cash >= g, 'b full')}</section>
        <section class="stack"><h3>Цены</h3><div class="seg">${Object.entries(E.PRICE).map(([v, p]) => `<button ${act('price', { id, v })} aria-pressed="${b.price === v}">${p.n}</button>`).join('')}</div><p class="sm dim">На подъёме люди терпят высокие цены, в спад уходят туда, где дешевле. Высокие цены портят рейтинг, низкие поднимают. Сейчас рейтинг движется к ${loc(tr, 1)}.</p></section>
        <section class="stack"><div class="row sb"><h3>Команда: ${b.team} из 5</h3>${b.team < 5 ? btn('Усилить за ' + money(E.teamCost(S, id)), 'team', { id }, S.cash >= E.teamCost(S, id)) : ''}</div><p class="sm dim">Каждый уровень поднимает рейтинг на 0,5 и расходы на 10%.</p></section>
        <section class="stack"><div class="row sb"><h3>Реклама</h3>${b.ad > S.day ? `<b class="good">Идёт ещё ${span(b.ad - S.day)}</b>` : btn('Запустить за ' + money(E.adCost(S, id)), 'ad', { id }, S.cash >= E.adCost(S, id))}</div><p class="sm dim">Выручка +30% на 20 дней.</p></section>
        <section class="stack"><h3>Улучшения</h3><div class="list">${c.ups.map((n, i) => { const u = b.ups.includes(i), q = E.upCost(id, i); return `<div class="item"><span class="g" style="flex:1"><b>${n}</b><br><span class="sm dim">${D.UPS[i].t}</span></span>${u ? '<b class="good">Есть</b>' : btn(money(q), 'up', { id, v: i }, S.cash >= q)}</div>`; }).join('')}</div></section>
        ${btn(sure === id ? 'Точно продать весь бизнес?' : 'Продать бизнес', 'bizsell', { id }, true, sure === id ? 'b hot full' : 'b2 full')}`];
    },
    asset(id) {
      const c = E.by[id], a = E.book(S, id), P = E.price(S, id), st = !!S.st[id], sh = E.share(S, id), worth = a.q ? E.quote(S, id, -a.q).total : 0, pr = worth - a.cost, full = sh >= E.maxShare(S, id) - 1e-6, y = seg.chart === 'y', fair = st ? a.an * c.p / P - 1 : 0;
      return [c.n, `<div class="row sb"><span class="num" style="font-size:28px">${money(P)}</span>${segm('chart', [['h', '30 дней'], ['y', 'Год']])}</div>${chart(id, [...(y ? a.y : a.h), P], y ? 4 : .5)}<p>${c.about}</p>
        ${a.q ? `<div class="box"><div class="facts">${fact('У вас', qty(a.q) + (st ? ' шт.' : ' ' + id))}${fact('Можно продать за', money(worth))}${fact('Средняя цена покупки', money(a.cost / a.q))}${fact('Результат', `<span class="${tone(pr)}">${money(pr, 1)} (${pct(pr / a.cost, 1)})</span>`)}</div></div>` : ''}
        <div class="facts">${fact(st ? 'Вся компания стоит' : 'Все монеты стоят', money(P * E.supply(id)))}${st ? fact('Дивиденды за 30 дней', money(c.p * a.f * c.div * (E.controls(S, id) ? { grow: 0, mid: 1, pay: 2 }[a.pol] : 1)) + ' на акцию') + fact('Мнение аналитиков', Math.abs(fair) < .06 ? 'цена честная' : fair > 0 ? `<span class="good">недооценена на ${pct(fair, 0, 0)}</span>` : `<span class="bad">переоценена на ${pct(-fair, 0, 0)}</span>`) + fact('Ваша доля', pct(sh, 0, 2)) : ''}</div>
        <section class="stack"><h3>Купить на часть наличных</h3><div class="eq">${[.1, .25, .5, 1].map(v => btn(v === 1 ? 'Всё' : pct(v, 0, 0), 'buy', { id, v }, S.cash > .01 && !full, 'b')).join('')}</div>${full ? `<p class="sm dim">${st ? 'Компания уже целиком ваша.' : 'Больше 20% всех монет купить нельзя.'}</p>` : ''}<h3>Продать</h3><div class="eq">${[.25, .5, 1].map(v => btn(v === 1 ? 'Всё' : pct(v, 0, 0), 'sell', { id, v }, a.q > 0)).join('')}</div><p class="sm dim">Комиссия 0,3%. Крупная сделка заметно двигает цену.</p></section>
        ${st ? `<section class="stack"><h3>Контроль</h3>${E.controls(S, id) ? `<div class="seg">${Object.entries(D.POLICY).map(([v, p]) => `<button ${act('pol', { id, v })} aria-pressed="${a.pol === v}">${p.n}</button>`).join('')}</div><p class="sm dim">${D.POLICY[a.pol].t}.</p>` : `${bar(sh / .5)}<p class="sm dim">Соберите 50% акций, и вы сами решите, куда идёт прибыль. До контроля не хватает примерно ${money(E.quote(S, id, (.5 - sh) * E.supply(id)).total)}.</p>`}</section>` : ''}`];
    },
    offer(id) {
      const p = S.offers.find(o => o.id == id); if (!p) return ['Объявление снято', '<p>Этот объект уже купили. Загляните в список, там появятся новые.</p>'];
      const v = E.propValue(S, p), best = { ...p, c: 1, mode: 'long' };
      return [`${p.k}, ${loc(p.m, 0)} м²`, `<p>${E.by[p.d].n}, ${p.a}. ${E.by[p.d].about}</p><div class="facts">${fact('Просят', money(p.ask))}${fact('Оценка', money(v))}${fact('Состояние', pct(p.c, 0, 0))}${fact('Ремонт обойдётся в', money(E.fixCost(S, p)))}${fact('Стоимость после ремонта', money(E.propValue(S, best)))}${fact('Аренда после ремонта', money(E.propRent(S, best), 1) + ' в день')}</div><p class="sm dim">Объявление висит ещё ${span(p.till - S.day)}.</p>${btn('Купить за ' + money(p.ask), 'prop', { id }, S.cash >= p.ask, 'b full')}`];
    },
    prop(id) {
      const p = S.props.find(o => o.id == id); if (!p) return ['Объект продан', '<p>Он больше не ваш.</p>'];
      const v = E.propValue(S, p), q = E.fixCost(S, p), pr = v * E.SALE - p.paid;
      return [`${p.k}, ${loc(p.m, 0)} м²`, `<p>${E.by[p.d].n}, ${p.a}</p><div class="facts">${fact('Стоит сейчас', money(v))}${fact('Вложено', money(p.paid))}${fact('Аренда в день', money(E.propRent(S, p), 1))}${fact('Состояние', pct(p.c, 0, 0))}</div>${bar(p.c)}
        <section class="stack"><h3>Как сдавать</h3><div class="seg">${[['long', 'Надолго'], ['day', 'Посуточно'], ['off', 'Не сдавать']].map(([m, t]) => `<button ${act('mode', { id, v: m })} aria-pressed="${p.mode === m}">${t}</button>`).join('')}</div><p class="sm dim">Посуточно выходит дороже, особенно у туристов, но жильё изнашивается втрое быстрее и в спад часто пустует.</p></section>
        <section class="stack"><div class="row sb"><h3>Ремонт</h3>${p.fix ? `<b>Осталось ${span(p.fix - S.day)}</b>` : p.c > .995 ? '<b class="good">Всё новое</b>' : btn('Сделать за ' + money(q), 'fix', { id }, S.cash >= q, 'b')}</div><p class="sm dim">Длится ${span(E.REPAIR)}. Всё это время дом не сдаётся и не продаётся.</p>${S.biz.build ? '<p class="sm good">Своя стройкомпания делает на 35% дешевле.</p>' : ''}</section>
        <section class="stack"><div class="row sb"><h3>Управляющий</h3>${btn(p.man ? 'Уволить' : 'Нанять', 'man', { id })}</div><p class="sm dim">Берёт 12% аренды, зато дом не изнашивается, даже пока вас нет.</p></section>
        ${btn(p.fix ? 'Продать можно после ремонта' : `Продать за ${money(v * E.SALE)} (${money(pr, 1)})`, 'propsell', { id }, !p.fix, 'b2 full')}`];
    },
    econ() {
      const p = D.PHASES[S.phase]; return ['Экономика: ' + p.n.toLowerCase(), `<p>${p.t} Бизнесы, акции и дома реагируют на это по-разному: клиники почти не замечают спад, а авиакомпания может уйти в минус.</p><div class="facts">${fact('Спрос в городе', `<span class="${tone(S.macro - 1)}">${pct(S.macro - 1, 1, 0)}</span>`)}${fact('Кредит за 30 дней', pct(E.loanRate(S), 0, 2))}${fact('Вклад за 30 дней', pct(E.depRate(S), 0, 2))}${fact('Сегодня', 'день ' + Math.floor(S.day))}</div>
        <section class="stack"><h3>Круг экономики</h3><div class="list">${['up', 'hot', 'down', 'calm'].map(k => `<div class="item" style="${k === S.phase ? 'background:var(--main);color:var(--on)' : ''}"><span><b>${D.PHASES[k].n}</b><br><span class="sm">${D.PHASES[k].t}</span></span></div>`).join('')}</div><p class="sm dim">Когда сменится фаза, точно не знает никто.</p></section><section class="stack"><h3>Новости</h3>${news(12)}</section>`];
    },
    gear() {
      const st = { ok: 'Прогресс сохраняется в облаке. Откройте игру на другом устройстве под тем же аккаунтом и продолжайте.', wait: 'Подключаемся к облаку. Пока прогресс хранится в этом браузере.', none: 'Облако недоступно. Прогресс хранится только в этом браузере.', fail: 'Последнее сохранение в облако не прошло. Копия в этом браузере есть, попробуем ещё раз.' }[Save.state];
      return ['Сохранение', `<p>${st}</p><div class="facts">${fact('Игровых дней', loc(S.day, 0))}${fact('Заработано всего', money(S.stats.earned))}${fact('Сделок перекупа', S.stats.flips)}${fact('Прибыль с перекупа', money(S.stats.flipProfit, 1))}${fact('Получено дивидендов', money(S.stats.divs))}${fact('Лучший капитал', money(S.peak))}</div><p class="sm dim">Один игровой день длится ${E.DAY} секунд. Без вас мир живёт и приносит доход до ${E.OFFLINE_H} часов подряд.</p>
        ${btn(sure === 'reset' ? 'Стереть всё и начать заново?' : 'Начать заново', 'reset', {}, true, sure === 'reset' ? 'b hot full' : 'b2 full')}<p class="sm dim">Все компании, люди и цены в игре вымышлены.</p>`];
    },
    back(r) { return ['Пока вас не было', `<p>Прошло ${Math.round(r.days)} ${word(Math.round(r.days), ['игровой день', 'игровых дня', 'игровых дней'])}.${r.sec >= E.OFFLINE_H * 3600 - 1 ? ` Дольше ${E.OFFLINE_H} часов город без вас не работает.` : ''}</p><div class="facts">${fact('Денег на руках', `<span class="${tone(r.cash)}">${money(r.cash, 1)}</span>`)}${fact('Капитал', `<span class="${tone(r.nw)}">${money(r.nw, 1)}</span>`)}${r.divs ? fact('Дивиденды', money(r.divs, 1)) : ''}${r.loan > 0 ? fact('Кредит вырос на', `<span class="bad">${money(r.loan)}</span>`) : ''}</div>${btn('Продолжить', 'close', {}, true, 'b full')}`]; },
  };

  // ---------- отрисовка ----------
  function morph(a, b) { // приводит детей узла a к виду b, не трогая совпавшие узлы
    const x = [...a.childNodes], y = [...b.childNodes];
    y.forEach((n, i) => {
      const o = x[i]; if (!o) return a.append(n);
      if (o.nodeType !== n.nodeType || o.nodeName !== n.nodeName) return o.replaceWith(n);
      if (o.nodeType !== 1) { if (o.data !== n.data) o.data = n.data; return; }
      if (o.hasAttribute('data-keep') || o.hasAttribute('data-city')) return;
      for (const t of [...o.attributes]) if (!n.hasAttribute(t.name)) o.removeAttribute(t.name);
      for (const t of n.attributes) if (o.getAttribute(t.name) !== t.value) o.setAttribute(t.name, t.value);
      morph(o, n);
    });
    x.slice(y.length).forEach(n => n.remove());
  }
  const put = (el, html) => { const t = document.createElement('template'); t.innerHTML = html; morph(el, t.content); };
  let cityKey = '', opener = null;
  function render() {
    if (!S) return;
    put($('#nav'), TABS.map(([k, t]) => `<button ${act('tab', { id: k })} ${tab === k ? 'aria-current="page"' : ''}>${ic(k)}<span>${t}</span></button>`).join(''));
    put($('#view'), V[tab]());
    const c = $('[data-city]');
    if (c) { const k = JSON.stringify([S.phase, S.items, Object.entries(S.biz).map(([i, b]) => [i, b.n]), S.props.map(p => p.id)]); if (k !== cityKey || !c.firstChild) { c.innerHTML = City.draw(S); cityKey = k; } }
    const L = $('#layer');
    if (paused) put(L, `<div class="shade"><div class="sheet" role="dialog" aria-modal="true" aria-label="Игра на паузе"><div class="bar0"><h2>Вы играете на другом устройстве</h2></div><p>Здесь игра на паузе, чтобы сохранения не перепутались.</p>${btn('Продолжить здесь', 'resume', {}, true, 'b full')}</div></div>`);
    else if (sheet) { const [t, h] = T[sheet.k](sheet.id); put(L, `<div class="shade" data-a="shade"><div class="sheet" role="dialog" aria-modal="true" aria-label="${t}"><div class="bar0"><h2 style="flex:1">${t}</h2><button class="x" data-a="close" aria-label="Закрыть">${ic('x')}</button></div>${h}</div></div>`); }
    else if (L.firstChild) L.textContent = '';
    $('#app').inert = !!(paused || sheet); document.body.style.overflow = paused || sheet ? 'hidden' : '';
  }
  function open(k, id) { opener = document.activeElement; sheet = { k, id }; sure = null; $('#layer').textContent = ''; render(); $('#layer .x')?.focus({ preventScroll: true }); }
  function close() { sheet = null; sure = null; render(); opener?.isConnected && opener.focus?.({ preventScroll: true }); }
  function toast(t) { const e = document.createElement('div'); e.className = 'toast'; e.textContent = t; const box = $('#toasts'); box.append(e); while (box.children.length > 2) box.firstChild.remove(); setTimeout(() => e.remove(), 3200); }

  // ---------- действия ----------
  const ask = (k, f) => { if (sure === k) { sure = null; f(); } else sure = k; };
  const prop = id => S.props.find(p => p.id == id);
  const A = {
    tab: d => { tab = d.id; sure = null; $('#view').textContent = ''; scrollTo(0, 0); }, seg: d => { seg[d.k] = d.k === 'grow' && d.v !== 'max' ? +d.v : d.v; }, dist: d => { dist = dist === d.id ? null : d.id; },
    sheet: d => open(d.k, d.id), close, claim: d => { const v = E.claim(S, d.id); if (v) toast('Награда ' + money(v, 1)); },
    work: (d, e) => { const v = E.work(S), p = document.createElement('span'), b = e.target.closest('button').getBoundingClientRect(); p.className = 'pop'; p.textContent = money(v, 1); p.style.left = (e.clientX || b.left + b.width / 2) - 24 + 'px'; p.style.top = (e.clientY || b.top + 30) - 34 + 'px'; document.body.append(p); setTimeout(() => p.remove(), 700); },
    promote: () => E.promote(S) && toast('Новая должность: ' + D.JOBS[S.job].n.toLowerCase()), flip: () => E.takeFlip(S), noflip: () => E.dropFlip(S), haggle: () => { const r = E.haggle(S); toast(r ? 'Уступили! Теперь ' + money(S.flip.ask) : 'Продавец обиделся и ушёл'); },
    dep: d => E.deposit(S, d.v < 0 ? -S.dep : S.cash * d.v), loan: d => E.borrow(S, (E.loanLimit(S) - S.loan) * d.v), repay: () => E.repay(S, S.loan),
    answer: d => { const r = E.answer(S, +d.v); toast(r.poor ? 'Не хватает денег' : r.t + (r.money ? ' ' + money(r.money, 1) : '')); },
    open: d => { if (E.openBiz(S, d.id)) toast(E.by[d.id].n + ': открыто!'); }, grow: d => E.growBiz(S, d.id, +d.v), price: d => { S.biz[d.id].price = d.v; }, team: d => E.teamBiz(S, d.id), ad: d => E.adBiz(S, d.id), up: d => E.upBiz(S, d.id, +d.v),
    bizsell: d => ask(d.id, () => { toast('Продано за ' + money(E.sellBiz(S, d.id))); close(); }),
    buy: d => { const r = E.buyAsset(S, d.id, S.cash * d.v); if (r) toast(`Куплено на ${money(r.c)}`); }, sell: d => { const r = E.sellAsset(S, d.id, +d.v); if (r) toast(`Продано за ${money(r.c)}, результат ${money(r.profit, 1)}`); }, pol: d => { S.st[d.id].pol = d.v; },
    rig: d => E.buyRig(S, +d.v), rigsell: () => { S.cash += S.rigs * D.RIG.cost * .5; S.rigs = 0; },
    prop: d => { if (E.buyProp(S, +d.id)) { toast('Теперь это ваше'); sheet = { k: 'prop', id: d.id }; $('#layer').textContent = ''; } }, fix: d => E.fixProp(S, +d.id), mode: d => { prop(d.id).mode = d.v; }, man: d => { const p = prop(d.id); p.man = !p.man; },
    manall: () => { const v = !S.props.every(p => p.man); S.props.forEach(p => p.man = v); }, propsell: d => { const r = E.sellProp(S, +d.id); toast('Продано, результат ' + money(r.profit, 1)); close(); },
    item: d => { if (E.buyItem(S, d.id)) toast('Статус вырос до ' + E.status(S)); }, itemsell: d => ask(d.id, () => E.sellItem(S, d.id)),
    reset: () => ask('reset', () => { S = E.newGame(); sheet = null; tab = 'home'; save(true); }),
    resume: () => { S = E.fill(paused); paused = null; back(); save(true); },
  };
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-a]'); if (!el || !S || el.disabled) return; const d = el.dataset;
    if (d.a === 'shade') { if (e.target === el) close(); return; }
    const act = A[d.a]; if (d.a !== 'bizsell' && d.a !== 'itemsell' && d.a !== 'reset') sure = null;
    act(d, e); render(); if (!['tab', 'seg', 'sheet', 'close', 'dist', 'work'].includes(d.a)) save();
  });
  document.addEventListener('keydown', e => {
    if (!sheet && !paused) return; if (e.key === 'Escape' && sheet && !paused) return close();
    if (e.key === 'Tab') { const f = [...$('#layer').querySelectorAll('button:not(:disabled)')], i = f.indexOf(document.activeElement); if (!f.length) return; if (e.shiftKey && i <= 0) { e.preventDefault(); f.at(-1).focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } }
  });
  document.addEventListener('pointermove', e => {
    const c = e.target.closest?.('.chart'); document.querySelectorAll('.chart [data-keep]').forEach(k => { if (k.parentNode !== c) k.textContent = ''; }); if (!c) return;
    const { data, days } = charts[c.dataset.chart], b = c.getBoundingClientRect(), n = data.length - 1, i = Math.max(0, Math.min(n, Math.round((e.clientX - b.left) / b.width * n))), x = i / n * 100;
    c.querySelector('[data-keep]').innerHTML = `<div class="tip" style="left:${x}%;--sh:${-x}%"><span>${money(data[i])}${i < n ? ', ' + span2((n - i) * days) + ' назад' : ''}</span></div>`;
  });

  // ---------- ход времени и сохранение ----------
  function save(now) { if (!S || paused) return; S.saved = Date.now(); S.peak = Math.max(S.peak, E.netWorth(S)); Save.keep(S); Save.push(S, now); }
  function back() { const r = E.catchUp(S); last = Date.now(); if (r && r.sec > 300) open('back', r); }
  function loop() {
    if (!S || paused) { last = Date.now(); return; }
    const gone = (Date.now() - last) / 1000;
    if (gone > 90) { S.saved = last; back(); }
    else for (let n = Math.floor(gone); n-- > 0; last += 1000) for (const m of E.tick(S, 1 / E.DAY)) toast(m.k === 'div' ? 'Дивиденды ' + money(m.v, 1) : m.k === 'flip' ? `${m.n}: продано, ${money(m.v, 1)}` : m.t);
    render();
  }
  let beat = 0; setInterval(() => { loop(); if (++beat % 5 === 0) save(); }, 1000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(true); else loop(); });
  addEventListener('pagehide', () => save(true));

  function start(s) { S = s ? E.fill(s) : E.newGame(); back(); render(); }
  function boot(hot) {
    let mine = Save.local(); const h = hot?.s && Save.parse(JSON.stringify(hot.s)); if (h && (!mine || h.saved > mine.saved)) mine = h;
    const was = mine?.saved || 0; if (mine) start(mine);
    // Без локального сохранения ждём облако до 8 секунд, потом начинаем новую игру
    const wait = mine ? 0 : setTimeout(() => S || start(null), 8000);
    Save.connect(cloud => { clearTimeout(wait); if (cloud && cloud.saved > was + 1000) { sheet = null; start(cloud); } else if (!S) start(null); save(true); render(); }, s => { paused = s; render(); });
    window.claude?.hot?.snapshot?.(() => ({ s: S }));
  }
  window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data);
}
