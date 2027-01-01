/* Голем-500: велетенський робот-горила зі звалища. Кінцівки ставить обернена кінематика, тож кулаки й ступні завжди торкаються землі.
   Дивиться вздовж +z. Зріст у плечах ≈ 11. Поза — це набір чисел (POSE), рух — функція від часу. */
import { THREE, RoundedBoxGeometry, glow, neon, rnd, clamp } from '../../lab/src/engine.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const { PI, sin, cos, abs, max, min, acos, atan2, hypot } = Math, TAU = PI * 2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const ACID = '#e6ff1a';

/* ---------- матеріали ---------- */
function canvas(n, f) { const c = document.createElement('canvas'); c.width = c.height = n; f(c.getContext('2d'), n); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; }
function wear(g, n, dark) {
  for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(${dark},${rnd(.03, .1)})`; g.beginPath(); g.ellipse(rnd(n), rnd(n), rnd(20, 90), rnd(10, 40), rnd(3), 0, 7); g.fill(); }
  for (let i = 0; i < 150; i++) { const x = rnd(n), y = rnd(n), s = rnd(1.5, 9) * (Math.random() < .12 ? 2.4 : 1); g.fillStyle = Math.random() < .3 ? '#6b4310' : '#2b2a2c'; g.globalAlpha = rnd(.5, .95); g.beginPath(); for (let k = 0; k < 6; k++) g.lineTo(x + cos(k) * s * rnd(.5, 1.2), y + sin(k) * s * rnd(.4, 1)); g.fill(); }
  g.globalAlpha = 1; for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(255,240,190,${rnd(.15, .5)})`; g.lineWidth = rnd(1, 2); const x = rnd(n), y = rnd(n); g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(-50, 50), y + rnd(-16, 16)); g.stroke(); }
}
function materials() {
  const y = canvas(512, (g, n) => { g.fillStyle = '#ffc60a'; g.fillRect(0, 0, n, n); wear(g, n, '120,60,0'); });
  const h = canvas(512, (g, n) => { g.fillStyle = '#ffc60a'; g.fillRect(0, 0, n, n); g.fillStyle = '#17181d'; for (let i = -2; i < 4; i++) { g.beginPath(); const x = i * n / 2; g.moveTo(x, n); g.lineTo(x + n / 4, n); g.lineTo(x + n / 4 + n, 0); g.lineTo(x + n, 0); g.fill(); } wear(g, n, '90,50,0'); });
  const m = (o) => new THREE.MeshStandardMaterial(o);
  return { y: m({ map: y, metalness: .35, roughness: .48 }), h: m({ map: h, metalness: .35, roughness: .5 }), d: m({ color: '#23262f', metalness: .75, roughness: .46 }), s: m({ color: '#8d93a0', metalness: .9, roughness: .3 }), b: m({ color: '#101218', metalness: .4, roughness: .7 }),
    a: new THREE.MeshBasicMaterial({ color: new THREE.Color(ACID).multiplyScalar(1.5) }) };
}
/* розгортка за напрямком грані: однаковий масштаб подряпин на всіх деталях */
function boxUV(g, k = 5) { const p = g.attributes.position, n = g.attributes.normal, u = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { const x = abs(n.getX(i)), y = abs(n.getY(i)), z = abs(n.getZ(i)), X = p.getX(i), Y = p.getY(i), Z = p.getZ(i); const a = y > x && y > z ? [X, Z] : x > z ? [Z, Y] : [X, Y]; u[i * 2] = a[0] / k; u[i * 2 + 1] = a[1] / k; } g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); return g; }
const flat = g => { const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); return q; };
/* плита з фаскою: t — звуження догори, b — вигин уперед */
function slab(w, h, d, r = .25, t = 0, bend = 0) { const g = flat(new RoundedBoxGeometry(w, h, d, 1, r)), p = g.attributes.position; if (t || bend) { for (let i = 0; i < p.count; i++) { const k = p.getY(i) / h + .5; p.setX(i, p.getX(i) * (1 - t * k)); p.setZ(i, p.getZ(i) * (1 - t * .6 * k) + bend * k * k); } g.computeVertexNormals(); } return g; }
const cyl = (r, R, h, n = 14) => flat(new THREE.CylinderGeometry(r, R, h, n)), tor = (R, r, n = 20, a = TAU) => flat(new THREE.TorusGeometry(R, r, 7, n, a));
const hose = (pts, r = .2) => flat(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), 12, r, 6));

/* кістка: збирає деталі й зливає їх в один меш на матеріал, щоб телефони встигали малювати */
class Bone {
  constructor(par, x = 0, y = 0, z = 0) { this.g = new THREE.Group(); this.g.position.set(x, y, z); par && (par.g || par).add(this.g); this.q = {}; }
  add(m, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { geo.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1))); (this.q[m] = this.q[m] || []).push(geo); return this; }
  bolts(list, r = .14) { list.forEach(([x, y, z, rx = PI / 2, rz = 0]) => this.add('s', cyl(r, r, .16, 6), x, y, z, rx, 0, rz)); return this; }
  bake(M) { for (const k in this.q) { const g = boxUV(mergeGeometries(this.q[k])), m = new THREE.Mesh(g, M[k]); m.castShadow = k !== 'a'; m.receiveShadow = k !== 'a'; this.g.add(m); } this.q = {}; return this; }
}

/* пози: y — висота таза, tilt — нахил тулуба, head — нахил голови, jaw — паща, fl/fr — кулаки [розліт, y, z], ll/lr — ступні [y, z], roll */
const POSE = {
  idle: { y: 4.5, tilt: .5, head: -.3, jaw: .1, fl: [.1, 0, 5.4], fr: [.1, 0, 5], ll: [0, -.6], lr: [0, -1.2], roll: 0 },
  roar: { y: 5.2, tilt: -.06, head: -.35, jaw: 1, fl: [.95, 8, 5], fr: [.95, 8, 5], ll: [0, .8], lr: [0, -1.6], roll: 0 },
  wind: { y: 5.3, tilt: -.16, head: -.1, jaw: .7, fl: [.25, 17.5, 1], fr: [.25, 17.5, 1], ll: [0, 1], lr: [0, -2], roll: 0 },
  slam: { y: 4, tilt: .95, head: -.6, jaw: 1, fl: [0, 0, 9.5], fr: [0, 0, 9.5], ll: [0, -1], lr: [0, -2.4], roll: 0 },
  lift: { y: 5, tilt: -.1, head: -.1, jaw: .5, fl: [.5, 3, 4], fr: [.2, 16.5, 2], ll: [0, .6], lr: [0, -1.4], roll: -.06 },
  toss: { y: 4.3, tilt: .6, head: -.5, jaw: 1, fl: [.5, 2, 3], fr: [0, 3.2, 9.6], ll: [0, 1], lr: [0, -2], roll: .08 },
  fall: { y: 5, tilt: -.5, head: -.7, jaw: 1, fl: [1.2, 13, 2], fr: [1.2, 13, 2], ll: [3, 3], lr: [2.4, 2.4], roll: 0 },
  daze: { y: 3.2, tilt: .78, head: .5, jaw: .55, fl: [.45, 0, 6.5], fr: [.1, 0, 3.4], ll: [0, 1.6], lr: [0, -2.6], roll: .16 }
};
const U = 4.3, F = 6.1, TH = 2.5, SH = 2.3;      // довжини: плече, передпліччя з кулаком, стегно, гомілка зі ступнею

export class Golem {
  constructor() {
    const M = this.M = materials(), R = this.root = new THREE.Group(); this.hips = new Bone(R, 0, 4.5, 0); this.pose = 'idle'; this.run = 0; this.beat = 0; this.cur = JSON.parse(JSON.stringify(POSE.idle)); this.ph = 0; this.core = 1; this.eye = 1; this.hit = 0; this.flying = []; this.plates = []; this.onstep = null;
    // таз
    this.hips.add('d', slab(5, 2, 3.6, .4), 0, 0, 0).add('y', slab(3, 1.8, 1, .2, -.2), 0, -.1, 1.8).add('y', slab(3.2, 1.6, .9, .2), 0, 0, -1.9).bake(M);
    // тулуб
    const t = this.torso = new Bone(this.hips, 0, .6, 0);
    t.add('b', cyl(2, 1.7, 2.2), 0, 1, 0); for (let i = 0; i < 3; i++) t.add('d', tor(1.95 + i * .12, .24), 0, .4 + i * .65, 0, PI / 2);
    t.add('d', slab(8.2, 5.4, 4.8, .8, -.14), 0, 4.5, 0).add('d', slab(9.6, 2.2, 3.4, .6), 0, 6.6, -.2);
    t.add('y', slab(7, 2, 1.4, .3, .1), 0, 7.4, 1.2, -.3).add('y', slab(5.2, 3, 1.3, .3), 0, 5.4, -2.6, .1).add('h', slab(5, 1.1, 1.4, .2), 0, 7.7, -1.5, .3);
    t.add('y', slab(2.1, 2.6, 1.1, .25, .2), -2.9, 2.6, 2.1, .2, -.35).add('y', slab(2.1, 2.6, 1.1, .25, .2), 2.9, 2.6, 2.1, .2, .35);
    t.add('s', tor(1.75, .34, 26), 0, 3.5, 2.75).add('d', cyl(2.05, 2.25, .9, 20), 0, 3.5, 2.3, PI / 2); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; t.add('s', cyl(.17, .17, .3, 6), cos(a) * 1.78, 3.5 + sin(a) * 1.78, 3.05, PI / 2); }
    [-1, 1].forEach(s => { t.add('b', hose([[s * 1.7, 2.6, 2.7], [s * 3.4, 1.5, 2.4], [s * 3.9, 3, .6], [s * 4, 5, -1]], .26)).add('b', hose([[s * 1, 7.4, -2], [s * 2, 9, -2.4], [s * 3, 8.6, -2.6]], .22)).add('d', hose([[s * 2, 7.9, 1.4], [s * 2.5, 8.3, 2.8], [s * 1.6, 7, 3.6]], .24));
      // баки з кислотою на спині
      t.add('d', cyl(1.45, 1.45, .5), s * 2.9, 7.7, -2.7).add('d', cyl(1.45, 1.3, .5), s * 2.9, 10.4, -2.7).add('a', cyl(1.18, 1.18, 2.3), s * 2.9, 9.05, -2.7); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .4; t.add('s', cyl(.13, .13, 2.5, 6), s * 2.9 + cos(a) * 1.36, 9.05, -2.7 + sin(a) * 1.36); } });
    [[-.75, 3.2], [.2, 4], [1.05, 2.8]].forEach(([x, h]) => t.add('d', cyl(.4, .46, h, 10), x, 8 + h / 2, -2.2, -.12).add('s', tor(.43, .1, 12), x, 8 + h, -2.2 - h * .06, PI / 2 - .12));
    t.bolts([[-2.9, 3.4, 2.75], [2.9, 3.4, 2.75], [-3, 7.9, 1.9], [3, 7.9, 1.9]]).bake(M);
    // реактор
    this.coreM = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, k: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float t,k;varying vec2 u;float b(vec2 p,vec2 c,float r){return smoothstep(r,r*.72,length(p-c))-smoothstep(r*.72,r*.5,length(p-c))*.6;}void main(){float r=length(u),lv=.1+.07*sin(u.x*5.+t*2.)+.05*sin(u.x*9.-t*3.);float w=smoothstep(.03,-.03,u.y-lv-.35);vec3 c=mix(vec3(.13,.16,.01),vec3(.78,.95,.04),w*(.75+.35*(1.-r)));for(int i=0;i<7;i++){float f=float(i);vec2 p=vec2(sin(f*2.4)*.62,fract(f*.37+t*(.16+.05*f))*1.7-1.);c+=vec3(1.,1.,.45)*b(u,p,.07+.035*mod(f,3.))*w;}c+=vec3(1.,1.,.5)*pow(max(0.,1.-length(u-vec2(-.35,.45))*1.9),2.)*.5;gl_FragColor=vec4(c*(.35+k*1.15),1.);}` });
    const core = new THREE.Mesh(new THREE.CircleGeometry(1.6, 32), this.coreM); core.position.set(0, 3.5, 2.95); t.g.add(core); this.coreG = glow(ACID, 9, .5); this.coreG.position.set(0, 3.5, 3.6); t.g.add(this.coreG);
    // голова
    const H = this.head = new Bone(t, 0, 6.9, 2.9);
    H.add('b', cyl(1, 1.2, 1.4), 0, -.2, -.7, .9).add('d', slab(2.7, 2, 2.5, .45, .16), 0, .75, .2).add('y', slab(2.5, .9, 2.5, .3, .22), 0, 1.65, .1).add('h', slab(.7, .35, 2.3, .1), 0, 2.12, .1).add('b', slab(2.75, .75, .5, .15), 0, .95, 1.35).add('y', slab(2.9, .4, .8, .14), 0, 1.42, 1.35, .28);
    [-1, 1].forEach(s => H.add('d', cyl(.55, .55, .5, 12), s * 1.5, .6, 0, 0, 0, PI / 2).add('s', cyl(.28, .28, .6, 8), s * 1.55, .6, 0, 0, 0, PI / 2)); for (let i = 0; i < 5; i++) H.add('s', slab(.36, .5, .36, .06, -.3), (i - 2) * .44, .22, 1.42 - abs(i - 2) * .07); H.bake(M);
    this.eyeM = new THREE.MeshBasicMaterial({ color: '#fff' }); this.eyes = [-1, 1].map(s => { const e = new THREE.Mesh(slab(.78, .2, .12, .04), this.eyeM); e.position.set(s * .6, .98, 1.62); e.rotation.z = s * .3; H.g.add(e); const g = glow(ACID, 2.6, .7); g.position.set(s * .6, .98, 1.9); H.g.add(g); return g; });
    const J = this.jaw = new Bone(H, 0, 0, -.3); J.add('d', slab(2.6, .9, 2.3, .28, -.1), 0, -.35, .8).add('y', slab(2, .7, .4, .15), 0, -.42, 2).add('a', slab(1.7, .1, 1.5, .04), 0, .1, .8); for (let i = 0; i < 5; i++) J.add('s', slab(.4, .5, .36, .06, .3), (i - 2) * .45, .12, 1.8 - abs(i - 2) * .06); J.bake(M);
    // руки
    this.arms = [-1, 1].map(s => {
      const a = new Bone(t, s * 5.1, 6.4, .3); a.add('d', flat(new THREE.SphereGeometry(1.7, 14, 10)), 0, 0, 0).add('d', slab(2.1, 3.6, 2.1, .4), 0, -2.2, 0).add('s', cyl(.34, .34, 3.4, 10), s * 1.05, -2.4, .9).add('s', cyl(.34, .34, 3.4, 10), -s * .9, -2.4, 1).add('d', cyl(.52, .52, 1.7, 10), s * 1.05, -1.5, .9).add('d', cyl(.52, .52, 1.7, 10), -s * .9, -1.5, 1).add('b', hose([[0, .6, -1.4], [s * .4, -1.6, -2.1], [0, -4, -1.5]], .3)).bake(M);
      const p = new Bone(a, s * .55, .55, 0); p.add('y', slab(4.3, 2.3, 4.6, .5, .2), 0, .35, 0, 0, 0, -s * .22).add('h', slab(3.9, 1.9, 4, .35, -.1), s * .5, -1.2, 0, 0, 0, -s * .14).bolts([[s * 1, .5, 2.15], [-s * 1, .8, 2.1], [s * .6, -1.2, 2.05]]).bake(M);
      const f = new Bone(a, 0, -U, 0); f.add('d', cyl(1.05, 1.05, 2.5, 14), 0, 0, 0, 0, 0, PI / 2).add('s', cyl(.55, .55, 2.8, 10), 0, 0, 0, 0, 0, PI / 2).add('d', slab(2.7, 4.2, 2.7, .4), 0, -2, 0).add('b', hose([[s * 1, .2, -1.1], [s * 1.9, -1.4, -1.8], [s * 1.4, -3, -1.5]], .26)).add('a', cyl(.4, .4, 1.9, 10), -s * 1.75, -1.5, .7).add('s', cyl(.5, .5, .25, 10), -s * 1.75, -.5, .7).add('s', cyl(.5, .5, .25, 10), -s * 1.75, -2.5, .7);
      f.add('d', slab(3.5, 1.5, 3.4, .35), 0, -4.5, .1).add('y', slab(3.8, 1.1, 3.2, .3), 0, -4.25, -.1); for (let i = 0; i < 4; i++) f.add('b', slab(.86, 1.5, 1.5, .2), (i - 1.5) * .95, -5.3, 1).add('d', slab(.8, 1.3, 1.6, .2), (i - 1.5) * .95, -5.35, -.2).add('y', slab(.84, .7, .5, .14), (i - 1.5) * .95, -4.75, 1.72); f.add('b', slab(1.1, 1.3, 1.9, .25), -s * 1.95, -4.9, .9, 0, s * .3).bake(M);
      const q = new Bone(f, 0, -2, 0); q.add('y', slab(4.1, 2.6, 4, .45, -.16), s * .25, .6, -.1).add('h', slab(4.3, 1.5, 4.2, .35), s * .2, -1.1, -.1).bolts([[s * 1.3, .9, 1.9], [-s * 1, .9, 1.9], [s * 1.5, -1.1, 2], [-s * 1.2, -1.1, 2]]).bake(M);
      this.plates.push(['sh' + s, p], ['fa' + s, q]); return { a, f, s, p: V() };
    });
    // нагрудні плити, які відлітають
    [-1, 1].forEach(s => { const c = new Bone(t, s * 2.5, 6, 2.7); c.add('y', slab(3.4, 2.3, 1.1, .3, .12), 0, 0, 0, -.12, s * .28, s * .1).bolts([[s * 1, .5, .55], [-s * .8, .6, .6], [s * 1, -.6, .6]]).bake(M); this.plates.push(['ch' + s, c]); });
    // ноги
    this.legs = [-1, 1].map(s => {
      const a = new Bone(this.hips, s * 2.3, -.5, 0); a.add('d', flat(new THREE.SphereGeometry(1.25, 12, 8)), 0, 0, 0).add('d', slab(1.9, 2.6, 2, .35), 0, -1.2, 0).add('y', slab(2.6, 2.1, 2.6, .4, -.1), s * .25, -.9, .2).bake(M);
      const f = new Bone(a, 0, -TH, 0); f.add('s', cyl(.8, .8, 2, 12), 0, 0, 0, 0, 0, PI / 2).add('d', slab(1.9, 1.8, 2, .3), 0, -.9, -.1).add('h', slab(2.5, 1.5, 2.3, .3, .1), 0, -.8, .35).bake(M);
      const k = new Bone(f, 0, -SH + .7, 0); k.add('y', slab(2.7, 1, 2.6, .3, .15), 0, -.05, .2).add('b', slab(2.9, .5, 3.6, .16), 0, -.45, .5); for (let i = 0; i < 3; i++) k.add('d', slab(.82, .8, 1.1, .2), (i - 1) * .95, -.28, 1.9); k.bake(M); return { a, f, k, s, p: V() };
    });
    this.order = ['sh-1', 'ch1', 'fa1', 'ch-1', 'sh1', 'fa-1'];
  }
  /* два суглоби у вертикальній площині: з точки (py, pz) дотягнутися до (ty, tz); dir — куди згинається суглоб */
  ik(py, pz, ty, tz, A, B, dir) { const y = ty - py, z = tz - pz, d = clamp(hypot(y, z), abs(A - B) + .15, A + B - .03), base = -atan2(z, -y), c = acos(clamp((A * A + d * d - B * B) / (2 * A * d), -1, 1)), a = base + dir * c, ey = -cos(a) * A, ez = -sin(a) * A, k = d / (hypot(y, z) || 1); return [a, -atan2(z * k - ez, -(y * k - ey))]; }
  apply(c) {
    this.hips.g.position.y = c.y; this.hips.g.rotation.z = c.roll; this.torso.g.rotation.x = c.tilt; this.head.g.rotation.x = c.head - c.tilt * .55; this.jaw.g.rotation.x = c.jaw * .55; const T = c.tilt;
    this.arms.forEach((m, i) => { const q = i ? c.fr : c.fl, sy = c.y + .6 + 6.4 * cos(T) - .3 * sin(T), sz = 6.4 * sin(T) + .3 * cos(T), sp = cos(q[0]), [a, b] = this.ik(sy, sz, q[1] + .1, q[2], U * (sp * .3 + .7), F * (sp * .3 + .7), 1); m.a.g.rotation.set(a - T, 0, 0); m.a.g.rotation.z = m.s * q[0]; m.a.g.rotation.order = 'ZXY'; m.f.g.rotation.x = b - a; });
    this.legs.forEach((m, i) => { const q = i ? c.lr : c.ll, [a, b] = this.ik(c.y - .5, 0, q[0], q[1], TH, SH + .2, -1); m.a.g.rotation.x = a; m.f.g.rotation.x = b - a; m.k.g.rotation.x = -b * .85; });
  }
  /* галоп: кулаки б'ють майже разом, задні лапи підтягуються слідом */
  gallop(p) {
    const limb = (o, cz, R, H) => { const s = ((p + o) % 1 + 1) % 1; if (s < .42) return [0, cz + R - 2 * R * s / .42]; const k = (s - .42) / .58; return [sin(k * PI) * H, cz - R + 2 * R * (k * k * (3 - 2 * k))]; }, a = limb(0, 4.6, 5, 4.2), b = limb(-.13, 4.6, 5, 4.2), l = limb(-.55, .3, 2.5, 1.6), r = limb(-.64, .3, 2.5, 1.6), w = p * TAU;
    return { y: 4.5 + sin(w + 2.4) * .75, tilt: .66 + sin(w + .6) * .22, head: -.5 - sin(w + .6) * .1, jaw: .35 + .3 * max(0, sin(w)), fl: [.14, ...a], fr: [.14, ...b], ll: l, lr: r, roll: sin(w) * .045 };
  }
  /* зняти наступну плиту: вона відлітає */
  strip(scene) { const id = this.order.shift(); if (!id) return null; const b = this.plates.find(p => p[0] === id)[1].g, p = b.getWorldPosition(V()), q = b.getWorldQuaternion(new THREE.Quaternion()); scene.add(b); b.position.copy(p); b.quaternion.copy(q); this.flying.push({ b, v: V(sin(p.x) * 2 + Math.sign(p.x || 1) * rnd(5, 9), rnd(10, 15), rnd(-4, 2)), w: V(rnd(-6, 6), rnd(-6, 6), rnd(-6, 6)), t: 0 }); return p; }
  at(k, v = V()) { return k === 'core' ? v.set(0, 3.5, 3.6).applyMatrix4(this.torso.g.matrixWorld) : k === 'mouth' ? v.set(0, 0, 2).applyMatrix4(this.head.g.matrixWorld) : k === 'stack' ? v.set(.2, 12.2, -2.6).applyMatrix4(this.torso.g.matrixWorld) : v.set(0, -F + .2, .4).applyMatrix4(this.arms[k === 'fl' ? 0 : 1].f.g.matrixWorld); }
  update(dt, t, scroll = 0) {
    const g = POSE[this.pose] || POSE.idle, c = this.cur, old = this.ph; let to = g;
    if (this.run > 0) { this.ph += dt * (1.5 + this.run * .35); const q = this.gallop(this.ph), mix = (a, b) => a + (b - a) * min(1, this.run); to = { y: mix(g.y, q.y), tilt: mix(g.tilt, q.tilt), head: mix(g.head, q.head), jaw: max(g.jaw, q.jaw), fl: g.fl.map((v, i) => mix(v, q.fl[i])), fr: g.fr.map((v, i) => mix(v, q.fr[i])), ll: g.ll.map((v, i) => mix(v, q.ll[i])), lr: g.lr.map((v, i) => mix(v, q.lr[i])), roll: mix(g.roll, q.roll) }; if (this.onstep && Math.floor(this.ph) !== Math.floor(old)) this.onstep(); }
    else if (this.beat > 0) { const s = sin(t * 13), a = s > 0 ? s : 0, b = s < 0 ? -s : 0; to = { ...g, fl: [.75 - a * .2, 7.6 - a * .4, 7.2 - a * 2.6], fr: [.75 - b * .2, 7.6 - b * .4, 7.2 - b * 2.6], roll: s * .05 }; }
    else to = { ...g, y: g.y + sin(t * 1.7) * .1, tilt: g.tilt + sin(t * 1.7 + .6) * .025 };
    const k = 1 - Math.exp(-dt * (this.speed || (this.run > 0 ? 26 : 9))), L = (a, b) => a + (b - a) * k; for (const n of ['y', 'tilt', 'head', 'jaw', 'roll']) c[n] = L(c[n], to[n]); for (const n of ['fl', 'fr', 'll', 'lr']) c[n] = c[n].map((v, i) => L(v, to[n][i]));
    this.hit = max(0, this.hit - dt * 3); const j = this.hit * .12; this.apply({ ...c, tilt: c.tilt - this.hit * .3, roll: c.roll + sin(t * 50) * j }); this.root.updateMatrixWorld();
    this.coreM.uniforms.t.value = t; const pulse = this.core * (.85 + .15 * sin(t * 5)) + this.hit * 1.2; this.coreM.uniforms.k.value = pulse; this.coreG.material.opacity = .42 * pulse; this.eyeM.color.set(ACID).multiplyScalar(.5 + this.eye * 2); this.eyes.forEach(e => { e.material.opacity = .75 * this.eye; });
    for (let i = this.flying.length - 1; i >= 0; i--) { const f = this.flying[i]; f.t += dt; f.v.y -= 26 * dt; f.b.position.addScaledVector(f.v, dt); f.b.position.z -= scroll * dt * .7; f.b.rotation.x += f.w.x * dt; f.b.rotation.y += f.w.y * dt; f.b.rotation.z += f.w.z * dt; if (f.b.position.y < .8 && f.v.y < 0) { f.v.y *= -.35; f.v.x *= .6; f.w.multiplyScalar(.5); f.b.position.y = .8; } if (f.t > 4) { f.b.removeFromParent(); this.flying.splice(i, 1); } }
  }
}
