/* Термінал: редактор, справжній Python (Skulpt) і перевірка. open(task, host, opts) → true, якщо двері відчинено, false — якщо учень вийшов. */
import { pyReady } from '../../lab/src/py.js';
export { pyReady };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/* одна програма на одному наборі введення */
export async function exec(code, inputs = []) {
  const Sk = window.Sk, H = window.In4Hints, lines = code.split('\n'), pre = H.precheck(code); if (pre) return { err: pre }; let out = '', i = 0, more = false;
  Sk.configure({ output: s => { out += s; if (out.length > 4000) throw new Error('time limit'); }, __future__: Sk.python3, execLimit: 2500, read: x => { const F = Sk.builtinFiles; if (F && F.files[x]) return F.files[x]; throw new Error(`File not found: '${x}'`); }, inputfun: () => { if (i >= inputs.length) more = true; return Promise.resolve(inputs[i++] ?? '0'); }, inputfunTakesPrompt: true });
  try {
    const m = await Sk.misceval.asyncToPromise(() => Sk.importMainWithBody('<stdin>', false, code, true)), g = {}, d = (m && m.$d) || {};
    for (const k in d) { if (/^__/.test(k)) continue; const v = d[k], t = v && v.tp$name; if (['int', 'float', 'str', 'bool'].includes(t)) g[k.replace(/_\$rw\$$|_\$rn\$$/, '')] = { t, v: Sk.ffi.remapToJs(v) }; }
    return { out, g, used: i, more };
  } catch (e) {
    const raw = String(e && e.toString ? e.toString() : e), type = (raw.match(/^(\w+)/) || [])[1] || ''; let line = null; try { line = e.traceback[0].lineno; } catch {} const q = raw.match(/on line (\d+)/); if (!line && q) line = +q[1]; const nm = (raw.match(/name '([^']+)' is not defined/) || [])[1]; let hint = 'Щось не так. Перевір цей рядок';
    if (nm) { const vs = [...code.matchAll(/^\s*([A-Za-z_]\w*)\s*=/gm)].map(x => x[1]), v = vs.find(x => x !== nm && x.toLowerCase() === nm.toLowerCase()); hint = v ? `Змінна створена як ${v}, а тут ${nm}. Для Python це різні імена` : H.name(nm, code) || `Python не знає, що таке ${nm}. Спершу створи цю змінну: ${nm} = …`; }
    else if (type === 'SyntaxError') hint = line && H.indent && H.indent(code, line) || (/EOF|parenthes|bracket|string/i.test(raw) ? 'Не закрита дужка або лапка' : 'Перевір дужки, лапки й коми в цьому рядку');
    else if (/indent/i.test(raw)) hint = 'Зайвий пробіл на початку рядка'; else if (/invalid literal|could not convert/i.test(raw)) hint = 'int() не може перетворити цей текст на число'; else if (/concaten|unsupported operand|can only/i.test(raw)) hint = 'Не можна додавати текст і число. Чи є int() навколо input()?'; else if (/multiply sequence|can't multiply/i.test(raw)) hint = 'Текст на текст не множиться. Перетвори введене на число через int()'; else if (/time ?limit/i.test(raw)) hint = 'Програма працює надто довго';
    return { err: { line: line ? Math.min(line, lines.length) : null, hint } };
  }
}
const nums = s => (s.match(/-?\d+(?:\.\d+)?/g) || []).map(Number), tidy = s => s.replace(/\s+/g, ' ').trim();
/* числа мають збігтися точно, описка в слові не заважає. Підпис перед числом («P =», «Сума:») дозволено */
export function same(out, want, exact) {
  const L = out.split('\n').map(tidy).filter(Boolean), w = tidy(want); if (!L.length) return false; const o = L[L.length - 1]; if (o === w || L.join(' ') === w) return true; if (exact) return false; const a = nums(o), b = nums(w);
  if (b.length) { const k = a.slice(-b.length); if (k.length < b.length || k.some((x, i) => Math.abs(x - b[i]) > 1e-6)) return false; const t = w.replace(/[-\d.]+/g, '').trim(); return !t || window.In4Hints.sim(o.replace(/[-\d.]+/g, '').trim(), t) >= .7; }
  return !/^(.+?)\1+$/.test(w) && window.In4Hints.sim(o, w) >= .8 && (w.match(/[^\s]+$/) || [''])[0].toLowerCase() === (o.match(/[^\s!.]+[!.]*$/) || [''])[0].toLowerCase().replace(/[!.]+$/, '');
}
export async function check(T, code) {
  const lost = code.split('\n').findIndex(l => /^\s*((int|float|str)\s*\(\s*)?input\s*\(/.test(l)), want = T.tests[0].length;
  if (!code.replace(/#.*/g, '').trim()) return { msg: 'Програма порожня. Напиши перший рядок' };
  if (want && lost >= 0) return { line: lost + 1, msg: `Введене число ніде не зберігається. Запиши його у змінну, наприклад: ${/b/.test(code.split('\n')[lost]) ? 'b' : T.name || 'a'} = ${T.text ? 'input()' : 'int(input())'}` };
  let first = null; for (let k = 0; k < T.tests.length; k++) {
    const inp = T.tests[k], q = await exec(code, inp); if (q.err) return { line: q.err.line, msg: q.err.hint, out: first && first.out }; first = first || q; const when = inp.length ? `Коли ввести ${inp.join(' і ')}, ` : '', W = T.want(inp);
    if (!k) for (const [f, h] of T.need || []) if (!f(code, q.g)) return { msg: h, out: q.out };
    if (!q.out.trim()) return { msg: 'На екрані порожньо. Виведи результат через print()', out: '' };
    if (!same(q.out, W, T.exact)) { const t = T.trap && T.trap(inp); return { msg: t && same(q.out, t[0], !/^[\d.]+$/.test(t[0])) ? t[1] : `${when || ''}${when ? 'на' : 'На'} екрані має бути ${W}`, out: q.out }; }
  }
  return { ok: true, out: first.out };
}
const SYM = ['(', ')', '"', '=', '+', '*', ','];
export function open(T, host, o) {
  return new Promise(done => {
    const c0 = T.scr || (T.tests[0].length ? T.want(T.tests[0]) : T.want([])), vv = window.visualViewport; let busy = false, tries = 0, step = T.step || 0, marks = [];
    host.innerHTML = `<div class="tb" role="dialog" aria-modal="true" aria-label="${esc(T.t)}"><header><b>${esc(T.t)}</b><span class="tm" role="timer"><i></i><b></b></span><button type="button" class="x" aria-label="Повернутися в гру">✕</button></header><div class="sc"><p class="d">${T.d}</p><p class="ex">${T.tests[0].length ? `Наприклад, вводимо ${T.tests[0].map(x => `<code>${esc(x)}</code>`).join(' і ')}, на екрані: ` : 'На екрані: '}<code>${esc(c0)}</code></p><div class="cmw"></div><div class="res" role="status" hidden></div><div class="hp" hidden></div></div><footer>${o.touch ? `<div class="sy">${SYM.map(s => `<button type="button" aria-label="Вставити ${esc(s)}">${esc(s)}</button>`).join('')}</div>` : ''}<div class="rw"><button type="button" class="h">${o.pet ? `<img src="golem/pets/${o.pet.id}.webp" alt="" width="44" height="44">` : ''}<span>Підказка</span></button><button type="button" class="go">Запустити</button></div></footer></div>`; host.hidden = false;
    const $ = s => host.querySelector(s), res = $('.res'), hp = $('.hp');
    // над клавіатурою телефона: панель займає лише видиму частину екрана
    const fit = () => { if (!vv) return; host.style.height = vv.height + 'px'; host.style.top = vv.offsetTop + 'px'; host.classList.toggle('kb', o.touch && vv.height < 480); }; fit(); vv && ['resize', 'scroll'].forEach(n => vv.addEventListener(n, fit));
    const cm = window.CodeMirror($('.cmw'), { value: T.code || '', mode: { name: 'python', version: 3 }, lineNumbers: true, indentUnit: 4, autoCloseBrackets: true, lineWrapping: true, inputStyle: 'contenteditable', spellcheck: false, autocorrect: false, autocapitalize: false, dragDrop: false, viewportMargin: Infinity, extraKeys: { 'Ctrl-Enter': () => go(), 'Cmd-Enter': () => go() } });
    cm.getInputField().setAttribute('aria-label', 'Код програми'); cm.on('beforeChange', (_, ch) => { if (ch.origin === 'paste' || ch.origin === 'drop') { ch.cancel(); show('no', 'Набери код сам'); } else if (ch.update && /[“”„«»‘’—]/.test(ch.text.join(''))) ch.update(ch.from, ch.to, ch.text.map(q => q.replace(/[“”„«»]/g, '"').replace(/[‘’]/g, "'").replace(/—/g, '--'))); });
    const clear = () => { marks.forEach(l => cm.removeLineClass(l, 'background', 'cl-err')); marks = []; }; cm.on('change', () => { clear(); T.code = cm.getValue(); });
    const show = (k, t, out) => { res.className = 'res ' + k; res.innerHTML = (out && out.trim() ? `<pre>${esc(out.replace(/\n$/, ''))}</pre>` : '') + `<p>${esc(t)}</p>`; res.hidden = false; res.scrollIntoView({ block: 'nearest' }); };
    const help = () => { step = T.step = Math.min(2, step + 1); hp.hidden = false; hp.innerHTML = (o.pet ? `<img src="golem/pets/${o.pet.id}.webp" alt="${esc(o.pet.name)}" width="84" height="84">` : '') + `<div><p>${o.pet ? `<b>${esc(o.pet.name)}:</b> ` : ''}${esc(T.clue)}</p>` + (step > 1 ? `<p>Схожа програма з іншими даними:</p><pre>${esc(T.ex)}</pre>` : '') + '</div>'; hp.classList.toggle('pt', !!o.pet); $('.h span').textContent = step > 1 ? 'Підказка' : 'Ще підказка'; $('.h').disabled = step > 1; hp.scrollIntoView({ block: 'nearest' }); };
    // таймер: іде лише поки гру не поставлено на паузу; залишок пам'ятає саме завдання, тож вийти й зайти знову час не повертає
    const tm = $('.tm'), full = o.time; T.left = T.left > 0 ? T.left : full; let lt = performance.now(), shown = -1; const tick = () => { const n = performance.now(), d = Math.min(1, (n - lt) / 1000); lt = n; if (o.paused() || document.hidden || busy) return; T.left -= d; const v = Math.max(0, Math.ceil(T.left)); if (v !== shown) { shown = v; $('.tm b').textContent = `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`; $('.tm i').style.transform = `scaleX(${Math.max(0, T.left / full)})`; tm.classList.toggle('hot', v <= 20); if (v <= 10 && v) o.tick(); } if (T.left <= 0) { T.left = full; shown = -1; const m = o.late(); if (m === null) return close(false); show('no', m); } }; const iv = setInterval(tick, 200); tick();
    const close = ok => { if (busy === 'end') return; busy = 'end'; clearInterval(iv); vv && ['resize', 'scroll'].forEach(n => vv.removeEventListener(n, fit)); if (document.activeElement) document.activeElement.blur(); host.hidden = true; host.innerHTML = ''; scrollTo(0, 0); done(ok); };
    const go = async () => { if (busy) return; busy = true; clear(); $('.go').disabled = true; const r = await check(T, cm.getValue()); if (!host.contains(cm.getWrapperElement())) return clearInterval(iv); if (r.ok) { show('ok', 'Двері відчиняються!', r.out); o.ok(); setTimeout(() => { busy = false; close(true); }, 1100); return; } busy = false; $('.go').disabled = false; tries++; o.bad(); if (r.line && cm.getLineHandle(r.line - 1)) marks.push(cm.addLineClass(r.line - 1, 'background', 'cl-err')); show('no', (r.line ? `Рядок ${r.line}. ` : '') + r.msg, r.out); if (tries === 3 && !step) help(); };
    $('.go').onclick = go; $('.h').onclick = help; $('.x').onclick = () => close(false); if (step) { step--; help(); }
    host.querySelectorAll('.sy button').forEach(b => { b.onpointerdown = e => { e.preventDefault(); const s = b.textContent, p = { '(': '()', '"': '""' }[s]; if (!cm.hasFocus()) cm.focus(); cm.replaceSelection(p || s, 'end', '+input'); if (p) cm.execCommand('goCharLeft'); }; });
    host._cm = cm; host._go = go; host._close = close; cm.refresh(); cm.setCursor(cm.lineCount(), 0); if (!o.touch) cm.focus();
  });
}
