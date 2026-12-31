/* in4 — воксельний мініробот у худі.
   Потрібен глобальний THREE (r128). Використання:
     const r = In4Robot.mount(el, {hoodie:'orange', accent:'teal', shoes:'yellow', emotion:'happy'});
     r.set({emotion:'love'});  r.destroy();
     const png = In4Robot.snapshot({...}, 256);   // картинка для рейтингу
*/
(function () {
  /* [назва, колір, рівень відкриття]. На 1 рівні — 5 базових */
  const COLORS = {
    blue: ['Синій', '#3a5ff0', 1], orange: ['Помаранчевий', '#ff7a1a', 1], lime: ['Салатовий', '#b9e83a', 1],
    white: ['Білий', '#eef0f4', 1], black: ['Чорний', '#1c1e23', 1],
    red: ['Червоний', '#ff4632', 2], pink: ['Рожевий', '#f2559b', 3], teal: ['Бірюзовий', '#18b8b0', 4],
    yellow: ['Жовтий', '#ffc928', 4], sky: ['Небесний', '#6ec6ff', 4], violet: ['Фіолетовий', '#9b7bf0', 4],
    mint: ['М\'ятний', '#7fe3b8', 4]
  };
  const ANTHRACITE = '#30343b', SCREEN = '#0b0f16', GLOW = '#4fd6ff';

  /* Емоції: піксельні картинки 16×10 на екрані. '#' — світиться, 'p' — рожевий, 'y' — золотий */
  const E = {
    normal:  { name: 'Спокій', lvl: 1, px: ['................', '................', '....#......#....', '....#......#....', '....#......#....', '....#......#....', '................', '................', '................', '................'] },
    happy:   { name: 'Радість', lvl: 1, px: ['................', '................', '................', '...#.......#....', '..#.#.....#.#...', '.#...#...#...#..', '................', '................', '................', '................'] },
    love:    { name: 'Закоханість', lvl: 1, px: ['................', '..pp.pp..pp.pp..', '.ppppppppppppp..', '.ppppppppppppp..', '..ppppp..ppppp..', '...ppp....ppp...', '....p......p....', '................', '................', '................'] },
    wow:     { name: 'Захват', lvl: 1, px: ['................', '...#........#...', '...#........#...', '.#####....#####.', '...#........#...', '...#........#...', '................', '................', '................', '................'] },
    sleepy:  { name: 'Сонний', lvl: 1, px: ['..............#.', '.............#..', '..............##', '................', '..####...####...', '................', '................', '................', '................', '................'] },
    angry:   { name: 'Злий', lvl: 3, px: ['................', '.##..........##.', '..###......###..', '...####..####...', '...####..####...', '....##....##....', '................', '................', '................', '................'] },
    dizzy:   { name: 'Запаморочення', lvl: 4, px: ['................', '..####...####...', '.#....#.#....#..', '.#.##.#.#.##.#..', '.#..#.#.#..#.#..', '..##..#..##..#..', '......#......#..', '................', '................', '................'] },
    rich:    { name: 'Багатій', lvl: 4, px: ['................', '..yyy.....yyy...', '.y.y.y...y.y.y..', '.y.yy....y.yy...', '..yy.y....yy.y..', '.y.y.y...y.y.y..', '..yyy.....yyy...', '................', '................', '................'] },
    confused:{ name: 'Що?', lvl: 4, px: ['...........###..', '..............#.', '............##..', '............#...', '..####..........', '...........##...', '................', '................', '................', '................'] },
    wink:    { name: 'Підморгування', lvl: 4, px: ['................', '................', '...#............', '...#.......##...', '...#.........#..', '...#.......##...', '................', '................', '................', '................'] },
    cry:     { name: 'Сльози', lvl: 4, px: ['................', '................', '.#####...#####..', '..#........#....', '..#........#....', '..#........#....', '..#........#....', '................', '................', '................'] },
    cool:    { name: 'Круть', lvl: 4, px: ['................', '................', '##############..', '.######.######..', '.######.######..', '..####...####...', '................', '................', '................', '................'] }
  };
  const BLINK = ['................', '................', '................', '................', '....##.....##...', '................', '................', '................', '................', '................'];

  /* Анімовані емоції (robot-new.js): сітка 32×20, draw(p, кадр), n кадрів, fps, still — кадр для картинок, bg — колір екрана */
  const INK = { '#': GLOW, p: '#ff5fa2', y: '#ffc928', w: '#ffffff', g: '#7dff9a', r: '#ff4632', o: '#ff8a1c', b: '#3a7bff', v: '#b18cff', d: '#2b6f8c', k: '#0b0f16' };
  function pen() {
    const a = new Array(640).fill('');
    const p = {
      a,
      s(x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && x < 32 && y >= 0 && y < 20) a[y * 32 + x] = c === undefined ? '#' : c; },
      r(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) p.s(x + i, y + j, c); },
      l(x0, y0, x1, y1, c, w) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1) * 2; w = w || 1; for (let i = 0; i <= n; i++) p.r(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), w, w, c); },
      e(cx, cy, rx, ry, c) { for (let y = 0; y < 20; y++) for (let x = 0; x < 32; x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) p.s(x, y, c); },
      m(rows, x, y, c) { rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.' && ch !== ' ') p.s(x + i, y + j, ch === '#' ? c : ch); })); }
    };
    return p;
  }
  function faceHi(c, e, f, glow) {
    const W = 160, H = 100, s = 5, g = c.getContext('2d'), p = pen();
    c.width = W; c.height = H;
    e.draw(p, f);
    g.fillStyle = SCREEN; g.fillRect(0, 0, W, H);
    if (e.bg) { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, e.bg[0]); q.addColorStop(1, e.bg[1]); g.fillStyle = q; g.fillRect(0, 0, W, H); }
    const col = Object.assign({}, INK, { '#': e.ink || glow || GLOW });
    // дешеве світіння: мала картинка, розтягнута зі згладжуванням
    const lo = faceHi.c || (faceHi.c = document.createElement('canvas')); lo.width = 32; lo.height = 20; const q = lo.getContext('2d');
    p.a.forEach((ch, i) => { if (ch && ch !== 'k') { q.fillStyle = col[ch]; q.fillRect(i % 32, i >> 5, 1, 1); } });
    g.globalAlpha = .5; g.imageSmoothingEnabled = true; g.drawImage(lo, -3, -3, W + 6, H + 6); g.globalAlpha = 1;
    p.a.forEach((ch, i) => { if (ch) { g.fillStyle = col[ch]; g.fillRect((i % 32) * s, (i >> 5) * s, s - .6, s - .6); } });
    g.fillStyle = 'rgba(255,255,255,.035)'; for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 1);
    return c;
  }

  function faceCanvas(c, emo, blink, glow, face, f) {
    const hi = !face && !blink && E[emo];
    if (hi && hi.draw) return faceHi(c, hi, f == null ? hi.still || 0 : f, glow);
    const W = 160, H = 100, s = 10;
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.fillStyle = SCREEN; g.fillRect(0, 0, W, H);
    const px = face || (blink ? BLINK : (E[emo] || E.normal).px);
    const col = { '#': glow || GLOW, p: '#ff5fa2', y: '#ffc928', w: '#ffffff', g: '#7dff9a' };
    g.shadowBlur = 14;
    px.forEach((row, y) => [...row].forEach((ch, x) => {
      if (col[ch]) { g.fillStyle = col[ch]; g.shadowColor = col[ch]; g.fillRect(x * s, y * s + 2, s - 1, s - 1); }
    }));
    // легкі «рядки» екрана
    g.shadowBlur = 0; g.fillStyle = 'rgba(255,255,255,.035)';
    for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 1);
    return c;
  }

  const hex = k => (COLORS[k] ? COLORS[k][1] : k) || '#888';
  const norm = o => Object.assign({ hoodie: 'blue', accent: 'lime', shoes: 'white', emotion: 'normal' }, o || {});
  /* мінімальний рівень, з якого доступний такий вигляд */
  const needLevel = o => { o = norm(o); return Math.max(...['hoodie', 'accent', 'shoes'].map(k => (COLORS[o[k]] || [0, 0, 1])[2]), (E[o.emotion] || E.normal).lvl); };

  /* ---------- світіння, частинки, лід ----------
     Однаковий код для обох рушіїв: старого three (магазин) і студії. T.hd — студія: темніші сцени, тож світло додається до фону;
     у магазині фон світлий, там ефекти малюються звичайним накладанням, інакше їх не видно. */
  const FXV = `uniform float t,px;`, OUT = T => T.hd && !T.direct ? '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>' : '';
  const fxMat = (T, u, vs, fs, o) => new T.ShaderMaterial(Object.assign({ uniforms: u, vertexShader: vs, fragmentShader: fs + OUT(T) + '}', transparent: true, depthWrite: false, premultipliedAlpha: true, toneMapped: false }, o));
  const U = v => ({ value: v }), COVER = T => T.direct ? .55 : T.hd ? .3 : 1, GAIN = T => T.direct ? .8 : T.hd ? 1 : .8, col = (T, c) => { const q = new T.Color(c); return T.direct ? q.convertLinearToSRGB() : q; };
  function quads(T, seeds) {          // n прямокутників, що завжди дивляться на камеру; рух — у шейдері, тож це один виклик малювання
    const n = seeds.length, p = new Float32Array(n * 18), s = new Float32Array(n * 24), C = [-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1];
    for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) { const a = (i * 6 + j); p[a * 3] = C[j * 2]; p[a * 3 + 1] = C[j * 2 + 1]; s.set(seeds[i], a * 4); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('k', new T.BufferAttribute(s, 4)); return g;
  }
  const put = (T, par, geo, mat, order) => { const m = new T.Mesh(geo, mat); m.frustumCulled = false; m.castShadow = m.receiveShadow = false; m.renderOrder = order || 0; m.userData.fx = 1; par.add(m); return m; };
  const rnd4 = n => { let x = 11 + n * 7; const q = () => (x = x * 16807 % 2147483647) / 2147483647; q(); return Array.from({ length: n }, (_, i) => [(i + q() * .8) / n, q(), q(), q()]); };

  /* м'який ореол навколо лампи, кристала, неону */
  function glowAt(T, par, color, size, x, y, z, o, ticks) {
    o = o || {};
    const u = { t: U(0), c: U(col(T, color)), s: U(size), k: U((o.k || 1) * GAIN(T)), cv: U(T.direct ? .45 : T.hd ? .12 : .75), off: U(o.push == null ? .8 : o.push) };
    const m = put(T, par, quads(T, [[0, 0, 0, 0]]), fxMat(T, u, 'uniform float s,off;varying vec2 v;void main(){v=position.xy;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);float q=length(modelViewMatrix[0].xyz);p.z+=off*q;p.xy+=position.xy*s*q;gl_Position=projectionMatrix*p;}',
      'uniform vec3 c;uniform float k,cv;varying vec2 v;void main(){float d=length(v);if(d>1.)discard;float a=pow(1.-d,2.6)*k;gl_FragColor=vec4(mix(c,vec3(1.),pow(max(0.,1.-d*2.2),2.)*.6)*a,a*cv);'), 6);
    m.position.set(x, y, z);
    if (o.pulse) ticks.push(t => { u.k.value = (o.k || 1) * GAIN(T) * (1 - o.pulse * .5 + Math.sin(t * (o.sp || 3)) * o.pulse * .5); });
    return m;
  }

  /* Форми частинок: 0 іскра, 1 сніжинка, 2 піксель, 3 серце, 4 зірка, 5 бульбашка, 6 туман, 7 жаринка.
     Рухи: 0 вгору, 1 вниз, 2 хвіст комети навколо робота, 3 туман біля ніг, 4 видих уперед */
  const PV = 'uniform float t,mv,sz,sp,R;attribute vec4 k;varying vec2 v;varying float a,w;varying vec2 rr;\n' +
    'void main(){v=position.xy;w=k.w;float b=6.2832*k.x,l=fract(k.y+t*sp*(.6+k.w*.8)),s=sz*(.45+k.z*.9);vec3 q;a=smoothstep(0.,.15,l)*smoothstep(1.,.7,l);' +
    'if(mv<.5){float r=R*(.86+k.w*.5);b+=t*.22+l*1.4;q=vec3(cos(b)*r,l*23.,sin(b)*r);a*=.75+.25*sin(t*5.+k.w*40.);}' +
    'else if(mv<1.5){float r=R*(.8+k.w*.65);b+=t*.16;q=vec3(cos(b)*r+sin(t*1.1+k.z*30.)*.9,25.-l*25.,sin(b)*r+cos(t*.9+k.w*30.)*.9);}' +
    'else if(mv<2.5){float g=step(.5,k.x),f=fract(k.x*2.);b=t*1.5+g*3.1416-f*1.9;q=vec3(cos(b)*R,10.+sin(b*.5+g*2.+t*.35)*7.,sin(b)*R);a=pow(1.-f,1.6);s=sz*(.2+1.2*(1.-f));}' +
    'else if(mv<3.5){float r=R*(.45+k.w*.75);b+=t*.1*(k.z>.5?1.:-1.);q=vec3(cos(b)*r,.7+k.y*1.1,sin(b)*r);s=sz*(.7+k.z*.7)*(1.+.15*sin(t*.8+k.w*20.));a=.55+.45*sin(t*.7+k.w*30.);}' +
    'else{q=vec3((k.x-.5)*2.4*(1.+l*2.),-l*1.6+(k.z-.5)*l*2.5,l*7.);s=sz*(.4+l*1.5);a=smoothstep(0.,.1,l)*pow(1.-l,1.5);}' +
    'float c=cos(k.w*6.+t*(k.z-.5)*2.),d=sin(k.w*6.+t*(k.z-.5)*2.);rr=vec2(c,d);vec4 p=modelViewMatrix*vec4(q,1.),o=modelViewMatrix*vec4(0.,10.,0.,1.);float L=length(modelViewMatrix[0].xyz);if(mv<2.5)a*=1.-smoothstep(0.,3.,(p.z-o.z)/L)*smoothstep(9.,5.,abs(p.x-o.x)/L)*smoothstep(-9.,-5.,(p.y-o.y)/L);p.xy+=position.xy*s*L;gl_Position=projectionMatrix*p;}';
  const PF = 'uniform vec3 c1,c2;uniform float sh,cv,k0;varying vec2 v;varying float a,w;varying vec2 rr;\n' +
    'float ln(vec2 p,vec2 b,float h){float q=clamp(dot(p,b)/dot(b,b),0.,1.);return smoothstep(h,h*.35,length(p-b*q));}\n' +
    'void main(){vec2 p=v;float d=length(p),m=0.,g=pow(max(0.,1.-d),2.4)*.55,hot=0.;vec2 r=mat2(rr.x,rr.y,-rr.y,rr.x)*p;' +
    'if(sh<.5){vec2 q=abs(p);float s=.018/(q.x*q.y*9.+.03)*max(0.,1.-d);m=clamp(s,0.,1.)*.9;hot=smoothstep(.35,0.,d);}' +
    'else if(sh<1.5){float f=0.;for(int i=0;i<3;i++){float b=float(i)*1.0472;vec2 e=vec2(cos(b),sin(b)),n=vec2(-e.y,e.x);vec2 q=vec2(abs(dot(r,e)),abs(dot(r,n)));f=max(f,ln(q,vec2(.82,0.),.075));f=max(f,ln(q-vec2(.42,0.),vec2(.2,.22),.06));f=max(f,ln(q-vec2(.18,0.),vec2(.16,.17),.055));}m=f;hot=f*.75;g*=.6;}' +
    'else if(sh<2.5){vec2 q=abs(p);float e=max(q.x,q.y);m=smoothstep(.46,.4,e);hot=smoothstep(.3,.1,e)*.7;}' +
    'else if(sh<3.5){vec2 q=vec2(p.x*1.35,p.y*1.35+.12);float x=q.x*q.x+q.y*q.y-.45;m=smoothstep(.02,-.05,x*x*x-q.x*q.x*q.y*q.y*q.y);hot=smoothstep(.35,0.,length(p-vec2(-.18,.18)))*.7;}' +
    'else if(sh<4.5){float b=abs(mod(atan(r.x,r.y)+.6283,1.2566)-.6283);vec2 q=d*vec2(cos(b),sin(b));float e=q.x*.36+q.y*.93;m=smoothstep(.31,.26,e*1.08);hot=smoothstep(.27,.02,e)*.8;}' +
    'else if(sh<5.5){m=smoothstep(.09,.02,abs(d-.6))*.8+smoothstep(.62,.5,d)*.12+smoothstep(.16,.05,length(p-vec2(-.22,.26)));hot=m*.5;g*=.35;}' +
    'else if(sh<6.5){m=pow(max(0.,1.-d),1.7)*.5;g=0.;hot=.35;}' +
    'else{vec2 q=vec2(p.x*2.6,p.y*1.1+.1);float e=length(q);m=smoothstep(.62,.1,e);hot=smoothstep(.35,0.,e);}' +
    'if(sh>1.5||sh<.5)hot*=1.-.75*smoothstep(.6,1.,cv);float z=clamp(m+g,0.,1.)*a*k0;if(z<.004)discard;vec3 c=mix(mix(c1,c2,step(.62,fract(w*7.))),vec3(1.),hot);gl_FragColor=vec4(c*z,z*mix(cv,1.,m*.6));';
  function swarm(T, par, o, ticks) {
    const u = { t: U(0), mv: U(o.mv || 0), sz: U(o.size || 1), sp: U(o.sp || .16), R: U(o.R || 7.4), c1: U(col(T, o.c)), c2: U(col(T, o.c2 || '#ffffff')), sh: U(o.sh || 0), cv: U(COVER(T)), k0: U((o.k || 1) * (T.hd && !T.direct ? 1.25 : 1)) };
    ticks.push(t => { u.t.value = t; });
    return put(T, par, quads(T, rnd4(o.n)), fxMat(T, u, PV, PF), o.order == null ? 5 : o.order);
  }

  /* коло на підлозі: ring 0 — лише світло, 1 — сяйливе кільце, 2 — руни легендарних, 3 — паморозь */
  function floorFx(T, par, c, c2, ring, ticks) {
    const u = { t: U(0), c1: U(col(T, c)), c2: U(col(T, c2)), rg: U(ring), kg: U(1), cv: U(T.direct ? .7 : T.hd ? .4 : .9) }; ticks.push(t => { u.t.value = t; });
    const m = put(T, par, new T.PlaneGeometry(26, 26), fxMat(T, u, 'varying vec2 v;void main(){v=(uv-.5)*26.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      'uniform float t,rg,cv,kg;uniform vec3 c1,c2;varying vec2 v;float bd(float x,float w){return smoothstep(w,0.,abs(x));}float h(float n){return fract(sin(n*91.7)*4375.5);}\n' +
      'void main(){float d=length(v),b=atan(v.y,v.x),pu=.85+.15*sin(t*2.2);float z=exp(-d*d*.022)*.5*smoothstep(12.8,7.,d),w=0.;' +
      'if(rg>.5&&rg<1.5){float s=.5+.5*sin(b*3.+t*1.6);z+=bd(d-7.9,.17)+exp(-abs(d-7.9)*1.5)*.42*pu;w=bd(d-7.9,.12);float e=step(.42,fract(b*9.549/2.+t*.25));z+=bd(d-9.1,.16)*e*.75;z+=bd(d-7.9,1.1)*pow(s,8.)*.6;}' +
      'else if(rg>1.5&&rg<2.5){z+=bd(d-7.7,.15)+bd(d-10.2,.13)+exp(-abs(d-8.9)*.9)*.35*pu;w=bd(d-7.7,.1);float q=(b+t*.22)/6.2832*18.,i=floor(q),f=fract(q)-.5;vec2 g=vec2(f*3.1,d-8.95);float r=0.;r=max(r,step(.4,h(i))*bd(g.x,.13)*step(abs(g.y),.62));r=max(r,step(.45,h(i+7.))*bd(g.y-.45,.12)*step(abs(g.x),.42));r=max(r,step(.5,h(i+13.))*bd(g.y+.1,.12)*step(abs(g.x),.42));r=max(r,step(.55,h(i+29.))*bd(g.x-g.y*.6,.12)*step(abs(g.y),.6));z+=r*.95;w=max(w,r*.6);for(int j=0;j<2;j++){float a=float(j)*1.0472-t*.16,n=1e3;vec2 p=vec2(cos(a)*v.x-sin(a)*v.y,sin(a)*v.x+cos(a)*v.y);float m=-1e3;for(int l=0;l<3;l++){float y=float(l)*2.0944;m=max(m,dot(p,vec2(cos(y),sin(y))));}z+=bd(m-3.75,.11)*.6;}}' +
      'else if(rg>2.5){float n=0.;for(int j=0;j<3;j++){float f=float(j),N=11.+f*6.,q=(b+f*1.3)/6.2832*N,i=floor(q),x=fract(q)-.5,L=7.4+h(i+f*17.)*4.3;float ww=x*d*6.2832/N;n=max(n,smoothstep(.34*(1.-d/L)+.07,0.,abs(ww))*step(d,L)*smoothstep(3.,6.,d));float br=abs(fract(d*.75)-.5);n=max(n,smoothstep(.09,0.,abs(abs(ww)-(.5-br)*.75*(1.-d/L*.6)))*step(d,L-.6)*smoothstep(4.5,6.,d)*.8);}z+=n*.9+exp(-abs(d-7.)*.8)*.3*pu;w=n*.75;}' +
      'z=clamp(z,0.,1.)*kg;if(z<.004)discard;gl_FragColor=vec4(mix(mix(c1,c2,smoothstep(5.,11.,d)*.6),vec3(1.),w*.6)*z,z*cv);'), 2);
    m.userData.fx = 2; m.rotation.x = -Math.PI / 2; m.position.y = .07; return m;
  }
  /* стовп світла: м'який, зі смугами, гасне вгору */
  function shaft(T, par, c, ticks) {
    const u = { t: U(0), c: U(col(T, c)), kg: U(1), cv: U(T.direct ? .4 : T.hd ? .2 : .6) }; ticks.push(t => { u.t.value = t; });
    const m = put(T, par, new T.CylinderGeometry(9.2, 7.8, 20, 40, 1, true), fxMat(T, u, 'varying vec2 v;varying float f;void main(){v=uv;vec3 n=normalize(normalMatrix*normal);f=abs(n.z);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      'uniform float t,cv,kg;uniform vec3 c;varying vec2 v;varying float f;void main(){float b=v.x*6.2832,s=.55+.25*sin(b*7.+t*.9)+.2*sin(b*13.-t*1.3);float z=kg*pow(max(0.,1.-v.y),2.2)*s*.42*smoothstep(0.,.35,f);gl_FragColor=vec4(c*z,z*cv);', { side: T.DoubleSide }), 4);
    m.userData.fx = 2; m.position.y = 10.1; return m;
  }
  /* сяйво за спиною */
  const aura = (T, par, c, k, ticks) => glowAt(T, par, c, 17, 0, 10, 0, { k: k, push: -14, pulse: .25, sp: 1.6 }, ticks);

  /* ---------- лід ---------- */
  let iceC = null;
  function iceCanvas() {              // R — тонкі тріщини, G — паморозь, B — розмите світло тріщин; візерунок повторюється без швів
    if (iceC) return iceC;
    const N = 512, mk = () => { const c = document.createElement('canvas'); c.width = c.height = N; return c; }; let x = 77; const q = () => (x = x * 16807 % 2147483647) / 2147483647;
    const cr = mk(), g = cr.getContext('2d'); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#fff';
    const crack = (X, Y, a, len, w, dp) => { const pts = [[X, Y]]; while (len > 0) { const s = 10 + q() * 22; a += (q() - .5) * .95; X += Math.cos(a) * s; Y += Math.sin(a) * s; pts.push([X, Y]); len -= s; if (dp && q() < .34) crack(X, Y, a + (q() < .5 ? -1 : 1) * (.6 + q() * .7), len * .55, w * .6, dp - 1); }
      [-N, 0, N].forEach(ox => [-N, 0, N].forEach(oy => pts.slice(1).forEach((p, i) => { g.lineWidth = Math.max(.8, w * (1 - i / pts.length * .7)); g.beginPath(); g.moveTo(pts[i][0] + ox, pts[i][1] + oy); g.lineTo(p[0] + ox, p[1] + oy); g.stroke(); }))); };
    for (let i = 0; i < 7; i++) crack(q() * N, q() * N, q() * 6.3, 210 + q() * 170, 4.6, 2);
    const bl = mk(), b = bl.getContext('2d'); for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const r = i * i + j * j; if (r > 17) continue; b.globalAlpha = .16 * Math.exp(-r / 9); for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) if ((!ox || ox * i < 0) && (!oy || oy * j < 0)) b.drawImage(cr, i * 4 + ox, j * 4 + oy); }   // розмиття без ctx.filter: Safari його не має
   
    const fr = new Float32Array(N * N); [[4, .5], [8, .25], [16, .13], [64, .12]].forEach(([n, k]) => { const v = Array.from({ length: n * n }, q), s = n / N; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const X = i * s, Y = j * s, I = X | 0, J = Y | 0; let f = X - I, h = Y - J; f = f * f * (3 - 2 * f); h = h * h * (3 - 2 * h); const V = (a, c) => v[(c % n) * n + a % n]; fr[j * N + i] += k * ((V(I, J) * (1 - f) + V(I + 1, J) * f) * (1 - h) + (V(I, J + 1) * (1 - f) + V(I + 1, J + 1) * f) * h); } });
    const A = g.getImageData(0, 0, N, N), B = b.getImageData(0, 0, N, N).data, o = mk(), O = o.getContext('2d'); for (let i = 0; i < N * N; i++) { const r = A.data[i * 4 + 3], z = B[i * 4 + 3]; A.data[i * 4] = r; A.data[i * 4 + 1] = fr[i] * 255; A.data[i * 4 + 2] = z; A.data[i * 4 + 3] = 255; } O.putImageData(A, 0, 0); return iceC = o;
  }
  /* перетворює матеріал на справжній лід: глибина з паралаксом, тріщини, що світяться зсередини, паморозь на ребрах, холодний контур */
  function iceMat(T, m, o, sh) {
    o = o || {}; if (!sh.tex) { sh.tex = new T.CanvasTexture(iceCanvas()); sh.tex.wrapS = sh.tex.wrapT = T.RepeatWrapping; sh.tex.minFilter = T.LinearFilter; sh.tex.generateMipmaps = false; sh.t = U(0); }
    m.color.set('#ffffff'); m.roughness = .13; m.metalness = 0; if ('clearcoat' in m) { m.clearcoat = 1; m.clearcoatRoughness = .06; } m.transparent = false; m.opacity = 1; if (T.hd) m.envMapIntensity = .5;
    const u = { iT: sh.t, iX: U(sh.tex), iD: U(new T.Color(o.deep || '#0b62c4')), iL: U(new T.Color(o.light || '#79d0ff')), iG: U(new T.Color(o.glow || '#5fe6ff')), iK: U(T.direct ? .95 : T.hd ? 1.15 : .62), iZ: U(T.hd ? .5 : .22), iF: U(o.frost == null ? 1 : o.frost), iC: U(o.crack == null ? 1 : o.crack), iS: U(o.scale || .085) };
    m.iceU = u;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 iO,iN,iV;varying vec2 iE;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 iW=modelMatrix*vec4(transformed,1.);iO=position;iN=normal;iE=uv;iV=(cameraPosition-iW.xyz)*mat3(modelMatrix);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 iO,iN,iV;varying vec2 iE;uniform sampler2D iX;uniform vec3 iD,iL,iG;uniform float iT,iK,iF,iC,iS,iZ;')
        .replace('#include <color_fragment>', '#include <color_fragment>\nvec3 iA=abs(iN),iR=normalize(iV);vec2 iP,iQ;if(iA.x>max(iA.y,iA.z)){iP=iO.zy;iQ=iR.zy/max(abs(iR.x),.35);}else if(iA.y>iA.z){iP=iO.xz;iQ=iR.xz/max(abs(iR.y),.35);}else{iP=iO.xy;iQ=iR.xy/max(abs(iR.z),.35);}vec2 iB=iP*iS+vec2(.37,.21);vec3 i0=texture2D(iX,iB).rgb,i1=texture2D(iX,iB*.8-iQ*.1+.4).rgb,i2=texture2D(iX,iB*1.25-iQ*.2+.7).rgb;float iFr=i0.g;float iEd=max(abs(iE.x-.5),abs(iE.y-.5))*2.;float iRm=smoothstep(.8,1.02,iEd+(iFr-.5)*.5)*iF;float iDp=smoothstep(.25,.75,i1.g*.6+i2.g*.4);diffuseColor.rgb=mix(iD,iL,clamp(iDp*.75+max(iN.y,0.)*.3,0.,1.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.985,1.),clamp(iRm*.85+smoothstep(.56,.74,iFr)*.4*iF,0.,1.));')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat iNv=clamp(dot(normalize(vViewPosition),normal),0.,1.),iPu=.78+.22*sin(iT*1.8+iO.y*.5+iO.x*.3);totalEmissiveRadiance+=iK*(iG*(i0.r*1.1+i0.b*.5+i1.b*.55+i2.b*.4)*iC*iPu+iG*pow(1.-iNv,3.)*.75+diffuseColor.rgb*diffuseColor.b*vec3(.35,.8,1.)*iZ+vec3(.8,.95,1.)*step(.985,fract(sin(dot(floor(iP*5.),vec2(12.9,78.2)))*43758.5))*pow(.5+.5*sin(iT*2.5+iP.x*9.+iP.y*7.),6.)*.9);');
    };
    m.needsUpdate = true; return m;
  }
  /* друза кристалів одним мешем: l = [x, y, z, висота, радіус, нахил x, нахил z] */
  function crystals(T, l, tip) {
    const p = [], n = [], uv = [], N = 6; tip = tip == null ? .62 : tip;
    l.forEach(([x, y, z, h, r, a, c], q) => {
      const ca = Math.cos(a || 0), sa = Math.sin(a || 0), cc = Math.cos(c || 0), sc = Math.sin(c || 0), R = (X, Y, Z) => { const y1 = Y * ca - Z * sa, z1 = Y * sa + Z * ca; return [X * cc - y1 * sc + x, X * sc + y1 * cc + y, z1 + z]; };
      const ring = (Y, rr) => Array.from({ length: N }, (_, i) => { const b = (i + q * .37) / N * Math.PI * 2; return R(Math.cos(b) * rr, Y, Math.sin(b) * rr); }), A = ring(-.3, r * .82), B = ring(h * tip, r), P = R(r * .18, h, -r * .12);
      const tri = (a1, b1, c1, t) => { const u1 = [b1[0] - a1[0], b1[1] - a1[1], b1[2] - a1[2]], v1 = [c1[0] - a1[0], c1[1] - a1[1], c1[2] - a1[2]]; let m = [u1[1] * v1[2] - u1[2] * v1[1], u1[2] * v1[0] - u1[0] * v1[2], u1[0] * v1[1] - u1[1] * v1[0]]; const L = Math.hypot(...m) || 1; m = m.map(e => e / L); [a1, b1, c1].forEach((e, i) => { p.push(...e); n.push(...m); uv.push(...t[i]); }); };
      for (let i = 0; i < N; i++) { const j = (i + 1) % N; tri(A[i], B[i], B[j], [[.1, .3], [.1, .7], [.9, .7]]); tri(A[i], B[j], A[j], [[.1, .3], [.9, .7], [.9, .3]]); tri(B[i], P, B[j], [[.1, .7], [.5, 1], [.9, .7]]); }
    });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(n), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); return g;
  }

  /* Костюми — повністю змінюють вигляд. Обличчя-екран з емоцією лишається. */
  const COSTUMES = {
    'costume-frog': { name: 'Робожаб', c: ['#5cc23c', '#3d8f27', '#3d8f27'], glow: '#b6ff6a', phones: false,
      extra(k) {
        [-1, 1].forEach(sx => {
          k.box(3.2, 3, 3, k.m('#5cc23c'), sx * 2.7, 8.6, .6, k.head);
          k.box(2.4, 2.2, .4, k.m('#ffffff'), sx * 2.7, 9.1, 2.15, k.head);
          k.box(1.2, 1.2, .3, k.m('#16161b'), sx * 2.7, 9.5, 2.4, k.head);
        });
        k.box(5, 3, .4, k.m('#b8f08f'), 0, 4.6, 3.05);
      } },
    'costume-ninja': { name: 'Кібер-ніндзя', c: ['#1c1e23', '#d8262c', '#1c1e23'], glow: '#ff6a5a', phones: false,
      extra(k) {
        k.box(11.4, 1.3, 9.4, 'accent', 0, 6.8, 0, k.head);
        [-1, 1].forEach(sx => { const t = k.box(1.1, .5, 4, 'accent', sx * 1.4, 6.9, -6.2, k.head); t.rotation.x = .35; t.rotation.y = sx * .25; });
        k.box(11.4, 2.2, .5, 'hoodie', 0, -.2, 4.55, k.head);
      } },
    'costume-pumpkin': { name: 'Пампкін', c: ['#ff8a1c', '#3c7d26', '#3c7d26'], glow: '#ffb020', phones: false, fx: 'rare', fxc: '#ffb020', fxs: 'ember', fxc2: '#ff5a14',
      extra(k) {
        const rib = k.m('#e0680a');
        [-3.6, 0, 3.6].forEach(x => { k.box(1, .4, 9.2, rib, x, 9, 0, k.head); k.box(1, 9.2, .4, rib, x, 0, -4.6, k.head); });
        [-1, 1].forEach(sx => k.box(.4, 9.2, 1, rib, sx * 5.6, 0, -1.5, k.head));
        k.box(1.4, 2.4, 1.4, k.m('#4f8a2c'), 0, 9, 0, k.head);
        const leaf = k.box(3, .4, 1.8, k.m('#6cc04a'), 1.8, 10.2, 0, k.head); leaf.rotation.z = -.35;
      } },
    'costume-mummy': { name: 'Мумійо', c: ['#e9dfc6', '#cdbf9c', '#cdbf9c'], glow: '#9dff6a', phones: false, fx: 'rare', fxc: '#9dff6a', fxs: 'magic', fxc2: '#e8ffd8',
      extra(k) {
        const band = k.m('#f7f1e1');
        [[1.2, .12], [3.6, -.1], [8.3, .08]].forEach(([y, r]) => { const b = k.box(11.3, .8, 9.3, band, 0, y, 0, k.head); b.rotation.z = r; });
        [[4.6, -.08], [6.2, .1], [7.6, -.05]].forEach(([y, r]) => { const b = k.box(8.3, .7, 6.3, band, 0, y, 0); b.rotation.z = r; });
        const t = k.box(.8, 3, .3, band, 3.6, -1.6, 4.65, k.head); t.rotation.z = .25;
      } },
    'costume-astro': { name: 'Хьюстон', c: ['#f2f2f2', '#ff7a1a', '#f2f2f2'], glow: '#7ff0ff', phones: false, fx: 'rare', fxc: '#5fd8ff', fxs: 'star', fxc2: '#ffffff',
      extra(k) {
        k.box(6.4, 5.4, 2.4, k.m('#d9dde5'), 0, 4.6, -4.1);
        k.box(1.2, 3, 1.2, 'accent', -2, 5.8, -5.4);
        [-1, 1].forEach(sx => {
          k.box(1.8, 3.4, 1.8, k.m('#f2f2f2'), sx * 2.4, 9, -.5, k.head);
          k.box(1.9, .6, 1.9, 'accent', sx * 2.4, 10.1, -.5, k.head);
        });
        k.box(12, .6, .6, 'accent', 0, .4, 4.5, k.head);
        k.box(1.2, 1.2, .6, k.m('#d8262c'), -3, 4.9, 3.05);
        k.box(1.2, 1.2, .6, k.m('#3a5ff0'), -1.4, 4.9, 3.05);
      } },
    'costume-angler': { name: 'Глибоководна рибімба', c: ['#ff7d8f', '#e2546a', '#e2546a'], glow: '#ffe36b', phones: false, fx: 'epic', fxc: '#ffe36b', fxs: 'bubble', fxc2: '#8ff0ff',
      extra(k) {
        k.box(.5, 4, .5, 'accent', 0, 9, 1.6, k.head);
        k.box(.5, .5, 3.4, 'accent', 0, 12.8, 3.1, k.head);
        k.box(.4, 1.4, .4, 'accent', 0, 11.6, 4.6, k.head);
        const bulb = new k.T.Mesh(new k.T.SphereGeometry(.95, 16, 12), new k.T.MeshStandardMaterial({ color: '#fff3a6', emissive: '#ffd84a', emissiveIntensity: 1.2 }));
        bulb.position.set(0, 11.1, 4.6); k.head.add(bulb); k.glow(k.head, '#ffd84a', 3.8, 0, 11.1, 4.6, { pulse: .5, sp: 3 });
        k.tick(t => { bulb.material.emissiveIntensity = .9 + Math.sin(t * 3) * .45; bulb.scale.setScalar(1 + Math.sin(t * 3) * .08); });
        [-1, 1].forEach(sx => { const f = k.box(.5, 3.2, 3, 'accent', sx * 5.9, 2.4, -1, k.head); f.rotation.y = sx * .5; });
        const tail = k.box(.6, 3, 2.6, 'accent', 0, 4.6, -4.2); tail.rotation.x = -.4;
        [-1.7, 0, 1.7].forEach(x => k.box(.7, .8, .4, k.m('#ffffff'), x, -.2, 4.55, k.head));
      } },
    'costume-king': { name: 'Король класу', c: ['#7b4bd6', '#ffc928', '#ffc928'], glow: '#ffd84a', phones: false, fx: 'legend', fxc: '#ffd84a', fxs: 'star', fxc2: '#fff2b0',
      extra(k) {
        const gold = k.m('#ffc928', '#7a5200'), gem = k.m('#ff3355', '#550011');
        k.box(8.6, 1.4, 7.6, gold, 0, 9, 0, k.head);
        [[-3.6, -3.1], [0, -3.1], [3.6, -3.1], [-3.6, 3.1], [0, 3.1], [3.6, 3.1]].forEach(([x, z]) => k.box(1.3, 1.8, 1.3, gold, x, 10.4, z, k.head));
        k.box(1.2, 1.2, .3, gem, 0, 9.1, 3.9, k.head);
        const cape = k.box(9.6, 8.8, .6, k.m('#c8102e'), 0, 1.4, -3.4); cape.rotation.x = .08;
        k.box(9.8, .9, 6.6, k.m('#ffffff'), 0, 8.6, 0);
      } },
    'costume-elf': { name: 'Ельф-бот', c: ['#2f9e44', '#e03131', '#e03131'], glow: '#9dff8a', phones: false,
      extra(k) {
        const skin = k.m('#ffd2a8');
        [-1, 1].forEach(sx => { const e = k.box(3.8, 1.8, 1.4, skin, sx * 7, 4.2, .5, k.head); e.rotation.z = sx * .5; const tip = k.box(1.8, 1.1, 1.1, skin, sx * 8.7, 5.8, .5, k.head); tip.rotation.z = sx * .9; });
        const hat = new k.T.Group(); hat.position.set(0, 9, 0); hat.rotation.z = -.18; k.head.add(hat);
        k.box(11.4, 1.4, 9.4, k.m('#ffffff'), 0, -.3, 0, hat);
        [[9.6, 7.8, '#2f9e44'], [7.6, 6, '#e03131'], [5.6, 4.4, '#2f9e44'], [3.8, 3, '#e03131'], [2.2, 1.8, '#2f9e44']].forEach(([w, d, c], i) => k.box(w, 1.6, d, k.m(c), i * .9, 1.1 + i * 1.6, 0, hat));
        const bell = k.box(1.4, 1.4, 1.4, k.m('#ffc928', '#7a5200'), 5.4, 8.6, 0, hat);
        k.tick(t => { bell.rotation.z = Math.sin(t * 6) * .4; });
        [-2.4, 0, 2.4].forEach(x => k.box(1.6, 1.2, .5, 'accent', x, 8.4, 3.1));
      } },
    'costume-nicholas': { name: 'Кібер-Миколай', c: ['#d42a2a', '#ffffff', '#1c1e23'], glow: '#ffe9c2', phones: false, fx: 'rare', fxc: '#ffffff', fxs: 'snow', fxc2: '#cfe6ff',
      extra(k) {
        const fur = k.m('#ffffff'), red = k.m('#d42a2a');
        k.box(11.6, 1.6, 9.6, fur, 0, 8.4, 0, k.head);
        const hat = new k.T.Group(); hat.position.set(0, 10, 0); k.head.add(hat);
        k.box(9.6, 2.4, 8, red, 0, 0, 0, hat);
        const tip = k.box(5.6, 2, 5, red, 2.4, 1.6, 0, hat); tip.rotation.z = -.5;
        const pom = k.box(2.2, 2.2, 2.2, fur, 6, .4, 0, hat);
        k.tick(t => { hat.rotation.z = Math.sin(t * 2) * .05; pom.position.y = .4 + Math.sin(t * 2.4) * .25; });
        k.box(9, 3.6, 1.2, fur, 0, -3.4, 4.6, k.head);
        k.box(5, 1.6, 1.2, fur, 0, -4.8, 4.9, k.head);
        k.box(8.3, 1.1, 6.3, k.m('#1c1e23'), 0, 5.3, 0);
        k.box(1.8, 1.4, .5, k.m('#ffc928', '#7a5200'), 0, 5.15, 3.2);
      } },
    'costume-67': { name: '67', c: ['#e8b04a', '#ff2fa8', '#ffe14d'], glow: '#ff7ad1', phones: false, fx: 'epic', fxc: '#ff2fa8', fxs: 'pixel', fxc2: '#4fd8ff', anim: '67',
      extra(k) {
        // леопардова текстура
        const cv = document.createElement('canvas'); cv.width = cv.height = 128;
        const g = cv.getContext('2d'); g.fillStyle = '#e8b04a'; g.fillRect(0, 0, 128, 128);
        let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
        for (let i = 0; i < 22; i++) {
          const x = rnd() * 128, y = rnd() * 128, r = 6 + rnd() * 6;
          g.fillStyle = '#3a2410'; g.beginPath(); g.ellipse(x, y, r, r * .8, rnd() * 3, 0, 7); g.fill();
          g.fillStyle = '#c98a2c'; g.beginPath(); g.ellipse(x, y, r * .55, r * .42, 0, 0, 7); g.fill();
        }
        const tx = new k.T.CanvasTexture(cv); tx.wrapS = tx.wrapT = k.T.RepeatWrapping;
        k.mats.hoodie.map = tx; k.mats.hoodie.color.set('#ffffff'); k.mats.hoodie.needsUpdate = true;
        // великі «6» і «7» на голові
        const D = { 6: ['.###.', '#....', '#....', '####.', '#...#', '#...#', '.###.'], 7: ['#####', '....#', '...#.', '..#..', '..#..', '.#...', '.#...'] };
        const s = .82;
        [['6', -2.6, '#ff2fa8', '#5a0033'], ['7', 2.6, '#2fe0ff', '#003a55']].forEach(([d, ox, c, em]) => {
          const mat = k.m(c, em);
          D[d].forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '#') k.box(s, s, 1.2, mat, ox + (x - 2) * s, 9.2 + (6 - y) * s, 0, k.head); }));
        });
      } },
    'costume-icezombie': { name: 'Крижаний зомбі', c: ['#9fdcff', '#e8f8ff', '#6fb6e0'], glow: '#8ff4ff', phones: false, plain: true, fx: 'epic', fxc: '#5fdcff', fxs: 'ice', anim: 'zombie',
      face: ['................', '................', '..##......#.#...', '..##.......#....', '..........#.#...', '................', '..#.#.#.#.#.#...', '...#.#.#.#.#....', '................', '................'],
      extra(k) {
        const T = k.T, H = k.head, M = () => new T.MeshStandardMaterial({ color: '#ffffff', roughness: .2 });
        k.ice(k.mats.hoodie); k.ice(k.mats.shoes, { deep: '#0a4aa8', light: '#5fb8f5', crack: .6 }); k.ice(k.mats.accent, { deep: '#3fa8ee', light: '#d8f6ff', crack: .4 });
        k.mats.base.color.set('#0c1a38'); k.mats.base.roughness = .35;
        const gem = k.ice(M(), { deep: '#1f8fe8', light: '#c4f3ff', glow: '#7ff0ff', frost: .5, crack: .5, scale: .2 }), hang = k.ice(M(), { deep: '#7fd0ff', light: '#f2fdff', frost: .7, crack: 0, scale: .2 });
        const snow = new T.MeshStandardMaterial({ color: '#eaf6ff', roughness: .7, emissive: '#6db8ff', emissiveIntensity: T.hd ? .42 : .25 }), bone = new T.MeshStandardMaterial({ color: '#cfe6e8', roughness: .55, emissive: '#2f7f96', emissiveIntensity: .3 }), dark = new T.MeshStandardMaterial({ color: '#071228', roughness: .6 }), rag = k.m('#1f4f9c');
        const put = (l, m, par, tip) => { const q = new T.Mesh(crystals(T, l, tip), m); q.castShadow = q.receiveShadow = true; (par || k.rig).add(q); return q; };
        // кристали проросли крізь голову та спину
        put([[-4, 8.6, -1.6, 4.4, 1.05, -.12, .42], [-2.2, 8.7, -2.6, 5.4, 1.15, -.34, .12], [-4.9, 7.4, .4, 3, .75, .1, .85], [-1, 8.8, -.6, 2.8, .7, .12, -.12], [-3.2, 8.8, 1.2, 2.2, .55, .3, .25], [4.6, 8.3, -2.4, 3.1, .8, -.25, -.6], [3.4, 8.8, -1.4, 2, .55, .05, -.2]], gem, H);
        put([[-2, 8.6, -2.6, 4.6, 1, -.8, .4], [1.6, 7.6, -2.7, 4, .95, -.85, -.35], [-.4, 6, -2.8, 3.2, .8, -.95, .1], [2.6, 5.4, -2.6, 2.3, .6, -1, -.5], [-3, 5.6, -2.6, 2.2, .6, -.95, .5], [-4.1, 8.9, -.8, 2.2, .6, -.2, .7], [4.1, 8.9, -.8, 2.6, .7, -.2, -.7]], gem);
        // снігова шапка з патьоками
        k.box(11.5, .8, 9.5, snow, 0, 8.7, 0, H); [[-4.7, 1.8, 1.5], [-3, 1.5, .8], [-1.5, 1.2, 1.3], [.4, 1.7, .6], [2.3, 1.3, 1.1], [4.4, 2, 1.8]].forEach(([x, w, h]) => k.box(w, h, .7, snow, x, 8.9 - h, 4.55, H));
        [[-2.9, 2.2, 1.3], [-.4, 1.6, .7], [2.6, 2.4, 1.7]].forEach(([z, w, h]) => [-1, 1].forEach(s => k.box(.6, h, w, snow, s * 5.55, 8.9 - h, z * s, H)));
        // бурульки: підборіддя, боки, край худі
        const D = Math.PI; put([[-4.9, .3, 4, 2.3, .5], [-3.6, .3, 4.2, 1.3, .36], [-2.3, .3, 4.1, 2.9, .5], [-.9, .3, 4.2, 1.1, .32], [.6, .3, 4.2, 1.7, .4], [2.1, .3, 4.1, 1, .32], [3.4, .3, 4.2, 2.5, .48], [4.9, .3, 4, 1.6, .4], [5, .3, 1.8, 1.4, .4], [5, .3, -.6, 2.2, .46], [5, .3, -3, 1.3, .38], [-5, .3, 1.6, 1.8, .42], [-5, .3, -1, 1.1, .36], [-5, .3, -3.2, 2, .44]].map(a => [...a, D, 0]), hang, H, .12);
        put([[-3.4, 4.4, 2.6, 1.6, .4], [3.2, 4.4, 2.6, 1.3, .36], [-3.5, 4.4, -2.2, 1.4, .38], [3.5, 4.4, -1, 1.7, .4], [.6, 4.4, -2.6, 1.2, .36]].map(a => [...a, D, 0]), hang, null, .12);
        // грудна клітка: темна порожнина, ребра й крижане серце
        k.box(5.6, 3.9, .5, dark, 0, 5.1, 2.85); k.box(6.1, .45, .7, hang, 0, 8.9, 2.9); k.box(.7, 3.6, .5, bone, 0, 5.2, 3.3);
        [8, 6.9, 5.8].forEach((y, i) => [-1, 1].forEach(s => { const w = 2.3 - i * .3, r = k.box(w, .5, .6, bone, s * (w / 2 + .3), y, 3.32); r.rotation.z = s * -.16; }));
        const heart = new T.Mesh(crystals(T, [[0, -.95, 0, 2.1, .85, 0, 0]], .5), new T.MeshBasicMaterial({ color: '#bff9ff' })); heart.position.set(1.15, 7.05, 3.25); heart.rotation.z = .3; k.rig.add(heart);
        const hg = k.glow(k.rig, '#35d4ff', 4.4, 1.15, 7.1, 3.6, { k: 1 }), beat = t => { const p = t * 1.1 % 1; return Math.exp(-p * 9) + .7 * Math.exp(-Math.abs(p - .24) * 16); };
        k.tick(t => { const b = beat(t); heart.scale.setScalar(.92 + b * .2); hg.material.uniforms.k.value = (T.hd ? .75 : .6) + b * .6; });
        // подерте худі й примерзлий комір
        [[-3.3, 1.3, 1.5], [-1.7, 1.5, .9], [0, 1.4, 1.7], [1.7, 1.5, 1], [3.3, 1.3, 1.6]].forEach(([x, w, h]) => k.box(w, h, .4, rag, x, 4.9 - h, 3.05)); k.box(8.3, .5, 6.3, rag, 0, 4.5, 0);
        // наморозь і кігті на руках (руки зомбі витягнуті вперед, тож «вниз» для них — це −z)
        k.arms.forEach((a, i) => { const s = i ? 1 : -1; k.box(2.05, 1, 2.45, snow, 0, -.7, 0, a); put([[-.5, -2.6, -.9, 1.5, .34, -D / 2, 0], [.4, -3.4, -.9, 1, .3, -D / 2, 0], [0, -1.6, -.9, .9, .28, -D / 2, 0]], hang, a, .12); put([[-.5, -4.7, .5, 1.5, .28, D, 0], [0, -4.7, .6, 1.8, .3, D, 0], [.5, -4.7, .5, 1.5, .28, D, 0]], gem, a, .3); if (s > 0) put([[.8, .1, 0, 1.8, .5, 0, -.5], [.5, .1, -.7, 1.3, .4, -.4, -.2]], gem, a); });
        [-1.9, 1.9].forEach((x, i) => put([[x - .7, 1.9, 1.7, .9 + i * .3, .34, .3, .3], [x + .6, 1.9, 1.2, 1.2, .36, .1, -.35]], gem));
        // холодне світло екрана й пара з рота
        k.glow(H, '#4fdcff', 6.5, 0, 4.6, 4.7, { k: .28, pulse: .3, sp: 1.8, push: .3 });
        const br = new T.Group(); br.position.set(-.4, 2.2, 5); H.add(br); k.swarm(br, { n: 9, mv: 4, sh: 6, c: '#cdf6ff', c2: '#ffffff', size: 1.7, sp: .3, k: .55 });
      } },
    'costume-wizard': { name: 'Магістр Бамбалейо', c: ['#3b4a9f', '#ffc928', '#2a2f4a'], glow: '#9fe8ff', phones: false, fx: 'legend', fxc: '#8fe3ff', fxs: 'magic', fxc2: '#c79bff', anim: 'wizard',
      extra(k) {
        const robe = k.mats.hoodie, star = k.m('#ffc928', '#7a5200'), beard = k.m('#f1f1f1'), staffM = k.m('#7a4a22');
        k.box(9, 8.6, 7, robe, 0, .3, 0);
        [[-3, 2.6], [2.4, 5.6], [-1.6, 6.8], [3, 1.6]].forEach(([x, y]) => k.box(.8, .8, .3, star, x, y, 3.55));
        k.box(14, .7, 13, robe, 0, 8.7, 0, k.head);
        const hat = new k.T.Group(); hat.position.set(0, 9.3, 0); hat.rotation.z = .12; hat.rotation.x = -.06; k.head.add(hat);
        [[9, 1.7], [7, 1.7], [5.2, 1.6], [3.6, 1.5], [2.2, 1.4]].forEach(([w, h], i) => k.box(w, h, w, robe, i * .45, i * 1.55, 0, hat));
        k.box(9.2, .8, 9.2, star, 0, .2, 0, hat);
        k.box(8.4, 3.2, 1.2, beard, 0, -3, 4.65, k.head);
        k.box(5.6, 3.4, 1.2, beard, 0, -6, 4.75, k.head);
        k.box(2.6, 2.4, 1.2, beard, 0, -8.2, 4.85, k.head);
        // посох у правій руці з магічним кристалом
        const staff = new k.T.Group(); staff.position.set(1.3, -4.9, 1.6); k.arms[1].add(staff);
        k.box(.9, 15, .9, staffM, 0, -3, 0, staff);
        k.box(1.3, 1.3, 1.3, star, 0, 11.4, 0, staff);
        const crys = new k.T.Mesh(new k.T.OctahedronGeometry(1.7, 0), new k.T.MeshStandardMaterial({ color: '#c9f6ff', emissive: '#3fd0ff', emissiveIntensity: 1.3, roughness: .1 }));
        crys.position.set(0, 13.6, 0); staff.add(crys);
        k.glow(staff, '#3fd0ff', 5.4, 0, 13.6, 0, { pulse: .5, sp: 4 });
        const orb = new k.T.Group(); orb.position.set(0, 13.6, 0); staff.add(orb);
        const spk = [];
        for (let i = 0; i < 10; i++) { const p = new k.T.Mesh(new k.T.OctahedronGeometry(.3, 0), new k.T.MeshBasicMaterial({ color: i % 2 ? '#8fe3ff' : '#ffffff', transparent: true })); orb.add(p); spk.push(p); }
        k.tick(t => {
          crys.rotation.y = t * 1.6; crys.material.emissiveIntensity = 1.1 + Math.sin(t * 4) * .5;
          spk.forEach((p, i) => { const a = t * 2.2 + i / spk.length * Math.PI * 2, r = 2.2 + Math.sin(t * 3 + i) * .5; p.position.set(Math.cos(a) * r, Math.sin(t * 2 + i) * 1.4, Math.sin(a) * r); p.rotation.set(t * 3, t * 2, 0); p.material.opacity = .55 + .45 * Math.sin(t * 5 + i); });
        });
      } },
    'costume-kawaii': { name: 'Аніме-няшка', c: ['#ffb3d6', '#ffffff', '#ff7eb9'], glow: '#ff8fd0', phones: false, fx: 'rare', fxc: '#ff8cc6', fxs: 'heart', fxc2: '#ffd0e8', anim: 'kawaii',
      extra(k) {
        const pink = k.m('#ff4fa0'), soft = k.m('#ffd6ea'), white = k.m('#ffffff');
        // котячі вушка
        [-1, 1].forEach(sx => {
          k.box(2.8, 1.4, 2.2, 'hoodie', sx * 3.4, 9, 0, k.head);
          k.box(2, 1.2, 1.8, 'hoodie', sx * 3.4, 10.4, 0, k.head);
          k.box(1.1, 1, 1.3, 'hoodie', sx * 3.4, 11.6, 0, k.head);
          k.box(1.5, 1.8, .3, soft, sx * 3.4, 9.3, 1.12, k.head);
        });
        // великий бант
        const bow = new k.T.Group(); bow.position.set(0, 10.1, 3.9); bow.scale.setScalar(1.35); k.head.add(bow);
        k.box(1.3, 1.3, 1.1, pink, 0, -.65, 0, bow);
        const wl = k.box(2.4, 2, .9, pink, -1.6, -1, 0, bow); wl.rotation.z = .25;
        const wr = k.box(2.4, 2, .9, pink, 1.6, -1, 0, bow); wr.rotation.z = -.25;
        k.tick(t => { bow.rotation.z = Math.sin(t * 3) * .07; });
        // рум'янець на рамці екрана
        [-1, 1].forEach(sx => k.box(1.5, .55, .2, k.m('#ff7eb9', '#ff3d8e'), sx * 2.9, 1.0, 4.62, k.head));
        // спідничка-рюші
        k.box(9.4, .9, 7.4, white, 0, 3.5, 0);
        k.box(9.9, .55, 7.9, soft, 0, 3.15, 0);
        // сердечка, що злітають
        const H = ['.#.#.', '#####', '#####', '.###.', '..#..'], hs = [];
        for (let n = 0; n < 6; n++) {
          const g = new k.T.Group(), mat = new k.T.MeshBasicMaterial({ color: n % 2 ? '#ff5fa2' : '#ffb3d6', transparent: true });
          H.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '#') { const b = new k.T.Mesh(new k.T.BoxGeometry(.32, .32, .32), mat); b.position.set((x - 2) * .32, (4 - y) * .32, 0); g.add(b); } }));
          g.userData = { a: n / 6 * Math.PI * 2, off: n / 6 }; k.rig.add(g); hs.push(g);
        }
        k.tick(t => hs.forEach(g => { const u = g.userData, ph = (t * .28 + u.off) % 1; g.position.set(Math.cos(u.a + t * .4) * 8.5, 6 + ph * 16, Math.sin(u.a + t * .4) * 5); g.children[0].material.opacity = Math.sin(ph * Math.PI); g.rotation.y = Math.sin(t * 2 + u.a) * .5; }));
      } },
    'costume-kpop': { name: 'K-pop Айдол', c: ['#f3f0fb', '#9b7bff', '#ffffff'], glow: '#d7b8ff', phones: false, fx: 'epic', fxc: '#c9a7ff', fxs: 'star', fxc2: '#8ff0ff', anim: 'kpop',
      extra(k) {
        const hA = k.m('#c8b4ff'), hB = k.m('#9ff0dc'), dark = k.m('#2a2a30');
        // волосся: лавандове з м'ятним пасмом
        k.box(11.9, 1.7, 9.9, hA, 0, 8.6, -.1, k.head);
        k.box(11.9, 6.2, 1.4, hA, 0, 2.9, -4.95, k.head);
        [-1, 1].forEach(sx => { k.box(1.2, 6, 7.4, hA, sx * 6.05, 3.2, -1, k.head); k.box(1.2, 6.4, 1.6, sx < 0 ? hB : hA, sx * 6.05, .6, 3.6, k.head); });
        k.box(1.3, 1.8, 10, hB, -2.6, 8.6, -.1, k.head);
        [[-3.6, -2.2, .18, hA, 1.2], [-.6, -2.6, -.1, hA, 1.6], [2.6, -2, -.22, hA, 1.3], [-2.2, 1.2, .1, hB, 1], [1.2, 1.6, -.15, hA, 1.2], [3.9, .6, -.3, hA, .9]]
          .forEach(([x, z, r, m, h]) => { const b = k.box(3.3, h, 3.2, m, x, 10, z, k.head); b.rotation.z = r; });
        [[-4.1, hA, -.25], [-1.9, hB, -.2], [.3, hA, -.15], [2.5, hA, -.1], [4.4, hB, -.05]].forEach(([x, m, r]) => { const b = k.box(2.4, 1.5, .9, m, x, 7.75, 4.85, k.head); b.rotation.z = r; });
        // гарнітура-мікрофон
        k.box(.35, .35, 4.6, dark, 5.95, 2.3, 2.2, k.head);
        k.box(2.2, .35, .35, dark, 4.9, 2.3, 4.5, k.head);
        k.box(.8, .8, .8, k.m('#3a3a44', '#6b4bff'), 3.6, 1.95, 4.6, k.head);
        // сценічний піджак: лацкани й блискітки
        [-1, 1].forEach(sx => k.box(.6, 4.6, .3, 'accent', sx * 1.7, 4.4, 3.05));
        const seq = k.m('#e7dcff', '#b48cff');
        [[-3, 7.6], [2.9, 6.4], [-2.6, 5.2], [3.1, 8.3], [0, 8.6]].forEach(([x, y]) => k.box(.45, .45, .2, seq, x, y, 3.08));
      } },
    'costume-rock': { name: 'Неформал', c: ['#1d1d24', '#e0245e', '#111114'], glow: '#ff3d7f', phones: false, fx: 'rare', fxc: '#ff3d7f', fxs: 'ember', fxc2: '#ffb020', anim: 'rock',
      extra(k) {
        const hair = k.m('#d4145a'), black = k.m('#16161b');
        const silver = new k.T.MeshStandardMaterial({ color: '#dfe3ea', metalness: .9, roughness: .25 });
        // малинове волосся з довгим чубчиком на один бік
        k.box(11.9, 1.9, 9.9, hair, 0, 8.6, -.1, k.head);
        k.box(11.9, 8.6, 1.4, hair, 0, -.4, -4.95, k.head);
        k.box(1.3, 8.4, 9, hair, -6.05, .2, -.25, k.head);
        k.box(1.3, 1.95, 10, black, 3.2, 8.6, -.1, k.head);
        [[-3.8, -2, .35], [-1.6, .6, .15], [.6, -2.4, -.1], [2.4, 1, -.3], [-.4, 2.6, .05], [3.8, -1.2, -.45]].forEach(([x, z, r], i) => {
          const sp = k.box(1.6, 2.6, 1.6, hair, x, 10.2, z, k.head); sp.rotation.z = r; sp.rotation.x = z * .06;
          k.box(.9, .9, .9, i % 2 ? black : hair, x - r * 2.2, 12.4, z, k.head).rotation.z = r;
        });
        const f1 = k.box(5.4, 1.7, .9, hair, -2.4, 7.5, 4.85, k.head); f1.rotation.z = .12;
        k.box(2.2, 1.8, .9, hair, -4.2, 5.9, 4.85, k.head);
        k.box(1.2, 1.4, .9, hair, -4.7, 4.5, 4.85, k.head);
        // пірсинг: гвоздики та кільце у вусі, гвоздик на рамці
        [[6.4, 1.6], [5.6, 2.2]].forEach(([y, z]) => k.box(.38, .38, .38, silver, 5.68, y, z, k.head));
        const ring = new k.T.Mesh(new k.T.TorusGeometry(.5, .13, 8, 20), silver); ring.position.set(5.75, 4.4, 2.3); ring.rotation.y = Math.PI / 2; k.head.add(ring);
        k.box(.35, .35, .3, silver, 3.9, 7.3, 4.62, k.head);
        // пояс із заклепками і ланцюжок
        k.box(8.4, .6, 6.4, black, 0, 4.15, 0);
        [-3, -1.5, 0, 1.5, 3].forEach(x => k.box(.42, .42, .25, silver, x, 4.22, 3.22));
        for (let i = 0; i < 7; i++) { const a = i / 6 * Math.PI; k.box(.32, .32, .32, silver, 2.2 + Math.sin(a) * .2 + i * .25, 4.0 - Math.sin(a) * 1.1, 3.3); }
        // шипи на плечах
        k.arms.forEach(a => [-.55, .55].forEach(z => { const sp = new k.T.Mesh(new k.T.ConeGeometry(.42, 1.1, 4), silver); sp.position.set(0, .5, z); sp.castShadow = true; a.add(sp); }));
      } }
  };

  /* Ефекти рідкісності. rare — світло під ногами й частинки; epic — + кільце, сяйво за спиною; legend — + руни, стовп світла й дві комети.
     Тема частинок — fxs у костюмі: sh форма, mv рух (див. PF і PV), c2 другий колір. */
  const FXS = {
    spark: { sh: 0 }, ember: { sh: 7, sp: .24 }, pixel: { sh: 2, sp: .2, size: .8 }, heart: { sh: 3, sp: .13 }, star: { sh: 4, sp: .12 }, bubble: { sh: 5, sp: .12, size: 1.05 }, snow: { sh: 1, mv: 1, sp: .09, size: 1 },
    ice: { sh: 1, mv: 1, sp: .08, size: .95, ring: 3, mist: '#bfeaff' }, magic: { sh: 0, sp: .14 }
  };
  function addFx(T, root, kind, color, ticks, cos) {
    if (!T.ShaderMaterial) return;
    const g = new T.Group(); root.add(g);
    const f = FXS[cos.fxs] || FXS.spark, c2 = cos.fxc2 || '#ffffff', big = kind !== 'rare', leg = kind === 'legend';
    floorFx(T, g, color, c2, f.ring || (leg ? 2 : big ? 1 : 0), ticks);
    if (big) aura(T, g, color, T.hd ? (leg ? .5 : .42) : .5, ticks);
    swarm(T, g, { n: leg ? 34 : big ? 28 : 18, mv: f.mv, sh: f.sh, c: color, c2, size: (f.size || .95) * (leg ? 1.1 : 1), sp: f.sp }, ticks);
    if (f.mist) swarm(T, g, { n: 14, mv: 3, sh: 6, c: f.mist, c2: '#ffffff', size: 5, k: .5, order: 3 }, ticks);
    if (leg) { shaft(T, g, color, ticks); swarm(T, g, { n: 70, mv: 2, sh: 0, c: color, c2: '#ffffff', size: 1.5, R: 8.6 }, ticks); }
  }

  function build(T, opts) {
    const o = norm(opts);
    const cos = COSTUMES[o.costume] || null;
    const root = new T.Group(), rig = new T.Group(); root.add(rig);
    const mats = {
      hoodie: new T.MeshStandardMaterial({ color: cos ? cos.c[0] : hex(o.hoodie), roughness: .62, flatShading: true }),
      accent: new T.MeshStandardMaterial({ color: cos ? cos.c[1] : hex(o.accent), roughness: .55, flatShading: true }),
      shoes: new T.MeshStandardMaterial({ color: cos ? cos.c[2] : hex(o.shoes), roughness: .5, flatShading: true }),
      base: new T.MeshStandardMaterial({ color: ANTHRACITE, roughness: .7, flatShading: true }),
      sole: new T.MeshStandardMaterial({ color: '#f4f4f4', roughness: .6, flatShading: true })
    };
    const box = (w, h, d, m, x, y, z, par) => {
      const b = new T.Mesh(new T.BoxGeometry(w, h, d), typeof m === 'string' ? mats[m] : m);
      b.position.set(x, y + h / 2, z); b.castShadow = true; b.receiveShadow = true;
      (par || rig).add(b); return b;
    };
    // ноги та взуття
    [-1.9, 1.9].forEach(x => {
      box(3, .6, 4.2, 'sole', x, 0, .5);
      box(3, 1.4, 4, 'shoes', x, .6, .45);
      box(2.4, 2.2, 2.4, 'base', x, 2, 0);
    });
    // тулуб-худі
    box(8, 5.2, 6, 'hoodie', 0, 4.2, 0);
    const plain = !!(cos && cos.plain);               // plain — костюм без деталей худі
    if (!plain) {
      box(8.2, .8, 6.2, 'accent', 0, 5.2, 0);
      box(8.2, .8, 6.2, 'accent', 0, 6.6, 0);
      box(4.6, 1.6, .5, 'hoodie', 0, 4.9, 3.1);       // кишеня-кенгуру
      box(4.8, .3, .55, 'accent', 0, 6.5, 3.1);
    }
    // руки
    const arms = [-1, 1].map(sx => {
      const a = new T.Group(); a.position.set(sx * 4.9, 9, 0); rig.add(a);
      box(1.8, 3.8, 2.2, 'hoodie', 0, -3.8, 0, a);
      if (!plain) box(1.9, .6, 2.3, 'accent', 0, -3.4, 0, a);
      box(1.5, 1.1, 1.8, 'base', 0, -4.9, 0, a);
      return a;
    });
    // голова в капюшоні
    const head = new T.Group(); head.position.set(0, 9.4, 0); rig.add(head);
    box(11, 9, 9, 'hoodie', 0, 0, 0, head);
    box(9.4, 7.4, .6, 'base', 0, .8, 4.3, head);       // рамка обличчя
    const faceC = document.createElement('canvas');
    const glow = cos && cos.glow, cface = cos && cos.face;
    const tex = new T.CanvasTexture(faceCanvas(faceC, o.emotion, false, glow, cface));
    tex.minFilter = T.LinearFilter;
    const screen = new T.Mesh(new T.PlaneGeometry(7.6, 5.6),
      new T.MeshBasicMaterial({ map: tex }));
    screen.position.set(0, 4.6, 4.62); head.add(screen);
    if (!plain) {
      box(.5, 1.6, .5, 'accent', -1.6, -1.2, 4.3, head); // зав'язки капюшона
      box(.5, 1.3, .5, 'accent', 1.6, -.9, 4.3, head);
    }
    // навушники
    if (!cos || cos.phones !== false) {
      [-1, 1].forEach(sx => {
        box(1.2, 3.6, 3.6, 'base', sx * 6.1, 2.4, 0, head);
        box(.9, 4.2, 1.3, 'accent', sx * 6.1, 6, 0, head);
      });
      box(13.1, 1, 1.3, 'accent', 0, 10.2, 0, head);
    }
    const ticks = [];
    if (cos) {
      const cache = {};
      const m = (c, em) => cache[c + (em || '')] || (cache[c + (em || '')] = new T.MeshStandardMaterial({ color: c, roughness: .55, flatShading: true, emissive: em || '#000000', emissiveIntensity: em ? .25 : 0 }));
      const sh = {}, fx = !!T.ShaderMaterial;
      cos.extra({ T, box, head, rig, mats, m, arms, tick: f => ticks.push(f),
        ice: (q, i) => iceMat(T, q, i, sh), swarm: (par, i) => swarm(T, par, i, ticks),
        glow: (par, c, size, x, y, z, i) => fx ? glowAt(T, par, c, size, x, y, z, i, ticks) : null });
      if (sh.t) ticks.push(t => { sh.t.value = t; });
      if (cos.fx) addFx(T, root, cos.fx, cos.fxc || '#ffffff', ticks, cos);
    }
    // ефект навколо робота (robot-new.js → EFX), працює з будь-яким костюмом
    const efx = o.effect && window.In4Robot && In4Robot.EFFECTS && In4Robot.EFFECTS[o.effect];
    if (efx) {
      const c2 = {}, em = (c, e) => c2[c + (e || '')] || (c2[c + (e || '')] = new T.MeshStandardMaterial({ color: c, roughness: .4, flatShading: false, emissive: e || '#000000', emissiveIntensity: e ? .3 : 0 }));
      const f = efx.build({ T, box, root, rig, head, m: em, swarm: (par, i) => T.ShaderMaterial && swarm(T, par, i, ticks), glow: (par, c, size, x, y, z, i) => T.ShaderMaterial ? glowAt(T, par, c, size, x, y, z, i, ticks) : null });
      if (f) ticks.push(f);
    }
    const anim = cos && cos.anim;
    let fr = null;                                      // кадр анімованої емоції

    return {
      root, rig, head, arms, mats, screen, tex, faceC, o,
      cos: o.costume || null, efx: o.effect || null,
      tick(t) { ticks.forEach(f => f(t)); },
      /* рухи для дошки пошани: name, p — від 0 до 1 */
      act(name, p) {
        const e = Math.sin(p * Math.PI), a = arms, sm = p * p * (3 - 2 * p);
        if (name === 'combo') { const n = Math.floor(p * 4), k = Math.sin((p * 4 % 1) * Math.PI), i = n % 2; a[i].rotation.x = -1.6 * k; a[1 - i].rotation.x = -.7; a[i].rotation.z = 0; rig.rotation.y = (i ? -.45 : .45) * k; rig.position.z = 2.2 * k; rig.position.y = .5 * k; head.rotation.z = 0; }
        else if (name === 'upper') { const c = p < .35 ? Math.sin(p / .35 * Math.PI) : 0, u = p < .35 ? 0 : Math.sin((p - .35) / .65 * Math.PI); rig.scale.y = 1 - c * .14; rig.position.y = u * 5; a[1].rotation.x = .5 * c - 2.9 * Math.min(1, u * 1.6); a[1].rotation.z = 0; a[0].rotation.x = -.7; rig.rotation.y = u * .6; }
        else if (name === 'spin') { rig.rotation.y = sm * Math.PI * 4; a[0].rotation.x = a[1].rotation.x = 0; a[0].rotation.z = -1.45 * e; a[1].rotation.z = 1.45 * e; rig.position.y = e * 1.6; }
        else if (name === 'jump') { rig.position.y = Math.abs(Math.sin(p * Math.PI * 2)) * 4.2; a[0].rotation.x = a[1].rotation.x = 0; a[0].rotation.z = -2.6 * Math.min(1, e * 2); a[1].rotation.z = 2.6 * Math.min(1, e * 2); }
        else if (name === 'wave') { a[1].rotation.x = 0; a[1].rotation.z = Math.min(1, e * 2.4) * (2.35 + Math.sin(p * 34) * .32); head.rotation.z = -.1 * e; rig.rotation.y = .12 * e; }
        else if (name === 'flex') { const k = Math.min(1, e * 2); a[0].rotation.x = a[1].rotation.x = 0; a[0].rotation.z = -1.7 * k; a[1].rotation.z = 1.7 * k; rig.rotation.z = Math.sin(p * Math.PI * 6) * .09 * k; rig.position.y = Math.abs(Math.sin(p * Math.PI * 6)) * .7 * k; }
      },
      pose(t, waving) {
        rig.rotation.y = 0; rig.position.z = 0; rig.scale.y = 1;
        rig.position.y = Math.abs(Math.sin(t * 2.2)) * .35;
        head.rotation.z = Math.sin(t * 1.1) * .04;
        rig.rotation.z = 0; arms[0].rotation.z = 0; arms[1].rotation.z = 0;
        if (anim === 'zombie') {
          arms[0].rotation.x = -1.45 + Math.sin(t * 2) * .12; arms[1].rotation.x = -1.45 - Math.sin(t * 2) * .12;
          rig.rotation.z = Math.sin(t * 1.4) * .07; head.rotation.z = .12 + Math.sin(t * 1.4) * .08; rig.position.y = Math.abs(Math.sin(t * 1.4)) * .2;
        } else if (anim === '67') {
          const a = Math.sin(t * 7);
          arms[0].rotation.x = -1.25 + a * .45; arms[1].rotation.x = -1.25 - a * .45;
          rig.rotation.z = a * .04;
        } else if (anim === 'kawaii') {
          const c = Math.max(0, Math.sin(t * 1.3));
          arms[0].rotation.x = -.4 - c * 1.9; arms[1].rotation.x = -.4 - c * 1.9;
          arms[0].rotation.z = -c * .55; arms[1].rotation.z = c * .55;
          head.rotation.z = Math.sin(t * 1.6) * .14; rig.position.y = Math.abs(Math.sin(t * 2.6)) * .45;
        } else if (anim === 'kpop') {
          const ph = Math.floor(t * 1.4) % 4, e = Math.sin((t * 1.4 % 1) * Math.PI);
          if (ph === 0 || ph === 2) { arms[0].rotation.x = -2.9; arms[1].rotation.x = -2.9; arms[0].rotation.z = -.45; arms[1].rotation.z = .45; }
          else if (ph === 1) { arms[1].rotation.x = -1.5 - e * .3; arms[0].rotation.x = .2; arms[1].rotation.z = .3; }
          else { arms[0].rotation.x = -1.5 - e * .3; arms[1].rotation.x = .2; arms[0].rotation.z = -.3; }
          rig.rotation.z = Math.sin(t * 2.8) * .06; rig.position.y = Math.abs(Math.sin(t * 4.4)) * .5;
        } else if (anim === 'rock') {
          head.rotation.x = Math.max(0, Math.sin(t * 6)) * .16;
          arms[1].rotation.x = -2.8 + Math.sin(t * 6) * .12; arms[1].rotation.z = .25;
          arms[0].rotation.x = Math.sin(t * 3) * .15; rig.position.y = Math.max(0, Math.sin(t * 6)) * .3;
        } else if (typeof anim === 'function') {
          anim(t, { rig, head, arms });
        } else if (anim === 'wizard') {
          arms[0].rotation.x = Math.sin(t * 2.2) * .1; arms[1].rotation.x = -.15 + Math.sin(t * 1.3) * .05;
        } else {
          arms[0].rotation.x = Math.sin(t * 2.2) * .12; arms[1].rotation.x = -Math.sin(t * 2.2) * .12;
        }
        if (waving && anim !== 'wizard') arms[1].rotation.z = .6 + Math.sin(t * 14) * .35;
        const e = E[this.o.emotion];
        if (e && e.n > 1 && !cface && !this.still) { const f = Math.floor(t * (e.fps || 6)) % e.n; if (f !== fr) { fr = f; this.face(false); } }
        this.tick(t);
      },
      set(n) {
        Object.assign(this.o, n || {}); fr = null;
        if (!cos) ['hoodie', 'accent', 'shoes'].forEach(k => mats[k].color.set(hex(this.o[k])));
        this.face(false);
      },
      face(blink) { faceCanvas(faceC, this.o.emotion, blink, glow, cface, fr); tex.needsUpdate = true; }
    };
  }

  function scene(T, w, h, transparent, lite) {
    const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: !!transparent });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lite ? 1.25 : 2));
    renderer.setSize(w, h, false);
    renderer.shadowMap.enabled = !lite; renderer.shadowMap.type = T.PCFSoftShadowMap;
    const sc = new T.Scene();
    const cam = new T.OrthographicCamera(-12, 12, 12, -12, -100, 200);
    sc.add(new T.HemisphereLight(0xffffff, 0x8892b0, .85));
    const sun = new T.DirectionalLight(0xffffff, .75);
    sun.position.set(12, 30, 18); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 80 });
    sc.add(sun);
    const fill = new T.DirectionalLight(0xb9c6ff, .35); fill.position.set(-20, 10, 10); sc.add(fill);
    const ground = new T.Mesh(new T.CircleGeometry(9, 40), new T.ShadowMaterial({ opacity: .18 }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; sc.add(ground);
    return { renderer, sc, cam };
  }

  function frame(cam, w, h, ang, zoom) {
    const a = w / h, half = 16 / (zoom || 1);
    if (a >= 1) { cam.left = -half * a; cam.right = half * a; cam.top = half; cam.bottom = -half; }
    else { cam.left = -half; cam.right = half; cam.top = half / a; cam.bottom = -half / a; }
    const r = 40, el = .42;
    cam.position.set(Math.sin(ang) * Math.cos(el) * r, 10 + Math.sin(el) * r, Math.cos(ang) * Math.cos(el) * r);
    cam.lookAt(0, 10, 0);
    cam.updateProjectionMatrix();
  }

  /* x: { show: ['combo','wave'…] — рухи по колу, delay: с, zoom, fps } */
  const ACT_S = { combo: 1.5, upper: 1.2, spin: 1.3, jump: 1.3, wave: 1.9, flex: 1.7 };
  function mount(el, opts, x) {
    x = x || {};
    const T = window.THREE;
    if (!T) throw new Error('THREE не завантажено');
    const w = el.clientWidth || 300, h = el.clientHeight || 300;
    const { renderer, sc, cam } = scene(T, w, h, false, x.lite);
    renderer.domElement.style.cssText = 'width:100%;height:100%;display:block;touch-action:pan-y;cursor:grab';
    el.appendChild(renderer.domElement);
    let bot = build(T, opts); sc.add(bot.root);
    const swap = o => { const n = Object.assign({}, bot.o, o); sc.remove(bot.root); bot = build(T, n); sc.add(bot.root); };
    let ang = .62, target = .62, drag = null, alive = true, nextBlink = 0, blinkUntil = 0, wave = 0;
    frame(cam, w, h, ang, x.zoom);
    const cv = renderer.domElement;
    let vel = 0, lt = 0; const K = () => Math.PI * 1.25 / Math.max(220, Math.min(560, el.clientWidth));
    cv.addEventListener('pointerdown', e => { if (drag) return; vel = 0; target = ang; drag = { id: e.pointerId, x: e.clientX, h: [[e.timeStamp, e.clientX]] }; cv.style.cursor = 'grabbing'; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; target -= (e.clientX - drag.x) * K(); drag.x = e.clientX; drag.h.push([e.timeStamp, e.clientX]); while (drag.h.length > 2 && e.timeStamp - drag.h[0][0] > 90) drag.h.shift(); });
    // інерція: швидкість свайпу переходить в оберт, що плавно згасає
    const up = e => { if (!drag || e.pointerId !== drag.id) return; const h = drag.h, a = h[0], b = h[h.length - 1], d = b[0] - a[0]; drag = null; cv.style.cursor = 'grab'; if (!reduce && d > 0 && e.timeStamp - b[0] < 70) vel = -Math.max(-.013, Math.min(.013, (b[1] - a[1]) / d * K())); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    const ro = new ResizeObserver(() => { const W = el.clientWidth, H = el.clientHeight; if (W && H) { renderer.setSize(W, H, false); frame(cam, W, H, ang, x.zoom); } });
    ro.observe(el);
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // рухи по колу; поза екраном сцена не малюється; fps обмежує навантаження на слабких ПК
    let vis = true, lastN = 0, mv = null, mi = 0, next = performance.now() + (x.delay == null ? 1 : x.delay) * 1000;
    const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => { vis = es[es.length - 1].isIntersecting; }) : null; if (io) io.observe(el);
    const loop = n => {
      if (!alive) return;
      requestAnimationFrame(loop);
      if (!vis || (x.fps && n - lastN < 1000 / x.fps - 2)) return;
      lastN = n;
      const t = n / 1000;
      const dt = Math.min(100, n - (lt || n)); lt = n; if (!drag && vel) { target += vel * dt; vel *= Math.exp(-dt / 430); if (Math.abs(vel) < .00004) vel = 0; }
      ang += (target - ang) * (1 - Math.exp(-dt / (drag ? 28 : 90)));
      if (!reduce) {
        bot.pose(t, wave > n);
        if (x.show && !mv && n > next) mv = { a: x.show[mi++ % x.show.length], t: n };
        if (mv) { const p = (n - mv.t) / 1000 / ACT_S[mv.a]; if (p >= 1) { mv = null; next = n + 900 + Math.random() * 900; } else bot.act(mv.a, Math.max(0, p)); }
        if (n > nextBlink && !COSTUMES[bot.cos]?.face && ['normal', 'happy', 'wow'].includes(bot.o.emotion)) { blinkUntil = n + 130; nextBlink = n + 2600 + Math.random() * 2400; bot.face(true); }
        if (blinkUntil && n > blinkUntil) { blinkUntil = 0; bot.face(false); }
      }
      frame(cam, cv.width, cv.height, ang, x.zoom);
      renderer.render(sc, cam);
    };
    requestAnimationFrame(loop);
    return {
      set(o) { if (o && (('costume' in o && (o.costume || null) !== bot.cos) || ('effect' in o && (o.effect || null) !== bot.efx))) swap(o); else bot.set(o); },
      get() { return Object.assign({}, bot.o); },
      wave() { wave = performance.now() + 1200; },
      spin() { target += Math.PI * 2; },
      act(a) { if (ACT_S[a] && !reduce) mv = { a, t: performance.now() }; },
      destroy() { alive = false; ro.disconnect(); io && io.disconnect(); renderer.dispose(); renderer.forceContextLoss && renderer.forceContextLoss(); cv.remove(); }
    };
  }

  /* Одна спільна сцена для картинок (рейтинг, магазин) — без зайвих WebGL-контекстів */
  let shared = null;
  const cache = new Map();
  function snapshot(opts, size, ang) {
    const T = window.THREE; if (!T) return '';
    size = size || 200;
    const o = norm(opts), key = [o.hoodie, o.accent, o.shoes, o.emotion, o.costume || '', o.effect || '', size, ang || ''].join('|');
    if (cache.has(key)) return cache.get(key);
    if (!shared) { shared = scene(T, size, size, true); shared.bot = build(T, o); shared.sc.add(shared.bot.root); }
    shared.renderer.setPixelRatio(1); shared.renderer.setSize(size, size, false);
    if ((o.costume || null) !== shared.bot.cos || (o.effect || null) !== shared.bot.efx) { shared.sc.remove(shared.bot.root); shared.bot = build(T, o); shared.sc.add(shared.bot.root); }
    shared.bot.still = true; shared.bot.set(o); shared.bot.pose(1.15, false); frame(shared.cam, size, size, ang || .62);
    shared.renderer.render(shared.sc, shared.cam);
    const url = shared.renderer.domElement.toDataURL('image/png');
    cache.set(key, url);
    return url;
  }

  window.In4Robot = { COLORS, EMOTIONS: E, COSTUMES, mount, snapshot, needLevel, build,
    /* малює обличчя на canvas: для кнопок вибору емоції та попереднього перегляду */
    face: (c, emo, f, glow) => faceCanvas(c, emo, false, glow, null, f) };
})();
