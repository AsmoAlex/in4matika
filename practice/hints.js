/* in4 — зрозумілі підказки до типових помилок учнів (спільні для редактора, практичних і уроків).
   In4Hints.precheck(code) → null | { line, hint, raw }   — українські літери й «неправильні» символи поза лапками
   In4Hints.name(nm, code) → '' | підказка для NameError (p / P, Print, одруківка)
   In4Hints.indent(code, line) → '' | підказка, коли SyntaxError насправді через пробіли на початку рядка
   In4Hints.like(text, word, k) → чи є в тексті слово, схоже на word (одруківка не заважає)
   In4Hints.sim(a, b) → схожість рядків 0…1 */
(() => {
  const C = 'А-Яа-яІіЇїЄєҐґЁёЪъЫыЭэ';
  const LOOK = { а: 'a', с: 'c', е: 'e', о: 'o', р: 'p', х: 'x', у: 'y', і: 'i', А: 'A', В: 'B', С: 'C', Е: 'E', Н: 'H', К: 'K', к: 'k', М: 'M', О: 'O', Р: 'P', Т: 'T', Х: 'X', І: 'I', У: 'Y' };
  const LAY = {}; [...'йцукенгшщзфівапролдячсмить'].forEach((c, i) => LAY[c] = 'qwertyuiopasdfghjklzxcvbnm'[i]);
  const TR = { а: 'a', б: 'b', в: 'v', г: 'h', ґ: 'g', д: 'd', е: 'e', є: 'ie', ж: 'zh', з: 'z', и: 'y', і: 'i', ї: 'i', й: 'i', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch', ь: '', ю: 'iu', я: 'ia' };
  const KW = ['print', 'input', 'int', 'float', 'str', 'round', 'len', 'range', 'import', 'from', 'for', 'while', 'if', 'elif', 'else', 'def', 'return', 'in', 'and', 'or', 'not', 'True', 'False', 'None', 'sep', 'end', 'math', 'random', 'turtle', 'abs', 'min', 'max', 'sum'];
  const map = (w, m) => [...w].map(c => m[c] != null ? m[c] : m[c.toLowerCase()] != null ? m[c.toLowerCase()].toUpperCase() : c).join('');
  const translit = w => [...w].map(c => { const l = c.toLowerCase(); return TR[l] != null ? (c === l ? TR[l] : TR[l].charAt(0).toUpperCase() + TR[l].slice(1)) : c; }).join('');

  function lev(a, b) {
    if (a === b) return 0; let p = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; }
    return p[b.length];
  }
  // регістр, апострофи й схожі латинські/українські літери для тексту не важливі
  const BACK = {}; Object.entries(LOOK).forEach(([u, l]) => { if (u === u.toLowerCase()) BACK[l] = u; });
  const soft = s => [...String(s).toLowerCase().replace(/[’'ʼ`"«»“”]/g, '')].map(c => BACK[c] || c).join('');
  const sim = (a, b) => { a = soft(a); b = soft(b); const n = Math.max(a.length, b.length); return n ? 1 - lev(a, b) / n : 1; };
  const like = (text, word, k = .75) => String(text).split(/[^\p{L}\p{N}’'ʼ]+/u).some(w => w && sim(w, word) >= k);

  function precheck(code) {
    let i = 0, line = 1, q = null, closed = -1, closedQ = '';
    const n = code.length, isId = new RegExp(`[\\w${C}]`), cyr = new RegExp(`[${C}]`);
    while (i < n) {
      const c = code[i];
      if (c === '\n') { line++; i++; if (q && q.length === 1) q = null; continue; }
      if (q) {
        if (c === '\\') { i += code[i + 1] === '\n' ? 1 : 2; continue; }
        if (code.startsWith(q, i)) { i += q.length; closed = i; closedQ = q; q = null; continue; }
        i++; continue;
      }
      if (c === '#') { while (i < n && code[i] !== '\n') i++; continue; }
      if (c === '"' || c === "'") { q = code.startsWith(c.repeat(3), i) ? c.repeat(3) : c; i += q.length; continue; }
      if (isId.test(c)) {
        let j = i; while (j < n && isId.test(code[j])) j++;
        const w = code.slice(i, j), prefix = /^[frbu]{1,2}$/i.test(w) && /["']/.test(code[j] || '');
        if (!prefix && cyr.test(w)) {
          const raw = `рядок ${line}: ${w}`;
          if (closed === i && closedQ === "'") return { line, raw, hint: `Апостроф перед «${w}» закрив лапки раніше, ніж треба. Візьми весь текст у подвійні лапки: "…"` };
          const lay = map(w, LAY); const kw = KW.find(k => k.toLowerCase() === lay.toLowerCase());
          if (kw && !/\w/.test(w)) return { line, raw, hint: `Тут увімкнена українська розкладка: замість «${w}» має бути «${kw}». Перемкни клавіатуру на англійську (EN).` };
          const lk = map(w, LOOK);
          if (!cyr.test(lk) && lk.length > 1 && !KW.some(k => k.toLowerCase() === lk.toLowerCase()) && !new RegExp(`\\b${lk}\\b`).test(code) && !/^[ \t]*=(?!=)/.test(code.slice(j))) return { line, raw, hint: `«${w}» стоїть без лапок. Якщо це текст, візьми весь текст у лапки: "…". Якщо це назва, набери її англійськими літерами: «${lk}».` };
          if (!cyr.test(lk)) { const bad = [...new Set([...w].filter(x => cyr.test(x)))]; return { line, raw, hint: `Літера «${bad.join('», «')}»${w.length > 1 ? ` у «${w}»` : ''} — українська, хоч і виглядає як англійська. Перемкни клавіатуру на англійську (EN) й набери «${lk}» заново.` }; }
          const rest = code.slice(j).match(/^[ \t]*(.?)/)[1], eq = rest === '=' && !/^[ \t]*==/.test(code.slice(j));
          return { line, raw, hint: eq ? `Назву змінної «${w}» напиши англійськими літерами, наприклад «${translit(w).toLowerCase()}».` : `«${w}» стоїть без лапок. Якщо це текст — візьми його в лапки. Якщо це назва змінної — напиши її англійськими літерами, наприклад «${translit(w).toLowerCase()}».` };
        }
        i = j; continue;
      }
      if ('«»“”„‘’'.includes(c)) return { line, raw: `рядок ${line}: ${c}`, hint: `Лапки «${c}» Python не розуміє. Постав звичайні: " або '.` };
      if ('–—−'.includes(c)) return { line, raw: `рядок ${line}: ${c}`, hint: 'Це тире, а не мінус. Набери звичайний мінус «-».' };
      if ('×÷№'.includes(c)) return { line, raw: `рядок ${line}: ${c}`, hint: c === '×' ? 'Множення в Python — зірочка: *' : c === '÷' ? 'Ділення в Python — коса риска: /' : 'Символ «№» тут зайвий. Схоже, увімкнена українська розкладка.' };
      i++;
    }
    return null;
  }
  function name(nm, code) {
    const vars = new Map();
    code.split('\n').forEach((l, i) => { const m = l.match(/^\s*(?:for\s+)?([A-Za-z_]\w*)\s*(?:=(?!=)|in\b)/); if (m && !vars.has(m[1])) vars.set(m[1], i + 1); });
    for (const [v, ln] of vars) if (v !== nm && v.toLowerCase() === nm.toLowerCase()) return `У рядку ${ln} змінна називається «${v}», а тут — «${nm}». Для Python це різні назви: зроби їх однаковими.`;
    const k = KW.find(x => x !== nm && x.toLowerCase() === nm.toLowerCase()); if (k) return `Пиши «${k}», а не «${nm}»: для Python великі й малі літери різні.`;
    const near = [...vars.keys(), ...KW].find(x => nm.length > 2 && lev(x, nm) === 1); if (near) return `Python не знає «${nm}». Може, ти мав на увазі «${near}»?`;
    return '';
  }
  function indent(code, line) {
    const L = code.split('\n'), pad = l => l.match(/^[ \t]*/)[0].replace(/\t/g, '    ').length, live = l => l.trim() && !/^\s*#/.test(l), cur = L[line - 1];
    if (!cur || !live(cur)) return '';
    let j = line - 2; while (j >= 0 && !live(L[j])) j--;
    const prev = j < 0 ? '' : L[j].replace(/#[^"']*$/, '').trimEnd(), was = j < 0 ? 0 : pad(L[j]), now = pad(cur), block = /:$/.test(prev);
    if (block && now <= was) return `Після двокрапки в рядку ${j + 1} цей рядок треба зсунути вправо: 4 пробіли або Tab.`;
    if (block || now <= was) return '';
    // незакрита дужка чи кома вище: рядок зсунуто законно, причина інша
    const bare = L.slice(0, line - 1).filter(live).join('\n').replace(/"[^"\n]*"|'[^'\n]*'|#.*/g, ''), cnt = r => (bare.match(r) || []).length; if (cnt(/[([{]/g) > cnt(/[)\]}]/g) || /[\\,]$/.test(prev)) return '';
    const more = L.slice(line).filter(live), all = more.length && more.every(l => pad(l) >= now);
    return all ? `Зайві пробіли на початку цього рядка і всіх рядків нижче. Прибери їх: кожна команда має починатися з самого краю.`.replace('з самого краю', was ? 'на одному рівні з рядком вище' : 'з самого краю') : `Зайві пробіли на початку рядка. Прибери їх, щоб він починався ${j < 0 ? 'з самого краю' : 'на одному рівні з рядком вище'}.`;
  }
  /* телефон ставить «розумні» лапки “ ” ‘ ’, яких Python не розуміє. Поки учень набирає, міняємо їх на звичайні,
     але апостроф усередині тексту в подвійних лапках (ім’я) не чіпаємо */
  const plain = (cm, ch) => {
    if (!ch.update || !/^[+*]/.test(ch.origin || '') || ch.text.length !== 1 || !/[“”„‘’]/.test(ch.text[0])) return;
    let q = '', hash = false, prev = ''; const step = c => { if (hash) return c; if (!q && c === '#') { hash = true; return c; }
      let r = /[“”„]/.test(c) ? (q === "'" ? c : '"') : /[‘’]/.test(c) ? (q === '"' ? c : "'") : c;
      if ((r === '"' || r === "'") && prev !== '\\') q = q === r ? '' : q || r; prev = r; return r; };
    [...cm.getLine(ch.from.line).slice(0, ch.from.ch)].forEach(step); ch.update(ch.from, ch.to, [[...ch.text[0]].map(step).join('')]);
  };
  window.In4Hints = { precheck, name, indent, like, sim, plain };
})();
