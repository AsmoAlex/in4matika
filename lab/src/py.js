/* Справжній Python (Skulpt) для ігор: програма виконується повністю й повертає список команд із номерами рядків,
   а гра потім програє їх одну за одною. */
const load = u => new Promise((r, j) => { const s = document.createElement('script'); s.src = u; s.onload = r; s.onerror = j; document.body.append(s); });
let ready = null;
export const pyReady = () => ready || (ready = (async () => { if (!window.CodeMirror) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'code/lib/codemirror.css'; document.head.prepend(l); await load('code/lib/codemirror.js'); await load('code/lib/python.js'); await load('code/lib/closebrackets.js'); } if (!window.Sk) { await load('code/lib/skulpt.min.js'); await load('code/lib/skulpt-stdlib.js'); } if (!window.In4Hints) await load('practice/hints.js?v=25'); })().catch(e => { ready = null; throw e; }));
const STR = /("""[\s\S]*?"""|'''[\s\S]*?'''|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|#[^\n]*)/;
/* cmds: { move: ['x', 'y'], up: [] … } → { list: [{ name, args, line }] } або { err: { line, hint } } */
export async function runPy(code, cmds) {
  const pre = window.In4Hints.precheck(code); if (pre) return { err: pre };
  const names = Object.keys(cmds), re = new RegExp(`(^|[^\\w.])(${names.join('|')})(?=\\s*\\()`, 'g'), lines = code.split('\n');
  for (let i = 0; i < lines.length; i++) { const m = lines[i].replace(/#.*/, '').trim(); if (names.includes(m)) return { err: { line: i + 1, hint: `Щоб команда спрацювала, додай дужки: ${m}(${cmds[m].join(', ')})` } }; }
  let ln = 1; const src = code.split(STR).map((p, i) => { if (i % 2) { ln += p.split('\n').length - 1; return p; } return p.split('\n').map((q, k) => { if (k) ln++; return q.replace(re, (_, a, n) => `${a}_l${ln}_${n}`); }).join('\n'); }).join('');
  const list = [], bad = (line, hint) => { const e = new Error('in4'); e.in4 = { line, hint }; throw e; }; let own = null;
  for (let i = 1; i <= lines.length; i++) for (const n of names) window.Sk.builtins[`_l${i}_${n}`] = new window.Sk.builtin.func((...a) => {
    const need = cmds[n], v = a.map(x => window.Sk.ffi.remapToJs(x)); const fail = h => { own = { line: i, hint: h }; bad(i, h); };
    if (v.length !== need.length) fail(need.length ? `${n}() чекає ${need.length === 1 ? 'одне число' : 'два числа через кому'}: ${n}(${need.join(', ')})` : `У ${n}() дужки мають бути порожні`);
    v.forEach((x, k) => { if (typeof x === 'string') fail(`${need[k]} — це текст, бо він у лапках. Потрібне число, тож прибери лапки`); if (typeof x !== 'number' || !isFinite(x)) fail(`${need[k]} має бути числом`); });
    if (list.length > 200) fail('Забагато команд'); list.push({ name: n, args: v, line: i }); return window.Sk.builtin.none.none$;
  });
  window.Sk.configure({ output: s => { const l = list[list.length - 1]; if (l && l.name === 'print' && !l.end) { l.text += s; } else list.push({ name: 'print', text: s, args: [] }); const q = list[list.length - 1]; if (/\n$/.test(q.text)) { q.end = true; q.text = q.text.replace(/\n$/, ''); } }, __future__: window.Sk.python3, read: x => { const F = window.Sk.builtinFiles; if (F && F.files[x]) return F.files[x]; throw "Модуль не знайдено: '" + x + "'"; }, execLimit: 1500, yieldLimit: 100, killableWhile: true, killableFor: true });
  try { await window.Sk.misceval.asyncToPromise(() => window.Sk.importMainWithBody('<stdin>', false, src, true)); return { list }; }
  catch (e) {
    if (own) return { err: own }; const raw = String(e && e.toString ? e.toString() : e).replace(/_l\d+_/g, ''), type = (raw.match(/^(\w+)/) || [])[1] || ''; let line = null; try { line = e.traceback[0].lineno; } catch {} const m = raw.match(/on line (\d+)/); if (!line && m) line = +m[1];
    const nm = (raw.match(/name '([^']+)' is not defined/) || [])[1]; let hint = 'Щось не так. Перевір цей рядок';
    if (nm) { const low = names.concat('print').find(n => n.toLowerCase() === nm.toLowerCase()) || names.find(n => window.In4Hints.sim(n, nm) >= .6), vars = [...code.matchAll(/^\s*([A-Za-z_]\w*)\s*=/gm)].map(q => q[1]), v = vars.find(q => q !== nm && q.toLowerCase() === nm.toLowerCase());
      hint = v ? `Змінна створена як ${v}, а тут ${nm}. Для Python це різні імена` : low ? `Команди ${nm} немає. Є ${low}(): пиши малими літерами` : window.In4Hints.name(nm, code) || `Python не знає, що таке ${nm}. Спершу створи цю змінну: ${nm} = …`; }
    else if (type === 'SyntaxError' && line && window.In4Hints.indent && window.In4Hints.indent(code, line)) hint = window.In4Hints.indent(code, line);
    else if (type === 'SyntaxError') hint = /EOF|parenthes|bracket|string/i.test(raw) ? 'Не закрита дужка або лапка' : 'Перевір дужки, лапки й коми в цьому рядку';
    else if (/indent/i.test(raw)) hint = 'Зайвий пробіл на початку рядка'; else if (/concaten|unsupported operand/i.test(raw)) hint = 'Не можна додавати текст і число'; else if (/time limit/i.test(raw)) hint = 'Програма працює надто довго';
    return { err: { line: line ? Math.min(line, lines.length) : null, hint } };
  }
}
