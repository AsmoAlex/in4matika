/* Нагорода за боса. Рахує сервер (student_boss_win); тут — запити, черга на випадок зниклого інтернету й рекорд учня. */
const URL_ = 'https://fdsqpjgaeczjvuyhtczk.supabase.co/rest/v1/rpc/', KEY = 'sb_publishable_eh4-relklduaxmz7EkGOSg_9MH_6-2p', BOSS = 'boss-crab';
const get = k => { try { return localStorage.getItem(k); } catch { return null; } }, put = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} };
async function rpc(fn, a) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 12000);
  try {
    const r = await fetch(URL_ + fn, { method: 'POST', signal: c.signal, headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(a) }), j = await r.json().catch(() => null);
    if (!r.ok) { const e = new Error((j && j.message) || 'Помилка'); e.hint = (j && j.hint) || (r.status < 500 && r.status !== 429 ? 'server' : null); throw e; } return j;
  } finally { clearTimeout(t); }
}
export const token = () => get('in4.student');
export const uuid = () => { if (crypto.randomUUID) return crypto.randomUUID(); const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = b[6] & 15 | 64; b[8] = b[8] & 63 | 128; const h = [...b].map(x => x.toString(16).padStart(2, '0')).join(''); return [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20)].join('-'); };
/* best: { xp, coins, wins } | null; known — база вже відповіла про цього учня */
export const net = { me: null, todo: null, best: null, known: false, onChange: () => {} };
/* черга окрема для кожного учня: на одному ПК грають кілька */
const who = () => { try { return JSON.parse(get('in4.me')).id || null; } catch { return null; } };
const pk = id => 'in4.boss.pend.' + id, pend = id => { try { return JSON.parse(get(pk(id)) || '[]'); } catch { return []; } }, save = (id, l) => put(pk(id), l.length ? JSON.stringify(l) : null);
const seen = r => { if (r.me) net.me = r.me; net.best = r.best; net.known = true; if (window.In4Shell && r.me) window.In4Shell.set(r.me); net.onChange(); };
export async function load() {
  const t = token(); if (!t) { net.onChange(); return; }
  try { const r = await rpc('student_boss', { p_token: t, p_boss: BOSS }); if (token() !== t) return; seen(r); if (needPrep()) prep(t); if (r.open) await flush(r.me.id); } catch { net.onChange(); }
}
async function flush(id) { for (const q of pend(id)) { const r = await claim(q); if (!r.ok) break; } }
/* радимо 3 рівень: до нього перед боєм показуємо, скільки бракує й що ще не пройдено */
export const LEVEL = 3, floorXp = l => 50 * l * (l - 1), needPrep = () => !!net.me && net.me.level < LEVEL && !net.best;
const PREP = [['urok1', 'Урок 1', 'urok-01.html'], ['pr17', 'Практична №17', 'praktychna-17.html', 1], ['lab1', 'Лабораторія 1.0', 'laboratoria-01.html'], ['urok3', 'Урок 4', 'urok-03.html']];
async function prep(t) {
  const l = await Promise.all(PREP.map(async ([id, name, url, task]) => {
    try {
      const r = await rpc(task ? 'student_tasks' : 'student_games', { p_token: t, p_lesson: id }); if (!r.lesson_open) return null;
      if (!task) return r.games.some(g => !g.stars) ? { name, url } : null;
      const left = r.tasks.filter(x => x.active && !x.done); if (!left.length) return null;
      return left.every(x => /^hw/.test(x.id)) ? { name: 'ДЗ з практичної №17', url, hw: true } : { name, url };
    } catch { return null; }
  }));
  if (token() === t) net.todo = l.filter(Boolean).sort((a, b) => !!a.hw - !!b.hw);
}
/* q: { run, hearts, hits, tries, conts, secs } → { ok, xp, coins, … } | { why: 'guest' | 'closed' | 'later' | 'err' } */
export async function claim(q, n = 0) {
  const t = token(), id = who(); if (!t) return { why: 'guest' };
  if (id) { const l = pend(id); if (!l.some(x => x.run === q.run)) save(id, [...l, q]); }   // спершу зберегти: вкладку можуть закрити до відповіді
  const done = () => id && save(id, pend(id).filter(x => x.run !== q.run));
  try {
    const r = await rpc('student_boss_win', { p_token: t, p_boss: BOSS, p_run: q.run, p_hearts: q.hearts, p_hits: q.hits, p_tries: q.tries, p_conts: q.conts, p_secs: q.secs });
    done(); if (token() === t) seen(r); return { ok: true, ...r, up: r.level_after > r.level_before ? r.level_after : 0 };
  } catch (e) {
    if (e.hint === 'auth' || e.hint === 'blocked') return { why: 'guest' };
    if (e.hint === 'closed') return { why: 'closed' };
    if (e.hint === 'game') { done(); return { why: 'err', msg: e.message }; }
    if (!e.hint && n < 2) { await new Promise(r => setTimeout(r, 1500)); return claim(q, n + 1); }
    return { why: 'later' };
  }
}
addEventListener('online', () => { if (net.known) load(); });
/* аналітика завдань: початок бою, поразки, активний час */
export function stat(o) {
  const t = token(); if (!t) return;
  fetch(URL_ + 'student_item', { method: 'POST', keepalive: true, headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_token: t, p_item: BOSS, p_starts: 0, p_fails: 0, p_secs: 0, ...o }) }).catch(() => {});
}
