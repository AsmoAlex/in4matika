/* Урок 4 — ігри: Майстерня math, Генератор планет, Чесний кубик, квіз */
(() => {
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)], esc = In4Lesson.esc;

/* ===== 1. Майстерня math: отримай число одним виразом ===== */
In4Lesson.game('g4-math', (body, api) => {
  const R = [
    { goal: 8, from: 'з чисел 2 і 3', need: 'pow', hint: 'math.pow(2, 3) — 2 у степені 3', t: 'Степінь' },
    { goal: 4, from: 'з числа 16', need: 'sqrt', hint: 'math.sqrt(16) — корінь', t: 'Корінь' },
    { goal: 24, from: 'з числа 4', need: 'factorial', hint: 'math.factorial(4) = 1·2·3·4', t: 'Факторіал' },
    { goal: 4, from: 'з числа 3.2 (округли вгору)', need: 'ceil', hint: 'math.ceil(3.2) — до більшого цілого', t: 'Округлення вгору' },
    { goal: 3.14, from: 'з числа π (два знаки після крапки)', need: 'pi', hint: 'round(math.pi, 2)', t: 'Число π' },
    { goal: 7, from: 'з числа −7', need: 'fabs|abs', hint: 'math.fabs(-7) або abs(-7)', t: 'Модуль' },
    { goal: 100, from: 'з числа 10, використавши math', need: 'pow|sqrt', hint: 'math.pow(10, 2)', t: 'Бос-рівень' }
  ];
  let i = 0, errs = 0, hints = 0;
  const draw = () => {
    if (i >= R.length) { const st = errs + hints === 0 ? 3 : errs + hints <= 3 ? 2 : 1;
      body.innerHTML = `<p class="rules" style="font-size:18px">Майстерню пройдено! Помилок: <b>${errs}</b>, підказок: <b>${hints}</b></p><button class="gbtn alt" type="button">↺ Ще раз</button>`;
      $('button', body).onclick = () => { i = 0; errs = 0; hints = 0; draw(); }; api.finish(st, 100 - errs * 5 - hints * 5); return; }
    const r = R[i];
    body.innerHTML = `<p class="rules">Замовлення ${i + 1}/${R.length} · <b>${r.t}</b>: отримай число <b class="goal">${r.goal}</b> ${r.from}. Напиши <b>один вираз</b> з модулем math — його виведе <code>print()</code>.</p>
      <div class="mw"><pre class="pre">import math
print(</pre><input class="expr-in" type="text" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="math.___(…)" aria-label="Вираз"><pre class="pre">)</pre></div>
      <div class="row3" style="gap:8px"><button class="gbtn" type="button" id="mgo">▶ Перевірити</button><button class="gbtn alt" type="button" id="mhint">💡 Підказка</button></div><p class="ex" hidden></p>`;
    const inp = $('.expr-in', body); setTimeout(() => inp.focus({ preventScroll: true }), 50);
    $('#mhint', body).onclick = () => { hints++; $('.ex', body).hidden = false; $('.ex', body).innerHTML = '💡 <code>' + esc(r.hint) + '</code>'; };
    const go = async () => {
      const e = inp.value.trim(); if (!e) return;
      const res = await api.runPy(`import math\nrez_ = ${e}\nprint(rez_)`, { limit: 2000 });
      const ex = $('.ex', body); ex.hidden = false;
      if (!res.ok) { errs++; api.sfx.bad(); ex.innerHTML = '✗ ' + esc(res.err.hint); return; }
      const v = res.g.rez_ ? res.g.rez_.v : NaN;
      const usedMath = new RegExp('math\\.(' + r.need + ')').test(e) || (r.need.includes('abs') && /\babs\(/.test(e));
      if (Math.abs(v - r.goal) < 1e-9 && usedMath) { api.sfx.ok(); ex.innerHTML = `✓ <code>${esc(e)}</code> → <b>${esc(res.text.trim())}</b>`; $('#mgo', body).disabled = true; setTimeout(() => { i++; draw(); }, 1700); }
      else { errs++; api.sfx.bad(); ex.innerHTML = Math.abs(v - r.goal) < 1e-9 ? `Число правильне (${esc(res.text.trim())}), але потрібна функція з math: <b>${esc(r.t.toLowerCase())}</b>.` : `✗ Вийшло <b>${esc(res.text.trim())}</b>, а треба ${r.goal}.`; }
    };
    $('#mgo', body).onclick = go; inp.onkeydown = ev => { if (ev.key === 'Enter') go(); };
  };
  draw();
});

/* ===== 2. Генератор планет: randint малює світ ===== */
In4Lesson.game('g4-planet', (body, api) => {
  const START = `import random

radius = random.randint(30, 90)      # розмір планети
moons = random.randint(0, 3)         # скільки супутників
hue = random.randint(0, 360)         # колір (0–360 на колі кольорів)
rings = random.randint(0, 1)         # 1 — є кільця, 0 — немає
craters = random.randint(0, 5)       # кратери

print('Радіус:', radius, 'Супутників:', moons)`;
  const M = [
    { t: 'Запусти генератор 3 рази — подивись, які різні планети виходять', ok: s => s.runs >= 3 },
    { t: 'Зроби, щоб планета завжди була <b>велика</b>: радіус від 80 до 100', ok: (s, g) => /radius\s*=\s*random\.randint\(\s*80\s*,\s*100\s*\)/.test(s.code) && g.radius && g.radius.v >= 80 },
    { t: 'Зроби, щоб у планети завжди було <b>від 4 до 7</b> супутників', ok: (s, g) => /moons\s*=\s*random\.randint\(\s*4\s*,\s*7\s*\)/.test(s.code) },
    { t: 'Кільця — <b>завжди</b> (без random!)', ok: (s, g) => g.rings && g.rings.v === 1 && /rings\s*=\s*1\b/.test(s.code) },
    { t: 'Тільки «теплі» кольори: hue — випадкове <b>від 0 до 60</b> з кроком 10 через <code>randrange</code>', ok: (s, g) => /hue\s*=\s*random\.randrange\(\s*0\s*,\s*6[01]\s*,\s*10\s*\)/.test(s.code) }
  ];
  const done = new Set(); const st = { runs: 0, code: '' };
  body.innerHTML = `<p class="rules">Ти — творець всесвіту. Код нижче генерує планету з випадкових чисел. Виконай місії — і отримаєш зірки!</p>
    <div class="pg"><div><div class="try pt"><div class="th"><i></i><i></i><i></i><span>&nbsp;planet.py</span></div><div class="ed"></div><div class="act"><button class="pill run" type="button">▶ Створити планету</button><button class="pill rs" type="button">↺ Як було</button></div><div class="out"><span class="sys">Натисни «Створити планету»</span></div></div></div>
    <div><canvas class="pc" width="400" height="300" aria-label="Згенерована планета"></canvas><ol class="miss">${M.map((m, k) => `<li data-k="${k}">${m.t}</li>`).join('')}</ol></div></div>`;
  const cm = CodeMirror($('.ed', body), { value: START, mode: { name: 'python', version: 3 }, lineNumbers: true, indentUnit: 4, viewportMargin: Infinity, lineWrapping: true, inputStyle: 'contenteditable' });
  $('.rs', body).onclick = () => cm.setValue(START);
  const cv = $('.pc', body), g = cv.getContext('2d');
  let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function draw(p) {
    const W = 400, H = 300; seed = Math.floor(Math.random() * 1e6) + 1;
    g.fillStyle = '#0d0e26'; g.fillRect(0, 0, W, H);
    for (let k = 0; k < 90; k++) { g.fillStyle = `rgba(255,255,255,${.3 + rnd() * .7})`; g.fillRect(rnd() * W, rnd() * H, rnd() < .9 ? 1 : 2, rnd() < .9 ? 1 : 2); }
    const R = Math.max(8, Math.min(110, p.radius || 50)), cx = W / 2, cy = H / 2 + 6, hue = ((p.hue || 0) % 360 + 360) % 360;
    const ring = (front) => { if (!p.rings) return; g.save(); g.translate(cx, cy); g.rotate(-.35); g.beginPath(); g.ellipse(0, 0, R * 1.75, R * .42, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2); g.strokeStyle = `hsla(${(hue + 40) % 360},70%,75%,.9)`; g.lineWidth = Math.max(4, R * .12); g.stroke(); g.restore(); };
    ring(false);
    const gr = g.createRadialGradient(cx - R * .35, cy - R * .35, R * .1, cx, cy, R); gr.addColorStop(0, `hsl(${hue},85%,72%)`); gr.addColorStop(1, `hsl(${hue},70%,32%)`);
    g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fillStyle = gr; g.fill();
    for (let k = 0; k < Math.min(20, p.craters || 0); k++) { const a = rnd() * Math.PI * 2, d = rnd() * R * .7, r = R * (.06 + rnd() * .1); g.beginPath(); g.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, r, 0, Math.PI * 2); g.fillStyle = `hsla(${hue},60%,22%,.45)`; g.fill(); }
    ring(true);
    for (let k = 0; k < Math.min(12, p.moons || 0); k++) { const a = k / Math.max(1, p.moons) * Math.PI * 2 + rnd(), d = R + 22 + (k % 3) * 14; g.beginPath(); g.arc(cx + Math.cos(a) * d * 1.2, cy + Math.sin(a) * d * .6, 4 + rnd() * 5, 0, Math.PI * 2); g.fillStyle = '#e9ebf7'; g.fill(); }
    g.fillStyle = '#d3f75b'; g.font = '800 13px Manrope, sans-serif'; g.fillText(`R=${p.radius ?? '?'} · супутників ${p.moons ?? '?'} · hue ${p.hue ?? '?'}`, 12, 20);
  }
  draw({ radius: 50, moons: 2, hue: 220, rings: 1, craters: 3 });
  const out = $('.out', body);
  $('.run', body).onclick = async () => {
    out.innerHTML = '';
    const r = await api.runPy(cm.getValue(), { print: s => { const e = document.createElement('span'); e.textContent = s; out.appendChild(e); } });
    if (!r.ok) { out.innerHTML = `<div class="err">${esc((r.err.line ? 'Рядок ' + r.err.line + ': ' : '') + r.err.hint)}</div>`; api.sfx.bad(); return; }
    const p = {}; ['radius', 'moons', 'hue', 'rings', 'craters'].forEach(k => p[k] = r.g[k] ? r.g[k].v : undefined);
    draw(p); st.runs++; st.code = cm.getValue();
    M.forEach((m, k) => { if (!done.has(k) && m.ok(st, r.g)) { done.add(k); api.sfx.ok(); api.toast('✓ Місію виконано: ' + m.t.replace(/<[^>]+>/g, '')); } });
    $$('.miss li', body).forEach(li => li.classList.toggle('y', done.has(+li.dataset.k)));
    if (done.size === M.length && !st.fin) { st.fin = true; setTimeout(() => api.finish(3, done.size), 600); }
    else if (done.size >= 3 && !st.half) { st.half = true; }
  };
  // зарахувати й частковий успіх, якщо учень іде далі
  const half = document.createElement('button'); half.className = 'gbtn alt'; half.type = 'button'; half.textContent = '🏁 Завершити з тим, що є'; half.style.marginTop = '12px';
  half.onclick = () => { if (done.size < 2) return api.toast('Виконай хоча б 2 місії'); api.finish(done.size >= 5 ? 3 : done.size >= 3 ? 2 : 1, done.size); };
  body.appendChild(half);
});

/* ===== 3. Чесний кубик: передбач результат, randint кидає ===== */
In4Lesson.game('g4-dice', (body, api) => {
  const ROUNDS = [6, 60, 600]; let i = 0, close = 0;
  const draw = () => {
    if (i >= ROUNDS.length) { const st = close === 3 ? 3 : close >= 2 ? 2 : 1;
      body.innerHTML = `<p class="rules" style="font-size:18px">Чим більше кидків — тим ближче кожна грань до <b>1/6</b> усіх кидків. Це закон великих чисел! Влучних прогнозів: <b>${close} з 3</b>.</p><button class="gbtn alt" type="button">↺ Ще раз</button>`;
      $('button', body).onclick = () => { i = 0; close = 0; draw(); }; api.finish(st, close); return; }
    const N = ROUNDS[i], ex = N / 6;
    const opts = N === 6 ? ['0–1', '2–3', '4–6'] : N === 60 ? ['0–4', '5–15', '16–30'] : ['0–50', '80–120', '150–300'];
    const rightK = N === 6 ? 0 : 1;
    body.innerHTML = `<p class="rules">Раунд ${i + 1}/3: Python кине кубик <b>${N}</b> разів командою <code>random.randint(1, 6)</code>. Скільки разів випаде <b>шістка</b>? Обери прогноз:</p>
      <div class="opts3">${opts.map((o, k) => `<button type="button" data-k="${k}">${o}</button>`).join('')}</div>
      <div class="dice"><div class="die">🎲</div><div class="hist">${[1, 2, 3, 4, 5, 6].map(f => `<div class="hc"><i style="height:0"></i><b>0</b><span>${f}</span></div>`).join('')}</div></div><p class="ex" hidden></p>`;
    $$('.opts3 button', body).forEach(b => b.onclick = async () => {
      const pick = +b.dataset.k; $$('.opts3 button', body).forEach(x => x.disabled = true); b.classList.add('y');
      // кидаємо справжнім Python
      const r = await api.runPy(`import random\nc = [0, 0, 0, 0, 0, 0]\nfor k in range(${N}):\n    c[random.randint(1, 6) - 1] += 1\nprint(c)`, { limit: 4000 });
      const c = JSON.parse(r.text.trim()); const mx = Math.max(...c, 1);
      const cols = $$('.hc', body), die = $('.die', body);
      const steps = Math.min(N, 24); let k = 0;
      const tick = setInterval(() => { die.textContent = '⚀⚁⚂⚃⚄⚅'[Math.random() * 6 | 0]; die.style.transform = `rotate(${Math.random() * 60 - 30}deg)`; api.sfx.tick();
        const part = ++k / steps; cols.forEach((col, f) => { const v = Math.round(c[f] * part); $('i', col).style.height = (100 * v / mx) + '%'; $('b', col).textContent = v; });
        if (k >= steps) { clearInterval(tick); die.textContent = '🎲'; die.style.transform = '';
          const six = c[5], hit = pick === rightK || (N === 6 && six >= 2 && pick === 1) || (N === 6 && six >= 4 && pick === 2) || (N === 600 && (six < 80 || six > 120) && pick !== 1);
          const real = opts.findIndex(o => { const [a, b2] = o.split('–').map(Number); return six >= a && six <= b2; });
          const ok = pick === real; if (ok) close++;
          $('.ex', body).hidden = false; $('.ex', body).innerHTML = `${ok ? '✓' : '✗'} Шістка випала <b>${six}</b> разів. Очікувано приблизно ${N}/6 ≈ <b>${Math.round(ex)}</b>. ${N === 6 ? 'При 6 кидках може статися що завгодно!' : 'Бачиш, як стовпчики вирівнюються?'}`;
          (ok ? api.sfx.ok : api.sfx.bad)(); setTimeout(() => { i++; draw(); }, 3200); } }, 70);
    });
  };
  draw();
});

/* ===== 4. Квіз ===== */
In4Lesson.game('g4-quiz', (body, api) => In4Lesson.quiz(body, api, [
  { q: 'Що таке модуль у Python?', o: ['Файл з готовим кодом: функціями, змінними', 'Модуль числа', 'Помилка в програмі'], a: 0 },
  { q: 'Де пишуть <code>import</code>?', o: ['У кінці програми', 'На самому початку', 'Будь-де, де потрібно'], a: 1, e: 'Модулі підключають на початку, щоб усі функції були доступні.' },
  { q: 'Що виведе <code>print(math.sqrt(49))</code>?', o: ['7', '7.0', '2401'], a: 1, e: 'sqrt повертає float: 7.0.' },
  { q: 'Якщо написати <code>from math import pow</code>, як викликати функцію?', o: ['<code>math.pow(2, 3)</code>', '<code>pow(2, 3)</code>', '<code>import pow(2, 3)</code>'], a: 1 },
  { q: 'Що робить <code>math.ceil(4.1)</code>?', o: ['Округлює до 4', 'Округлює вгору до 5', 'Відкидає дробову частину'], a: 1 },
  { q: 'Яке число НЕ може дати <code>random.randint(1, 6)</code>?', o: ['1', '6', '0'], a: 2, e: 'randint(a, b) включає обидві межі: від 1 до 6.' },
  { q: 'Яке число може дати <code>random.randrange(10, 20, 5)</code>?', o: ['20', '15', '12'], a: 1, e: 'randrange іде з кроком 5 від 10 і НЕ включає 20: 10 або 15.' },
  { q: 'Що дає <code>random.random()</code>?', o: ['Ціле від 0 до 10', 'Дробове від 0 до 1', 'Випадкове слово'], a: 1 }
]));
})();
