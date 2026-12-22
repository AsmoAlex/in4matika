/* Гра 4: пташка переходить дорогу й збирає рядок коду по частинах. Воксельна ізометрія. */
import { THREE, C, mat, neon, rbox, Parts, sun, clamp, lerp, damp, rnd, pick, shuffle, sfx, textPlane } from './engine.js';
/* [правильна частина, дві неправильні] — разом складаються в програму */
export const CODE = [
  { goal: 'Виведи слово Привіт', t: [['print', 'Print', 'input'], ['(', '[', '{'], ['"Привіт"', 'Привіт', '"Привіт'], [')', ']', '"']] },
  { goal: 'Створи змінну з числом 12', t: [['vik', '1vik', 'мій вік'], ['=', ':', '+'], ['12', '"12"', '12,0']] },
  { goal: 'Виведи значення змінної vik', t: [['print', 'show', 'sep'], ['(vik)', '("vik")', '(Vik)']] }];
const HW = 5, FAR = 9;     // хід по x: −5…5
export class Bird {
  constructor(ui) {
    this.ui = ui; const s = this.scene = new THREE.Scene(); s.background = new THREE.Color('#8fd3ff'); this.camera = new THREE.OrthographicCamera(-8, 8, 8, -8, -60, 120); this.bloom = [.08, .4, 1];
    s.add(new THREE.HemisphereLight('#ffffff', '#7f9a6a', 2)); this.sun = sun(s, '#fff1d0', 2.7, 8, 20, 9, 16, 2048);
    this.mats = {}; this.parts = new Parts(s, 300); this.lanes = []; this.px = 0; this.pz = 0; this.fx = 0; this.fz = 0; this.hop = 1; this.dir = 0; this.lives = 3; this.pts = 0; this.miss = 0; this.st = 0; this.ti = 0; this.cam = 0; this.last = 0; this.q = []; this.state = 'play';
    this.gen(); this.bird();
  }
  m(c, o) { const k = c + JSON.stringify(o || ''); return this.mats[k] || (this.mats[k] = mat(c, { roughness: .8, ...o })); }
  start() { this.ui.lives(3); this.ui.pad([['l', 'Вліво'], ['u', 'Вперед'], ['d', 'Назад'], ['r', 'Вправо']], (k, d) => d && this.go({ l: [-1, 0], r: [1, 0], u: [0, 1], d: [0, -1] }[k])); this.ui.hint('Перейди дорогу й збери код по порядку'); this.show(); }
  show() { const S = CODE[this.st]; if (!S) return; const done = S.t.slice(0, this.ti).map(x => x[0]); this.ui.build(S.goal, done, S.t.length); this.ui.score(this.pts, 'Очки'); this.ui.info(`Рядок ${this.st + 1} з ${CODE.length}`); }
  gen() {
    let z = -15; const L = this.lanes, add = (type, o) => { this.lane(z, type, o || {}); z++; }; while (z < 2) add('grass', { empty: z > -2 }); const seq = [['road', 1], ['road', 2], ['river', 1], ['road', 2], ['rail', 1], ['river', 2], ['road', 3], ['river', 2], ['road', 3]]; let i = 0;
    CODE.forEach((S, si) => S.t.forEach((opt, ti) => { const [ty, n] = seq[i++ % seq.length], d = i; for (let k = 0; k < n; k++) add(ty, { sp: 1.6 + d * .16 + rnd(.5), dir: (k + i) % 2 ? 1 : -1 }); add('grass', { empty: true }); add('gate', { opt, si, ti }); add('grass', {}); if (ti === S.t.length - 1) add('grass', { empty: true }); }));
    this.goal = z; add('goal'); for (let k = 0; k < 9; k++) add('grass', { deco: true });
  }
  lane(z, type, o) {
    const g = new THREE.Group(); g.position.z = -z; this.scene.add(g); const L = { z, type, g, ...o, cars: [], block: new Set() }; this.lanes.push(L); const W = 34, even = z % 2 === 0;
    const base = (c, h) => { const b = rbox(W, 1, 1, 0, this.m(c), 0, h - .5, 0, g); b.castShadow = false; return b; };
    if (type === 'grass' || type === 'gate' || type === 'goal') {
      base(type === 'goal' ? '#ffe08a' : even ? '#9ad45c' : '#8ccb50', 0);
      const tree = x => { const h = pick([1, 1.4, 1.9]); rbox(.34, .5, .34, 0, this.m('#7a4a2e'), x, .25, 0, g); rbox(.86, h, .86, .06, this.m(even ? '#3f9a45' : '#4fae4c'), x, .45 + h / 2, 0, g); rbox(.66, .3, .66, .05, this.m('#6ac65c'), x, .6 + h, 0, g); }, rock = x => { rbox(.7, .4, .6, .1, this.m('#a9b2bd'), x, .2, 0, g); rbox(.4, .25, .4, .08, this.m('#c3cad3'), x + .08, .48, 0, g); };
      if (type === 'grass') for (let x = -16; x <= 16; x++) { const out = Math.abs(x) > HW; if (out ? rnd() < .5 : !L.empty && !o.deco && rnd() < .2 && x % 3 !== 0) { (rnd() < .75 ? tree : rock)(x); if (!out) L.block.add(x); } else if (rnd() < .1) { const f = rbox(.14, .16, .14, 0, this.m(pick(['#fff', '#ffd23c', '#ff7fb5'])), x + rnd(-.3, .3), .1, rnd(-.3, .3), g); f.castShadow = false; } }
      if (type === 'gate') { L.x = shuffle([-3, 0, 3]); L.tok = o.opt.map((t, i) => { const T = new THREE.Group(), bx = rbox(2.3, .5, .92, .14, this.m('#fff', { roughness: .4 }), 0, .25, 0, T), p = textPlane(t, .62, { font: '800 84px "JetBrains Mono", monospace', color: '#16161b', pad: 8 }); if (p.userData.w > 2.1) p.scale.setScalar(2.1 / p.userData.w); p.rotation.x = -Math.PI / 2; p.position.y = .51; T.add(p); const u = textPlane(t, 1, { font: '800 90px "JetBrains Mono", monospace', color: '#fff', bg: '#16161b', pad: 26 }); u.scale.setScalar(Math.min(1, 2.75 / u.userData.w)); u.position.set(0, 1.55, 0); u.quaternion.setFromEuler(new THREE.Euler(-.62, .42, .25)); u.material.depthTest = false; u.renderOrder = 6; T.add(u); T.position.x = L.x[i]; g.add(T); return { T, u, i, x: L.x[i], bx }; }); for (let x = -16; x <= 16; x++) if (!L.x.some(q => Math.abs(q - x) <= 1)) { rbox(.9, .5, .5, .08, this.m('#e0503f'), x, .25, 0, g); rbox(.3, .52, .52, .05, this.m('#fff'), x, .25, 0, g); L.block.add(x); } }
      if (type === 'goal') { rbox(12, .12, .7, .05, this.m('#fff'), 0, .06, 0, g); for (let x = -6; x < 6; x++) rbox(.5, .13, .35, 0, this.m('#16161b'), x + .25 + (x % 2 ? .5 : 0) * 0 + (x & 1) * .0, .07, x & 1 ? .17 : -.17, g); [-6.5, 6.5].forEach(x => { rbox(.4, 3.4, .4, .08, this.m(C.blue), x, 1.7, 0, g); }); const b = rbox(13.4, 1.2, .4, .14, this.m(C.blue), 0, 3.6, 0, g); const t = textPlane('ФІНІШ', .95, { font: '900 100px "Unbounded", sans-serif', color: C.lime }); t.position.set(0, 0, .22); b.add(t); }
    } else if (type === 'road') {
      base('#4d5566', -.06); for (let x = -16; x < 17; x += 2) { const d = rbox(.8, .02, .08, 0, this.m('#e8ecf5'), x, -.05, .5, g); d.castShadow = false; } const n = 3; for (let i = 0; i < n; i++) { const big = rnd() < .3, c = this.car(big); c.position.x = -15 + i * (34 / n) + rnd(3); c.rotation.y = L.dir > 0 ? 0 : Math.PI; g.add(c); L.cars.push({ o: c, w: big ? 1.55 : 1 }); }
    } else if (type === 'river') {
      const w = rbox(W, 1, 1, 0, this.m('#3aa7ee', { roughness: .25 }), 0, -.72, 0, g); w.castShadow = false; L.sp = 1.1 + rnd(.6); L.foam = []; for (let i = 0; i < 9; i++) { const f = rbox(rnd(.5, 1.2), .02, .06, 0, this.m('#cdeeff'), rnd(-16, 16), -.2, rnd(-.4, .4), g); f.castShadow = false; L.foam.push(f); } const n = 5; for (let i = 0; i < n; i++) { const len = pick([2, 3, 3, 4]), l = new THREE.Group(), b = rbox(len - .1, .34, .8, .12, this.m('#9a6238'), 0, -.12, 0, l); [-1, 1].forEach(q => rbox(.05, .24, .6, 0, this.m('#e3b887'), q * (len / 2 - .05), -.12, 0, l)); l.position.x = -16 + i * (34 / n); g.add(l); L.cars.push({ o: l, w: len / 2 - .05 }); }
    } else if (type === 'rail') {
      base('#a68d78', -.04); for (let x = -16; x <= 16; x++) rbox(.3, .08, .9, 0, this.m('#6c5140'), x, .02, 0, g).castShadow = false; [-.28, .28].forEach(q => rbox(W, .1, .09, 0, this.m('#c9d2e2', { metalness: .6, roughness: .3 }), 0, .1, q, g)); const p = new THREE.Group(); rbox(.14, 1.9, .14, 0, this.m('#f4f6fb'), 0, .95, 0, p); rbox(.7, .34, .2, .05, this.m('#22222a'), 0, 1.8, 0, p); L.lamp = [-1, 1].map(q => { const m = rbox(.2, .2, .1, .04, new THREE.MeshBasicMaterial({ color: '#5a1a1a' }), q * .18, 1.8, .1, p); return m; }); p.position.set(-1.5, 0, .55); g.add(p);
      const tr = L.train = new THREE.Group(); for (let i = 0; i < 6; i++) { const c = i === 0 ? '#e5342b' : i % 2 ? '#3a5ff0' : '#f4f6fb'; rbox(3.3, 1.7, .92, .14, this.m(c), -i * 3.5, 1.05, 0, tr); for (let k = -1; k <= 1; k++) rbox(.6, .5, .94, .04, this.m('#1b2440', { roughness: .2 }), -i * 3.5 + k, 1.3, 0, tr); } tr.position.x = -60; g.add(tr); L.tt = rnd(2, 5);
    }
  }
  car(big) {
    const g = new THREE.Group(), c = pick(['#ff5a4a', '#ffc928', '#9b7bf0', '#2fc2b5', '#f2559b', '#ffffff', '#3a5ff0']), k = this.m('#22242c'), gl = this.m('#cfe9ff', { roughness: .15 });
    if (big) { rbox(3, .5, .84, .08, k, 0, .34, 0, g); rbox(2, 1.2, .9, .08, this.m('#f4f6fb'), -.5, 1.1, 0, g); rbox(.9, .95, .86, .1, this.m(c), 1.05, .95, 0, g); rbox(.3, .42, .88, .04, gl, 1.35, 1.1, 0, g); } else { rbox(1.9, .48, .86, .12, this.m(c), 0, .42, 0, g); rbox(1.05, .42, .76, .1, gl, -.1, .84, 0, g); rbox(.96, .1, .78, .05, this.m(c), -.1, 1.07, 0, g); }
    const w = big ? 1 : .6; [-w, w].forEach(x => [-.4, .4].forEach(z => { const t = rbox(.4, .4, .16, .1, k, x, .2, z, g); })); [-.28, .28].forEach(z => { rbox(.06, .14, .18, 0, neon('#fff3c0', 1.4), big ? 1.52 : .96, .48, z, g); rbox(.06, .12, .16, 0, neon('#ff3b30', 1.2), big ? -1.52 : -.96, .5, z, g); }); return g;
  }
  bird() {
    const g = this.b = new THREE.Group(), s = this.bs = new THREE.Group(); g.add(s); const bl = this.m('#4f7dff'), be = this.m('#fff'), or = this.m('#ff9a1f'), dk = this.m('#16161b');
    rbox(.72, .62, .72, .1, bl, 0, .5, 0, s); rbox(.56, .36, .08, .03, be, 0, .42, -.36, s); rbox(.6, .46, .56, .1, bl, 0, 1.0, -.08, s); rbox(.26, .14, .26, .03, or, 0, .96, -.44, s); [-1, 1].forEach(q => { rbox(.07, .15, .15, .02, be, q * .3, 1.08, -.16, s); rbox(.08, .09, .09, .01, dk, q * .31, 1.08, -.19, s); }); [0, 1, 2].forEach(i => rbox(.1, .2 + (i === 1 ? .1 : 0), .1, .02, this.m(C.lime), 0, 1.32, -.24 + i * .13, s)); this.wing = [-1, 1].map(q => { const w = new THREE.Group(); w.position.set(q * .37, .66, 0); rbox(.12, .36, .5, .05, this.m('#3558d6'), q * .05, -.12, 0, w); s.add(w); return w; }); rbox(.3, .12, .34, .04, this.m('#3558d6'), 0, .62, .46, s); rbox(.64, .13, .62, .05, this.m('#ff4f6d'), 0, .8, -.04, s); this.legs = [-1, 1].map(q => { const l = rbox(.1, .22, .1, 0, or, q * .18, .1, 0, s); rbox(.18, .05, .24, 0, or, 0, -.09, -.05, l); return l; }); this.scene.add(g);
  }
  at(z) { return this.lanes[z + 15]; }
  go(d) { if (!d || this.state !== 'play') return; if (this.hop < .55) { this.q = [d]; return; } this.jump(d); }
  jump([dx, dz]) {
    const bx = this.b.position.x, x = Math.round(this.lx != null && this.at(this.pz).type === 'river' ? bx : this.px), nx = x + dx, nz = this.pz + dz; this.dir = dx ? -dx * Math.PI / 2 : dz > 0 ? 0 : Math.PI; const L = this.at(nz); if (nz < -4 || Math.abs(nx) > HW || !L || L.block.has(nx)) { this.hop = Math.min(this.hop, 1); this.bs.scale.set(1.15, .8, 1.15); return; }
    this.fx = bx; this.fz = this.b.position.z; this.px = nx; this.pz = nz; this.hop = 0; this.log = null; sfx('hop');
  }
  land() {
    const L = this.at(this.pz), y = 0; this.parts.burst(this.px, .1, -this.pz, 5, ['#fff'], { v: 1.6, s: .12, g: 5, l: .5 }); if (this.pz > this.last) { this.last = this.pz; this.pts += 10; this.ui.score(this.pts, 'Очки'); }
    if (L.type === 'river') { const c = L.cars.find(c => Math.abs(c.o.position.x - this.px) < c.w + .3); if (!c) return this.die('Плюх! Стрибай на колоди', 'w'); this.log = { c, off: clamp(Math.round((this.px - c.o.position.x) * 1) / 1, -c.w + .4, c.w - .4) }; }
    if (L.type === 'gate' && !L.done) { const t = L.tok.find(t => Math.abs(t.x - this.px) <= 1); if (t) this.take(L, t); }
    if (L.type === 'goal') this.win();
    if (this.q.length && this.state === 'play') this.jump(this.q.shift());
  }
  take(L, t) {
    L.done = true; const x = t.x, z = -L.z; if (t.i === 0) { this.pts += 50; sfx('coin'); this.parts.burst(x, .8, z, 46, [C.lime, '#fff', C.gold], { v: 6, s: .2, g: 6, k: 1.3 }); this.ui.flash(L.opt[0], 'ok'); }
    else { this.miss++; sfx('bad'); this.ui.flash(`Треба було: ${L.opt[0]}`, 'bad', 2200); this.parts.burst(x, .6, z, 30, ['#ff5a4a', '#fff'], { v: 5, s: .2, g: 8 }); this.stage.shake(.12); }
    L.tok.forEach(q => { const T = q.T; this.stage.tween(.45, k => { if (q.i === 0) T.position.y = k * 2.4; T.scale.setScalar(Math.max(.001, 1 - k)); }, { delay: q.i === 0 ? .25 : 0 }); });
    this.check = this.pz; this.ti = L.ti + 1; this.st = L.si; if (this.ti >= CODE[L.si].t.length) { this.show(); const s = this.st; this.stage.after(1.2, () => { if (this.st === s && s + 1 < CODE.length && this.ti >= CODE[s].t.length) { this.st = s + 1; this.ti = 0; this.show(); } }); } else this.show();
  }
  die(msg, how) {
    if (this.state !== 'play') return; this.state = 'dead'; this.lives--; this.ui.lives(this.lives); this.ui.flash(msg, 'bad'); this.stage.shake(.25); sfx(how === 'w' ? 'splash' : 'boom'); const p = this.b.position; if (how === 'w') { this.parts.burst(p.x, 0, p.z, 50, ['#cdeeff', '#fff', '#3aa7ee'], { v: 5, up: 4, s: .22, g: 12 }); this.b.visible = false; } else { this.bs.scale.set(1.5, .12, 1.5); this.parts.burst(p.x, .4, p.z, 40, ['#4f7dff', '#fff', '#3558d6'], { v: 6, s: .2, g: 5, dr: 1.5 }); }
    this.stage.after(1.1, () => { if (this.lives <= 0) return this.ui.end(1, this.pts, `Пташка дійшла до ${this.st + 1} рядка коду`, true); this.pz = this.check ?? 0; this.px = this.at(this.pz).type === 'gate' ? 0 : 0; this.fx = this.px; this.fz = -this.pz; this.b.position.set(this.px, 0, -this.pz); this.b.visible = true; this.bs.scale.set(1, 1, 1); this.hop = 1; this.q = []; this.log = null; this.state = 'play'; });
  }
  win() { this.state = 'win'; sfx('win'); this.pts += this.lives * 100; for (let i = 0; i < 6; i++) this.stage.after(i * .22, () => this.parts.burst(rnd(-5, 5), rnd(3, 6), -this.goal + rnd(-2, 2), 40, [C.lime, C.pink, C.gold, '#fff', C.blue], { v: 6, s: .24, g: 6 })); this.stage.after(1.9, () => this.ui.end(this.miss === 0 && this.lives >= 2 ? 3 : this.miss <= 2 ? 2 : 1, this.pts, this.miss ? `Помилок у коді: ${this.miss}` : 'Код зібрано без жодної помилки!')); }
  pointer(type, p) { if (type === 'down') this.dn = p; else if (type === 'up' && this.dn) { const dx = p.x - this.dn.x, dy = p.y - this.dn.y; this.dn = null; if (Math.hypot(dx, dy) < 24) return this.go([0, 1]); this.go(Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, dy < 0 ? 1 : -1]); } }
  key(k, d) { if (d) this.go({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1], ' ': [0, 1] }[k]); }
  resize(w, h) { const a = w / h, H = a < 1 ? 7.4 : 5.6, W = H * a, k = a < 1 ? Math.max(1, 5.2 / W) : 1; Object.assign(this.camera, { left: -W * k, right: W * k, top: H * k, bottom: -H * k }); this.camera.updateProjectionMatrix(); this.port = a < 1; }
  update(dt, t) {
    for (const L of this.lanes) {
      const near = Math.abs(L.z - this.pz) < 16; L.g.visible = near; if (L.type === 'rail') { L.tt -= dt; const w = L.tt < 1.3 && L.tt > -2; L.lamp.forEach((m, i) => m.material.color.set(w && Math.floor(t * 7) % 2 === i ? '#ff4a3a' : '#5a1a1a')); if (L.tt < 0) L.train.position.x += 46 * dt; if (L.train.position.x > 48) { L.train.position.x = -60; L.tt = rnd(3, 6); } if (this.state === 'play' && this.pz === L.z && this.hop > .5 && L.train.position.x > this.px - .8 && L.train.position.x - 19.5 < this.px) this.die('Потяг! Чекай, поки згасне лампа'); }
      for (const c of L.cars) { c.o.position.x += L.dir * L.sp * dt; if (c.o.position.x > 17.5) c.o.position.x -= 35; if (c.o.position.x < -17.5) c.o.position.x += 35; if (L.type === 'road' && this.state === 'play' && this.pz === L.z && this.hop > .4 && Math.abs(c.o.position.x - this.b.position.x) < c.w + .24) this.die('Бум! Дивись на дорогу'); }
      if (L.foam && near) L.foam.forEach(f => { f.position.x += L.dir * L.sp * .6 * dt; if (Math.abs(f.position.x) > 17) f.position.x *= -.98; }); if (L.tok && near && !L.done) L.tok.forEach((q, i) => { q.u.visible = L.z - this.pz < 8; q.u.position.y = 1.6 + Math.sin(t * 2.6 + i) * .08; q.bx.position.y = .25; });
    }
    const p = this.b.position; if (this.state !== 'dead') {
      if (this.hop < 1) { this.hop = Math.min(1, this.hop + dt / .17); const k = this.hop; p.set(lerp(this.fx, this.px, k), Math.sin(k * Math.PI) * .75, lerp(this.fz, -this.pz, k)); this.wing.forEach((w, i) => w.rotation.z = (i ? 1 : -1) * Math.sin(k * Math.PI) * 1.5); const q = 1 + Math.sin(k * Math.PI) * .18; this.bs.scale.set(2 - q, q, 2 - q); if (k >= 1) { this.bs.scale.set(1.2, .75, 1.2); this.land(); } }
      else { this.bs.scale.lerp(new THREE.Vector3(1, 1 + Math.sin(t * 5) * .025, 1), 1 - Math.exp(-14 * dt)); p.y = 0; }
      if (this.log && this.hop >= 1) { p.x = this.log.c.o.position.x + this.log.off; p.y = .08; this.px = Math.round(p.x); if (Math.abs(p.x) > HW + 2.4) this.die('Занесло течією!', 'w'); } let d = this.dir - this.bs.rotation.y; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; this.bs.rotation.y += d * (1 - Math.exp(-18 * dt));
    }
    this.cz = damp(this.cz ?? 0, this.pz, 4, dt); this.cxx = damp(this.cxx ?? 0, clamp(p.x, -3.5, 3.5) * (this.port ? .75 : .35), 4, dt); const z = -this.cz - (this.port ? 2.6 : 2.2), x = this.cxx; this.camera.position.set(x + 5.2, 13, z + 11); this.camera.lookAt(x, 0, z); this.sun.position.set(x + 7, 18, z + 9); this.sun.target.position.set(x, 0, z); this.parts.update(dt);
  }
}
