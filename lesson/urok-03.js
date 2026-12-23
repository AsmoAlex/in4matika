/* Урок 3 — ігри: Що скаже програма, Коробки-змінні, Піцерія, Порядок дій, квіз */
(() => {
const { $, $$, esc } = { $: (s, e = document) => e.querySelector(s), $$: (s, e = document) => [...e.querySelectorAll(s)], esc: In4Lesson.esc };
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ===== 1. Що скаже програма: чат із програмою, вгадай вивід ===== */
In4Lesson.game('g3-input', (body, api) => {
  const R = [
    { code: `name = input('Як тебе звати? ')\nprint('Привіт,', name)`, ins: ['Оля'], o: ['Привіт, Оля', 'Привіт, name', "Привіт, 'Оля'"], a: 0, e: 'input() повертає те, що ввели, — і воно лежить у змінній name.' },
    { code: `a = input()\nb = input()\nprint(a + b)`, ins: ['2', '3'], o: ['5', '23', 'Помилка'], a: 1, e: 'input() завжди дає ТЕКСТ. "2" + "3" — це склеювання рядків: "23".' },
    { code: `a = int(input())\nb = int(input())\nprint(a + b)`, ins: ['2', '3'], o: ['23', '5', '2 + 3'], a: 1, e: 'int() перетворює текст на ціле число — тепер + додає.' },
    { code: `x = float(input())\nprint(x * 2)`, ins: ['2.5'], o: ['5', '5.0', '2.52.5'], a: 1, e: 'float — дійсне число. Результат теж float: 5.0.' },
    { code: `age = int(input('Вік: '))\nprint('Через рік:', age + 1)`, ins: ['12'], o: ['Через рік: 13', 'Через рік: 121', 'Через рік: age + 1'], a: 0, e: 'age — ціле число, тож age + 1 = 13.' },
    { code: `n = input()\nprint(n * 3)`, ins: ['ha'], o: ['hahaha', 'ha3', 'Помилка'], a: 0, e: 'Рядок × число = повторення рядка.' },
    { code: `n = int(input())\nprint(n * 3)`, ins: ['7.5'], o: ['22.5', '21', 'Помилка ValueError'], a: 2, e: 'int("7.5") — помилка: у цілому числі не буває крапки. Тут потрібен float().' }
  ];
  let i = 0, ok = 0, miss = false;
  const draw = () => {
    if (i >= R.length) { const st = ok === R.length ? 3 : ok >= R.length - 2 ? 2 : 1;
      body.innerHTML = `<p class="rules" style="font-size:18px">Вгадано з першої спроби: <b>${ok} з ${R.length}</b></p><button class="gbtn alt" type="button">↺ Ще раз</button>`;
      $('button', body).onclick = () => { i = 0; ok = 0; draw(); }; api.finish(st, ok); return; }
    const r = R[i]; miss = false;
    body.innerHTML = `<p class="rules">Програма запускається, а людина вводить дані. Що побачить людина в останньому рядку? (${i + 1}/${R.length})</p>
      <div class="chat"><pre class="cc">${esc(r.code)}</pre><div class="sh"><div class="lines"></div></div></div>
      <div class="opts3">${r.o.map((o, k) => `<button type="button" data-k="${k}">${esc(o)}</button>`).join('')}</div><p class="ex" hidden></p>`;
    const lines = $('.lines', body); let d = 0;
    // анімація: програма питає — людина друкує
    const prompts = (r.code.match(/input\('([^']*)'\)/g) || []).map(s => s.slice(7, -2));
    r.ins.forEach((v, k) => { setTimeout(() => { const l = document.createElement('div'); l.innerHTML = `<span class="pr">${esc(prompts[k] || '')}</span><span class="ty"></span>`; lines.appendChild(l);
      let c = 0; const ty = $('.ty', l); const h = setInterval(() => { ty.textContent = v.slice(0, ++c); api.sfx.tick(); if (c >= v.length) clearInterval(h); }, 140); }, d); d += 400 + v.length * 140 + 300; });
    setTimeout(() => { const l = document.createElement('div'); l.className = 'q'; l.textContent = '???'; lines.appendChild(l); }, d);
    $$('.opts3 button', body).forEach(b => b.onclick = () => {
      const k = +b.dataset.k;
      if (k === r.a) { b.classList.add('y'); api.sfx.ok(); if (!miss) ok++; const q = $('.q', body); if (q) q.textContent = r.o[r.a]; $('.ex', body).hidden = false; $('.ex', body).textContent = '✓ ' + r.e;
        $$('.opts3 button', body).forEach(x => x.disabled = true); setTimeout(() => { i++; draw(); }, 2600); }
      else { b.classList.add('n'); b.disabled = true; miss = true; api.sfx.bad(); }
    });
  };
  draw();
});

/* ===== 2. Коробки-змінні: розклади значення за типами на швидкість ===== */
In4Lesson.game('g3-boxes', (body, api) => {
  const POOL = [
    ['7', 'int'], ['-15', 'int'], ['2026', 'int'], ['0', 'int'], ['3.14', 'float'], ['-0.5', 'float'], ['7.0', 'float'],
    ["'7'", 'str'], ['"Привіт"', 'str'], ["''", 'str'], ['"3.14"', 'str'], ["'True'", 'str'],
    ['input()', 'str'], ['int("12")', 'int'], ['float(5)', 'float'], ['str(42)', 'str'], ['7 / 2', 'float'], ['8 / 2', 'float'], ['7 // 2', 'int'],
    ['7 % 2', 'int'], ['2 ** 3', 'int'], ['"5" + "5"', 'str'], ['5 + 0.0', 'float'], ['"ha" * 3', 'str'], ['round(2.7)', 'int'], ['abs(-3)', 'int'], ['int(input())', 'int']
  ];
  const BINS = [['str', 'Текст', '#f2559b'], ['int', 'Ціле', '#3a5ff0'], ['float', 'Дробове', '#b89cf7']];
  body.innerHTML = `<p class="rules">Значення падають згори. Натискай на коробку з правильним типом, поки картка не впала! 3 життя, 20 карток — і швидкість росте. Хитрі картки — вирази: визнач тип <b>результату</b>.</p>
    <div class="boxes"><div class="sky"><div class="card3"></div><div class="hudb"><span class="lv">❤❤❤</span><span class="sc">0 / 20</span></div></div>
    <div class="bins">${BINS.map(([t, n, c]) => `<button type="button" data-t="${t}" style="--c:${c}"><b>${t}</b><small>${n}</small></button>`).join('')}</div></div>
    <div class="row3"><button class="gbtn" type="button" id="bxGo">▶︎ Почати</button></div><p class="ex" hidden></p>`;
  const card = $('.card3', body), sky = $('.sky', body);
  let deck, n, lives, right, y, speed, raf, cur, running = false, last;
  const show = () => {
    if (n >= 20 || lives <= 0) return end();
    cur = deck[n % deck.length]; card.textContent = cur[0]; card.className = 'card3'; y = -10; last = performance.now(); raf = requestAnimationFrame(step);
  };
  const step = t => { const dt = Math.min(50, t - last); last = t; y += speed * dt / 16; card.style.top = y + '%';
    if (y >= 78) { miss('Впало!'); return; } raf = requestAnimationFrame(step); };
  const hudu = () => { $('.lv', body).textContent = '❤'.repeat(lives) + '♡'.repeat(3 - lives); $('.sc', body).textContent = `${right} / 20`; };
  const miss = why => { cancelAnimationFrame(raf); lives--; api.sfx.bad(); card.classList.add('bad'); $('.ex', body).hidden = false; $('.ex', body).innerHTML = `✗ ${esc(why)} <code>${esc(cur[0])}</code> — це <b>${cur[1]}</b>`; n++; hudu(); setTimeout(show, 1100); };
  const end = () => { running = false; cancelAnimationFrame(raf); card.textContent = right >= 18 ? '🏆' : right >= 13 ? '👍' : '💪';
    const st = right >= 18 ? 3 : right >= 13 ? 2 : 1; $('#bxGo', body).hidden = false; $('#bxGo', body).textContent = '↺ Ще раз';
    $('.ex', body).hidden = false; $('.ex', body).innerHTML = `Правильно розкладено: <b>${right}</b> з 20. ${st < 3 ? 'Для 3 ★ треба 18.' : ''}`; api.finish(st, right); };
  $$('.bins button', body).forEach(b => b.onclick = () => {
    if (!running || !cur || card.classList.contains('bad') || card.classList.contains('good')) return;
    if (b.dataset.t === cur[1]) { cancelAnimationFrame(raf); right++; n++; speed += .035; api.sfx.ok(); card.classList.add('good'); b.animate([{ transform: 'scale(1.12)' }, { transform: 'none' }], 250); hudu(); $('.ex', body).hidden = true; setTimeout(show, 350); }
    else miss('Не та коробка!');
  });
  $('#bxGo', body).onclick = () => { deck = shuffle(POOL.slice()); n = 0; lives = 3; right = 0; speed = .32; running = true; $('#bxGo', body).hidden = true; $('.ex', body).hidden = true; hudu(); show(); };
});

/* ===== 3. Піцерія: // і % ===== */
In4Lesson.game('g3-pizza', (body, api) => {
  const R = [[8, 3], [12, 5], [10, 2], [7, 4], [16, 6], [9, 9], [11, 4], [6, 8]];
  let i = 0, errs = 0, each = 0, left = 0;
  const draw = () => {
    if (i >= R.length) { const st = errs === 0 ? 3 : errs <= 2 ? 2 : 1;
      body.innerHTML = `<p class="rules" style="font-size:18px">Усі замовлення виконано! Помилок: <b>${errs}</b></p><button class="gbtn alt" type="button">↺ Ще зміна</button>`;
      $('button', body).onclick = () => { i = 0; errs = 0; draw(); }; api.finish(st, R.length * 10 - errs * 5); return; }
    const [s, f] = R[i]; each = 0; left = 0;
    body.innerHTML = `<p class="rules">Замовлення ${i + 1}/${R.length}: піца на <b>${s} шматків</b>, друзів — <b>${f}</b>. Кожному порівну, цілими шматками. Скільки отримає кожен і скільки залишиться?</p>
      <div class="piz"><svg viewBox="-110 -110 220 220" class="pz">${Array.from({ length: s }, (_, k) => { const a0 = k / s * Math.PI * 2 - Math.PI / 2, a1 = (k + 1) / s * Math.PI * 2 - Math.PI / 2;
        return `<path data-k="${k}" d="M0 0 L${(100 * Math.cos(a0)).toFixed(1)} ${(100 * Math.sin(a0)).toFixed(1)} A100 100 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${(100 * Math.cos(a1)).toFixed(1)} ${(100 * Math.sin(a1)).toFixed(1)} Z" fill="#ffc928" stroke="#d98b1a" stroke-width="3"/><circle cx="${(60 * Math.cos((a0 + a1) / 2)).toFixed(1)}" cy="${(60 * Math.sin((a0 + a1) / 2)).toFixed(1)}" r="${Math.min(12, 70 / s + 4)}" fill="#e0245e" data-k="${k}"/>`; }).join('')}</svg>
      <div class="plates">${Array.from({ length: f }, (_, k) => `<div class="plate"><span>🙂</span><b>0</b></div>`).join('')}</div></div>
      <div class="ans"><label>Кожному <code>${s} // ${f}</code> = <span class="stp"><button type="button" data-d="e-">−</button><b id="pe">0</b><button type="button" data-d="e+">+</button></span></label>
      <label>Залишок <code>${s} % ${f}</code> = <span class="stp"><button type="button" data-d="l-">−</button><b id="pl">0</b><button type="button" data-d="l+">+</button></span></label>
      <button class="gbtn" type="button" id="pzGo">Роздати 🍕</button></div><p class="ex" hidden></p>`;
    $$('.stp button', body).forEach(b => b.onclick = () => { const d = b.dataset.d; if (d[0] === 'e') each = Math.max(0, each + (d[1] === '+' ? 1 : -1)); else left = Math.max(0, left + (d[1] === '+' ? 1 : -1)); $('#pe', body).textContent = each; $('#pl', body).textContent = left; api.sfx.tick(); });
    $('#pzGo', body).onclick = () => {
      const E = Math.floor(s / f), Lf = s % f;
      if (each === E && left === Lf) {
        $('#pzGo', body).disabled = true; api.sfx.ok();
        // анімація роздачі
        const plates = $$('.plate', body); let k = 0;
        for (let r = 0; r < E; r++) for (let p = 0; p < f; p++) { const kk = k++; setTimeout(() => { $$(`[data-k="${kk}"]`, body).forEach(x => x.style.opacity = .12); const b = $('b', plates[p]); b.textContent = +b.textContent + 1; plates[p].animate([{ transform: 'scale(1.15)' }, { transform: 'none' }], 200); }, 120 * kk); }
        setTimeout(() => { $('.ex', body).hidden = false; $('.ex', body).innerHTML = `✓ <code>${s} // ${f} = ${E}</code> — по ${E} кожному, <code>${s} % ${f} = ${Lf}</code> — ${Lf ? Lf + ' шм. лишилось кухарю 😋' : 'нічого не лишилось'}.`; }, 120 * k + 100);
        setTimeout(() => { i++; draw(); }, 120 * k + 2300);
      } else { errs++; api.sfx.bad(); $('.ex', body).hidden = false; $('.ex', body).innerHTML = `✗ Не сходиться: ${each} × ${f} + ${left} = ${each * f + left}, а шматків ${s}. ${each * f > s ? 'Стільки шматків немає!' : left >= f ? 'Залишок не може бути ≥ кількості друзів — роздай ще по шматку!' : 'Спробуй ще.'}`; }
    };
  };
  draw();
});

/* ===== 4. Порядок дій: натискай операції в тому порядку, як рахує Python ===== */
In4Lesson.game('g3-order', (body, api) => {
  const EX = ['2 + 3 * 4', '(2 + 3) * 4', '10 - 2 ** 3', '18 // 4 + 6 % 4', '2 * 3 ** 2 - 1', '(7 - 1) * (2 + 3) // 4', '20 - 3 * 2 ** 2 + 1'];
  const PREC = { '**': 3, '*': 2, '/': 2, '//': 2, '%': 2, '+': 1, '-': 1 };
  const tok = s => s.match(/\d+|\*\*|\/\/|[-+*/%()]/g);
  // наступна операція, яку виконає Python: найглибші дужки, потім пріоритет, ** справа наліво, решта зліва направо
  function nextOp(t) {
    let depth = 0, best = null;
    t.forEach((x, k) => { if (x === '(') depth++; else if (x === ')') depth--; else if (PREC[x] && /^\d/.test(t[k - 1]) && /^\d/.test(t[k + 1])) {
      const sc = depth * 10 + PREC[x]; if (!best || sc > best.sc || (sc === best.sc && x === '**')) best = { k, sc }; } });
    return best && best.k;
  }
  const calc = (a, op, b) => op === '+' ? a + b : op === '-' ? a - b : op === '*' ? a * b : op === '**' ? a ** b : op === '//' ? Math.floor(a / b) : op === '%' ? a % b : a / b;
  let i = 0, errs = 0, t;
  const draw = () => {
    if (i >= EX.length) { const st = errs === 0 ? 3 : errs <= 2 ? 2 : 1;
      body.innerHTML = `<p class="rules" style="font-size:18px">Усі вирази пораховано! Помилок: <b>${errs}</b></p><button class="gbtn alt" type="button">↺ Ще раз</button>`;
      $('button', body).onclick = () => { i = 0; errs = 0; draw(); }; api.finish(st, EX.length * 10 - errs * 3); return; }
    if (!t) t = tok(EX[i]);
    // прибрати дужки навколо одного числа
    for (let k = 0; k < t.length - 2; k++) if (t[k] === '(' && /^\d/.test(t[k + 1]) && t[k + 2] === ')') { t.splice(k, 3, t[k + 1]); k = -1; }
    body.innerHTML = `<p class="rules">Вираз ${i + 1}/${EX.length}: натискай на операцію, яку Python виконає <b>першою</b>. Пам’ятай: дужки → ** → * / // % → + −</p>
      <div class="expr">${t.map((x, k) => PREC[x] && /^\d/.test(t[k - 1]) && /^\d/.test(t[k + 1]) ? `<button type="button" class="op" data-k="${k}">${esc(x)}</button>` : `<span class="${/^\d/.test(x) ? 'nm' : 'br'}">${esc(x)}</span>`).join('')}</div><p class="ex" hidden></p>`;
    if (t.length === 1) { $('.ex', body).hidden = false; $('.ex', body).innerHTML = `✓ <code>${esc(EX[i])}</code> = <b>${t[0]}</b>`; api.sfx.ok(); setTimeout(() => { i++; t = null; draw(); }, 1800); return; }
    const right = nextOp(t);
    $$('.op', body).forEach(b => b.onclick = () => {
      const k = +b.dataset.k;
      if (k === right) { api.sfx.tick(); const v = calc(+t[k - 1], t[k], +t[k + 1]);
        b.classList.add('y'); const span = [b.previousElementSibling, b, b.nextElementSibling]; span.forEach(e => e.classList.add('merge'));
        setTimeout(() => { t.splice(k - 1, 3, String(v)); draw(); }, 450); }
      else { errs++; api.sfx.bad(); b.classList.add('n'); setTimeout(() => b.classList.remove('n'), 600); $('.ex', body).hidden = false; $('.ex', body).textContent = `✗ Ще ні: спершу ${t[right]} (${{ 3: 'степінь', 2: 'множення й ділення', 1: 'додавання й віднімання' }[PREC[t[right]]]}${t.includes('(') ? ', а дужки — найперше' : ''}).`; }
    });
  };
  draw();
});

/* ===== 5. Квіз ===== */
In4Lesson.game('g3-quiz', (body, api) => In4Lesson.quiz(body, api, [
  { q: 'Що повертає <code>input()</code>?', o: ['Завжди текст (str)', 'Число, якщо ввели цифри', 'Нічого'], a: 0, e: 'Навіть «5» з клавіатури — це рядок "5".' },
  { q: 'Як отримати ціле число з клавіатури?', o: ['<code>input(int)</code>', '<code>int(input())</code>', '<code>input() + 0</code>'], a: 1 },
  { q: 'Чому дорівнює <code>17 // 5</code>?', o: ['3.4', '3', '2'], a: 1, e: '// — ціла частина від ділення.' },
  { q: 'Чому дорівнює <code>17 % 5</code>?', o: ['2', '3', '3.4'], a: 0, e: '% — залишок: 17 = 5·3 + 2.' },
  { q: 'Що виведе <code>print(2 + 3 * 2 ** 2)</code>?', o: ['100', '14', '20'], a: 1, e: 'Спершу 2**2 = 4, потім 3·4 = 12, потім 2 + 12.' },
  { q: 'Яка дія виконується першою в <code>(4 + 2) * 3</code>?', o: ['Множення', 'Додавання в дужках', 'Зліва направо'], a: 1 },
  { q: 'Що зробить <code>x += 5</code>?', o: ['Порівняє x з 5', 'Збільшить x на 5', 'Створить змінну "x+5"'], a: 1, e: 'Це те саме, що x = x + 5.' },
  { q: 'Що виведе <code>print(round(3.567, 1))</code>?', o: ['3.5', '3.6', '4'], a: 1 },
  { q: 'Що виведе <code>print(abs(-8) + 2)</code>?', o: ['-6', '10', '-10'], a: 1, e: 'abs — модуль числа: |−8| = 8.' }
]));
})();
