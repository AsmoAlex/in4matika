/* in4 — облік активного часу для навчальної статистики.
   Рахується лише коли учень увійшов, вкладка на екрані й учень щось робить (клавіатура, мишка, дотик, прокрутка).
   Сторінка сама задає тип: <script src=".../track.js" data-kind="lesson" data-page="urok1"></script> */
(() => {
  const me = document.currentScript, KIND = me.dataset.kind || 'other', PAGE = me.dataset.page || location.pathname;
  const API = 'https://fdsqpjgaeczjvuyhtczk.supabase.co/rest/v1/rpc/student_ping', KEY = 'sb_publishable_eh4-relklduaxmz7EkGOSg_9MH_6-2p';
  const IDLE = KIND === 'lesson' ? 120e3 : 90e3;   // читання слайда без дій — до 2 хв
  const ua = navigator.userAgent, touch = navigator.maxTouchPoints > 1;
  const DEV = window.in4dev = /iPad/.test(ua) || (/Macintosh/.test(ua) && touch) ? 'tablet:iPadOS'
    : /iPhone|iPod/.test(ua) ? 'phone:iOS'
    : /Android/.test(ua) ? (/Mobile/.test(ua) ? 'phone:Android' : 'tablet:Android')
    : /CrOS/.test(ua) ? 'desktop:ChromeOS' : /Windows/.test(ua) ? 'desktop:Windows' : /Mac OS X/.test(ua) ? 'desktop:macOS'
    : /Linux/.test(ua) ? (touch && Math.min(screen.width, screen.height) < 600 ? 'phone:Linux' : 'desktop:Linux') : 'desktop:other';
  const tok = () => { try { return localStorage.getItem('in4.student'); } catch { return null; } };
  let lastAct = Date.now(), lastTick = Date.now(), acc = 0;
  const poke = () => { lastAct = Date.now(); };
  ['pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll', 'input'].forEach(e => addEventListener(e, poke, { passive: true, capture: true }));
  let mm = 0; addEventListener('mousemove', () => { const n = Date.now(); if (n - mm > 5000) { mm = n; poke(); } }, { passive: true });
  function tick() {
    const n = Date.now(), dt = Math.min(n - lastTick, 35e3); lastTick = n;
    if (document.visibilityState === 'visible' && n - lastAct < IDLE) acc += dt;
  }
  let shut = false;   // закритий урок: одна позначка «closed:…» на 1 с, час на заставці не рахується
  function send(keep) {
    tick();
    const g = window.In4Gate && window.In4Gate.state;
    if (g === 'wait') { acc = 0; return; }
    if (g === 'closed') { if (shut) { acc = 0; return; } if (acc >= 1000) { shut = true; acc = 1000; } }
    const t = tok(), s = Math.round(acc / 1000);
    if (!t || s < 1) { if (!t) acc = 0; return; }
    acc = 0;
    try {
      fetch(API, { method: 'POST', keepalive: !!keep, headers: { apikey: KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_token: t, p_kind: g === 'closed' ? 'other' : KIND, p_page: (g === 'closed' ? 'closed:' : '') + PAGE, p_secs: Math.min(s, 35), p_dev: DEV }) }).catch(() => {});
    } catch {}
  }
  setInterval(() => send(false), 30e3);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') send(true); else { lastTick = Date.now(); poke(); } });
  addEventListener('pagehide', () => send(true));
})();
