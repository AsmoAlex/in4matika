/* in4 Лабораторія — спільний рушій ігор: рендер, якість під пристрій, частинки, звук, ввід. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
export { THREE, RoundedBoxGeometry };

export const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const ease = { out: t => 1 - Math.pow(1 - t, 3), io: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, back: t => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2) };
export const C = { blue: '#3a5ff0', lime: '#d3f75b', pink: '#f2559b', vio: '#9b7bf0', red: '#ff4632', gold: '#ffc928', ink: '#16161b', teal: '#18b8b0', green: '#2fbf5b' };

/* ---------- звук: короткі синтезовані сигнали, без файлів ---------- */
let AC = null, muted = true;
try { muted = localStorage.getItem('in4.labsnd') !== '1'; } catch {}
export const sound = {
  get on() { return !muted; },
  toggle() { muted = !muted; try { localStorage.setItem('in4.labsnd', muted ? '0' : '1'); } catch {} if (!muted) { this.wake(); sfx('ok'); } return !muted; },
  wake() { if (muted) return; try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume(); } catch {} }
};
function tone(f0, f1, d, type = 'square', vol = .06, at = 0) {
  const t = AC.currentTime + at, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + .02);
}
function noise(d, vol = .12, f = 900) {
  const n = Math.floor(AC.sampleRate * d), b = AC.createBuffer(1, n, AC.sampleRate), a = b.getChannelData(0);
  for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = AC.createBufferSource(), g = AC.createGain(), l = AC.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = f; s.buffer = b; g.gain.value = vol; s.connect(l).connect(g).connect(AC.destination); s.start();
}
const SFX = {
  ok: () => [523, 659, 784].forEach((f, i) => tone(f, f, .12, 'square', .05, i * .07)), bad: () => { tone(220, 90, .3, 'sawtooth', .06); },
  hop: () => tone(330, 620, .09, 'square', .035), tick: () => tone(900, 700, .03, 'square', .02), shot: () => tone(1200, 180, .16, 'sawtooth', .045),
  boom: () => { noise(.45, .22, 700); tone(160, 40, .4, 'triangle', .12); }, cannon: () => { noise(.5, .3, 420); tone(120, 32, .5, 'sine', .22); },
  coin: () => { tone(988, 988, .07, 'square', .05); tone(1319, 1319, .25, 'square', .05, .07); }, motor: () => tone(110, 130, .1, 'sawtooth', .015),
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, f, .16, 'square', .05, i * .11)), whoosh: () => noise(.35, .1, 1800), splash: () => noise(.5, .16, 1200)
};
export function sfx(n) { if (muted || !AC || AC.state !== 'running') return; try { SFX[n](); } catch {} }

/* ---------- заготовки геометрії й матеріалів ---------- */
export const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .55, metalness: 0, ...o });
export const neon = (color, k = 2.2) => { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k) }); m.toneMapped = true; return m; };
const geoCache = new Map();
export function rbox(w, h, d, r, m, x = 0, y = 0, z = 0, par) {
  const k = [w, h, d, r].join(); let g = geoCache.get(k);
  if (!g) { g = r ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d); g.userData.keep = true; geoCache.set(k, g); }
  const b = new THREE.Mesh(g, typeof m === 'string' ? mat(m) : m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; if (par) par.add(b); return b;
}
let glowTex = null;
export function glow(color, size, opacity = .8) {
  if (!glowTex) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); glowTex = new THREE.CanvasTexture(c); glowTex.userData = { keep: true }; }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.set(size, size, 1); return s;
}
/* напис на текстурі: повертає {tex, aspect} */
export function label(text, o = {}) {
  const { font = '800 64px "JetBrains Mono", monospace', color = '#fff', bg = null, pad = 26, border = null, radius = 26, minW = 0 } = o;
  const c = document.createElement('canvas'), g = c.getContext('2d'); g.font = font; const px = +font.match(/(\d+)px/)[1];
  const w = Math.max(minW, Math.ceil(g.measureText(text).width) + pad * 2), h = Math.ceil(px * 1.3) + pad; c.width = w; c.height = h; g.font = font;
  if (bg || border) { g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, radius); if (bg) { g.fillStyle = bg; g.fill(); } if (border) { g.lineWidth = 7; g.strokeStyle = border; g.stroke(); } }
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + px * .04);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; return { tex, aspect: w / h };
}
export function textPlane(text, height, o = {}) {
  const l = label(text, o), m = new THREE.Mesh(new THREE.PlaneGeometry(height * l.aspect, height), new THREE.MeshBasicMaterial({ map: l.tex, transparent: true, depthWrite: false, toneMapped: false, side: o.double ? THREE.DoubleSide : THREE.FrontSide }));
  m.userData.w = height * l.aspect; return m;
}
export function textSprite(text, height, o = {}) {
  const l = label(text, o), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: l.tex, transparent: true, depthWrite: false, toneMapped: false })); s.scale.set(height * l.aspect, height, 1); return s;
}
/* робот учня (той самий, що в кабінеті) у сцені гри: зріст h */
const T = { BoxGeometry: THREE.BoxGeometry, BufferAttribute: THREE.BufferAttribute, BufferGeometry: THREE.BufferGeometry, Color: THREE.Color, CanvasTexture: THREE.CanvasTexture, CircleGeometry: THREE.CircleGeometry, ConeGeometry: THREE.ConeGeometry, CylinderGeometry: THREE.CylinderGeometry, DoubleSide: THREE.DoubleSide, Group: THREE.Group, LinearFilter: THREE.LinearFilter, Mesh: THREE.Mesh, MeshBasicMaterial: THREE.MeshBasicMaterial, MeshStandardMaterial: THREE.MeshStandardMaterial, OctahedronGeometry: THREE.OctahedronGeometry, PlaneGeometry: THREE.PlaneGeometry, RepeatWrapping: THREE.RepeatWrapping, RingGeometry: THREE.RingGeometry, SphereGeometry: THREE.SphereGeometry, TorusGeometry: THREE.TorusGeometry };
export function robot(av, h) {
  // «Крижаний зомбі» малює лід власними шейдерами й без них не збирається; решті костюмів шейдери в іграх не потрібні
  const b = window.In4Robot.build(av && av.costume === 'costume-icezombie' ? { ...T, ShaderMaterial: THREE.ShaderMaterial, AdditiveBlending: THREE.AdditiveBlending } : T, av); b.root.scale.setScalar(h / 20);
  b.tex.colorSpace = THREE.SRGBColorSpace; b.screen.material.toneMapped = false; return b;
}
export const myAvatar = () => { try { const m = JSON.parse(localStorage.getItem('in4.me') || 'null'); if (m && m.avatar) return { ...m.avatar }; } catch {} return { hoodie: 'orange', accent: 'lime', shoes: 'white', emotion: 'happy' }; };

/* ---------- частинки: один InstancedMesh на гру ---------- */
export class Parts {
  constructor(scene, max = 420) {
    this.m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#fff' }), max);
    this.m.frustumCulled = false; this.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.max = max; this.i = 0;
    this.p = Array.from({ length: max }, () => ({ l: 0 })); this.o = new THREE.Object3D(); this.c = new THREE.Color();
    for (let i = 0; i < max; i++) { this.m.setColorAt(i, this.c.set('#fff')); this.hide(i); } scene.add(this.m);
  }
  hide(i) { this.o.scale.setScalar(0); this.o.updateMatrix(); this.m.setMatrixAt(i, this.o.matrix); }
  add(x, y, z, o) {
    const i = this.i = (this.i + 1) % this.max, p = this.p[i];
    Object.assign(p, { x, y, z, vx: 0, vy: 0, vz: 0, g: 0, l: 1, L: 1, s: .2, dr: 0, r: rnd(6), floor: -1e9 }, o); p.L = p.l;
    this.m.setColorAt(i, this.c.set(o.color || '#fff').multiplyScalar(o.k || 1)); this.m.instanceColor.needsUpdate = true;
  }
  burst(x, y, z, n, colors, o = {}) {
    const v = o.v || 6; for (let i = 0; i < n; i++) { const a = rnd(Math.PI * 2), b = rnd(-1, 1), q = Math.sqrt(1 - b * b), k = v * rnd(.35, 1); this.add(x, y, z, { vx: Math.cos(a) * q * k, vy: b * k + (o.up || 0), vz: Math.sin(a) * q * k, g: o.g ?? 9, l: rnd(.5, 1) * (o.l || 1), s: rnd(.5, 1.2) * (o.s || .2), color: pick(colors), k: o.k || 1, dr: o.dr || 0, floor: o.floor ?? -1e9 }); }
  }
  update(dt) {
    const o = this.o;
    for (let i = 0; i < this.max; i++) {
      const p = this.p[i]; if (p.l <= 0) continue; p.l -= dt; if (p.l <= 0) { this.hide(i); continue; }
      p.vy -= p.g * dt; const d = 1 - Math.min(1, p.dr * dt); p.vx *= d; p.vy *= d; p.vz *= d; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.y < p.floor) { p.y = p.floor; p.vy *= -.35; p.vx *= .6; p.vz *= .6; }
      o.position.set(p.x, p.y, p.z); p.r += dt * 5; o.rotation.set(p.r, p.r * .7, 0); o.scale.setScalar(p.s * Math.min(1, p.l / p.L * 1.6)); o.updateMatrix(); this.m.setMatrixAt(i, o.matrix);
    }
    this.m.instanceMatrix.needsUpdate = true;
  }
}

/* ---------- сцена на екрані ---------- */
const coarse = matchMedia('(pointer:coarse)').matches;
export class Stage {
  constructor(canvas) {
    this.cv = canvas; this.game = null; this.running = false; this.tws = [];
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.r.toneMapping = THREE.NeutralToneMapping; this.r.toneMappingExposure = 1; this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFSoftShadowMap;
    const pm = new THREE.PMREMGenerator(this.r); this.env = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose();
    let t = null; try { t = localStorage.getItem('in4.labq'); } catch {}
    const q = new URLSearchParams(location.search).get('q');
    const lt = () => { try { return localStorage.getItem('in4.light') === '1'; } catch { return false; } }, auto = () => t != null ? +t : coarse || (navigator.hardwareConcurrency || 4) < 4 ? 1 : 2;
    addEventListener('in4light', () => { if (!this.fixedTier) { this.tier = lt() ? 0 : auto(); this.ft = []; this.composer && this.applyTier(); } });
    this.tier = q != null ? +q : lt() ? 0 : t != null ? +t : coarse || (navigator.hardwareConcurrency || 4) < 4 ? 1 : 2; this.fixedTier = q != null;   // 0 — легко, 1 — середньо, 2 — зі світінням
    this.ft = []; this.loop = this.loop.bind(this); this.onResize = this.onResize.bind(this); addEventListener('resize', this.onResize);
    document.addEventListener('visibilitychange', () => { this.last = 0; });
  }
  play(game) {
    this.stop(); this.game = game; this.tws = []; this.shakeT = 0; game.stage = this;
    this.composer = new EffectComposer(this.r); this.composer.addPass(new RenderPass(game.scene, game.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), game.bloom?.[0] ?? .55, game.bloom?.[1] ?? .5, game.bloom?.[2] ?? .85); this.composer.addPass(this.bloom); this.composer.addPass(new OutputPass());
    this.applyTier(); this.running = true; this.last = 0; this.t = 0; this.ft = []; if (!window.__labManual) { cancelAnimationFrame(this.raf); this.raf = requestAnimationFrame(this.loop); }
  }
  applyTier() {
    const pr = Math.min(devicePixelRatio || 1, [.8, 1.25, 1.6][this.tier]); this.r.setPixelRatio(pr); this.composer && this.composer.setPixelRatio(pr);
    this.r.shadowMap.enabled = this.tier > 0; if (this.game) this.game.scene.traverse(o => { if (o.isDirectionalLight || o.isSpotLight) o.castShadow = this.tier > 0 && !!o.userData.sh; if (o.material && !Array.isArray(o.material)) o.material.needsUpdate = true; });
    this.onResize();
  }
  onResize() {
    if (!this.game) return; const w = this.cv.parentElement.clientWidth, h = this.cv.parentElement.clientHeight; if (!w || !h) return;
    this.w = w; this.h = h; this.r.setSize(w, h, false); this.composer.setSize(w, h); this.game.resize(w, h);
  }
  loop(n) {
    if (!this.running) return; cancelAnimationFrame(this.raf); this.raf = requestAnimationFrame(this.loop); if (document.hidden) return;
    const raw = this.last ? (n - this.last) / 1000 : 1 / 60; this.last = n; if (raw > 0) this.step(Math.min(.05, raw)); this.draw();
    // повільний пристрій: знижуємо якість, щоб гра лишалася плавною
    if (!this.fixedTier && this.t > 1 && raw < .5) { this.ft.push(raw); if (this.ft.length >= 50) { const a = this.ft.sort((x, y) => x - y)[25]; this.ft = []; if (a > .027 && this.tier > 0) { this.tier--; try { localStorage.setItem('in4.labq', this.tier); } catch {} this.applyTier(); } } }
  }
  step(dt) {
    if (!(dt > 0)) return; this.t += dt; if (this.paused) return;
    for (let i = this.tws.length - 1; i >= 0; i--) { const w = this.tws[i]; w.t += dt; if (w.t < 0) continue; const k = Math.min(1, w.t / w.d); w.f(w.e(k), k); if (k >= 1) { this.tws.splice(this.tws.indexOf(w), 1); w.done && w.done(); } }
    this.game && this.game.update(dt, this.t);
  }
  draw() {
    const g = this.game; if (!g) return; const c = g.camera; let ox = 0, oy = 0;
    if (this.shakeT > .01) { this.shakeT *= .9; ox = rnd(-1, 1) * this.shakeT; oy = rnd(-1, 1) * this.shakeT; c.position.x += ox; c.position.y += oy; }
    if (this.tier >= 2) this.composer.render(); else this.r.render(g.scene, c);
    c.position.x -= ox; c.position.y -= oy;
  }
  tween(d, f, o = {}) { const w = { d, f, t: -(o.delay || 0), e: o.ease || ease.out, done: o.done }; this.tws.push(w); return w; }
  after(d, fn) { return this.tween(.001, () => {}, { delay: d, done: fn }); }
  shake(k) { this.shakeT = Math.max(this.shakeT || 0, k); }
  stop() {
    this.running = false; cancelAnimationFrame(this.raf); const g = this.game; if (!g) return; this.game = null; g.dispose && g.dispose();
    g.scene.traverse(o => { if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach(x => { if (x.map && !(x.map.userData && x.map.userData.keep)) x.map.dispose(); x.dispose(); }); });
    this.composer.dispose(); this.bloom.dispose();
  }
}
/* камера, що вміщує прямокутник w×h на відстані dist за будь-якої орієнтації */
export function fit(cam, w, h, dist, W, H) { cam.aspect = W / H; cam.fov = 2 * Math.atan(Math.max(h, w / cam.aspect) / 2 / dist) * 180 / Math.PI; cam.updateProjectionMatrix(); }
export function sun(scene, color, k, x, y, z, s = 20, map = 1024) { const l = new THREE.DirectionalLight(color, k); l.position.set(x, y, z); l.userData.sh = true; l.shadow.mapSize.set(map, map); Object.assign(l.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: .5, far: 120 }); l.shadow.bias = -.0006; l.shadow.normalBias = .04; scene.add(l, l.target); return l; }
export function sky(scene, stops, r = 160) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'), a = g.createLinearGradient(0, 0, 0, 256); stops.forEach(([p, q]) => a.addColorStop(p, q)); g.fillStyle = a; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false })); m.renderOrder = -10; scene.add(m); return m;
}
export function stars(scene, n, r, size = 1.6, top = true) {
  const p = new Float32Array(n * 3), v = new THREE.Vector3(); for (let i = 0; i < n; i++) { v.randomDirection(); if (top) v.y = Math.abs(v.y); v.multiplyScalar(r); p.set([v.x, v.y, v.z], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ color: '#fff', size, sizeAttenuation: false, transparent: true, opacity: .85, fog: false, depthWrite: false })); scene.add(m); return m;
}

/* сцена стоїть посередині вільного місця: b = { l, t, b } — скільки пікселів закрито панелями зліва, згори, знизу */
export function room(cam, W, H, b) { const w = Math.max(120, W - b.l), h = Math.max(120, H - b.t - b.b); cam.aspect = W / H; cam.setViewOffset(W, H, -b.l / 2, (b.b - b.t) / 2, W, H); return { asp: w / h, kh: H / h }; }
