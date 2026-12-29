/* in4 студія: кіберскриня — розпаковка покупки. In4Studio.chest(canvas, { item, rarity, on }) → { open(), destroy() }
   item: { av } — робот у костюмі · { img, card } — картинка (бейдж або фон у рамці). on(подія, час): 'fly' 'land' 'ready' 'open' 'burst' 'reveal' */
import { THREE, V, sin, cos, PI, TAU, max, min, grp, add, emi, halo, canvasTex, robot, noise2, cyl } from './kit.js';
import { Stage, Parts, fit, ease, lerp, damp, clamp, rnd } from '../../lab/src/engine.js';

/* колір рідкісності: головний, другий, скільки ефектів */
export const RARE = { common: ['#c4f03a', '#6fe0ff', 1], rare: ['#2f8dff', '#8ff0ff', 1.25], epic: ['#a04bff', '#ff62d0', 1.6], legend: ['#ffac14', '#fff0a0', 2.1] };
const W = 4, D = 1.35;
const extr = (pts, w, bevel = .035) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))), g = new THREE.ExtrudeGeometry(s, { depth: w - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, steps: 1 }); g.translate(0, 0, -w / 2 + bevel); g.rotateY(PI / 2); return g; };
const mul = (pts, k, dy = 0) => pts.map(([a, b]) => [a * k, b * k + dy]);
const BODY = [[-1.02, 0], [1.02, 0], [D, .34], [D, 1.5], [-D, 1.5], [-D, .34]], LID = [[-D, 0], [D, 0], [D, .34], [.86, .98], [-.86, .98], [-D, .34]];
const U = (o, t, up) => up ? [o[5], o[0], o[1], o[2], o[3], [D - t, 1.5], [D - t, .42], [.95, .2], [-.95, .2], [-D + t, .42], [-D + t, 1.5], o[4]]
  : [o[1], o[2], o[3], o[4], o[5], o[0], [-D + t, 0], [-D + t, .3], [-.8, .82], [.8, .82], [D - t, .3], [D - t, 0]];

function textures(c) {
  const grain = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#8a8a8a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const v = 90 + Math.random() * 110 | 0; g.fillStyle = `rgba(${v},${v},${v},.35)`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 14, 1); } for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(235,235,235,${Math.random() * .5})`; g.lineWidth = .7; g.beginPath(); const x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); g.lineTo(x + rnd(-40, 40), y + rnd(-14, 14)); g.stroke(); } }, { data: true, rep: [.5, .5] });
  const face = canvasTex(1024, 448, (g, w, h) => {
    g.fillStyle = '#14161f'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2f3446'; g.lineWidth = 5; [[24, 24, 976, 400], [48, 48, 250, 352], [726, 48, 250, 352]].forEach(a => g.strokeRect(...a));
    for (let i = 0; i < 7; i++) { g.fillStyle = '#262b3b'; g.fillRect(74, 84 + i * 28, 198, 13); g.fillRect(752, 84 + i * 28, 198, 13); }
    g.save(); g.beginPath(); g.rect(48, 330, 250, 70); g.rect(726, 330, 250, 70); g.clip(); g.fillStyle = c; for (let x = -100; x < 1100; x += 56) { g.beginPath(); g.moveTo(x, 400); g.lineTo(x + 28, 400); g.lineTo(x + 98, 330); g.lineTo(x + 70, 330); g.fill(); } g.restore();
    g.fillStyle = '#8d95ad'; g.font = '700 22px "JetBrains Mono",monospace'; g.textAlign = 'center'; g.fillText('IN4 · SECURE DROP', 512, 408);
  });
  const mark = canvasTex(512, 256, (g, w, h) => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 190px Unbounded,"Arial Black",sans-serif'; g.fillStyle = '#fff'; g.fillText('in4', w / 2, h / 2 + 8); });
  return { grain, face, mark };
}

function build(c1, c2) {
  const root = new THREE.Group(), tx = textures(c1), m = (col, o) => new THREE.MeshPhysicalMaterial({ color: col, metalness: .85, roughness: .5, roughnessMap: tx.grain, clearcoat: .35, clearcoatRoughness: .35, ...o });
  const dark = m('#262a38'), armor = m('#59617a', { roughness: .42 }), paint = m(c1, { metalness: .35, roughness: .42, clearcoat: .9 }), black = m('#0c0d13', { metalness: .4, roughness: .7 }), inner = m('#1a1d29', { emissive: c1, emissiveIntensity: 0 });
  const neon = emi(c1, .7), neon2 = emi(c2, .7), core = emi(c1, .1);
  const body = grp(root), lid = grp(root, 0, 1.54, -D), L = grp(lid, 0, 0, D);
  const part = (par, pts, w, mt, x, k = 1, dy = 0, b) => add(par, extr(k === 1 ? pts : mul(pts, k, dy), w, b), mt, x);
  part(body, U(BODY, .17, true), W - .1, dark, 0); part(L, U(LID, .17), W - .1, dark, 0);
  part(body, [[-D + .1, .16], [D - .1, .16], [D - .1, .3], [-D + .1, .3]], W - .2, inner, 0, 1, 0, 0);
  for (const s of [-1, 1]) {
    // торці, силові ребра з фарбою і неон у стиках
    part(body, BODY, .24, armor, s * 1.94, 1.05, -.04); part(L, LID, .24, armor, s * 1.94, 1.05, -.0);
    part(body, BODY, .4, armor, s * 1.12, 1.06, -.05); part(L, LID, .4, armor, s * 1.12, 1.06, 0);
    part(body, BODY, .16, paint, s * 1.12, 1.085, -.07); part(L, LID, .16, paint, s * 1.12, 1.085, 0);
    for (const x of [1.36, .885]) { part(body, BODY, .045, neon, s * x, 1.03, -.03, 0); part(L, LID, .045, neon, s * x, 1.03, 0, 0); }
    // бокові модулі: вентиляція, ручка, рушії
    const e = grp(body, s * 2.08, 0, 0); add(e, new THREE.BoxGeometry(.12, .8, 1.5), black, 0, .92, 0); for (let i = 0; i < 5; i++) add(e, new THREE.BoxGeometry(.16, .05, 1.3), i === 2 ? neon2 : armor, 0, .66 + i * .13, 0);
    const h = add(e, new THREE.TorusGeometry(.42, .075, 10, 24, PI), armor, s * .06, 1.15, 0, 0, PI / 2, 0); h.rotation.set(0, PI / 2, 0); h.rotation.order = 'ZYX'; h.rotation.z = -s * PI / 2;
    for (const z of [-.85, .85]) { add(body, cyl(.24, .32, .3, 20), black, s * 1.5, -.1, z); add(body, cyl(.2, .2, .05, 20), neon2, s * 1.5, -.26, z); }
  }
  // лицьова панель і кришка
  const face = new THREE.MeshPhysicalMaterial({ map: tx.face, metalness: .5, roughness: .45, clearcoat: .6 }); add(body, new THREE.BoxGeometry(1.62, .72, .06), [dark, dark, dark, dark, face, dark], 0, .84, D + .03);
  add(L, extr([[-.72, .98], [.72, .98], [.66, 1.06], [-.66, 1.06]], 1.5, .02), black, 0); const mk = add(body, new THREE.PlaneGeometry(1.04, .52), new THREE.MeshBasicMaterial({ map: tx.mark, color: new THREE.Color(c1).multiplyScalar(1.3), transparent: true, depthWrite: false }), 0, .8, D + .075);
  // світлий шов між кришкою й корпусом
  const seam = add(body, new THREE.BoxGeometry(W - .2, .05, D * 2 - .06), core, 0, 1.52, 0);
  // засуви на ребрах
  const latches = [-1, 1].map(s => { const g = grp(body, s * 1.12, 1.18, D * 1.085 + .02); add(g, new THREE.BoxGeometry(.3, .62, .13), black, 0, .28, .04); add(g, new THREE.BoxGeometry(.17, .34, .06), neon, 0, .3, .12); return g; });
  // шестикутний замок із кільцями
  const lock = grp(L, 0, .0, D + .1), ringM = armor; add(lock, cyl(.46, .5, .16, 6), ringM, 0, 0, 0, PI / 2); add(lock, cyl(.36, .36, .2, 6), black, 0, 0, .02, PI / 2);
  const ring = grp(lock, 0, 0, .13); for (let i = 0; i < 3; i++) add(ring, new THREE.TorusGeometry(.27, .035, 8, 14, 1.4), neon, 0, 0, 0, 0, 0, i * TAU / 3); const eye = add(lock, new THREE.SphereGeometry(.13, 20, 14), neon2, 0, 0, .13);
  root.traverse(o => { if (o.isMesh) { o.castShadow = !o.material.isMeshBasicMaterial; o.receiveShadow = true; } });
  return { root, body, lid, latches, lock, ring, eye, seam, neon, neon2, core, inner, mk, base: { n: new THREE.Color(c1), n2: new THREE.Color(c2) } };
}

const addM = (fs, u, side = THREE.DoubleSide) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: 'varying vec2 vUv;varying vec3 vP;void main(){vUv=uv;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 vUv;varying vec3 vP;uniform vec3 c1,c2;uniform float t,k,w;${noise2}\nvoid main(){${fs}\n#include <colorspace_fragment>\n}` });

class Drop {
  constructor(o) {
    const [c1, c2, pow] = RARE[o.rarity] || RARE.common; Object.assign(this, { o, c1, c2, pow, t: 0, phase: 'fly', charge: 0, glow: .25, spin: 0 }); this.bloom = [.5, .55, .82];
    const s = this.scene = new THREE.Scene(); s.background = new THREE.Color('#07080f'); this.camera = new THREE.PerspectiveCamera(30, 1, .5, 120); this.cam = { h: 7.4, w: 6.6, y: 1.5, yaw: -.42, el: .1 };
    this.u = { c1: { value: new THREE.Color(c1) }, c2: { value: new THREE.Color(c2) }, t: { value: 0 } }; const u = (k = 0, w = 0) => ({ ...this.u, k: { value: k }, w: { value: w } });
    const key = new THREE.DirectionalLight('#dfe6ff', 2.6); key.position.set(-4, 9, 7); key.userData.sh = key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -6, right: 6, top: 8, bottom: -4, near: 1, far: 26 }); key.shadow.bias = -.0008; key.shadow.normalBias = .03;
    const r1 = this.r1 = new THREE.DirectionalLight(c1, 3.2), r2 = new THREE.DirectionalLight(c2, 2.4); r1.position.set(6, 3, -5); r2.position.set(-7, 2, -4); this.fill = new THREE.DirectionalLight('#ffffff', 0); this.fill.position.set(1, 5, 10); s.add(key, r1, r2, this.fill, new THREE.HemisphereLight('#8a94c8', '#0a0a14', .7));
    this.in = new THREE.PointLight(c1, 0, 9, 1.6); this.in.position.set(0, 1.4, 0);
    // підлога: сітка, хвиля від удару, пляма світла
    this.fl = add(s, new THREE.CircleGeometry(16, 64), addM(`float r=length(vP.xy);vec2 g=abs(fract(vP.xy*.9)-.5);float ln=smoothstep(.47,.5,max(g.x,g.y));float fade=exp(-r*r*.028);
      float wv=exp(-pow((r-w)*2.2,2.))*step(.01,w)*exp(-w*.17);float cell=step(.93,h21(floor(vP.xy*.9)+floor(t*1.5)));vec3 c=c1*(ln*.3+cell*.12)*fade+mix(c1,c2,.5)*wv*(1.6+ln*2.)+c1*exp(-r*r*.16)*k;gl_FragColor=vec4(c,1.);`, u(.2)), 0, 0, 0, -PI / 2);
    this.shade = add(s, new THREE.CircleGeometry(3.4, 40), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, color: '#000', map: canvasTex(128, 128, g => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,.8)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }) }), 0, .01, 0, -PI / 2);
    // промені позаду предмета й стовп світла
    this.rays = add(s, new THREE.PlaneGeometry(26, 26), addM(`vec2 p=vUv-.5;float r=length(p)*2.;float s1=sin(t*.05),c1r=cos(t*.05);vec2 d=normalize(p+1e-5),e=mat2(c1r,s1,-s1,c1r)*d,f=mat2(c1r,-s1,s1,c1r)*d;float q=vn(e*5.+3.)*vn(f*9.+17.);q=smoothstep(.12,.62,q);gl_FragColor=vec4(mix(c2,c1,smoothstep(0.,.5,r))*(q*1.1+.22)*pow(max(0.,1.-r),2.2)*k,1.);`, u()), 0, 4.3, -4);
    this.beam = add(s, new THREE.CylinderGeometry(2.6, 1.5, 11, 48, 1, true), addM(`float a=vUv.x*6.2832;float q=vn(vec2(sin(a)*4.+3.,cos(a)*4.-t*.6))*.7+vn(vec2(a*9.,t*2.))*.3;gl_FragColor=vec4(mix(c1,c2,q*.6)*(q+.15)*pow(1.-vUv.y,1.9)*k,1.);`, u(), THREE.BackSide), 0, 6.6, 0);
    this.ringA = add(s, new THREE.RingGeometry(2.25, 2.33, 96), addM('float a=atan(vP.y,vP.x);gl_FragColor=vec4(c1*2.*step(.35,fract(a*1.91+t*.3))*k,1.);', u()), 0, 4.3, -.4); this.ringB = add(s, new THREE.RingGeometry(2.62, 2.65, 96), addM('float a=atan(vP.y,vP.x);gl_FragColor=vec4(c2*1.6*step(.6,fract(a*3.82-t*.4))*k,1.);', u()), 0, 4.3, -.4);
    const ch = this.ch = build(c1, c2); s.add(ch.root); ch.body.add(this.in); this.h1 = halo(ch.body, c1, 7, 0, 0, 1.6, 0); this.h2 = halo(s, c2, 11, 0, 0, 4.3, -1.5);
    this.parts = new Parts(s, 700); this.item = grp(s, 0, 1.2, 0); this.item.visible = false; this.makeItem(o.item);
    ch.root.position.set(4.5, 4.6, -38); this.fly();
  }
  makeItem(it) {
    const g = grp(this.item);
    if (it.av) { const b = this.bot = robot(it.av); b.root.traverse(o => { if (o.userData.fx === 2) o.visible = false; });   // зі скрині й так б'є світло: кола на підлозі та стовп тут зайві
      b.root.scale.setScalar(3.5 / 20); b.root.position.y = -1.75; g.add(b.root); return; }
    const t = canvasTex(8, 8, () => {}); t.dispose(); const im = new Image(); im.onload = () => {
      if (this.dead) return; const c = document.createElement('canvas'); c.width = c.height = 640; c.getContext('2d').drawImage(im, 0, 0, 640, 640); const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8;
      if (it.card) { add(g, new THREE.BoxGeometry(3.5, 3.5, .16), new THREE.MeshPhysicalMaterial({ color: '#1b1e2a', metalness: .8, roughness: .35 }), 0, 0, -.1); add(g, new THREE.PlaneGeometry(3.24, 3.24), new THREE.MeshBasicMaterial({ map: x, toneMapped: false }), 0, 0, .0); const n = emi(this.c1, 1.5); for (const [w, h, a, b] of [[3.5, .06, 0, 1.72], [3.5, .06, 0, -1.72], [.06, 3.5, 1.72, 0], [.06, 3.5, -1.72, 0]]) add(g, new THREE.BoxGeometry(w, h, .2), n, a, b, -.08); return; }
      // бейдж: шари силуету дають товщину, лице — без змін кольору
      for (let i = 0; i < 9; i++) add(g, new THREE.PlaneGeometry(3.3, 3.3), new THREE.MeshBasicMaterial({ map: x, alphaTest: .5, color: i === 8 || !i ? '#fff' : '#3a3d4c', side: i ? THREE.FrontSide : THREE.BackSide, toneMapped: false }), 0, 0, -.12 + i * .025);
      for (let i = 1; i < 8; i++) { const q = g.children[i]; q.material.side = THREE.DoubleSide; }
    }; im.src = it.img;
  }
  tw(d, f, o) { return this.stage ? this.stage.tween(d, f, o) : this.later.push([d, f, o]); }
  resize(w, h) { this.wh = [w, h]; this.place(); if (this.later) { const l = this.later; this.later = null; l.forEach(a => this.stage.tween(...a)); } }
  place() { if (!this.wh) return; const c = this.cam, [w, h] = this.wh, d = 16, k = this.camera; fit(k, c.w, c.h, d, w, h); k.position.set(sin(c.yaw) * cos(c.el) * d, c.y + sin(c.el) * d, cos(c.yaw) * cos(c.el) * d); k.lookAt(0, c.y, 0); }
  to(d, o, e = ease.io) { const a = { ...this.cam }; this.tw(d, k => { for (const n in o) this.cam[n] = lerp(a[n], o[n], k); }, { ease: e }); }
  wave(k = 1) { const w = this.fl.material.uniforms.w; this.tw(1.3 * k, q => { w.value = q * 15 * k; }, { ease: ease.out, done: () => { w.value = 0; } }); }

  /* 1. приліт: з глибини, з обертом і слідом; удар об підлогу */
  fly() {
    this.later = []; const r = this.ch.root, p0 = r.position.clone();
    this.tw(1.05, k => { r.position.set(lerp(p0.x, 0, k), lerp(p0.y, .9, k) + sin(k * PI) * .6, lerp(p0.z, 0, k)); r.rotation.set((1 - k) * 2.2, (1 - k) * -7.5, (1 - k) * 1.4); }, { ease: t => 1 - Math.pow(1 - t, 2.2), done: () => {
      this.tw(.16, k => { r.position.y = lerp(.9, .32, k); }, { ease: t => t * t, done: () => this.land() }); } });
    this.to(1.05, { el: .3 }, ease.io);
  }
  land() {
    this.phase = 'wait'; const r = this.ch.root; this.stage.shake(.32); this.wave(); this.glow = 2.2; this.o.on('land');
    this.parts.burst(0, .15, 0, 70, [this.c1, this.c2, '#ffffff'], { v: 9, up: 2, s: .12, k: 1.6, g: 14, floor: .06, l: 1.1 }); this.tw(.5, k => { r.scale.set(1 + .12 * (1 - k) * cos(k * 9), 1 - .16 * (1 - k) * cos(k * 9), 1 + .12 * (1 - k) * cos(k * 9)); }, { ease: t => t });
    this.to(2.6, { h: 6.4, w: 5.9, yaw: .3, y: 1.35 }, ease.out); this.tw(.55, () => {}, { done: () => { this.o.on('ready'); this.ready = true; if (this.want) this.open(); } }); this.auto = this.tw(this.o.wait || 3.4, () => {}, { ease: t => t, done: () => this.open() });
  }
  /* 2. засуви, розгін енергії; 3. відкриття */
  open() {
    if (!this.ready) { this.want = true; return; } if (this.phase !== 'wait') return; this.phase = 'charge'; this.o.on('open'); const c = this.ch;
    this.to(1.05, { h: 5.4, w: 5, yaw: 0, el: .26, y: 1.4 }, ease.io); this.tw(1.05, k => { this.charge = k; }, { ease: t => t * t });
    c.latches.forEach((g, i) => this.tw(.22, k => { g.rotation.x = k * 2.3; }, { delay: .18 + i * .24, ease: ease.back, done: () => { this.stage.shake(.08); const x = (i * 2 - 1) * 1.12; this.parts.burst(x, 1.9, 1.7, 16, [this.c2, '#ffffff'], { v: 5, up: 1, s: .07, k: 2.4, g: 9, l: .6 }); } }));
    this.tw(.4, k => { c.lock.rotation.z = k * PI / 3; c.lock.scale.setScalar(1 + .25 * sin(k * PI)); }, { delay: .62 }); this.tw(1.08, () => {}, { ease: t => t, done: () => this.burst() });
  }
  burst() {
    this.phase = 'open'; const c = this.ch, P = this.pow, u = m => m.material.uniforms.k; this.o.on('burst'); this.stage.shake(.4 + .1 * P); this.wave(1.15); this.glow = 3; c.seam.visible = false;
    this.tw(.7, k => { c.lid.rotation.x = -k * 1.95; }, { ease: ease.back }); this.tw(.5, k => { c.inner.emissiveIntensity = k * 1.5; this.in.intensity = k * 60; }); this.tw(1.1, k => { this.in.intensity = lerp(60, 9, k); c.inner.emissiveIntensity = lerp(1.5, .7, k); this.stage.bloom.strength = lerp(.62, .24, k); this.scene.environmentIntensity = lerp(1.05, .62, k); }, { delay: .55, ease: ease.io });
    this.tw(.35, k => { u(this.beam).value = k * 1.5; }); this.tw(1.8, k => { u(this.beam).value = lerp(1.5, .32, k); }, { delay: .7, ease: ease.io }); this.tw(1.1, k => { u(this.rays).value = k * (.55 + .12 * P); u(this.ringA).value = u(this.ringB).value = k; }, { delay: .25 });
    const col = [this.c1, this.c2, '#ffffff', this.c1]; this.parts.burst(0, 1.8, 0, 130 * P | 0, col, { v: 9, up: 7, s: .15, k: 1.5, g: 9, l: 2.2, dr: .6, floor: .06 }); for (let i = 0; i < P * 2; i++) this.tw(.01, () => {}, { delay: .5 + i * .32, done: () => { this.parts.burst(rnd(-3.4, 3.4), rnd(3.2, 6.4), rnd(-2.5, -1), 34, col, { v: 5, s: .11, k: 1.9, g: 4, l: 1, dr: 1.4 }); } });
    // предмет піднімається зі скрині з обертом; скриня відступає вниз
    const it = this.item; it.visible = true; it.scale.setScalar(.01); this.fill.intensity = 0;
    this.tw(1.15, k => { it.position.set(0, lerp(1.1, 4.3, k), lerp(0, .9, k)); it.scale.setScalar(lerp(.12, 1, min(1, k))); this.turn = (1 - k) * -9; this.fill.intensity = k * .9; }, { delay: .22, ease: ease.out, done: () => { this.phase = 'show'; this.o.on('reveal'); } });
    const p = c.root.position, s = c.root; this.tw(1.2, k => { p.set(0, lerp(.32, .1, k), lerp(0, -.9, k)); s.scale.setScalar(lerp(1, .84, k)); }, { delay: .35, ease: ease.io }); this.to(1.35, { h: 10.8, w: 6.2, y: 2.4, el: .13, yaw: 0 }, ease.io);
  }
  update(dt, t) {
    this.t = t; this.u.t.value = t; const c = this.ch, r = c.root, fl = this.phase === 'fly', q = this.charge, open = this.phase === 'open' || this.phase === 'show'; this.place();
    if (fl && t > .06 && !this.sang) { this.sang = true; this.o.on('fly', t); }   // після прогріву шейдерів, щоб звук не випереджав картинку
    if (fl) { const p = r.position; for (let i = 0; i < 4; i++) this.parts.add(p.x + rnd(-1.6, 1.6), p.y + rnd(0, 1.5), p.z - 1, { vx: rnd(-1, 1), vy: rnd(-1, 1), vz: -4, l: rnd(.3, .8), s: rnd(.05, .16), color: Math.random() < .6 ? this.c1 : this.c2, k: 2 }); }
    if (this.phase === 'wait') { r.position.y = .32 + sin(t * 2.4) * .05; r.rotation.set(0, damp(r.rotation.y, 0, 5, dt), 0); }
    if (this.phase === 'charge') { const a = q * .06; r.position.set(rnd(-a, a), .32 + rnd(-a, a) + q * .12, 0); r.rotation.z = rnd(-a, a) * .5; if (Math.random() < .3 + q) { const w = rnd(TAU), d = rnd(3, 5); this.parts.add(cos(w) * d, rnd(.3, 4), sin(w) * d, { vx: -cos(w) * d * 2.1, vy: rnd(-1, .5), vz: -sin(w) * d * 2.1, l: .45, s: .09, color: this.c2, k: 2.4 }); } } else if (open) r.rotation.set(0, 0, 0);
    // пульс неону
    this.glow = damp(this.glow, open ? .95 : .75 + q * 2.4 + sin(t * 4) * .18, 4, dt); c.neon.color.copy(c.base.n).multiplyScalar(this.glow); c.neon2.color.copy(c.base.n2).multiplyScalar(this.glow); c.mk.material.color.copy(c.base.n).multiplyScalar(.6 + this.glow * .5); c.core.color.copy(c.base.n2).multiplyScalar(open ? 2 : .5 + q * 4);
    c.ring.rotation.z += dt * (1 + q * 14); this.fl.material.uniforms.k.value = .22 + q * .5 + (open ? .3 : 0); this.h1.material.color.copy(c.base.n).multiplyScalar(open ? .55 : .1 + q * .5); this.h2.material.color.copy(c.base.n2).multiplyScalar(open ? .32 : 0);
    this.shade.position.set(r.position.x, .012, r.position.z); this.shade.material.opacity = clamp(1.2 - r.position.y * .4, 0, 1); this.rays.quaternion.copy(this.camera.quaternion);
    if (open) { const it = this.item; if (this.phase === 'show') this.turn = damp(this.turn || 0, sin(t * .9) * .42, 2.2, dt); it.rotation.y = this.turn || 0; if (this.phase === 'show') it.position.y = 4.3 + sin(t * 1.7) * .07; this.bot && this.bot.pose(t, this.phase === 'show'); this.ringA.rotation.z = t * .25; this.ringB.rotation.z = -t * .35; if (Math.random() < .25 * this.pow) this.parts.add(rnd(-1.6, 1.6), 1.4, rnd(-1.5, .5), { vy: rnd(1.5, 3.4), vx: rnd(-.3, .3), l: rnd(.9, 1.8), s: rnd(.04, .1), color: Math.random() < .5 ? this.c1 : this.c2, k: 2 }); }
    this.parts.update(dt);
  }
  dispose() { this.dead = true; this.ch.root.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { m.roughnessMap && m.roughnessMap.dispose(); }); }); }
}

let stage = null;
/* рендерер один на всю сесію кабінету: покупок може бути багато, а WebGL-контекстів браузер дає мало */
export function chest(el, o) {
  if (!stage) { const c = document.createElement('canvas'); c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'; el.append(c); stage = new Stage(c); } else el.append(stage.cv);
  const d = new Drop({ on() {}, ...o }); d.scene.environment = stage.env; d.scene.environmentIntensity = 1.05; stage.play(d);
  return { drop: d, stage, open: () => d.open(), destroy() { stage.stop(); stage.cv.remove(); } };
}
