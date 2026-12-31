/* in4 — чат з Магістром Бамбалейо (вчителем). Підключає site/shell.js, коли учень увійшов.
   Починає лише вчитель: доки відкритого чату немає, учень нічого не бачить. Закрив учитель — чат зникає. */
(() => {
  const ROOT = document.currentScript.src.replace(/site\/chat\.js.*$/, ''), API = 'https://fdsqpjgaeczjvuyhtczk.supabase.co/rest/v1/rpc/', KEY = 'sb_publishable_eh4-relklduaxmz7EkGOSg_9MH_6-2p';
  const NAME = 'Магістр Бамбалейо', IDLE = 10000, LIVE = 3500, MAX = 500;
  const tok = () => { try { return localStorage.getItem('in4.student'); } catch { return null; } };
  async function rpc(fn, args) {
    let r; try { r = await fetch(API + fn, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(args) }); }
    catch { throw new Error('Немає зв’язку. Перевір інтернет і надішли ще раз.'); }
    const t = await r.text(); let d = null; try { d = t ? JSON.parse(t) : null; } catch {}
    if (!r.ok) throw Object.assign(new Error((d && d.message) || 'Не вдалося надіслати. Спробуй ще раз.'), { hint: d && d.hint });
    return d;
  }
  const css = document.createElement('style');
  css.textContent = `
.ct{position:fixed;right:max(14px,env(safe-area-inset-right));bottom:max(16px,env(safe-area-inset-bottom));z-index:88;font:600 16px/1.4 Manrope,system-ui,sans-serif;color:#16161b;text-align:left}
.ct *{box-sizing:border-box}.ct button{font:inherit;color:inherit;border:0;margin:0;cursor:pointer}
body:has(.dock) .ct,.has-dock .ct{bottom:84px}body:has(.hp) .ct{bottom:78px}body:has(.dock):has(.hp) .ct{bottom:146px}.slides .ct{bottom:126px!important}.slides body:has(.hp) .ct{bottom:188px!important}
.ct.ct-game{z-index:10040}
.ct-b{display:flex;align-items:center;gap:12px;background:#16161b!important;color:#fff!important;border-radius:999px;padding:6px 20px 6px 6px;box-shadow:0 10px 30px rgba(14,16,40,.4);animation:ctin .45s cubic-bezier(.2,1.3,.4,1);max-width:min(350px,calc(100vw - 28px));text-align:left}
.ct-b img{width:60px;height:60px;border-radius:50%;flex:none;display:block}.ct-b b{display:block;font-weight:800;font-size:15px;line-height:1.25}.ct-b span span{font-size:14px;font-weight:600;color:#d5d9ea}
.ct-b{position:relative}.ct-b.ct-sm{padding:5px}.ct-b.ct-sm>span{display:none}
.ct-l p.ct-c{max-width:100%;width:94%}.ct-l .ct-a{display:block;font-size:13px;font-weight:800;color:#2b50ec;margin-bottom:5px;text-decoration:none;line-height:1.3}.ct-l a.ct-a{text-decoration:underline;text-underline-offset:2px}
.ct-l code{display:block;margin-top:9px;background:#16161b;color:#fff;border-radius:12px;padding:11px 13px;font:500 14px/1.55 "JetBrains Mono",Menlo,Consolas,monospace;white-space:pre;overflow-x:auto;overflow-wrap:normal;tab-size:4;user-select:none;-webkit-user-select:none}
.ct-n::before{content:"";position:absolute;inset:0;border-radius:999px;box-shadow:0 0 0 0 rgba(255,91,58,.75);animation:ctring 1.9s ease-out infinite;pointer-events:none}@keyframes ctring{70%,100%{box-shadow:0 0 0 16px rgba(255,91,58,0)}}
.ct>em{pointer-events:none;font-style:normal;z-index:1;position:absolute;right:-3px;top:-3px;min-width:24px;height:24px;border-radius:99px;background:#d92d20;color:#fff;box-shadow:0 0 0 3px #fff;font:800 14px/24px Manrope,sans-serif;text-align:center;padding:0 6px}
.ct .ct-w,.ct .ct-h,.ct .ct-l,.ct .ct-f{margin:0;border:0;max-width:none}.ct .ct-w{padding:0;gap:0}
.ct-w{width:min(370px,calc(100vw - 28px));height:min(500px,calc(100dvh - 190px));min-height:250px;display:flex;flex-direction:column;background:#fff;border-radius:24px;overflow:hidden;box-shadow:0 18px 60px rgba(14,16,40,.45);animation:ctin .3s ease-out}
.ct-h{display:flex;align-items:center;gap:11px;background:#16161b;color:#fff;padding:10px 8px 10px 12px;flex:none}.ct-h img{width:46px;height:46px;border-radius:50%}.ct-h>div{flex:1;min-width:0}.ct-h b{display:block;font-weight:800;line-height:1.2}.ct-h small{font-size:13px;color:#c9cee2}
.ct-h button{width:44px;height:44px;background:none;color:#fff;border-radius:50%;display:grid;place-items:center}.ct-h svg{width:22px;height:22px}
.ct-l{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:14px;display:flex;flex-direction:column;gap:8px;background:#eef1ff}
.ct-l p{margin:0;max-width:84%;padding:10px 14px;border-radius:18px;background:#fff;color:#16161b;white-space:pre-wrap;overflow-wrap:anywhere;align-self:flex-start;border-bottom-left-radius:5px;font-size:16px}
.ct-l p.ct-me{align-self:flex-end;background:#3a5ff0;color:#fff;border-radius:18px;border-bottom-right-radius:5px}.ct-l p:first-child{margin-top:auto}
.ct-l p small{display:block;font-size:12px;margin-top:3px;color:#5b6385}.ct-l p.ct-me small{color:#e3e9ff}
.ct-f{display:flex;gap:8px;padding:10px;flex:none;background:#fff;align-items:flex-end}.ct-f textarea{flex:1;min-width:0;height:48px;max-height:110px;resize:none;border:2px solid #c9cfe6;border-radius:18px;padding:10px 14px;font:600 16px/1.4 Manrope,system-ui,sans-serif;color:#16161b;background:#fff;user-select:text;-webkit-user-select:text}
.ct-f textarea:focus{outline:0;border-color:#3a5ff0}.ct-f button{width:48px;height:48px;border-radius:50%;background:#d3f75b;flex:none;display:grid;place-items:center}.ct-f button:disabled{opacity:.5}.ct-f svg{width:22px;height:22px}
.ct-e{margin:0;padding:8px 14px 0;color:#c4231c;font-weight:700;font-size:14px;background:#fff}.ct-e:empty{display:none}
.ct :focus-visible{outline:3px solid #3a5ff0;outline-offset:2px}.ct-h :focus-visible{outline-color:#d3f75b}
@keyframes ctin{from{transform:translateY(40px);opacity:0}}
@media(max-width:600px){.ct.ct-open{left:8px;right:8px;bottom:8px!important}.ct.ct-open .ct-w{width:100%;height:min(520px,calc(var(--ctv,100dvh) - 84px));min-height:200px}.ct.ct-open.ct-kb{bottom:var(--ctb,8px)!important}
 .ct.ct-game:not(.open){bottom:auto!important;top:calc(max(12px,env(safe-area-inset-top)) + 116px)}}
@media(prefers-reduced-motion:reduce){.ct *{animation:none!important}}@media print{.ct{display:none}}`;

  let el = null, chat = null, last = 0, unread = 0, isOpen = false, quiet = false, msgs = [], draft = '', busy = false, tm = 0, run = 0, title = '';
  const SVG = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const face = `<img alt="" src="${ROOT}site/bambaleyo.webp?v=1">`;
  const game = () => { const l = document.getElementById('lg'); return (!!l && !l.hidden) || /boss-/.test(location.pathname); };
  const time = t => { const d = new Date(t), o = { hour: '2-digit', minute: '2-digit' }; return d.toDateString() === new Date().toDateString() ? d.toLocaleTimeString('uk-UA', o) : d.toLocaleString('uk-UA', { day: 'numeric', month: 'long', ...o }); };

  function mark() {
    if (unread && !isOpen) { if (!title) title = document.title; document.title = '💬 ' + NAME + ' надіслав повідомлення'; }
    else if (title) { document.title = title; title = ''; }
  }
  function gone() { chat = null; last = 0; unread = 0; msgs = []; draft = ''; isOpen = quiet = false; if (el) el.remove(); el = null; mark(); }
  function host() { if (!el) { if (!css.isConnected) document.head.append(css); el = document.createElement('div'); document.body.append(el); } el.className = 'ct' + (isOpen ? ' ct-open' : '') + (game() ? ' ct-game' : ''); }
  function icon() {
    host(); const small = !unread || quiet || game(), n = unread;
    el.innerHTML = `<button type="button" class="ct-b ${small ? 'ct-sm' : ''} ${n ? 'ct-n' : ''}" aria-label="${n ? NAME + ' надіслав повідомлення. Відкрити чат' : 'Чат: ' + NAME}">${face}<span role="status"><b>${NAME}</b><span>надіслав повідомлення</span></span></button>${n ? `<em aria-hidden="true">${n > 9 ? '9+' : n}</em>` : ''}`;
    el.firstChild.onclick = () => { isOpen = true; win(); tick(); };
    mark();
  }
  function bubble(m) {
    const p = document.createElement('p'), s = document.createElement('small'); if (m.me) p.className = 'ct-me';
    if (m.about) { // відповідь на проблему: назва завдання веде на його сторінку
      const ok = /^[A-Za-z0-9_][A-Za-z0-9_./#-]*$/.test(m.page || ''), a = document.createElement(ok ? 'a' : 'span'); a.className = 'ct-a'; a.textContent = 'Про завдання: ' + m.about; if (ok) a.href = ROOT + m.page; p.append(a); }
    p.append(m.body);
    if (m.code) { p.className += ' ct-c'; const c = document.createElement('code'); c.textContent = m.code; c.tabIndex = 0; c.setAttribute('aria-label', 'Підказка з кодом'); p.append(c); }
    s.textContent = time(m.at); p.append(s); return p;
  }
  function win() {
    host();
    el.innerHTML = `<div class="ct-w" role="dialog" aria-label="Чат: ${NAME}"><div class="ct-h">${face}<div><b>${NAME}</b><small>твій учитель інформатики</small></div><button type="button" aria-label="Згорнути чат">${SVG('M6 9l6 6 6-6')}</button></div>
      <div class="ct-l" role="log" aria-live="polite"></div><p class="ct-e" role="alert"></p><form class="ct-f"><textarea rows="1" maxlength="${MAX}" aria-label="Твоя відповідь" placeholder="Напиши відповідь"></textarea><button aria-label="Надіслати">${SVG('M4 12h15M13 6l6 6-6 6')}</button></form></div>`;
    const L = el.querySelector('.ct-l'), f = el.querySelector('form'), t = f.querySelector('textarea');
    L.append(...msgs.map(bubble)); L.scrollTop = 1e6; t.value = draft;
    el.querySelector('.ct-h button').onclick = () => { isOpen = false; quiet = false; icon(); };
    const size = () => { t.style.height = '48px'; t.style.height = Math.min(110, t.scrollHeight + 4) + 'px'; };
    t.oninput = () => { draft = t.value; size(); }; size();
    t.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); f.requestSubmit(); } else if (e.key === 'Escape') el.querySelector('.ct-h button').click(); };
    f.onsubmit = async e => {
      e.preventDefault(); const v = t.value.trim(), er = el.querySelector('.ct-e'), b = f.querySelector('button'); if (!v || busy) return;
      busy = true; b.disabled = true; er.textContent = '';
      try { await rpc('student_chat_send', { p_token: tok(), p_chat: chat, p_body: v }); draft = ''; if (t.isConnected) { t.value = ''; size(); } await tick(); }
      catch (x) { if (x.hint === 'closed') await tick(); else if (er.isConnected) er.textContent = x.message; }
      finally { busy = false; b.disabled = false; if (t.isConnected) t.focus(); }
    };
    if (matchMedia('(hover:hover)').matches) t.focus({ preventScroll: true });
    mark();
  }
  /* гра чи слайди на сторінці слухають клавіші й дотики: у вікні чату вони мають лишатися в чаті */
  ['keydown', 'keyup', 'keypress', 'pointerdown', 'touchstart', 'touchmove', 'wheel', 'paste', 'click'].forEach(n => document.addEventListener(n, e => { if (el && el.contains(e.target)) e.stopPropagation(); }, { passive: true }));
  /* телефон: клавіатура не має закривати поле */
  if (window.visualViewport) { const fit = () => { if (!el || !isOpen) return; const v = visualViewport, k = innerHeight - v.height - v.offsetTop; el.classList.toggle('ct-kb', k > 80); el.style.setProperty('--ctv', v.height + 'px'); el.style.setProperty('--ctb', k + 8 + 'px'); }; visualViewport.addEventListener('resize', fit); visualViewport.addEventListener('scroll', fit); }

  async function tick() {
    clearTimeout(tm); const id = ++run, t = tok();
    if (!t) { if (chat) gone(); tm = setTimeout(tick, IDLE); return; }
    if (document.visibilityState === 'visible') {
      try {
        const seen = isOpen, j = await rpc('student_chat', { p_token: t, p_chat: chat, p_after: last, p_seen: seen });
        if (id !== run) return;
        if (!j) { if (chat) gone(); }
        else {
          if (j.chat !== chat) { if (chat) gone(); chat = j.chat; }
          const add = j.messages.filter(m => m.id > last), fresh = add.some(m => !m.me), was = unread;
          add.forEach(m => { msgs.push(m); last = m.id; }); unread = isOpen ? 0 : j.unread;
          if (isOpen) {
            const L = el && el.querySelector('.ct-l');
            if (add.length && L) { const low = L.scrollHeight - L.scrollTop - L.clientHeight < 90; L.append(...add.map(bubble)); if (low || add.some(m => m.me)) L.scrollTop = 1e6; }
            if (fresh) { clearTimeout(tm); tm = setTimeout(tick, 300); return; }   // одразу позначаємо прочитаним
          } else { if (!el || was !== unread || fresh || el.classList.contains('ct-game') !== game()) icon(); }
        }
      } catch {}
      if (id !== run) return;
    }
    tm = setTimeout(tick, chat ? LIVE : IDLE);
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') tick(); });
  if (document.body) tick(); else addEventListener('DOMContentLoaded', tick);
})();
