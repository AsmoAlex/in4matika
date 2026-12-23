/* in4 Лабораторія — меню ігор, панелі поверх сцени, запуск. */
import { Stage, sound, sfx, clamp, THREE, robot, myAvatar } from './engine.js';
import { net, load, send, token } from './net.js';
import { pyReady, runPy } from './py.js';
import { Santa } from './santa.js'; import { Claw } from './claw.js'; import { Space } from './space.js'; import { Bird } from './bird.js'; import { Catch } from './catch.js';
const $ = (s, r = document) => r.querySelector(s), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const touch = matchMedia('(pointer:coarse)').matches;
export const GAMES = {
  claw: { t: 'Лаб-клешня', cls: Claw, c: '#f2559b', xp: 110, b: 35, extra: 'і бейдж', how: ['Клешнею керує твоя програма. Команди: move, down, grab, up, drop.', 'Числа на краях поля — це x та y кульки. Число на стінці показує, наскільки опуститись.', 'За одну програму можна забрати кілька кульок. Що менше запусків, то більше зірок.'] },
  santa: { t: 'Санта, пуск!', cls: Santa, c: '#5a82ff', xp: 50, b: 15, how: ['Влуч Сантою в димохід. Гармату запускає твій код: змінні kut і syla та команда zapusk.', 'Слід минулого пострілу лишається: дивись, куди він пройшов, і поправ числа.', 'На кожному будинку нове завдання з кодом.'] },
  space: { t: 'Космоквіз', cls: Space, c: '#b13cff', xp: 35, b: 10, how: ['Угорі питання, на кораблях — відповіді. Збий правильну.', touch ? 'Веди пальцем, щоб летіти. Торкнись або тисни «Вогонь», щоб стріляти.' : 'Лети мишкою або стрілками, стріляй кліком чи пробілом.'] },
  bird: { t: 'Код через дорогу', cls: Bird, c: '#6fc043', xp: 45, b: 12, how: ['Перейди дорогу, річку й колію. На кожному переході обери правильну частину коду.', touch ? 'Стрибай кнопками зі стрілками.' : 'Стрілки або WASD — стрибок.'] },
  catch: { t: 'Лови тип!', cls: Catch, c: '#ff7a52', xp: 45, b: 13, how: ['Числа — у синій ящик, текст у лапках — у зелений, команди — у фіолетовий.', touch ? 'Тягни візок пальцем. Обережно: "7" у лапках — це вже текст!' : 'Рухай візок мишкою або стрілками. Обережно: "7" у лапках — це вже текст!'] } };
const ICO = { l: 'M15 5l-7 7 7 7', r: 'M9 5l7 7-7 7', u: 'M5 15l7-7 7 7', d: 'M5 9l7 7 7-7', fire: 'M12 3v6M12 15v6M3 12h6M15 12h6' };
const el = $('#lg'), cv = $('#lgCv'); let stage = null, game = null, id = null, flashT = 0, hintT = 0;
/* зірки: у того, хто увійшов, — з бази; в гостя — лише на цьому пристрої */
const best = () => { if (token() && net.me) return Object.fromEntries(Object.entries(net.stars).map(([k, v]) => [k.replace('lab-', ''), v])); if (token()) return {}; try { return JSON.parse(localStorage.getItem('in4.lab') || '{}'); } catch { return {}; } };
const badgeSvg = n => net.badge && window.In4Badges ? window.In4Badges.svg(net.badge, n) : '';
const WHY = { guest: () => `Нагорода не зарахована: ти не увійшов. <a href="app/?next=${encodeURIComponent(location.pathname)}">Увійти</a>`, closed: () => 'Урок закритий для учнів, тому нагорода не нараховується.', later: () => 'Немає зв’язку. Нагороду збережено, вона зарахується, коли інтернет повернеться.', err: r => esc(r.msg) };

/* невдачі рахує спільний модуль site/help.js: після кількох поспіль з'являється кнопка «Повідомити вчителю» */
let lastCm = null; const trouble = (why, w) => window.In4Help && id && window.In4Help.fail('lab-' + id, { title: `Лабораторія 1.0 · «${GAMES[id].t}»`, hash: '#' + id, why, w, code: (id === 'santa' || id === 'claw') && lastCm ? lastCm.getValue() : '' });
addEventListener('in4help', () => pause());
/* ---------- панелі, якими користуються ігри ---------- */
const ui = {
  info: t => { $('#lgInfo').textContent = t; $('#lgInfo').hidden = !t; }, score: (v, n) => { $('#lgScore').innerHTML = `<small>${esc(n)}</small><b>${v}</b>`; $('#lgScore').hidden = false; },
  lives: n => { $('#lgLives').hidden = false; $('#lgLives').setAttribute('aria-label', `Життів: ${n}`); $('#lgLives').innerHTML = [0, 1, 2].map(i => `<svg viewBox="0 0 24 24" class="${i < n ? '' : 'off'}"><path d="M12 21C5 15.500 2.500 12 2.500 8.200A5.200 5.200 0 0 1 12 5.300a5.200 5.200 0 0 1 9.500 2.900C21.500 12 19 15.500 12 21z"/></svg>`).join(''); },
  hint: t => { $('#lgHint').textContent = t; $('#lgHint').hidden = !t; clearTimeout(hintT); hintT = 0; }, crt: on => el.classList.toggle('crt', on),
  flash(t, k = 'ok', ms = 1300) { if (k === 'bad' && (id === 'santa' || id === 'claw') && game && !/^Набери/.test(t)) trouble(t); const f = $('#lgFlash'); f.textContent = t; f.className = 'lg-flash on ' + k; clearTimeout(flashT); flashT = setTimeout(() => f.classList.remove('on'), ms); },
  got: () => { const s = new Set([...net.prizes].map(p => +p.slice(5) - 1)); return s.size >= 8 ? new Set() : s; }, badgeSvg,
  solved() { window.In4Help && window.In4Help.ok('lab-' + id); },
  prize(t, k, i) {
    ui.solved();
    const old = net.prizes.has('claw-' + (i + 1)); if (old) t = 'Уже отримано'; else send({ p: 'claw-' + (i + 1) }).then(r => { if (r.why && r.why !== 'closed' && game) { const f = $('#lgFlash'); f.textContent = r.why === 'later' ? 'Зарахується, коли з’явиться інтернет' : r.why === 'guest' ? 'Увійди, щоб отримати приз' : r.msg; f.className = 'lg-flash on bad'; clearTimeout(flashT); flashT = setTimeout(() => f.classList.remove('on'), 2600); if (r.why === 'err') trouble('Приз не зараховано: ' + r.msg, 2); } }); const f = $('#lgFlash'); f.textContent = t; f.className = 'lg-flash on prize ' + k; clearTimeout(flashT); flashT = setTimeout(() => f.classList.remove('on'), 2000); },
  question(q, i, n) { const e = $('#lgQ'); e.hidden = !q; if (q) { e.innerHTML = `<small>${i} / ${n}</small><p>${esc(q).replace(/\n/g, '<br>')}</p>`; } },
  build(goal, done, n) { const e = $('#lgQ'); e.hidden = false; e.innerHTML = `<small>${esc(goal)}</small><p class="bld">${done.map(x => `<b>${esc(x)}</b>`).join('')}${Array.from({ length: n - done.length }, (_, i) => `<i class="${i ? '' : 'cur'}">${i ? '' : '?'}</i>`).join('')}</p>`; },
  pad(btns, cb) { const p = $('#lgPad'); if (!touch && !/pad=1/.test(location.search)) return; p.hidden = false; p.className = 'lg-pad n' + btns.length; p.innerHTML = btns.map(([k, t]) => `<button type="button" data-k="${k}" aria-label="${t}"><svg viewBox="0 0 24 24"><path d="${ICO[k]}"/></svg></button>`).join('');
    p.querySelectorAll('button').forEach(b => { const on = d => e => { e.preventDefault(); b.classList.toggle('dn', d); if (!stage.paused || !d) cb(b.dataset.k, d); }; b.addEventListener('pointerdown', on(true)); ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => b.addEventListener(n, on(false))); }); },
  stick(cb) { const s = $('#lgStick'), k = $('i', s); s.hidden = false; let on = false; const mv = e => { const r = s.getBoundingClientRect(); let x = (e.clientX - r.left) / r.width * 2 - 1, y = -((e.clientY - r.top) / r.height * 2 - 1); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } k.style.transform = `translate(${x * 34}px,${-y * 34}px)`; cb(x, y); }; s.onpointerdown = e => { on = true; s.setPointerCapture(e.pointerId); mv(e); }; s.onpointermove = e => on && mv(e); s.onpointerup = s.onpointercancel = () => { on = false; k.style.transform = ''; cb(0, 0); }; },
  code(o) {
    const c = $('#lgCode'); c.hidden = false; const val = {}; let locked = false;
    c.innerHTML = o.vars.map((v, i) => `<div class="ln"><i>${i + 1}</i><b>${v.n}</b><span>=</span><button type="button" data-v="${i}" data-d="-1" aria-label="${v.n} менше">−</button><input type="number" inputmode="decimal" aria-label="${v.n}, ${esc(v.c)}" data-v="${i}" min="${v.min}" max="${v.max}" step="${v.step}" value="${v.v}"><button type="button" data-v="${i}" data-d="1" aria-label="${v.n} більше">+</button><em># ${esc(v.c)}</em></div>`).join('') + `<div class="ln"><i>${o.vars.length + 1}</i><code>${esc(o.call).replace(/^(\w+)/, '<u>$1</u>')}</code></div><button type="button" class="run">▶ ${esc(o.run)}</button>`;
    const inp = [...c.querySelectorAll('input')]; o.vars.forEach(v => { val[v.n] = v.v; });
    const put = (i, x, keep) => { const v = o.vars[i]; if (!isFinite(x)) x = v.min; x = clamp(Math.round(x / v.step) * v.step, v.min, v.max); val[v.n] = x; if (!keep) inp[i].value = x; o.onChange({ ...val }); };
    inp.forEach((e, i) => { e.oninput = () => e.value !== '' && !locked && put(i, parseFloat(e.value.replace(',', '.')), true); e.onchange = () => put(i, parseFloat(e.value)); e.onfocus = () => e.select(); e.onkeydown = q => { q.stopPropagation(); if (q.key === 'Enter') { put(i, parseFloat(e.value)); e.blur(); !locked && o.onRun(); } }; });
    c.querySelectorAll('button[data-d]').forEach(b => { let t; const f = () => { if (!locked) { put(+b.dataset.v, val[o.vars[b.dataset.v].n] + b.dataset.d * o.vars[b.dataset.v].step); sfx('tick'); } }; b.onpointerdown = e => { e.preventDefault(); f(); let d = 320; const rep = () => { f(); d = 55; t = setTimeout(rep, d); }; t = setTimeout(rep, d); }; b.onpointerup = b.onpointerleave = b.onpointercancel = () => clearTimeout(t); b.onclick = e => { if (e.detail === 0) f(); }; });
    $('.run', c).onclick = () => !locked && !stage.paused && o.onRun();
    return { set(v) { Object.assign(val, v); o.vars.forEach((q, i) => { inp[i].value = val[q.n]; }); }, lock(b) { locked = b; c.classList.toggle('lock', b); $('.run', c).disabled = b; } };
  },
  box: { l: 0, t: 0, b: 0 },
  /* редактор коду: o = { cmds: { move: [['x','y'],'пояснення'] }, run, onRun(list, code), onChange(code) } */
  editor(o) {
    const c = $('#lgCode'); c.hidden = false; c.classList.add('ed'); const spec = Object.fromEntries(Object.entries(o.cmds).map(([k, v]) => [k, v[0]])); let locked = false, marks = [];
    c.innerHTML = `<div class="tk"></div><div class="cm">${Object.entries(o.cmds).map(([k, v]) => `<span title="${esc(v[1])}"><b>${k}</b>(${v[0].join(', ')})<em>${esc(v[1])}</em></span>`).join('')}</div><div class="cmw"></div><div class="er" role="alert" hidden></div><div class="bt2">${touch ? ['(', ')', ',', '=', '"'].map(s => `<button type="button" class="sy" aria-label="Вставити ${esc(s)}">${esc(s)}</button>`).join('') : ''}<button type="button" class="run"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.500v15l13-7.500z"/></svg>${esc(o.run)}</button></div>`;
    const er = $('.er', c), cm = window.CodeMirror($('.cmw', c), { mode: { name: 'python', version: 3 }, lineNumbers: true, indentUnit: 4, autoCloseBrackets: true, lineWrapping: true, inputStyle: 'contenteditable', spellcheck: false, autocorrect: false, autocapitalize: false, dragDrop: false, viewportMargin: Infinity, extraKeys: { 'Ctrl-Enter': () => go(), 'Cmd-Enter': () => go() } });
    cm.getInputField().setAttribute('aria-label', 'Код програми'); cm.on('beforeChange', (_, ch) => { if (ch.origin === 'paste' || ch.origin === 'drop') { ch.cancel(); ui.flash('Набери код сам', 'bad'); } else if (ch.update && /[“”„«»‘’—]/.test(ch.text.join(''))) ch.update(ch.from, ch.to, ch.text.map(q => q.replace(/[“”„«»]/g, '"').replace(/[‘’]/g, "'").replace(/—/g, '--'))); });
    const clear = () => { marks.forEach(([l, k]) => cm.removeLineClass(l, 'background', k)); marks = []; }, mark = (l, k) => { clear(); if (l && cm.getLineHandle(l - 1)) { marks.push([cm.addLineClass(l - 1, 'background', k), k]); cm.scrollIntoView({ line: l - 1, ch: 0 }, 20); } };
    cm.on('change', () => { clear(); er.hidden = true; o.onChange && o.onChange(cm.getValue()); });
    const api = { get: () => cm.getValue(), set(v) { cm.setValue(v); cm.setCursor(cm.lineCount(), 0); }, task(h) { $('.tk', c).innerHTML = h; measure(); }, line: n => mark(n, 'cl-run'), err(n, t) { mark(n, 'cl-err'); er.innerHTML = (n ? `<b>Рядок ${n}.</b> ` : '') + esc(t); er.hidden = false; sfx('bad'); trouble(er.textContent); }, lock(b) { locked = b; c.classList.toggle('lock', b); cm.setOption('readOnly', b ? 'nocursor' : false); $('.run', c).disabled = b; if (!b && er.hidden) clear(); } };
    const go = async () => { if (locked || stage.paused) return; const g = game; if (touch) document.activeElement && document.activeElement.blur(); er.hidden = true; clear(); api.lock(true); const r = await runPy(cm.getValue(), spec); if (game !== g) return; if (r.err) { api.err(r.err.line, r.err.hint); return api.lock(false); } if (!r.list.some(q => q.name !== 'print')) { api.err(null, 'У програмі ще немає команд'); return api.lock(false); } o.onRun(r.list, cm.getValue()); };
    api.go = go; $('.run', c).onclick = go; c.querySelectorAll('.sy').forEach(b => { b.onpointerdown = e => { e.preventDefault(); if (locked) return; const s = b.textContent, pair = { '(': '()', '"': '""' }[s]; if (!cm.hasFocus()) cm.focus(); cm.replaceSelection(pair || s, 'end', '+input'); if (pair) cm.execCommand('goCharLeft'); }; });
    lastCm = cm; measure(); return api;
  },
  end(st, score, text, lost) {
    if (!game) return; stage.paused = true; const G = GAMES[id], k = id, s = lost ? 0 : st, B = best(); if (!token() && s > (B[id] || 0)) { B[id] = s; try { localStorage.setItem('in4.lab', JSON.stringify(B)); } catch {} drawStars(); }
    if (!lost) sfx('win'); card(`<h2>${lost ? 'Майже вийшло!' : st === 3 ? 'Бездоганно!' : 'Пройдено!'}</h2><div class="st3">${[1, 2, 3].map(i => star(i <= s)).join('')}</div><p class="big">${esc(text)}</p>
      <p class="rw">${lost ? 'Нагорода чекає: пройди гру до кінця.' : 'Нараховую…'}</p><div class="bt"><button type="button" class="go" data-a="again">Ще раз</button><button type="button" data-a="menu">До ігор</button></div>`);
    if (lost) trouble(text, 2); else ui.solved(); if (lost) return; const cur = $('#lgCard .rw');
    send({ g: 'lab-' + k, st: s, sc: score }).then(r => {
      if (!cur.isConnected) return; if (!r.ok) { cur.innerHTML = WHY[r.why](r); if (r.why === 'err') trouble('Гру пройдено, але нагорода не зарахована: ' + r.msg, 2); return; }
      if (r.xp || r.coins) { cur.innerHTML = `Нараховано: +${r.xp} XP, +${r.coins} Байтсів${r.up ? `<br>Новий рівень: ${r.up}!` : ''}`; sfx('coin'); }
      else if (k === 'claw') cur.innerHTML = net.hasBadge ? `<span class="bw">${badgeSvg(132)}</span>Бейдж «${esc(net.badge ? net.badge.name : '')}» твій!<br><small>Він уже у твоєму кабінеті, усі призи зараховано</small>` : 'Призи зараховано';
      else cur.innerHTML = 'Нагороду за цю гру ти вже маєш';
    });
  }
};
const star = on => `<svg viewBox="0 0 24 24" class="${on ? 'on' : ''}" aria-hidden="true"><path d="M12 2.500l2.900 6.200 6.800.8-5 4.700 1.300 6.700-6-3.300-6 3.300 1.300-6.700-5-4.700 6.800-.8z"/></svg>`;
function card(h) { const c = $('#lgCard'); c.innerHTML = `<div class="in" role="dialog" aria-modal="true" style="--gc:${GAMES[id].c}">${h}</div>`; c.hidden = false; const g = $('.go', c); g && g.focus({ preventScroll: true }); c.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { sound.wake(); ({ play: resume, again: () => run(id, true), menu: close, resume })[b.dataset.a](); }); }
function resume() { $('#lgCard').hidden = true; stage.paused = false; cv.focus({ preventScroll: true }); if (!hintT) hintT = setTimeout(() => { $('#lgHint').hidden = true; }, 6000); }
function reset() { ['lgInfo', 'lgScore', 'lgLives', 'lgHint', 'lgQ', 'lgPad', 'lgStick', 'lgCode', 'lgCard'].forEach(i => { $('#' + i).hidden = true; }); $('#lgFlash').className = 'lg-flash'; el.classList.remove('crt'); $('#lgCode').className = 'lg-code'; ui.box = { l: 0, t: 0, b: 0 }; el.style.removeProperty('--cx'); el.style.removeProperty('--cy'); el.dataset.g = id; }

/* ---------- запуск ---------- */
async function run(k, quick) {
  id = k; const G = GAMES[k]; reset(); $('#lgT').textContent = G.t; el.hidden = false; document.documentElement.style.overflow = 'hidden'; el.classList.add('ld');
  try {
    await Promise.race([load(), new Promise(r => setTimeout(r, 3500))]); if (k === 'claw' || k === 'santa') await pyReady(); if (k === 'claw') await badgePic(); await Promise.race([Promise.all(['900 40px Unbounded', '800 40px Manrope', '800 40px "JetBrains Mono"', '900 40px "JetBrains Mono"'].map(f => document.fonts.load(f, 'АБВ abc'))), new Promise(r => setTimeout(r, 2500))]);
    await new Promise(r => setTimeout(r, 30)); if (id !== k) return;
    stage = stage || new Stage(cv); stage.stop(); game = new G.cls(ui); stage.paused = false; stage.play(game); game.start(); for (let i = 0; i < 45; i++) stage.step(1 / 40); stage.paused = !quick; stage.onResize(); stage.draw();
  } catch (e) { console.error(e); el.classList.remove('ld'); id = k; return card('<h2>Гра не запустилась</h2><p class="big">Цей браузер не підтримує 3D. Спробуй інший пристрій або онови Chrome.</p><div class="bt"><button type="button" class="go" data-a="menu">До ігор</button></div>'); }
  el.classList.remove('ld'); if (quick) return resume();
  card(`<h2>${G.t}</h2><ol>${G.how.map(x => `<li>${esc(x)}</li>`).join('')}</ol>${token() ? '' : `<p class="rw">${WHY.guest().replace('Нагорода не зарахована: ти', 'Ти').replace('увійшов.', 'увійшов, тож нагорода не зарахується.')}</p>`}<div class="bt"><button type="button" class="go" data-a="play">Грати</button></div>`);
}
function close(pop) { if (el.hidden) return; stage && stage.stop(); game = null; id = null; el.hidden = true; document.documentElement.style.overflow = ''; if (pop !== true && location.hash) history.back(); }
function pause() { if (!game || !$('#lgCard').hidden) return; stage.paused = true; card('<h2>Пауза</h2><div class="bt"><button type="button" class="go" data-a="resume">Грати далі</button><button type="button" data-a="again">Спочатку</button><button type="button" data-a="menu">До ігор</button></div>'); }
const fromHash = () => { const k = location.hash.slice(1); if (GAMES[k]) { if (id !== k) run(k); } else close(true); };
addEventListener('hashchange', fromHash);
document.querySelectorAll('[data-play]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); sound.wake(); location.hash = b.dataset.play; }));
$('#lgX').onclick = close; $('#lgP').onclick = pause;
const snd = () => { $('#lgS').classList.toggle('off', !sound.on); $('#lgS').setAttribute('aria-label', sound.on ? 'Вимкнути звук' : 'Увімкнути звук'); }; $('#lgS').onclick = () => { sound.toggle(); snd(); }; snd();
/* ---------- ввід ---------- */
const P = e => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; return { x, y, nx: x / r.width * 2 - 1, ny: -(y / r.height * 2 - 1), touch: e.pointerType === 'touch' }; };
[['pointerdown', 'down'], ['pointermove', 'move'], ['pointerup', 'up'], ['pointercancel', 'up']].forEach(([n, t]) => cv.addEventListener(n, e => { if (t === 'down') { try { cv.setPointerCapture(e.pointerId); } catch {} if (document.activeElement && document.activeElement !== cv) document.activeElement.blur(); } if (game && stage && !stage.paused) game.pointer(t, P(e)); }));
const KEYS = { KeyA: 'ArrowLeft', KeyD: 'ArrowRight', KeyW: 'ArrowUp', KeyS: 'ArrowDown', Space: ' ' }, held = new Set();
addEventListener('keydown', e => { if (el.hidden || !game) return; if (e.key === 'Escape') return $('#lgCard').hidden ? pause() : 0; if (stage.paused || e.target.tagName === 'INPUT' || (e.target.closest && e.target.closest('.lg-code'))) return; const k = KEYS[e.code] || e.key; if (/^Arrow| $/.test(k) || k === ' ') e.preventDefault(); if (e.target.tagName === 'BUTTON' && (k === ' ' || k === 'Enter')) e.target.blur(); if (e.repeat && !(id === 'santa' || id === 'claw')) return; held.add(k); game.key(k, true); });
addEventListener('keyup', e => { const k = KEYS[e.code] || e.key; if (held.delete(k) && game) game.key(k, false); });
addEventListener('blur', () => { held.forEach(k => game && game.key(k, false)); held.clear(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
/* скільки екрана закриває редактор; клавіатура телефона підіймає його над собою */
function measure() { const c = $('#lgCode'); if (c.hidden || !c.classList.contains('ed') || c.classList.contains('kb')) return; const r = c.getBoundingClientRect(), port = innerWidth <= 760; ui.box = port ? { l: 0, t: 62, b: innerHeight - r.top + 4 } : { l: r.right, t: 64, b: 8 }; el.style.setProperty('--cx', (innerWidth + ui.box.l) / 2 + 'px'); el.style.setProperty('--cy', port ? r.top * .55 + 'px' : '45%'); }
new ResizeObserver(measure).observe($('#lgCode')); addEventListener('resize', measure);
if (window.visualViewport) { const f = () => { const c = $('#lgCode'), v = visualViewport, k = Math.max(0, innerHeight - v.height - v.offsetTop), on = k > 120 && v.scale < 1.05 && !el.hidden; if (on) { c.classList.add('kb'); c.style.bottom = k + 6 + 'px'; } else if (c.classList.contains('kb')) { c.classList.remove('kb'); c.style.bottom = ''; measure(); } }; visualViewport.addEventListener('resize', f); visualViewport.addEventListener('scroll', f); }
function drawStars() { const B = best(); document.querySelectorAll('[data-stars]').forEach(e => { const n = B[e.dataset.stars] || 0; e.innerHTML = [1, 2, 3].map(i => star(i <= n)).join(''); e.setAttribute('aria-label', `Зірок: ${n} з 3`); }); }
/* робот учня в шапці: стоїть на картці, махає, стежить за вказівником, від дотику стрибає; під час гри не малюється */
function mascot() {
  const c = $('#lbot'); if (!c) return; let r; try { r = new THREE.WebGLRenderer({ canvas: c, alpha: true, antialias: true }); } catch { c.remove(); return; }
  const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, .1, 100), b = robot(myAvatar(), 4), still = matchMedia('(prefers-reduced-motion:reduce)').matches; s.add(b.root, new THREE.HemisphereLight('#fff', '#5a4a9a', 2.4)); const l = new THREE.DirectionalLight('#fff', 2.6); l.position.set(3, 6, 6); s.add(l);
  const bb = new THREE.Box3().setFromObject(b.root), H = bb.max.y - bb.min.y; let W = 0, look = 0, tx = 0, mv = null, next = 1.2, vis = true, t0 = performance.now(), last = 0; const acts = ['wave', 'jump', 'flex', 'spin'], D = { wave: 1.9, jump: 1.3, flex: 1.7, spin: 1.3 };
  const size = () => { const w = c.clientWidth, h = c.clientHeight; if (!w || w === W) return; W = w; r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.setSize(w, h, false); cam.aspect = w / h; const vh = H * 1.3; cam.position.set(0, bb.min.y + vh / 2 - .1, vh / 2 / Math.tan(12 * Math.PI / 180) + 1.2); cam.lookAt(0, bb.min.y + vh / 2 - .1, 0); cam.updateProjectionMatrix(); };
  const draw = n => { size(); const t = (n - t0) / 1000; b.pose(t, false); b.tick(t); if (!mv && t > next) mv = { a: acts[Math.floor(Math.random() * 7) % 4], t }; if (mv) { const p = (t - mv.t) / D[mv.a]; if (p >= 1) { mv = null; next = t + 2.5 + Math.random() * 3; } else b.act(mv.a, Math.max(0, p)); } look += (tx - look) * .08; b.root.rotation.y = look; r.render(s, cam); };
  const loop = n => { requestAnimationFrame(loop); if (!el.hidden || document.hidden || !vis || n - last < 24) return; last = n; draw(n); };
  c.onclick = () => { mv = { a: 'jump', t: (performance.now() - t0) / 1000 }; }; addEventListener('pointermove', e => { const q = c.getBoundingClientRect(); tx = clamp((e.clientX - q.left - q.width / 2) / innerWidth * 1.6, -.7, .7); }, { passive: true });
  new IntersectionObserver(q => { vis = q[0].isIntersecting; }).observe(c); if (still) { b.pose(0, false); mv = null; next = 1e9; draw(t0); } else requestAnimationFrame(loop);
}
mascot(); /* малюнок бейджа для кульки в автоматі */
async function badgePic() { if (ui.badgeCv || !net.badge || !window.In4Badges) return; try { const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(badgeSvg(256).replace('<svg ', /xmlns=/.test(badgeSvg(9)) ? '<svg ' : '<svg xmlns="http://www.w3.org/2000/svg" ')); await im.decode(); await new Promise(r => setTimeout(r, 120)); const c = document.createElement('canvas'); c.width = c.height = 256; c.getContext('2d').drawImage(im, 0, 0, 256, 256); ui.badgeCv = c; } catch (e) { console.warn(e); } }
net.onChange = () => { drawStars(); const s = badgeSvg(26); if (s) document.querySelectorAll('.rwp.bdg').forEach(e => { e.innerHTML = s + esc(net.badge.name); }); }; load();
drawStars(); if (GAMES[location.hash.slice(1)]) fromHash();
window.__lab = { get stage() { return stage; }, get game() { return game; }, run, resume, THREE, GAMES };
