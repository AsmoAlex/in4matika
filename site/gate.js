/* in4 — ворота закритого уроку. Підключається одразу після <body data-lesson="…">, до решти сторінки.
   Поки база не підтвердила, що урок відкритий, вміст сховано. Відомо з минулого разу, що відкритий, — показуємо одразу й перевіряємо у фоні.
   Немає зв'язку й урок не був відкритим — кнопка «Спробувати ще раз». Вчителю (in4.admin) нічого не перекриваємо.
   In4Gate.state: 'wait' | 'open' | 'closed'; його читає practice/track.js */
(() => {
  const id = document.body.dataset.lesson, G = window.In4Gate = { state: 'open' };
  if (!id) return;
  const get = k => { try { return localStorage.getItem(k); } catch { return null; } };
  if (get('in4.admin')) return;
  const root = document.documentElement, css = document.createElement('style');
  css.textContent = 'html.gated{overflow:hidden!important;background:#3a5ff0}html.gated body>*:not(#in4gate):not(.sh):not(.sh-bar):not([data-shell]){visibility:hidden!important}' +
    '#in4gate{position:fixed;inset:0;z-index:72;display:grid;place-items:center;padding:20px;background:#3a5ff0;color:#16161b;font-family:Manrope,system-ui,sans-serif}' +
    '#in4gate>div{background:#fff;border-radius:30px;padding:32px 26px;max-width:440px;text-align:center;box-shadow:0 10px 0 #16161b}' +
    '#in4gate h1{font:900 26px/1.1 Unbounded,Arial Black,sans-serif;text-transform:uppercase;margin:8px 0}#in4gate p{font-weight:700;color:#5b6385;margin:0 0 20px}' +
    '#in4gate a,#in4gate button{display:inline-flex;height:48px;align-items:center;padding:0 22px;margin:4px;border:0;border-radius:999px;background:#d3f75b;color:#16161b;font:800 16px Manrope,system-ui,sans-serif;text-decoration:none;cursor:pointer}' +
    '#in4gate .w{background:none;box-shadow:none;color:#fff;font-weight:800;opacity:0;animation:in4gw .2s .6s forwards}@keyframes in4gw{to{opacity:1}}';
  document.head.appendChild(css);
  let box = null;
  const cover = (html, dlg) => {
    if (!box) { box = document.createElement('div'); box.id = 'in4gate'; document.body.appendChild(box); }
    box.innerHTML = html; root.classList.add('gated');
    if (dlg) { box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); }
  };
  const card = (ic, h, p, b) => `<div><div style="font-size:54px">${ic}</div><h1>${h}</h1><p>${p}</p>${b}</div>`;
  const HOME = '<a href="index.html">← На головну</a>';
  const wait = () => { G.state = 'wait'; cover('<div class="w" role="status">Завантажую урок…</div>'); };
  const open = () => { G.state = 'open'; if (box) { box.remove(); box = null; } root.classList.remove('gated'); dispatchEvent(new Event('resize')); };
  const closed = () => { G.state = 'closed'; cover(card('⏸', 'Урок поки що закритий', 'Вчитель відкриє його, коли прийде час. Зазирни пізніше!', HOME), true); };
  const offline = () => { cover(card('📡', 'Немає зв’язку', 'Не вдалося перевірити, чи відкритий урок. Перевір інтернет і спробуй ще раз.', '<button type="button">Спробувати ще раз</button>' + HOME), true); box.querySelector('button').onclick = () => { wait(); check(); }; };
  async function check() {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 10000);
    try {
      const r = await fetch('https://fdsqpjgaeczjvuyhtczk.supabase.co/rest/v1/rpc/lessons_state', { method: 'POST', signal: c.signal,
        headers: { apikey: 'sb_publishable_eh4-relklduaxmz7EkGOSg_9MH_6-2p', 'Content-Type': 'application/json' }, body: '{}' });
      if (!r.ok) throw 0;
      const l = (await r.json()).find(x => x.id === id);
      l && l.open ? open() : closed();
    } catch { if (G.state === 'wait') offline(); } finally { clearTimeout(t); }
  }
  let known = false; try { known = (JSON.parse(get('in4.lessons')) || []).some(l => l.id === id && l.open); } catch {}
  if (!known) wait();
  check();
})();
