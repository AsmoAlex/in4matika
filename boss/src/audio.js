/* Звук бою. Синтезовані ефекти нижче — запасні, поки не завантажились семпли. Власний трек: setTrack(url). */
let A = null, duckG, out, mus, sfxG, lp, on = true, lvl = -1, own = null, ownSrc = null, nb = null;
try { on = localStorage.getItem('in4.bosssnd') !== '0'; } catch {}
function init() { if (A) { A.resume(); return; } try { A = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; } out = A.createDynamicsCompressor(); out.threshold.value = -16; out.ratio.value = 5; const m = A.createGain(); m.gain.value = on ? .9 : 0; const L = A.createDynamicsCompressor(); L.threshold.value = -3; L.ratio.value = 20; L.knee.value = 0; L.attack.value = .002; L.release.value = .12; out.connect(L); L.connect(m).connect(A.destination); out.master = m; lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 18000; mus = A.createGain(); mus.gain.value = .8; duckG = A.createGain(); mus.connect(lp).connect(duckG).connect(L); /* музика повз компресор ефектів, інакше фінал не гучніший за хвилі */ sfxG = A.createGain(); sfxG.gain.value = .75; sfxG.connect(out); nb = A.createBuffer(1, A.sampleRate * 2, A.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; load(); ['tension', 'entry', 'w1'].forEach(track); }
function osc(dst, type, f0, f1, t, d, v, det = 0) { const o = A.createOscillator(), g = A.createGain(); o.type = type; o.detune.value = det; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(18, f1), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(dst); o.start(t); o.stop(t + d + .03); }
function nz(dst, t, d, v, fr, type = 'lowpass', f1) { const s = A.createBufferSource(), g = A.createGain(), q = A.createBiquadFilter(); s.buffer = nb; q.type = type; q.frequency.setValueAtTime(fr, t); if (f1) q.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(q).connect(g).connect(dst); s.start(t, Math.random()); s.stop(t + d + .02); }
/* ---------- семпли: boss/snd/fx.pak (зведення — boss/sound/synth.py) ---------- */
const N = { hurt: 5, pain: 4, agony: 3, roar: 0, laugh: 2, idle: 3, shot: 5, hit: 5, break: 3, boom: 2, me: 3, step: 3 }, ONE = ['roar1', 'roar2', 'daze', 'death', 'shotfinal', 'rise', 'landing', 'explode', 'chest_open', 'chest_burst', ...['eyes', 'claw', 'pods', 'mouth', 'all'].flatMap(k => ['charge_' + k, 'atk_' + k])];
const FILES = [...Object.entries(N).flatMap(([k, n]) => Array.from({ length: n }, (_, i) => k + (i + 1))), ...ONE], BUF = {}, LAST = {}; let rdy = null, isRdy = false, loading = 0, vox = null, aim = null;
/* звуки лежать у контейнерах .pak, а не відкритими mp3: ліцензія Envato (п. 12) не дозволяє роздавати самі файли. Збирає boss/sound/pack.py */
const SV = '?v=1', unmix = b => { const a = new Uint8Array(b); let k = 0x5c; for (let i = 0; i < a.length; i++) { k = (k * 73 + 41 + (i & 255)) & 255; a[i] ^= k; } return a; };
const get = async u => { const r = await fetch(u); if (!r.ok) throw Error(r.status + ' ' + u); return r.arrayBuffer(); }, dec = d => new Promise((y, j) => A.decodeAudioData(d, y, j));
function load() { if (loading) return; loading = 1; const base = window.__BOSS_SND_URL || 'boss/snd/';
  const bank = get(base + 'fx.pak' + SV).then(b => { const a = unmix(b), n = new DataView(a.buffer).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(a.subarray(4, 4 + n))); return k => a.buffer.slice(4 + n + h[k][0], 4 + n + h[k][0] + h[k][1]); });
  rdy = Promise.all(FILES.map(async n => { try { BUF[n] = await dec(n.startsWith('chest_') ? await get('app/assets/chest/' + n.slice(6) + '.mp3') : (await bank)(n)); } catch (e) { console.warn('звук', n, e); } })).then(() => { isRdy = true; }); }
const variant = k => { if (!N[k]) return k; let i; do i = 1 + Math.floor(Math.random() * N[k]); while (N[k] > 1 && i === LAST[k]); LAST[k] = i; return k + i; };
/* v — гучність, r — швидкість, j — розкид висоти, at — затримка, pan — сторона; повертає вузли або null, якщо файл ще не готовий */
function play(k, { v = 1, r = 1, j = .04, at = 0, pan = 0, dst = sfxG } = {}) { const b = A && BUF[variant(k)]; if (!b) return null; const s = A.createBufferSource(), g = A.createGain(); s.buffer = b; s.playbackRate.value = r * (1 + (Math.random() * 2 - 1) * j); g.gain.value = v; let e = s.connect(g); if (pan && A.createStereoPanner) { const p = A.createStereoPanner(); p.pan.value = pan; e = g.connect(p); } e.connect(dst); s.start(A.currentTime + at); return { s, g, end: A.currentTime + at + b.duration / s.playbackRate.value }; }
const hush = (o, t = .06) => { if (o) { o.g.gain.cancelScheduledValues(A.currentTime); o.g.gain.setTargetAtTime(0, A.currentTime, t / 3); try { o.s.stop(A.currentTime + t * 2); } catch {} } };
/* музика присідає під важкі звуки */
function duck(k = .4, d = .5) { if (!A) return; const g = duckG.gain, t = A.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(k, t, .015); g.setTargetAtTime(1, t + d * .45, d * .4); }
/* ---------- музика з файлів: boss/snd/m_*.pak (нарізка — boss/sound/music.py) ----------
   Рівень: 0 напруга, 1–4 хвилі (Cyber Void, 120 BPM, перехід у такт), 5 фінал, 6 відкрите ядро. У файлі 0,5 с запасу з обох боків лупа. */
const PADS = .5, TR = { tension: { l: 16 }, entry: { l: 64 / 3 }, w1: { l: 32, bar: 2 }, w2: { l: 32, bar: 2 }, w3: { l: 32, bar: 2 }, w4: { l: 32, bar: 2 }, final: { l: 38.4 }, core: { l: 30.72 } }, LV = ['tension', 'w1', 'w2', 'w3', 'w4', 'final', 'core'];
const MB = {}, MP = {}; let cur = null, want = null, held = null;
function track(n) { return MP[n] || (MP[n] = (async () => { MB[n] = await dec(unmix(await get((window.__BOSS_SND_URL || 'boss/snd/') + 'm_' + n + '.pak' + SV)).buffer); })().catch(e => { console.warn('музика', n, e); MP[n] = null; })); }
const posOf = c => (c.off + (A.currentTime - c.t0)) % TR[c.n].l;
function fadeOut(c, at, t) { const g = c.g.gain; g.cancelScheduledValues(at); g.setValueAtTime(1, at); g.linearRampToValueAtTime(0, at + t); c.s.stop(at + t + .05); }
function begin(n, off, at, fin) { const s = A.createBufferSource(), g = A.createGain(); s.buffer = MB[n]; s.loop = true; s.loopStart = PADS; s.loopEnd = PADS + TR[n].l; g.gain.setValueAtTime(fin ? 0 : 1, at); if (fin) g.gain.linearRampToValueAtTime(1, at + fin); s.connect(g).connect(mus); s.start(at, PADS + off % TR[n].l); cur = { n, s, g, t0: at, off }; }
/* cut — різкий вхід; off — звідки почати; xf — тривалість переходу */
function go(n, { off = 0, cut = false, xf = .5, delay = 0 } = {}) {
  want = n; if (cur && cur.n === n && (!cut || n === 'core')) return; if (!MB[n]) { track(n).then(() => { if (want === n && MB[n]) go(n, { off, cut, xf }); }); return; }
  const now = A.currentTime + .03, old = cur;
  if (old && TR[old.n].bar && TR[n].bar && !cut) { const ps = posOf(old), w = Math.max(0, Math.ceil(ps / 2 - .02) * 2 - ps), at = Math.max(now, old.t0 > now ? old.t0 : A.currentTime + w); fadeOut(old, at, .25); begin(n, (ps + at - A.currentTime) % 32, at, .02); }
  else { if (old) fadeOut(old, now, cut ? .04 : xf); begin(n, off, now + delay, cut ? 0 : delay ? 0 : .05); }
}
function quiet(t = .4) { want = null; if (cur) { fadeOut(cur, A.currentTime + .01, t); cur = null; } }
export const audio = {
  /* поява: напруга стартує так, щоб дійти до дропу; drop() ставить його рівно в приземлення */
  intro() { init(); lvl = 0; held = null; if (A && !own) { track('entry'); track('w1'); go('tension', { off: 32 / 3, cut: true }); } }, drop() { if (A && !own && lvl === 0) go('entry', { cut: true }); },
  hold() { if (own) return this.music(-1); if (cur) { held = { n: cur.n, off: posOf(cur) }; quiet(.12); } }, unhold() { if (own) return this.music(lvl < 0 ? 0 : lvl); if (held) go(held.n, { off: held.off, cut: true }); held = null; },
  cutMusic(t = .15) { lvl = -1; held = null; if (own) own.pause(); else if (A) quiet(t); },
  get playing() { return cur && { n: cur.n, pos: posOf(cur) }; },
  get ready() { return isRdy; }, whenReady() { return rdy || Promise.resolve(); },
  /* голос у краба один: новий вигук обриває попередній, тихий не перебиває гучний */
  crab(k, o = {}) { if (!A || !on) return; const p = o.p ?? 1; if (vox && vox.end > A.currentTime && vox.p > p) return; const x = play(k, o); if (!x) { if (/roar|death/.test(k)) this.sfx('roar'); return; } hush(vox); vox = Object.assign(x, { p }); if (p > 2) duck(.35, 1.1); },
  /* наш постріл: w — хвиля (0…4), чим далі, тим важче */
  shot(w = 0, big = false) { if (!A || !on) return; if (big) { play('shotfinal', { v: 1.1, j: 0 }) || this.sfx('shot'); duck(.25, 1.4); } else play('shot', { v: .8, r: 1.08 - w * .045 }) || this.sfx('shot'); },
  /* влучання: броня + голос залежно від пошкоджень d (0…1); серія підіймає тон */
  impact(d = 0, power = 1, row = 0) { if (!A || !on) return; if (!play('hit', { v: .8 + power * .2, r: (1.06 - d * .16) * (1 + Math.min(row, 6) * .012) })) return this.sfx('hit'); if (power > 1.3) play('boom', { v: .8, at: .02 }); duck(.42, .5); this.crab(d < .34 ? 'hurt' : d < .72 ? 'pain' : 'agony', { v: .75 + d * .25, r: 1.05 - d * .12, at: .055, p: 2 }); },
  /* швидке комбо: кожне натискання — малий удар і короткий зойк */
  jab(i = 0) { if (!A || !on) return; play('hit', { v: .42, r: 1.25 + i * .07 }); this.crab('hurt', { v: .5, r: 1.2 + i * .08, at: .03, p: 1 }); },
  charge(k) { if (!A || !on) return; hush(aim); aim = play('charge_' + k, { v: .7, j: .02 }); if (!aim) this.sfx('charge'); },
  attack(k) { if (!A || !on) return; hush(aim); aim = null; const n = k === 'clawL' || k === 'clawR' ? 'claw' : k; if (!play('atk_' + n, { v: .95, pan: k === 'clawL' ? -.45 : k === 'clawR' ? .45 : 0, j: .03 })) return this.sfx('laser'); duck(.35, .8); },
  calm() { hush(aim); aim = null; }, stop() { if (A) { hush(vox); hush(aim); vox = aim = null; } },
  me(n = 1) { if (!A || !on) return; if (!play('me', { v: .9 })) return this.sfx('hurt'); duck(.2, 1.1); this.crab('laugh', { v: .75, r: 1 - n * .03, at: .6, p: 1.5 }); },
  /* нагорода: ті самі звуки, що в кіберскрині й магазині (спалах і фанфари) */
  reward() { if (!A || !on) return; const o = play('chest_open', { v: 1.1, j: 0 }); if (o) { const t = A.currentTime; o.g.gain.setValueAtTime(1.1, t + .27); o.g.gain.linearRampToValueAtTime(0, t + .45); } play('chest_burst', { v: 1.3, j: 0 }) || this.sfx('win'); },
  fx(k, o = {}) { if (!A || !on) return; if (!play(k, o)) this.sfx(o.alt || 'boom'); if (o.duck) duck(o.duck, 1.2); },
  get on() { return on; }, wake: init, toggle() { on = !on; init(); if (A) out.master.gain.setTargetAtTime(on ? .9 : 0, A.currentTime, .03); try { localStorage.setItem('in4.bosssnd', on ? '1' : '0'); } catch {} return on; },
  music(n) { lvl = n; if (!A) return; held = null; if (own) { if (n < 0) own.pause(); else if (own.paused) { own.currentTime = 0; own.play().catch(() => {}); } if (n >= 0) own.volume = n === 0 ? .35 : .7; return; } if (n < 0) return quiet(.5);
    if (LV[n + 1]) track(LV[n + 1]); if (n === 5) { track('core'); go('final', { cut: true, delay: .55 }); } else go(LV[n], { cut: n === 6, xf: n === 0 ? .9 : .5 }); },
  setTrack(u) { init(); if (own) own.pause(); own = null; if (u && A) { const was = lvl; quiet(.05); own = new Audio(u); own.loop = true; ownSrc = A.createMediaElementSource(own); ownSrc.connect(mus); if (was >= 0) own.play().catch(() => {}); } },
  slow(s) { if (A) { lp.frequency.cancelScheduledValues(A.currentTime); lp.frequency.setTargetAtTime(s ? 900 : 18000, A.currentTime, s ? .12 : .05); mus.gain.setTargetAtTime(s ? .95 : .8, A.currentTime, .1); } },
  sfx(n, k = 1) { if (!A || !on) return; const t = A.currentTime + .005, S = sfxG; ({
    tick: () => osc(S, 'square', 1100, 900, t, .04, .1), beat: () => { osc(S, 'sine', 70, 42, t, .16, .8); osc(S, 'sine', 62, 38, t + .17, .16, .55); }, type: () => nz(S, t, .02, .1, 4000, 'highpass'),
    ok: () => [587, 880, 1175].forEach((q, i) => osc(S, 'square', q, q, t + i * .05, .14, .13)), bad: () => { osc(S, 'sawtooth', 190, 70, t, .35, .26); }, shot: () => { osc(S, 'sawtooth', 900, 120, t, .28, .24); nz(S, t, .25, .3, 5000, 'lowpass', 500); },
    hit: () => { nz(S, t, .5, .8, 1600, 'lowpass', 90); osc(S, 'sine', 140, 34, t, .5, .9); osc(S, 'square', 320, 60, t, .16, .2); }, boom: () => { nz(S, t, 1.6 * k, 1, 900, 'lowpass', 50); osc(S, 'sine', 95, 24, t, 1.3, 1); }, charge: () => { osc(S, 'sawtooth', 70, 260, t, 1.1, .2); osc(S, 'sine', 200, 1100, t, 1.1, .1); },
    laser: () => { osc(S, 'sawtooth', 1700, 160, t, .7, .28); osc(S, 'square', 820, 90, t, .7, .18, 12); nz(S, t, .7, .35, 3000, 'bandpass', 700); }, hurt: () => { nz(S, t, .5, .9, 700, 'lowpass', 80); osc(S, 'sawtooth', 220, 48, t, .5, .4); }, roar: () => { [58, 61, 87, 92].forEach((q, i) => osc(S, 'sawtooth', q * 2.2, q * .7, t + i * .03, 1.7, .22, i * 9)); nz(S, t, 1.7, .55, 700, 'bandpass', 220); },
    step: () => { osc(S, 'sine', 80, 28, t, .3, .9); nz(S, t, .22, .35, 500); }, thunder: () => nz(S, t + rndT(), 2.2, .3, 260, 'lowpass', 60), win: () => [523, 659, 784, 1047, 1319, 1568].forEach((q, i) => { osc(S, 'square', q, q, t + i * .13, .5, .12); osc(S, 'triangle', q / 2, q / 2, t + i * .13, .6, .16); }), coin: () => { osc(S, 'square', 988, 988, t, .07, .09); osc(S, 'square', 1319, 1319, t + .07, .22, .09); }
  })[n]?.(); }
};
const rndT = () => .2 + Math.random() * .6;
