/* in4 — спільна шапка й підвал сайту.
   Підключення: <script src="site/shell.js" data-page="home"></script> одразу після <body> (і site/shell.css у <head>).
   data-page: home | code | news | about | lb | shop | me | id уроку з таблиці lessons (urok1, pr17, lab1 …).
   Меню уроків береться з бази (lessons_state): новий урок у базі сам з'явиться в шапці й підвалі кожної сторінки.
   Сторінки повідомляють про зміну балансу: In4Shell.set(me). Перед виходом викликається window.In4Flush(), якщо він є. */
(() => {
  const el = document.currentScript, PAGE = el.dataset.page || '', ROOT = el.src.replace(/site\/shell\.js.*$/, '');
  const API = 'https://fdsqpjgaeczjvuyhtczk.supabase.co/rest/v1/rpc/', KEY = 'sb_publishable_eh4-relklduaxmz7EkGOSg_9MH_6-2p';
  const TK = 'in4.student', ACT = 'in4.act', ME = 'in4.me', LS = 'in4.lessons';
  const IDLE = 60 * 60 * 1000;                       // автоматичний вихід після години без дій (спільні шкільні ПК)
  const PHONE = /iPhone|iPod|Android.*Mobile/.test(navigator.userAgent);   // телефон особистий — з нього не виходимо
  const get = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const put = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} };
  const json = k => { try { return JSON.parse(get(k)); } catch { return null; } };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = n => Number(n || 0).toLocaleString('uk-UA');
  const rpc = async (fn, args, keep) => {
    const r = await fetch(API + fn, { method: 'POST', keepalive: !!keep, headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(args || {}) });
    const t = await r.text(); let d = null; try { d = t ? JSON.parse(t) : null; } catch {}
    if (!r.ok) throw Object.assign(new Error((d && d.message) || ''), { hint: d && d.hint });
    return d;
  };

  /* ---------- вихід після години бездіяльності ---------- */
  let bye = false;
  const forget = () => { const t = get(TK); put(TK, null); put(ME, null); put(ACT, null); if (t) rpc('student_logout', { p_token: t }, true).catch(() => {}); };
  const stale = () => { const a = +get(ACT); return !PHONE && !!get(TK) && a > 0 && Date.now() - a > IDLE; };
  if (stale()) { forget(); bye = true; }             // до того, як сторінка прочитає токен
  else if (get(TK) && !get(ACT)) put(ACT, Date.now());
  let last = 0;
  const poke = () => { const n = Date.now(); if (n - last < 10000) return; if (stale()) return idleOut(); last = n; if (get(TK)) put(ACT, n); };
  ['pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll', 'input'].forEach(e => addEventListener(e, poke, { passive: true, capture: true }));
  let leaving = false;
  async function idleOut() {
    if (leaving) return; leaving = true;
    try { sessionStorage.setItem('in4.bye', '1'); } catch {}
    await leave();
  }
  setInterval(() => { if (stale()) idleOut(); }, 30000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && stale()) idleOut(); });
  async function leave() {
    leaving = true;
    try { if (window.In4Flush) await Promise.race([window.In4Flush(), new Promise(r => setTimeout(r, 2500))]); } catch {}
    forget(); location.href = ROOT + 'app/'; if (PAGE === 'me') location.reload();
  }
  addEventListener('storage', e => { if (e.key === TK && !leaving && (e.newValue || '') !== (e.oldValue || '')) location.reload(); });

  /* ---------- дані меню ---------- */
  const BASE = [
    { id: 'urok1', title: 'Урок 1 · Привіт, Python!', kind: 'lesson', url: 'urok-01.html', open: true },
    { id: 'pr17', title: 'Урок 2 · Практична №17', kind: 'practice', url: 'praktychna-17.html', open: true }];
  let lessons = json(LS); if (!Array.isArray(lessons) || !lessons.length || !lessons[0].url) lessons = BASE;
  let me = json(ME); if (!get(TK)) me = null;
  const admin = () => !!get('in4.admin');
  const CH = '<svg class="ch" viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1l5 5 5-5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  /* іконки: щоб пункти запам'ятовувались швидше; у кожного свій колір */
  const IC = {
    '*': '<path d="M12 6.5C10 4.8 7 4.2 3 4.5v14c4-.3 7 .3 9 2 2-1.700 5-2.300 9-2v-14c-4-.3-7 .3-9 2z"/><path d="M12 6.500v14"/>',
    code: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.500 4.500l-3 15"/>',
    lb: '<path d="M7 4h10v6a5 5 0 0 1-10 0z"/><path d="M7 5.500H3.500c0 3.500 1.300 5 3.700 5.300M17 5.500h3.500c0 3.500-1.300 5-3.700 5.300M12 15v4M8 20h8"/>',
    shop: '<path d="M4.500 8.500h15l-1 11.500h-13z"/><path d="M8.500 11V7.500a3.500 3.500 0 0 1 7 0V11"/>',
    news: '<path d="M4 10v4.500h3.500L16 19V5.500L7.500 10zM19.500 9.500c1.300 1.500 1.300 4 0 5.500M8 14.500l1.300 5h2.700"/>',
    home: '<path d="M3.500 11.500L12 4l8.500 7.500M6 10v10h12V10M10 20v-5.500h4V20"/>',
    about: '<path d="M12 3l2.500 6.500L21 12l-6.500 2.500L12 21l-2.500-6.500L3 12l6.500-2.500z"/>',
    me: '<circle cx="12" cy="8" r="4.300"/><path d="M4 20.500c.8-4 3.800-6 8-6s7.200 2 8 6"/>',
    bot: '<rect x="4" y="8" width="16" height="12" rx="3.500"/><path d="M12 8V4M9 13v2M15 13v2M1.800 13v3M22.200 13v3"/>',
    ideas: '<path d="M9 17.500c0-2-3-3.300-3-7.500a6 6 0 0 1 12 0c0 4.200-3 5.500-3 7.500zM9.500 21h5"/>',
    out: '<path d="M10 4H5v16h5M14.500 8l4 4-4 4M18 12H9.500"/>' };
  const ic = k => `<svg class="sh-ic" viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;
  const TOP = [['*', 'Уроки', '', '#7f9bff'], ['code', 'Редактор', 'code/', '#ff6fb0'], ['lb', 'Рейтинг', 'app/#lb', '#ffc928'], ['shop', 'Магазин', 'app/#shop', '#b98bff'], ['news', 'Новини', 'novyny.html', '#ff7a5c']];
  const ALL = [['home', 'Головна', ''], ...TOP, ['about', 'Про in4', 'oznaiomlennia.html']];
  let page = PAGE;
  const cur = id => id === page ? ' aria-current="page"' : '';
  const isLesson = () => lessons.some(l => l.id === page);
  const safe = u => /^[\w./#-]+$/.test(u || '') ? u : '';
  const kind = l => /^(practice|lab|boss)$/.test(l.kind) ? l.kind : 'lesson';   // колір рамки в меню
  const item = l => {
    const [t, ...s] = l.title.split(' · '), sub = s.join(' · '), can = l.open || admin();
    const inner = `<b>${l.open ? '' : '🔒 '}${esc(t)}</b><small>${esc(sub || (l.open ? '' : 'незабаром'))}</small>`;
    return can && safe(l.url) ? `<a class="sh-ls k-${kind(l)}${l.open ? '' : ' off'}" href="${ROOT + safe(l.url)}"${cur(l.id)}>${inner}</a>` : `<span class="sh-ls k-${kind(l)} off" title="Вчитель відкриє пізніше">${inner}</span>`;
  };

  /* ---------- обличчя робота: знімок з кабінету або проста іконка ---------- */
  const HOOD = { blue: '#3a5ff0', orange: '#ff7a1a', lime: '#b9e83a', white: '#eef0f4', black: '#1c1e23', red: '#ff4632', pink: '#f2559b', teal: '#18b8b0', yellow: '#ffc928', sky: '#6ec6ff', violet: '#9b7bf0', mint: '#7fe3b8' };
  const avKey = a => { a = a || {}; return [a.hoodie, a.accent, a.emotion, a.costume].join('|'); };
  function face() {
    const f = json('in4.face');
    if (me && f && f.id === me.id && f.key === avKey(me.avatar) && /^data:image\/(png|webp|jpeg);base64,[\w+/=]+$/.test(f.src)) return `<img alt="" src="${f.src}">`;
    const c = HOOD[(me && me.avatar || {}).hoodie] || HOOD.blue;
    return `<svg viewBox="0 0 38 38" aria-hidden="true"><rect x="5" y="7" width="28" height="25" rx="5" fill="${c}"/><rect x="9" y="12" width="20" height="14" rx="2.5" fill="#0b0f16"/><path d="M14 16v5M24 16v5" stroke="#4fd6ff" stroke-width="3"/></svg>`;
  }
  const xp = () => { const a = me.level_from || 0, b = me.level_to || a + 1; return `<div class="sh-xp"><div><i style="width:${Math.max(0, Math.min(100, 100 * (me.xp - a) / (b - a)))}%"></i></div>${fmt(me.xp - a)} з ${fmt(b - a)} XP до ${me.level + 1} рівня</div>`; };
  const coin = `<img src="${ROOT}app/assets/baitsy.svg" alt="Байтси">`;

  /* ---------- шапка ---------- */
  const bar = document.createElement('div'); bar.className = 'sh-bar'; bar.setAttribute('role', 'banner');
  function draw() {
    const opened = bar.classList.contains('open'), exp = [...bar.querySelectorAll('.sh-mob [aria-expanded=true]')].map(b => b.dataset.k);
    const nav = TOP.map(([id, t, u, c]) => id === '*'
      ? `<div class="sh-it" data-h><button class="sh-l" style="--ic:${c}" type="button" aria-expanded="false" ${isLesson() ? 'aria-current="page"' : ''}>${ic(id)}${t}</button><div class="sh-drop sh-mega"><div class="sh-ol">${lessons.map(item).join('')}</div></div></div>`
      : `<a class="sh-l" style="--ic:${c}" href="${ROOT + u}"${cur(id)}>${ic(id)}${t}</a>`).join('');
    const pl = [['me', 'Профіль', 'app/#me'], ['bot', 'Мій робот', 'app/#bot'], ['ideas', 'Запропонувати ідею', 'app/#ideas']];
    const right = me
      ? `<div class="sh-it"><button class="sh-me" type="button" aria-expanded="false" aria-label="Мій профіль"><span class="sh-av">${face()}</span><span class="sh-n"><b>${esc(me.nickname || 'Без нікнейму')}</b><small>${me.level} рівень</small></span><span class="sh-c" data-cb>${coin}<span data-cn>${fmt(me.coins)}</span></span></button>
          <div class="sh-drop sh-pd">${xp()}${pl.map(([i, t, u]) => `<a class="sh-ls" href="${ROOT + u}">${ic(i)}${t}</a>`).join('')}<button class="sh-ls out" type="button" data-out>${ic('out')}Вийти</button></div></div>
         <span class="sh-chip"><span class="sh-lv">Рів. ${me.level}</span><span class="sh-c" data-cb>${coin}<span data-cn>${fmt(me.coins)}</span></span></span>`
      : `${admin() ? `<a class="sh-login sh-adm" href="${ROOT}app/admin.html">Адмінка</a>` : ''}<a class="sh-login" href="${ROOT}app/?next=${encodeURIComponent(location.pathname + location.hash)}" data-login>${ic('me')}Увійти</a>`;
    const mob = `${me ? `<div class="sh-mcard"><div class="r"><span class="sh-av">${face()}</span><span class="sh-n"><b>${esc(me.nickname || 'Без нікнейму')}</b><small>${me.level} рівень</small></span><span class="sh-c">${coin}<span data-cn>${fmt(me.coins)}</span></span></div>${xp()}
        <div class="g"><a href="${ROOT}app/#me">${ic('me')}&nbsp;Профіль</a><a href="${ROOT}app/#bot">${ic('bot')}&nbsp;Робот</a><a href="${ROOT}app/#ideas">${ic('ideas')}&nbsp;Ідея</a><button type="button" data-out>${ic('out')}&nbsp;Вийти</button></div></div>` : ''}
      ${ALL.map(([id, t, u]) => id === '*'
        ? `<button class="m" type="button" data-k="all" aria-expanded="${exp.includes('all') || (!opened && isLesson())}"><span class="t">${ic(id)}${t}</span> ${CH}</button><div class="sub">${lessons.map(item).join('')}</div>`
        : `<a class="m" href="${ROOT + u}"${cur(id)}><span class="t">${ic(id)}${t}</span></a>`).join('')}`;
    bar.innerHTML = `<div class="sh-in"><a class="sh-logo" href="${ROOT}" aria-label="in4матика — на головну">in<b>4</b></a><nav class="sh-nav" aria-label="Головне меню">${nav}</nav><div class="sh-r">${right}
      <button class="sh-bg" type="button" aria-label="Меню" aria-expanded="${opened}"><i></i><i></i><i></i></button></div></div><nav class="sh-mob" aria-label="Меню">${mob}</nav>`;
  }
  const closeDrops = x => bar.querySelectorAll('.sh-it.on').forEach(i => { if (i !== x) { i.classList.remove('on'); i.querySelector('button').setAttribute('aria-expanded', 'false'); } });
  const drop = (i, on) => { closeDrops(i); i.classList.toggle('on', on); i.querySelector('button').setAttribute('aria-expanded', on); };
  const menu = on => { bar.classList.toggle('open', on); bar.querySelector('.sh-bg').setAttribute('aria-expanded', on); document.documentElement.classList.toggle('sh-lock', on); };
  bar.addEventListener('click', e => {
    const t = e.target;
    if (t.closest('[data-out]')) { t.closest('[data-out]').disabled = true; return leave(); }
    if (t.closest('.sh-bg')) return menu(!bar.classList.contains('open'));
    const lg = t.closest('[data-login]');
    if (lg && document.getElementById('login') && document.getElementById('meOut')) { e.preventDefault(); return document.getElementById('meOut').click(); }
    const m = t.closest('.sh-mob button.m'); if (m) return m.setAttribute('aria-expanded', m.getAttribute('aria-expanded') !== 'true');
    const b = t.closest('.sh-it>button'); if (b) { const i = b.parentElement; return drop(i, i.hasAttribute('data-h') && e.detail && matchMedia('(hover:hover)').matches ? true : !i.classList.contains('on')); }
    if (t.closest('a')) { menu(false); closeDrops(); }
  });
  let ht;
  bar.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const i = e.target.closest('.sh-it[data-h]'); clearTimeout(ht); if (i) { if (!i.classList.contains('on')) drop(i, true); } });
  bar.addEventListener('pointerout', e => { if (e.pointerType !== 'mouse') return; const i = e.target.closest('.sh-it[data-h]'); if (i && !i.contains(e.relatedTarget)) ht = setTimeout(() => drop(i, false), 180); });
  document.addEventListener('click', e => { if (!bar.contains(e.target)) closeDrops(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') { closeDrops(); if (bar.classList.contains('open')) menu(false); } });

  /* ---------- підвал ---------- */
  const foot = document.createElement('div'); foot.className = 'sh-foot'; foot.setAttribute('role', 'contentinfo');
  /* Light-версія: вибір зберігається на пристрої (in4.light). Сторінки слухають подію in4light, перезавантаження не потрібне */
  const light = () => get('in4.light') === '1';
  const lightCls = () => document.documentElement.classList.toggle('sh-light', light());
  foot.addEventListener('click', e => { if (!e.target.closest('#shLight')) return; put('in4.light', light() ? null : '1'); put('in4.gfx', null); lightCls(); drawFoot(); foot.querySelector('#shLight').focus({ preventScroll: true }); dispatchEvent(new CustomEvent('in4light', { detail: light() })); note(light() ? '⚡ Light-версію увімкнено' : 'Повну графіку увімкнено'); });
  lightCls();
  function drawFoot() {
    const li = (t, u) => `<li><a href="${ROOT + u}">${t}</a></li>`;
    foot.innerHTML = `<div class="sh-fi"><div><a class="sh-logo" href="${ROOT}" aria-label="in4матика — на головну">in<b>4</b></a>
        <p>Розробив Смотріч Олександр, вчитель інформатики Чорноморського Ліцею №2. Створено на основі підручника інформатики для 7 класу авторів Інни Тріщук та Олександра Лазарця.</p>
        <a class="sh-yt" href="https://www.youtube.com/@Smotrich_Computer_Science" target="_blank" rel="noopener"><svg viewBox="0 0 30 22" aria-hidden="true"><rect width="30" height="22" rx="6" fill="#fff"/><path d="M12 6.5v9l8-4.5z" fill="#e3002d"/></svg>YouTube-канал вчителя</a></div>
      <div><h2>Навчання</h2><ul>${lessons.filter(l => l.open && safe(l.url)).map(l => li(esc(l.title), safe(l.url))).join('')}${li('Редактор Python', 'code/')}</ul></div>
      <div><h2>Гра</h2><ul>${li('Мій кабінет', 'app/#me')}${li('Рейтинг', 'app/#lb')}${li('Магазин', 'app/#shop')}${li('Запропонувати ідею', 'app/#ideas')}</ul></div>
      <div><h2>Платформа</h2><ul>${li('Головна', '')}${li('Новини', 'novyny.html')}${li('Про in4матику', 'oznaiomlennia.html')}${li('Для вчителя', 'app/admin.html')}</ul></div></div>
      <div class="sh-lt"><button type="button" id="shLight" role="switch" aria-checked="${light()}"><i aria-hidden="true"></i><b>Light-версія</b></button><span>${light() ? 'Увімкнено: прості фони й менше анімацій. Вимкни, щоб повернути повну 3D-графіку.' : 'Сайт гальмує? Увімкни полегшену графіку на цьому пристрої.'}</span></div>
      <div class="sh-fb"><span>© In4matika 2027. All rights reserved.</span><a href="${ROOT}privacy.html">Політика конфіденційності</a></div>`;
  }
  /* вчитель вручив бейдж: підказка на будь-якій сторінці, скриня чекає в кабінеті. Під час бою й 3D-ігор не заважаємо */
  function giftNote(n, c) {
    if (!n && !c || PAGE === 'me' || /^(boss|lab)/.test(PAGE)) return;
    try { if (sessionStorage.getItem('in4.giftx') === n + '/' + c) return; } catch {}
    const d = document.createElement('div'); d.className = 'sh-note sh-gift'; d.setAttribute('role', 'status');
    d.innerHTML = `<a href="${ROOT}app/#me">🎁 ${c ? `Тобі подарунок: +${+c} Байтсів` : n > 1 ? 'Тобі вручили бейджі: ' + (+n) : 'Тобі вручили бейдж!'} <b>Відкрити</b></a><button type="button" aria-label="Закрити">×</button>`;
    d.querySelector('button').onclick = () => { try { sessionStorage.setItem('in4.giftx', n + '/' + c); } catch {} d.remove(); };
    document.body.append(d);
  }
  function note(t) { const n = document.createElement('div'); n.className = 'sh-note'; n.setAttribute('role', 'status'); n.textContent = t; document.body.append(n); setTimeout(() => n.remove(), 7000); }

  document.documentElement.classList.add('has-sh');
  if (/^(home|about|urok|lab|boss)/.test(PAGE)) document.documentElement.classList.add('sh-over');
  draw(); el.after(bar); drawFoot();
  const ready = () => {
    document.body.append(foot);
    try { if (sessionStorage.getItem('in4.bye')) { bye = true; sessionStorage.removeItem('in4.bye'); } } catch {}
    if (bye) note('Минула година без дій, тому ми вийшли з акаунта. Увійди ще раз — весь прогрес збережено.');
  };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', ready) : ready();

  /* ---------- 4 рівень: один раз на учня (позначка в базі, students.level4_seen_at) ----------
     Вікно чекає, доки учень закриє нагороду, скриню чи гру. Боссфайт показує його сам, після катсцени: level4({ ask: true }) — чи чекає вікно, level4({ onClose }) — показати. */
  let l4 = false, l4id = null, l4t = 0;
  const l4load = () => window.In4Level4 ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = ROOT + 'site/level4.js?v=3'; s.onload = ok; s.onerror = no; document.head.append(s); });
  const busy = () => document.hidden || !!document.querySelector('#win.on,#login.on,.modal.on,.ub,.in4n-ov,.l4,#lg:not([hidden]),#bf:not([hidden])');
  function l4want(id) {
    if (l4id === id) return; l4 = true; l4id = id; l4load().then(() => In4Level4.preload()).catch(() => {}); clearInterval(l4t); let calm = 0;
    l4t = setInterval(() => { if (!l4 || !me || me.id !== id) { l4 = false; if (!me || me.id !== id) l4id = null; return clearInterval(l4t); } calm = busy() ? 0 : calm + 1; if (calm > 2) level4({}); }, 400);
  }
  function level4(o) {
    if (!l4 || !window.In4Level4) return false; if (o.ask) return true; l4 = false; clearInterval(l4t); const t = get(TK);
    In4Level4.show({ robot: o.onClose ? null : ROOT + 'app/#bot', onRobot: PAGE === 'me' ? () => { if (location.hash === '#bot') dispatchEvent(new HashChangeEvent('hashchange')); else location.hash = 'bot'; } : null, ...o, onSeen: () => { if (t) rpc('student_level4_seen', { p_token: t }).catch(() => {}); } });
    return true;
  }

  function set(m) {
    if (!m) { me = null; put(ME, null); return draw(); }
    if (m.level == null) return;
    const up = me && me.id === m.id && me.level < 4 && m.level >= 4;
    me = { id: m.id, nickname: m.nickname, xp: m.xp, coins: m.coins == null && me ? me.coins : m.coins, level: m.level, level_from: m.level_from, level_to: m.level_to, avatar: m.avatar };
    put(ME, JSON.stringify(me)); if (!get(ACT)) put(ACT, Date.now()); draw();
    if (up || m.level4) l4want(m.id);
  }
  const shown = sel => [...bar.querySelectorAll(sel)].find(x => x.offsetParent) || bar.querySelector(sel);
  window.In4Shell = {
    set, logout: leave, avKey, level4,
    page(p) { page = p; draw(); },
    face(src) { if (me) { put('in4.face', JSON.stringify({ id: me.id, key: avKey(me.avatar), src })); draw(); } },
    needFace() { const f = json('in4.face'); return !!me && !(f && f.id === me.id && f.key === avKey(me.avatar)); },
    coinBox: () => shown('[data-cb]'),
    coins(n) { bar.querySelectorAll('[data-cn]').forEach(x => { x.textContent = fmt(n); }); },
    bump() { const b = shown('[data-cb]'); if (b) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); } }
  };
  rpc('lessons_state').then(l => { if (Array.isArray(l) && l.length && l[0].url) { const j = JSON.stringify(l); if (j !== JSON.stringify(lessons)) { lessons = l; put(LS, j); draw(); drawFoot(); } } }).catch(() => {});
  /* чат з учителем: модуль потрібен лише учневі, який увійшов */
  let chatOn = false;
  const chat = () => { if (chatOn || !get(TK)) return; chatOn = true; const s = document.createElement('script'); s.src = ROOT + 'site/chat.js?v=3'; s.async = true; document.head.append(s); };
  chat(); setInterval(chat, 5000);
  const tk = get(TK);
  if (tk) rpc('student_brief', { p_token: tk }).then(m => { if (get(TK) === tk) { set(m); giftNote(m.gifts || 0, m.gift_coins || 0); } }).catch(e => { if (e.hint === 'auth' || e.hint === 'blocked') { if (get(TK) === tk) put(TK, null); set(null); } });
})();
