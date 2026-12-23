/* in4 студія — спільне для кабінету, фото й рейтингу */
import { THREE, sin, cos, PI, max, min, dispose, seed } from './kit.js';
export const D = 66, EL = .19, TURN = -.5, C = x => x && x.isColor ? x : new THREE.Color(x);

/* студійне оточення для відблисків: софтбокси навколо */
export function environment(r, e) {
  const s = new THREE.Scene(), p = (w, h, c, k, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: C(c).clone().multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }, t = e.tint || '#ffffff';
  s.background = C(e.base).clone(); p(9, 5, t, 7, -4, 9, 5); p(3, 11, e.side || t, e.side ? 6 : 5, 10, 2, 1); p(2.4, 10, e.side2 || t, 5, -10, 2, 0); p(12, 1.6, t, 4.5, 0, 6, -9); p(5, 1.4, t, 3.5, 2, 3, 11);
  if (e.dots) for (let i = 0; i < 26; i++) { const q = seed(i), a = q() * 6.3, y = q() * 2 - .6; p(.9, .9, new THREE.Color().setHSL([.92, .55, .78, .14][i % 4], 1, .6), 11, cos(a) * 9, y * 7, sin(a) * 9); }
  const g = new THREE.PMREMGenerator(r), rt = g.fromScene(s, .025); g.dispose(); dispose(s); return rt;
}

/* оберт пальцем: рух пропорційний свайпу, після відпускання — інерція */
export function swiper(cv, el, turn, still) {
  let drag = null, tgt = turn, cur = turn, vel = 0;
  // свайп на всю ширину сцени ≈ пів оберту з лишком; швидкість беремо з останніх 90 мс руху
  const K = () => PI * 1.25 / max(220, min(560, el.clientWidth));
  cv.addEventListener('pointerdown', e => { if (drag) return; vel = 0; tgt = cur; drag = { id: e.pointerId, x: e.clientX, h: [[e.timeStamp, e.clientX]] }; cv.style.cursor = 'grabbing'; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; tgt += (e.clientX - drag.x) * K(); drag.x = e.clientX; drag.h.push([e.timeStamp, e.clientX]); while (drag.h.length > 2 && e.timeStamp - drag.h[0][0] > 90) drag.h.shift(); });
  const up = e => { if (!drag || e.pointerId !== drag.id) return; const h = drag.h, a = h[0], b = h[h.length - 1], d = b[0] - a[0]; drag = null; cv.style.cursor = 'grab'; if (!still && d > 0 && e.timeStamp - b[0] < 70) vel = max(-.013, min(.013, (b[1] - a[1]) / d * K())); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  return {
    get busy() { return !!drag || !!vel || Math.abs(tgt - cur) > .002; }, spin() { vel = 0; tgt += PI * 2; },
    step(dt) { if (!drag && vel) { tgt += vel * dt; vel *= Math.exp(-dt / 430); if (Math.abs(vel) < .00004) vel = 0; } return cur += (tgt - cur) * (1 - Math.exp(-dt / (drag ? 28 : 45))); }
  };
}
