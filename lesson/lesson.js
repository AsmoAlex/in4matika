/* in4 — рушій інтерактивних уроків: живий код, ігри з нагородою, квізи, вхід, святкування */
(() => {
const API = { url: 'https://fdsqpjgaeczjvuyhtczk.supabase.co', key: 'sb_publishable_eh4-relklduaxmz7EkGOSg_9MH_6-2p' };
const TK = 'in4.student', ROOT = document.currentScript.src.replace(/lesson\/lesson\.js.*$/, '');
const COIN = ROOT + 'app/assets/baitsy.svg';
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} } };
const levelOf = xp => Math.max(1, Math.floor((1 + Math.sqrt(1 + Math.max(xp, 0) / 12.5)) / 2));
async function rpc(fn, args) {
  let r;
  try { r = await fetch(`${API.url}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: API.key, 'Content-Type': 'application/json' }, body: JSON.stringify(args) }); }
  catch { throw Object.assign(new Error('Немає зв\'язку з сервером.'), { hint: 'net' }); }
  const t = await r.text(); let d = null; try { d = t ? JSON.parse(t) : null; } catch { d = t; }
  if (!r.ok) throw Object.assign(new Error((d && d.message) || 'Щось пішло не так.'), { hint: d && d.hint });
  return d;
}
function toast(m, ms = 2600) { let t = $('#toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); } t.textContent = m; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), ms); }

/* ---------- звуки ---------- */
let actx;
function tone(freqs, type = 'triangle', step = .09, vol = .14) {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    freqs.forEach((f, i) => { const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + i * step;
      o.type = type; o.frequency.value = f; o.connect(g); g.connect(actx.destination);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + .3); o.start(t); o.stop(t + .32); });
  } catch {}
}
const sfx = { ok: () => tone([660, 880], 'triangle', .07, .1), bad: () => tone([220, 160], 'square', .09, .05), win: () => tone([523, 659, 784, 1047, 1319]), coin: () => tone([1320, 1760], 'square', .05, .04), tick: () => tone([900], 'square', .02, .03) };

/* ---------- Python (Skulpt) ---------- */
function explain(err, code) {
  const raw = err && err.toString ? err.toString() : String(err);
  const type = (raw.match(/^(\w+)/) || [])[1] || '';
  let line = null; try { if (err.traceback && err.traceback.length) line = err.traceback[0].lineno; } catch {}
  const nm = (raw.match(/name '([^']+)' is not defined/) || [])[1];
  let hint = 'Щось пішло не так. Перевір цей рядок.';
  if (type === 'SyntaxError' && /EOF|parenthes|bracket|string/i.test(raw)) hint = 'Не закрита дужка або лапка.';
  else if (type === 'SyntaxError' && line && window.In4Hints && In4Hints.indent(code || '', line)) hint = In4Hints.indent(code || '', line);
  else if (type === 'SyntaxError') hint = 'Синтаксична помилка: зайва чи пропущена дужка, лапка, кома або двокрапка.';
  else if (/indent/i.test(raw)) hint = 'Неправильний відступ на початку рядка.';
  else if (type === 'NameError' && nm) hint = (window.In4Hints && In4Hints.name(nm, code || '')) || `Python не знає «${nm}». Перевір написання або лапки навколо тексту.`;
  else if (type === 'TypeError' && /concaten|unsupported operand|can only/i.test(raw)) hint = 'Текст і число не можна просто додавати. Перетвори: int(...) або str(...).';
  else if (type === 'ValueError' && /int\(\)|float/.test(raw)) hint = 'Це не схоже на число — int() і float() перетворюють лише цифри.';
  else if (type === 'ZeroDivisionError') hint = 'Ділення на нуль — так не можна.';
  else if (type === 'TypeError') hint = 'Неправильний тип даних.';
  else if (/time limit/i.test(raw)) hint = 'Програма працює надто довго. Можливо, цикл не закінчується.';
  return { raw, line, hint };
}
const pyJs = v => { try {
  if (v instanceof Sk.builtin.bool) return { t: 'bool', v: Sk.ffi.remapToJs(v) };
  if (v instanceof Sk.builtin.int_ || v instanceof Sk.builtin.lng) return { t: 'int', v: Number(Sk.ffi.remapToJs(v)) };
  if (v instanceof Sk.builtin.float_) return { t: 'float', v: Number(Sk.ffi.remapToJs(v)) };
  if (v instanceof Sk.builtin.str) return { t: 'str', v: Sk.ffi.remapToJs(v) };
} catch {} return null; };
/* run(code, {print(s), input(prompt) -> Promise|string, modules:{name: src}, turtle: elId}) -> {ok, text, g, err} */
async function runPy(code, o = {}) {
  let text = '';
  const pre = window.In4Hints && In4Hints.precheck(code); if (pre) return { ok: false, text, err: pre };
  if (o.turtle) { (Sk.TurtleGraphics || (Sk.TurtleGraphics = {})).target = o.turtle; Sk.TurtleGraphics.width = o.tw || 400; Sk.TurtleGraphics.height = o.th || 400; }
  // ліміт часу стосується роботи програми, а не того, скільки учень набирає відповідь
  const typed = t0 => { Sk.execStart = new Date(+(Sk.execStart || Date.now()) + (Date.now() - t0)); };
  Sk.configure({
    output: s => { text += s; o.print && o.print(s); }, __future__: Sk.python3,
    read: x => { const m = o.modules && Object.keys(o.modules).find(k => x === `./${k}.py` || x === `${k}.py` || x.endsWith(`/${k}.py`));
      if (m) return o.modules[m];
      if (!Sk.builtinFiles || !Sk.builtinFiles.files[x]) throw "Модуль не знайдено: '" + x + "'"; return Sk.builtinFiles.files[x]; },
    inputfun: p => { const t0 = Date.now(), r = o.input ? o.input(p) : ''; if (p) text += p; return Promise.resolve(r).then(v => { typed(t0); text += v + '\n'; return v; }); },
    inputfunTakesPrompt: true, execLimit: o.limit || 6000, yieldLimit: 100, killableWhile: true, killableFor: true
  });
  try {
    const mod = await Sk.misceval.asyncToPromise(() => Sk.importMainWithBody('<stdin>', false, code, true));
    const g = {}; for (const k in mod.$d) { if (k.startsWith('__')) continue; const v = pyJs(mod.$d[k]); if (v) g[k.replace(/_\$r[nw]\$$/, '')] = v; }
    return { ok: true, text, g };
  } catch (e) { return { ok: false, text, err: explain(e, code) }; }
}

/* ---------- живі приклади коду ---------- */
function mountTry(el) {
  const src = ($('textarea', el) || el).value || el.textContent;
  const inputs = (el.dataset.input || '').split('|').filter(Boolean);
  const modules = {}; Object.keys(el.dataset).filter(k => /^mod[A-Z]/.test(k)).forEach(k => modules[k[3].toLowerCase() + k.slice(4)] = el.dataset[k].replace(/\\n/g, '\n'));
  el.innerHTML = `<div class="th"><i></i><i></i><i></i><span>&nbsp;${esc(el.dataset.title || 'спробуй сам — зміни код і запусти')}</span><span class="sp"></span></div>
    ${Object.keys(modules).map(m => `<div class="modf"><span>📄 ${esc(m)}.py — сусідній файл-модуль</span><textarea data-m="${esc(m)}" spellcheck="false" rows="${modules[m].split('\n').length}">${esc(modules[m])}</textarea></div>`).join('')}
    <div class="ed"></div><div class="act"><button class="pill run" type="button">▶︎ Запустити</button><button class="pill rs" type="button">↺ Як було</button></div>
    <div class="out" aria-live="polite"><span class="sys">Тут буде результат</span></div>`;
  const cm = CodeMirror($('.ed', el), { value: src.replace(/^\n+|\s+$/g, ''), mode: { name: 'python', version: 3 }, lineNumbers: true, indentUnit: 4, tabSize: 4,
    viewportMargin: Infinity, lineWrapping: true, inputStyle: 'contenteditable', autoCloseBrackets: true, matchBrackets: true, extraKeys: { Tab: c => c.replaceSelection('    ') } });
  cm.getInputField().setAttribute('autocomplete', 'off'); if (window.In4Hints && In4Hints.plain) cm.on('beforeChange', (_, ch) => In4Hints.plain(cm, ch));
  const out = $('.out', el);
  $('.rs', el).onclick = () => cm.setValue(src.replace(/^\n+|\s+$/g, ''));
  $('.run', el).onclick = async () => {
    out.innerHTML = ''; let qi = 0;
    const print = s => { const sp = document.createElement('span'); sp.textContent = s; out.appendChild(sp); out.scrollTop = out.scrollHeight; };
    const input = p => {
      if (p) print(p);
      if (el.dataset.auto && qi < inputs.length) { const v = inputs[qi++]; print(v + '\n'); return v; }
      return new Promise(res => {
        const row = document.createElement('div'); row.className = 'inrow';
        row.innerHTML = `<input type="text" autocomplete="off" aria-label="Введення" placeholder="${esc(inputs[qi++] || '')}"><button type="button">OK</button>`;
        out.appendChild(row); const inp = $('input', row); setTimeout(() => inp.focus({ preventScroll: true }), 30);
        const ok = () => { const v = inp.value; row.remove(); const s = document.createElement('span'); s.style.color = '#d3f75b'; s.textContent = v + '\n'; out.appendChild(s); res(v); };
        $('button', row).onclick = ok; inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); ok(); } };
      });
    };
    $$('.modf textarea', el).forEach(t => modules[t.dataset.m] = t.value);
    const hp = window.In4Help, hid = 'try-' + L.lesson + '-' + $$('.try').indexOf(el);
    const r = await runPy(cm.getValue(), { modules, print: s => { if (!s.length) return; const sp = document.createElement('span'); sp.textContent = s; out.appendChild(sp); }, input });
    if (!r.ok) { const b = document.createElement('div'); b.className = 'err'; b.textContent = (r.err.line ? `Рядок ${r.err.line}: ` : '') + r.err.hint; out.appendChild(b); hp && hp.fail(hid, { title: helpT(el.dataset.title || 'приклад коду'), why: b.textContent + ' · ' + r.err.raw, code: cm.getValue() }); }
    else if (!r.text) out.innerHTML = '<span class="sys">Програма виконалась, але нічого не вивела</span>';
    if (r.ok && hp) hp.ok(hid);
  };
}

/* ---------- стан учня, HUD, вхід ---------- */
let L = null, token = store.get(TK), me = null, results = {};
function hud() {
  if (window.In4Shell) In4Shell.set(me);
  if (!$('#meIn')) return;
  if (me) { $('#meIn').hidden = false; $('#meOut').hidden = true; $('#meLv').textContent = (me.nickname ? me.nickname + ' · ' : '') + 'Рів. ' + levelOf(me.xp); $('#meCoins').textContent = me.coins; }
  else { $('#meIn').hidden = true; $('#meOut').hidden = false; }
  $$('.gstars a').forEach(a => { const r = results[a.dataset.g]; a.classList.toggle('ok', !!r); a.textContent = r ? '★'.repeat(r.stars) : '☆'; });
  $$('.rwchip').forEach(c => { const r = results[c.dataset.g], st = $('.rs', c); if (st) st.innerHTML = [1, 2, 3].map(i => `<span class="${r && r.stars >= i ? 'on' : ''}">★</span>`).join(''); });
  $$('#gdots button').forEach(d => { const r = results[d.dataset.g]; d.classList.toggle('ok', !!r); });
  $$('.game').forEach(g => { const r = results[g.dataset.game]; const st = $('.gh .st', g); if (st) st.innerHTML = [1, 2, 3].map(i => `<span class="${r && r.stars >= i ? 'on' : ''}">★</span>`).join(''); });
}
async function loadMe() {
  if (!token) return hud();
  try {
    const r = await rpc('student_games', { p_token: token, p_lesson: L.lesson });
    me = r.me; results = {}; r.games.forEach(g => { if (g.stars) results[g.id] = { stars: g.stars, best: g.best }; });
    L.open = r.lesson_open;
  } catch (e) { if (e.hint === 'auth' || e.hint === 'blocked') { token = null; store.set(TK, null); me = null; } }
  hud();
}
function openLogin(why) {
  $('#lgWhy').textContent = why || 'Введи свій код з картки, щоб отримувати XP і Байтси за ігри уроку.';
  $('#lgErr').textContent = ''; $('#login').classList.add('on'); setTimeout(() => $('#lgCode').focus(), 50);
}
async function doLogin() {
  const code = $('#lgCode').value.trim(); if (!code) return;
  $('#lgGo').disabled = true; $('#lgErr').textContent = '';
  try { const r = await rpc('student_login', { p_code: code }); token = r.token; store.set(TK, token); $('#login').classList.remove('on'); $('#lgCode').value = ''; await loadMe(); toast('Ти увійшов! Тепер ігри приносять нагороди 🎉'); if (pending) { const p = pending; pending = null; finish(p.id, p.stars, p.score); } }
  catch (e) { $('#lgErr').textContent = e.message; }
  $('#lgGo').disabled = false;
}

/* ---------- нагорода й святкування ---------- */
let pending = null;
function confetti(cv) {
  const g = cv.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const C = ['#d3f75b', '#f2559b', '#b89cf7', '#ffc928', '#ffffff', '#3a5ff0'];
  const P = Array.from({ length: 140 }, (_, i) => ({ x: innerWidth / 2, y: innerHeight * .42, vx: (Math.random() - .5) * 18, vy: -Math.random() * 16 - 4, r: Math.random() * 6 + 4, a: Math.random() * 6, va: (Math.random() - .5) * .4, c: C[i % 6] }));
  let t0 = performance.now();
  (function f(t) { const dt = Math.min(2, (t - t0) / 16.7); t0 = t; g.clearRect(0, 0, innerWidth, innerHeight); let n = 0;
    for (const p of P) { p.vy += .45 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt; if (p.y > innerHeight + 20) continue; n++;
      g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c; g.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); g.restore(); }
    if (n && $('#win').classList.contains('on')) requestAnimationFrame(f); else g.clearRect(0, 0, innerWidth, innerHeight); })(t0);
}
function setCoins(n) { const e = $('#meCoins'); if (e) e.textContent = n; if (window.In4Shell) In4Shell.coins(n); }
function countUp(el, to, ms) { const t0 = performance.now(); (function f(t) { const k = Math.min(1, (t - t0) / ms); el.textContent = '+' + Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f); })(t0); }
function flyCoins(from, n, onEach) {
  const box = (window.In4Shell && In4Shell.coinBox()) || $('#meCoinsBox'); if (!box) return; const to = box.getBoundingClientRect(), tx = to.left + 12, ty = to.top + to.height / 2 - 14;
  for (let i = 0; i < n; i++) {
    const c = document.createElement('img'); c.src = COIN; c.className = 'fly'; c.alt = '';
    const sx = from.left + from.width / 2 + (Math.random() - .5) * 60, sy = from.top + from.height / 2;
    c.style.left = sx + 'px'; c.style.top = sy + 'px'; document.body.appendChild(c);
    const mx = (sx + tx) / 2 + (Math.random() - .5) * 160, my = Math.min(sy, ty) - 60 - Math.random() * 60;
    c.animate([{ transform: 'translate(0,0) scale(.3)', opacity: 0 }, { transform: `translate(${mx - sx}px,${my - sy}px) scale(1.15)`, opacity: 1, offset: .45 }, { transform: `translate(${tx - sx}px,${ty - sy}px) scale(.7)`, opacity: 1 }],
      { duration: 800, delay: 450 + i * 80, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'both' }).onfinish = () => { c.remove(); onEach && onEach(i); };
  }
}
function celebrate(title, stars, r, sub) {
  const w = $('#win');
  $('#wTitle').textContent = title;
  $('#wStars').innerHTML = [1, 2, 3].map(i => `<span class="${i <= stars ? 'on' : ''}" style="animation-delay:${.25 + i * .18}s">★</span>`).join('');
  $('#wSub').innerHTML = sub || '';
  $('#wGain').hidden = !r || !(r.xp || r.coins);
  $('#wLogin').hidden = !!token;
  w.classList.add('on'); confetti($('#wcf')); sfx.win();
  if (r && (r.xp || r.coins)) {
    setTimeout(() => { countUp($('#wX'), r.xp, 800); countUp($('#wC'), r.coins, 800); }, 250);
    const c0 = me.coins - r.coins, n = Math.max(3, Math.min(8, r.coins)); let shown = c0; setCoins(c0);
    flyCoins($('#wC').getBoundingClientRect(), n, i => { sfx.coin(); shown = i === n - 1 ? me.coins : Math.round(c0 + r.coins * (i + 1) / n); setCoins(shown); window.In4Shell && In4Shell.bump(); });
    if (r.level_after > r.level_before) setTimeout(() => toast(`🎉 Новий рівень ${r.level_after}!`, 3500), 1500);
  }
}
const helpT = t => `${document.title.split(' — ')[0]} · «${t}»`;
async function finish(id, stars, score) {
  const meta = L.games.find(g => g.id === id) || { title: 'Гра' };
  const prev = results[id];
  const msg = stars === 3 ? 'Ідеально!' : stars === 2 ? 'Чудово!' : 'Пройдено!';
  if (!token) { pending = { id, stars, score }; celebrate(msg, stars, null, `«${esc(meta.title)}» пройдено. <b>Увійди своїм кодом</b>, щоб отримати +${meta.xp} XP і +${meta.coins} Байтсів.`); return; }
  if (L.open === false) { celebrate(msg, stars, null, 'Урок поки закритий вчителем — нагороди нараховуються, коли він відкриє урок.'); return; }
  try {
    const r = await rpc('student_game', { p_token: token, p_game: id, p_stars: stars, p_score: Math.round(score || 0) });
    window.In4Help && In4Help.ok(id); me = r.me; results[id] = { stars: Math.max(stars, prev ? prev.stars : 0), best: Math.max(score || 0, prev ? prev.best : 0) }; hud();
    const sub = r.xp || r.coins ? (prev ? 'Бонус за три зірки!' : `«${esc(meta.title)}» — перше проходження`) : (stars < 3 && (!prev || prev.stars < 3) ? `Збери 3 ★ — і отримаєш ще +${meta.bonus3 || 5} Б` : 'Нагороду за цю гру вже отримано — але рекорд є рекорд!');
    celebrate(msg, stars, r, sub);
  } catch (e) {
    if (e.hint === 'auth') { token = null; store.set(TK, null); me = null; hud(); pending = { id, stars, score }; openLogin('Сесія завершилась — увійди ще раз, і нагорода зарахується.'); }
    else if (e.hint === 'rate') setTimeout(() => finish(id, stars, score), 3500);
    else { celebrate(msg, stars, null, esc(e.message)); if (e.hint !== 'net' && e.hint !== 'closed') window.In4Help && In4Help.fail(id, { title: helpT(meta.title), hash: '#' + id, why: 'Гру пройдено, але сайт не зарахував: ' + e.message, w: 2 }); }
  }
}

/* ---------- рамка гри ---------- */
const games = {};
function mountGame(el) {
  const id = el.dataset.game, meta = L.games.find(g => g.id === id) || { title: id, xp: 10, coins: 5 };
  el.id = el.id || id;
  const body = document.createElement('div'); body.className = 'gb';
  el.innerHTML = `<div class="gh"><b>🎮 ${esc(meta.title)}</b><span class="sp"></span><span class="rw">+${meta.xp} XP</span><span class="rw"><img src="${COIN}" alt="">+${meta.coins}</span><span class="st"></span></div>`;
  el.appendChild(body);
  // кожна помилка в грі звучить через sfx.bad, правильна відповідь — через sfx.ok: з них і рахуємо труднощі
  const H = () => window.In4Help, seen = () => { const c = $('.CodeMirror', body), q = $('.q,.goal,h4', body), x = $('.ex:not([hidden]),.err', body); return { code: c && c.CodeMirror ? c.CodeMirror.getValue() : ($$('input[type=text],input:not([type]),textarea', body).map(x => x.value).filter(Boolean).join('\n') || undefined), why: [q && q.textContent, x && x.textContent].filter(Boolean).join(' → ') || 'Неправильна відповідь у грі' }; };
  const gs = { ...sfx, bad: () => { sfx.bad(); H() && setTimeout(() => H().fail(id, { title: helpT(meta.title), hash: '#' + el.id, ...seen() }), 30); }, ok: () => { sfx.ok(); H() && H().step(id); } };
  const fn = games[id]; if (fn) fn(body, { finish: (stars, score) => { H() && H().ok(id); finish(id, stars, score); }, sfx: gs, toast, runPy, esc, $, $$ });
}

/* ---------- квіз ---------- */
/* пояснення лишається на екрані, доки учень сам не натисне «Далі» */
function next(body, go, last) {
  const d = document.createElement('div'); d.className = 'gnext'; d.innerHTML = `<button class="gbtn" type="button">${last ? 'Завершити' : 'Далі →'}</button>`;
  const b = $('button', d); b.onclick = () => { b.disabled = true; go(); }; body.appendChild(d); b.focus({ preventScroll: true });
  const r = d.getBoundingClientRect(), low = innerHeight - 96; if (r.bottom > low) scrollBy({ top: r.bottom - low, behavior: 'smooth' });
}
function quiz(body, api, qs) {
  let i = 0, right = 0, firstTry = true;
  const draw = () => {
    if (i >= qs.length) { const st = right === qs.length ? 3 : right >= qs.length * .7 ? 2 : 1;
      body.innerHTML = `<div class="qz"><p class="q">Результат: ${right} з ${qs.length} з першої спроби</p><button class="gbtn alt" type="button">↺ Ще раз</button></div>`;
      $('button', body).onclick = () => { i = 0; right = 0; draw(); }; api.finish(st, right); return; }
    const q = qs[i]; firstTry = true;
    body.innerHTML = `<div class="qz"><div class="bar"><i style="width:${100 * i / qs.length}%"></i></div><p class="q">${i + 1}. ${q.q}</p><div class="opts">${q.o.map((o, k) => `<button type="button" data-k="${k}">${o}</button>`).join('')}</div><p class="ex" hidden></p></div>`;
    $$('.opts button', body).forEach(b => b.onclick = () => {
      const k = +b.dataset.k;
      if (k === q.a) { b.classList.add('y'); api.sfx.ok(); if (firstTry) right++; $('.ex', body).hidden = false; $('.ex', body).innerHTML = '✓ ' + (q.e || 'Правильно!');
        $$('.opts button', body).forEach(x => x.disabled = true); next(body, () => { i++; draw(); }, i === qs.length - 1); }
      else { b.classList.add('n'); api.sfx.bad(); firstTry = false; b.disabled = true; }
    });
  };
  draw();
}


/* ---------- презентація: Скрол / Слайди + крапки вправ ---------- */
const MODE_KEY = 'kodMode';
function deck() {
  const root = document.documentElement;
  const stops = [];
  $$('body > .hero, body > section, body > footer').forEach(sec => {
    const gs = $$(':scope > .wrap > .game[data-game]', sec);
    const rest = $$(':scope > .wrap > *', sec).filter(e => !e.matches('.game, .kick, .h'));
    if (!gs.length || rest.length) stops.push({ sec, game: null });
    gs.forEach(g => stops.push({ sec, game: g }));
  });
  const ex = stops.filter(s => s.game);
  document.body.insertAdjacentHTML('beforeend', `
    <nav class="gdots" id="gdots" aria-label="Практичні вправи уроку">${ex.map((s, i) => {
      const meta = L.games.find(g => g.id === s.game.dataset.game) || { title: 'Вправа' };
      return `<button type="button" data-i="${i}" data-g="${esc(s.game.dataset.game)}" aria-label="Вправа ${i + 1}: ${esc(meta.title)}"><i></i><span>${i + 1}. ${esc(meta.title)}</span></button>`; }).join('')}</nav>
    <div class="dock" id="dock">
      <div class="seg" role="group" aria-label="Режим перегляду"><button id="mScroll" type="button" aria-pressed="true">Скрол</button><button id="mSlides" type="button" aria-pressed="false">Слайди</button></div>
      <div class="nv"><button id="prv" type="button" aria-label="Попередній слайд">‹<span class="tx"> Назад</span></button><span id="cnt2">1 / 1</span><button id="nxt" type="button" aria-label="Наступний слайд"><span class="tx">Далі </span>›</button><button id="fs" type="button" aria-label="На весь екран" title="На весь екран">⛶</button></div>
    </div>`);
  root.classList.add('has-dock');
  const dots = $$('#gdots button');
  let slideMode = false, si = 0, active = -1;
  const setActive = k => { if (k === active) return; active = k; dots.forEach((d, i) => d.classList.toggle('on', i === k)); };
  // скрол-режим: яка вправа зараз на екрані
  const spy = () => {
    if (slideMode) return;
    const mid = innerHeight * .5; let k = -1;
    ex.forEach((s, i) => { const r = s.game.getBoundingClientRect(); if (r.top < mid + 60 && r.bottom > mid - 60) k = i; });
    setActive(k);
  };
  let raf = 0; addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; spy(); }); }, { passive: true });
  addEventListener('resize', spy);
  function show(i, dir) {
    si = Math.max(0, Math.min(stops.length - 1, i));
    root.classList.toggle('back', dir < 0);
    stops.forEach(s => { s.sec.classList.remove('sl-cur'); delete s.sec.dataset.part; s.game && s.game.classList.remove('gcur'); });
    const s = stops[si];
    s.sec.dataset.part = s.game ? 'game' : 'theory';
    if (s.game) s.game.classList.add('gcur');
    s.sec.classList.add('sl-cur'); s.sec.style.animation = 'none'; void s.sec.offsetWidth; s.sec.style.animation = '';
    s.sec.scrollTop = 0;
    $$('.CodeMirror', s.sec).forEach(c => c.CodeMirror && c.CodeMirror.refresh());
    $('#cnt2').textContent = (si + 1) + ' / ' + stops.length;
    $('#prv').disabled = si === 0; $('#nxt').disabled = si === stops.length - 1;
    setActive(ex.indexOf(s));
  }
  function nearest() {
    const mid = innerHeight * .45;
    const gi = stops.findIndex(s => { if (!s.game) return false; const r = s.game.getBoundingClientRect(); return r.top < mid && r.bottom > mid; });
    if (gi >= 0) return gi;
    let best = 0; stops.forEach((s, k) => { if (s.game) return; const r = s.sec.getBoundingClientRect(); if (r.top <= mid) best = k; });
    return best;
  }
  function setMode(m, save) {
    if (m === slideMode) return;
    if (m) { const k = nearest(); slideMode = true; root.classList.add('slides'); show(k, 1); }
    else {
      slideMode = false; const s = stops[si];
      root.classList.remove('slides', 'back');
      stops.forEach(x => { x.sec.classList.remove('sl-cur'); delete x.sec.dataset.part; x.game && x.game.classList.remove('gcur'); });
      $$('.CodeMirror').forEach(c => c.CodeMirror && c.CodeMirror.refresh());
      root.style.scrollBehavior = 'auto'; (s.game || s.sec).scrollIntoView(); root.style.scrollBehavior = ''; spy();
    }
    $('#mScroll').setAttribute('aria-pressed', !m); $('#mSlides').setAttribute('aria-pressed', m);
    if (save) store.set(MODE_KEY, m ? 'slides' : 'scroll');
  }
  const goGame = i => {
    const s = ex[i]; if (!s) return;
    if (slideMode) { const k = stops.indexOf(s); show(k, k >= si ? 1 : -1); }
    else { s.game.scrollIntoView({ behavior: 'smooth', block: 'start' }); setActive(i); }
  };
  dots.forEach(d => d.onclick = () => goGame(+d.dataset.i));
  $('#mScroll').onclick = () => setMode(false, true);
  $('#mSlides').onclick = () => setMode(true, true);
  $('#nxt').onclick = () => show(si + 1, 1);
  $('#prv').onclick = () => show(si - 1, -1);
  $('#fs').onclick = () => { try { const p = document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen(); if (p && p.catch) p.catch(() => {}); } catch {} };
  addEventListener('keydown', e => {
    if (!slideMode || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target.closest('textarea,input,select,[contenteditable]') || $('#win.on, #login.on')) return;
    if (['ArrowRight', 'PageDown'].includes(e.key)) { e.preventDefault(); show(si + 1, 1); }
    else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); show(si - 1, -1); }
    else if (e.key === 'Home') { e.preventDefault(); show(0, -1); }
    else if (e.key === 'End') { e.preventDefault(); show(stops.length - 1, 1); }
  });
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'); if (!a || !slideMode) return;
    const t = document.getElementById(decodeURIComponent(a.getAttribute('href').slice(1))); if (!t) return;
    let k = stops.findIndex(s => s.game && (s.game === t || s.game.contains(t)));
    if (k < 0) k = stops.findIndex(s => s.sec === t || s.sec.contains(t));
    if (k >= 0) { e.preventDefault(); show(k, k >= si ? 1 : -1); }
  });
  if (store.get(MODE_KEY) === 'slides') setMode(true, false); else spy();
  return { dots };
}

/* ---------- reveal ---------- */
function reveal() {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .15 });
  $$('.rv').forEach(el => io.observe(el));
}

window.In4Lesson = {
  game(id, fn) { games[id] = fn; },
  quiz, next, runPy, sfx, toast, esc,
  init(cfg) {
    L = cfg;
    if (!document.querySelector('link[data-in4r]')) document.head.insertAdjacentHTML('beforeend', `<link rel="stylesheet" data-in4r href="${ROOT}lesson/reward.css">`);
    document.body.insertAdjacentHTML('beforeend', `
      <div class="lwin" id="win" role="dialog" aria-modal="true" aria-labelledby="wTitle"><canvas id="wcf"></canvas><div class="wc"><div class="big">🎉</div><h3 id="wTitle"></h3><div class="stars" id="wStars"></div><p class="sub" id="wSub"></p>
        <div class="gain" id="wGain"><div class="gx"><span id="wX">+0</span><small>XP</small></div><div class="gc"><span id="wC">+0</span><small>Байтсів</small></div></div>
        <div class="wbtn"><button class="pill p-ink" id="wLogin" type="button">Увійти</button><button class="pill p-lime" id="wOk" type="button">Далі →</button></div></div></div>
      <div class="lmodal" id="login" role="dialog" aria-modal="true" aria-labelledby="lgT"><div class="mc"><h3 id="lgT">Вхід у in4</h3><p id="lgWhy"></p>
        <input id="lgCode" placeholder="IN4-XXXX-XXXX" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Код учня"><div class="err" id="lgErr"></div>
        <div class="row"><button class="pill" id="lgNo" type="button">Пізніше</button><button class="pill p-lime" id="lgGo" type="button">Увійти</button></div></div></div>`);
    $('#meOut').onclick = () => openLogin();
    $('#lgGo').onclick = doLogin; $('#lgCode').onkeydown = e => { if (e.key === 'Enter') doLogin(); };
    $('#lgNo').onclick = () => $('#login').classList.remove('on');
    $('#wOk').onclick = () => $('#win').classList.remove('on');
    $('#wLogin').onclick = () => { $('#win').classList.remove('on'); openLogin('Увійди — і нагорода за щойно пройдену гру зарахується.'); };
    $('#win').addEventListener('click', e => { if (e.target.id === 'win') $('#win').classList.remove('on'); });
    addEventListener('keydown', e => { if (e.key === 'Escape') { $('#win').classList.remove('on'); $('#login').classList.remove('on'); } });
    if ($('.gstars')) $('.gstars').innerHTML = L.games.map((g, i) => `<a href="#${g.id}" data-g="${g.id}" title="${esc(g.title)}">☆</a>`).join('');
    $$('.rwchip').forEach(c => { const m = L.games.find(g => g.id === c.dataset.g); if (!m) return;
      c.innerHTML = `<span class="rx">+${m.xp} XP</span><span class="rc"><img src="${COIN}" alt="">+${m.coins}</span><span class="rs"></span>`; c.title = `Нагорода: +${m.xp} XP і +${m.coins} Байтсів за перше проходження, ще +${m.bonus3 || 5} Б за три зірки`; });
    $$('.try').forEach(mountTry);
    $$('.game[data-game]').forEach(mountGame);
    reveal(); if (cfg.deck !== false) deck(); hud(); loadMe();
    window.in4lesson = { finish, celebrate, me: () => me };
  }
};
})();
