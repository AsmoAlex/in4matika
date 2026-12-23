/* in4 студія: робот усередині справжньої 3D-сцени. window.In4Studio = { mount(el, avatar), photo(avatar, w, h, opts), SCENES }
   mount — живий режим (дзеркальна підлога, тіні, світіння; якість підлаштовується під пристрій).
   photo — «рендер»: десятки проходів із мʼякими тінями, затіненням у кутах, розмиттям відбиттів і глибиною різкості. */
import { THREE, V, sin, cos, PI, max, min, Mirror, robot, dispose, seed } from './kit.js';
import { SCENES } from './scenes.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { TexturePass } from 'three/examples/jsm/postprocessing/TexturePass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

const D = 66, EL = .19, TURN = -.5, C = x => x && x.isColor ? x : new THREE.Color(x);
const PHONE = matchMedia('(pointer: coarse)').matches;

/* студійне оточення для відблисків: софтбокси навколо */
function environment(r, e) {
  const s = new THREE.Scene(), p = (w, h, c, k, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: C(c).clone().multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }, t = e.tint || '#ffffff';
  s.background = C(e.base).clone(); p(9, 5, t, 7, -4, 9, 5); p(3, 11, e.side || t, e.side ? 6 : 5, 10, 2, 1); p(2.4, 10, e.side2 || t, 5, -10, 2, 0); p(12, 1.6, t, 4.5, 0, 6, -9); p(5, 1.4, t, 3.5, 2, 3, 11);
  if (e.dots) for (let i = 0; i < 26; i++) { const q = seed(i), a = q() * 6.3, y = q() * 2 - .6; p(.9, .9, new THREE.Color().setHSL([.92, .55, .78, .14][i % 4], 1, .6), 11, cos(a) * 9, y * 7, sin(a) * 9); }
  const g = new THREE.PMREMGenerator(r), rt = g.fromScene(s, .025); g.dispose(); dispose(s); return rt;
}

class World {
  constructor(r, av, mirror) {
    this.r = r; this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(30, 1, 6, 700); this.mirror = new Mirror(mirror); this.key = new THREE.DirectionalLight(); this.rim = new THREE.DirectionalLight(); this.sky = new THREE.DirectionalLight(); this.hemi = new THREE.HemisphereLight();
    this.key.castShadow = true; const c = this.key.shadow.camera; Object.assign(c, { left: -32, right: 32, top: 34, bottom: -26, near: 1, far: 130 }); c.updateProjectionMatrix(); this.key.shadow.bias = -.0006; this.key.shadow.normalBias = .05; this.scene.add(this.key, this.key.target, this.rim, this.sky, this.sky.target, this.hemi); this.key.target.position.set(0, 7, -4); this.turn = TURN; this.set(av);
  }
  set(av) {
    const id = SCENES[av.bg] ? av.bg : 'std', look = [av.hoodie, av.accent, av.costume].join(), sid = id === 'std' ? id + look : id; this.av = av;
    if (sid !== this.sid) { if (this.g) { this.scene.remove(this.g); dispose(this.g); } if (this.env) this.env.dispose(); this.sid = sid; this.ticks = []; this.mirror.meshes = []; this.g = new THREE.Group(); this.scene.add(this.g); const s = this.s = SCENES[id]({ g: this.g, mir: this.mirror, av, tick: f => this.ticks.push(f) });
      this.scene.background = s.bg; this.scene.fog = s.fog ? new THREE.Fog(...s.fog) : null; this.env = environment(this.r, s.env); this.scene.environment = this.env.texture; this.scene.environmentIntensity = s.env.k * .55;
      const L = (l, [col, k, x, y, z]) => { l.color.copy(C(col)); l.intensity = k; l.position.set(x, y, z); l.p0 = l.position.clone(); }; L(this.key, s.key); L(this.rim, s.rim); this.key.intensity *= .72; this.rim.intensity *= .6; this.hemi.color.copy(C(s.amb[0])); this.hemi.groundColor.copy(C(s.amb[1])); this.hemi.intensity = s.amb[2] * .62; this.sky.intensity = 0; this.sky.color.copy(this.hemi.color); }
    if (look !== this.look || !this.bot) { this.look = look; if (this.bot) { this.scene.remove(this.bot.root); dispose(this.bot.root); } this.bot = robot(av); this.scene.add(this.bot.root); } else this.bot.set(av);
  }
  /* size — частка висоти кадру, яку займає робот; feet — де його ноги */
  frame(w, h, size, feet, narrow) { const a = w / h; let vis = 20 / size; if (narrow && a < narrow) vis *= narrow / a; const c = this.cam; c.aspect = a; c.fov = 2 * Math.atan(vis / 2 / D) * 180 / PI; c.position.set(0, 10 + sin(EL) * D, cos(EL) * D); c.lookAt(0, 10, 0); c.updateMatrixWorld(); c.clearViewOffset(); c.updateProjectionMatrix(); const y = .5 - V(0, 0, 0).project(c).y / 2; this.off = [0, (y - feet) * h]; this.wh = [w, h]; this.shift(0, 0); }
  shift(x, y) { const [w, h] = this.wh; this.cam.setViewOffset(w, h, this.off[0] + x, this.off[1] + y, w, h); }
  pose(t, wave) { const b = this.bot; b.pose(t, wave); this.ticks.forEach(f => f(t)); b.root.rotation.y = this.turn; }
  dispose() { dispose(this.scene); this.env.dispose(); this.mirror.dispose(); }
}
function renderer(o) { const r = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', ...o }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NeutralToneMapping; return r; }

/* ---------- живий режим ---------- */
function mount(el, av, x = {}) {
  const r = renderer(), cv = r.domElement; cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:pan-y;cursor:grab'; const w = new World(r, { ...av }, 512); w.key.shadow.mapSize.setScalar(PHONE ? 1024 : 2048);
  // рівні якості: 0 — без дзеркала й світіння, 1 — телефон, 2 — повна
  let q = PHONE ? 1 : 2, slow = false, shown = 0, comp, bloom, alive = true, vis = true, W = 0, H = 0, last = 0, acc = 0, cnt = 0, wave = 0, drag = null, tgt = TURN, vel = 0;
  const post = () => { if (comp) { comp.renderTarget1.dispose(); comp.renderTarget2.dispose(); bloom && bloom.dispose(); } const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: q > 0 ? 4 : 0 }); comp = new EffectComposer(r, rt); comp.addPass(new RenderPass(w.scene, w.cam)); bloom = null; if (q > 0) { const b = w.s.bloom; bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), b[0], b[1], b[2]); comp.addPass(bloom); } comp.addPass(new OutputPass()); };
  const size = () => { const a = el.clientWidth, b = el.clientHeight; if (!a || !b) return; W = a; H = b; r.setPixelRatio(min(window.devicePixelRatio || 1, [1, 1.5, 2][q])); r.setSize(a, b, false); w.frame(a, b, x.size || .64, x.feet || .84, .82); post(); comp.setPixelRatio(r.getPixelRatio()); comp.setSize(a, b); };
  el.prepend(cv); size(); const ro = new ResizeObserver(size); ro.observe(el); const io = new IntersectionObserver(e => { vis = e[e.length - 1].isIntersecting; }); io.observe(el);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, wait = x.still || still;
  const draw = t => { r.toneMappingExposure = w.s.expo; w.pose(t, wave > performance.now()); if (q > 0) w.mirror.render(r, w.scene, w.cam); comp.render(); };
  const loop = n => { if (!alive) return; requestAnimationFrame(loop); if (!vis || document.hidden) { last = n; return; } const dt = min(100, n - last); last = n; if (slow && !drag && !vel && n - shown < 240) return; shown = n; // інерція: після свайпу робот докручується зі швидкістю пальця й плавно зупиняється там, де зупинився
    if (!drag && vel) { tgt += vel * dt; vel *= Math.exp(-dt / 430); if (Math.abs(vel) < .00004) vel = 0; } w.turn += (tgt - w.turn) * (1 - Math.exp(-dt / (drag ? 28 : 45))); draw(wait ? 1.15 : n / 1000);
    // повільно — спрощуємо, щоб шкільні ПК не гальмували
    acc += dt; if (++cnt === 50) { const ms = acc / cnt; if (ms > 40 && q > 0) { q--; size(); } else if (ms > 85) slow = true; acc = cnt = 0; } };
  // свайп на всю ширину сцени ≈ пів оберту з лишком; швидкість беремо з останніх 90 мс руху
  const K = () => PI * 1.25 / max(220, min(560, el.clientWidth));
  cv.addEventListener('pointerdown', e => { if (drag) return; vel = 0; tgt = w.turn; drag = { id: e.pointerId, x: e.clientX, h: [[e.timeStamp, e.clientX]] }; cv.style.cursor = 'grabbing'; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; tgt += (e.clientX - drag.x) * K(); drag.x = e.clientX; drag.h.push([e.timeStamp, e.clientX]); while (drag.h.length > 2 && e.timeStamp - drag.h[0][0] > 90) drag.h.shift(); });
  const up = e => { if (!drag || e.pointerId !== drag.id) return; const h = drag.h, a = h[0], b = h[h.length - 1], d = b[0] - a[0]; drag = null; cv.style.cursor = 'grab'; if (!still && d > 0 && e.timeStamp - b[0] < 70) vel = max(-.013, min(.013, (b[1] - a[1]) / d * K())); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  requestAnimationFrame(n => { last = n; loop(n); });
  return { set(o) { const s = w.sid; w.set({ ...w.av, ...o }); if (s !== w.sid) { post(); comp.setPixelRatio(r.getPixelRatio()); comp.setSize(W, H); } }, get: () => ({ ...w.av }), wave() { wave = performance.now() + 1200; }, spin() { vel = 0; tgt += PI * 2; }, get turn() { return w.turn; }, get quality() { return q; }, destroy() { alive = false; ro.disconnect(); io.disconnect(); w.dispose(); comp && comp.dispose(); r.dispose(); r.forceContextLoss(); cv.remove(); } };
}

/* ---------- фото: накопичення проходів ---------- */
const FS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,1.,1.);}';
async function photo(av, w, h, o = {}) {
  const r = renderer({ preserveDrawingBuffer: true }), W = new World(r, { ...av }, 1024), n = o.samples || 72, limit = o.ms || 9000; r.setPixelRatio(1); r.setSize(w, h, false); W.key.shadow.mapSize.setScalar(2048); W.frame(w, h, o.size || .48, o.feet || .84);
  W.bot.still = true; W.bot.set({}); W.pose(o.t || 1.15, false); if (o.empty) W.bot.root.visible = false;
  // розсіяне світло перетворюємо на «небо» з тінню: випадковий напрямок на кожен прохід = затінення у складках
  const amb = W.hemi.intensity, env = W.scene.environmentIntensity; W.hemi.intensity = amb * .45; W.scene.environmentIntensity = env * .82; W.sky.intensity = amb * 1.5; W.sky.castShadow = true; W.sky.shadow.mapSize.setScalar(1024); Object.assign(W.sky.shadow.camera, { left: -34, right: 34, top: 34, bottom: -30, near: 1, far: 150 }); W.sky.shadow.camera.updateProjectionMatrix(); W.sky.shadow.bias = -.001; W.sky.shadow.normalBias = .08; W.sky.target.position.set(0, 7, -4);
  const T = () => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType }), cur = T(); let a = T(), b = T(); const mix = new FullScreenQuad(new THREE.ShaderMaterial({ depthTest: false, uniforms: { A: { value: null }, B: { value: null }, k: { value: 1 } }, vertexShader: FS, fragmentShader: 'uniform sampler2D A,B;uniform float k;varying vec2 u;void main(){vec3 c=min(texture2D(B,u).rgb,vec3(24.));gl_FragColor=vec4(mix(texture2D(A,u).rgb,c,k),1.);}' }));
  const p0 = W.cam.position.clone(), right = V(1, 0, 0), up = V(0, cos(EL), -sin(EL)), f = (i, B) => { let s = 0, q = 1 / B; i++; while (i) { s += q * (i % B); i = Math.floor(i / B); q /= B; } return s; }, t0 = performance.now(), focus = V(0, 9, 3.6), ap = (W.s.dof || .7) * (o.dof ?? 1) * .4; r.toneMapping = THREE.NoToneMapping; let i = 0;
  const base = W.cam.quaternion.clone();
  for (; i < n; i++) {
    const s1 = f(i, 2), s2 = f(i, 3), s3 = f(i, 5), s4 = f(i, 7), s5 = f(i, 11), s6 = f(i, 13), R = Math.sqrt(s1) * ap, A = i * 2.399963;
    // глибина різкості: зсув камери навколо точки фокусу
    const dx = cos(A) * R, dy = sin(A) * R; W.cam.position.copy(p0).addScaledVector(right, dx).addScaledVector(up, dy); W.cam.quaternion.copy(base); W.cam.updateMatrixWorld(); const Z = p0.distanceTo(focus), px = h / (2 * Math.tan(W.cam.fov * PI / 360)) / Z; W.shift(s1 - .5 - dx * px, s2 - .5 + dy * px);
    const e = Math.sqrt(s5) * 4.6, E = s6 * PI * 2; W.key.position.copy(W.key.p0).add(V(cos(E) * e, sin(E) * e * .6, sin(E) * e)); const cz = .12 + .88 * s2, sr = Math.sqrt(1 - cz * cz), G = s5 * PI * 2; W.sky.position.set(cos(G) * sr * 70, 7 + cz * 70, sin(G) * sr * 70 - 4);
    W.mirror.u.jit.value.set((s6 - .5) * 2, (s3 - .5) * 2); W.mirror.u.blur.value = .8; W.mirror.render(r, W.scene, W.cam); r.setRenderTarget(cur); r.clear(); r.render(W.scene, W.cam);
    mix.material.uniforms.A.value = a.texture; mix.material.uniforms.B.value = cur.texture; mix.material.uniforms.k.value = 1 / (i + 1); r.setRenderTarget(b); mix.render(r); [a, b] = [b, a];
    if (i % 4 === 3) { o.onprogress && o.onprogress((i + 1) / n); await new Promise(z => setTimeout(z)); if (i > 14 && performance.now() - t0 > limit) { i++; break; } }
  }
  r.setRenderTarget(null); r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = W.s.expo; const comp = new EffectComposer(r, new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType })), B = W.s.bloom; comp.addPass(new TexturePass(a.texture)); comp.addPass(new UnrealBloomPass(new THREE.Vector2(w / 2, h / 2), B[0], B[1], B[2])); comp.addPass(new OutputPass()); comp.render();
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(r.domElement, 0, 0);
  // легка віньєтка об'єднує кадр
  if (!o.empty) { const v = g.createRadialGradient(w / 2, h * .52, min(w, h) * .35, w / 2, h * .52, max(w, h) * .75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.34)'); g.fillStyle = v; g.fillRect(0, 0, w, h); }
  W.dispose(); [cur, a, b].forEach(q => q.dispose()); comp.dispose(); mix.dispose(); r.dispose(); r.forceContextLoss(); c.samples = i; return c;
}
window.In4Studio = { mount, photo, SCENES: Object.keys(SCENES) };
