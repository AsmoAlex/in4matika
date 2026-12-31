/* in4 студія — картки рейтингу. Один WebGL-контекст на всі картки.
   Робот і тінь — живі, фон — готовий рендер сцени (bake.py) з картою глибини: він зсувається за глибиною й коштує один прямокутник. */
import { THREE, V, sin, cos, PI, max, min, canvasTex, robot, dispose } from './kit.js';
import { LOOK, cycColor } from './scenes.js';
import { environment, swiper, D, EL, TURN, C } from './common.js';

export const BAKE = { w: 1000, h: 800, size: .5, feet: .8 };
const ACT = { combo: 1.5, upper: 1.2, spin: 1.3, jump: 1.3, wave: 1.9, flex: 1.7 };
/* стійки для спільної картки: у кожного робота своя, костюми з власною анімацією лишаються при своїй */
const mix = (a, b, k) => a + (b - a) * k;
const STANCE = [
  (b, t) => { b.arms[0].rotation.z = -2.05 + sin(t * 5) * .16; b.arms[1].rotation.z = 2.05 - sin(t * 5) * .16; b.arms[0].rotation.x = b.arms[1].rotation.x = 0; b.rig.position.y = Math.abs(sin(t * 3.4)) * .9; },
  (b, t) => { b.arms[1].rotation.x = 0; b.arms[1].rotation.z = 2.05 + sin(t * 6) * .3; b.arms[0].rotation.x = 0; b.arms[0].rotation.z = -.35; b.head.rotation.z = -.1; b.rig.rotation.z = .03; },
  (b, t) => { b.arms[0].rotation.x = b.arms[1].rotation.x = 0; b.arms[0].rotation.z = -1.55 - sin(t * 3) * .12; b.arms[1].rotation.z = 1.55 + sin(t * 3) * .12; b.rig.rotation.z = sin(t * 3) * .05; },
  (b, t) => { b.arms[0].rotation.x = 0; b.arms[0].rotation.z = -2.1 + sin(t * 4) * .12; b.arms[1].rotation.x = -1.5 + sin(t * 2) * .08; b.arms[1].rotation.z = .15; b.rig.rotation.z = -.06; b.head.rotation.z = .08; },
  (b, t) => { b.arms[0].rotation.x = -1.35 + sin(t * 5) * .3; b.arms[1].rotation.x = -1.35 - sin(t * 5) * .3; b.rig.rotation.y = sin(t * 2.5) * .22; }
];
/* частинки: [колір, другий колір, рух угору (+) чи вниз (−), розмір, кількість] */
const AIR = { 'bg-egypt': ['#ffd28a', '#ffb45a', .02, .22, 34], 'bg-winter': ['#ffffff', '#dfeaff', -.09, .42, 70], 'bg-hell': ['#ff9a3a', '#ff5a14', .13, .34, 46], 'bg-space': ['#9ff2ff', '#ff9ad5', .02, .26, 34], 'bg-disco': ['#ff5fb8', '#4fd8ff', -.07, .42, 42], 'bg-lesson': ['#fff0c8', '#ffe1a0', .015, .2, 26] };

export function podium(o = {}) {
  const base = o.base || 'assets/bg/', PHONE = matchMedia('(pointer: coarse)').matches, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' }); r.toneMapping = THREE.NeutralToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.autoClear = false; r.setPixelRatio(1);
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 6, 200), key = new THREE.DirectionalLight(), rim = new THREE.DirectionalLight(), hemi = new THREE.HemisphereLight(); key.castShadow = true; key.shadow.mapSize.setScalar(512); Object.assign(key.shadow.camera, { left: -17, right: 17, top: 20, bottom: -16, near: 1, far: 110 }); key.shadow.camera.updateProjectionMatrix(); key.shadow.bias = -.001; key.shadow.normalBias = .06; key.shadow.radius = 2.5; key.target.position.set(0, 7, 0); sc.add(key, key.target, rim, hemi);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(90, 70), new THREE.ShadowMaterial({ opacity: .34 })); fl.rotation.x = -PI / 2; fl.receiveShadow = true; sc.add(fl);
  const spot = new THREE.Mesh(new THREE.PlaneGeometry(17, 15), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, map: canvasTex(128, 128, g => { const q = g.createRadialGradient(64, 64, 6, 64, 64, 62); q.addColorStop(0, 'rgba(0,0,0,.62)'); q.addColorStop(.45, 'rgba(0,0,0,.3)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }) })); spot.rotation.x = -PI / 2; spot.position.y = .03; sc.add(spot);
  // фон: зсув кожного пікселя за його глибиною
  const bm = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { map: { value: null }, dep: { value: null }, s: { value: new THREE.Vector2() }, f: { value: new THREE.Vector2() }, p: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy*2.,1.,1.);}',
    fragmentShader: 'uniform sampler2D map,dep;uniform vec2 s,f,p;varying vec2 u;void main(){vec2 a=(u-f)*s+vec2(.5,1.-.8),q=a;for(int i=0;i<4;i++)q=a-p*(1.-2.*texture2D(dep,q).r);gl_FragColor=vec4(texture2D(map,clamp(q,.001,.999)).rgb,1.);}' });
  const bq = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), bm); bq.frustumCulled = false; bq.renderOrder = -100; sc.add(bq);
  const pm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: { t: { value: 0 }, v: { value: 0 }, z: { value: 1 }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() } }, vertexShader: 'uniform float t,v,z;attribute vec4 k;varying float m,a;void main(){float y=fract(k.y+t*v*(.6+k.w*.8));vec3 q=vec3((k.x-.5)*44.+sin(t*.7+k.w*40.)*1.4,y*34.-1.,(k.z-.5)*34.);vec4 p=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*p;gl_PointSize=z*(.5+k.w)*66./-p.z;m=step(.5,fract(k.w*7.));a=smoothstep(0.,.12,y)*smoothstep(1.,.8,y);}', fragmentShader: 'uniform vec3 c1,c2;varying float m,a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(mix(c1,c2,m),smoothstep(.5,.25,d)*a*.9);}' });
  const pg = new THREE.BufferGeometry(); { const n = 80, k = new Float32Array(n * 4); let x = 7; for (let i = 0; i < n * 4; i++) { x = (x * 16807) % 2147483647; k[i] = x / 2147483647; } pg.setAttribute('k', new THREE.BufferAttribute(k, 4)); pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); } const pts = new THREE.Points(pg, pm); pts.frustumCulled = false; sc.add(pts);

  const L = new THREE.TextureLoader(), tex = new Map(), envs = new Map(), look = new Map(), cards = [];
  const load = n => { if (!tex.has(n)) tex.set(n, L.loadAsync(base + n + '.webp?v=1').then(t => { t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; })); return tex.get(n); };
  let W = 2, H = 2, lvl = start(), alive = true, raf = 0, last = 0, acc = 0, cnt = 0; r.setSize(W, H, false);
  const v0 = V(0, 0, 0);
  // рівень якості памʼятаємо на добу: повільний пристрій наступного разу одразу стартує легко (−1 — рух лише від дотику)
  function start() { let q = null; try { const [v, d] = (localStorage.getItem('in4.gfx') || '').split('|'); if (d && Date.now() - d < 864e5) q = v; } catch {} return q == null ? (PHONE ? 1 : 2) : max(-1, min(2, +q)); }

  async function prep(el, av, x) {
    av = { ...av }; const id = LOOK[av.bg] && av.bg !== 'std' ? av.bg : 'std', cy = id === 'std' ? cycColor(av) : '', key = id + cy, img = id === 'std' ? 'std-' + cy.slice(1) : id;
    const [map, dep] = await Promise.all([load(img + '-w'), load(id + '-z')]); if (!alive || !el.isConnected) return null;
    if (!look.has(key)) { const l = LOOK[id]({ ...av }); look.set(key, l); envs.set(key, environment(r, l.env)); }
    const cv = document.createElement('canvas'); cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;opacity:0;transition:opacity .35s'; el.append(cv);
    return { el, cv, g: cv.getContext('2d'), av, id, key, map, dep, ...(x && x.team ? { team: x.team.map((q, i) => ({ bot: robot({ ...q, effect: null }, true), own: !(window.In4Robot.COSTUMES[q.costume] || {}).anim, st: (i + (x.first || 0)) % STANCE.length })) } : { bot: robot(av, true) }), turn: TURN, w: 0, h: 0 };
  }
  function size(c) {
    const q = min(window.devicePixelRatio || 1, [1, 1, PHONE ? 1.5 : 1.75][max(0, lvl)]), w = Math.round(c.el.clientWidth * q), h = Math.round(c.el.clientHeight * q); if (!w || !h) return false;
    if (w !== c.w || h !== c.h) { c.w = c.cv.width = w; c.h = c.cv.height = h; } if (w > W || h > H) { W = max(W, w); H = max(H, h); r.setSize(W, H, false); } return true;
  }
  /* спільна картка: роботи стоять по центру своїх колонок, крайні трохи повернуті до середини */
  function crew(c, t, W) {
    const n = c.team.length, now = performance.now(); if (!c.grp) { c.grp = new THREE.Group(); c.team.forEach(m => c.grp.add(m.bot.root)); }
    c.team.forEach((m, k) => {
      const u = (k + .5) / n - .5, b = m.bot, z = 2.5 - Math.abs(u) * 9 - (n > 3 && k % 2 ? 2.5 : 0), tt = t == null ? 1.15 + k * .7 : t + k * 1.7; b.root.position.set(u * W * (1 - z / D), 0, z); b.pose(tt, false); if (m.own) STANCE[m.st](b, tt);
      if (m.mv && t != null) { const p = (now - m.mv.t) / 1000 / ACT[m.mv.a]; if (p >= 1) m.mv = null; else if (p >= 0) { const a = b.arms.map(q => [q.rotation.x, q.rotation.z]), e = min(1, p / .12, (1 - p) / .12); b.act(m.mv.a, p); b.arms.forEach((q, j) => { q.rotation.x = mix(a[j][0], q.rotation.x, e); q.rotation.z = mix(a[j][1], q.rotation.z, e); }); } }
      b.root.rotation.y = -.12 - u * .75 + c.turn - TURN;
    }); return c.grp;
  }
  function draw(c, t, i) {
    if (!size(c)) return; const { w, h } = c, a = w / h, l = look.get(c.key), tall = a < .95, S = tall ? .54 : .64, feet = .87, cx = c.team ? .5 : tall ? .57 : .55, vis = c.team ? max(35, c.team.length * 16.6 / a) : 20 / S, root = c.team ? crew(c, t, vis * a) : c.bot.root;
    if (sc.bot !== root) { if (sc.bot) sc.remove(sc.bot); sc.add(sc.bot = root); }
    spot.visible = !c.team; const sw = c.team ? vis * a / 2 + 8 : 17; if (key.shadow.camera.right !== sw) { key.shadow.camera.left = -sw; key.shadow.camera.right = sw; key.shadow.camera.updateProjectionMatrix(); }
    sc.environment = envs.get(c.key).texture; sc.environmentIntensity = l.env.k * .62; r.toneMappingExposure = l.expo; key.color.copy(C(l.key[0])); key.intensity = l.key[1] * .72; key.position.set(l.key[2], l.key[3], l.key[4]); rim.color.copy(C(l.rim[0])); rim.intensity = l.rim[1] * .62; rim.position.set(l.rim[2], l.rim[3], l.rim[4]); hemi.color.copy(C(l.amb[0])); hemi.groundColor.copy(C(l.amb[1])); hemi.intensity = l.amb[2] * .66;
    // камера злегка плаває й реагує на прокрутку: так видно глибину
    let dx = 0, dy = 0; if (!still && t != null) { const b = c.el.getBoundingClientRect(); dx = sin(t * .42 + i * 1.9) * 2.6 + sin(c.turn - TURN) * 1.6; dy = max(-1, min(1, (b.top + b.height / 2) / innerHeight - .5)) * -3.2 + sin(t * .31 + i) * .5; }
    const up = V(0, cos(EL), -sin(EL)); cam.aspect = a; cam.fov = 2 * Math.atan(vis / 2 / D) * 180 / PI; cam.position.set(0, 10 + sin(EL) * D, cos(EL) * D); cam.lookAt(0, 10, 0); cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); const y0 = .5 - v0.set(0, 0, 0).project(cam).y / 2, px = h / vis; cam.position.x += dx; cam.position.addScaledVector(up, dy); cam.updateMatrixWorld(); cam.setViewOffset(w, h, (.5 - cx) * w - dx * px, (y0 - feet) * h + dy * px, w, h);
    const bv = 20 / BAKE.size, bw = bv * BAKE.w / BAKE.h; bm.uniforms.map.value = c.map; bm.uniforms.dep.value = c.dep; bm.uniforms.f.value.set(cx, 1 - feet); const bk = max(1, vis * a / bw * 1.06, vis / bv); bm.uniforms.s.value.set(vis * a / bw / bk, vis / bv / bk); bm.uniforms.p.value.set(dx / bw, dy / bv);
    const A = AIR[c.id]; pts.visible = !!A && t != null; if (A) { pm.uniforms.t.value = (t || 0) + i * 9; pm.uniforms.v.value = A[2]; pm.uniforms.z.value = A[3] * px; pm.uniforms.c1.value.set(A[0]).convertLinearToSRGB(); pm.uniforms.c2.value.set(A[1]).convertLinearToSRGB(); pg.setDrawRange(0, A[4]); }
    fl.material.opacity = c.id === 'bg-winter' || c.id === 'std' ? .2 : .28;
    if (!c.team) { c.bot.pose(t == null ? 1.15 : t, false); if (c.mv && t != null) { const p = (performance.now() - c.mv.t) / 1000 / ACT[c.mv.a]; if (p >= 1) { c.mv = null; c.next = performance.now() + 900 + Math.random() * 900; } else c.bot.act(c.mv.a, max(0, p)); }
    c.bot.root.rotation.y = c.turn; }
    r.setViewport(0, 0, w, h); r.setScissor(0, 0, w, h); r.setScissorTest(true); r.clear(); r.render(sc, cam);
    c.g.drawImage(r.domElement, 0, H - h, w, h, 0, 0, w, h); if (!c.on) { c.on = 1; c.cv.style.opacity = 1; }
  }
  let t0 = 0; // перші 1,5 с не рахуємо: сторінка ще вантажиться
  const loop = n => {
    if (!alive) return; t0 = t0 || n; raf = requestAnimationFrame(loop); const dt = n - last; last = n; if (document.hidden || dt > 1500) return; let did = 0;
    // кадри карток чергуються, щоб не малювати все одразу
    cards.forEach((c, i) => { if (!c.vis) return; if (lvl < 0 && !c.sw.busy && !c.mv && !(c.team && c.team.some(m => m.mv))) return; const gap = [110, 42, 30][max(0, lvl)]; if (n - c.last < gap && !(c.sw.busy && lvl > 0)) return; if (lvl < 2 && did) return; const e = min(120, n - (c.last || n)); c.last = n; c.turn = c.sw.step(e); if (c.team) { if (!still && n > c.next && !c.sw.busy && lvl >= 0) { const m = c.team[c.mi++ % c.team.length]; if (!m.mv) m.mv = { a: c.moves[Math.floor(Math.random() * c.moves.length)], t: n }; c.next = n + 1500 + Math.random() * 900; } }
      else if (!still && c.moves && !c.mv && n > c.next && !c.sw.busy && lvl >= 0) c.mv = { a: c.moves[c.mi++ % c.moves.length], t: n }; draw(c, still ? null : n / 1000, i); did++; });
    if (did && n > t0 + 1500) { acc += dt; if (++cnt >= 60 || acc > 1800) { if (acc / cnt > [90, 45, 34][lvl]) { lvl--; try { localStorage.setItem('in4.gfx', lvl + '|' + Date.now()); } catch {} } acc = cnt = 0; } }
  };
  const io = new IntersectionObserver(es => es.forEach(e => { const c = cards.find(q => q.el === e.target); if (c) c.vis = e.isIntersecting; }), { rootMargin: '60px' });
  return {
    async live(el, av, x = {}) { const c = await prep(el, av, x); if (!c) return null; Object.assign(c, { vis: true, last: 0, mv: null, mi: 0, moves: x.moves, next: performance.now() + (x.delay || 1) * 1000 }); c.cv.style.touchAction = 'pan-y'; c.cv.style.cursor = 'grab'; c.sw = swiper(c.cv, el, TURN, still); draw(c, still ? null : performance.now() / 1000, cards.length); cards.push(c); io.observe(el); if (!raf) raf = requestAnimationFrame(n => { last = n; loop(n); }); return { act(a, u) { if (still) return; const m = c.team ? c.team[max(0, min(c.team.length - 1, Math.floor(u * c.team.length)))] : c; m.mv = { a, t: performance.now() }; } }; },
    /* нерухома картка: один кадр, робот одразу звільняє памʼять */
    async still(el, av) { const c = await prep(el, av); if (!c) return; c.bot.still = true; c.bot.set({}); draw(c, null, 0); sc.remove(c.bot.root); sc.bot = null; dispose(c.bot.root); c.bot = null; },
    get level() { return lvl; },
    destroy() { alive = false; cancelAnimationFrame(raf); io.disconnect(); cards.forEach(c => (c.team || [c]).forEach(m => dispose(m.bot.root))); envs.forEach(e => e.dispose()); tex.forEach(p => p.then(t => t.dispose(), () => {})); pg.dispose(); dispose(sc); r.dispose(); r.forceContextLoss(); }
  };
}
