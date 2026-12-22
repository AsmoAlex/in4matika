/* Гра 3: «Космоквіз» — аркада: правильна відповідь летить на одному з кораблів. */
import { THREE, C, mat, neon, rbox, glow, robot, myAvatar, Parts, stars, clamp, damp, rnd, pick, shuffle, sfx, textSprite, textPlane } from './engine.js';
/* [питання, правильна, неправильні…, пояснення] */
export const Q = [
  ['Яка команда виводить текст на екран?', 'print()', 'input()', 'show()', 'print() виводить'],
  ['Що виведе  print(2 + 3) ?', '5', '23', '2 + 3', 'Без лапок Python рахує'],
  ['Що виведе  print("2 + 3") ?', '2 + 3', '5', '23', 'У лапках — це текст'],
  ['Де тут текст, а не число?', '"7"', '7', '7.0', 'Текст завжди в лапках'],
  ['Де правильний десятковий дріб?', '4.5', '4,5', '"4.5"', 'У Python дріб пишуть через крапку'],
  ['З чого починається коментар?', '#', '//', '"', 'Після # Python не читає'],
  ['a = 5\nprint(a)', '5', 'a', '"a"', 'Виводиться значення змінної'],
  ['Як покласти 7 у змінну x?', 'x = 7', '7 = x', 'x : 7', 'Спершу назва, потім значення'],
  ['Що задає  sep  у print?', 'роздільник', 'колір', 'кінець', 'sep стоїть між значеннями'],
  ['Що задає  end  у print?', 'кінець', 'роздільник', 'вихід', 'end ставиться в кінці'],
  ['Яка назва змінної правильна?', 'my_name', 'my name', '2name', 'Без пробілів і не з цифри'],
  ['a = 5, b = 7, c = 6\nprint(a + b + c)', '18', '576', 'abc', 'Числа додаються'],
  ['Що не так:  Print("Привіт") ?', 'велика P', 'лапки', 'дужки', 'Для Python Print і print різні'],
  ['x = 3\nx = 8\nprint(x)', '8', '3', '11', 'Лишається останнє значення'],
  ['print(10 - 2 * 3)', '4', '24', '6', 'Спершу множення'],
  ['Алгоритм — це…', 'план дій', 'комп’ютер', 'помилка', 'Точна послідовність дій'],
  ['print("A", "B", sep="-")', 'A-B', 'A B', 'AB', 'sep ставить дефіс між ними'],
  ['Для чого потрійні лапки?', 'багато рядків', 'числа', 'коментар', 'Текст на кілька рядків'],
  ['print("5", 5)', '5 5', '10', '55', 'Через пробіл, без додавання'],
  ['Скільки рядків виведуть\nдва окремі print()?', '2', '1', '0', 'Кожен print — новий рядок']];
const LANES = [-6.6, 0, 6.6], NQ = 10;
/* піксельні прибульці (власні) */
const INV = [['..#...#..', '...#.#...', '..#####..', '.##.#.##.', '#########', '#.#####.#', '#.#...#.#', '...#.#...'], ['...###...', '.#######.', '#########', '##..#..##', '#########', '..##.##..', '.#..#..#.', '#.......#'], ['....#....', '...###...', '..#####..', '.#.###.#.', '#########', '.#.#.#.#.', '#..#.#..#', '..#...#..']];
export class Space {
  constructor(ui) {
    this.ui = ui; const s = this.scene = new THREE.Scene(); s.background = new THREE.Color('#05030f'); s.fog = new THREE.Fog('#0b0524', 45, 120); this.camera = new THREE.PerspectiveCamera(58, 1, .1, 300); this.bloom = [.3, .5, .9];
    s.add(new THREE.HemisphereLight('#c9d4ff', '#5a2a8a', 1.9)); const l = new THREE.DirectionalLight('#fff', 2.2); l.position.set(4, 12, 14); s.add(l);
    this.st = stars(s, 700, 140, 1.7, false);
    // неонова сітка
    const g = new THREE.BufferGeometry(), v = []; for (let x = -60; x <= 60; x += 4) v.push(x, 0, 20, x, 0, -120); this.gl = 35; for (let i = 0; i <= this.gl; i++) v.push(-60, 0, 20 - i * 4, 60, 0, 20 - i * 4); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); this.grid = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: new THREE.Color('#b13cff').multiplyScalar(1.5) })); this.grid.position.y = -4.4; s.add(this.grid);
    // ретро-сонце зі смугами
    const c = document.createElement('canvas'); c.width = c.height = 512; const q = c.getContext('2d'), gr = q.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#ffe45e'); gr.addColorStop(.5, '#ff7a3c'); gr.addColorStop(1, '#f2309b'); q.fillStyle = gr; q.beginPath(); q.arc(256, 256, 250, 0, 7); q.fill(); q.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 9; i++) q.fillRect(0, 250 + i * 30, 512, 4 + i * 2.4); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; const sunM = new THREE.Mesh(new THREE.PlaneGeometry(62, 62), new THREE.MeshBasicMaterial({ map: tx, transparent: true, fog: false, depthWrite: false })); sunM.position.set(0, 13, -128); s.add(sunM); const sg = glow('#ff4fa0', 120, .35); sg.position.set(0, 13, -129); sg.material.fog = false; s.add(sg);
    // гори-каркаси
    [-1, 1].forEach(d => { const mg = new THREE.PlaneGeometry(50, 120, 10, 22); mg.rotateX(-Math.PI / 2); const p = mg.attributes.position; for (let i = 0; i < p.count; i++) { const e = (p.getX(i) * d + 25) / 50; p.setY(i, Math.max(0, e) * rnd(3, 17)); } const b = new THREE.Mesh(mg, new THREE.MeshBasicMaterial({ color: '#0d0626' })), w = new THREE.Mesh(mg, new THREE.MeshBasicMaterial({ color: new THREE.Color('#2ad4ff').multiplyScalar(.9), wireframe: true })); b.position.set(d * 45, -4.6, -50); w.position.set(d * 45, -4.55, -50); s.add(b, w); });
    this.ship(); this.parts = new Parts(s, 520); this.shots = []; this.foes = []; this.eshots = []; this.x = 0; this.tx = 0; this.cd = 0; this.lives = 3; this.pts = 0; this.combo = 0; this.right = 0; this.qi = 0; this.qs = shuffle(Q).slice(0, NQ);
  }
  start() { this.ui.crt(true); this.ui.lives(3); this.ui.score(0, 'Очки'); this.ui.pad([['l', 'Вліво'], ['r', 'Вправо'], ['fire', 'Вогонь']], (k, d) => { if (k === 'fire') { this.fireD = d; } else { this.pd = this.pd || {}; this.pd[k] = d; } }); this.ui.hint('Збий корабель із правильною відповіддю'); this.stage.after(.6, () => this.ask()); }
  ship() {
    const g = this.sh = new THREE.Group(), w = mat('#f2f5ff', { roughness: .35, metalness: .2, flatShading: true }), b = mat(C.blue, { roughness: .35, flatShading: true }), r = mat('#ff4632', { roughness: .4 }), k = mat('#24242e', { roughness: .4, metalness: .5 });
    rbox(1.5, .8, 3.6, .28, w, 0, 0, 0, g); rbox(.9, .55, 1.7, .22, r, 0, -.02, -2.2, g); rbox(5.2, .24, 1.5, .1, b, 0, -.1, .7, g); [-1, 1].forEach(q => { rbox(.42, .5, 2.6, .14, w, q * 2.5, -.05, .4, g); rbox(.16, .16, 1.5, .04, neon(C.lime, 2), q * 2.5, -.02, -1.4, g); const f = rbox(.2, 1.3, 1.1, .08, r, q * .62, .75, 1.5, g); f.rotation.z = -q * .3; rbox(.62, .62, .5, .12, k, q * .5, -.02, 1.95, g); });
    this.fl = [-.5, .5].map(x => { const c = new THREE.Mesh(new THREE.ConeGeometry(.26, 1.8, 12), neon('#39d5ff', 2.6)); c.rotation.x = Math.PI / 2; c.position.set(x, 0, 3); g.add(c); const s = glow('#39d5ff', 2, .7); s.position.set(x, 0, 2.6); g.add(s); return c; });
    this.pilot = robot(myAvatar(), 2.5); this.pilot.root.position.set(0, .1, .2); this.pilot.root.rotation.y = Math.PI; g.add(this.pilot.root); g.position.set(0, -2.6, 8); this.scene.add(g);
  }
  foe(text, ok, lane, c, k) {
    const g = new THREE.Group(), px = INV[k], n = px.reduce((a, r) => a + r.split('#').length - 1, 0), im = new THREE.InstancedMesh(new THREE.BoxGeometry(.3, .3, .5), mat(c, { emissive: c, emissiveIntensity: .75, roughness: .4 }), n), o = new THREE.Object3D(); let i = 0; px.forEach((r, y) => [...r].forEach((q, x) => { if (q !== '#') return; o.position.set((x - 4) * .32, (3.5 - y) * .32, 0); o.updateMatrix(); im.setMatrixAt(i++, o.matrix); })); g.add(im);
    const l = textSprite(text, 1.9, { font: '900 88px "JetBrains Mono", monospace', bg: '#0b0820', border: c, pad: 34, minW: 210 }); if (l.scale.x > 6.3) l.scale.multiplyScalar(6.3 / l.scale.x); l.position.y = -2.25; g.add(l); g.position.set(LANES[lane], 1.6, -78); this.scene.add(g); return { g, im, l, ok, c, text, lane, ph: rnd(6), hp: 1 };
  }
  ask() {
    if (this.over) return; if (this.qi >= NQ) return this.finish(); const [q, a, b, c] = this.qs[this.qi]; this.ui.question(q, this.qi + 1, NQ); const col = shuffle([C.pink, '#39d5ff', C.gold]), opt = shuffle([[a, 1], [b, 0], [c, 0]]), k = shuffle([0, 1, 2]); this.foes = opt.map(([t, ok], i) => this.foe(t, !!ok, i, col[i], k[i])); this.sp = 5.6 + this.qi * .32; this.asked = true;
  }
  shoot() { if (this.cd > 0 || this.over) return; this.cd = .3; sfx('shot'); [-2.5, 2.5].forEach(x => { const m = new THREE.Mesh(new THREE.BoxGeometry(.16, .16, 2), neon(C.lime, 3)); m.position.set(this.x + x * .5, -2.4, 4.6); this.scene.add(m); this.shots.push({ m, tx: this.x }); }); }
  kill(f, n = 60) { this.parts.burst(f.g.position.x, f.g.position.y, f.g.position.z, n, [f.c, '#fff', f.c], { v: 13, s: .42, g: 2, k: 2, dr: 1.2, l: 1.2 }); this.scene.remove(f.g); f.dead = true; sfx('boom'); }
  hurt(msg) { this.lives--; this.combo = 0; this.ui.lives(this.lives); this.ui.flash(msg, 'bad', 2200); this.stage.shake(.7); this.inv = 1.2; this.parts.burst(this.x, -2.3, 7, 40, ['#ff4632', '#ffc928', '#fff'], { v: 9, s: .3, g: 3, k: 2 }); sfx('bad'); if (this.lives <= 0) { this.over = true; this.foes.forEach(f => !f.dead && this.kill(f, 20)); this.sh.visible = false; this.parts.burst(this.x, -2.3, 7, 110, ['#fff', C.blue, '#ff4632', C.gold], { v: 14, s: .4, g: 1, k: 2, l: 1.6 }); this.stage.after(1.6, () => this.finish()); } }
  resolve(win) { if (!this.asked) return; this.asked = false; const q = this.qs[this.qi]; this.foes.forEach(f => { if (!f.dead && f.ok && !win) f.l.scale.multiplyScalar(1.25); if (!f.dead) f.leave = win ? 1 : .001; }); this.stage.after(win ? 1 : 2.3, () => { this.foes.forEach(f => { if (!f.dead) this.scene.remove(f.g); }); this.foes = []; this.qi++; if (!this.over) this.ask(); }); }
  finish() { if (this.done) return; this.done = true; this.over = true; this.ui.question(null); const r = this.right; this.ui.end(r >= 9 ? 3 : r >= 6 ? 2 : 1, this.pts, `Правильних відповідей: ${r} з ${NQ}`, r < 4); }
  hit(f) {
    const q = this.qs[this.qi]; if (!this.asked) return; if (f.ok) { this.combo++; this.right++; const p = 100 * Math.min(4, this.combo); this.pts += p; this.ui.score(this.pts, 'Очки'); this.ui.flash(`+${p}${this.combo > 1 ? '  ×' + Math.min(4, this.combo) : ''}`, 'ok'); this.kill(f, 90); this.stage.shake(.3); sfx('coin'); this.resolve(true); }
    else { f.sh = .5; const e = new THREE.Mesh(new THREE.SphereGeometry(.4, 14, 10), neon('#ff3355', 3)); e.position.copy(f.g.position); this.scene.add(e); this.eshots.push({ m: e, sx: e.position.x, sy: e.position.y, sz: e.position.z, t: 0, d: .7, msg: `Правильно: ${q[1]}. ${q[4]}` }); this.resolve(false); }
  }
  pointer(type, p) { if (type === 'down') { this.dn = { x: p.nx, tx: this.tx, t: this.stage.t }; if (p.touch !== true) { this.tx = clamp(p.nx * 11 * Math.max(.5, this.asp > 1 ? 1 : .8), -8.4, 8.4); this.shoot(); } } else if (type === 'move') { if (p.touch) { if (this.dn) this.tx = clamp(this.dn.tx + (p.nx - this.dn.x) * 10, -8.4, 8.4); } else this.tx = clamp(p.nx * 11, -8.4, 8.4); } else { if (this.dn && p.touch && this.stage.t - this.dn.t < .25 && Math.abs(p.nx - this.dn.x) < .06) this.shoot(); this.dn = null; } }
  key(k, d) { this.kd = this.kd || {}; if (k === 'ArrowLeft') this.kd.l = d; if (k === 'ArrowRight') this.kd.r = d; if (k === ' ' || k === 'ArrowUp' || k === 'Enter') this.fireD = d; }
  resize(w, h) { this.asp = w / h; this.camera.aspect = this.asp; this.camera.fov = this.asp < 1 ? clamp(2 * Math.atan(Math.tan(29 * Math.PI / 180) * 1.28 / this.asp) * 180 / Math.PI, 58, 96) : 58; this.camera.updateProjectionMatrix(); }
  update(dt, t) {
    const L = (this.kd?.l || this.pd?.l) ? 1 : 0, R = (this.kd?.r || this.pd?.r) ? 1 : 0; if (L || R) this.tx = clamp(this.tx + (R - L) * 17 * dt, -8.4, 8.4); const px = this.x; this.x = damp(this.x, this.tx, 11, dt); const vx = (this.x - px) / dt; this.cd -= dt; if (this.fireD) this.shoot(); this.inv = (this.inv || 0) - dt;
    this.sh.position.set(this.x, -2.6 + Math.sin(t * 2.4) * .16, 8); this.sh.rotation.z = damp(this.sh.rotation.z, -vx * .035, 9, dt); this.sh.rotation.y = -vx * .008; if (!this.over) this.sh.visible = this.inv > 0 ? Math.floor(t * 16) % 2 === 0 : true; this.fl.forEach((f, i) => f.scale.y = 1 + Math.sin(t * 40 + i) * .3); this.pilot.tick(t);
    this.grid.position.z = t * 16 % 4; this.st.rotation.z = t * .008;
    this.foes.forEach(f => { if (f.dead) return; const p = f.g.position; if (f.leave) { if (f.leave >= 1) { p.y += dt * 26; p.z -= dt * 20; } } else p.z += this.sp * dt * (p.z < -38 ? 7 : 1); p.x = LANES[f.lane] + Math.sin(t * 1.3 + f.ph) * .45; p.y = f.leave >= 1 ? p.y : 1.6 + Math.sin(t * 1.8 + f.ph) * .35; f.im.scale.y = 1 + (Math.floor(t * 3 + f.ph) % 2) * .1; f.im.rotation.y = Math.sin(t * 1.5 + f.ph) * .3; if (f.sh > 0) { f.sh -= dt; f.im.position.x = Math.sin(t * 60) * .2; } });
    if (this.asked && this.foes.length && this.foes[0].g.position.z > 1.5) { const q = this.qs[this.qi]; this.resolve(false); this.hurt(`Не встиг! Правильно: ${q[1]}`); }
    for (let i = this.shots.length - 1; i >= 0; i--) { const s = this.shots[i], p = s.m.position; p.z -= 95 * dt; p.y = damp(p.y, 1.3, 7, dt); p.x = damp(p.x, s.tx, 5, dt); const f = this.foes.find(f => !f.dead && !f.leave && Math.abs(f.g.position.x - p.x) < 2.7 && p.z < f.g.position.z + 1 && p.z > f.g.position.z - 7); if (f && this.asked) { this.hit(f); } if (f || p.z < -110) { this.scene.remove(s.m); s.m.geometry.dispose(); this.shots.splice(i, 1); } }
    for (let i = this.eshots.length - 1; i >= 0; i--) { const e = this.eshots[i]; e.t += dt / e.d; const k = Math.min(1, e.t); e.m.position.set(e.sx + (this.x - e.sx) * k, e.sy + (-2.3 - e.sy) * k, e.sz + (7.5 - e.sz) * k); if (k >= 1) { this.scene.remove(e.m); this.eshots.splice(i, 1); this.hurt(e.msg); } }
    this.camera.position.set(this.x * .32, 3.6, 19); this.camera.lookAt(this.x * .2, -1.5, -14); this.camera.rotation.z += -vx * .0012; this.parts.update(dt);
  }
}
