/* in4 — звук кіберскрині. Чотири файли прив'язані до подій анімації (chest/*.mp3):
   fly — приліт (удар рівно на 1,21 с), land — удар, open — натискання, засуви й розгін, burst — спалах і фанфари.
   In4Box.load() — завантажити наперед, play(назва, зсув), stop(), on, toggle(). Звук увімкнено від початку; вибір учня — in4.boxsnd. */
(() => {
  const DIR = document.currentScript.src.replace(/[^/]*$/, 'chest/'), NAMES = ['fly', 'land', 'open', 'burst'], KEY = 'in4.boxsnd';
  let ac = null, out = null, buf = {}, wait = null, live = [];
  let on = true; try { on = localStorage.getItem(KEY) !== '0'; } catch {}   // звук увімкнено, поки учень сам не вимкне
  const ctx = () => {
    if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac = new A(); out = ac.createDynamicsCompressor(); out.threshold.value = -3; out.knee.value = 2; out.ratio.value = 16; out.attack.value = .002; out.release.value = .12; out.connect(ac.destination); }
    if (ac.state !== 'running') ac.resume().catch(() => {}); return ac;
  };
  function load() {
    if (!on || !ctx()) return Promise.resolve();
    return wait || (wait = Promise.all(NAMES.map(n => fetch(DIR + n + '.mp3?v=1').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => new Promise((ok, no) => ac.decodeAudioData(b, ok, no))).then(b => { buf[n] = b; }))).catch(() => { wait = null; }));
  }
  function play(n, at = 0, dur) {
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;   // до першого дотику браузер мовчить, інакше все зазвучало б разом
    if (!on || !buf[n] || !ctx() || at >= buf[n].duration) return;
    const s = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime; s.buffer = buf[n]; s.connect(g).connect(out); g.gain.value = .9; s.start(t, Math.max(0, at));
    if (dur) { g.gain.setValueAtTime(.9, t + dur * .6); g.gain.linearRampToValueAtTime(0, t + dur); s.stop(t + dur); }
    const x = { s, g }; live.push(x); s.onended = () => { live = live.filter(y => y !== x); };
  }
  function stop() { live.forEach(({ s, g }) => { const t = ac.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + .25); try { s.stop(t + .27); } catch {} }); live = []; }
  window.In4Box = { load, play, stop, get on() { return on; }, toggle() { on = !on; try { localStorage.setItem(KEY, on ? '1' : '0'); } catch {} if (!on) stop(); else load().then(() => play('open', 0, .5)); return on; } };
})();
