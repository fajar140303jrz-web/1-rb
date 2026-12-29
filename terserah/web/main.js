import * as THREE from './lib/three.module.js';
import * as T from './toon.js';
import * as P from './paint.js';
import * as K from './paint2.js';
import { TOTAL, camAt, dofAt, lightFor, actorsAt, worldAt, fxAt } from './story.js';
import { drawOverlay } from './overlay.js';
import { buildWorld } from './world.js';
import { buildKampung } from './kampung.js';

const W = 1080, H = 1920;
const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
const out = document.getElementById('c'), og = out.getContext('2d', { willReadFrequently: false });
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.08, 1500);
const rx = (a) => a * Math.PI / 180;

// ---------- materials ----------
const grad = (() => { const d = new Uint8Array([104, 104, 104, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 2, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const toon = (o) => new THREE.MeshToonMaterial({ gradientMap: grad, ...o });
const texM = (c, a = 1, b = 1, color = '#ffffff') => toon({ map: P.tex(c, a, b), color });
const M = {
  pave: texM(K.paving(1), 6, 5), asphalt: texM(K.asphalt(2), 60, 3), grass: texM(P.grass(6), 90, 90, '#d8ffe0'),
  wood: texM(P.beam(2), 1, 2), plank: texM(P.planks(1), 1, 1), teal: texM(K.boards(4), 1, 1), coral: texM(K.boards(5, [8, 60, 62]), 1, 1), cream: texM(K.boards(6, [38, 60, 80]), 1, 1),
  zinc: texM(K.zinc(3), 1, 1), zincB: texM(K.zinc(4, [220, 30, 58]), 1, 1), plaster: texM(P.plaster(8), 1, 1), roof: texM(P.roof(9), 2, 2),
  leaf: texM(K.foliage(7), 2, 1.4), leaf2: texM(K.foliage(8, 98), 2, 1.4), trunk: texM(P.beam(3, [22, 34, 36]), 1, 1),
  jambu: toon({ color: '#ff3d5e' }), jambuW: toon({ color: '#ffd0d8' }), window: toon({ color: '#37305a' }), door: toon({ color: '#ff8f3f' }), ink: toon({ color: '#2a2036' }),
  hill: toon({ color: '#4fae7c' }), hillFar: toon({ color: '#5fb6a0' }), mount: toon({ color: '#6f9ccc' }), snow: toon({ color: '#dff0ff' }), palm: toon({ color: '#3fa860', side: THREE.DoubleSide }), palmT: toon({ color: '#9a7a5c' }),
  blue: toon({ color: '#2f8fe0', side: THREE.DoubleSide }), blueIn: toon({ color: '#1b4f8f', side: THREE.BackSide }), white: toon({ color: '#fff4e0' }), yellow: toon({ color: '#ffc533' }), red: toon({ color: '#ff5d4a' }), pole: toon({ color: '#6b6480' }),
  bulb: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.2, 1.0, 0.7) }),
};
const ndMat = new THREE.ShaderMaterial({
  vertexShader: `varying vec3 vN; varying float vD; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vD = -mv.z; gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `varying vec3 vN; varying float vD; void main(){ vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n; gl_FragColor = vec4(n*.5+.5, vD); }`, side: THREE.DoubleSide });
const cardNd = (map) => new THREE.ShaderMaterial({ uniforms: { map: { value: map } },
  vertexShader: `varying vec2 vUv; varying float vD; void main(){ vUv=uv; vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying float vD; void main(){ if(texture2D(map,vUv).a<.5) discard; gl_FragColor=vec4(0.,0.,0.,vD); }`, side: THREE.DoubleSide });

// ---------- helpers ----------
const add = (geo, mat, x = 0, y = 0, z = 0, parent = scene, o = {}) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = o.cast ?? true; m.receiveShadow = true; parent.add(m); return m; };
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, n = 14, open = false) => new THREE.CylinderGeometry(a, b, h, n, 1, open);
const tbox = (w, h, d, t = 2) => { const g = box(w, h, d), uv = g.attributes.uv, dm = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dm[f][0] / t, uv.getY(i) * dm[f][1] / t); } return g; };
const signM = (c) => new THREE.MeshToonMaterial({ gradientMap: grad, map: P.tex(c) });
const signBox = (w, h, c, x, y, z, parent, d = 0.07) => { const m = signM(c); return add(box(w, h, d), [M.ink, M.ink, M.ink, M.ink, m, M.ink], x, y, z, parent); };

// ---------- sky / lights ----------
const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, sunCol: { value: new THREE.Color() }, sunSize: { value: 0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 32, 16), new THREE.ShaderMaterial({ uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform vec3 top, hor, sunDir, sunCol; uniform float sunSize; varying vec3 vP;
    void main(){ float h = clamp(vP.y,0.,1.); vec3 c = mix(hor, top, pow(h, .6)); if(vP.y<0.) c = hor; float s = dot(normalize(vP), normalize(sunDir));
      c += sunCol * (smoothstep(1.-sunSize, 1.-sunSize*.6, s)*1.6 + .5*pow(max(s,0.), 18.)*step(.0001,sunSize)); gl_FragColor = vec4(c,1.); }` }));
scene.add(sky);
const hemi = new THREE.HemisphereLight('#fff', '#fff', 1); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff', 2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 2; scene.add(sun); scene.add(sun.target);
scene.fog = new THREE.Fog('#fff', 40, 600);

const applyWorld = buildWorld({ THREE, scene, M, P, K, T, add, box, cyl, tbox, signBox, signM, toon, grad, texM, camera });

const applyKampung = buildKampung({ THREE, scene, camera, M, P, K, T, cardNd, add, box, cyl, tbox, signBox, signM, toon, texM });

// ---------- cards ----------
const S0 = 0.00225, blobTex = P.tex(P.radial('24,12,40', 0.62));
const KINDS = { p: { w: 600, h: 1000, base: 975, k: 2, s: S0 }, z: { w: 600, h: 1000, base: 975, k: 2.4, s: S0 }, m: { w: 600, h: 440, base: 420, k: 2.4, s: 0.00326 }, b: { w: 750, h: 1250, base: 1275, k: 2.4, s: S0 } };
class Card {
  constructor(kind) { const Z = KINDS[kind]; this.Z = Z; this.kind = kind; this.c = document.createElement('canvas'); this.c.width = Z.w * Z.k; this.c.height = Z.h * Z.k; this.g = this.c.getContext('2d');
    this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 4;
    const geo = new THREE.PlaneGeometry(Z.w * Z.s, Z.h * Z.s); geo.translate(0, (Z.base - Z.h / 2) * Z.s, 0);
    this.mat = new THREE.MeshBasicMaterial({ map: this.t, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide, fog: true });
    this.mesh = new THREE.Mesh(geo, this.mat); this.mesh.userData.nd = cardNd(this.t); this.mesh.castShadow = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.t, alphaTest: 0.5 });
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, fog: true })); this.blob.rotation.x = -Math.PI / 2; this.blob.userData.ndSkip = true; this.blob.renderOrder = 1;
    scene.add(this.mesh); scene.add(this.blob); this.key = ''; }
  draw(key, fn) { if (key === this.key) return; this.key = key; const g = this.g, k = this.Z.k; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.c.width, this.c.height); g.setTransform(k, 0, 0, k, 0, 0); fn(new T.Pen(g)); this.t.needsUpdate = true; }
}
const pools = { p: [], z: [], m: [], b: [] };
function drawActors(list, cam, tint) {
  for (const k in pools) for (const c of pools[k]) { c.mesh.visible = c.blob.visible = false; c.used = false; }
  // reuse a card that already holds the same picture first
  const pick = (kind, key) => { const P_ = pools[kind]; let c = P_.find((x) => !x.used && x.key === key); if (!c) c = P_.find((x) => !x.used && !list.some((a) => a.key === x.key)); if (!c) { c = new Card(kind); P_.push(c); } c.used = true; return c; };
  for (const a of list) {
    const c = pick(a.kind || 'p', a.key); c.draw(a.key, a.draw); c.mesh.visible = true; c.mesh.position.set(a.x, a.y, a.z);
    const s = a.s || 1; c.mesh.scale.set(s * (a.sx || 1) * (a.flip ? -1 : 1), s * (a.sy || 1), s);
    c.mesh.rotation.set(0, a.fix ? (a.yaw || 0) : Math.atan2(cam.position.x - a.x, cam.position.z - a.z) + (a.yaw || 0), a.roll || 0); if (a.pitch) c.mesh.rotation.x = a.pitch;
    c.mat.color.set(a.tint || tint || '#fff'); c.mat.opacity = a.alpha ?? 1; c.mat.blending = a.add ? THREE.AdditiveBlending : THREE.NormalBlending; c.mat.depthWrite = !a.add; c.mesh.userData.ndSkip = !!a.add || (a.alpha ?? 1) < 0.5;
    c.mesh.castShadow = a.shadow !== false; c.mesh.renderOrder = a.order || 2;
    if (a.blob !== false) { const h = Math.max(0, a.y - (a.ground || 0)); c.blob.visible = h < 2.5; const q = 1 - Math.min(0.75, h * 0.35), bw = a.kind === 'm' ? 1.9 : 0.95; c.blob.position.set(a.x, (a.ground || 0) + 0.03, a.z); c.blob.scale.set(bw * s * q, 0.6 * s * q, 1); }
  }
}

// ---------- post ----------
const HF = THREE.HalfFloatType;
const rtColor = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: HF }), rtNd = new THREE.WebGLRenderTarget(W, H, { type: HF, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), rtInk = new THREE.WebGLRenderTarget(W, H, { type: HF });
const rtB1 = new THREE.WebGLRenderTarget(W / 4, H / 4, { type: HF }), rtB2 = new THREE.WebGLRenderTarget(W / 4, H / 4, { type: HF });
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsGeo = new THREE.PlaneGeometry(2, 2), VS = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const fs = (uniforms, fragmentShader) => { const s = new THREE.Scene(), m = new THREE.Mesh(fsGeo, new THREE.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader, toneMapped: false })); m.frustumCulled = false; s.add(m); return s; };
const inkU = { col: { value: rtColor.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, px: { value: 2.5 }, sat: { value: 1.08 }, lift: { value: new THREE.Color(0, 0, 0) }, gain: { value: new THREE.Color(1, 1, 1) }, vig: { value: 0.22 }, flash: { value: 0 }, shT: { value: new THREE.Color() }, hiT: { value: new THREE.Color() } };
const inkScene = fs(inkU, `uniform sampler2D col, nd; uniform vec2 res; uniform float px, sat, vig, flash; uniform vec3 lift, gain, shT, hiT; varying vec2 vUv;
  float edgeAt(vec2 uv, float r){ vec4 c = texture2D(nd, uv); if (dot(c.rgb,c.rgb) < .01) return 0.; float d = c.a; vec3 n = c.rgb*2.-1.; float e = 0.; float rr = r * clamp(7./d, .62, 1.25);
    for (int i=0;i<16;i++){ float a = float(i)*.785398 + (i>7 ? .39 : 0.); float k = i>7 ? .5 : 1.; vec2 o = vec2(cos(a), sin(a))*rr*k/res; vec4 s = texture2D(nd, uv+o); float ds = s.a; bool card = dot(s.rgb,s.rgb) < .01;
      if (card && ds > 0.) continue; if (card) ds = 1e4; vec3 ns = s.rgb*2.-1.; e = max(e, smoothstep(.012, .04, (ds - d)/d)); if (!card && abs(ds-d)/d < .06) e = max(e, smoothstep(.72, .5, dot(n, ns)) * .85); }
    return e * (1. - smoothstep(60., 320., d)*.9); }
  void main(){ vec3 c = texture2D(col, vUv).rgb; c = mix(c, vec3(.02,.008,.026), edgeAt(vUv, px));
    float l = dot(c, vec3(.299,.587,.114)); c = mix(vec3(l), c, sat); c *= mix(shT, hiT, smoothstep(.02, .55, l)); c = c*gain + lift;
    vec2 q = vUv-.5; c *= 1. - vig*dot(q*vec2(1.,.75), q*vec2(1.,.75))*2.2; c = mix(c, vec3(1.), flash); gl_FragColor = vec4(c,1.); }`);
const brU = { src: { value: rtInk.texture } }, brScene = fs(brU, `uniform sampler2D src; varying vec2 vUv; void main(){ vec3 c = texture2D(src, vUv).rgb; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c*smoothstep(.72, 1.15, l), 1.); }`);
const blU = { src: { value: null }, dir: { value: new THREE.Vector2() } }, blScene = fs(blU, `uniform sampler2D src; uniform vec2 dir; varying vec2 vUv; void main(){ vec3 a = vec3(0.); float w = 0.; for (int i=-10;i<=10;i++){ float k = exp(-float(i*i)/38.); a += texture2D(src, vUv + dir*float(i)).rgb*k; w += k; } gl_FragColor = vec4(a/w,1.); }`);
const dofU = { src: { value: rtInk.texture }, bl: { value: rtB1.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, focus: { value: 5 }, cinf: { value: 0 }, near: { value: 1 }, bloom: { value: 0.3 } };
const dofScene = fs(dofU, `uniform sampler2D src, nd, bl; uniform vec2 res; uniform float focus, cinf, near, bloom; varying vec2 vUv;
  float coc(vec2 uv){ float d = texture2D(nd, uv).a; if (d <= 0.) d = 2000.; float k = 1. - focus/d; return k > 0. ? cinf*k : min(-k*cinf*near, cinf*1.4); }
  void main(){ float c0 = coc(vUv); vec3 r = texture2D(src, vUv).rgb;
    if (cinf >= .5 && c0 >= .6) { vec3 acc = vec3(0.); float ws = 0.; for (int i=0;i<48;i++){ float fi = float(i), q = sqrt((fi+.5)/48.), a = fi*2.39996; vec2 o = vec2(cos(a), sin(a))*q*c0/res; float cs = coc(vUv+o); float w = smoothstep(q*c0-1.5, q*c0+.5, cs+.5); acc += texture2D(src, vUv+o).rgb*w; ws += w; } r = acc/max(ws,1e-3); }
    r += texture2D(bl, vUv).rgb*bloom; gl_FragColor = linearToOutputTexel(vec4(r, 1.)); }`);

// ---------- per frame ----------
const tmpV = new THREE.Vector3();
function applyLight(L) {
  hemi.color.set(L.sky); hemi.groundColor.set(L.ground); hemi.intensity = L.hemi; sun.color.set(L.sun); sun.intensity = L.sunI; scene.fog.color.set(L.fog); scene.fog.near = L.fogNear; scene.fog.far = L.fogFar;
  skyU.top.value.set(L.skyTop); skyU.hor.value.set(L.skyHor); skyU.sunCol.value.set(L.sunDisc || '#000'); skyU.sunSize.value = L.sunSize || 0; inkU.sat.value = L.sat; inkU.gain.value.set(L.gain || '#fff'); inkU.lift.value.set(L.lift || '#000'); inkU.vig.value = L.vig; inkU.shT.value.setRGB(...L.shT); inkU.hiT.value.setRGB(...L.hiT); dofU.bloom.value = L.bloom;
}
function placeSun(L, focus) { const az = rx(L.az), el = rx(L.el); tmpV.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)); skyU.sunDir.value.copy(tmpV); sun.position.copy(focus).addScaledVector(tmpV, 80); sun.target.position.copy(focus); const e = L.shadowExt || 11, s = sun.shadow.camera; s.left = -e; s.right = e; s.top = e; s.bottom = -e; s.near = 1; s.far = 200; s.updateProjectionMatrix(); }
const worldState = (S, f) => { applyWorld(S, f); applyKampung(S, f); };
const swapForNd = (on) => scene.traverse((o) => { if (o.isPoints) { if (on) { o.userData.vis0 = o.visible; o.visible = false; } else o.visible = o.userData.vis0; return; } if (!o.isMesh) return;
  if (on) { o.userData.mat0 = o.material; if (o.userData.ndSkip || o === sky) { o.userData.vis0 = o.visible; o.visible = false; return; } o.material = o.userData.nd || ndMat; }
  else { o.material = o.userData.mat0; if (o.userData.vis0 !== undefined) { o.visible = o.userData.vis0; delete o.userData.vis0; } } });
const pass = (s, rt) => { renderer.setRenderTarget(rt); renderer.render(s, fsCam); };

function renderGL(f, V) {
  const L = V ? V.L : lightFor(f), C = V ? V.C : camAt(f); applyLight(L);
  camera.position.set(...C.pos); camera.up.set(0, 1, 0); camera.lookAt(...C.look); camera.rotateZ(rx(C.roll || 0)); camera.fov = C.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  worldState(V ? V.W : worldAt(f), f); placeSun(L, new THREE.Vector3(...(C.shadowAt || C.look))); drawActors(V ? V.A : [...actorsAt(f, T), ...fxAt(f, T)], camera, L.card); sky.position.copy(camera.position);
  renderer.setRenderTarget(rtColor); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
  const fog = scene.fog; scene.fog = null; renderer.shadowMap.enabled = false; renderer.shadowMap.autoUpdate = false;
  swapForNd(true); renderer.setRenderTarget(rtNd); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera); swapForNd(false);
  scene.fog = fog; renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = true;
  inkU.flash.value = C.flash || 0; pass(inkScene, rtInk); brU.src.value = rtInk.texture; pass(brScene, rtB1);
  for (let i = 0; i < 2; i++) { const k = 1 + i * 1.6; blU.src.value = rtB1.texture; blU.dir.value.set(k * 4 / W, 0); pass(blScene, rtB2); blU.src.value = rtB2.texture; blU.dir.value.set(0, k * 4 / H); pass(blScene, rtB1); }
  const D = V ? V.D : dofAt(f); dofU.focus.value = D.focus; dofU.cinf.value = D.cinf; dofU.near.value = D.near ?? 1; pass(dofScene, null);
}
const project = (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
import { TRANS, transAt, drawTrans } from './trans.js'; import { SHOTS as SH_, forceShot } from './story.js';
const mkC = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; }, SA = mkC(), SB = mkC(), sa = SA.getContext('2d'), sb = SB.getContext('2d'); window.TRANS = TRANS;
const side = (g2, id, f, fo) => { forceShot(id); renderGL(f); g2.setTransform(1, 0, 0, 1, 0, 0); g2.globalAlpha = 1; g2.drawImage(canvas, 0, 0); drawOverlay(g2, fo, { project, src: canvas }); forceShot(null); };
window.renderFrame = (f) => { const X = transAt(f); if (X) { const j = SH_.findIndex((s) => s.a === X.a); side(sa, SH_[j - 1].id, f, Math.min(f, X.a - 1)); side(sb, SH_[j].id, f, Math.max(f, X.a)); drawTrans(og, SA, SB, f, X); return true; } renderGL(f); og.setTransform(1, 0, 0, 1, 0, 0); og.globalAlpha = 1; og.drawImage(canvas, 0, 0); drawOverlay(og, f, { project, src: canvas }); return true; };
window.sheet = () => { og.fillStyle = '#cfe6ee'; og.fillRect(0, 0, W, H);
  [['istri', { expr: 'smile' }], ['istri', { expr: 'sly', L: 'silang1', R: 'silang2' }], ['istri', { expr: 'glare', R: 'tolak', L: 'hip' }], ['istri', { expr: 'smile_closed', R: 'mouth', propR: 'tisu', facing: 0.4 }], ['budi', { expr: 'shock', L: 'up', R: 'up', sweat: 0.3 }], ['budi', { expr: 'sad', R: 'piring', propR: 'sate' }], ['budi', { expr: 'shout', L: 'temple', R: 'temple', mulut: [12, 17] }], ['budi', { expr: 'cool', L: 'hip', R: 'show', propR: 'kopi' }], ['pakrt', { expr: 'glare', L: 'nota', propL: 'buku', R: 'tulis', propR: 'pena' }], ['pakrt', { expr: 'plain', R: 'senterU', propR: 'senterx', mulut: [10, 8] }], ['tini', { expr: 'dazed', L: 'pasrah', R: 'pasrah' }], ['tini', { expr: 'smile', R: 'show', propR: 'sate1', mulut: [11, 12] }], ['slamet', { expr: 'shock', R: 'senterU', propR: 'senterx' }], ['darmo', { expr: 'nervous', R: 'senterU', propR: 'senterx' }], ['joko', { expr: 'shock', R: 'senterU', propR: 'senterx' }], ['istri', { expr: 'laugh', R: 'show', propR: 'irus' }]].forEach(([k, o], i) => { og.setTransform(0.44, 0, 0, 0.44, (i % 4) * 268, Math.floor(i / 4) * 470); T.person(new T.Pen(og), k, o); }); og.setTransform(1, 0, 0, 1, 0, 0); return true; };
window.TOTAL = TOTAL; { const e = renderer.getContext().getExtension('WEBGL_debug_renderer_info'); window.gpu = e ? renderer.getContext().getParameter(e.UNMASKED_RENDERER_WEBGL) : '?'; }
document.fonts.ready.then(() => { window.ready = true; });

