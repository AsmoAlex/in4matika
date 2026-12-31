/* Обкладинка новорічного подарунка: два роботи лежать на горі Байтсів. Рендер — python3 studio/bake_gift.py */
import { THREE, V, sin, cos, PI, max, min, seed, phys, std, canvasTex, robot, relief, grp } from './kit.js';
import { environment } from './common.js';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

const F = 'Unbounded,"Arial Black",sans-serif', n1 = relief(5);
/* висота гори: широке плато, схили, купки */
const hill = (x, z) => { const r = Math.hypot(x / 34, z / 25), k = 1 - min(1, max(0, (r - .5) / .62)); return 15 * k * k * (3 - 2 * k) + (n1(x * .16 + 9, z * .16) - .5) * 3.2 * k; };
/* дві западини, щоб роботи лежали в монетах, а не над ними */
const LIE = [{ x: -8.7, z: 7.6, ry: .2 }, { x: 8.7, z: 7.6, ry: -.2 }];
const dip = (x, z) => LIE.reduce((s, l) => { const a = x - l.x, b = z - l.z, u = a * cos(l.ry) - b * sin(l.ry), w = a * sin(l.ry) + b * cos(l.ry) + 9; return s + 1.7 * Math.exp(-((u / 5.2) ** 4) - ((w / 10) ** 4)); }, 0);
const H = (x, z) => hill(x, z) - dip(x, z);

function coins(sc) {
  const R = 1.25, geo = new THREE.CylinderGeometry(R, R, .34, 36), rim = new THREE.TorusGeometry(R * .9, .1, 8, 36), rnd = seed(77);
  const face = canvasTex(256, 256, g => { g.fillStyle = '#ffc62e'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#e09a0c'; g.lineWidth = 7; g.beginPath(); g.arc(128, 128, 96, 0, 7); g.stroke(); g.fillStyle = '#a86400'; g.font = `900 138px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Б', 132, 136); g.fillRect(56, 146, 76, 12); });
  const gold = phys('#ffb91f', { metalness: .8, roughness: .27 }), fm = phys('#ffffff', { map: face, metalness: .62, roughness: .3 });
  const P = []; const put = (x, y, z, tilt) => P.push([x, y, z, (rnd() - .5) * tilt, rnd() * 6.283, (rnd() - .5) * tilt]);
  for (let lay = 0; lay < 4; lay++) for (let x = -42; x <= 42; x += 1.75) for (let z = -32; z <= 32; z += 1.75) { const a = x + (rnd() - .5) * 1.8, b = z + (rnd() - .5) * 1.8, h = H(a, b); if (Math.hypot(a / 39, b / 29) < 1) put(a, h - .75 + lay * .34, b, .95); }
  for (let i = 0; i < 260; i++) { const a = rnd() * 6.283, r = 1 + rnd() * .5; put(cos(a) * 39 * r, .2, sin(a) * 29 * r, .06); }
  const A = new THREE.InstancedMesh(geo, [gold, fm, fm], P.length), B = new THREE.InstancedMesh(rim, gold, P.length * 2), o = new THREE.Object3D(), q = new THREE.Object3D(); o.add(q);
  P.forEach((p, i) => { o.position.set(p[0], p[1], p[2]); const e = .7, nx = H(p[0] - e, p[2]) - H(p[0] + e, p[2]), nz = H(p[0], p[2] - e) - H(p[0], p[2] + e); o.rotation.set(p[3] + Math.atan(nz / (2 * e)) * -.8, p[4], p[5] + Math.atan(nx / (2 * e)) * -.8, 'XZY'); o.updateMatrix(); A.setMatrixAt(i, o.matrix); [1, -1].forEach((s, j) => { q.position.set(0, .16 * s, 0); q.rotation.set(PI / 2, 0, 0); q.updateMatrix(); B.setMatrixAt(i * 2 + j, new THREE.Matrix4().multiplyMatrices(o.matrix, q.matrix)); }); });
  [A, B].forEach(m => { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; sc.add(m); });
  const g = new THREE.PlaneGeometry(90, 70, 90, 70); g.rotateX(-PI / 2); const pp = g.attributes.position; for (let i = 0; i < pp.count; i++) pp.setY(i, H(pp.getX(i), pp.getZ(i)) - 1.3); g.computeVertexNormals(); sc.add(new THREE.Mesh(g, std('#7a4a00', { roughness: .8 })));
}

window.In4Gift = async (w, h, o = {}) => {
  const r = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(w, h, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
  const sc = new THREE.Scene(), BG = o.bg || '#2b46d8'; sc.background = new THREE.Color(BG);
  sc.environment = environment(r, { base: '#6f7fd0', tint: '#fff3dc', side: '#ffe0b0', side2: '#a9b8ff', k: 1 }).texture; sc.environmentIntensity = .62;
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), std(BG, { roughness: .75, envMapIntensity: .25 })); fl.rotation.x = -PI / 2; fl.receiveShadow = true; sc.add(fl);
  coins(sc);
  (o.bots || []).forEach((av, i) => {
    const l = LIE[i], b = robot(av); b.still = true; b.set({}); b.pose(1.15, false);
    // руки за головою, ноги трохи навхрест
    const P = (o.pose || [])[i] || {}; b.arms.forEach((a, j) => { const p = (P.arms || [])[j]; if (p) a.rotation.set(...p); });
    (P.legs || []).forEach((p, j) => b.legs && b.legs[j] && b.legs[j].rotation.set(...p)); if (P.head) b.head.rotation.set(...P.head);
    b.root.traverse(x => { if (x.userData.fx || x.isPoints || (x.isInstancedMesh && !x.frustumCulled) || (x.material && x.material.isShaderMaterial)) x.visible = false; });
    const g = grp(sc, l.x, 0, l.z, l.ry); b.root.rotation.set(-PI / 2 + (P.tilt ?? .1), 0, 0); b.root.position.set(0, hill(l.x, l.z - 9) + (P.up ?? 1.2), 0); g.add(b.root);
  });
  const key = new THREE.DirectionalLight('#fff0d6', 2.5), sky = new THREE.DirectionalLight('#cfd8ff', 1.1), rim = new THREE.DirectionalLight('#ff8fd0', .8), K = V(-34, 66, 30); rim.position.set(50, 20, -50);
  [key, sky].forEach(q => { q.castShadow = true; q.shadow.mapSize.setScalar(2048); Object.assign(q.shadow.camera, { left: -58, right: 58, top: 58, bottom: -58, near: 1, far: 190 }); q.shadow.camera.updateProjectionMatrix(); q.shadow.bias = -.0008; q.shadow.normalBias = .1; sc.add(q, q.target); }); sc.add(rim);
  const cam = new THREE.PerspectiveCamera(o.fov || 26, w / h, 5, 500), el = o.el || 1, d = o.d || 92, at = V(...(o.at || [0, 13, -2])); cam.position.set(0, at.y + sin(el) * d, at.z + cos(el) * d); cam.lookAt(at); cam.updateMatrixWorld();
  const T = () => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType }), cur = T(); let a = T(), b = T();
  const mix = new FullScreenQuad(new THREE.ShaderMaterial({ depthTest: false, uniforms: { A: { value: null }, B: { value: null }, k: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,1.,1.);}', fragmentShader: 'uniform sampler2D A,B;uniform float k;varying vec2 u;void main(){gl_FragColor=vec4(mix(texture2D(A,u).rgb,min(texture2D(B,u).rgb,vec3(9.)),k),1.);}' }));
  const f = (i, B) => { let s = 0, q = 1 / B; i++; while (i) { s += q * (i % B); i = Math.floor(i / B); q /= B; } return s; }, N = o.samples || 48;
  r.toneMapping = THREE.NoToneMapping;
  for (let i = 0; i < N; i++) {
    cam.setViewOffset(w, h, f(i, 2) - .5, f(i, 3) - .5, w, h); const e = Math.sqrt(f(i, 5)) * 9, E = f(i, 7) * 6.283; key.position.copy(K).add(V(cos(E) * e, 0, sin(E) * e)); const cz = .15 + .85 * f(i, 11), sr = Math.sqrt(1 - cz * cz), G = f(i, 13) * 6.283; sky.position.set(cos(G) * sr * 90, cz * 90, sin(G) * sr * 90);
    r.setRenderTarget(cur); r.clear(); r.render(sc, cam); mix.material.uniforms.A.value = a.texture; mix.material.uniforms.B.value = cur.texture; mix.material.uniforms.k.value = 1 / (i + 1); r.setRenderTarget(b); mix.render(r); [a, b] = [b, a];
  }
  const out = new FullScreenQuad(new THREE.ShaderMaterial({ depthTest: false, uniforms: { A: { value: a.texture } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,1.,1.);}', fragmentShader: 'uniform sampler2D A;varying vec2 u;void main(){gl_FragColor=vec4(texture2D(A,u).rgb,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
  r.setRenderTarget(null); r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = o.expo || 1; out.render(r); return r.domElement.toDataURL('image/png');
};
