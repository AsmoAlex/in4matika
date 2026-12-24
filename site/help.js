/* in4 — «Повідомити вчителю про проблему».
   Будь-який інтерактив повідомляє про невдачі, а модуль сам вирішує, коли показати кнопку й що записати в журнал:
     In4Help.fail(id, { title, why, code, page, w })  — не вийшло (w — вага, типово 1)
     In4Help.step(id)                                — частину зроблено правильно (лічильник −1)
     In4Help.ok(id)                                  — усе вийшло (лічильник 0, кнопка зникає)
   Після LIMIT невдач з'являється кнопка, а в журнал вчителя йде запис. Працює лише для учня, який увійшов.
   Тут же облік для аналітики вчителя: чи учень почав гру, скільки разів не вийшло й скільки часу він грав. */
(() => {
  const API = 'https://fdsqpjgaeczjvuyhtczk.supabase.co/rest/v1/rpc/', KEY = 'sb_publishable_eh4-relklduaxmz7EkGOSg_9MH_6-2p';
  const LIMIT = 5, SK = 'in4.help', ROOT = new URL(document.currentScript.src.replace(/site\/help\.js.*$/, '')).pathname;
  const tok = () => { try { return localStorage.getItem('in4.student'); } catch { return null; } };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  async function rpc(fn, args) {
    let r; try { r = await fetch(API + fn, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(args) }); }
    catch { throw new Error('Немає зв’язку. Перевір інтернет і натисни ще раз.'); }
    if (r.ok) return; let d = null; try { d = await r.json(); } catch {}
    throw Object.assign(new Error((d && d.message) || 'Не вдалося надіслати. Спробуй ще раз.'), { hint: d && d.hint });
  }
  /* стан живе до закриття вкладки й скидається, коли на цьому ПК входить інший учень */
  let S = { k: '', m: {} }; try { S = JSON.parse(sessionStorage.getItem(SK)) || S; } catch {}
  const mine = () => { const k = (tok() || '').slice(-10); if (S.k !== k) { S = { k, m: {} }; cur = null; } return S.m; };
  const save = () => { try { sessionStorage.setItem(SK, JSON.stringify(S)); } catch {} };
  let cur = null, btn = null, dlg = null;

  const css = document.createElement('style');
  css.textContent = `
.hp{position:fixed;right:max(14px,env(safe-area-inset-right));bottom:max(16px,env(safe-area-inset-bottom));z-index:69;display:flex;align-items:center;background:#ffc928;color:#16161b;border-radius:99px;box-shadow:0 8px 24px rgba(14,16,40,.32);font:800 15px/1.2 Manrope,system-ui,sans-serif;animation:hpin .4s cubic-bezier(.2,1.3,.4,1)}
.hp button{all:unset;box-sizing:border-box;cursor:pointer;min-height:48px;display:flex;align-items:center}
.hp .go{gap:9px;padding:0 6px 0 16px}.hp .go svg{width:22px;height:22px;flex:none}.hp .x{width:44px;justify-content:center;font-size:20px;opacity:.75}.hp .x:hover{opacity:1}
.hp button:focus-visible,.hpd button:focus-visible{outline:3px solid #3a5ff0;outline-offset:2px;border-radius:99px}
.has-dock .hp,body:has(.dock) .hp{bottom:84px}.slides .hp{bottom:126px!important}
.hp.hp-lg{z-index:10001}
.hp i{font-style:normal}
@media(max-width:760px){.hp{font-size:14px}.hp i{display:none}.hp.hp-lg{bottom:auto;top:calc(max(12px,env(safe-area-inset-top)) + 58px);right:12px}.hp.hp-lg .go span,.hp.hp-lg .x{display:none}.hp.hp-lg .go{width:48px;padding:0;justify-content:center}}
@keyframes hpin{from{transform:translateY(70px);opacity:0}}
.hpd{position:fixed;inset:0;z-index:10050;display:grid;place-items:center;padding:16px;background:rgba(14,16,40,.6);font:600 16px/1.45 Manrope,system-ui,sans-serif;color:#16161b;overflow:auto}
.hpd .c{background:#fff;border-radius:28px;padding:24px 22px;width:min(460px,100%);box-sizing:border-box;box-shadow:0 20px 60px rgba(0,0,0,.35)}
.hpd h2{font:900 21px/1.15 Unbounded,"Arial Black",sans-serif;letter-spacing:-.02em;margin:0 0 8px;text-transform:none}.hpd p{margin:0 0 14px}
.hpd label{display:block;font-weight:800;margin-bottom:6px}
.hpd textarea{width:100%;box-sizing:border-box;min-height:96px;resize:vertical;border:2px solid #c9cfe6;border-radius:16px;padding:12px 14px;font:600 16px/1.4 Manrope,system-ui,sans-serif;color:#16161b;background:#fff;user-select:text;-webkit-user-select:text}
.hpd textarea:focus{outline:0;border-color:#3a5ff0}.hpd small{display:block;color:#5b6385;font-size:14px;margin:8px 0 16px}
.hpd .er{color:#c4231c;font-weight:800}.hpd .er:empty{display:none}
.hpd .b{display:flex;gap:10px;flex-wrap:wrap}.hpd .b button{all:unset;box-sizing:border-box;cursor:pointer;min-height:48px;padding:0 20px;border-radius:99px;font-weight:800;text-align:center;background:#eef0fa}
.hpd .b .s{background:#16161b;color:#fff;flex:1}.hpd .b button[disabled]{opacity:.55;cursor:default}
@media(prefers-reduced-motion:reduce){.hp{animation:none}}
@media print{.hp,.hpd{display:none}}`;
  document.head.append(css);

  const args = (id, o) => ({ p_token: tok(), p_item: id, p_title: o.title || '', p_page: (location.pathname.startsWith(ROOT) ? location.pathname.slice(ROOT.length) : '') + (o.hash || ''),
    p_fails: o.n, p_errors: o.errs, p_code: String(o.code || '').slice(0, 4000), p_device: window.in4dev || '' });
  const log = (id, o) => { if (o.busy) return; o.busy = true; rpc('student_problem', args(id, o)).then(() => { o.logged = o.n; }).catch(() => {}).finally(() => { o.busy = false; save(); }); };
  const lab = () => { const l = document.getElementById('lg'); return !!l && !l.hidden; };

  function show(id) {
    cur = id; if (btn) { btn.classList.toggle('hp-lg', lab()); return; }
    btn = document.createElement('div'); btn.className = 'hp' + (lab() ? ' hp-lg' : ''); btn.setAttribute('role', 'status');
    btn.innerHTML = '<button type="button" class="go" aria-label="Повідомити вчителю про проблему"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v11h-8l-5 4v-4H4z"/><path d="M12 8v3.200M12 13.400v.1"/></svg><span>Повідомити вчителю<i> про проблему</i></span></button><button type="button" class="x" aria-label="Сховати">×</button>';
    btn.querySelector('.go').onclick = open;
    btn.querySelector('.x').onclick = () => { const o = mine()[cur]; if (o) { o.hide = o.n; save(); } hide(); };
    document.body.append(btn);
  }
  function hide() { if (btn) btn.remove(); btn = null; cur = null; }

  function open() {
    const id = cur, o = mine()[id]; if (!o || dlg) return;
    dispatchEvent(new Event('in4help'));             // гра ставить себе паузу
    dlg = document.createElement('div'); dlg.className = 'hpd'; dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true'); dlg.setAttribute('aria-labelledby', 'hpT');
    dlg.innerHTML = `<form class="c"><h2 id="hpT">Щось не виходить?</h2><p>${o.title ? `<b>${esc(o.title)}</b>. ` : ''}Напиши вчителю, він подивиться й допоможе.</p>
      <label for="hpC">Що сталося?</label><textarea id="hpC" maxlength="500" placeholder="Можна й без коментаря"></textarea>
      <small>Разом із повідомленням вчитель побачить ${o.code ? 'твій код і ' : ''}останні помилки.</small><p class="er" role="alert"></p>
      <div class="b"><button type="button" class="n">Не зараз</button><button type="submit" class="s">Надіслати</button></div></form>`;
    document.body.append(dlg);
    const ta = dlg.querySelector('textarea'), er = dlg.querySelector('.er'), sb = dlg.querySelector('.s');
    const close = () => { if (dlg) dlg.remove(); dlg = null; const g = btn && btn.querySelector('.go'); g && g.focus({ preventScroll: true }); };
    ['keydown', 'keyup', 'keypress'].forEach(t => dlg.addEventListener(t, e => {
      e.stopPropagation(); if (t !== 'keydown') return;
      if (e.key === 'Escape') return close();
      if (e.key === 'Tab') { const f = [...dlg.querySelectorAll('textarea,button')].filter(x => !x.disabled), a = document.activeElement; if (e.shiftKey ? a === f[0] : a === f[f.length - 1]) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } }
    }));
    let dn = null; dlg.addEventListener('pointerdown', e => { dn = e.target; }); dlg.addEventListener('click', e => { if (e.target === dlg && dn === dlg && !ta.value.trim()) close(); });
    dlg.querySelector('.n').onclick = close;
    dlg.querySelector('form').onsubmit = async e => {
      e.preventDefault(); er.textContent = ''; sb.disabled = true; sb.textContent = 'Надсилаю…';
      try {
        await rpc('student_problem', { ...args(id, o), p_comment: ta.value.trim(), p_send: true });
        o.logged = o.n; o.hide = o.n; save(); hide();
        dlg.querySelector('.c').innerHTML = '<h2 id="hpT">Надіслано</h2><p>Вчитель отримав сповіщення й побачить, де саме виникла проблема. А поки можна перейти до іншого завдання.</p><div class="b"><button type="button" class="s">Добре</button></div>';
        const b = dlg.querySelector('.s'); b.onclick = close; b.focus();
      } catch (x) { er.textContent = x.hint === 'auth' ? 'Сесія завершилась. Увійди ще раз і надішли повідомлення знову.' : x.message; sb.disabled = false; sb.textContent = 'Надіслати'; }
    };
    ta.focus({ preventScroll: true });
  }

  /* ---------- облік для аналітики: початки, невдачі, активний час ---------- */
  const P = {}; let play = null, lastAct = 0; const begun = new Set();
  const put = (id, k, n) => { if (id && id !== 'code' && tok()) { const o = P[id] || (P[id] = { p_starts: 0, p_fails: 0, p_secs: 0 }); o[k] += n; } };
  const flush = keep => { const t = tok(); for (const id of Object.keys(P)) { const o = P[id]; delete P[id];
    if (t) fetch(API + 'student_item', { method: 'POST', keepalive: !!keep, headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_token: t, p_item: id, ...o }) }).catch(() => {}); } };
  const LOCAL = document.getElementById('robot') && document.getElementById('game') ? [['#game', 'g1-burger'], ['#robot', 'g1-robot']] : [];
  const gameOf = t => { if (!t || !t.closest) return null; if (t.closest('#lg')) return lab() && /^#[a-z]+$/.test(location.hash) ? 'lab-' + location.hash.slice(1) : null;
    const g = t.closest('.game[data-game]'); if (g) return g.dataset.game; const l = LOCAL.find(([q]) => t.closest(q)); return l ? l[1] : null; };
  const act = e => {
    const id = gameOf(e.target); if (!id) { if (e.type === 'click') play = null; return; }
    if (e.type === 'click' && !e.target.closest('button,input,select,textarea,label,canvas,[draggable],[role=button],.CodeMirror')) return;
    if (e.target.closest('#lgX,#lgS,#lgP,[data-a=menu]')) return;
    play = id; lastAct = Date.now(); const k = (tok() || '').slice(-10) + id; if (tok() && !begun.has(k)) { begun.add(k); put(id, 'p_starts', 1); setTimeout(flush, 1500); }
  };
  ['click', 'keydown', 'input', 'change', 'drop'].forEach(t => addEventListener(t, act, { capture: true, passive: true }));
  addEventListener('pointermove', e => { if (play && gameOf(e.target) === play) lastAct = Date.now(); }, { passive: true });
  setInterval(() => { if (play && /^lab-/.test(play) && !lab()) play = null; if (play && document.visibilityState === 'visible' && Date.now() - lastAct < 60e3) put(play, 'p_secs', 5); }, 5e3);
  setInterval(flush, 30e3); addEventListener('pagehide', () => flush(true)); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(true); });

  window.In4Help = {
    fail(id, o = {}) {
      if (!tok()) return; put(id, 'p_fails', 1); const m = mine(), s = m[id] || (m[id] = { n: 0, errs: [], logged: 0, hide: 0 });
      s.n += o.w || 1; s.title = o.title || s.title; s.hash = o.hash || ''; if (o.code != null) s.code = String(o.code).slice(0, 4000);
      const why = String(o.why || '').replace(/\s+/g, ' ').trim().slice(0, 300); if (why) s.errs = [why, ...s.errs.filter(x => x !== why)].slice(0, 5);
      if (s.n >= LIMIT && (!s.logged || s.n >= s.logged + LIMIT)) log(id, s);
      if (s.n >= (s.hide ? s.hide + LIMIT : LIMIT)) show(id);
      save();
    },
    step(id) { const s = mine()[id]; if (s && s.n > 0 && s.n < LIMIT) { s.n--; save(); } },
    ok(id) { flush(); const m = mine(), s = m[id]; if (!s) return; if (s.logged && tok()) rpc('student_problem_solved', { p_token: tok(), p_item: id }).catch(() => {}); delete m[id]; save(); if (cur === id && !dlg) hide(); }
  };
  /* гру лабораторії відкрито чи закрито — кнопка переїжджає у вільний кут */
  addEventListener('hashchange', () => setTimeout(() => btn && btn.classList.toggle('hp-lg', lab()), 60));
})();
