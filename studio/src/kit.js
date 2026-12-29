/* in4 студія — матеріали, геометрія, робот і дзеркальна підлога */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export { THREE, RoundedBoxGeometry, mergeGeometries };
export const TAU = Math.PI * 2, { sin, cos, PI, abs, floor, max, min, sqrt } = Math;
/* стабільна випадковість: сцена щоразу однакова */
export const seed = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .6, ...o });
export const phys = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: .35, clearcoat: .6, clearcoatRoughness: .2, ...o });
export const emi = (color, k = 2) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k) });
export const add = (par, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); const s = !m.isMeshBasicMaterial && !m.transparent; o.castShadow = s; o.receiveShadow = s; par.add(o); return o; };
export const grp = (par, x = 0, y = 0, z = 0, ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; par.add(g); return g; };
const boxes = new Map();
export const rb = (w, h, d, r = .15) => { r = min(r, w * .45, h * .45, d * .45); const k = [w, h, d, r].join(); if (!boxes.has(k)) boxes.set(k, new RoundedBoxGeometry(w, h, d, 2, r)); return boxes.get(k); };
export const box = (par, w, h, d, m, x, y, z, r, ry) => add(par, rb(w, h, d, r), m, x, y + h / 2, z, 0, ry || 0);
export const cyl = (r1, r2, h, n = 28) => new THREE.CylinderGeometry(r1, r2, h, n);
export function canvasTex(w, h, draw, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (!o.data) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (o.rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...o.rep); } return t;
}
let gt; export function halo(par, color, size, k, x, y, z) {
  gt = gt || canvasTex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.2, 'rgba(255,255,255,.42)'); r.addColorStop(.5, 'rgba(255,255,255,.1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: gt, color: new THREE.Color(color).multiplyScalar(k), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.scale.set(size, size, 1); s.position.set(x, y, z); par.add(s); return s;
}
export const noise2 = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+vec2(17.1,9.2);a*=.5;}return s;}`;
/* висота рельєфу на JS */
export function relief(sd) { const r = seed(sd), n = 64, a = Array.from({ length: n * n }, r), g = (x, y) => a[((y % n + n) % n) * n + ((x % n + n) % n)];
  const v = (x, y) => { const i = floor(x), j = floor(y); let f = x - i, q = y - j; f = f * f * (3 - 2 * f); q = q * q * (3 - 2 * q); return (g(i, j) * (1 - f) + g(i + 1, j) * f) * (1 - q) + (g(i, j + 1) * (1 - f) + g(i + 1, j + 1) * f) * q; };
  return (x, y, o = 4) => { let s = 0, k = .5; while (o--) { s += k * v(x, y); x = x * 2.03 + 5; y = y * 2.03 + 9; k *= .5; } return s; }; }

/* ---------- робот: та сама модель з robot.js, але зі скругленими гранями й «пластиком» ---------- */
let LITE = false; // полегшений робот для рейтингу: менше граней, без шару лаку
class RBox { constructor(w, h, d) { return min(w, h, d) < (LITE ? .5 : .16) ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, LITE ? 1 : 2, min(.3, min(w, h, d) * .24)); } }
class RCone { constructor(...a) { const g = new THREE.ConeGeometry(...a); if ((a[2] || 32) > 6) return g; const n = g.toNonIndexed(); n.computeVertexNormals(); return n; } }
const T = { BoxGeometry: RBox, ConeGeometry: RCone, hd: true };
['BufferAttribute', 'BufferGeometry', 'CanvasTexture', 'CircleGeometry', 'Color', 'CylinderGeometry', 'DoubleSide', 'Group', 'LinearFilter', 'Mesh', 'MeshBasicMaterial', 'OctahedronGeometry', 'PlaneGeometry', 'RepeatWrapping', 'RingGeometry', 'ShaderMaterial', 'SphereGeometry', 'TorusGeometry'].forEach(k => T[k] = THREE[k]);
T.MeshStandardMaterial = class { constructor(p) { const m = new THREE[LITE ? 'MeshStandardMaterial' : 'MeshPhysicalMaterial']({ ...p, flatShading: false }), metal = (p.metalness || 0) > .3; m.roughness = metal ? .24 : min(.46, (p.roughness ?? .6) * .75); if (metal) m.metalness = .9; else if (LITE) m.roughness = min(.38, m.roughness); else { m.clearcoat = .55; m.clearcoatRoughness = .22; } return m; } };
export function robot(av, lite) {
  LITE = T.direct = !!lite; let b; try { b = window.In4Robot.build(T, av); } finally { LITE = T.direct = false; } b.tex.colorSpace = THREE.SRGBColorSpace; b.tex.anisotropy = 8;
  b.screen.material.color.setScalar(1.5); b.screen.castShadow = false;
  // скло екрана: справжній відблиск софтбоксів
  if (!lite) { const gl = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 5.6), new THREE.MeshPhysicalMaterial({ color: '#000', roughness: .12, metalness: 0, transparent: true, opacity: .12, clearcoat: 1, clearcoatRoughness: .05, depthWrite: false, envMapIntensity: 1.6 })); gl.position.copy(b.screen.position); gl.position.z += .03; b.head.add(gl); }
  // неон і лампочки яскравіші за білий папір: їх підхоплює світіння
  const lit = new Set(); b.root.traverse(o => {
    if (o.isMesh && o.material.isMeshBasicMaterial) { o.castShadow = false; if (o !== b.screen && !lit.has(o.material)) { lit.add(o.material); if (!o.material.transparent) o.material.color.multiplyScalar(1.5); } if (o !== b.screen && !o.material.map) { o.material.toneMapped = true; } } });
  return b;
}
export function dispose(o) { o.traverse(x => { if (x.geometry && ![...boxes.values()].includes(x.geometry)) x.geometry.dispose(); const m = x.material; if (m) [].concat(m).forEach(q => { for (const k in q) { const v = q[k]; if (v && v.isTexture && v !== gt) v.dispose(); } if (q.iceU) q.iceU.iX.value.dispose(); q.dispose(); }); if (x.isInstancedMesh) x.dispose(); if (x.shadow && x.shadow.map) x.shadow.dispose(); }); }

/* ---------- глянцева підлога: дзеркальний прохід, розмитий за шорсткістю ---------- */
export class Mirror {
  constructor(size) { this.rt = new THREE.WebGLRenderTarget(size, size, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); this.cam = new THREE.PerspectiveCamera(); this.u = { tRef: { value: this.rt.texture }, mRef: { value: new THREE.Matrix4() }, jit: { value: new THREE.Vector2() }, blur: { value: 1 } }; this.meshes = []; this.clip = [new THREE.Plane(V(0, 1, 0), -.02)]; }
  /* k — сила, rough — розмиття 0…1, bump — нерівності, mask — GLSL-вираз 0…1 від vWp */
  apply(m, { k = .6, rough = .3, f0 = .25, mask = '1.', bump = 0 } = {}) {
    m.onBeforeCompile = s => { Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 mRef;varying vec4 vRef;varying vec3 vWp;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvec4 wpR=modelMatrix*vec4(transformed,1.);vWp=wpR.xyz;vRef=mRef*wpR;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D tRef;uniform vec2 jit;uniform float blur;varying vec4 vRef;varying vec3 vWp;\n${noise2}`)
        .replace('#include <opaque_fragment>', `{vec2 q=vRef.xy/vRef.w;vec2 nb=vec2(vn(vWp.xz*1.7),vn(vWp.zx*1.7+31.))-.5;q+=nb*${bump.toFixed(3)}+jit*${rough.toFixed(3)}*.05;float lod=${(rough * 7).toFixed(2)}*blur;vec3 rf=vec3(0.);float r=${rough.toFixed(3)}*.012*blur;
          for(int i=0;i<8;i++){float a=float(i)*2.399;rf+=textureLod(tRef,q+vec2(cos(a),sin(a))*r*sqrt(float(i)+.5),lod).rgb;}rf/=8.;
          float fr=${f0.toFixed(3)}+(1.-${f0.toFixed(3)})*pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),4.);outgoingLight+=min(rf,vec3(6.))*fr*${k.toFixed(3)}*(${mask});}\n#include <opaque_fragment>`); };
    m.customProgramCacheKey = () => 'mir' + [k, rough, f0, mask, bump].join(); return m;
  }
  add(mesh) { this.meshes.push(mesh); return mesh; }
  render(r, scene, cam) {
    if (!this.meshes.length) return; const c = this.cam, p = cam.getWorldPosition(V()), d = cam.getWorldDirection(V());
    c.position.set(p.x, -p.y, p.z); c.up.set(0, -1, 0); c.lookAt(p.x + d.x, -(p.y + d.y), p.z + d.z); c.projectionMatrix.copy(cam.projectionMatrix); c.projectionMatrixInverse.copy(cam.projectionMatrixInverse); c.updateMatrixWorld();
    // відбиття дає дзеркальну по X картинку, тому матриця текстури рахується від цієї ж камери
    this.u.mRef.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const o = r.getRenderTarget(), sh = r.shadowMap.autoUpdate, tm = r.toneMapping; this.meshes.forEach(m => m.visible = false); r.shadowMap.autoUpdate = false; r.toneMapping = THREE.NoToneMapping; r.clippingPlanes = this.clip;
    r.setRenderTarget(this.rt); r.clear(); r.render(scene, c); r.setRenderTarget(o); r.clippingPlanes = []; r.shadowMap.autoUpdate = sh; r.toneMapping = tm; this.meshes.forEach(m => m.visible = true);
  }
  dispose() { this.rt.dispose(); }
}
