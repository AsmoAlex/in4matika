/* Боссфайт №2, прототип хвилі 1 «Тікай!»: робот учня біжить на камеру, голем женеться слідом, відповіді — це три смуги. */
import { Stage, THREE, glow, neon, rbox, rnd, pick, shuffle, clamp, damp, lerp, ease, textPlane } from '../../lab/src/engine.js';
import { Fx } from '../../boss/src/arena.js'; import { audio } from '../../boss/src/audio.js';
import { Golem, ACID } from './golem.js'; import { World } from './world.js'; import { Runner } from './runner.js'; import { RUN } from './tasks.js';
const $ = (s, r = document) => r.querySelector(s), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { sin, cos, PI, max, min, abs } = Math;
const touch = matchMedia('(pointer:coarse)').matches, HEARTS = 5, HITS = 6, LX = 3.5, COL = ['#3d9bff', '#ff5fae', '#a98bff'], GZ = 16;
const hl = s => esc(s).replace(/(&quot;.*?(?:&quot;|$))|\b(print|input|int|float|str)\b|\b(\d+(?:\.\d+)?)\b/g, (m, a, c, d) => a ? `<i class="s">${a}</i>` : c ? `<i class="f">${c}</i>` : `<i class="n">${d}</i>`);

class Chase {
  constructor() {
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(50, 1, .1, 400); this.bloom = [.16, .45, 1.35]; this.w = new World(this.scene); this.parts = null;
    this.fx = new Fx(this.scene, { light: (p, c, k) => { this.pl.position.copy(p); this.pl.color.set(c); this.pk = max(this.pk, k); } }); this.pl = new THREE.PointLight('#ffd34a', 0, 50, 1.6); this.pk = 0; this.scene.add(this.pl);
    this.go = new Golem(); this.go.root.scale.setScalar(.9); this.go.root.position.z = -GZ; this.scene.add(this.go.root); this.go.onstep = () => { this.stage.shake(.1 + .12 * clamp((22 - this.gz) / 10, 0, 1)); audio.fx('step', { v: .5, r: .8 }); const p = this.go.at('fl'); this.fx.parts.burst(p.x, .3, p.z, 7, ['#c9d80e', '#5b6270'], { v: 7, up: 5, g: 20, s: .22, l: .7 }); };
    this.ru = new Runner(); this.scene.add(this.ru.g); this.lane = 1; this.x = 0; this.gz = GZ; this.gzT = GZ; this.gx = 0; this.gy = 0; this.v = 0; this.vT = 0; this.slow = 1; this.slowT = 1; this.gates = []; this.wt = 0; this.danger = -1; this.smk = 0; this.things = [];
    this.cam = { p: V(0, 5, 14), l: V(0, 4.4, -6), tp: V(0, 5, 14), tl: V(0, 4.4, -6), k: 2.4, follow: 1 }; this.push = 0;
  }
  resize(w, h) { this.W = w; this.H = h; const a = w / h; this.tall = a < .8; this.camera.aspect = a; this.camera.fov = a < .8 ? 66 : a < 1.25 ? 58 : 46; this.camera.setViewOffset(w, h, 0, this.push * h, w, h); }
  look(p, l, k = 2.4, follow = 0) { Object.assign(this.cam, { k, follow }); this.cam.tp.copy(p); this.cam.tl.copy(l); }
  home(k = 2.4) { this.look(this.tall ? V(0, 6.4, 16.5) : V(0, 4.6, 14), this.tall ? V(0, 4.3, -6) : V(0, 4.7, -6), k, 1); }
  gate(o, ok) { const g = new THREE.Group(), fr = new THREE.MeshStandardMaterial({ color: '#2a2f3d', metalness: .7, roughness: .4 }); g.position.z = 30; const doors = o.map((txt, i) => { const d = new THREE.Group(); d.position.x = (i - 1) * LX; g.add(d); const em = neon(COL[i], 2); [-1, 1].forEach(s => { rbox(.34, 5, .5, .08, fr, s * 1.66, 2.5, 0, d); rbox(.12, 4.5, .56, 0, em, s * 1.46, 2.4, 0, d).castShadow = false; }); rbox(3.6, .5, .6, .1, fr, 0, 5.1, 0, d); const pn = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 4.6), new THREE.MeshBasicMaterial({ color: COL[i], transparent: true, opacity: .2, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); pn.position.y = 2.4; d.add(pn); const t = textPlane(txt, 1.1, { bg: COL[i], color: '#0c0f18', radius: 24 }), q = min(1, 3 / t.userData.w); t.scale.setScalar(q); t.position.set(0, 5.95, .35); d.add(t); return { d, em, pn }; }); this.scene.add(g); const G = { g, doors, ok }; this.gates.push(G); return G; }
  mark(G, l) { G.doors.forEach((d, i) => { const c = i === G.ok ? '#a8ff3a' : i === l ? '#ff3a2c' : '#3a4052'; d.em.color.set(c).multiplyScalar(i === G.ok || i === l ? 2.4 : .6); d.pn.material.color.set(c); d.pn.material.opacity = i === G.ok || i === l ? .5 : .06; }); }
  smash(G) { G.g.children.forEach(d => { const p = d.getWorldPosition(V()); this.fx.parts.burst(p.x, 3, p.z, 14, ['#8d93a0', '#2a2f3d', ACID], { v: 15, up: 6, g: 24, s: .42, l: 1 }); }); this.drop(G); }
  drop(G) { G.g.removeFromParent(); G.g.traverse(o => { if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); }); this.gates.splice(this.gates.indexOf(G), 1); }
  update(dt, t) {
    if (!this.scene.environment) { this.scene.environment = this.stage.env; this.scene.environmentIntensity = .5; }
    this.slow = damp(this.slow, this.slowT, 7, dt); const g = dt * this.slow; this.wt += g; const T = this.wt; this.v = damp(this.v, this.vT, 2.2, g); this.w.update(g, T, this.v);
    // робот
    const R = this.ru, tx = (this.lane - 1) * LX, px = this.x; if (!this.free) { this.x = damp(this.x, tx, 11, dt); R.g.position.x = this.x; } R.lean = damp(R.lean, clamp((this.x - px) / max(dt, .001) / 16, -1, 1), 14, dt); R.v = damp(R.v, this.stand ? 0 : clamp(this.v / 15, 0, 1.15), 6, g); R.update(g, T);
    // голем
    const G = this.go; this.gz = damp(this.gz, this.gzT, 2.6, g); this.gx = damp(this.gx, this.leap ? this.leap.x : this.x * .55, this.leap ? 5 : 1.6, g); G.root.position.set(this.gx, this.gy, -this.gz); G.update(g, T, this.v);
    this.smk -= g; if (this.smk < 0) { this.smk = .16; const p = G.at('stack'); if (this.stage.tier > 0) this.fx.smoke(p, 1, 2.2, '#a9b52a', 5); if (this.v > 4) this.fx.parts.add(R.g.position.x + rnd(-.5, .5), .2, R.g.position.z - .6, { vz: -this.v * .6, vy: rnd(2, 4), g: 14, l: .5, s: .16, color: pick(['#c9d80e', '#8d93a0']) }); }
    for (let i = this.gates.length - 1; i >= 0; i--) { const q = this.gates[i], z = q.g.position.z; q.g.position.z -= this.v * g; if (q.onpass && z > 0 && q.g.position.z <= 0) { const f = q.onpass; q.onpass = null; f(); } if (q.g.position.z < -this.gz + 3.5) { const f = q.onboss; this.smash(q); f && f(); } }
    for (let i = this.things.length - 1; i >= 0; i--) { const q = this.things[i]; q.v.y -= 24 * g; q.o.position.addScaledVector(q.v, g); q.o.position.z -= this.v * g; q.o.rotation.x += q.w * g; q.o.rotation.z += q.w * .6 * g; if (q.o.position.y < .9 && q.v.y < 0) { q.v.y *= -.4; q.v.x *= .6; q.v.z *= .6; q.w *= .5; q.o.position.y = .9; } if ((q.l -= g) < 0) { q.o.removeFromParent(); this.things.splice(i, 1); } }
    this.w.lanes.forEach((m, i) => { const d = this.danger === i, a = d ? .32 + .22 * sin(t * 18) : S.ask ? (i === this.lane ? .34 : .1) : 0; m.material.color.set(d ? '#ff2a1c' : COL[i]); m.material.opacity = damp(m.material.opacity, a, 12, dt); });
    this.pk *= Math.exp(-g * 6); this.pl.intensity = this.pk; this.fx.update(g);
    const C = this.cam, k = 1 - Math.exp(-C.k * dt), fx = C.follow * this.x; C.p.lerp(C.tp, k); C.l.lerp(C.tl, k); this.camera.position.copy(C.p).add(V(fx * .45 + sin(t * .8) * .12, sin(T * 7.6) * .05 * this.v / 15, 0)); this.camera.lookAt(C.l.x + fx * .3, C.l.y, C.l.z); this.camera.rotation.z += -R.lean * .02;
    this.push = damp(this.push, S.ask ? (this.tall ? .03 : -.045) : 0, 4, dt); this.camera.setViewOffset(this.W, this.H, 0, this.push * this.H, this.W, this.H); tickAsk(g);
  }
}

/* ---------- гра ---------- */
const el = $('#g'), S = { hp: HEARTS, done: 0, right: 0, total: 0, ask: null }; let stage, F, run = 0, CALM = 1, deck = [];
const wait = s => new Promise((ok, no) => { const id = run; stage.after(s, () => id === run ? ok() : 0); });
const next = () => { if (!deck.length) deck = shuffle(RUN); return deck.pop(); };
const HEART = '<svg viewBox="0 0 24 22"><path d="M12 21 2.600 11.600A6 6 0 0 1 12 4.300a6 6 0 0 1 9.400 7.300z"/></svg>';
function hud() { $('#gHearts').innerHTML = Array.from({ length: HEARTS }, (_, i) => `<i class="${i < S.hp ? '' : 'off'}">${HEART}</i>`).join(''); $('#gHearts').setAttribute('aria-label', `Сердець: ${S.hp} з ${HEARTS}`); $('#gBar').innerHTML = Array.from({ length: HITS }, (_, i) => `<i class="${i < HITS - S.done ? '' : 'off'}"></i>`).join(''); }
let sayT; function say(t, c = '', d = 1900) { const e = $('#gSay'); e.textContent = t; e.className = 'on ' + c; clearTimeout(sayT); sayT = setTimeout(() => { e.className = ''; }, d); }
async function title(a, b, s = 1.8) { const e = $('#gTitle'); e.innerHTML = `<b>${esc(a)}</b><span>${esc(b)}</span>`; e.className = 'on'; await wait(s); e.className = ''; await wait(.2); }
function setLane(i) { if (i < 0 || i > 2 || !F || stage.paused || F.free) return; if (S.ask && i === F.lane && S.ask.touched) return S.ask.rush(); if (S.ask) S.ask.touched = true; if (i !== F.lane) audio.sfx('type'); F.lane = i; paint(); }
function paint() { document.querySelectorAll('#gLanes button').forEach((b, i) => { b.setAttribute('aria-pressed', i === F.lane); $('small', b).textContent = S.ask && i === F.lane && S.ask.touched ? 'Ще раз — ривок!' : ''; }); }
function tickAsk(dt) { const a = S.ask; if (!a || a.fired) return; a.t -= dt; const k = clamp(a.t / a.T, 0, 1); $('#gTime u').style.transform = `scaleX(${k})`; $('#gTime').classList.toggle('low', k < .3); if (a.t <= 0) a.rush(); }
/* питання: обираєш смугу, ворота прилітають, коли спливе час або натиснеш «ривок» */
function ask(q, practice) {
  return new Promise(done => {
    const o = shuffle(q.o), ok = o.indexOf(q.o[0]), T = (q.c ? 13 : 10) * CALM * (touch ? 1.15 : 1), id = run;
    $('#gCard').innerHTML = `${practice ? '<em>Пробне, серце не втратиш</em>' : ''}<p>${esc(q.q)}</p>${q.c ? `<pre>${hl(q.c)}</pre>` : ''}`; $('#gCard').hidden = false; document.querySelectorAll('#gLanes button').forEach((b, i) => { $('b', b).textContent = o[i]; b.className = o[i].length > 7 ? 'sm' : ''; }); el.classList.add('ask');
    const a = S.ask = { T, t: T, touched: false, fired: false, rush: () => {
      if (a.fired) return; a.fired = true; $('#gTime u').style.transform = 'scaleX(0)'; audio.sfx('charge'); F.vT = 21; const G = F.gate(o, ok);
      G.onpass = () => { if (id !== run) return; const l = F.lane, good = l === ok; S.ask = null; el.classList.remove('ask'); F.mark(G, l); document.querySelectorAll('#gLanes button').forEach((b, i) => { b.className += i === ok ? ' ok' : i === l ? ' no' : ''; }); done({ ok: good, G, pick: o[l] }); };
    } }; paint();
  });
}
const clearCard = () => { $('#gCard').hidden = true; document.querySelectorAll('#gLanes button').forEach(b => { b.className = ''; $('b', b).textContent = ''; $('small', b).textContent = ''; }); };
async function good(r, q) {
  S.right++; S.done++; audio.sfx('ok'); F.ru.emo('xd'); F.ru.shm.uniforms.hit.value = .35; F.fx.ring(V(F.x, 1.6, 0), '#c8ff3a', 6, .4); F.gzT = GZ + 7; say(pick(['Так!', 'Чисто!', 'Проскочив!', 'Є!']) + ' ' + q.e, 'ok', 2400);
  await new Promise(z => { r.G.onboss = z; }); const c = F.go.at('core'); F.go.hit = 1; F.fx.boom(c, 1.15); F.stage.shake(.8); const p = F.go.strip(F.scene); if (p) { F.fx.boom(p, .8); F.fx.sparks(p, 16); } audio.impact(S.done / HITS, 1.4, S.done); F.go.core = 1 - S.done * .08; hud(); F.vT = 15; await wait(.9); clearCard(); F.ru.emo(); F.gzT = GZ;
}
async function bad(r, q, practice) {
  audio.sfx('bad'); F.ru.emo('shock'); F.ru.trip = 1; F.vT = 9; F.gzT = 8.5; F.go.pose = 'roar'; say(`Правильно: ${q.o[0]}. ${q.e}`, 'no', 4200); await wait(.55);
  if (!practice) S.hp--; F.ru.shm.uniforms.hit.value = 1; F.ru.shm.uniforms.c.value.set(S.hp <= 1 ? '#ff4a2a' : S.hp <= 3 ? '#ff9a1a' : '#ffd21a'); F.ru.shm.uniforms.k.value = .14 + .09 * S.hp; F.stage.shake(1); el.classList.remove('hurt'); void el.offsetWidth; el.classList.add('hurt'); audio.fx('me1', { alt: 'hurt' }); audio.fx('roar1', { v: .7, r: .72, alt: 'roar' }); hud();
  await wait(1.1); F.go.pose = 'idle'; F.vT = 15; F.gzT = GZ; await wait(1.9); clearCard(); F.ru.emo();
}
/* голем стрибає на твою смугу: відскоч */
async function pounce() {
  const l = F.lane, x = (l - 1) * LX; F.danger = l; say('Стрибає! Міняй смугу!', 'warn', 1500); audio.fx('roar2', { v: .8, r: .74, alt: 'roar' }); F.go.run = 0; F.go.pose = 'wind'; F.leap = { x }; F.ru.emo('shock'); el.classList.add('dodge'); await wait(.45);
  stage.tween(1.05, k => { F.gy = sin(k * PI) * 9; F.gzT = lerp(GZ, 7.5, k); F.gz = F.gzT; }, { ease: k => k }); await wait(.72); F.go.speed = 22; F.go.pose = 'slam'; await wait(.35); F.gy = 0; F.go.speed = 0;
  const p = V(x, .3, -7.5 * .2 - 1); F.fx.boom(p, 1.2, [ACID, '#c9d80e', '#ffffff', '#5b6270']); F.fx.ring(V(x, .15, -1), ACID, 9, .6, true); F.stage.shake(1.3); audio.fx('boom', { v: 1 }); F.danger = -1; el.classList.remove('dodge');
  if (F.lane === l) { F.ru.trip = 1; F.ru.shm.uniforms.hit.value = .8; F.vT = 8; say('Ледь не зачепив! Щит витримав', 'no', 1700); audio.sfx('bad'); } else { S.dodge++; say('Ухилився!', 'ok', 1300); audio.sfx('coin'); F.ru.emo('xd'); }
  await wait(.7); F.go.pose = 'idle'; F.go.run = 1; F.leap = null; F.gzT = GZ; F.vT = 15; await wait(1); F.ru.emo();
}
async function intro() {
  el.classList.add('cine');  F.stand = true; F.v = F.vT = 0; F.go.run = 0; F.go.pose = 'idle'; F.gz = F.gzT = 21; F.cam.p.set(-7, 2.4, 9); F.cam.l.set(0, 5, -12); F.look(V(-5, 2, 6), V(0, 7, -18), .8); F.ru.g.rotation.y = PI; await wait(.9);
  F.go.pose = 'roar'; audio.fx('roar1', { v: 1.1, r: .7, alt: 'roar' }); F.stage.shake(1.1); await wait(.6); F.go.beat = 1; for (let i = 0; i < 6; i++) { audio.fx('hit', { v: .45, r: .8 }); F.stage.shake(.35); F.fx.flash(F.go.at('core'), ACID, 9, .2, .7); await wait(.24); } F.go.beat = 0; F.ru.emo('shock');
  stage.tween(.45, k => { F.ru.g.rotation.y = PI * (1 - k); }); F.home(2.2); F.go.pose = 'idle'; F.stand = false; F.vT = 15; await wait(.35); F.go.run = 1; F.gzT = GZ; audio.music(2); el.classList.remove('cine'); await title('Хвиля 1 · Тікай!', 'Біжи крізь ворота з правильною відповіддю', 2); F.ru.emo();
}
async function finale() {
  el.classList.add('cine'); F.ru.emo('shock'); say('Попереду гора брухту!', 'warn', 2200); const M = F.w.mountain(); M.position.set(0, 0, 74); F.vT = 19; F.gzT = 12; await wait(.5);
  // ріжемо на камеру позаду голема: видно гору, в яку він летить
  const cut = (p, l, k, tp, tl) => { F.cam.p.copy(p); F.cam.l.copy(l); F.look(tp || p, tl || l, k); }; cut(V(-3.4, 9.5, -33), V(0, 4, 6), .9, V(-3.8, 7.6, -27), V(0, 4.6, 8)); stage.tween(2.1, k => { M.position.z = lerp(74, 13, k); }, { ease: k => k }); await wait(1.25);
  F.free = true; F.ru.emo('xd'); const x0 = F.x; stage.tween(.85, k => { F.ru.g.position.set(lerp(x0, -4.4, k), 0, lerp(0, -3, k)); F.ru.hop = sin(k * PI) * 4.5; }, { ease: k => k }); stage.tween(.85, k => { F.gzT = F.gz = lerp(12, -3, k); }, { ease: k => k * k }); await wait(.6); F.slowT = .3; await wait(.3); F.slowT = 1;
  F.vT = F.v = 0; F.stand = true; F.go.run = 0; F.go.pose = 'slam'; F.go.hit = 1.2; F.fx.boom(V(0, 5, 7), 2.4); F.fx.ring(V(0, .2, 5), ACID, 16, .8, true); F.stage.shake(2.4); audio.fx('explode', { v: 1.1, alt: 'boom', duck: .3 }); while (F.go.strip(F.scene));
  for (let i = 0; i < 16; i++) { const o = F.w.barrel(rnd(-3, 3), rnd(7, 13), rnd(4, 9)); F.things.push({ o, v: V(rnd(-9, 9), rnd(4, 15), rnd(-14, 1)), w: rnd(-7, 7), l: 9 }); } for (let i = 0; i < 5; i++) stage.after(.25 + i * .28, () => { F.fx.boom(V(rnd(-5, 5), rnd(3, 9), rnd(1, 5)), rnd(.6, 1.1)); F.stage.shake(.5); audio.fx('boom', { v: .5 }); });
  // голем падає обличчям до нас
  F.go.pose = 'daze'; F.go.eye = .12; stage.tween(1, k => { F.go.root.rotation.y = PI * k; F.gzT = lerp(-3, -1.5, k); }, { ease: ease.io, delay: .5 }); await wait(1.4); F.ru.emo('gg'); F.ru.g.position.set(F.tall ? 1.6 : -4.6, 0, -8.5); F.ru.g.rotation.y = PI; cut(F.tall ? V(0, 5.5, -25) : V(-1, 4.6, -21), V(0, 5, 0), .7, F.tall ? V(0, 4.6, -22.5) : V(-1, 3.8, -18), V(0, 4.9, 0)); await wait(2); audio.reward(); panel(`<small>Хвилю 1 пройдено</small><h2>Голем у купі брухту!</h2><p>Правильних ворот: <b>${S.right} з ${S.total}</b><br>Ухилянь: <b>${S.dodge} з ${S.pounces}</b><br>Сердець лишилось: <b>${S.hp}</b></p><p class="dim">Далі буде «Бочкопад»: голем вилізе на цю гору.</p>`, [['Ще раз', () => fight()], ['Вийти', exit]]);
}
async function over() { F.slowT = .3; F.ru.emo('ko'); F.go.pose = 'roar'; F.gzT = 7; audio.music(0); audio.fx('roar1', { v: 1, r: .7, alt: 'roar' }); await wait(.7); F.slowT = 1; F.vT = 0; F.stand = true; F.go.run = 0; panel(`<small>Хвиля 1</small><h2>Голем наздогнав</h2><p>Зірвано бронеплит: <b>${S.done} з ${HITS}</b></p><p class="dim">Час не рухається без тебе: подивись на підказки й спробуй ще раз.</p>`, [['Ще раз', () => fight(true)], ['Вийти', exit]]); }
function panel(h, bs) { const p = $('#gPanel'); p.innerHTML = `<div role="dialog" aria-modal="true">${h}<div class="r"></div></div>`; bs.forEach(([t, f], i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.className = i ? 'alt' : ''; b.onclick = f; $('.r', p).append(b); }); p.hidden = false; $('button', p).focus(); }
export async function fight(skip) {
  const id = ++run; try { audio.wake(); } catch {} $('#gPanel').hidden = true; el.hidden = false; document.documentElement.classList.add('fighting'); el.classList.remove('ask', 'hurt', 'dodge', 'cine'); clearCard(); $('#gTitle').className = ''; $('#gSay').className = ''; CALM = $('#calm').checked ? 1.7 : 1;
  Object.assign(S, { hp: HEARTS, done: 0, right: 0, total: 0, dodge: 0, pounces: 0, ask: null }); stage = stage || new Stage($('#gCv')); stage.paused = false; F = new Chase(); stage.play(F); F.home(99); hud();
  if (skip) { F.v = F.vT = 15; F.go.run = 1; audio.music(2); await title('Хвиля 1 · Тікай!', 'Ще спроба', 1.2); } else await intro();
  let practice = !skip; while (S.done < HITS) {
    if (S.done === HITS - 1) { F.ru.emo('rage'); stage.tween(1.5, k => { F.w.rage.value = k; }); }
    const q = next(), r = await ask(q, practice); if (id !== run) return; if (!practice || r.ok) S.total++; if (r.ok) await good(r, q); else { await bad(r, q, practice); if (S.hp <= 0) return over(); deck.unshift(q); } practice = false;
    if (S.done < HITS && S.total % 2 === 0 && S.total !== S.last) { S.last = S.total; S.pounces++; await pounce(); }
  }
  await finale();
}
function exit() { run++; audio.music(-1); audio.stop(); stage && stage.stop(); el.hidden = true; document.documentElement.classList.remove('fighting'); $('#start').focus(); }
function pause(v) { if (!stage || el.hidden || !$('#gPanel').hidden && v) return; stage.paused = v; if (v) { audio.hold(); panel('<h2>Пауза</h2>', [['Продовжити', () => pause(false)], ['Вийти', exit]]); } else { $('#gPanel').hidden = true; audio.unhold(); } }
document.querySelectorAll('#gLanes button').forEach((b, i) => b.addEventListener('pointerdown', e => { e.preventDefault(); setLane(i); })); document.querySelectorAll('#gLanes button').forEach((b, i) => b.addEventListener('click', e => { if (e.detail === 0) setLane(i); }));
addEventListener('keydown', e => { if (el.hidden || e.repeat) return; if (e.key === 'Escape') return pause(!stage.paused); if (!$('#gPanel').hidden) return; const k = { ArrowLeft: () => setLane(F.lane - 1), ArrowRight: () => setLane(F.lane + 1), a: () => setLane(F.lane - 1), d: () => setLane(F.lane + 1), 1: () => setLane(0), 2: () => setLane(1), 3: () => setLane(2), ArrowUp: () => S.ask && S.ask.rush(), ' ': () => S.ask && S.ask.rush() }[e.key]; if (k) { e.preventDefault(); k(); } });
let sx = null; $('#gCv').addEventListener('pointerdown', e => { sx = e.clientX; }); addEventListener('pointerup', e => { if (sx === null || !F) return; const d = e.clientX - sx; sx = null; if (abs(d) > 34) setLane(F.lane + (d > 0 ? 1 : -1)); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); });
const snd = () => { $('#gSnd').setAttribute('aria-pressed', audio.on); $('#gSnd').setAttribute('aria-label', audio.on ? 'Вимкнути звук' : 'Увімкнути звук'); }; $('#gSnd').onclick = () => { audio.toggle(); snd(); }; snd(); $('#gP').onclick = () => pause(true); $('#start').onclick = () => fight(); $('#start').disabled = false;
/* для тесту: вдягнути будь-який костюм */
{ const R = window.In4Robot.COSTUMES, s = $('#bot'); for (const k in R) s.add(new Option(R[k].name, k)); s.onchange = () => { window.__bot = s.value === 'me' ? null : { costume: s.value || null }; }; }
window.__golem = { S, get F() { return F; }, get stage() { return stage; }, fight, ans: () => S.ask, RUN, finale: async () => { await fight0(); } };
async function fight0() { S.done = HITS; await finale(); }
