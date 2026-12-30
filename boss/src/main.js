/* Боссфайт №1. Сценарій: вихід боса → 5 хвиль → руйнування → нагорода. */
import { Stage, THREE, rnd, clamp, damp, lerp, ease } from '../../lab/src/engine.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Crab } from './crab.js'; import { Arena, Fx } from './arena.js'; import { audio } from './audio.js';
import { PICK, GAP, COMBO, CODE, FINAL } from './tasks.js'; import * as check from './check.js'; import { net, claim, stat, token, uuid, load, LEVEL, floorXp, needPrep } from './net.js';
const $ = (s, r = document) => r.querySelector(s), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { sin, cos, PI, max, min } = Math;
const touch = matchMedia('(pointer:coarse)').matches, HEARTS = 5;
const WAVES = [
  { n: 'Розминка', s: 'Обирай правильну відповідь', hits: 4, m: 1 }, { n: 'Пробиті щити', s: 'Впиши пропущений код', hits: 4, m: 2 }, { n: 'Комбо', s: 'Тисни швидко й по порядку', hits: 3, m: 3 }, { n: 'Живий код', s: 'Пиши команди сам', hits: 4, m: 4 }, { n: 'Фінальний раунд', s: 'Усе разом. І швидше', hits: 5, m: 5 }
];
const TIME = { pick: 14, gap: 22, code: 50, step: 4.2 }; let CALM = 1;
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
class Deck { constructor(l) { this.l = l; this.q = []; } get() { if (!this.q.length) { this.q = shuffle(this.l); if (this.q[0] === this.last) this.q.push(this.q.shift()); } return this.last = this.q.shift(); } }
/* підсвітка коду */
const hl = s => esc(s).replace(/(&quot;.*?(?:&quot;|$)|'[^'\n]*'?)|(#.*)|\b(print|input|int|float|str)\b|\b(\d+(?:\.\d+)?)\b|(___)/g, (m, a, b, c, d, e) => a ? `<i class="s">${a}</i>` : b ? `<i class="c">${b}</i>` : c ? `<i class="f">${c}</i>` : d ? `<i class="n">${d}</i>` : '<i class="gap">?</i>');

/* ---------- 3D-частина ---------- */
/* ракурс кожної хвилі: кут навколо краба, відстань, висота, куди дивимось */
const VIEW = [[0, 30, 6.2, 7.4], [-.68, 29, 3, 7.8], [.74, 30, 12.5, 6.2], [-1.05, 26, 4.2, 7.6], [.3, 27, 2.4, 8.6]], polar = (a, r, h) => V(sin(a) * r, h, -13 + cos(a) * r);
class Fight {
  constructor() {
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(50, 1, .1, 500); this.bloom = [.42, .55, .92]; this.arena = new Arena(this.scene); this.fx = new Fx(this.scene, this.arena); this.crab = new Crab(); this.scene.add(this.crab.root); this.crab.root.position.set(0, -26, -13); this.crab.pose = 'low';
    this.slow = 1; this.slowT = 1; this.cam = { p: V(0, 6.2, 17), l: V(0, 7.4, -10), tp: V(0, 6.2, 17), tl: V(0, 7.4, -10), k: 2.2 }; this.view = 0; this.push = 0; this.pushT = 0; this.wt = 0; this.charge = null; this.arena.onbolt = () => audio.sfx('thunder');
  }
  resize(w, h) { this.W = w; this.H = h; const a = w / h; this.camera.aspect = a; this.camera.fov = a < .8 ? 74 : a < 1.25 ? 62 : 50; this.off(); }
  off() { this.camera.setViewOffset(this.W, this.H, 0, this.push * this.H, this.W, this.H); }
  fwd(k) { return this.camera.getWorldDirection(V()).multiplyScalar(k); }
  me() { return this.camera.position.clone().add(V(rnd(-.5, .5), -1.1, 0)).add(this.fwd(-.4)); }
  look(p, l, k = 2.2) { this.cam.tp.copy(p); this.cam.tl.copy(l); this.cam.k = k; }
  home(k = 1.8) { const [a, r, h, y] = VIEW[this.view]; this.look(polar(a, r, h), V(sin(a) * 3, y, -13 + cos(a) * 3), k); }
  /* наїзд упритул між ракурсами */
  near(a, r, h, y, k = 1.4) { this.look(polar(a, r, h), V(0, y, -13), k); }
  update(dt, t) {
    if (!this.scene.environment && this.stage) { this.scene.environment = this.stage.env; this.scene.environmentIntensity = .55; }
    this.slow = damp(this.slow, this.slowT, 7, dt); const g = dt * this.slow; this.wt += g; this.arena.update(dt, t, this.slow); this.fx.update(dt * max(this.slow, .35)); this.crab.update(g, this.wt, dt);
    const C = this.cam, k = 1 - Math.exp(-C.k * dt); C.p.lerp(C.tp, k); C.l.lerp(C.tl, k); { const w = this.view === 4 ? 2.6 : .22, a = Math.atan2(C.p.x, C.p.z + 13); this.camera.position.copy(C.p).add(V(cos(a) * sin(t * (this.view === 4 ? .35 : .6)) * w, sin(t * .9) * .14, -sin(a) * sin(t * (this.view === 4 ? .35 : .6)) * w)); if (!this.crab.dead) this.crab.root.rotation.y = damp(this.crab.root.rotation.y, a * .82, 2.4, dt); } this.camera.lookAt(C.l); this.push = damp(this.push, this.pushT, 5, dt); this.off();
    const q = this.charge; if (q) { const K = q.p; this.crab.eyeK = q.k === 'eyes' || q.k === 'all' ? K : .25; this.crab.coreK = q.k === 'mouth' || q.k === 'all' ? K : .3;
      if (Math.random() < .5 + K * .5) q.at.forEach(n => { const p = this.crab.at(n), d = V().randomDirection().multiplyScalar(rnd(2, 4.5)); this.fx.parts.add(p.x + d.x, p.y + d.y, p.z + d.z, { vx: -d.x * 2.2, vy: -d.y * 2.2, vz: -d.z * 2.2, l: .42, s: .1 + K * .12, color: q.c, k: 3 }); });
      q.g.forEach((s, i) => { s.position.copy(this.crab.at(q.at[i])); s.scale.setScalar((1.2 + K * 7) * (1 + sin(t * 26 + i) * .07)); s.material.opacity = .35 + K * .65; }); this.arena.light(this.crab.at(q.at[0]), q.c, 60 + K * 420); }
    else { this.crab.eyeK = damp(this.crab.eyeK, 0, 5, dt); this.crab.coreK = damp(this.crab.coreK, .3, 5, dt); }
    const D = this.crab.dmg; if (!this.crab.dead && D > .15 && Math.random() < dt * D * 9 * this.slow) this.fx.sparks(this.crab.at('core'), 5); if (!this.crab.dead && D > .4 && Math.random() < dt * D * 3) this.fx.smoke(this.crab.body.localToWorld(V(rnd(-5, 5), 3, rnd(-3, 2))), 1, 2.4, '#2c2f3a', 5);
  }
  startCharge(k) { const M = { eyes: [['eyeL', 'eyeR'], '#ff5a2a'], clawL: [['L'], '#35d8ff'], clawR: [['R'], '#b45cff'], pods: [['podL', 'podR'], '#ff7a1c'], mouth: [['mouth'], '#ffb52e'], all: [['eyeL', 'eyeR', 'mouth'], '#ff2a18'] }; let [at, c] = M[k]; const G = this.crab.gone; if (k === 'pods') at = at.filter(n => !G[n]); this.endCharge(); this.crab.pose = k === 'all' ? 'mouth' : k; this.crab.rate = 3.4; this.charge = { k, at, c, p: 0, g: at.map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.fx.smT, color: c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); this.scene.add(s); return s; }) }; audio.charge(k === 'clawL' || k === 'clawR' ? 'claw' : k); }
  endCharge() { if (this.charge) { this.charge.g.forEach(s => { s.removeFromParent(); s.material.dispose(); }); this.charge = null; } }
  /* удар краба по екрану; hit викликається в мить влучання */
  fire(hit) {
    const q = this.charge, k = q.k, c = q.c, me = this.me(), F = this.fx; if (k === 'pods') { let n = 0; q.at.forEach(a => [0, 1, 2].forEach(i => this.stage.after(i * .12, () => { const p = this.crab.at(a); F.flash(p, c, 5); F.orb(p, this.me().add(V(rnd(-3, 3), rnd(-1, 2), 0)), c, 2.4, .8, () => { F.flash(this.me().add(this.fwd(3)), c, 6); if (!n++) hit(); }, 9); }))); audio.attack(k); }
    else if (k === 'clawL' || k === 'clawR') { audio.attack(k); F.orb(this.crab.at(q.at[0]), me, c, 5.5, .55, hit, 1.5); this.crab.iv.z -= 6; }
    else { audio.attack(k); q.at.forEach(a => F.beam(this.crab.at(a), this.me(), c, a === 'mouth' ? 1.1 : .42, .85)); this.stage.after(.12, hit); }
    this.endCharge(); this.stage.after(.7, () => { if (!this.crab.dead) this.crab.pose = 'idle'; });
  }
  /* наш удар: слово-відповідь + промінь */
  strike(text, k, col, done, big) { const F = this.fx, to = this.crab.at('core'), from = this.camera.position.clone().add(V(rnd(-2, 2), -2.6, 0)).add(this.fwd(2.5)); if (!big) audio.shot(S.w); F.word(from, to, text, col, .42, () => { F.boom(to, .75 + k * .5); this.crab.hit(to.x > 0 ? -1 : 1, .7 + k * .6); this.stage.shake(.25 + k * .35); audio.impact(big ? 1 : clamp((S.w + S.done / WAVES[S.w].hits) / 4.6, 0, 1), big ? 1.6 : k, S.row); done && done(); }); }
}

/* ---------- інтерфейс і хід бою ---------- */
const el = $('#bf'), S = { hp: HEARTS }; let stage, F, run = 0, alive = false, paused = false;
const guard = id => { if (id !== run) throw new Error('stop'); };
const wait = (s, id = run) => new Promise((r, j) => stage.after(s, () => id === run ? r() : j(new Error('stop'))));
function hud() {
  $('#bfHearts').innerHTML = Array.from({ length: HEARTS }, (_, i) => `<svg viewBox="0 0 24 24" class="${i < S.hp ? '' : 'off'}"><path d="M12 21C5 15.500 2.500 12 2.500 8.200A5.200 5.200 0 0 1 12 5.300a5.200 5.200 0 0 1 9.500 2.900C21.500 12 19 15.500 12 21z"/></svg>`).join(''); $('#bfHearts').setAttribute('aria-label', `Сердець: ${S.hp} з ${HEARTS}`);
  // як у файтингах: перша хвиля — правий відрізок, здоровʼя тане справа наліво
  $('#bfBar').innerHTML = WAVES.map((w, i) => { const v = i < S.w ? 0 : i > S.w ? 1 : 1 - S.done / w.hits; return `<i class="${i === S.w ? 'cur' : ''} ${i === 4 ? 'last' : ''}"><u style="width:${v * 100}%"></u><s style="width:${v * 100}%"></s></i>`; }).reverse().join('');
}
const bar = () => { const e = $('#bfBar').children[WAVES.length - 1 - S.w], v = max(0, 1 - S.done / WAVES[S.w].hits) * 100 + '%'; if (e) { $('s', e).style.width = v; $('u', e).style.width = v; } };
let toastT; function say(t, k = '', ms = 1700) { const e = $('#bfSay'); e.innerHTML = t; e.className = 'on ' + k; clearTimeout(toastT); toastT = setTimeout(() => { e.className = ''; }, ms); }
async function title(a, b, s = 1.9, cls = '') { const e = $('#bfTitle'); e.className = 'on ' + cls; e.innerHTML = `<b>${a}</b><span>${b}</span>`; await wait(s); e.className = ''; await wait(.25); }

/* картка питання: повертає { ok, text } або { ok:false, late } */
function ask(kind, t, limit, atk) {
  const id = run; return new Promise((res, rej) => {
    const c = $('#bfCard'); let left = limit, done = false, beat = 0; F.startCharge(atk); F.slowT = .16; F.pushT = innerWidth < 760 ? .2 : .13; audio.slow(true); el.classList.add('slow');
    const last = kind === 'final'; c.className = 'k-' + kind; c.innerHTML = `<div class="tm"><i></i></div><p class="q">${esc(t.q)}</p><div class="bd"></div><p class="h" role="alert"></p>`; c.hidden = false; const bd = $('.bd', c), h = $('.h', c), tm = $('.tm i', c);
    const fin = r => { if (done) return; done = true; alive = null; c.hidden = true; F.slowT = 1; F.pushT = 0; audio.slow(false); el.classList.remove('slow'); if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); $('#bf').focus({ preventScroll: true }); setTimeout(() => { c.style.bottom = ''; }, 60); id === run ? res(r) : rej(new Error('stop')); };
    const hint = (x, pen) => { h.textContent = x; c.classList.remove('sh'); void c.offsetWidth; c.classList.add('sh'); audio.sfx('bad'); if (pen) { left -= pen; const m = document.createElement('em'); m.textContent = `−${pen} с`; $('.tm', c).append(m); setTimeout(() => m.remove(), 900); } };
    let keys = null;
    if (kind === 'pick') { const o = shuffle(t.o); bd.innerHTML = (t.c ? `<pre>${hl(t.c)}</pre>` : '') + `<div class="op">${o.map((x, i) => `<button type="button"><kbd>${i + 1}</kbd>${esc(x)}</button>`).join('')}</div>`; const B = [...bd.querySelectorAll('button')], go = i => { if (done) return; const ok = o[i] === t.o[0]; B[i].classList.add(ok ? 'y' : 'n'); if (!ok) { B[o.indexOf(t.o[0])].classList.add('y'); audio.sfx('bad'); } else audio.sfx('ok'); done = 1; setTimeout(() => { done = false; fin({ ok, text: o[i] }); }, ok ? 180 : 650); }; B.forEach((b, i) => b.onclick = () => go(i)); keys = e => { if (/^[1-3]$/.test(e.key)) go(e.key - 1); }; }
    else if (kind === 'gap') { bd.innerHTML = `<pre>${hl(t.c)}</pre><form class="gp"><input aria-label="Пропущений код" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="14" placeholder="замість ?"><button class="go">Удар!</button></form>`; const i = $('input', bd), g = $('.gap', bd); i.oninput = () => { g.textContent = i.value || '?'; g.classList.toggle('f', !!i.value); audio.sfx('type'); h.textContent = ''; }; i.onpaste = e => e.preventDefault(); $('form', bd).onsubmit = e => { e.preventDefault(); if (done) return; const r = check.gap(t, i.value); if (r.ok) { audio.sfx('ok'); fin({ ok: true, text: i.value.trim() }); } else { hint(r.hint, i.value.trim() ? 2 : 0); i.select(); } }; sym(bd, i, ['=', '+', '-', '*', '/', '%']); setTimeout(() => i.focus({ preventScroll: true }), 60); }
    else { bd.innerHTML = `<div class="ed"><pre aria-hidden="true"></pre><textarea aria-label="Код програми" rows="${Math.max(2, (t.st || '').split('\n').length + (/помилку/.test(t.q) ? 0 : 1), t.a.split('\n').length)}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Пиши код тут"></textarea></div><div class="ft"><span>${touch ? '' : 'Ctrl + Enter — удар'}</span><button type="button" class="go">Удар!</button></div>`; const a = $('textarea', bd), p = $('pre', bd), upd = () => { p.innerHTML = hl(a.value) + '\n'; }; a.value = t.st || ''; upd(); a.oninput = () => { upd(); audio.sfx('type'); h.textContent = ''; }; a.onpaste = a.ondrop = e => e.preventDefault(); a.onscroll = () => { p.scrollTop = a.scrollTop; p.scrollLeft = a.scrollLeft; };
      let busy = false; const go = async () => { if (done || busy) return; busy = true; const r = await check.code(t, a.value); busy = false; if (done) return; if (r.ok) { audio.sfx('ok'); fin({ ok: true, text: t.a.split('\n').pop() }); } else hint((r.line && a.value.trim().includes('\n') ? `Рядок ${r.line}. ` : '') + r.hint); }; $('.go', bd).onclick = go; a.onkeydown = e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); go(); } }; sym(bd, a, ['(', ')', '"', '=', '+', '*', '%'], upd); setTimeout(() => { a.focus({ preventScroll: true }); a.setSelectionRange(a.value.length, a.value.length); }, 60); }
    alive = { key: keys, tick(dt) { if (done) return; mutter(dt); left -= dt; const p = clamp(1 - left / limit, 0, 1); tm.style.transform = `scaleX(${1 - p})`; c.classList.toggle('hot', left < limit * .33); if (F.charge) F.charge.p = p; beat -= dt; if (beat < 0) { beat = left < limit * .33 ? .55 : 1.1; audio.sfx(left < limit * .33 ? 'beat' : 'tick'); } if (left <= 0) fin({ ok: false, late: true }); }, stop() { done = true; c.hidden = true; } };
  });
}
/* кнопки символів для телефона */
function sym(bd, i, l, cb) { if (!touch) return; const r = document.createElement('div'); r.className = 'sy'; r.innerHTML = l.map(x => `<button type="button">${esc(x)}</button>`).join(''); bd.append(r); r.querySelectorAll('button').forEach(b => { b.onpointerdown = e => { e.preventDefault(); const s = b.textContent, a = i.selectionStart ?? i.value.length, z = i.selectionEnd ?? a; i.value = i.value.slice(0, a) + s + i.value.slice(z); i.setSelectionRange(a + s.length, a + s.length); i.oninput(); i.focus({ preventScroll: true }); }; }); }

/* серія швидких натискань */
function combo(t, sec, atk) {
  const id = run; return new Promise((res, rej) => {
    const c = $('#bfCard'); let i = 0, left = sec, done = false, lock = 0, o = []; F.startCharge(atk); F.slowT = .2; F.pushT = innerWidth < 760 ? .16 : .1; audio.slow(true); el.classList.add('slow'); c.className = 'k-combo'; c.hidden = false;
    const fin = ok => { if (done) return; done = true; alive = null; setTimeout(() => { c.hidden = true; F.slowT = 1; F.pushT = 0; audio.slow(false); el.classList.remove('slow'); id === run ? res({ ok, text: t.s.map(q => q[0]).join(' ') }) : rej(new Error('stop')); }, ok ? 260 : 750); };
    const draw = () => { o = shuffle(t.s[i]); c.innerHTML = `<p class="q">${esc(t.q)}</p><div class="ln">${t.s.map((q, k) => `<b class="${k < i ? 'd' : k === i ? 'c' : ''}">${k < i ? esc(q[0]) : k === i ? '?' : ''}</b>`).join('')}</div><div class="qt">${o.map((x, k) => `<button type="button"><svg viewBox="0 0 100 100"><rect x="2.5" y="2.5" width="95" height="95" rx="23.5" pathLength="100"/></svg><kbd>${['←', '↑', '→'][k]}</kbd><span style="--n:${x.length}">${esc(x)}</span></button>`).join('')}</div>`; c.querySelectorAll('button').forEach((b, k) => { b.onpointerdown = e => { e.preventDefault(); go(k); }; }); };
    const go = k => { if (done || lock > 0) return; const b = c.querySelectorAll('.qt button'); if (o[k] === t.s[i][0]) { audio.sfx('ok'); audio.jab(i); b[k].classList.add('y'); i++; F.fx.sparks(F.crab.at('core'), 10); F.stage.shake(.12); if (i === t.s.length) return fin(true); left = sec; lock = .12; setTimeout(() => !done && draw(), 110); } else { b[k].classList.add('n'); b[o.indexOf(t.s[i][0])].classList.add('y'); audio.sfx('bad'); fin(false); } };
    draw(); alive = { key: e => { const k = { ArrowLeft: 0, ArrowUp: 1, ArrowRight: 2, 1: 0, 2: 1, 3: 2 }[e.key]; if (k != null) { e.preventDefault(); go(k); } }, tick(dt) { if (done) return; mutter(dt); lock -= dt; left -= dt; const p = clamp(left / sec, 0, 1); c.querySelectorAll('.qt rect').forEach(r => { r.style.strokeDashoffset = 100 - p * 100; }); c.classList.toggle('hot', p < .35); if (F.charge) F.charge.p = clamp((i + 1 - p) / t.s.length, 0, 1); if (left <= 0) { const b = c.querySelectorAll('.qt button'); b[o.indexOf(t.s[i][0])]?.classList.add('y'); audio.sfx('bad'); fin(false); } }, stop() { done = true; c.hidden = true; } };
  });
}
/* наслідки відповіді */
async function resolve(r, t, power = 1) {
  const W = WAVES[S.w]; S.total++; if (r.ok) {
    S.right++; F.endCharge(); S.row++; await new Promise(z => F.strike(r.text || 'print', power, ['#3a5ff0', '#f2559b', '#9b7bf0', '#18b8b0', '#ff4632'][S.w], z)); S.done = min(W.hits, S.done + power); bar(); const k = (S.w + S.done / W.hits) / 5; F.crab.hurt(k * .97).forEach((p, i) => { F.fx.boom(p, .55); if (i < 3) audio.fx(i ? 'boom' : 'break', { v: i ? .5 : .75, at: .05 + i * .11 }); }); if (S.row > 1 && S.row % 3 === 0) say(`Серія ×${S.row}!`, 'ok', 1100); F.crab.pose = 'idle'; await wait(1.05);
  } else {
    S.row = 0; const ans = t.o ? t.e : t.s ? t.s.map(q => q[0]).join(' ') : t.e || t.a; await new Promise(z => { let once = 0; F.fire(() => { if (once++) return; hurtMe(); z(); }); }); say(`${r.late ? 'Час вийшов!' : 'Промах!'} Правильно: <code>${esc([].concat(ans).join(' ').replace(/\n/g, ' ⏎ '))}</code>`, 'bad', 3400); await wait(S.hp > 0 ? 2.5 : 1.2); if (S.hp <= 0) throw new Error('over');
  }
}
function hurtMe() { S.hp--; S.lost++; hud(); audio.me(HEARTS - S.hp); F.stage.shake(1.5); const e = $('#bfHurt'); e.className = ''; void e.offsetWidth; e.className = 'on l' + min(3, HEARTS - S.hp); el.classList.add('gl'); setTimeout(() => el.classList.remove('gl'), 420); if (navigator.vibrate) try { navigator.vibrate(180); } catch {} }

/* ---------- сцени ---------- */
async function intro() {
  const c = F.crab; audio.intro(); F.cam.p.set(-16, 3, 12); F.cam.l.set(0, 1, -14); F.look(V(-9, 3.4, 15), V(0, 4, -12), .5); await wait(1.2); for (let i = 0; i < 3; i++) { F.stage.shake(.35 + i * .2); audio.fx('step', { alt: 'step', v: .6 + i * .2 }); F.fx.ring(V(0, .15, -13), '#35d8ff', 12 + i * 5, .8, true); await wait(.55); }
  c.root.position.set(0, -26, -30); c.step = 1; F.fx.smoke(V(0, 0, -28), 12, 9, '#8fa6c8', 7); audio.fx('rise'); stage.tween(1.5, k => { c.root.position.y = lerp(-26, 5, k); }, { ease: ease.out, done: () => stage.tween(.45, k => { c.root.position.set(0, lerp(5, 0, k * k), lerp(-30, -13, k)); }, { ease: k => k, done: () => { F.stage.shake(2); audio.drop(); audio.fx('landing', { v: 1.1 }); F.fx.ring(V(0, .2, -13), '#fff', 26, .7, true); for (let i = 0; i < 6; i++) F.fx.smoke(V(cos(i) * 8, .5, -13 + sin(i) * 6), 2, 4, '#7c8aa6', 2); c.step = 0; } }) }); F.look(V(3, 4, 13), V(0, 6, -13), 1.1); await wait(2.4);
  c.pose = 'idle'; await wait(.6); F.look(V(0, 5, 7), V(0, 9, -10), 1.6); await wait(.7); c.pose = 'roar'; c.eyeK = 1; audio.crab('roar1', { p: 3, j: 0 }); F.stage.shake(1.4); F.fx.flash(c.at('eyeL'), '#b9ff3c', 9, .8); F.fx.flash(c.at('eyeR'), '#b9ff3c', 9, .8); for (let i = 0; i < 3; i++) stage.after(i * .22, () => F.fx.ring(c.at('mouth'), '#ffffff', 16, .6)); await title('КРАБ-404', 'Страж першого модуля', 2.3, 'boss'); c.pose = 'idle'; F.home(); $('#bfHud').classList.add('on'); await wait(.9);
}
async function wave(n) {
  const w = WAVES[n], c = F.crab; S.w = n; S.done = 0; S.save = n; F.view = n; F.home(); hud(); audio.music(w.m); if (n === 4) { c.pose = 'low'; await wait(.6); c.berserk = 1; stage.tween(2, k => { F.arena.rage.value = k; }); el.classList.add('rage'); c.pose = 'roar'; audio.crab('roar2', { p: 3, j: 0 }); F.stage.shake(2.2); for (let i = 0; i < 5; i++) stage.after(i * .2, () => { F.fx.ring(c.at('mouth'), '#ff3a1c', 16, .5); F.fx.boom(c.at('core'), .5); }); }
  await title(n === 4 ? w.n : `Хвиля ${n + 1} · ${w.n}`, w.s, n === 4 ? 2.6 : 1.9, n === 4 ? 'boss' : ''); c.pose = 'idle'; const sp = (n === 4 ? .78 : 1) * CALM * (touch ? 1.2 : 1), at = () => { const l = ['eyes', 'clawL', 'pods', 'mouth'].concat(c.gone.claw ? [] : ['clawR']).filter(k => k !== S.atk && !(k === 'pods' && c.gone.podL && c.gone.podR)); return S.atk = l[Math.floor(Math.random() * l.length)]; };
  while (S.done < w.hits - 1e-6) {
    let t, r, pw = 1; if (n === 4 && S.done >= w.hits - 1) { preCut(); audio.music(6); audio.crab('roar2', { p: 3, r: 1.08 }); say('Ядро відкрите! Завдай останнього удару', 'ok', 2200); c.pose = 'roar'; F.near(VIEW[4][0], 21, 3.4, 8.2, 1.6); await wait(1.7); t = FINAL; r = await ask('final', t, 75 * CALM * (touch ? 1.2 : 1), 'all'); if (r.ok) { S.right++; S.total++; F.endCharge(); audio.calm(); audio.shot(4, true); await wait(.42); await new Promise(z => F.strike('final = 404', 1.6, '#d3f75b', z, true)); S.done = w.hits; bar(); return; } F.home(); await resolve(r, t); continue; }
    const kind = n < 4 ? ['pick', 'gap', 'combo', 'code'][n] : ['combo', 'gap', 'pick', 'code'][Math.floor(S.done + .01) % 4];
    if (kind === 'combo') { t = D.combo.get(); r = await combo(t, TIME.step * (n === 4 ? .82 : 1) * CALM, at()); } else { t = D[kind].get(); r = await ask(kind, t, TIME[kind] * sp, n === 4 && Math.random() < .5 ? 'all' : at()); } await resolve(r, t, pw);
  }
  c.pose = 'daze'; F.fx.boom(c.at('core'), 1); audio.fx('boom'); audio.crab('daze', { p: 2.5, at: .15 }); F.stage.shake(.9); await wait(.5); if (n < 4) { if (S.lost === S.mark && S.hp < HEARTS) { S.hp++; hud(); $('#bfHurt').className = ''; audio.sfx('coin'); say('Хвиля без втрат: +1 серце', 'ok', 1700); } S.mark = S.lost; const a = VIEW[n][0], b = VIEW[n + 1][0]; F.near(a + (b - a) * .3, 17, 2.2, 6.6, 1.5); await wait(1.35); F.near(a + (b - a) * .75, 22, n % 2 ? 13 : 4, 6.8, 1.7); await wait(.75); F.view = n + 1; F.home(1.6); c.pose = 'idle'; await wait(.9); }
}
async function finale() {
  send(); const c = F.crab; $('#bfSay').className = ''; c.onland = () => { F.fx.smoke(V(0, .5, -11), 10, 6, '#4a4450', 3); F.fx.ring(V(0, .2, -13), '#ffd27a', 20, .8, true); audio.fx('landing', { v: .8 }); F.stage.shake(1.4); }; audio.cutMusic(); $('#bfHud').classList.remove('on'); c.pose = 'daze'; F.near(VIEW[4][0] - .6, 23, 4, 6.8, 1); F.slowT = .45; for (let i = 0; i < 12; i++) { const p = c.at('core').add(V(rnd(-4, 4), rnd(-2, 3), rnd(-3, 1))); F.fx.boom(p, rnd(.5, 1)); audio.fx(i % 3 ? 'boom' : 'break', { v: .4 + i * .03, r: 1.15 - i * .02 }); F.stage.shake(.5 + i * .08); c.hit(rnd(-1, 1), .5); c.hurt(1); await wait(.26 - i * .012); }
  c.eyeK = 1; c.coreK = 1.6; audio.crab('death', { p: 4, j: 0 }); audio.charge('all'); F.near(VIEW[4][0], 29, 6, 7.4, 1.6); const o = c.body.getWorldPosition(V()); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2 + .3; F.fx.beam(o, o.clone().add(V(cos(a) * 60, sin(a) * 60, rnd(-10, 25))), '#ffd27a', .7, 1.2); } await wait(1); $('#bfFlash').className = 'on'; F.slowT = .3; c.explode(); audio.calm(); audio.fx('explode', { v: 1.15, j: 0, duck: .15 }); F.stage.shake(3); F.fx.boom(o, 2.6); F.fx.boom(o.clone().add(V(-5, 1, 2)), 1.6); F.fx.boom(o.clone().add(V(5, -1, 2)), 1.6); for (let i = 0; i < 4; i++) F.fx.ring(o, i % 2 ? '#ffd27a' : '#ffffff', 20 + i * 14, .9 + i * .25); F.fx.smoke(o, 14, 8, '#3a3438', 6);
  stage.tween(3, k => { F.arena.rage.value = 1 - k; }); el.classList.remove('rage'); await wait(1.1); $('#bfFlash').className = ''; F.slowT = 1; await wait(2); const cols = ['#ffc928', '#ffe27a', '#d3f75b', '#f2559b', '#5a82ff']; for (let i = 0; i < 5; i++) { F.fx.parts.burst(rnd(-9, 9), rnd(10, 15), rnd(-10, 0), 46, cols, { v: 10, g: 7, l: 2.4, s: .3, k: 1.5, floor: .1 }); audio.sfx('coin'); await wait(.24); }
}
const D = { pick: new Deck(PICK), gap: new Deck(GAP), combo: new Deck(COMBO), code: new Deck(CODE) };
export const BADGE = n => `<svg viewBox="0 0 200 200" width="${n}" height="${n}" role="img" aria-label="Бейдж «Жарений краб»"><g stroke="#16161b" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"><path d="M100 194c-52 0-84-30-84-72 0-24 11-38 21-52 3 11 8 16 14 18-3-25 7-45 25-58-1 14 4 22 11 27 2-20 9-36 23-49 1 22 12 32 24 45 5-6 7-13 6-21 18 14 27 33 24 56 6-3 10-9 12-16 8 13 12 28 12 48 0 44-34 74-88 74z" fill="#ff5a14"/><path d="M100 188c-42 0-68-24-68-58 0-16 6-27 13-36 4 9 9 12 15 13-2-18 5-32 17-42 1 11 6 17 13 20 2-13 7-23 15-31 3 16 12 23 20 33 5-4 7-9 8-15 11 11 15 24 13 38 5-2 8-6 10-11 6 9 9 19 9 31 0 35-26 58-65 58z" fill="#ffc928" stroke="none"/><path d="M150 128l40-22c7-4 13 6 6 10l-40 24z" fill="#3b4052"/><ellipse cx="96" cy="136" rx="70" ry="40" fill="#23262f"/><ellipse cx="96" cy="131" rx="60" ry="31" fill="#4a5064" stroke-width="4"/><path d="M58 140l-16 7M62 149l-13 11M134 140l16 7M130 149l13 11" fill="none" stroke-width="8"/><path d="M52 112c-19 0-29-15-25-32 7 7 12 7 16 4-4-8-2-16 4-22 14 9 19 27 9 44z" fill="#e0232e"/><path d="M140 112c19 0 29-15 25-32-7 7-12 7-16 4 4-8 2-16-4-22-14 9-19 27-9 44z" fill="#e0232e"/><path d="M48 130c0-26 20-41 48-41s48 15 48 41c0 16-20 26-48 26s-48-10-48-26z" fill="#e0232e"/><path d="M80 91V78M112 91V78" fill="none"/><circle cx="80" cy="72" r="11" fill="#fff"/><circle cx="112" cy="72" r="11" fill="#fff"/><path d="M75 67l10 10m0-10-10 10M107 67l10 10m0-10-10 10" stroke-width="4"/><path d="M83 134c4-8 22-8 26 0" fill="none" stroke-width="5"/></g><path d="M62 112c6-9 16-14 27-15" fill="none" stroke="#ff8f7a" stroke-width="6" stroke-linecap="round"/><path d="M70 120l12 12M90 108l14 14M112 108l12 12" stroke="#7d0d16" stroke-width="5" stroke-linecap="round" opacity=".75"/><g fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".85"><path d="M60 52c-6-8 6-12 0-20M132 50c-6-8 6-12 0-20"/></g><path d="M44 168h112l-9 24H53z" fill="#d3f75b" stroke="#16161b" stroke-width="6" stroke-linejoin="round"/><text x="100" y="186" text-anchor="middle" font-family="Unbounded,Arial Black,sans-serif" font-weight="900" font-size="15" fill="#16161b">БОС №1</text></svg>`;
function panel(h, cls = '') { const p = $('#bfPanel'); p.className = cls; p.innerHTML = `<div class="in" role="dialog" aria-modal="true">${h}</div>`; p.hidden = false; const g = $('.go', p); g && g.focus({ preventScroll: true }); p.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { audio.wake(); ACT[b.dataset.a](); }); }
const hidePanel = () => { $('#bfPanel').hidden = true; };
function reward() { const acc = S.total ? S.right / S.total : 0, k = clamp(S.hp / HEARTS * .6 + max(0, acc - .4) / .6 * .4 - S.cont * .25, 0, 1); return { b: 100 + Math.round(k * 10) * 5, xp: 200 + Math.round(k * 10) * 10, acc, rank: k > .85 ? 'Легенда' : k > .55 ? 'Герой' : 'Боєць' }; }
/* заявка на нагороду йде ще під час фіналу, тож до появи панелі відповідь зазвичай уже є */
let paid = null, act = 0;
const spent = () => { let n = Math.round(act); act = 0; if (S.test) return; while (n > 0) { stat({ p_secs: min(n, 300) }); n -= 300; } };
const mayClaim = () => !S.test && !!token();
function send() {
  paid = !mayClaim() ? Promise.resolve({ why: S.test ? 'test' : 'guest' })
    : claim({ run: S.run, hearts: S.hp, hits: S.right, tries: S.total, conts: S.cont, secs: Math.round((performance.now() - S.t0) / 1000) });
}
const NOTE = {
  test: 'Бій почато з середини, тому нагорода лише показана.',
  guest: 'Нагороду не зараховано: увійди в кабінет перед боєм.',
  closed: 'Урок зараз закритий. Нагорода збережена на цьому пристрої й зарахується, коли вчитель відкриє урок.',
  later: 'Немає зв’язку. Нагорода збережена на цьому пристрої й зарахується, щойно з’явиться інтернет і ти відкриєш цю сторінку.',
  err: 'Не вдалося зарахувати нагороду. Скажи про це вчителю.'
};
async function win() {
  audio.reward(); preCut(); const r = reward(), t = Math.round((performance.now() - S.t0) / 1000), id = run, had = net.best;
  panel(`<small>Краба-404 знищено</small><h2>Перемога!</h2><div class="bdg">${BADGE(150)}<b>Бейдж «Жарений краб»</b></div><div class="rw"><span><img src="app/assets/baitsy.svg" alt="" width="30" height="30"><b data-n="b">+0</b>Байтсів</span><span><i class="xp">XP</i><b data-n="x">+0</b>досвіду</span></div><p class="nt cr" role="status">Зараховую нагороду…</p><dl><div><dt>Ранг</dt><dd>${r.rank}</dd></div><div><dt>Влучність</dt><dd>${Math.round(r.acc * 100)}%</dd></div><div><dt>Серця</dt><dd>${S.hp} з ${HEARTS}</dd></div><div><dt>Час</dt><dd>${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}</dd></div></dl><div class="bt"><button type="button" class="go" data-a="cut">Продовжити</button></div>`, 'win');
  const box = $('#bfPanel .in'), a = await (paid || { why: 'test' }); if (id !== run || !box.isConnected) return;
  const c = $('.cr', box), up = a.up ? ` <b>Новий рівень: ${a.up}!</b>` : '';
  let b = r.b, x = r.xp;   // не зараховано — показуємо, скільки вийшло за бій
  if (a.ok) {
    b = a.coins; x = a.xp;
    if (!a.first) $('.bdg b', box).textContent = 'Бейдж «Жарений краб» уже твій';
    c.innerHTML = (a.first ? 'Нагороду зараховано.' : a.xp || a.coins ? `Кращий результат: ${a.score_xp} XP і ${a.score_coins} Байтсів. Різницю зараховано.`
      : a.best.xp >= 300 ? 'Максимальну нагороду ти вже маєш.' : `Цей бій — ${a.score_xp} XP і ${a.score_coins} Байтсів. Твій рекорд: ${a.best.xp} і ${a.best.coins}. Переможи краще — отримаєш різницю.`) + up;
  } else { c.textContent = NOTE[a.why]; if (had && a.why === 'later') c.textContent += ' За повторну перемогу — лише різницю з рекордом.'; }
  c.classList.toggle('bad', !a.ok && a.why !== 'test');
  box.querySelectorAll('[data-n]').forEach(e => { const n = e.dataset.n === 'b' ? b : x, t0 = performance.now(); (function f() { const k = min(1, (performance.now() - t0) / 1400); e.textContent = '+' + Math.round(n * (1 - (1 - k) ** 3)); if (k < 1 && e.isConnected) requestAnimationFrame(f); })(); });
}
/* ---------- катсцена після перемоги ----------
   Пропуск з'являється, коли цей учень уже додивився її до кінця. На одному ПК грають кілька учнів, тому позначка в кожного своя. */
const cutKey = () => { let w = 'guest'; try { const m = JSON.parse(localStorage.getItem('in4.me') || 'null'); w = m && (m.id || m.code || m.nickname) || (localStorage.getItem('in4.admin') ? 'admin' : (localStorage.getItem('in4.student') || 'guest').slice(0, 12)); } catch {} return 'in4.cut.boss1.' + w; };
const cutSeen = () => { try { return localStorage.getItem(cutKey()) === '1'; } catch { return false; } };
/* файл за екраном: телефон вертикально — кадр 9:16; still — кадр з датою, на якому з'являються кнопки. */
const cutFile = () => { const small = max(innerWidth, innerHeight) * (devicePixelRatio || 1) < 1500 || navigator.connection && navigator.connection.saveData; return [innerHeight > innerWidth * 1.15 ? 'cut2-v' : small ? 'cut2-720' : 'cut2-1080', 29.6]; };
let cutV = null; function preCut() { const [f, still] = cutFile(); if (cutV && cutV.dataset.f === f) return cutV; if (cutV) { cutV.pause(); cutV.remove(); } const v = cutV = document.createElement('video'); v.dataset.f = f; v.dataset.still = still; v.playsInline = true; v.preload = 'auto'; v.src = 'boss/' + f + '.mp4'; v.setAttribute('aria-label', 'Катсцена: пригоди чекають після канікул, 19.01.2027'); v.load(); return v; }
function cutscene() {
  audio.cutMusic(); audio.stop(); stage && stage.stop(); const v = preCut(), id = run; let over = false, stall = 0;
  panel('<div class="cv"></div><div class="ce" hidden><button type="button" class="go" data-a="again">Ще один бій</button><button type="button" data-a="home">На головну</button></div><button type="button" class="sk" hidden>Пропустити</button>', 'cut');
  const box = $('#bfPanel .cv'), ends = $('#bfPanel .ce'), sk = $('#bfPanel .sk'); box.append(v); sk.hidden = !cutSeen(); v.muted = !audio.on; v.currentTime = 0; el.focus({ preventScroll: true });
  const quit = () => { clearInterval(tick); removeEventListener('keydown', key, true); v.onended = v.onerror = null; };
  /* кінець: чорний кадр змінюється завмерлою датою, поверх неї — кнопки */
  const end = full => { if (over) return; over = true; quit(); if (full) try { localStorage.setItem(cutKey(), '1'); } catch {} sk.hidden = true; v.pause(); v.classList.add('off'); if (v.readyState) { v.onseeked = () => { v.onseeked = null; v.classList.remove('off'); }; v.currentTime = +v.dataset.still; } const fin = () => { if (id !== run || !box.isConnected) return; ends.hidden = false; $('.go', ends).focus({ preventScroll: true }); };
    /* здобув 4 рівень у цьому бою: дата постоїть на екрані, потім замок, і лише тоді кнопки. Катсцену так не пропустити */
    const sh = window.In4Shell; if (!sh || !sh.level4 || !sh.level4({ ask: true })) return fin();
    setTimeout(() => { if (id !== run || !box.isConnected) return; if (!sh.level4({ sound: audio.on, robot: 'app/#bot', onClose: fin })) fin(); }, 1800); };
  const key = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (!sk.hidden) end(); } };
  /* якщо відео не вантажиться, учень не має застрягнути */
  let was = 0; const tick = setInterval(() => { if (id !== run || !box.isConnected) { quit(); v.pause(); return; } if (v.currentTime > was + .01) { was = v.currentTime; stall = 0; } else if (!document.hidden && ++stall > 16) sk.hidden = false; }, 500);
  addEventListener('keydown', key, true); sk.onclick = () => end(); v.onended = () => end(true); v.onerror = () => end(); v.play().catch(() => { sk.hidden = false; v.controls = true; });
}
function home() { if (window.__BOSS_HOME) return exit(); location.href = './'; }
async function over() { if (!S.test) { spent(); stat({ p_fails: 1 }); } audio.music(0); F.slowT = .3; F.crab.pose = 'roar'; audio.crab('roar1', { p: 3 }); el.classList.add('dead'); await wait(1.6); panel(`<small>${S.w === 4 ? WAVES[4].n : `Хвиля ${S.w + 1} з 5 · ${WAVES[S.w].n}`}</small><h2>Гру закінчено</h2><p>Краб вистояв, але ти вже знаєш його атаки. Продовжуй із цієї хвилі з повними серцями або почни бій заново.</p><p class="nt">${net.best ? `Твій рекорд: ${net.best.xp} XP і ${net.best.coins} Байтсів. Продовження трохи знижує результат.` : 'Продовження трохи зменшує нагороду, але 100 Байтсів і 200 XP гарантовані за перемогу.'}</p><div class="bt"><button type="button" class="go" data-a="cont">${S.w === 4 ? 'Продовжити фінал' : `Продовжити з хвилі ${S.w + 1}`}</button><button type="button" data-a="again">Спочатку</button><button type="button" data-a="exit">Вийти</button></div>`, 'lose'); }
/* «Вмикай звук!» перед вступною сценою: сама зникає, дотик пропускає. Якщо звук вимкнено кнопкою на сторінці — дотик його вмикає.
   На iPhone звук гри глушить беззвучний режим, тож нагадуємо про нього */
const IOS = /iPhone|iPod/.test(navigator.userAgent);
function soundTip(id) {
  const b = $('#bfTip'), off = !audio.on; b.innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M8 24v16h11l14 12V12L19 24z"/><path class="w1" d="M41 24a11 11 0 0 1 0 16"/><path class="w2" d="M47 16a22 22 0 0 1 0 32"/></svg><b>Вмикай звук!</b><span>${off ? 'Зараз він вимкнений. Торкнись, щоб увімкнути' : IOS ? 'Вимкни беззвучний режим або одягни навушники' : 'Одягни навушники або додай гучність'}</span>`;
  b.hidden = false; b.focus({ preventScroll: true });
  return new Promise((ok, no) => {
    let left = off ? 6 : 2.8, last = performance.now(); const end = f => { clearInterval(iv); b.onclick = null; if (id === run) b.hidden = true; f(); };
    b.onclick = () => { if (off && !audio.on) { audio.toggle(); snd(); } audio.wake(); end(ok); };
    const iv = setInterval(() => { const n = performance.now(), dt = min(.2, (n - last) / 1000); last = n; if (id !== run) return end(() => no(new Error('stop'))); if (!paused && !document.hidden && (left -= dt) <= 0) end(ok); }, 50);
  });
}
/* from — хвиля, skip — без вступної сцени */
async function fight(from = 0, skip = false, keep = false, test = false) {
  const id = ++run; alive && alive.stop && alive.stop(); alive = null; hidePanel(); paused = false; el.hidden = false; document.documentElement.classList.add('fighting'); el.classList.remove('dead', 'rage', 'slow', 'gl'); $('#bfHud').classList.remove('on'); $('#bfTitle').className = ''; $('#bfSay').className = ''; $('#bfHurt').className = ''; $('#bfFlash').className = ''; $('#bfCard').hidden = true; $('#bfTip').hidden = true; audio.slow(false); const tip = skip ? null : soundTip(id); if (tip) { tip.catch(() => {}); await new Promise(z => setTimeout(z, 60)); }
  if (!keep) Object.assign(S, { right: 0, total: 0, row: 0, lost: 0, mark: 0, cont: 0, t0: performance.now(), run: uuid(), test }); if (!keep && !test) { act = 0; stat({ p_starts: 1 }); } S.hp = HEARTS; S.w = from; S.done = 0; S.row = 0; S.mark = S.lost;
  try {
    stage = stage || new Stage($('#bfCv')); stage.stop(); F = new Fight(); stage.paused = false; stage.play(F); F.stage = stage; stage.onResize(); hud(); if (!tip) el.focus({ preventScroll: true }); await check.ready(); guard(id);
    if (skip) { const c = F.crab; c.root.position.set(0, 0, -13); c.pose = 'idle'; if (from) { c.hurt(from / 5 * .97); c.flying.splice(0).forEach(f => f.o.removeFromParent()); } F.view = from; F.home(); F.crab.root.rotation.y = VIEW[from][0] * .82; F.cam.p.copy(F.cam.tp); F.cam.l.copy(F.cam.tl); $('#bfHud').classList.add('on'); await wait(.4); } else { await tip; guard(id); el.focus({ preventScroll: true }); await intro(); }
    for (let n = from; n < 5; n++) { await wave(n); spent(); } await finale(); audio.music(-1); await win();
  } catch (e) { if (e.message === 'over') return over().catch(() => {}); if (e.message !== 'stop') { console.error(e); panel('<h2>Бій не запустився</h2><p>Цей браузер не показує 3D. Онови його або спробуй інший пристрій.</p><div class="bt"><button type="button" class="go" data-a="exit">Назад</button></div>'); } }
}
/* поки гравець думає, краб клацає щелепами */
let mut = 3; function mutter(dt) { if ((mut -= dt) < 0) { mut = rnd(3.2, 6); audio.crab('idle', { v: .4, r: rnd(.72, .95), p: 0 }); } }
function pause() { if (paused || !F || !$('#bfPanel').hidden || el.hidden) return; paused = true; audio.stop(); stage.paused = true; stage.running = false; audio.hold(); panel('<h2>Пауза</h2><div class="bt"><button type="button" class="go" data-a="resume">До бою</button><button type="button" data-a="again">Спочатку</button><button type="button" data-a="exit">Вийти</button></div>'); }
function resume() { hidePanel(); paused = false; stage.paused = false; stage.running = true; stage.last = 0; stage.raf = requestAnimationFrame(stage.loop); audio.unhold(); const i = $('#bfCard input,#bfCard textarea'); i && !$('#bfCard').hidden && i.focus({ preventScroll: true }); }
function exit() { run++; audio.stop(); alive && alive.stop && alive.stop(); alive = null; stage && stage.stop(); F = null; hidePanel(); $('#bfTip').hidden = true; el.hidden = true; paused = false; audio.cutMusic(.4); document.documentElement.classList.remove('fighting'); }
const ACT = { resume, exit, home, cut: cutscene, again: () => fight(0, true), cont: () => { S.cont++; fight(S.w, true, true); } };
/* годинник картки йде разом зі сценою */
let lt = 0; (function clock(n) { requestAnimationFrame(clock); const dt = min(.25, (n - lt) / 1000 || 0); lt = n; if (alive && alive.tick && !paused && !document.hidden) alive.tick(dt); if (!el.hidden && $('#bfPanel').hidden && !document.hidden) act += dt; })(0);
addEventListener('keydown', e => { if (el.hidden) return; if (e.key === 'Escape') return paused ? resume() : pause(); if (paused || !alive || !alive.key || /INPUT|TEXTAREA/.test(e.target.tagName)) return; alive.key(e); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
if (window.visualViewport) { const f = () => { const v = visualViewport, k = max(0, innerHeight - v.height - v.offsetTop), c = $('#bfCard'), on = k > 120 && !el.hidden; el.classList.toggle('kb', on); c.style.bottom = on ? k + 8 + 'px' : ''; }; visualViewport.addEventListener('resize', f); visualViewport.addEventListener('scroll', f); }
$('#bfP').onclick = pause; const snd = () => { document.querySelectorAll('[data-snd]').forEach(b => { b.classList.toggle('off', !audio.on); b.setAttribute('aria-pressed', audio.on); }); }; document.querySelectorAll('[data-snd]').forEach(b => { b.onclick = () => { audio.toggle(); snd(); if (cutV) cutV.muted = !audio.on; }; }); snd();
/* сторінка перед боєм */
/* нижче 3 рівня — порада підготуватися. Це не заборона: у бій можна йти одразу */
function warn() {
  const n = floorXp(LEVEL) - net.me.xp, l = net.todo || []; el.hidden = false; document.documentElement.classList.add('fighting');
  panel(`<h2 class="wn">Краб поки що сильніший за тебе</h2><p>Радимо спершу взяти ${LEVEL} рівень. Тобі бракує <b>${n} XP</b>.</p>${l.length ? `<p>Ще не пройдено:</p><ul class="td">${l.map(x => `<li><a href="${x.url}">${x.name}</a></li>`).join('')}</ul>` : ''}<div class="bt"><button type="button" class="go" data-a="prep">Підготуватися</button><button type="button" data-a="dare">Усе одно в бій</button></div>`);
}
ACT.prep = () => { location.href = net.todo && net.todo.length ? net.todo[0].url : './'; }; ACT.dare = () => fight(0);
$('#start').onclick = () => { audio.wake(); needPrep() ? warn() : fight(0); }; document.querySelectorAll('[data-from]').forEach(b => { b.onclick = () => { audio.wake(); fight(+b.dataset.from, true, false, true); }; }); $('#calm').onchange = e => { CALM = e.target.checked ? 1.6 : 1; }; $('#track').onchange = e => { const f = e.target.files[0]; if (f) { audio.setTrack(URL.createObjectURL(f)); $('#trackN').textContent = f.name; } }; $('#bdg').innerHTML = BADGE(120); check.ready();
/* рядок під кнопкою: гостю — увійти, переможцю — його рекорд */
net.onChange = () => {
  const p = $('#rec'), b = net.best; let adm = false; try { adm = !!localStorage.getItem('in4.admin'); } catch {}
  p.innerHTML = !token() ? (adm ? '' : '<a href="app/?next=%2Fboss-01.html">Увійди в кабінет</a>, щоб нагорода зарахувалася.')
    : !b ? '' : b.xp >= 300 ? 'Краба переможено на максимум: 300 XP і 150 Байтсів. Можна битися ще, просто заради гри.' : `Твій рекорд: ${b.xp} XP і ${b.coins} Байтсів. Переможи краще — отримаєш різницю.`;
  p.hidden = !p.innerHTML;
};
net.onChange(); load();
/* живий бос на заставці */
(() => { const c = $('#heroCv'); let r; try { r = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true }); } catch { return; } r.toneMapping = THREE.NeutralToneMapping; const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(20, 1, 1, 400), k = new Crab(), pm = new THREE.PMREMGenerator(r); s.environment = pm.fromScene(new RoomEnvironment(), .04).texture; s.environmentIntensity = .5; const spin = new THREE.Group(); spin.add(k.root); s.add(spin, new THREE.HemisphereLight('#8aa4ff', '#20130f', .8)); const a = new THREE.DirectionalLight('#fff1e0', 3); a.position.set(-10, 20, 18); const b = new THREE.DirectionalLight('#38b6ff', 5); b.position.set(16, 12, -20); s.add(a, b); let mx = 0, my = 0, vis = true, last = 0, t = 0; addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true }); new IntersectionObserver(q => { vis = q[0].isIntersecting; }).observe(c); const still = matchMedia('(prefers-reduced-motion:reduce)').matches; let W = 0;
  let H0 = 0;
  /* обертання: 1 до 1 за пальцем, інерція після відпускання, згодом краб сам повертається обличчям */
  let yaw = 0, vy = 0, drag = null, free = 9; const ar = c.parentElement;
  ar.addEventListener('pointerdown', e => { if (e.button) return; drag = { x: e.clientX, t: performance.now() }; vy = 0; ar.setPointerCapture(e.pointerId); ar.classList.add('on'); });
  ar.addEventListener('pointermove', e => { if (!drag) return; const n = performance.now(), da = (e.clientX - drag.x) / min(ar.clientWidth, 700) * Math.PI * 1.25; yaw += da; vy = vy * .6 + da / max(.008, (n - drag.t) / 1000) * .4; drag.x = e.clientX; drag.t = n; free = 0; });
  const drop = () => { if (!drag) return; if (performance.now() - drag.t > 90) vy = 0; drag = null; ar.classList.remove('on'); }; ar.addEventListener('pointerup', drop); ar.addEventListener('pointercancel', drop);
  ar.addEventListener('keydown', e => { const q = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (q) { e.preventDefault(); vy = q * 2.2; free = 0; } });
  const turn = dt => { if (drag) return; yaw += vy * dt; vy *= Math.exp(-dt * 2.4); if ((free += dt) > 5) { const near = Math.round(yaw / (Math.PI * 2)) * Math.PI * 2; yaw += (near - yaw) * (1 - Math.exp(-dt * 1.6)); } };
  /* автокадрування: камера щокадру міряє краба в його позі й повороті, тож підняті клешні та лапи не обрізаються.
     ext — крайні точки кожної деталі; від'їзд швидкий, наближення плавне */
  const ext = [], tg = Math.tan(10 * Math.PI / 180), P = new THREE.Vector3(); let d = 0, cy = 7.6;
  k.root.traverse(m => { if (!m.isMesh) return; const q = m.geometry.attributes.position, b = [0, 0, 0, 0, 0, 0], g = (i, a) => a === 0 ? q.getX(i) : a === 1 ? q.getY(i) : q.getZ(i); for (let i = 1; i < q.count; i++) for (let a = 0; a < 3; a++) { if (g(i, a) < g(b[a], a)) b[a] = i; if (g(i, a) > g(b[a + 3], a)) b[a + 3] = i; } for (const i of new Set(b)) ext.push([m, new THREE.Vector3().fromBufferAttribute(q, i)]); });
  const pts = new Float32Array(ext.length * 3);
  const frame = dt => { spin.updateMatrixWorld(true); let n = 0; for (const [m, v] of ext) { if (!m.visible) continue; P.copy(v).applyMatrix4(m.matrixWorld); pts[n++] = P.x; pts[n++] = P.y; pts[n++] = P.z; }
    let D = d || 60, C = cy; for (let q = 0; q < 4; q++) { let X = 0, T = -9, B = 9; for (let i = 0; i < n; i += 3) { const z = max(5, D - pts[i + 2]); X = max(X, Math.abs(pts[i]) / z); T = max(T, (pts[i + 1] - C) / z); B = min(B, (pts[i + 1] - C) / z); } C += (T + B) / 2 * D; D *= max(X / cam.aspect, (T - B) / 2) / (tg * .9); }
    const e = !d ? 1 : 1 - Math.exp(-dt * (D > d ? 20 : 1.8)); d = d ? d + (D - d) * e : D; cy += (C - cy) * (e < 1 ? 1 - Math.exp(-dt * 16) : 1); };
  const f = n => { requestAnimationFrame(f); if (!el.hidden || !vis || document.hidden || n - last < 24) return; const dt = min(.05, (n - last) / 1000); last = n; const w = c.clientWidth, h = c.clientHeight; if (!w) return; if (w !== W || h !== H0) { W = w; H0 = h; r.setPixelRatio(min(devicePixelRatio || 1, 2)); r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); } if (!still || !t) { t += dt; k.pose = (t % 9) > 6.6 ? 'roar' : 'idle'; k.update(dt, t, dt); } turn(dt); spin.rotation.y = yaw; frame(dt); const px = drag || free < 5 ? 0 : mx; cam.position.set(px * 15, cy + 2 - my * 6, d); cam.lookAt(0, cy, 0); r.render(s, cam); }; window.__hero = { set: v => { yaw = v; free = 0; vy = 0; }, get: () => yaw, k, cam, THREE }; requestAnimationFrame(f); })();
/* для тестової сторінки */
const demo = f => () => { run++; el.hidden = false; document.documentElement.classList.add('fighting'); f(); };
window.__boss = { win: demo(() => { paid = null; Object.assign(S, { test: true, hp: 4, right: 18, total: 20, cont: 0, t0: performance.now() - 312000 }); win(); }), cutscene: demo(cutscene), forget: () => localStorage.removeItem(cutKey()), audio, check, CODE, GAP, FINAL, get F() { return F; }, get stage() { return stage; }, S, fight, get alive() { return alive; }, D, THREE, TIME };
