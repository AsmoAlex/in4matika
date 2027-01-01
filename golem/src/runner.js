/* Робот учня, навчений бігати. Ноги в robot.js — прості кубики, тож тут збираємо все, що нижче колін (і черевики костюмів), у дві групи й махаємо ними. */
import { THREE, robot, myAvatar } from '../../lab/src/engine.js';
const { PI, sin, cos, abs, max } = Math;
export class Runner {
  constructor(h = 3.3) {
    const b = this.b = robot({ ...myAvatar(), ...(window.__bot || {}) }, h); this.root = b.root; this.emo0 = b.o.emotion; this.legs = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * 1.9, 4.2, 0); b.rig.add(g); return g; });
    const bx = new THREE.Box3(); [...b.rig.children].forEach(o => { if (!o.isMesh || o.isInstancedMesh || this.legs.includes(o)) return; o.updateMatrix(); if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); bx.copy(o.geometry.boundingBox).applyMatrix4(o.matrix); const mid = (bx.min.x + bx.max.x) / 2; if (bx.max.y > 4.6 || bx.max.x - bx.min.x > 4.2 || abs(mid) < .6) return; const g = this.legs[mid > 0 ? 1 : 0]; g.add(o); o.position.sub(g.position); });
    const m = this.shm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: .5 }, hit: { value: 0 }, t: { value: 0 }, c: { value: new THREE.Color('#ffd21a') } }, vertexShader: 'varying vec3 n,e,p;void main(){p=position;vec4 q=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-q.xyz);gl_Position=projectionMatrix*q;}', fragmentShader: 'uniform float k,hit,t;uniform vec3 c;varying vec3 n,e,p;void main(){float f=pow(1.-abs(dot(n,e)),2.6);vec2 q=vec2(atan(p.x,p.z)*4.,p.y*3.2);q.x+=mod(floor(q.y),2.)*.5;vec2 g=abs(fract(q)-.5);float h=smoothstep(.40,.49,max(g.x,g.y));float w=.5+.5*sin(p.y*5.-t*6.);gl_FragColor=vec4(c*(f*1.1+h*(.10+.16*w)+hit*(.5+h*1.6))*(k+hit),1.);}' });
    this.shield = new THREE.Mesh(new THREE.SphereGeometry(h * .66, 24, 16), m); this.shield.position.y = h * .5; this.ph = 0; this.v = 1; this.lean = 0; this.trip = 0; this.hop = 0; this.hold = 0; this.g = new THREE.Group(); this.g.add(b.root, this.shield);
  }
  /* нові емоції є лише разом з robot-new.js */
  emo(e) { const E = window.In4Robot.EMOTIONS; e = e || this.emo0; if (E[e] && this.b.o.emotion !== e) this.b.set({ emotion: e }); }
  /* озирнутися: голова на 180°, переляк на екрані й назад */
  look(d = 1.15, e = 'shock') { if (this.lk > 0) return; this.lk = this.lkT = d; this.emo(e); }
  update(dt, t) {
    const b = this.b, r = b.rig; this.ph += dt * 15.5 * this.v; const p = this.ph, v = this.v; b.pose(t); this.trip = max(0, this.trip - dt * 1.5); this.air = this.air || 0; this.sl = this.sl || 0;
    if (v > .05) { const s = sin(p) * v; this.legs.forEach((g, i) => { const q = sin(p + (i ? PI : 0)); g.rotation.x = -q * 1.05 * v; g.position.y = 4.2 + max(0, cos(p + (i ? PI : 0))) * 1 * v; }); b.arms[0].rotation.set(s * 1.25, 0, -.18); b.arms[1].rotation.set(-s * 1.25, 0, .18); r.position.y = abs(cos(p)) * 1.1 * v; r.rotation.x = .2 * v; r.rotation.z = -this.lean * .3; r.rotation.y = s * .1 + this.lean * .35; b.head.rotation.x = -.12 * v; } else { this.legs.forEach(g => { g.rotation.x = 0; g.position.y = 4.2; }); r.rotation.x = 0; b.head.rotation.x = 0; }
    if (this.air > 0) { const k = this.air; this.legs.forEach((g, i) => { g.rotation.x = g.rotation.x * (1 - k) + (i ? -.9 : .5) * k; }); b.arms[0].rotation.set(-2.5 * k, 0, -.5 * k); b.arms[1].rotation.set(-2.5 * k, 0, .5 * k); r.position.y *= 1 - k; r.rotation.x = .1; }
    r.position.z = 0; if (this.sl > 0) { const k = this.sl; r.rotation.x = r.rotation.x * (1 - k) - 1.28 * k; r.position.y = r.position.y * (1 - k) + 2.6 * k; r.position.z = 5 * k; this.legs.forEach((g, i) => { g.rotation.x = g.rotation.x * (1 - k) + (i ? -.25 : .1) * k; }); b.arms[0].rotation.set(-.6 * k, 0, -1.1 * k); b.arms[1].rotation.set(-.6 * k, 0, 1.1 * k); b.head.rotation.x = .55 * k; }
    if (this.trip > 0) { const k = sin(this.trip * PI); r.rotation.x += k * .55; b.arms[0].rotation.x = -2.6 * k; b.arms[1].rotation.x = -2.6 * k; r.rotation.z += sin(t * 30) * .12 * k; }
    this.lk = max(0, (this.lk || 0) - dt); { const k = this.lk > 0 ? this.lk / this.lkT : 0, q = k > .78 ? (1 - k) / .22 : k > .24 ? 1 : k / .24, e = q * q * (3 - 2 * q); b.head.rotation.y = PI * e; if (e > 0) { b.head.rotation.x = .05; r.rotation.y *= 1 - e; } if (this.lk <= 0 && this.was) this.emo(); this.was = this.lk > 0; }
    this.root.position.y = this.hop; this.shm.uniforms.t.value = t; this.shm.uniforms.hit.value = max(0, this.shm.uniforms.hit.value - dt * 1.9);
  }
}
