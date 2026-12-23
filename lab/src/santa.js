/* Гра 1: Санта летить у димохід. Парабола, змінні kut і syla, вітер. */
import { THREE, C, mat, neon, rbox, glow, robot, Parts, sun, sky, stars, fit, clamp, lerp, damp, rnd, pick, sfx, textSprite, ease, room } from './engine.js';
export const G = 9.8, K = .32, R = .62;
/* x — центр будинку, w/h — розмір, cx — зсув димаря, cw — півширина отвору, wall:[x,h], wind — прискорення вітру */
export const LEVELS = [
  { x: 15, w: 6, h: 3.4, cx: 1.4, ch: 2, cw: 1.15, wind: 0, aim: 1, tip: 'Тягни від гармати або змінюй числа в коді', task: 'Зміни числа <b>kut</b> і <b>syla</b> так, щоб Санта влучив у димохід.', src: 'kut = 45\nsyla = 40\nzapusk(kut, syla)' },
  { x: 27, w: 7, h: 4.2, cx: -1.6, ch: 2.2, cw: 1.1, wind: 0, aim: 1, tip: 'Цей будинок далі', task: 'Змінні є, а гармата мовчить. Допиши команду <b>zapusk</b>.', src: 'kut = 45\nsyla = 40\n' },
  { x: 24, w: 6, h: 3.2, cx: 1.2, ch: 1.8, cw: 1.1, wind: 0, wall: [13, 9.5], tip: 'Вежа заважає: потрібен більший кут', task: 'У коді <b>дві помилки</b>. Знайди їх, а потім підбери числа.', src: 'kut = "60"\nSyla = 45\nzapusk(kut, syla)' },
  { x: 25, w: 7, h: 4, cx: 0, ch: 2.2, cw: 1.1, wind: -2.5, tip: 'Вітер дме назустріч і гальмує політ', task: 'Напиши програму сам: створи <b>kut</b> і <b>syla</b>, потім запусти.', src: '', need: 'vars' },
  { x: 29, w: 6, h: 5.2, cx: 1, ch: 2, cw: 1, wind: 2, wall: [15, 8], tip: 'Вітер дме в спину', task: 'Останній будинок! Спершу Санта вітається через <b>print</b>, потім летить.', src: '', need: 'print' }];
const PX = 0, PY = 1.9;   // вісь гармати
const muzzle = a => [PX + Math.cos(a) * 2.1, PY + Math.sin(a) * 2.1];
/* крок фізики: повертає 'in' | 'stop' | null. Спільний для гри й перевірки рівнів */
export function stepBody(b, L, dt) {
  b.vy -= G * dt; b.vx += (b.y > .8 && !b.hit ? L.wind : 0) * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.ev = null;
  const hx = L.x, top = L.h + 2.1, chx = hx + L.cx, chT = L.h + 2.1 * (1 - Math.abs(L.cx) / (L.w / 2 + .5)) + L.ch;
  const bounce = (nx, ny, e, f) => { const d = b.vx * nx + b.vy * ny; if (d > 0) return; b.vx -= (1 + e) * d * nx; b.vy -= (1 + e) * d * ny; const tx = -ny, ty = nx, vt = b.vx * tx + b.vy * ty; b.vx -= vt * f * tx; b.vy -= vt * f * ty; b.hit = true; if (d < -1.5) b.ev = 'bump'; };
  // отвір димаря
  if (Math.abs(b.x - chx) < L.cw && b.y < chT + .25 && b.y > chT - 1.4 && b.vy < 0) return 'in';
  const boxHit = (x0, x1, y1) => { const px = clamp(b.x, x0, x1), py = Math.min(b.y, y1), dx = b.x - px, dy = b.y - py, d = Math.hypot(dx, dy); if (d >= R || (!dx && !dy && b.y < y1 && false)) return; if (d > 1e-6) { b.x = px + dx / d * R; b.y = py + dy / d * R; bounce(dx / d, dy / d, .3, .12); } else { const l = b.x - x0, r = x1 - b.x; if (l < r) { b.x = x0 - R; bounce(-1, 0, .3, .1); } else { b.x = x1 + R; bounce(1, 0, .3, .1); } } };
  boxHit(chx - L.cw - .35, chx - L.cw, chT); boxHit(chx + L.cw, chx + L.cw + .35, chT);
  boxHit(hx - L.w / 2, hx + L.w / 2, L.h);
  // двосхилий дах
  const hw = L.w / 2 + .5, k = 2.1 / hw, dx = b.x - hx; if (Math.abs(dx) < hw + .2) { const ry = L.h + 2.1 - Math.abs(dx) * k, n = Math.hypot(k, 1), dist = (b.y - ry) / n; if (dist < R && b.y > L.h - .6) { const s = Math.sign(dx) || 1; b.x += s * k / n * (R - dist); b.y += (R - dist) / n; bounce(s * k / n, 1 / n, .25, .03); } }
  if (L.wall) boxHit(L.wall[0] - 1.3, L.wall[0] + 1.3, L.wall[1]);
  if (b.y < R) { b.y = R; bounce(0, 1, .38, .18); if (Math.abs(b.vy) < 1) b.vx *= Math.pow(.05, dt); }
  if ((b.y <= R + .05 && Math.hypot(b.vx, b.vy) < .5) || b.x > 60 || b.x < -16) return 'stop';
  return null;
}
export const fire = (kut, syla) => { const a = kut * Math.PI / 180, [x, y] = muzzle(a), v = syla * K; return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, hit: false }; };

export class Santa {
  constructor(ui) {
    this.ui = ui; const s = this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(40, 1, .1, 400); this.bloom = [.22, .5, 1];
    s.fog = new THREE.Fog('#27356f', 60, 150); sky(s, [[0, '#070b24'], [.32, '#121b50'], [.47, '#3b4aa0'], [.5, '#8b7fd0'], [1, '#27356f']], 180); this.st = stars(s, 420, 170, 1.8);
    s.add(new THREE.HemisphereLight('#a9b8ff', '#5a5fa8', 1.5)); this.sun = sun(s, '#cfd8ff', 2.1, 2, 32, 24, 34, 2048); this.sun.target.position.set(16, 0, 0);
    // місяць
    const moon = new THREE.Mesh(new THREE.SphereGeometry(6, 32, 20), new THREE.MeshBasicMaterial({ color: '#fff3d0', fog: false })); moon.position.set(38, 40, -95); const mg = glow('#ffe9b8', 44, .5); mg.position.copy(moon.position); mg.material.fog = false; s.add(moon, mg);
    // сніг: хвилясте поле
    const g = new THREE.PlaneGeometry(260, 130, 110, 54); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), far = Math.max(0, -z - 7), near = Math.max(0, z - 6); p.setY(i, Math.sin(x * .09 + 1) * Math.min(4, far * .16) + Math.min(9, far * .13) + Math.sin(x * .3) * .25 * Math.min(1, near) - near * .06 - .02); } g.computeVertexNormals();
    const sn = new THREE.Mesh(g, mat('#eaf0ff', { roughness: .95 })); sn.receiveShadow = true; s.add(sn); const gy = (x, z) => { const far = Math.max(0, -z - 7); return Math.sin(x * .09 + 1) * Math.min(4, far * .16) + Math.min(9, far * .13); };
    // ялинки
    const tm = [mat('#1f6b50', { flatShading: true }), mat('#2a8463', { flatShading: true })], tw = mat('#f4f7ff'), tr = mat('#5b3a2a');
    for (let i = 0; i < 46; i++) { const t = new THREE.Group(), k = rnd(.8, 1.9), x = rnd(-34, 66), z = i < 38 ? rnd(-46, -9) : rnd(9, 12); if (z > 0 && x > -6 && x < 40) continue; const m = tm[i % 2]; rbox(.5, 1, .5, 0, tr, 0, .5, 0, t); for (let j = 0; j < 3; j++) { const c = new THREE.Mesh(new THREE.ConeGeometry(1.7 - j * .42, 1.8, 7), m); c.position.y = 1.7 + j * 1.05; c.castShadow = true; const w = new THREE.Mesh(new THREE.ConeGeometry((1.7 - j * .42) * .62, .68, 7), tw); w.position.y = 2.3 + j * 1.05; t.add(c, w); } t.scale.setScalar(k); t.position.set(x, gy(x, z) - .1, z); t.rotation.y = rnd(6); s.add(t); }
    // далекі хатинки з вікнами
    for (let i = 0; i < 8; i++) { const h = new THREE.Group(), x = -26 + i * 12 + rnd(-3, 3), z = rnd(-30, -18); rbox(4, 2.6, 3.4, .1, pick(['#8a4b46', '#46598a', '#7a5a86']), 0, 1.3, 0, h); const r = new THREE.Mesh(new THREE.ConeGeometry(3.5, 1.9, 4), tw); r.rotation.y = Math.PI / 4; r.position.y = 3.4; h.add(r); [-1, 1].forEach(q => { const w = new THREE.Mesh(new THREE.PlaneGeometry(.8, .8), neon('#ffc861', 1.5)); w.position.set(q, 1.4, 1.73); h.add(w); }); h.position.set(x, gy(x, z), z); h.rotation.y = rnd(-.3, .3); s.add(h); }
    this.parts = new Parts(s, 520); this.buildCannon(); this.house = null; this.ghosts = [];
    // Санта = робот у костюмі Миколая
    this.bot = robot({ hoodie: 'red', accent: 'white', shoes: 'black', emotion: 'wow', costume: 'costume-nicholas' }, 2.5); this.body = new THREE.Group(); this.bot.root.position.y = -1.15; this.body.add(this.bot.root); s.add(this.body);
    // падаючий сніг
    const N = 520, sp = new Float32Array(N * 3); for (let i = 0; i < N; i++) sp.set([rnd(-25, 60), rnd(0, 34), rnd(-26, 14)], i * 3); const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); this.snow = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#fff', size: .17, transparent: true, opacity: .9, depthWrite: false })); s.add(this.snow);
    // приціл
    this.dots = Array.from({ length: 12 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(.17 - i * .008, 10, 8), neon('#d3f75b', 1.3)); s.add(m); return m; });
    this.cam = { x: 12, y: 8, z: 40, tx: 12, ty: 6 }; this.lv = 0; this.shots = 0; this.kut = 45; this.syla = 40; this.state = 'aim'; this.drag = false;
  }
  start() {
    this.panel = this.ui.editor({ cmds: { zapusk: [['kut', 'syla'], 'кут 5–85, сила 20–80'] }, run: 'Запуск', onChange: c => this.live(c), onRun: (l, c) => this.run(l, c) });
    this.level(0);
  }
  buildCannon() {
    const g = this.can = new THREE.Group(), s = this.scene, red = mat('#e5342b', { roughness: .3 }), wh = mat('#fff', { roughness: .35 }), ink = mat('#24242c', { metalness: .5, roughness: .4 }), gold = mat('#ffc928', { metalness: .7, roughness: .28 });
    for (let i = 0; i < 6; i++) { const r = .98 + (i === 5 ? .16 : 0), c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, .56, 28, 1, i === 5), i % 2 ? wh : red); c.rotation.z = -Math.PI / 2; c.position.x = -.6 + i * .56; c.castShadow = true; g.add(c); }
    const cap = new THREE.Mesh(new THREE.SphereGeometry(.98, 24, 16), red); cap.position.x = -.85; cap.castShadow = true; const ring = new THREE.Mesh(new THREE.TorusGeometry(1.12, .13, 12, 32), gold); ring.rotation.y = Math.PI / 2; ring.position.x = 2.45; g.add(cap, ring); g.position.set(PX, PY, 0); s.add(g);
    [-1.25, 1.25].forEach(z => { const w = new THREE.Mesh(new THREE.TorusGeometry(1.1, .2, 12, 30), ink); w.position.set(PX - .2, 1.25, z); w.castShadow = true; s.add(w); for (let i = 0; i < 4; i++) { const b = rbox(2.1, .14, .16, .04, gold, PX - .2, 1.25, z, s); b.rotation.z = i * Math.PI / 4; } const h = new THREE.Mesh(new THREE.SphereGeometry(.28, 14, 10), gold); h.position.set(PX - .2, 1.25, z * 1.08); s.add(h); });
    rbox(3, .5, 1.6, .12, ink, PX - 1, .9, 0, s);
  }
  /* гармата й приціл одразу слухаються чисел у коді */
  live(c) { const n = k => { const m = c.match(new RegExp('^\\s*' + k + '\\s*=\\s*(\\d+\\.?\\d*)\\s*(#.*)?$', 'mi')); return m ? +m[1] : null; }, z = c.match(/zapusk\(\s*(\d+\.?\d*)\s*,\s*(\d+\.?\d*)\s*\)/), a = z ? +z[1] : n('kut'), b = z ? +z[2] : n('syla'); if (a != null) this.kut = clamp(a, 5, 85); if (b != null) this.syla = clamp(b, 20, 80); }
  run(list, code) {
    const P = this.panel, z = list.filter(q => q.name === 'zapusk'), pr = list.find(q => q.name === 'print'), no = (l, t) => { P.err(l, t); P.lock(false); };
    if (z.length > 1) return no(z[1].line, 'Санта в нас один: залиш один zapusk'); const [k, s] = z[0].args;
    if (k < 5 || k > 85) return no(z[0].line, `kut зараз ${k}, а гармата повертається від 5 до 85`); if (s < 20 || s > 80) return no(z[0].line, `syla зараз ${s}, а має бути від 20 до 80`);
    if (this.L.need && !(/^\s*kut\s*=/m.test(code) && /^\s*syla\s*=/m.test(code))) return no(null, 'Створи дві змінні: kut і syla');
    if (this.L.need === 'print' && (!pr || list.indexOf(pr) > list.indexOf(z[0]) || !pr.text.trim())) return no(null, 'Спершу привітання: print("Хо-хо-хо!") має стояти перед zapusk');
    P.line(z[0].line); this.kut = k; this.syla = s; if (!pr) return this.shoot(); this.say(pr.text); this.stage.after(1.5, () => this.shoot(true));
    this.state = 'say';
  }
  say(t) { const b = textSprite(t.split('\n')[0].slice(0, 26), 1.5, { font: '800 64px "Manrope", sans-serif', bg: '#fff', color: '#16161b', pad: 30 }); b.position.set(PX + 2.6 + b.scale.x / 2 - 1.5, PY + 5, 1); b.material.depthTest = false; b.renderOrder = 9; this.scene.add(b); const w = b.scale.x, h = b.scale.y; this.stage.tween(.3, k => b.scale.set(w * k + .001, h * k + .001, 1), { ease: ease.back }); sfx('ok'); this.stage.after(1.6, () => this.scene.remove(b)); }
  level(i) {
    this.lv = i; const L = this.L = LEVELS[i], s = this.scene; if (this.house) { const o = this.house; this.scene.remove(o); }
    this.ghosts.forEach(g => s.remove(g)); this.ghosts = [];
    const h = this.house = new THREE.Group(), wallC = ['#d9605a', '#5a82d9', '#e0a04a', '#8f6bd9', '#4aa98a'][i], brick = mat('#b5493c'), wh = mat('#f6f8ff', { roughness: .9 });
    rbox(L.w, L.h, 6, .12, wallC, 0, L.h / 2, 0, h); const hw = L.w / 2 + .5, len = Math.hypot(hw, 2.1), an = Math.atan2(2.1, hw);
    [-1, 1].forEach(q => { const r = rbox(len + .1, .42, 7, .12, mat('#4a3040'), q * hw / 2, L.h + 1.05, 0, h); r.rotation.z = -q * an; const w = rbox(len + .2, .34, 7.1, .16, wh, q * hw / 2, L.h + 1.32, 0, h); w.rotation.z = -q * an; });
    const tri = new THREE.Shape([new THREE.Vector2(-L.w / 2, 0), new THREE.Vector2(L.w / 2, 0), new THREE.Vector2(0, 2)]), tg = new THREE.Mesh(new THREE.ShapeGeometry(tri), mat(wallC, { side: THREE.DoubleSide })); tg.position.set(0, L.h - .02, 2.98); h.add(tg);
    this.win = neon('#ffc861', .22); const wins = []; const nW = L.w > 6 ? 3 : 2; for (let k = 0; k < nW; k++) { const x = (k - (nW - 1) / 2) * 2, m = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), this.win); m.position.set(x, L.h * .58, 3.03); h.add(m); rbox(1.4, .14, .16, .03, wh, x, L.h * .58 - .66, 3.05, h); rbox(.1, 1.15, .06, 0, wh, x, L.h * .58, 3.06, h); rbox(1.15, .1, .06, 0, wh, x, L.h * .58, 3.06, h); wins.push(m); }
    const wreath = new THREE.Mesh(new THREE.TorusGeometry(.42, .13, 8, 20), mat('#2f8f55')); wreath.position.set(0, L.h + .75, 3.08); h.add(wreath);
    // гірлянда
    this.bulbs = []; for (let k = 0; k <= 12; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.12, 8, 6), neon(pick([C.lime, C.pink, C.gold, '#6ec6ff']), 1.8)); const x = -L.w / 2 + k * L.w / 12; b.position.set(x, L.h - .15 - Math.abs(Math.sin(k * Math.PI / 4)) * .25, 3.15); h.add(b); this.bulbs.push(b); }
    // димар з отвором
    const base = L.h + 2.1 * (1 - Math.abs(L.cx) / hw), T = base + L.ch; this.chT = T; const cw = L.cw, y0 = L.h, H = T - y0;
    [[-cw - .18, .35, 2 * cw + .7], [cw + .18, .35, 2 * cw + .7]].forEach(([x, w, d]) => rbox(w, H, d, .05, brick, L.cx + x, y0 + H / 2, 0, h)); [-1, 1].forEach(q => rbox(2 * cw, H, .35, .05, brick, L.cx, y0 + H / 2, q * (cw + .18), h));
    [[-cw - .18, 0, .55, 2 * cw + .95], [cw + .18, 0, .55, 2 * cw + .95], [0, cw + .18, 2 * cw + .9, .55], [0, -cw - .18, 2 * cw + .9, .55]].forEach(([x, z, w, d]) => rbox(w, .3, d, .12, wh, L.cx + x, T + .05, z, h));
    const hole = new THREE.Mesh(new THREE.PlaneGeometry(cw * 2, cw * 2), new THREE.MeshBasicMaterial({ color: '#0a0608' })); hole.rotation.x = -Math.PI / 2; hole.position.set(L.cx, T - 1.3, 0); h.add(hole);
    const beam = this.beam = new THREE.Mesh(new THREE.CylinderGeometry(cw * .9, cw * .9, 16, 24, 1, true), new THREE.MeshBasicMaterial({ color: C.lime, transparent: true, opacity: .13, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })); beam.position.set(L.cx, T + 8, 0); h.add(beam);
    // вежа-перешкода
    if (L.wall) { const [wx, H2] = L.wall, x = wx - L.x, st = mat('#9fb0dd'); for (let y = 0; y < H2 - .1; y += 1.2) { const hh = Math.min(1.2, H2 - y); rbox(2.6, hh - .06, 3.6, .1, st, x, y + hh / 2, 0, h); } for (let k = -1; k <= 1; k++) rbox(2.8, .5, .8, .15, wh, x, H2 + .05, k * 1.3, h); const f = rbox(.1, 1.8, .1, 0, '#3a3a44', x, H2 + 1, 0, h); const fl = rbox(1, .6, .05, .02, C.pink, x + .5, H2 + 1.6, 0, h); }
    // флюгер-прапор показує вітер
    this.flag = null; if (L.wind) { const p = new THREE.Group(); rbox(.14, 5, .14, 0, '#d8def5', 0, 2.5, 0, p); this.flag = new THREE.Group(); this.flag.position.y = 4.6; const q = Math.sign(L.wind); for (let k = 0; k < 5; k++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.42 - k * .06, .47 - k * .06, .55, 14), mat(k % 2 ? '#fff' : '#ff4632')); c.rotation.z = Math.PI / 2 * q; c.position.x = q * (.3 + k * .55); this.flag.add(c); } p.add(this.flag); p.position.set(6 - L.x, 0, -3.5); h.add(p); }
    h.position.x = L.x; s.add(h); h.scale.setScalar(.01); this.stage.tween(.7, k => h.scale.setScalar(Math.max(.01, k)), { ease: ease.back });
    this.state = 'aim'; this.span = L.x + L.w / 2 + 3; this.ui.info(`Будинок ${i + 1} з ${LEVELS.length}`); this.ui.hint(L.tip + (L.wind ? ` · viter = ${L.wind > 0 ? '+' : ''}${L.wind}` : '')); this.panel.task(L.task); this.panel.set(L.src); this.reset();
  }
  reset() { this.state = 'aim'; this.bot.root.visible = true; this.body.scale.setScalar(1); this.b = null; this.bot.o.emotion = 'happy'; this.bot.face(false); this.panel && this.panel.lock(false); }
  shoot(said) {
    if (this.state !== 'aim' && !said) return; this.shots++; this.state = 'fly'; this.b = fire(this.kut, this.syla); this.ft = 0; this.trail = []; this.panel.lock(true); this.ui.score(this.shots, 'Пострілів');
    const [x, y] = muzzle(this.kut * Math.PI / 180); this.parts.burst(x, y, 0, 46, ['#fff', '#dfe6ff', '#ffc861'], { v: 9, s: .42, g: 1, l: 1, dr: 2 }); this.stage.shake(.35); this.rec = 1; sfx('cannon'); this.bot.o.emotion = 'wow'; this.bot.face(false);
  }
  /* слід минулого пострілу лишається на екрані */
  ghost(pts) { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .75 }), ge = new THREE.SphereGeometry(.13, 8, 6); pts.forEach(([x, y]) => { const d = new THREE.Mesh(ge, m); d.position.set(x, y, 0); g.add(d); }); const last = pts[pts.length - 1]; if (last) { const t = textSprite(`${this.kut}° · ${this.syla}`, .95, { font: '800 48px "Manrope", sans-serif', bg: 'rgba(22,22,27,.8)', pad: 18 }); const top = pts.reduce((a, b) => b[1] > a[1] ? b : a); t.position.set(top[0], top[1] + 1, 0); g.add(t); } this.scene.add(g); this.ghosts.push(g); if (this.ghosts.length > 2) this.scene.remove(this.ghosts.shift()); this.ghosts.slice(0, -1).forEach(q => { q.children[0].material.opacity = .25; q.children[q.children.length - 1].visible = false; }); }
  success() { this.ui.solved && this.ui.solved();
    const L = this.L; this.state = 'in'; this.panel.lock(true); sfx('whoosh'); const x = L.x + L.cx, T = this.chT, sx = this.b.x, sy = this.b.y;
    this.stage.tween(.55, k => { this.body.position.set(lerp(sx, x, Math.min(1, k * 2)), lerp(sy, T - 2.4, k), 0); this.body.rotation.z = lerp(this.body.rotation.z, 0, .3); this.body.scale.setScalar(1 - k * .25); }, { ease: k => k * k, done: () => {
      this.bot.root.visible = false; this.win.color.set('#ffc861').multiplyScalar(2.1); this.beam.visible = false; this.stage.shake(.25); sfx('win'); this.parts.burst(x, T + .3, 0, 60, ['#8c8c96', '#5c5c66', '#ffc861'], { v: 6, up: 4, s: .4, g: 3, dr: 1 }); this.ui.flash('Влучно!', 'ok');
      for (let i = 0; i < 6; i++) this.stage.after(.25 + i * .28, () => { const fx = L.x + rnd(-7, 7), fy = rnd(13, 19), c = pick([[C.lime, '#fff'], [C.pink, '#ffc0dd'], [C.gold, '#fff'], ['#6ec6ff', '#fff']]); this.parts.burst(fx, fy, rnd(-6, 0), 44, c, { v: 9, s: .28, g: 4, k: 2, dr: 1.4, l: 1.4 }); sfx('boom'); });
      this.stage.after(2.6, () => { if (this.lv + 1 < LEVELS.length) this.level(this.lv + 1); else { const n = this.shots; this.ui.end(n <= 12 ? 3 : n <= 22 ? 2 : 1, Math.max(0, 1000 - n * 40), `Усі подарунки на місці. Пострілів: ${n}`); } });
    } });
  }
  pointer(type, p) {
    if (this.state !== 'aim' || this.lv) return; const v = new THREE.Vector3(p.nx, p.ny, .5).unproject(this.camera), o = this.camera.position, k = -o.z / (v.z - o.z), x = o.x + (v.x - o.x) * k, y = o.y + (v.y - o.y) * k;
    if (type === 'down') this.drag = true; if (type === 'up') { this.drag = false; return; } if (!this.drag) return;
    const dx = x - PX, dy = y - PY; if (Math.hypot(dx, dy) < 1.6) return; this.kut = Math.round(clamp(Math.atan2(dy, Math.max(.01, dx)) * 180 / Math.PI, 5, 85)); this.syla = Math.round(clamp(Math.hypot(dx, dy) * 80 / Math.max(14, this.span * .72), 20, 80)); const { kut, syla } = this; this.panel.set(this.panel.get().replace(/^(\s*kut\s*=).*$/m, `$1 ${kut}`).replace(/^(\s*syla\s*=).*$/m, `$1 ${syla}`)); this.kut = kut; this.syla = syla;
  }
  key() {}
  resize(w, h) { this.W = w; this.H = h; }
  update(dt, t) {
    const a = this.kut * Math.PI / 180; this.rec = damp(this.rec || 0, 0, 6, dt); this.can.rotation.z = damp(this.can.rotation.z, a, 16, dt); this.can.position.set(PX - Math.cos(a) * .6 * this.rec, PY - Math.sin(a) * .4 * this.rec, 0);
    const [mx, my] = muzzle(this.can.rotation.z); this.bot.pose(t, false);
    if (this.state === 'aim' || this.state === 'say') { this.body.position.set(mx - Math.cos(a) * .55, my - Math.sin(a) * .55, 0); this.body.rotation.z = this.can.rotation.z - Math.PI / 2; this.bot.root.rotation.y = .9; this.bot.arms[1].rotation.z = 2.2 + Math.sin(t * 9) * .3; }
    const show = this.state === 'aim' && !!this.L.aim, f = fire(this.kut, this.syla); this.dots.forEach((d, i) => { d.visible = show; const q = (i + 1 + (t * 2 % 1)) * .055; d.position.set(f.x + f.vx * q, f.y + f.vy * q - G * q * q / 2, 0); });
    if (this.state === 'fly') {
      const b = this.b; let r = null; for (let i = 0; i < 4 && !r; i++) { r = stepBody(b, this.L, dt / 4); if (b.ev) { this.parts.burst(b.x, b.y - .4, 0, 16, ['#fff', '#dfe6ff'], { v: 4, s: .28, g: 8 }); sfx('hop'); b.ev = null; this.bot.o.emotion = 'dizzy'; this.bot.face(false); } }
      this.ft += dt; this.body.position.set(b.x, b.y, 0); const v = Math.hypot(b.vx, b.vy); this.body.rotation.z = b.hit ? this.body.rotation.z - b.vx * dt * 1.2 : Math.atan2(b.vy, b.vx) - Math.PI / 2; this.bot.root.rotation.y = .9 + (b.hit ? 0 : this.ft * 5); this.bot.arms[0].rotation.z = -2.6; this.bot.arms[1].rotation.z = 2.6;
      if (!b.hit && (this.trail.length === 0 || Math.hypot(b.x - this.trail[this.trail.length - 1][0], b.y - this.trail[this.trail.length - 1][1]) > 1)) this.trail.push([b.x, b.y]);
      if (v > 3) for (let i = 0; i < 2; i++) this.parts.add(b.x + rnd(-.4, .4), b.y + rnd(-.4, .4), rnd(-.4, .4), { vx: rnd(-1, 1), vy: rnd(-1, 1), vz: rnd(-1, 1), l: rnd(.4, .9), s: .2, color: pick([C.gold, '#fff', C.pink]), k: 1.8, g: 1 });
      if (r === 'in') this.success(); else if (r === 'stop' || this.ft > 9) { const dx = b.hit ? 0 : b.x - (this.L.x + this.L.cx); const pass = this.trail.find((q, i) => i && q[1] < this.chT && this.trail[i - 1][1] >= this.chT); const at = pass ? pass[0] - (this.L.x + this.L.cx) : null; this.ui.flash(at == null ? 'Занизько або перешкода' : at < 0 ? 'Недоліт' : 'Переліт', 'bad'); this.ghost(this.trail); this.state = 'wait';  this.stage.after(.5, () => this.reset()); }
    }
    // камера: широка в прицілюванні, ближче в польоті
    this.camera.fov = 40; const { asp, kh } = room(this.camera, this.W, this.H, this.ui.box), c = this.cam; let hx, hy, need; const sp = this.span || 20;
    if (this.state === 'fly' || this.state === 'in') { const b = this.body.position; hx = lerp(b.x, sp / 2, .35); hy = Math.max(5, b.y * .8 + 1); need = Math.max(13, sp * .62 / Math.max(1, asp * .9), b.y * .9 + 8); } else { hx = sp / 2 - 1.2; const nh = (sp + 6) / asp; need = Math.max(13, nh); hy = need * .36; }
    const dist = need * kh / (2 * Math.tan(20 * Math.PI / 180)); c.x = damp(c.x, hx, 3, dt); c.y = damp(c.y, hy + 1.5, 3, dt); c.z = damp(c.z, dist, 2.6, dt); this.camera.updateProjectionMatrix(); this.camera.position.set(c.x + Math.sin(t * .2) * .4, c.y + c.z * .07, c.z); this.camera.lookAt(c.x, c.y - .5, 0);
    const p = this.snow.geometry.attributes.position, wd = this.L ? this.L.wind * 1.6 : 0; for (let i = 0; i < p.count; i++) { let y = p.getY(i) - dt * (1.4 + (i % 5) * .3), x = p.getX(i) + dt * (wd + Math.sin(t + i) * .4); if (y < 0) y = 34; if (x > 60) x = -25; if (x < -25) x = 60; p.setY(i, y); p.setX(i, x); } p.needsUpdate = true;
    if (this.beam) this.beam.material.opacity = .1 + Math.sin(t * 3) * .05; if (this.flag) this.flag.rotation.z = Math.sin(t * 5) * .1; if (this.bulbs) this.bulbs.forEach((b, i) => b.scale.setScalar(1 + .45 * Math.max(0, Math.sin(t * 4 + i * 1.6)))); this.parts.update(dt);
  }
}
