/* in4 — 4 рівень: замок відкривається з клацанням, далі картка «Розблоковано весь контент!».
   In4Level4.show({ onSeen, onClose, robot, sound }) — robot: показати кнопку «До мого робота» (адреса кабінету).
   Коли показувати, вирішує site/shell.js; боссфайт викликає вікно сам, після панелі нагороди.
   3D-замок — studio/src/lock.js; у Light-версії або без WebGL працює плаский замок із тими самими подіями. */
(() => {
  const ROOT = document.currentScript.src.replace(/site\/level4\.js.*$/, '');
  const get = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const CSS = `
.l4{position:fixed;inset:0;z-index:240;background:#0a1030;color:#fff;font:600 17px/1.45 "Manrope",system-ui,sans-serif;overflow:hidden;animation:l4in .35s;user-select:none;-webkit-user-select:none}
.l4 *{box-sizing:border-box;margin:0}@keyframes l4in{from{opacity:0}}
.l4:focus{outline:0}.l4-s{position:absolute;inset:0}
.l4-t{position:absolute;left:16px;right:16px;top:max(8vh,34px);text-align:center;font:900 clamp(34px,9vw,84px)/1 "Unbounded","Arial Black",sans-serif;letter-spacing:-.03em;text-transform:uppercase;text-shadow:0 4px 30px #0a1030;transition:opacity .3s,transform .4s;pointer-events:none}
.l4.ok .l4-t{opacity:0;transform:translateY(-24px)}
.l4-f{position:absolute;inset:0;background:radial-gradient(circle,#fff,#d3f75b 65%);opacity:0;pointer-events:none}.l4.fl .l4-f{animation:l4fl .7s ease-out}@keyframes l4fl{0%{opacity:.85}to{opacity:0}}
.l4-w{position:absolute;inset:0;overflow:auto;display:grid;place-items:center;padding:max(18px,env(safe-area-inset-top)) 14px max(18px,env(safe-area-inset-bottom));visibility:hidden}
.l4.ok .l4-w{visibility:visible}
.l4-c{width:min(600px,100%);background:#fff;color:#16161b;border-radius:34px;border:4px solid #16161b;box-shadow:0 12px 0 #d3f75b,0 30px 90px rgba(0,0,0,.5);overflow:hidden;opacity:0;transform:translateY(60px) scale(.86)}
.l4.ok .l4-c{opacity:1;transform:none;transition:opacity .25s,transform .65s cubic-bezier(.2,1.35,.35,1)}
.l4-h{background:#3a5ff0;color:#fff;padding:22px 22px 24px;display:flex;align-items:center;gap:18px}
.l4-n{flex:none;width:96px;height:96px;border-radius:28px;background:#d3f75b;color:#16161b;display:grid;place-content:center;justify-items:center;font:900 54px/1 "Unbounded","Arial Black",sans-serif;box-shadow:0 6px 0 #16161b;transform:rotate(-5deg)}
.l4-n small{font:800 13px/1 "Manrope",sans-serif;margin-top:4px}
.l4-h h2{font:900 clamp(20px,5.3vw,31px)/1.08 "Unbounded","Arial Black",sans-serif;letter-spacing:-.02em;text-transform:none}
.l4-b{padding:20px 22px 22px}.l4-b>p{font-size:17px}.l4-b>p b{font-weight:800}
.l4 ul{list-style:none;padding:0;margin:16px 0 14px;display:grid;gap:10px}
.l4 li{display:flex;align-items:center;gap:14px;background:#eef1ff;border-radius:18px;padding:11px 14px;font-weight:800;line-height:1.3}
.l4 li small{display:block;font-weight:600;font-size:14px;color:#4c5375}
.l4 li>i{flex:none;width:62px;display:flex;flex-wrap:wrap;gap:3px;justify-content:center}.l4 li>i u{width:12px;height:12px;border-radius:50%;border:1.5px solid rgba(22,22,27,.35)}
.l4 li svg{flex:none;width:62px;height:40px}
.l4.ok li{animation:l4li .45s backwards cubic-bezier(.2,1.2,.4,1)}.l4.ok li:nth-child(1){animation-delay:.35s}.l4.ok li:nth-child(2){animation-delay:.47s}.l4.ok li:nth-child(3){animation-delay:.59s}@keyframes l4li{from{opacity:0;transform:translateX(-26px)}}
.l4 .nt{font-size:14px;font-weight:600;color:#4c5375}
.l4 .bt{display:flex;flex-wrap:wrap;gap:10px;margin-top:16px}
.l4 .bt button{flex:1 1 200px;min-height:54px;border:0;border-radius:999px;padding:0 22px;font:900 15px "Unbounded","Arial Black",sans-serif;cursor:pointer;background:#eef1ff;color:#16161b}
.l4 .bt .go{background:#d3f75b;box-shadow:0 5px 0 #16161b}.l4 .bt button:active{transform:translateY(3px)}.l4 :focus-visible{outline:3px solid #16161b;outline-offset:3px}
@media(max-height:700px),(max-width:380px){.l4-h{padding:14px 18px}.l4-n{width:74px;height:74px;font-size:40px;border-radius:22px}.l4-b{padding:14px 18px 18px}.l4 ul{gap:7px;margin:12px 0}.l4 li{padding:8px 12px}.l4 li svg{height:32px}}
/* плаский замок */
.l4-2{position:absolute;left:50%;top:50%;width:min(60vw,40vh);transform:translate(-50%,-46%);transition:transform .45s,opacity .45s}.l4-2 svg{width:100%;overflow:visible;display:block;animation:l4pop .6s cubic-bezier(.2,1.4,.4,1)}@keyframes l4pop{from{transform:scale(0)}}
.l4-2 .sh{transition:transform .22s cubic-bezier(.2,1.8,.4,1)}.l4-2.op .sh{transform:translateY(-34px)}.l4-2 .pp{fill:#39415f}.l4-2 .pp.on{fill:#d3f75b}.l4-2.go{opacity:0;transform:translate(-50%,-70%) scale(.2)}
@media (prefers-reduced-motion:reduce){.l4,.l4 *{animation:none!important;transition:none!important}}`;
  const COL = ['#3a5ff0', '#ff7a1a', '#b9e83a', '#eef0f4', '#1c1e23', '#ff4632', '#f2559b', '#18b8b0', '#ffc928', '#6ec6ff', '#9b7bf0', '#7fe3b8'];
  const HTML = robot => `<div class="l4-s"></div><div class="l4-t">4 рівень!</div><i class="l4-f"></i><div class="l4-w"><div class="l4-c">
    <div class="l4-h"><div class="l4-n">4<small>рівень</small></div><h2 id="l4h">Розблоковано весь контент!</h2></div>
    <div class="l4-b"><p><b>Вітаємо!</b> Ти пройшов/-ла вступну частину курсу «Графічне програмування» і готовий/-а до майбутніх викликів.</p>
    <ul><li><i aria-hidden="true">${COL.map(c => `<u style="background:${c}"></u>`).join('')}</i><span>Усі кольори робота<small>Худі, акценти й кросівки</small></span></li>
    <li><svg viewBox="0 0 62 40" aria-hidden="true"><rect x="1" y="1" width="60" height="38" rx="9" fill="#0b0f16"/><path d="M13 21l6-7 6 7M37 21l6-7 6 7" fill="none" stroke="#4fd6ff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M23 28q8 6 16 0" fill="none" stroke="#4fd6ff" stroke-width="3.500" stroke-linecap="round"/></svg><span>Усі емоції<small>Обирай будь-яку в кабінеті</small></span></li>
    <li><svg viewBox="0 0 62 40" aria-hidden="true"><path d="M12 33l-4-22 13 8L31 5l10 14 13-8-4 22z" fill="#ffc928" stroke="#16161b" stroke-width="3" stroke-linejoin="round"/><circle cx="31" cy="25" r="3.500" fill="#f2559b"/></svg><span>Усі костюми й фони в магазині<small>Купуй за Байтси, рівень більше не обмежує</small></span></li></ul>
    <p class="nt">Нові уроки, як і раніше, відкриває вчитель.</p>
    <div class="bt"><button type="button" class="go" data-c>Продовжити</button>${robot ? '<button type="button" data-r>До мого робота</button>' : ''}</div></div></div></div>`;
  const FLAT = '<div class="l4-2"><svg viewBox="0 0 200 230"><path class="sh" d="M55 112V70a45 45 0 0 1 90 0v42" fill="none" stroke="#dfe6f5" stroke-width="22" stroke-linecap="round"/><rect x="20" y="100" width="160" height="124" rx="26" fill="#ffb81f" stroke="#16161b" stroke-width="6"/><rect x="48" y="120" width="104" height="84" rx="16" fill="#141829"/><text x="100" y="180" text-anchor="middle" font-family="Unbounded,Arial Black" font-weight="900" font-size="54" fill="#d3f75b">4</text>' + [0, 1, 2, 3].map(i => `<rect class="pp" x="${61 + i * 21}" y="189" width="14" height="6" rx="3"/>`).join('') + '</svg></div>';

  /* ---------- звук: клацання синтезоване, фанфари — ті самі, що в кіберскрині ---------- */
  let ac = null, fan = null;
  const wake = () => { if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return null; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume().catch(() => {}); return ac; } catch { return null; } };
  const loadFan = () => { if (fan || !wake()) return; fan = fetch(ROOT + 'app/assets/chest/burst.mp3?v=1').then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => new Promise((ok, no) => ac.decodeAudioData(b, ok, no))).catch(() => null); };
  const ping = (f, d, v, at = 0, type = 'sine', f1) => { const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .002); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + .02); };
  const hiss = (d, v, f, q, at = 0) => { const t = ac.currentTime + at, n = ac.sampleRate * d | 0, b = ac.createBuffer(1, n, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 5); const s = ac.createBufferSource(), l = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; l.type = 'bandpass'; l.frequency.value = f; l.Q.value = q; g.gain.value = v; s.connect(l).connect(g).connect(ac.destination); s.start(t); };
  const SND = {
    pip: i => { ping(520 * Math.pow(1.19, i), .16, .1, 0, 'triangle'); hiss(.02, .25, 3200, 1.2); },
    // механізм: зачіп, пружина дужки, удар об упор і металевий відгомін
    click: () => { hiss(.03, 1.1, 2600, .8); ping(190, .09, .4, 0, 'sine', 90); hiss(.045, 1.5, 1500, .9, .07); ping(150, .16, .55, .07, 'sine', 62); [2140, 3310, 4870].forEach((f, k) => ping(f, .34 - k * .07, .07 / (k + 1), .072)); },
    gone: () => fan && fan.then(b => { if (!b || !ac) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = .7; s.connect(g).connect(ac.destination); s.start(); SND.live = [s, g]; })
  };
  const loadStudio = () => window.In4Studio && In4Studio.lock ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = ROOT + 'app/assets/studio.js?v=5'; s.onload = () => window.In4Studio && In4Studio.lock ? ok() : no(); s.onerror = no; document.head.append(s); });

  let open = null;
  function show(o = {}) {
    if (open) return; const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, back = document.activeElement, html = document.documentElement, was = html.style.overflow;
    if (!document.getElementById('l4css')) { const s = document.createElement('style'); s.id = 'l4css'; s.textContent = CSS; document.head.append(s); }
    const el = open = document.createElement('div'); el.className = 'l4'; el.tabIndex = -1; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'l4h'); el.innerHTML = HTML(o.robot); document.body.append(el); html.style.overflow = 'hidden'; el.focus({ preventScroll: true });
    const q = s => el.querySelector(s), T = []; let ch = null, done = false, gone = false, ran = false;
    const later = (f, ms) => T.push(setTimeout(f, ms)), snd = o.sound !== false && get('in4.boxsnd') !== '0', play = (n, i) => { if (snd && wake()) try { SND[n](i); } catch {} }; if (snd) loadFan();
    const card = () => { if (done || gone) return; done = true; el.classList.add('ok'); q('.go').focus({ preventScroll: true }); o.onSeen && o.onSeen(); };
    const close = f => { if (gone) return; gone = true; T.forEach(clearTimeout); removeEventListener('keydown', key, true); if (ch) ch.destroy(); if (SND.live) { try { SND.live[1].gain.linearRampToValueAtTime(0, ac.currentTime + .3); SND.live[0].stop(ac.currentTime + .32); } catch {} SND.live = null; } el.remove(); open = null; html.style.overflow = was; if (back && back.isConnected) back.focus({ preventScroll: true }); f && f(); };
    const key = e => { e.stopPropagation(); if (e.key === 'Escape' && done) { e.preventDefault(); close(o.onClose); } else if (e.key === 'Tab') { e.preventDefault(); if (!done) return; const b = [...el.querySelectorAll('button')], i = b.indexOf(document.activeElement); b[(i + (e.shiftKey ? -1 : 1) + b.length) % b.length].focus(); } };
    addEventListener('keydown', key, true);
    q('[data-c]').onclick = () => close(o.onClose); if (o.robot) q('[data-r]').onclick = () => close(() => { o.onRobot ? o.onRobot() : location.href = o.robot; });
    const on = (e, i) => { if (gone) return; if (e === 'pip') play('pip', i); else if (e === 'click') { play('click'); try { navigator.vibrate && navigator.vibrate(35); } catch {} } else if (e === 'gone') { play('gone'); el.classList.add('fl'); later(card, 260); } };
    const flat = () => { if (gone || ran) return; ran = true; q('.l4-s').innerHTML = FLAT; const f = q('.l4-2'), p = [...el.querySelectorAll('.pp')]; p.forEach((x, i) => later(() => { x.classList.add('on'); on('pip', i); }, 800 + i * 270)); later(() => { f.classList.add('op'); on('click'); }, 2140); later(() => { f.classList.add('go'); on('gone'); }, 3150); };
    if (calm) return card();
    later(card, 14000);   // дуже повільний пристрій: картка однаково з'явиться
    if (get('in4.light') === '1') return flat();
    const slow = new Promise((_, no) => later(no, 6000));
    Promise.race([Promise.all([loadStudio(), Promise.race([document.fonts.load('900 60px Unbounded', '4'), new Promise(r => later(r, 1500))])]), slow]).then(() => { if (gone || ran) return; ch = In4Studio.lock(q('.l4-s'), { on }); ran = true; }).catch(() => { ch = null; flat(); });
  }
  window.In4Level4 = { show, preload: () => { if (get('in4.light') !== '1') loadStudio().catch(() => {}); } };
})();
