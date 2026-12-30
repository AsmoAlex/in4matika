/* in4 — картки улюбленців. Підключати після three r128, gltf.js і pets.js.
   In4PetCards.DEF — тексти за замовчуванням; правки вчителя зберігаються в базі (admin_save_pet) і лягають зверху.
   .load() → моделі; .thumb(id, size) → картинка; .html(card) → картка; .mount(canvas, id, card) → {set(card), destroy()} */
(function () {
  const T = window.THREE, CODE = window.In4Pets, BASE = (document.currentScript.src || '').replace(/[^/]*$/, ''), PI = Math.PI;
  const RAR = { common: 'Звичайний', rare: 'Рідкісний', epic: 'Епічний', legend: 'Легендарний' };
  const COLORS = ['#3a5ff0', '#9b7bf0', '#f2559b', '#ff5b3a', '#f2b51c', '#b9e33a', '#19b5a5', '#16161b'];
  const FILE = { burmalda: 'burmalda.glb', kotost: 'kotost.glb', cheremsha: 'cheremsha.glb' }, IDS = ['colgate', 'burmalda', 'kotost', 'cheremsha', 'b', 'smile'];
  const DEF = {
    colgate: { name: 'Колгейт пес', rarity: 'rare', bg: '#3a5ff0', text: 'Усміхається ширше за власну голову й чистить зуби тричі на день.', phrases: ['Дзинь!', 'А ти чистив зуби?', 'Усміхнись, це лише помилка'] },
    burmalda: { name: 'Бурмалда', rarity: 'epic', bg: '#9b7bf0', text: 'Велетенська пухнаста куля з дуже самовдоволеним обличчям.', phrases: ['Я все бачу', 'Хе-хе', 'Подумай ще раз'] },
    kotost: { name: 'Котость', rarity: 'rare', bg: '#ff5b3a', text: 'Кругла кішка, яка постійно чогось злякалася.', phrases: ['О_О', 'Що це було?!', 'Перевір лапки. Тобто дужки'] },
    cheremsha: { name: 'Черемша', rarity: 'legend', bg: '#19b5a5', text: 'Напівкролик, напівлев. Суворий погляд, добре серце.', phrases: ['Зосередься.', 'Код сам себе не напише', 'Я чекаю'] },
    b: { name: 'Бь', rarity: 'epic', bg: '#f2559b', text: 'Ніхто не знає, що це. Воно теж не знає.', phrases: ['бь', 'бь?', 'бь!!!'] },
    smile: { name: 'Смайл', rarity: 'common', bg: '#3a5ff0', text: 'Просто смайлик. Завжди в доброму гуморі й махає рукою.', phrases: ['Привіт!', 'Усе вийде', 'Ти молодець'] }
  };
  const full = (id, c) => Object.assign({ size: 1, turn: -25, on: true }, DEF[id], c || {});
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const glb = {}; let ready = null;
  const load = () => ready || (ready = Promise.all(Object.entries(FILE).map(([id, f]) => new Promise((ok, no) => new T.GLTFLoader().load(BASE + f, g => {
    g.scene.traverse(o => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; [].concat(o.material).forEach(m => { if (m.map) { m.map.encoding = T.LinearEncoding; m.needsUpdate = true; } }); });
    glb[id] = g; ok(); }, undefined, no)))).catch(e => { ready = null; throw e; }));
  function build(id) {
    if (!FILE[id]) return CODE.build(id);
    const g = glb[id], root = new T.Group(), inner = g.scene.clone(true); inner.scale.setScalar(9); root.add(inner);
    const mx = new T.AnimationMixer(inner); g.animations.forEach(a => mx.clipAction(a).play()); let last = null;
    return { root, tick(t) { const d = last == null ? 0 : Math.min(.1, Math.max(0, t - last)); last = t; mx.update(d); inner.rotation.y = Math.sin(t * .6) * .06; } };
  }
  function scene(cv, keep) {
    const r = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: !!keep }), sc = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, 1, 200);
    r.setPixelRatio(keep ? 1 : Math.min(2, devicePixelRatio || 1)); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.setClearColor(0, 0);
    sc.add(new T.HemisphereLight(0xffffff, 0x8892b0, .85)); const sun = new T.DirectionalLight(0xffffff, .75); sun.position.set(10, 26, 20); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0008; sun.shadow.normalBias = .06;
    Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 80 }); sc.add(sun); const f = new T.DirectionalLight(0xb9c6ff, .35); f.position.set(-20, 10, 10); sc.add(f);
    const gr = new T.Mesh(new T.CircleGeometry(16, 48), new T.ShadowMaterial({ opacity: .28 })); gr.rotation.x = -PI / 2; gr.receiveShadow = true; sc.add(gr);
    const spin = new T.Group(); sc.add(spin); let pet = null, H = 9, cy = 5;
    return { r, spin, put(id) { if (pet) spin.remove(pet.root); pet = build(id); pet.tick(.4); spin.rotation.y = 0; spin.add(pet.root); const b = new T.Box3().setFromObject(pet.root), s = b.getSize(new T.Vector3()); H = Math.max(s.y, Math.hypot(s.x, s.z) * .74); cy = b.min.y + s.y / 2; },
      draw(w, h, t, size) { r.setSize(w, h, false); cam.aspect = w / h; const D = H * 1.32 / 2 / Math.tan(12 * PI / 180) / Math.min(1, w / h) / size; cam.position.set(0, cy + D * .2, D); cam.lookAt(0, cy, 0); cam.updateProjectionMatrix(); pet.tick(t); r.render(sc, cam); } };
  }
  let shot = null; const thumbs = {};
  function thumb(id, size = 200) { if (thumbs[id]) return thumbs[id]; shot = shot || scene(document.createElement('canvas'), true); shot.put(id); shot.spin.rotation.y = -25 * PI / 180; shot.draw(size, size, 1.1, 1); return thumbs[id] = shot.r.domElement.toDataURL(); }
  function mount(cv, id, card) {
    const s = scene(cv); s.put(id); let c = card, drag = null, a = c.turn * PI / 180, to = a, live = true;
    cv.style.touchAction = 'pan-y'; cv.onpointerdown = e => { drag = [e.clientX, to]; cv.setPointerCapture(e.pointerId); }; cv.onpointermove = e => { if (drag) to = drag[1] + (e.clientX - drag[0]) * .012; }; cv.onpointerup = cv.onpointercancel = () => { drag = null; };
    const destroy = () => { if (!live) return; live = false; s.r.dispose(); s.r.forceContextLoss(); };
    const loop = n => { if (!live) return; if (!cv.isConnected) return destroy(); requestAnimationFrame(loop); if (document.hidden) return; a += (to - a) * .14; s.spin.rotation.y = a; s.draw(cv.clientWidth || 300, cv.clientHeight || 300, n / 1000, c.size); };
    requestAnimationFrame(loop);
    return { set(n) { if (n.turn !== c.turn) to = n.turn * PI / 180; c = n; }, turn: () => { let d = Math.round(to * 180 / PI) % 360; return d > 180 ? d - 360 : d < -180 ? d + 360 : d; }, destroy };
  }
  const lum = c => { const n = parseInt(c.slice(1), 16); return (.299 * (n >> 16) + .587 * (n >> 8 & 255) + .114 * (n & 255)) / 255; };
  const CSS = `.petc{position:relative;overflow:hidden;border-radius:26px;padding:16px;color:#fff;display:flex;flex-direction:column;background:var(--pb)}.petc.dk{color:#16161b}.petc::before{content:"";position:absolute;inset:0;background:radial-gradient(circle at 50% 36%,rgba(255,255,255,.38),transparent 58%);pointer-events:none}.petc>*{position:relative}.petc canvas{width:100%;height:270px;display:block;cursor:grab}.petc .pr{position:absolute;left:16px;top:16px;z-index:2;background:#16161b;color:#fff;border-radius:999px;padding:5px 12px;font:800 13px/1.2 Manrope,sans-serif}.petc .ph{position:absolute;right:14px;top:14px;z-index:2;max-width:52%;background:#fff;color:#16161b;border-radius:16px 16px 4px 16px;padding:8px 13px;font:800 14px/1.25 Manrope,sans-serif;overflow-wrap:anywhere}.petc .ph:empty{display:none}.petc h4{margin:0;font:900 24px/1.1 Unbounded,sans-serif;overflow-wrap:anywhere}.petc p{margin:8px 0 0;font:700 15px/1.4 Manrope,sans-serif;overflow-wrap:anywhere}`;
  function css() { if (document.getElementById('petCss')) return; const s = document.createElement('style'); s.id = 'petCss'; s.textContent = CSS; document.head.append(s); }
  const html = c => { css(); return `<div class="petc ${lum(c.bg) > .6 ? 'dk' : ''}" style="--pb:${esc(c.bg)}"><span class="pr">${RAR[c.rarity] || ''}</span><span class="ph">${esc((c.phrases || [])[0])}</span><canvas aria-label="${esc(c.name)} у 3D"></canvas><h4>${esc(c.name)}</h4><p>${esc(c.text)}</p></div>`; };
  /* оновити тексти й колір картки, не чіпаючи 3D */
  const paint = (el, c, ph) => { el.classList.toggle('dk', lum(c.bg) > .6); el.style.setProperty('--pb', c.bg); el.querySelector('.pr').textContent = RAR[c.rarity] || ''; el.querySelector('.ph').textContent = ph ?? (c.phrases || [])[0] ?? ''; el.querySelector('h4').textContent = c.name; el.querySelector('p').textContent = c.text; };
  window.In4PetCards = { IDS, DEF, RAR, COLORS, full, load, build, thumb, mount, html, paint };
})();
