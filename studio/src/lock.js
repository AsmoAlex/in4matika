/* in4 студія: замок 4 рівня. In4Studio.lock(el, { on }) → { destroy() }
   on(подія, n): 'pip' (вогник n = 0…3), 'click' — дужка вискочила, 'gone' — замок розчинився, час показувати картку */
import { THREE, V, sin, cos, PI, TAU, grp, add, emi, halo, canvasTex, noise2, cyl, rb } from './kit.js';
import { Stage, Parts, fit, ease, lerp, damp, rnd } from '../../lab/src/engine.js';

const GOLD = '#ffb81f', LIME = '#c8f53c', BLUE = '#3a5ff0';
class Lock {
  constructor(o) {
    Object.assign(this, { o, t: 0, glow: .25, flare: 0, rayK: 0, spin: 0, jit: 0, later: [] }); this.bloom = [.26, .42, .95];
    const s = this.scene = new THREE.Scene(); s.background = new THREE.Color('#0a1030'); this.camera = new THREE.PerspectiveCamera(28, 1, .5, 90);
    const key = new THREE.DirectionalLight('#fff3dc', 2.7), rim = new THREE.DirectionalLight('#6f8cff', 2.6), rim2 = new THREE.DirectionalLight(LIME, 1.6); key.position.set(-4, 7, 8); rim.position.set(6, 3, -5); rim2.position.set(-6, -2, -4); s.add(key, rim, rim2, new THREE.HemisphereLight('#9fb0ff', '#0a0a20', .8));
    key.userData.sh = key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -4, right: 4, top: 5, bottom: -4, near: 1, far: 24 }); key.shadow.bias = -.0008; key.shadow.normalBias = .03;
    this.u = { t: { value: 0 }, k: { value: 0 } };
    this.rays = add(s, new THREE.PlaneGeometry(34, 34), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.u, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 vUv;uniform float t,k;${noise2}\nvoid main(){vec2 p=vUv-.5;float r=length(p)*2.;float a=t*.06;vec2 d=normalize(p+1e-5),e=mat2(cos(a),sin(a),-sin(a),cos(a))*d,f=mat2(cos(a),-sin(a),sin(a),cos(a))*d;float q=smoothstep(.12,.6,vn(e*5.+3.)*vn(f*9.+17.));vec3 c=mix(vec3(.78,.96,.24),vec3(.23,.37,.94),smoothstep(0.,.55,r));gl_FragColor=vec4(c*(q*1.05+.3)*pow(max(0.,1.-r),2.1)*k,1.);\n#include <colorspace_fragment>\n}` }), 0, 0, -6);
    const L = this.lock = grp(s), m = (c, o) => new THREE.MeshPhysicalMaterial({ color: c, metalness: 1, roughness: .26, clearcoat: .6, clearcoatRoughness: .15, ...o });
    const gold = m(GOLD), deep = m('#c77a08', { roughness: .38 }), steel = m('#aeb9d2', { roughness: .2 }), ink = m('#141829', { metalness: .6, roughness: .42 });
    const B = this.bodyG = grp(L, 0, -.75); add(B, rb(3.3, 2.75, 1.25, .42), gold); add(B, rb(3.46, .34, 1.36, .15), deep, 0, 1.12, 0); add(B, rb(3.46, .34, 1.36, .15), deep, 0, -1.12, 0);
    for (const x of [-1, 1]) { add(B, cyl(.33, .36, .2, 32), deep, x * .95, 1.42, 0); for (const y of [-1, 1]) add(B, new THREE.SphereGeometry(.09, 18, 12), steel, x * 1.45, y * 1.12, .68); }
    // лицьовий щит із четвіркою і чотирма вогниками
    add(B, rb(2.2, 1.72, .16, .3), deep, 0, 0, .62); add(B, rb(2.02, 1.54, .16, .25), ink, 0, 0, .67);
    const four = canvasTex(512, 512, g => { g.font = '900 430px Unbounded,"Arial Black",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText('4', 256, 276); });
    this.num = new THREE.MeshBasicMaterial({ map: four, transparent: true, depthWrite: false, color: LIME }); add(B, new THREE.PlaneGeometry(1.42, 1.42), this.num, 0, .13, .765);
    this.pips = [0, 1, 2, 3].map(i => { const q = emi('#39415f', .6); add(B, new THREE.CapsuleGeometry(.055, .2, 6, 14), q, (i - 1.5) * .42, -.57, .77, 0, 0, PI / 2); return q; });
    // дужка: обертається навколо лівої ніжки
    const S = this.sh = grp(L, -.95, .6), pts = [V(0, -.5, 0), V(0, .62, 0)]; for (let i = 0; i <= 18; i++) { const a = PI - i / 18 * PI; pts.push(V(.95 + cos(a) * .95, .75 + sin(a) * .95, 0)); } pts.push(V(1.9, .62, 0), V(1.9, .02, 0));
    add(S, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, .235, 22), steel); add(S, new THREE.SphereGeometry(.235, 22, 14), steel, 1.9, .02, 0);
    this.h = halo(s, LIME, 9, 0, 0, 0, -1.6); this.parts = new Parts(s, 620); this.fl = new THREE.PointLight('#f4ffc8', 0, 14, 1.4); this.fl.position.set(0, .6, 3); s.add(this.fl);
    L.scale.setScalar(.01); this.run();
  }
  tw(d, f, o) { return this.stage ? this.stage.tween(d, f, o) : this.later.push([d, f, o]); }
  at(t, f) { this.tw(.01, () => {}, { delay: t, done: f }); }
  resize(w, h) { fit(this.camera, 5.6, 6.6, 17, w, h); this.camera.position.set(0, .25, 17); this.camera.lookAt(0, 0, 0); if (this.later) { const l = this.later; this.later = null; l.forEach(a => this.stage.tween(...a)); } }
  run() {
    const L = this.lock, S = this.sh;
    this.tw(.95, k => { L.scale.setScalar(Math.max(.01, k)); }, { delay: .15, ease: ease.back }); this.tw(1.15, k => { this.spin = (1 - k) * -5.2; this.rayK = k * .4; }, { delay: .15, ease: ease.out });
    for (let i = 0; i < 4; i++) this.at(1.3 + i * .27, () => { this.pips[i].color.set(LIME).multiplyScalar(1.7); this.glow = .4 + i * .15; this.flare = .5; this.o.on('pip', i); });
    this.tw(.42, k => { this.jit = k; }, { delay: 2.2, ease: t => t * t }); this.tw(.3, k => { S.position.y = .6 - .1 * k; }, { delay: 2.3 });
    this.at(2.64, () => this.click());
  }
  click() {
    const S = this.sh, L = this.lock; this.jit = 0; this.flare = 2.2; this.o.on('click'); this.stage.shake(.22);
    this.tw(.2, k => { S.position.y = lerp(.5, 1.32, k); }, { ease: ease.back }); this.tw(.55, k => { S.rotation.y = -k * 1.05; }, { delay: .2, ease: ease.back });
    this.tw(.5, k => { this.fl.intensity = (1 - k) * 34; }, { ease: ease.out }); this.tw(.6, k => { this.rayK = lerp(.4, .78, k); }, { ease: ease.out });
    this.parts.burst(.95, .75, .3, 46, [LIME, '#ffffff', GOLD], { v: 7, up: 3, s: .09, k: 2, g: 10, l: .9 });
    this.tw(.34, k => { L.scale.set(1 + .1 * sin(k * PI), 1 - .08 * sin(k * PI), 1); });
    this.tw(.5, k => { this.spin = k * k * 7; L.position.y = k * .5; L.scale.setScalar(Math.max(.001, 1 + .14 * sin(k * PI) - k * k * k)); }, { delay: 1.12, ease: t => t, done: () => this.gone() });
  }
  gone() {
    this.lock.visible = false; this.flare = 3; this.o.on('gone'); this.stage.shake(.3); const c = [LIME, GOLD, '#ffffff', '#f2559b', '#7f9bff'];
    this.parts.burst(0, .5, 0, 230, c, { v: 12, up: 5, s: .15, k: 1.4, g: 8, l: 2.3, dr: .7 }); this.tw(1.6, k => { this.rayK = lerp(.78, .42, k); }, { ease: ease.io });
    for (let i = 0; i < 5; i++) this.at(.5 + i * .4, () => this.parts.burst(rnd(-4, 4), rnd(1, 4), rnd(-3, -1), 34, c, { v: 6, s: .12, k: 1.6, g: 5, l: 1.3, dr: 1.2 }));
  }
  update(dt, t) {
    this.u.t.value = t; this.u.k.value = this.rayK; const L = this.lock, a = this.jit * .035; this.flare = damp(this.flare, 0, 5, dt);
    L.rotation.set(sin(t * 1.3) * .05 + rnd(-a, a), this.spin + sin(t * .9) * .16 * (1 - this.jit), rnd(-a, a) * 1.6); L.position.x = rnd(-a, a);
    this.num.color.set(LIME).multiplyScalar(.55 + this.glow + this.flare * .8); this.h.material.color.set(LIME).multiplyScalar(L.visible ? .12 + this.flare * .22 : this.flare * .25); this.parts.update(dt);
  }
  dispose() { this.dead = true; }
}
let stage = null;
export function lock(el, o) {
  if (!stage) { const c = document.createElement('canvas'); c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'; el.append(c); stage = new Stage(c); } else el.append(stage.cv);
  const d = new Lock({ on() {}, ...o }); d.scene.environment = stage.env; d.scene.environmentIntensity = 1; stage.play(d);
  return { d, stage, destroy() { stage.stop(); stage.cv.remove(); } };
}
