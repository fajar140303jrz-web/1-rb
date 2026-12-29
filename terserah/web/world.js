// The gang (alley): four houses in a row, a market parking lot, and every appliance as a real 3D prop. applyWorld(S, f) poses it from story.worldAt.
export const H = { tini: -10.4, budi: -5.2, rt: 5.4, darmo: -15.6, ujung: 10.6 };
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const INK = '#241726', HV = '"Segoe UI Black","Arial Black",sans-serif';

export const buildWorld = ({ THREE, scene, M, P, K, T, add, box, cyl, tbox, signBox, signM, toon, grad, texM, camera }) => {
  const kp = new THREE.Group(); scene.add(kp); const gang = new THREE.Group(); kp.add(gang);
  const basic = (c) => new THREE.MeshBasicMaterial({ color: c });
  const flat = (w, d, mat, x, y, z, g = gang) => { const m = add(new THREE.PlaneGeometry(w, d), mat, x, y, z, g, { cast: false }); m.rotation.x = -Math.PI / 2; return m; };
  for (const [d, z] of [[351.05, -174.475], [348, 176.15]]) { const m = flat(700, d, M.grass, 0, 0, z, kp), uv = m.geometry.attributes.uv; for (let i = 0; i < 4; i++) uv.setY(i, uv.getY(i) * d / 700); } flat(70, 7.62, texM(K.paving(1), 33.2, 3.6, "#c2b5c4"), -3, 0.012, 4.21);
  add(tbox(60, 0.09, 0.16, 1), M.white, -3, 0.045, 0.42, gang).castShadow = false;

  // ---------- painters ----------
  const peel = () => { const [c, g] = cv(1024, 512), r = P.rng(31); g.fillStyle = '#7fb9a6'; g.fillRect(0, 0, 1024, 512); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${90 + r() * 40},${140 + r() * 40},${130 + r() * 30},.35)`; g.beginPath(); g.ellipse(r() * 1024, r() * 512, 20 + r() * 60, 12 + r() * 30, 0, 0, 7); g.fill(); }
    for (let i = 0; i < 15; i++) { const x = r() * 1024, y = r() * 512, s = 34 + r() * 66, pts = []; for (let k = 0; k < 11; k++) { const a = k / 11 * 6.283, q = s * (0.62 + r() * 0.55); pts.push([x + Math.cos(a) * q * 1.25, y + Math.sin(a) * q]); } const path = () => { g.beginPath(); pts.forEach(([a, b], k) => k ? g.lineTo(a, b) : g.moveTo(a, b)); g.closePath(); };
      g.save(); g.translate(7, 9); path(); g.fillStyle = 'rgba(30,20,40,.35)'; g.fill(); g.restore(); path(); g.fillStyle = '#e9dcc0'; g.fill(); g.lineWidth = 9; g.strokeStyle = '#d8f2e4'; g.stroke(); g.lineWidth = 3.5; g.strokeStyle = INK; g.stroke();
      if (i % 2) { g.save(); path(); g.clip(); for (let b = -3; b < 4; b++) for (let q = -3; q < 4; q++) { g.fillStyle = `hsl(${12 + r() * 8},52%,${48 + r() * 10}%)`; g.fillRect(x + q * 42 + (b % 2 ? 21 : 0) + 2, y + b * 20 + 2, 38, 16); } g.restore(); } }
    for (let i = 0; i < 9; i++) { g.strokeStyle = 'rgba(40,30,50,.55)'; g.lineWidth = 3; g.beginPath(); let x = r() * 1024, y = r() * 200; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += r() * 40 - 20; y += 14 + r() * 30; g.lineTo(x, y); } g.stroke(); } return c; };

  // ---------- houses ----------
  const Mt = { peel: texM(peel(), 1, 0.6), rose: texM(K.boards(14, [344, 58, 66]), 1, 1), sky: texM(K.boards(15, [205, 58, 60]), 1, 1), lemon: texM(K.boards(16, [44, 82, 66]), 1, 1), tile: texM(K.paving(8), 1.6, 0.8, '#ffe9d6'), rust: texM(K.zinc(9, [16, 48, 46]), 1, 1), zR: M.zinc, zB: M.zincB };
  const lit = {}, bulbs = {}, doors = {}, darks = {};
  const house = (key, x, o) => {
    const g = new THREE.Group(); g.position.set(x, 0, -1.6); gang.add(g); const w = 4.5, h = 3.05, d = 4;
    add(tbox(w, h, d, 2.4), o.wall, 0, h / 2, -d / 2, g); add(tbox(w + 0.02, 0.4, 0.05), o.base, 0, 0.32, 0.03, g);
    const sh = new THREE.Shape(); sh.moveTo(-w / 2 - 0.3, 0); sh.lineTo(w / 2 + 0.3, 0); sh.lineTo(0, 1.55); sh.closePath(); add(new THREE.ExtrudeGeometry(sh, { depth: d + 0.1, bevelEnabled: false }), o.gable, 0, h, -d, g);
    const a = Math.atan2(1.55, w / 2 + 0.3), L = Math.hypot(1.55, w / 2 + 0.3) + 0.25; for (const s of [-1, 1]) { const r = add(tbox(L, 0.13, d + 0.8, 1.2), M.roof, s * (w / 4 + 0.15), h + 0.86, -d / 2 + 0.1, g); r.rotation.z = -s * a; }
    add(tbox(w, 0.14, 2.05, 1.6), Mt.tile, 0, 0.07, 1.02, g);
    { const r = add(tbox(w + 0.3, 0.07, 2.5, 1.4), o.awn, 0, 2.86, 1.12, g); r.rotation.x = 0.13; } for (const s of [-1, 1]) add(cyl(0.05, 0.05, 2.62, 8), M.pole, s * 2.18, 1.35, 2.0, g);
    // door on a hinge, dark opening behind it
    add(box(1.1, 2.12, 0.06), M.white, o.door, 1.2, 0.03, g); const dark = basic('#1b1030'); darks[key] = dark; add(box(0.92, 2.0, 0.02), dark, o.door, 1.14, 0.065, g);
    const dg = new THREE.Group(); dg.position.set(o.door - 0.46, 0.14, 0.09); g.add(dg); add(tbox(0.92, 2.0, 0.07, 1), o.doorM, 0.46, 1.0, 0, dg); for (const y of [0.5, 1.45]) add(box(0.62, 0.6, 0.03), o.trim, 0.46, y, 0.04, dg); add(new THREE.SphereGeometry(0.05, 10, 8), M.yellow, 0.8, 0.98, 0.08, dg); doors[key] = dg;
    // window
    const gm = basic('#37305a'); lit[key] = gm; add(box(1.42, 1.32, 0.06), M.white, o.win, 1.62, 0.02, g); add(box(1.24, 1.14, 0.04), gm, o.win, 1.62, 0.05, g); if (!o.curtain) { add(box(0.05, 1.14, 0.05), M.white, o.win, 1.62, 0.08, g); add(box(1.24, 0.05, 0.05), M.white, o.win, 1.7, 0.08, g); } add(box(1.56, 0.09, 0.2), M.white, o.win, 0.96, 0.24, g);
    const bm = basic('#fff'); add(cyl(0.02, 0.02, 0.3, 6), M.ink, o.bulbX ?? 0, 2.68, 1.0, g); add(new THREE.SphereGeometry(0.09, 14, 10), bm, o.bulbX ?? 0, 2.5, 1.0, g, { cast: false }); bulbs[key] = bm; return g; };
  const hr = house('tini', H.tini, { wall: texM(K.boards(17, [162, 34, 56]), 1, 1), base: M.cream, gable: M.cream, awn: Mt.zR, door: -1.15, win: 0.95, doorM: M.coral, trim: M.cream, curtain: 1 });
  house('budi', H.budi, { wall: Mt.sky, base: M.white, gable: M.cream, awn: Mt.zB, door: -1.15, win: 0.95, doorM: M.coral, trim: M.cream });
  const hrt = house('rt', H.rt, { wall: Mt.rose, base: M.cream, gable: M.plaster, awn: Mt.zR, door: 1.2, win: -0.75, bulbX: 0.25, doorM: M.teal, trim: M.cream });
  house('darmo', H.darmo, { wall: Mt.lemon, base: M.coral, gable: M.plaster, awn: Mt.zR, door: -1.15, win: 0.95, doorM: M.teal, trim: M.white });
  house('ujung', H.ujung, { wall: Mt.sky, base: M.coral, gable: M.cream, awn: Mt.zB, door: -1.15, win: 0.95, doorM: M.wood, trim: M.white });
  signBox(1.5, 0.42, K.sign([['KETUA RT 05', 82, 92]], '#127c86', '#fff4e0', 700, 196), -0.75, 2.52, 0.06, hrt, 0.05);
  // curtains at Rini's window
  const curt = [-1, 1].map((s) => { const g = new THREE.PlaneGeometry(0.66, 1.2, 16, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 34) * 0.03); g.computeVertexNormals(); const m = add(g, toon({ color: '#35c7a6', side: THREE.DoubleSide }), 0.95 + s * 0.32, 1.62, 0.3, hr); m.userData.s = s; return m; });
  add(box(1.5, 0.12, 0.1), M.white, 0.95, 2.22, 0.3, hr); const winHole = add(box(1.24, 1.14, 0.02), basic('#2b1b4a'), 0.95, 1.62, 0.085, hr);

  // ---------- string lights, poles, far side ----------
  const party = []; const PC = ['#ff4d7d', '#ffc533', '#19e3c3', '#7a6bff', '#ff8a3f']; const pmats = PC.map((c) => basic(c));
  const wire = (A, B, n, sag, g) => { let prev = null; for (let i = 0; i <= n; i++) { const t = i / n, p = A.clone().lerp(B, t); p.y -= Math.sin(t * Math.PI) * sag; if (prev) { const d = p.clone().sub(prev), m = add(cyl(0.012, 0.012, d.length(), 5), M.ink, 0, 0, 0, g, { cast: false }); m.position.copy(prev).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); } if (i % 2) party.push(add(new THREE.SphereGeometry(0.075, 10, 8), pmats[(i >> 1) % 5], p.x, p.y - 0.1, p.z, g, { cast: false })); prev = p; } };
  const fest = new THREE.Group(); gang.add(fest); for (const x of [-13.0, -7.8, -2.6, 2.6]) wire(new THREE.Vector3(x, 3.0, 0.7), new THREE.Vector3(x + 2.6, 3.7, 7.4), 16, 0.5, fest);
  for (const x of [-13.0, -2.6, 8.0]) { add(cyl(0.1, 0.13, 6.4, 8), M.pole, x, 3.2, -1.3, gang); add(tbox(1.5, 0.1, 0.1, 1), M.pole, x, 6.0, -1.3, gang); }
  const opp = new THREE.Group(); gang.add(opp); for (let i = 0; i < 22; i++) { const x = -26 + i * 1.62; add(tbox(1.5, 1.7, 0.18, 1.4), i % 2 ? M.cream : M.plaster, x, 0.85, 8.2, opp); add(tbox(1.62, 0.12, 0.3, 1), M.coral, x, 1.75, 8.2, opp); } for (let i = 0; i < 9; i++) { const b = add(new THREE.IcosahedronGeometry(0.7 + (i % 3) * 0.25, 2), i % 2 ? M.leaf : M.leaf2, -24 + i * 3.6, 1.9, 9.0, opp); b.scale.y = 0.8; }
  const oh = (x, m) => { add(tbox(5, 3.6, 4), m, x, 1.8, 12.5, opp); const r = add(new THREE.ConeGeometry(4.3, 1.9, 4), M.roof, x, 4.5, 12.5, opp); r.rotation.y = 0.785; }; oh(-4, M.teal); oh(-11, M.coral); oh(-19, M.cream); oh(2.5, M.plaster);
  const bush = (x, z, s) => { const b = add(new THREE.IcosahedronGeometry(s, 2), (x * 7 | 0) % 2 ? M.leaf : M.leaf2, x, s * 0.5, z, gang); b.scale.y = 0.85; }; for (const [x, z, s] of [[-18.6, -1.2, 0.9], [-19.6, 1.4, 1.2], [-20.6, 4.0, 1.3], [-20.2, 6.6, 1.1], [13.8, -1.0, 1.0], [-2.6, -3.2, 0.8], [-7.8, -3.2, 0.8]]) bush(x, z, s);
  // potted plants by each porch
  for (const [x, c] of [[H.tini - 1.95, M.coral], [H.budi + 2.0, M.yellow], [H.rt - 1.95, M.blue]]) { add(cyl(0.2, 0.15, 0.34, 14), c, x, 0.3, 0.05, gang); const b = add(new THREE.IcosahedronGeometry(0.3, 2), M.leaf, x, 0.68, 0.05, gang); b.scale.y = 1.15; }

  // ---------- palms, tree, hills, clouds ----------
  const palms = []; const palm = (x, z, h) => { const g = new THREE.Group(); g.position.set(x, 0, z); gang.add(g); const t = add(cyl(0.13, 0.22, h, 8), M.palmT, 0, h / 2, 0, g); t.rotation.z = 0.05; const top = new THREE.Group(); top.position.set(-h * 0.025, h, 0); g.add(top);
    for (let i = 0; i < 9; i++) { const l = new THREE.PlaneGeometry(0.75, 3.1, 1, 6); l.translate(0, 1.55, 0); const p = l.attributes.position; for (let k = 0; k < p.count; k++) { const y = p.getY(k) / 3.1; p.setZ(k, -y * y * 1.9); p.setX(k, p.getX(k) * Math.sin(Math.min(1, y * 1.15 + 0.08) * Math.PI) * 1.05); } l.computeVertexNormals(); const m = add(l, M.palm, 0, 0, 0, top); m.rotation.order = 'YXZ'; m.rotation.y = i * 0.7; m.rotation.x = 0.95 + (i % 2) * 0.25; } palms.push(top); };
  for (const [x, z, h] of [[8.2, -7.5, 7.6], [1.2, -9, 8.6], [-7.8, -8.5, 8.6], [-15.5, -7, 7.6], [15, -12, 9], [-23, -1, 7.4], [-25, 5.2, 8.4], [-28, 1.6, 9.4]]) palm(x, z, h);
  { const r = P.rng(44); for (let i = 0; i < 26; i++) { const a = -Math.PI * 2 * i / 26, d = 95 + r() * 80; const h = add(new THREE.SphereGeometry(22 + r() * 20, 20, 10), i % 2 ? M.hill : M.hillFar, 20 + Math.cos(a) * d * 1.3, -5, Math.sin(a) * d, kp, { cast: false }); h.scale.y = 0.42 + r() * 0.2; }
    for (const [x, z, h, w] of [[-150, -420, 96, 170], [130, -480, 120, 210], [290, -400, 84, 150], [-300, -360, 84, 150], [-460, -20, 100, 190], [-440, 160, 84, 160]]) { add(new THREE.ConeGeometry(w, h, 9), M.mount, x, h / 2 - 4, z, kp, { cast: false }); add(new THREE.ConeGeometry(w * 0.24, h * 0.24, 9), M.snow, x, h * 0.885 - 4, z, kp, { cast: false }); } }
  const clouds = []; { const r = P.rng(90); for (let i = 0; i < 16; i++) { const c = document.createElement('canvas'); c.width = 600; c.height = 400; const pen = new T.Pen(c.getContext('2d')); pen.ol = 0; T.fxCloud(pen, i + 1); const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.667), new THREE.MeshBasicMaterial({ map: P.tex(c), transparent: true, fog: false, depthWrite: false })); const a = -Math.PI * (0.05 + (i < 11 ? 0.9 : 1.2) * r()), d = 620 + r() * 200; m.position.set(Math.cos(a) * d, 130 + r() * 260, Math.sin(a) * d); m.scale.setScalar(150 + r() * 150); m.userData.ndSkip = true; m.userData.x0 = m.position.x; m.renderOrder = -1; kp.add(m); clouds.push(m); } }

  const lamp = new THREE.PointLight('#ffb765', 0, 9, 1.3); scene.add(lamp);
  const glassOn = new THREE.Color('#ffd27a').multiplyScalar(1.12), glassOff = new THREE.Color('#37305a'), bOn = new THREE.Color(1.6, 1.25, 0.8), bOff = new THREE.Color('#8b86a0');
  const dOn = new THREE.Color(1.18, 0.82, 0.42), dOff = new THREE.Color("#1b1030");
  return (S, f) => {
    for (const k in lit) { const v = S.lit?.[k] ?? 0; lit[k].color.copy(glassOff).lerp(glassOn, v * 0.86); bulbs[k].color.copy(bOff).lerp(bOn, v); darks[k].color.copy(dOff).lerp(dOn, v); doors[k].rotation.y = -(S.door?.[k] || 0) * 1.75; }
    const co = S.curt ?? 0.25; curt.forEach((m) => { m.position.x = 0.95 + m.userData.s * (0.32 + co * 0.24); m.scale.x = 1 - co * 0.42; m.rotation.z = Math.sin(f * 0.05 + m.userData.s) * 0.012; }); winHole.visible = !!S.peek;
    fest.visible = !!S.fest; pmats.forEach((m, i) => m.color.set(PC[i]).multiplyScalar(0.55 + 0.75 * (0.5 + 0.5 * Math.sin(f * 0.16 + i * 1.26)))); opp.visible = S.opp !== 0; gang.visible = kp.visible = !S.dalam;
    lamp.intensity = S.lampI || 0; if (S.lamp) lamp.position.set(...S.lamp); lamp.color.set(S.lampC || '#ffb765');
    palms.forEach((t, i) => { t.rotation.z = Math.sin(f * 0.03 + i * 2) * 0.045; }); clouds.forEach((c) => { c.position.x = c.userData.x0 + f * 0.05; c.quaternion.copy(camera.quaternion); c.material.color.set(S.cloud || '#fff'); c.material.opacity = S.cloudA ?? 1; });
  };
};

