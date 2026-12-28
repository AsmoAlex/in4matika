/* Урок 4 (urok3) — ігри: Що скаже програма, Коробки-змінні, Що виведе програма, Порядок дій, квіз.
   До кроку 3 — без арифметики: діти ще не проходили знаки дій. */
(() => {
const { $, $$, esc } = { $: (s, e = document) => e.querySelector(s), $$: (s, e = document) => [...e.querySelectorAll(s)], esc: In4Lesson.esc };
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ===== 1 і 3. Код, екран програми, три варіанти. Перший варіант у списку — правильний, на екрані порядок перемішано ===== */
const guess = (R, rules) => (body, api) => {
  let i = 0, ok = 0, miss = false;
  const draw = () => {
    if (i >= R.length) { const st = ok === R.length ? 3 : ok >= R.length - 2 ? 2 : 1;
      body.innerHTML = `<p class="rules" style="font-size:18px">Вгадано з першої спроби: <b>${ok} з ${R.length}</b></p><button class="gbtn alt" type="button">↺ Ще раз</button>`;
      $('button', body).onclick = () => { i = 0; ok = 0; draw(); }; api.finish(st, ok); return; }
    const r = R[i], ins = r.ins || [], opts = shuffle(r.o.slice()), id = i; miss = false;
    body.innerHTML = `<p class="rules">${rules} (${i + 1}/${R.length})</p>
      <div class="chat"><pre class="cc">${esc(r.code)}</pre><div class="sh${ins.length ? '' : ' one'}"><div class="lines"></div></div></div>
      <div class="opts3">${opts.map(o => `<button type="button">${esc(o)}</button>`).join('')}</div><p class="ex" hidden></p>`;
    const lines = $('.lines', body), here = () => i === id && lines.isConnected; let d = 0, solved = false;
    // анімація: програма питає — людина друкує
    const prompts = (r.code.match(/input\('([^']*)'\)/g) || []).map(s => s.slice(7, -2));
    const last = () => { if (!here() || $('.q', lines)) return; const l = document.createElement('div'); l.className = 'q'; l.textContent = solved ? r.o[0] : '???'; lines.appendChild(l); };
    ins.forEach((v, k) => { setTimeout(() => { if (!here()) return; const l = document.createElement('div'); l.innerHTML = `<span class="pr">${esc(prompts[k] || '')}</span><span class="ty"></span>`; lines.appendChild(l);
      let c = 0; const ty = $('.ty', l); const h = setInterval(() => { ty.textContent = v.slice(0, ++c); if (here()) api.sfx.tick(); if (c >= v.length) clearInterval(h); }, 140); }, d); d += 400 + v.length * 140 + 300; });
    ins.length ? setTimeout(last, d) : last();
    $$('.opts3 button', body).forEach((b, k) => b.onclick = () => {
      if (opts[k] === r.o[0]) { solved = true; b.classList.add('y'); api.sfx.ok(); if (!miss) ok++; const q = $('.q', body); if (q) q.textContent = r.o[0]; $('.ex', body).hidden = false; $('.ex', body).innerHTML = '✓ ' + r.e;
        $$('.opts3 button', body).forEach(x => x.disabled = true); In4Lesson.next(body, () => { i++; draw(); }, i === R.length - 1); }
      else { b.classList.add('n'); b.disabled = true; miss = true; api.sfx.bad(); }
    });
  };
  draw();
};

/* ===== 1. Що скаже програма: input, плюс і кома ===== */
In4Lesson.game('g3-input', guess([
  { code: `name = input('Як тебе звати? ')\nprint('Привіт,', name)`, ins: ['Оля'], o: ['Привіт, Оля', 'Привіт, name', "Привіт, 'Оля'"], e: '<code>input()</code> повертає те, що ввели, і воно лежить у змінній <code>name</code>.' },
  { code: `name = input('Як тебе звати? ')\nprint('Привіт, ' + name + '!')`, ins: ['Оля'], o: ['Привіт, Оля!', 'Привіт, Оля !', 'Привіт, + Оля + !'], e: 'Плюс склеює тексти впритул, тому перед знаком оклику немає пробілу.' },
  { code: `city = input('Твоє місто? ')\nprint('city')`, ins: ['Одеса'], o: ['city', 'Одеса', 'Помилка'], e: 'У лапках <code>city</code> — просто текст, а не змінна.' },
  { code: `age = input('Скільки тобі років? ')\nprint('Тобі', age, 'років')`, ins: ['12'], o: ['Тобі 12 років', 'Тобі12років', 'Тобі age років'], e: 'Кома сама ставить пробіли між частинами.' },
  { code: `word = input('Слово: ')\nprint(word + word)`, ins: ['мур'], o: ['мурмур', 'мур мур', 'мур + мур'], e: 'Плюс склеює без пробілу: мурмур.' },
  { code: `a = input('Перше: ')\nb = input('Друге: ')\nprint(b, a)`, ins: ['сонце', 'місяць'], o: ['місяць сонце', 'сонце місяць', 'b a'], e: 'Дивись на порядок у дужках: спершу <code>b</code>, потім <code>a</code>.' },
  { code: `a = input('Перше число: ')\nb = input('Друге число: ')\nprint(a + b)`, ins: ['2', '3'], o: ['23', '5', '2 3'], e: '<code>input()</code> завжди дає текст, а тексти плюс склеює: "2" і "3" стали "23".' }
], 'Програма запускається, а людина вводить дані. Що побачить людина в останньому рядку?'));

/* ===== 2. Коробки-змінні: розклади значення за типами на швидкість ===== */
In4Lesson.game('g3-boxes', (body, api) => {
  const POOL = [
    ['7', 'int'], ['-15', 'int'], ['2026', 'int'], ['0', 'int'], ['25', 'int'], ['-3', 'int'], ['1000', 'int'], ['42', 'int'],
    ['3.14', 'float'], ['-0.5', 'float'], ['7.0', 'float'], ['4.5', 'float'], ['0.1', 'float'], ['-2.5', 'float'], ['10.0', 'float'], ['99.9', 'float'],
    ["'7'", 'str'], ['"Привіт"', 'str'], ['"3.14"', 'str'], ["'кіт'", 'str'], ['"25"', 'str'], ['"4.5"', 'str'], ["'Python'", 'str'], ['"0"', 'str']
  ];
  const BINS = [['str', 'Текст', '#f2559b'], ['int', 'Ціле', '#3a5ff0'], ['float', 'Дробове', '#b89cf7']];
  body.innerHTML = `<p class="rules">Значення падають згори. Натискай на коробку з правильним типом, поки картка не впала! 3 життя, 20 карток — і швидкість росте. Є лапки — це <b>текст</b>. Є крапка без лапок — <b>дробове</b>.</p>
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

/* ===== 3. Що виведе програма: усі арифметичні дії ===== */
In4Lesson.game('g3-calc', guess([
  { code: 'print(7 + 3)', o: ['10', '73', '7 + 3'], e: 'Без лапок це числа, тож Python їх додає.' },
  { code: 'print("7" + "3")', o: ['73', '10', 'Помилка'], e: 'У лапках тексти, а тексти плюс склеює.' },
  { code: 'print(10 - 4)', o: ['6', '14', '10 - 4'], e: 'Мінус віднімає: 10 − 4 = 6.' },
  { code: 'print(4 * 3)', o: ['12', '7', '43'], e: 'Зірочка — це множення: 4 · 3 = 12.' },
  { code: 'print(8 / 2)', o: ['4.0', '4', '0'], e: 'Ділення <code>/</code> <b>завжди</b> дає float, навіть коли ділиться націло: 4.0, а не 4.' },
  { code: 'print(17 // 5)', o: ['3', '3.4', '2'], e: '<code>//</code> — ціла частина: 5 вміщується в 17 рівно 3 рази.' },
  { code: 'print(17 % 5)', o: ['2', '3', '3.4'], e: '<code>%</code> — залишок: 17 − 15 = 2.' },
  { code: 'print(2 ** 3)', o: ['8', '6', '23'], e: 'Дві зірочки — степінь: 2 · 2 · 2 = 8.' }
], 'Що виведе програма?'));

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
  { q: 'Що повертає <code>input()</code>?', o: ['Завжди текст (str)', 'Число, якщо ввели цифри', 'Нічого'], a: 0, e: 'Навіть 5 з клавіатури — це текст "5".' },
  { q: 'Як отримати ціле число з клавіатури?', o: ['<code>input(int)</code>', '<code>int(input())</code>', '<code>input() + 0</code>'], a: 1, e: 'Спершу <code>input()</code> питає, потім <code>int()</code> робить із тексту число.' },
  { q: 'Що виведе <code>print(10 / 2)</code>?', o: ['5', '2', '5.0'], a: 2, e: 'Ділення <code>/</code> <b>завжди</b> дає float: 5.0.' },
  { q: 'Який тип у результату <code>6 / 3</code>?', o: ['float', 'int', 'str'], a: 0, e: '6 / 3 = 2.0. Ціле число дала б дія <code>//</code>.' },
  { q: 'Людина ввела 5. Що виведе код?<br><code>a = input()</code><br><code>print(a + a)</code>', o: ['10', '55', 'Помилка'], a: 1, e: 'Без <code>int()</code> це текст, тож "5" і "5" склеїлись.' },
  { q: 'Людина ввела 5. Що виведе код?<br><code>a = int(input())</code><br><code>print(a + a)</code>', o: ['10', '55', '5.0'], a: 0, e: '<code>int()</code> зробив число, тому тепер плюс додає.' },
  { q: 'Чому дорівнює <code>248 // 10</code>?', o: ['8', '24.8', '24'], a: 2, e: 'Один нуль, тож відрізаємо одну цифру з кінця.' },
  { q: 'Чому дорівнює <code>20 % 6</code>?', o: ['2', '3', '3.3'], a: 0, e: '% — залишок: 20 = 6·3 + 2.' },
  { q: 'Що виведе <code>print(2 + 3 * 2 ** 2)</code>?', o: ['100', '14', '20'], a: 1, e: 'Спершу 2 ** 2 = 4, потім 3 · 4 = 12, потім 2 + 12.' },
  { q: 'Яка дія виконується першою в <code>(4 + 2) * 3</code>?', o: ['Множення', 'Додавання в дужках', 'Зліва направо'], a: 1, e: 'Дужки завжди перші.' }
]));
})();
