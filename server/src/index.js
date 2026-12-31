// Сервер «Капитала»: проверяет, что игрок настоящий, хранит копию сохранения, считает рейтинг и возвраты, ведёт друзей и покупки.
// Капитал сервер считает сам, тем же движком, что и игра: присланному числу он не верит.
import { DurableObject } from 'cloudflare:workers';
import Engine from '../../js/engine.js';
import { check, hex, hmac, plausible, DAY, dayOf } from './rules.js';

// Продаём только внешний вид. Игровые деньги за настоящие не продаются никогда: иначе казино в игре стало бы азартной игрой на деньги.
export const GOODS = { gold: { n: 'Золотая карта', t: 'Золотое оформление счёта на главной', stars: 150 }, black: { n: 'Чёрная карта', t: 'Чёрное оформление счёта на главной', stars: 350 } };
const MAX = 400000, json = (o, st = 200, h = {}) => new Response(JSON.stringify(o), { status: st, headers: { 'content-type': 'application/json', ...h } });
const cors = env => ({ 'access-control-allow-origin': new URL(env.GAME_URL).origin, 'vary': 'origin' });

export default {
  async fetch(req, env) {
    const u = new URL(req.url), game = env.GAME.get(env.GAME.idFromName('main'));
    if (u.pathname === '/' && req.method === 'GET') return new Response(await game.hello(u.origin), { headers: { 'content-type': 'text/plain; charset=utf-8' } });
    if (!env.BOT_TOKEN) return json({ error: 'setup' }, 503, cors(env));
    if (req.method !== 'POST') return json({ error: 'not found' }, 404, cors(env));
    if (+req.headers.get('content-length') > MAX) return json({ error: 'big' }, 413, cors(env));
    const text = await req.text(); if (text.length > MAX) return json({ error: 'big' }, 413, cors(env));
    let body; try { body = JSON.parse(text); } catch { return json({ error: 'json' }, 400, cors(env)); }
    if (u.pathname === '/tg') {
      if (req.headers.get('x-telegram-bot-api-secret-token') !== await hookKey(env)) return json({ error: 'auth' }, 401);
      await game.update(body); return json({ ok: true });
    }
    if (u.pathname !== '/api') return json({ error: 'not found' }, 404, cors(env));
    const who = await check(String(body?.i || ''), env.BOT_TOKEN, Date.now()); if (!who) return json({ error: 'auth' }, 401, cors(env));
    const r = await game.api(who, body); return json(r, r.error ? 400 : 200, cors(env));
  },
};
const hookKey = async env => hex(await hmac(env.BOT_TOKEN, 'webhook'));

export class Game extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS players(uid INTEGER PRIMARY KEY, code TEXT UNIQUE, name TEXT, first INTEGER, last INTEGER, saved INTEGER DEFAULT 0, dev TEXT, json TEXT, v REAL DEFAULT 0, goals INTEGER DEFAULT 0, goal TEXT, sus INTEGER DEFAULT 0, mins REAL DEFAULT 0, by INTEGER);
      CREATE TABLE IF NOT EXISTS days(day INTEGER, uid INTEGER, PRIMARY KEY(day, uid)) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS friends(a INTEGER, b INTEGER, PRIMARY KEY(a, b)) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS pays(charge TEXT PRIMARY KEY, uid INTEGER, item TEXT, stars INTEGER, at INTEGER, back INTEGER DEFAULT 0);
      CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY, v TEXT)`);
  }
  all(q, ...a) { return this.sql.exec(q, ...a).toArray(); }
  one(q, ...a) { return this.all(q, ...a)[0]; }
  get(k) { return this.one('SELECT v FROM kv WHERE k = ?', k)?.v; }
  set(k, v) { this.sql.exec('INSERT INTO kv VALUES(?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v', k, String(v)); }
  async tg(method, data = {}) {
    const r = await fetch(`${this.env.TG_API || 'https://api.telegram.org'}/bot${this.env.BOT_TOKEN}/${method}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) }).then(r => r.json()).catch(() => ({ ok: false, description: 'нет связи с Телеграмом' }));
    if (!r.ok) console.warn(method, r.description); return r;
  }
  say(chat, text, extra) { return this.tg('sendMessage', { chat_id: chat, text, ...extra }); }

  // Открыли адрес сервера в браузере: подключаем бота и говорим, чего не хватает
  async hello(origin) {
    if (!this.env.BOT_TOKEN) return 'Сервер работает. Осталось добавить секрет BOT_TOKEN.';
    const me = await this.tg('getMe'); if (!me.ok) return 'Сервер работает, но Телеграм не принял BOT_TOKEN. Проверьте, что он вставлен целиком и без пробелов.';
    this.set('bot', me.result.username);
    const url = origin + '/tg', now = (await this.tg('getWebhookInfo')).result?.url;
    if (now && now !== url) return `Сервер работает, но бот @${me.result.username} уже подключён к другому адресу. Я его не трогаю.`;
    const r = await this.tg('setWebhook', { url, secret_token: await hookKey(this.env), allowed_updates: ['message', 'pre_checkout_query'] });
    return r.ok ? `Всё готово. Бот @${me.result.username} подключён.${this.env.ADMIN_KEY ? '' : ' Чтобы видеть статистику, добавьте секрет ADMIN_KEY.'}` : 'Сервер работает, но бот не подключился: ' + r.description;
  }

  // ---------- игра ----------
  ensure(who, now) {
    const name = String(who.first_name || 'Игрок').slice(0, 24); let p = this.one('SELECT * FROM players WHERE uid = ?', who.id);
    if (!p) { this.sql.exec('INSERT INTO players(uid, code, name, first, last) VALUES(?, ?, ?, ?, 0)', who.id, crypto.randomUUID().replaceAll('-', '').slice(0, 12), name, now); p = this.one('SELECT * FROM players WHERE uid = ?', who.id); }
    else if (p.name !== name) this.sql.exec('UPDATE players SET name = ? WHERE uid = ?', name, who.id);
    return p;
  }
  link(a, b) { if (a !== b) for (const [x, y] of [[a, b], [b, a]]) this.sql.exec('INSERT OR IGNORE INTO friends VALUES(?, ?)', x, y); }
  perks(uid) { return this.all('SELECT DISTINCT item FROM pays WHERE uid = ? AND back = 0', uid).map(x => x.item); }
  shop(uid) { return this.env.SHOP === 'on' || String(uid) === this.get('owner') ? Object.entries(GOODS).map(([id, g]) => ({ id, ...g })) : []; }
  place(v) { // рейтинг пересчитываем раз в 5 минут, чтобы не читать всю таблицу на каждое сохранение
    if (!this.board || Date.now() - this.boardAt > 3e5) { this.board = this.all('SELECT v FROM players WHERE sus = 0 AND saved > 0 ORDER BY v DESC').map(x => x.v); this.boardAt = Date.now(); }
    let a = 0, b = this.board.length; while (a < b) { const m = (a + b) >> 1; this.board[m] > v ? a = m + 1 : b = m; } return { place: a + 1, of: Math.max(this.board.length, a + 1) };
  }
  info(uid) {
    const p = this.one('SELECT code, v, sus FROM players WHERE uid = ?', uid), bot = this.get('bot');
    return { invite: bot ? `https://t.me/${bot}?start=${p.code}` : '', perks: this.perks(uid), shop: this.shop(uid), rank: p.sus || !p.v ? null : this.place(p.v),
      friends: this.all('SELECT p.name n, p.v v FROM friends f JOIN players p ON p.uid = f.b WHERE f.a = ? AND p.sus = 0 AND p.saved > 0 ORDER BY p.v DESC LIMIT 20', uid) };
  }
  api(who, b) {
    const now = Date.now(), p = this.ensure(who, now), uid = p.uid;
    if (b.op === 'load') { this.seen(p, now); return { save: p.json ? { json: p.json, saved: p.saved, dev: p.dev } : null, info: this.info(uid) }; }
    if (b.op === 'save') return this.save(p, b, now);
    if (b.op === 'buy') return this.buy(uid, b.item);
    return { error: 'op' };
  }
  seen(p, now) { // минуты в игре: перерыв дольше трёх минут временем игры не считаем
    const dt = (now - p.last) / 60000; this.sql.exec('UPDATE players SET last = ?, mins = mins + ? WHERE uid = ?', now, dt < 3 ? dt : 0, p.uid); this.sql.exec('INSERT OR IGNORE INTO days VALUES(?, ?)', dayOf(now), p.uid);
  }
  save(p, b, now) {
    let s, v; try { s = JSON.parse(b.json); if (s.v !== 1) throw 0; s = Engine.fill(s); v = Engine.netWorth(s); if (!Number.isFinite(v) || !Number.isFinite(s.day) || !Array.isArray(s.goals)) throw 0; } catch { return { error: 'save' }; }
    const saved = Math.min(+b.saved || 0, now); this.seen(p, now);
    if (saved < p.saved) return { stale: true, info: this.info(p.uid) }; // уже есть более свежее с другого телефона
    // Подозрительное сохранение не отнимаем и не блокируем, просто не показываем в рейтинге
    const sus = p.sus || (plausible({ v, day: s.day, was: p.saved ? p.v : null, mins: (now - p.saved) / 60000 }) ? 0 : 1);
    this.sql.exec('UPDATE players SET saved = ?, dev = ?, json = ?, v = ?, goals = ?, goal = ?, sus = ? WHERE uid = ?', saved, String(b.dev).slice(0, 20), b.json, v, s.goals.length, String(s.goals.at(-1) || '').slice(0, 20), sus, p.uid);
    return { ok: true, info: this.info(p.uid) };
  }

  // ---------- покупки ----------
  async buy(uid, item) {
    const g = this.shop(uid).find(x => x.id === item); if (!g) return { error: 'item' }; if (this.perks(uid).includes(item)) return { error: 'own' };
    const r = await this.tg('createInvoiceLink', { title: g.n, description: g.t, payload: `${uid}:${item}`, currency: 'XTR', prices: [{ label: g.n, amount: g.stars }] });
    return r.ok ? { url: r.result } : { error: 'telegram' };
  }
  order(q) { const [uid, item] = String(q.invoice_payload).split(':'), g = Object.hasOwn(GOODS, item) ? GOODS[item] : null; return g && q.currency === 'XTR' && q.total_amount === g.stars ? { uid: +uid, item, g } : null; }

  // ---------- бот ----------
  async update(u) {
    const q = u.pre_checkout_query, m = u.message;
    if (q) { const o = this.order(q), ok = !!o && o.uid === q.from.id && !this.perks(o.uid).includes(o.item); return void await this.tg('answerPreCheckoutQuery', { pre_checkout_query_id: q.id, ok, ...(ok ? {} : { error_message: 'Эта покупка уже сделана или больше не продаётся.' }) }); }
    if (!m?.from) return;
    if (m.successful_payment) { const o = this.order(m.successful_payment); if (!o) return console.error('непонятный платёж', m.successful_payment.telegram_payment_charge_id); this.sql.exec('INSERT OR IGNORE INTO pays(charge, uid, item, stars, at) VALUES(?, ?, ?, ?, ?)', m.successful_payment.telegram_payment_charge_id, o.uid, o.item, o.g.stars, Date.now()); return void await this.say(m.chat.id, `Спасибо! ${o.g.n} уже в игре.`); }
    if (m.refunded_payment) return void this.sql.exec('UPDATE pays SET back = 1 WHERE charge = ?', m.refunded_payment.telegram_payment_charge_id);
    if (m.chat.type !== 'private' || !m.text) return;
    const [cmd, ...rest] = m.text.trim().split(/\s+/), arg = rest.join(' '), me = m.from.id, owner = this.get('owner') === String(me), play = { reply_markup: { inline_keyboard: [[{ text: 'Играть', web_app: { url: this.env.GAME_URL } }]] } };
    if (cmd === '/start') {
      const by = arg && this.one('SELECT uid, name FROM players WHERE code = ?', arg), fresh = !this.one('SELECT 1 FROM players WHERE uid = ?', me), p = this.ensure(m.from, Date.now());
      if (by && by.uid !== me) { this.link(me, by.uid); if (fresh) this.sql.exec('UPDATE players SET by = ? WHERE uid = ?', by.uid, p.uid); }
      return void await this.say(me, by && by.uid !== me ? `Вы и ${by.name} теперь видите капитал друг друга в игре.` : 'Начните с пары сотен долларов и постройте своё состояние.', play);
    }
    if (cmd === '/paysupport') { if (!arg) return void await this.say(me, 'Опишите проблему с покупкой одним сообщением, например:\n/paysupport купил карту, а она не появилась'); const own = this.get('owner'); if (own) await this.say(+own, `Вопрос о покупке от ${m.from.first_name} (${me}):\n${arg.slice(0, 1000)}\n\nПлатежи: ${this.all('SELECT charge, item, back FROM pays WHERE uid = ?', me).map(x => `${x.item} ${x.charge}${x.back ? ' возвращён' : ''}`).join('\n') || 'нет'}`); return void await this.say(me, own ? 'Передали. Ответим здесь.' : 'Поддержка пока не подключена, попробуйте позже.'); }
    if (cmd === '/forget') { if (arg !== 'да') return void await this.say(me, 'Удалит вашу копию сохранения, место в рейтинге и список друзей на сервере. Чтобы подтвердить, напишите:\n/forget да'); for (const t of ['players', 'days']) this.sql.exec(`DELETE FROM ${t} WHERE uid = ?`, me); this.sql.exec('DELETE FROM friends WHERE a = ? OR b = ?', me, me); this.board = null; return void await this.say(me, 'Удалили. Если снова откроете игру, запись появится заново.'); }
    if (cmd === '/stats') {
      if (!owner) { const k = 'try' + me, n = +this.get(k) || 0; if (!this.env.ADMIN_KEY || n >= 5) return; if (arg !== this.env.ADMIN_KEY) { if (arg) this.set(k, n + 1); return; } this.set('owner', me); }
      return void await this.say(me, this.stats());
    }
    if (owner && cmd === '/refund') { const x = this.one('SELECT * FROM pays WHERE charge = ? AND back = 0', arg); if (!x) return void await this.say(me, 'Такого платежа нет или он уже возвращён.'); const r = await this.tg('refundStarPayment', { user_id: x.uid, telegram_payment_charge_id: x.charge }); if (r.ok) this.sql.exec('UPDATE pays SET back = 1 WHERE charge = ?', x.charge); return void await this.say(me, r.ok ? 'Звёзды вернули.' : 'Не получилось: ' + r.description); }
    if (owner && cmd === '/reply') { const [to, ...t] = rest; const r = await this.say(+to, t.join(' ')); return void await this.say(me, r.ok ? 'Отправлено.' : 'Не получилось: ' + r.description); }
    await this.say(me, 'Игра открывается кнопкой ниже.', play);
  }
  stats() {
    const d = dayOf(Date.now()), n = (q, ...a) => this.one(q, ...a)?.n || 0, pc = (a, b) => b ? `${Math.round(a / b * 100)}% (${a} из ${b})` : 'пока рано';
    // Возврат через k дней: из тех, у кого этот день уже закончился
    const back = k => { const at = (d - k) * DAY - 3 * 36e5, base = 'FROM players p WHERE p.mins > 0 AND p.first < ?'; return pc(n(`SELECT count(*) n ${base} AND EXISTS(SELECT 1 FROM days x WHERE x.uid = p.uid AND x.day = CAST((p.first + 10800000) / 86400000 AS INTEGER) + ${k})`, at), n(`SELECT count(*) n ${base}`, at)); };
    const left = this.all('SELECT goals g, count(*) n FROM players WHERE last > 0 AND last < ? GROUP BY goals ORDER BY n DESC LIMIT 5', Date.now() - 3 * DAY);
    return [`Игроков всего: ${n('SELECT count(*) n FROM players WHERE last > 0')}`, `Новых сегодня: ${n('SELECT count(*) n FROM players WHERE last > 0 AND first >= ?', d * DAY - 3 * 36e5)}`, `Играли сегодня: ${n('SELECT count(*) n FROM days WHERE day = ?', d)}, вчера: ${n('SELECT count(*) n FROM days WHERE day = ?', d - 1)}, за 7 дней: ${n('SELECT count(DISTINCT uid) n FROM days WHERE day > ?', d - 7)}`, '',
      `Вернулись на следующий день: ${back(1)}`, `Вернулись через неделю: ${back(7)}`, `В среднем наиграли: ${Math.round(n('SELECT avg(mins) n FROM players WHERE mins > 0'))} мин`, `Пришли от друзей: ${n('SELECT count(*) n FROM players WHERE by IS NOT NULL')}`, '',
      left.length ? 'Бросили (не заходят 3 дня), сколько целей успели:\n' + left.map(x => `${x.g}: ${x.n} чел.`).join('\n') : 'Бросивших пока нет', '',
      `Покупок: ${n('SELECT count(*) n FROM pays WHERE back = 0')}, звёзд: ${n('SELECT sum(stars) n FROM pays WHERE back = 0')}`, `Скрыто из рейтинга за подозрительный рост: ${n('SELECT count(*) n FROM players WHERE sus = 1')}`].join('\n');
  }
}
