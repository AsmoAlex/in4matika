/* Нагороди: зв'язок із базою. Усе рахує сервер; тут — запити, черга на випадок зниклого інтернету й стан учня. */
const URL_ = 'https://fdsqpjgaeczjvuyhtczk.supabase.co/rest/v1/rpc/', KEY = 'sb_publishable_eh4-relklduaxmz7EkGOSg_9MH_6-2p';
const get = k => { try { return localStorage.getItem(k); } catch { return null; } }, put = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} };
async function rpc(fn, a) {
  const r = await fetch(URL_ + fn, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(a) }); const j = await r.json().catch(() => null);
  if (!r.ok) { const e = new Error((j && j.message) || 'Помилка'); e.hint = (j && j.hint) || (r.status < 500 ? 'server' : null); throw e; } return j;
}
export const token = () => get('in4.student');
export const net = { me: null, open: false, stars: {}, prizes: new Set(), badge: null, hasBadge: false, onChange: () => {} };
const pk = () => net.me && 'in4.lab.pend.' + net.me.id, pend = () => { try { return JSON.parse(get(pk()) || '[]'); } catch { return []; } }, save = l => pk() && put(pk(), l.length ? JSON.stringify(l) : null);
function card(me) { net.me = me; if (window.In4Shell && me) window.In4Shell.set(me); }
let loading = null;
export const load = () => loading || (loading = (async () => {
  try {
    const t = token(), r = await rpc('student_lab', t ? { p_token: t } : {}); net.badge = r.badge;
    if (r.me) { card(r.me); net.open = r.lesson_open; net.stars = r.stars; net.prizes = new Set(r.prizes); net.hasBadge = r.has_badge; const l = pend(); save([]); for (const q of l) await send(q); }
  } catch (e) { loading = null; if (e.hint === 'auth' || e.hint === 'blocked') net.me = null; if (e.hint === 'auth') try { net.badge = (await rpc('student_lab', {})).badge; } catch {} }
  net.onChange();
})());
/* q: { p: id призу } або { g: id гри, st, sc } → { ok, xp, coins, badge } | { why: 'guest' | 'closed' | 'later' } */
let chain = Promise.resolve();
export const send = q => { const go = () => work(q, 0), r = chain.then(go, go); chain = r.catch(() => {}); return r; };
async function work(q, n) {
  if (!token()) return { why: 'guest' };
  if (net.me && !net.open) return { why: 'closed' };
  try {
    const r = q.p ? await rpc('student_prize', { p_token: token(), p_prize: q.p }) : await rpc('student_game', { p_token: token(), p_game: q.g, p_stars: q.st, p_score: Math.round(q.sc || 0) });
    if (q.p) { net.prizes.add(q.p); if (r.badge_won) net.hasBadge = true; } else net.stars[q.g] = Math.max(net.stars[q.g] || 0, q.st);
    card(r.me); net.onChange(); return { ok: true, xp: r.xp, coins: r.coins, badge: !!r.badge_won, up: r.level_after > r.level_before ? r.level_after : 0 };
  } catch (e) {
    if (e.hint === 'rate' && n < 3) { await new Promise(r => setTimeout(r, 3300)); return work(q, n + 1); }
    if (e.hint === 'closed') { net.open = false; return { why: 'closed' }; } if (e.hint === 'auth' || e.hint === 'blocked') return { why: 'guest' };
    if (!e.hint) { if (n < 2) { await new Promise(r => setTimeout(r, 1500)); return work(q, n + 1); } const l = pend(); l.push(q); save(l); return { why: 'later' }; }
    return { why: 'err', msg: e.message };
  }
}
addEventListener('online', () => { const l = pend(); if (l.length) { save([]); l.forEach(send); } });
