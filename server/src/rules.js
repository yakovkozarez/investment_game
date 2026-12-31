// Чистые правила без базы и сети: подпись Телеграма и правдоподобность капитала.
const enc = new TextEncoder(), raw = async (k, t) => new Uint8Array(await crypto.subtle.sign('HMAC', await crypto.subtle.importKey('raw', k, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), enc.encode(t)));
export const hmac = (k, t) => raw(typeof k === 'string' ? enc.encode(k) : k, t), hex = b => [...b].map(x => x.toString(16).padStart(2, '0')).join('');
export const DAY = 864e5, dayOf = t => Math.floor((t + 3 * 36e5) / DAY); // сутки по Москве
// Возвращает игрока, если данные подписаны нашим ботом и не старше недели
export async function check(init, token, now) {
  const q = new URLSearchParams(init), hash = q.get('hash') || ''; q.delete('hash');
  const text = [...q].map(([k, v]) => `${k}=${v}`).sort().join('\n'), want = hex(await hmac(await hmac('WebAppData', token), text));
  let bad = hash.length ^ want.length; for (let i = 0; i < want.length; i++) bad |= want.charCodeAt(i) ^ (hash.charCodeAt(i) || 0); if (bad) return null;
  const age = now / 1000 - q.get('auth_date'); if (!(age > -300 && age < 7 * 86400)) return null;
  try { const u = JSON.parse(q.get('user')); return Number.isSafeInteger(u.id) ? u : null; } catch { return null; }
}
// Самые быстрые боты растут в 10 раз за 7–10 минут, а возвращение после перерыва даёт разовый скачок. Берём с большим запасом.
export function plausible({ v, day, was, mins }) {
  if (v < 1e6) return true; const g = Math.log10(v); if (g > 6.5 + day / 60) return false;
  return was === null || g - Math.log10(Math.max(was, 1e6)) <= 2.5 + Math.max(0, mins) * .1;
}
