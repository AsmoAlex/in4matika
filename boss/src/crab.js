/* КРАБ-404 — бос першого модуля. Модель складена з примітивів, геометрія зливається за матеріалами в межах кожної рухомої частини.
   Пошкодження: hurt(0…1) — тріщини світяться дедалі сильніше, панелі, шипи, ракетниця й клешня відпадають. */
import { THREE, RoundedBoxGeometry, damp, clamp, rnd } from '../../lab/src/engine.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const { PI, sin, cos, abs, max, min, sqrt } = Math, TAU = PI * 2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler();
const NOISE = `float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;

/* метал із потертостями та розжареними тріщинами */
function skin(U, color, o, wear, crack) {
  const m = new THREE.MeshStandardMaterial({ color, ...o });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO;uniform float uD,uT,uB;${NOISE}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nfloat w0=n3(vO*1.3),w1=n3(vO*vec3(16.,3.2,16.)),w2=n3(vO*9.);float wr=smoothstep(.66,.80,w0*.34+w1*.36+w2*.36+uD*.10)*${wear.toFixed(2)};diffuseColor.rgb=mix(diffuseColor.rgb*(.82+w2*.3),vec3(.16,.15,.16),wr);roughnessFactor=clamp(roughnessFactor+wr*.35+(w2-.5)*.14,.08,1.);diffuseColor.rgb*=1.-.55*smoothstep(.45,.9,w0)*uD;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n{float a=n3(vO*.85+7.),b=n3(vO*2.1+3.);float l=min(abs(a-.5),abs(b-.5)*.8);float z=n3(vO*.55+11.);float k=(smoothstep(.022,.0,l)+.22*smoothstep(.09,.0,l))*smoothstep(.98-uD*.62,1.10-uD*.62,z+.22)*${crack.toFixed(2)};totalEmissiveRadiance+=vec3(3.2,.75,.12)*k*(.75+.25*sin(uT*7.+vO.x*2.))*step(.02,uD);totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.12,.05)*uB*(.13+.12*sin(uT*5.+vO.y));}`); };
  m.customProgramCacheKey = () => 'crab' + wear + '_' + crack; return m;
}
/* накопичувач геометрії */
class Bag {
  constructor() { this.m = new Map(); }
  add(geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) { let g = geo.index ? geo.toNonIndexed() : geo.clone(); g.deleteAttribute('uv'); if (mat.flatShading) g.computeVertexNormals(); g.applyMatrix4(M4.compose(V(x, y, z), Q.setFromEuler(EU.set(rx, ry, rz)), V(sx, sy, sz))); if (!this.m.has(mat)) this.m.set(mat, []); this.m.get(mat).push(g); return this; }
  box(m, w, h, d, x, y, z, rx, ry, rz, r = .16) { return this.add(new RoundedBoxGeometry(w, h, d, 2, min(r, w * .4, h * .4, d * .4)), m, x, y, z, rx, ry, rz); }
  cyl(m, r1, r2, h, x, y, z, rx, ry, rz, n = 20) { return this.add(new THREE.CylinderGeometry(r1, r2, h, n), m, x, y, z, rx, ry, rz); }
  sph(m, r, x, y, z, sx, sy, sz) { return this.add(new THREE.SphereGeometry(r, 24, 16), m, x, y, z, 0, 0, 0, sx, sy, sz); }
  tor(m, R, r, x, y, z, rx, ry, rz) { return this.add(new THREE.TorusGeometry(R, r, 8, 28), m, x, y, z, rx, ry, rz); }
  into(g) { this.m.forEach((l, mat) => { const o = new THREE.Mesh(mergeGeometries(l), mat); o.castShadow = !mat.isMeshBasicMaterial; o.receiveShadow = o.castShadow; g.add(o); }); return g; }
}
const dome = (x, z) => { const r = min(1, sqrt((x / 9) ** 2 + (z / 6.6) ** 2)); return 4.1 * (1 - r ** 2.5); };
/* броньована панель панцира: шестикутник, натягнутий на купол, з фаскою */
function plate(cx, cz, R, lift) {
  const lim = (x, z) => { const r = sqrt((x / 9) ** 2 + (z / 6.6) ** 2); return r > 1 ? [x / r, z / r] : [x, z]; }, ring = (k, h) => Array.from({ length: 6 }, (_, i) => { const a = i / 6 * TAU + PI / 6, [x, z] = lim(cx + cos(a) * R * k, cz + sin(a) * R * k); return V(x, dome(x, z) + h, z); });
  const a = ring(.965, -.25), b = ring(.965, lift * .55), c = ring(.84, lift), m = c.reduce((s, q) => s.add(q), V()).multiplyScalar(1 / 6); m.y += .1; const p = [], t = (...v) => v.forEach(q => p.push(q.x, q.y, q.z));
  for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; t(m, c[j], c[i]); t(c[i], c[j], b[j]); t(c[i], b[j], b[i]); t(b[i], b[j], a[j]); t(b[i], a[j], a[i]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return [g, m];
}
/* палець клешні: серп із зубцями */
function finger(len, w, teeth, th) {
  const s = new THREE.Shape(); s.moveTo(0, -w); s.bezierCurveTo(len * .35, -w * 1.5, len * .85, -w * .9, len, w * .55); const n = teeth; for (let i = 0; i <= n; i++) { const k = 1 - i / n, x = len * k * .95, y = w * (.55 - .5 * sin(k * PI) * .9); s.lineTo(x, y + w * .02); if (i < n) s.lineTo(x - len / n * .32, y + w * .34 * (.6 + k * .4)); } s.lineTo(0, w * .5); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: true, bevelThickness: th * .3, bevelSize: w * .12, bevelSegments: 2, curveSegments: 10 }); g.translate(0, 0, -th / 2); return g;
}

const POSE = { // рука: [поворот плеча, підйом, лікоть, нахил клешні, розкриття]; тіло: [висота, нахил, крен, поворот]
  idle: { L: [-.12, -.3, -2.02, .16, .34], R: [-.12, -.34, -2.02, .2, .42], B: [0, 0, 0, 0] },
  roar: { L: [-.1, .6, -1.1, .5, .6], R: [-.1, .6, -1.1, .5, .6], B: [2, -.24, 0, 0] },
  eyes: { L: [.05, -.5, -1.9, 0, .15], R: [.05, -.5, -1.9, 0, .15], B: [.7, .14, 0, 0] },
  clawL: { L: [.02, .12, -1.62, .05, .42], R: [.1, -.4, -1.9, 0, .15], B: [.4, .02, .05, .22] },
  clawR: { L: [.1, -.4, -1.9, 0, .15], R: [.02, .12, -1.62, .05, .42], B: [.4, .02, -.05, -.22] },
  pods: { L: [.05, -.5, -1.9, .1, .1], R: [.05, -.5, -1.9, .1, .1], B: [-1.6, .3, 0, 0] },
  mouth: { L: [.1, .28, -1.1, .3, .5], R: [.1, .28, -1.1, .3, .5], B: [1.7, -.02, 0, 0] },
  daze: { L: [.05, -.62, -1.7, -.2, .5], R: [.1, -.64, -1.5, -.3, .55], B: [-2.4, .2, .1, .05] },
  low: { L: [-.2, -.5, -1.2, 0, 0], R: [-.2, -.5, -1.2, 0, 0], B: [-3.4, .1, 0, 0] }
};
export class Crab {
  constructor() {
    const U = this.U = { uD: { value: 0 }, uT: { value: 0 }, uB: { value: 0 } };
    const A = this.arm = skin(U, '#b3121c', { metalness: .35, roughness: .34, flatShading: true }, 1, 1), A2 = this.arm2 = skin(U, '#c0161f', { metalness: .35, roughness: .22 }, .9, 1), K = skin(U, '#2b2f38', { metalness: .85, roughness: .42, flatShading: true }, .5, .5), K2 = skin(U, '#15171c', { metalness: .7, roughness: .2 }, .4, .6), S = skin(U, '#6d7480', { metalness: .95, roughness: .34 }, .5, 0), B = skin(U, '#c08a35', { metalness: .95, roughness: .3 }, .4, 0);
    this.neon = new THREE.MeshBasicMaterial({ color: '#fff' }); this.lens = new THREE.MeshBasicMaterial({ color: '#fff' }); this.core = new THREE.MeshBasicMaterial({ color: '#fff' }); this.tip = new THREE.MeshBasicMaterial({ color: '#ff3a1c' }); const N = this.neon, L = this.lens;
    const root = this.root = new THREE.Group(), body = this.body = new THREE.Group(); root.add(body); this.loose = []; this.flying = []; this.gone = {};
    const mk = (f, par = body, x = 0, y = 0, z = 0) => { const g = new THREE.Group(), b = new Bag(); f(b); b.into(g); g.position.set(x, y, z); par.add(g); return g; };

    // корпус під панциром, обід, черевні вентиляції
    mk(b => {
      const ds = new THREE.SphereGeometry(1, 40, 16, 0, TAU, 0, PI / 2), p = ds.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) * 8.8, z = p.getZ(i) * 6.4; p.setXYZ(i, x, dome(x, z) - .22, z); } ds.computeVertexNormals(); b.add(ds, K);
      b.add(new THREE.CylinderGeometry(8.7, 6, 2.2, 12), K, 0, -1, 0, 0, 0, 0, 1, 1, .74); b.add(new THREE.CylinderGeometry(6, 3.6, 2.4, 10), K2, 0, -3.1, .2, 0, 0, 0, 1, 1, .8); b.add(new THREE.CylinderGeometry(3.4, 2.2, 1.3, 8), K, 0, -4.7, .3, 0, 0, 0, 1, 1, .9);
      for (let i = 0; i < 30; i++) { const a = i / 30 * TAU, x = cos(a) * 8.9, z = sin(a) * 6.55; b.box(i % 3 ? K : S, 1.75, .8, .7, x, -.12, z, 0, -a + PI / 2, 0); if (i % 5 === 2) b.cyl(B, .26, .26, .3, x * 1.04, -.12, z * 1.04, PI / 2, 0, -a + PI / 2); }
      for (let i = -3; i <= 3; i++) b.box(N, .3, 1.5, .2, i * 1.15, -3 - abs(i) * .08, 4.72 - abs(i) * .28, .5, i * .14, i * .1, .05);
      [-1, 1].forEach(s => { [0, 1, 2].forEach(i => b.box(S, .28, 2.4, .5, s * (5.4 + i * .55), -1.5, 4 - i * .7, .2, 0, s * .35)); b.cyl(B, .55, .55, .5, s * 5, -2.4, 3.4, PI / 2); });
    });
    // панелі панцира
    this.plates = []; const R = 1.86, dx = R * sqrt(3), dz = R * 1.5; for (let j = -3; j <= 3; j++) for (let i = -4; i <= 4; i++) { const x = i * dx + (j % 2 ? dx / 2 : 0), z = j * dz; if ((x / 9) ** 2 + (z / 6.6) ** 2 > 1.1) continue; const [g, c] = plate(x, z, R, .5 + ((i * 7 + j * 3) % 3) * .06); const q = mk(b => { b.add(g, A); if ((i + j) % 2 === 0) b.box(K2, .7, .12, .24, c.x, c.y + .1, c.z, 0, i * .7, 0, .04); if ((i * 3 + j) % 4 === 0) b.cyl(B, .2, .2, .2, c.x + .8, c.y + .02, c.z + .4); }); q.userData = { c: c.clone(), out: V(x, 6, z).normalize() }; this.plates.push(q); }
    this.plates.sort((a, b) => b.userData.c.z - a.userData.c.z);
    // неонові лінії на панцирі
    [-1, 1].forEach(s => mk(b => { const pts = []; for (let i = 0; i <= 12; i++) { const z = 6 - i * .95, x = s * (2.3 + sin(i * .42) * 1.7); pts.push(V(x, dome(x, z) + .56, z)); } b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, .13, 6), N); }));
    // бічні шипи й антени
    this.spikes = [-1, 1].map(s => mk(b => { [[0, 3], [1.9, 2.1], [-1.9, 2.1]].forEach(([z, l]) => { b.add(new THREE.ConeGeometry(.95, l * 1.25, 4), A, s * (8.8 + l * .5), .05, z, 0, 0, -s * PI / 2, 1, 1, .8); }); }));
    [-1, 1].forEach(s => mk(b => { b.add(new THREE.ConeGeometry(.5, 3, 8), A2, s * 4.4, 3.8, 1.8, -.2, 0, -s * .34); b.cyl(S, .05, .08, 3.4, s * 5.4, 6.7, 1.3, -.2, 0, -s * .34, 6); b.sph(this.tip, .16, s * 5.98, 8.35, .97); }));
    // морда: лінзи, решітки, латунна щелепа, гармата
    this.eyes = []; mk(b => { b.box(K, 9, 2, 2.2, 0, -.9, 5.3, .12, 0, 0, .4); b.box(A, 10, .8, 2.4, 0, .45, 5.35, .28, 0, 0, .3); [-1, 1].forEach(s => { b.cyl(B, .72, .72, .5, s * 1.95, -1.75, 6.25, PI / 2 + .1); for (let i = -1; i < 2; i++) b.box(K2, 1.1, .13, .2, s * 1.95, -1.75 + i * .3, 6.52, 0, 0, 0, .03); }); });
    [[-2.5, -.55, 1], [2.5, -.55, 1], [-4.2, -.8, .66], [4.2, -.8, .66]].forEach(([x, y, k]) => { const g = mk(b => { b.cyl(K2, 1.02 * k, 1.12 * k, 1.1, 0, 0, 0, PI / 2); b.tor(B, .95 * k, .15 * k, 0, 0, .55); b.cyl(L, .62 * k, .62 * k, .2, 0, 0, .5, PI / 2); b.tor(S, .4 * k, .06, 0, 0, .64); }, body, x, y, 6.35 - abs(x) * .16); g.rotation.y = x * .06; const lid = mk(b => b.box(A2, 2.3 * k, .55 * k, .9, 0, .85 * k, .3, 0, 0, 0, .15), g); lid.rotation.z = -Math.sign(x) * -.22; this.eyes.push(g); });
    this.jaw = [-1, 1].map(s => mk(b => { b.box(B, 1.15, 1.9, .9, s * .72, -.55, .2, .1, s * .25, s * .12, .25); b.box(K2, .3, 1.3, .5, s * .72, -.6, .66, .1, s * .25, s * .12, .08); }, body, 0, -1.7, 6.2));
    mk(b => { b.tor(S, 1.05, .22, 0, 0, 0); b.cyl(this.core, .85, .85, .2, 0, 0, -.15, PI / 2); }, body, 0, -2.1, 5.75);
    // ракетниця на спині
    this.pods = [-1, 1].map(s => { const g = mk(b => { b.box(K, 3.2, 2.2, 3.4, 0, 0, 0, 0, 0, 0, .3); b.box(A, 3.4, .5, 3.6, 0, 1.2, 0, 0, 0, 0, .2); for (let i = 0; i < 6; i++) { const x = -1 + (i % 3), y = i < 3 ? .5 : -.5; b.cyl(S, .42, .42, .3, x, y, 1.75, PI / 2); b.add(new THREE.ConeGeometry(.3, .7, 12), this.tip, x, y, 1.75, PI / 2); } }, body, s * 4.6, 4, -2.6); g.rotation.set(-.35, s * .12, 0); return g; });
    // ноги: по три з боку
    this.legs = []; [-1, 1].forEach(s => [2.2, -.8, -3.8].forEach((z, i) => { const h = new THREE.Group(); h.position.set(s * 6.6, -1.6, z); h.scale.set(s * 1.32, 1.06, 1.15); body.add(h); const yaw = [-.42, .05, .5][i]; h.rotation.y = s * yaw;
      mk(b => { b.sph(B, .85, 0, 0, 0); b.box(K, 4.4, 1, 1, 2.2, .75, 0, 0, 0, .36, .3); b.box(A, 3.6, .8, 1.5, 2.5, 1.3, 0, 0, 0, .36, .25); b.cyl(S, .16, .16, 3, 2, .1, .3, 0, 0, PI / 2 + .36, 8); }, h);
      const k = new THREE.Group(); k.position.set(4.3, 1.6, 0); h.add(k); mk(b => { b.cyl(B, .72, .72, 1.5, 0, 0, 0, PI / 2); b.cyl(K2, .45, .45, 1.6, 0, 0, 0, PI / 2); b.box(K, .9, 4.4, .9, .45, -2.3, 0, 0, 0, .18, .25); b.box(A, 1.25, 3.4, 1.5, .95, -2.1, 0, 0, 0, .18, .3); b.box(N, .1, 1.7, .22, 1.62, -2.1, .4, 0, 0, .18, .04); b.cyl(B, .5, .5, 1.2, .85, -4.5, 0, PI / 2); }, k);
      const f = new THREE.Group(); f.position.set(.85, -4.5, 0); k.add(f); mk(b => { b.add(new THREE.ConeGeometry(.62, 4.6, 6), K2, .1, -2.2, 0, PI, 0, .06); b.box(A, .9, 1.9, 1, .3, -1.1, 0, 0, 0, .06, .2); }, f); this.legs.push({ h, k, f, s, i, ph: i * 2.1 + (s > 0 ? 0 : 1) }); }));
    // клешні
    this.arms = {}; [['L', -1, 1.16], ['R', 1, 1]].forEach(([n, s, k]) => { const m = new THREE.Group(); m.scale.x = s; body.add(m); const sh = new THREE.Group(); sh.position.set(5.6, -1.7, 4.2); m.add(sh);
      mk(b => { b.sph(B, 1.05, 0, 0, 0); b.box(K, 3.6, 1.3, 1.4, 1.9, 0, 0, 0, 0, 0, .35); b.sph(A2, 1.75, 3.1, .35, 0, 1.15, .95, 1.05); b.cyl(B, .55, .55, 3.7, 3.1, .1, 0, PI / 2); }, sh);
      const el = new THREE.Group(); el.position.set(4.6, 0, 0); sh.add(el); mk(b => { b.sph(K2, 1.15, 0, 0, 0); b.cyl(S, .8, .95, 1.6, .9, 0, 0, 0, 0, PI / 2); b.tor(B, .95, .18, 1.5, 0, 0, 0, PI / 2); }, el);
      const c = new THREE.Group(); c.position.set(1.7, 0, 0); c.scale.setScalar(k); el.add(c);
      mk(b => { b.sph(A2, 2.35, 1.9, -.1, 0, 1.15, .98, .74); b.box(K2, .55, 3.9, 3.1, 2.7, -.1, 0, 0, 0, .1, .2); b.box(N, 2, .14, .1, 1.2, .2, 1.72, 0, 0, .12, .04); b.box(N, 2, .14, .1, 1.2, .2, -1.72, 0, 0, .12, .04); [-1, 1].forEach(z => { b.cyl(S, 1.05, 1.05, .35, 3.5, .35, z * 1.4, PI / 2); b.tor(B, .82, .14, 3.5, .35, z * 1.6); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; b.box(K, .25, .3, .3, 3.5 + cos(a) * 1.1, .35 + sin(a) * 1.1, z * 1.4, 0, 0, a, .04); } }); b.add(finger(5.4, 1.35, 7, 1.5), A2, 3.2, -1, 0); b.add(finger(5, 1.0, 8, 1.75), K2, 3.4, -.62, 0); }, c);
      const mv = new THREE.Group(); mv.position.set(3.5, .35, 0); c.add(mv); mk(b => { b.add(finger(5.2, 1.15, 8, 1.4), K2, .2, .75, 0, PI, 0, 0); b.box(A2, 2.3, .5, 1.2, 1.5, 1.72, 0, 0, 0, -.1, .2); }, mv);
      const em = new THREE.Object3D(); em.position.set(5.3, 0, 0); c.add(em); this.arms[n] = { m, sh, el, c, mv, em, p: [...POSE.idle[n]] }; });
    root.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
    this.y0 = 8.4; this.b = [0, 0, 0, 0]; this.imp = V(); this.iv = V(); this.pose = 'idle'; this.rate = 3.2; this.hue = new THREE.Color('#b9ff3c'); this.eyeK = 0; this.coreK = .3; this.step = 0; this.dead = false; this.dmg = 0; this.berserk = 0;
  }
  at(n, v = V()) { const q = { eyeL: this.eyes[0], eyeR: this.eyes[1], L: this.arms.L.em, R: this.arms.R.em, podL: this.pods[0], podR: this.pods[1] }[n]; if (n === 'mouth') return this.body.localToWorld(v.set(0, -2.1, 6.6)); if (n === 'core') return this.body.localToWorld(v.set(rnd(-3, 3), rnd(-1.5, 2), 5.6)); return q.getWorldPosition(v); }
  hit(x = 0, k = 1) { this.iv.add(V(x * 2.4 * k, 1.5 * k, -7.5 * k)); this.flash = 1; }
  /* частина відлітає: окремий рух із гравітацією */
  drop(o, v, spin = 4) { if (!o || !o.parent || o.userData.off) return null; const p = o.getWorldPosition(V()); this.root.parent.attach(o); o.userData.off = true; this.flying.push({ o, v: v || V(rnd(-7, 7), rnd(9, 15), rnd(2, 9)), w: V(rnd(-spin, spin), rnd(-spin, spin), rnd(-spin, spin)), t: 0 }); if (o.userData.c) p.copy(o.localToWorld(o.userData.c.clone())); return p; }
  /* k — загальна втрата здоровʼя 0…1; повертає точки, де щось відламалось */
  hurt(k) {
    this.dmg = k; const out = [], G = this.gone, once = (n, at, f) => { if (k >= at && !G[n]) { G[n] = 1; const r = f(); [].concat(r || []).forEach(p => p && out.push(p)); } };
    this.plates.forEach((p, i) => { const at = .1 + ((i * 7) % this.plates.length) / this.plates.length * .85; once('p' + i, at, () => this.drop(p, p.userData.out.clone().multiplyScalar(rnd(7, 12)).add(V(rnd(-3, 3), rnd(4, 8), rnd(2, 7))))); });
    once('sL', .22, () => this.drop(this.spikes[0], V(-9, 10, 4))); once('podR', .42, () => this.drop(this.pods[1], V(8, 13, -3))); once('sR', .5, () => this.drop(this.spikes[1], V(9, 11, 3))); once('eye', .58, () => { this.eyes[3].visible = false; return this.eyes[3].getWorldPosition(V()); });
    once('claw', .78, () => this.drop(this.arms.R.c, V(9, 11, 7), 2.4)); once('podL', .86, () => this.drop(this.pods[0], V(-8, 13, -2))); return out;
  }
  explode() { this.dead = true; const all = [...this.plates, ...this.eyes, ...this.jaw, ...this.pods, ...this.spikes, this.arms.L.c, this.arms.R.c, this.arms.L.sh, this.arms.R.sh, ...this.legs.map(l => l.k), ...this.legs.map(l => l.h)]; all.forEach(o => { if (o.userData.off || !o.parent) return; const p = o.getWorldPosition(V()), d = p.sub(this.body.getWorldPosition(V())).normalize(); this.drop(o, V(d.x * rnd(8, 20), rnd(9, 24), d.z * 6 + rnd(-4, 10)), 6); }); }
  update(dt, t, real) {
    this.U.uT.value = t; this.U.uD.value = damp(this.U.uD.value, this.dmg, 4, real); this.U.uB.value = damp(this.U.uB.value, this.berserk, 2, real);
    // кольори: спокій — лайм, атака — бурштин, лють — червоний
    const c = this.berserk > .5 ? '#ff2a18' : this.eyeK > .15 ? '#ff8a1c' : '#b9ff3c'; this.hue.lerp(new THREE.Color(c), 1 - Math.exp(-5 * real)); const off = this.dead ? 0 : 1, fl = this.dmg > .45 && sin(t * 31) * sin(t * 13) > .72 ? .2 : 1, pu = .8 + .2 * sin(t * (2 + this.berserk * 7));
    this.neon.color.copy(this.hue).multiplyScalar((1.5 + this.berserk * .8) * pu * fl * off + .03); this.lens.color.copy(this.hue).multiplyScalar((1.7 + this.eyeK * 7) * fl * off + .02); this.core.color.set('#ff7a1c').lerp(new THREE.Color('#ffe6b0'), this.coreK * .5).multiplyScalar(.5 + this.coreK * 5 * off);
    if (!this.dead) {
      const P = POSE[this.pose], r = 1 - Math.exp(-this.rate * dt), wob = 1 + this.berserk * 1.4;
      for (const n of ['L', 'R']) { const a = this.arms[n], q = P[n]; for (let i = 0; i < 5; i++) a.p[i] += (q[i] - a.p[i]) * r; const u = n === 'L' ? 0 : 1.7; a.sh.rotation.set(0, a.p[0] + sin(t * .9 + u) * .05 * wob, a.p[1] + sin(t * 1.3 + u) * .05 * wob); a.el.rotation.set(0, a.p[2] + sin(t * 1.1 + u) * .05, a.p[3]); a.mv.rotation.z = a.p[4] - .5 + max(0, sin(t * 2.1 + u * 2)) * .16 * wob; }
      for (let i = 0; i < 4; i++) this.b[i] += (P.B[i] - this.b[i]) * r;
      this.iv.addScaledVector(this.imp, -70 * real); this.iv.multiplyScalar(Math.exp(-7 * real)); this.imp.addScaledVector(this.iv, real);
      const sag = this.dmg * .7; this.body.position.set(this.imp.x + sin(t * .7) * .18, this.y0 + this.b[0] - sag + sin(t * 1.5) * .22 * wob + this.imp.y, this.imp.z); this.body.rotation.set(this.b[1] + this.imp.z * -.05 + sin(t * 1.1) * .012, this.b[3] + sin(t * .5) * .05, this.b[2] + sin(t * .8) * .02 + this.imp.x * -.05 + this.dmg * .035);
      const dy = this.body.position.y - this.y0; this.legs.forEach(l => { if (l.k.userData.off) return; const w = sin(t * 7 + l.ph) * this.step; l.h.rotation.z = -dy * .085 + max(0, w) * .28 + sin(t * 1.5 + l.ph) * .012; l.k.rotation.z = dy * .1 - max(0, w) * .2; l.h.rotation.y = l.s * [-.42, .05, .5][l.i] + cos(t * 7 + l.ph) * .13 * this.step; });
      const jo = this.pose === 'mouth' || this.pose === 'roar' ? 1 : 0; this.jaw.forEach((j, i) => { j.position.x = damp(j.position.x, (i ? 1 : -1) * jo * .85, 6, dt); });
    }
    else { this.fall = (this.fall || 0) - 22 * real; const b = this.body; b.position.y += this.fall * dt; b.rotation.z = damp(b.rotation.z, .24, 1.6, dt); b.rotation.x = damp(b.rotation.x, .16, 1.6, dt); if (b.position.y < 3.6) { b.position.y = 3.6; this.fall *= -.25; if (!this.landed) { this.landed = 1; this.onland && this.onland(); } } }
    for (let i = this.flying.length - 1; i >= 0; i--) { const f = this.flying[i]; f.t += dt; f.v.y -= 26 * dt; f.o.position.addScaledVector(f.v, dt); f.o.rotation.x += f.w.x * dt; f.o.rotation.y += f.w.y * dt; f.o.rotation.z += f.w.z * dt; const p = f.o.userData.c ? f.o.localToWorld(f.o.userData.c.clone()) : f.o.position; if (p.y < .5 && f.v.y < 0) { f.v.y *= -.32; f.v.x *= .6; f.v.z *= .6; f.w.multiplyScalar(.55); f.o.position.y += .5 - p.y; } if (f.t > 9) { f.o.visible = false; f.o.removeFromParent(); this.flying.splice(i, 1); } }
  }
}
