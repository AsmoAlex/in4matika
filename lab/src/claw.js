/* Гра: автомат з клешнею, якою керує програма учня.
   Команди: move(x, y), down(h), grab(), up(), drop(). Без випадковості: вирішує тільки код.
   Рівень 1 — координати, рівень 2 — кубики під кульками (порахувати глибину), рівень 3 — координати заховані у змінних. */
import { THREE, C, mat, neon, rbox, glow, Parts, fit, clamp, lerp, damp, rnd, pick, shuffle, sfx, textPlane, textSprite, ease, room } from './engine.js';
const W = 9, D = 6, RB = .66, TOL = .3, TOP = 7.4, REST = 6.1, U = .725;   // поле x: 0…9, y (глибина): 0…6
const hOf = d => REST - U * d, a0 = pick([2, 3]), mx = pick([0, 1]), X = x => mx ? W - x : x;
/* [вид, скільки, x, y, кубиків знизу]; разом 110 XP, 35 Байтсів, 1 бейдж */
export const WAVES = [
  { task: 'Напиши програму: <b>доїдь</b> до кульки, <b>опустись</b>, <b>схопи</b>, <b>підніми</b> і <b>привези</b>.', balls: [['xp', 20, X(2), 1, 0], ['b', 10, X(7), 2, 0], ['xp', 20, X(4), 4, 0]] },
  { task: 'До підлоги <b>6</b>, а кожен кубик під кулькою забирає <b>1</b>. Порахуй число для down.', balls: mx ? [['xp', 30, 7.5, 2, 1], ['b', 10, 3, 1.5, 2], ['b', 15, 2, 5, 3]] : [['xp', 30, 4, 3.5, 1], ['b', 10, 1.5, 5, 2], ['b', 15, 8, 4, 3]] },
  { quiz: [[`a = ${a0}\nb = a + 5`, 'x — це b,  y — це a'], ['x = 3\nx = x + 2\ny = x - 1', 'move(x, y)']], balls: [['xp', 40, a0 + 5, a0, 0], ['badge', 1, 5, 4, 0], ['no', 0, 3, 2, 0], ['no', 0, 2, 5, 0], ['no', 0, 5, 1, 0], ['no', 0, 8, 5, 0]] }];
const TOTAL = 8;
const KIND = { xp: { c: '#3a5ff0', g: '#7fa0ff', t: v => `+${v} XP` }, b: { c: '#ffb800', g: '#ffd95e', t: v => `+${v} Байтсів` }, badge: { c: '#f2559b', g: '#ff9ccb', t: () => 'Бейдж!' }, no: { c: '#4b4d66', g: '#8a8ca8' } };
const wx = x => x - W / 2, wz = y => D / 2 - y;                    // y росте вглиб автомата
export class Claw {
  constructor(ui) {
    this.ui = ui; const s = this.scene = new THREE.Scene(); s.background = new THREE.Color('#000'); this.camera = new THREE.OrthographicCamera(-8, 8, 8, -8, .1, 120); this.bloom = [.2, .45, .95];
    s.add(new THREE.HemisphereLight('#cdd6ff', '#2a1a40', .9));
    const sp = new THREE.SpotLight('#fff', 330, 40, .75, .6, 1.6); sp.position.set(-2, 15, 4); sp.target.position.set(0, 0, 0); sp.userData.sh = true; sp.shadow.mapSize.set(1024, 1024); sp.shadow.bias = -.002; s.add(sp, sp.target);
    [['#f2559b', -6, 4, 6], ['#3a5ff0', 6, 4, 6]].forEach(([c, x, y, z]) => { const l = new THREE.PointLight(c, 26, 22, 1.8); l.position.set(x, y, z); s.add(l); });
    this.parts = new Parts(s, 420); this.build(); this.runs = 0; this.x = 4.5; this.y = 3; this.gx = 4.5; this.gy = 3; this.h = REST; this.open = 1; this.state = 'aim'; this.won = []; this.push = 0;
  }
  start() {
    this.scene.environment = this.stage.env; this.scene.environmentIntensity = .45;
    this.panel = this.ui.editor({ cmds: { move: [['x', 'y'], 'доїхати'], down: [['h'], 'опуститись, 0–6'], grab: [[], 'схопити'], up: [[], 'піднятись'], drop: [[], 'привезти приз'] }, run: 'Запустити', onRun: l => this.exec(l) });
    this.panel.set(''); this.got = this.ui.got(); this.won = [...this.got]; const f = WAVES.findIndex((w, i) => this.left(i)); this.wave(f); this.stat();   // уже здобуте не повторюємо: гра йде з місця зупинки
  }
  stat() { this.ui.info(`Призів ${this.won.length} з ${TOTAL}`); this.ui.score(this.runs, 'Запусків'); }
  left(i) { const o = WAVES.slice(0, i).reduce((a, w) => a + w.balls.filter(b => b[0] !== 'no').length, 0); return WAVES[i].balls.some((b, n) => b[0] !== 'no' && !this.got.has(o + n)); }
  wave(i) {
    this.wv = i; const Q = WAVES[i], s = this.scene; this.balls.forEach(b => { s.remove(b.o); if (b.st) s.remove(b.st); });
    const o0 = [0, 3, 6][i]; this.balls = Q.balls.map((q, n) => [...q, o0 + n]).filter(q => q[0] === 'no' || !this.got.has(q[5])).map(([kind, v, x, y, k, pid], n) => { const b = this.ball(kind, v, !!Q.quiz); Object.assign(b, { x, y, k, pid }); const g = b.st = new THREE.Group(); for (let q = 0; q < k; q++) { rbox(.98, U - .05, .98, .1, mat(['#3a5ff0', '#f2559b', '#ffb800'][q], { roughness: .35 }), 0, U * (q + .5), 0, g); } g.position.set(wx(x), .02, wz(y)); s.add(g, b.o); b.o.position.set(wx(x), RB + U * k, wz(y)); b.o.rotation.y = rnd(-.4, .4); g.scale.setScalar(.01); b.o.scale.setScalar(.01); this.stage.tween(.55, q => { g.scale.setScalar(Math.max(.01, q)); b.o.scale.setScalar(Math.max(.01, q)); }, { ease: ease.back, delay: n * .12 }); return b; });
    this.quiz(); if (i) this.ui.flash(`Рівень ${i + 1}`, 'ok');
  }
  quiz() { const Q = WAVES[this.wv]; if (!Q.quiz) return this.panel.task(Q.task); const k = this.balls.some(b => b.kind === 'xp') ? 0 : 1, [c, t] = Q.quiz[k]; this.panel.task(`Де приз? Порахуй координати в голові:<pre>${c}</pre><b>${t}</b>. Решта кульок порожні.`); }
  build() {
    const s = this.scene, ink = mat('#15151c', { roughness: .22, metalness: .75 }), vio = mat('#3b2a8c', { roughness: .35, metalness: .3 }), chrome = mat('#dfe5f2', { roughness: .16, metalness: 1 }); this.chrome = chrome;
    // підлога-дзеркало під автоматом
    const fl = new THREE.Mesh(new THREE.CircleGeometry(60, 48), new THREE.MeshBasicMaterial({ color: '#000' })); fl.rotation.x = -Math.PI / 2; fl.position.y = -4.9; s.add(fl);
    // ізометричний макет у розрізі: дві задні стінки, спереду відкрито. Ближній кут — це x = 0, y = 0
    rbox(W + 2.4, 1.1, D + 2.4, .22, vio, 0, -.66, 0, s); rbox(.34, TOP + 1.2, D + 2.4, .1, ink, W / 2 + 1.18, TOP / 2 + .3, 0, s); rbox(W + 2.4, TOP + 1.2, .34, .1, ink, 0, TOP / 2 + .3, -D / 2 - 1.18, s);
    const line = (w, h, d, x, y, z, c) => { const m = rbox(w, h, d, 0, neon(c, 1.35), x, y, z, s); m.castShadow = false; return m; }, ty = TOP + .95;
    line(W + 2.5, .1, .1, 0, -.12, D / 2 + 1.22, C.lime); line(.1, .1, D + 2.5, -W / 2 - 1.22, -.12, 0, C.lime);
    line(W + 2.3, .12, .12, 0, ty, -D / 2 - 1.1, C.pink); line(.12, .12, D + 2.3, W / 2 + 1.1, ty, 0, '#4066ff'); line(.12, TOP + 1, .12, -W / 2 - 1.15, TOP / 2 + .4, -D / 2 - 1.1, C.pink); line(.12, TOP + 1, .12, W / 2 + 1.1, TOP / 2 + .4, D / 2 + 1.15, '#4066ff');
    // вивіска вгорі задньої стінки, лампочки по краю обох стінок
    const sign = textPlane('ЛАБ-КЛЕШНЯ', 1.05, { font: '900 110px "Unbounded", sans-serif', color: '#fff', pad: 30 }); sign.material.color.setScalar(1.15); sign.position.set(-.3, TOP - 1.75, -D / 2 - .93); s.add(sign);
    this.lamps = []; const lamp = (x, y, z) => { const m = new THREE.Mesh(new THREE.SphereGeometry(.13, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff' })); m.position.set(x, y, z); s.add(m); this.lamps.push(m); }; for (let i = 0; i <= 16; i++) lamp(-W / 2 - .9 + i * (W + 1.6) / 16, TOP + .5, -D / 2 - .92); for (let i = 1; i <= 12; i++) lamp(W / 2 + .92, TOP + .5, -D / 2 - .9 + i * (D + 1.7) / 12);
    // задня стінка: градієнт і зірки
    const c = document.createElement('canvas'); c.width = 512; c.height = 400; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 400); gr.addColorStop(0, '#2a1370'); gr.addColorStop(.6, '#7a2f9e'); gr.addColorStop(1, '#f2559b'); g.fillStyle = gr; g.fillRect(0, 0, 512, 400); g.strokeStyle = 'rgba(255,255,255,.13)'; for (let i = 0; i < 16; i++) { g.beginPath(); g.moveTo(256, 400); g.lineTo(-300 + i * 75, 0); g.stroke(); } g.fillStyle = '#fff'; for (let i = 0; i < 70; i++) { g.globalAlpha = rnd(.2, .9); g.fillRect(rnd(512), rnd(260), 3, 3); }
    const bt = new THREE.CanvasTexture(c); bt.colorSpace = THREE.SRGBColorSpace; const back = new THREE.Mesh(new THREE.PlaneGeometry(W + 2.1, TOP + .8), new THREE.MeshBasicMaterial({ map: bt, color: '#8a8a9a' })); back.position.set(0, TOP / 2 + .35, -D / 2 - .98); s.add(back); const side = new THREE.Mesh(new THREE.PlaneGeometry(D + 2.1, TOP + .8), new THREE.MeshBasicMaterial({ map: bt, color: '#6c6c80' })); side.rotation.y = -Math.PI / 2; side.position.set(W / 2 + .98, TOP / 2 + .35, 0); s.add(side);
    // лінійка глибини на обох стінках: число стоїть навпроти поверхні, до якої опускається клешня
    const tag = (t, h, c, x, y, z) => { const p = textSprite(t, h, { font: '900 90px "Manrope", sans-serif', color: c, pad: 8 }); p.position.set(x, y, z); s.add(p); return p; };
    for (let d = 0; d <= 6; d++) { const y = (6 - d) * U + .06, lm = new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .3 }); const l = new THREE.Mesh(new THREE.PlaneGeometry(W + 1.9, .05), lm); l.position.set(0, y, -D / 2 - .95); const l2 = new THREE.Mesh(new THREE.PlaneGeometry(D + 1.9, .05), lm); l2.rotation.y = -Math.PI / 2; l2.position.set(W / 2 + .95, y, 0); s.add(l, l2); tag(String(d), .82, '#ff9ccb', -W / 2 - .62, y + .34, -D / 2 - .7); tag(String(d), .82, '#ff9ccb', W / 2 + .7, y + .34, D / 2 + .62); }
    // поле: сітка координат
    const bc = document.createElement('canvas'); bc.width = 900; bc.height = 600; const b = bc.getContext('2d'); b.fillStyle = '#1b1440'; b.fillRect(0, 0, 900, 600); for (let i = 0; i <= 9; i++) { b.fillStyle = 'rgba(155,123,240,.75)'; b.fillRect(i * 100 - 2, 0, 4, 600); } for (let i = 0; i <= 6; i++) b.fillRect(0, i * 100 - 2, 900, 4); b.fillStyle = 'rgba(155,123,240,.28)'; for (let i = 0; i < 9; i++) b.fillRect(i * 100 + 49, 0, 2, 600); for (let i = 0; i < 6; i++) b.fillRect(0, i * 100 + 49, 900, 2);
    const ft = new THREE.CanvasTexture(bc); ft.colorSpace = THREE.SRGBColorSpace; ft.anisotropy = 8; const bed = new THREE.Mesh(new THREE.PlaneGeometry(W, D), mat('#fff', { map: ft, roughness: .5 })); bed.rotation.x = -Math.PI / 2; bed.position.y = .02; bed.receiveShadow = true; s.add(bed); rbox(W + 2, .1, D + 2, 0, mat('#120d2c'), 0, -.05, 0, s);
    for (let i = 0; i <= 9; i++) tag(String(i), .92, C.lime, wx(i), .3, D / 2 + .72); for (let i = 0; i <= 6; i++) tag(String(i), .92, '#ffc928', -W / 2 - .72, .3, wz(i)); tag('x', 1.35, C.lime, .1, -.2, D / 2 + 2.1); tag('y', 1.35, '#ffc928', -W / 2 - 2.1, -.2, 0);
    // лоток видачі та пульт стоять перед полем
    rbox(2.3, .7, 2, .14, ink, wx(1.7), -.86, D / 2 + 2.2, s); rbox(1.9, .1, 1.6, .05, mat('#050508'), wx(1.7), -.5, D / 2 + 2.2, s); [[-1.05, 0, .1, 1.9], [1.05, 0, .1, 1.9], [0, .92, 2.2, .1], [0, -.92, 2.2, .1]].forEach(([x, z, w, d]) => line(w, .1, d, wx(1.7) + x, -.48, D / 2 + 2.2 + z, C.lime));
    rbox(3.4, .7, 1.7, .14, ink, 2.4, -.86, D / 2 + 2.1, s); this.stickM = new THREE.Group(); const st = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .9, 12), chrome); st.position.y = .45; const kb = new THREE.Mesh(new THREE.SphereGeometry(.3, 20, 14), mat('#ff3b30', { roughness: .2 })); kb.position.y = 1; this.stickM.add(st, kb); this.stickM.position.set(1.6, -.5, D / 2 + 2.1); s.add(this.stickM);
    this.btn = new THREE.Mesh(new THREE.CylinderGeometry(.42, .46, .25, 28), neon(C.lime, 1)); this.btn.position.set(3.1, -.42, D / 2 + 2.1); s.add(this.btn);
    // рейки, каретка, клешня
    rbox(W + 1.8, .26, .3, .06, chrome, 0, TOP + .2, -D / 2 - .75, s); this.beam = rbox(.34, .28, D + 1.5, .08, mat('#ffc928', { metalness: .4, roughness: .35 }), 0, TOP + .22, -.1, s); this.cart = rbox(1.1, .5, 1.1, .14, ink, 0, TOP, 0, s); const cl = rbox(.8, .06, .8, 0, neon(C.pink, 2), 0, -.27, 0, this.cart); cl.castShadow = false;
    this.cable = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 1, 10), chrome); s.add(this.cable); const k = this.claw = new THREE.Group(); s.add(k);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(.34, .5, .62, 24), chrome); hub.position.y = .32; hub.castShadow = true; const band = new THREE.Mesh(new THREE.TorusGeometry(.47, .06, 10, 30), neon(C.lime, 1.3)); band.rotation.x = Math.PI / 2; band.position.y = .12; k.add(hub, band); this.fing = [];
    for (let i = 0; i < 3; i++) { const a = new THREE.Group(), p = new THREE.Group(); a.rotation.y = i * Math.PI * 2 / 3 + Math.PI / 6; p.position.set(.36, .05, 0); rbox(.15, .92, .24, .06, chrome, 0, -.44, 0, p); const q = new THREE.Group(); q.position.y = -.88; rbox(.14, .72, .22, .06, chrome, 0, -.32, 0, q); const tip = new THREE.Mesh(new THREE.ConeGeometry(.12, .26, 12), mat('#ff3b7f', { roughness: .3 })); tip.rotation.x = Math.PI; tip.position.y = -.76; q.add(tip); p.add(q); a.add(p); k.add(a); this.fing.push([p, q]); }
    this.laser = new THREE.Mesh(new THREE.CylinderGeometry(.028, .028, 1, 8), new THREE.MeshBasicMaterial({ color: '#ff2f5e', transparent: true, opacity: .75, blending: THREE.AdditiveBlending, depthWrite: false })); s.add(this.laser); this.dot = glow('#ff2f5e', 1.1, 1); s.add(this.dot);
    const ringM = new THREE.MeshBasicMaterial({ color: '#ff5c80', transparent: true, opacity: .9, side: THREE.DoubleSide, depthTest: false }); this.ring = new THREE.Mesh(new THREE.RingGeometry(TOL - .05, TOL, 40), ringM); this.ring.rotation.x = -Math.PI / 2; this.ring.renderOrder = 8; s.add(this.ring);
    this.balls = []; const spots = WAVES.flatMap(w => w.balls);
    // дрібні скляні намистини для блиску
    const im = new THREE.InstancedMesh(new THREE.SphereGeometry(.13, 10, 8), mat('#fff', { roughness: .12, metalness: .1 }), 190), o = new THREE.Object3D(), col = new THREE.Color(); let n = 0; for (let i = 0; i < 900 && n < 190; i++) { const x = rnd(.15, W - .15), y = rnd(.15, D - .15); if (spots.some(b => Math.hypot(b[2] - x, b[3] - y) < .9)) continue; if (rnd() > .1 + .9 * Math.max(Math.abs(x / W - .5), Math.abs(y / D - .5)) * 2 - .55) continue; o.position.set(wx(x), .13, wz(y)); o.scale.setScalar(rnd(.6, 1.15)); o.updateMatrix(); im.setMatrixAt(n, o.matrix); im.setColorAt(n, col.set(pick([C.lime, C.pink, C.blue, C.vio, C.gold, '#fff']))); n++; } im.count = n; s.add(im);
  }
  ball(kind, v, hid) {
    const K = KIND[kind], o = new THREE.Group(), half = (m, a) => { const h = new THREE.Mesh(new THREE.SphereGeometry(RB, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2), m); if (a) h.rotation.x = Math.PI; h.castShadow = !a ? false : true; const g = new THREE.Group(); g.add(h); o.add(g); return g; };
    const bot = half(mat(K.c, { roughness: .18, metalness: .15 }), true), top = half(new THREE.MeshPhysicalMaterial({ color: '#fff', roughness: .05, transparent: true, opacity: .26, clearcoat: 1, depthWrite: false }), false); const r = new THREE.Mesh(new THREE.TorusGeometry(RB, .045, 10, 40), mat('#fff', { roughness: .2 })); r.rotation.x = Math.PI / 2; bot.add(r);
    const gl = glow(K.g, 1.5, .55); gl.position.y = .12; o.add(gl); const ic = kind === 'no' ? new THREE.Group() : this.icon(kind); ic.position.y = .16; o.add(ic); if (hid) { const m = mat('#5b3fd0', { roughness: .22, metalness: .25 }); o.traverse(q => { if (q.isMesh && q.geometry.type === 'SphereGeometry') q.material = m; }); ic.visible = gl.visible = false; const p = new THREE.Sprite(textPlane('?', 1, { font: '900 100px "Unbounded", sans-serif', color: '#fff', pad: 10 }).material.map ? new THREE.SpriteMaterial({ map: textPlane('?', 1, { font: '900 100px "Unbounded", sans-serif', color: '#fff', pad: 10 }).material.map, depthTest: false }) : undefined); p.scale.set(.62, .8, 1); p.renderOrder = 7; o.add(p); o.userData.q = p; } return { o, bot, top, ic, gl, kind, v, vy: 0 };
  }
  icon(kind) {
    const g = new THREE.Group();
    if (kind === 'xp') { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? .15 : .34; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .12, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2 }), mat('#6f93ff', { emissive: '#4f74ff', emissiveIntensity: .55, roughness: .3 })); m.position.z = -.06; g.add(m); }
    else if (kind === 'b') { const m = new THREE.Mesh(new THREE.CylinderGeometry(.33, .33, .1, 32), mat('#ffc928', { metalness: .85, roughness: .25, emissive: '#8a5a00', emissiveIntensity: .5 })); m.rotation.x = Math.PI / 2; g.add(m); [-1, 1].forEach(q => { const t = textPlane('Б', .5, { font: '900 100px "Unbounded", sans-serif', color: '#7a4b00', pad: 4 }); t.position.z = q * .056; if (q < 0) t.rotation.y = Math.PI; g.add(t); }); }
    else if (this.ui.badgeCv) { const t = new THREE.CanvasTexture(this.ui.badgeCv); t.colorSpace = THREE.SRGBColorSpace; const p = new THREE.Mesh(new THREE.PlaneGeometry(.86, .86), new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: .05, toneMapped: false, side: THREE.DoubleSide })); g.add(p); }
    else { const m = new THREE.Mesh(new THREE.CylinderGeometry(.36, .36, .11, 6), mat('#ff6fb0', { emissive: '#f2559b', emissiveIntensity: .7, roughness: .25, metalness: .3 })); m.rotation.x = Math.PI / 2; g.add(m); [-1, 1].forEach(q => { const t = textPlane('in4', .34, { font: '900 90px "Unbounded", sans-serif', color: '#fff', pad: 4 }); t.position.z = q * .062; if (q < 0) t.rotation.y = Math.PI; g.add(t); }); }
    return g;
  }
  tw(d, f, o = {}) { return new Promise(r => this.stage.tween(d, f, { ...o, done: r })); }
  go(x, y) { return new Promise(r => { this.gx = x; this.gy = y; this.arrive = r; }); }
  hoist(d) { const a = this.h, b = hOf(d), n = Math.abs(a - b); if (n < .01) return Promise.resolve(); sfx('motor'); return this.tw(.25 + n * .2, k => { this.h = lerp(a, b, k); }, { ease: ease.io }); }
  jaw(o) { const a = this.open; sfx('tick'); return this.tw(.3, k => { this.open = lerp(a, o, k); }); }
  near() { return this.balls.filter(b => b !== this.held).map(b => [b, Math.hypot(b.x - this.x, b.y - this.y)]).sort((a, b) => a[1] - b[1])[0] || [null, 9]; }
  /* виконує програму рядок за рядком */
  async exec(list) {
    if (this.state !== 'aim') return; this.state = 'go'; this.runs++; this.stat(); let dep = 0, got = 0, tip = ''; const P = this.panel, stop = async (l, t) => { P.err(l, t); await this.home(); P.lock(false); this.state = 'aim'; return this.after(got); };
    this.x = 4.5; this.y = 3;
    for (const c of list) {
      P.line(c.line); const [a, b] = c.args;
      if (c.name === 'print') { if (c.text.trim()) { this.ui.flash(c.text.slice(0, 40), 'ok'); await this.tw(.7, () => {}); } continue; }
      if (c.name === 'move') {
        if (a < 0 || a > W) return stop(c.line, `x зараз ${a}, а поле має x від 0 до 9`); if (b < 0 || b > D) return stop(c.line, `y зараз ${b}, а поле має y від 0 до 6`);
        if (dep > 0) return stop(c.line, 'Клешня ще внизу і зачепить кульки. Спершу up()'); this.push = 1; this.x = a; this.y = b; await this.go(a, b);
      } else if (c.name === 'down') {
        if (a < 0 || a > 6) return stop(c.line, `Глибина зараз ${a}, а має бути від 0 до 6`); if (this.held) return stop(c.line, 'У клешні вже є кулька. Спершу drop()');
        const [n, d] = this.near(), lim = n && d < 1 ? 6 - n.k : 6;
        if (n && d < 1 && d > TOL && a > lim - 1.2) { await this.hoist(lim - 1.2); this.hit(n); return stop(c.line, `Клешня зачепила кульку збоку. ${this.where(n)}`); }
        if (a > lim + .25) { await this.hoist(lim); this.hit(n); return stop(c.line, 'Занизько: клешня вперлася. Скільки кубиків під кулькою?'); }
        await this.hoist(a); dep = a;
      } else if (c.name === 'grab') {
        if (this.held) return stop(c.line, 'Клешня вже тримає кульку'); const [n, d] = this.near(), ok = n && d <= TOL && Math.abs(dep - (6 - n.k)) <= .26;
        await this.jaw(ok ? .38 : .05); if (ok) { this.held = n; n.hx = n.x - this.x; n.hy = n.y - this.y; sfx('coin'); }
        else { tip = dep === 0 ? 'Клешня схопила повітря: спершу опустись через down()' : n && d <= TOL ? 'Не дістала! Збільш число в down()' : `Тут порожньо. ${this.where(n)}`; return stop(c.line, tip); }
      } else if (c.name === 'up') { await this.hoist(0); dep = 0; }
      else if (c.name === 'drop') {
        if (dep > 0) return stop(c.line, 'Спершу підніми клешню: up()'); if (!this.held) return stop(c.line, 'Клешня порожня. Спершу grab()');
        const n = this.held; this.x = 1.6; this.y = 0; await this.go(1.6, .2); this.x = 1.6; this.y = .2; this.jaw(1); this.held = null; await this.deliver(n); got++;
      }
    }
    if (this.held) return stop(null, dep > 0 ? 'Кулька в клешні, але ще внизу. Додай up() і drop()' : 'Кулька в клешні! Додай drop(), щоб привезти приз'); if (!got) return stop(null, 'Програма закінчилась, а кульку не схоплено. Додай grab()');
    await this.home(); P.lock(false); this.state = 'aim'; this.after(got);
  }
  where(n) { if (!n) return ''; const dx = n.x - this.x, dy = n.y - this.y, m = []; if (Math.abs(dx) > .2) m.push(dx > 0 ? 'x має бути більший' : 'x має бути менший'); if (Math.abs(dy) > .2) m.push(dy > 0 ? 'y має бути більший' : 'y має бути менший'); return WAVES[this.wv].quiz ? 'Перевір x та y' : 'До найближчої кульки: ' + m.join(', '); }
  hit(n) { sfx('bad'); this.stage.shake(.12); if (n) n.o.userData.w = 1; }
  async home() { const b = this.held; if (b) { this.held = null; const p = b.o.position.clone(), q = new THREE.Vector3(wx(b.x), RB + U * b.k, wz(b.y)); this.jaw(1); await this.tw(.45, k => { b.o.position.lerpVectors(p, q, k); }); } else this.jaw(1); await this.hoist(0); this.push = 0; this.x = 4.5; this.y = 3; await this.go(4.5, 3); }
  after() {
    if (this.balls.some(b => b.kind !== 'no')) return this.quiz(); for (let i = this.wv + 1; i < WAVES.length; i++) if (this.left(i)) return this.wave(i);
    this.state = 'end'; const n = this.runs; this.ui.end(n <= 12 ? 3 : n <= 20 ? 2 : 1, Math.max(100, 1000 - n * 30), `Усі призи твої! Запусків: ${n}`);
  }
  async deliver(b) {
    this.balls.splice(this.balls.indexOf(b), 1); sfx('whoosh'); const p = b.o.position.clone(), st = b.st; this.tw(.4, k => st.scale.setScalar(Math.max(.01, 1 - k))).then(() => this.scene.remove(st));
    await this.tw(.55, k => { b.o.position.set(lerp(p.x, wx(1.7), k), lerp(p.y, .2, k) + Math.sin(k * Math.PI) * 1.2 - k * k * .0, lerp(p.z, D / 2 + 2.2, k)); }, { ease: k => k }); sfx('hop'); await this.tw(.16, () => {});
    if (b.kind === 'no') { this.scene.remove(b.o); this.ui.flash('Порожня! Порахуй ще раз', 'bad'); sfx('bad'); return this.tw(1.2, () => {}); }
    if (b.o.userData.q) { b.o.remove(b.o.userData.q); b.ic.visible = b.gl.visible = true; } await new Promise(r => { this.shown = r; this.show(b); }); this.state = 'go';
  }
  show(b) {
    const S = this.stage, p0 = b.o.position.clone(), cam = this.camera, dir = new THREE.Vector3(); this.state = 'show'; const K = KIND[b.kind];
    const target = () => { cam.getWorldDirection(dir); return cam.position.clone().addScaledVector(dir, 14); }; b.top.traverse(o => { o.renderOrder = 20; });
    const rays = this.rays = new THREE.Group(); for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.34, 5), new THREE.MeshBasicMaterial({ color: K.g, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); const g = new THREE.Group(); g.rotation.z = i * Math.PI / 6; m.position.y = 2.7; g.add(m); rays.add(g); } this.scene.add(rays); sfx('ok');
    S.tween(.9, k => { const t = target(); b.o.position.lerpVectors(p0, t, k); b.o.scale.setScalar(1 + k * 1.9); b.o.rotation.set(0, k * 9, 0); }, { ease: ease.back, done: () => {
      sfx('win'); const t = target(); rays.position.copy(t).addScaledVector(dir, 1.5); rays.quaternion.copy(cam.quaternion); rays.scale.setScalar(2); this.parts.burst(t.x, t.y, t.z, 70, [K.c, K.g, '#fff', C.lime], { v: 9, s: .28, g: 4, k: 2, dr: 1 }); b.gl.material.opacity = .4; b.gl.scale.setScalar(2.4);
      S.tween(.6, k => { b.top.position.y = k * .95; b.top.rotation.z = -k * .8; b.top.position.x = k * .5; b.bot.position.y = -k * .55; b.ic.scale.setScalar(1 + k * 1.05); b.ic.position.y = .16 + k * .12; rays.children.forEach(r => { r.children[0].material.opacity = .2 * k; }); }); this.ui.prize(K.t(b.v), b.kind, b.pid); this.won.push(b); this.stat();
      const until = S.t + 2.1; this.spin = b; S.after(2.1, () => { this.spin = null; S.tween(.45, k => { b.o.scale.setScalar(2.9 * (1 - k) + .001); rays.scale.setScalar(2 * (1 - k * .98)); }, { done: () => { this.scene.remove(b.o, rays); this.rays = null; this.shown(); } }); });
    } });
  }
  pointer() {}
  key() {}
  resize(w, h) { this.W = w; this.H = h; }
  update(dt, t) {
    const cx = this.cx ?? 4.5, cy = this.cy ?? 3, sp = 7 * dt, mv = (a, b) => Math.abs(b - a) < sp ? b : a + Math.sign(b - a) * sp; const px = cx, pz = cy; this.cx = mv(cx, this.gx); this.cy = mv(cy, this.gy); const there = this.cx === this.gx && this.cy === this.gy; if (there && this.arrive) { const f = this.arrive; this.arrive = null; f(); }
    const vx = (this.cx - px) / dt, vz = (this.cy - pz) / dt; this.sw = damp(this.sw || 0, -vx * .035, 5, dt); this.sz = damp(this.sz || 0, -vz * .035, 5, dt); this.stickM.rotation.z = damp(this.stickM.rotation.z, -clamp(vx, -1, 1) * .4, 10, dt); this.stickM.rotation.x = damp(this.stickM.rotation.x, -clamp(vz, -1, 1) * .4, 10, dt); this.btn.scale.y = this.state === 'go' ? .5 : 1;
    const X = wx(this.cx), Z = wz(this.cy), L = TOP - this.h; this.beam.position.x = X; this.cart.position.set(X, TOP, Z); const kx = X + Math.sin(this.sw) * L, kz = Z - Math.sin(this.sz) * L; this.claw.position.set(kx, this.h, kz); this.claw.rotation.set(-this.sz, 0, this.sw); const a = new THREE.Vector3(X, TOP - .2, Z), b = new THREE.Vector3(kx, this.h + .6, kz); this.cable.position.lerpVectors(a, b, .5); this.cable.scale.y = a.distanceTo(b); this.cable.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), a.sub(b).normalize());
    this.fing.forEach(([p, q]) => { p.rotation.z = .12 + this.open * .62; q.rotation.z = -.62 - this.open * .15; });
    if (this.held) { const o = this.held; o.o.position.set(kx + o.hx * .4, this.h - 1.08, kz - o.hy * .4); o.o.rotation.z = this.sw; }
    this.balls.forEach((o, i) => { o.ic.rotation.y = t * 1.6 + i; o.gl.material.opacity = .2 + Math.sin(t * 2 + i) * .08; if (o.o.userData.w > 0) { o.o.userData.w -= dt; o.o.position.x = wx(o.x) + Math.sin(t * 40) * .06 * o.o.userData.w; } });
    if (this.spin) { this.spin.ic.rotation.y = t * 2.4; this.spin.o.rotation.y = damp(this.spin.o.rotation.y, 2 * Math.PI - Math.PI / 4, 3, dt); } if (this.rays) this.rays.rotateZ(dt * .5);
    const aim = !this.held && this.state !== 'show' && this.state !== 'end'; const under = this.balls.find(q => Math.hypot(q.x - this.cx, q.y - this.cy) < RB * .95), dd = under ? Math.hypot(under.x - this.cx, under.y - this.cy) : 0, ly = under ? U * under.k + RB + Math.sqrt(Math.max(0, RB * RB - dd * dd)) : .04, ok = under && dd < TOL; this.laser.visible = this.dot.visible = this.ring.visible = aim; const top = this.h - .3; this.laser.position.set(X, (top + ly) / 2, Z); this.laser.scale.y = top - ly; this.dot.position.set(X, ly + .03, Z); this.ring.position.set(X, ly + .02, Z); const lc = ok ? C.lime : '#ff2f5e'; this.laser.material.color.set(lc); this.dot.material.color.set(lc); this.ring.material.color.set(lc);
    this.lamps.forEach((m, i) => { const on = this.state === 'show' ? (Math.floor(t * 10) + i) % 2 : (i - Math.floor(t * 9)) % 6 === 0; m.material.color.set(['#ffd95e', '#ff7ab8', '#d3f75b'][i % 3]).multiplyScalar(on ? 1.9 : .25); });
    // ізометрія: камера дивиться з ближнього кута, на телефоні верх стінок ховається під кнопки
    const cam = this.camera, { asp, kh } = room(cam, this.W, this.H, this.ui.box), port = asp < 1.45; this.pz = damp(this.pz ?? 0, this.push, 2.5, dt); const need = Math.max(port ? 13.2 : 15, 15 / asp) * (1 - .04 * this.pz), hh = need * kh / 2, ww = hh * this.W / this.H; cam.left = -ww; cam.right = ww; cam.top = hh; cam.bottom = -hh; const a2 = Math.PI / 4 + Math.sin(t * .3) * .02, yy = need < 14 ? 2.35 : 2.9;
    cam.position.set(-Math.sin(a2) * 32.8, yy + 24, Math.cos(a2) * 32.8); cam.lookAt(0, yy, 0); cam.updateProjectionMatrix(); this.parts.update(dt);
  }
}
