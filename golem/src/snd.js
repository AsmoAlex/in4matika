/* Звуки раннера: синтез без файлів. Голема майже не видно, тож його чути: кроки, гарчання, заряд променя. */
import { audio } from '../../boss/src/audio.js';
let A = null, out, nb;
function init() { if (!A) { try { A = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; } out = A.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 14; const vol = A.createGain(); vol.gain.value = .68; out.connect(vol).connect(A.destination); nb = A.createBuffer(1, A.sampleRate * 2, A.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } A.resume(); }
const ok = () => A && audio.on && A.state === 'running';
function o(type, f0, f1, t, d, v, dst = out) { const s = A.createOscillator(), g = A.createGain(); s.type = type; s.frequency.setValueAtTime(f0, t); s.frequency.exponentialRampToValueAtTime(Math.max(18, f1), t + d); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0006, t + d); s.connect(g).connect(dst); s.start(t); s.stop(t + d + .03); }
function n(t, d, v, f, f1 = f, type = 'lowpass', dst = out, q = 1) { const s = A.createBufferSource(), g = A.createGain(), b = A.createBiquadFilter(); s.buffer = nb; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + d); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0006, t + d); s.connect(b).connect(g).connect(dst); s.start(t, Math.random()); s.stop(t + d + .03); }
const pan = p => { if (!A.createStereoPanner) return out; const q = A.createStereoPanner(); q.pan.value = p; q.connect(out); return q; };
let side = 1, ch = null;
export const snd = {
  init, hold(v) { if (A) v ? A.suspend() : A.resume(); },
  /* near: 0 — далеко, 1 — дихає в спину */
  step(near) { if (!ok()) return; const t = A.currentTime, v = .22 + near * .6; side = -side; const d = pan(side * .35); [0, .085].forEach((k, i) => { o('sine', 92 - i * 12, 30, t + k, .28, v, d); n(t + k, .2, v * .5, 420 + near * 500, 90, 'lowpass', d); }); if (Math.random() < .5) n(t + .2, .16, .05 + near * .1, 2600, 900, 'bandpass', d, 3); },
  growl(near = .4) { if (!ok()) return; const t = A.currentTime, d = pan(Math.random() - .5), v = .07 + near * .16, L = .9 + Math.random() * .5; [46, 47.5, 69].forEach((f, i) => o('sawtooth', f * 1.25, f * .8, t + i * .02, L, v, d)); n(t, L, v * 1.5, 300, 150, 'bandpass', d, 2.5); for (let i = 0; i < 9; i++) n(t + i * L / 9, .05, v * .8, 700, 300, 'bandpass', d, 2); },
  orb(k) { if (!ok()) return; const t = A.currentTime, f = 700 * Math.pow(1.0595, [0, 2, 4, 7, 9, 12, 14, 16][Math.min(k, 7)]); o('triangle', f, f * 1.5, t, .11, .13); n(t, .05, .05, 6000, 8000, 'highpass'); },
  coin() { if (!ok()) return; const t = A.currentTime; o('square', 988, 988, t, .07, .06); o('square', 1319, 1319, t + .06, .2, .06); },
  jump() { if (!ok()) return; const t = A.currentTime; o('triangle', 240, 620, t, .2, .16); n(t, .18, .06, 900, 2600, 'bandpass'); }, land() { if (!ok()) return; const t = A.currentTime; o('sine', 130, 50, t, .1, .25); },
  slide() { if (!ok()) return; const t = A.currentTime; n(t, .55, .2, 3200, 700, 'bandpass', out, 1.5); }, lane() { if (!ok()) return; n(A.currentTime, .1, .07, 1400, 2600, 'bandpass'); },
  crash() { if (!ok()) return; const t = A.currentTime; n(t, .35, .45, 2200, 200); o('square', 180, 50, t, .18, .16); [1900, 2700, 1400].forEach((f, i) => o('triangle', f, f * .8, t + .03 + i * .05, .14, .06)); },
  /* заряд: тон і тремтіння ростуть, поки промінь звужується */
  charge(d) { this.stop(); if (!ok()) return; const t = A.currentTime, g = A.createGain(), l = A.createOscillator(), lg = A.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.2, t + d); g.gain.setValueAtTime(0, t + d + .01); g.connect(out); const am = A.createGain(); am.gain.value = .6; am.connect(g); l.frequency.setValueAtTime(4, t); l.frequency.exponentialRampToValueAtTime(34, t + d); lg.gain.value = .4; l.connect(lg).connect(am.gain); const S = [['sawtooth', 70, 540], ['sine', 210, 1900], ['square', 52, 270]].map(([ty, a, b], i) => { const s = A.createOscillator(), q = A.createGain(); s.type = ty; s.frequency.setValueAtTime(a, t); s.frequency.exponentialRampToValueAtTime(b, t + d); q.gain.value = [.5, .6, .25][i]; s.connect(q).connect(am); return s; }); [...S, l].forEach(s => { s.start(t); s.stop(t + d + .05); }); ch = g; },
  stop() { if (ch && A) { ch.gain.cancelScheduledValues(A.currentTime); ch.gain.setValueAtTime(0, A.currentTime); ch = null; } },
  fire() { if (!ok()) return; const t = A.currentTime; o('sawtooth', 2100, 90, t, .5, .3); o('sine', 120, 30, t, .7, .8); n(t, .6, .6, 5000, 250); o('square', 900, 60, t, .35, .14); },
  drop() { if (!ok()) return; const t = A.currentTime; n(t, .3, .25, 1500, 300); o('sine', 380, 90, t, .22, .3); }
};
