/* Траса: перешкоди, сфери досвіду, Байтси, ворота, промінь. Смуга 0 — ліва на екрані (камера дивиться вздовж +z, тож ліворуч — це +x). */
import { THREE, glow, neon, rbox, rnd, pick, shuffle, textPlane } from '../../lab/src/engine.js';
import { ACID } from './golem.js'; import { TYPES } from './tasks.js';
const { PI, sin, cos, abs, max, min } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const LX = 3.5, lx = i => (1 - i) * LX, TCOL = { int: '#3d9bff', float: '#ff5fae', str: '#a98bff' };
const NO = 90, NC = 36;
export class Course {
  constructor(scene, go) {
    this.s = scene; this.ob = []; this.it = []; this.h = go.M.h; this.d = go.M.d; this.y = go.M.y; this.red = neon('#ff5a2a', 2); this.pm = new THREE.MeshStandardMaterial({ color: '#7a4a2c', roughness: .5, metalness: .5 });
    // сфери: яскраве ядро й рвана електрична оболонка
    this.oa = new THREE.InstancedMesh(new THREE.SphereGeometry(.27, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color('#8feaff').multiplyScalar(1.1), fog: false }), NO); this.ob2 = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.5, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color('#1b9dff'), wireframe: true, transparent: true, opacity: .6, blending: THREE.AdditiveBlending, depthWrite: false }), NO);
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#ffc928'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#d98f00'; g.lineWidth = 7; g.beginPath(); g.arc(64, 64, 50, 0, 7); g.stroke(); g.fillStyle = '#9a5c00'; g.font = '900 72px Unbounded,"Arial Black",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Б', 66, 69); g.fillRect(26, 74, 40, 7); const ct = new THREE.CanvasTexture(c); ct.colorSpace = THREE.SRGBColorSpace; ct.center.set(.5, .5); ct.rotation = PI / 2;
    const cg = new THREE.CylinderGeometry(.66, .66, .16, 26); cg.rotateX(PI / 2); const rim = new THREE.MeshStandardMaterial({ color: '#ffb61a', metalness: .7, roughness: .25, emissive: '#7a4a00' }), fc = new THREE.MeshStandardMaterial({ map: ct, metalness: .4, roughness: .35, emissive: '#6b4300' }); this.oc = new THREE.InstancedMesh(cg, [rim, fc, fc], NC);
    [this.oa, this.ob2, this.oc].forEach(m => { m.frustumCulled = false; m.count = 0; scene.add(m); }); this.o = new THREE.Object3D();
    // промінь: смуга-попередження, що звужується, і сам постріл
    this.tele = [0, 1, 2].map(i => { const a = new THREE.Group(), mk = (w, h, y, rx) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 150), new THREE.MeshBasicMaterial({ color: '#ffe21a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide })); m.rotation.x = -PI / 2; m.position.set(0, y, 62); a.add(m); return m; }; a.position.x = lx(i); a.w = mk(1, 1, .06); a.c = mk(1, 1, .1); a.visible = false; scene.add(a); return a; });
    this.shot = [0, 1].map(() => { const bg = new THREE.CylinderGeometry(1, 1, 170, 18, 1, true); bg.rotateX(PI / 2); const m = new THREE.Mesh(bg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 }, t: { value: 0 } }, vertexShader: 'varying vec3 n,e;varying float z;void main(){z=position.z;vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-p.xyz);gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform float k,t;varying vec3 n,e;varying float z;void main(){float f=abs(dot(n,e));float w=.75+.25*sin(z*1.3-t*70.);gl_FragColor=vec4((vec3(1.,.82,.05)*pow(f,.7)*1.4+vec3(1.,1.,.75)*pow(f,3.)*1.6)*w*k,1.);}' })); m.position.set(0, 1.7, 60); m.visible = false; m.frustumCulled = false; scene.add(m); return m; });
  }
  /* ---------- перешкоди ---------- */
  add(kind, lane, z) {
    const g = new THREE.Group(), x = lane === null ? 0 : lx(lane); g.position.set(x, 0, z); const b = (w, h, d, m, X, Y, Z) => rbox(w, h, d, .1, m, X, Y, Z, g);
    if (kind === 'low') { b(3.1, .85, .5, this.h, 0, 1.05, 0); [-1, 1].forEach(s => { b(.3, 1.1, .9, this.d, s * 1.2, .5, 0); b(.3, .3, .3, this.red, s * 1.35, 1.65, 0).castShadow = false; }); }
    else if (kind === 'high') { [-1, 1].forEach(s => b(.34, 5.6, .5, this.d, s * 1.6, 2.8, 0)); b(3.1, 2.7, .5, this.h, 0, 3.7, 0); b(3.1, .14, .56, this.red, 0, 2.28, 0).castShadow = false; }
    else if (kind === 'pipe') { const p = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, 13.4, 16), this.pm); p.rotation.z = PI / 2; p.position.y = 2.45; p.castShadow = true; g.add(p); [-6.4, -1.75, 1.75, 6.4].forEach(q => { const r = new THREE.Mesh(new THREE.CylinderGeometry(.66, .66, .35, 16), this.d); r.rotation.z = PI / 2; r.position.set(q, 2.45, 0); g.add(r); }); [-6.2, 6.2].forEach(q => b(.6, 2.6, .8, this.d, q, 1.2, 0)); [-3.5, 0, 3.5].forEach(q => { const r = new THREE.Mesh(new THREE.CylinderGeometry(.53, .53, .9, 16), this.h); r.rotation.z = PI / 2; r.position.set(q, 2.45, 0); g.add(r); }); }
    else { b(3.1, 2.5, 4, this.y, 0, 1.25, 1.6); b(3.16, .5, 4.06, this.h, 0, 1.3, 1.6); b(2.7, 1.9, 3.3, this.d, rnd(-.15, .15), 3.4, 1.6); [-1, 1].forEach(s => b(.24, .24, .2, this.red, s * 1.1, 2.1, -.5).castShadow = false); }
    this.s.add(g); this.ob.push({ kind, lane, g, hit: false }); return g;
  }
  put(k, lane, y, z) { if (this.it.length < 150) this.it.push({ k, x: lx(lane), y, z, r: rnd(6) }); }
  line(k, lane, z, n, gap = 2.2, y = 1.3) { for (let i = 0; i < n; i++) this.put(k, lane, y, z + i * gap); }
  /* дуга над перешкодою — саме там, де летить стрибок */
  arc(k, lane, z, n = 5) { for (let i = 0; i < n; i++) { const q = (i / (n - 1) - .5) * 2; this.put(k, lane, 5.3 - 2.4 * q * q, z + q * 4.6); } }
  /* ---------- візерунки: z — місце, hard — скільки смуг перекрито ---------- */
  pattern(id, z) {
    const [a, b, c] = shuffle([0, 1, 2]);
    if (id === 'jump') { [0, 1, 2].forEach(i => this.add('low', i, z)); this.arc('o', a, z); }
    else if (id === 'slide') { [0, 1, 2].forEach(i => this.add('high', i, z)); this.line('o', a, z - 3.3, 4, 2.2, .85); }
    // вибір: зверху досвід, знизу Байтси, або навпаки
    else if (id === 'choice') { this.add('pipe', null, z); const up = Math.random() < .5 ? 'o' : 'b', dn = up === 'o' ? 'b' : 'o'; [0, 1, 2].forEach(i => { if (i === c) return; this.arc(up, i, z, up === 'o' ? 5 : 3); this.line(dn, i, z - (dn === 'o' ? 4.4 : 2.4), dn === 'o' ? 5 : 3, 2.3, .85); }); }
    else if (id === 'fork') { this.add('block', a, z); this.line('o', b, z - 5, 6); this.add('low', c, z); this.arc('b', c, z, 3); }
    else if (id === 'wall') { this.add('block', a, z); this.add('block', b, z); this.add(pick(['low', 'high']), c, z + 3); this.line('o', c, z - 8, 3); this.put('b', c, this.ob[this.ob.length - 1].kind === 'low' ? 5.1 : .85, z + 3); }
    else if (id === 'snake') { this.line('o', a, z - 8, 4); this.line('o', b, z + 1.5, 4); this.add('low', a, z + 5); this.add('high', c, z - 2); this.line('b', c, z - 3.2, 2, 2.4, .85); }
    else if (id === 'calm') { this.line('o', a, z - 5, 5); this.add('low', b, z); }
    else if (id === 'calm2') { this.line('o', b, z - 5, 5); this.add('high', a, z); this.line('b', a, z - 1.2, 2, 2.4, .85); }
    else { this.line('o', a, z - 6, 6); this.line('b', b, z - 2, 2, 3); }
  }
  /* ворота стоять на горизонті, поки йде питання; таблички тримають однаковий розмір, доки не під'їдуть упритул */
  gate(order, z) {
    const g = new THREE.Group(); g.position.z = z; const row = new THREE.Group(); g.add(row); const doors = order.map((n, i) => { const d = new THREE.Group(); d.position.x = lx(i); g.add(d); const em = neon(TCOL[n], 1.8); [-1, 1].forEach(s => { rbox(.34, 5.4, .6, .08, this.d, s * 1.66, 2.7, 0, d); rbox(.14, 4.9, .66, 0, em, s * 1.45, 2.5, 0, d).castShadow = false; }); rbox(3.66, .5, .7, .1, this.d, 0, 5.5, 0, d); const pn = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 5), new THREE.MeshBasicMaterial({ color: TCOL[n], transparent: true, opacity: .26, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); pn.position.y = 2.6; d.add(pn);
      const t = textPlane(n, 1.5, { bg: TCOL[n], color: '#0c0f18', radius: 26, minW: 220 }); t.rotation.y = PI; t.scale.setScalar(min(1, 3.3 / t.userData.w)); t.position.x = lx(i); t.material.fog = false; t.material.transparent = true; t.material.depthTest = false; t.renderOrder = 20; row.add(t); return { n, em, pn }; });
    this.s.add(g); this.g = { g, row, doors, order }; this.scaleGate(); return this.g;
  }
  scaleGate() { const q = this.g; if (!q) return; const z = q.g.position.z, s = max(1, z / 24), o = min(1, max(0, (z - 1) / 4)); q.row.visible = o > 0; q.row.children.forEach(t => { t.material.opacity = o; }); q.row.scale.setScalar(s); q.row.position.y = 4.1 + 2.6 * s - min(5.5, (s - 1) * 1.1); }
  mark(right, mine) { this.g.doors.forEach(d => { const c = d.n === right ? '#a8ff3a' : d.n === mine ? '#ff3a2c' : '#3a4052'; d.em.color.set(c).multiplyScalar(d.n === right || d.n === mine ? 2.2 : .6); d.pn.material.color.set(c); d.pn.material.opacity = d.n === right || d.n === mine ? .5 : .05; }); }
  drop(g) { g.removeFromParent(); g.traverse(o => { if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); }); }
  clear(z0 = -1e9) { this.ob = this.ob.filter(q => { if (q.g.position.z < z0) return true; this.drop(q.g); return false; }); this.it = this.it.filter(q => q.z < z0); }
  update(dt, t, v) {
    for (let i = this.ob.length - 1; i >= 0; i--) { const q = this.ob[i]; q.g.position.z -= v * dt; if (q.g.position.z < -16) { this.drop(q.g); this.ob.splice(i, 1); } }
    if (this.g) { this.g.g.position.z -= v * dt; this.scaleGate(); if (this.g.g.position.z < -14) { this.drop(this.g.g); this.g = null; } }
    let a = 0, c = 0; const o = this.o; for (let i = this.it.length - 1; i >= 0; i--) { const q = this.it[i]; q.z -= v * dt; if (q.z < -9) { this.it.splice(i, 1); continue; } if (q.z > 120) continue;
      if (q.k === 'o') { if (a >= NO) continue; const y = q.y + sin(t * 4 + q.r) * .12; o.position.set(q.x, y, q.z); o.rotation.set(0, 0, 0); o.scale.setScalar(.9 + .2 * sin(t * 17 + q.r)); o.updateMatrix(); this.oa.setMatrixAt(a, o.matrix); o.rotation.set(t * 5 + q.r, t * 7, q.r); o.scale.setScalar(.85 + .3 * abs(sin(t * 23 + q.r * 3))); o.updateMatrix(); this.ob2.setMatrixAt(a++, o.matrix); }
      else if (c < NC) { o.position.set(q.x, q.y + sin(t * 3 + q.r) * .1, q.z); o.rotation.set(0, t * 3.4 + q.r, 0); o.scale.setScalar(1); o.updateMatrix(); this.oc.setMatrixAt(c++, o.matrix); } }
    this.oa.count = this.ob2.count = a; this.oc.count = c; [this.oa, this.ob2, this.oc].forEach(m => { m.instanceMatrix.needsUpdate = true; }); this.shot.forEach(m => { m.material.uniforms.t.value = t; });
  }
  /* k: 0 → 1, смуга звужується й розжарюється */
  aim(lanes, k, t) { this.tele.forEach((a, i) => { const on = lanes.includes(i) && k < 1; a.visible = on; if (!on) return; const p = .6 + .4 * sin(t * (9 + 34 * k * k)), e = k * k; a.w.scale.x = 3.4 * (1 - e) + .24; a.w.material.opacity = (.22 + .5 * e) * p; a.c.scale.x = .5 * (1 - k) + .16; a.c.material.opacity = (.3 + .7 * k) * (.5 + .5 * p); }); }
}
