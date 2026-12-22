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
  // закриту лабораторію на головній бачить лише вчитель
  let adm = false; try { adm = !!localStorage.getItem('in4.admin'); } catch {}
  document.querySelectorAll('.les.lab').forEach(el => el.classList.toggle('vis', adm || !closed.has(el.dataset.lesson)));
  // сторінка уроку
  const id = document.body.dataset.lesson;
  let isAdmin = false; try { isAdmin = !!localStorage.getItem('in4.admin'); } catch {}
  if (id && closed.has(id) && isAdmin) {
    const b = document.createElement('div');
    b.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:9999;background:#16161b;color:#fff;font:800 13px Manrope,system-ui,sans-serif;padding:10px 14px;border-radius:999px;box-shadow:0 6px 20px rgba(0,0,0,.3)';
    b.textContent = '⏸ Урок закритий для учнів — ви бачите його як вчитель';
    document.body.appendChild(b);
  } else if (id && closed.has(id) && !document.body.dataset.soft) {
    const o = document.createElement('div');
    o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true');
    o.style.cssText = 'position:fixed;inset:0;z-index:72;display:grid;place-items:center;padding:20px;background:#3a5ff0;font-family:Manrope,system-ui,sans-serif';
    o.innerHTML = '<div style="background:#fff;border-radius:30px;padding:32px 26px;max-width:440px;text-align:center;box-shadow:0 10px 0 #16161b">' +
      '<div style="font-size:54px">⏸</div><h1 style="font:900 26px/1.1 Unbounded,Arial Black,sans-serif;text-transform:uppercase;margin:8px 0">Урок поки що закритий</h1>' +
      '<p style="font-weight:700;color:#5b6385;margin:0 0 20px">Вчитель відкриє його, коли прийде час. Зазирни пізніше!</p>' +
      '<a href="index.html" style="display:inline-flex;height:48px;align-items:center;padding:0 22px;border-radius:999px;background:#d3f75b;color:#16161b;font-weight:800;text-decoration:none">← На головну</a></div>';
    document.body.appendChild(o); document.documentElement.style.overflow = 'hidden';
  }
})();
