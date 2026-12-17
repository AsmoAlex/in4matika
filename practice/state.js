/* in4 — чи відкритий урок (вчитель може закрити урок в адмінці) */
(async () => {
  let st;
  try {
    const r = await fetch('https://fdsqpjgaeczjvuyhtczk.supabase.co/rest/v1/rpc/lessons_state', { method: 'POST',
      headers: { apikey: 'sb_publishable_eh4-relklduaxmz7EkGOSg_9MH_6-2p', 'Content-Type': 'application/json' }, body: '{}' });
    if (!r.ok) return; st = await r.json();
  } catch { return; }
  const closed = new Set(st.filter(x => !x.open).map(x => x.id));
  // картки на головній
  document.querySelectorAll('[data-lesson]').forEach(el => {
    if (el.tagName === 'BODY') return;
    el.classList.toggle('closed', closed.has(el.dataset.lesson));
  });
  // сторінка уроку
  const id = document.body.dataset.lesson;
  if (id && closed.has(id) && !document.body.dataset.soft) {
    const o = document.createElement('div');
    o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true');
    o.style.cssText = 'position:fixed;inset:0;z-index:9999;display:grid;place-items:center;padding:20px;background:#3a5ff0;font-family:Manrope,system-ui,sans-serif';
    o.innerHTML = '<div style="background:#fff;border-radius:30px;padding:32px 26px;max-width:440px;text-align:center;box-shadow:0 10px 0 #16161b">' +
      '<div style="font-size:54px">⏸</div><h1 style="font:900 26px/1.1 Unbounded,Arial Black,sans-serif;text-transform:uppercase;margin:8px 0">Урок поки що закритий</h1>' +
      '<p style="font-weight:700;color:#5b6385;margin:0 0 20px">Вчитель відкриє його, коли прийде час. Зазирни пізніше!</p>' +
      '<a href="index.html" style="display:inline-flex;height:48px;align-items:center;padding:0 22px;border-radius:999px;background:#d3f75b;color:#16161b;font-weight:800;text-decoration:none">← На головну</a></div>';
    document.body.appendChild(o); document.documentElement.style.overflow = 'hidden';
  }
})();
