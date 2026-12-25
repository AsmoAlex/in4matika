/* in4 — чи відкритий урок (вчитель може закрити урок в адмінці) */
(async () => {
  let isAdmin = false; try { isAdmin = !!localStorage.getItem('in4.admin'); } catch {}
  // картки на головній: закритий урок не натискається (вчителю — натискається)
  const cards = st => document.querySelectorAll('[data-lesson]').forEach(el => {
    if (el.tagName === 'BODY') return;
    const l = st.find(x => x.id === el.dataset.lesson), off = !!l && !l.open;
    el.classList.toggle('closed', off);
    if (off && !isAdmin) { if (el.hasAttribute('href')) { el.dataset.href = el.getAttribute('href'); el.removeAttribute('href'); } el.setAttribute('aria-disabled', 'true'); }
    else if (el.dataset.href) { el.setAttribute('href', el.dataset.href); delete el.dataset.href; el.removeAttribute('aria-disabled'); }
  });
  try { const c = JSON.parse(localStorage.getItem('in4.lessons')); if (Array.isArray(c)) cards(c); } catch {}   // стан з минулого разу, поки відповідає база
  let st;
  try {
    const r = await fetch('https://fdsqpjgaeczjvuyhtczk.supabase.co/rest/v1/rpc/lessons_state', { method: 'POST',
      headers: { apikey: 'sb_publishable_eh4-relklduaxmz7EkGOSg_9MH_6-2p', 'Content-Type': 'application/json' }, body: '{}' });
    if (!r.ok) return; st = await r.json();
  } catch { return; }
  const closed = new Set(st.filter(x => !x.open).map(x => x.id));
  cards(st);
  // сторінка уроку: учням закритий урок перекриває site/gate.js
  const id = document.body.dataset.lesson;
  if (id && closed.has(id) && isAdmin) {
    const b = document.createElement('div');
    b.style.cssText = 'position:fixed;left:12px;bottom:12px;max-width:calc(100vw - 24px);box-sizing:border-box;z-index:9999;background:#16161b;color:#fff;font:800 13px Manrope,system-ui,sans-serif;padding:10px 14px;border-radius:999px;box-shadow:0 6px 20px rgba(0,0,0,.3)';
    b.textContent = 'Закритий для учнів, видно лише вам';
    document.body.appendChild(b);
  }
})();
