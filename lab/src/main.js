/* in4 Лабораторія — меню ігор, панелі поверх сцени, запуск. */
import { Stage, sound, sfx, clamp, THREE } from './engine.js';
import { Santa } from './santa.js'; import { Claw } from './claw.js'; import { Space } from './space.js'; import { Bird } from './bird.js'; import { Catch } from './catch.js';
const $ = (s, r = document) => r.querySelector(s), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const touch = matchMedia('(pointer:coarse)').matches;
export const GAMES = {
  claw: { t: 'Лаб-клешня', cls: Claw, c: '#f2559b', xp: 110, b: 35, extra: 'і бейдж', how: ['Наведи лазер на середину кульки: змінюй x та y у коді, тягни джойстик або тисни стрілки.', 'Коли лазер стане салатовим, запускай клешню. Спроб 14, кульок 8, і вміст кожної видно.'] },
  santa: { t: 'Санта, пуск!', cls: Santa, c: '#5a82ff', xp: 35, b: 10, how: ['Влуч Сантою в димохід. Кут і сила — це змінні kut та syla.', 'Слід минулого пострілу лишається: дивись, куди він пройшов, і поправ числа.'] },
  space: { t: 'Космоквіз', cls: Space, c: '#b13cff', xp: 35, b: 10, how: ['Угорі питання, на кораблях — відповіді. Збий правильну.', touch ? 'Веди пальцем, щоб летіти. Торкнись або тисни «Вогонь», щоб стріляти.' : 'Лети мишкою або стрілками, стріляй кліком чи пробілом.'] },
  bird: { t: 'Код через дорогу', cls: Bird, c: '#6fc043', xp: 35, b: 10, how: ['Перейди дорогу, річку й колію. На кожному переході обери правильну частину коду.', touch ? 'Торкнись — стрибок уперед. Змахни вбік або назад, щоб повернути.' : 'Стрілки або WASD — стрибок.'] },
  catch: { t: 'Лови тип!', cls: Catch, c: '#ff7a52', xp: 35, b: 10, how: ['Числа — у синій ящик, текст у лапках — у зелений, команди — у фіолетовий.', touch ? 'Тягни візок пальцем. Обережно: "7" у лапках — це вже текст!' : 'Рухай візок мишкою або стрілками. Обережно: "7" у лапках — це вже текст!'] } };
const ICO = { l: 'M15 5l-7 7 7 7', r: 'M9 5l7 7-7 7', u: 'M5 15l7-7 7 7', d: 'M5 9l7 7 7-7', fire: 'M12 3v6M12 15v6M3 12h6M15 12h6' };
const el = $('#lg'), cv = $('#lgCv'); let stage = null, game = null, id = null, flashT = 0, hintT = 0;
const best = () => { try { return JSON.parse(localStorage.getItem('in4.lab') || '{}'); } catch { return {}; } };

/* ---------- панелі, якими користуються ігри ---------- */
const ui = {
  info: t => { $('#lgInfo').textContent = t; $('#lgInfo').hidden = !t; }, score: (v, n) => { $('#lgScore').innerHTML = `<small>${esc(n)}</small><b>${v}</b>`; $('#lgScore').hidden = false; },
  lives: n => { $('#lgLives').hidden = false; $('#lgLives').setAttribute('aria-label', `Життів: ${n}`); $('#lgLives').innerHTML = [0, 1, 2].map(i => `<svg viewBox="0 0 24 24" class="${i < n ? '' : 'off'}"><path d="M12 21C5 15.500 2.500 12 2.500 8.200A5.200 5.200 0 0 1 12 5.300a5.200 5.200 0 0 1 9.500 2.900C21.500 12 19 15.500 12 21z"/></svg>`).join(''); },
  hint: t => { $('#lgHint').textContent = t; $('#lgHint').hidden = !t; clearTimeout(hintT); hintT = 0; }, crt: on => el.classList.toggle('crt', on),
  flash(t, k = 'ok', ms = 1300) { const f = $('#lgFlash'); f.textContent = t; f.className = 'lg-flash on ' + k; clearTimeout(flashT); flashT = setTimeout(() => f.classList.remove('on'), ms); },
  prize(t, k) { const f = $('#lgFlash'); f.textContent = t; f.className = 'lg-flash on prize ' + k; clearTimeout(flashT); flashT = setTimeout(() => f.classList.remove('on'), 2000); },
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
  end(st, score, text, lost) {
    if (!game) return; stage.paused = true; const G = GAMES[id], s = lost ? 0 : st, B = best(); if (s > (B[id] || 0)) { B[id] = s; try { localStorage.setItem('in4.lab', JSON.stringify(B)); } catch {} drawStars(); }
    if (!lost) sfx('win'); card(`<h2>${lost ? 'Майже вийшло!' : st === 3 ? 'Бездоганно!' : 'Пройдено!'}</h2><div class="st3">${[1, 2, 3].map(i => star(i <= s)).join('')}</div><p class="big">${esc(text)}</p>
      <p class="rw">${lost ? 'Нагорода чекає: пройди гру до кінця.' : `Нагорода: +${G.xp} XP, +${G.b} Байтсів ${G.extra || ''}<br><small>Тестовий режим: поки не нараховується</small>`}</p><div class="bt"><button type="button" class="go" data-a="again">Ще раз</button><button type="button" data-a="menu">До ігор</button></div>`);
  }
};
const star = on => `<svg viewBox="0 0 24 24" class="${on ? 'on' : ''}" aria-hidden="true"><path d="M12 2.500l2.900 6.200 6.800.8-5 4.700 1.300 6.700-6-3.300-6 3.300 1.300-6.700-5-4.700 6.800-.8z"/></svg>`;
function card(h) { const c = $('#lgCard'); c.innerHTML = `<div class="in" role="dialog" aria-modal="true" style="--gc:${GAMES[id].c}">${h}</div>`; c.hidden = false; const g = $('.go', c); g && g.focus({ preventScroll: true }); c.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { sound.wake(); ({ play: resume, again: () => run(id, true), menu: close, resume })[b.dataset.a](); }); }
function resume() { $('#lgCard').hidden = true; stage.paused = false; cv.focus({ preventScroll: true }); if (!hintT) hintT = setTimeout(() => { $('#lgHint').hidden = true; }, 6000); }
function reset() { ['lgInfo', 'lgScore', 'lgLives', 'lgHint', 'lgQ', 'lgPad', 'lgStick', 'lgCode', 'lgCard'].forEach(i => { $('#' + i).hidden = true; }); $('#lgFlash').className = 'lg-flash'; el.classList.remove('crt'); $('#lgCode').className = 'lg-code'; el.dataset.g = id; }

/* ---------- запуск ---------- */
async function run(k, quick) {
  id = k; const G = GAMES[k]; reset(); $('#lgT').textContent = G.t; el.hidden = false; document.documentElement.style.overflow = 'hidden'; el.classList.add('ld');
  try {
    await Promise.race([Promise.all(['900 40px Unbounded', '800 40px Manrope', '800 40px "JetBrains Mono"', '900 40px "JetBrains Mono"'].map(f => document.fonts.load(f, 'АБВ abc'))), new Promise(r => setTimeout(r, 2500))]);
    await new Promise(r => setTimeout(r, 30)); if (id !== k) return;
    stage = stage || new Stage(cv); stage.stop(); game = new G.cls(ui); stage.paused = false; stage.play(game); game.start(); for (let i = 0; i < 45; i++) stage.step(1 / 40); stage.paused = !quick; stage.onResize(); stage.draw();
  } catch (e) { console.error(e); el.classList.remove('ld'); id = k; return card('<h2>Гра не запустилась</h2><p class="big">Цей браузер не підтримує 3D. Спробуй інший пристрій або онови Chrome.</p><div class="bt"><button type="button" class="go" data-a="menu">До ігор</button></div>'); }
  el.classList.remove('ld'); if (quick) return resume();
  card(`<h2>${G.t}</h2><ol>${G.how.map(x => `<li>${esc(x)}</li>`).join('')}</ol><div class="bt"><button type="button" class="go" data-a="play">Грати</button></div>`);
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
addEventListener('keydown', e => { if (el.hidden || !game) return; if (e.key === 'Escape') return $('#lgCard').hidden ? pause() : 0; if (stage.paused || e.target.tagName === 'INPUT') return; const k = KEYS[e.code] || e.key; if (/^Arrow| $/.test(k) || k === ' ') e.preventDefault(); if (e.target.tagName === 'BUTTON' && (k === ' ' || k === 'Enter')) e.target.blur(); if (e.repeat && !(id === 'santa' || id === 'claw')) return; held.add(k); game.key(k, true); });
addEventListener('keyup', e => { const k = KEYS[e.code] || e.key; if (held.delete(k) && game) game.key(k, false); });
addEventListener('blur', () => { held.forEach(k => game && game.key(k, false)); held.clear(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
function drawStars() { const B = best(); document.querySelectorAll('[data-stars]').forEach(e => { const n = B[e.dataset.stars] || 0; e.innerHTML = [1, 2, 3].map(i => star(i <= n)).join(''); e.setAttribute('aria-label', `Зірок: ${n} з 3`); }); }
drawStars(); if (GAMES[location.hash.slice(1)]) fromHash();
window.__lab = { get stage() { return stage; }, get game() { return game; }, run, resume, THREE, GAMES };
