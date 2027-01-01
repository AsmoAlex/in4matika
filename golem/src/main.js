/* Боссфайт №2, хвиля 1 «Тікай!»: раннер. Старт обличчям до голема, далі камера заходить за спину; питання — який тип даних: int, float чи str. */
import { exec, check } from './code.js'; import { CODE, OUT1, OUT2 } from './tasks.js';
import { Stage, THREE, rnd, pick, shuffle, clamp, damp, lerp, ease } from '../../lab/src/engine.js';
import { Fx } from '../../boss/src/arena.js'; import { audio } from '../../boss/src/audio.js';
import { Golem, ACID } from './golem.js'; import { World } from './world.js'; import { Runner } from './runner.js'; import { Course, lx, LX } from './course.js'; import { LEVELS, TYPES } from './tasks.js'; import { snd } from './snd.js'; import { wave2 } from './wave2.js';
const $ = (s, r = document) => r.querySelector(s), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { sin, cos, PI, max, min, abs, round, sqrt } = Math;
const touch = matchMedia('(pointer:coarse)').matches, HEARTS = 5, HITS = 6, FAR = 21, JUMP = 20.5, GRAV = 47, SLIDE = .78;

class Chase {
  constructor() {
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(50, 1, .1, 400); this.bloom = [.16, .45, 1.35]; this.w = new World(this.scene);
    this.pl = new THREE.PointLight('#ffd34a', 0, 50, 1.6); this.pk = 0; this.scene.add(this.pl); this.fx = new Fx(this.scene, { light: (p, c, k) => { this.pl.position.copy(p); this.pl.color.set(c); this.pk = max(this.pk, k); } });
    this.go = new Golem(); this.go.root.scale.setScalar(.9); this.scene.add(this.go.root); this.go.onstep = () => { const n = this.near(); this.stage.shake(.05 + .28 * n * n); snd.step(n); if (n > .55) for (let i = 0; i < 3; i++) this.fx.parts.add(rnd(-5, 5), 6 + rnd(3), rnd(-3, 8), { vy: -3, g: 18, l: .8, s: .13, color: '#8d93a0' }); };
    this.ru = new Runner(); this.scene.add(this.ru.g); this.co = new Course(this.scene, this.go); this.lane = 1; this.x = 0; this.y = 0; this.vy = 0; this.sl = 0; this.gz = this.gzT = FAR; this.gx = 0; this.v = this.vT = 0; this.slow = this.slowT = 1; this.wt = 0; this.dist = 0; this.marks = []; this.inv = 0; this.tired = 0; this.things = []; this.smk = 0; this.lookAt = 8; this.grr = 5; this.ctl = false;
    this.orb = { a: 0, R: 14, y: 4.8, ly: 4.5, lz: -6, fx: .45 }; this.cam = { p: V(), l: V(), tp: V(), tl: V(), k: 2 }; this.free = false; this.stand = false;
  }
  near() { return clamp((FAR + 1 - this.gz) / 11, 0, 1); }
  resize(w, h) { this.W = w; this.H = h; const a = w / h; this.tall = a < .8; this.camera.aspect = a; this.camera.fov = a < .8 ? 66 : a < 1.25 ? 58 : 50; this.camera.updateProjectionMatrix(); }
  after(d) { return new Promise(ok => this.marks.push({ d: this.dist + d, ok })); }
  /* камера: a = 0 — спереду, PI — зі спини */
  swing(to, d) { const o = this.orb, A = { ...o }, B = to ? { a: PI, R: this.tall ? 11.5 : 12.6, y: this.tall ? 7.6 : 7.4, ly: this.tall ? 3 : 2.5, lz: 10, fx: .62 } : { a: 0, R: 14, y: 4.8, ly: 4.5, lz: -6, fx: .45 }; stage.tween(d, k => { for (const n in B) o[n] = lerp(A[n], B[n], k); o.y += sin(k * PI) * 1.6; this.w.turn = o.a / PI; }, { ease: ease.io, done: () => { this.w.back = to ? -34 : -200; } }); this.w.back = -200; }
  cut(p, l, k, tp, tl) { this.free = true; const C = this.cam; C.p.copy(p); C.l.copy(l); C.tp.copy(tp || p); C.tl.copy(tl || l); C.k = k; }
  jump() { if (this.y > .05) { this.want = 'j'; this.wantT = .16; return; } this.vy = JUMP; this.y = .06; this.sl = 0; snd.jump(); }
  slide() { if (this.y > .05) { this.vy = min(this.vy, -34); this.want = 's'; this.wantT = .4; return; } this.sl = SLIDE; snd.slide(); }
  update(dt, t) {
    if (!this.scene.environment) { this.scene.environment = this.stage.env; this.scene.environmentIntensity = .5; }
    this.slow = damp(this.slow, this.slowT, 7, dt); const g = dt * this.slow, T = this.wt += g, R = this.ru, G = this.go; this.v = damp(this.v, this.vT, 2.2, g); this.dist += this.v * g; this.w.update(g, T, this.v); this.co.update(g, T, this.v);
    for (let i = this.marks.length - 1; i >= 0; i--) if (this.dist >= this.marks[i].d) this.marks.splice(i, 1)[0].ok();
    // стрибок, підкат, зміна смуги
    this.wantT = max(0, (this.wantT || 0) - g); if (this.y > 0) { this.vy -= GRAV * g; this.y += this.vy * g; if (this.y <= 0) { this.y = 0; this.vy = 0; snd.land(); this.fx.parts.burst(R.g.position.x, .2, 0, 5, ['#8d93a0'], { v: 4, up: 2, g: 16, s: .13, l: .4 }); if (this.wantT > 0) this.want === 'j' ? this.jump() : this.slide(); } }
    if (this.sl > 0) { this.sl -= g; if (Math.random() < .7) this.fx.parts.add(R.g.position.x + rnd(-.6, .6), .15, .6, { vz: -this.v * .5, vy: rnd(1, 5), vx: rnd(-3, 3), g: 20, l: .35, s: .1, color: pick(['#ffe27a', '#ffb347']), k: 2 }); }
    const px = this.x; if (!this.own) { this.x = damp(this.x, lx(this.lane), 13, dt); R.g.position.x = this.x; R.hop = this.y; } R.lean = damp(R.lean, clamp((this.x - px) / max(dt, .001) / 16, -1, 1), 14, dt); R.v = damp(R.v, this.stand ? 0 : clamp(this.v / 15, 0, 1.15), 6, g); R.air = damp(R.air || 0, this.y > .3 || this.fly && !this.hang ? 1 : 0, 16, g); R.sl = damp(R.sl || 0, this.sl > 0 ? 1 : 0, 18, g); R.update(g, T);
    if (this.hang) { R.legs.forEach((l, i) => { l.rotation.x = Math.sin(T * 34 + i * PI) * 1.2; }); }
    if (this.ctl) { this.lookAt -= g; if (this.lookAt < 0 && this.y === 0 && this.sl <= 0) { this.lookAt = rnd(5.5, 9); if (R.look()) snd.yelp(); } this.grr -= g; if (this.grr < 0) { this.grr = rnd(4.5, 8); snd.growl(this.near()); } }
    // голем: майже завжди за кадром, тож його видає тінь, тремтіння й звук
    this.inv = max(0, this.inv - g); if (this.tired > 0) { this.tired -= g; if (this.tired <= 0) this.gzT = FAR; } this.gz = damp(this.gz, this.gzT, 2.2, g); this.gx = damp(this.gx, this.x * .5, 1.6, g); if (!this.gOwn) { const q = this.free ? 0 : this.w.turn; G.root.position.set(this.gx, 0, -max(this.gz, q * (this.orb.R + 11))); } G.update(g, T, this.v);
    this.smk -= g; if (this.smk < 0) { this.smk = .16; if (this.orb.a < 1.6 || this.free) { const p = G.at('stack'); if (this.stage.tier > 0) this.fx.smoke(p, 1, 2.2, '#a9b52a', 5); } if (this.v > 4 && this.y === 0) this.fx.parts.add(R.g.position.x + rnd(-.5, .5), .2, -.6, { vz: -this.v * .6, vy: rnd(2, 4), g: 14, l: .5, s: .14, color: pick(['#c9d80e', '#8d93a0']) }); }
    if (this.ctl) this.touchAll();
    for (let i = this.things.length - 1; i >= 0; i--) { const q = this.things[i]; q.v.y -= 24 * g; q.o.position.addScaledVector(q.v, g); q.o.position.z -= this.v * g; q.o.rotation.x += q.w * g; q.o.rotation.z += q.w * .6 * g; if (q.o.position.y < .9 && q.v.y < 0) { q.v.y *= -.4; q.v.x *= .6; q.v.z *= .6; q.w *= .5; q.o.position.y = .9; } if ((q.l -= g) < 0) { q.o.removeFromParent(); this.things.splice(i, 1); } }
    this.pk *= Math.exp(-g * 6); this.pl.intensity = this.pk; this.fx.update(g);
    const C = this.cam, c = this.camera; if (this.free) { const k = 1 - Math.exp(-C.k * dt); C.p.lerp(C.tp, k); C.l.lerp(C.tl, k); c.position.copy(C.p); c.lookAt(C.l); } else { const o = this.orb, f = o.fx * this.x, yy = this.y * .22 * this.w.turn; c.position.set(sin(o.a) * o.R * .82 + f + sin(t * .8) * .08, o.y + yy + sin(T * 7.6) * .05 * this.v / 15, cos(o.a) * o.R); c.lookAt(f * .9, o.ly + yy, o.lz); c.rotation.z += R.lean * .025 * (this.w.turn * 2 - 1); }
    tickAsk();
  }
  touchAll() {
    const co = this.co, x = this.x, y = this.y, sl = this.sl > 0;
    for (const q of co.ob) { const z = q.g.position.z, L = q.kind === 'block' ? 3.9 : .7; if (q.hit || z > .8 || z < -L) continue; if (q.lane !== null && abs(lx(q.lane) - x) > 2.05) continue; if (q.kind === 'low' ? y > 1.15 : q.kind === 'high' ? sl && y < .3 : q.kind === 'pipe' ? sl && y < .3 || y > 2.35 : false) continue; q.hit = true; stumble(q); }
    for (let i = co.it.length - 1; i >= 0; i--) { const q = co.it[i]; if (q.z > 1.3 || q.z < -1.2 || abs(q.x - x) > 1.75) continue; const top = y + (sl ? 1.7 : 3.4); if (q.y < y - .5 || q.y > top + .5) continue; co.it.splice(i, 1); got(q); }
  }
  /* перешкода розлітається, щоб не бігти крізь неї */
  wreck(q) { const p = q.g.position; this.fx.parts.burst(p.x, 1.8, p.z, 18, ['#ffc60a', '#17181d', '#8d93a0'], { v: 13, up: 6, g: 24, s: .36, l: .9 }); this.co.drop(q.g); this.co.ob.splice(this.co.ob.indexOf(q), 1); }
}

/* ---------- гра ---------- */
const el = $('#g'), S = { hp: HEARTS, done: 0, right: 0, total: 0, ask: null }; let stage, F, run = 0, CALM = 1, decks = [];
const wait = s => new Promise(ok => { const id = run; stage.after(s, () => id === run && ok()); }), far = d => new Promise(ok => { const id = run; F.after(d).then(() => id === run && ok()); });
const HEART = '<svg viewBox="0 0 24 22"><path d="M12 21 2.600 11.600A6 6 0 0 1 12 4.300a6 6 0 0 1 9.400 7.300z"/></svg>';
function hud() { $('#gHearts').innerHTML = Array.from({ length: HEARTS }, (_, i) => `<i class="${i < S.hp ? '' : 'off'}">${HEART}</i>`).join(''); $('#gHearts').setAttribute('aria-label', `Сердець: ${S.hp} з ${HEARTS}`); $('#gBar').innerHTML = Array.from({ length: S.need || HITS }, (_, i) => `<i class="${i < (S.need || HITS) - S.done ? '' : 'off'}"></i>`).join(''); count(); }
function count(k) { $('#gXp').textContent = S.xp; $('#gCo').textContent = S.coins; if (k) { const e = $(k).parentElement; e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); } }
let sayT; function say(t, c = '', d = 1900) { const e = $('#gSay'); e.textContent = t; e.className = 'on ' + c; clearTimeout(sayT); sayT = setTimeout(() => { e.className = ''; }, d); }
async function title(a, b, s = 1.8) { const e = $('#gTitle'); e.innerHTML = `<b>${esc(a)}</b><span>${esc(b)}</span>`; e.className = 'on'; await wait(s); e.className = ''; await wait(.2); }
function got(q) { const p = V(q.x, q.y, .3); if (q.k === 'o') { S.streak = stage.t - S.last < .5 ? S.streak + 1 : 0; S.last = stage.t; S.xp++; snd.orb(S.streak); F.fx.parts.burst(p.x, p.y, p.z, 4, ['#9ff4ff', '#29b8ff'], { v: 6, up: 2, g: 6, s: .12, l: .4, k: 1.6 }); count('#gXp'); } else { S.coins++; snd.coin(); F.fx.parts.burst(p.x, p.y, p.z, 8, ['#ffc928', '#fff1b0'], { v: 7, up: 3, g: 12, s: .14, l: .5, k: 1.6 }); count('#gCo'); } }
/* удар: перший раз спіткнувся, вдруге поспіль — серце. Як у класичних раннерах */
function stumble(q) {
  const block = q.kind === 'block'; F.wreck(q); if (F.inv > 0) return; F.ru.trip = 1; F.v *= .55; snd.crash(); F.stage.shake(.7); F.sl = 0;
  if (F.tired > 0 || block) return hurt(block ? 'Просто в контейнер!' : 'Голем наздогнав!'); F.tired = 9; F.gzT = 12.5; F.inv = .7; F.lookAt = .5; snd.growl(.8); say(S.warned ? 'Голем близько!' : 'Голем близько! Ще раз — і мінус серце', 'warn', 2000); S.warned = true;
}
function hurt(why, c = 'no') {
  if (S.hp <= 0) return; S.hp--; F.inv = 1.6; F.tired = 5; F.gzT = 11; F.ru.trip = 1; const u = F.ru.shm.uniforms; u.hit.value = 1; u.c.value.set(S.hp <= 1 ? '#ff4a2a' : S.hp <= 3 ? '#ff9a1a' : '#ffd21a'); F.stage.shake(1.1); F.lookAt = .7; el.classList.remove('hurt'); void el.offsetWidth; el.classList.add('hurt'); audio.fx('me1', { alt: 'hurt' }); audio.fx('roar1', { v: .6, r: .72, alt: 'roar' }); hud(); if (why) say(why, c, 2200); if (S.hp <= 0) over();
}
/* ---------- питання: плашка наповнюється жовтою рідиною й вибухає, коли робот добігає до воріт ---------- */
const card = $('#gCard'), liq = $('.liq', card);
function fill(k, t) { const p = []; for (let i = 0; i <= 24; i++) { const x = i / 24, a = 3.2 * (1 - k * .4) * min(1, k * 8); p.push(`${(x * 100).toFixed(1)}% ${(100 - k * 106 + sin(x * 9 + t * 5) * a + sin(x * 17 - t * 7.5) * a * .5).toFixed(1)}%`); } liq.style.clipPath = `polygon(0% 101%,${p.join(',')},100% 101%)`; }
function tickAsk() { const a = S.ask; if (!a) return; const G = F.co.g; if (!G) return; const z = G.g.position.z, k = clamp(1 - z / a.z0, 0, 1); fill(k, F.wt); card.classList.toggle('hot', k > .78); if (z <= 0) { S.ask = null; a.pass(); } }
function burst(ok) { const r = card.getBoundingClientRect(), b = $('#gBoom'); b.innerHTML = ''; if (!matchMedia('(prefers-reduced-motion:reduce)').matches) for (let i = 0; i < 34; i++) { const d = document.createElement('i'), a = rnd(6.28), q = rnd(60, 260), s = rnd(7, 26); d.style.cssText = `left:${r.left + rnd(r.width)}px;top:${r.top + rnd(r.height)}px;width:${s}px;height:${s}px;--x:${cos(a) * q}px;--y:${sin(a) * q * .7 + 90}px;background:${ok ? pick(['#a8ff3a', '#ffe21a']) : pick(['#ff4a2a', '#ffc60a'])}`; b.append(d); } setTimeout(() => { b.innerHTML = ''; }, 900); card.className = 'pop'; setTimeout(() => { if (!S.ask) card.hidden = true; }, 260); snd.drop(); }
function next() { const l = S.done < 2 ? 0 : S.done < 4 ? 1 : 2; if (!decks[l] || !decks[l].length) decks[l] = shuffle(LEVELS[l]); return decks[l].pop(); }
function ask(q, practice) {
  return new Promise(done => {
    const id = run, z0 = F.vT * (practice ? 9.5 : 8.5) * CALM + 6; F.co.gate(shuffle(TYPES), z0);
    card.querySelectorAll('.tx').forEach(e => { e.innerHTML = `<small>${practice ? 'Пробне: який тип даних?' : 'Який тип даних?'}</small><b></b>`; $('b', e).textContent = q[0]; }); card.className = q[0].length > 11 ? 'long' : ''; card.hidden = false; fill(0, 0);
    // дорогою до воріт — легкі перешкоди; останні метри чисті
    const P = S.done < 1 ? ['line', 'calm'] : ['line', 'calm', 'calm2']; for (let z = 46; z < z0 - 44; z += 32) F.co.pattern(pick(P), z);
    S.ask = { z0, pass: () => { if (id !== run) return; const mine = F.co.g.order[clamp(round(1 - F.x / LX), 0, 2)], ok = mine === q[1]; F.co.mark(q[1], mine); burst(ok); done({ ok, mine }); } };
  });
}
async function good(q) {
  S.right++; S.done++; audio.sfx('ok'); F.fx.ring(V(F.x, 1.8, .5), '#c8ff3a', 6, .4); F.tired = 0; F.gzT = FAR + 2; F.vT = Math.min(21, F.vT + .7); say(`${q[1]}: ${q[2]}`, 'ok', 2300);
  // голем влітає у ворота позаду: чути удар, а зірвана плита летить повз камеру вперед
  stage.after(.75, () => { snd.crash(); audio.impact(S.done / HITS, 1.3, S.done); F.stage.shake(.9); F.go.hit = 1; const p = F.go.strip(F.scene), f = F.go.flying[F.go.flying.length - 1]; if (p && f) { f.b.position.z = -12; f.b.position.y = 7.5; f.v.set(rnd(3, 6) * (Math.random() < .5 ? -1 : 1), 8, 50); } hud(); });
}
function bad(q, practice) { audio.sfx('bad'); const m = `Це ${q[1]}: ${q[2]}`; if (practice) { F.ru.trip = 1; F.tired = 3; F.gzT = 13; F.lookAt = .5; say(m, 'no', 3200); snd.growl(.8); } else hurt(m); }
/* промінь: жовта смуга пульсує, зі звуком звужується, розжарюється й стріляє */
async function beam(two) {
  const l = [F.lane]; if (two) l.push(pick([0, 1, 2].filter(i => i !== F.lane))); const D = (two ? 1.95 : 1.7) * (CALM > 1 ? 1.35 : 1), id = run; snd.charge(D); F.grr = 3; F.lookAt = .35; let T = 0; await new Promise(ok => stage.tween(D, k => { if (id === run) F.co.aim(l, k, F.wt); }, { ease: k => k, done: ok })); if (id !== run) return; F.co.aim([], 1, 0);
  snd.fire(); F.stage.shake(1.2); F.pk = 700; F.pl.position.set(lx(l[0]), 3, 4); l.forEach((n, i) => { const m = F.co.shot[i], x = lx(n); m.position.x = x; m.visible = true; stage.tween(.5, k => { const q = k < .12 ? k / .12 : 1 - (k - .12) / .88; m.scale.set(.25 + 1.25 * q, .25 + 1.25 * q, 1); m.material.uniforms.k.value = q; }, { ease: k => k, done: () => { m.visible = false; } }); [...F.co.ob].forEach(o => { if (o.lane === n && o.g.position.z < 60) F.wreck(o); }); F.co.it = F.co.it.filter(o => abs(o.x - x) > 1 || o.z > 60); for (let z = 0; z < 50; z += 9) F.fx.parts.burst(x, .3, z, 5, ['#ffe21a', '#c9d80e', '#8d93a0'], { v: 9, up: 6, g: 20, s: .2, l: .7, k: 1.4 }); });
  S.beams++; if (l.some(n => abs(lx(n) - F.x) < 1.7)) { if (F.inv <= 0) hurt('Влучив! Тікай зі смуги, коли вона жовтіє'); } else { S.dodge++; say('Ухилився!', 'ok', 1100); } await wait(.5);
}
async function section(n) {
  const sets = [['jump', 'slide', 'choice'], ['fork', 'choice'], ['snake', 'choice', 'fork'], ['choice', 'wall'], ['snake', 'choice', 'wall'], ['choice', 'fork', 'wall']][min(n, 5)], list = n ? shuffle(sets) : sets, gap = 27 + F.vT * .25; let z = 62; list.forEach((p, i) => F.co.pattern(p, z + i * gap)); const L = z + (list.length - 1) * gap + 6;
  if (!n) { const h = touch ? ['Свайп угору — стрибок', 'Свайп униз — підкат', 'Зверху одне, знизу інше: обирай'] : ['↑ або W — стрибок', '↓ або S — підкат', 'Зверху одне, знизу інше: обирай']; for (let i = 0; i < 3; i++) { await far(i ? gap : z - 34); say(h[i], 'hint', 1700); } await far(40); return; }
  await far(L); F.co.line('o', F.lane, 50, 7); F.co.line('o', (F.lane + 1) % 3, 74, 6); await beam(n >= 4); await far(8);
}
async function intro() {
  el.classList.add('cine'); F.stand = true; F.v = F.vT = 0; F.go.run = 0; F.go.pose = 'idle'; F.cut(V(-7, 2.4, 9), V(0, 5, -12), .8, V(-5, 2, 6), V(0, 7, -18)); F.ru.g.rotation.y = PI; await wait(.9);
  F.go.pose = 'roar'; audio.fx('roar1', { v: 1.1, r: .7, alt: 'roar' }); F.stage.shake(1.1); await wait(.6); F.go.beat = 1; for (let i = 0; i < 6; i++) { audio.fx('hit', { v: .45, r: .8 }); F.stage.shake(.35); F.fx.flash(F.go.at('core'), ACID, 9, .2, .7); await wait(.24); } F.go.beat = 0; F.ru.face('bulge', 3);
  stage.tween(.45, k => { F.ru.g.rotation.y = PI * (1 - k); }); await start(true);
}
/* робот біжить на камеру, голем за ним; потім камера облітає збоку й стає за спину */
async function start(first) {
  F.free = false; F.go.pose = 'idle'; F.stand = false; F.vT = 16; F.gzT = 15; await wait(first ? .3 : .1); F.go.run = 1; audio.music(2); if (first) await title('Хвиля 1 · Тікай!', 'Знайди ворота з правильним типом даних', 2); else await wait(.9); F.swing(true, 1.5); F.gzT = FAR; await wait(1.15); el.classList.remove('cine'); F.ctl = true; if (first) say(touch ? 'Свайп ліворуч чи праворуч — змінити смугу' : '← → або A D — змінити смугу', 'hint', 1900); await wait(.5);
}
/* кроки позаду стихли… голем падає з неба попереду, проламує дорогу, і всі летять під землю */
async function finale() {
  const G = F.go, R = F.ru, P = F.ru.g; F.ctl = false; F.co.clear(); snd.stop(); el.classList.add('cine'); F.lane = 1; F.tired = 0; F.gzT = FAR + 30; G.run = 0; G.root.visible = false; audio.music(0); await wait(1); say('Кроки стихли…', 'warn', 1700); await wait(.5); R.look(1.5, 'denial'); await wait(1.55);
  // тінь росте попереду
  const sh = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0, depthWrite: false })); sh.rotation.x = -PI / 2; sh.position.set(0, .08, 24); F.scene.add(sh); snd.fall(1.05); F.vT = 7; stage.tween(1.05, k => { sh.scale.setScalar(1.5 + 5 * k); sh.material.opacity = .65 * k; }, { ease: k => k * k }); await wait(.55);
  F.gOwn = true; G.root.visible = true; G.root.rotation.y = PI; G.pose = 'fall'; G.speed = 30; stage.tween(.5, k => { G.root.position.set(0, lerp(70, 0, k), 24); }, { ease: k => k * k }); await wait(.5);
  sh.removeFromParent(); F.v = F.vT = 0; F.stand = true; G.pose = 'slam'; G.speed = 0; while (G.strip(F.scene)); F.stage.shake(2.2); F.fx.ring(V(0, .3, 22), ACID, 18, .7, true); F.fx.smoke(V(0, 1, 20), 6, 4); audio.fx('explode', { v: 1, alt: 'boom', duck: .3 }); snd.step(1); hud(); await wait(.5);
  R.look(1.7, 'bulge'); await wait(.75); G.pose = 'roar'; audio.fx('roar1', { v: 1.1, r: .7, alt: 'roar' }); F.stage.shake(.9); await wait(1.05); G.pose = 'wind'; G.speed = 14; await wait(.5); G.pose = 'slam'; G.speed = 34; await wait(.13);
  // пролом
  F.w.crack(); F.w.collapse(20); F.stage.shake(2.6); F.fx.boom(V(0, 1, 15), 2); snd.crumble(2.6); audio.fx('explode', { v: 1.1, alt: 'boom', duck: .3 }); for (let i = 0; i < 9; i++) stage.after(i * .1, () => { F.fx.smoke(V(rnd(-4, 4), .5, 18 - i * 3), 2, 3, '#8a8f74'); F.fx.parts.burst(rnd(-4, 4), .5, 18 - i * 3, 9, ['#3a3f4c', '#ffc60a', '#8d93a0'], { v: 10, up: 8, g: 24, s: .4, l: 1 }); });
  G.pose = 'fall'; G.speed = 8; stage.tween(2.4, k => { G.root.position.y = -75 * k; G.root.rotation.x = -.5 * k; G.root.rotation.z = .4 * k; }, { ease: k => k * k, delay: .15 });
  // робот ще мить висить у повітрі, як у мультиках
  F.own = true; F.stand = false; F.fly = true; F.cut(F.camera.position.clone(), V(0, F.orb.ly, 10), 1.6, V(0, F.tall ? 13 : 10.5, -8.5), V(0, -2, 3.5)); R.v = 1.2; F.hang = true; await wait(1); R.look(1.25, 'oops'); await wait(1.15); F.hang = false; snd.slip(); R.face('scream', 3); const y0 = R.hop; stage.tween(1.5, k => { R.hop = y0 - 62 * k; P.rotation.x = -.9 * k; P.rotation.z = .5 * sin(k * 9); F.cam.tp.y = lerp(F.tall ? 13 : 10.5, -34, k); F.cam.tl.y = lerp(-2, -70, k); F.cam.k = 5; }, { ease: k => k * k }); await wait(.95); fade(true, .45); await wait(.6);
  S.w1 = { xp: S.xp, coins: S.coins, right: S.right, total: S.total }; await sewer(false);
}
const fade = (v, d = .4) => { const e = $('#gFade'); e.style.transitionDuration = d + 's'; e.className = v ? 'on' : ''; };
/* хвиля 2 живе у wave2.js: своя сцена, своя фізика, спільні сердечка, лічильники й плашка */
let W2 = null; const pad = $('#gPadL');
/* улюбленець гравця: коли вибір з'явиться в кабінеті, його id прийде разом з аватаром; на тестовій сторінці є список */
const PETS = { colgate: 'Колгейт пес', burmalda: 'Бурмалда', kotost: 'Котость', cheremsha: 'Черемша', b: 'Бь', smile: 'Смайл' };
function myPet() { let id = $('#pet') ? $('#pet').value : ''; if (id === 'me') { id = ''; try { const m = JSON.parse(localStorage.getItem('in4.me') || 'null'); id = m && (m.pet || m.avatar && m.avatar.pet) || ''; } catch {} } return PETS[id] ? { id, name: PETS[id] } : null; }
async function sewer(tower) { const id = ++run; $('#gTerm').hidden = true; if (stage) delete stage.draw; el.classList.remove('climb', 'term'); F = null; S.ask = null; S.wave = 2; card.hidden = true; $('#gPanel').hidden = true; await wave2({ id, alive: () => id === run, stop: () => ++run, tower, S, el, card, stage, audio, snd, say, hud, count, title, panel, fade, wait, esc, CALM, touch, HEARTS, fill, pet: myPet, set: g => { W2 = g; }, again: t => sewer(t), exit, loot }); }
const loot = () => `<p class="loot"><span class="xp">+${S.xp} досвіду</span><span class="co">+${S.coins} Байтсів</span></p>`;
async function over() {
  const id = ++run, go = () => id === run; S.ask = null; card.hidden = true; snd.stop(); F.co.aim([], 1, 0); F.ctl = false; F.co.clear(); el.classList.add('cine'); F.marks = []; audio.music(0); F.slowT = .45; F.ru.face('scream', 2.2); F.swing(false, 1); F.gzT = 9.5; F.tired = 0; await wait(.8); if (!go()) return; F.slowT = 1; F.vT = 0; F.stand = true; F.go.run = 0; F.go.pose = 'roar'; audio.fx('roar1', { v: 1.1, r: .7, alt: 'roar' }); F.ru.face('stars', 99); await wait(1.3);
  panel(`<small>Хвиля 1</small><h2>Голем наздогнав</h2>${loot()}<p>Зірвано бронеплит: <b>${S.done} з ${HITS}</b></p><p class="dim">Двічі поспіль спіткнувся — мінус серце. Промінь і хибні ворота теж забирають серце.</p>`, [['Ще раз', () => fight(true)], ['Вийти', exit]]);
}
function panel(h, bs) { const p = $('#gPanel'); p.innerHTML = `<div role="dialog" aria-modal="true">${h}<div class="r"></div></div>`; bs.forEach(([t, f], i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.className = i ? 'alt' : ''; b.onclick = f; $('.r', p).append(b); }); p.hidden = false; $('button', p).focus({ preventScroll: true }); }
async function fight(skip, second) {
  const id = ++run; W2 = null; S.wave = 1; fade(false, 0); $('#gTerm').hidden = true; el.classList.remove('w2', 'climb', 'term', 'tur'); delete S.need; try { audio.wake(); snd.init(); } catch {} $('#gPanel').hidden = true; el.hidden = false; lockZoom(true); document.documentElement.classList.add('fighting'); el.classList.remove('hurt', 'cine'); card.hidden = true; $('#gTitle').className = ''; $('#gSay').className = ''; CALM = $('#calm').checked ? 1.5 : 1;
  Object.assign(S, { hp: HEARTS, done: 0, right: 0, total: 0, dodge: 0, beams: 0, ask: null, xp: 0, coins: 0, streak: 0, last: -9, warned: false }); stage = stage || new Stage($('#gCv')); stage.paused = false; if (second) { el.classList.add('cine'); if (second === 'turret') S.cp = { turret: true, xp: 0, coins: 0, right: 0, total: 0, code: 0 }; return sewer(second === 'turret'); } F = new Chase(); stage.play(F); hud();
  if (skip) { el.classList.add('cine'); F.gz = F.gzT = 17; F.v = 10; await start(false); } else await intro(); if (id !== run) return;
  let n = skip ? 1 : 0, practice = !skip; while (S.done < HITS) {
    await section(n++); if (id !== run) return; if (S.done === HITS - 1) stage.tween(1.5, k => { F.w.rage.value = k; });
    const q = next(), r = await ask(q, practice); if (id !== run) return; if (!practice || r.ok) S.total++; if (r.ok) await good(q); else bad(q, practice); if (id !== run) return; practice = false; await far(r.ok ? 14 : 22); if (id !== run) return;
  }
  await wait(.9); if (id === run) await finale();
}
function exit() { lockZoom(false); run++; W2 = null; fade(false, 0); $('#gTerm').hidden = true; el.classList.remove('w2', 'climb', 'term', 'tur'); delete S.need; audio.music(-1); audio.stop(); snd.stop(); stage && stage.stop(); el.hidden = true; document.documentElement.classList.remove('fighting'); $('#start').focus(); }
function pause(v) { if (!stage || el.hidden || !$('#gPanel').hidden && v) return; stage.paused = v; snd.hold(v); W2 && W2.release(); if (v) { audio.hold(); panel('<h2>Пауза</h2>', [['Продовжити', () => pause(false)], ['Вийти', () => { snd.hold(false); exit(); }]]); } else { $('#gPanel').hidden = true; audio.unhold(); } }
/* ---------- керування: свайпи (спрацьовують ще під час руху пальця), стрілки, WASD ---------- */
function act(a) { if (!F || !F.ctl || stage.paused || el.hidden) return; if (a === 'u') F.jump(); else if (a === 'd') F.slide(); else { const n = clamp(F.lane + (a === 'r' ? 1 : -1), 0, 2); if (n !== F.lane) { F.lane = n; snd.lane(); } } }
addEventListener('keydown', e => { if (el.hidden) return; if (!$('#gTerm').hidden) { if (e.key === 'Escape') $('#gTerm')._close(false); return; } if (W2 && $('#gPanel').hidden && !stage.paused && W2.key(e.code, true, e.repeat)) { e.preventDefault(); return; } if (e.key === 'Escape') { if (!e.repeat) pause(!stage.paused); return; } if (!$('#gPanel').hidden) return; const a = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', Space: 'u', ArrowDown: 'd', KeyS: 'd' }[e.code]; if (a) { e.preventDefault(); if (!e.repeat) act(a); } });
addEventListener('keyup', e => { W2 && W2.key(e.code, false); });
el.addEventListener('pointermove', e => { W2 && W2.point && W2.point(e.clientX, e.clientY, e.pointerType); });
let sw = null; el.addEventListener('pointerdown', e => { if (e.target.closest('button,#gPanel,#gTerm')) return; if (W2 && W2.tap && !stage.paused) { W2.tap(e.clientX, e.clientY, e.pointerType); return; } sw = { x: e.clientX, y: e.clientY, id: e.pointerId }; }); addEventListener('pointermove', e => { if (!sw || e.pointerId !== sw.id || sw.done) return; const x = e.clientX - sw.x, y = e.clientY - sw.y; if (max(abs(x), abs(y)) < 26) return; sw.done = true; act(abs(x) > abs(y) ? x > 0 ? 'r' : 'l' : y > 0 ? 'd' : 'u'); }); ['pointerup', 'pointercancel'].forEach(n => addEventListener(n, () => { sw = null; }));
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); });
const sb = () => { $('#gSnd').setAttribute('aria-pressed', audio.on); $('#gSnd').setAttribute('aria-label', audio.on ? 'Вимкнути звук' : 'Увімкнути звук'); }; $('#gSnd').onclick = () => { audio.toggle(); if (!audio.on) snd.stop(); sb(); }; sb(); $('#gP').onclick = () => pause(true); $('#start').onclick = () => fight(); $('#start').disabled = false; $('#start2').onclick = () => fight(false, true); $('#start2').disabled = false; $('#start3').onclick = () => fight(false, 'turret'); $('#start3').disabled = false;
/* кнопки платформера: лівий блок — рух (палець можна перетягувати між стрілками), правий — стрибок і драбина */
{ const dir = e => { const r = pad.getBoundingClientRect(), d = e.type === 'pointerup' || e.type === 'pointercancel' ? 0 : e.clientX < r.left + r.width / 2 ? -1 : 1; pad.dataset.d = d; W2 && (W2.inp.x = d); }; let id = null; pad.addEventListener('pointerdown', e => { id = e.pointerId; try { pad.setPointerCapture(id); } catch {} dir(e); }); ['pointermove', 'pointerup', 'pointercancel'].forEach(n => pad.addEventListener(n, e => { if (e.pointerId !== id) return; dir(e); if (n !== 'pointermove') id = null; })); const J = $('#gJump'); J.addEventListener('pointerdown', e => { e.preventDefault(); W2 && W2.jump(true); }); ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => J.addEventListener(n, () => W2 && W2.jump(false))); $('#gUp').addEventListener('pointerdown', e => { e.preventDefault(); W2 && W2.climb(); }); el.addEventListener('contextmenu', e => { if (!e.target.closest('#gTerm')) e.preventDefault(); }); }
/* для тесту: вдягнути будь-який костюм */
{ const R = window.In4Robot.COSTUMES, s = $('#bot'); for (const k in R) s.add(new Option(R[k].name, k)); const use = () => { window.__bot = s.value === 'me' ? null : { costume: s.value || null }; }; s.onchange = () => { use(); try { localStorage.setItem('in4.golembot', s.value); } catch {} }; let was = null; try { was = localStorage.getItem('in4.golembot'); } catch {} s.value = was != null && [...s.options].some(o => o.value === was) ? was : 'me'; use(); }
/* Safari збільшує сторінку від двох пальців чи подвійного дотику, і тоді сердечка й кнопки тікають за край. Усередині гри жести браузера вимкнено; кнопкам меню й паузи дотик лишаємо */
{ const own = e => !(e.target.closest && e.target.closest('.top button,#gPanel,#gTerm')); ['touchstart', 'touchmove', 'touchend'].forEach(n => el.addEventListener(n, e => { if (e.cancelable && (own(e) || e.touches.length > 1 && $('#gTerm').hidden)) e.preventDefault(); }, { passive: false })); ['gesturestart', 'gesturechange', 'dblclick'].forEach(n => document.addEventListener(n, e => { if (!el.hidden && $('#gTerm').hidden) e.preventDefault(); }, { passive: false })); }
{ const s = $('#pet'); for (const k in PETS) s.add(new Option(PETS[k], k)); let was = null; try { was = localStorage.getItem('in4.golempet'); } catch {} s.value = was && (PETS[was] || was === 'me') ? was : 'colgate'; s.onchange = () => { try { localStorage.setItem('in4.golempet', s.value); } catch {} }; }
const vp = $('meta[name=viewport]'), VP = vp.content, lockZoom = v => { vp.content = v ? VP + ',maximum-scale=1' : VP; if (v) scrollTo(0, 0); };
window.__golem = { S, code: { exec, check, CODE }, out: [...OUT1, ...OUT2], get F() { return F; }, get W2() { return W2; }, get run() { return run; }, finale: () => finale(), get stage() { return stage; }, fight, act, LEVELS, lx };
