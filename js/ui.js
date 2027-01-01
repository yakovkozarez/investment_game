// Интерфейс в виде банковского приложения. Экраны собираются в HTML-строку, а morph() меняет на странице только то, что изменилось.
{
  const E = Engine, $ = q => document.querySelector(q), NB = '\u00a0';
  let S = null, tab = 'home', sub = null, sheet = null, paused = null, last = Date.now(), seg = { realty: 'buy', chart: 'h', grow: 1, hist: 'all', bet: .05, cas: 'rul', who: 'f', slot: 0, fash: 'cla', gen: 'puz' }, dist = null, sure = null;

  // ---------- числа ----------
  const UN = [[1e18, 'квинт.'], [1e15, 'квадр.'], [1e12, 'трлн'], [1e9, 'млрд'], [1e6, 'млн']];
  const loc = (v, d) => v.toLocaleString('ru-RU', { maximumFractionDigits: d, minimumFractionDigits: 0 });
  function money(v, sign) {
    const a = Math.abs(v), g = v < -.004 ? '−\u2060' : sign && v > .004 ? '+' : '', u = UN.find(u => a >= u[0] * .99995);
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
    earn: 'M12 3v18M16.5 7.500c-1-1.500-2.500-2-4.500-2-2.500 0-4.500 1-4.500 3.200 0 4.600 9.500 2 9.500 6.800 0 2-2 3.300-5 3.300-2.200 0-4-.7-5-2.300', invest: 'M4 20V13M10 20V9M16 20V12M21 20V4M3 8l6-5 5 4 7-6', list: 'M4 6h16M4 12h16M4 18h10', shop0: 'M5 8h14l1 13H4zM8.500 10V7a3.500 3.500 0 0 1 7 0v3', back: 'M15 5l-7 7 7 7', on: 'M4 10v4h4l5 4V6L8 10zM16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11', mute: 'M4 10v4h4l5 4V6L8 10zM17 10l4 4M21 10l-4 4',
    card: 'M3 6h18v13H3zM3 10h18M6 15h4', safe: 'M4 4h16v15H4zM7 19v2M17 19v2M12 8a3.500 3.500 0 1 0 .1 0M12 8v2', loan: 'M8 8l8 8M16 8l-8 8M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0', flag: 'M5 21V4M5 5h13l-3 4 3 4H5', flip: 'M4 8h14l-4-4M20 16H6l4 4', edu: 'M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5', ads: 'M4 10v4h3l9 4V6L7 10zM19 10v4M8 14v5h3', crown: 'M4 18h16M4 15l-1-9 5 4 4-6 4 6 5-4-1 9z',
    coffee: 'M4 9h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM16 10h2a2.500 2.500 0 0 1 0 5h-2M8 3v3M12 3v3', wash: 'M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11zM9 15a3 3 0 0 0 3 3', taxi: 'M3 17v-4l3-1 2-5h8l2 5 3 1v4zM10 4h4M7 17v2M17 17v2M6 12h12', shop: 'M9 4 3 7l2 5 2-1v9h10v-9l2 1 2-5-6-3a3 3 0 0 1-6 0z',
    build: 'M6 21V4h2v17M4 7h16M8 4l10 3M17 7v5M15 12h4v3h-4zM3 21h9', game: 'M7 7h10a5 5 0 0 1 4 7l-1 3a2 2 0 0 1-4 0l-1-2H9l-1 2a2 2 0 0 1-4 0l-1-3a5 5 0 0 1 4-7zM8 10v3M6.500 11.500h3M16 11.500h.1', clinic: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z', bank: 'M3 9l9-6 9 6zM5 9v9M10 9v9M14 9v9M19 9v9M3 20h18',
    heart: 'M12 20S3 14 3 8.500a4.500 4.500 0 0 1 9-1 4.500 4.500 0 0 1 9 1C21 14 12 20 12 20z', ball: 'M12 3a9 9 0 1 0 .1 0M12 8l4 3-1.500 4.500h-5L8 11zM12 3v5M20.500 10 16 11M17.500 19l-3-3.500M6.500 19l3-3.500M3.500 10 8 11', dice: 'M4 4h16v16H4zM8.500 8.500h.1M15.500 8.500h.1M12 12h.1M8.500 15.500h.1M15.500 15.500h.1', frame: 'M3 4h18v16H3zM6.500 7.500h11v9h-11zM7 16l4-5 3 3 2-2 1.500 2', team: 'M9 11a3.500 3.500 0 1 0-.1 0M2.500 20c0-8 13-8 13 0M16 4.500a3.500 3.500 0 0 1 0 6.500M18 14c2.500 1 3.500 3 3.500 6', fund: 'M12 3v9h9a9 9 0 1 1-9-9zM16 3a9 9 0 0 1 5 5h-5z', sun: 'M12 8a4 4 0 1 0 .1 0M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.500 1.500M17.500 17.500 19 19M19 5l-1.500 1.500M5 19l1.500-1.500',
    f_food: 'M7 3v7M4 3v5a3 3 0 0 0 6 0V3M7 11v10M17 21V3c-3 1-4 5-4 9h4', f_party: 'M9 18V5l11-2v13M9 18a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0M20 16a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0', f_trip: 'M3 20l6-11 4 7 3-5 5 9zM17 6a2 2 0 1 0 .1 0', f_art: 'M4 5h16v14H4zM10 9l5 3-5 3z', f_sport: 'M5 21V4M5 5h14v9H5M10 5v9M15 5v9M5 9.500h14', vend: 'M5 3h14v18H5zM8 6h5v9H8zM16 7v3M8 18h5',
    air: 'M21 4c-1-1-3 0-4 1l-4 4-9-3-1 2 7 4-3 4H4l-1 1 4 2 2 4 1-1v-3l4-3 4 7 2-1-3-9 4-4c1-1 2-3 1-4z', space: 'M12 2c4 3 5 8 4 13H8C7 10 8 5 12 2zM8 11l-4 5 4-1M16 11l4 5-4-1M10 18l2 4 2-4M12 8v1',
  };
  const ic = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${(ICON[k] || '').replace(/(\.\d)00/g, '$1')}"/></svg>`;
  // Категории операций: название, цвет кружка, значок
  const CAT = { work: ['Работа', '#a86a00', 'earn'], flip: ['Перепродажа', '#b5472a', 'flip'], biz: ['Бизнес', '#c2571a', 'biz'], stock: ['Акции', '#1f56e0', 'market'], crypto: ['Крипта', '#6d4bd1', 'invest'], realty: ['Недвижимость', '#0b7a5c', 'realty'],
    dep: ['Вклад', '#2b6f8f', 'safe'], loan: ['Кредит', '#8a3b5c', 'loan'], goal: ['Награды', '#8a6d00', 'flag'], shop: ['Покупки', '#a03a86', 'shop0'], edu: ['Обучение', '#4a5fa8', 'edu'], ads: ['Реклама', '#7d5a3c', 'ads'], trade: ['Продажа имущества', '#4d5b66', 'flip'], cash: ['Карта', '#111', 'card'], art: ['Искусство', '#9a4a12', 'frame'], sport: ['Спорт', '#0a6e8a', 'ball'], fund: ['Свой фонд', '#3d4c9e', 'fund'], team: ['Советники', '#4a5fa8', 'team'], family: ['Семья', '#b0305f', 'heart'], fun: ['Отдых', '#a86a00', 'sun'], casino: ['Казино', '#8f1f2d', 'dice'] };
  const dot = (c, k) => `<span class="ic" style="--c:${CAT[c][1]}">${k ? (ICON[k] ? ic(k) : k) : ic(CAT[c][2])}</span>`;
  const act = (a, o = {}) => `data-a="${a}"` + Object.entries(o).map(([k, v]) => ` data-${k}="${v}"`).join('');
  const btn = (t, a, o = {}, ok = true, c = 'b2') => `<button class="${c}" ${act(a, o)} ${ok ? '' : 'disabled'}>${t}</button>`;
  const segm = (k, list) => `<div class="seg">${list.map(([v, t]) => `<button ${act('seg', { k, v })} aria-pressed="${seg[k] === v}">${t}</button>`).join('')}</div>`;
  const fact = (t, v) => `<div><span>${t}</span><b>${v}</b></div>`;
  const bar = (v, c) => `<div class="bar" ${c ? `style="--c:${c}"` : ''}><i style="width:${Math.max(0, Math.min(100, v * 100))}%"></i></div>`;
  const row = (icon, t, subt, right, rsub, a, off) => `<${a ? 'button' : 'div'} class="item ${off ? 'off' : ''}" ${a || ''}>${icon}<span class="g"><b>${t}</b><span class="sm dim">${subt}</span></span><span class="r"><b class="nw">${right}</b><span class="sm nw">${rsub || ''}</span></span></${a ? 'button' : 'div'}>`;
  const card = (t, body, more) => `<section class="card">${t ? `<div class="row sb"><h2>${t}</h2>${more || ''}</div>` : ''}${body}</section>`;
  const more = (t, a, o) => `<button class="link" ${act(a, o)}>${t}</button>`;
  const perDay = v => `<span class="${tone(v)}">${money(v, 1)} в день</span>`;
  const delta = (a, b) => { const v = a / b - 1; return `<span class="${tone(v)}">${pct(v, 1)}</span>`; };

  const unit = (c, b) => [c.unit, ['город', 'города', 'городов'], ['страна', 'страны', 'стран']][b.lv || 0], ideas = x => x.map(i => i.wait ? idea(i) : `<div class="list">${idea(i)}</div>`).join('');
  // Друзья, место среди игроков и оформление приходят с сервера. Имена чужие, поэтому экранируем
  const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), skin = () => S.skin && Net.info?.perks.includes(S.skin) ? 'skin ' + S.skin : '';
  function friends() {
    const f = Net.info; if (!f) return ''; const L = [...f.friends.map(x => ({ n: esc(x.n), v: x.v })), { n: '<b>Вы</b>', v: E.netWorth(S), me: 1 }].sort((a, b) => b.v - a.v);
    return card('Друзья', `${f.friends.length ? `<div class="list">${L.map((x, i) => `<div class="item" style="min-height:52px;${x.me ? 'background:var(--soft)' : ''}"><b style="width:24px" class="${x.me ? '' : 'dim'}">${i + 1}</b><span class="g">${x.n}</span><b class="nw">${money(x.v)}</b></div>`).join('')}</div>` : '<p class="dim">Позовите друга, и вы увидите капитал друг друга.</p>'}${f.rank ? `<div class="facts">${fact('Ваше место среди всех игроков', `${loc(f.rank.place, 0)} из ${loc(f.rank.of, 0)}`)}</div>` : ''}${f.invite ? btn('Позвать друга', 'invite', {}, true, 'b full') : ''}`);
  }
  function skins() {
    const f = Net.info; if (!f || !(f.shop.length || f.perks.length)) return ''; const all = f.shop.length ? f.shop : [{ id: 'gold', n: 'Золотая карта', t: 'Золотое оформление счёта на главной' }, { id: 'black', n: 'Чёрная карта', t: 'Чёрное оформление счёта на главной' }].filter(x => f.perks.includes(x.id));
    return card('Оформление счёта', `<div class="list">${all.map(x => `<div class="item"><span class="g"><b>${x.n}</b><span class="sm dim">${x.t}</span></span>${f.perks.includes(x.id) ? btn(S.skin === x.id ? 'Снять' : 'Поставить', 'skin', { id: x.id }) : btn(x.stars + ' ⭐', 'stars', { id: x.id }, !paying, 'b')}</div>`).join('')}</div><p class="sm dim">Покупается за звёзды Телеграма. На доход в игре не влияет.</p>`);
  }
  let charts = {}, paying = false;
  function chart(id, data, days) {
    const lo = Math.min(...data), hi = Math.max(...data), k = hi - lo || hi * .01 || 1, n = Math.max(1, data.length - 1);
    charts[id] = { data, days };
    const pts = data.map((v, i) => `${(i / n * 100).toFixed(2)} ${(140 - (v - lo) / k * 130).toFixed(1)}`).join('L');
    return `<div class="chart" data-chart="${id}"><svg viewBox="0 0 100 150" preserveAspectRatio="none" aria-label="График: от ${money(data[0])} до ${money(data.at(-1))}"><path class="ar" d="M${pts}L100 150L0 150z"/><path class="ln" d="M${pts}"/></svg><div data-keep></div>
      <div class="row sb sm dim"><span>${span2(n * days)} назад</span><span class="nw">${money(lo)} – ${money(hi)}</span><span>сейчас</span></div></div>`;
  }
  const span2 = d => { d = Math.round(d); return d + NB + word(d, ['день', 'дня', 'дней']); };

  // ---------- экраны ----------
  const TABS = [['home', 'Главная', 'home0'], ['invest', 'Вложить', 'invest'], ['earn', 'Заработать', 'earn'], ['life', 'Жизнь', 'heart'], ['hist', 'История', 'list']];
  const top = (t, back) => `<header class="top">${back ? `<button class="rd" ${act('tab', { id: tab })} aria-label="Назад">${ic('back')}</button>` : ''}<h1>${t}</h1><span class="r"><b class="nw">${money(S.cash)}</b><br><span class="sm dim">на карте</span></span></header>`;
  const time = t => new Date(t).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  const op = x => row(dot(x.c), x.n + (x.k > 1 ? ` ×${x.k}` : ''), `${CAT[x.c][0]}, ${time(x.t)}`, `<span class="${x.v > 0 ? 'good' : ''}">${money(x.v, 1)}</span>`);
  const sum = o => Object.values(o).reduce((a, v) => a + v, 0);
  const goal = g => { const v = E.metric(S, g.k), ok = v >= g.v, m = g.k === 'net'; return `<div class="stack" style="gap:8px"><div class="row"><span class="g"><h3>${g.t}</h3><span class="sm dim">${ok ? 'Готово' : m ? `${money(v)} из ${money(g.v)}` : v + ' из ' + g.v + (g.k === 'taps' ? ' смен' : '')}. Награда ${money(g.r)}</span></span>${ok ? btn('Забрать', 'claim', { id: g.id }, true, 'b') : g.go ? btn('Перейти', 'go', { id: g.go }) : ''}</div>${bar(v / g.v)}</div>`; };
  function idea(x) {
    if (x.k === 'biz') { const c = E.by[x.id]; return x.wait ? `<div class="stack"><p><b>${c.n}${x.own ? ', расширение' : ''}</b>: ${money(x.q)}, принесёт около ${money(x.p)} в день. Осталось накопить ${money(x.q - S.cash)}.</p>${bar(S.cash / x.q)}${btn('Заработать', 'go', { id: 'earn' }, true, 'b full')}</div>` : row(dot('biz', x.id), x.own ? c.n + ': расширить' : 'Открыть: ' + c.n.toLowerCase(), `Окупится за ${span(x.q / x.p)}`, money(x.q), perDay(x.p), act('sheet', { k: 'biz', id: x.id })); }
    if (x.k === 'stock') return row(dot('stock', x.id), E.by[x.id].n, 'Акции продаются дешевле оценки', money(E.price(S, x.id)), `<span class="good">дешевле на ${pct(x.gap / (1 + x.gap), 0, 0)}</span>`, act('sheet', { k: 'asset', id: x.id }));
    const p = S.offers.find(o => o.id === x.id); return row(dot('realty'), p.k + ', ' + E.by[p.d].n, 'Продаётся дешевле оценки', money(p.ask), `<span class="good">дешевле на ${pct(x.gap, 0, 0)}</span>`, act('sheet', { k: 'offer', id: x.id }));
  }
  const PRODUCTS = () => { const f = E.flows(S), p = E.parts(S), n = Object.keys(S.biz).length, dv = D.STOCKS.reduce((a, c) => a + S.st[c.id].q * c.p * S.st[c.id].f * c.div / E.MONTH * (E.controls(S, c.id) ? { grow: 0, mid: 1, pay: 2 }[S.st[c.id].pol] : 1), 0);
    return [['biz', 'biz', 'Бизнес', 'Самый большой доход', p.biz, f.biz], ['realty', 'realty', 'Недвижимость', 'Аренда каждый день, цена растёт', p.realty, f.rent], ['st', 'stock', 'Акции', 'Доля в компаниях и дивиденды', p.stocks, dv], ['cr', 'crypto', 'Крипта', 'Большой риск, большие скачки', p.crypto, f.mine + f.stake],
      ['art', 'art', 'Искусство', 'Аукционы и мода на художников', p.art, f.extra.artrent || 0], ['sport', 'sport', 'Спортивные клубы', 'Свои матчи, болельщики, кубки', p.club, Object.keys(S.clubs).reduce((a, id) => a + (f.extra['club' + id] || 0), 0)], ['fund', 'fund', 'Свой фонд', 'Покупать компании на чужие деньги', p.fund, f.extra.fundfee || 0], ['team', 'team', 'Советники', 'Ведут дела вместо вас', 0, f.extra.team || 0]]; };

  const prod = ([id, c, t, d, v, y]) => row(dot(c), t, d, v ? money(v) : '', y ? perDay(y) : '', act('go', { id }));

  // Касса: забрать выручку можно с главной, из списка и из карточки
  const tillRow = id => { const v = E.tillOf(S, id), full = E.tillFull(S, id), cap = E.tillCap(S, id); return `<div class="item">${dot(id === 'rent' ? 'realty' : 'biz', id === 'rent' ? undefined : id)}<span class="g"><b>${id === 'rent' ? 'Аренда' : E.by[id].n}</b>${full ? `<span class="sm bad">${id === 'rent' ? 'Касса полна, аренда не идёт' : 'Касса полна, бизнес стоит'}</span>` : bar(cap ? v / cap : 0)}</span>${btn(money(v), 'collect', { id }, v >= .01, full ? 'b' : 'b2')}</div>`; };
  const tillList = () => [...Object.keys(S.biz), ...(S.props.some(p => E.propRent(S, p) > 0) || S.rt ? ['rent'] : [])].filter(id => E.tillOf(S, id) > 0 || E.tillCap(S, id) > 0).sort((a, b) => E.tillCap(S, b) - E.tillCap(S, a));
  const vip = () => S.vip ? `<section class="alert vip"><div class="row sb"><h2>${S.vip.n}</h2><b class="nw">${span(Math.max(0, S.vip.till - S.day))}</b></div><p>${E.by[S.vip.id].n}: клиент ждёт, заплатит сразу.</p>${btn('Взять ' + money(S.vip.v), 'vip', {}, true, 'b full')}</section>` : '';
  const boost = () => S.x2 > S.day ? card('Двойная прибыль', `<p>Все бизнесы зарабатывают вдвое больше ещё ${span(S.x2 - S.day)}.</p>${bar((S.x2 - S.day) / 60, 'var(--good)')}`) : Ads.on() && Object.keys(S.biz).length ? card('Двойная прибыль', `<p class="dim">Посмотрите ролик, и 10 минут все бизнесы будут зарабатывать вдвое больше.</p>${btn(Ads.ready() ? 'Смотреть ролик' : 'Следующий ролик через пару минут', 'adx2', {}, Ads.ready(), 'b full')}`) : '';
  function richest(nw) {
    const grow = 1 + S.day * .00004, L = D.RICH.map(t => ({ ...t, l: t.l.map(([n, v], i) => ({ n, v: v * grow * (1 + .05 * Math.sin(S.day / 40 + i * 2)) })) })), t = L.find(t => t.l.some(x => x.v > nw)) || L.at(-1);
    const list = [...t.l, { n: 'Вы', v: nw, me: 1 }].sort((a, b) => b.v - a.v), me = list.findIndex(x => x.me), from = Math.max(0, Math.min(list.length - 5, me - 3)), show = [...new Set([0, ...[0, 1, 2, 3, 4].map(i => from + i)])], k = L.indexOf(t);
    return card(t.n, `<div class="list">${show.map(i => { const x = list[i]; return `<div class="item" style="min-height:52px;${x.me ? 'background:var(--soft)' : ''}"><b style="width:24px" class="${x.me ? '' : 'dim'}">${i + 1}</b><span class="g">${x.me ? '<b>Вы</b>' : x.n}</span><b class="nw">${money(x.v)}</b></div>`; }).join('')}</div><p class="sm dim">${!me ? 'Вы богаче всех на свете.' : k < 2 ? `Обгоните всех, и откроется список ${L[k + 1].go}.` : 'Богаче этих людей никого нет.'}</p>`);
  }

  const V = {
    life: () => LU.life(),
    home() {
      const nw = E.netWorth(S), f = E.flows(S), p = E.parts(S), m = S.mon[0], inc = sum(m.in), out = sum(m.out), k = Math.max(inc, out, 1), inv = p.biz + p.stocks + p.crypto + p.realty + p.art + p.club + p.fund;
      const TL = tillList(), goals = E.openGoals(S), CS = Object.keys(S.biz).filter(id => S.biz[id].cs), ID = Object.keys(S.biz).filter(id => !S.biz[id].cs && Craft.idle(S, id)).sort((a, b) => E.caseUnit(S, b) - E.caseUnit(S, a)).slice(0, 3);
      return `<header class="top"><h1 style="font-size:20px">Капитал</h1><button class="rd" ${act('sheet', { k: 'gear' })} aria-label="Настройки">${ic('gear')}</button></header>
        <section class="hero ${skin()}"><span class="dim">Ваш капитал</span><span class="big">${money(nw)}</span><span>${perDay(f.total)}</span></section>
        <div class="quick">${[['earn', 'Заработать', 'go', { id: 'earn' }], ['invest', 'Вложить', 'go', { id: 'invest' }], ['safe', 'Вклад', 'sheet', { k: 'dep' }], ['loan', 'Кредит', 'sheet', { k: 'loan' }]].map(([i, t, a, o]) => `<button ${act(a, o)}><span>${ic(i)}</span><span>${t}</span></button>`).join('')}</div>
        ${vip()}
        ${TL.length ? card('Забрать выручку', `<div class="list">${TL.slice(0, 5).map(tillRow).join('')}</div>${TL.length > 5 ? more('Все кассы', 'go', { id: 'biz' }) : ''}`, `<b class="nw">${money(E.tills(S))}</b>`) : ''}
        ${boost()}
        ${CS.length ? card('Нужно ваше решение', `<div class="list">${CS.map(id => row(dot('biz', id), E.caseOf(S, id).t, E.by[id].n, '', '<span class="bad">выручка −25%</span>', act('sheet', { k: 'case', id }))).join('')}</div>`) : ''}
        ${card('Счета', `<div class="list">${row(dot('cash'), 'Карта', 'Свободные деньги', money(S.cash), '', act('go', { id: 'hist' }))}${row(dot('dep'), 'Вклад', `${pct(E.depRate(S), 0, 2)} за 30 дней`, money(S.dep), '', act('sheet', { k: 'dep' }))}${row(dot('stock', 'invest'), 'Вложения', 'Бизнес, дома, акции, искусство', money(inv), '', act('go', { id: 'invest' }))}${p.style ? row(dot('shop'), 'Вещи', E.statusRow(S)[1], money(p.style), '', act('go', { id: 'shop' })) : ''}${S.loan ? row(dot('loan'), 'Кредит', `${pct(E.loanRate(S), 0, 2)} за 30 дней`, `<span class="bad">${money(-S.loan)}</span>`, '', act('sheet', { k: 'loan' })) : ''}</div>`)}
        ${ID.length ? card('Можно заработать больше', `<div class="list">${ID.map(id => row(dot('biz', id), Craft.idle(S, id), E.by[id].n, '', '', act('sheet', { k: 'biz', id }))).join('')}</div>`) : ''}
        ${goals.length ? card('Цели', goals.map(goal).join('')) : ''}
        ${card('Куда вложить', ideas(E.ideas(S)), more('Все варианты', 'go', { id: 'invest' }))}
        ${card('Последние операции', S.tx.length ? `<div class="list">${S.tx.slice(0, 5).map(op).join('')}</div>` : '<p class="dim">Операций пока нет. Нажмите «Заработать», и здесь появится первая зарплата.</p>', S.tx.length ? more('Все', 'go', { id: 'hist' }) : '')}
        ${card('За этот месяц', `<div class="stack"><div><div class="row sb"><span>Доходы</span><b class="nw good">${money(inc, 1)}</b></div>${bar(inc / k, 'var(--good)')}</div><div><div class="row sb"><span>Траты</span><b class="nw">${money(-out)}</b></div>${bar(out / k, 'var(--ink)')}</div></div>`, more('Подробнее', 'go', { id: 'hist' }))}
        ${richest(nw)}${friends()}`;
    },
    invest() {
            const L = PRODUCTS(), all = L.reduce((a, x) => a + x[4], 0), day = L.reduce((a, x) => a + x[5], 0), ph = D.PHASES[S.phase];
      return top('Вложить') + card('', `<div><span class="dim">Уже вложено</span><div class="mid">${money(all)}</div>${perDay(day)}</div>`)
        + card('Выберите, во что', `<div class="list">${L.slice(0, 4).map(prod).join('')}</div>`) + card('Для больших денег', `<div class="list">${L.slice(4).map(prod).join('')}</div>`)
        + card('Советуем сейчас', ideas(E.ideas(S)))
        + card('Экономика: ' + ph.n.toLowerCase(), `<p>${ph.t}</p><div class="facts">${fact('Спрос в городе', `<span class="${tone(S.macro - 1)}">${pct(S.macro - 1, 1, 0)}</span>`)}${fact('Ставка вклада за 30 дней', pct(E.depRate(S), 0, 2))}${fact('Ставка кредита за 30 дней', pct(E.loanRate(S), 0, 2))}</div>`);
    },
    earn() {
      const j = D.JOBS[S.job + 1], fl = S.flip;
      return top('Заработать') + `<button class="work" ${act('work')}><span class="big">${money(E.tapPay(S), 1)}</span><span>${Object.keys(S.biz).length ? 'Одно нажатие, одна смена. Чем больше бизнес, тем дороже ваше время' : 'Нажимайте: одно нажатие, одна смена'}</span></button>`
        + card('Работа', `<div class="list">${row(dot('work'), D.JOBS[S.job].n, 'Ваша должность', money(D.JOBS[S.job].pay), '<span class="dim">за смену</span>')}${j ? row(dot('edu'), j.n, 'Следующая должность', money(j.pay), '<span class="dim">за смену</span>') : ''}</div>${j ? btn(`Выучиться за ${money(j.cost)}`, 'promote', {}, S.cash >= j.cost, 'b full') : ''}`)
        + card('Купить и перепродать', S.hold ? `<div><h3>${S.hold.n}</h3><p class="dim">Продаём, осталось ${span(S.hold.at - S.day)}. Куплено за ${money(S.hold.paid)}.</p></div>${bar(1 - (S.hold.at - S.day) / 1.5)}`
          : fl ? `<div class="facts">${fact('Предлагают', fl.n)}${fact('Просят', money(fl.ask))}${fact('Похожие продавались за', `${money(fl.lo)} – ${money(fl.hi)}`)}</div><div class="eq">${btn('Купить', 'flip', {}, S.cash >= fl.ask, 'b')}${btn('Торговаться', 'haggle')}${btn('Другое', 'noflip')}</div><p class="sm dim">Купленное продастся само через ${span(1.5)}. Продавец уступит с шансом ${pct(E.haggleChance(S), 0, 0)}, иначе уйдёт.</p>`
          : `<p class="dim">Ищем следующее предложение…</p>`);
    },
    hist() {
      const m = S.mon[0], cats = (o, c) => { const L = Object.entries(o).filter(x => x[1] >= .01).sort((a, b) => b[1] - a[1]); return L.length ? L.map(([k, v]) => `<div><div class="row sb"><span>${k === 'trade' ? (o === m.in ? 'Прибыль с продаж' : 'Убыток с продаж') : k === 'biz' && o === m.out ? 'Зарплаты и расходы бизнеса' : CAT[k][0]}</span><b class="nw">${money(v)}</b></div>${bar(v / L[0][1], c)}</div>`).join('') : '<p class="dim">Пока ничего</p>'; };
      const list = S.tx.filter(x => seg.hist === 'all' || (seg.hist === 'in') === x.v > 0), days = [], nd = t => { const d = new Date(t), n = new Date(), y = new Date(); y.setDate(y.getDate() - 1); return d.toDateString() === n.toDateString() ? 'Сегодня' : d.toDateString() === y.toDateString() ? 'Вчера' : d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }); };
      for (const x of list) { const n = nd(x.t); if (days.at(-1)?.[0] !== n) days.push([n, []]); days.at(-1)[1].push(x); }
      return top('История') + (S.nw.length > 3 ? card('Ваш капитал', chart('nw', [...S.nw, E.netWorth(S)], S.day / S.nw.length)) : '')
        + card('Доходы за месяц', `<div class="stack">${cats(m.in, 'var(--good)')}</div>`, `<b class="nw good">${money(sum(m.in), 1)}</b>`) + card('Траты за месяц', `<div class="stack">${cats(m.out, 'var(--ink)')}</div>${m.inv > 0 ? `<p class="sm dim">Ещё ${money(m.inv)} вы вложили. Это не траты: деньги превратились в имущество.</p>` : ''}`, `<b class="nw">${money(-sum(m.out))}</b>`)
        + segm('hist', [['all', 'Все'], ['in', 'Пришло'], ['out', 'Ушло']]) + (days.map(([n, L]) => card(n, `<div class="list">${L.map(op).join('')}</div>`)).join('') || card('', '<p class="dim">Операций пока нет.</p>'));
    },
  };
  // Разделы внутри «Вложить»
  const SUB = {
    shop() {
      const v = E.status(S), r = E.statusRow(S), nx = D.STATUS.find(x => x[0] > v);
      return top('Вещи', 1) + card(r[1], `${nx ? bar(v / nx[0]) + `<p class="dim">Ещё ${nx[0] - v} ${word(nx[0] - v, ['очко', 'очка', 'очков'])} статуса до «${nx[1]}»</p>` : ''}<p class="sm dim">Вещи дают статус. С ним легче торговаться и банк даёт больше в кредит. Соберёте весь набор, и выручка бизнесов вырастет на 4%.</p>`)
        + D.SHELVES.map(sh => card(sh.n, `<div class="shelf">${sh.it.map((it, i) => { const k = sh.id + i, own = S.items.includes(k); return `<div class="thing">${Thing(sh.id, i)}<div><b>${it[0]}</b><br><span class="sm ${own ? 'good' : 'dim'}">${own ? 'Ваше' : 'Статус +' + it[2]}</span></div>${own ? btn(sure === k ? 'Точно продать?' : `Продать за ${money(it[1] * .8)}`, 'itemsell', { id: k }) : btn(money(it[1]), 'item', { id: k }, S.cash >= it[1], 'b')}</div>`; }).join('')}</div>`, E.shelfFull(S, sh) ? '<b class="good">Собрано</b>' : '')).join('') + skins();
    },
    biz() {
      const own = D.BIZ.filter(b => S.biz[b.id]), nxt = D.BIZ.filter(b => !S.biz[b.id]);
      const TL = tillList(); return top('Бизнес', 1) + vip() + (TL.length ? card('Кассы', `<div class="list">${TL.map(tillRow).join('')}</div>`, `<b class="nw">${money(E.tills(S))}</b>`) : '') + (own.length ? card('Ваши', `<div class="list">${own.map(c => { const b = S.biz[c.id]; return row(dot('biz', c.id), c.n, b.cs ? `<span class="bad">${E.caseOf(S, c.id).t}</span>` : Craft.idle(S, c.id) ? `<span class="blue">${Craft.idle(S, c.id)}</span>` : (b.ramp ?? 1) < .99 ? `Набирает клиентов: ${pct(b.ramp, 0, 0)}` : `${b.n} ${word(b.n, unit(c, b))}, оценка ${loc(b.rating, 1)}`, money(E.bizValue(S, c.id)), perDay(E.bizFlow(S, c.id).profit), act('sheet', { k: 'biz', id: c.id })); }).join('')}</div>`) : '')
        + (nxt.length ? card('Можно открыть', `<div class="list">${nxt.map(c => row(dot('biz', c.id), c.n, `Окупится за ${span(c.cost / c.p)}`, money(c.cost), perDay(c.p), act('sheet', { k: 'biz', id: c.id }), S.cash < c.cost)).join('')}</div>`) : '')
        + card('Выгодные пары', `<p class="sm dim">Владейте обоими, и они помогут друг другу. Кнопка с ценой сливает их в одну компанию, и помощь удваивается.</p><div class="list">${D.LINKS.map((l, i) => { const q = E.linkOn(S, l) ? E.mergeCost(S, l) : 0; return `<div class="item">${dot('biz', l.a)}<span class="g"><b>${E.by[l.a].n} и ${E.by[l.b].n.toLowerCase()}</b><span class="sm dim">${l.t}${E.merged(S, l) ? ', удвоено' : ''}</span></span>${E.merged(S, l) ? '<b class="good">Слиты</b>' : q ? btn(money(q), 'merge', { id: i }, S.cash >= q) : ''}</div>`; }).join('')}</div>`);
    },
    st: () => top('Акции', 1) + assets(D.STOCKS, 'stock', E.parts(S).stocks, 'Купите 50% компании, и вы сами решите, куда идёт её прибыль.'),
    cr: () => top('Крипта', 1) + assets(D.COINS, 'crypto', D.COINS.reduce((a, c) => a + S.cr[c.id].q * E.price(S, c.id), 0), 'Цены скачут в разы. Не вкладывайте последнее.')
      + card('Майнинг', `<div class="facts">${fact('Машин работает', S.rigs)}${fact('Приносят', perDay(E.rigFlow(S)))}</div><p class="sm dim">Машины добывают биткоин и едят электричество. Если биткоин сильно подешевеет, они будут работать в убыток.</p><div class="eq">${btn('Купить за ' + money(E.rigCost(S)), 'rig', { v: 1 }, S.cash >= E.rigCost(S), 'b')}${btn('Купить 10', 'rig', { v: 10 }, S.cash >= E.rigCost(S))}${btn('Продать все', 'rigsell', {}, S.rigs > 0)}</div>`),
    realty() {
      const buy = seg.realty === 'buy', L = (buy ? S.offers : S.props).filter(p => !dist || p.d === dist);
      return top('Недвижимость', 1) + segm('realty', [['buy', 'Купить'], ['own', `Мои: ${S.props.length}`]])
        + (!buy && tillList().includes('rent') ? card('', `<div class="list">${tillRow('rent')}</div>`) : '')
        + `<div class="chips"><button ${act('dist', { id: '' })} aria-pressed="${!dist}">Все районы</button>${D.DIST.map(d => `<button ${act('dist', { id: d.id })} aria-pressed="${dist === d.id}">${d.n} <span class="dim">${money(E.meter(S, d.id))} за м²</span></button>`).join('')}</div>${dist ? `<p class="dim">${E.by[dist].about}</p>` : ''}`
        + card('', `<div class="list">${L.slice(0, 60).map(p => { const v = E.propValue(S, p); return row(dot('realty'), `${p.k}, ${loc(p.m, 0)}${NB}м²`, E.by[p.d].n + ', ' + (p.c > .85 ? 'хороший вид' : p.c > .6 ? 'нужен ремонт' : 'в плохом виде'), money(buy ? p.ask : v), buy ? (p.ask < v ? `<span class="good">дешевле оценки</span>` : `<span class="dim">дороже оценки</span>`) : p.fix ? `<span class="dim">ремонт ${span(p.fix - S.day)}</span>` : p.mode === 'off' ? '<span class="dim">пустует</span>' : p.mode === 'home' ? '<span class="dim">вы здесь живёте</span>' : perDay(E.propRent(S, p)), act('sheet', { k: buy ? 'offer' : 'prop', id: p.id }), buy && S.cash < p.ask); }).join('') || `<p class="item">${buy ? 'Сейчас здесь никто не продаёт. Новые объявления скоро появятся.' : 'Здесь у вас пока ничего нет.'}</p>`}</div>`)
        + (!buy && S.props.length ? card('Управляющий', `<p class="sm dim">Следит за домами, чтобы они не портились. Берёт 12% аренды.</p>${btn(S.props.every(p => p.man) ? 'Уволить' : 'Нанять для всех домов', 'manall', {}, true, 'b2 full')}`) : '');
    },
  };
  const assets = (L, c, worth, note) => card('', `<div><span class="dim">У вас на</span><div class="mid">${money(worth)}</div></div><p class="sm dim">${note}</p>`) + card('', `<div class="list">${L.map(x => { const a = E.book(S, x.id), P = E.price(S, x.id); return row(dot(c, x.id), x.n, a.q ? `У вас ${money(a.q * P)}` : x.sec || x.id, money(P), delta(P, a.h[0]) + ' <span class="dim">за месяц</span>', act('sheet', { k: 'asset', id: x.id })); }).join('')}</div>`);

  // ---------- карточки поверх экрана ----------
  const T = {
    biz(id) {
      const c = E.by[id], b = S.biz[id];
      if (!b) return [c.n, `<p>${c.about}</p><div class="facts">${fact('Открыть', money(c.cost))}${fact('Прибыль, когда раскрутится', 'около ' + money(c.p) + ' в день')}${fact('Окупится за', span2(c.cost / c.p))}${fact('Зависит от экономики', c.beta < .6 ? 'слабо' : c.beta < 1.2 ? 'средне' : 'сильно')}</div><p>Клиенты придут не сразу. Первые минуты бизнес работает в убыток, до ${money(c.p * .55)} в день, поэтому держите запас на карте.</p>${btn('Открыть за ' + money(c.cost), 'open', { id }, S.cash >= c.cost, 'b full')}`];
      const f = E.bizFlow(S, id), k = seg.grow === 'max' ? Math.max(1, E.growMax(S, id)) : seg.grow, g = E.growCost(S, id, k), ns = E.nextStep(b.n), tr = E.targetRate(b), free = c.ups.map((n, i) => [n, i]);
      return [c.n, `<div class="hero"><span class="big ${tone(f.profit)}">${money(f.profit, 1)}</span><span class="dim">прибыль в день</span></div>
        ${b.cs ? `<section class="alert"><h2>${E.caseOf(S, id).t}</h2><p>Пока вы не решите, выручка ниже на 25%.</p>${btn('Решить', 'sheet', { k: 'case', id }, true, 'b full')}</section>` : ''}
        ${(b.ramp ?? 1) < .995 ? `<section class="stack"><div class="row sb"><h2>Набирает клиентов</h2><b>${pct(b.ramp, 0, 0)}</b></div>${bar(b.ramp)}<p class="sm dim">Расходы уже полные, а клиенты ещё не все. Потом будет около ${money(E.bizFlow(S, id, true).profit)} в день.</p>${btn('Поработать здесь самому', 'help', { id }, true, 'b2 full')}</section>` : ''}
        ${b.md ? `<p class="${b.md.x < 1 ? 'bad' : 'good'}">Выручка ${pct(b.md.x - 1, 1, 0)} ещё ${span(b.md.till - S.day)}</p>` : ''}
        ${E.tillCap(S, id) > 0 ? `<section class="stack"><div class="row sb"><h2>Касса</h2><b class="nw">${money(E.tillOf(S, id))}</b></div>${bar(E.tillOf(S, id) / E.tillCap(S, id), E.tillFull(S, id) ? 'var(--bad)' : 'var(--good)')}<p class="sm dim">${E.tillFull(S, id) ? 'Касса полна, бизнес стоит и ждёт вас.' : `Помещается ${money(E.tillCap(S, id))}. Когда заполнится, бизнес остановится.`}</p>${btn('Забрать', 'collect', { id }, E.tillOf(S, id) >= .01, 'b full')}</section>` : ''}
        ${CU.panel(id)}
        ${(b.lv || 0) < 2 ? `<section class="stack"><h2>${b.lv ? 'На весь мир' : 'На всю страну'}</h2>${E.canLevel(S, id) ? `<p>Начнёте с ${E.LV0} ${b.lv ? 'стран' : 'городов'} вместо ${b.n} ${word(b.n, unit(c, b))}. Каждый ${b.lv ? 'новый рынок' : 'город'} приносит в ${E.LVP} раз больше. Команда и улучшения останутся.</p>${btn('Выйти за ' + money(E.levelCost(S, id)), 'level', { id }, S.cash >= E.levelCost(S, id), 'b full')}` : `<p class="sm dim">Откроется, когда будет ${E.LVN} ${word(E.LVN, unit(c, b))}. Обойдётся в ${money(E.levelCost(S, id))}.</p>${bar(b.n / E.LVN)}`}</section>` : ''}
        <div class="facts">${fact('Выручка в день', money(f.revenue))}${fact('Зарплаты и расходы в день', money(-f.cost))}${fact('Оценка клиентов', loc(b.rating, 1) + ' из 5')}</div>
        <section class="stack"><div class="row sb"><h2>${b.n} ${word(b.n, unit(c, b))}</h2>${ns ? `<span class="sm dim r">На ${ns} вырастет общий доход</span>` : ''}</div>${segm('grow', [[1, '+1'], [10, '+10'], ['max', 'На все']])}${btn(`Добавить ${k} за ${money(g)}`, 'grow', { id, v: k }, S.cash >= g, 'b full')}</section>
        <section class="stack"><h2>Цены для клиентов</h2><div class="seg">${Object.entries(E.PRICE).map(([v, p]) => `<button ${act('price', { id, v })} aria-pressed="${b.price === v}">${p.n}</button>`).join('')}</div><p class="sm dim">Сейчас в экономике ${D.PHASES[S.phase].n.toLowerCase()}. ${S.macro < .97 ? 'Люди экономят, лучше работают низкие цены.' : S.macro > 1.04 ? 'Люди тратят охотно, можно поднять цены.' : 'Спрос обычный, средние цены в самый раз.'}${Math.abs(tr - b.rating) > .15 ? ` Оценка клиентов ${tr > b.rating ? 'растёт' : 'падает'} до ${loc(tr, 1)}.` : ''}</p></section>
        <section class="stack"><div class="row sb"><h2>Директор</h2>${btn(b.dir ? 'Уволить' : 'Нанять', 'dir', { id })}</div><p class="sm dim">${b.dir ? 'Все проблемы решает без вас и берёт' : 'Сейчас всё решаете вы. Директор снимет с вас проблемы и возьмёт'} 12% прибыли. ${b.dir ? 'Касса при нём втрое больше, но забирать её всё равно вам.' : 'Касса при нём втрое больше.'}</p></section>
        <section class="stack"><h2>Улучшить</h2><div class="list">
          <div class="item"><span class="g"><b>Команда, уровень ${b.team} из 5</b><span class="sm dim">Клиенты довольнее, зарплаты выше</span></span>${b.team < 5 ? btn(money(E.teamCost(S, id)), 'team', { id }, S.cash >= E.teamCost(S, id)) : '<b class="good">Лучшая</b>'}</div>
          <div class="item"><span class="g"><b>Реклама</b><span class="sm dim">Выручка +30% на ${span(20)}</span></span>${b.ad > S.day ? `<b class="good nw">ещё ${span(b.ad - S.day)}</b>` : btn(money(E.adCost(S, id)), 'ad', { id }, S.cash >= E.adCost(S, id))}</div>
          ${free.map(([n, i]) => { const u = b.ups.includes(i), q = E.upCost(id, i, b); return `<div class="item"><span class="g"><b>${n}</b><span class="sm dim">${D.UPS[i].t}</span></span>${u ? '<b class="good">Есть</b>' : btn(money(q), 'up', { id, v: i }, S.cash >= q)}</div>`; }).join('')}</div></section>
        ${btn(sure === id ? `Точно продать за ${money(E.bizValue(S, id))}?` : `Продать бизнес за ${money(E.bizValue(S, id))}`, 'bizsell', { id }, true, sure === id ? 'b red full' : 'b2 full')}`];
    },
    case(id) {
      const q = done?.id === id ? done : null, c = q ? q.c0 : E.caseOf(S, id); if (!c) return ['Всё решено', `<p>Здесь больше ничего не горит.</p>${btn('Закрыть', 'close', {}, true, 'b full')}`];
      if (q) { const r = q.r, L = [r.c && `Потратили ${money(r.c)}`, r.g && `Заработали ${money(r.g)}`, r.r && `Оценка клиентов ${r.r > 0 ? '+' : '−'}${loc(Math.abs(r.r), 1)}`, r.m && `Выручка ${pct(r.m[0] - 1, 1, 0)} на ${span(r.m[1])}`].filter(Boolean); return [c.t, `<div class="hero"><span class="mid ${r.luck === false ? 'bad' : 'good'}">${r.luck === null ? 'Решено' : r.luck ? 'Получилось!' : 'Не получилось'}</span></div><p>Вы выбрали: ${q.name.toLowerCase()}.</p>${L.length ? `<div class="stack" style="gap:6px">${L.map(x => `<b>${x}</b>`).join('')}</div>` : '<p>Обошлось без потерь.</p>'}${btn('Готово', 'close', {}, true, 'b full')}`]; }
      const u = E.caseUnit(S, id), say = x => [x.c && `заплатить ${money(x.c * u)}`, x.g && `заработать ${money(x.g * u)}`, x.r && `оценка ${x.r > 0 ? '+' : '−'}${loc(Math.abs(x.r), 1)}`, x.m && `выручка ${pct(x.m[0] - 1, 1, 0)} на ${span(x.m[1])}`].filter(Boolean).join(', ') || 'без потерь', up = t => t[0].toUpperCase() + t.slice(1);
      return [c.t, `<p>${c.d}</p><p class="sm dim">${E.by[id].n}. На карте ${money(S.cash)}.</p><div class="stack">${c.o.map(([t, e], k) => `<button class="opt" ${act('solve', { id, v: k })} ${(e.c || 0) * u > S.cash ? 'disabled' : ''}><b>${t}</b><span class="sm dim">${e.p ? `Шанс ${pct(e.p, 0, 0)}: ${say(e.ok)}. Иначе ${say(e.no)}` : up(say(e))}</span></button>`).join('')}</div>`];
    },
    asset(id) {
      const c = E.by[id], a = E.book(S, id), P = E.price(S, id), st = !!S.st[id], sh = E.share(S, id), worth = a.q ? E.quote(S, id, -a.q).total : 0, pr = worth - a.cost, full = sh >= E.maxShare(S, id) - 1e-6, y = seg.chart === 'y', fair = st ? a.an * c.p / P - 1 : 0;
      return [c.n, `<div class="row sb"><span class="mid">${money(P)}</span>${segm('chart', [['h', '30 дней'], ['y', 'Год']])}</div>${chart(id, [...(y ? a.y : a.h), P], y ? 4 : .5)}<p>${c.about}</p>
        ${a.q ? `<div class="facts">${fact('У вас', qty(a.q) + (st ? ' шт.' : ' ' + id))}${fact('Можно продать за', money(worth))}${fact('Средняя цена покупки', money(a.cost / a.q))}${fact('Результат', `<span class="${tone(pr)}">${money(pr, 1)} (${pct(pr / a.cost, 1)})</span>`)}</div>` : ''}
        <div class="facts">${fact(st ? 'Вся компания стоит' : 'Все монеты стоят', money(P * E.supply(id)))}${st ? fact('Дивиденды за 30 дней', money(c.p * a.f * c.div * (E.controls(S, id) ? { grow: 0, mid: 1, pay: 2 }[a.pol] : 1)) + ' на акцию') + fact('Мнение аналитиков', Math.abs(fair) < .06 ? 'цена честная' : fair > 0 ? `<span class="good">недооценена на ${pct(fair, 0, 0)}</span>` : `<span class="bad">переоценена на ${pct(-fair, 0, 0)}</span>`) + fact('Ваша доля', pct(sh, 0, 2)) : ''}</div>
        <section class="stack"><h2>Купить на часть наличных</h2><div class="eq">${[.1, .25, .5, 1].map(v => btn(v === 1 ? 'Всё' : pct(v, 0, 0), 'buy', { id, v }, S.cash > .01 && !full, 'b')).join('')}</div>${full ? `<p class="sm dim">${st ? 'Компания уже целиком ваша.' : 'Больше 20% всех монет купить нельзя.'}</p>` : ''}<h2>Продать</h2><div class="eq">${[.25, .5, 1].map(v => btn(v === 1 ? 'Всё' : pct(v, 0, 0), 'sell', { id, v }, a.q > 0)).join('')}</div><p class="sm dim">Комиссия ${E.perk(S, 'fin') ? '0,15' : '0,3'}%. Крупная сделка заметно двигает цену.</p></section>
        ${st ? `<section class="stack"><h2>Контроль</h2>${E.controls(S, id) ? `<div class="seg">${Object.entries(D.POLICY).map(([v, p]) => `<button ${act('pol', { id, v })} aria-pressed="${a.pol === v}">${p.n}</button>`).join('')}</div><p class="sm dim">${D.POLICY[a.pol].t}.</p>` : `${bar(sh / .5)}<p class="sm dim">Соберите 50% акций, и вы сами решите, куда идёт прибыль. До контроля не хватает примерно ${money(E.quote(S, id, (.5 - sh) * E.supply(id)).total)}.</p>`}</section>${E.controls(S, id) ? LU.board(id) : ''}` : ''}`];
    },
    offer(id) {
      const p = S.offers.find(o => o.id == id); if (!p) return ['Объявление снято', '<p>Этот объект уже купили. Загляните в список, там появятся новые.</p>'];
      const v = E.propValue(S, p), best = { ...p, c: 1, mode: 'long' };
      return [`${p.k}, ${loc(p.m, 0)}${NB}м²`, `<p>${E.by[p.d].n}, ${p.a}. ${E.by[p.d].about}</p><div class="facts">${fact('Просят', money(p.ask))}${fact('Оценка', money(v))}${fact('Состояние', pct(p.c, 0, 0))}${fact('Ремонт обойдётся в', money(E.fixCost(S, p)))}${fact('Стоимость после ремонта', money(E.propValue(S, best)))}${fact('Аренда после ремонта', money(E.propRent(S, best), 1) + ' в день')}</div><p class="sm dim">Объявление висит ещё ${span(p.till - S.day)}.</p>${btn('Купить за ' + money(p.ask), 'prop', { id }, S.cash >= p.ask, 'b full')}`];
    },
    prop(id) {
      const p = S.props.find(o => o.id == id); if (!p) return ['Объект продан', '<p>Он больше не ваш.</p>'];
      const v = E.propValue(S, p), q = E.fixCost(S, p), pr = v * E.SALE - p.paid;
      return [`${p.k}, ${loc(p.m, 0)}${NB}м²`, `<p>${E.by[p.d].n}, ${p.a}</p><div class="facts">${fact('Стоит сейчас', money(v))}${fact('Вложено', money(p.paid))}${fact('Аренда в день', money(E.propRent(S, p), 1))}${fact('Состояние', pct(p.c, 0, 0))}</div>${bar(p.c)}
        <section class="stack"><h2>Что с ним делать</h2><div class="seg">${[['long', 'Сдать надолго'], ['day', 'Посуточно'], ['home', 'Жить самому'], ['off', 'Ничего']].map(([m, t]) => `<button ${act('mode', { id, v: m })} aria-pressed="${p.mode === m}">${t}</button>`).join('')}</div><p class="sm dim">Посуточно выходит дороже, особенно у туристов, но жильё изнашивается втрое быстрее и в спад часто пустует.</p></section>
        <section class="stack"><div class="row sb"><h2>Ремонт</h2>${p.fix ? `<b>Осталось ${span(p.fix - S.day)}</b>` : p.c > .995 ? '<b class="good">Всё новое</b>' : btn('Сделать за ' + money(q), 'fix', { id }, S.cash >= q, 'b')}</div><p class="sm dim">Длится ${span(E.REPAIR)}. Всё это время дом не сдаётся и не продаётся.</p>${S.biz.build ? '<p class="sm good">Своя стройкомпания делает на 35% дешевле.</p>' : ''}</section>
        <section class="stack"><div class="row sb"><h2>Управляющий</h2>${btn(p.man ? 'Уволить' : 'Нанять', 'man', { id })}</div><p class="sm dim">Берёт 12% аренды, зато дом не изнашивается, даже пока вас нет.</p></section>
        ${btn(p.fix ? 'Продать можно после ремонта' : `Продать за ${money(v * E.SALE)} (${money(pr, 1)})`, 'propsell', { id }, !p.fix, 'b2 full')}`];
    },
    dep: () => ['Вклад', `<div class="hero"><span class="big">${money(S.dep)}</span>${perDay(S.dep * E.depRate(S) / E.MONTH)}</div><p>Самый спокойный способ: деньги не пропадут и понемногу растут, но бизнес принесёт больше. Снять можно в любой момент.</p><div class="facts">${fact('Ставка за 30 дней', pct(E.depRate(S), 0, 2))}${fact('На карте', money(S.cash))}</div><section class="stack"><h2>Положить с карты</h2><div class="eq">${[.25, .5, 1].map(v => btn(v === 1 ? 'Всё' : pct(v, 0, 0), 'dep', { v }, S.cash >= 1, 'b')).join('')}</div>${btn('Снять всё на карту', 'dep', { v: -1 }, S.dep > 0, 'b2 full')}</section>`],
    loan: () => { const l = Math.max(0, E.loanLimit(S) - S.loan); return ['Кредит', `<div class="hero"><span class="big">${money(S.loan)}</span><span class="dim">вы должны</span></div><p>Каждые 30 дней банк списывает с карты десятую часть долга. Платите вовремя, и дадут больше и дешевле. Не хватит денег, будет штраф, а история испортится.</p><div class="facts">${fact('Можно взять ещё', money(l))}${fact('Ставка за 30 дней', pct(E.loanRate(S), 0, 2))}${fact('Кредитная история', loc(S.credit, 0) + ' из 100')}${S.loan ? fact('Проценты', perDay(-S.loan * E.loanRate(S) / E.MONTH)) + fact('Платёж через ' + span(S.payAt - S.day), money(E.loanPay(S))) : ''}</div><section class="stack"><h2>Взять</h2><div class="eq">${[.25, .5, 1].map(v => btn(money(l * v), 'loan', { v }, l > 1, 'b')).join('')}</div>${btn('Погасить с карты', 'repay', {}, S.loan > 0 && S.cash > 0, 'b2 full')}</section>${E.broke(S) ? `<section class="alert"><h2>Долг больше всего, что у вас есть</h2><p>Можно выкарабкаться самому или объявить себя банкротом: банк заберёт всё имущество и спишет долг. Семья и цели останутся.</p>${btn(sure === 'broke' ? 'Точно начать с нуля?' : 'Объявить банкротство', 'bankrupt', {}, true, 'b red full')}</section>` : ''}`]; },
    gear() {
      const st = { ok: 'Прогресс сохраняется в облаке. На другом устройстве игра продолжится с того же места.', wait: 'Подключаемся к облаку. Пока прогресс хранится в этом браузере.', none: 'Облако недоступно. Прогресс хранится только в этом браузере.', fail: 'Последнее сохранение в облако не прошло. Копия в этом браузере есть, попробуем ещё раз.' }[Save.state];
      return ['Настройки', `<p>${st}</p><div class="facts">${fact('Прошло дней в игре', loc(S.day, 0))}${fact('Один день длится', E.DAY + NB + 'секунд')}${fact('Без вас город живёт', `до ${E.OFFLINE_H} часов, в ${E.SLOW} раз медленнее`)}${fact('Заработано всего', money(S.stats.earned))}${fact('Лучший капитал', money(S.peak))}</div>
        ${btn(sure === 'reset' ? 'Стереть всё и начать заново?' : 'Начать заново', 'reset', {}, true, sure === 'reset' ? 'b red full' : 'b2 full')}<p class="sm dim">Это игра. Деньги, компании, люди и цены вымышлены.</p>`];
    },
    back(r) { return ['С возвращением', `<div class="hero"><span class="big ${tone(r.till)}">${money(r.till, 1)}</span><span class="dim">накопилось в кассах, пока вас не было</span></div>${r.full ? `<p>${r.full} ${word(r.full, ['касса заполнилась, и бизнес остановился', 'кассы заполнились, и бизнесы остановились', 'касс заполнились, и бизнесы остановились'])}. Заберите выручку, чтобы всё снова заработало.</p>` : ''}<div class="facts">${fact('На карте изменилось', money(r.cash, 1))}${r.divs ? fact('Из них дивиденды', money(r.divs, 1)) : ''}${r.loan > 0 ? fact('Долг вырос на', money(r.loan)) : ''}${fact('Прошло дней в игре', Math.round(r.days))}</div>${Ads.on() && r.till > 0 && !r.twice ? btn('Удвоить выручку за ролик', 'adback', {}, Ads.ready(), 'b full') + btn('Продолжить', 'close', {}, true, 'b2 full') : btn('Продолжить', 'close', {}, true, 'b full')}`]; },
  };

  // ---------- отрисовка ----------
  function morph(a, b) { // приводит детей узла a к виду b, не трогая совпавшие узлы
    const x = [...a.childNodes], y = [...b.childNodes];
    y.forEach((n, i) => {
      const o = x[i]; if (!o) return a.append(n);
      if (o.nodeType !== n.nodeType || o.nodeName !== n.nodeName) return o.replaceWith(n);
      if (o.nodeType !== 1) { if (o.data !== n.data) o.data = n.data; return; }
      if (o.hasAttribute('data-keep')) return;
      for (const t of [...o.attributes]) if (!n.hasAttribute(t.name)) o.removeAttribute(t.name);
      for (const t of n.attributes) if (o.getAttribute(t.name) !== t.value) o.setAttribute(t.name, t.value);
      morph(o, n);
    });
    x.slice(y.length).forEach(n => n.remove());
  }
  const put = (el, html) => { const t = document.createElement('template'); t.innerHTML = html; morph(el, t.content); };
  let opener = null, done = null;
  function render() {
    if (!S) return;
    put($('#nav'), `<div>${TABS.map(([k, t, i]) => `<button ${act('tab', { id: k })} ${tab === k ? 'aria-current="page"' : ''}>${ic(i === 'home0' ? 'realty' : i)}<span>${t}</span></button>`).join('')}</div>`);
    put($('#view'), (sub ? SUB[sub] : V[tab])());
    const L = $('#layer');
    if (paused) put(L, `<div class="shade"><div class="sheet" role="dialog" aria-modal="true" aria-label="Игра на паузе"><div class="bar0"><h2>Вы играете на другом устройстве</h2></div><p>Здесь игра на паузе, чтобы сохранения не перепутались.</p>${btn('Продолжить здесь', 'resume', {}, true, 'b full')}</div></div>`);
    else if (away) put(L, `<div class="shade"><div class="sheet" role="dialog" aria-modal="true" aria-label="Вы отошли"><div class="bar0"><h2>Вы отошли</h2></div><p>Бизнес работает, пока хозяин рядом. Без вас время идёт в ${E.SLOW} раз медленнее.</p>${btn('Я здесь', 'here', {}, true, 'b full')}</div></div>`);
    else if (sheet) { const [t, h] = T[sheet.k](sheet.id); put(L, `<div class="shade" data-a="shade"><div class="sheet" role="dialog" aria-modal="true" aria-label="${t}"><div class="bar0"><h2 class="g">${t}</h2><button class="rd" data-a="close" aria-label="Закрыть">${ic('x')}</button></div>${h}</div></div>`); }
    else if (L.firstChild) L.textContent = '';
    TG.showBack(!paused && !!(sheet || sub || tab !== 'home'), () => { sheet ? close() : (go(sub ? tab : 'home'), render()); });
    $('#app').inert = !!(paused || away || sheet); document.body.style.overflow = paused || away || sheet ? 'hidden' : '';
  }
  function open(k, id) { done = null; opener = document.activeElement; sheet = { k, id }; sure = null; $('#layer').textContent = ''; render(); $('#layer .rd')?.focus({ preventScroll: true }); }
  function close() { Life.bidStop(S); sheet = null; sure = null; render(); opener?.isConnected && opener.focus?.({ preventScroll: true }); }
  const fx = k => TG.buzz(k);
  function toast(t, snd) { const e = document.createElement('div'); e.className = 'toast'; e.textContent = t; const box = $('#toasts'); box.append(e); while (box.children.length > 1) box.firstChild.remove(); setTimeout(() => e.remove(), 2800); if (snd) fx(snd); }
  function go(t, s = null) { tab = t; sub = s; sure = null; $('#view').textContent = ''; scrollTo(0, 0); }

  // ---------- действия ----------
  const ask = (k, f) => { if (sure === k) { sure = null; f(); } else sure = k; }, prop = id => S.props.find(p => p.id == id), ok = (r, t) => { if (!r) return; fx('buy'); if (t) toast(t); };
  const A = {
    tab: d => go(d.id), go: d => V[d.id] ? go(d.id) : go(SUBS[tab]?.includes(d.id) ? tab : Object.keys(SUBS).find(k => SUBS[k].includes(d.id)), d.id), seg: d => { seg[d.k] = d.k === 'bet' || (d.k === 'grow' && d.v !== 'max') ? +d.v : d.v; }, dist: d => { dist = d.id || null; },
    sheet: d => open(d.k, d.id), close, claim: d => { const v = E.claim(S, d.id); if (v) toast('Награда ' + money(v, 1), 'money'); },
    work: (d, e) => { const v = E.work(S); if (S.lucky) toast('Удачная смена: в 10 раз больше!', 'money'); pop(e, v); fx('tap'); },
    promote: () => ok(E.promote(S), 'Новая должность: ' + D.JOBS[S.job].n.toLowerCase()), flip: () => ok(E.takeFlip(S)), noflip: () => E.dropFlip(S), haggle: () => { const r = E.haggle(S); toast(r ? 'Уступили: теперь ' + money(S.flip.ask) : 'Продавец отказался и ушёл', r ? 'buy' : 'no'); },
    dep: d => ok(E.deposit(S, d.v < 0 ? -S.dep : S.cash * d.v), d.v < 0 ? 'Деньги на карте' : 'Деньги на вкладе'), loan: d => ok(E.borrow(S, (E.loanLimit(S) - S.loan) * d.v), 'Кредит зачислен на карту'), repay: () => ok(E.repay(S, S.loan), S.loan ? 'Часть долга погашена' : 'Кредит погашен'),
    open: d => ok(E.openBiz(S, d.id), E.by[d.id].n + ': открыто'), grow: d => ok(E.growBiz(S, d.id, +d.v)), price: d => { S.biz[d.id].price = d.v; }, team: d => ok(E.teamBiz(S, d.id)), ad: d => ok(E.adBiz(S, d.id)), up: d => ok(E.upBiz(S, d.id, +d.v)),
    invite: () => TG.share(Net.info.invite, 'Строю своё состояние в «Капитале». Посмотрим, кто богаче?'),
    skin: d => { S.skin = S.skin === d.id ? '' : d.id; fx('tap'); },
    stars: d => { paying = true; const end = () => { paying = false; render(); }; Net.buy(d.id, r => { if (r) S.skin = d.id; end(); toast(r ? 'Спасибо! Оформление уже на главной' : r === null ? 'Оплата прошла, оформление появится через минуту' : 'Покупка отменена', r ? 'money' : 'no'); }).catch(() => { end(); toast('Не получилось открыть оплату, попробуйте позже', 'no'); }); },
    collect: (d, e) => { const v = E.collect(S, d.id); if (v) { pop(e, v); fx('buy'); } }, vip: () => { const v = E.takeVip(S); if (v) { fx('money'); toast('Клиент доволен: ' + money(v, 1)); } },
    adx2: () => ad(() => { S.x2 = Math.max(S.day, S.x2 || 0) + 60; toast('Двойная прибыль на 10 минут', 'money'); }),
    adback: () => ad(() => { const r = sheet?.k === 'back' && sheet.id; if (!r || r.twice) return; r.twice = 1; E.kit.earn(S, r.till, 'Удвоение выручки за ролик', 'biz'); toast('Ещё ' + money(r.till), 'money'); }),
    craft: d => CU.run(d), level: d => ok(E.levelUp(S, d.id), E.by[d.id].n + ': ' + (S.biz[d.id].lv > 1 ? 'теперь весь мир' : 'теперь вся страна')), merge: d => ok(E.merge(S, D.LINKS[d.id]), 'Теперь это одна компания'),
    solve: d => { const c0 = E.caseOf(S, d.id), r = E.solve(S, d.id, +d.v); if (r) { done = { id: d.id, c0, r, name: c0.o[d.v][0] }; fx(r.luck === false ? 'no' : 'buy'); } }, dir: d => ok(1, E.setDir(S, d.id) ? 'Директор принят' : 'Директор уволен'), help: d => { if (E.help(S, d.id)) fx('tap'); },
    bizsell: d => ask(d.id, () => { toast('Продано за ' + money(E.sellBiz(S, d.id)), 'money'); close(); }),
    buy: d => { const r = E.buyAsset(S, d.id, S.cash * d.v); if (r) toast(`Куплено на ${money(r.c)}`, 'buy'); }, sell: d => { const r = E.sellAsset(S, d.id, +d.v); if (r) toast(`Продано за ${money(r.c)}. ${r.profit < 0 ? 'Убыток' : 'Прибыль'} ${money(Math.abs(r.profit))}`, r.profit < 0 ? 'no' : 'money'); }, pol: d => { S.st[d.id].pol = d.v; },
    rig: d => ok(E.buyRig(S, +d.v)), rigsell: () => ok(E.sellRigs(S)),
    prop: d => { if (E.buyProp(S, +d.id)) { toast('Теперь это ваше', 'buy'); sheet = { k: 'prop', id: d.id }; $('#layer').textContent = ''; } }, fix: d => ok(E.fixProp(S, +d.id)), mode: d => { if (d.v === 'home') for (const p of S.props) if (p.mode === 'home') p.mode = 'long'; prop(d.id).mode = d.v; }, man: d => { const p = prop(d.id); p.man = !p.man; },
    manall: () => { const v = !S.props.every(p => p.man); S.props.forEach(p => p.man = v); }, propsell: d => { const r = E.sellProp(S, +d.id); if (!r) return; toast(`Продано. ${r.profit < 0 ? 'Убыток' : 'Прибыль'} ${money(Math.abs(r.profit))}`, r.profit < 0 ? 'no' : 'money'); close(); },
    item: d => ok(E.buyItem(S, d.id), 'Теперь это ваше'), itemsell: d => ask(d.id, () => ok(E.sellItem(S, d.id))),
    bankrupt: () => ask('broke', () => { E.bankrupt(S); toast('Долг списан. Начинаем заново', 'no'); sheet = null; go('home'); }),
    reset: () => ask('reset', () => { S = E.fill(E.newGame()); sheet = null; go('home'); save(true); }),
    here: () => wake(),
    resume: () => { S = E.fill(paused); paused = null; away = 0; touched = Date.now(); back(); save(true); },
  };
  const SUBS = { invest: ['biz', 'realty', 'st', 'cr', 'art', 'sport', 'fund', 'team'], life: ['fun', 'fam', 'sport', 'cas', 'shop'] };
  const LU = LifeUI({ money, pct, loc, tone, span, word, card, row, dot, btn, act, fact, bar, segm, seg, top, perDay, chart, ic, toast, fx, open, close, render, ask, save, show(k, id) { sheet = { k, id }; $('#layer').textContent = ''; }, get S() { return S; }, get sure() { return sure; }, get sheet() { return sheet; } });
  const CU = CraftUI({ money, pct, loc, tone, span, btn, act, fact, bar, word, seg, toast, fx, get S() { return S; } });
  Object.assign(SUB, LU.SUB); Object.assign(T, LU.T); Object.assign(A, LU.A);
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-a]'); if (!el || !S || el.disabled) return; const d = el.dataset;
    if (d.a === 'shade') { if (e.target === el) close(); return; }
    if (!['bizsell', 'itemsell', 'reset', 'bankrupt', ...LU.ASK].includes(d.a)) sure = null;
    A[d.a](d, e); render(); if (!['tab', 'go', 'seg', 'sheet', 'close', 'dist', 'work'].includes(d.a)) save();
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
  // Никто не трогает экран три минуты: мир замедляется так же, как при закрытой игре
  const AWAY = 180000; let away = 0, touched = Date.now();
  for (const k of ['pointerdown', 'keydown', 'wheel', 'touchmove']) addEventListener(k, () => { touched = Date.now(); }, { passive: true, capture: true });
  function wake() { if (!away) return; S.saved = away; away = 0; touched = Date.now(); back(); render(); }
  function pop(e, v) { const p = document.createElement('span'), b = e.target.closest('button').getBoundingClientRect(); p.className = 'pop'; p.textContent = money(v, 1); p.style.left = (e.clientX || b.left + b.width / 2) - 24 + 'px'; p.style.top = (e.clientY || b.top + 30) - 34 + 'px'; document.body.append(p); setTimeout(() => p.remove(), 700); }
  async function ad(give) { const r = await Ads.show(); touched = Date.now(); if (r) give(); else toast(r === null ? 'Сейчас роликов нет, попробуйте позже' : 'Ролик не досмотрен, награды нет', 'no'); render(); if (r) save(true); }
  function save(now) { if (!S || paused) return; S.saved = away || Date.now(); S.peak = Math.max(S.peak, E.netWorth(S)); Save.keep(S); Save.push(S, now); }
  function back() { const r = E.catchUp(S); last = Date.now(); if (r && r.sec > 300) open('back', r); }
  function loop() {
    if (!S || paused || away) { last = Date.now(); return; }
    const gone = (Date.now() - last) / 1000; if (gone > 90) touched = Date.now(); // игру сворачивали, это покажет back()
    if (Date.now() - touched > AWAY && !document.hidden) { away = last; save(true); return render(); }
    if (gone > 90) { S.saved = last; back(); }
    else for (let n = Math.floor(gone); n-- > 0; last += 1000) for (const m of E.tick(S, 1 / E.DAY)) LU.say(m) || CU.say(m) ? toast(...(LU.say(m) || CU.say(m))) : m.k === 'vip' ? toast(`${m.n}: ${E.by[m.id].n}, ждёт на главной`, 'buy') : m.k === 'case' ? toast(`${m.n}: ${m.t.toLowerCase()}`, 'no') : m.k === 'late' ? toast(`Не хватило на платёж по кредиту. Штраф ${money(m.v)}`, 'no') : m.k === 'fix' ? toast(m.n + ': ремонт закончен') : toast(m.k === 'div' ? 'Пришли дивиденды ' + money(m.v, 1) : `${m.n}: продано. ${m.v < 0 ? 'Убыток' : 'Прибыль'} ${money(Math.abs(m.v))}`, m.v < 0 ? 'no' : 'money');
    render();
  }
  let beat = 0; setInterval(() => { loop(); if (++beat % 5 === 0) save(); }, 1000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(true); else loop(); });
  addEventListener('pagehide', () => save(true));

  function start(s) { S = E.fill(s || E.newGame()); Life.bidStop(S); back(); render(); }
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
