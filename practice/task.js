/* in4 — практичні завдання: редактор без вставки, перевірка коду, нагорода XP і Байтсами.
   In4Tasks.init({ lesson: 'pr17', title: '…', tasks: [{ id, n, title, text, sample, req:[…], check(ctx) → [bool…], placeholder }] }) */
(() => {
const API = { url: 'https://fdsqpjgaeczjvuyhtczk.supabase.co', key: 'sb_publishable_eh4-relklduaxmz7EkGOSg_9MH_6-2p' };
const TK = 'in4.student';
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} } };
const jget = (k, d) => { try { return JSON.parse(store.get(k)) ?? d; } catch { return d; } };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const touch = matchMedia('(pointer:coarse)').matches;
const COIN = 'app/assets/baitsy.svg';
const levelOf = xp => Math.max(1, Math.floor((1 + Math.sqrt(1 + Math.max(xp, 0) / 12.5)) / 2));
const floorOf = l => 50 * l * (l - 1);

async function rpc(fn, args) {
  let r;
  try { r = await fetch(`${API.url}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: API.key, 'Content-Type': 'application/json' }, body: JSON.stringify(args) }); }
  catch { throw Object.assign(new Error('Немає зв\'язку з сервером. Перевір інтернет.'), { hint: 'net' }); }
  const t = await r.text(); let d = null; try { d = t ? JSON.parse(t) : null; } catch { d = t; }
  if (!r.ok) throw Object.assign(new Error((d && d.message) || 'Щось пішло не так.'), { hint: d && d.hint });
  return d;
}
function toast(m, ms = 2600) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), ms); }

/* ---------- звук перемоги (WebAudio, без файлів) ---------- */
let actx;
function chime(big) {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const notes = big ? [523, 659, 784, 1047, 1319] : [523, 659, 784, 1047];
    notes.forEach((f, i) => {
      const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + i * .09;
      o.type = 'triangle'; o.frequency.value = f; o.connect(g); g.connect(actx.destination);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + .35);
      o.start(t); o.stop(t + .4);
    });
  } catch {}
}
function coinTick() {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime;
    o.type = 'square'; o.frequency.setValueAtTime(1320, t); o.frequency.setValueAtTime(1760, t + .05);
    o.connect(g); g.connect(actx.destination); g.gain.setValueAtTime(.05, t); g.gain.exponentialRampToValueAtTime(.001, t + .15); o.start(t); o.stop(t + .16);
  } catch {}
}

/* ---------- зразок коду малюємо на canvas: його не можна виділити й скопіювати ---------- */
const KW = /\b(import|from|for|in|if|elif|else|while|def|return|and|or|not|True|False|None|break|continue)\b/;
const BI = /\b(print|input|int|float|str|range|len|round)\b/;
function tokens(line) {
  const out = []; let i = 0;
  const re = /(#.*$)|("""|'''|"(?:[^"\\]|\\.)*"?|'(?:[^'\\]|\\.)*'?)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_\u0400-\u04FF][\w\u0400-\u04FF]*)|(\s+)|(.)/g;
  let m;
  while ((m = re.exec(line))) {
    const [t, c, s, n, w] = m;
    out.push([t, c ? '#8a92b2' : s ? '#2e8b57' : n ? '#d35400' : w ? (KW.test(w) && w.match(KW)[0] === w ? '#c2185b' : (BI.test(w) && w.match(BI)[0] === w ? '#3a5ff0' : '#16161b')) : '#16161b', !!c]);
    i += t.length;
  }
  return out;
}
async function drawSample(cv, code) {
  try { await document.fonts.load('400 15px "JetBrains Mono"'); } catch {}
  const lines = code.split('\n'), fs = touch && innerWidth < 500 ? 13 : 15, lh = Math.round(fs * 1.65), font = `${fs}px "JetBrains Mono", Menlo, monospace`;
  const g = cv.getContext('2d'); g.font = font;
  const cw = g.measureText('M').width, gut = cw * 3.2, box = cv.parentElement.clientWidth - 28;
  const max = Math.max(16, Math.floor(((box > 100 ? box : 420) - gut - 12) / cw));
  // символи з кольором → довгі рядки переносимо, щоб зразок не треба було гортати
  const rows = []; let inStr = false;
  lines.forEach((l, i) => {
    const ch = [];
    if (inStr) { const end = l.indexOf('"""'), part = end < 0 ? l : l.slice(0, end + 3); for (const c of part) ch.push([c, '#2e8b57', false]); if (end >= 0) inStr = false; l = end < 0 ? '' : l.slice(end + 3); }
    for (const [t, c, isC] of tokens(l)) { for (const x of t) ch.push([x, c, isC]); if (t === '"""' || t === "'''") inStr = !inStr; }
    let p = 0, first = true;
    do {
      const w = first ? max : max - 2; let e = Math.min(ch.length, p + w);
      if (e < ch.length) { let k = e; while (k > p + w * .5 && ch[k - 1][0] !== ' ') k--; if (k > p + w * .5) e = k; }
      rows.push({ n: first ? i + 1 : 0, ch: ch.slice(p, e) }); p = e; first = false;
    } while (p < ch.length);
  });
  const W = Math.ceil(gut + cw * Math.max(...rows.map(r => r.ch.length + (r.n ? 0 : 2))) + 8), H = rows.length * lh + 6, dpr = Math.min(3, devicePixelRatio || 1);
  cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.textBaseline = 'middle';
  rows.forEach((r, i) => {
    const y = i * lh + lh / 2 + 3; let x = gut + (r.n ? 0 : cw * 2);
    g.font = font; g.fillStyle = '#7b84a8'; g.textAlign = 'right'; g.fillText(r.n ? String(r.n) : '↪', r.n ? gut - cw : gut + cw, y); g.textAlign = 'left';
    for (const [c, col, isC] of r.ch) { g.fillStyle = col; g.font = (isC ? 'italic ' : '') + font; g.fillText(c, x, y); x += cw; }
  });
}
let smpW = innerWidth, smpT;
addEventListener('resize', () => { if (Math.abs(innerWidth - smpW) < 30) return; smpW = innerWidth; clearTimeout(smpT); smpT = setTimeout(() => L && L.tasks.forEach(t => { const cv = $('#t-' + t.id + ' .sample canvas'); if (cv) drawSample(cv, t.sample); }), 250); });

/* ---------- запуск Python (Skulpt) ---------- */
function explain(err, code) {
  const raw = err && err.toString ? err.toString() : String(err);
  const type = (raw.match(/^(\w+)/) || [])[1] || '';
  let line = null; try { if (err.traceback && err.traceback.length) line = err.traceback[0].lineno; } catch {}
  const m = raw.match(/on line (\d+)/); if (!line && m) line = +m[1];
  const nm = (raw.match(/name '([^']+)' is not defined/) || [])[1];
  let hint = 'Щось пішло не так. Перевір цей рядок.';
  if (type === 'SyntaxError' && /EOF|parenthes|bracket|string/i.test(raw)) hint = 'Не закрита дужка або лапка. Перевір, чи всі ( ) " " \' \' мають пару.';
  else if (type === 'SyntaxError' && line && window.In4Hints && In4Hints.indent(code || '', line)) hint = In4Hints.indent(code || '', line);
  else if (type === 'SyntaxError') hint = 'Синтаксична помилка: зайва чи пропущена дужка, лапка, кома або двокрапка.';
  else if (type === 'IndentationError' || /indent/i.test(raw)) hint = 'Зайвий пробіл на початку рядка або неправильний відступ.';
  else if (type === 'NameError' && nm) hint = (window.In4Hints && In4Hints.name(nm, code || '')) || `Python не знає «${nm}». Перевір написання (великі й малі літери різні) або лапки навколо тексту.`;
  else if (type === 'TypeError' && /concaten|unsupported operand/i.test(raw)) hint = 'Не можна додавати текст і число через «+». Використай кому в print або str().';
  else if (type === 'TypeError') hint = 'Неправильний тип даних або аргументи команди.';
  else if (type === 'ZeroDivisionError') hint = 'Ділення на нуль.';
  else if (/time limit/i.test(raw)) hint = 'Програма працює надто довго.';
  return { raw, line, hint };
}
function pyToJs(v) {
  try {
    if (v instanceof Sk.builtin.int_ || v instanceof Sk.builtin.lng) return { t: 'int', v: Number(Sk.ffi.remapToJs(v)) };
    if (v instanceof Sk.builtin.float_) return { t: 'float', v: Number(Sk.ffi.remapToJs(v)) };
    if (v instanceof Sk.builtin.str) return { t: 'str', v: Sk.ffi.remapToJs(v) };
    if (v instanceof Sk.builtin.bool) return { t: 'bool', v: Sk.ffi.remapToJs(v) };
  } catch {}
  return null;
}
async function runPy(code, out, askInput, modules) {
  let text = '', outOnly = '';
  const print = (s, cls) => { const e = document.createElement('span'); if (cls) e.className = cls; e.textContent = s; out.appendChild(e); out.scrollTop = out.scrollHeight; };
  const pre = window.In4Hints && In4Hints.precheck(code); if (pre) return { ok: false, text, outOnly, err: pre };
  // ліміт часу стосується роботи програми, а не того, скільки учень набирає відповідь
  const typed = t0 => { Sk.execStart = new Date(+(Sk.execStart || Date.now()) + (Date.now() - t0)); };
  Sk.configure({
    output: s => { text += s; outOnly += s; print(s); }, __future__: Sk.python3,
    read: x => { const m = modules && Object.keys(modules).find(k => x === `./${k}.py` || x === `${k}.py` || x.endsWith(`/${k}.py`)); if (m) return modules[m];
      if (!Sk.builtinFiles || !Sk.builtinFiles.files[x]) throw "Модуль не знайдено: '" + x + "'"; return Sk.builtinFiles.files[x]; },
    inputfun: p => { const t0 = Date.now(); return Promise.resolve(askInput(p, s => { text += (p || '') + s + '\n'; })).then(v => { typed(t0); return v; }); }, inputfunTakesPrompt: true,
    execLimit: 8000, yieldLimit: 100, killableWhile: true, killableFor: true
  });
  try {
    const mod = await Sk.misceval.asyncToPromise(() => Sk.importMainWithBody('<stdin>', false, code, true));
    const g = {};
    for (const k in mod.$d) { if (k.startsWith('__')) continue; const v = pyToJs(mod.$d[k]); if (v) g[k.replace(/_\$r[nw]\$$/, '')] = v; }
    return { ok: true, text, outOnly, g };
  } catch (e) { return { ok: false, text, outOnly, err: explain(e, code) }; }
}

/* ---------- стан ---------- */
// Усе прив'язано до конкретного учня (uid): на спільному шкільному ПК чужий код і нагороди не змішуються.
let L, token = store.get(TK), me = null, uid = null, doneSet = new Set(), busy = false;
const K = {
  code: id => `in4.t.${uid}.${id}.code`, stats: id => `in4.t.${uid}.${id}.stats`, ts: id => `in4.t.${uid}.${id}.ts`,
  pend: () => `in4.t.${uid}.${L.lesson}.pend`
};

function hud() {
  const n = L.tasks.length, d = L.tasks.filter(t => doneSet.has(t.id)).length;
  $$('.dots a').forEach(a => a.classList.toggle('done', doneSet.has(a.dataset.id)));
  $('#prog').textContent = `${d}/${n}`;
  if (window.In4Shell) In4Shell.set(me);
  if (me) {
    $('#meIn').hidden = false; $('#meOut').hidden = true;
    $('#meLv').textContent = (me.nickname ? me.nickname + ' · ' : '') + 'Рів. ' + levelOf(me.xp);
    const l = levelOf(me.xp), a = floorOf(l), b = floorOf(l + 1);
    $('#meXp').style.width = Math.round(100 * (me.xp - a) / (b - a)) + '%';
    $('#meCoins').textContent = me.coins;
  } else { $('#meIn').hidden = true; $('#meOut').hidden = false; }
  $$('.task').forEach(el => el.classList.toggle('done', doneSet.has(el.dataset.id)));
  document.body.classList.toggle('locked', !me);
}
function setCoins(n) { $('#meCoins').textContent = n; if (window.In4Shell) In4Shell.coins(n); }
function lockAll() {
  L.tasks.forEach(t => { if (t._cm) { t._load = true; t._cm.setValue(''); t._load = false; t._cm.setOption('readOnly', 'nocursor'); t._st && Object.assign(t._st, { typed: 0, pastes: 0, tries: 0, ms: 0, runs: 0 }); t._status(''); } });
  doneSet = new Set(); me = null; uid = null; hud();
}
async function loadMe() {
  if (!token) return lockAll();
  let r;
  try { r = await rpc('student_tasks', { p_token: token, p_lesson: L.lesson }); }
  catch (e) {
    if (e.hint === 'auth' || e.hint === 'blocked') { token = null; store.set(TK, null); lockAll(); openLogin(e.hint === 'blocked' ? e.message : 'Сесія завершилась — увійди ще раз.'); }
    else { toast('Немає зв\'язку з сервером. Спробую ще раз…', 3000); setTimeout(loadMe, 8000); }
    return;
  }
  me = r.me; uid = me.id; doneSet = new Set();
  const act = {}; r.tasks.forEach(x => act[x.id] = x.active !== false); applyState(r.lesson_open, act);
  L.tasks.forEach(t => {
    const s = r.tasks.find(x => x.id === t.id) || {};
    if (s.done) doneSet.add(t.id);
    // беремо новішу версію: з сервера чи з цього пристрою
    const lts = +(store.get(K.ts(t.id)) || 0), sts = s.saved_at ? Date.parse(s.saved_at) : 0;
    const useLocal = lts > sts + 1000 && store.get(K.code(t.id)) != null;
    const code = useLocal ? store.get(K.code(t.id)) : (s.code || '');
    const st = useLocal ? jget(K.stats(t.id), {}) : (s.stats || {});
    t._load = true; t._cm.setValue(code); t._load = false; t._cm.clearHistory(); setTimeout(() => t._cm.refresh(), 0);
    Object.assign(t._st, { typed: 0, pastes: 0, tries: 0, ms: 0, runs: 0 }, st);
    t._cm.setOption('readOnly', false);
    if (useLocal) t._dirty = true, t._push(); else t._status(s.saved_at ? 'saved' : '');
  });
  hud(); claimPending();
}

/* ---------- урок закрито / завдання вимкнено вчителем ---------- */
function applyState(open, act) {
  document.body.classList.toggle('closed', open === false);
  if (act) L.tasks.forEach(t => { const el = $('#t-' + t.id); el && el.classList.toggle('off', act[t.id] === false); });
}
async function checkOpen() {
  try { const st = await rpc('lessons_state', {}); const me_ = st.find(x => x.id === L.lesson); applyState(me_ ? me_.open : true); } catch {}
}

/* ---------- вхід і вихід ---------- */
function openLogin(why) {
  $('#lgWhy').textContent = why || 'Введи свій код з картки — і можна починати. Прогрес зберігається після кожного завдання.';
  $('#lgErr').textContent = ''; $('#login').classList.add('on'); setTimeout(() => $('#lgCode').focus(), 50);
}
async function doLogin() {
  const code = $('#lgCode').value.trim(); if (!code) return;
  $('#lgGo').disabled = true; $('#lgErr').textContent = '';
  try {
    const r = await rpc('student_login', { p_code: code });
    lockAll(); token = r.token; store.set(TK, token); $('#login').classList.remove('on'); $('#lgCode').value = '';
    await loadMe(); if (me) toast(`Привіт${me.nickname ? ', ' + me.nickname : ''}! Можна починати ✍️`);
  } catch (e) { $('#lgErr').textContent = e.message; }
  $('#lgGo').disabled = false;
}
async function logout() {
  if (!confirm('Вийти з кабінету на цьому пристрої? Твій код уже збережено.')) return;
  await flushAll();
  try { await rpc('student_logout', { p_token: token }); } catch {}
  token = null; store.set(TK, null); lockAll(); toast('Ти вийшов. Наступний учень може входити своїм кодом 👋');
}

/* ---------- збереження чернеток ---------- */
async function flushAll() { await Promise.all(L.tasks.filter(t => t._dirty).map(t => t._push(true))); }
window.In4Flush = () => (me ? flushAll() : null);   // спільна шапка зберігає код перед виходом
addEventListener('online', () => { if (me) { flushAll(); claimPending(); } });
addEventListener('pagehide', () => {
  if (!token || !me) return;
  L.tasks.filter(t => t._dirty).forEach(t => {
    try { fetch(`${API.url}/rest/v1/rpc/student_task_save`, { method: 'POST', keepalive: true, headers: { apikey: API.key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_token: token, p_task: t.id, p_code: t._cm.getValue(), p_stats: t._st }) }); } catch {}
  });
});
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && me) flushAll(); });

/* ---------- нагорода ---------- */
async function claim(task, stats) {
  const r = await rpc('student_task_done', { p_token: token, p_task: task.id, p_stats: stats });
  doneSet.add(task.id);
  const before = me; me = r.me; return { r, before };
}
function addPending(id, stats) { const p = jget(K.pend(), []).filter(x => x.id !== id); p.push({ id, stats }); store.set(K.pend(), JSON.stringify(p)); }
let claiming = false;
async function claimPending() {
  if (!token || !uid || claiming) return; claiming = true;
  let pend = jget(K.pend(), []);
  for (const p of [...pend]) {
    const task = L.tasks.find(t => t.id === p.id); if (!task) continue;
    try {
      const { r, before } = await claim(task, p.stats);
      pend = pend.filter(x => x.id !== p.id); store.set(K.pend(), JSON.stringify(pend));
      if (r.awarded) { hud(); claiming = false; celebrate(task, r, before, true); return; }
    } catch (e) {
      if (e.hint === 'net') { claiming = false; setTimeout(claimPending, 15000); return; }
      if (e.hint === 'rate') { claiming = false; setTimeout(claimPending, 5500); return; }
      if (e.hint === 'auth') { claiming = false; return; }
      pend = pend.filter(x => x.id !== p.id); store.set(K.pend(), JSON.stringify(pend)); toast(e.message, 4000);
    }
  }
  claiming = false; hud();
}

/* ---------- конфеті ---------- */
function confetti(cv) {
  const g = cv.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; g.scale(dpr, dpr);
  const C = ['#d3f75b', '#f2559b', '#b89cf7', '#ffc928', '#ffffff', '#3a5ff0'];
  const P = Array.from({ length: 160 }, (_, i) => ({ x: innerWidth / 2, y: innerHeight * .42, vx: (Math.random() - .5) * 18, vy: -Math.random() * 17 - 4, r: Math.random() * 6 + 4, a: Math.random() * 6, va: (Math.random() - .5) * .4, c: C[i % C.length], s: Math.random() < .3 }));
  let t0 = performance.now();
  (function f(t) {
    const dt = Math.min(2, (t - t0) / 16.7); t0 = t;
    g.clearRect(0, 0, innerWidth, innerHeight); let alive = 0;
    for (const p of P) {
      p.vy += .45 * dt; p.vx *= .99; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt;
      if (p.y > innerHeight + 20) continue; alive++;
      g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c;
      if (p.s) { g.beginPath(); g.arc(0, 0, p.r * .6, 0, 7); g.fill(); } else g.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2);
      g.restore();
    }
    if (alive && $('#win').classList.contains('on')) requestAnimationFrame(f); else g.clearRect(0, 0, innerWidth, innerHeight);
  })(t0);
}
function countUp(el, from, to, ms, pre = '') {
  const t0 = performance.now();
  (function f(t) { const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3); el.textContent = pre + Math.round(from + (to - from) * e); if (k < 1) requestAnimationFrame(f); })(t0);
}
function flyCoins(from, n, onEach) {
  const to = ((window.In4Shell && In4Shell.coinBox()) || $('#meCoinsBox')).getBoundingClientRect(), tx = to.left + 14, ty = to.top + to.height / 2 - 15;
  for (let i = 0; i < n; i++) {
    const c = document.createElement('img'); c.src = COIN; c.className = 'fly'; c.alt = '';
    const sx = from.left + from.width / 2 + (Math.random() - .5) * 80, sy = from.top + from.height / 2 + (Math.random() - .5) * 30;
    c.style.left = sx + 'px'; c.style.top = sy + 'px'; document.body.appendChild(c);
    const mx = (sx + tx) / 2 + (Math.random() - .5) * 200, my = Math.min(sy, ty) - 60 - Math.random() * 80;
    const dur = 700 + Math.random() * 300, delay = 450 + i * 70;
    c.animate([
      { transform: 'translate(0,0) scale(.3)', opacity: 0 },
      { transform: `translate(${mx - sx}px,${my - sy}px) scale(1.2)`, opacity: 1, offset: .45 },
      { transform: `translate(${tx - sx}px,${ty - sy}px) scale(.7)`, opacity: 1 }
    ], { duration: dur, delay, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'both' }).onfinish = () => { c.remove(); onEach && onEach(i); };
  }
}
function celebrate(task, r, before, fromPending) {
  const w = $('#win');
  $('#wTitle').textContent = task.hw ? 'ДЗ виконано!' : `Завдання ${task.n} виконано!`;
  $('#wSub').textContent = fromPending ? 'Нагороду зараховано — зв\'язок відновився' : task.title;
  const logged = !!r;
  $('#wX').textContent = '+0'; $('#wC').textContent = '+0';
  const xp = r ? r.xp : task.xp, coins = r ? r.coins : task.coins;
  $('#wGain').hidden = false;
  $('#wNote').innerHTML = logged ? '' : 'Увійди своїм кодом, щоб <b>забрати нагороду</b> — вона почекає.';
  $('#wLogin').hidden = logged;
  $('#wLv').classList.toggle('on', !!(r && r.level_after > r.level_before));
  if (r && r.level_after > r.level_before) $('#wLv').textContent = `🎉 Новий рівень ${r.level_after}!`;
  const bar = $('#wBar');
  if (logged) {
    $('#wBarBox').hidden = false;
    const x0 = before ? before.xp : me.xp - xp, l0 = levelOf(x0), a0 = floorOf(l0), b0 = floorOf(l0 + 1);
    $('#wLvL').textContent = 'Рівень ' + l0; $('#wLvR').textContent = `${x0} XP`;
    bar.style.transition = 'none'; bar.style.width = Math.round(100 * (x0 - a0) / (b0 - a0)) + '%';
    requestAnimationFrame(() => requestAnimationFrame(() => {
      bar.style.transition = '';
      const l1 = levelOf(me.xp), a1 = floorOf(l1), b1 = floorOf(l1 + 1);
      bar.style.width = (l1 > l0 ? 100 : Math.round(100 * (me.xp - a1) / (b1 - a1))) + '%';
      countUp($('#wLvR'), x0, me.xp, 1300); $('#wLvR').dataset.suf = '';
      setTimeout(() => { $('#wLvR').textContent = me.xp + ' XP'; if (l1 > l0) { $('#wLvL').textContent = 'Рівень ' + l1; bar.style.transition = 'none'; bar.style.width = '0%'; requestAnimationFrame(() => { bar.style.transition = ''; bar.style.width = Math.round(100 * (me.xp - a1) / (b1 - a1)) + '%'; }); } }, 1450);
    }));
  } else $('#wBarBox').hidden = true;
  w.classList.add('on'); confetti($('#cf')); chime(r && r.level_after > r.level_before);
  setTimeout(() => { countUp($('#wX'), 0, xp, 900, '+'); countUp($('#wC'), 0, coins, 900, '+'); }, 250);
  if (logged) {
    const coinsBefore = before ? before.coins : me.coins - coins, n = Math.min(10, Math.max(4, Math.round(coins / 2)));
    let shown = coinsBefore; setCoins(shown);
    flyCoins($('#wC').getBoundingClientRect(), n, i => {
      coinTick(); shown = i === n - 1 ? me.coins : Math.round(coinsBefore + (coins * (i + 1)) / n);
      setCoins(shown); window.In4Shell && In4Shell.bump();
    });
    setTimeout(hud, 1600);
  }
  w._task = task;
}
function closeWin(goNext) {
  $('#win').classList.remove('on');
  const t = $('#win')._task;
  if (goNext && t) {
    const i = L.tasks.indexOf(t), nx = L.tasks.slice(i + 1).find(x => !doneSet.has(x.id)) || L.tasks.find(x => !doneSet.has(x.id));
    if (nx) { $('#t-' + nx.id).scrollIntoView({ behavior: 'smooth', block: 'start' }); setTimeout(() => nx._cm && !touch && nx._cm.focus(), 700); }
    else toast('Усі завдання виконано! Ти супер 🏆', 4000);
  }
  if (uid && jget(K.pend(), []).length && token) setTimeout(claimPending, 5600);
}

/* ---------- картка завдання ---------- */
function buildTask(task) {
  const el = document.createElement('article');
  el.className = 'task'; el.id = 't-' + task.id; el.dataset.id = task.id;
  el.innerHTML = `
    <div class="tl">
      <div class="tn"><span class="num">${task.hw ? 'ДЗ ' + task.n : '№ ' + task.n}</span>
        <span class="rw">+${task.xp} XP</span><span class="rw"><img src="${COIN}" alt="">+${task.coins}</span><span class="ok">✓ Виконано</span></div>
      <h2>${esc(task.title)}</h2>
      <div class="txt">${task.text}</div>
      ${task.sample ? `<div class="sample" aria-label="Зразок коду — перепиши його в редактор"><span class="lb">${task.sampleLabel || 'Перепиши цей код'}</span><div class="cv"><canvas></canvas></div></div>` : ''}
      <ul class="req">${task.req.map(r => `<li><span>${r}</span></li>`).join('')}</ul>
      <div class="tip">✍️ Вставляти готовий код не можна — тільки набирати. Так руки запам’ятовують Python.</div>
    </div>
    <div class="tr">
      <div class="eh"><b>main.py</b><span class="sv"></span><span class="sp"></span><button class="mini rs" type="button">✕ Очистити</button></div>
      <div class="keys" role="toolbar" aria-label="Символи"></div>
      ${task.module ? `<div class="modf"><span>📄 ${esc(task.module.name)}.py — файл-модуль поруч (його можна змінювати)</span><textarea spellcheck="false" rows="${task.module.src.split('\n').length}" aria-label="Файл-модуль ${esc(task.module.name)}.py">${esc(task.module.src)}</textarea></div>` : ''}
      <div class="ed"><div class="ph">${esc(task.placeholder || '# Набери код тут')}</div></div>
      <div class="act"><button class="pill run" type="button">▶︎ Запустити й перевірити</button></div>
      <div class="out" aria-live="polite"><span class="sys">Тут з'явиться результат програми.</span></div>
      <div class="shut"><div><b>⏸</b><p class="s1">Урок поки що закритий вчителем. Код, який ти вже набрав, збережено.</p><p class="s2">Це завдання поки що вимкнене вчителем.</p></div></div>
      <div class="lock"><div><b>🔒</b><p>Увійди своїм кодом, щоб почати. Прогрес зберігається після кожного завдання.</p><button class="pill p-lime lg" type="button">Увійти</button></div></div>
    </div>`;
  $('.lock .lg', el).onclick = () => openLogin();
  if (task.sample) requestAnimationFrame(() => drawSample($('canvas', el), task.sample));

  const st = { typed: 0, pastes: 0, tries: 0, ms: 0, runs: 0 };
  task._st = st;
  const cm = CodeMirror($('.ed', el), {
    mode: { name: 'python', version: 3 }, lineNumbers: true, indentUnit: 4, tabSize: 4, autoCloseBrackets: true, matchBrackets: true,
    lineWrapping: true, inputStyle: 'contenteditable', spellcheck: false, autocorrect: false, autocapitalize: false, dragDrop: false, value: '', readOnly: 'nocursor',
    extraKeys: { Tab: c => c.replaceSelection('    '), 'Ctrl-Enter': () => run(), 'Cmd-Enter': () => run() }
  });
  task._cm = cm;
  const fld = cm.getInputField();
  ['autocomplete', 'autocorrect', 'autocapitalize'].forEach(a => fld.setAttribute(a, 'off'));
  fld.setAttribute('data-form-type', 'other'); fld.setAttribute('aria-label', 'Код завдання ' + task.n);
  const ph = $('.ph', el), setPh = () => { ph.style.display = cm.getValue() ? 'none' : ''; };
  setPh();
  // заборона вставки
  const nope = () => { st.tries++; save(); toast('Вставляти не можна ✋ Набери код сам — так він краще запам’ятається', 3200); };
  cm.on('beforeChange', (c, ch) => {
    if (ch.origin === 'paste' || ch.origin === 'drop') { ch.cancel(); nope(); }
    else In4Hints.plain(c, ch);
  });
  cm.getWrapperElement().addEventListener('paste', e => { e.preventDefault(); e.stopPropagation(); nope(); }, true);
  cm.getWrapperElement().addEventListener('drop', e => { e.preventDefault(); e.stopPropagation(); nope(); }, true);
  // лічильник набраних символів і часу набору
  let last = 0;
  cm.on('change', (c, ch) => {
    if (task._load) { setPh(); return; }
    const ins = ch.text.join('\n').replace(/\s/g, '').length;
    if (ch.origin === '+input' || ch.origin === '*compose' || ch.origin === 'in4key') {
      if (ins > 24) st.pastes++; else st.typed += ins;          // великий шматок за раз (підказка клавіатури, автозаміна) не рахується набраним, але й не блокує
      const now = Date.now(); if (last) st.ms += Math.min(30000, now - last); last = now;
    }
    setPh(); save(); clearErr();
  });
  // збереження: одразу на пристрій, за 2 с — на сервер
  const sv = $('.sv', el);
  task._status = k => { sv.className = 'sv ' + k; sv.textContent = { saving: '● зберігаю…', saved: '☁ збережено', local: '⚠ збережено на пристрої', '': '' }[k] ?? ''; };
  let saveT;
  function save() {
    if (!uid) return;
    store.set(K.code(task.id), cm.getValue()); store.set(K.stats(task.id), JSON.stringify(st)); store.set(K.ts(task.id), String(Date.now()));
    task._dirty = true; task._status('saving'); clearTimeout(saveT); saveT = setTimeout(() => task._push(), 2000);
  }
  task._push = async () => {
    clearTimeout(saveT); if (!uid || !token) return;
    const code = cm.getValue(), stats = { ...st };
    try { await rpc('student_task_save', { p_token: token, p_task: task.id, p_code: code, p_stats: stats }); if (cm.getValue() === code) task._dirty = false; task._status(task._dirty ? 'saving' : 'saved'); }
    catch (e) { task._status('local'); if (e.hint === 'closed') { task._dirty = false; checkOpen(); return; } if (e.hint === 'auth') { openLogin('Сесія завершилась — увійди ще раз. Твій код збережено на цьому пристрої.'); } else setTimeout(() => task._dirty && task._push(), 15000); }
  };
  function clearErr() { cm.eachLine(l => cm.removeLineClass(l, 'background', 'errline')); }
  $('.rs', el).onclick = () => { if (!me) return openLogin(); if (!cm.getValue() || confirm('Очистити код цього завдання?')) { task._load = true; cm.setValue(''); task._load = false; Object.assign(st, { typed: 0, pastes: 0, ms: 0 }); last = 0; save(); cm.focus(); } };
  // символи для телефона
  if (touch) {
    const K = [['⇥', '    ', 'w'], [':'], ['('], [')'], ['"'], ["'"], ['='], ['+'], [','], ['.'], ['#'], ['['], [']'], ['*'], ['-'], ['/'], ['_'], [';'], ['←', 'L', 'w'], ['→', 'R', 'w']];
    const kb = $('.keys', el); kb.classList.add('on');
    kb.innerHTML = K.map(([l, v, w], i) => `<button type="button" data-i="${i}" class="${w || ''}">${l}</button>`).join('');
    kb.addEventListener('pointerdown', e => e.preventDefault());
    kb.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const [l, v] = K[+b.dataset.i];
      if (v === 'L') cm.execCommand('goCharLeft'); else if (v === 'R') cm.execCommand('goCharRight');
      else { const a = cm.getCursor('from'), z = cm.getCursor('to'); cm.replaceRange(v || l, a, z, 'in4key'); }
      cm.focus();
    });
  }
  // інлайн-введення для input()
  const out = $('.out', el);
  const askInput = (p, log) => new Promise(res => {
    if (p) { const s = document.createElement('span'); s.textContent = p; out.appendChild(s); }
    const row = document.createElement('div'); row.className = 'inrow';
    row.innerHTML = '<input type="text" autocomplete="off" aria-label="Введення"><button type="button">OK</button>';
    out.appendChild(row); const inp = $('input', row); setTimeout(() => inp.focus(), 30);
    const ok = () => { const v = inp.value; row.remove(); const s = document.createElement('span'); s.style.color = '#d3f75b'; s.textContent = v + '\n'; out.appendChild(s); log(v); res(v); };
    $('button', row).onclick = ok; inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); ok(); } };
  });

  async function run() {
    if (document.body.classList.contains('closed') || el.classList.contains('off')) return toast('Поки що закрито вчителем ⏸');
    if (!me) return openLogin();
    if (busy) return; busy = true;
    const btn = $('.run', el); btn.disabled = true; btn.textContent = '⏳ Виконую…';
    clearErr(); out.innerHTML = ''; st.runs++; save();
    const code = cm.getValue();
    const modTa = $('.modf textarea', el), userMods = task.module ? { [task.module.name]: modTa.value } : null;
    let res, runs = null;
    if (task.tests) {
      // прихована перевірка на кількох наборах даних: input() отримує значення з тесту
      runs = [];
      for (const [ti, t] of task.tests.entries()) {
        const q = (t.inputs || []).slice();
        const head = document.createElement('div'); head.className = 'th1';
        head.textContent = `Тест ${ti + 1}` + (t.inputs && t.inputs.length ? ` · ввід: ${t.inputs.join(', ')}` : '') + (t.modules ? ' · інший файл-модуль' : ''); out.appendChild(head);
        const r = await runPy(code, out, (p, log) => { const v = q.length ? q.shift() : ''; const s = document.createElement('span'); if (p) { s.textContent = p; out.appendChild(s); } const e2 = document.createElement('span'); e2.style.color = '#d3f75b'; e2.textContent = v + '\n'; out.appendChild(e2); log(v); return Promise.resolve(v); }, t.modules || userMods);
        runs.push({ ...r, text: r.outOnly || '', inputs: t.inputs || [], lines: (r.outOnly || '').split('\n').map(x => x.trim()).filter(Boolean), num: k => r.g && r.g[k] && (r.g[k].t === 'int' || r.g[k].t === 'float') ? r.g[k].v : null });
        if (!r.ok) { res = r; break; }
        res = r;
      }
    } else res = await runPy(code, out, askInput, userMods);
    const lis = $$('.req li', el);
    const nope_ = (why, w) => window.In4Help && In4Help.fail(task.id, { title: `${L.title || document.title.split(' — ')[0]} · ${task.hw ? 'ДЗ ' + task.n : '№ ' + task.n} «${task.title}»`, hash: '#t-' + task.id, why, code, w }), yes_ = () => window.In4Help && In4Help.ok(task.id);
    if (!res.ok) {
      const b = document.createElement('span'); b.className = 'hint';
      b.textContent = (res.err.line ? `Рядок ${res.err.line}: ` : '') + res.err.hint;
      const s = document.createElement('small'); s.textContent = res.err.raw; b.appendChild(s); out.appendChild(b);
      if (res.err.line) cm.addLineClass(res.err.line - 1, 'background', 'errline');
      lis.forEach(li => li.className = ''); nope_((res.err.line ? `Рядок ${res.err.line}: ` : '') + res.err.hint + ' · ' + res.err.raw);
    } else {
      const G = res.g;   // p замість P (і навпаки) — не помилка, якщо програма працює
      Object.keys(G).filter(k => k.length === 1).forEach(k => { const o = k === k.toLowerCase() ? k.toUpperCase() : k.toLowerCase(); if (!(o in G)) Object.defineProperty(G, o, { value: G[k], enumerable: false }); });
      const ctx = { code, runs, out: res.text, lines: res.text.split('\n').map(s => s.trim()).filter(Boolean), g: G, num: k => G[k] && (G[k].t === 'int' || G[k].t === 'float') ? G[k].v : null };
      let marks = [];
      try { marks = task.check(ctx); } catch (e) { marks = task.req.map(() => false); }
      lis.forEach((li, i) => li.className = marks[i] ? 'y' : 'n');
      const ok = marks.length && marks.every(Boolean);
      const m = document.createElement('span');
      if (!ok) {
        m.className = 'bad';
        const first = task.req[marks.findIndex(x => !x)];
        m.innerHTML = 'Майже! Програма працює, але ще не все з умов виконано: <b>' + first.replace(/<[^>]+>/g, '') + '</b>. Порівняй результат на екрані з умовою ліворуч.';
        out.appendChild(m); nope_('Не виконано умову: ' + first.replace(/<[^>]+>/g, ''));
      } else {
        m.className = 'good'; m.textContent = '✓ Усе правильно!'; out.appendChild(m);
        const stats = { len: code.replace(/\s/g, '').length, typed: st.typed, pastes: st.pastes, ms: st.ms, runs: st.runs, tries: st.tries };
        task._push();
        if (doneSet.has(task.id)) yes_(), toast('Це завдання вже зараховано раніше ✓');
        else {
          try { const { r, before } = await claim(task, stats); hud(); yes_(); if (r.awarded) celebrate(task, r, before); else toast('Це завдання вже зараховано раніше ✓'); }
          catch (e) {
            if (e.hint === 'net') { addPending(task.id, stats); doneSet.add(task.id); hud(); const b = document.createElement('span'); b.className = 'bad'; b.textContent = 'Немає інтернету — завдання виконано й запам’ятовано. Нагорода прийде, щойно з’явиться зв’язок.'; out.appendChild(b); setTimeout(claimPending, 15000); }
            else if (e.hint === 'auth') { addPending(task.id, stats); openLogin('Сесія завершилась — увійди ще раз, і нагорода за це завдання зарахується.'); }
            else { const b = document.createElement('span'); b.className = 'bad'; b.textContent = e.message; out.appendChild(b); if (e.hint === 'closed') loadMe(); else if (e.hint !== 'rate') nope_('Код правильний, але сайт не зарахував: ' + e.message, 2); }
          }
        }
      }
    }
    btn.disabled = false; btn.textContent = '▶︎ Запустити й перевірити'; busy = false;
  }
  $('.run', el).onclick = run;
  return el;
}

/* ---------- старт ---------- */
window.In4Tasks = {
  init(cfg) {
    L = cfg;
    const box = $('#tasks');
    $('.dots').innerHTML = L.tasks.map(t => `<a href="#t-${t.id}" data-id="${t.id}" class="${t.hw ? 'hw' : ''}" title="${esc(t.title)}">${t.hw ? 'Д' + t.n : t.n}</a>`).join('');
    let hwShown = false;
    L.tasks.forEach(t => {
      if (t.hw && !hwShown) { hwShown = true; const h = document.createElement('h2'); h.className = 'sect'; h.innerHTML = 'Домашнє завдання <span>вдома</span>'; box.appendChild(h); }
      box.appendChild(buildTask(t));
    });
    $('#meOut').onclick = () => openLogin();
    $('#meExit').onclick = logout;
    $('#lgGo').onclick = doLogin; $('#lgCode').onkeydown = e => { if (e.key === 'Enter') doLogin(); };
    $('#lgNo').onclick = () => $('#login').classList.remove('on');
    $('#wNext').onclick = () => closeWin(true);
    $('#wLogin').onclick = () => { closeWin(false); openLogin('Увійди — і нагорода за виконані завдання зарахується одразу.'); };
    $('#win').addEventListener('click', e => { if (e.target.id === 'win') closeWin(false); });
    addEventListener('keydown', e => { if (e.key === 'Escape') { closeWin(false); $('#login').classList.remove('on'); } });
    // Ctrl+V поза редактором — не страшно, а копіювати зразок неможливо (це canvas)
    checkOpen(); loadMe();
    window.in4test = { celebrate, L: () => L, me: () => me };
  }
};
})();
