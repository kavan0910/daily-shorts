const h_HX = 4.35, h_ZB = -5.85, h_ZF = 6;
const h_Y = { soil: -.1, sheet: -.07, sand: -.05, pipe: .06, clear: .36, white: .43, top: .54, deep: .66 };
const h_RED = '#D8342B', h_YEL = '#FFB81C', h_BLK = '#20242B', h_BLU = '#2C8FD6';
const h_UP = new THREE.Vector3(0, 1, 0);
const h_vec = a => new THREE.Vector3(a[0], a[1], a[2]);
const h_col = c => new THREE.Color(c);
// a private material, safe to change in draw
const h_m = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? .5, metalness: 0, transparent: o.op !== undefined, opacity: o.op ?? 1, depthWrite: o.op === undefined, side: o.double ? THREE.DoubleSide : THREE.FrontSide, emissive: o.em || '#000000', emissiveIntensity: o.ei ?? 1 });
const h_unit = (m, ro = 0) => { const q = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), m); q.receiveShadow = true; q.renderOrder = ro; return q; };
const h_set = (q, x1, x2, y1, y2, z1, z2) => { const a = x2 - x1, b = y2 - y1, c = z2 - z1; q.visible = a > .002 && b > .002 && c > .002; q.scale.set(Math.max(1e-3, a), Math.max(1e-3, b), Math.max(1e-3, c)); q.position.set((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2); return q; };
const h_stick = (m, ro = 0) => { const q = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 12), m); q.renderOrder = ro; return q; };
const h_link = (q, a, b, r) => { const A = h_vec(a), B = h_vec(b), D = B.clone().sub(A), L = Math.max(1e-3, D.length()); q.position.copy(A.add(B).multiplyScalar(.5)); q.scale.set(r, L, r); q.quaternion.setFromUnitVectors(h_UP, D.divideScalar(L)); return q; };
const h_rod = (K, a, b, r, m = 'metal', color = '#444950') => { const L = h_vec(a).distanceTo(h_vec(b)), q = K.cyl(r, r, L, m, { color, seg: 12 }); q.position.copy(h_vec(a).add(h_vec(b)).multiplyScalar(.5)); q.quaternion.setFromUnitVectors(h_UP, h_vec(b).sub(h_vec(a)).normalize()); return q; };
const h_lab = (K, k, s, at, t, a, b, o = {}) => { if (t >= a && t <= b) K.label(s, at, { p: Math.min(k.prog(t, a, a + .3), 1 - k.prog(t, b - .25, b)), ...o }); };

// ---------- landscape ----------
const h_height = (x, z) => {
  const e = Math.max(0, Math.min(1, Math.min(x + 4.5, 4.5 - x, z + 6) / .9)), m = e * e * (3 - 2 * e);
  const b = .13 * Math.sin(x * 1.5 + z * .7) + .1 * Math.sin(z * 1.3 - x * .8 + 1) + .06 * Math.sin(x * 3.1 + 2) * Math.cos(z * 2.3);
  const dip = -.3 * Math.exp(-((x + 2.9) * (x + 2.9) + (z + 4.1) * (z + 4.1)) / 3.2);
  return (b + .12 + .02 * x + .02 * z + dip) * m;
};
const h_trees = (K, k, list) => {
  const S = [];
  const grow = (p, dir, len, r, lv, seed) => {
    const e = p.clone().addScaledVector(dir, len), eu = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(h_UP, dir)), c = p.clone().add(e).multiplyScalar(.5);
    S.push({ at: [c.x, c.y, c.z], rot: [eu.x, eu.y, eu.z], s: [r, len * 1.04, r] });
    if (lv >= 3) return;
    const n = [4, 3, 2][lv];
    for (let i = 0; i < n; i++) {
      const a = (i + k.rand(seed * 3.7 + i) * .8) * 6.283 / n + seed, nd = dir.clone().add(new THREE.Vector3(Math.cos(a) * .75, .22, Math.sin(a) * .75)).normalize();
      grow(p.clone().lerp(e, .72 + .28 * k.rand(seed + i * 2.3)), nd, len * .66, r * .58, lv + 1, (seed * 5 + i + 1) % 997);
    }
  };
  list.forEach(([x, z, s], i) => grow(new THREE.Vector3(x, -.05, z), h_UP.clone(), 2.4 * s, .18 * s, 0, i + 1));
  return K.many(S.length, K.cyl(.75, 1, 1, 'matte', { seg: 6, color: '#5d4c40' }), i => S[i]);
};
const h_lawn = (K) => {
  const nx = 54, nz = 72, g = new THREE.PlaneGeometry(9, 12, nx, nz).rotateX(-Math.PI / 2), p = g.attributes.position, uv = g.attributes.uv, col = new THREE.Float32BufferAttribute(new Float32Array(p.count * 3), 3);
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4.5, uv.getY(i) * 6);
  g.setAttribute('color', col);
  const src = K.mat('grass'), m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, bumpMap: src.bumpMap || null, bumpScale: src.bumpScale || 1 });
  const top = new THREE.Mesh(g, m); top.receiveShadow = true; top.castShadow = true;
  const n = nx + 1, fg = new THREE.BufferGeometry(), fp = new THREE.Float32BufferAttribute(new Float32Array(n * 12), 3), fc = new THREE.Float32BufferAttribute(new Float32Array(n * 12), 3), fn = new Float32Array(n * 12), idx = [];
  for (let i = 0; i < n * 4; i++) fn[i * 3 + 2] = 1;
  for (const r of [0, 2]) for (let i = 0; i < nx; i++) { const a = r * n + i, b = a + n; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  fg.setAttribute('position', fp); fg.setAttribute('color', fc); fg.setAttribute('normal', new THREE.Float32BufferAttribute(fn, 3)); fg.setIndex(idx);
  const face = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide })); face.receiveShadow = true; face.frustumCulled = false; top.frustumCulled = false;
  const soil = h_col('#6b4a33'), q = K.group(top, face);
  q.update = (H, C) => {
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = H(x, z), c = C(x, z, y); p.setY(i, y); col.setXYZ(i, c[0], c[1], c[2]); }
    p.needsUpdate = col.needsUpdate = true; g.computeVertexNormals();
    for (let i = 0; i < n; i++) {
      const x = -4.5 + 9 * i / nx, y = H(x, 6), c = C(x, 6, y), ys = [-.62, y - .08, y - .08, y];
      for (let r = 0; r < 4; r++) { fp.setXYZ(r * n + i, x, ys[r], 6.012); if (r < 2) fc.setXYZ(r * n + i, soil.r, soil.g, soil.b); else fc.setXYZ(r * n + i, c[0] * .8, c[1] * .8, c[2] * .8); }
    }
    fp.needsUpdate = fc.needsUpdate = true; return q;
  };
  return q;
};
const h_lawnCol = (() => {
  const a = h_col('#8c9650'), b = h_col('#9a8656'), s = h_col('#8a6646');
  return (x, z, y, wet, bare) => {
    const n = .5 + .5 * Math.sin(x * 2.1 + z * 1.7) * Math.cos(z * 1.1 - x * .6), f = (.93 + .14 * Math.abs(Math.sin(x * 37.7 + z * 91.3))) * (bare ? 1 : .86 + Math.max(-.35, Math.min(.4, y)) * .8) * (1 - wet);
    return bare ? [s.r * f, s.g * f, s.b * f] : [(a.r + (b.r - a.r) * n) * f, (a.g + (b.g - a.g) * n) * f, (a.b + (b.b - a.b) * n) * f];
  };
})();
const h_tufts = (K, k, n) => {
  const place = (H, show) => i => { const x = (k.rand(i + .2) - .5) * 8.8, z = (k.rand(i + .7) - .5) * 11.8; if (!show(x, z)) return null; return { at: [x, H(x, z) + .05, z], rot: [(k.rand(i + 5) - .5) * .5, k.rand(i + 8) * 6, (k.rand(i + 6) - .5) * .5], s: .6 + k.rand(i + 2) * .8 }; };
  const q = K.many(n, K.cone(.035, .16, 'matte', { seg: 4, color: '#a3ab5e' }), () => null); q.castShadow = false; q.update = (H, show) => q.refresh(place(H, show)); return q;
};
const h_film = () => {
  const g = new THREE.PlaneGeometry(9, 12, 54, 72).rotateX(-Math.PI / 2), p = g.attributes.position, q = new THREE.Mesh(g, h_m(h_BLU, { rough: .12, op: .88 })); q.frustumCulled = false; q.renderOrder = 2; q.receiveShadow = true;
  q.update = f => { for (let i = 0; i < p.count; i++) p.setY(i, f(p.getX(i), p.getZ(i))); p.needsUpdate = true; g.computeVertexNormals(); return q; }; return q;
};

// ---------- rink parts ----------
const h_board = (K, L) => {
  const g = K.group(), n = Math.max(2, Math.round(L / 1.5)), w = L / n;
  for (let i = 0; i < n; i++) g.add(K.box(w - .02, 1.4, .1, 'paint', { color: h_RED, r: .012, at: [-L / 2 + w * (i + .5), .6, 0] }));
  for (let i = 0; i <= n; i++) g.add(K.box(.1, 1.28, .1, 'paint', { color: '#8f1f18', r: .01, at: [Math.max(-L / 2 + .06, Math.min(L / 2 - .06, -L / 2 + w * i)), .64, -.1] }));
  g.add(K.box(L, .08, .18, 'paint', { color: '#a3211a', r: .02, at: [0, 1.33, 0] }));
  g.add(K.many(n * 4, K.ball(.024, 'steel', { color: '#d9dde1' }), i => ({ at: [-L / 2 + w * (Math.floor(i / 4) + (i % 2 ? .93 : .07)), i % 4 < 2 ? .86 : 1.18, .052] })));
  return g;
};
const h_px = i => -4.095 + i * .39;
const h_chiller = K => {
  const g = K.group(), fans = [];
  g.add(K.box(1.7, .16, 2.6, 'paint', { color: '#2b2d31', at: [0, .08, 0] }), K.box(1.6, 1.5, 2.5, 'paint', { color: h_YEL, at: [0, .91, 0], r: .06 }), K.box(1.66, .1, 2.56, 'paint', { color: '#d99710', at: [0, 1.7, 0] }));
  for (let i = 0; i < 8; i++) g.add(K.box(1.2, .07, .05, 'metal', { color: '#33363b', at: [0, .4 + i * .14, 1.26] }), K.box(.05, .07, 1.2, 'metal', { color: '#33363b', at: [.81, .55 + i * .13, .45] }));
  for (const z of [-.62, .62]) { const f = K.group(); for (let i = 0; i < 4; i++) f.add(K.box(.46, .03, .13, 'metal', { color: '#222', at: [Math.cos(i * 1.571) * .24, 0, Math.sin(i * 1.571) * .24], rot: [0, -i * 1.571, 0] })); f.position.set(0, 1.82, z); fans.push(f); g.add(f, K.ring(.52, .05, 'metal', { color: '#33363b', at: [0, 1.82, z], rot: [Math.PI / 2, 0, 0] }), K.cyl(.09, .09, .16, 'metal', { color: '#444', at: [0, 1.8, z] })); }
  g.add(K.cyl(.14, .14, .16, 'metal', { color: h_BLK, at: [.86, .7, -.3], rot: [0, 0, Math.PI / 2] }), K.cyl(.14, .14, .16, 'metal', { color: h_BLK, at: [.86, .7, .4], rot: [0, 0, Math.PI / 2] }));
  g.spin = t => fans.forEach(f => { f.rotation.y = t * 7; }); return g;
};
const h_pool = K => {
  const vol = h_unit(h_m(h_BLU, { rough: .2, op: .84 }), 1), top = K.water(8.7, 11.85, { color: h_BLU, opacity: .9, wave: .01 }), g = K.group(vol, top); top.renderOrder = 2;
  g.level = (y, t) => { const on = y > h_Y.sheet + .01; h_set(vol, -h_HX, h_HX, h_Y.sheet, on ? y - .015 : h_Y.sheet, h_ZB, h_ZF); top.visible = on; top.position.set(0, y, .075); top.tick(t); }; return g;
};
const h_ramp = x => (x > -4.5 ? .54 : x < -7.4 ? 0 : .54 * (x + 7.4) / 2.9);

// The one location. st says how far the build has got.
const h_site = (K, k, st = {}) => {
  const night = st.light === 'night';
  const w = K.world({ light: st.light || 'day', ground: 'grass', groundColor: night ? '#8f967e' : '#cdc198', pit: { x: 0, z: 0, w: 9, d: 12, cut: true, depth: .6 }, hillColor: night ? '#26324a' : '#85886a', tufts: 9000, tuftArea: 24, clear: [[-9.5, -6.5, -4.4, 6], [4.4, -6.5, 6, 6], [-24, -12, 24, -8]], shadow: 24, ...(st.sun !== undefined ? { sun: st.sun } : {}), ...(night ? { exposure: 1.5 } : {}) });
  const s = { world: w };
  w.put(K.box(90, .06, 3.6, 'asphalt', { color: '#c4c0b6', at: [0, .01, -10], r: 0 }), K.box(170, .06, 5, 'asphalt', { at: [0, .01, -24], r: 0 }));
  w.put(h_trees(K, k, [[-13, -14.5, 1.1], [-8.5, -16, 1.2], [-4, -14.8, 1], [.5, -17, 1.2], [5, -15, 1.05], [9.5, -16.5, 1.2], [13.5, -14, 1.1], [-17, -18, 1.2], [18, -19, 1.2], [-12.5, -5.5, 1.05], [11.5, -5, 1.05], [-15, 4.5, 1.1], [-19, -29, 1.3], [-9, -29.5, 1.3], [-2, -29, 1.2], [5, -29.5, 1.3], [14, -29, 1.3], [22, -30, 1.3], [-27, -31, 1.3], [-20, -8, 1.1]]));
  [[-17, -37, '#d9c7a6', '#7b5a4c'], [-3.5, -38, '#b9c4c9', '#56606a'], [10, -37, '#cf9f82', '#6b4b42'], [25, -39, '#d8d2c2', '#5b6057']].forEach(([x, z, c, rc], i) => { const H = K.make.house({ w: 10, d: 6, h: 3, roof: 1.7, color: c, roofColor: rc, lit: night, chimney: i % 2 === 0 }); H.position.set(x, 0, z); w.put(H); });
  for (const x of [-6.8, 6.8]) { w.put(K.cyl(.05, .08, 4.2, 'metal', { color: '#2f3439', at: [x, 2.1, -7.4], seg: 12 }), K.cyl(.16, .2, .1, 'metal', { color: '#2f3439', at: [x, .05, -7.4] }), K.ball(.2, night ? 'glow' : 'ceramic', { color: night ? '#ffe3ae' : '#f2efe6', at: [x, 4.35, -7.4] }), K.cone(.27, .14, 'metal', { color: '#2f3439', at: [x, 4.58, -7.4] })); }
  if (night) w.put(K.lamp('#ffe0b0', 40, [-6.8, 4.3, -7], 18), K.lamp('#ffe0b0', 40, [6.8, 4.3, -7], 18), K.lamp('#b9d2ff', 110, [2, 7, 11], 30), K.lamp('#9fc0ff', 60, [-4, 6, 4], 22));
  w.put(K.box(1.8, .07, .42, 'planks', { color: '#a8754a', at: [-1.6, .45, -7.4] }), K.box(1.8, .4, .06, 'planks', { color: '#a8754a', at: [-1.6, .78, -7.6] }), K.box(.08, .95, .42, 'metal', { color: '#30343a', at: [-2.35, .47, -7.45] }), K.box(.08, .95, .42, 'metal', { color: '#30343a', at: [-.85, .47, -7.45] }));
  w.put(K.many(50, K.make.rock(.3, 3), i => ({ at: [(k.rand(i) - .5) * 22, -1 - k.rand(i + 30) * 8.5, 5.97], rot: [0, 0, k.rand(i + 4) * 6], s: [.4 + k.rand(i + 9) * .8, .3 + k.rand(i + 12) * .6, .25] })));
  const car = K.make.car('#3f77b5'); car.rotation.y = Math.PI / 2; w.put(car);
  s.life = (t, off = 24) => { const x = ((t * 6 + off) % 64) - 32; car.position.set(x, .04, -24); car.roll(t * 6); };
  if (!st.lawn) { s.soil = h_unit(K.mat('dirt', null, { world: true })); h_set(s.soil, -4.5, 4.5, -.62, h_Y.soil, -6, h_ZF); w.put(s.soil); }
  if (st.sheet) {
    const pale = h_m('#dce6ee', { rough: .6 }); s.sheet = h_unit(pale); h_set(s.sheet, -4.37, 4.37, h_Y.soil, h_Y.sheet, -5.87, h_ZF + .004);
    const L = [0, 1, 2, 3, 4].map(() => h_unit(pale)); w.put(s.sheet, L);
    s.lap = p => { const y = k.lerp(h_Y.sheet, .74, p), a = h_Y.sheet - .01, yy = p > .001 ? y : a; h_set(L[0], -4.37, 4.37, a, yy, -5.878, -5.855); h_set(L[1], 4.354, 4.377, a, yy, -5.87, h_ZF); h_set(L[2], -4.377, -4.354, a, yy, -5.87, -1.5); h_set(L[3], -4.377, -4.354, a, Math.min(yy, st.gate ? .53 : 9), -1.5, 1.3); h_set(L[4], -4.377, -4.354, a, yy, 1.3, h_ZF); };
    s.lap(1);
  }
  if (st.boards) {
    const back = h_board(K, 8.76), right = h_board(K, 12), left = K.group(), A = h_board(K, 4.5), B = h_board(K, 4.7), gate = K.group();
    back.position.set(0, 0, -5.93); right.position.set(4.43, 0, 0); right.rotation.y = -Math.PI / 2; A.position.set(-4.43, 0, -3.75); A.rotation.y = Math.PI / 2; B.position.set(-4.43, 0, 3.65); B.rotation.y = Math.PI / 2;
    gate.add(K.box(.1, .74, 2.76, 'paint', { color: h_RED, r: .012, at: [0, .92, 0] }), K.box(.18, .08, 2.76, 'paint', { color: '#a3211a', r: .02, at: [0, 1.33, 0] }), K.box(.06, .08, .5, 'metal', { color: '#e3e6e9', at: [.07, 1.05, .9] }));
    left.add(A, B, K.box(.1, .63, 2.8, 'paint', { color: h_RED, r: .01, at: [-4.43, .215, -.1] }), K.box(.2, .08, 3, 'metal', { color: '#4b4f55', at: [-4.68, .48, 2.8] }), gate);
    s.gate = p => { gate.position.set(k.lerp(-4.43, -4.69, k.clamp(p * 4)), 0, -.1 + 2.85 * k.clamp((p - .25) / .75)); }; s.gate(0);
    s.boards = [back, left, right]; w.put(s.boards);
  }
  if (st.sand) { s.sand = h_unit(h_m('#6f665b', { rough: 1 })); h_set(s.sand, -h_HX, h_HX, h_Y.sheet, h_Y.sand, h_ZB, h_ZF + .002); w.put(s.sand); }
  if (st.pipes) {
    const at = i => ({ at: [h_px(i), h_Y.pipe, .31], rot: [Math.PI / 2, 0, 0] });
    s.pipes = K.many(22, K.cyl(.11, .11, 11.42, 'plastic', { color: h_BLK, seg: 20 }), at);
    s.cores = K.many(22, K.cyl(.068, .068, .02, 'glow', { color: '#7fd2f5', seg: 20, mat: { power: .7 } }), i => ({ at: [h_px(i), h_Y.pipe, 6.025], rot: [Math.PI / 2, 0, 0] }));
    s.frost = K.many(308, K.cyl(.119, .119, .5, 'matte', { color: '#eef7fc', seg: 16 }), () => null);
    s.setFrost = p => s.frost.refresh(n => { const i = Math.floor(n / 14), j = n % 14, a = k.clamp((p * 1.25 - j / 14 - k.rand(i) * .18) * 7); return a <= 0 ? null : { at: [h_px(i), h_Y.pipe, -5.05 + j * .81 + (k.rand(n) - .5) * .2], rot: [Math.PI / 2, 0, 0], s: [1, a * (.7 + k.rand(n + 50) * .5), 1] }; }); s.setFrost(st.frost ? 1 : 0);
    s.head = K.group(K.cyl(.15, .15, 8.5, 'plastic', { color: h_BLK, at: [0, .1, -5.5], rot: [0, 0, Math.PI / 2] }), K.many(22, K.cyl(.14, .14, .16, 'metal', { color: '#6b7076', seg: 16 }), i => ({ at: [h_px(i), .07, -5.3], rot: [Math.PI / 2, 0, 0] })), K.tube([[-5.42, .7, -4.9], [-5, 1.5, -5.1], [-4.4, 1.66, -5.3], [-4, 1.2, -5.45], [-3.95, .1, -5.5]], .1, 'plastic', { color: h_BLK }), K.tube([[-5.42, .7, -4.2], [-4.95, 1.5, -4.45], [-4.3, 1.68, -4.8], [-3.55, 1.15, -5.25], [-3.4, .1, -5.5]], .1, 'plastic', { color: h_BLK }));
    w.put(s.pipes, s.cores, s.frost, s.head);
    if (st.pulse) { s.pulses = K.many(66, K.cyl(.13, .13, .55, 'glow', { color: '#6fd0ff', seg: 16, mat: { power: .9 } }), () => null); s.setPulse = (t, on) => s.pulses.refresh(n => { if (!on) return null; const i = n % 22, u = ((t * .32 + Math.floor(n / 22) / 3 + (i % 5) * .045) % 1); return { at: [h_px(i), h_Y.pipe, i % 2 ? 5.6 - u * 10.7 : -5.1 + u * 10.7], rot: [Math.PI / 2, 0, 0], s: [1, Math.min(1, Math.min(u, 1 - u) * 12), 1] }; }); w.put(s.pulses); }
  }
  if (st.chiller) { s.chill = h_chiller(K); s.chill.position.set(-6.3, 0, -4.6); w.put(s.chill); }
  if (st.clear) { s.clear = h_unit(h_m('#bfe3f2', { rough: .1, op: .36 }), 3); s.clearF = h_unit(h_m('#a9d9ee', { rough: .15, op: .42 }), 4); h_set(s.clear, -h_HX, h_HX, h_Y.sand, h_Y.clear, h_ZB, h_ZF); h_set(s.clearF, -h_HX, h_HX, h_Y.sand, h_Y.clear, h_ZF, h_ZF + .012); w.put(s.clear, s.clearF); }
  if (st.white) { s.white = h_unit(h_m('#ffffff', { rough: .45, em: '#ffffff', ei: .08 })); h_set(s.white, -h_HX, h_HX, h_Y.clear + .002, h_Y.white, h_ZB, h_ZF + .008); w.put(s.white); }
  if (st.top) { s.top = h_unit(h_m('#d6eefa', { rough: .06, op: .26 }), 5); s.topF = h_unit(h_m('#9fd2ec', { rough: .15, op: .75 }), 6); h_set(s.top, -h_HX, h_HX, h_Y.white + .003, h_Y.top, h_ZB, h_ZF); h_set(s.topF, -h_HX, h_HX, h_Y.white, h_Y.top, h_ZF, h_ZF + .012); w.put(s.top, s.topF); }
  if (st.gate) w.put(K.slab([[0, 0], [-2.9, 0], [0, .54]], 2.7, 'planks', { color: '#c79a68', at: [-4.5, 0, -.1], bevel: 0 }));
  return s;
};

// ---------- machines and tools ----------
const h_tanker = K => {
  const g = K.make.dumpTruck(h_YEL); g.children[g.children.length - 1].visible = false;
  g.add(K.cyl(1.02, 1.02, 4.3, 'paint', { color: '#e9eef1', at: [0, 2.13, -.95], rot: [Math.PI / 2, 0, 0] }));
  for (const z of [-3.1, 1.2]) { const c = K.ball(1.02, 'paint', { color: '#e9eef1', at: [0, 2.13, z] }); c.scale.z = .25; g.add(c); }
  for (const z of [-2.6, -.95, .7]) g.add(K.cyl(1.05, 1.05, .16, 'paint', { color: h_BLU, at: [0, 2.13, z], rot: [Math.PI / 2, 0, 0] }), K.box(1.5, .5, .22, 'metal', { color: '#3a3d42', at: [0, 1.2, z] }));
  g.add(K.cyl(.32, .32, .2, 'metal', { color: '#6a6f75', at: [0, 3.18, -.95] }), K.box(.5, .06, 3.6, 'metal', { color: '#5a5f66', at: [0, 3.14, -.95] }), K.cyl(.13, .13, .4, 'metal', { color: h_BLK, at: [1.05, 1.5, .1], rot: [0, 0, Math.PI / 2] }));
  return g;
};
const h_grader = K => {
  const g = K.group(), wh = [], y = 'paint', dk = '#2a2b2e', wheel = (x, z, r) => { const w = K.make.wheel(r, .42); w.position.set(x, r, z); wh.push([w, r]); g.add(w); };
  for (const s of [-1, 1]) { wheel(s * 1.02, -3.2, .6); wheel(s * 1.02, -1.9, .6); wheel(s * 1.02, 3.1, .56); g.add(K.box(.2, .3, 1.7, y, { color: dk, at: [s * .72, .65, -2.55] })); }
  g.add(K.box(1.35, .4, 3.4, y, { color: dk, at: [0, 1, -2.3] }), K.box(1.5, 1, 2.4, y, { color: h_YEL, at: [0, 1.65, -2.7], r: .12 }), K.box(1.2, .7, .1, 'metal', { color: dk, at: [0, 1.6, -3.92] }), K.cyl(.07, .07, .8, 'metal', { color: '#333', at: [.45, 2.45, -2.6] }));
  g.add(K.box(1.3, .5, 1.3, y, { color: h_YEL, at: [0, 1.45, -.75], r: .06 }), K.box(1.25, 1.15, 1.2, 'glass', { color: '#9fc6d6', at: [0, 2.25, -.75] }), K.box(1.5, .12, 1.5, y, { color: h_YEL, at: [0, 2.88, -.75] }), K.box(.45, .6, .45, 'cloth', { color: '#333', at: [0, 1.95, -.85] }));
  for (const x of [-.62, .62]) for (const z of [-1.33, -.17]) g.add(K.box(.08, 1.2, .08, y, { color: h_YEL, at: [x, 2.25, z] }));
  g.add(K.slab([[-.4, 1.15], [.3, 1.75], [2.6, 1.85], [3.3, 1.5], [3.3, .75], [2.95, .75], [2.95, 1.35], [2.4, 1.5], [.4, 1.4], [-.4, .85]], .42, y, { color: h_YEL, rot: [0, -Math.PI / 2, 0], bevel: .04 }), K.box(1.7, .22, .24, y, { color: dk, at: [0, .6, 3.1] }));
  g.add(K.ring(.62, .08, 'metal', { color: '#4a4c50', at: [0, .8, .95], rot: [Math.PI / 2, 0, 0] }), h_rod(K, [-.4, .8, 1.4], [0, .85, 2.95], .06), h_rod(K, [.4, .8, 1.4], [0, .85, 2.95], .06), h_rod(K, [-.6, .8, .95], [-.25, 1.75, 1.1], .06, 'metal', '#c9ced3'), h_rod(K, [.6, .8, .95], [.25, 1.75, 1.1], .06, 'metal', '#c9ced3'), K.box(.5, .3, .3, y, { color: dk, at: [0, .62, .95] }));
  g.add(K.slab([[.14, 0], [.02, .2], [.02, .44], [.16, .64], [.22, .62], [.1, .43], [.1, .21], [.2, 0]], 3.8, 'metal', { color: '#8c9298', rot: [0, -Math.PI / 2, 0], at: [0, 0, .85], bevel: .01 }));
  g.roll = d => wh.forEach(([w, r]) => { w.rotation.x = d / r; }); return g;
};
const h_zam = K => {
  const g = K.group(), wh = [], y = 'paint', dk = '#2a2b2e';
  g.add(K.box(1.5, .3, 3.4, y, { color: dk, at: [0, .55, .1] }), K.box(1.9, 1.05, 1.75, y, { color: h_YEL, at: [0, 1.2, .98], r: .1 }), K.box(1.94, .16, 1.78, y, { color: '#ffffff', at: [0, 1.05, .98] }), K.box(1.6, .1, 1.4, y, { color: '#d99710', at: [0, 1.76, .98] }), K.box(1.9, .62, 1.65, y, { color: h_YEL, at: [0, .95, -.72], r: .08 }), K.box(1.5, .45, .3, y, { color: dk, at: [0, .8, 1.86] }));
  for (const s of [-1, 1]) { g.add(K.box(.3, .15, .06, 'glow', { color: '#fff1c9', at: [s * .6, 1.4, 1.87], mat: { power: 1 } })); for (const z of [1.1, -1.1]) { const w = K.make.wheel(.4, .28); w.position.set(s * .86, .4, z); wh.push(w); g.add(w); } }
  g.add(K.box(.55, .1, .5, 'cloth', { color: '#222', at: [0, 1.32, -1.15] }), K.box(.55, .6, .1, 'cloth', { color: '#222', at: [0, 1.6, -1.42] }), h_rod(K, [0, 1.2, -.15], [0, 1.72, -.42], .035), K.ring(.18, .025, 'plastic', { color: '#222', at: [0, 1.74, -.43], rot: [-1.1, 0, 0] }));
  const man = K.make.person({ shirt: '#2f5f9f', hat: '#e8edf0' }); man.position.set(0, .5, -.98); man.pose({ armL: .75, armR: .75 }); g.add(man);
  g.add(K.box(2.2, .34, .62, y, { color: dk, at: [0, .25, -2.02], r: .04 }), K.box(2.2, .06, .1, 'steel', { color: '#dfe5ea', at: [0, .04, -1.68] }), K.cyl(.06, .06, 2.1, 'chrome', { color: '#c9d2d8', at: [0, .47, -2.1], rot: [0, 0, Math.PI / 2] }), K.box(2.2, .1, .14, 'cloth', { color: '#3a6ea0', at: [0, .06, -2.38] }), h_rod(K, [-.6, .7, -1.45], [-.6, .4, -2], .05), h_rod(K, [.6, .7, -1.45], [.6, .4, -2], .05), h_rod(K, [.7, .95, -1.5], [.7, .47, -2.1], .04, 'plastic', h_BLU));
  g.rotation.order = 'YXZ';
  g.drive = (x, z, dir, d) => { const f = h_ramp(x + dir * 1.1), r = h_ramp(x - dir * 1.1); g.position.set(x, (f + r) / 2, z); g.rotation.set(-Math.atan((f - r) / 2.2), dir * Math.PI / 2, 0); wh.forEach(w => { w.rotation.x = d / .4; }); }; return g;
};
const h_gantry = (K, k) => {
  const g = K.group(K.box(9.1, .18, .2, 'paint', { color: h_YEL, at: [0, 1.82, 0] }), K.cyl(.06, .06, 8.4, 'metal', { color: h_BLK, at: [0, 1.05, 0], rot: [0, 0, Math.PI / 2] }));
  for (const s of [-1, 1]) { g.add(K.box(.16, .4, .5, 'paint', { color: h_YEL, at: [s * 4.43, 1.65, 0] })); for (const z of [-.18, .18]) g.add(K.cyl(.09, .09, .16, 'rubber', { color: '#222', at: [s * 4.43, 1.46, z], rot: [0, 0, Math.PI / 2] })); }
  for (const x of [-3.6, -1.2, 1.2, 3.6]) g.add(K.cyl(.035, .035, .78, 'metal', { color: '#555b62', at: [x, 1.43, 0] }));
  g.add(K.many(20, K.cone(.06, .13, 'metal', { color: '#aeb5bb', seg: 12 }), i => ({ at: [-3.99 + i * .42, .97, 0] }))); return g;
};
const h_shovel = K => {
  const g = K.group(K.cyl(.028, .028, 1.12, 'paint', { color: h_YEL, at: [0, .14, 0], seg: 14 }), K.slab([[-.17, -.3], [.17, -.3], [.18, -.62], [0, -.82], [-.18, -.62]], .025, 'steel', { color: '#c3cad0', bevel: .008 }), K.cyl(.045, .035, .2, 'steel', { color: '#8d949b', at: [0, -.33, 0] }), K.ring(.085, .02, 'plastic', { color: '#222', at: [0, .75, 0] })); return g;
};
const h_plates = (K, k) => {
  const nx = 5, nz = 6, P = [], plates = [], E = [], g = K.group(), m = h_m('#e2f3fb', { rough: .25 });
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) P.push([-h_HX + 8.7 * i / nx + (i && i < nx ? (k.rand(i * 7 + j * 13) - .5) * .95 : 0), h_ZB + 11.85 * j / nz + (j && j < nz ? (k.rand(i * 11 + j * 5 + 40) - .5) * 1.1 : 0)]);
  const at = (i, j) => P[j * (nx + 1) + i];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const c = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], cx = c.reduce((a, p) => a + p[0], 0) / 4, cz = c.reduce((a, p) => a + p[1], 0) / 4;
    const geo = new THREE.ExtrudeGeometry(new THREE.Shape(c.map(p => new THREE.Vector2(p[0] - cx, -(p[1] - cz)))), { depth: .07, bevelEnabled: false }); geo.rotateX(-Math.PI / 2);
    const q = new THREE.Mesh(geo, m); q.castShadow = q.receiveShadow = true; q.userData = { cx, cz, i: j * nx + i, edge: Math.min(cx + h_HX, h_HX - cx, cz - h_ZB) }; plates.push(q); g.add(q);
  }
  for (let j = 1; j < nz; j++) for (let i = 0; i < nx; i++) E.push([at(i, j), at(i + 1, j)]);
  for (let j = 0; j < nz; j++) for (let i = 1; i < nx; i++) E.push([at(i, j), at(i, j + 1)]);
  g.plates = plates;
  g.cracks = K.many(E.length, K.box(1, .014, .07, 'matte', { color: '#0d4c8c', r: 0 }), () => null);
  g.setCracks = f => g.cracks.refresh(n => { const [a, b] = E[n], x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, p = f(x, z); return p <= 0 ? null : { at: [x, .717, z], rot: [0, -Math.atan2(b[1] - a[1], b[0] - a[0]), 0], s: [Math.hypot(b[0] - a[0], b[1] - a[1]) * p, 1, .5 + p * .5] }; });
  return g;
};
const h_crew = (K, i) => K.make.person({ hat: '#ffffff', vest: true, shirt: ['#3f77b5', '#4d6b52', '#7a4a6a'][i % 3] });
const h_skaters = (K, n) => [...Array(n)].map((_, i) => K.make.person({ shirt: ['#2f6fd0', '#e08a1e', '#2f9a63', '#8a3fb0', '#d23f6a', '#1f8f9c'][i % 6], trousers: ['#2b3140', '#3d3a46', '#28384a'][i % 3], hair: ['#4a3323', '#1f1a18', '#a8743a'][i % 3] }));
const h_loop = (a, r = 1) => [3.2 * r * Math.cos(a), -.2 + 4.4 * r * Math.sin(a)];
// strip of ice with a changing top profile, seen end-on at the cut
const h_prof = (ct, cf, o = {}) => {
  const n = 870, mk = () => { const g = new THREE.BufferGeometry(), idx = []; g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((n + 1) * 6), 3)); for (let i = 0; i < n; i++) idx.push(i, i + 1, i + n + 1, i + 1, i + n + 2, i + n + 1); g.setIndex(idx); return g; };
  const mt = h_m(ct, { rough: .25, double: true, ...o }), mf = h_m(cf, { rough: .4, double: true, ...o }), top = new THREE.Mesh(mk(), mt), face = new THREE.Mesh(mk(), mf), g = new THREE.Group(); top.frustumCulled = face.frustumCulled = false; top.receiveShadow = true; g.add(top, face);
  g.mt = mt; g.mf = mf; g.set = (T, B, zf) => { const a = top.geometry.attributes.position, b = face.geometry.attributes.position; for (let i = 0; i <= n; i++) { const x = -h_HX + 8.7 * i / n, y = T(x); a.setXYZ(i, x, y, zf); a.setXYZ(i + n + 1, x, y, h_ZB); b.setXYZ(i, x, B(x), zf); b.setXYZ(i + n + 1, x, y, zf); } a.needsUpdate = b.needsUpdate = true; top.geometry.computeVertexNormals(); face.geometry.computeVertexNormals(); }; return g;
};

window.SCENES = [
  // 1. flood the bumpy lawn
  {
    build(K, k) {
      const s = h_site(K, k, { lawn: true }), lawn = h_lawn(K), tufts = h_tufts(K, k, 1500), film = h_film(), truck = h_tanker(K), man = h_crew(K, 0), man2 = h_crew(K, 1);
      tufts.update(h_height, () => true);
      truck.position.set(1.6, .04, -10); truck.rotation.y = Math.PI / 2;
      const hw = h_height(1.76, -2.05), N = [2, 1.32 + hw, -1.5], E = [1, h_height(1, 2) + .04, 2];
      man.position.set(1.76, hw, -2.05); man2.position.set(5.8, 0, -3.4); man2.rotation.y = -1;
      const hose = K.tube([[1.7, 1.5, -8.85], [2.2, .5, -8], [3.2, .12, -7], [3.6, h_height(3.6, -5) + .1, -5], [2.7, h_height(2.7, -3.4) + .12, -3.4], [2.1, hw + .8, -2.3], N], .085, 'rubber', { color: h_BLK, seg: 90 });
      const nozzle = K.box(.34, .1, .3, 'metal', { color: h_YEL, at: [N[0], N[1], N[2]] });
      const fan = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 10, 18), h_m(h_BLU, { rough: .1, op: .9, double: true })); fan.frustumCulled = false; fan.renderOrder = 3; fan.castShadow = true;
      const spl = K.spray({ n: 200, kind: 'water', from: j => [E[0] + (k.rand(j + .4) - .5) * 3.2, E[1] + .05, E[2] + (k.rand(j + .8) - .5) * .5], dir: [0, 2.6, .8], spread: 1.1, life: .6, size: .06 });
      const streaks = K.many(40, K.box(.08, 1, .02, h_m(h_BLU, { rough: .2 }), { r: 0 }), () => null);
      s.world.put(lawn, tufts, film, truck, man, man2, hose, nozzle, fan, spl, streaks);
      return { world: s.world, s, lawn, film, fan, spl, streaks, man, man2, truck, N, E };
    },
    draw(o, t, d, k, K) {
      o.s.life(t); o.truck.roll(0);
      const wob = (x, z) => 1 + .16 * Math.sin(x * 1.9 + z) + .1 * Math.sin(z * 2.7 - x), R0 = 3.6 + 1.3 * k.prog(t, 0, 2.6, k.out), R = R0 * (1 - .7 * k.prog(t, 3.8, 5.4)) * (1 - k.prog(t, 6.2, 7.4));
      const head = k.prog(t, 5.7, 7.2) * 1.05, tail = k.prog(t, 7, 8.4) * .9 - .001, lvl = k.lerp(-.46, -.17, k.prog(t, 6.1, 7.9));
      const stream = (x, z, a, b) => { const u = ((x - 1) * -3.9 + (z - 2) * -6.1) / 52.42, q = ((x - 1) * -6.1 - (z - 2) * -3.9) / 7.24, m = .45 * Math.sin(u * 9); return u > b && u < a ? k.clamp((.6 - Math.abs(q - m)) / .35) : 0; };
      o.lawn.update(h_height, (x, z, y) => { const r = Math.hypot(x - 1, z - 2), wet = Math.max(k.clamp((R0 * wob(x, z) - r) / .6), stream(x, z, head, -1)) * .38; return h_lawnCol(x, z, y, wet, false); });
      o.film.update((x, z) => {
        const h = h_height(x, z), r = Math.hypot(x - 1, z - 2); let f = k.clamp((R * wob(x, z) - r) / .8) * .08 - Math.max(0, h - .3) * .3;
        f = Math.max(0, f, stream(x, z, head, tail) * .08); let y = h - .05 + Math.min(1, f / .02) * .05 + f + (f > .01 ? .01 * Math.sin(x * 5 + z * 4 - t * 9) : 0);
        if (Math.hypot(x + 2.9, z + 4.1) < 2.4 && h < lvl) y = Math.max(y, lvl + .004 * Math.sin(x * 6 + t * 5)); return y;
      });
      const cut = k.prog(t, 3.35, 3.75, k.linear), p = o.fan.geometry.attributes.position; o.fan.visible = cut < .99;
      for (let r = 0; r < 19; r++) for (let c = 0; c < 11; c++) { const u = Math.max(r / 18, cut), v = c / 10 - .5, wd = .2 + 3.1 * u; p.setXYZ(r * 11 + c, k.lerp(o.N[0], o.E[0], u) + v * wd, k.lerp(o.N[1], o.E[1], u) + 2.6 * u * (1 - u) + .05 * u * Math.sin(u * 15 - t * 17 + c * 1.7), k.lerp(o.N[2], o.E[2], u) + 1.2 * (.25 - v * v) * u); }
      p.needsUpdate = true; o.fan.geometry.computeVertexNormals();
      o.spl.tick(t + .7, 4.4);
      const sink = k.prog(t, 5.4, 7.6) * .9;
      o.streaks.refresh(i => { const x = .6 + (k.rand(i) - .5) * 7.4, a = 3.55 + k.rand(i + 20) * .9, L = (.5 + k.rand(i + 7) * 1.1) * k.prog(t, a, a + 1.1, k.out); return L < .01 ? null : { at: [x, h_height(x, 6) - .06 - sink - L / 2, 6.03], s: [.6 + k.rand(i + 3) * .9, L, 1] }; });
      o.man.pose({ armR: .9 + .05 * Math.sin(t * 9), armL: .8, look: cut >= 1 ? -.6 : 0 }); o.man2.pose({ armR: t > 6 ? 1.2 : .1 + .1 * Math.sin(t * 2), armL: .1 });
      if (t < 3.7) K.shot([5.5, 7.6, 22], [4.7, 7.1, 20.2], [-.6, .5, 0], [-.4, .5, 0], t / 3.7, { t });
      else if (t < 5.8) { K.shot([1.9, 3.4, 13.4], [1.1, 3.1, 12.6], [.5, .75, 5], [.4, .6, 5], (t - 3.7) / 2.1, { t }); h_lab(K, k, 'SOAKS IN', [.9, -.5, 6.04], t, 4.1, 5.7, { dx: -190, dy: -250 }); }
      else { K.shot([2.1, 4.9, 7.3], [1.3, 4.6, 6.4], [-2.2, .95, -4], [-2.7, 1, -4.1], (t - 5.8) / (d - 5.8), { t }); h_lab(K, k, 'LOWEST CORNER', [-2.9, -.15, -4.1], t, 7, d, { dx: 60, dy: -210 }); }
    }
  },
  // 2. grade, sheet, boards, water
  {
    build(K, k) {
      const s = h_site(K, k, { lawn: true, sheet: true, boards: true }), lawn = h_lawn(K), tufts = h_tufts(K, k, 1200), gr = h_grader(K), truck = h_tanker(K), men = [0, 1, 2].map(i => h_crew(K, i)), pool = h_pool(K);
      gr.rotation.y = Math.PI / 2; truck.position.set(1.6, .04, -10); truck.rotation.y = Math.PI / 2;
      const roll = K.group(K.cyl(1, 1, 8.7, 'cloth', { color: '#cfdbe5', rot: [0, 0, Math.PI / 2] }), K.cyl(.3, .3, 8.8, 'metal', { color: '#6b7076', rot: [0, 0, Math.PI / 2] }), K.box(8.72, .05, .3, 'cloth', { color: '#aebecb', at: [0, .97, 0] }));
      const st = { x: 0, y: 0 }, clods = K.spray({ n: 130, kind: 'dirt', from: j => [st.x + .25, .1, 2.1 + k.rand(j + .3) * 3.7], dir: [1.6, 1.7, 0], spread: .8, life: .6, size: .09 }), dust = K.puff({ n: 12, from: [0, .2, 3.9], size: 1.8, life: 1.2 });
      const puffs = [[0, .1, -6.2], [-4.6, .1, 1], [4.6, .1, 1]].map(f => K.puff({ n: 12, from: f, size: 2.2, life: .9, rise: .8 }));
      const pipe = K.tube([[2.6, 1.5, -8.8], [2.6, 2.4, -7.6], [2.6, 2.3, -6.2], [2.6, 1.8, -5.35]], .11, 'rubber', { color: h_BLK }), jet = h_stick(h_m(h_BLU, { rough: .1, op: .9 }), 3), spl = K.spray({ n: 90, kind: 'water', from: () => [2.6, st.y, -5.2], dir: [0, 1.7, .7], spread: .9, life: .45, size: .06 });
      s.world.put(lawn, tufts, gr, truck, men, pool, roll, clods, dust, puffs, pipe, jet, spl);
      return { world: s.world, s, lawn, tufts, gr, truck, men, pool, roll, clods, dust, puffs, pipe, jet, spl, st };
    },
    draw(o, t, d, k, K) {
      o.s.life(t, 8);
      const bx = t < 1.7 ? k.lerp(-2.6, 4.9, t / 1.7) : 4.9 + (t - 1.7) * 9; o.st.x = bx;
      const bare = (x, z) => z < 2 || x < bx, H = (x, z) => (bare(x, z) ? h_Y.soil : h_height(x, z) * .6 + (x < bx + .55 ? .2 * (1 - (x - bx) / .55) : 0));
      o.lawn.update(H, (x, z, y) => h_lawnCol(x, z, y, 0, bare(x, z) || x < bx + .5)); o.tufts.update(H, (x, z) => !bare(x, z) && x > bx + .5);
      o.gr.visible = t < 2.9; o.gr.position.set(bx - .9, -.06, 3.9); o.gr.roll(bx); o.clods.tick(t + .6, 2.25); o.dust.position.x = Math.min(bx, 8) - .5; o.dust.tick(t + 1.2, 3); o.truck.roll(0);
      const p = k.prog(t, 2.65, 4), rz = k.lerp(-5.4, 5.84, p), r = k.lerp(.42, .11, p); o.roll.visible = t >= 2.3 && t < 4.3; o.roll.position.set(0, h_Y.sheet + r, rz); o.roll.scale.set(1, r, r); o.roll.rotation.x = rz / .3;
      h_set(o.s.sheet, -4.37, 4.37, h_Y.soil, h_Y.sheet, -5.87, t < 2.3 ? -5.87 : t < 4.05 ? rz : h_ZF + .016);
      o.men.forEach((m, i) => {
        if (t < 2.3) { m.position.set([-5.6, -6.2, 5.6][i], 0, [-2.5, .5, -5][i]); m.rotation.y = [1.2, 1.4, -.8][i]; m.pose({ armR: .2 + .2 * Math.sin(t * 4 + i) }); }
        else if (t < 4.3 && i < 2) { m.position.set(i ? 2.4 : -2.4, h_Y.sheet, rz - .95); m.rotation.y = 0; m.pose({ walk: rz * .7, armL: .75, armR: .75, bend: .45 }); }
        else { m.position.set([-6, -6.3, 5.8][i], 0, [-3, 2.5, -3.5][i]); m.rotation.y = [1.5, 1.6, -1.5][i]; m.pose({ armL: .9 + .15 * Math.sin(t * 5 + i), armR: .9 + .15 * Math.cos(t * 5 + i) }); }
      });
      o.s.boards.forEach((b, i) => { const a = 4.4 + i * .25, q = t - a - .32; b.visible = t > a; b.position.y = 6 * (1 - k.prog(t, a, a + .32, k.in)) + (q > 0 ? .09 * Math.abs(Math.sin(q * 16)) * Math.exp(-q * 9) : 0); o.puffs[i].tick(q, .9); });
      o.s.lap(k.prog(t, 5.15, 5.55));
      const lv = k.lerp(h_Y.sheet, h_Y.deep, k.prog(t, 5.45, 6.9)); o.st.y = lv; o.pool.level(lv, t);
      o.pipe.visible = t >= 4.95; o.jet.visible = t > 5.35 && t < 7; h_link(o.jet, [2.6, 1.8, -5.33], [2.6, lv, -5.18], .1); o.spl.tick(t - 5.4, 1.6);
      if (t < 2.3) K.shot([5.5, 8.6, 21.6], [5.1, 7.9, 20.2], [-.5, .6, 0], [-.2, .5, .5], t / 2.3, { t, shake: .015 });
      else if (t < 4.3) K.shot([3.6, 6.4, 18.8], [2.8, 5.8, 17.6], [-.2, .3, 0], [-.1, .2, 1], (t - 2.3) / 2, { t });
      else K.shot([5.5, 8.8, 21.8], [4.4, 6.6, 18.2], [-.5, .8, 0], [-.3, .5, 1], k.prog(t, 4.3, d, k.linear), { t });
      h_lab(K, k, 'WATERPROOF SHEET', [.8, 0, 1], t, 3.3, 4.25, { dx: 60, dy: -330 }); h_lab(K, k, 'STAYS LEVEL', [.2, .5, 6.02], t, 6.6, d, { dx: 0, dy: -330 });
    }
  },
  // 3. night: thin lid, shovel, cracks
  {
    build(K, k) {
      const s = h_site(K, k, { light: 'night', sheet: true, boards: true }), pool = h_pool(K), pl = h_plates(K, k), sh = h_shovel(K), crate = K.group(K.box(.5, 1, .6, 'planks', { color: '#b07a48', at: [4.88, .5, 4.2] }), K.box(.54, .08, .64, 'wood', { color: '#8a5c34', at: [4.88, .12, 4.2] }), K.box(.54, .08, .64, 'wood', { color: '#8a5c34', at: [4.88, .9, 4.2] }));
      sh.scale.setScalar(1);
      const wm = h_m('#3aa0e6', { rough: .08, op: .88 }), wells = [[3, 4.2, 1.5, 1], [1.4, 3.4, .9, .7], [2.6, 2.1, .8, 1], [.2, 4.7, .9, .55]].map(([x, z, a, b]) => { const q = K.cyl(1, 1, .02, wm, { at: [x, .735, z] }); q.castShadow = false; q.renderOrder = 4; q.userData = { a, b, x, z }; return q; });
      const spl = K.spray({ n: 120, kind: 'water', from: j => [3 + (k.rand(j + .2) - .5) * 1.4, .74, 4.2 + (k.rand(j + .6) - .5) * .5], dir: [0, 2.6, 0], spread: 1.1, life: .6, size: .055 }), mist = K.puff({ n: 12, from: [0, .8, 1], size: 4, life: 5, rise: .5, color: '#a9c4ea', opacity: .16 });
      s.world.put(pool, pl, pl.cracks, sh, crate, wells, spl, mist); return { world: s.world, s, pool, pl, sh, wells, spl, mist };
    },
    draw(o, t, d, k, K) {
      o.s.life(t, 14); o.pool.level(h_Y.deep, t * (1 - .7 * k.prog(t, 1.6, 3.2))); o.mist.tick(t + 5);
      const ct = (x, z) => 7.42 + Math.hypot(x - 3, z - 4.2) * .055;
      o.pl.plates.forEach(q => { const u = q.userData, a = 1.5 + Math.min(2.4, u.edge) * .32, g = k.prog(t, a, a + 1, k.out), c = k.prog(t, ct(u.cx, u.cz) + .25, ct(u.cx, u.cz) + 1.1, k.out), n = 1 / (1 + Math.hypot(u.cx - 3, u.cz - 4.2) * .18); q.visible = g > .01; q.scale.set(Math.max(.001, g * (1 - .07 * c)), 1, Math.max(.001, g * (1 - .07 * c))); q.position.set(u.cx, h_Y.deep - .018 + c * .025 * Math.sin(t * 2.2 + u.i) - c * .03 * n, u.cz); q.rotation.set((k.rand(u.i) - .5) * .24 * c * n + .012 * c * Math.sin(t * 2 + u.i), 0, (k.rand(u.i + 9) - .5) * .24 * c * n); });
      o.pl.setCracks((x, z) => k.prog(t, ct(x, z), ct(x, z) + .22, k.out));
      const a = k.prog(t, 6.45, 6.92, k.in), b = k.clamp((t - 6.92) / .28), sink = k.prog(t, 7.8, 9.4) * .05;
      o.sh.position.set(k.lerp(k.lerp(4.37, 3.9, a), 3, k.out(b)), k.lerp(k.lerp(1.72, 1.47, a), .755, b * b) - sink, 4.2); o.sh.rotation.set(0, 0, k.lerp(k.lerp(.45, 1.72, a), 1.571, b) + sink * 1.2);
      o.wells.forEach((q, i) => { const p = k.prog(t, 7.7 + i * .22, 9.4 + i * .2, k.out), u = q.userData; q.visible = p > .01; q.scale.set(Math.max(.001, u.a * p), 1, Math.max(.001, u.b * p)); }); o.spl.tick(t - 7.2, 1.7);
      if (t < 1.65) K.shot([5.4, 8.6, 21.6], [4.6, 7, 19], [-.6, .7, 0], [-.4, .6, 1], t / 1.65, { t });
      else if (t < 6.3) {
        K.shot([1.7, 2.7, 13], [.5, 1.8, 11.2], [.1, .45, 5.5], [0, .3, 5.5], (t - 1.65) / 4.65, { t });
        if (t > 4.5) { const p = k.prog(t, 4.6, 5.2); K.arrow([-.6, 2.5, 5.4], [-.6, .82, 5.4], p, '#8fdcff', 18); }
        h_lab(K, k, 'THIN ICE', [.9, .69, 6.02], t, 3.1, 6.2, { dx: 100, dy: -290 }); h_lab(K, k, 'LIQUID WATER', [.3, .2, 6.02], t, 5.3, 6.2, { dx: 0, dy: 200 });
      } else { K.shot([-.5, 3, 11], [4.6, 7.2, 18.8], [2.6, .95, 4.3], [-.4, .6, .8], k.prog(t, 7.75, d), { t, shake: t > 7.2 && t < 7.6 ? .03 : 0 }); h_lab(K, k, 'STILL A POND', [0, .7, 3], t, 8.8, d, { dx: 0, dy: -430 }); }
    }
  },
  // 4. drain, chiller, pipes, frost
  {
    build(K, k) {
      const s = h_site(K, k, { sheet: true, boards: true, sand: true, pipes: true, pulse: true, chiller: true }), pool = h_pool(K), pl = h_plates(K, k), men = [0, 1].map(i => h_crew(K, i));
      const rig = K.group(h_rod(K, [-.7, 1.75, -1.1], [0, 3.6, 0], .03), h_rod(K, [.7, 1.75, -1.1], [0, 3.6, 0], .03), h_rod(K, [-.7, 1.75, 1.1], [0, 3.6, 0], .03), h_rod(K, [.7, 1.75, 1.1], [0, 3.6, 0], .03), K.ring(.16, .05, 'metal', { color: h_YEL, at: [0, 3.68, 0] }), K.cyl(.04, .04, 24, 'metal', { color: '#333', at: [0, 15.8, 0], seg: 10 }));
      const dust = K.puff({ n: 14, from: [-6.3, .1, -3.6], size: 2.3, life: 1 }), sdust = K.puff({ n: 14, from: [0, .1, 1], size: 2.4, life: 1, color: '#a8977f', opacity: .5 }), pdust = K.puff({ n: 12, from: [0, .1, -5], size: 2, life: .9, color: '#d8dde0' });
      men[0].position.set(5.5, 0, 2.2); men[1].position.set(5.5, 0, -3); men.forEach(m => { m.rotation.y = -Math.PI / 2; }); s.world.put(pool, pl, men, rig, dust, sdust, pdust); return { world: s.world, s, pool, pl, men, rig, dust, sdust, pdust };
    },
    draw(o, t, d, k, K) {
      o.s.life(t, 2); const lv = k.lerp(h_Y.deep, h_Y.sheet, k.prog(t, 1.8, 2.75)); o.pool.level(lv, t * 1.4);
      const melt = (1 - .45 * k.prog(t, -.5, 1.9, k.linear)) * (1 - k.prog(t, 1.9, 2.65));
      o.pl.plates.forEach(q => { const u = q.userData, sc = .93 * melt; q.visible = sc > .02; q.scale.set(Math.max(.001, sc), 1, Math.max(.001, sc)); q.position.set(u.cx + .06 * Math.sin(t * 1.3 + u.i), lv - .018 + .02 * Math.sin(t * 2.4 + u.i), u.cz); q.rotation.set(.04 * Math.sin(t * 2 + u.i), 0, .04 * Math.cos(t * 1.8 + u.i * 2)); });
      const cy = 9 * (1 - k.prog(t, 2.35, 3.05, k.out)), up = 14 * k.prog(t, 3.5, 4.8, k.in); o.s.chill.position.y = cy; o.s.chill.visible = o.rig.visible = t > 2.3; if (t > 4.9) o.rig.visible = false; o.rig.position.set(-6.3, cy + up, -4.6); o.s.chill.spin(Math.max(0, t - 5.4)); o.dust.tick(t - 3, 1);
      const sx = k.lerp(-h_HX, h_HX, k.prog(t, 3.1, 4.1)); h_set(o.s.sand, -h_HX, sx, h_Y.sheet, h_Y.sand, h_ZB, h_ZF + .002); o.sdust.position.x = sx; o.sdust.tick(t - 3.1, 1.1);
      const pos = (i, z) => { const a = 4.2 + i * .055, p = k.prog(t, a, a + .55, k.out), q = k.prog(t, a + .48, a + .74, k.in); return t < a ? null : { at: [h_px(i) + (1 - p) * 9, k.lerp(1.66, h_Y.pipe, q), z], rot: [Math.PI / 2, 0, 0] }; };
      o.s.pipes.refresh(i => pos(i, .31)); o.s.cores.refresh(i => pos(i, 6.025));
      o.s.head.visible = t > 5.4; o.s.head.position.y = 4 * (1 - k.prog(t, 5.4, 5.95, k.in)); o.pdust.tick(t - 5.95, .9);
      o.s.setPulse(t, t > 6); o.s.setFrost(k.prog(t, 6.9, 9.3, k.linear)); o.men.forEach((m, i) => m.pose({ armL: t > 4 && t < 6 ? 1.3 + .2 * Math.sin(t * 7 + i) : .15, armR: t > 4 && t < 6 ? 1.3 + .2 * Math.cos(t * 7 + i) : .15 + .1 * Math.sin(t * 3) }));
      if (t < 4.2) { K.shot([4.9, 7.4, 20.4], [5.4, 8.7, 21.6], [-.6, .6, .5], [-.7, .7, 0], t / 4.2, { t }); if (t > 2.9) K.arrow([0, -1.9, 6.1], [0, -.25, 6.1], k.prog(t, 2.95, 3.5), '#8fdcff', 18); }
      else if (t < 6) K.shot([4.6, 7, 18.8], [3.8, 6.3, 17.6], [-.2, .4, .5], [-.3, .3, 1], (t - 4.2) / 1.8, { t });
      else { K.shot([-1.8, 2.2, 11.2], [-.9, 1.7, 9.9], [.2, .25, 4.5], [.3, .15, 4.5], (t - 6) / (d - 6), { t }); h_lab(K, k, 'COLD LIQUID', [h_px(11), h_Y.pipe, 6.04], t, 6.4, 8.3, { dx: 60, dy: 190 }); h_lab(K, k, 'FROST', [h_px(12), .2, 4.8], t, 8.4, d, { dx: 90, dy: -330 }); }
    }
  },
  // 5. thin coats
  {
    build(K, k) {
      const s = h_site(K, k, { sheet: true, boards: true, sand: true, pipes: true, frost: true, pulse: true, chiller: true }), gan = h_gantry(K, k), st = { z: 0, y: 0 };
      const coats = [0, 1, 2, 3].map(i => ({ body: h_unit(h_m('#c4e6f4', { rough: .08, op: .15 }), 3 + i), face: h_unit(h_m('#a9d9ee', { rough: .15, op: .4 }), 8 + i), line: h_unit(h_m('#ffffff', { rough: .5 }), 0) }));
      const curtain = h_unit(h_m('#5fb4ee', { rough: .1, op: .5 }), 14), drops = K.spray({ n: 200, kind: 'water', from: j => [(k.rand(j + .3) - .5) * 8.3, .95, st.z], dir: [0, -.6, 0], spread: .5, life: .34, size: .045 });
      const block = K.group(K.box(1.1, 1.1, 1.1, 'concrete', { color: '#9aa0a6', at: [0, .55, 0], r: .05 }), K.box(1.14, .1, 1.14, 'paint', { color: h_YEL, at: [0, .2, 0] }), K.box(1.14, .1, 1.14, 'paint', { color: h_YEL, at: [0, .9, 0] }), K.ring(.14, .04, 'steel', { color: '#4b4f55', at: [0, 1.2, 0] })), cable = K.group(h_rod(K, [0, 1.3, 0], [0, 18, 0], .03, 'metal', '#2b2e33'), K.ring(.1, .035, 'metal', { color: h_YEL, at: [0, 1.36, 0], rot: [0, 1.57, 0] })), puff = K.puff({ n: 14, from: [1.1, .4, 3.7], size: 1.6, life: .9, color: '#eef6fb', rise: .5 }), man = h_crew(K, 0);
      man.position.set(5.6, 0, 1); man.rotation.y = -Math.PI / 2; s.world.put(gan, coats.flatMap(c => [c.body, c.face, c.line]), curtain, drops, block, cable, puff, man); return { world: s.world, s, gan, coats, curtain, drops, block, cable, puff, man, st };
    },
    draw(o, t, d, k, K) {
      o.s.life(t, 30); o.s.chill.spin(t); o.s.setPulse(t, true);
      const P = [[1.8, 3], [4.15, 5.1], [5.4, 6.1], [6.25, 6.95]], B = -5.3, F = 5.55; let z = k.lerp(2.5, B, k.prog(t, -.3, 1.5)); P.forEach(([a, b], i) => { if (t >= a) z = i % 2 ? k.lerp(F, B, k.prog(t, a, b)) : k.lerp(B, F, k.prog(t, a, b)); });
      o.gan.position.set(0, 0, z); o.st.z = z; const th = (h_Y.clear - h_Y.sand) / 4; let top = h_Y.sand, on = false;
      const blue = h_col(h_BLU), ice = h_col('#c4e6f4'), iceF = h_col('#a9d9ee');
      o.coats.forEach((c, i) => {
        const [a, b] = P[i], y0 = h_Y.sand + i * th, y1 = y0 + th, go = t >= a, done = t >= b, wet = 1 - k.prog(t, b + .05, b + .6), z1 = !go ? 0 : done ? h_ZB : i % 2 ? z : h_ZB, z2 = !go ? 0 : done ? h_ZF : i % 2 ? h_ZF : z;
        h_set(c.body, -h_HX, h_HX, y0 + .001, y1, z1, z2); const fr = go && (done || i % 2); h_set(c.face, -h_HX, h_HX, y0, fr ? y1 : y0, h_ZF, h_ZF + .012); h_set(c.line, -h_HX, h_HX, y1 - .012, fr ? y1 : y1 - .012, h_ZF, h_ZF + .016);
        c.body.material.color.copy(ice).lerp(blue, wet); c.body.material.opacity = k.lerp(.14, .72, wet); c.face.material.color.copy(iceF).lerp(blue, wet); c.face.material.opacity = k.lerp(.4, .85, wet);
        if (go) top = y1; if (go && !done) on = true;
      });
      h_set(o.curtain, -4.15, 4.15, top, on ? .95 : top, z - .03, z + .03); o.drops.visible = on; o.drops.tick(t + 1);
      const by = 8 * (1 - k.prog(t, 6.9, 7.5, k.out)); o.block.visible = o.cable.visible = t > 6.88; o.block.position.set(1.1, h_Y.clear + by, 3.7); o.cable.position.set(1.1, h_Y.clear + by + 9 * k.prog(t, 8, 9.2, k.in), 3.7); o.puff.tick(t - 7.46, .9); o.man.pose({ armR: .8 + .1 * Math.sin(t * 3), armL: .2 });
      if (t < 2.2) K.shot([5.3, 8.2, 21.2], [4.7, 7.2, 19.6], [-.5, .6, 0], [-.3, .5, .5], t / 2.2, { t });
      else if (t < 5.35) { K.shot([2.4, 2.3, 11.6], [1.6, 1.9, 10.6], [.1, .4, 5], [0, .3, 5], (t - 2.2) / 3.15, { t }); h_lab(K, k, 'ONE THIN COAT', [.2, .01, 6.02], t, 2.8, 4.1, { dx: 0, dy: 210 }); }
      else { K.shot([3.4, 2.5, 12.2], [2.2, 2, 11], [.3, .5, 5], [.5, .55, 4.8], (t - 5.35) / (d - 5.35), { t }); h_lab(K, k, 'SOLID ICE', [-.3, .2, 6.02], t, 7.7, d, { dx: -60, dy: 220 }); }
    }
  },
  // 6. sun, white paint, top coat
  {
    build(K, k) {
      const s = h_site(K, k, { sun: 80, sheet: true, boards: true, sand: true, pipes: true, frost: true, pulse: true, chiller: true, clear: true, white: true, top: true }), warm = h_unit(h_m('#ff6a1f', { rough: .8, op: 0, em: '#ff5a10', ei: .5 }), 1);
      const bm = h_m('#ffd94a', { op: .5, em: '#ffcf30', ei: .9 }), rays = [[-2.2, 5.5], [-1.1, 4.6], [0, 5.6], [1.1, 4.4], [2.1, 5.5], [3.2, 3.6], [-3.2, 2.6], [.4, 1.6]].map(([x, z]) => { const a = h_stick(bm, 9), b = h_stick(bm, 9); return { x, z, a, b }; });
      const pm = h_m('#7893a1', { rough: .9, op: .8 }), soft = [[-.8, 4.9, .8, .5], [1.3, 5, .7, .45], [-2.6, 3.4, 1, .6], [2.9, 3, .9, .7], [.4, 2.2, 1, .6], [-1.4, .2, 1.1, .7], [2, -1.4, 1, .8], [-3, -2.6, .9, .7]].map(([x, z, a, b]) => { const q = K.cyl(1, 1, .012, pm, { at: [x, h_Y.clear + .008, z] }); q.castShadow = false; q.renderOrder = 5; q.userData = { a, b }; return q; });
      const boom = K.group(K.box(.2, .18, 11.5, 'paint', { color: h_YEL, at: [0, 1.82, -.2] }), K.cyl(.06, .06, 10.9, 'metal', { color: h_BLK, at: [0, 1.05, -.3], rot: [Math.PI / 2, 0, 0] }), K.box(.5, .4, .16, 'paint', { color: h_YEL, at: [0, 1.65, -5.93] }), ...[-.18, .18].map(x => K.cyl(.09, .09, .16, 'rubber', { color: '#222', at: [x, 1.46, -5.93], rot: [Math.PI / 2, 0, 0] })), ...[-5, -2.4, .2, 2.8, 4.9].map(z => K.cyl(.035, .035, .78, 'metal', { color: '#555b62', at: [0, 1.43, z] })), K.many(24, K.cone(.06, .13, 'metal', { color: '#aeb5bb', seg: 12 }), i => ({ at: [0, .97, -5.5 + i * .455] })));
      const leg = K.group(K.box(.12, 1.25, .12, 'paint', { color: h_YEL, at: [0, .85, 5.45] }), K.box(.7, .1, .12, 'paint', { color: '#2a2b2e', at: [0, .27, 5.45] }), ...[-.28, .28].map(x => K.cyl(.15, .15, .12, 'rubber', { color: '#222', at: [x, .15, 5.45], rot: [Math.PI / 2, 0, 0] }))); boom.add(leg);
      const cw = h_unit(h_m('#ffffff', { op: .7, em: '#ffffff', ei: .15 }), 10), st = { x: 0 }, drops = K.spray({ n: 180, kind: 'water', from: j => [st.x, .95, (k.rand(j + .3) - .52) * 10.8], dir: [0, -.6, 0], spread: .5, life: .3, size: .045 });
      s.world.put(warm, rays.flatMap(r => [r.a, r.b]), soft, boom, cw, drops); return { world: s.world, s, warm, rays, soft, boom, leg, cw, drops, st };
    },
    draw(o, t, d, k, K) {
      o.s.life(t, 18); o.s.chill.spin(t); o.s.setPulse(t, true);
      const a = k.prog(t, 6.15, 6.95), c = k.prog(t, 7.35, 8.05), xb = t < 7.1 ? k.lerp(-4.1, 4.1, a) : k.lerp(4.1, -4.1, c), on1 = a > 0 && a < 1, on2 = c > 0 && c < 1; o.boom.position.x = xb; o.st.x = xb; o.leg.position.y = t < 7.1 ? h_Y.clear : h_Y.white;
      const wx = a <= 0 ? -h_HX : a >= 1 ? h_HX : xb; h_set(o.s.white, -h_HX, wx, h_Y.clear + .002, h_Y.white, h_ZB, h_ZF + .008);
      const tx = c <= 0 ? h_HX : c >= 1 ? -h_HX : xb; h_set(o.s.top, tx, h_HX, h_Y.white + .003, h_Y.top, h_ZB, h_ZF); h_set(o.s.topF, tx, h_HX, h_Y.white, h_Y.top, h_ZF, h_ZF + .012);
      h_set(o.cw, xb - .03, xb + .03, h_Y.clear, on1 || on2 ? .95 : h_Y.clear, -5.6, 5.3); o.cw.material.color.set(on2 ? '#6fbdf0' : '#ffffff'); o.drops.visible = on1 || on2; o.drops.tick(t + 1);
      const w = k.prog(t, 1.8, 3.2) * (1 - k.prog(t, 6.7, 7.8)); h_set(o.warm, -h_HX, h_HX, h_Y.sand, w > .01 ? h_Y.sand + .075 : h_Y.sand, h_ZB, h_ZF + .006); o.warm.material.opacity = .7 * w * (.92 + .08 * Math.sin(t * 3));
      o.soft.forEach((q, i) => { const p = k.prog(t, 3.2 + i * .1, 4 + i * .1, k.out) * (1 - k.prog(t, 6.2 + i * .06, 6.6 + i * .06)), u = q.userData; q.visible = p > .01 && q.position.x > wx - .2; q.scale.set(Math.max(.001, u.a * p), 1, Math.max(.001, u.b * p)); });
      const D = [.659, .743, .116];
      o.rays.forEach((r, i) => { const hit = wx > r.x, y = hit ? h_Y.white : h_Y.sand, L = 9, g = k.prog(t, -.5 + i * .09, .75 + i * .09, k.linear), S = [r.x + D[0] * L, y + D[1] * L, r.z + D[2] * L], E = [r.x + D[0] * L * (1 - g), y + D[1] * L * (1 - g), r.z + D[2] * L * (1 - g)], pu = .055 + .012 * Math.sin(t * 4 + i); h_link(o.rays[i].a, S, E, pu); r.a.visible = g > .01; const xh = -4.1 + 8.2 * k.clamp((r.x + 4.1) / 8.2), th = 6.25 + (xh + 4.1) / 8.2 * .6, b = hit ? k.prog(t, th, th + .5, k.out) : 0; r.b.visible = b > .02; h_link(r.b, [r.x, y, r.z], [r.x - D[0] * 3.4 * b, y + .01 + D[1] * 3.4 * b, r.z + D[2] * 3.4 * b], pu); });
      if (t < 4.45) { K.shot([1.9, 2.6, 12], [1.1, 2, 10.8], [.2, .6, 5], [.1, .4, 5], t / 4.45, { t }); h_lab(K, k, 'CLEAR ICE', [-.9, .28, 6.02], t, .9, 2.4, { dx: -20, dy: 230 }); h_lab(K, k, 'WARM BASE', [.2, -.03, 6.02], t, 2.6, 4.4, { dx: 40, dy: 220 }); }
      else if (t < 7.1) K.shot([5.3, 8.4, 21.4], [4.6, 7.3, 19.8], [-.5, .7, 0], [-.3, .6, .4], (t - 4.45) / 2.65, { t });
      else { K.shot([2.8, 2, 11], [1.8, 1.6, 9.8], [.4, .4, 5], [.3, .32, 5], (t - 7.1) / (d - 7.1), { t }); h_lab(K, k, 'WHITE PAINT', [-.2, .395, 6.02], t, 7.15, d, { dx: -110, dy: 230 }); h_lab(K, k, 'CLEAR COAT', [.9, .5, 6.02], t, 8, d, { dx: 90, dy: -260 }); }
    }
  },
  // 7. grooves, then the hot-water fix
  {
    build(K, k) {
      const s = h_site(K, k, { sheet: true, boards: true, sand: true, pipes: true, frost: true, chiller: true, clear: true, white: true, top: true, gate: true }), men = h_skaters(K, 5), zam = h_zam(K), st = { x: 0, z: 4.8 };
      const rm = h_m('#dce8ef', { rough: .95 }), roughA = h_unit(rm), roughB = h_unit(rm), film = h_unit(h_m('#3a9fe6', { rough: .06, op: .8 }), 7), gloss = h_unit(h_m('#fbfeff', { rough: .03, em: '#ffffff', ei: .08 }));
      const gv = K.many(230, K.box(1, .008, .05, 'matte', { color: '#7fa9c2', r: 0 }), () => null), shav = K.many(170, K.ball(.05, 'snow'), () => null);
      const kick = K.spray({ n: 110, kind: 'snow', from: j => [st.x + .15, h_Y.top + .05, st.z + (k.rand(j + .3) - .5) * 2.1], dir: [.9, 1.1, 0], spread: .5, life: .4, size: .045 }), steam = K.puff({ n: 18, from: [0, h_Y.top + .12, 4.9], size: 1.1, life: 1.5, rise: 1, color: '#ffffff', opacity: .6 }), steam2 = K.puff({ n: 12, from: [0, h_Y.top + .03, 5.5], size: .3, life: 1.4, rise: .3, color: '#ffffff', opacity: .4 });
      const prof = h_prof('#eef8fd', '#86bfdf'), wat = h_prof('#3a9fe6', h_BLU, { op: .92 }); prof.renderOrder = 0; wat.children.forEach(q => { q.renderOrder = 8; });
      s.world.put(men, zam, roughA, roughB, film, gloss, gv, shav, kick, steam, steam2, prof, wat); return { world: s.world, s, men, zam, roughA, roughB, film, gloss, gv, shav, kick, steam, steam2, prof, wat, st };
    },
    draw(o, t, d, k, K) {
      o.s.life(t, 5); o.s.chill.spin(t); const A = t < 5.5, C = t >= 5.5 && t < 8.9, D = t >= 8.9, y = h_Y.top;
      o.s.gate(A ? k.prog(t, 1.5, 2.1) : 1);
      const file = (i, T) => { const x = -5.2 + i * .9 - (T - 2.6) * 3.6; return [x, -.1 + Math.min(5.2, Math.max(0, -7.5 - x) * 1.3)]; }, pos = (i, T) => { const a = h_loop(T * .75 + i * 1.257 + .4, i % 2 ? .72 : 1), b = file(i, T), p = k.prog(T, 1.5, 2.6); return [k.lerp(a[0], b[0], p), k.lerp(a[1], b[1], p)]; };
      o.men.forEach((m, i) => { const a = pos(i, t), b = pos(i, t + .03); m.visible = A && a[0] > -11.5; m.position.set(a[0], h_ramp(a[0]) + .01, a[1]); m.rotation.set(0, Math.atan2(b[0] - a[0], b[1] - a[1]), 0); m.pose({ walk: t * 1.1 + i * .3, bend: .15 }); });
      const mx = A ? -12.5 + Math.max(0, t - 4.2) * 4.2 : C ? k.lerp(-1.5, 2, (t - 5.5) / 3.4) : k.lerp(-1.5, 2, k.clamp((t - 8.9) / 4.2)), mz = A ? -.1 : C ? 4.8 : -3; o.zam.drive(mx, mz, 1, mx); const bx = mx - 1.68; o.st.x = bx; o.st.z = mz;
      const cut = C ? bx : -h_HX; h_set(o.roughA, -h_HX, h_HX, y, D ? y : y + .02, h_ZB, 3.65); h_set(o.roughB, cut, h_HX, y, D ? y : y + .02, 3.65, h_ZF + .01);
      h_set(o.film, Math.max(-h_HX, bx - 2.1), bx - .55, y + .001, C ? y + .02 : y, 3.68, h_ZF + .014); h_set(o.gloss, -h_HX, bx - .5, y, C ? y + .01 : y, 3.65, h_ZF + .012);
      const show = k.prog(t, -.3, 1.9, k.linear), free = (x, z) => !(C && z > 3.6 && x < bx + .5);
      o.gv.refresh(i => { if (D || i / 230 > show) return null; const a = k.rand(i) * 6.283, l = h_loop(a, .45 + k.rand(i + 11) * .75), front = i % 4 === 0, x = front ? (k.rand(i + 21) - .5) * 8 : l[0], z = front ? 3.8 + k.rand(i + 31) * 2 : l[1]; if (Math.abs(x) > 3.8 || Math.abs(z) > 5.9 || !free(x, z)) return null; return { at: [x, y + .024, Math.max(-5.3, z)], rot: [0, front ? (k.rand(i + 5) - .5) * 1.6 : -Math.atan2(4.4 * Math.cos(a), -3.2 * Math.sin(a)) + (k.rand(i + 5) - .5) * .5, 0], s: [.5 + k.rand(i + 7) * .7, 1, .7 + k.rand(i + 8) * .7] }; });
      o.shav.refresh(i => { if (D || i / 170 > show) return null; const x = (k.rand(i + 60) - .5) * 8.2, z = i % 3 ? (k.rand(i + 90) - .5) * 11 : 3.8 + k.rand(i + 90) * 2.1; return free(x, z) ? { at: [x, y + .03, z], s: [.6 + k.rand(i) * .8, .5, .6 + k.rand(i + 2) * .8] } : null; });
      o.kick.visible = C; o.kick.tick(t); o.steam.visible = C; o.steam.position.x = bx - 1.2; o.steam.tick(t); o.steam2.visible = D; o.steam2.tick(t - 8.4, 4);
      // the groove close-up at the cut edge
      h_set(o.s.top, -h_HX, h_HX, h_Y.white + .003, D ? .47 : y, h_ZB, h_ZF); h_set(o.s.topF, -h_HX, h_HX, h_Y.white, D ? .47 : y, h_ZF, h_ZF + .012); o.prof.visible = o.wat.visible = D;
      if (D) {
        const r = k.prog(t, 10.2, 11.2), fz = k.prog(t, 11.35, 12.2), xf = k.lerp(-.9, 5, k.prog(t, 8.95, 11.4, k.linear));
        const f = x => { const j0 = Math.round((x + 4.3) / .19); let v = 0, b = 0; for (let j = j0 - 1; j <= j0 + 1; j++) { const c = -4.3 + j * .19 + k.rand(j + 70) * .08, w = .035 + .025 * k.rand(j + 170), q = Math.abs(x - c); v = Math.max(v, k.lerp(k.clamp(1 - q / w), .72 * Math.exp(-(q / w) * (q / w) * .8), r)); b = Math.max(b, Math.exp(-Math.pow((q - w * 1.15) / .011, 2)) * (1 - r)); } return y - .052 * v + .011 * b * (1 - v); };
        const g = x => { const a = f(x); return k.lerp(a - .002, Math.max(a - .002, y + .006), k.clamp((xf - x) / .3)) + (1 - fz) * .0015 * Math.sin(x * 40 - t * 11) * k.clamp((xf - x) / .3); };
        o.prof.set(f, () => .465, h_ZF + .014); o.wat.set(g, x => f(x) - .003, h_ZF + .017);
        o.wat.mt.color.set('#3a9fe6').lerp(h_col('#f6fcff'), fz); o.wat.mf.color.set(h_BLU).lerp(h_col('#86bfdf'), fz); o.wat.mt.opacity = o.wat.mf.opacity = k.lerp(.9, 1, fz); o.wat.mt.roughness = k.lerp(.12, .03, fz);
      }
      if (A) K.shot([5, 8, 20], [4.3, 6.8, 14.8], [-.4, .5, 0], [-4.1, .5, -.3], k.prog(t, 1.7, 4.4), { t });
      else if (C) { K.shot([1.5, 2.5, 14], [2.1, 2.1, 13.1], [0, .8, 5], [.6, .75, 5], (t - 5.5) / 3.4, { t }); h_lab(K, k, 'BLADE', [bx, y + .05, 5.9], t, 6.1, 7.1, { dx: 40, dy: 210 }); h_lab(K, k, 'HOT WATER', [bx - .9, y + .02, 5.95], t, 7.25, 8.85, { dx: 60, dy: 220 }); }
      else { K.shot([.45, 1.12, 7.6], [.15, 1, 7.25], [.05, .53, 6], [0, .52, 6], (t - 8.9) / (d - 8.9), { t }); h_lab(K, k, 'GROOVES', [.08, .52, 6.02], t, 9, 10.3, { dx: 60, dy: 210 }); h_lab(K, k, 'EDGES MELT', [.05, .53, 6.02], t, 10.4, 11.4, { dx: 30, dy: 210 }); h_lab(K, k, 'SMOOTH ICE', [0, .546, 6], t, 11.9, d, { dx: 0, dy: -250 }); }
    }
  },
  // 8. the finished rink
  {
    build(K, k) {
      const s = h_site(K, k, { sheet: true, boards: true, sand: true, pipes: true, frost: true, chiller: true, clear: true, white: true, top: true, gate: true }), men = h_skaters(K, 6), spin = K.make.person({ shirt: '#ffb81c', trousers: '#2b3140' }), zam = h_zam(K), gloss = h_unit(h_m('#fbfeff', { rough: .04, em: '#ffffff', ei: .1 })), wet = h_unit(h_m('#7cc4ee', { rough: .04, op: .6 }), 7), man = h_crew(K, 1);
      h_set(gloss, -h_HX, h_HX, h_Y.top, h_Y.top + .008, h_ZB, h_ZF); man.position.set(5.7, 0, -1); man.rotation.y = -Math.PI / 2;
      const ice = K.spray({ n: 60, kind: 'snow', from: [1.1, h_Y.top + .03, .9], dir: [0, .7, 0], spread: .9, life: .5, size: .03 }), steam = K.puff({ n: 12, from: [0, h_Y.top + .1, -.1], size: 1, life: 1.3, rise: .9, color: '#ffffff', opacity: .5 });
      s.world.put(men, spin, zam, gloss, wet, man, ice, steam); return { world: s.world, s, men, spin, zam, wet, man, ice, steam };
    },
    draw(o, t, d, k, K) {
      o.s.life(t, 12); o.s.chill.spin(t); const mx = -1 - 3.4 * Math.min(t, 3.9); o.zam.drive(mx, -.1, -1, -mx); o.s.gate(1 - k.prog(t, 3, 3.7));
      const wa = Math.max(-h_HX, mx + 2.2), wb = Math.min(1.2, wa + 2.4) - 2.4 * k.prog(t, 1.4, 2.3); h_set(o.wet, wa, Math.max(wa, wb), h_Y.top + .008, h_Y.top + .014, -1.2, 1); o.steam.position.x = Math.max(-3.6, mx + 2.8); o.steam.tick(t + 1.3, 2.9);
      const A0 = [3.8, 4.5, 5.2, 5.9, 6.6, 7.25], pos = (i, T) => h_loop(A0[i] + T * .7, i % 2 ? .84 : 1);
      o.men.forEach((m, i) => { const a = pos(i, t), b = pos(i, t + .03); m.position.set(a[0], h_Y.top + .01, a[1]); m.rotation.set(0, Math.atan2(b[0] - a[0], b[1] - a[1]), 0); m.pose({ walk: t * .9 + i * .37, bend: .18 }); });
      o.spin.position.set(1.1, h_Y.top + .01, .9); o.spin.rotation.set(0, t * 5, 0); o.spin.pose({ armL: 1.7, armR: 1.7 }); o.ice.tick(t + .5); o.man.pose({ armR: 1.7 + .2 * Math.sin(t * 7), armL: .1 });
      if (t < 1.95) K.shot([4.4, 6.4, 16.6], [4.7, 6.8, 17.4], [-1.1, .5, 0], [-.9, .5, 0], t / 1.95, { t });
      else { K.shot([4.9, 7.4, 19.4], [5.6, 9.1, 22.4], [-.4, .6, .4], [-.6, .7, 0], k.prog(t, 1.95, d, k.out), { t }); h_lab(K, k, 'LEVEL AND FROZEN', [-3.2, .56, -4.6], t, 3.7, d, { dx: 190, dy: -230 }); }
    }
  }
];

window.SFX = [
  [1, .1, 'splash'], [1, 5.9, 'whoosh'], [1, 7.2, 'splash'],
  [2, .4, 'whoosh'], [2, 2.7, 'whoosh'], [2, 4.72, 'thud'], [2, 4.97, 'thud'], [2, 5.22, 'thud'], [2, 5.5, 'rise'],
  [3, 1.7, 'rise'], [3, 7.2, 'thud'], [3, 7.5, 'tick'],
  [4, 1.9, 'splash'], [4, 3, 'thud'], [4, 4.2, 'whoosh'], [4, 5.95, 'thud'],
  [5, 1.8, 'whoosh'], [5, 7.45, 'thud'],
  [6, 6.2, 'whoosh'], [6, 7.4, 'whoosh'],
  [7, 6.2, 'whoosh'], [7, 9, 'splash'], [7, 12, 'ding'],
  [8, 3.8, 'ding']
];
window.SCENES[0] = {
  build(K, k) {
    const s = h_site(K, k, { lawn: true }), lawn = h_lawn(K), tufts = h_tufts(K, k, 1500), film = h_film(), truck = h_tanker(K), man = h_crew(K, 0), man2 = h_crew(K, 1);
    s.world.put(K.box(80, .3, 20, 'dirt', { color: '#b09070', at: [0, -1.76, 16.04], r: 0 }), K.many(30, K.make.rock(.2, 4), i => ({ at: [(k.rand(i) - .5) * 20, -1.58, 6.6 + k.rand(i + 9) * 7], rot: [0, k.rand(i + 4) * 6, 0], s: .5 + k.rand(i + 2) })));
    tufts.update(h_height, () => true);
    truck.position.set(1.6, .04, -10); truck.rotation.y = Math.PI / 2;
    const hw = h_height(1.76, -2.05), N = [2, 1.32 + hw, -1.5], E = [1, h_height(1, 2) + .04, 2];
    man.position.set(1.76, hw, -2.05); man2.position.set(5.8, 0, -3.4); man2.rotation.y = -1;
    const hose = K.tube([[1.7, 1.5, -8.85], [2.2, .5, -8], [3.2, .12, -7], [3.6, h_height(3.6, -5) + .1, -5], [2.7, h_height(2.7, -3.4) + .12, -3.4], [2.1, hw + .8, -2.3], N], .085, 'rubber', { color: h_BLK, seg: 90 });
    const nozzle = K.box(.34, .1, .3, 'metal', { color: h_YEL, at: [N[0], N[1], N[2]] });
    const fan = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 10, 18), h_m(h_BLU, { rough: .1, op: .9, double: true })); fan.frustumCulled = false; fan.renderOrder = 3; fan.castShadow = true;
    const spl = K.spray({ n: 200, kind: 'water', from: j => [E[0] + (k.rand(j + .4) - .5) * 3.6, E[1] + .05, E[2] + (k.rand(j + .8) - .5) * .5], dir: [0, 2.8, .8], spread: 1.2, life: .6, size: .07 });
    // a seep: wide at the top, tapering to a point, slightly wavy
    const geo = new THREE.CylinderGeometry(1, 1, 1, 16, 14, true).translate(0, -.5, 0), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = -p.getY(i), w = Math.pow(Math.max(0, 1 - u), .75) * (1 + .16 * Math.sin(u * 10)); p.setX(i, p.getX(i) * w + .22 * Math.sin(u * 5) * u); p.setZ(i, p.getZ(i) * w); }
    geo.computeVertexNormals();
    const halo = K.many(56, new THREE.Mesh(geo, h_m('#3a271b', { rough: 1, op: .5 })), () => null), seep = K.many(56, new THREE.Mesh(geo, h_m('#3a97dc', { rough: .4, op: .72 })), () => null);
    halo.renderOrder = 1; seep.renderOrder = 2; halo.castShadow = seep.castShadow = false;
    s.world.put(lawn, tufts, film, truck, man, man2, hose, nozzle, fan, spl, halo, seep);
    return { world: s.world, s, lawn, film, fan, spl, halo, seep, man, man2, truck, N, E };
  },
  draw(o, t, d, k, K) {
    o.s.life(t); o.truck.roll(0);
    const wob = (x, z) => 1 + .16 * Math.sin(x * 1.9 + z) + .1 * Math.sin(z * 2.7 - x), R0 = 4.1 + 1.5 * k.prog(t, 0, 2.6, k.out), R = R0 * (1 - .7 * k.prog(t, 3.8, 5.4)) * (1 - k.prog(t, 6.2, 7.4));
    const head = k.prog(t, 5.7, 7.2) * 1.05, tail = k.prog(t, 7, 8.4) * .9 - .001, lvl = k.lerp(-.46, -.17, k.prog(t, 6.1, 7.9));
    const stream = (x, z, a, b) => { const u = ((x - 1) * -3.9 + (z - 2) * -6.1) / 52.42, q = ((x - 1) * -6.1 - (z - 2) * -3.9) / 7.24, m = .45 * Math.sin(u * 9); return u > b && u < a ? k.clamp((.6 - Math.abs(q - m)) / .35) : 0; };
    o.lawn.update(h_height, (x, z, y) => { const r = Math.hypot(x - 1, z - 2), wet = Math.max(k.clamp((R0 * wob(x, z) - r) / .6), stream(x, z, head, -1)) * .38; return h_lawnCol(x, z, y, wet, false); });
    o.film.update((x, z) => {
      const h = h_height(x, z), r = Math.hypot(x - 1, z - 2); let f = k.clamp((R * wob(x, z) - r) / .8) * .09 - Math.max(0, h - .32) * .3;
      f = Math.max(0, f, stream(x, z, head, tail) * .08); let y = h - .05 + Math.min(1, f / .02) * .05 + f + (f > .01 ? .012 * Math.sin(x * 5 + z * 4 - t * 9) : 0);
      if (Math.hypot(x + 2.9, z + 4.1) < 2.4 && h < lvl) y = Math.max(y, lvl + .004 * Math.sin(x * 6 + t * 5)); return y;
    });
    const cut = k.prog(t, 3.35, 3.75, k.linear), p = o.fan.geometry.attributes.position; o.fan.visible = cut < .99;
    for (let r = 0; r < 19; r++) for (let c = 0; c < 11; c++) { const u = Math.max(r / 18, cut), v = c / 10 - .5, wd = .25 + 3.7 * u; p.setXYZ(r * 11 + c, k.lerp(o.N[0], o.E[0], u) + v * wd, k.lerp(o.N[1], o.E[1], u) + 2.6 * u * (1 - u) + .05 * u * Math.sin(u * 15 - t * 17 + c * 1.7), k.lerp(o.N[2], o.E[2], u) + 1.2 * (.25 - v * v) * u); }
    p.needsUpdate = true; o.fan.geometry.computeVertexNormals();
    o.spl.tick(t + .7, 4.4);
    // 14 seeps, each a trunk with three finer branches
    const place = (wide, long, z) => i => {
      const n = Math.floor(i / 4), b = i % 4, x = -3.7 + n * .57 + (k.rand(n) - .5) * .3, a = 3.6 + k.rand(n + 20) * .7, L = .6 + k.rand(n + 7) * .55, g = k.prog(t, a, a + 1.7, k.out), y0 = h_height(x, 6) - .04;
      if (g < .02) return null;
      if (!b) return { at: [x, y0, z], s: [(.1 + .06 * k.rand(n + 3)) * wide, L * g * long, .012] };
      const u = .18 + b * .17, bg = k.clamp((g - u) / (1 - u)), side = (b + n) % 2 ? 1 : -1; if (bg < .02) return null;
      return { at: [x + .03 * Math.sin(u * 5), y0 - u * L, z + .002], rot: [0, 0, side * (.55 + .3 * k.rand(i + 40))], s: [.05 * wide, L * (.55 - b * .09) * bg * long, .01] };
    };
    o.halo.refresh(place(2.1, 1.14, 6.026)); o.seep.refresh(place(1, 1, 6.045));
    o.man.pose({ armR: .9 + .05 * Math.sin(t * 9), armL: .8, look: cut >= 1 ? -.6 : 0 }); o.man2.pose({ armR: t > 6 ? 1.2 : .1 + .1 * Math.sin(t * 2), armL: .1 });
    if (t < 3.7) K.shot([2.8, 7.2, 18.2], [2.4, 6.8, 16.9], [-.1, 1.7, 0], [-.1, 1.6, 0], t / 3.7, { t });
    else if (t < 5.8) { K.shot([1.6, 2.6, 12.6], [.9, 2.4, 11.8], [.3, 0, 5], [.2, -.05, 5], (t - 3.7) / 2.1, { t }); h_lab(K, k, 'SOAKS IN', [.7, -.35, 6.05], t, 4.1, 5.7, { dx: -120, dy: -270 }); }
    else { K.shot([2.1, 4.9, 7.3], [1.3, 4.6, 6.4], [-2.2, .95, -4], [-2.7, 1, -4.1], (t - 5.8) / (d - 5.8), { t }); h_lab(K, k, 'LOWEST CORNER', [-2.9, -.15, -4.1], t, 7, d, { dx: 60, dy: -210 }); }
  }
};

window.SCENES[1] = {
  build(K, k) {
    const s = h_site(K, k, { lawn: true, sheet: true, boards: true }), lawn = h_lawn(K), tufts = h_tufts(K, k, 1200), gr = h_grader(K), truck = h_tanker(K), men = [0, 1, 2].map(i => h_crew(K, i)), pool = h_pool(K);
    s.world.put(K.box(80, .3, 20, 'dirt', { color: '#b09070', at: [0, -1.76, 16.04], r: 0 }), K.many(30, K.make.rock(.2, 4), i => ({ at: [(k.rand(i) - .5) * 20, -1.58, 6.6 + k.rand(i + 9) * 7], rot: [0, k.rand(i + 4) * 6, 0], s: .5 + k.rand(i + 2) })));
    gr.rotation.y = Math.PI / 2; truck.position.set(1.6, .04, -10); truck.rotation.y = Math.PI / 2;
    const roll = K.group(K.cyl(1, 1, 8.7, 'cloth', { color: '#cfdbe5', rot: [0, 0, Math.PI / 2] }), K.cyl(.3, .3, 8.8, 'metal', { color: '#6b7076', rot: [0, 0, Math.PI / 2] }), K.box(8.72, .05, .3, 'cloth', { color: '#aebecb', at: [0, .97, 0] }));
    const st = { x: 0, y: 0 }, clods = K.spray({ n: 130, kind: 'dirt', from: j => [st.x + .25, .1, 2.1 + k.rand(j + .3) * 3.7], dir: [1.6, 1.7, 0], spread: .8, life: .6, size: .09 }), dust = K.puff({ n: 12, from: [0, .2, 3.9], size: 1.8, life: 1.2 });
    const puffs = [[0, .1, -6.2], [-4.6, .1, 1], [4.6, .1, 1]].map(f => K.puff({ n: 12, from: f, size: 2.2, life: .9, rise: .8 }));
    const pipe = K.tube([[2.6, 1.5, -8.8], [2.6, 2.4, -7.6], [2.6, 2.3, -6.2], [2.6, 1.8, -5.35]], .11, 'rubber', { color: h_BLK }), jet = h_stick(h_m(h_BLU, { rough: .1, op: .9 }), 3), spl = K.spray({ n: 90, kind: 'water', from: () => [2.6, st.y, -5.2], dir: [0, 1.7, .7], spread: .9, life: .45, size: .06 });
    s.world.put(lawn, tufts, gr, truck, men, pool, roll, clods, dust, puffs, pipe, jet, spl);
    return { world: s.world, s, lawn, tufts, gr, truck, men, pool, roll, clods, dust, puffs, pipe, jet, spl, st };
  },
  draw(o, t, d, k, K) {
    o.s.life(t, 8);
    const bx = t < 1.7 ? k.lerp(-2.6, 4.9, t / 1.7) : 4.9 + (t - 1.7) * 9; o.st.x = bx;
    const bare = (x, z) => z < 2 || x < bx, H = (x, z) => (bare(x, z) ? h_Y.soil : h_height(x, z) * .6 + (x < bx + .55 ? .2 * (1 - (x - bx) / .55) : 0));
    o.lawn.update(H, (x, z, y) => h_lawnCol(x, z, y, 0, bare(x, z) || x < bx + .5)); o.tufts.update(H, (x, z) => !bare(x, z) && x > bx + .5);
    o.gr.visible = t < 2.9; o.gr.position.set(bx - .9, -.06, 3.9); o.gr.roll(bx); o.clods.tick(t + .6, 2.25); o.dust.position.x = Math.min(bx, 8) - .5; o.dust.tick(t + 1.2, 3); o.truck.roll(0);
    const p = k.prog(t, 2.65, 4), rz = k.lerp(-5.4, 5.84, p), r = k.lerp(.42, .11, p); o.roll.visible = t >= 2.3 && t < 4.3; o.roll.position.set(0, h_Y.sheet + r, rz); o.roll.scale.set(1, r, r); o.roll.rotation.x = rz / .3;
    h_set(o.s.sheet, -4.37, 4.37, h_Y.soil, h_Y.sheet, -5.87, t < 2.3 ? -5.87 : t < 4.05 ? rz : h_ZF + .016);
    o.men.forEach((m, i) => {
      if (t < 2.3) { m.position.set([-5.6, -6.2, 5.6][i], 0, [-2.5, .5, -5][i]); m.rotation.y = [1.2, 1.4, -.8][i]; m.pose({ armR: .2 + .2 * Math.sin(t * 4 + i) }); }
      else if (t < 4.3 && i < 2) { m.position.set(i ? 2.4 : -2.4, h_Y.sheet, rz - .95); m.rotation.y = 0; m.pose({ walk: rz * .7, armL: .75, armR: .75, bend: .45 }); }
      else { m.position.set([-6, -6.3, 5.8][i], 0, [-3, 2.5, -3.5][i]); m.rotation.y = [1.5, 1.6, -1.5][i]; m.pose({ armL: .9 + .15 * Math.sin(t * 5 + i), armR: .9 + .15 * Math.cos(t * 5 + i) }); }
    });
    o.s.boards.forEach((b, i) => { const a = 4.4 + i * .25, q = t - a - .32; b.visible = t > a; b.position.y = 6 * (1 - k.prog(t, a, a + .32, k.in)) + (q > 0 ? .09 * Math.abs(Math.sin(q * 16)) * Math.exp(-q * 9) : 0); o.puffs[i].tick(q, .9); });
    o.s.lap(k.prog(t, 5.15, 5.55));
    const lv = k.lerp(h_Y.sheet, h_Y.deep, k.prog(t, 5.45, 6.9)); o.st.y = lv; o.pool.level(lv, t);
    o.pipe.visible = t >= 4.95; o.jet.visible = t > 5.35 && t < 7; h_link(o.jet, [2.6, 1.8, -5.33], [2.6, lv, -5.18], .1); o.spl.tick(t - 5.4, 1.6);
    if (t < 2.3) K.shot([2.9, 9.6, 20.5], [2.6, 9, 19.4], [-.4, .8, 0], [-.4, .8, 0], t / 2.3, { t, shake: .015 });
    else if (t < 4.3) K.shot([-2.4, 7.4, 19.8], [-1.8, 7, 19], [.1, .5, 0], [.1, .4, 0], (t - 2.3) / 2, { t });
    else K.shot([2.8, 9.7, 20.6], [2.5, 8.9, 19.2], [-.4, .9, 0], [-.4, .8, 0], k.prog(t, 4.3, d, k.linear), { t });
    h_lab(K, k, 'WATERPROOF SHEET', [.4, 0, 1], t, 3.3, 4.25, { dx: 0, dy: -330 }); h_lab(K, k, 'STAYS LEVEL', [.2, .5, 6.02], t, 6.6, d, { dx: 0, dy: -330 });
  }
};

window.SCENES[2] = {
  build(K, k) {
    const s = h_site(K, k, { light: 'night', sheet: true, boards: true }), pool = h_pool(K), pl = h_plates(K, k), sh = K.group(), tool = h_shovel(K);
    s.world.put(K.box(80, .3, 20, 'dirt', { color: '#b09070', at: [0, -1.76, 16.04], r: 0 }), K.many(30, K.make.rock(.2, 4), i => ({ at: [(k.rand(i) - .5) * 20, -1.58, 6.6 + k.rand(i + 9) * 7], rot: [0, k.rand(i + 4) * 6, 0], s: .5 + k.rand(i + 2) })));
    // thin, see-through lid
    const lid = h_m('#cdeeff', { rough: .12, op: .4 }); pl.plates.forEach(q => { q.material = lid; q.castShadow = false; q.renderOrder = 4; });
    const px = i => -h_HX + 8.7 * i / 5 + (i && i < 5 ? (k.rand(i * 7 + 78) - .5) * .95 : 0), edgeM = h_m('#eefaff', { rough: .3, em: '#bfe6ff', ei: .45 }), edges = [0, 1, 2, 3, 4].map(i => { const q = h_unit(edgeM); q.userData = { x: (px(i) + px(i + 1)) / 2, w: px(i + 1) - px(i) }; return q; });
    const flow = K.many(22, new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), h_m('#8fd6ff', { op: .55, em: '#3f9ce0', ei: .5 })), () => null), gleam = K.many(18, new THREE.Mesh(new THREE.CylinderGeometry(1, 1, .004, 24), h_m('#6fc2ff', { op: .4, em: '#2f8fe0', ei: .4 })), () => null);
    flow.renderOrder = 6; gleam.renderOrder = 3; flow.castShadow = gleam.castShadow = false;
    tool.children[0].material = h_m(h_YEL, { rough: .4, em: h_YEL, ei: .3 }); tool.children[1].material = h_m('#f6fafc', { rough: .25, em: '#dcecf6', ei: .45 }); tool.scale.setScalar(1.8); sh.add(tool);
    const I = [1.5, 5], star = K.many(11, K.box(1, .014, .07, 'matte', { color: '#0d4c8c', r: 0 }), () => null);
    const wm = h_m('#3aa0e6', { rough: .08, op: .85 }), wells = [[1.4, 5, 1.4, .8], [2.8, 4.4, .8, .6], [-.1, 4.5, .9, .6], [1.1, 3.2, .9, .6]].map(([x, z, a, b]) => { const q = K.cyl(1, 1, .02, wm, { at: [x, .735, z] }); q.castShadow = false; q.renderOrder = 5; q.userData = { a, b }; return q; });
    const spl = K.spray({ n: 130, kind: 'water', from: j => [I[0] + (k.rand(j + .2) - .5) * 1.1, .74, I[1] + (k.rand(j + .6) - .5) * .5], dir: [0, 2.8, 0], spread: 1.1, life: .6, size: .06 }), mist = K.puff({ n: 10, from: [0, .8, -1], size: 4, life: 5, rise: .5, color: '#a9c4ea', opacity: .12 });
    s.world.put(pool, pl, pl.cracks, edges, flow, gleam, sh, star, wells, spl, mist); return { world: s.world, s, pool, pl, edges, flow, gleam, sh, tool, star, wells, spl, mist, I };
  },
  draw(o, t, d, k, K) {
    o.s.life(t, 14); o.pool.level(h_Y.deep, t * .7); o.mist.tick(t + 5);
    const I = o.I, ct = (x, z) => 7.26 + Math.hypot(x - I[0], z - I[1]) * .065;
    const grow = [], brk = [], bob = [];
    o.pl.plates.forEach(q => { const u = q.userData, a = 1.5 + Math.min(2.4, u.edge) * .32, g = k.prog(t, a, a + 1, k.out), c = k.prog(t, ct(u.cx, u.cz) + .25, ct(u.cx, u.cz) + 1.1, k.out), n = 1 / (1 + Math.hypot(u.cx - I[0], u.cz - I[1]) * .18), y = h_Y.deep - .018 + c * .022 * Math.sin(t * 2.2 + u.i) - c * .025 * n; grow[u.i] = g; brk[u.i] = c; bob[u.i] = y; q.visible = g > .01; q.scale.set(Math.max(.001, g * (1 - .08 * c)), 1, Math.max(.001, g * (1 - .08 * c))); q.position.set(u.cx, y, u.cz); q.rotation.set((k.rand(u.i) - .5) * .14 * c * n + .012 * c * Math.sin(t * 2 + u.i), 0, (k.rand(u.i + 9) - .5) * .14 * c * n); });
    o.edges.forEach((q, i) => { const j = 25 + i, w = q.userData.w * grow[j] * (1 - .1 * brk[j]) / 2, x = q.userData.x; h_set(q, x - w, x + w, bob[j] + .004, bob[j] + .066, h_ZF - .01, h_ZF + .016); });
    o.flow.refresh(i => { const u = (k.rand(i) + t * (.02 + .03 * k.rand(i + 5))) % 1; return { at: [-4.1 + 8.2 * u, .02 + k.rand(i + 9) * .52 + .025 * Math.sin(t * 1.5 + i), 6.01], s: [(.3 + .6 * k.rand(i + 3)) * Math.sin(u * 3.14), .02, .008] }; });
    o.gleam.refresh(i => { const u = (k.rand(i + 30) + t * (.03 + .03 * k.rand(i + 35))) % 1, f = Math.sin(u * 3.14); return { at: [-3.6 + 7.2 * u, .698, -5 + 10.2 * k.rand(i + 44) + .15 * Math.sin(t + i)], s: [(.25 + .4 * k.rand(i + 8)) * f, 1, .1 * f + .001] }; });
    o.pl.setCracks((x, z) => k.prog(t, ct(x, z), ct(x, z) + .22, k.out));
    o.star.refresh(i => { const a = i * .571 + k.rand(i + 3) * .35, sn = Math.sin(a), L = Math.min(1 + k.rand(i) * .9, sn > .05 ? .92 / sn : 9) * k.prog(t, 7.2, 7.45 + k.rand(i + 6) * .2, k.out); return L < .02 ? null : { at: [I[0] + Math.cos(a) * L / 2, .72, I[1] + sn * L / 2], rot: [0, -a, 0], s: [L, 1, .9] }; });
    // shovel tips over the board rail, blade first, then drops flat on the ice
    const a = k.prog(t, 6.5, 7.2, k.in), slide = k.prog(t, 7.2, 7.4, k.out), drop = k.prog(t, 7.36, 7.58, k.in), sink = k.prog(t, 7.9, 9.4) * .05;
    if (t < 7.2) { const l = k.lerp(1.47, 2.95, a) - 1.476, th = k.lerp(-2.74, -1.335, a); o.sh.position.set(4.5 + l * Math.sin(th), 1.43 - l * Math.cos(th), 5); o.sh.rotation.set(0, 0, th); }
    else { const th = k.lerp(-1.335, -1.571, drop); o.sh.position.set(k.lerp(1.63, 1.15, slide) - 1.476 * Math.sin(th), k.lerp(.742, .785, drop) + 1.476 * Math.cos(th) - sink, 5); o.sh.rotation.set(0, 0, th); }
    o.tool.rotation.y = k.lerp(.45, 1.571, a);
    o.wells.forEach((q, i) => { const p = k.prog(t, 7.6 + i * .2, 9.2 + i * .2, k.out), u = q.userData; q.visible = p > .01; q.scale.set(Math.max(.001, u.a * p), 1, Math.max(.001, u.b * p)); }); o.spl.tick(t - 7.2, 1.7);
    if (t < 1.65) K.shot([2.8, 9.5, 20.4], [2.5, 8.6, 19], [-.4, .8, 0], [-.4, .8, 0], t / 1.65, { t });
    else if (t < 6.3) {
      K.shot([1.7, 2.7, 12.8], [.5, 1.8, 10.4], [.1, .45, 5.5], [0, .25, 5.5], (t - 1.65) / 4.65, { t });
      if (t > 4.6) K.arrow([-.7, 1.05, 6.04], [-.7, .42, 6.04], k.prog(t, 4.65, 5.5), '#d9f3ff', 8);
      h_lab(K, k, 'THIN ICE', [.7, .69, 6.02], t, 3.1, 6.2, { dx: 80, dy: -270 }); h_lab(K, k, 'LIQUID WATER', [.3, .2, 6.02], t, 5.3, 6.2, { dx: 0, dy: 170 });
    } else { K.shot([.2, 2.8, 11.5], [2.5, 8.2, 18.6], [2.85, 1.1, 4.6], [-.3, .7, .3], k.prog(t, 7.95, d), { t, shake: t > 7.2 && t < 7.6 ? .03 : 0 }); h_lab(K, k, 'STILL A POND', [0, .7, 3], t, 8.8, d, { dx: 0, dy: -400 }); }
  }
};

window.SCENES[3] = {
  build(K, k) {
    const s = h_site(K, k, { sheet: true, boards: true, sand: true, pipes: true, chiller: true }), pool = h_pool(K), pl = h_plates(K, k), men = [0, 1].map(i => h_crew(K, i));
    s.world.put(K.box(80, .3, 20, 'dirt', { color: '#b09070', at: [0, -1.76, 16.04], r: 0 }), K.many(30, K.make.rock(.2, 4), i => ({ at: [(k.rand(i) - .5) * 20, -1.58, 6.6 + k.rand(i + 9) * 7], rot: [0, k.rand(i + 4) * 6, 0], s: .5 + k.rand(i + 2) })));
    const lid = h_m('#cdeeff', { rough: .12, op: .5 }); pl.plates.forEach(q => { q.material = lid; q.castShadow = false; q.renderOrder = 4; });
    s.sand.material.color.set('#dde4e6'); s.frost.visible = false;
    // grains of frost sitting on the black pipes
    const grain = K.many(2600, new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), h_m('#ffffff', { rough: 1, em: '#ffffff', ei: .12 })), () => null); grain.castShadow = false;
    const core = K.many(66, new THREE.Mesh(new THREE.CylinderGeometry(.128, .128, 1, 18), h_m('#35b6ff', { op: .9, em: '#1f9dff', ei: 1.1 })), () => null), glow = K.many(66, new THREE.Mesh(new THREE.CylinderGeometry(.15, .15, 1, 18), h_m('#6fcfff', { op: .32, em: '#3fb4ff', ei: .9 })), () => null);
    core.renderOrder = 4; glow.renderOrder = 5; core.castShadow = glow.castShadow = false;
    const rig = K.group(h_rod(K, [-.7, 1.75, -1.1], [0, 3.6, 0], .03), h_rod(K, [.7, 1.75, -1.1], [0, 3.6, 0], .03), h_rod(K, [-.7, 1.75, 1.1], [0, 3.6, 0], .03), h_rod(K, [.7, 1.75, 1.1], [0, 3.6, 0], .03), K.ring(.16, .05, 'metal', { color: h_YEL, at: [0, 3.68, 0] }), K.cyl(.04, .04, 24, 'metal', { color: '#333', at: [0, 15.8, 0], seg: 10 }));
    const dust = K.puff({ n: 14, from: [-6.3, .1, -3.6], size: 2.3, life: 1 }), pdust = K.puff({ n: 12, from: [0, .1, -5], size: 1.8, life: .8, color: '#d8dde0', opacity: .5 });
    men[0].position.set(5.5, 0, 2.2); men[1].position.set(5.5, 0, -3); men.forEach(m => { m.rotation.y = -Math.PI / 2; });
    s.world.put(pool, pl, men, grain, core, glow, rig, dust, pdust); return { world: s.world, s, pool, pl, men, grain, core, glow, rig, dust, pdust };
  },
  draw(o, t, d, k, K) {
    o.s.life(t, 2); const lv = k.lerp(h_Y.deep, h_Y.sheet, k.prog(t, 1.8, 2.75)); o.pool.level(lv, t * 1.4);
    const melt = (1 - .45 * k.prog(t, -.5, 1.9, k.linear)) * (1 - k.prog(t, 1.9, 2.65));
    o.pl.plates.forEach(q => { const u = q.userData, sc = .93 * melt; q.visible = sc > .02; q.scale.set(Math.max(.001, sc), 1, Math.max(.001, sc)); q.position.set(u.cx + .06 * Math.sin(t * 1.3 + u.i), lv - .018 + .02 * Math.sin(t * 2.4 + u.i), u.cz); q.rotation.set(.04 * Math.sin(t * 2 + u.i), 0, .04 * Math.cos(t * 1.8 + u.i * 2)); });
    const cy = 9 * (1 - k.prog(t, 2.35, 3.05, k.out)), up = 14 * k.prog(t, 3.5, 4.8, k.in); o.s.chill.position.y = cy; o.s.chill.visible = t > 2.3; o.rig.visible = t > 2.3 && t < 4.9; o.rig.position.set(-6.3, cy + up, -4.6); o.s.chill.spin(Math.max(0, t - 5.4)); o.dust.tick(t - 3, 1);
    h_set(o.s.sand, -h_HX, k.lerp(-h_HX, h_HX, k.prog(t, 2.8, 3.5)), h_Y.sheet, h_Y.sand, h_ZB, h_ZF + .002);
    // header lands first, then every pipe runs out from it along the floor
    o.s.head.visible = t > 3.5; o.s.head.position.y = 5 * (1 - k.prog(t, 3.5, 4.1, k.in)); o.pdust.tick(t - 4.1, .9);
    const run = i => k.prog(t, 4.2 + i * .047, 4.95 + i * .047, k.out);
    o.s.pipes.refresh(i => { const p = run(i); return p < .01 ? null : { at: [h_px(i), h_Y.pipe, -5.4 + 5.71 * p], rot: [Math.PI / 2, 0, 0], s: [1, p, 1] }; });
    o.s.cores.refresh(i => { const p = run(i); return p < .01 ? null : { at: [h_px(i), h_Y.pipe, -5.395 + 11.42 * p], rot: [Math.PI / 2, 0, 0] }; });
    // cold waves: always from the chiller side towards the open front
    const wave = (len, soft) => n => { const i = n % 22, u = (t - 6 - i * .045) * .36 - Math.floor(n / 22) * .45; if (u <= 0 || u >= 1) return null; const e = Math.min(1, Math.min(u, 1 - u) * soft), L = len * e; return { at: [h_px(i), h_Y.pipe, k.lerp(-5.3 + L / 2, 6 - L / 2, u)], rot: [Math.PI / 2, 0, 0], s: [1, Math.max(.01, L), 1] }; };
    o.core.refresh(wave(1.1, 9)); o.glow.refresh(wave(2.3, 7));
    const fp = k.prog(t, 6.7, 9.5, k.linear);
    o.grain.refresh(n => { const i = n % 22, u = k.rand(n + .3), g = k.clamp((fp * 1.35 - u - k.rand(n + 60) * .3) * 5); if (g <= 0) return null; const a = (k.rand(n + 11) - .5) * 2.7, s = (.014 + .024 * k.rand(n + 21)) * g; return { at: [h_px(i) + .11 * Math.sin(a), h_Y.pipe + .11 * Math.cos(a), -5.25 + 11.2 * u], rot: [n, n * 2, 0], s: [s, s * .8, s * 1.5] }; });
    const busy = t > 3.6 && t < 6; o.men.forEach((m, i) => m.pose({ armL: busy ? 1.3 + .2 * Math.sin(t * 7 + i) : .15, armR: busy ? 1.3 + .2 * Math.cos(t * 7 + i) : .15 + .1 * Math.sin(t * 3) }));
    if (t < 4.2) { K.shot([2.5, 8.8, 19.1], [2.8, 9.5, 20.2], [-.5, .8, 0], [-.5, .8, 0], t / 4.2, { t }); if (t > 2.9) K.arrow([0, -1.35, 6.2], [0, -.25, 6.2], k.prog(t, 2.95, 3.5), '#8fdcff', 16); }
    else if (t < 6) K.shot([2.2, 8.4, 19.2], [1.6, 7.7, 18.6], [-.3, .5, .2], [-.3, .4, .4], (t - 4.2) / 1.8, { t });
    else { K.shot([-1.8, 3.2, 11.6], [-1, 2.7, 10.5], [.1, .1, 3.6], [.1, .1, 3.6], (t - 6) / (d - 6), { t }); h_lab(K, k, 'COLD LIQUID', [h_px(11), .18, 5.2], t, 6.5, 8.2, { dx: 60, dy: -290 }); h_lab(K, k, 'FROST', [h_px(12), .18, 4.8], t, 8.4, d, { dx: 90, dy: -300 }); }
  }
};

window.SCENES[4] = {
  build(K, k) {
    const s = h_site(K, k, { sheet: true, boards: true, sand: true, pipes: true, chiller: true }), gan = h_gantry(K, k), st = { z: 0 };
    s.world.put(K.box(80, .3, 20, 'dirt', { color: '#b09070', at: [0, -1.76, 16.04], r: 0 }), K.many(30, K.make.rock(.2, 4), i => ({ at: [(k.rand(i) - .5) * 20, -1.58, 6.6 + k.rand(i + 9) * 7], rot: [0, k.rand(i + 4) * 6, 0], s: .5 + k.rand(i + 2) })));
    s.frost.visible = false;
    const shine = m => { m.envMap = s.world.environment; m.envMapIntensity = 2.2; return m; };
    const grain = K.many(2200, new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), h_m('#ffffff', { rough: 1, em: '#ffffff', ei: .12 })), n => { const a = (k.rand(n + 11) - .5) * 2.7, q = .014 + .024 * k.rand(n + 21); return { at: [h_px(n % 22) + .11 * Math.sin(a), h_Y.pipe + .11 * Math.cos(a), -5.25 + 11.2 * k.rand(n + .3)], rot: [n, n * 2, 0], s: [q, q * .8, q * 1.5] }; }); grain.castShadow = false;
    const coats = [0, 1, 2, 3, 4].map(i => ({ body: h_unit(shine(h_m('#a9dcf2', { rough: .05, op: .14 })), 3 + i), face: h_unit(h_m('#63b9e6', { rough: .12, op: .55 }), 9 + i), line: h_unit(h_m('#ffffff', { rough: .5, em: '#ffffff', ei: .25 })) }));
    const sheen = [[-2.2, 3.6], [.1, 1.4], [2, -1.2], [-1.6, -2.4]].map(([x, z], i) => { const q = h_unit(h_m('#ffffff', { rough: .1, op: .22, em: '#ffffff', ei: .3 }), 15); q.position.set(x, .316, z); q.scale.set(i % 2 ? .22 : .5, .004, 3); q.rotation.y = -.6; return q; });
    const curtain = h_unit(h_m('#5fb4ee', { rough: .1, op: .5 }), 18), drops = K.spray({ n: 200, kind: 'water', from: j => [(k.rand(j + .3) - .5) * 8.3, .95, st.z], dir: [0, -.6, 0], spread: .5, life: .34, size: .045 });
    const block = K.group(K.box(1.1, 1.1, 1.1, 'concrete', { color: '#8b9198', at: [0, .55, 0], r: .02 }), K.box(1.13, .12, 1.13, 'paint', { color: h_YEL, at: [0, .2, 0], r: .01 }), K.box(1.13, .12, 1.13, 'paint', { color: h_YEL, at: [0, .9, 0], r: .01 }), K.ring(.14, .04, 'steel', { color: '#4b4f55', at: [0, 1.2, 0] })), cable = K.group(h_rod(K, [0, 1.3, 0], [0, 18, 0], .03, 'metal', '#2b2e33'), K.ring(.1, .035, 'metal', { color: h_YEL, at: [0, 1.36, 0], rot: [0, 1.57, 0] }));
    const shade = [0, 1, 2].map(i => h_unit(h_m('#06202f', { rough: 1, op: [.5, .3, .18][i] }), 16 + i * .1)), chips = K.spray({ n: 50, kind: 'snow', from: j => [1.1 + (k.rand(j + .2) - .5) * 1.2, .34, 4.3], dir: [0, 1, .5], spread: .8, life: .4, size: .025 }), man = h_crew(K, 0);
    man.position.set(5.6, 0, 1); man.rotation.y = -Math.PI / 2;
    s.world.put(grain, gan, coats.flatMap(c => [c.body, c.face, c.line]), sheen, curtain, drops, block, cable, shade, chips, man);
    return { world: s.world, s, gan, coats, sheen, curtain, drops, block, cable, shade, chips, man, st };
  },
  draw(o, t, d, k, K) {
    o.s.life(t, 30); o.s.chill.spin(t);
    const P = [[1.8, 3], [4.15, 5.1], [5.4, 6.05], [6.15, 6.7], [6.8, 7.35]], Y = [h_Y.sand, .08, .17, .22, .265, .31], B = -5.3, F = 5.55;
    let z = k.lerp(-1.5, F, k.prog(t, -.5, 1.5)); P.forEach(([a, b], i) => { if (t >= a) z = i % 2 ? k.lerp(B, F, k.prog(t, a, b)) : k.lerp(F, B, k.prog(t, a, b)); });
    o.gan.position.set(0, 0, z); o.st.z = z; let top = h_Y.sand, on = false;
    const blue = h_col(h_BLU), ice = h_col('#a9dcf2');
    o.coats.forEach((c, i) => {
      const [a, b] = P[i], y0 = Y[i], y1 = Y[i + 1], go = t >= a, done = t >= b, odd = i % 2, wet = 1 - k.prog(t, b + .05, b + .55), iceF = h_col(odd ? '#8fd0f0' : '#5fb6e4');
      const z1 = !go ? 0 : done || odd ? h_ZB : z, z2 = !go ? 0 : done || !odd ? h_ZF : z, fr = go && (done || !odd);
      h_set(c.body, -h_HX, h_HX, y0 + .001, y1, z1, z2); h_set(c.face, -h_HX, h_HX, y0, fr ? y1 : y0, h_ZF, h_ZF + .014); h_set(c.line, -h_HX, h_HX, y1 - .012, fr ? y1 : y1 - .012, h_ZF, h_ZF + .02);
      c.body.material.color.copy(ice).lerp(blue, wet); c.body.material.opacity = k.lerp(.13, .7, wet); c.face.material.color.copy(iceF).lerp(blue, wet); c.face.material.opacity = k.lerp(.58, .88, wet);
      if (go) top = y1; if (go && !done) on = true;
    });
    o.s.sand.material.color.set('#dde4e6').lerp(h_col('#4b5a66'), k.prog(t, 2, 7.2, k.linear));
    const gl = k.prog(t, 7.4, 7.9); o.sheen.forEach((q, i) => { q.visible = gl > .01; q.material.opacity = .24 * gl; q.position.x = [-2.2, .1, 2, -1.6][i] + .12 * (t - 8); });
    h_set(o.curtain, -4.15, 4.15, top, on ? .95 : top, z - .03, z + .03); o.drops.visible = on; o.drops.tick(t + 1);
    const by = 7 * (1 - k.prog(t, 7.38, 7.95, k.linear)), near = k.clamp(1 - by / 1.6); o.block.visible = o.cable.visible = t > 7.36; o.block.position.set(1.1, .312 + by, 3.7); o.cable.position.set(1.1, .312 + by + 9 * k.prog(t, 8.3, 9.4, k.in), 3.7);
    o.shade.forEach((q, i) => { const w = .57 + i * .09; h_set(q, 1.1 - w - i * .05, 1.1 + w, .314 + i * .002, .319 + i * .002, 3.7 - w - i * .04, 3.7 + w); q.visible = near > .01; q.material.opacity = [.5, .3, .18][i] * near; });
    o.chips.tick(t - 7.95, .5); o.man.pose({ armR: .8 + .1 * Math.sin(t * 3), armL: .2 });
    if (t < 2.2) K.shot([2.8, 9.4, 20.2], [2.5, 8.7, 19], [-.4, .8, 0], [-.4, .7, 0], t / 2.2, { t });
    else if (t < 5.35) { K.shot([1.8, 2.1, 10.9], [1, 1.6, 9.6], [.1, .2, 5.2], [0, .1, 5.2], (t - 2.2) / 3.15, { t }); h_lab(K, k, 'ONE THIN COAT', [.3, .06, 6.03], t, 2.8, 4.1, { dx: 0, dy: -280 }); }
    else { K.shot([3.2, 2.4, 12], [1.9, 1.7, 10.2], [.4, .55, 4.9], [.4, .5, 4.9], (t - 5.35) / (d - 5.35), { t, shake: t > 7.95 && t < 8.2 ? .025 : 0 }); h_lab(K, k, 'SOLID ICE', [.1, .2, 6.03], t, 7.5, d, { dx: 0, dy: -230 }); h_lab(K, k, '3 TONNES', [1.1, 1.38, 4.25], t, 8, d, { dx: 0, dy: -210 }); }
  }
};

window.SCENES[5] = {
  build(K, k) {
    const s = h_site(K, k, { sun: 80, sheet: true, boards: true, sand: true, pipes: true, chiller: true, clear: true, white: true, top: true }), CL = .31;
    s.world.put(K.box(80, .3, 20, 'dirt', { color: '#b09070', at: [0, -1.76, 16.04], r: 0 }), K.many(30, K.make.rock(.2, 4), i => ({ at: [(k.rand(i) - .5) * 20, -1.58, 6.6 + k.rand(i + 9) * 7], rot: [0, k.rand(i + 4) * 6, 0], s: .5 + k.rand(i + 2) })));
    s.frost.visible = false; s.pipes.material = h_m('#1673e6', { rough: .3, em: '#0b55d0', ei: .45 });
    s.clear.material.opacity = .17; s.clearF.material.color.set('#7cc3e6'); s.clearF.material.opacity = .42; s.white.material.emissiveIntensity = .35;
    h_set(s.clear, -h_HX, h_HX, h_Y.sand, CL, h_ZB, h_ZF); h_set(s.clearF, -h_HX, h_HX, h_Y.sand, CL, h_ZF, h_ZF + .012);
    const lm = h_m('#2b5f80', { rough: .7 }), lines = [h_unit(lm), h_unit(lm)], warmF = h_unit(h_m('#ff6a14', { rough: .8, op: 0, em: '#ff5a00', ei: .6 }), 5);
    // soft tapered light shaft: bright at the ice, fading out towards the sky
    const geo = new THREE.CylinderGeometry(1, .5, 1, 28, 8, true), gp = geo.attributes.position, gc = new Float32Array(gp.count * 4);
    for (let i = 0; i < gp.count; i++) { gc[i * 4] = gc[i * 4 + 1] = gc[i * 4 + 2] = 1; gc[i * 4 + 3] = Math.pow(k.clamp(.5 - gp.getY(i)), .8); }
    geo.setAttribute('color', new THREE.BufferAttribute(gc, 4));
    const bm = new THREE.MeshBasicMaterial({ color: '#ffd23c', vertexColors: true, transparent: true, opacity: .2, depthWrite: false, fog: false }), shaft = () => [1, .66, .36].map(() => { const q = new THREE.Mesh(geo, bm); q.renderOrder = 12; q.frustumCulled = false; return q; });
    const rays = [-2.4, .2, 2.8].map(x => ({ x, z: 4.5, a: shaft(), b: shaft() }));
    const pts = [...Array(48)].map((_, i) => { const a = i / 48 * 6.283, r = 1 + .15 * Math.sin(a * 3 + 1) + .07 * Math.sin(a * 5); return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r); }), pg = new THREE.ShapeGeometry(new THREE.Shape(pts)).rotateX(-Math.PI / 2);
    const wm = h_m('#2f93d8', { rough: .03, op: .74 }); wm.envMap = s.world.environment; wm.envMapIntensity = 2.6; const hm = h_m('#ffffff', { rough: .1, op: .75, em: '#ffffff', ei: .4 });
    const soft = [[-1.2, 4.4, 1.1, .85], [1.5, 4.6, 1, .75], [.2, 2.5, 1.4, .8], [-2.9, 2.3, 1, .9], [2.9, 2.2, 1, .8], [-1.2, -.6, 1.5, 1], [1.9, -2, 1.5, 1]].map(([x, z, a, b], i) => { const q = new THREE.Mesh(pg, wm), h = new THREE.Mesh(pg, hm); q.renderOrder = 5; h.renderOrder = 6; h.scale.set(.32, 1, .1); h.position.set(-.3, .004, -.42); h.rotation.y = .25; const g = K.group(q, h); g.position.set(x, CL + .006, z); g.userData = { a, b, i }; return g; });
    const boom = K.group(K.box(.2, .18, 11.5, 'paint', { color: h_YEL, at: [0, 1.82, -.2] }), K.cyl(.06, .06, 10.9, 'metal', { color: h_BLK, at: [0, 1.05, -.3], rot: [Math.PI / 2, 0, 0] }), K.box(.5, .4, .16, 'paint', { color: h_YEL, at: [0, 1.65, -5.93] }), ...[-.18, .18].map(x => K.cyl(.09, .09, .16, 'rubber', { color: '#222', at: [x, 1.46, -5.93], rot: [Math.PI / 2, 0, 0] })), ...[-5, -2.4, .2, 2.8, 4.9].map(z => K.cyl(.035, .035, .78, 'metal', { color: '#555b62', at: [0, 1.43, z] })), K.many(24, K.cone(.06, .13, 'metal', { color: '#aeb5bb', seg: 12 }), i => ({ at: [0, .97, -5.5 + i * .455] })));
    const leg = K.group(K.box(.12, 1.25, .12, 'paint', { color: h_YEL, at: [0, .85, 5.45] }), K.box(.7, .1, .12, 'paint', { color: '#2a2b2e', at: [0, .27, 5.45] }), ...[-.28, .28].map(x => K.cyl(.15, .15, .12, 'rubber', { color: '#222', at: [x, .15, 5.45], rot: [Math.PI / 2, 0, 0] }))); boom.add(leg);
    const cw = h_unit(h_m('#ffffff', { op: .7, em: '#ffffff', ei: .15 }), 10), st = { x: 0 }, drops = K.spray({ n: 180, kind: 'water', from: j => [st.x, .95, (k.rand(j + .3) - .52) * 10.8], dir: [0, -.6, 0], spread: .5, life: .3, size: .045 });
    s.world.put(lines, warmF, rays.flatMap(r => [...r.a, ...r.b]), soft, boom, cw, drops); return { world: s.world, s, lines, warmF, rays, soft, boom, leg, cw, drops, st };
  },
  draw(o, t, d, k, K) {
    o.s.life(t, 18); o.s.chill.spin(t); const CL = .31, WH = .45, TP = .54;
    const a = k.prog(t, 6.15, 6.95), c = k.prog(t, 7.35, 8.05), xb = t < 7.1 ? k.lerp(-4.1, 4.1, a) : k.lerp(4.1, -4.1, c), on1 = a > 0 && a < 1, on2 = c > 0 && c < 1; o.boom.position.x = xb; o.st.x = xb; o.leg.position.y = t < 7.1 ? CL : WH;
    const wx = a <= 0 ? -h_HX : a >= 1 ? h_HX : xb; h_set(o.s.white, -h_HX, wx, CL + .002, WH, h_ZB, h_ZF + .008);
    h_set(o.lines[0], -h_HX, wx, CL - .008, CL + .008, h_ZF, h_ZF + .022); h_set(o.lines[1], -h_HX, wx, WH - .008, WH + .008, h_ZF, h_ZF + .022);
    const tx = c <= 0 ? h_HX : c >= 1 ? -h_HX : xb; h_set(o.s.top, tx, h_HX, WH + .003, TP, h_ZB, h_ZF); h_set(o.s.topF, tx, h_HX, WH, TP, h_ZF, h_ZF + .012);
    h_set(o.cw, xb - .03, xb + .03, CL, on1 || on2 ? .95 : CL, -5.6, 5.3); o.cw.material.color.set(on2 ? '#6fbdf0' : '#ffffff'); o.drops.visible = on1 || on2; o.drops.tick(t + 1);
    // the dark floor between the pipes heats to orange
    const w = k.prog(t, 1.5, 2.9) * (1 - k.prog(t, 6.9, 8)), sm = o.s.sand.material; sm.color.set('#4b5a66').lerp(h_col('#ff6410'), w); sm.emissive.set('#ff5200'); sm.emissiveIntensity = .55 * w * (.92 + .08 * Math.sin(t * 3));
    h_set(o.warmF, -h_HX, h_HX, h_Y.sand, h_Y.sand + .11, h_ZF, h_ZF + .016); o.warmF.visible = w > .01; o.warmF.material.opacity = .8 * w;
    o.soft.forEach((q, i) => { const p = k.prog(t, 2.9 + i * .12, 4 + i * .12, k.out), u = q.userData; q.visible = p > .01 && a < 1; q.scale.set(Math.max(.001, u.a * p), 1, Math.max(.001, u.b * p)); });
    const D = [.659, .743, .116];
    o.rays.forEach((r, i) => {
      const hit = wx > r.x, y = hit ? WH + .01 : h_Y.sand, g = k.prog(t, -.7 + i * .12, .7 + i * .12, k.linear), at = l => [r.x + D[0] * l, y + D[1] * l, r.z + D[2] * l], R = .3 + .02 * Math.sin(t * 2.2 + i), b = hit ? k.clamp((wx - r.x) / 1.5) : 0;
      r.a.forEach((q, n) => { const f = [1, .66, .36][n]; h_link(q, at(9 * (1 - g)), at(9), R * f); q.visible = g > .02; });
      r.b.forEach((q, n) => { const f = [1, .66, .36][n], L = 1.65 * b; h_link(q, [r.x, y, r.z], [r.x - D[0] * L, y + D[1] * L, r.z + D[2] * L], R * f); q.visible = b > .02; });
    });
    if (t < 4.45) { K.shot([2.2, 3.4, 12.6], [.9, 1.7, 9.8], [.1, .7, 5], [.1, .15, 5.2], .25 * t / 4.45 + .75 * k.prog(t, 1.6, 4.45), { t }); h_lab(K, k, 'CLEAR ICE', [.1, .24, 6.02], t, .9, 2.4, { dx: 0, dy: -260 }); h_lab(K, k, 'WARM BASE', [.2, 0, 6.02], t, 2.6, 4.4, { dx: 0, dy: 140 }); }
    else if (t < 7.1) K.shot([2.7, 9.1, 19.6], [2.3, 8.4, 18.8], [-.4, .8, 0], [-.4, .7, 0], (t - 4.45) / 2.65, { t });
    else { K.shot([1.2, 1.9, 11], [.7, 1.5, 10], [.3, .55, 5], [.3, .5, 5], (t - 7.1) / (d - 7.1), { t }); h_lab(K, k, 'WHITE PAINT', [.8, .38, 6.02], t, 7.15, d, { dx: 0, dy: 170 }); h_lab(K, k, 'CLEAR COAT', [-.1, .5, 6.02], t, 8, d, { dx: 0, dy: -230 }); }
  }
};

window.SCENES[6] = {
  build(K, k) {
    const s = h_site(K, k, { sheet: true, boards: true, sand: true, pipes: true, chiller: true, clear: true, white: true, top: true, gate: true }), men = h_skaters(K, 5), zam = h_zam(K), st = { x: 0, z: 4.8 }, CL = .31, WH = .45;
    s.world.put(K.box(80, .3, 20, 'dirt', { color: '#b09070', at: [0, -1.76, 16.04], r: 0 }), K.many(30, K.make.rock(.2, 4), i => ({ at: [(k.rand(i) - .5) * 20, -1.58, 6.6 + k.rand(i + 9) * 7], rot: [0, k.rand(i + 4) * 6, 0], s: .5 + k.rand(i + 2) })));
    s.frost.visible = false; s.sand.material.color.set('#4b5a66'); s.clearF.material.color.set('#7cc3e6'); s.white.material.emissiveIntensity = .3;
    h_set(s.clear, -h_HX, h_HX, h_Y.sand, CL, h_ZB, h_ZF); h_set(s.clearF, -h_HX, h_HX, h_Y.sand, CL, h_ZF, h_ZF + .012); h_set(s.white, -h_HX, h_HX, CL + .002, WH, h_ZB, h_ZF + .008);
    const lm = h_m('#2b5f80', { rough: .7 }), lines = [CL, WH].map(y => h_set(h_unit(lm), -h_HX, h_HX, y - .006, y + .006, h_ZF, h_ZF + .022));
    // big bright blade ahead of the conditioner
    const blade = K.box(2.56, .4, .07, 'steel', { at: [0, .2, -1.6], rot: [.5, 0, 0], r: .01 }); blade.material = h_m('#f7fbfd', { rough: .15, em: '#ffffff', ei: .35 }); zam.add(blade);
    const curls = K.many(18, K.ring(.12, .028, 'snow', { arc: 4.3 }), () => null);
    const rm = h_m('#c9d9e3', { rough: .95 }), roughA = h_unit(rm), roughB = h_unit(rm), film = h_unit(h_m('#2f98e4', { rough: .05, op: .85 }), 7), gm = h_m('#b4e0f8', { rough: .03 }); gm.envMap = s.world.environment; gm.envMapIntensity = 1.8;
    const gloss = h_unit(gm), wm = h_m('#ffffff', { rough: .1, op: .85, em: '#ffffff', ei: .35 }), dm = h_m('#467a99', { rough: .1, op: .4 });
    const refl = [...Array(12)].map((_, i) => { const q = h_unit(i % 3 === 2 ? dm : wm, 8); q.rotation.y = -.3; return q; });
    const gv = K.many(300, K.box(1, .008, .075, 'matte', { color: '#2b6385', r: 0 }), () => null), shav = K.many(170, K.ball(.05, 'snow'), () => null);
    const kick = K.spray({ n: 110, kind: 'snow', from: j => [st.x + .1, h_Y.top + .05, st.z + (k.rand(j + .3) - .3) * 1.7], dir: [.5, 1.3, .5], spread: .5, life: .45, size: .045 }), steam = K.puff({ n: 14, from: [0, h_Y.top + .12, 4.9], size: .9, life: 1.5, rise: 1, color: '#ffffff', opacity: .5 }), steam2 = K.puff({ n: 8, from: [0, h_Y.top + .04, 5.8], size: .2, life: 1.4, rise: .25, color: '#ffffff', opacity: .3 });
    // one V groove, seen end-on at the cut
    const prof = h_prof('#eaf6fc', '#7db9dc'), wat = h_prof('#3a9fe6', h_BLU, { op: .92 }); prof.scale.x = wat.scale.x = .15; wat.children.forEach(q => { q.renderOrder = 8; });
    const fm = h_m('#eaf6fc', { rough: .25 }), ff = h_m('#7db9dc', { rough: .4 }), flank = [h_unit(fm), h_unit(fm), h_unit(ff), h_unit(ff)];
    s.world.put(lines, men, zam, curls, roughA, roughB, film, gloss, refl, gv, shav, kick, steam, steam2, prof, wat, flank);
    return { world: s.world, s, men, zam, curls, roughA, roughB, film, gloss, refl, gv, shav, kick, steam, steam2, prof, wat, flank, st };
  },
  draw(o, t, d, k, K) {
    o.s.life(t, 5); o.s.chill.spin(t); const A = t < 5.5, C = t >= 5.5 && t < 8.9, D = t >= 8.9 && t < 11.4, F = t >= 11.4, R = C || F, y = h_Y.top, WH = .45;
    o.s.gate(A ? k.prog(t, 1.5, 2.1) : 1);
    const file = (i, T) => { const x = -5.2 + i * .9 - (T - 2.6) * 3.6; return [x, -.1 + Math.min(5.2, Math.max(0, -7.5 - x) * 1.3)]; }, pos = (i, T) => { const a = h_loop(T * .75 + i * 1.257 + .4, i % 2 ? .72 : 1), b = file(i, T), p = k.prog(T, 1.5, 2.6); return [k.lerp(a[0], b[0], p), k.lerp(a[1], b[1], p)]; };
    o.men.forEach((m, i) => { const a = pos(i, t), b = pos(i, t + .03); m.visible = A && a[0] > -11.5; m.position.set(a[0], h_ramp(a[0]) + .01, a[1]); m.rotation.set(0, Math.atan2(b[0] - a[0], b[1] - a[1]), 0); m.pose({ walk: t * 1.1 + i * .3, bend: .15 }); });
    const mx = A ? -12.5 + Math.max(0, t - 4.2) * 4.2 : C ? k.lerp(-1.85, 0, (t - 5.5) / 3.4) : D ? k.lerp(-1, 1, (t - 8.9) / 2.5) : k.lerp(.3, 1.3, (t - 11.4) / (d - 11.4)), mz = A ? -.1 : D ? -3 : 4.8; o.zam.drive(mx, mz, 1, mx); const bx = mx - 1.68; o.st.x = bx; o.st.z = mz;
    h_set(o.roughA, -h_HX, h_HX, y, D ? y : y + .02, h_ZB, 3.65); h_set(o.roughB, R ? bx : -h_HX, h_HX, y, D ? y : y + .02, 3.65, h_ZF + .01);
    h_set(o.film, Math.max(-h_HX, bx - 1.9), bx - .68, y + .001, R ? y + .035 : y, 3.68, h_ZF + .016); h_set(o.gloss, -h_HX, bx - .4, y, R ? y + .012 : y, 3.65, h_ZF + .014);
    // still reflections show up once the film behind the machine has set
    o.refl.forEach((q, i) => { const x = -3.95 + i * .42, g = R ? k.clamp((bx - 1.95 - x) / .3) : 0, w = i % 3 === 2 ? .05 : .05 + .11 * k.rand(i + 2); q.visible = g > .02; q.position.set(x + .05 * Math.sin(t * .9), y + .016, 4.8); q.scale.set(w, .004, Math.max(.01, (1.5 + .5 * k.rand(i)) * g)); });
    o.curls.visible = R; o.curls.refresh(i => { const u = (t * 1.5 + i / 18) % 1, z0 = i % 3 ? 5.85 : 5.4; return { at: [bx + .02 + (k.rand(i) - .4) * .7 * u, y + .1 + 1.7 * u - 1.9 * u * u, z0 + (.15 + .35 * k.rand(i + 4)) * u], rot: [t * 3 + i, k.rand(i + 7) * 3, t * 6 + i], s: Math.sin(Math.min(1, u * 1.1 + .08) * 3.05) * (.7 + .6 * k.rand(i + 9)) }; });
    const show = k.prog(t, -.3, 1.9, k.linear), free = (x, z) => !(R && z > 3.55 && x < bx + .45);
    o.gv.refresh(i => { if (D || i / 300 > show) return null; const a = k.rand(i) * 6.283, l = h_loop(a, .45 + k.rand(i + 11) * .75), front = i % 3 === 0, x = front ? (k.rand(i + 21) - .5) * 8 : l[0], z = front ? 3.8 + k.rand(i + 31) * 2 : l[1]; if (Math.abs(x) > 3.8 || Math.abs(z) > 5.9 || !free(x, z)) return null; return { at: [x, y + .024, Math.max(-5.3, z)], rot: [0, front ? (k.rand(i + 5) - .5) * 1.6 : -Math.atan2(4.4 * Math.cos(a), -3.2 * Math.sin(a)) + (k.rand(i + 5) - .5) * .5, 0], s: [.5 + k.rand(i + 7) * .7, 1, .6 + k.rand(i + 8) * .7] }; });
    o.shav.refresh(i => { if (D || i / 170 > show) return null; const x = (k.rand(i + 60) - .5) * 8.2, z = i % 3 ? (k.rand(i + 90) - .5) * 11 : 3.8 + k.rand(i + 90) * 2.1; return free(x, z) ? { at: [x, y + .03, z], s: [.6 + k.rand(i) * .8, .5, .6 + k.rand(i + 2) * .8] } : null; });
    o.kick.visible = R; o.kick.tick(t); o.steam.visible = R; o.steam.position.x = bx - 1.3; o.steam.tick(t); o.steam2.visible = D; o.steam2.tick(t - 9.2, 4);
    h_set(o.s.top, -h_HX, h_HX, WH + .003, D ? WH : y, h_ZB, h_ZF); h_set(o.s.topF, -h_HX, h_HX, WH, D ? WH : y, h_ZF, h_ZF + .012); o.prof.visible = o.wat.visible = D;
    const hi = D ? y : WH; h_set(o.flank[0], -h_HX, -.65, WH, hi, h_ZB, h_ZF); h_set(o.flank[1], .65, h_HX, WH, hi, h_ZB, h_ZF); h_set(o.flank[2], -h_HX, -.65, WH, hi, h_ZF, h_ZF + .014); h_set(o.flank[3], .65, h_HX, WH, hi, h_ZF, h_ZF + .014);
    if (D) {
      const r = k.prog(t, 10.25, 11.1), fz = k.prog(t, 10.95, 11.5), xf = k.lerp(-.7, -.02, k.prog(t, 8.9, 9.35, k.linear)), lvl = k.lerp(y - .085, y + .006, k.prog(t, 9.2, 10.15, k.linear)), xs = k.lerp(-.1, .75, k.prog(t, 10.05, 10.6, k.linear));
      const V = [[0, .1, .08], [-.27, .035, .03], [.29, .04, .034], [-.45, .03, .025], [.48, .03, .025]];
      const f = x => { let h = y; for (const [c, w, dp] of V) { const q = Math.abs(x - c); if (q > w * 3) continue; h += -dp * k.lerp(k.clamp(1 - q / w), .72 * Math.exp(-q * q / (w * w) * .9), r) + dp * .2 * Math.exp(-Math.pow((q - w * 1.12) / (w * .13), 2)) * (1 - r); } return h; };
      const g = x => { const a = f(x); let h = a - .002; if (x < xf) h = a + .006; if (Math.abs(x) < .15) h = Math.max(h, lvl); if (x < xs && t > 10.05) h = Math.max(h, y + .006); return h > a ? h + (1 - fz) * .0015 * Math.sin(x * 60 - t * 11) : h; };
      o.prof.set(x => f(x * .15), () => WH, h_ZF + .014); o.wat.set(x => g(x * .15), x => f(x * .15) - .003, h_ZF + .017);
      o.wat.mt.color.set('#3a9fe6').lerp(h_col('#e6f7ff'), fz); o.wat.mf.color.set(h_BLU).lerp(h_col('#7db9dc'), fz); o.wat.mt.opacity = o.wat.mf.opacity = k.lerp(.9, 1, fz); o.wat.mt.roughness = k.lerp(.12, .03, fz);
    }
    if (A) K.shot([2.7, 9, 19.4], [4.3, 6.8, 14.8], [-.4, .7, 0], [-4.1, .5, -.3], .08 * t / 5.5 + .92 * k.prog(t, 1.7, 4.4), { t });
    else if (C) { K.shot([bx - 2.4, 3.2, 14.3], [bx - 1.9, 3.8, 17.2], [bx + 1.2, 1.1, 4.6], [bx + .5, 1.2, 4.6], (t - 5.5) / 3.4, { t }); h_lab(K, k, 'BLADE', [bx, y + .08, 6], t, 6.1, 7.1, { dx: 20, dy: 170 }); h_lab(K, k, 'HOT WATER', [bx - 1.2, y + .03, 5.95], t, 7.25, 8.85, { dx: 60, dy: 180 }); }
    else if (D) { K.shot([.13, .87, 6.88], [.06, .8, 6.74], [0, .5, 5.95], [0, .5, 5.95], (t - 8.9) / 2.5, { t }); h_lab(K, k, 'GROOVE', [0, .49, 6.03], t, 9, 10.2, { dx: 0, dy: 230 }); h_lab(K, k, 'EDGES MELT', [.1, .53, 6.03], t, 10.4, 11.35, { dx: 40, dy: 230 }); }
    else { K.shot([bx - 1.9, 3.9, 17.6], [bx - 1.9, 3.5, 16.8], [bx + .4, 1.2, 4.6], [bx + .3, 1.1, 4.6], (t - 11.4) / (d - 11.4), { t }); h_lab(K, k, 'SMOOTH ICE', [bx - 2.4, y + .02, 5], t, 11.8, d, { dx: 110, dy: -250 }); }
  }
};

window.SCENES[7] = {
  build(K, k) {
    const s = h_site(K, k, { sheet: true, boards: true, sand: true, pipes: true, chiller: true, clear: true, white: true, top: true, gate: true }), men = h_skaters(K, 5), zam = h_zam(K), gloss = h_unit(h_m('#fbfeff', { rough: .04, em: '#ffffff', ei: .1 })), wet = h_unit(h_m('#5fb6ec', { rough: .04, op: .7 }), 7), man = h_crew(K, 1), CL = .31, WH = .45;
    s.world.put(K.box(80, .3, 20, 'dirt', { color: '#b09070', at: [0, -1.76, 16.04], r: 0 }), K.many(30, K.make.rock(.2, 4), i => ({ at: [(k.rand(i) - .5) * 20, -1.58, 6.6 + k.rand(i + 9) * 7], rot: [0, k.rand(i + 4) * 6, 0], s: .5 + k.rand(i + 2) })));
    s.frost.visible = false; s.sand.material.color.set('#4b5a66'); s.clearF.material.color.set('#7cc3e6'); s.white.material.emissiveIntensity = .3;
    h_set(s.clear, -h_HX, h_HX, h_Y.sand, CL, h_ZB, h_ZF); h_set(s.clearF, -h_HX, h_HX, h_Y.sand, CL, h_ZF, h_ZF + .012); h_set(s.white, -h_HX, h_HX, CL + .002, WH, h_ZB, h_ZF + .008); h_set(s.top, -h_HX, h_HX, WH + .003, h_Y.top, h_ZB, h_ZF); h_set(s.topF, -h_HX, h_HX, WH, h_Y.top, h_ZF, h_ZF + .012);
    const lm = h_m('#2b5f80', { rough: .7 }), lines = [CL, WH].map(y => h_set(h_unit(lm), -h_HX, h_HX, y - .006, y + .006, h_ZF, h_ZF + .022));
    h_set(gloss, -h_HX, h_HX, h_Y.top, h_Y.top + .008, h_ZB, h_ZF); man.position.set(5.7, 0, -1); man.rotation.y = -Math.PI / 2;
    // ghost of the first puddle, in the same low corner
    const ring = r => [...Array(56)].map((_, i) => { const a = i / 56 * 6.283, q = r * (1 + .1 * Math.sin(a * 3 + .6) + .05 * Math.sin(a * 5)); return new THREE.Vector2(Math.cos(a) * q, Math.sin(a) * q * .95); });
    const os = new THREE.Shape(ring(1.18)); os.holes.push(new THREE.Path(ring(.98).reverse()));
    const line = new THREE.Mesh(new THREE.ShapeGeometry(os).rotateX(-Math.PI / 2), h_m('#1478c8', { op: 1, double: true })), fill = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(ring(.98))).rotateX(-Math.PI / 2), h_m(h_BLU, { op: .3, double: true })), ghost = K.group(line, fill); line.renderOrder = 9; fill.renderOrder = 8; ghost.position.set(-2.9, h_Y.top + .016, -4.1);
    const steam = K.puff({ n: 12, from: [0, h_Y.top + .1, -.1], size: 1, life: 1.1, rise: .9, color: '#ffffff', opacity: .5 });
    s.world.put(lines, men, zam, gloss, wet, man, ghost, steam); return { world: s.world, s, men, zam, wet, man, ghost, line, fill, steam };
  },
  draw(o, t, d, k, K) {
    o.s.life(t, 12); o.s.chill.spin(t);
    // the machine leaves first
    const mx = -2.4 - 5.5 * t; o.zam.visible = mx > -14; o.zam.drive(mx, -.1, -1, -mx); o.s.gate(1 - k.prog(t, 4.8, 5.4));
    const wa = Math.max(-h_HX, mx + 2.4), wb = k.lerp(Math.min(2.6, wa + 2.6), wa, k.prog(t, .6, 1.5)); h_set(o.wet, wa, wb, h_Y.top + .009, h_Y.top + .014, -1.2, 1); o.steam.position.x = Math.max(-3.6, mx + 2.9); o.steam.tick(t + 1.2, 2.2);
    // then skaters come up the ramp, through the gate and round a loop that stays clear of the puddle corner
    const raw = (i, T) => {
      const pts = [[-7.7 - .55 * i, 2.4 + .25 * (i % 2)], [-7.5, -.1], [-4.4, -.1], [-2, .8]]; let S = 4 * Math.max(0, T - 1.3 - i * .38);
      for (let j = 0; j < 3; j++) { const a = pts[j], b = pts[j + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (S < L) return [k.lerp(a[0], b[0], S / L), k.lerp(a[1], b[1], S / L)]; S -= L; }
      const a = Math.PI - S / 3; return [.6 + 2.6 * Math.cos(a), .8 + 3.4 * Math.sin(a)];
    };
    const pos = (i, T) => { const a = raw(i, T - .14), b = raw(i, T), c = raw(i, T + .14); return [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3]; };
    o.men.forEach((m, i) => { const a = pos(i, t), b = pos(i, t + .04), dx = b[0] - a[0], dz = b[1] - a[1], go = Math.hypot(dx, dz) > .004; m.position.set(a[0], h_ramp(a[0]) + .012, a[1]); m.rotation.set(0, go ? Math.atan2(dx, dz) : 2.6, 0); if (go) m.pose({ walk: t * 1.1 + i * .37, bend: .18 }); else m.pose({ armL: .1, armR: .15 + .1 * Math.sin(t * 4 + i) }); });
    const g = k.prog(t, 3.3, 3.8, k.out) * (1 - .85 * k.prog(t, 5.2, 5.9)); o.ghost.visible = g > .01; o.line.material.opacity = g; o.fill.material.opacity = .32 * g; const gs = k.lerp(.8, 1, k.prog(t, 3.3, 3.8, k.out)); o.ghost.scale.set(gs, 1, gs);
    o.man.pose({ armR: 1.7 + .2 * Math.sin(t * 7), armL: .1 });
    if (t < 1.95) K.shot([2.2, 6.8, 16.8], [2.4, 7.3, 17.7], [-1.5, .7, 0], [-1.4, .7, 0], t / 1.95, { t });
    else { K.shot([2.4, 8.5, 18.6], [2.8, 9.9, 20.6], [-.5, .8, 0], [-.5, .8, 0], k.prog(t, 1.95, d, k.out), { t }); h_lab(K, k, 'LEVEL AND FROZEN', [-2.9, h_Y.top + .02, -4.1], t, 3.7, d, { dx: 120, dy: -200 }); }
  }
};

window.SFX = [
  [1, .1, 'splash'], [1, 5.9, 'whoosh'], [1, 7.2, 'splash'],
  [2, .4, 'whoosh'], [2, 2.7, 'whoosh'], [2, 4.72, 'thud'], [2, 4.97, 'thud'], [2, 5.22, 'thud'], [2, 5.5, 'rise'],
  [3, 1.7, 'rise'], [3, 7.2, 'thud'], [3, 7.35, 'tick'],
  [4, 1.9, 'splash'], [4, 3.05, 'thud'], [4, 4.1, 'thud'], [4, 4.25, 'whoosh'], [4, 6.05, 'rise'],
  [5, 1.8, 'whoosh'], [5, 7.95, 'thud'],
  [6, 6.2, 'whoosh'], [6, 7.4, 'whoosh'],
  [7, 5.6, 'whoosh'], [7, 9.2, 'splash'], [7, 12, 'ding'],
  [8, .1, 'whoosh'], [8, 3.8, 'ding']
];
window.SCENES[0] = {
  build(K, k) {
    const s = h_site(K, k, { lawn: true }), lawn = h_lawn(K), tufts = h_tufts(K, k, 1500), film = h_film(), truck = h_tanker(K), man = h_crew(K, 0), man2 = h_crew(K, 1);
    s.world.put(K.box(80, .3, 20, 'dirt', { color: '#b09070', at: [0, -1.76, 16.04], r: 0 }), K.many(30, K.make.rock(.2, 4), i => ({ at: [(k.rand(i) - .5) * 20, -1.58, 6.6 + k.rand(i + 9) * 7], rot: [0, k.rand(i + 4) * 6, 0], s: .5 + k.rand(i + 2) })), K.many(120, K.box(.34, .02, .12, 'matte', { color: '#7d6049', r: 0 }), i => ({ at: [-10 + (i % 60) * .34, -1.603, i < 60 ? 8.2 : 10.1], rot: [0, .5, 0] })));
    tufts.update(h_height, () => true);
    truck.position.set(1.6, .04, -10); truck.rotation.y = Math.PI / 2;
    const hm = h_height(3.3, 1.2), G = [2.72, hm + 1.36, 1.42], N = [2.34, hm + 1.69, 1.42], E = [-1.3, h_height(-1.3, 2) + .05, 2];
    man.position.set(3.3, hm, 1.2); man.rotation.y = -Math.PI / 2; man2.position.set(5.8, 0, -3.4); man2.rotation.y = -1;
    const hose = K.tube([[1.7, 1.5, -8.85], [2.2, .5, -8], [3.4, .12, -7], [4.1, h_height(4.1, -4.5) + .1, -4.5], [4.3, h_height(4.3, -1.5) + .1, -1.5], [4.2, h_height(4.2, .6) + .14, .6], [3.95, hm + .3, 1.5], [3.45, hm + .85, 1.62], [2.95, hm + 1.16, 1.42]], .08, 'rubber', { color: h_BLK, seg: 100 });
    const nozzle = K.group(K.cyl(.085, .085, .3, 'rubber', { color: h_BLK, at: [0, -.17, 0] }), K.cyl(.125, .125, .32, 'paint', { color: h_YEL, at: [0, .12, 0] }), K.cyl(.145, .145, .07, 'metal', { color: '#2b2e33', at: [0, .28, 0] }), K.cyl(.09, .13, .22, 'paint', { color: h_RED, at: [0, .4, 0] }));
    nozzle.position.set(...G); nozzle.rotation.z = .86;
    // round, wobbling stream
    const jet = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 12, 30, true), h_m('#5ab6f4', { rough: .08, op: .93, double: true, em: '#1f7fd0', ei: .25 })); jet.frustumCulled = false; jet.renderOrder = 4; jet.castShadow = true;
    film.material.opacity = .74; film.material.envMap = s.world.environment; film.material.envMapIntensity = 1.3;
    const beads = K.many(70, K.ball(.055, h_m('#bfe4fb', { rough: .1 })), () => null), foam = K.many(80, K.cyl(.05, .05, .012, h_m('#e6f6ff', { rough: .3, op: .75 }), { seg: 10 }), () => null); foam.renderOrder = 5; foam.castShadow = false;
    const spl = K.spray({ n: 220, kind: 'water', from: j => [E[0] + (k.rand(j + .4) - .5) * .7, E[1] + .05, E[2] + (k.rand(j + .8) - .5) * .6], dir: [-.7, 3.1, .3], spread: 1.5, life: .65, size: .07 }), mist = K.puff({ n: 9, from: [E[0], E[1] + .2, E[2]], size: .9, life: .8, rise: .7, color: '#e9f6ff', opacity: .4 });
    // damp stain on the cut face: a grid whose alpha fades softly at its lower front
    const sg = new THREE.PlaneGeometry(9, 1, 120, 20), sc = new THREE.BufferAttribute(new Float32Array(sg.attributes.position.count * 4), 4); sg.setAttribute('color', sc);
    const stain = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, roughness: .7 })); stain.frustumCulled = false; stain.renderOrder = 1;
    const trick = K.many(96, K.box(1, 1, 1, h_m('#63aee0', { rough: .3, op: .6 }), { r: 0 }), () => null); trick.renderOrder = 2; trick.castShadow = false;
    s.world.put(lawn, tufts, film, truck, man, man2, hose, nozzle, jet, beads, foam, spl, mist, stain, trick);
    return { world: s.world, s, lawn, film, jet, beads, foam, spl, mist, stain, sc, trick, man, man2, truck, N, E };
  },
  draw(o, t, d, k, K) {
    o.s.life(t); o.truck.roll(0); const N = o.N, E = o.E;
    const wob = (x, z) => 1 + .16 * Math.sin(x * 1.9 + z) + .1 * Math.sin(z * 2.7 - x), R0 = 3.9 + 1.5 * k.prog(t, 0, 2.8, k.out), R = R0 * (1 - .7 * k.prog(t, 3.8, 5.4)) * (1 - k.prog(t, 6.2, 7.4)), on = 1 - k.prog(t, 3.4, 3.9);
    const head = k.prog(t, 5.7, 7.2) * 1.05, tail = k.prog(t, 7, 8.4) * .9 - .001, lvl = k.lerp(-.46, -.17, k.prog(t, 6.1, 7.9));
    const stream = (x, z, a, b) => { const u = ((x - 1) * -3.9 + (z - 2) * -6.1) / 52.42, q = ((x - 1) * -6.1 - (z - 2) * -3.9) / 7.24, m = .45 * Math.sin(u * 9); return u > b && u < a ? k.clamp((.6 - Math.abs(q - m)) / .35) : 0; };
    o.lawn.update(h_height, (x, z, y) => { const r = Math.hypot(x, z - 2), wet = Math.max(k.clamp((R0 * wob(x, z) - r) / .6), stream(x, z, head, -1)) * .38; return h_lawnCol(x, z, y, wet, false); });
    // a thin sheet that parts around the bumps, with rings running out from the splash
    const sy = (x, z) => {
      const h = h_height(x, z), r = Math.hypot(x, z - 2), e = Math.hypot(x - E[0], z - E[2]); let f = k.clamp((R * wob(x, z) - r) / .8) * .055 - Math.max(0, h - .2) * .3;
      f = Math.max(0, f, stream(x, z, head, tail) * .08) * k.clamp((Math.hypot(x - 3.3, z - 1.2) - .45) / .35);
      let y = h - .05 + Math.min(1, f / .02) * .05 + f + (f > .008 ? .008 * Math.sin(x * 5 + z * 4 - t * 9) + on * .024 * Math.sin(e * 8 - t * 14) * Math.exp(-e * .7) : 0);
      if (Math.hypot(x + 2.9, z + 4.1) < 2.4 && h < lvl) y = Math.max(y, lvl + .004 * Math.sin(x * 6 + t * 5)); return y;
    };
    o.film.update(sy);
    const cut = k.prog(t, 3.35, 3.75, k.linear), J = u => [k.lerp(N[0], E[0], u), k.lerp(N[1], E[1], u) + 4.8 * u * (1 - u), k.lerp(N[2], E[2], u)], p = o.jet.geometry.attributes.position; o.jet.visible = cut < .98;
    for (let r = 0; r <= 30; r++) {
      const u = k.lerp(cut, 1, r / 30), c = J(u), sl = [E[0] - N[0], E[1] - N[1] + 4.8 * (1 - 2 * u)], L = Math.hypot(sl[0], sl[1]), nx = -sl[1] / L, ny = sl[0] / L, rad = k.lerp(.085, .23, u) * (1 + .14 * Math.sin(u * 26 - t * 28) + .08 * Math.sin(u * 47 - t * 41));
      for (let i = 0; i <= 12; i++) { const a = i / 12 * 6.28319, q = Math.cos(a) * rad, w = Math.sin(a) * rad; p.setXYZ(r * 13 + i, c[0] + nx * q, c[1] + ny * q, c[2] + w); }
    }
    p.needsUpdate = true; o.jet.geometry.computeVertexNormals();
    o.beads.refresh(i => { const u = (t * 1.3 + k.rand(i)) % 1; if (u < cut + .05) return null; const c = J(u), q = .12 + .3 * u; return { at: [c[0] + (k.rand(i + 11) - .5) * q, c[1] + (k.rand(i + 22) - .5) * q * 1.6, c[2] + (k.rand(i + 33) - .5) * q * 1.6], s: .4 + k.rand(i + 5) * .9 }; });
    o.foam.refresh(i => { const u = (t * .55 + k.rand(i)) % 1, a = k.rand(i + 40) * 6.283, r = .3 + u * 2.9, x = E[0] + Math.cos(a) * r, z = E[2] + Math.sin(a) * r * .9; if (Math.abs(x) > 4.3 || z > 5.8 || on < .05) return null; const y = sy(x, z); if (y < h_height(x, z) + .01) return null; const q = Math.sin(u * 3.14) * on; return { at: [x, y + .008, z], rot: [0, a, 0], s: [(1 + k.rand(i + 7) * 1.5) * q, 1, (.5 + k.rand(i + 8) * .6) * q] }; });
    o.spl.tick(t + .7, 4.4); o.mist.tick(t + .8, 4.6);
    const g = k.prog(t, 3.55, 5.8, k.out), sp = o.stain.geometry.attributes.position;
    for (let c = 0; c <= 120; c++) {
      const x = -4.5 + 9 * c / 120, y0 = h_height(x, 6) - .06, F = g * (.52 + .24 * Math.sin(x * 1.9 + 1) * Math.cos(x * .8) + .09 * Math.sin(x * 6.1) + .04 * Math.sin(x * 15));
      for (let r = 0; r <= 20; r++) { const q = 1.15 * r / 20, n = r * 121 + c; sp.setXYZ(n, x, y0 - q, 6.03); o.sc.setXYZW(n, .022, .013, .009, .82 * k.clamp((F - q) / .3) * k.clamp(g * 4)); }
    }
    sp.needsUpdate = o.sc.needsUpdate = true;
    o.trick.refresh(i => {
      const n = Math.floor(i / 6), j = i % 6, x0 = -4.05 + n * .54 + (k.rand(n) - .5) * .3, G = k.prog(t, 3.75 + k.rand(n + 20) * .6, 5.7, k.out), a = k.clamp(G * 6 - j); if (a <= 0) return null;
      const S = (.38 + .32 * k.rand(n + 7)) / 6, X = m => x0 + (m ? (k.rand(n * 9 + m) - .5) * .09 : 0), y = h_height(x0, 6) - .07 - S * j, xa = X(j), xb = k.lerp(xa, X(j + 1), a), len = Math.hypot(xa - xb, S * a);
      return { at: [(xa + xb) / 2, y - S * a / 2, 6.036], rot: [0, 0, Math.atan2(xb - xa, S * a)], s: [.02 * (1 - j * .11), len * 1.05, .006] };
    });
    o.man.pose({ armR: .9 + .03 * Math.sin(t * 9), armL: .85, look: cut >= 1 ? .6 : 0 }); o.man2.pose({ armR: t > 6 ? 1.2 : .1 + .1 * Math.sin(t * 2), armL: .1 });
    if (t < 3.7) K.shot([2.6, 6.5, 18.6], [2.3, 6.2, 17.6], [-.1, 1.1, 0], [-.1, 1, 0], t / 3.7, { t });
    else if (t < 5.8) { K.shot([1.6, 2.6, 12.6], [.9, 2.4, 11.8], [.3, 0, 5], [.2, -.05, 5], (t - 3.7) / 2.1, { t }); h_lab(K, k, 'SOAKS IN', [.7, -.35, 6.05], t, 4.1, 5.75, { dx: -120, dy: -270 }); }
    else { K.shot([2.1, 4.9, 7.3], [1.3, 4.6, 6.4], [-2.2, .95, -4], [-2.7, 1, -4.1], (t - 5.8) / (d - 5.8), { t }); h_lab(K, k, 'LOWEST CORNER', [-2.9, -.15, -4.1], t, 7, d + 1, { dx: 60, dy: -210 }); }
  }
};

window.SCENES[1] = {
  build(K, k) {
    const s = h_site(K, k, { lawn: true, sheet: true, boards: true }), lawn = h_lawn(K), tufts = h_tufts(K, k, 1200), gr = h_grader(K), truck = h_tanker(K), men = [0, 1, 2].map(i => h_crew(K, i)), pool = h_pool(K);
    s.world.put(K.box(80, .3, 20, 'dirt', { color: '#b09070', at: [0, -1.76, 16.04], r: 0 }), K.many(30, K.make.rock(.2, 4), i => ({ at: [(k.rand(i) - .5) * 20, -1.58, 6.6 + k.rand(i + 9) * 7], rot: [0, k.rand(i + 4) * 6, 0], s: .5 + k.rand(i + 2) })), K.many(120, K.box(.34, .02, .12, 'matte', { color: '#7d6049', r: 0 }), i => ({ at: [-10 + (i % 60) * .34, -1.603, i < 60 ? 8.2 : 10.1], rot: [0, .5, 0] })));
    s.sheet.material.color.set('#d3e3ee');
    gr.rotation.y = Math.PI / 2; truck.position.set(1.6, .04, -10); truck.rotation.y = Math.PI / 2;
    // thick roll of unit radius, with dark wraps at both ends and stripes that show it turning
    const roll = K.group(K.cyl(1, 1, 8.7, 'cloth', { color: '#7fa9c8', rot: [0, 0, Math.PI / 2] }), K.cyl(.16, .16, 8.95, 'metal', { color: '#30353b', rot: [0, 0, Math.PI / 2] }));
    for (const x of [-4.355, 4.355]) for (const r of [.32, .48, .64, .8, .95]) roll.add(K.ring(r, .022, 'matte', { color: '#2f5573', at: [x, 0, 0], rot: [0, Math.PI / 2, 0] }));
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; roll.add(K.box(8.72, .04, .16, 'cloth', { color: i ? '#a9c9de' : '#e9f3f9', at: [0, Math.cos(a) * .99, Math.sin(a) * .99], rot: [a, 0, 0], r: 0 })); }
    const crease = K.many(7, K.cyl(1, 1, 8.6, 'cloth', { color: '#b3cadb', seg: 14 }), () => null);
    const st = { x: 0, y: 0 }, clods = K.spray({ n: 130, kind: 'dirt', from: j => [st.x + .25, .1, 2.1 + k.rand(j + .3) * 3.7], dir: [1.6, 1.7, 0], spread: .8, life: .6, size: .09 }), dust = K.puff({ n: 12, from: [0, .2, 3.9], size: 1.8, life: 1.2 });
    const puffs = [[0, .1, -6.2], [-4.6, .1, 1], [4.6, .1, 1]].map(f => K.puff({ n: 12, from: f, size: 2.2, life: .9, rise: .8 }));
    const pipe = K.tube([[2.6, 1.5, -8.8], [2.6, 2.4, -7.6], [2.6, 2.3, -6.2], [2.6, 1.8, -5.35]], .11, 'rubber', { color: h_BLK }), jet = h_stick(h_m(h_BLU, { rough: .1, op: .9 }), 3), spl = K.spray({ n: 90, kind: 'water', from: () => [2.6, st.y, -5.2], dir: [0, 1.7, .7], spread: .9, life: .45, size: .06 });
    s.world.put(lawn, tufts, gr, truck, men, pool, roll, crease, clods, dust, puffs, pipe, jet, spl);
    return { world: s.world, s, lawn, tufts, gr, truck, men, pool, roll, crease, clods, dust, puffs, pipe, jet, spl, st };
  },
  draw(o, t, d, k, K) {
    o.s.life(t, 8);
    const bx = t < 1.7 ? k.lerp(-2.6, 4.9, t / 1.7) : 4.9 + (t - 1.7) * 9; o.st.x = bx;
    const bare = (x, z) => z < 2 || x < bx, H = (x, z) => (bare(x, z) ? h_Y.soil : h_height(x, z) * .6 + (x < bx + .55 ? .2 * (1 - (x - bx) / .55) : 0));
    o.lawn.update(H, (x, z, y) => h_lawnCol(x, z, y, 0, bare(x, z) || x < bx + .5)); o.tufts.update(H, (x, z) => !bare(x, z) && x > bx + .5);
    o.gr.visible = t < 2.3; o.gr.position.set(bx - .9, -.06, 3.9); o.gr.roll(bx); o.clods.tick(t + .6, 2.25); o.dust.position.x = Math.min(bx, 8) - .5; o.dust.tick(t + 1.2, 3); o.truck.roll(0);
    // roll crosses at a steady pace and gets thinner as the sheet comes off it
    const p = k.prog(t, 2.32, 4.28, k.linear), rz = k.lerp(-5, 5.6, p), r = k.lerp(.75, .34, p), un = t >= 2.3 && t < 4.3;
    o.roll.visible = un; o.roll.position.set(0, h_Y.sheet + r, rz); o.roll.scale.set(1, r, r); o.roll.rotation.x = rz / .55;
    h_set(o.s.sheet, -4.37, 4.37, h_Y.soil, h_Y.sheet, -5.87, t < 2.3 ? -5.87 : un ? rz : h_ZF + .016);
    o.crease.refresh(i => { const z = -4.7 + i * 1.45 + k.rand(i) * .4, a = rz - r * .5 - z; if (!un || a < 0) return null; const h = .085 * Math.min(1, a * 3) * Math.exp(-a * .28); return { at: [0, h_Y.sheet, z], rot: [0, (k.rand(i + 5) - .5) * .05, Math.PI / 2], s: [h, 1, .1 + .05 * k.rand(i + 9)] }; });
    o.men.forEach((m, i) => {
      if (t < 2.3) { m.position.set([-5.6, -6.2, 5.6][i], 0, [-2.5, .5, -5][i]); m.rotation.y = [1.2, 1.4, -.8][i]; m.pose({ armR: .2 + .2 * Math.sin(t * 4 + i) }); }
      else if (un) { const z = rz - r - .42; m.position.set([-2.8, 0, 2.8][i], z < -6 ? 0 : h_Y.sheet, z); m.rotation.y = 0; m.pose({ walk: rz * .7 + i * .3, armL: .8, armR: .8, bend: k.lerp(.2, .6, p) }); }
      else { m.position.set([-6, -6.3, 5.8][i], 0, [-3, 2.5, -3.5][i]); m.rotation.y = [1.5, 1.6, -1.5][i]; m.pose({ armL: .9 + .15 * Math.sin(t * 5 + i), armR: .9 + .15 * Math.cos(t * 5 + i) }); }
    });
    o.s.boards.forEach((b, i) => { const a = 4.4 + i * .25, q = t - a - .32; b.visible = t > a; b.position.y = 6 * (1 - k.prog(t, a, a + .32, k.in)) + (q > 0 ? .09 * Math.abs(Math.sin(q * 16)) * Math.exp(-q * 9) : 0); o.puffs[i].tick(q, .9); });
    o.s.lap(k.prog(t, 5.15, 5.55));
    const lv = k.lerp(h_Y.sheet, h_Y.deep, k.prog(t, 5.45, 6.9)); o.st.y = lv; o.pool.level(lv, t);
    o.pipe.visible = t >= 4.95; o.jet.visible = t > 5.35 && t < 7; if (o.jet.visible) h_link(o.jet, [2.6, 1.8, -5.33], [2.6, lv, -5.18], .1); o.spl.tick(t - 5.4, 1.6);
    if (t < 2.3) K.shot([1.9, 11, 18.8], [1.7, 10.6, 18], [-.6, .1, 0], null, t / 2.3, { t, shake: .015 });
    else if (t < 4.3) { K.shot([-2.2, 8, 20], [-1.8, 7.8, 19.4], [0, .3, 0], null, (t - 2.3) / 2, { t }); h_lab(K, k, 'WATERPROOF SHEET', [.4, h_Y.sheet + r * 2, rz], t, 3.2, 4.28, { dx: 0, dy: -260 }); }
    else { K.shot([1.9, 11, 18.8], [1.7, 10.6, 18], [-.6, .1, 0], null, (t - 4.3) / (d - 4.3), { t }); h_lab(K, k, 'STAYS LEVEL', [.2, .5, 6.02], t, 6.6, d + 1, { dx: 0, dy: -330 }); }
  }
};

window.SCENES[2] = {
  build(K, k) {
    const s = h_site(K, k, { light: 'night', sheet: true, boards: true }), pool = h_pool(K), sh = K.group(), tool = h_shovel(K), I = [2.8, 4.6];
    s.world.put(K.box(80, .3, 20, 'dirt', { color: '#b09070', at: [0, -1.76, 16.04], r: 0 }), K.many(30, K.make.rock(.2, 4), i => ({ at: [(k.rand(i) - .5) * 20, -1.58, 6.6 + k.rand(i + 9) * 7], rot: [0, k.rand(i + 4) * 6, 0], s: .5 + k.rand(i + 2) })), K.many(120, K.box(.34, .02, .12, 'matte', { color: '#7d6049', r: 0 }), i => ({ at: [-10 + (i % 60) * .34, -1.603, i < 60 ? 8.2 : 10.1], rot: [0, .5, 0] })));
    const lid = h_m('#cdeeff', { rough: .12, op: .42 });
    // jagged shards: rays and broken rings centred on the landing point
    const shatter = m => {
      const cor = (x, z) => (Math.atan2(z - I[1], x - I[0]) + 6.283185) % 6.283185, A = [cor(h_HX, h_ZF), 1.4, 2.2, 2.6, 2.8, cor(-h_HX, h_ZF), 3.35, 3.75, cor(-h_HX, h_ZB), 4.42, 4.65, cor(h_HX, h_ZB), 5.5, 6.2], Q = [0, .7, 1.7, 3.3, 5.6, 99], n = A.length;
      const P = A.map((a, i) => Q.map((q, j) => { if (!j) return { x: I[0], z: I[1] }; const c = Math.cos(a), e = Math.sin(a), B = Math.min(((c > 0 ? h_HX : -h_HX) - I[0]) / c, ((e > 0 ? h_ZF : h_ZB) - I[1]) / e), r = q * (.8 + .4 * k.rand(i * 7 + j)); if (r > .85 * B) return { x: I[0] + c * B, z: I[1] + e * B, b: 1 }; const a2 = a + (k.rand(i * 3 + j * 11) - .5) * .14; return { x: I[0] + Math.cos(a2) * r, z: I[1] + Math.sin(a2) * r }; }));
      const same = (p, q) => Math.hypot(p.x - q.x, p.z - q.z) < 1e-4, mids = (p, q, sd) => (same(p, q) || (p.b && q.b) ? [] : [1 / 3, 2 / 3].map((u, w) => { const f = (k.rand(sd + w * 17) - .5) * .2; return { x: k.lerp(p.x, q.x, u) - (q.z - p.z) * f, z: k.lerp(p.z, q.z, u) + (q.x - p.x) * f }; }));
      const ring = (i, j) => mids(P[i][j], P[(i + 1) % n][j], i * 13 + j * 5 + 300), ray = (i, j) => mids(P[i][j], P[i][j + 1], i * 17 + j * 3 + 600), shards = [], segs = [];
      const line = L => { for (let w = 0; w < L.length - 1; w++) { let p = L[w], q = L[w + 1]; const D = v => Math.hypot(v.x - I[0], v.z - I[1]); if (D(p) > D(q)) [p, q] = [q, p]; segs.push({ p, q, r: D(p), len: Math.hypot(q.x - p.x, q.z - p.z) }); } };
      for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) {
        const i1 = (i + 1) % n, a = P[i][j], b = P[i1][j], c = P[i1][j + 1], e = P[i][j + 1], poly = [a, ...ring(i, j), b, ...ray(i1, j), c, ...ring(i, j + 1).reverse(), e, ...ray(i, j).reverse()].filter((v, w, L) => !same(v, L[(w + 1) % L.length]));
        if (!same(a, e)) line([a, ...ray(i, j), e]); if (j && !same(a, b) && !(a.b && b.b)) line([a, ...ring(i, j), b]);
        if (poly.length < 3) continue; let ar = 0; poly.forEach((v, w) => { const u = poly[(w + 1) % poly.length]; ar += v.x * u.z - u.x * v.z; }); if (Math.abs(ar) < .03) continue;
        const cx = poly.reduce((u, v) => u + v.x, 0) / poly.length, cz = poly.reduce((u, v) => u + v.z, 0) / poly.length, geo = new THREE.ExtrudeGeometry(new THREE.Shape(poly.map(v => new THREE.Vector2(v.x - cx, -(v.z - cz)))), { depth: .07, bevelEnabled: false }); geo.rotateX(-Math.PI / 2);
        const q = new THREE.Mesh(geo, m); q.receiveShadow = true; q.renderOrder = 4; q.userData = { cx, cz, i: i * 5 + j, r: Math.hypot(cx - I[0], cz - I[1]) }; shards.push(q);
      }
      return { shards, segs, front: P.slice(0, 6).map(v => v[5].x) };
    };
    const br = shatter(lid), edgeM = h_m('#eefaff', { rough: .3, em: '#bfe6ff', ei: .45 }), lids = [h_unit(lid, 4), h_unit(lid, 4)], bars = [h_unit(edgeM), h_unit(edgeM)], edges = [0, 1, 2, 3, 4].map(() => h_unit(edgeM));
    const needles = K.many(44, K.cone(.2, 1, lid, { seg: 4 }), () => null); needles.renderOrder = 4; needles.castShadow = false;
    const cracks = K.many(br.segs.length, K.box(1, .01, .045, h_m('#0a3f78', { rough: .6 }), { r: 0 }), () => null), rib = K.many(br.segs.length, K.box(1, .01, 1, h_m('#2f98e6', { rough: .08, op: .9, em: '#1a6fc0', ei: .3 }), { r: 0 }), () => null); cracks.castShadow = rib.castShadow = false; rib.renderOrder = 5;
    const flow = K.many(22, new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), h_m('#8fd6ff', { op: .55, em: '#3f9ce0', ei: .5 })), () => null), gleam = K.many(18, new THREE.Mesh(new THREE.CylinderGeometry(1, 1, .004, 24), h_m('#6fc2ff', { op: .4, em: '#2f8fe0', ei: .4 })), () => null);
    flow.renderOrder = 6; gleam.renderOrder = 3; flow.castShadow = gleam.castShadow = false;
    // 1.5 m shovel
    tool.children[0].material = h_m(h_YEL, { rough: .4, em: h_YEL, ei: .35 }); tool.children[1].material = h_m('#f6fafc', { rough: .25, em: '#dcecf6', ei: .45 }); tool.scale.setScalar(.9); tool.rotation.y = Math.PI / 2; sh.add(tool);
    const wm = h_m('#3aa0e6', { rough: .08, op: .85 }), wells = [[2.7, 4.6, 1.2, .7], [1.5, 3.9, .8, .4], [3.1, 3.1, .5, .75]].map(([x, z, a, b]) => { const q = K.cyl(1, 1, .014, wm, { at: [x, .73, z] }); q.castShadow = false; q.renderOrder = 6; q.userData = { a, b }; return q; });
    const spl = K.spray({ n: 130, kind: 'water', from: j => [I[0] + (k.rand(j + .2) - .5) * 1.1, .74, I[1] + (k.rand(j + .6) - .5) * .5], dir: [0, 2.6, 0], spread: 1, life: .6, size: .05 }), mist = K.puff({ n: 10, from: [0, .8, -1], size: 4, life: 5, rise: .5, color: '#a9c4ea', opacity: .12 });
    s.world.put(pool, br.shards, lids, bars, edges, needles, cracks, rib, flow, gleam, sh, wells, spl, mist); return { world: s.world, s, pool, br, lids, bars, edges, needles, cracks, rib, flow, gleam, sh, wells, spl, mist };
  },
  draw(o, t, d, k, K) {
    o.s.life(t, 14); o.pool.level(h_Y.deep, t * .7); o.mist.tick(t + 5);
    const hit = 7.2, whole = t < hit, y0 = h_Y.deep - .018, y1 = y0 + .07, g = k.prog(t, 1.6, 3.5), w = h_HX * g, ct = r => hit + r * .05;
    // the lid closes in from both sides, needles first
    [-1, 1].forEach((sd, i) => { const a = sd < 0 ? -h_HX : h_HX - w, b = sd < 0 ? -h_HX + w : h_HX; h_set(o.lids[i], a, b, y0, y1, h_ZB, h_ZF); h_set(o.bars[i], a, b, y0 + .003, y1 - .003, h_ZF - .01, h_ZF + .016); if (!whole) o.lids[i].visible = o.bars[i].visible = false; });
    o.needles.refresh(i => { if (g < .02 || g > .97) return null; const sd = i % 2 ? 1 : -1, L = (.3 + .8 * k.rand(i)) * Math.min(1, (1 - g) * 5), x = sd < 0 ? -h_HX + w + L / 2 : h_HX - w - L / 2; return { at: [x, y1 - .02, -5.6 + (i >> 1) * .54], rot: [0, 0, sd < 0 ? -Math.PI / 2 : Math.PI / 2], s: [.1, L, 1.3] }; });
    o.br.shards.forEach(q => { const u = q.userData, c = k.prog(t, ct(u.r) + .12, ct(u.r) + 1, k.out), n = 1 / (1 + u.r * .2), sc = 1 - .05 * c; q.visible = !whole; q.scale.set(sc, 1, sc); q.position.set(u.cx, y0 + c * .014 * Math.sin(t * 2.2 + u.i) - c * .025 * n, u.cz); q.rotation.set((k.rand(u.i) - .5) * .08 * c * n + .008 * c * Math.sin(t * 2 + u.i), 0, (k.rand(u.i + 9) - .5) * .08 * c * n); });
    o.edges.forEach((q, i) => { const b = o.br.front[i], a = o.br.front[i + 1], c = k.prog(t, hit + .3 + i * .06, hit + 1.1 + i * .06, k.out) * .05; h_set(q, a + c, b - c, y0 + .003, y1 - .003, h_ZF - .01, h_ZF + .016); if (whole) q.visible = false; });
    // cracks race out from the blade, then water wells up along them
    const seg = (n, wd, p, y) => { const S = o.br.segs[n], dx = S.q.x - S.p.x, dz = S.q.z - S.p.z; return { at: [S.p.x + dx * p / 2, y, S.p.z + dz * p / 2], rot: [0, -Math.atan2(dz, dx), 0], s: [(S.len + .02) * p, 1, wd] }; };
    o.cracks.refresh(n => { const T = ct(o.br.segs[n].r), p = k.prog(t, T, T + .1, k.linear); return p <= 0 ? null : seg(n, 1, p, .724); });
    o.rib.refresh(n => { const r = o.br.segs[n].r, T = ct(r) + .2, p = k.prog(t, T, T + 1.4, k.out); return p <= .01 ? null : seg(n, p * (.07 + .2 / (1 + r * .6)), 1, .717); });
    o.flow.refresh(i => { const u = (k.rand(i) + t * (.02 + .03 * k.rand(i + 5))) % 1; return { at: [-4.1 + 8.2 * u, .02 + k.rand(i + 9) * .52 + .025 * Math.sin(t * 1.5 + i), 6.01], s: [(.3 + .6 * k.rand(i + 3)) * Math.sin(u * 3.14), .02, .008] }; });
    o.gleam.refresh(i => { const u = (k.rand(i + 30) + t * (.03 + .03 * k.rand(i + 35))) % 1, f = Math.sin(u * 3.14); return { at: [-3.6 + 7.2 * u, .638, -5 + 10.2 * k.rand(i + 44) + .15 * Math.sin(t + i)], s: [(.25 + .4 * k.rand(i + 8)) * f, 1, .1 * f + .001] }; });
    // shovel rocks on the rail, tips in blade first, then slaps down flat
    if (t < 7) { const a = k.prog(t, 6.45, 7, k.in), th = k.lerp(-1.7, -1.05, a) + .025 * Math.sin(t * 2.4) * (1 - a), l = k.lerp(-.2, .6, a); o.sh.position.set(4.43 + l * Math.sin(th), 1.395 - l * Math.cos(th), 4.6); o.sh.rotation.set(0, 0, th); }
    else { const f = k.prog(t, 7.04, hit, k.in), px = k.lerp(3.27, 2.7, k.prog(t, 7, 7.15, k.out)), py = k.lerp(.729, .752, f), th = k.lerp(-1.05, -1.571, f), sink = .02 * k.prog(t, 7.9, 9.4); o.sh.position.set(px - .738 * Math.sin(th), py + .738 * Math.cos(th) - sink, 4.6); o.sh.rotation.set(0, 0, th); }
    o.wells.forEach((q, i) => { const p = k.prog(t, 7.5 + i * .25, 9.2 + i * .2, k.out), u = q.userData; q.visible = p > .01; q.scale.set(Math.max(.001, u.a * p), 1, Math.max(.001, u.b * p)); }); o.spl.tick(t - hit, 1.7);
    if (t < 1.65) K.shot([1.9, 11, 18.8], [1.7, 10.4, 17.8], [-.6, .1, 0], null, t / 1.65, { t });
    else if (t < 6.3) {
      K.shot([1.7, 2.7, 12.8], [.5, 1.8, 10.4], [.1, .45, 5.5], [0, .25, 5.5], (t - 1.65) / 4.65, { t });
      h_lab(K, k, 'THIN ICE', [.7, .69, 6.02], t, 3.1, 4.55, { dx: 80, dy: -270 });
      if (t > 4.6) K.arrow([-.7, 1.9, 5.6], [-.7, .84, 5.6], k.prog(t, 4.6, 5.3), '#9fe2ff', 20);
      h_lab(K, k, 'COLD', [-.7, 1.95, 5.6], t, 4.65, 6.25, { dx: 0, dy: -80 }); h_lab(K, k, 'LIQUID WATER', [.3, .2, 6.02], t, 5.3, 6.25, { dx: 0, dy: 170 });
    } else { K.shot([.2, 2.8, 11.5], [1.7, 10.6, 18], [2.85, 1.05, 4.6], [-.6, .1, 0], k.prog(t, 7.95, d - .3), { t, shake: t > 7.2 && t < 7.6 ? .03 : 0 }); h_lab(K, k, 'STILL A POND', [0, .7, 3], t, 8.8, d + 1, { dx: 0, dy: -300 }); }
  }
};

window.SCENES[3] = {
  build(K, k) {
    const s = h_site(K, k, { sheet: true, boards: true, sand: true, pipes: true, chiller: true }), pool = h_pool(K), men = [0, 1].map(i => h_crew(K, i)), I = [2.8, 4.6];
    s.world.put(K.box(80, .3, 20, 'dirt', { color: '#b09070', at: [0, -1.76, 16.04], r: 0 }), K.many(30, K.make.rock(.2, 4), i => ({ at: [(k.rand(i) - .5) * 20, -1.58, 6.6 + k.rand(i + 9) * 7], rot: [0, k.rand(i + 4) * 6, 0], s: .5 + k.rand(i + 2) })), K.many(120, K.box(.34, .02, .12, 'matte', { color: '#7d6049', r: 0 }), i => ({ at: [-10 + (i % 60) * .34, -1.603, i < 60 ? 8.2 : 10.1], rot: [0, .5, 0] })));
    const lid = h_m('#cdeeff', { rough: .12, op: .55 });
    // the same shards the shovel made
    const shatter = m => {
      const cor = (x, z) => (Math.atan2(z - I[1], x - I[0]) + 6.283185) % 6.283185, A = [cor(h_HX, h_ZF), 1.4, 2.2, 2.6, 2.8, cor(-h_HX, h_ZF), 3.35, 3.75, cor(-h_HX, h_ZB), 4.42, 4.65, cor(h_HX, h_ZB), 5.5, 6.2], Q = [0, .7, 1.7, 3.3, 5.6, 99], n = A.length;
      const P = A.map((a, i) => Q.map((q, j) => { if (!j) return { x: I[0], z: I[1] }; const c = Math.cos(a), e = Math.sin(a), B = Math.min(((c > 0 ? h_HX : -h_HX) - I[0]) / c, ((e > 0 ? h_ZF : h_ZB) - I[1]) / e), r = q * (.8 + .4 * k.rand(i * 7 + j)); if (r > .85 * B) return { x: I[0] + c * B, z: I[1] + e * B, b: 1 }; const a2 = a + (k.rand(i * 3 + j * 11) - .5) * .14; return { x: I[0] + Math.cos(a2) * r, z: I[1] + Math.sin(a2) * r }; }));
      const same = (p, q) => Math.hypot(p.x - q.x, p.z - q.z) < 1e-4, mids = (p, q, sd) => (same(p, q) || (p.b && q.b) ? [] : [1 / 3, 2 / 3].map((u, w) => { const f = (k.rand(sd + w * 17) - .5) * .2; return { x: k.lerp(p.x, q.x, u) - (q.z - p.z) * f, z: k.lerp(p.z, q.z, u) + (q.x - p.x) * f }; }));
      const ring = (i, j) => mids(P[i][j], P[(i + 1) % n][j], i * 13 + j * 5 + 300), ray = (i, j) => mids(P[i][j], P[i][j + 1], i * 17 + j * 3 + 600), out = [];
      for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) {
        const i1 = (i + 1) % n, poly = [P[i][j], ...ring(i, j), P[i1][j], ...ray(i1, j), P[i1][j + 1], ...ring(i, j + 1).reverse(), P[i][j + 1], ...ray(i, j).reverse()].filter((v, w, L) => !same(v, L[(w + 1) % L.length]));
        if (poly.length < 3) continue; let ar = 0; poly.forEach((v, w) => { const u = poly[(w + 1) % poly.length]; ar += v.x * u.z - u.x * v.z; }); if (Math.abs(ar) < .03) continue;
        const cx = poly.reduce((u, v) => u + v.x, 0) / poly.length, cz = poly.reduce((u, v) => u + v.z, 0) / poly.length, geo = new THREE.ExtrudeGeometry(new THREE.Shape(poly.map(v => new THREE.Vector2(v.x - cx, -(v.z - cz)))), { depth: .07, bevelEnabled: false }); geo.rotateX(-Math.PI / 2);
        const q = new THREE.Mesh(geo, m); q.receiveShadow = true; q.renderOrder = 4; q.userData = { cx, cz, i: i * 5 + j }; out.push(q);
      }
      return out;
    };
    const shards = shatter(lid); s.sand.material.color.set('#9aa6ad'); s.frost.visible = false;
    // continuous rime over the upper side of each pipe, laid in touching lengths
    const fg = new THREE.CylinderGeometry(1, 1, 1, 14, 6, true, Math.PI - 1.45, 2.9), fp = fg.attributes.position;
    for (let i = 0; i < fp.count; i++) { const x = fp.getX(i), y = fp.getY(i), z = fp.getZ(i), n = .121 + .007 * Math.sin(x * 9 + y * 12) + .005 * Math.sin(z * 14 + y * 25); fp.setX(i, x * n); fp.setZ(i, z * n); } fg.computeVertexNormals();
    const rime = K.many(440, new THREE.Mesh(fg, h_m('#eef8fe', { rough: 1, double: true, em: '#dff2ff', ei: .12 })), () => null), haze = K.many(440, new THREE.Mesh(fg, h_m('#e2f3fd', { rough: 1, double: true, op: .42 })), () => null); rime.castShadow = haze.castShadow = false; haze.renderOrder = 2;
    const core = K.many(66, new THREE.Mesh(new THREE.CylinderGeometry(.14, .14, 1, 18), h_m('#35b6ff', { op: .9, em: '#1f9dff', ei: 1.1 })), () => null), glow = K.many(66, new THREE.Mesh(new THREE.CylinderGeometry(.165, .165, 1, 18), h_m('#6fcfff', { op: .32, em: '#3fb4ff', ei: .9 })), () => null);
    core.renderOrder = 4; glow.renderOrder = 5; core.castShadow = glow.castShadow = false;
    const rig = K.group(h_rod(K, [-.7, 1.75, -1.1], [0, 3.6, 0], .03), h_rod(K, [.7, 1.75, -1.1], [0, 3.6, 0], .03), h_rod(K, [-.7, 1.75, 1.1], [0, 3.6, 0], .03), h_rod(K, [.7, 1.75, 1.1], [0, 3.6, 0], .03), K.ring(.16, .05, 'metal', { color: h_YEL, at: [0, 3.68, 0] }), K.cyl(.04, .04, 24, 'metal', { color: '#333', at: [0, 15.8, 0], seg: 10 }));
    const dust = K.puff({ n: 14, from: [-6.3, .1, -3.6], size: 2.3, life: 1 }), pdust = K.puff({ n: 12, from: [0, .1, -5], size: 1.8, life: .8, color: '#d8dde0', opacity: .5 });
    men[0].position.set(5.5, 0, 2.2); men[1].position.set(5.5, 0, -3); men.forEach(m => { m.rotation.y = -Math.PI / 2; });
    s.world.put(pool, shards, men, rime, haze, core, glow, rig, dust, pdust); return { world: s.world, s, pool, shards, men, rime, haze, core, glow, rig, dust, pdust };
  },
  draw(o, t, d, k, K) {
    o.s.life(t, 2); const lv = k.lerp(h_Y.deep, h_Y.sheet, k.prog(t, 1.8, 2.75)); o.pool.level(lv, t * 1.4);
    const melt = (1 - .4 * k.prog(t, -.5, 1.9, k.linear)) * (1 - k.prog(t, 1.9, 2.65));
    o.shards.forEach(q => { const u = q.userData, sc = .95 * melt; q.visible = sc > .02; q.scale.set(Math.max(.001, sc), 1, Math.max(.001, sc)); q.position.set(u.cx + .05 * Math.sin(t * 1.3 + u.i), lv - .018 + .015 * Math.sin(t * 2.4 + u.i), u.cz); q.rotation.set(.025 * Math.sin(t * 2 + u.i), 0, .025 * Math.cos(t * 1.8 + u.i * 2)); });
    const cy = 9 * (1 - k.prog(t, 2.35, 3.05, k.out)), up = 14 * k.prog(t, 3.5, 4.8, k.in); o.s.chill.position.y = cy; o.s.chill.visible = t > 2.3; o.rig.visible = t > 2.3 && t < 4.9; o.rig.position.set(-6.3, cy + up, -4.6); o.s.chill.spin(Math.max(0, t - 5.4)); o.dust.tick(t - 3, 1);
    h_set(o.s.sand, -h_HX, k.lerp(-h_HX, h_HX, k.prog(t, 2.8, 3.5)), h_Y.sheet, h_Y.sand, h_ZB, h_ZF + .002);
    // header lands first, then every pipe runs out from it along the floor
    o.s.head.visible = t > 3.5; o.s.head.position.y = 5 * (1 - k.prog(t, 3.5, 4.1, k.in)); o.pdust.tick(t - 4.1, .9);
    const run = i => k.prog(t, 4.2 + i * .047, 4.95 + i * .047, k.out);
    o.s.pipes.refresh(i => { const p = run(i); return p < .01 ? null : { at: [h_px(i), h_Y.pipe, -5.4 + 5.71 * p], rot: [Math.PI / 2, 0, 0], s: [1, p, 1] }; });
    o.s.cores.refresh(i => { const p = run(i); return p < .01 ? null : { at: [h_px(i), h_Y.pipe, -5.395 + 11.42 * p], rot: [Math.PI / 2, 0, 0] }; });
    // cold waves: always from the chiller side towards the open front
    const wave = (len, soft) => n => { const i = n % 22, u = (t - 6 - i * .045) * .36 - Math.floor(n / 22) * .45; if (u <= 0 || u >= 1) return null; const e = Math.min(1, Math.min(u, 1 - u) * soft), L = len * e; return { at: [h_px(i), h_Y.pipe, k.lerp(-5.3 + L / 2, 6 - L / 2, u)], rot: [Math.PI / 2, 0, 0], s: [1, Math.max(.01, L), 1] }; };
    o.core.refresh(wave(1.1, 9)); o.glow.refresh(wave(2.3, 7));
    // frost creeps from the header end, with a thin haze just ahead of it
    const fr = k.prog(t, 6.5, 9.5, k.linear), coat = f => n => { const i = n % 22, j = Math.floor(n / 22), a = k.clamp(f * 21.5 - k.rand(i) * 1.5 - j); return a <= 0 ? null : { at: [h_px(i), h_Y.pipe, -5.4 + (j + a / 2) * .565], rot: [Math.PI / 2, 0, 0], s: [1, a * .565, 1] }; };
    o.rime.refresh(coat(fr)); o.haze.refresh(coat(fr > 0 ? fr + .07 : 0));
    const busy = t > 3.6 && t < 6; o.men.forEach((m, i) => m.pose({ armL: busy ? 1.3 + .2 * Math.sin(t * 7 + i) : .15, armR: busy ? 1.3 + .2 * Math.cos(t * 7 + i) : .15 + .1 * Math.sin(t * 3) }));
    if (t < 4.2) { K.shot([1.7, 10.6, 18], [1.9, 11, 18.8], [-.6, .1, 0], null, t / 4.2, { t }); h_lab(K, k, 'CHILLER', [-6, 1.8, -4.2], t, 3.05, 4.18, { dx: 130, dy: -150 }); }
    else if (t < 6) K.shot([1.8, 10.8, 18.4], [1.5, 10.2, 17.7], [-.6, .1, 0], [-.5, .1, .1], (t - 4.2) / 1.8, { t });
    else { K.shot([-1.8, 4.6, 12.4], [-1, 3.8, 11.8], [.1, -.1, 2.2], [.1, -.3, 1.8], (t - 6) / (d - 6), { t }); h_lab(K, k, 'COLD LIQUID', [h_px(11), .18, 5], t, 6.5, 8.2, { dx: 60, dy: -290 }); h_lab(K, k, 'FROST', [h_px(12), .18, 1.4], t, 8.35, d + 1, { dx: 90, dy: -280 }); }
  }
};

window.SCENES[4] = {
  build(K, k) {
    const s = h_site(K, k, { sheet: true, boards: true, sand: true, pipes: true, chiller: true }), gan = h_gantry(K, k), st = { z: 0 };
    s.world.put(K.box(80, .3, 20, 'dirt', { color: '#b09070', at: [0, -1.76, 16.04], r: 0 }), K.many(30, K.make.rock(.2, 4), i => ({ at: [(k.rand(i) - .5) * 20, -1.58, 6.6 + k.rand(i + 9) * 7], rot: [0, k.rand(i + 4) * 6, 0], s: .5 + k.rand(i + 2) })), K.many(120, K.box(.34, .02, .12, 'matte', { color: '#7d6049', r: 0 }), i => ({ at: [-10 + (i % 60) * .34, -1.603, i < 60 ? 8.2 : 10.1], rot: [0, .5, 0] })));
    s.frost.visible = false;
    // the same rime as before; it fades as the coats cover it
    const fg = new THREE.CylinderGeometry(1, 1, 1, 14, 6, true, Math.PI - 1.45, 2.9), fp = fg.attributes.position;
    for (let i = 0; i < fp.count; i++) { const x = fp.getX(i), y = fp.getY(i), z = fp.getZ(i), n = .121 + .007 * Math.sin(x * 9 + y * 12) + .005 * Math.sin(z * 14 + y * 25); fp.setX(i, x * n); fp.setZ(i, z * n); } fg.computeVertexNormals();
    const rimeM = h_m('#eef8fe', { rough: 1, double: true, op: 1, em: '#dff2ff', ei: .12 }), rime = K.many(440, new THREE.Mesh(fg, rimeM), n => ({ at: [h_px(n % 22), h_Y.pipe, -5.4 + (Math.floor(n / 22) + .5) * .565], rot: [Math.PI / 2, 0, 0], s: [1, .565, 1] })); rime.castShadow = false; rime.renderOrder = 1;
    const shine = m => { m.envMap = s.world.environment; m.envMapIntensity = 1.8; return m; };
    const coats = [0, 1, 2, 3, 4].map(i => ({ body: h_unit(shine(h_m('#a9dcf2', { rough: .05, op: .1 })), 3 + i), face: h_unit(h_m('#63b9e6', { rough: .12, op: .55 }), 9 + i), line: h_unit(h_m('#ffffff', { rough: .5, em: '#ffffff', ei: .3 })) }));
    const curtain = h_unit(h_m('#5fb4ee', { rough: .1, op: .5 }), 18), drops = K.spray({ n: 200, kind: 'water', from: j => [(k.rand(j + .3) - .5) * 8.3, .95, st.z], dir: [0, -.6, 0], spread: .5, life: .34, size: .045 });
    const block = K.group(K.box(1.1, 1.1, 1.1, 'concrete', { color: '#8b9198', at: [0, .55, 0], r: .02 }), K.box(1.13, .12, 1.13, 'paint', { color: h_YEL, at: [0, .2, 0], r: .01 }), K.box(1.13, .12, 1.13, 'paint', { color: h_YEL, at: [0, .9, 0], r: .01 }), K.ring(.07, .025, 'steel', { color: '#4b4f55', at: [-.38, 1.12, 0] }), K.ring(.07, .025, 'steel', { color: '#4b4f55', at: [.38, 1.12, 0] }));
    const hook = K.group(h_rod(K, [0, .3, 0], [0, 18, 0], .03, 'metal', '#2b2e33'), K.box(.2, .26, .14, 'paint', { color: h_YEL, at: [0, .24, 0] }), K.ring(.09, .03, 'metal', { color: '#2b2e33', at: [0, .05, 0], arc: 4.8, rot: [0, 0, 1.9] }));
    const sling = K.many(24, K.cyl(.026, .026, 1, 'rubber', { color: '#1f2226', seg: 8 }), () => null);
    const shade = [0, 1].map(i => h_unit(h_m('#06202f', { rough: 1, op: .3 }), 16 + i)), chips = K.spray({ n: 50, kind: 'snow', from: j => [1.1 + (k.rand(j + .2) - .5) * 1.2, .34, 4.3], dir: [0, 1, .5], spread: .8, life: .4, size: .025 }), man = h_crew(K, 0);
    man.position.set(5.6, 0, 1); man.rotation.y = -Math.PI / 2;
    s.world.put(rime, gan, coats.flatMap(c => [c.body, c.face, c.line]), curtain, drops, block, hook, sling, shade, chips, man);
    return { world: s.world, s, rime, rimeM, gan, coats, curtain, drops, block, hook, sling, shade, chips, man, st };
  },
  draw(o, t, d, k, K) {
    o.s.life(t, 30); o.s.chill.spin(t);
    const P = [[1.8, 3], [4.15, 5], [5.1, 5.65], [5.72, 6.25], [6.3, 6.8]], TH = .072, B = -5.3, F = 5.55;
    let z = k.lerp(-1.5, F, k.prog(t, -.5, 1.5)); P.forEach(([a, b], i) => { if (t >= a) z = i % 2 ? k.lerp(B, F, k.prog(t, a, b)) : k.lerp(F, B, k.prog(t, a, b)); });
    o.gan.position.set(0, 0, z); o.st.z = z; let top = h_Y.sand, on = false; const blue = h_col(h_BLU), ice = h_col('#a9dcf2');
    o.coats.forEach((c, i) => {
      const [a, b] = P[i], y0 = h_Y.sand + i * TH, y1 = y0 + TH, go = t >= a, done = t >= b, odd = i % 2, wet = 1 - k.prog(t, b + .05, b + .5), iceF = h_col(odd ? '#a5dcf6' : '#4fa9dc');
      const z1 = !go ? 0 : done || odd ? h_ZB : z, z2 = !go ? 0 : done || !odd ? h_ZF : z, fr = go && (done || !odd);
      h_set(c.body, -h_HX, h_HX, y0 + .001, y1, z1, z2); h_set(c.face, -h_HX, h_HX, y0, fr ? y1 : y0, h_ZF, h_ZF + .012); h_set(c.line, -h_HX, h_HX, y1 - .018, fr ? y1 : y1 - .018, h_ZF, h_ZF + .017);
      c.body.material.color.copy(ice).lerp(blue, wet); c.body.material.opacity = k.lerp(.09, .7, wet); c.face.material.color.copy(iceF).lerp(blue, wet); c.face.material.opacity = k.lerp(.62, .9, wet);
      if (go) top = y1; if (go && !done) on = true;
    });
    const fade = 1 - .35 * k.prog(t, 2.2, 3.4) - .4 * k.prog(t, 4.3, 5.2) - .25 * k.prog(t, 5.2, 6); o.rime.visible = fade > .01; o.rimeM.opacity = Math.max(0, fade);
    o.s.sand.material.color.set('#9aa6ad').lerp(h_col('#3f4c57'), k.prog(t, 2, 6.6, k.linear));
    h_set(o.curtain, -4.15, 4.15, top, on ? .95 : top, z - .03, z + .03); o.drops.visible = on; o.drops.tick(t + 1);
    // block lands, the sling goes slack, the hook leaves, the ice carries it alone
    const T = 7.5, by = 7 * (1 - k.prog(t, 6.88, T, k.linear)), base = .312 + by, near = k.clamp(1 - by / 1.6), slack = k.prog(t, T, 7.72), fall = k.prog(t, 7.74, 7.98, k.in), away = 11 * k.prog(t, 7.74, 8.35, k.in), vis = t > 6.86;
    const ap = k.lerp(k.lerp(1.8, 1.46, slack), 1.15, fall); o.block.visible = vis; o.hook.visible = vis && t < 8.36; o.block.position.set(1.1, base, 3.7); o.hook.position.set(1.1, base + k.lerp(1.8, 1.46, slack) + away, 3.7);
    const leg = (sd, u) => { const b = Math.sin(u * 3.14159) * (slack * .16 + fall * .1); return [1.1 + sd * (.38 * (1 - u) + b * .8), base + Math.max(1.14, k.lerp(1.17, ap, u) - b * .5), 3.7 + b * (1 + fall)]; };
    o.sling.refresh(i => { if (!vis) return null; const sd = i < 12 ? -1 : 1, j = i % 12, a = h_vec(leg(sd, j / 12)), b = h_vec(leg(sd, (j + 1) / 12)), D = b.clone().sub(a), L = D.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(h_UP, D.divideScalar(Math.max(1e-4, L)))); a.add(b).multiplyScalar(.5); return { at: [a.x, a.y, a.z], rot: [e.x, e.y, e.z], s: [1, L * 1.08, 1] }; });
    o.shade.forEach((q, i) => { const w = .58 + i * .1; h_set(q, 1.1 - w - i * .05, 1.1 + w, .313 + i * .002, .317 + i * .002, 3.7 - w - i * .04, 3.7 + w); q.visible = near > .01; q.material.opacity = [.45, .22][i] * near; });
    o.chips.tick(t - T, .5); o.man.pose({ armR: .8 + .1 * Math.sin(t * 3), armL: .2 });
    if (t < 2.2) K.shot([1.9, 11, 18.8], [1.7, 10.5, 17.9], [-.6, .1, 0], null, t / 2.2, { t });
    else if (t < 5.35) { K.shot([1.8, 2.1, 10.9], [1, 1.6, 9.6], [.1, .2, 5.2], [0, .1, 5.2], (t - 2.2) / 3.15, { t }); h_lab(K, k, 'ONE THIN COAT', [.3, .01, 6.03], t, 2.8, 4.1, { dx: 0, dy: -280 }); }
    else { K.shot([3, 2.4, 11.8], [1.9, 1.7, 10.2], [.4, .55, 4.9], [.4, .5, 4.9], (t - 5.35) / (d - 5.35), { t, shake: t > T && t < 7.75 ? .025 : 0 }); h_lab(K, k, 'SOLID ICE', [.1, .2, 6.03], t, 7.55, d + 1, { dx: 0, dy: 120 }); h_lab(K, k, '3 TONNES', [.55, .85, 4.25], t, 7.95, d + 1, { dx: -240, dy: 20 }); }
  }
};

window.SCENES[5] = {
  build(K, k) {
    const s = h_site(K, k, { sun: 80, sheet: true, boards: true, sand: true, pipes: true, chiller: true, clear: true, white: true, top: true }), CL = .31, WH = .45;
    s.world.put(K.box(80, .3, 20, 'dirt', { color: '#b09070', at: [0, -1.76, 16.04], r: 0 }), K.many(30, K.make.rock(.2, 4), i => ({ at: [(k.rand(i) - .5) * 20, -1.58, 6.6 + k.rand(i + 9) * 7], rot: [0, k.rand(i + 4) * 6, 0], s: .5 + k.rand(i + 2) })), K.many(120, K.box(.34, .02, .12, 'matte', { color: '#7d6049', r: 0 }), i => ({ at: [-10 + (i % 60) * .34, -1.603, i < 60 ? 8.2 : 10.1], rot: [0, .5, 0] })));
    s.frost.visible = false; s.sand.material.color.set('#26221f');
    s.clear.material.opacity = .14; s.clearF.material.color.set('#7cc3e6'); s.clearF.material.opacity = .36; s.white.material.emissiveIntensity = .35;
    h_set(s.clear, -h_HX, h_HX, h_Y.sand, CL, h_ZB, h_ZF); h_set(s.clearF, -h_HX, h_HX, h_Y.sand, CL, h_ZF, h_ZF + .012);
    const basic = (color, op, x = {}) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false, fog: false, toneMapped: false, ...x });
    // black pipes with a cold blue outline
    const rim = K.many(22, new THREE.Mesh(new THREE.CylinderGeometry(.134, .134, 11.42, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#2f9dff', side: THREE.BackSide, toneMapped: false })), i => ({ at: [h_px(i), h_Y.pipe, .3], rot: [Math.PI / 2, 0, 0] })), ends = K.many(22, new THREE.Mesh(new THREE.TorusGeometry(.115, .016, 8, 28), new THREE.MeshBasicMaterial({ color: '#4fb4ff', toneMapped: false })), i => ({ at: [h_px(i), h_Y.pipe, 6.03] })); rim.castShadow = ends.castShadow = false;
    // heat that spreads from each place the sun lands
    const disc = flat => { const g = new THREE.RingGeometry(.001, 1, 48, 8), p = g.attributes.position, c = new Float32Array(p.count * 4), a = h_col('#ffc04d'), b = h_col('#ff4a00'); for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getY(i)), q = a.clone().lerp(b, Math.min(1, r * 1.7)); c.set([q.r, q.g, q.b, Math.pow(Math.max(0, 1 - r), 1.1)], i * 4); } g.setAttribute('color', new THREE.BufferAttribute(c, 4)); return flat ? g.rotateX(-Math.PI / 2) : g; };
    const gF = disc(true), gV = disc(false), halo = basic('#ffb400', .42), core = basic('#fff2a6', .97), hot = basic('#ff9a12', .95), dash = basic('#ffffff', .95);
    const rays = [4, 11, 17].map(i => { const x = h_px(i) + .195, S = (m, ro) => h_stick(m, ro), floor = new THREE.Mesh(gF, basic('#ffffff', 1, { vertexColors: true })), face = new THREE.Mesh(gV, basic('#ffffff', 1, { vertexColors: true })); floor.renderOrder = 1; face.renderOrder = 5; return { x, z: 4.4, floor, face, a: S(halo, 11), b: S(core, 12), c: S(hot, 13), r: S(halo, 11), q: S(core, 12), pulse: [0, 1, 2].map(() => S(dash, 14)) }; });
    // slushy patches: dark sunken rim, dull middle, grains and small wet glints
    const outline = [...Array(48)].map((_, i) => { const a = i / 48 * 6.283, r = 1 + .17 * Math.sin(a * 3 + 1) + .1 * Math.sin(a * 5) + .05 * Math.sin(a * 9); return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r); }), pg = new THREE.ShapeGeometry(new THREE.Shape(outline)).rotateX(-Math.PI / 2);
    const rimM = h_m('#4d6875', { rough: 1, op: .8 }), midM = h_m('#93aab5', { rough: 1, op: .9 }), dentM = h_m('#aebfc9', { rough: 1, op: .8 }), D = [[-1.2, 4.5, .85, .6], [1.6, 4.7, .75, .5], [.3, 2.7, 1.1, .6], [-2.9, 2.3, .9, .75], [2.9, 2.2, .9, .7], [-1.2, -.6, 1.3, .85], [1.9, -2, 1.3, .85]];
    const soft = D.map(([x, z, a, b], i) => { const r = new THREE.Mesh(pg, rimM), m = new THREE.Mesh(pg, midM); r.renderOrder = 6; m.renderOrder = 7; m.position.set(.05, .003, .07); m.scale.set(.9, 1, .88); const g = K.group(r, m); g.position.set(x, CL + .003, z); g.rotation.y = 0; g.userData = { x, z, a, b, i }; return g; });
    const dents = D.map(([x, z]) => { const q = new THREE.Mesh(pg, dentM); q.renderOrder = 4; q.position.set(x, WH + .002, z); return q; });
    const grains = K.many(210, new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), h_m('#d5e2e8', { rough: 1 })), () => null), glints = K.many(28, new THREE.Mesh(new THREE.CylinderGeometry(1, 1, .002, 14), basic('#ffffff', .95)), () => null); grains.castShadow = false; glints.renderOrder = 8;
    const lm = h_m('#2b5f80', { rough: .7 }), lines = [h_unit(lm), h_unit(lm)];
    const boom = K.group(K.box(.2, .18, 11.5, 'paint', { color: h_YEL, at: [0, 1.82, -.2] }), K.cyl(.06, .06, 10.9, 'metal', { color: h_BLK, at: [0, 1.05, -.3], rot: [Math.PI / 2, 0, 0] }), K.box(.5, .4, .16, 'paint', { color: h_YEL, at: [0, 1.65, -5.93] }), ...[-.18, .18].map(x => K.cyl(.09, .09, .16, 'rubber', { color: '#222', at: [x, 1.46, -5.93], rot: [Math.PI / 2, 0, 0] })), ...[-5, -2.4, .2, 2.8, 4.9].map(z => K.cyl(.035, .035, .78, 'metal', { color: '#555b62', at: [0, 1.43, z] })), K.many(24, K.cone(.06, .13, 'metal', { color: '#aeb5bb', seg: 12 }), i => ({ at: [0, .97, -5.5 + i * .455] })));
    const leg = K.group(K.box(.12, 1.25, .12, 'paint', { color: h_YEL, at: [0, .85, 5.45] }), K.box(.7, .1, .12, 'paint', { color: '#2a2b2e', at: [0, .27, 5.45] }), ...[-.28, .28].map(x => K.cyl(.15, .15, .12, 'rubber', { color: '#222', at: [x, .15, 5.45], rot: [Math.PI / 2, 0, 0] }))); boom.add(leg);
    const cw = h_unit(h_m('#ffffff', { op: .7, em: '#ffffff', ei: .15 }), 10), st = { x: 0 }, drops = K.spray({ n: 180, kind: 'water', from: j => [st.x, .95, (k.rand(j + .3) - .52) * 10.8], dir: [0, -.6, 0], spread: .5, life: .3, size: .045 });
    s.world.put(rim, ends, rays.flatMap(r => [r.floor, r.face, r.a, r.b, r.c, r.r, r.q, ...r.pulse]), soft, dents, grains, glints, lines, boom, cw, drops); return { world: s.world, s, rays, soft, dents, dentM, grains, glints, lines, boom, leg, cw, drops, st, D };
  },
  draw(o, t, d, k, K) {
    o.s.life(t, 18); o.s.chill.spin(t); const CL = .31, WH = .45, TP = .54;
    const a = k.prog(t, 6.15, 6.95), c = k.prog(t, 7.35, 8.05), xb = t < 7.1 ? k.lerp(-4.1, 4.1, a) : k.lerp(4.1, -4.1, c), on1 = a > 0 && a < 1, on2 = c > 0 && c < 1; o.boom.position.x = xb; o.st.x = xb; o.leg.position.y = t < 7.1 ? CL : WH;
    const wx = a <= 0 ? -h_HX : a >= 1 ? h_HX : xb; h_set(o.s.white, -h_HX, wx, CL + .002, WH, h_ZB, h_ZF + .008);
    h_set(o.lines[0], -h_HX, wx, CL - .008, CL + .008, h_ZF, h_ZF + .022); h_set(o.lines[1], -h_HX, wx, WH - .008, WH + .008, h_ZF, h_ZF + .022);
    const tx = c <= 0 ? h_HX : c >= 1 ? -h_HX : xb; h_set(o.s.top, tx, h_HX, WH + .003, TP, h_ZB, h_ZF); h_set(o.s.topF, tx, h_HX, WH, TP, h_ZF, h_ZF + .012);
    h_set(o.cw, xb - .03, xb + .03, CL, on1 || on2 ? .95 : CL, -5.6, 5.3); o.cw.material.color.set(on2 ? '#6fbdf0' : '#ffffff'); o.drops.visible = on1 || on2; o.drops.tick(t + 1);
    const V = [.659, .743, .116];
    o.rays.forEach((r, i) => {
      const hit = wx > r.x, y = hit ? WH + .005 : h_Y.sand + .005, g = k.prog(t, -.5 + i * .1, .95 + i * .1, k.linear), at = l => [r.x + V[0] * l, y + V[1] * l, r.z + V[2] * l], lo = 9 * (1 - g), inIce = (CL - h_Y.sand) / V[1], pu = 1 + .08 * Math.sin(t * 4 + i), vis = g > .02;
      r.a.visible = r.b.visible = vis; h_link(r.a, at(lo), at(9), .19 * pu); h_link(r.b, at(lo), at(9), .065);
      r.c.visible = vis && !hit && lo < inIce - .02; h_link(r.c, at(Math.min(lo, inIce - .02)), at(inIce), .13 * pu);
      r.pulse.forEach((q, n) => { const u = (t * .75 + n / 3 + i * .11) % 1, l = 5.4 * (1 - u); q.visible = g >= 1; h_link(q, at(l), at(l + .5), .1); });
      const b = hit ? k.clamp((wx - r.x) / 1.4) : 0, L = 3.2 * b, e = [r.x - V[0] * L, y + V[1] * L, r.z + V[2] * L]; r.r.visible = r.q.visible = b > .02; h_link(r.r, [r.x, y, r.z], e, .19 * pu); h_link(r.q, [r.x, y, r.z], e, .065);
      const w = k.prog(t, .95 + i * .1, 4.3, k.out), R = .15 + 2.5 * w, op = k.clamp((t - .95 - i * .1) * 4) * (1 - k.prog(t, 6.2, 7)) * (.93 + .07 * Math.sin(t * 3 + i));
      r.floor.visible = r.face.visible = op > .01; r.floor.position.set(r.x, h_Y.sand + .004 + i * .001, r.z); r.floor.scale.set(R, 1, R); r.floor.material.opacity = op; const fr = Math.sqrt(Math.max(0, R * R - 2.56)); r.face.visible = r.face.visible && fr > .05; r.face.position.set(r.x, h_Y.sand, h_ZF + .016); r.face.scale.set(Math.max(.01, fr), .13, 1); r.face.material.opacity = op;
    });
    const P = i => k.prog(t, 2.9 + i * .1, 4.1 + i * .1, k.out);
    o.soft.forEach((q, i) => { const p = P(i), u = q.userData; q.visible = p > .01 && a < 1; q.scale.set(Math.max(.001, u.a * p), 1, Math.max(.001, u.b * p)); });
    const spot = (n, i, m) => { const [x, z, A, B] = o.D[i], an = k.rand(n + 3) * 6.283, r = Math.sqrt(k.rand(n + 70)) * m * P(i); return [x + Math.cos(an) * r * A, z + Math.sin(an) * r * B]; };
    o.grains.refresh(n => { const i = n % 7, p = P(i); if (p < .05 || a >= 1) return null; const [x, z] = spot(n, i, .8), q = (.018 + .025 * k.rand(n + 9)) * p; return { at: [x, CL + .006, z], rot: [0, n, 0], s: [q * 1.5, q * .45, q] }; });
    o.glints.refresh(n => { const i = n % 7, p = P(i); if (p < .3 || a >= 1) return null; const [x, z] = spot(n + 400, i, .6), q = p * (.6 + .4 * Math.sin(t * 2.5 + n * 1.7)); return { at: [x, CL + .012, z], rot: [0, .4, 0], s: [.07 * q, 1, .018 * q] }; });
    // the soft spots show as dull dents in fresh paint, then level out
    const firm = k.prog(t, 7.15, 7.8); o.dentM.opacity = .75 * (1 - firm); o.dents.forEach((q, i) => { const [x, , A, B] = o.D[i], f = 1 - .45 * firm; q.visible = wx > x + .5 && firm < .99; q.scale.set(A * f, 1, B * f); });
    if (t < 4.45) {
      K.shot([2, 4.2, 12.8], [1.2, 3.8, 12], [.2, .6, 4.6], [.2, .2, 4.6], t / 4.45, { t }); const m = o.rays[1], at = l => [m.x + V[0] * l, h_Y.sand + V[1] * l, m.z + V[2] * l];
      if (t > .7 && t < 2.3) K.arrow(at(2.8), at(.25), k.prog(t, .7, 1.4), '#ffae00', 16);
      h_lab(K, k, 'CLEAR ICE', [-.6, .22, 6.02], t, 1, 2.35, { dx: -110, dy: 130 }); h_lab(K, k, 'WARM BASE', [.39, -.03, 6.03], t, 2.4, 4.42, { dx: 0, dy: 130 }); h_lab(K, k, 'SLUSHY', [-1.2, CL, 4.5], t, 3.5, 4.42, { dx: 0, dy: -270 });
    } else if (t < 7.1) K.shot([1.9, 11, 18.8], [1.7, 10.6, 18], [-.6, .1, 0], null, (t - 4.45) / 2.65, { t });
    else { K.shot([1.2, 2.6, 11.4], [.7, 1.8, 10.2], [.3, .55, 5], [.3, .5, 5], (t - 7.1) / (d - 7.1), { t }); h_lab(K, k, 'FIRMS UP', [-1.2, WH, 4.5], t, 7.15, 7.95, { dx: 60, dy: -250 }); h_lab(K, k, 'WHITE PAINT', [.8, .38, 6.02], t, 7.15, d + 1, { dx: 0, dy: 150 }); h_lab(K, k, 'CLEAR COAT', [-.1, .5, 6.02], t, 8, d + 1, { dx: 0, dy: -230 }); }
  }
};

window.SCENES[6] = {
  build(K, k) {
    const s = h_site(K, k, { sheet: true, boards: true, sand: true, pipes: true, chiller: true, clear: true, white: true, top: true, gate: true }), men = h_skaters(K, 5), zam = h_zam(K), st = { x: 0, z: 4.8 }, CL = .31, WH = .45;
    s.world.put(K.box(80, .3, 20, 'dirt', { color: '#b09070', at: [0, -1.76, 16.04], r: 0 }), K.many(30, K.make.rock(.2, 4), i => ({ at: [(k.rand(i) - .5) * 20, -1.58, 6.6 + k.rand(i + 9) * 7], rot: [0, k.rand(i + 4) * 6, 0], s: .5 + k.rand(i + 2) })), K.many(120, K.box(.34, .02, .12, 'matte', { color: '#7d6049', r: 0 }), i => ({ at: [-10 + (i % 60) * .34, -1.603, i < 60 ? 8.2 : 10.1], rot: [0, .5, 0] })));
    s.frost.visible = false; s.sand.material.color.set('#4b5a66'); s.clearF.material.color.set('#7cc3e6'); s.white.material.emissiveIntensity = .3;
    h_set(s.clear, -h_HX, h_HX, h_Y.sand, CL, h_ZB, h_ZF); h_set(s.clearF, -h_HX, h_HX, h_Y.sand, CL, h_ZF, h_ZF + .012); h_set(s.white, -h_HX, h_HX, CL + .002, WH, h_ZB, h_ZF + .008);
    const lm = h_m('#2b5f80', { rough: .7 }), lines = [CL, WH].map(y => h_set(h_unit(lm), -h_HX, h_HX, y - .006, y + .006, h_ZF, h_ZF + .022));
    // steel blade that reaches past the side of the conditioner, sharp edge on the ice, one shaving curling off it
    const blade = K.box(2.3, .42, .06, h_m('#a9bac5', { rough: .25, em: '#8fa3b0', ei: .25 }), { at: [-.03, .19, -1.68], rot: [-.6, 0, 0], r: .008 }), edge = K.box(2.31, .07, .075, h_m('#ffffff', { rough: .1, em: '#ffffff', ei: .45 }), { at: [-.03, .045, -1.578], rot: [-.6, 0, 0], r: .006 }), curl = K.group(), sp = [], si = [];
    for (let i = 0; i <= 34; i++) { const f = i / 34 * 8.6, r = .185 - .125 * i / 34; sp.push([r * Math.sin(f), -r * Math.cos(f)]); si.unshift([(r - .03) * Math.sin(f), -(r - .03) * Math.cos(f)]); }
    curl.add(K.slab([...sp, ...si], .16, h_m('#ffffff', { rough: .6, em: '#eaf7ff', ei: .3 }), { rot: [0, -Math.PI / 2, 0], bevel: 0 })); curl.position.set(-1.1, .2, -1.4); zam.add(blade, edge, curl);
    const rm = h_m('#e3ecf2', { rough: .95 }), roughA = h_unit(rm), roughB = h_unit(rm), film = h_unit(h_m('#2f98e4', { rough: .05, op: .8 }), 7), gm = h_m('#c3e6f9', { rough: .03 }); gm.envMap = s.world.environment; gm.envMapIntensity = 1.8;
    const gloss = h_unit(gm), wm = h_m('#ffffff', { rough: .1, op: .75, em: '#ffffff', ei: .35 }), refl = [...Array(7)].map(() => { const q = h_unit(wm, 8); q.rotation.y = -.45; return q; });
    // thin curved skate cuts
    const ag = new THREE.RingGeometry(.984, 1.016, 16, 1, -.55, 1.1).rotateX(-Math.PI / 2).translate(-1, 0, 0), gv = K.many(420, new THREE.Mesh(ag, h_m('#9db0bc', { rough: .9, double: true })), () => null), shav = K.many(260, new THREE.Mesh(new THREE.IcosahedronGeometry(.028, 0), h_m('#ffffff', { rough: 1, em: '#ffffff', ei: .15 })), () => null); gv.castShadow = false;
    const kick = K.spray({ n: 70, kind: 'snow', from: j => [st.x + .12, h_Y.top + .06, 5.5 + k.rand(j + .3) * .45], dir: [.6, 1.1, .3], spread: .4, life: .4, size: .024 }), steam = K.puff({ n: 24, from: [0, h_Y.top + .15, 4.7], size: 1.15, life: 1.6, rise: 2, color: '#d3dce2', opacity: .9 }), steam2 = K.puff({ n: 14, from: [0, h_Y.top + .03, 5.78], size: .17, life: 1.3, rise: .3, color: '#e4ebf0', opacity: .6 });
    const prof = h_prof('#eaf6fc', '#7db9dc'), wat = h_prof('#3a9fe6', h_BLU, { op: .92 }); prof.scale.x = wat.scale.x = .15; wat.children.forEach(q => { q.renderOrder = 8; });
    const fm = h_m('#eaf6fc', { rough: .25 }), ff = h_m('#7db9dc', { rough: .4 }), flank = [h_unit(fm), h_unit(fm), h_unit(ff), h_unit(ff)];
    s.world.put(lines, men, zam, roughA, roughB, film, gloss, refl, gv, shav, kick, steam, steam2, prof, wat, flank);
    return { world: s.world, s, men, zam, curl, roughA, roughB, film, gloss, refl, gv, shav, kick, steam, steam2, prof, wat, flank, st };
  },
  draw(o, t, d, k, K) {
    o.s.life(t, 5); o.s.chill.spin(t); const A = t < 5.5, C1 = t >= 5.5 && t < 7.1, C2 = t >= 7.1 && t < 8.9, D = t >= 8.9 && t < 12, F = t >= 12, R = C1 || C2 || F, y = h_Y.top, WH = .45;
    o.s.gate(A ? k.prog(t, 1.5, 2.1) : 1);
    const file = (i, T) => { const x = -5.2 + i * .9 - (T - 2.6) * 3.6; return [x, -.1 + Math.min(5.2, Math.max(0, -7.5 - x) * 1.3)]; }, pos = (i, T) => { const a = h_loop(T * .75 + i * 1.257 + .4, i % 2 ? .72 : 1), b = file(i, T), p = k.prog(T, 1.5, 2.6); return [k.lerp(a[0], b[0], p), k.lerp(a[1], b[1], p)]; };
    o.men.forEach((m, i) => { const a = pos(i, t), b = pos(i, t + .03); m.visible = A && a[0] > -11.5; m.position.set(a[0], h_ramp(a[0]) + .01, a[1]); m.rotation.set(0, Math.atan2(b[0] - a[0], b[1] - a[1]), 0); m.pose({ walk: t * 1.1 + i * .3, bend: .15 }); });
    const mx = A ? -12.5 + Math.max(0, t - 4.2) * 4.2 : C1 ? k.lerp(-1.1, -.2, (t - 5.5) / 1.6) : C2 ? k.lerp(.2, 1.9, (t - 7.1) / 1.8) : D ? k.lerp(-1, 1, (t - 8.9) / 3.1) : k.lerp(1.3, 1.9, (t - 12) / (d - 12)), mz = A ? -.1 : D ? -3 : 4.8;
    o.zam.drive(mx, mz, 1, mx); o.curl.visible = !A; o.curl.rotation.x = t * 4.5; const bx = mx - 1.56; o.st.x = bx; o.st.z = mz;
    h_set(o.roughA, -h_HX, h_HX, y, D ? y : y + .02, h_ZB, 3.65); h_set(o.roughB, R ? bx : -h_HX, h_HX, y, D ? y : y + .02, 3.65, h_ZF + .01);
    h_set(o.film, Math.max(-h_HX, bx - 2.7), bx - .82, y + .001, R ? y + .03 : y, 3.68, h_ZF + .016); h_set(o.gloss, -h_HX, bx - .1, y, R ? y + .012 : y, 3.65, h_ZF + .014);
    // still reflections once the film has set
    o.refl.forEach((q, i) => { const x = -4 + i * .5, g = R ? k.clamp((bx - 2.85 - x) / .3) : 0; q.visible = g > .02; q.position.set(x + .06 * Math.sin(t * .9), y + .016, 4.8); q.scale.set(.05 + .1 * k.rand(i + 2), .004, Math.max(.01, (1.3 + .5 * k.rand(i)) * g)); });
    const show = k.prog(t, -.4, 1.9, k.linear), free = (x, z, m) => !(R && z > 3.4 && x < bx + m);
    o.gv.refresh(i => {
      if (D || i / 420 > show) return null; const a = k.rand(i) * 6.283, l = h_loop(a, .4 + k.rand(i + 11) * .72), front = i % 3 === 0, x = front ? (k.rand(i + 21) - .5) * 7.4 : l[0], z = front ? 3.7 + k.rand(i + 31) * 1.6 : l[1]; if (Math.abs(x) > 3.7 || z < -5.2 || z > 5.35 || !free(x, z, .6)) return null;
      const q = .5 + .75 * k.rand(i + 7); return { at: [x, y + .0225 + .001 * k.rand(i + 3), z], rot: [0, (front ? k.rand(i + 5) * 3 : Math.atan2(-3.2 * Math.sin(a), 4.4 * Math.cos(a)) + (k.rand(i + 5) - .5) * .9) + (i % 2 ? Math.PI : 0), 0], s: [q, 1, q] };
    });
    o.shav.refresh(i => { if (D || i / 260 > show) return null; const x = (k.rand(i + 60) - .5) * 8.2, z = i % 3 ? (k.rand(i + 90) - .5) * 11 : 3.8 + k.rand(i + 90) * 2.1; return free(x, z, .1) ? { at: [x, y + .028, z], rot: [i, i * 2, 0], s: [.6 + k.rand(i) * 1.1, .5, .5 + k.rand(i + 2) * .6] } : null; });
    o.kick.visible = R; o.kick.tick(t); o.steam.visible = R; o.steam.position.x = bx - 1.5; o.steam.tick(t); o.steam2.visible = D; o.steam2.tick(t - 8.2, 3.6);
    h_set(o.s.top, -h_HX, h_HX, WH + .003, D ? WH : y, h_ZB, h_ZF); h_set(o.s.topF, -h_HX, h_HX, WH, D ? WH : y, h_ZF, h_ZF + .012); o.prof.visible = o.wat.visible = D;
    const hi = D ? y : WH; h_set(o.flank[0], -h_HX, -.65, WH, hi, h_ZB, h_ZF); h_set(o.flank[1], .65, h_HX, WH, hi, h_ZB, h_ZF); h_set(o.flank[2], -h_HX, -.65, WH, hi, h_ZF, h_ZF + .014); h_set(o.flank[3], .65, h_HX, WH, hi, h_ZF, h_ZF + .014);
    if (D) {
      // three grooves end-on: fill, round off, then set
      const r = k.prog(t, 10.4, 11.1), fm = k.prog(t, 10.9, 11.35), fz = k.prog(t, 11.4, 12), V = [[-.19, .05, .052], [0, .068, .075], [.2, .056, .06], [-.42, .04, .04], [.43, .045, .045]];
      const f = x => { let h = y; for (const [c, w, dp] of V) { const q = Math.abs(x - c); if (q > w * 3) continue; h += -dp * k.lerp(k.clamp(1 - q / w), .7 * Math.exp(-q * q / (w * w) * .9), r) + dp * .2 * Math.exp(-Math.pow((q - w * 1.12) / (w * .13), 2)) * (1 - r); } return h; };
      const rip = (1 - fz) * .0014, g = x => { const a = f(x); let h = a - .002; V.forEach(([c, w, dp], i) => { if (Math.abs(x - c) < w * 1.05) { const p = k.prog(t, 9.05 + i * .14, 9.95 + i * .1, k.linear); if (p > 0) h = Math.max(h, k.lerp(y - dp, y - .004, p) + rip * Math.sin(x * 70 - t * 11)); } }); return fm > 0 ? Math.max(h, k.lerp(a - .002, y + .006 + rip * Math.sin(x * 60 - t * 9), fm)) : h; };
      o.prof.set(x => f(x * .15), () => WH, h_ZF + .014); o.wat.set(x => g(x * .15), x => f(x * .15) - .003, h_ZF + .017);
      o.wat.mt.color.set('#3a9fe6').lerp(h_col('#e6f7ff'), fz); o.wat.mf.color.set(h_BLU).lerp(h_col('#8ccbed'), fz); o.wat.mt.opacity = o.wat.mf.opacity = k.lerp(.9, 1, fz); o.wat.mt.roughness = k.lerp(.12, .03, fz);
    }
    if (A) K.shot([1.9, 11, 18.8], [4.3, 6.8, 14.8], [-.6, .1, 0], [-4.1, .5, -.3], .08 * t / 5.5 + .92 * k.prog(t, 1.9, 4.4), { t });
    else if (C1) { K.shot([bx + .9, 1.6, 9.8], [bx + .75, 1.45, 9.4], [bx + .25, .72, 5.9], null, (t - 5.5) / 1.6, { t }); h_lab(K, k, 'BLADE', [bx, y + .07, 5.98], t, 5.75, 7.08, { dx: -110, dy: 190 }); }
    else if (C2) { K.shot([bx - 1, 3.4, 15.4], [bx - 1, 3.7, 16], [bx + .4, 1, 4.6], null, (t - 7.1) / 1.8, { t }); h_lab(K, k, 'HOT WATER', [bx - 1.5, y + .03, 5.95], t, 7.25, 8.88, { dx: 40, dy: 160 }); }
    else if (D) { K.shot([.05, .67, 6.98], [.02, .645, 6.86], [0, .505, 5.98], null, (t - 8.9) / 3.1, { t }); h_lab(K, k, 'GROOVES', [0, .49, 6.03], t, 8.95, 10.3, { dx: 0, dy: 230 }); h_lab(K, k, 'EDGES MELT', [.055, .53, 6.03], t, 10.4, 11.35, { dx: 60, dy: 230 }); h_lab(K, k, 'FREEZES', [0, .53, 6.03], t, 11.45, 12, { dx: 0, dy: 230 }); }
    else { K.shot([bx - 1.6, 3.9, 16.6], [bx - 1.6, 3.6, 16], [bx + .1, 1.1, 4.6], null, (t - 12) / (d - 12), { t }); h_lab(K, k, 'SMOOTH ICE', [Math.max(-3.6, bx - 3.2), y + .02, 5], t, 12.05, d + 1, { dx: 130, dy: -250 }); }
  }
};

window.SCENES[7] = {
  build(K, k) {
    const s = h_site(K, k, { sheet: true, boards: true, sand: true, pipes: true, chiller: true, clear: true, white: true, top: true, gate: true }), men = h_skaters(K, 5), zam = h_zam(K), gm = h_m('#e4f3fc', { rough: .04, em: '#ffffff', ei: .1 }), gloss = h_unit(gm), wet = h_unit(h_m('#5fb6ec', { rough: .04, op: .7 }), 9), man = h_crew(K, 1), CL = .31, WH = .45, Y = h_Y.top + .008;
    s.world.put(K.box(80, .3, 20, 'dirt', { color: '#b09070', at: [0, -1.76, 16.04], r: 0 }), K.many(30, K.make.rock(.2, 4), i => ({ at: [(k.rand(i) - .5) * 20, -1.58, 6.6 + k.rand(i + 9) * 7], rot: [0, k.rand(i + 4) * 6, 0], s: .5 + k.rand(i + 2) })), K.many(120, K.box(.34, .02, .12, 'matte', { color: '#7d6049', r: 0 }), i => ({ at: [-10 + (i % 60) * .34, -1.603, i < 60 ? 8.2 : 10.1], rot: [0, .5, 0] })));
    gm.envMap = s.world.environment; gm.envMapIntensity = 1.5;
    s.frost.visible = false; s.sand.material.color.set('#2f3942'); s.clearF.material.color.set('#7cc3e6'); s.white.material.emissiveIntensity = .3;
    // thicker, brighter sheet band so it reads in the stack
    h_set(s.soil, -4.5, 4.5, -.62, -.16, -6, h_ZF); s.sheet.material.color.set('#eaf4fc'); h_set(s.sheet, -4.37, 4.37, -.16, h_Y.sheet, -5.87, h_ZF + .014);
    h_set(s.clear, -h_HX, h_HX, h_Y.sand, CL, h_ZB, h_ZF); h_set(s.clearF, -h_HX, h_HX, h_Y.sand, CL, h_ZF, h_ZF + .012); h_set(s.white, -h_HX, h_HX, CL + .002, WH, h_ZB, h_ZF + .008); h_set(s.top, -h_HX, h_HX, WH + .003, h_Y.top, h_ZB, h_ZF); h_set(s.topF, -h_HX, h_HX, WH, h_Y.top, h_ZF, h_ZF + .012);
    const lm = h_m('#2b5f80', { rough: .7 }), lines = [CL, WH].map(y => h_set(h_unit(lm), -h_HX, h_HX, y - .006, y + .006, h_ZF, h_ZF + .022));
    h_set(gloss, -h_HX, h_HX, h_Y.top, Y, h_ZB, h_ZF); man.position.set(5.7, 0, -1); man.rotation.y = -Math.PI / 2;
    // reflections lying in the ice: f(u, v) gives the alpha, v = 1 at the far edge
    const pane = (w, l, color, f, ro) => { const g = new THREE.PlaneGeometry(w, l, 12, 12), uv = g.attributes.uv, c = new Float32Array(uv.count * 4); for (let i = 0; i < uv.count; i++) c.set([1, 1, 1, f(uv.getX(i), uv.getY(i))], i * 4); g.setAttribute('color', new THREE.BufferAttribute(c, 4)); g.rotateX(-Math.PI / 2); const q = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, vertexColors: true, transparent: true, depthWrite: false, toneMapped: false })); q.renderOrder = ro; return q; };
    const fadeOut = (u, v) => .55 * v * v, sky = pane(8.7, 11.85, '#7fc0ee', (u, v) => .42 * Math.pow(Math.sin(Math.min(1, v * .95 + .05) * 3.14), 2), 6), back = pane(8.7, 1.9, '#d8342b', fadeOut, 7), left = pane(11.85, .8, '#d8342b', fadeOut, 7), right = pane(11.85, .8, '#d8342b', fadeOut, 7);
    sky.position.set(0, Y + .002, .075); back.position.set(0, Y + .004, h_ZB + .95); left.rotation.y = Math.PI / 2; left.position.set(-h_HX + .4, Y + .004, .075); right.rotation.y = -Math.PI / 2; right.position.set(h_HX - .4, Y + .004, .075);
    const soft = (u, v) => Math.pow(Math.sin(u * 3.14159), 2) * Math.sin(v * 3.14159), streaks = [[-2.4, 1.6, .8, 6], [.3, .4, 1.3, 8], [2.7, 1.4, .6, 6]].map(([x, z, w, l]) => { const q = pane(w, l, '#ffffff', soft, 8); q.position.set(x, Y + .006, z); q.rotation.y = -.5; q.userData = { x }; return q; }), glint = pane(.75, 3, '#ffffff', soft, 10); glint.rotation.y = -.6;
    const steam = K.puff({ n: 12, from: [0, h_Y.top + .1, -.1], size: 1, life: 1.1, rise: .9, color: '#e3eaef', opacity: .6 });
    s.world.put(lines, men, zam, gloss, sky, back, left, right, streaks, glint, wet, man, steam); return { world: s.world, s, men, zam, wet, man, streaks, glint, steam, Y };
  },
  draw(o, t, d, k, K) {
    o.s.life(t, 12); o.s.chill.spin(t); const Y = o.Y;
    // the machine leaves first
    const mx = -2.4 - 5.5 * t; o.zam.visible = mx > -14; o.zam.drive(mx, -.1, -1, -mx); o.s.gate(1 - k.prog(t, 4.8, 5.4));
    const wa = Math.max(-h_HX, mx + 2.4), wb = k.lerp(Math.min(2.6, wa + 2.6), wa, k.prog(t, .6, 1.5)); h_set(o.wet, wa, wb, Y + .008, Y + .013, -1.2, 1); o.steam.position.x = Math.max(-3.6, mx + 2.9); o.steam.tick(t + 1.2, 2.2);
    // skaters come up the ramp, through the gate and round the rink
    const raw = (i, T) => {
      const pts = [[-7.7 - .55 * i, 2.4 + .25 * (i % 2)], [-7.5, -.1], [-4.4, -.1], [-2, .8]]; let S = 4 * Math.max(0, T - 1.05 - i * .36);
      for (let j = 0; j < 3; j++) { const a = pts[j], b = pts[j + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (S < L) return [k.lerp(a[0], b[0], S / L), k.lerp(a[1], b[1], S / L)]; S -= L; }
      const a = Math.PI - S / 3; return [.6 + 2.6 * Math.cos(a), .8 + 3.4 * Math.sin(a)];
    };
    const pos = (i, T) => { const a = raw(i, T - .14), b = raw(i, T), c = raw(i, T + .14); return [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3]; };
    o.men.forEach((m, i) => { const a = pos(i, t), b = pos(i, t + .04), dx = b[0] - a[0], dz = b[1] - a[1], go = Math.hypot(dx, dz) > .004; m.position.set(a[0], h_ramp(a[0]) + .012, a[1]); m.rotation.set(0, go ? Math.atan2(dx, dz) : 2.6, 0); if (go) m.pose({ walk: t * 1.1 + i * .37, bend: .18 }); else m.pose({ armL: .1, armR: .15 + .1 * Math.sin(t * 4 + i) }); });
    o.streaks.forEach((q, i) => { q.position.x = q.userData.x + .22 * (t - 3) * (i % 2 ? 1 : .7); q.material.opacity = .85; });
    // one slow glint across the corner that used to be a puddle
    const g = k.prog(t, 2.9, 3.9, k.linear); o.glint.visible = g > 0 && g < 1; o.glint.position.set(k.lerp(-3.7, -1.8, g), Y + .007, -3.7); o.glint.material.opacity = Math.sin(g * 3.14159);
    o.man.pose({ armR: 1.7 + .2 * Math.sin(t * 7), armL: .1 });
    if (t < 1.95) K.shot([1.7, 10.2, 17.5], [1.8, 10.8, 18.4], [-.6, .1, 0], null, t / 1.95, { t });
    else if (t < 4) { K.shot([1.8, 10.8, 18.4], [1.5, 9.9, 16.9], [-.6, .1, 0], [-.8, .1, -.5], (t - 1.95) / 2.05, { t }); h_lab(K, k, 'LEVEL AND FROZEN', [-2.9, Y, -4], t, 2.75, 3.98, { dx: 170, dy: -200 }); }
    else { K.shot([1.6, 1.9, 11], [.9, 1.6, 10.1], [.1, .35, 5], null, (t - 4) / (d - 4), { t }); h_lab(K, k, 'SOLID ICE', [-.5, .4, 6.02], t, 4.05, d + 1, { dx: -60, dy: -220 }); h_lab(K, k, 'PIPES', [h_px(11), h_Y.pipe, 6.04], t, 4.3, 5.1, { dx: 40, dy: 140 }); h_lab(K, k, 'SHEET', [.7, -.115, 6.02], t, 5.1, d + 1, { dx: 120, dy: 75 }); }
  }
};

window.SFX = [
  [1, .1, 'splash'], [1, 5.9, 'whoosh'], [1, 7.2, 'splash'],
  [2, .4, 'whoosh'], [2, 2.4, 'whoosh'], [2, 4.72, 'thud'], [2, 4.97, 'thud'], [2, 5.22, 'thud'], [2, 5.5, 'rise'],
  [3, 1.7, 'rise'], [3, 7.2, 'thud'], [3, 7.35, 'tick'],
  [4, 1.9, 'splash'], [4, 3.05, 'thud'], [4, 4.1, 'thud'], [4, 4.25, 'whoosh'], [4, 6.05, 'rise'],
  [5, 1.8, 'whoosh'], [5, 7.5, 'thud'],
  [6, 6.2, 'whoosh'], [6, 7.4, 'whoosh'],
  [7, 5.6, 'whoosh'], [7, 9.1, 'splash'], [7, 12, 'ding'],
  [8, .1, 'whoosh'], [8, 3.4, 'ding']
];
window.SCENES[0] = {
  build(K, k) {
    const s = h_site(K, k, { lawn: true }), lawn = h_lawn(K), tufts = h_tufts(K, k, 1500), film = h_film(), truck = h_tanker(K), man = h_crew(K, 0), man2 = h_crew(K, 1);
    s.world.put(K.box(80, .3, 20, 'grass', { color: '#cdc198', mat: { world: true }, at: [0, -1.15, 16.04], r: 0 }), K.many(1100, K.cone(.04, .2, 'matte', { seg: 4, color: '#a3ab5e' }), i => ({ at: [(k.rand(i + .2) - .5) * 24, -.93, 6.3 + k.rand(i + .7) * 11], rot: [(k.rand(i + 5) - .5) * .5, k.rand(i + 8) * 6, 0], s: .6 + k.rand(i + 2) * .9 })), K.many(16, K.make.rock(.2, 4), i => ({ at: [(k.rand(i) - .5) * 18, -.98, 6.25 + k.rand(i + 9) * .5], rot: [0, k.rand(i + 4) * 6, 0], s: .5 + k.rand(i + 2) * .7 })));
    tufts.update(h_height, () => true);
    truck.position.set(1.6, .04, -10); truck.rotation.y = Math.PI / 2;
    const hm = h_height(3.3, 1.2), G = [2.72, hm + 1.36, 1.42], N = [2.34, hm + 1.69, 1.42], E = [-1.3, h_height(-1.3, 2) + .05, 2];
    man.position.set(3.3, hm, 1.2); man.rotation.y = -Math.PI / 2; man2.position.set(5.8, 0, -3.4); man2.rotation.y = -1;
    const hose = K.tube([[1.7, 1.5, -8.85], [2.2, .5, -8], [3.4, .12, -7], [4.1, h_height(4.1, -4.5) + .1, -4.5], [4.3, h_height(4.3, -1.5) + .1, -1.5], [4.2, h_height(4.2, .6) + .14, .6], [3.95, hm + .3, 1.5], [3.45, hm + .85, 1.62], [2.95, hm + 1.16, 1.42]], .08, 'rubber', { color: h_BLK, seg: 100 });
    const nozzle = K.group(K.cyl(.085, .085, .3, 'rubber', { color: h_BLK, at: [0, -.17, 0] }), K.cyl(.125, .125, .32, 'paint', { color: h_YEL, at: [0, .12, 0] }), K.cyl(.145, .145, .07, 'metal', { color: '#2b2e33', at: [0, .28, 0] }), K.cyl(.09, .13, .22, 'paint', { color: h_RED, at: [0, .4, 0] }));
    nozzle.position.set(...G); nozzle.rotation.z = .86;
    // round, wobbling stream
    const jet = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 12, 30, true), h_m('#5ab6f4', { rough: .08, op: .93, double: true, em: '#1f7fd0', ei: .25 })); jet.frustumCulled = false; jet.renderOrder = 4; jet.castShadow = true;
    film.material.opacity = .74; film.material.envMap = s.world.environment; film.material.envMapIntensity = 1.3;
    const beads = K.many(70, K.ball(.055, h_m('#bfe4fb', { rough: .1 })), () => null), foam = K.many(80, K.cyl(.05, .05, .012, h_m('#e6f6ff', { rough: .3, op: .75 }), { seg: 10 }), () => null); foam.renderOrder = 5; foam.castShadow = false;
    const spl = K.spray({ n: 220, kind: 'water', from: j => [E[0] + (k.rand(j + .4) - .5) * .7, E[1] + .05, E[2] + (k.rand(j + .8) - .5) * .6], dir: [-.7, 3.1, .3], spread: 1.5, life: .65, size: .07 }), mist = K.puff({ n: 9, from: [E[0], E[1] + .2, E[2]], size: .9, life: .8, rise: .7, color: '#e9f6ff', opacity: .4 });
    // damp stain on the cut face: a grid whose alpha fades softly at its lower front
    const sg = new THREE.PlaneGeometry(9, 1, 120, 20), sc = new THREE.BufferAttribute(new Float32Array(sg.attributes.position.count * 4), 4); sg.setAttribute('color', sc);
    const stain = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, roughness: .7 })); stain.frustumCulled = false; stain.renderOrder = 1;
    const trick = K.many(96, K.box(1, 1, 1, h_m('#63aee0', { rough: .3, op: .6 }), { r: 0 }), () => null); trick.renderOrder = 2; trick.castShadow = false;
    s.world.put(lawn, tufts, film, truck, man, man2, hose, nozzle, jet, beads, foam, spl, mist, stain, trick);
    return { world: s.world, s, lawn, film, jet, beads, foam, spl, mist, stain, sc, trick, man, man2, truck, N, E };
  },
  draw(o, t, d, k, K) {
    o.s.life(t); o.truck.roll(0); const N = o.N, E = o.E;
    const wob = (x, z) => 1 + .16 * Math.sin(x * 1.9 + z) + .1 * Math.sin(z * 2.7 - x), R0 = 3.9 + 1.5 * k.prog(t, 0, 2.8, k.out), R = R0 * (1 - .7 * k.prog(t, 3.8, 5.4)) * (1 - k.prog(t, 6.2, 7.4)), on = 1 - k.prog(t, 3.4, 3.9);
    const head = k.prog(t, 5.7, 7.2) * 1.05, tail = k.prog(t, 7, 8.4) * .9 - .001, lvl = k.lerp(-.46, -.17, k.prog(t, 6.1, 7.9));
    const stream = (x, z, a, b) => { const u = ((x - 1) * -3.9 + (z - 2) * -6.1) / 52.42, q = ((x - 1) * -6.1 - (z - 2) * -3.9) / 7.24, m = .45 * Math.sin(u * 9); return u > b && u < a ? k.clamp((.6 - Math.abs(q - m)) / .35) : 0; };
    o.lawn.update(h_height, (x, z, y) => { const r = Math.hypot(x, z - 2), wet = Math.max(k.clamp((R0 * wob(x, z) - r) / .6), stream(x, z, head, -1)) * .38; return h_lawnCol(x, z, y, wet, false); });
    // a thin sheet that parts around the bumps, with rings running out from the splash
    const sy = (x, z) => {
      const h = h_height(x, z), r = Math.hypot(x, z - 2), e = Math.hypot(x - E[0], z - E[2]); let f = k.clamp((R * wob(x, z) - r) / .8) * .055 - Math.max(0, h - .2) * .3;
      f = Math.max(0, f, stream(x, z, head, tail) * .08) * k.clamp((Math.hypot(x - 3.3, z - 1.2) - .45) / .35);
      let y = h - .05 + Math.min(1, f / .02) * .05 + f + (f > .008 ? .008 * Math.sin(x * 5 + z * 4 - t * 9) + on * .024 * Math.sin(e * 8 - t * 14) * Math.exp(-e * .7) : 0);
      if (Math.hypot(x + 2.9, z + 4.1) < 2.4 && h < lvl) y = Math.max(y, lvl + .004 * Math.sin(x * 6 + t * 5)); return y;
    };
    o.film.update(sy);
    const cut = k.prog(t, 3.35, 3.75, k.linear), J = u => [k.lerp(N[0], E[0], u), k.lerp(N[1], E[1], u) + 4.8 * u * (1 - u), k.lerp(N[2], E[2], u)], p = o.jet.geometry.attributes.position; o.jet.visible = cut < .98;
    for (let r = 0; r <= 30; r++) {
      const u = k.lerp(cut, 1, r / 30), c = J(u), sl = [E[0] - N[0], E[1] - N[1] + 4.8 * (1 - 2 * u)], L = Math.hypot(sl[0], sl[1]), nx = -sl[1] / L, ny = sl[0] / L, rad = k.lerp(.085, .23, u) * (1 + .14 * Math.sin(u * 26 - t * 28) + .08 * Math.sin(u * 47 - t * 41));
      for (let i = 0; i <= 12; i++) { const a = i / 12 * 6.28319, q = Math.cos(a) * rad, w = Math.sin(a) * rad; p.setXYZ(r * 13 + i, c[0] + nx * q, c[1] + ny * q, c[2] + w); }
    }
    p.needsUpdate = true; o.jet.geometry.computeVertexNormals();
    o.beads.refresh(i => { const u = (t * 1.3 + k.rand(i)) % 1; if (u < cut + .05) return null; const c = J(u), q = .12 + .3 * u; return { at: [c[0] + (k.rand(i + 11) - .5) * q, c[1] + (k.rand(i + 22) - .5) * q * 1.6, c[2] + (k.rand(i + 33) - .5) * q * 1.6], s: .4 + k.rand(i + 5) * .9 }; });
    o.foam.refresh(i => { const u = (t * .55 + k.rand(i)) % 1, a = k.rand(i + 40) * 6.283, r = .3 + u * 2.9, x = E[0] + Math.cos(a) * r, z = E[2] + Math.sin(a) * r * .9; if (Math.abs(x) > 4.3 || z > 5.8 || on < .05) return null; const y = sy(x, z); if (y < h_height(x, z) + .01) return null; const q = Math.sin(u * 3.14) * on; return { at: [x, y + .008, z], rot: [0, a, 0], s: [(1 + k.rand(i + 7) * 1.5) * q, 1, (.5 + k.rand(i + 8) * .6) * q] }; });
    o.spl.tick(t + .7, 4.4); o.mist.tick(t + .8, 4.6);
    const g = k.prog(t, 3.55, 5.8, k.out), sp = o.stain.geometry.attributes.position;
    for (let c = 0; c <= 120; c++) {
      const x = -4.5 + 9 * c / 120, y0 = h_height(x, 6) - .06, F = g * (.52 + .24 * Math.sin(x * 1.9 + 1) * Math.cos(x * .8) + .09 * Math.sin(x * 6.1) + .04 * Math.sin(x * 15));
      for (let r = 0; r <= 20; r++) { const q = 1.15 * r / 20, n = r * 121 + c; sp.setXYZ(n, x, y0 - q, 6.03); o.sc.setXYZW(n, .022, .013, .009, .82 * k.clamp((F - q) / .3) * k.clamp(g * 4)); }
    }
    sp.needsUpdate = o.sc.needsUpdate = true;
    o.trick.refresh(i => {
      const n = Math.floor(i / 6), j = i % 6, x0 = -4.05 + n * .54 + (k.rand(n) - .5) * .3, G = k.prog(t, 3.75 + k.rand(n + 20) * .6, 5.7, k.out), a = k.clamp(G * 6 - j); if (a <= 0) return null;
      const S = (.38 + .32 * k.rand(n + 7)) / 6, X = m => x0 + (m ? (k.rand(n * 9 + m) - .5) * .09 : 0), y = h_height(x0, 6) - .07 - S * j, xa = X(j), xb = k.lerp(xa, X(j + 1), a), len = Math.hypot(xa - xb, S * a);
      return { at: [(xa + xb) / 2, y - S * a / 2, 6.036], rot: [0, 0, Math.atan2(xb - xa, S * a)], s: [.02 * (1 - j * .11), len * 1.05, .006] };
    });
    o.man.pose({ armR: .9 + .03 * Math.sin(t * 9), armL: .85, look: cut >= 1 ? .6 : 0 }); o.man2.pose({ armR: t > 6 ? 1.2 : .1 + .1 * Math.sin(t * 2), armL: .1 });
    if (t < 3.7) K.shot([2.4, 7.4, 19.6], [2.2, 7.1, 18.7], [-.1, 1.2, 0], null, t / 3.7, { t });
    else if (t < 5.8) { K.shot([1.6, 2.9, 12.4], [.9, 2.7, 11.6], [.3, .1, 5], [.2, .05, 5], (t - 3.7) / 2.1, { t }); h_lab(K, k, 'SOAKS IN', [.7, -.35, 6.05], t, 4.1, 5.75, { dx: -120, dy: -270 }); }
    else { K.shot([2.1, 4.9, 7.3], [1.3, 4.6, 6.4], [-2.2, .95, -4], [-2.7, 1, -4.1], (t - 5.8) / (d - 5.8), { t }); h_lab(K, k, 'LOWEST CORNER', [-2.9, -.15, -4.1], t, 7, d + 1, { dx: 60, dy: -210 }); }
  }
};

window.SCENES[1] = {
  build(K, k) {
    const s = h_site(K, k, { lawn: true, sheet: true, boards: true }), lawn = h_lawn(K), tufts = h_tufts(K, k, 1200), gr = h_grader(K), truck = h_tanker(K), men = [0, 1, 2].map(i => h_crew(K, i)), pool = h_pool(K);
    s.world.put(K.box(80, .3, 20, 'grass', { color: '#cdc198', mat: { world: true }, at: [0, -1.15, 16.04], r: 0 }), K.many(1100, K.cone(.04, .2, 'matte', { seg: 4, color: '#a3ab5e' }), i => ({ at: [(k.rand(i + .2) - .5) * 24, -.93, 6.3 + k.rand(i + .7) * 11], rot: [(k.rand(i + 5) - .5) * .5, k.rand(i + 8) * 6, 0], s: .6 + k.rand(i + 2) * .9 })), K.many(16, K.make.rock(.2, 4), i => ({ at: [(k.rand(i) - .5) * 18, -.98, 6.25 + k.rand(i + 9) * .5], rot: [0, k.rand(i + 4) * 6, 0], s: .5 + k.rand(i + 2) * .7 })));
    s.sheet.material.color.set('#d3e3ee');
    gr.rotation.y = Math.PI / 2; truck.position.set(1.6, .04, -10); truck.rotation.y = Math.PI / 2;
    // thick roll of unit radius, with dark wraps at both ends and stripes that show it turning
    const roll = K.group(K.cyl(1, 1, 8.7, 'cloth', { color: '#7fa9c8', rot: [0, 0, Math.PI / 2] }), K.cyl(.16, .16, 8.95, 'metal', { color: '#30353b', rot: [0, 0, Math.PI / 2] }));
    for (const x of [-4.355, 4.355]) for (const r of [.32, .48, .64, .8, .95]) roll.add(K.ring(r, .022, 'matte', { color: '#2f5573', at: [x, 0, 0], rot: [0, Math.PI / 2, 0] }));
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; roll.add(K.box(8.72, .04, .16, 'cloth', { color: i ? '#a9c9de' : '#e9f3f9', at: [0, Math.cos(a) * .99, Math.sin(a) * .99], rot: [a, 0, 0], r: 0 })); }
    const crease = K.many(7, K.cyl(1, 1, 8.6, 'cloth', { color: '#b3cadb', seg: 14 }), () => null);
    const st = { x: 0, y: 0 }, clods = K.spray({ n: 130, kind: 'dirt', from: j => [st.x + .25, .1, 2.1 + k.rand(j + .3) * 3.7], dir: [1.6, 1.7, 0], spread: .8, life: .6, size: .09 }), dust = K.puff({ n: 12, from: [0, .2, 3.9], size: 1.8, life: 1.2 });
    const puffs = [[0, .1, -6.2], [-4.6, .1, 1], [4.6, .1, 1]].map(f => K.puff({ n: 12, from: f, size: 2.2, life: .9, rise: .8 }));
    const pipe = K.tube([[2.6, 1.5, -8.8], [2.6, 2.4, -7.6], [2.6, 2.3, -6.2], [2.6, 1.8, -5.35]], .11, 'rubber', { color: h_BLK }), jet = h_stick(h_m(h_BLU, { rough: .1, op: .9 }), 3), spl = K.spray({ n: 90, kind: 'water', from: () => [2.6, st.y, -5.2], dir: [0, 1.7, .7], spread: .9, life: .45, size: .06 });
    s.world.put(lawn, tufts, gr, truck, men, pool, roll, crease, clods, dust, puffs, pipe, jet, spl);
    return { world: s.world, s, lawn, tufts, gr, truck, men, pool, roll, crease, clods, dust, puffs, pipe, jet, spl, st };
  },
  draw(o, t, d, k, K) {
    o.s.life(t, 8);
    const bx = t < 1.7 ? k.lerp(-2.6, 4.9, t / 1.7) : 4.9 + (t - 1.7) * 9; o.st.x = bx;
    const bare = (x, z) => z < 2 || x < bx, H = (x, z) => (bare(x, z) ? h_Y.soil : h_height(x, z) * .6 + (x < bx + .55 ? .2 * (1 - (x - bx) / .55) : 0));
    o.lawn.update(H, (x, z, y) => h_lawnCol(x, z, y, 0, bare(x, z) || x < bx + .5)); o.tufts.update(H, (x, z) => !bare(x, z) && x > bx + .5);
    o.gr.visible = t < 2.3; o.gr.position.set(bx - .9, -.06, 3.9); o.gr.roll(bx); o.clods.tick(t + .6, 2.25); o.dust.position.x = Math.min(bx, 8) - .5; o.dust.tick(t + 1.2, 3); o.truck.roll(0);
    // roll crosses at a steady pace and gets thinner as the sheet comes off it
    const p = k.prog(t, 2.32, 4.28, k.linear), rz = k.lerp(-5, 5.6, p), r = k.lerp(.75, .34, p), un = t >= 2.3 && t < 4.3;
    o.roll.visible = un; o.roll.position.set(0, h_Y.sheet + r, rz); o.roll.scale.set(1, r, r); o.roll.rotation.x = rz / .55;
    h_set(o.s.sheet, -4.37, 4.37, h_Y.soil, h_Y.sheet, -5.87, t < 2.3 ? -5.87 : un ? rz : h_ZF + .016);
    o.crease.refresh(i => { const z = -4.7 + i * 1.45 + k.rand(i) * .4, a = rz - r * .5 - z; if (!un || a < 0) return null; const h = .085 * Math.min(1, a * 3) * Math.exp(-a * .28); return { at: [0, h_Y.sheet, z], rot: [0, (k.rand(i + 5) - .5) * .05, Math.PI / 2], s: [h, 1, .1 + .05 * k.rand(i + 9)] }; });
    o.men.forEach((m, i) => {
      if (t < 2.3) { m.position.set([-5.6, -6.2, 5.6][i], 0, [-2.5, .5, -5][i]); m.rotation.y = [1.2, 1.4, -.8][i]; m.pose({ armR: .2 + .2 * Math.sin(t * 4 + i) }); }
      else if (un) { const z = rz - r - .42; m.position.set([-2.8, 0, 2.8][i], z < -6 ? 0 : h_Y.sheet, z); m.rotation.y = 0; m.pose({ walk: rz * .7 + i * .3, armL: .8, armR: .8, bend: k.lerp(.2, .6, p) }); }
      else { m.position.set([-6, -6.3, 5.8][i], 0, [-3, 2.5, -3.5][i]); m.rotation.y = [1.5, 1.6, -1.5][i]; m.pose({ armL: .9 + .15 * Math.sin(t * 5 + i), armR: .9 + .15 * Math.cos(t * 5 + i) }); }
    });
    o.s.boards.forEach((b, i) => { const a = 4.4 + i * .25, q = t - a - .32; b.visible = t > a; b.position.y = 6 * (1 - k.prog(t, a, a + .32, k.in)) + (q > 0 ? .09 * Math.abs(Math.sin(q * 16)) * Math.exp(-q * 9) : 0); o.puffs[i].tick(q, .9); });
    o.s.lap(k.prog(t, 5.15, 5.55));
    const lv = k.lerp(h_Y.sheet, h_Y.deep, k.prog(t, 5.45, 6.9)); o.st.y = lv; o.pool.level(lv, t);
    o.pipe.visible = t >= 4.95; o.jet.visible = t > 5.35 && t < 7; if (o.jet.visible) h_link(o.jet, [2.6, 1.8, -5.33], [2.6, lv, -5.18], .1); o.spl.tick(t - 5.4, 1.6);
    if (t < 2.3) K.shot([1.9, 12.6, 18.2], [1.8, 12.3, 17.8], [-.5, 0, 1.3], null, t / 2.3, { t, shake: .015 });
    else if (t < 4.3) { K.shot([-2.2, 8.6, 19.8], [-1.8, 8.4, 19.2], [0, .2, .4], null, (t - 2.3) / 2, { t }); h_lab(K, k, 'WATERPROOF SHEET', [.4, h_Y.sheet + r * 2, rz], t, 3.2, 4.28, { dx: 0, dy: -260 }); }
    else { K.shot([1.9, 12.6, 18.2], [1.8, 12.3, 17.8], [-.5, 0, 1.3], null, (t - 4.3) / (d - 4.3), { t }); h_lab(K, k, 'STAYS LEVEL', [.2, .5, 6.02], t, 6.6, d + 1, { dx: 0, dy: -330 }); }
  }
};

window.SCENES[2] = {
  build(K, k) {
    const s = h_site(K, k, { light: 'night', sheet: true, boards: true }), pool = h_pool(K), sh = K.group(), tool = K.group(), I = [2.8, 4.6];
    s.world.put(K.box(80, .3, 20, 'grass', { color: '#8f967e', mat: { world: true }, at: [0, -1.15, 16.04], r: 0 }), K.many(1100, K.cone(.04, .2, 'matte', { seg: 4, color: '#7d8656' }), i => ({ at: [(k.rand(i + .2) - .5) * 24, -.93, 6.3 + k.rand(i + .7) * 11], rot: [(k.rand(i + 5) - .5) * .5, k.rand(i + 8) * 6, 0], s: .6 + k.rand(i + 2) * .9 })), K.many(16, K.make.rock(.2, 4), i => ({ at: [(k.rand(i) - .5) * 18, -.98, 6.25 + k.rand(i + 9) * .5], rot: [0, k.rand(i + 4) * 6, 0], s: .5 + k.rand(i + 2) * .7 })));
    const lid = h_m('#cdeeff', { rough: .12, op: .42 });
    // jagged shards: rays and broken rings centred on the landing point
    const shatter = m => {
      const cor = (x, z) => (Math.atan2(z - I[1], x - I[0]) + 6.283185) % 6.283185, A = [cor(h_HX, h_ZF), 1.4, 2.2, 2.6, 2.8, cor(-h_HX, h_ZF), 3.35, 3.75, cor(-h_HX, h_ZB), 4.42, 4.65, cor(h_HX, h_ZB), 5.5, 6.2], Q = [0, .7, 1.7, 3.3, 5.6, 99], n = A.length;
      const P = A.map((a, i) => Q.map((q, j) => { if (!j) return { x: I[0], z: I[1] }; const c = Math.cos(a), e = Math.sin(a), B = Math.min(((c > 0 ? h_HX : -h_HX) - I[0]) / c, ((e > 0 ? h_ZF : h_ZB) - I[1]) / e), r = q * (.8 + .4 * k.rand(i * 7 + j)); if (r > .85 * B) return { x: I[0] + c * B, z: I[1] + e * B, b: 1 }; const a2 = a + (k.rand(i * 3 + j * 11) - .5) * .14; return { x: I[0] + Math.cos(a2) * r, z: I[1] + Math.sin(a2) * r }; }));
      const same = (p, q) => Math.hypot(p.x - q.x, p.z - q.z) < 1e-4, mids = (p, q, sd) => (same(p, q) || (p.b && q.b) ? [] : [1 / 3, 2 / 3].map((u, w) => { const f = (k.rand(sd + w * 17) - .5) * .2; return { x: k.lerp(p.x, q.x, u) - (q.z - p.z) * f, z: k.lerp(p.z, q.z, u) + (q.x - p.x) * f }; }));
      const ring = (i, j) => mids(P[i][j], P[(i + 1) % n][j], i * 13 + j * 5 + 300), ray = (i, j) => mids(P[i][j], P[i][j + 1], i * 17 + j * 3 + 600), shards = [], segs = [];
      const line = L => { for (let w = 0; w < L.length - 1; w++) { let p = L[w], q = L[w + 1]; const D = v => Math.hypot(v.x - I[0], v.z - I[1]); if (D(p) > D(q)) [p, q] = [q, p]; segs.push({ p, q, r: D(p), len: Math.hypot(q.x - p.x, q.z - p.z) }); } };
      for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) {
        const i1 = (i + 1) % n, a = P[i][j], b = P[i1][j], c = P[i1][j + 1], e = P[i][j + 1], poly = [a, ...ring(i, j), b, ...ray(i1, j), c, ...ring(i, j + 1).reverse(), e, ...ray(i, j).reverse()].filter((v, w, L) => !same(v, L[(w + 1) % L.length]));
        if (!same(a, e)) line([a, ...ray(i, j), e]); if (j && !same(a, b) && !(a.b && b.b)) line([a, ...ring(i, j), b]);
        if (poly.length < 3) continue; let ar = 0; poly.forEach((v, w) => { const u = poly[(w + 1) % poly.length]; ar += v.x * u.z - u.x * v.z; }); if (Math.abs(ar) < .03) continue;
        const cx = poly.reduce((u, v) => u + v.x, 0) / poly.length, cz = poly.reduce((u, v) => u + v.z, 0) / poly.length, geo = new THREE.ExtrudeGeometry(new THREE.Shape(poly.map(v => new THREE.Vector2(v.x - cx, -(v.z - cz)))), { depth: .07, bevelEnabled: false }); geo.rotateX(-Math.PI / 2);
        const q = new THREE.Mesh(geo, m); q.receiveShadow = true; q.renderOrder = 4; q.userData = { cx, cz, i: i * 5 + j, r: Math.hypot(cx - I[0], cz - I[1]) }; shards.push(q);
      }
      return { shards, segs, front: P.slice(0, 6).map(v => v[5].x) };
    };
    const br = shatter(lid), edgeM = h_m('#eefaff', { rough: .3, em: '#bfe6ff', ei: .45 }), lids = [h_unit(lid, 4), h_unit(lid, 4)], bars = [h_unit(edgeM), h_unit(edgeM)], edges = [0, 1, 2, 3, 4].map(() => h_unit(edgeM));
    const needles = K.many(44, K.cone(.2, 1, lid, { seg: 4 }), () => null); needles.renderOrder = 4; needles.castShadow = false;
    const cracks = K.many(br.segs.length, K.box(1, .01, .045, h_m('#0a3f78', { rough: .6 }), { r: 0 }), () => null), rib = K.many(br.segs.length, K.box(1, .01, 1, h_m('#2f98e6', { rough: .08, op: .9, em: '#1a6fc0', ei: .3 }), { r: 0 }), () => null); cracks.castShadow = rib.castShadow = false; rib.renderOrder = 5;
    const flow = K.many(22, new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), h_m('#8fd6ff', { op: .55, em: '#3f9ce0', ei: .5 })), () => null), gleam = K.many(18, new THREE.Mesh(new THREE.CylinderGeometry(1, 1, .004, 24), h_m('#6fc2ff', { op: .4, em: '#2f8fe0', ei: .4 })), () => null);
    flow.renderOrder = 6; gleam.renderOrder = 3; flow.castShadow = gleam.castShadow = false;
    // big shovel, origin at the tip of the blade, handle running up +y
    const orange = h_m('#ff7a1a', { rough: .35, em: '#ff6a10', ei: .35 }), yellow = h_m(h_YEL, { rough: .4, em: h_YEL, ei: .4 }), steel = h_m('#f2f8fb', { rough: .2, em: '#dcecf6', ei: .4 });
    tool.add(K.slab([[0, 0], [.2, .14], [.3, .3], [.3, .72], [-.3, .72], [-.3, .3], [-.2, .14]], .03, orange, { bevel: .008 }), K.slab([[0, .001], [.2, .141], [.25, .24], [0, .1], [-.25, .24], [-.2, .141]], .042, steel, { bevel: .006 }), K.box(.62, .05, .07, steel, { at: [0, .72, 0], r: .01 }), K.box(.05, .5, .05, orange, { at: [0, .48, 0], r: .01 }), K.cyl(.06, .05, .26, steel, { at: [0, .84, 0], seg: 16 }), K.cyl(.045, .045, 1.35, yellow, { at: [0, 1.5, 0], seg: 16 }), K.ring(.1, .032, yellow, { at: [0, 2.26, 0] }));
    sh.add(tool);
    const wm = h_m('#3aa0e6', { rough: .08, op: .85 }), wells = [[2.7, 4.6, 1.2, .7], [1.5, 3.9, .8, .4], [3.1, 3.1, .5, .75]].map(([x, z, a, b]) => { const q = K.cyl(1, 1, .014, wm, { at: [x, .73, z] }); q.castShadow = false; q.renderOrder = 6; q.userData = { a, b }; return q; });
    const spl = K.spray({ n: 130, kind: 'water', from: j => [I[0] + (k.rand(j + .2) - .5) * 2, .74, I[1] + (k.rand(j + .6) - .5) * .6], dir: [0, 2.6, 0], spread: 1, life: .6, size: .05 }), mist = K.puff({ n: 10, from: [0, .8, -1], size: 4, life: 5, rise: .5, color: '#a9c4ea', opacity: .12 });
    s.world.put(pool, br.shards, lids, bars, edges, needles, cracks, rib, flow, gleam, sh, wells, spl, mist); return { world: s.world, s, pool, br, lids, bars, edges, needles, cracks, rib, flow, gleam, sh, tool, wells, spl, mist };
  },
  draw(o, t, d, k, K) {
    o.s.life(t, 14); o.pool.level(h_Y.deep, t * .7); o.mist.tick(t + 5);
    const hit = 7.2, whole = t < hit, y0 = h_Y.deep - .018, y1 = y0 + .07, g = k.prog(t, 1.6, 3.5), w = h_HX * g, ct = r => hit + r * .05;
    // the lid closes in from both sides, needles first
    [-1, 1].forEach((sd, i) => { const a = sd < 0 ? -h_HX : h_HX - w, b = sd < 0 ? -h_HX + w : h_HX; h_set(o.lids[i], a, b, y0, y1, h_ZB, h_ZF); h_set(o.bars[i], a, b, y0 + .003, y1 - .003, h_ZF - .01, h_ZF + .016); if (!whole) o.lids[i].visible = o.bars[i].visible = false; });
    o.needles.refresh(i => { if (g < .02 || g > .97) return null; const sd = i % 2 ? 1 : -1, L = (.3 + .8 * k.rand(i)) * Math.min(1, (1 - g) * 5), x = sd < 0 ? -h_HX + w + L / 2 : h_HX - w - L / 2; return { at: [x, y1 - .02, -5.6 + (i >> 1) * .54], rot: [0, 0, sd < 0 ? -Math.PI / 2 : Math.PI / 2], s: [.1, L, 1.3] }; });
    o.br.shards.forEach(q => { const u = q.userData, c = k.prog(t, ct(u.r) + .12, ct(u.r) + 1, k.out), n = 1 / (1 + u.r * .2), sc = 1 - .05 * c; q.visible = !whole; q.scale.set(sc, 1, sc); q.position.set(u.cx, y0 + c * .014 * Math.sin(t * 2.2 + u.i) - c * .025 * n, u.cz); q.rotation.set((k.rand(u.i) - .5) * .08 * c * n + .008 * c * Math.sin(t * 2 + u.i), 0, (k.rand(u.i + 9) - .5) * .08 * c * n); });
    o.edges.forEach((q, i) => { const b = o.br.front[i], a = o.br.front[i + 1], c = k.prog(t, hit + .3 + i * .06, hit + 1.1 + i * .06, k.out) * .05; h_set(q, a + c, b - c, y0 + .003, y1 - .003, h_ZF - .01, h_ZF + .016); if (whole) q.visible = false; });
    // cracks race out from the shovel, then water wells up along them
    const seg = (n, wd, p, y) => { const S = o.br.segs[n], dx = S.q.x - S.p.x, dz = S.q.z - S.p.z; return { at: [S.p.x + dx * p / 2, y, S.p.z + dz * p / 2], rot: [0, -Math.atan2(dz, dx), 0], s: [(S.len + .02) * p, 1, wd] }; };
    o.cracks.refresh(n => { const T = ct(o.br.segs[n].r), p = k.prog(t, T, T + .1, k.linear); return p <= 0 ? null : seg(n, 1, p, .724); });
    o.rib.refresh(n => { const r = o.br.segs[n].r, T = ct(r) + .2, p = k.prog(t, T, T + 1.4, k.out); return p <= .01 ? null : seg(n, p * (.07 + .2 / (1 + r * .6)), 1, .717); });
    o.flow.refresh(i => { const u = (k.rand(i) + t * (.02 + .03 * k.rand(i + 5))) % 1; return { at: [-4.1 + 8.2 * u, .02 + k.rand(i + 9) * .52 + .025 * Math.sin(t * 1.5 + i), 6.01], s: [(.3 + .6 * k.rand(i + 3)) * Math.sin(u * 3.14), .02, .008] }; });
    o.gleam.refresh(i => { const u = (k.rand(i + 30) + t * (.03 + .03 * k.rand(i + 35))) % 1, f = Math.sin(u * 3.14); return { at: [-3.6 + 7.2 * u, .638, -5 + 10.2 * k.rand(i + 44) + .15 * Math.sin(t + i)], s: [(.25 + .4 * k.rand(i + 8)) * f, 1, .1 * f + .001] }; });
    // the tip skids inwards while the handle slides down the rail, then the handle slaps flat
    const a = k.prog(t, 6.5, 7, k.in), drop = k.prog(t, 7, hit, k.in), sx = k.lerp(3.9, 1.92, a), lean = Math.atan2(.68, 4.3 - sx), sink = .02 * k.prog(t, 7.9, 9.4);
    o.sh.visible = t >= 6.3; o.sh.position.set(sx, k.lerp(.724, .768, drop) - sink, 4.6); o.sh.rotation.set(0, 0, lean * (1 - drop) - Math.PI / 2); o.tool.rotation.y = k.lerp(.5, Math.PI / 2, k.clamp(a * 1.3));
    o.wells.forEach((q, i) => { const p = k.prog(t, 7.5 + i * .25, 9.2 + i * .2, k.out), u = q.userData; q.visible = p > .01; q.scale.set(Math.max(.001, u.a * p), 1, Math.max(.001, u.b * p)); }); o.spl.tick(t - hit, 1.7);
    if (t < 1.65) K.shot([1.9, 12.6, 18.2], [1.8, 12.2, 17.7], [-.5, 0, 1.3], null, t / 1.65, { t });
    else if (t < 6.3) {
      K.shot([1.7, 2.7, 12.8], [.5, 1.8, 10.4], [.1, .45, 5.5], [0, .25, 5.5], (t - 1.65) / 4.65, { t });
      h_lab(K, k, 'THIN ICE', [.7, .69, 6.02], t, 3.1, 4.55, { dx: 80, dy: -270 });
      if (t > 4.6) K.arrow([-.7, 1.9, 5.6], [-.7, .84, 5.6], k.prog(t, 4.6, 5.3), '#9fe2ff', 20);
      h_lab(K, k, 'COLD', [-.7, 1.95, 5.6], t, 4.65, 6.25, { dx: 0, dy: -80 }); h_lab(K, k, 'LIQUID WATER', [.3, .2, 6.02], t, 5.3, 6.25, { dx: 0, dy: 170 });
    } else { K.shot([1.7, 4.1, 11.8], [1.8, 12.4, 17.9], [3.1, 1.05, 4.6], [-.5, 0, 1.3], .04 * k.clamp((t - 6.3) / 1.65) + .96 * k.prog(t, 7.95, d - .3), { t, shake: t > 7.2 && t < 7.6 ? .03 : 0 }); h_lab(K, k, 'STILL A POND', [0, .7, 3], t, 8.8, d + 1, { dx: 0, dy: -300 }); }
  }
};

window.SCENES[3] = {
  build(K, k) {
    const s = h_site(K, k, { sheet: true, boards: true, sand: true, pipes: true, chiller: true }), pool = h_pool(K), men = [0, 1].map(i => h_crew(K, i)), I = [2.8, 4.6];
    s.world.put(K.box(80, .3, 20, 'grass', { color: '#cdc198', mat: { world: true }, at: [0, -1.15, 16.04], r: 0 }), K.many(1100, K.cone(.04, .2, 'matte', { seg: 4, color: '#a3ab5e' }), i => ({ at: [(k.rand(i + .2) - .5) * 24, -.93, 6.3 + k.rand(i + .7) * 11], rot: [(k.rand(i + 5) - .5) * .5, k.rand(i + 8) * 6, 0], s: .6 + k.rand(i + 2) * .9 })), K.many(16, K.make.rock(.2, 4), i => ({ at: [(k.rand(i) - .5) * 18, -.98, 6.25 + k.rand(i + 9) * .5], rot: [0, k.rand(i + 4) * 6, 0], s: .5 + k.rand(i + 2) * .7 })));
    const lid = h_m('#cdeeff', { rough: .12, op: .55 });
    // the same shards the shovel made
    const shatter = m => {
      const cor = (x, z) => (Math.atan2(z - I[1], x - I[0]) + 6.283185) % 6.283185, A = [cor(h_HX, h_ZF), 1.4, 2.2, 2.6, 2.8, cor(-h_HX, h_ZF), 3.35, 3.75, cor(-h_HX, h_ZB), 4.42, 4.65, cor(h_HX, h_ZB), 5.5, 6.2], Q = [0, .7, 1.7, 3.3, 5.6, 99], n = A.length;
      const P = A.map((a, i) => Q.map((q, j) => { if (!j) return { x: I[0], z: I[1] }; const c = Math.cos(a), e = Math.sin(a), B = Math.min(((c > 0 ? h_HX : -h_HX) - I[0]) / c, ((e > 0 ? h_ZF : h_ZB) - I[1]) / e), r = q * (.8 + .4 * k.rand(i * 7 + j)); if (r > .85 * B) return { x: I[0] + c * B, z: I[1] + e * B, b: 1 }; const a2 = a + (k.rand(i * 3 + j * 11) - .5) * .14; return { x: I[0] + Math.cos(a2) * r, z: I[1] + Math.sin(a2) * r }; }));
      const same = (p, q) => Math.hypot(p.x - q.x, p.z - q.z) < 1e-4, mids = (p, q, sd) => (same(p, q) || (p.b && q.b) ? [] : [1 / 3, 2 / 3].map((u, w) => { const f = (k.rand(sd + w * 17) - .5) * .2; return { x: k.lerp(p.x, q.x, u) - (q.z - p.z) * f, z: k.lerp(p.z, q.z, u) + (q.x - p.x) * f }; }));
      const ring = (i, j) => mids(P[i][j], P[(i + 1) % n][j], i * 13 + j * 5 + 300), ray = (i, j) => mids(P[i][j], P[i][j + 1], i * 17 + j * 3 + 600), out = [];
      for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) {
        const i1 = (i + 1) % n, poly = [P[i][j], ...ring(i, j), P[i1][j], ...ray(i1, j), P[i1][j + 1], ...ring(i, j + 1).reverse(), P[i][j + 1], ...ray(i, j).reverse()].filter((v, w, L) => !same(v, L[(w + 1) % L.length]));
        if (poly.length < 3) continue; let ar = 0; poly.forEach((v, w) => { const u = poly[(w + 1) % poly.length]; ar += v.x * u.z - u.x * v.z; }); if (Math.abs(ar) < .03) continue;
        const cx = poly.reduce((u, v) => u + v.x, 0) / poly.length, cz = poly.reduce((u, v) => u + v.z, 0) / poly.length, geo = new THREE.ExtrudeGeometry(new THREE.Shape(poly.map(v => new THREE.Vector2(v.x - cx, -(v.z - cz)))), { depth: .07, bevelEnabled: false }); geo.rotateX(-Math.PI / 2);
        const q = new THREE.Mesh(geo, m); q.receiveShadow = true; q.renderOrder = 4; q.userData = { cx, cz, i: i * 5 + j }; out.push(q);
      }
      return out;
    };
    const shards = shatter(lid); s.sand.material.color.set('#9aa6ad'); s.frost.visible = false;
    // continuous rime over the upper side of each pipe, laid in touching lengths
    const fg = new THREE.CylinderGeometry(1, 1, 1, 14, 6, true, Math.PI - 1.45, 2.9), fp = fg.attributes.position;
    for (let i = 0; i < fp.count; i++) { const x = fp.getX(i), y = fp.getY(i), z = fp.getZ(i), n = .121 + .007 * Math.sin(x * 9 + y * 12) + .005 * Math.sin(z * 14 + y * 25); fp.setX(i, x * n); fp.setZ(i, z * n); } fg.computeVertexNormals();
    const rime = K.many(440, new THREE.Mesh(fg, h_m('#eef8fe', { rough: 1, double: true, em: '#dff2ff', ei: .12 })), () => null), haze = K.many(440, new THREE.Mesh(fg, h_m('#e2f3fd', { rough: 1, double: true, op: .42 })), () => null); rime.castShadow = haze.castShadow = false; haze.renderOrder = 2;
    const core = K.many(66, new THREE.Mesh(new THREE.CylinderGeometry(.14, .14, 1, 18), h_m('#35b6ff', { op: .9, em: '#1f9dff', ei: 1.1 })), () => null), glow = K.many(66, new THREE.Mesh(new THREE.CylinderGeometry(.165, .165, 1, 18), h_m('#6fcfff', { op: .32, em: '#3fb4ff', ei: .9 })), () => null);
    core.renderOrder = 4; glow.renderOrder = 5; core.castShadow = glow.castShadow = false;
    const rig = K.group(h_rod(K, [-.7, 1.75, -1.1], [0, 3.6, 0], .03), h_rod(K, [.7, 1.75, -1.1], [0, 3.6, 0], .03), h_rod(K, [-.7, 1.75, 1.1], [0, 3.6, 0], .03), h_rod(K, [.7, 1.75, 1.1], [0, 3.6, 0], .03), K.ring(.16, .05, 'metal', { color: h_YEL, at: [0, 3.68, 0] }), K.cyl(.04, .04, 24, 'metal', { color: '#333', at: [0, 15.8, 0], seg: 10 }));
    const dust = K.puff({ n: 14, from: [-6.3, .1, -3.6], size: 2.3, life: 1 }), pdust = K.puff({ n: 12, from: [0, .1, -5], size: 1.8, life: .8, color: '#d8dde0', opacity: .5 });
    men[0].position.set(5.5, 0, 2.2); men[1].position.set(5.5, 0, -3); men.forEach(m => { m.rotation.y = -Math.PI / 2; });
    s.world.put(pool, shards, men, rime, haze, core, glow, rig, dust, pdust); return { world: s.world, s, pool, shards, men, rime, haze, core, glow, rig, dust, pdust };
  },
  draw(o, t, d, k, K) {
    o.s.life(t, 2); const lv = k.lerp(h_Y.deep, h_Y.sheet, k.prog(t, 1.8, 2.75)); o.pool.level(lv, t * 1.4);
    const melt = (1 - .4 * k.prog(t, -.5, 1.9, k.linear)) * (1 - k.prog(t, 1.9, 2.65));
    o.shards.forEach(q => { const u = q.userData, sc = .95 * melt; q.visible = sc > .02; q.scale.set(Math.max(.001, sc), 1, Math.max(.001, sc)); q.position.set(u.cx + .05 * Math.sin(t * 1.3 + u.i), lv - .018 + .015 * Math.sin(t * 2.4 + u.i), u.cz); q.rotation.set(.025 * Math.sin(t * 2 + u.i), 0, .025 * Math.cos(t * 1.8 + u.i * 2)); });
    const cy = 9 * (1 - k.prog(t, 2.35, 3.05, k.out)), up = 14 * k.prog(t, 3.5, 4.8, k.in); o.s.chill.position.y = cy; o.s.chill.visible = t > 2.3; o.rig.visible = t > 2.3 && t < 4.9; o.rig.position.set(-6.3, cy + up, -4.6); o.s.chill.spin(Math.max(0, t - 5.4)); o.dust.tick(t - 3, 1);
    h_set(o.s.sand, -h_HX, k.lerp(-h_HX, h_HX, k.prog(t, 2.8, 3.5)), h_Y.sheet, h_Y.sand, h_ZB, h_ZF + .002);
    // header lands first, then every pipe runs out from it along the floor
    o.s.head.visible = t > 3.5; o.s.head.position.y = 5 * (1 - k.prog(t, 3.5, 4.1, k.in)); o.pdust.tick(t - 4.1, .9);
    const run = i => k.prog(t, 4.2 + i * .047, 4.95 + i * .047, k.out);
    o.s.pipes.refresh(i => { const p = run(i); return p < .01 ? null : { at: [h_px(i), h_Y.pipe, -5.4 + 5.71 * p], rot: [Math.PI / 2, 0, 0], s: [1, p, 1] }; });
    o.s.cores.refresh(i => { const p = run(i); return p < .01 ? null : { at: [h_px(i), h_Y.pipe, -5.395 + 11.42 * p], rot: [Math.PI / 2, 0, 0] }; });
    // cold waves: always from the chiller side towards the open front
    const wave = (len, soft) => n => { const i = n % 22, u = (t - 6 - i * .045) * .36 - Math.floor(n / 22) * .45; if (u <= 0 || u >= 1) return null; const e = Math.min(1, Math.min(u, 1 - u) * soft), L = len * e; return { at: [h_px(i), h_Y.pipe, k.lerp(-5.3 + L / 2, 6 - L / 2, u)], rot: [Math.PI / 2, 0, 0], s: [1, Math.max(.01, L), 1] }; };
    o.core.refresh(wave(1.1, 9)); o.glow.refresh(wave(2.3, 7));
    // frost creeps from the header end, with a thin haze just ahead of it
    const fr = k.prog(t, 6.5, 9.5, k.linear), coat = f => n => { const i = n % 22, j = Math.floor(n / 22), a = k.clamp(f * 21.5 - k.rand(i) * 1.5 - j); return a <= 0 ? null : { at: [h_px(i), h_Y.pipe, -5.4 + (j + a / 2) * .565], rot: [Math.PI / 2, 0, 0], s: [1, a * .565, 1] }; };
    o.rime.refresh(coat(fr)); o.haze.refresh(coat(fr > 0 ? fr + .07 : 0));
    const busy = t > 3.6 && t < 6; o.men.forEach((m, i) => m.pose({ armL: busy ? 1.3 + .2 * Math.sin(t * 7 + i) : .15, armR: busy ? 1.3 + .2 * Math.cos(t * 7 + i) : .15 + .1 * Math.sin(t * 3) }));
    if (t < 4.2) { K.shot([1.8, 12.3, 17.8], [1.9, 12.6, 18.2], [-.5, 0, 1.3], null, t / 4.2, { t }); h_lab(K, k, 'CHILLER', [-6, 1.8, -4.2], t, 3.05, 4.18, { dx: 130, dy: -150 }); }
    else if (t < 6) K.shot([1.9, 12.6, 18.2], [1.7, 12.1, 17.6], [-.5, 0, 1.3], null, (t - 4.2) / 1.8, { t });
    else { K.shot([-1.8, 4.8, 12.4], [-1, 4, 11.8], [.1, 0, 2.6], [.1, -.1, 2.2], (t - 6) / (d - 6), { t }); h_lab(K, k, 'COLD LIQUID', [h_px(11), .18, 5], t, 6.5, 8.2, { dx: 60, dy: -290 }); h_lab(K, k, 'FROST', [h_px(12), .18, 1.4], t, 8.35, d + 1, { dx: 90, dy: -280 }); }
  }
};

window.SCENES[4] = {
  build(K, k) {
    const s = h_site(K, k, { sheet: true, boards: true, sand: true, pipes: true, chiller: true }), gan = h_gantry(K, k), st = { z: 0 };
    s.world.put(K.box(80, .3, 20, 'grass', { color: '#cdc198', mat: { world: true }, at: [0, -1.15, 16.04], r: 0 }), K.many(1100, K.cone(.04, .2, 'matte', { seg: 4, color: '#a3ab5e' }), i => ({ at: [(k.rand(i + .2) - .5) * 24, -.93, 6.3 + k.rand(i + .7) * 11], rot: [(k.rand(i + 5) - .5) * .5, k.rand(i + 8) * 6, 0], s: .6 + k.rand(i + 2) * .9 })), K.many(16, K.make.rock(.2, 4), i => ({ at: [(k.rand(i) - .5) * 18, -.98, 6.25 + k.rand(i + 9) * .5], rot: [0, k.rand(i + 4) * 6, 0], s: .5 + k.rand(i + 2) * .7 })));
    s.frost.visible = false;
    // the same rime as before; it fades as the coats cover it
    const fg = new THREE.CylinderGeometry(1, 1, 1, 14, 6, true, Math.PI - 1.45, 2.9), fp = fg.attributes.position;
    for (let i = 0; i < fp.count; i++) { const x = fp.getX(i), y = fp.getY(i), z = fp.getZ(i), n = .121 + .007 * Math.sin(x * 9 + y * 12) + .005 * Math.sin(z * 14 + y * 25); fp.setX(i, x * n); fp.setZ(i, z * n); } fg.computeVertexNormals();
    const rimeM = h_m('#eef8fe', { rough: 1, double: true, op: 1, em: '#dff2ff', ei: .12 }), rime = K.many(440, new THREE.Mesh(fg, rimeM), n => ({ at: [h_px(n % 22), h_Y.pipe, -5.4 + (Math.floor(n / 22) + .5) * .565], rot: [Math.PI / 2, 0, 0], s: [1, .565, 1] })); rime.castShadow = false; rime.renderOrder = 1;
    const shine = m => { m.envMap = s.world.environment; m.envMapIntensity = 1.8; return m; };
    const pane = (w, l, color, f, ro, n = 12) => { const g = new THREE.PlaneGeometry(w, l, n, n), uv = g.attributes.uv, c = new Float32Array(uv.count * 4); for (let i = 0; i < uv.count; i++) c.set([1, 1, 1, f(uv.getX(i), uv.getY(i))], i * 4); g.setAttribute('color', new THREE.BufferAttribute(c, 4)); g.rotateX(-Math.PI / 2); const q = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, vertexColors: true, transparent: true, depthWrite: false, toneMapped: false })); q.renderOrder = ro; return q; };
    // five coats: tinted body, edge face, white top line, and a tide line on the boards
    const wl = h_m('#1f78b8', { rough: .5 }), coats = [0, 1, 2, 3, 4].map(i => ({ body: h_unit(shine(h_m('#a9dcf2', { rough: .05, op: .14 })), 3 + i), face: h_unit(h_m('#63b9e6', { rough: .12, op: .7 }), 9 + i), line: h_unit(h_m('#ffffff', { rough: .5, em: '#ffffff', ei: .4 })), w: [h_unit(wl), h_unit(wl), h_unit(wl)] }));
    // sheen lying on the newest frozen surface
    const skin = pane(8.7, 11.85, '#eefaff', (u, v) => .1 + .2 * v * v + .42 * Math.pow(Math.max(0, Math.sin((u * .9 + v * .55) * 11)), 8), 15, 44);
    const curtain = h_unit(h_m('#5fb4ee', { rough: .1, op: .5 }), 18), drops = K.spray({ n: 200, kind: 'water', from: j => [(k.rand(j + .3) - .5) * 8.3, .95, st.z], dir: [0, -.6, 0], spread: .5, life: .34, size: .045 });
    const block = K.group(K.box(1.1, 1.1, 1.1, 'concrete', { color: '#8b9198', at: [0, .55, 0], r: .02 }), K.box(1.13, .12, 1.13, 'paint', { color: h_YEL, at: [0, .2, 0], r: .01 }), K.box(1.13, .12, 1.13, 'paint', { color: h_YEL, at: [0, .9, 0], r: .01 }), K.ring(.07, .025, 'steel', { color: '#4b4f55', at: [-.38, 1.12, 0] }), K.ring(.07, .025, 'steel', { color: '#4b4f55', at: [.38, 1.12, 0] }));
    const hook = K.group(h_rod(K, [0, .3, 0], [0, 18, 0], .03, 'metal', '#2b2e33'), K.box(.2, .26, .14, 'paint', { color: h_YEL, at: [0, .24, 0] }), K.ring(.09, .03, 'metal', { color: '#2b2e33', at: [0, .05, 0], arc: 4.8, rot: [0, 0, 1.9] }));
    const sling = K.many(24, K.cyl(.026, .026, 1, 'rubber', { color: '#1f2226', seg: 8 }), () => null);
    // contact shadow and mirror image on the ice in front of the block
    const shade = [0, 1, 2].map(i => h_unit(h_m('#06202f', { rough: 1, op: .3 }), 16 + i * .1)), fade = (u, v) => .62 * Math.pow(v, 1.3) * Math.min(1, Math.min(u, 1 - u) * 14), mir = [pane(1.1, .95, '#6f777e', fade, 16.5), pane(1.12, .12, '#e0a21b', u => .6 * Math.min(1, Math.min(u, 1 - u) * 14), 16.6)];
    mir[0].position.set(1.1, .3715, 4.25 + .475); mir[1].position.set(1.1, .3725, 4.25 + .2);
    const man = h_crew(K, 0); man.position.set(5.6, 0, 1); man.rotation.y = -Math.PI / 2;
    s.world.put(rime, gan, coats.flatMap(c => [c.body, c.face, c.line, ...c.w]), skin, curtain, drops, block, hook, sling, shade, mir, man);
    return { world: s.world, s, rime, rimeM, gan, coats, skin, curtain, drops, block, hook, sling, shade, mir, man, st };
  },
  draw(o, t, d, k, K) {
    o.s.life(t, 30); o.s.chill.spin(t);
    const P = [[1.8, 3], [4.15, 4.9], [5.4, 5.88], [5.93, 6.38], [6.43, 6.83]], TH = .082, B = -5.3, F = 5.55;
    let z = k.lerp(-1.5, F, k.prog(t, -.5, 1.5)); P.forEach(([a, b], i) => { if (t >= a) z = i % 2 ? k.lerp(B, F, k.prog(t, a, b)) : k.lerp(F, B, k.prog(t, a, b)); });
    o.gan.position.set(0, 0, z); o.st.z = z; let top = h_Y.sand, on = false, lvl = h_Y.sand, sk = 0, count = 0; const blue = h_col(h_BLU), ice = h_col('#a9dcf2');
    o.coats.forEach((c, i) => {
      const [a, b] = P[i], y0 = h_Y.sand + i * TH, y1 = y0 + TH, go = t >= a, done = t >= b, odd = i % 2, wet = 1 - k.prog(t, b + .05, b + .4), iceF = h_col(odd ? '#b9e6fa' : '#3f9fd8');
      const z1 = !go ? 0 : done || odd ? h_ZB : z, z2 = !go ? 0 : done || !odd ? h_ZF : z, fr = go && (done || !odd), bk = go && (done || odd);
      h_set(c.body, -h_HX, h_HX, y0 + .001, y1, z1, z2); h_set(c.face, -h_HX, h_HX, y0, fr ? y1 : y0, h_ZF, h_ZF + .012); h_set(c.line, -h_HX, h_HX, y1 - .015, fr ? y1 : y1 - .015, h_ZF, h_ZF + .018);
      h_set(c.w[0], -h_HX, -h_HX + .014, y1 - .012, y1 + .006, z1, z2); h_set(c.w[1], h_HX - .014, h_HX, y1 - .012, y1 + .006, z1, z2); h_set(c.w[2], -h_HX, h_HX, y1 - .012, bk ? y1 + .006 : y1 - .012, h_ZB, h_ZB + .014);
      c.body.material.color.copy(ice).lerp(blue, wet); c.body.material.opacity = k.lerp(.15, .7, wet); c.face.material.color.copy(iceF).lerp(blue, wet); c.face.material.opacity = k.lerp(.78, .92, wet);
      if (go) { top = y1; count = i + 1; } if (go && !done) on = true; if (done) { lvl = y1; sk = (i ? .5 : 0) + (i ? .5 : 1) * k.prog(t, b + .05, b + .45); }
    });
    o.skin.visible = sk > .01; o.skin.position.set(0, lvl + .003, .075); o.skin.material.opacity = sk * k.lerp(.6, 1, k.prog(t, 6.8, 7.3));
    const fade = 1 - .35 * k.prog(t, 2.2, 3.4) - .4 * k.prog(t, 4.3, 5.2) - .25 * k.prog(t, 5.2, 6); o.rime.visible = fade > .01; o.rimeM.opacity = Math.max(0, fade);
    o.s.sand.material.color.set('#9aa6ad').lerp(h_col('#3f4c57'), k.prog(t, 2, 6.6, k.linear));
    h_set(o.curtain, -4.15, 4.15, top, on ? .95 : top, z - .03, z + .03); o.drops.visible = on; o.drops.tick(t + 1);
    // block lands, the sling goes slack, the hook leaves, the ice carries it alone
    const T = 7.5, by = 7 * (1 - k.prog(t, 6.88, T, k.linear)), base = .364 + by, near = k.clamp(1 - by / 1.6), slack = k.prog(t, T, 7.72), fall = k.prog(t, 7.74, 7.98, k.in), away = 11 * k.prog(t, 7.74, 8.35, k.in), vis = t > 6.86;
    const ap = k.lerp(k.lerp(1.8, 1.46, slack), 1.15, fall); o.block.visible = vis; o.hook.visible = vis && t < 8.36; o.block.position.set(1.1, base, 3.7); o.hook.position.set(1.1, base + k.lerp(1.8, 1.46, slack) + away, 3.7);
    const leg = (sd, u) => { const b = Math.sin(u * 3.14159) * (slack * .16 + fall * .1); return [1.1 + sd * (.38 * (1 - u) + b * .8), base + Math.max(1.14, k.lerp(1.17, ap, u) - b * .5), 3.7 + b * (1 + fall)]; };
    o.sling.refresh(i => { if (!vis) return null; const sd = i < 12 ? -1 : 1, j = i % 12, a = h_vec(leg(sd, j / 12)), b = h_vec(leg(sd, (j + 1) / 12)), D = b.clone().sub(a), L = D.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(h_UP, D.divideScalar(Math.max(1e-4, L)))); a.add(b).multiplyScalar(.5); return { at: [a.x, a.y, a.z], rot: [e.x, e.y, e.z], s: [1, L * 1.08, 1] }; });
    o.shade.forEach((q, i) => { const w = .58 + i * .08; h_set(q, 1.1 - w - i * .06, 1.1 + w, .3645, .3675 + i * .001, 3.7 - w - i * .04, 3.7 + w); q.visible = near > .01; q.material.opacity = [.6, .32, .18][i] * near; });
    o.mir.forEach(q => { q.visible = near > .01; q.material.opacity = near; });
    o.man.pose({ armR: .8 + .1 * Math.sin(t * 3), armL: .2 });
    if (t < 2.2) K.shot([1.9, 12.6, 18.2], [1.8, 12.2, 17.7], [-.5, 0, 1.3], null, t / 2.2, { t });
    else if (t < 5.35) {
      K.shot([1.8, 2.3, 10.9], [1, 1.8, 9.7], [.1, .2, 5.2], [0, .1, 5.2], (t - 2.2) / 3.15, { t });
      h_lab(K, k, 'ONE THIN COAT', [.3, .02, 6.03], t, 2.8, 4.1, { dx: 0, dy: -280 }); h_lab(K, k, 'TWO COATS', [.3, .1, 6.03], t, 4.5, 5.33, { dx: 0, dy: -280 });
    } else {
      K.shot([3.2, 3.4, 11.8], [2, 2.8, 10.6], [.4, .55, 4.7], [.4, .5, 4.7], (t - 5.35) / (d - 5.35), { t, shake: t > T && t < 7.75 ? .02 : 0 });
      if (t < 7) K.label(['', 'ONE COAT', 'TWO COATS', 'THREE COATS', 'FOUR COATS', 'FIVE COATS'][count], [-.6, top - .02, 6.03], { p: k.prog(t, 5.4, 5.7) * (1 - k.prog(t, 6.8, 7)), dx: 0, dy: -250 });
      h_lab(K, k, 'SOLID ICE', [.1, .2, 6.03], t, 7.55, d + 1, { dx: 0, dy: 130 }); h_lab(K, k, '3 TONNES', [.55, .95, 4.25], t, 7.95, d + 1, { dx: -240, dy: -60 });
    }
  }
};

window.SCENES[5] = {
  build(K, k) {
    const s = h_site(K, k, { sun: 80, sheet: true, boards: true, sand: true, pipes: true, chiller: true, clear: true, white: true, top: true }), CL = .36, WH = .45;
    s.world.put(K.box(80, .3, 20, 'grass', { color: '#cdc198', mat: { world: true }, at: [0, -1.15, 16.04], r: 0 }), K.many(1100, K.cone(.04, .2, 'matte', { seg: 4, color: '#a3ab5e' }), i => ({ at: [(k.rand(i + .2) - .5) * 24, -.93, 6.3 + k.rand(i + .7) * 11], rot: [(k.rand(i + 5) - .5) * .5, k.rand(i + 8) * 6, 0], s: .6 + k.rand(i + 2) * .9 })), K.many(16, K.make.rock(.2, 4), i => ({ at: [(k.rand(i) - .5) * 18, -.98, 6.25 + k.rand(i + 9) * .5], rot: [0, k.rand(i + 4) * 6, 0], s: .5 + k.rand(i + 2) * .7 })));
    s.frost.visible = false; s.sand.material.color.set('#26221f'); s.pipes.material = h_m('#17539e', { rough: .35, em: '#0a49b8', ei: .4 });
    s.clear.material.opacity = .14; s.clearF.material.color.set('#7cc3e6'); s.clearF.material.opacity = .36; s.white.material.emissiveIntensity = .35;
    h_set(s.clear, -h_HX, h_HX, h_Y.sand, CL, h_ZB, h_ZF); h_set(s.clearF, -h_HX, h_HX, h_Y.sand, CL, h_ZF, h_ZF + .012);
    const ends = K.many(22, new THREE.Mesh(new THREE.TorusGeometry(.105, .016, 8, 28), new THREE.MeshBasicMaterial({ color: '#4fb4ff', toneMapped: false })), i => ({ at: [h_px(i), h_Y.pipe, 6.03] })); ends.castShadow = false;
    // orange heat at pipe-centre height, so it only shows in the gaps between the pipes
    const wg = new THREE.PlaneGeometry(8.7, 11.85, 48, 32).rotateX(-Math.PI / 2), wc = new THREE.BufferAttribute(new Float32Array(wg.attributes.position.count * 4), 4); wg.setAttribute('color', wc);
    const warm = new THREE.Mesh(wg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false })); warm.position.set(0, .05, .075); warm.renderOrder = 1;
    const warmF = h_unit(new THREE.MeshBasicMaterial({ color: '#ff7a14', transparent: true, opacity: 0, depthWrite: false, toneMapped: false }), 5);
    // soft light ribbons: alpha fades to nothing at both sides and along the length
    const rg = new THREE.PlaneGeometry(1, 1, 14, 10), rp = rg.attributes.position, rc = new Float32Array(rp.count * 4); for (let i = 0; i < rp.count; i++) rc.set([1, 1, 1, Math.pow(Math.cos(rp.getX(i) * Math.PI), 2) * Math.pow(Math.max(0, .5 - rp.getY(i)), .8)], i * 4); rg.setAttribute('color', new THREE.BufferAttribute(rc, 4));
    const rm = color => new THREE.MeshBasicMaterial({ color, vertexColors: true, transparent: true, opacity: .2, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide }), hm = rm('#ffcf4a'), cm = rm('#fff0b0'), bm = rm('#ffe08a'), rib = m => { const q = new THREE.Mesh(rg, m); q.frustumCulled = false; q.renderOrder = 12; return q; };
    const rays = [4, 11, 17].map((i, n) => ({ x: h_px(i) + .195, z: 4.4, a: rib(hm), b: rib(cm), r: n === 1 ? null : rib(bm) }));
    const place = (q, A, B, w) => { const a = h_vec(A), b = h_vec(B), y = b.clone().sub(a), L = Math.max(1e-3, y.length()); y.divideScalar(L); const x = y.clone().cross(new THREE.Vector3(.12, .35, .93)).normalize(), z = x.clone().cross(y); q.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); q.scale.set(w, L, 1); q.position.copy(a.add(b).multiplyScalar(.5)); };
    // melted hollows: a bowl sunk below the surface, bright wet rim, one glint
    const out = a => 1 + .13 * Math.sin(a * 3 + 1) + .08 * Math.sin(a * 5), disc = (r0, r1, n, dip) => { const g = new THREE.RingGeometry(r0, r1, 56, n), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y), q = out(Math.atan2(y, x)); p.setXYZ(i, x * q, dip ? -Math.max(0, 1 - r * r) : 0, -y * q); } g.computeVertexNormals(); return g; };
    const bg = disc(.001, 1, 8, true), bp = bg.attributes.position, bc = new Float32Array(bp.count * 3), deep = h_col('#1f6f9e'), pale = h_col('#a5d8ee'); for (let i = 0; i < bp.count; i++) { const c = deep.clone().lerp(pale, Math.pow(1 + bp.getY(i), 2)); bc.set([c.r, c.g, c.b], i * 3); } bg.setAttribute('color', new THREE.BufferAttribute(bc, 3));
    const wet = h_m('#ffffff', { rough: .03, op: .88 }); wet.vertexColors = true; wet.envMap = s.world.environment; wet.envMapIntensity = 2;
    const rimM = h_m('#ffffff', { rough: .1, op: .85, em: '#ffffff', ei: .3 }), rimG = disc(1, 1.08, 1, false), flatG = disc(.001, 1, 2, false), D = [[-1.2, 5.42, .85, .46], [1.7, 5.42, .75, .46], [.3, 3.2, 1.1, .6], [-2.9, 2.6, .85, .7], [2.9, 2.6, .85, .65], [-1.2, -.4, 1.3, .85], [1.9, -2, 1.3, .85]];
    const soft = D.map(([x, z]) => { const a = new THREE.Mesh(bg, wet), b = new THREE.Mesh(rimG, rimM), c = new THREE.Mesh(flatG, rimM); a.renderOrder = 6; b.renderOrder = 7; c.renderOrder = 8; c.scale.set(.3, 1, .08); c.position.set(-.25, -.25, -.35); const g = K.group(a, b, c); g.position.set(x, CL + .003, z); return g; });
    const dentM = h_m('#b3d2e2', { rough: .3, op: .8 }), dents = D.map(([x, z]) => { const q = new THREE.Mesh(flatG, dentM); q.renderOrder = 4; q.position.set(x, WH + .002, z); return q; });
    const dm = h_m('#2f9fe8', { rough: .05, em: '#1f7fd0', ei: .25 }), drip = K.many(10, K.box(1, 1, 1, dm, { r: 0 }), () => null), bead = K.many(10, K.ball(.026, dm), () => null); drip.castShadow = bead.castShadow = false;
    const lm = h_m('#2b5f80', { rough: .7 }), lines = [h_unit(lm), h_unit(lm)];
    const boom = K.group(K.box(.2, .18, 11.5, 'paint', { color: h_YEL, at: [0, 1.82, -.2] }), K.cyl(.06, .06, 10.9, 'metal', { color: h_BLK, at: [0, 1.05, -.3], rot: [Math.PI / 2, 0, 0] }), K.box(.5, .4, .16, 'paint', { color: h_YEL, at: [0, 1.65, -5.93] }), ...[-.18, .18].map(x => K.cyl(.09, .09, .16, 'rubber', { color: '#222', at: [x, 1.46, -5.93], rot: [Math.PI / 2, 0, 0] })), ...[-5, -2.4, .2, 2.8, 4.9].map(z => K.cyl(.035, .035, .78, 'metal', { color: '#555b62', at: [0, 1.43, z] })), K.many(24, K.cone(.06, .13, 'metal', { color: '#aeb5bb', seg: 12 }), i => ({ at: [0, .97, -5.5 + i * .455] })));
    const leg = K.group(K.box(.12, 1.25, .12, 'paint', { color: h_YEL, at: [0, .85, 5.45] }), K.box(.7, .1, .12, 'paint', { color: '#2a2b2e', at: [0, .27, 5.45] }), ...[-.28, .28].map(x => K.cyl(.15, .15, .12, 'rubber', { color: '#222', at: [x, .15, 5.45], rot: [Math.PI / 2, 0, 0] }))); boom.add(leg);
    const cw = h_unit(h_m('#ffffff', { op: .7, em: '#ffffff', ei: .15 }), 10), st = { x: 0 }, drops = K.spray({ n: 180, kind: 'water', from: j => [st.x, .95, (k.rand(j + .3) - .52) * 10.8], dir: [0, -.6, 0], spread: .5, life: .3, size: .045 });
    s.world.put(ends, warm, warmF, rays.flatMap(r => (r.r ? [r.a, r.b, r.r] : [r.a, r.b])), soft, dents, drip, bead, lines, boom, cw, drops); return { world: s.world, s, warm, wc, warmF, hm, cm, bm, rays, place, soft, dents, dentM, drip, bead, lines, boom, leg, cw, drops, st, D };
  },
  draw(o, t, d, k, K) {
    o.s.life(t, 18); o.s.chill.spin(t); const CL = .36, WH = .45, TP = .54;
    const a = k.prog(t, 6.15, 6.95), c = k.prog(t, 7.35, 8.05), xb = t < 7.1 ? k.lerp(-4.1, 4.1, a) : k.lerp(4.1, -4.1, c), on1 = a > 0 && a < 1, on2 = c > 0 && c < 1; o.boom.position.x = xb; o.st.x = xb; o.leg.position.y = t < 7.1 ? CL : WH;
    const wx = a <= 0 ? -h_HX : a >= 1 ? h_HX : xb; h_set(o.s.white, -h_HX, wx, CL + .002, WH, h_ZB, h_ZF + .008);
    h_set(o.lines[0], -h_HX, wx, CL - .008, CL + .008, h_ZF, h_ZF + .022); h_set(o.lines[1], -h_HX, wx, WH - .008, WH + .008, h_ZF, h_ZF + .022);
    const tx = c <= 0 ? h_HX : c >= 1 ? -h_HX : xb; h_set(o.s.top, tx, h_HX, WH + .003, TP, h_ZB, h_ZF); h_set(o.s.topF, tx, h_HX, WH, TP, h_ZF, h_ZF + .012);
    h_set(o.cw, xb - .03, xb + .03, CL, on1 || on2 ? .95 : CL, -5.6, 5.3); o.cw.material.color.set(on2 ? '#6fbdf0' : '#ffffff'); o.drops.visible = on1 || on2; o.drops.tick(t + 1);
    // sunlight: comes down through the clear ice; once painted, only a faint short bounce
    const V = [.659, .743, .116], dim = 1 - .72 * k.prog(t, 6.3, 7.1); o.hm.opacity = .24 * dim * (.94 + .06 * Math.sin(t * 2)); o.cm.opacity = .34 * dim; o.bm.opacity = .3;
    o.rays.forEach((r, i) => {
      const hit = wx > r.x, y = hit ? WH + .005 : h_Y.sand + .01, g = k.prog(t, -.6 + i * .1, .85 + i * .1, k.linear), at = l => [r.x + V[0] * l, y + V[1] * l, r.z + V[2] * l], lo = 9 * (1 - g);
      r.a.visible = r.b.visible = g > .02; o.place(r.a, at(lo), at(9.02), 1); o.place(r.b, at(lo), at(9.02), .36);
      if (r.r) { const b = hit ? k.clamp((wx - r.x) / 1.4) : 0, L = 1.25 * b; r.r.visible = b > .02; o.place(r.r, [r.x, TP + .01, r.z], [r.x - V[0] * L, TP + .01 + V[1] * L, r.z + V[2] * L], .55); }
    });
    // the base heats up from where the sun lands
    const w = k.prog(t, 1.1, 3.1), cool = 1 - k.prog(t, 6.5, 7.6), R = .4 + 4.6 * w, wp = o.warm.geometry.attributes.position, hot = h_col('#ffb02e'), red = h_col('#ff5a08');
    for (let i = 0; i < wp.count; i++) { const x = wp.getX(i), z = wp.getZ(i) + .075; let m = 0; o.rays.forEach(r => { m = Math.max(m, 1 - Math.hypot(x - r.x, (z - r.z) * .8) / R); }); m = k.clamp(m); const q = red.clone().lerp(hot, m * m); o.wc.setXYZW(i, q.r, q.g, q.b, k.clamp(m * 2.2) * k.clamp(w * 5)); }
    o.wc.needsUpdate = true; o.warm.visible = w * cool > .01; o.warm.material.opacity = .92 * cool * (.94 + .06 * Math.sin(t * 3)); const hw = .3 + 4.1 * k.prog(t, 1.5, 3.1);
    h_set(o.warmF, Math.max(-h_HX, .39 - hw), Math.min(h_HX, .39 + hw), h_Y.sand, h_Y.sand + .13, h_ZF, h_ZF + .014); o.warmF.visible = w * cool > .01; o.warmF.material.opacity = .85 * w * cool;
    // hollows sink into the surface and drip over the cut edge
    const P = i => k.prog(t, 2.9 + i * .1, 4.1 + i * .1, k.out);
    o.soft.forEach((q, i) => { const p = P(i), [, , A, B] = o.D[i]; q.visible = p > .01 && a < 1; q.scale.set(Math.max(.001, A * p), Math.max(.001, .07 * p), Math.max(.001, B * p)); });
    const run = i => { const left = 1 - k.prog(t, 6.1, 6.7), g = k.prog(t, 3.3 + k.rand(i) * .5, 4.6 + k.rand(i + 5) * 1.1, k.out); return { x: (i % 2 ? 1.7 : -1.2) + ((i >> 1) - 2) * .22 + (k.rand(i + 9) - .5) * .08, L: (.14 + .3 * k.rand(i + 3)) * g * left }; };
    o.drip.refresh(i => { const r = run(i); return r.L < .01 ? null : { at: [r.x, CL - r.L / 2, 6.045], s: [.024, r.L, .012] }; });
    o.bead.refresh(i => { const r = run(i); if (r.L < .02) return null; const u = i % 3 ? 1 : (t * .9 + k.rand(i)) % 1; return { at: [r.x, CL - r.L * u, 6.05], s: [1, 1.35, .8] }; });
    const firm = k.prog(t, 7.15, 7.8); o.dentM.opacity = .8 * (1 - firm); o.dents.forEach((q, i) => { const [x, , A, B] = o.D[i], f = 1 - .45 * firm; q.visible = wx > x + .5 && firm < .99; q.scale.set(A * f, 1, B * f); });
    if (t < 4.45) {
      K.shot([2, 4.2, 12.6], [1.2, 3.7, 11.6], [.2, .5, 4.7], [.2, .2, 4.8], t / 4.45, { t }); const m = o.rays[1], at = l => [m.x + V[0] * l, h_Y.sand + V[1] * l, m.z + V[2] * l];
      if (t > .7 && t < 2.2) K.arrow(at(2.6), at(.25), k.prog(t, .7, 1.4), '#ffb91f', 9);
      h_lab(K, k, 'CLEAR ICE', [-.6, .24, 6.02], t, 1, 2.3, { dx: -110, dy: 130 }); h_lab(K, k, 'WARM BASE', [.39, -.01, 6.03], t, 2.4, 4.42, { dx: 0, dy: 130 }); h_lab(K, k, 'SOFT AND WET', [-1.2, CL, 5.3], t, 3.5, 4.42, { dx: 60, dy: -290 });
    } else if (t < 7.1) K.shot([1.9, 12.6, 18.2], [1.8, 12.2, 17.7], [-.5, 0, 1.3], null, (t - 4.45) / 2.65, { t });
    else { K.shot([1.2, 3.1, 11.4], [.7, 2.5, 10.5], [.3, .5, 4.9], [.3, .45, 4.9], (t - 7.1) / (d - 7.1), { t }); h_lab(K, k, 'FIRMS UP', [.3, WH, 3.2], t, 7.15, 7.95, { dx: 60, dy: -250 }); h_lab(K, k, 'WHITE PAINT', [.8, .4, 6.03], t, 7.15, d + 1, { dx: 0, dy: 150 }); h_lab(K, k, 'CLEAR COAT', [-.1, .5, 6.02], t, 8, d + 1, { dx: 0, dy: -230 }); }
  }
};

window.SCENES[6] = {
  build(K, k) {
    const s = h_site(K, k, { sheet: true, boards: true, sand: true, pipes: true, chiller: true, clear: true, white: true, top: true, gate: true }), men = h_skaters(K, 5), zam = h_zam(K), st = { x: 0, z: 4.6 }, CL = .36, WH = .45, y = h_Y.top;
    s.world.put(K.box(80, .3, 20, 'grass', { color: '#cdc198', mat: { world: true }, at: [0, -1.15, 16.04], r: 0 }), K.many(1100, K.cone(.04, .2, 'matte', { seg: 4, color: '#a3ab5e' }), i => ({ at: [(k.rand(i + .2) - .5) * 24, -.93, 6.3 + k.rand(i + .7) * 11], rot: [(k.rand(i + 5) - .5) * .5, k.rand(i + 8) * 6, 0], s: .6 + k.rand(i + 2) * .9 })), K.many(16, K.make.rock(.2, 4), i => ({ at: [(k.rand(i) - .5) * 18, -.98, 6.25 + k.rand(i + 9) * .5], rot: [0, k.rand(i + 4) * 6, 0], s: .5 + k.rand(i + 2) * .7 })));
    s.frost.visible = false; s.sand.material.color.set('#4b5a66'); s.clearF.material.color.set('#7cc3e6'); s.white.material.emissiveIntensity = .3;
    h_set(s.clear, -h_HX, h_HX, h_Y.sand, CL, h_ZB, h_ZF); h_set(s.clearF, -h_HX, h_HX, h_Y.sand, CL, h_ZF, h_ZF + .012); h_set(s.white, -h_HX, h_HX, CL + .002, WH, h_ZB, h_ZF + .008);
    const lm = h_m('#2b5f80', { rough: .7 }), lines = [CL, WH].map(q => h_set(h_unit(lm), -h_HX, h_HX, q - .004, q + .004, h_ZF, h_ZF + .02));
    const pane = (w, l, color, f, ro, n = 12) => { const g = new THREE.PlaneGeometry(w, l, n, n), uv = g.attributes.uv, c = new Float32Array(uv.count * 4); for (let i = 0; i < uv.count; i++) c.set([1, 1, 1, f(uv.getX(i), uv.getY(i))], i * 4); g.setAttribute('color', new THREE.BufferAttribute(c, 4)); g.rotateX(-Math.PI / 2); const q = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, vertexColors: true, transparent: true, depthWrite: false, toneMapped: false })); q.renderOrder = ro; return q; };
    // skates: dark boots on steel blades, and a gliding stance
    const bootM = h_m('#1b1e26', { rough: .5 }), steelM = h_m('#eef5f9', { rough: .15, em: '#cfdde6', ei: .3 });
    men.forEach(m => [4, 5].forEach(j => { const low = m.children[0].children[j].low, boot = low.children[low.children.length - 1]; boot.material = bootM; boot.scale.set(1.15, 1.6, 1.05); boot.position.y = -.4; low.add(K.box(.022, .055, .38, steelM, { at: [0, -.492, .06], r: .004 })); }));
    const glide = (m, ph, on) => { m.pose({}); const b = m.children[0], w = Math.sin(ph * 6.283), lean = .32 * on, f = [k.clamp(.5 - w * 1.3) * on, k.clamp(.5 + w * 1.3) * on]; b.rotation.x = lean; b.position.y = .92 - .013 * on - .03 * Math.min(f[0], f[1]); [4, 5].forEach((j, i) => { const q = b.children[j]; q.rotation.x = k.lerp(-.25 * on, .5, f[i]) - lean; q.rotation.z = (i ? 1 : -1) * .32 * f[i]; q.low.rotation.x = k.lerp(.25 * on, .3, f[i]); }); [2, 3].forEach((j, i) => { b.children[j].rotation.x = (i ? -1 : 1) * w * .55 * on - .1; b.children[j].rotation.z = (i ? 1 : -1) * .3 * on; }); };
    const shadow = men.map(() => pane(.75, .55, '#1d3a4c', (u, v) => .5 * Math.pow(Math.sin(u * 3.14159) * Math.sin(v * 3.14159), 1.5), 9));
    // rear end rebuilt: raised housing, one long straight blade under it, water bar and towel behind
    zam.children.forEach(c => { if (c.position.z < -1.6) c.visible = false; });
    const bladeM = h_m('#d3e0e8', { rough: .2, em: '#a9bdc9', ei: .3 }), edgeM = h_m('#ffffff', { rough: .1, em: '#ffffff', ei: .5 });
    zam.add(K.box(2.3, .28, .46, 'paint', { color: h_YEL, at: [0, .64, -2.05], r: .04 }), K.box(2.32, .06, .5, 'paint', { color: '#2a2b2e', at: [0, .8, -2.05], r: .02 }), K.box(2.5, .5, .045, bladeM, { at: [0, .206, -1.95], rot: [-.6, 0, 0], r: .006 }), K.box(2.51, .07, .056, edgeM, { at: [0, .026, -1.826], rot: [-.6, 0, 0], r: .004 }), K.many(9, K.ball(.028, 'metal', { color: '#3a3f45' }), i => ({ at: [-1.08 + i * .27, .29, -2.045] })), K.cyl(.05, .05, 2.4, 'snow', { at: [0, .03, -1.73], rot: [0, 0, Math.PI / 2] }));
    for (const x of [-.85, .85]) zam.add(h_rod(K, [x * .7, .75, -1.4], [x * .7, .66, -1.88], .05), K.box(.1, .14, .07, 'paint', { color: '#2a2b2e', at: [x, .46, -2.09] }), h_rod(K, [x, .56, -2.2], [x, .34, -2.48], .025), h_rod(K, [x, .34, -2.48], [x, .06, -2.6], .02));
    zam.add(K.cyl(.04, .04, 2.2, 'chrome', { color: '#c9d2d8', at: [0, .34, -2.48], rot: [0, 0, Math.PI / 2] }), K.many(12, K.cyl(.012, .012, .3, h_m('#4fb0f0', { rough: .1 }), { seg: 8 }), i => ({ at: [-1.02 + i * .185, .18, -2.48] })), K.box(2.35, .07, .14, 'cloth', { color: '#3a6ea0', at: [0, .04, -2.6] }));
    const curls = K.many(46, K.ring(.055, .009, h_m('#ffffff', { rough: .7, em: '#eaf7ff', ei: .3 }), { arc: 4.2 }), () => null); zam.add(curls);
    const rm = h_m('#e3ecf2', { rough: .95 }), roughA = h_unit(rm), roughB = h_unit(rm), gm = h_m('#c3e6f9', { rough: .03 }); gm.envMap = s.world.environment; gm.envMapIntensity = 1.8; const gloss = h_unit(gm);
    const film = pane(1, 2.5, '#2f98e4', (u, v) => .85 * Math.min(1, u * 2.2) * Math.min(1, Math.min(v, 1 - v) * 9), 7, 24);
    // thin curved skate cuts
    const ag = new THREE.RingGeometry(.984, 1.016, 16, 1, -.55, 1.1).rotateX(-Math.PI / 2).translate(-1, 0, 0), gv = K.many(420, new THREE.Mesh(ag, h_m('#8ea5b3', { rough: .9, double: true })), () => null), shav = K.many(260, new THREE.Mesh(new THREE.IcosahedronGeometry(.028, 0), h_m('#ffffff', { rough: 1, em: '#ffffff', ei: .15 })), () => null); gv.castShadow = false;
    const kick = K.spray({ n: 60, kind: 'snow', from: j => [st.x + .1, y + .05, st.z + (k.rand(j + .3) - .5) * 2.4], dir: [.6, .9, .1], spread: .35, life: .35, size: .02 }), steam = K.puff({ n: 14, from: [0, y + .1, 4.6], size: .85, life: 1.5, rise: .8, color: '#dfe7ec', opacity: .5 }), wisps = K.puff({ n: 10, from: [0, y + .02, 5.6], size: .13, life: 1.3, rise: .22, color: '#ffffff', opacity: .4 });
    // V grooves seen end-on at the cut, with water that carries its own colour from blue to ice
    const prof = h_prof('#eaf6fc', '#7db9dc'), wat = h_prof('#ffffff', '#ffffff', { op: .94 }); prof.scale.x = wat.scale.x = .2; wat.children.forEach(q => { q.renderOrder = 8; q.material.vertexColors = true; q.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(871 * 6), 3)); }); wat.mt.roughness = .05; wat.mt.envMap = s.world.environment; wat.mt.envMapIntensity = 1.6;
    const ff = h_m('#7db9dc', { rough: .4 }), flank = [h_unit(gm), h_unit(h_m('#e3ecf2', { rough: .9 })), h_unit(ff), h_unit(ff)];
    const crumbs = K.many(130, new THREE.Mesh(new THREE.IcosahedronGeometry(.007, 0), h_m('#ffffff', { rough: 1, em: '#ffffff', ei: .15 })), () => null), glints = [-.35, -.21, -.07, .07].map((x, i) => { const q = pane(i % 2 ? .03 : .06, 2.2, '#ffffff', (u, v) => .9 * Math.pow(Math.sin(u * 3.14159), 2) * Math.sin(v * 3.14159), 10); q.position.set(x, y + .009, 4.85); q.userData = { x }; return q; });
    s.world.put(lines, men, shadow, zam, roughA, roughB, film, gloss, gv, shav, kick, steam, wisps, prof, wat, flank, crumbs, glints);
    return { world: s.world, s, men, shadow, glide, zam, curls, roughA, roughB, film, gloss, gv, shav, kick, steam, wisps, prof, wat, flank, crumbs, glints, st };
  },
  draw(o, t, d, k, K) {
    o.s.life(t, 5); o.s.chill.spin(t); const A = t < 5.5, C1 = t >= 5.5 && t < 7.1, C2 = t >= 7.1 && t < 8.9, R = C1 || C2, D = t >= 8.9, y = h_Y.top, WH = .45;
    o.s.gate(A ? k.prog(t, 1.5, 2.1) : 1);
    const file = (i, T) => { const x = -5.2 + i * .9 - (T - 2.6) * 3.6; return [x, -.1 + Math.min(5.2, Math.max(0, -7.5 - x) * 1.3)]; }, pos = (i, T) => { const a = h_loop(T * .75 + i * 1.257 + .4, i % 2 ? .72 : 1), b = file(i, T), p = k.prog(T, 1.5, 2.6); return [k.lerp(a[0], b[0], p), k.lerp(a[1], b[1], p)]; };
    o.men.forEach((m, i) => {
      const a = pos(i, t), b = pos(i, t + .03), ry = Math.atan2(b[0] - a[0], b[1] - a[1]), n = [-a[0], -.2 - a[1]], side = (n[0] * Math.cos(ry) - n[1] * Math.sin(ry)) / Math.max(.5, Math.hypot(n[0], n[1]));
      m.visible = A && a[0] > -11.5; m.position.set(a[0], h_ramp(a[0]) + (a[0] > -4.5 ? .024 : .005), a[1]); m.rotation.set(0, ry, -.14 * side * (1 - k.prog(t, 1.5, 2.2))); o.glide(m, t * .6 + i * .3, 1);
      const q = o.shadow[i]; q.visible = m.visible && a[0] > -4.1; q.position.set(a[0], y + .03, a[1]);
    });
    const mx = A ? -12.5 + Math.max(0, t - 4.2) * 4.2 : C1 ? k.lerp(.1, .8, (t - 5.5) / 1.6) : k.lerp(1, 2.05, k.clamp((t - 7.1) / 1.8)), mz = A ? -.1 : 4.6, bx = mx - 1.81;
    o.zam.visible = !D; o.zam.drive(mx, mz, 1, mx); o.st.x = bx; o.st.z = mz;
    // thin shavings peel up along the whole blade edge
    o.curls.visible = R; o.curls.refresh(i => { const u = (t * 1.4 + k.rand(i)) % 1; return { at: [-1.22 + 2.44 * k.rand(i + 13), .05 + .85 * u - .9 * u * u, -1.77 + .26 * u], rot: [k.rand(i + 4) * 3 + t * 5, Math.PI / 2 + (k.rand(i + 7) - .5), i], s: (.6 + .7 * k.rand(i + 9)) * Math.sin(Math.min(1, u + .06) * 3.05) }; });
    h_set(o.roughA, -h_HX, h_HX, y, D ? y : y + .02, h_ZB, 3.36); h_set(o.roughB, R ? bx : -h_HX, h_HX, y, D ? y : y + .02, 3.36, h_ZF + .01); h_set(o.gloss, -h_HX, bx, y, R ? y + .012 : y, 3.36, h_ZF + .014);
    const f2 = mx - 2.55, f1 = Math.max(-h_HX + .01, f2 - 2.7); o.film.visible = R; o.film.position.set((f1 + f2) / 2, y + .017, 4.68); o.film.scale.set(Math.max(.01, f2 - f1), 1, 1);
    const show = k.prog(t, -.4, 1.9, k.linear), free = (x, z, m) => !(R && z > 3.2 && x < bx + m);
    o.gv.refresh(i => {
      if (D || i / 420 > show) return null; const a = k.rand(i) * 6.283, l = h_loop(a, .4 + k.rand(i + 11) * .72), front = i % 3 === 0, x = front ? (k.rand(i + 21) - .5) * 7.4 : l[0], z = front ? 3.7 + k.rand(i + 31) * 1.6 : l[1]; if (Math.abs(x) > 3.7 || z < -5.2 || z > 5.35 || !free(x, z, .7)) return null;
      const q = .5 + .75 * k.rand(i + 7); return { at: [x, y + .0225 + .001 * k.rand(i + 3), z], rot: [0, (front ? k.rand(i + 5) * 3 : Math.atan2(-3.2 * Math.sin(a), 4.4 * Math.cos(a)) + (k.rand(i + 5) - .5) * .9) + (i % 2 ? Math.PI : 0), 0], s: [q, 1, q] };
    });
    o.shav.refresh(i => { if (D || i / 260 > show) return null; const x = (k.rand(i + 60) - .5) * 8.2, z = i % 3 ? (k.rand(i + 90) - .5) * 11 : 3.8 + k.rand(i + 90) * 2.1; return free(x, z, .1) ? { at: [x, y + .028, z], rot: [i, i * 2, 0], s: [.6 + k.rand(i) * 1.1, .5, .5 + k.rand(i + 2) * .6] } : null; });
    o.kick.visible = R; o.kick.tick(t); o.steam.visible = R; o.steam.position.x = mx - 3.45; o.steam.tick(t);
    h_set(o.s.top, -h_HX, h_HX, WH + .003, D ? WH : y, h_ZB, h_ZF); h_set(o.s.topF, -h_HX, h_HX, WH, D ? WH : y, h_ZF, h_ZF + .012); o.prof.visible = o.wat.visible = o.crumbs.visible = o.wisps.visible = D;
    const hi = D ? y : WH; h_set(o.flank[0], -h_HX, -.87, WH, hi, h_ZB, h_ZF); h_set(o.flank[1], .87, h_HX, WH, hi, h_ZB, h_ZF); h_set(o.flank[2], -h_HX, -.87, WH, hi, h_ZF, h_ZF + .014); h_set(o.flank[3], .87, h_HX, WH, hi, h_ZF, h_ZF + .014);
    // one wet front sweeps left to right: each groove fills, rounds off, then freezes flat
    const since = x => (x > .35 ? -1 : t - 9 - (x + .42) * 3.214), fz = x => k.prog(since(x), 2.2, 2.7), xf = Math.min(.35, -.42 + (t - 9) / 3.214);
    o.glints.forEach((q, i) => { const g = D ? fz(q.userData.x + .07) : 0; q.visible = g > .01; q.material.opacity = g; q.position.x = q.userData.x + .008 * Math.sin(t * 1.2 + i); });
    o.wisps.position.x = xf - .08; o.wisps.tick(t - 8.4);
    if (D) {
      const V = [-.7, -.56, -.42, -.28, -.14, 0, .14, .28, .42, .56, .7].map((c, i) => { const T = since(c); return { c, w: .042 + .008 * k.rand(i + 3), dp: .058 + .014 * k.rand(i + 8), r: k.prog(T, 1, 1.7), p: k.prog(T, 0, .65, k.linear) }; });
      const f = x => { let h = y; for (const v of V) { const q = Math.abs(x - v.c); if (q > v.w * 2.6) continue; h += -v.dp * k.lerp(k.clamp(1 - q / v.w), .8 * Math.exp(-q * q / (v.w * v.w) * 1.1), v.r) + v.dp * .18 * Math.exp(-Math.pow((q - v.w * 1.12) / (v.w * .13), 2)) * (1 - v.r); } return h; };
      const g = x => {
        const a = f(x), T = since(x); let h = a - .002; for (const v of V) if (v.p > 0 && Math.abs(x - v.c) < v.w * 1.05) h = Math.max(h, k.lerp(y - v.dp, y - .004, v.p));
        if (T > 0) { const m = k.prog(T, 1.4, 2.1); h = Math.max(h, a + .004 * k.clamp((xf - x) / .03), k.lerp(a - .002, y + .006, m)); if (xf < .349) h += .009 * Math.exp(-Math.pow((x - xf + .02) / .012, 2)); }
        return h > a ? h + (1 - fz(x)) * .0012 * Math.sin(x * 70 - t * 11) : h;
      };
      o.prof.set(x => f(x * .2), () => WH, h_ZF + .014); o.wat.set(x => g(x * .2), x => f(x * .2) - .003, h_ZF + .017);
      const cols = [[h_col('#2f98e4'), h_col('#dcf2fd')], [h_col(h_BLU), h_col('#8ccbed')]];
      o.wat.children.forEach((q, n) => { const c = q.geometry.attributes.color, m = new THREE.Color(); for (let i = 0; i <= 870; i++) { m.copy(cols[n][0]).lerp(cols[n][1], fz((-h_HX + i * .01) * .2)); c.setXYZ(i, m.r, m.g, m.b); c.setXYZ(i + 871, m.r, m.g, m.b); } c.needsUpdate = true; });
      o.crumbs.refresh(i => { const x = -.75 + 1.55 * k.rand(i), q = 1 - k.clamp(since(x) * 3); return q <= .02 ? null : { at: [x, f(x) + .003, 5.98 - 1.3 * k.rand(i + 40)], rot: [i, i * 2, 0], s: q * (.5 + k.rand(i + 6)) }; });
    }
    if (A) K.shot([1.9, 12.6, 18.2], [4.3, 6.8, 14.8], [-.5, 0, 1.3], [-4.1, .5, -.3], .08 * t / 5.5 + .92 * k.prog(t, 1.9, 4.4), { t });
    else if (C1) { K.shot([mx - 6.3, 3.4, 12], [mx - 6.1, 3.1, 11.7], [mx - .3, .75, 4.8], null, (t - 5.5) / 1.6, { t }); h_lab(K, k, 'BLADE', [bx, y + .04, mz + 1.25], t, 5.75, 7.08, { dx: -60, dy: 190 }); }
    else if (C2) { K.shot([mx - 7.2, 3.9, 12.6], [mx - 7.3, 4.2, 12.9], [mx - 1, .7, 4.7], null, (t - 7.1) / 1.8, { t }); h_lab(K, k, 'HOT WATER', [mx - 3.1, y + .03, 5.4], t, 7.25, 8.88, { dx: 60, dy: 200 }); }
    else { K.shot([-.06, 1.04, 7.25], [.06, 1, 7.15], [-.04, .76, 5.95], [.05, .73, 5.9], (t - 8.9) / (d - 8.9), { t }); h_lab(K, k, 'GROOVES', [.14, .5, 6.02], t, 9, 10.25, { dx: 0, dy: -260 }); h_lab(K, k, 'EDGES MELT', [-.235, .535, 6.02], t, 10.35, 11.35, { dx: 60, dy: -270 }); h_lab(K, k, 'SMOOTH ICE', [-.2, .546, 5.85], t, 11.75, d + 1, { dx: 40, dy: -260 }); }
  }
};

window.SCENES[7] = {
  build(K, k) {
    const s = h_site(K, k, { sheet: true, boards: true, sand: true, pipes: true, chiller: true, clear: true, white: true, top: true, gate: true }), men = h_skaters(K, 6), zam = h_zam(K), gm = h_m('#e4f3fc', { rough: .04, em: '#ffffff', ei: .1 }), gloss = h_unit(gm), man = h_crew(K, 1), CL = .36, WH = .45, Y = h_Y.top + .008;
    s.world.put(K.box(80, .3, 20, 'grass', { color: '#cdc198', mat: { world: true }, at: [0, -1.15, 16.04], r: 0 }), K.many(1100, K.cone(.04, .2, 'matte', { seg: 4, color: '#a3ab5e' }), i => ({ at: [(k.rand(i + .2) - .5) * 24, -.93, 6.3 + k.rand(i + .7) * 11], rot: [(k.rand(i + 5) - .5) * .5, k.rand(i + 8) * 6, 0], s: .6 + k.rand(i + 2) * .9 })), K.many(16, K.make.rock(.2, 4), i => ({ at: [(k.rand(i) - .5) * 18, -.98, 6.25 + k.rand(i + 9) * .5], rot: [0, k.rand(i + 4) * 6, 0], s: .5 + k.rand(i + 2) * .7 })));
    gm.envMap = s.world.environment; gm.envMapIntensity = 1.5;
    s.frost.visible = false; s.sand.material.color.set('#2f3942'); s.clearF.material.color.set('#7cc3e6'); s.white.material.emissiveIntensity = .3;
    // thicker, brighter sheet band so it reads in the stack
    h_set(s.soil, -4.5, 4.5, -.62, -.16, -6, h_ZF); s.sheet.material.color.set('#eaf4fc'); h_set(s.sheet, -4.37, 4.37, -.16, h_Y.sheet, -5.87, h_ZF + .014);
    h_set(s.clear, -h_HX, h_HX, h_Y.sand, CL, h_ZB, h_ZF); h_set(s.clearF, -h_HX, h_HX, h_Y.sand, CL, h_ZF, h_ZF + .012); h_set(s.white, -h_HX, h_HX, CL + .002, WH, h_ZB, h_ZF + .008); h_set(s.top, -h_HX, h_HX, WH + .003, h_Y.top, h_ZB, h_ZF); h_set(s.topF, -h_HX, h_HX, WH, h_Y.top, h_ZF, h_ZF + .012);
    const lm = h_m('#2b5f80', { rough: .7 }), lines = [CL, WH].map(y => h_set(h_unit(lm), -h_HX, h_HX, y - .006, y + .006, h_ZF, h_ZF + .022));
    h_set(gloss, -h_HX, h_HX, h_Y.top, Y, h_ZB, h_ZF); man.position.set(5.7, 0, -1); man.rotation.y = -Math.PI / 2;
    // decals lying on the ice: f(u, v) gives the alpha, v = 1 at the far edge
    const pane = (w, l, color, f, ro, n = 12) => { const g = new THREE.PlaneGeometry(w, l, n, n), uv = g.attributes.uv, c = new Float32Array(uv.count * 4); for (let i = 0; i < uv.count; i++) c.set([1, 1, 1, f(uv.getX(i), uv.getY(i))], i * 4); g.setAttribute('color', new THREE.BufferAttribute(c, 4)); g.rotateX(-Math.PI / 2); const q = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, vertexColors: true, transparent: true, depthWrite: false, toneMapped: false })); q.renderOrder = ro; return q; };
    const thin = (u, v) => .12 * v * v, sky = pane(8.7, 11.85, '#7fc0ee', (u, v) => .36 * Math.pow(Math.sin(Math.min(1, v * .95 + .05) * 3.14), 2), 6), back = pane(8.7, .26, '#b5473f', thin, 7), left = pane(11.85, .22, '#b5473f', thin, 7), right = pane(11.85, .22, '#b5473f', thin, 7);
    sky.position.set(0, Y + .002, .075); back.position.set(0, Y + .004, h_ZB + .13); left.rotation.y = Math.PI / 2; left.position.set(-h_HX + .11, Y + .004, .075); right.rotation.y = -Math.PI / 2; right.position.set(h_HX - .11, Y + .004, .075);
    const soft = (u, v) => Math.pow(Math.sin(u * 3.14159), 2) * Math.sin(v * 3.14159), streaks = [[-2.4, 1.6, .8, 6], [.3, .4, 1.3, 8], [2.7, 1.4, .6, 6]].map(([x, z, w, l]) => { const q = pane(w, l, '#ffffff', soft, 8); q.position.set(x, Y + .006, z); q.rotation.y = -.5; q.userData = { x }; return q; }), glint = pane(.75, 3, '#ffffff', soft, 10); glint.rotation.y = -.6;
    // wet stripe, strongest at the machine and feathered at the sides and tail
    const wet = pane(1, 2.4, '#4aa9ea', (u, v) => .8 * Math.pow(1 - u, 1.2) * Math.pow(Math.min(1, Math.min(v, 1 - v) * 4.5), 1.3), 9, 28);
    // skates: dark boots on steel blades, and a gliding stance
    const bootM = h_m('#1b1e26', { rough: .5 }), steelM = h_m('#dfe9ef', { rough: .15, em: '#b9cad4', ei: .3 });
    men.forEach(m => [4, 5].forEach(j => { const low = m.children[0].children[j].low, boot = low.children[low.children.length - 1]; boot.material = bootM; boot.scale.set(1.15, 1.6, 1.05); boot.position.y = -.4; low.add(K.box(.022, .055, .38, steelM, { at: [0, -.492, .06], r: .004 })); }));
    const glide = (m, ph) => { m.pose({}); const b = m.children[0], w = Math.sin(ph * 6.283), lean = .34, f = [k.clamp(.5 - w * 1.3), k.clamp(.5 + w * 1.3)]; b.rotation.x = lean; b.position.y = .907 - .03 * Math.min(f[0], f[1]); [4, 5].forEach((j, i) => { const q = b.children[j]; q.rotation.x = k.lerp(-.25, .55, f[i]) - lean; q.rotation.z = (i ? 1 : -1) * .34 * f[i]; q.low.rotation.x = k.lerp(.25, .3, f[i]); }); [2, 3].forEach((j, i) => { b.children[j].rotation.x = (i ? -1 : 1) * w * .6 - .1; b.children[j].rotation.z = (i ? 1 : -1) * .4; }); };
    const shirts = ['#2f6fd0', '#e08a1e', '#2f9a63', '#8a3fb0', '#d23f6a', '#1f8f9c'], shadow = men.map(() => pane(.8, .55, '#1d3a4c', (u, v) => .55 * Math.pow(Math.sin(u * 3.14159) * Math.sin(v * 3.14159), 1.4), 11)), mirror = men.map((m, i) => pane(.42, 1.15, shirts[i], (u, v) => .34 * Math.pow(Math.sin(u * 3.14159), 1.5) * v * Math.min(1, (1 - v) * 6 + .3), 10));
    const steam = K.puff({ n: 10, from: [0, h_Y.top + .1, -.1], size: .9, life: 1.1, rise: .7, color: '#e3eaef', opacity: .45 });
    s.world.put(lines, men, shadow, mirror, zam, gloss, sky, back, left, right, streaks, glint, wet, man, steam); return { world: s.world, s, men, shadow, mirror, glide, zam, wet, man, streaks, glint, steam, Y };
  },
  draw(o, t, d, k, K) {
    o.s.life(t, 12); o.s.chill.spin(t); const Y = o.Y, near = t >= 2 && t < 3.4;
    // the machine finishes its stripe and drives out through the gate
    const mx = .4 - 3.2 * t; o.zam.visible = t < 2; o.zam.drive(mx, -.1, -1, -mx); o.s.gate(1 - k.prog(t, 3.3, 3.9));
    const w1 = Math.max(-h_HX + .02, mx + 2.42), w2 = Math.min(h_HX - .02, w1 + 3); o.wet.visible = t < 2; o.wet.position.set((w1 + w2) / 2, Y + .008, -.1); o.wet.scale.set(Math.max(.01, w2 - w1), 1, 1); o.steam.visible = t < 2; o.steam.position.x = mx + 3; o.steam.tick(t + 1.2);
    // skaters follow on the fresh ice; in the close shot they cross the far end
    const A0 = [3.75, 4.4, 5.05, 5.75, 6.5, 7.2], pos = (i, T) => (near ? [(i - 2.5) * 1.05 + (T - 2) * .7, -1.8 - (i % 3) * 1.1] : h_loop(A0[i] + T * .7, i % 2 ? .8 : .97));
    o.men.forEach((m, i) => {
      const a = pos(i, t), b = pos(i, t + .03), ry = Math.atan2(b[0] - a[0], b[1] - a[1]), n = [-a[0], -.2 - a[1]], side = near ? 0 : (n[0] * Math.cos(ry) - n[1] * Math.sin(ry)) / Math.max(.5, Math.hypot(n[0], n[1]));
      m.position.set(a[0], Y + .002, a[1]); m.rotation.set(0, ry, -.16 * side); o.glide(m, t * .55 + i * .37);
      o.shadow[i].position.set(a[0], Y + .0075, a[1]); o.mirror[i].position.set(a[0], Y + .007, a[1] + .56);
    });
    o.streaks.forEach((q, i) => { q.position.x = q.userData.x + .22 * (t - 3) * (i % 2 ? 1 : .7); q.material.opacity = .8; });
    // one slow glint across the corner that used to be a puddle
    const g = k.prog(t, 3.9, 5, k.linear); o.glint.visible = g > 0 && g < 1; o.glint.position.set(k.lerp(-3.5, -1.8, g), Y + .0065, -3.7); o.glint.material.opacity = Math.sin(g * 3.14159);
    o.man.pose({ armR: 1.7 + .2 * Math.sin(t * 7), armL: .1 });
    if (t < 2) K.shot([.2, 14, 22], [0, 13.6, 21.5], [-1.7, 0, .6], null, t / 2, { t });
    else if (near) { K.shot([1.4, 2.7, 11], [.9, 2.4, 10.5], [.1, .35, 5], null, (t - 2) / 1.4, { t }); h_lab(K, k, 'SOLID ICE', [-.5, .42, 6.02], t, 2.05, 3.38, { dx: -60, dy: -220 }); h_lab(K, k, 'PIPES', [h_px(11), h_Y.pipe, 6.04], t, 2.1, 2.72, { dx: 40, dy: 120 }); h_lab(K, k, 'SHEET', [.7, -.115, 6.02], t, 2.74, 3.38, { dx: 100, dy: 80 }); }
    else { K.shot([1.8, 12.2, 17.8], [2, 13.4, 19.6], [-.5, 0, 1.3], [-.5, 0, 1.1], k.prog(t, 3.4, d, k.out), { t }); h_lab(K, k, 'LEVEL AND FROZEN', [-2.9, Y, -4.1], t, 3.75, d + 1, { dx: 170, dy: -200 }); }
  }
};
window.SCENES[0] = {
  build(K, k) {
    const s = h_site(K, k, { lawn: true }), lawn = h_lawn(K), tufts = h_tufts(K, k, 1500), film = h_film(), truck = h_tanker(K), man = h_crew(K, 0), man2 = h_crew(K, 1);
    // low foreground, so the cut soil fills the bottom of the frame
    s.world.put(K.box(80, .3, 20, 'grass', { color: '#9c9870', mat: { world: true }, at: [0, -3.15, 16.04], r: 0 }), K.many(420, K.cone(.018, .09, 'matte', { seg: 4, color: '#6f7a3e' }), i => ({ at: [(k.rand(i + .2) - .5) * 24, -2.96, 6.3 + k.rand(i + .7) * 11], rot: [0, k.rand(i + 8) * 6, 0], s: .6 + k.rand(i + 2) * .8 })));
    s.world.children.forEach(q => { if (q.isInstancedMesh && q.count === 9000) { q.material.color.set('#66763a'); q.scale.y = .5; } });
    tufts.geometry.scale(.6, .6, .6); tufts.material = K.mat('matte', '#76823f'); tufts.update(h_height, () => true);
    truck.position.set(1.6, .04, -10); truck.rotation.y = Math.PI / 2;
    const hm = h_height(3.3, 1.2), G = [2.72, hm + 1.36, 1.42], N = [2.34, hm + 1.69, 1.42], E = [-1.3, h_height(-1.3, 2) + .05, 2];
    man.position.set(3.3, hm, 1.2); man.rotation.y = -Math.PI / 2; man2.position.set(5.8, 0, -3.4); man2.rotation.y = -1;
    const hose = K.tube([[1.7, 1.5, -8.85], [2.2, .5, -8], [3.4, .12, -7], [4.1, h_height(4.1, -4.5) + .1, -4.5], [4.3, h_height(4.3, -1.5) + .1, -1.5], [4.2, h_height(4.2, .6) + .14, .6], [3.95, hm + .3, 1.5], [3.45, hm + .85, 1.62], [2.95, hm + 1.16, 1.42]], .08, 'rubber', { color: h_BLK, seg: 100 });
    const nozzle = K.group(K.cyl(.085, .085, .3, 'rubber', { color: h_BLK, at: [0, -.17, 0] }), K.cyl(.125, .125, .32, 'paint', { color: h_YEL, at: [0, .12, 0] }), K.cyl(.145, .145, .07, 'metal', { color: '#2b2e33', at: [0, .28, 0] }), K.cyl(.09, .13, .22, 'paint', { color: h_RED, at: [0, .4, 0] }));
    nozzle.position.set(...G); nozzle.rotation.z = .86;
    // round, wobbling stream
    const jet = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 12, 30, true), h_m('#5ab6f4', { rough: .08, op: .93, double: true, em: '#1f7fd0', ei: .25 })); jet.frustumCulled = false; jet.renderOrder = 4; jet.castShadow = true;
    film.material.opacity = .74; film.material.envMap = s.world.environment; film.material.envMapIntensity = 1.3;
    const beads = K.many(70, K.ball(.055, h_m('#bfe4fb', { rough: .1 })), () => null), foam = K.many(80, K.cyl(.05, .05, .012, h_m('#e6f6ff', { rough: .3, op: .75 }), { seg: 10 }), () => null); foam.renderOrder = 5; foam.castShadow = false;
    const spl = K.spray({ n: 220, kind: 'water', from: j => [E[0] + (k.rand(j + .4) - .5) * .7, E[1] + .05, E[2] + (k.rand(j + .8) - .5) * .6], dir: [-.7, 3.1, .3], spread: 1.5, life: .65, size: .07 }), mist = K.puff({ n: 9, from: [E[0], E[1] + .2, E[2]], size: .9, life: .8, rise: .7, color: '#e9f6ff', opacity: .4 });
    // damp stain on the cut face: a grid whose alpha fades softly at its lower front
    const sg = new THREE.PlaneGeometry(9, 1, 120, 20), sc = new THREE.BufferAttribute(new Float32Array(sg.attributes.position.count * 4), 4); sg.setAttribute('color', sc);
    const stain = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, roughness: .7 })); stain.frustumCulled = false; stain.renderOrder = 1;
    const trick = K.many(96, K.box(1, 1, 1, h_m('#63aee0', { rough: .3, op: .6 }), { r: 0 }), () => null); trick.renderOrder = 2; trick.castShadow = false;
    s.world.put(lawn, tufts, film, truck, man, man2, hose, nozzle, jet, beads, foam, spl, mist, stain, trick);
    return { world: s.world, s, lawn, film, jet, beads, foam, spl, mist, stain, sc, trick, man, man2, truck, N, E };
  },
  draw(o, t, d, k, K) {
    const lab = (s, at, a, b, dx, dy) => { if (t >= a && t < b) K.label(s, at, { p: k.clamp((t - a) / .2), dx, dy }); };
    o.s.life(t); o.truck.roll(0); const N = o.N, E = o.E;
    const wob = (x, z) => 1 + .16 * Math.sin(x * 1.9 + z) + .1 * Math.sin(z * 2.7 - x), R0 = 3.9 + 1.5 * k.prog(t, 0, 2.8, k.out), R = R0 * (1 - .7 * k.prog(t, 3.8, 5.4)) * (1 - k.prog(t, 6.2, 7.4)), on = 1 - k.prog(t, 3.4, 3.9);
    const head = k.prog(t, 5.7, 7.2) * 1.05, tail = k.prog(t, 7, 8.4) * .9 - .001, lvl = k.lerp(-.46, -.17, k.prog(t, 6.1, 7.9));
    const stream = (x, z, a, b) => { const u = ((x - 1) * -3.9 + (z - 2) * -6.1) / 52.42, q = ((x - 1) * -6.1 - (z - 2) * -3.9) / 7.24, m = .45 * Math.sin(u * 9); return u > b && u < a ? k.clamp((.6 - Math.abs(q - m)) / .35) : 0; };
    o.lawn.update(h_height, (x, z, y) => { const r = Math.hypot(x, z - 2), wet = Math.max(k.clamp((R0 * wob(x, z) - r) / .6), stream(x, z, head, -1)) * .38; return h_lawnCol(x, z, y, wet, false); });
    // a thin sheet that parts around the bumps, with rings running out from the splash
    const sy = (x, z) => {
      const h = h_height(x, z), r = Math.hypot(x, z - 2), e = Math.hypot(x - E[0], z - E[2]); let f = k.clamp((R * wob(x, z) - r) / .8) * .055 - Math.max(0, h - .2) * .3;
      f = Math.max(0, f, stream(x, z, head, tail) * .08) * k.clamp((Math.hypot(x - 3.3, z - 1.2) - .45) / .35);
      let y = h - .05 + Math.min(1, f / .02) * .05 + f + (f > .008 ? .008 * Math.sin(x * 5 + z * 4 - t * 9) + on * .024 * Math.sin(e * 8 - t * 14) * Math.exp(-e * .7) : 0);
      if (Math.hypot(x + 2.9, z + 4.1) < 2.4 && h < lvl) y = Math.max(y, lvl + .004 * Math.sin(x * 6 + t * 5)); return y;
    };
    o.film.update(sy);
    const cut = k.prog(t, 3.35, 3.75, k.linear), J = u => [k.lerp(N[0], E[0], u), k.lerp(N[1], E[1], u) + 4.8 * u * (1 - u), k.lerp(N[2], E[2], u)], p = o.jet.geometry.attributes.position; o.jet.visible = cut < .98;
    for (let r = 0; r <= 30; r++) {
      const u = k.lerp(cut, 1, r / 30), c = J(u), sl = [E[0] - N[0], E[1] - N[1] + 4.8 * (1 - 2 * u)], L = Math.hypot(sl[0], sl[1]), nx = -sl[1] / L, ny = sl[0] / L, rad = k.lerp(.085, .23, u) * (1 + .14 * Math.sin(u * 26 - t * 28) + .08 * Math.sin(u * 47 - t * 41));
      for (let i = 0; i <= 12; i++) { const a = i / 12 * 6.28319, q = Math.cos(a) * rad, w = Math.sin(a) * rad; p.setXYZ(r * 13 + i, c[0] + nx * q, c[1] + ny * q, c[2] + w); }
    }
    p.needsUpdate = true; o.jet.geometry.computeVertexNormals();
    o.beads.refresh(i => { const u = (t * 1.3 + k.rand(i)) % 1; if (u < cut + .05) return null; const c = J(u), q = .12 + .3 * u; return { at: [c[0] + (k.rand(i + 11) - .5) * q, c[1] + (k.rand(i + 22) - .5) * q * 1.6, c[2] + (k.rand(i + 33) - .5) * q * 1.6], s: .4 + k.rand(i + 5) * .9 }; });
    o.foam.refresh(i => { const u = (t * .55 + k.rand(i)) % 1, a = k.rand(i + 40) * 6.283, r = .3 + u * 2.9, x = E[0] + Math.cos(a) * r, z = E[2] + Math.sin(a) * r * .9; if (Math.abs(x) > 4.3 || z > 5.8 || on < .05) return null; const y = sy(x, z); if (y < h_height(x, z) + .01) return null; const q = Math.sin(u * 3.14) * on; return { at: [x, y + .008, z], rot: [0, a, 0], s: [(1 + k.rand(i + 7) * 1.5) * q, 1, (.5 + k.rand(i + 8) * .6) * q] }; });
    o.spl.tick(t + .7, 4.4); o.mist.tick(t + .8, 4.6);
    const g = k.prog(t, 3.5, 5.5, k.out), sp = o.stain.geometry.attributes.position;
    for (let c = 0; c <= 120; c++) {
      const x = -4.5 + 9 * c / 120, y0 = h_height(x, 6) - .06, F = g * (.58 + .24 * Math.sin(x * 1.9 + 1) * Math.cos(x * .8) + .09 * Math.sin(x * 6.1) + .04 * Math.sin(x * 15));
      for (let r = 0; r <= 20; r++) { const q = 1.15 * r / 20, n = r * 121 + c; sp.setXYZ(n, x, y0 - q, 6.03); o.sc.setXYZW(n, .022, .013, .009, .86 * k.clamp((F - q) / .3) * k.clamp(g * 4)); }
    }
    sp.needsUpdate = o.sc.needsUpdate = true;
    o.trick.refresh(i => {
      const n = Math.floor(i / 6), j = i % 6, x0 = -4.05 + n * .54 + (k.rand(n) - .5) * .3, G = k.prog(t, 3.75 + k.rand(n + 20) * .6, 5.7, k.out), a = k.clamp(G * 6 - j); if (a <= 0) return null;
      const S = (.38 + .32 * k.rand(n + 7)) / 6, X = m => x0 + (m ? (k.rand(n * 9 + m) - .5) * .09 : 0), y = h_height(x0, 6) - .07 - S * j, xa = X(j), xb = k.lerp(xa, X(j + 1), a), len = Math.hypot(xa - xb, S * a);
      return { at: [(xa + xb) / 2, y - S * a / 2, 6.036], rot: [0, 0, Math.atan2(xb - xa, S * a)], s: [.02 * (1 - j * .11), len * 1.05, .006] };
    });
    o.man.pose({ armR: .9 + .03 * Math.sin(t * 9), armL: .85, look: cut >= 1 ? .6 : 0 }); o.man2.pose({ armR: t > 6 ? 1.2 : .1 + .1 * Math.sin(t * 2), armL: .1 });
    if (t < 3.7) K.shot([2.4, 7.4, 19.6], [2.2, 7.1, 18.7], [-.1, 1.2, 0], null, t / 3.7, { t });
    else if (t < 5.8) { K.shot([1.6, 2.9, 12.4], [.9, 2.7, 11.6], [.3, .1, 5], [.2, .05, 5], (t - 3.7) / 2.1, { t }); lab('SOAKS IN', [.7, -.3, 6.05], 3.72, 5.8, -210, 95); }
    else { K.shot([.6, 3.2, 1.2], [.3, 2.9, .6], [-2.9, -.1, -4.1], [-3, -.1, -4.2], (t - 5.8) / (d - 5.8), { t }); lab('LOWEST CORNER', [-2.9, -.15, -4.1], 6.9, d + 1, 40, -240); }
  }
};

window.SCENES[1] = {
  build(K, k) {
    const s = h_site(K, k, { lawn: true, sheet: true, boards: true }), lawn = h_lawn(K), tufts = h_tufts(K, k, 1200), gr = h_grader(K), truck = h_tanker(K), men = [0, 1, 2].map(i => h_crew(K, i)), pool = h_pool(K);
    s.world.put(K.box(80, .3, 20, 'grass', { color: '#9c9870', mat: { world: true }, at: [0, -3.15, 16.04], r: 0 }), K.many(420, K.cone(.018, .09, 'matte', { seg: 4, color: '#6f7a3e' }), i => ({ at: [(k.rand(i + .2) - .5) * 24, -2.96, 6.3 + k.rand(i + .7) * 11], rot: [0, k.rand(i + 8) * 6, 0], s: .6 + k.rand(i + 2) * .8 })));
    s.world.children.forEach(q => { if (q.isInstancedMesh && q.count === 9000) { q.material.color.set('#66763a'); q.scale.y = .5; } });
    tufts.geometry.scale(.6, .6, .6); tufts.material = K.mat('matte', '#76823f'); s.sheet.material.color.set('#d3e3ee');
    gr.rotation.y = Math.PI / 2; truck.position.set(1.6, .04, -10); truck.rotation.y = Math.PI / 2;
    // thick roll of unit radius, with dark wraps at both ends and stripes that show it turning
    const roll = K.group(K.cyl(1, 1, 8.7, 'cloth', { color: '#7fa9c8', rot: [0, 0, Math.PI / 2] }), K.cyl(.16, .16, 8.95, 'metal', { color: '#30353b', rot: [0, 0, Math.PI / 2] }));
    for (const x of [-4.355, 4.355]) for (const r of [.32, .48, .64, .8, .95]) roll.add(K.ring(r, .022, 'matte', { color: '#2f5573', at: [x, 0, 0], rot: [0, Math.PI / 2, 0] }));
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; roll.add(K.box(8.72, .04, .16, 'cloth', { color: i ? '#a9c9de' : '#e9f3f9', at: [0, Math.cos(a) * .99, Math.sin(a) * .99], rot: [a, 0, 0], r: 0 })); }
    const crease = K.many(7, K.cyl(1, 1, 8.6, 'cloth', { color: '#b3cadb', seg: 14 }), () => null);
    const st = { x: 0, y: 0 }, clods = K.spray({ n: 130, kind: 'dirt', from: j => [st.x + .25, .1, 2.1 + k.rand(j + .3) * 3.7], dir: [1.6, 1.7, 0], spread: .8, life: .6, size: .09 }), dust = K.puff({ n: 12, from: [0, .2, 3.9], size: 1.8, life: 1.2 });
    const puffs = [[0, .1, -6.2], [-4.6, .1, 1], [4.6, .1, 1]].map(f => K.puff({ n: 12, from: f, size: 2.2, life: .9, rise: .8 }));
    const pipe = K.tube([[2.6, 1.5, -8.8], [2.6, 2.4, -7.6], [2.6, 2.3, -6.2], [2.6, 1.8, -5.35]], .11, 'rubber', { color: h_BLK }), jet = h_stick(h_m(h_BLU, { rough: .1, op: .9 }), 3), spl = K.spray({ n: 90, kind: 'water', from: () => [2.6, st.y, -5.2], dir: [0, 1.7, .7], spread: .9, life: .45, size: .06 });
    s.world.put(lawn, tufts, gr, truck, men, pool, roll, crease, clods, dust, puffs, pipe, jet, spl);
    return { world: s.world, s, lawn, tufts, gr, truck, men, pool, roll, crease, clods, dust, puffs, pipe, jet, spl, st };
  },
  draw(o, t, d, k, K) {
    const lab = (s, at, a, b, dx, dy) => { if (t >= a && t < b) K.label(s, at, { p: k.clamp((t - a) / .2), dx, dy }); };
    o.s.life(t, 8);
    const bx = t < 1.7 ? k.lerp(-2.6, 4.9, t / 1.7) : 4.9 + (t - 1.7) * 9; o.st.x = bx;
    const bare = (x, z) => z < 2 || x < bx, H = (x, z) => (bare(x, z) ? h_Y.soil : h_height(x, z) * .6 + (x < bx + .55 ? .2 * (1 - (x - bx) / .55) : 0));
    o.lawn.update(H, (x, z, y) => h_lawnCol(x, z, y, 0, bare(x, z) || x < bx + .5)); o.tufts.update(H, (x, z) => !bare(x, z) && x > bx + .5);
    o.gr.visible = t < 2.3; o.gr.position.set(bx - .9, -.06, 3.9); o.gr.roll(bx); o.clods.tick(t + .6, 2.25); o.dust.position.x = Math.min(bx, 8) - .5; o.dust.tick(t + 1.2, 3); o.truck.roll(0);
    // roll crosses at a steady pace and gets thinner as the sheet comes off it
    const p = k.prog(t, 2.32, 4.28, k.linear), rz = k.lerp(-5, 5.6, p), r = k.lerp(.75, .34, p), un = t >= 2.3 && t < 4.3;
    o.roll.visible = un; o.roll.position.set(0, h_Y.sheet + r, rz); o.roll.scale.set(1, r, r); o.roll.rotation.x = rz / .55;
    h_set(o.s.sheet, -4.37, 4.37, h_Y.soil, h_Y.sheet, -5.87, t < 2.3 ? -5.87 : un ? rz : h_ZF + .016);
    o.crease.refresh(i => { const z = -4.7 + i * 1.45 + k.rand(i) * .4, a = rz - r * .5 - z; if (!un || a < 0) return null; const h = .085 * Math.min(1, a * 3) * Math.exp(-a * .28); return { at: [0, h_Y.sheet, z], rot: [0, (k.rand(i + 5) - .5) * .05, Math.PI / 2], s: [h, 1, .1 + .05 * k.rand(i + 9)] }; });
    o.men.forEach((m, i) => {
      if (t < 2.3) { m.position.set([-5.6, -6.2, 5.6][i], 0, [-2.5, .5, -5][i]); m.rotation.y = [1.2, 1.4, -.8][i]; m.pose({ armR: .2 + .2 * Math.sin(t * 4 + i) }); }
      else if (un) { const z = rz - r - .42; m.position.set([-2.8, 0, 2.8][i], z < -6 ? 0 : h_Y.sheet, z); m.rotation.y = 0; m.pose({ walk: rz * .7 + i * .3, armL: .8, armR: .8, bend: k.lerp(.2, .6, p) }); }
      else { m.position.set([-6, -6.3, 5.8][i], 0, [-3, 2.5, -3.5][i]); m.rotation.y = [1.5, 1.6, -1.5][i]; m.pose({ armL: .9 + .15 * Math.sin(t * 5 + i), armR: .9 + .15 * Math.cos(t * 5 + i) }); }
    });
    o.s.boards.forEach((b, i) => { const a = 4.4 + i * .25, q = t - a - .32; b.visible = t > a; b.position.y = 6 * (1 - k.prog(t, a, a + .32, k.in)) + (q > 0 ? .09 * Math.abs(Math.sin(q * 16)) * Math.exp(-q * 9) : 0); o.puffs[i].tick(q, .9); });
    o.s.lap(k.prog(t, 5.15, 5.55));
    const lv = k.lerp(h_Y.sheet, h_Y.deep, k.prog(t, 5.45, 6.9)); o.st.y = lv; o.pool.level(lv, t);
    o.pipe.visible = t >= 4.95; o.jet.visible = t > 5.35 && t < 7; if (o.jet.visible) h_link(o.jet, [2.6, 1.8, -5.33], [2.6, lv, -5.18], .1); o.spl.tick(t - 5.4, 1.6);
    if (t < 2.3) K.shot([1.6, 10.9, 18.9], [1.5, 10.5, 18.4], [-.55, -.1, 0], null, t / 2.3, { t, shake: .015 });
    else if (t < 4.3) { K.shot([-1.2, 9.4, 20], [-1, 9.2, 19.6], [.4, .4, 0], null, (t - 2.3) / 2, { t }); lab('WATERPROOF SHEET', [.4, h_Y.sheet + r * 2, rz], 3.1, 4.3, 0, -260); }
    else { K.shot([1.6, 10.9, 18.9], [1.5, 10.5, 18.4], [-.55, -.1, 0], null, (t - 4.3) / (d - 4.3), { t }); lab('STAYS LEVEL', [.2, .5, 6.02], 6.3, d + 1, 0, -330); }
  }
};

window.SCENES[2] = {
  build(K, k) {
    const s = h_site(K, k, { light: 'night', sheet: true, boards: true }), pool = h_pool(K), sh = K.group(), tool = K.group(), I = [2.8, 4.6];
    s.world.put(K.box(80, .3, 20, 'grass', { color: '#7b8268', mat: { world: true }, at: [0, -3.15, 16.04], r: 0 }), K.many(420, K.cone(.018, .09, 'matte', { seg: 4, color: '#4d5636' }), i => ({ at: [(k.rand(i + .2) - .5) * 24, -2.96, 6.3 + k.rand(i + .7) * 11], rot: [0, k.rand(i + 8) * 6, 0], s: .6 + k.rand(i + 2) * .8 })));
    s.world.children.forEach(q => { if (q.isInstancedMesh && q.count === 9000) { q.material.color.set('#66763a'); q.scale.y = .5; } });
    const lid = h_m('#cdeeff', { rough: .12, op: .42 });
    // jagged shards: rays and broken rings centred on the landing point
    const shatter = m => {
      const cor = (x, z) => (Math.atan2(z - I[1], x - I[0]) + 6.283185) % 6.283185, A = [cor(h_HX, h_ZF), 1.4, 2.2, 2.6, 2.8, cor(-h_HX, h_ZF), 3.35, 3.75, cor(-h_HX, h_ZB), 4.42, 4.65, cor(h_HX, h_ZB), 5.5, 6.2], Q = [0, .7, 1.7, 3.3, 5.6, 99], n = A.length;
      const P = A.map((a, i) => Q.map((q, j) => { if (!j) return { x: I[0], z: I[1] }; const c = Math.cos(a), e = Math.sin(a), B = Math.min(((c > 0 ? h_HX : -h_HX) - I[0]) / c, ((e > 0 ? h_ZF : h_ZB) - I[1]) / e), r = q * (.8 + .4 * k.rand(i * 7 + j)); if (r > .85 * B) return { x: I[0] + c * B, z: I[1] + e * B, b: 1 }; const a2 = a + (k.rand(i * 3 + j * 11) - .5) * .14; return { x: I[0] + Math.cos(a2) * r, z: I[1] + Math.sin(a2) * r }; }));
      const same = (p, q) => Math.hypot(p.x - q.x, p.z - q.z) < 1e-4, mids = (p, q, sd) => (same(p, q) || (p.b && q.b) ? [] : [1 / 3, 2 / 3].map((u, w) => { const f = (k.rand(sd + w * 17) - .5) * .2; return { x: k.lerp(p.x, q.x, u) - (q.z - p.z) * f, z: k.lerp(p.z, q.z, u) + (q.x - p.x) * f }; }));
      const ring = (i, j) => mids(P[i][j], P[(i + 1) % n][j], i * 13 + j * 5 + 300), ray = (i, j) => mids(P[i][j], P[i][j + 1], i * 17 + j * 3 + 600), shards = [], segs = [];
      const line = L => { for (let w = 0; w < L.length - 1; w++) { let p = L[w], q = L[w + 1]; const D = v => Math.hypot(v.x - I[0], v.z - I[1]); if (D(p) > D(q)) [p, q] = [q, p]; segs.push({ p, q, r: D(p), len: Math.hypot(q.x - p.x, q.z - p.z) }); } };
      for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) {
        const i1 = (i + 1) % n, a = P[i][j], b = P[i1][j], c = P[i1][j + 1], e = P[i][j + 1], poly = [a, ...ring(i, j), b, ...ray(i1, j), c, ...ring(i, j + 1).reverse(), e, ...ray(i, j).reverse()].filter((v, w, L) => !same(v, L[(w + 1) % L.length]));
        if (!same(a, e)) line([a, ...ray(i, j), e]); if (j && !same(a, b) && !(a.b && b.b)) line([a, ...ring(i, j), b]);
        if (poly.length < 3) continue; let ar = 0; poly.forEach((v, w) => { const u = poly[(w + 1) % poly.length]; ar += v.x * u.z - u.x * v.z; }); if (Math.abs(ar) < .03) continue;
        const cx = poly.reduce((u, v) => u + v.x, 0) / poly.length, cz = poly.reduce((u, v) => u + v.z, 0) / poly.length, geo = new THREE.ExtrudeGeometry(new THREE.Shape(poly.map(v => new THREE.Vector2(v.x - cx, -(v.z - cz)))), { depth: .07, bevelEnabled: false }); geo.rotateX(-Math.PI / 2);
        const q = new THREE.Mesh(geo, m); q.receiveShadow = true; q.renderOrder = 4; q.userData = { cx, cz, i: i * 5 + j, r: Math.hypot(cx - I[0], cz - I[1]) }; shards.push(q);
      }
      return { shards, segs, front: P.slice(0, 6).map(v => v[5].x) };
    };
    const br = shatter(lid), edgeM = h_m('#eefaff', { rough: .3, em: '#bfe6ff', ei: .45 }), lids = [h_unit(lid, 4), h_unit(lid, 4)], bars = [h_unit(edgeM), h_unit(edgeM)], edges = [0, 1, 2, 3, 4].map(() => h_unit(edgeM));
    const needles = K.many(44, K.cone(.2, 1, lid, { seg: 4 }), () => null); needles.renderOrder = 4; needles.castShadow = false;
    const cracks = K.many(br.segs.length, K.box(1, .01, .045, h_m('#0a3f78', { rough: .6 }), { r: 0 }), () => null), rib = K.many(br.segs.length, K.box(1, .01, 1, h_m('#2f98e6', { rough: .08, op: .9, em: '#1a6fc0', ei: .3 }), { r: 0 }), () => null); cracks.castShadow = rib.castShadow = false; rib.renderOrder = 5;
    const flow = K.many(22, new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), h_m('#8fd6ff', { op: .55, em: '#3f9ce0', ei: .5 })), () => null), gleam = K.many(18, new THREE.Mesh(new THREE.CylinderGeometry(1, 1, .004, 24), h_m('#6fc2ff', { op: .4, em: '#2f8fe0', ei: .4 })), () => null);
    flow.renderOrder = 6; gleam.renderOrder = 3; flow.castShadow = gleam.castShadow = false;
    // oversized bright yellow shovel, origin at the tip of the blade, handle running up +y
    const yellow = h_m('#ffc61f', { rough: .4, em: '#ffb000', ei: .55 }), dark = h_m('#20242b', { rough: .5 }), steel = h_m('#f2f8fb', { rough: .2, em: '#dcecf6', ei: .45 });
    tool.add(K.slab([[0, 0], [.2, .14], [.3, .3], [.3, .72], [-.3, .72], [-.3, .3], [-.2, .14]], .03, yellow, { bevel: .008 }), K.slab([[0, .001], [.2, .141], [.28, .28], [0, .13], [-.28, .28], [-.2, .141]], .042, steel, { bevel: .006 }), K.box(.62, .05, .07, dark, { at: [0, .72, 0], r: .01 }), K.box(.05, .5, .05, dark, { at: [0, .48, 0], r: .01 }), K.cyl(.06, .05, .26, dark, { at: [0, .84, 0], seg: 16 }), K.cyl(.045, .045, 1.35, yellow, { at: [0, 1.5, 0], seg: 16 }), K.ring(.1, .032, dark, { at: [0, 2.26, 0] }));
    tool.scale.setScalar(1.7); sh.add(tool);
    const wm = h_m('#3aa0e6', { rough: .08, op: .85 }), wells = [[2.7, 4.6, 1.2, .7], [1.5, 3.9, .8, .4], [3.1, 3.1, .5, .75]].map(([x, z, a, b]) => { const q = K.cyl(1, 1, .014, wm, { at: [x, .73, z] }); q.castShadow = false; q.renderOrder = 6; q.userData = { a, b }; return q; });
    const spl = K.spray({ n: 150, kind: 'water', from: j => [I[0] + (k.rand(j + .2) - .5) * 2.4, .74, I[1] + (k.rand(j + .6) - .5) * .8], dir: [0, 2.8, 0], spread: 1, life: .6, size: .055 }), mist = K.puff({ n: 10, from: [0, .8, -1], size: 4, life: 5, rise: .5, color: '#a9c4ea', opacity: .12 });
    s.world.put(pool, br.shards, lids, bars, edges, needles, cracks, rib, flow, gleam, sh, wells, spl, mist); return { world: s.world, s, pool, br, lids, bars, edges, needles, cracks, rib, flow, gleam, sh, tool, wells, spl, mist };
  },
  draw(o, t, d, k, K) {
    const lab = (s, at, a, b, dx, dy) => { if (t >= a && t < b) K.label(s, at, { p: k.clamp((t - a) / .2), dx, dy }); };
    o.s.life(t, 14); o.pool.level(h_Y.deep, t * .7); o.mist.tick(t + 5);
    const hit = 7.2, whole = t < hit, y0 = h_Y.deep - .018, y1 = y0 + .07, g = k.prog(t, 1.6, 3.5), w = h_HX * g, ct = r => hit + r * .05;
    // the lid closes in from both sides, needles first
    [-1, 1].forEach((sd, i) => { const a = sd < 0 ? -h_HX : h_HX - w, b = sd < 0 ? -h_HX + w : h_HX; h_set(o.lids[i], a, b, y0, y1, h_ZB, h_ZF); h_set(o.bars[i], a, b, y0 + .003, y1 - .003, h_ZF - .01, h_ZF + .016); if (!whole) o.lids[i].visible = o.bars[i].visible = false; });
    o.needles.refresh(i => { if (g < .02 || g > .97) return null; const sd = i % 2 ? 1 : -1, L = (.3 + .8 * k.rand(i)) * Math.min(1, (1 - g) * 5), x = sd < 0 ? -h_HX + w + L / 2 : h_HX - w - L / 2; return { at: [x, y1 - .02, -5.6 + (i >> 1) * .54], rot: [0, 0, sd < 0 ? -Math.PI / 2 : Math.PI / 2], s: [.1, L, 1.3] }; });
    o.br.shards.forEach(q => { const u = q.userData, c = k.prog(t, ct(u.r) + .12, ct(u.r) + 1, k.out), n = 1 / (1 + u.r * .2), sc = 1 - .05 * c; q.visible = !whole; q.scale.set(sc, 1, sc); q.position.set(u.cx, y0 + c * .014 * Math.sin(t * 2.2 + u.i) - c * .025 * n, u.cz); q.rotation.set((k.rand(u.i) - .5) * .08 * c * n + .008 * c * Math.sin(t * 2 + u.i), 0, (k.rand(u.i + 9) - .5) * .08 * c * n); });
    o.edges.forEach((q, i) => { const b = o.br.front[i], a = o.br.front[i + 1], c = k.prog(t, hit + .3 + i * .06, hit + 1.1 + i * .06, k.out) * .05; h_set(q, a + c, b - c, y0 + .003, y1 - .003, h_ZF - .01, h_ZF + .016); if (whole) q.visible = false; });
    // cracks race out from the shovel, then water wells up along them
    const seg = (n, wd, p, y) => { const S = o.br.segs[n], dx = S.q.x - S.p.x, dz = S.q.z - S.p.z; return { at: [S.p.x + dx * p / 2, y, S.p.z + dz * p / 2], rot: [0, -Math.atan2(dz, dx), 0], s: [(S.len + .02) * p, 1, wd] }; };
    o.cracks.refresh(n => { const T = ct(o.br.segs[n].r), p = k.prog(t, T, T + .1, k.linear); return p <= 0 ? null : seg(n, 1.4, p, .724); });
    o.rib.refresh(n => { const r = o.br.segs[n].r, T = ct(r) + .2, p = k.prog(t, T, T + 1.4, k.out); return p <= .01 ? null : seg(n, p * (.07 + .2 / (1 + r * .6)), 1, .717); });
    o.flow.refresh(i => { const u = (k.rand(i) + t * (.02 + .03 * k.rand(i + 5))) % 1; return { at: [-4.1 + 8.2 * u, .02 + k.rand(i + 9) * .52 + .025 * Math.sin(t * 1.5 + i), 6.01], s: [(.3 + .6 * k.rand(i + 3)) * Math.sin(u * 3.14), .02, .008] }; });
    o.gleam.refresh(i => { const u = (k.rand(i + 30) + t * (.03 + .03 * k.rand(i + 35))) % 1, f = Math.sin(u * 3.14); return { at: [-3.6 + 7.2 * u, .638, -5 + 10.2 * k.rand(i + 44) + .15 * Math.sin(t + i)], s: [(.25 + .4 * k.rand(i + 8)) * f, 1, .1 * f + .001] }; });
    // the shovel leans on the rail from outside, topples in handle first, slides over and slaps down flat
    const a = k.prog(t, 6.45, 6.85, k.in), b = k.prog(t, 6.85, 7.05, k.linear), s = k.lerp(k.lerp(1.607, .7, a), 0, b);
    const th0 = t < 6.85 ? k.lerp(.5 + .012 * Math.sin(t * 2.2) * (1 - a), 1.571 + Math.asin(.66 / 3.3), a) : 1.571 + Math.asin(.66 / (4 - s)), off = .085 + .04 * a;
    const px = 4.52 + off * Math.cos(th0) + s * Math.sin(th0), py = 1.37 + off * Math.sin(th0) - s * Math.cos(th0), cx = k.prog(t, 7.05, hit, k.out), cy = k.prog(t, 7.05, hit, k.in), sink = .02 * k.prog(t, 7.9, 9.4);
    o.sh.position.set(k.lerp(px, 4.2, cx), k.lerp(py, .742, cy) - sink, 4.6); o.sh.rotation.set(0, 0, k.lerp(th0, 1.558, cy)); o.tool.rotation.y = k.lerp(1.2, Math.PI / 2, a);
    o.wells.forEach((q, i) => { const p = k.prog(t, 7.5 + i * .25, 9.2 + i * .2, k.out), u = q.userData; q.visible = p > .01; q.scale.set(Math.max(.001, u.a * p), 1, Math.max(.001, u.b * p)); }); o.spl.tick(t - hit, 1.7);
    if (t < 1.65) K.shot([1.7, 11.4, 19.8], [1.7, 11.1, 19.3], [.1, -.1, 0], null, t / 1.65, { t });
    else if (t < 6.3) {
      K.shot([1.7, 2.7, 12.8], [.5, 1.8, 10.4], [.1, .45, 5.5], [0, .25, 5.5], (t - 1.65) / 4.65, { t });
      lab('THIN ICE', [.7, .69, 6.02], 3, 4.55, 80, -270);
      if (t > 4.6) K.arrow([-.7, 1.9, 5.6], [-.7, .84, 5.6], k.prog(t, 4.6, 5.3), '#9fe2ff', 20);
      lab('COLD', [-.7, 1.95, 5.6], 4.6, 6.3, 0, -80); lab('LIQUID WATER', [.3, .2, 6.02], 5.2, 6.3, 0, 170);
    } else if (t < 7.95) K.shot([1.6, 4.4, 13], [2, 3.5, 10.8], [2.7, 1.2, 4.6], [2.6, .85, 4.6], .08 * k.clamp((t - 6.3) / .8) + .92 * k.prog(t, 7.1, 7.75), { t, shake: t > hit && t < 7.6 ? .03 : 0 });
    else { K.shot([2, 3.5, 10.8], [1.7, 11.1, 19.3], [2.6, .85, 4.6], [.1, -.1, 0], k.prog(t, 7.95, 9.5), { t }); lab('STILL A POND', [0, .7, 3], 8.55, d + 1, 0, -300); }
  }
};

window.SCENES[3] = {
  build(K, k) {
    const s = h_site(K, k, { sheet: true, boards: true, sand: true, pipes: true, chiller: true }), pool = h_pool(K), men = [0, 1].map(i => h_crew(K, i)), I = [2.8, 4.6];
    s.world.put(K.box(80, .3, 20, 'grass', { color: '#9c9870', mat: { world: true }, at: [0, -3.15, 16.04], r: 0 }), K.many(420, K.cone(.018, .09, 'matte', { seg: 4, color: '#6f7a3e' }), i => ({ at: [(k.rand(i + .2) - .5) * 24, -2.96, 6.3 + k.rand(i + .7) * 11], rot: [0, k.rand(i + 8) * 6, 0], s: .6 + k.rand(i + 2) * .8 })));
    s.world.children.forEach(q => { if (q.isInstancedMesh && q.count === 9000) { q.material.color.set('#66763a'); q.scale.y = .5; } });
    const lid = h_m('#cdeeff', { rough: .12, op: .55 });
    // the same shards the shovel made
    const shatter = m => {
      const cor = (x, z) => (Math.atan2(z - I[1], x - I[0]) + 6.283185) % 6.283185, A = [cor(h_HX, h_ZF), 1.4, 2.2, 2.6, 2.8, cor(-h_HX, h_ZF), 3.35, 3.75, cor(-h_HX, h_ZB), 4.42, 4.65, cor(h_HX, h_ZB), 5.5, 6.2], Q = [0, .7, 1.7, 3.3, 5.6, 99], n = A.length;
      const P = A.map((a, i) => Q.map((q, j) => { if (!j) return { x: I[0], z: I[1] }; const c = Math.cos(a), e = Math.sin(a), B = Math.min(((c > 0 ? h_HX : -h_HX) - I[0]) / c, ((e > 0 ? h_ZF : h_ZB) - I[1]) / e), r = q * (.8 + .4 * k.rand(i * 7 + j)); if (r > .85 * B) return { x: I[0] + c * B, z: I[1] + e * B, b: 1 }; const a2 = a + (k.rand(i * 3 + j * 11) - .5) * .14; return { x: I[0] + Math.cos(a2) * r, z: I[1] + Math.sin(a2) * r }; }));
      const same = (p, q) => Math.hypot(p.x - q.x, p.z - q.z) < 1e-4, mids = (p, q, sd) => (same(p, q) || (p.b && q.b) ? [] : [1 / 3, 2 / 3].map((u, w) => { const f = (k.rand(sd + w * 17) - .5) * .2; return { x: k.lerp(p.x, q.x, u) - (q.z - p.z) * f, z: k.lerp(p.z, q.z, u) + (q.x - p.x) * f }; }));
      const ring = (i, j) => mids(P[i][j], P[(i + 1) % n][j], i * 13 + j * 5 + 300), ray = (i, j) => mids(P[i][j], P[i][j + 1], i * 17 + j * 3 + 600), out = [];
      for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) {
        const i1 = (i + 1) % n, poly = [P[i][j], ...ring(i, j), P[i1][j], ...ray(i1, j), P[i1][j + 1], ...ring(i, j + 1).reverse(), P[i][j + 1], ...ray(i, j).reverse()].filter((v, w, L) => !same(v, L[(w + 1) % L.length]));
        if (poly.length < 3) continue; let ar = 0; poly.forEach((v, w) => { const u = poly[(w + 1) % poly.length]; ar += v.x * u.z - u.x * v.z; }); if (Math.abs(ar) < .03) continue;
        const cx = poly.reduce((u, v) => u + v.x, 0) / poly.length, cz = poly.reduce((u, v) => u + v.z, 0) / poly.length, geo = new THREE.ExtrudeGeometry(new THREE.Shape(poly.map(v => new THREE.Vector2(v.x - cx, -(v.z - cz)))), { depth: .07, bevelEnabled: false }); geo.rotateX(-Math.PI / 2);
        const q = new THREE.Mesh(geo, m); q.receiveShadow = true; q.renderOrder = 4; q.userData = { cx, cz, i: i * 5 + j }; out.push(q);
      }
      return out;
    };
    const shards = shatter(lid); s.sand.material.color.set('#9aa6ad'); s.frost.visible = false;
    // continuous rime over the upper side of each pipe, laid in touching lengths
    const fg = new THREE.CylinderGeometry(1, 1, 1, 14, 6, true, Math.PI - 1.45, 2.9), fp = fg.attributes.position;
    for (let i = 0; i < fp.count; i++) { const x = fp.getX(i), y = fp.getY(i), z = fp.getZ(i), n = .121 + .007 * Math.sin(x * 9 + y * 12) + .005 * Math.sin(z * 14 + y * 25); fp.setX(i, x * n); fp.setZ(i, z * n); } fg.computeVertexNormals();
    const rime = K.many(440, new THREE.Mesh(fg, h_m('#eef8fe', { rough: 1, double: true, em: '#dff2ff', ei: .12 })), () => null), haze = K.many(440, new THREE.Mesh(fg, h_m('#e2f3fd', { rough: 1, double: true, op: .42 })), () => null); rime.castShadow = haze.castShadow = false; haze.renderOrder = 2;
    const core = K.many(66, new THREE.Mesh(new THREE.CylinderGeometry(.14, .14, 1, 18), h_m('#35b6ff', { op: .9, em: '#1f9dff', ei: 1.1 })), () => null), glow = K.many(66, new THREE.Mesh(new THREE.CylinderGeometry(.165, .165, 1, 18), h_m('#6fcfff', { op: .32, em: '#3fb4ff', ei: .9 })), () => null);
    core.renderOrder = 4; glow.renderOrder = 5; core.castShadow = glow.castShadow = false;
    const rig = K.group(h_rod(K, [-.7, 1.75, -1.1], [0, 3.6, 0], .03), h_rod(K, [.7, 1.75, -1.1], [0, 3.6, 0], .03), h_rod(K, [-.7, 1.75, 1.1], [0, 3.6, 0], .03), h_rod(K, [.7, 1.75, 1.1], [0, 3.6, 0], .03), K.ring(.16, .05, 'metal', { color: h_YEL, at: [0, 3.68, 0] }), K.cyl(.04, .04, 24, 'metal', { color: '#333', at: [0, 15.8, 0], seg: 10 }));
    const dust = K.puff({ n: 14, from: [-6.3, .1, -3.6], size: 2.3, life: 1 }), pdust = K.puff({ n: 12, from: [0, .1, -5], size: 1.8, life: .8, color: '#d8dde0', opacity: .5 });
    men[0].position.set(5.5, 0, 2.2); men[1].position.set(5.5, 0, -3); men.forEach(m => { m.rotation.y = -Math.PI / 2; });
    s.world.put(pool, shards, men, rime, haze, core, glow, rig, dust, pdust); return { world: s.world, s, pool, shards, men, rime, haze, core, glow, rig, dust, pdust };
  },
  draw(o, t, d, k, K) {
    const lab = (s, at, a, b, dx, dy) => { if (t >= a && t < b) K.label(s, at, { p: k.clamp((t - a) / .2), dx, dy }); };
    o.s.life(t, 2); const lv = k.lerp(h_Y.deep, h_Y.sheet, k.prog(t, 1.8, 2.75)); o.pool.level(lv, t * 1.4);
    const melt = (1 - .4 * k.prog(t, -.5, 1.9, k.linear)) * (1 - k.prog(t, 1.9, 2.65));
    o.shards.forEach(q => { const u = q.userData, sc = .95 * melt; q.visible = sc > .02; q.scale.set(Math.max(.001, sc), 1, Math.max(.001, sc)); q.position.set(u.cx + .05 * Math.sin(t * 1.3 + u.i), lv - .018 + .015 * Math.sin(t * 2.4 + u.i), u.cz); q.rotation.set(.025 * Math.sin(t * 2 + u.i), 0, .025 * Math.cos(t * 1.8 + u.i * 2)); });
    const cy = 9 * (1 - k.prog(t, 2.35, 3.05, k.out)), up = 14 * k.prog(t, 3.5, 4.8, k.in); o.s.chill.position.y = cy; o.s.chill.visible = t > 2.3; o.rig.visible = t > 2.3 && t < 4.9; o.rig.position.set(-6.3, cy + up, -4.6); o.s.chill.spin(Math.max(0, t - 5.4)); o.dust.tick(t - 3, 1);
    h_set(o.s.sand, -h_HX, k.lerp(-h_HX, h_HX, k.prog(t, 2.8, 3.5)), h_Y.sheet, h_Y.sand, h_ZB, h_ZF + .002);
    // header lands first, then every pipe runs out from it along the floor
    o.s.head.visible = t > 3.5; o.s.head.position.y = 5 * (1 - k.prog(t, 3.5, 4.1, k.in)); o.pdust.tick(t - 4.1, .9);
    const run = i => k.prog(t, 4.2 + i * .047, 4.95 + i * .047, k.out);
    o.s.pipes.refresh(i => { const p = run(i); return p < .01 ? null : { at: [h_px(i), h_Y.pipe, -5.4 + 5.71 * p], rot: [Math.PI / 2, 0, 0], s: [1, p, 1] }; });
    o.s.cores.refresh(i => { const p = run(i); return p < .01 ? null : { at: [h_px(i), h_Y.pipe, -5.395 + 11.42 * p], rot: [Math.PI / 2, 0, 0] }; });
    // cold waves: always from the chiller side towards the open front
    const wave = (len, soft) => n => { const i = n % 22, u = (t - 6 - i * .045) * .36 - Math.floor(n / 22) * .45; if (u <= 0 || u >= 1) return null; const e = Math.min(1, Math.min(u, 1 - u) * soft), L = len * e; return { at: [h_px(i), h_Y.pipe, k.lerp(-5.3 + L / 2, 6 - L / 2, u)], rot: [Math.PI / 2, 0, 0], s: [1, Math.max(.01, L), 1] }; };
    o.core.refresh(wave(1.1, 9)); o.glow.refresh(wave(2.3, 7));
    // frost creeps from the header end, with a thin haze just ahead of it
    const fr = k.prog(t, 6.5, 9.5, k.linear), coat = f => n => { const i = n % 22, j = Math.floor(n / 22), a = k.clamp(f * 21.5 - k.rand(i) * 1.5 - j); return a <= 0 ? null : { at: [h_px(i), h_Y.pipe, -5.4 + (j + a / 2) * .565], rot: [Math.PI / 2, 0, 0], s: [1, a * .565, 1] }; };
    o.rime.refresh(coat(fr)); o.haze.refresh(coat(fr > 0 ? fr + .07 : 0));
    const busy = t > 3.6 && t < 6; o.men.forEach((m, i) => m.pose({ armL: busy ? 1.3 + .2 * Math.sin(t * 7 + i) : .15, armR: busy ? 1.3 + .2 * Math.cos(t * 7 + i) : .15 + .1 * Math.sin(t * 3) }));
    if (t < 4.2) { K.shot([1.5, 10.5, 18.4], [1.6, 10.9, 18.9], [-.55, -.1, 0], null, t / 4.2, { t }); lab('CHILLER', [-6, 1.8, -4.2], 3.05, 4.2, 130, -150); }
    else if (t < 6) K.shot([1.6, 10.9, 18.9], [1.4, 10.3, 18.3], [-.55, -.1, 0], null, (t - 4.2) / 1.8, { t });
    else { K.shot([-1.8, 4.8, 12.4], [-1, 4, 11.8], [.1, 0, 2.6], [.1, -.1, 2.2], (t - 6) / (d - 6), { t }); lab('COLD LIQUID', [h_px(11), .18, 5], 6.4, 8.2, 60, -290); lab('FROST', [h_px(12), .18, 1.4], 8.25, d + 1, 90, -280); }
  }
};

window.SCENES[4] = {
  build(K, k) {
    const s = h_site(K, k, { sheet: true, boards: true, sand: true, pipes: true, chiller: true }), gan = h_gantry(K, k), st = { z: 0 };
    s.world.put(K.box(80, .3, 20, 'grass', { color: '#9c9870', mat: { world: true }, at: [0, -3.15, 16.04], r: 0 }), K.many(420, K.cone(.018, .09, 'matte', { seg: 4, color: '#6f7a3e' }), i => ({ at: [(k.rand(i + .2) - .5) * 24, -2.96, 6.3 + k.rand(i + .7) * 11], rot: [0, k.rand(i + 8) * 6, 0], s: .6 + k.rand(i + 2) * .8 })));
    s.world.children.forEach(q => { if (q.isInstancedMesh && q.count === 9000) { q.material.color.set('#66763a'); q.scale.y = .5; } });
    s.frost.visible = false;
    // the same rime as before; it fades as the coats cover it
    const fg = new THREE.CylinderGeometry(1, 1, 1, 14, 6, true, Math.PI - 1.45, 2.9), fp = fg.attributes.position;
    for (let i = 0; i < fp.count; i++) { const x = fp.getX(i), y = fp.getY(i), z = fp.getZ(i), n = .121 + .007 * Math.sin(x * 9 + y * 12) + .005 * Math.sin(z * 14 + y * 25); fp.setX(i, x * n); fp.setZ(i, z * n); } fg.computeVertexNormals();
    const rimeM = h_m('#eef8fe', { rough: 1, double: true, op: 1, em: '#dff2ff', ei: .12 }), rime = K.many(440, new THREE.Mesh(fg, rimeM), n => ({ at: [h_px(n % 22), h_Y.pipe, -5.4 + (Math.floor(n / 22) + .5) * .565], rot: [Math.PI / 2, 0, 0], s: [1, .565, 1] })); rime.castShadow = false; rime.renderOrder = 1;
    const shine = m => { m.envMap = s.world.environment; m.envMapIntensity = 1.8; return m; };
    const pane = (w, l, color, f, ro, n = 12) => { const g = new THREE.PlaneGeometry(w, l, n, n), uv = g.attributes.uv, c = new Float32Array(uv.count * 4); for (let i = 0; i < uv.count; i++) c.set([1, 1, 1, f(uv.getX(i), uv.getY(i))], i * 4); g.setAttribute('color', new THREE.BufferAttribute(c, 4)); g.rotateX(-Math.PI / 2); const q = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, vertexColors: true, transparent: true, depthWrite: false, toneMapped: false })); q.renderOrder = ro; return q; };
    // five coats: tinted body, edge face, white top line, and a tide line on the boards
    const wl = h_m('#1f78b8', { rough: .5 }), coats = [0, 1, 2, 3, 4].map(i => ({ body: h_unit(shine(h_m('#a9dcf2', { rough: .05, op: .14 })), 3 + i), face: h_unit(h_m('#63b9e6', { rough: .12, op: .7 }), 9 + i), line: h_unit(h_m('#ffffff', { rough: .5, em: '#ffffff', ei: .4 })), w: [h_unit(wl), h_unit(wl), h_unit(wl)] }));
    // sheen lying on the newest frozen surface
    const skin = pane(8.7, 11.85, '#eefaff', (u, v) => .1 + .2 * v * v + .42 * Math.pow(Math.max(0, Math.sin((u * .9 + v * .55) * 11)), 8), 15, 44);
    const curtain = h_unit(h_m('#5fb4ee', { rough: .1, op: .5 }), 18), drops = K.spray({ n: 200, kind: 'water', from: j => [(k.rand(j + .3) - .5) * 8.3, .95, st.z], dir: [0, -.6, 0], spread: .5, life: .34, size: .045 });
    // cast-iron test weight: rimmed drum, neck, lifting eye, raised "3T" plate
    const iron = '#454c54', bar = (x, y, w, h) => K.box(w, h, .03, 'paint', { color: h_YEL, at: [x, y, .478], r: .004 });
    const block = K.group(K.lathe([[0, 0], [.43, 0], [.46, .03], [.46, .1], [.44, .12], [.44, .56], [.46, .58], [.46, .65], [.43, .68], [.34, .68], [.33, .64], [.18, .64], [.14, .7], [.13, .78], [.17, .82], [.17, .86], [0, .88]], 'paint', { color: iron }), K.cyl(.448, .448, .07, 'paint', { color: h_YEL, at: [0, .18, 0] }), K.ring(.13, .04, 'steel', { color: '#aeb6bd', at: [0, 1, 0] }), K.box(.46, .28, .1, 'paint', { color: '#2c3137', at: [0, .42, .42], r: .015 }), bar(-.1, .5, .12, .026), bar(-.1, .42, .12, .026), bar(-.1, .34, .12, .026), bar(-.052, .42, .026, .186), bar(.1, .5, .15, .026), bar(.1, .42, .03, .186));
    block.rotation.y = .16;
    const hook = K.group(h_rod(K, [0, .3, 0], [0, 18, 0], .03, 'metal', '#2b2e33'), K.box(.2, .26, .14, 'paint', { color: h_YEL, at: [0, .24, 0] }), K.ring(.09, .03, 'metal', { color: '#2b2e33', at: [0, .05, 0], arc: 4.8, rot: [0, Math.PI / 2, 1.9] }));
    // one soft contact shadow
    const cg = new THREE.RingGeometry(.001, 1, 56, 24), cp = cg.attributes.position, cc = new Float32Array(cp.count * 4); for (let i = 0; i < cp.count; i++) cc.set([1, 1, 1, Math.pow(k.clamp((1 - Math.hypot(cp.getX(i), cp.getY(i))) / .36), 1.6)], i * 4); cg.setAttribute('color', new THREE.BufferAttribute(cc, 4)); cg.rotateX(-Math.PI / 2);
    const contact = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ color: '#28506a', vertexColors: true, transparent: true, depthWrite: false })); contact.renderOrder = 16; contact.position.set(1.08, .307, 3.72);
    const man = h_crew(K, 0); man.position.set(5.6, 0, 1); man.rotation.y = -Math.PI / 2;
    s.world.put(rime, gan, coats.flatMap(c => [c.body, c.face, c.line, ...c.w]), skin, curtain, drops, block, hook, contact, man);
    return { world: s.world, s, rime, rimeM, gan, coats, skin, curtain, drops, block, hook, contact, man, st };
  },
  draw(o, t, d, k, K) {
    const lab = (s, at, a, b, dx, dy) => { if (t >= a && t < b) K.label(s, at, { p: k.clamp((t - a) / .2), dx, dy }); };
    o.s.life(t, 30); o.s.chill.spin(t);
    const P = [[1.8, 3], [4.15, 4.9], [5.4, 5.88], [5.93, 6.38], [6.43, 6.83]], TH = .07, B = -5.3, F = 5.55;
    let z = k.lerp(-1.5, F, k.prog(t, -.5, 1.5)); P.forEach(([a, b], i) => { if (t >= a) z = i % 2 ? k.lerp(B, F, k.prog(t, a, b)) : k.lerp(F, B, k.prog(t, a, b)); });
    o.gan.position.set(0, 0, z); o.st.z = z; let top = h_Y.sand, on = false, lvl = h_Y.sand, sk = 0, count = 0; const blue = h_col(h_BLU), ice = h_col('#a9dcf2');
    o.coats.forEach((c, i) => {
      const [a, b] = P[i], y0 = h_Y.sand + i * TH, y1 = y0 + TH, go = t >= a, done = t >= b, odd = i % 2, wet = 1 - k.prog(t, b + .05, b + .4), iceF = h_col(odd ? '#b9e6fa' : '#3f9fd8');
      const z1 = !go ? 0 : done || odd ? h_ZB : z, z2 = !go ? 0 : done || !odd ? h_ZF : z, fr = go && (done || !odd), bk = go && (done || odd);
      h_set(c.body, -h_HX, h_HX, y0 + .001, y1, z1, z2); h_set(c.face, -h_HX, h_HX, y0, fr ? y1 : y0, h_ZF, h_ZF + .012); h_set(c.line, -h_HX, h_HX, y1 - .014, fr ? y1 : y1 - .014, h_ZF, h_ZF + .018);
      h_set(c.w[0], -h_HX, -h_HX + .014, y1 - .012, y1 + .006, z1, z2); h_set(c.w[1], h_HX - .014, h_HX, y1 - .012, y1 + .006, z1, z2); h_set(c.w[2], -h_HX, h_HX, y1 - .012, bk ? y1 + .006 : y1 - .012, h_ZB, h_ZB + .014);
      c.body.material.color.copy(ice).lerp(blue, wet); c.body.material.opacity = k.lerp(.15, .7, wet); c.face.material.color.copy(iceF).lerp(blue, wet); c.face.material.opacity = k.lerp(.78, .92, wet);
      if (go) { top = y1; count = i + 1; } if (go && !done) on = true; if (done) { lvl = y1; sk = (i ? .5 : 0) + (i ? .5 : 1) * k.prog(t, b + .05, b + .45); }
    });
    o.skin.visible = sk > .01; o.skin.position.set(0, lvl + .003, .075); o.skin.material.opacity = sk * k.lerp(.6, 1, k.prog(t, 6.8, 7.3));
    const fade = 1 - .35 * k.prog(t, 2.2, 3.4) - .4 * k.prog(t, 4.3, 5.2) - .25 * k.prog(t, 5.2, 6); o.rime.visible = fade > .01; o.rimeM.opacity = Math.max(0, fade);
    o.s.sand.material.color.set('#9aa6ad').lerp(h_col('#3f4c57'), k.prog(t, 2, 6.6, k.linear));
    h_set(o.curtain, -4.15, 4.15, top, on ? .95 : top, z - .03, z + .03); o.drops.visible = on; o.drops.tick(t + 1);
    // the weight lands, the hook drops slack, slips out of the eye and leaves
    const T = 7.5, by = 7 * (1 - k.prog(t, 6.88, T, k.linear)), base = .301 + by, vis = t > 6.86, slack = k.prog(t, T, 7.65), out = k.prog(t, 7.65, 7.9), away = 11 * k.prog(t, 7.85, 8.5, k.in);
    o.block.visible = vis; o.block.position.set(1.1, base, 3.7); o.hook.visible = vis && t < 8.5; o.hook.position.set(1.1, base + 1.1 - .05 * slack + away, 3.7 + .28 * out);
    const near = k.clamp(1 - by / 1.6); o.contact.visible = near > .01; o.contact.material.opacity = .42 * near; const cs = .72 * (1.5 - .5 * near); o.contact.scale.set(cs, 1, cs);
    o.man.pose({ armR: .8 + .1 * Math.sin(t * 3), armL: .2 });
    if (t < 2.2) K.shot([1.6, 10.9, 18.9], [1.5, 10.5, 18.4], [-.55, -.1, 0], null, t / 2.2, { t });
    else if (t < 5.35) {
      K.shot([1.8, 2.3, 10.9], [1, 1.8, 9.7], [.1, .2, 5.2], [0, .1, 5.2], (t - 2.2) / 3.15, { t });
      lab('ONE THIN COAT', [.3, .02, 6.03], 2.7, 4.1, 0, -280); lab('TWO COATS', [.3, .08, 6.03], 4.25, 5.35, 0, -280);
    } else {
      K.shot([3, 3.3, 11.6], [2, 2.7, 10.4], [.4, .55, 4.7], [.4, .5, 4.7], (t - 5.35) / (d - 5.35), { t, shake: t > T && t < 7.75 ? .02 : 0 });
      if (t < 7) K.label(['', 'ONE COAT', 'TWO COATS', 'THREE COATS', 'FOUR COATS', 'FIVE COATS'][count], [-.4, top - .02, 6.03], { p: k.clamp((t - 5.35) / .2), dx: 0, dy: -250 });
      lab('SOLID ICE', [-.5, .31, 5], 7.5, d + 1, 0, -210); lab('3 TONNES', [1.1, 1.05, 3.7], 7.6, d + 1, 0, -210);
    }
  }
};

window.SCENES[5] = {
  build(K, k) {
    const s = h_site(K, k, { sun: 80, sheet: true, boards: true, sand: true, pipes: true, chiller: true, clear: true, white: true, top: true }), CL = .3, WH = .42;
    s.world.put(K.box(80, .3, 20, 'grass', { color: '#9c9870', mat: { world: true }, at: [0, -3.15, 16.04], r: 0 }), K.many(420, K.cone(.018, .09, 'matte', { seg: 4, color: '#6f7a3e' }), i => ({ at: [(k.rand(i + .2) - .5) * 24, -2.96, 6.3 + k.rand(i + .7) * 11], rot: [0, k.rand(i + 8) * 6, 0], s: .6 + k.rand(i + 2) * .8 })));
    s.world.children.forEach(q => { if (q.isInstancedMesh && q.count === 9000) { q.material.color.set('#66763a'); q.scale.y = .5; } });
    s.frost.visible = false; s.sand.material.color.set('#26221f'); s.pipes.material = h_m('#17539e', { rough: .35, em: '#0a49b8', ei: .4 });
    s.clear.material.opacity = .14; s.clearF.material.color.set('#7cc3e6'); s.clearF.material.opacity = .36; s.topF.material.color.set('#3d9edc'); s.topF.material.opacity = .92; s.topF.material.emissive.set('#1f7fd0');
    h_set(s.clear, -h_HX, h_HX, h_Y.sand, CL, h_ZB, h_ZF); h_set(s.clearF, -h_HX, h_HX, h_Y.sand, CL, h_ZF, h_ZF + .012);
    const ends = K.many(22, new THREE.Mesh(new THREE.TorusGeometry(.105, .016, 8, 28), new THREE.MeshBasicMaterial({ color: '#4fb4ff', toneMapped: false })), i => ({ at: [h_px(i), h_Y.pipe, 6.03] })); ends.castShadow = false;
    // orange heat at pipe-centre height, so it only shows in the gaps between the pipes
    const wg = new THREE.PlaneGeometry(8.7, 11.85, 48, 32).rotateX(-Math.PI / 2), wc = new THREE.BufferAttribute(new Float32Array(wg.attributes.position.count * 4), 4); wg.setAttribute('color', wc);
    const warm = new THREE.Mesh(wg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false })); warm.position.set(0, .05, .075); warm.renderOrder = 1;
    const warmF = h_unit(new THREE.MeshBasicMaterial({ color: '#ff7a14', transparent: true, opacity: 0, depthWrite: false, toneMapped: false }), 5);
    // soft light ribbons: alpha fades to nothing at both sides and along the length
    const rg = new THREE.PlaneGeometry(1, 1, 14, 10), rp = rg.attributes.position, rc = new Float32Array(rp.count * 4); for (let i = 0; i < rp.count; i++) rc.set([1, 1, 1, Math.pow(Math.cos(rp.getX(i) * Math.PI), 2) * Math.pow(Math.max(0, .5 - rp.getY(i)), .8)], i * 4); rg.setAttribute('color', new THREE.BufferAttribute(rc, 4));
    const rm = color => new THREE.MeshBasicMaterial({ color, vertexColors: true, transparent: true, opacity: .2, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide }), hm = rm('#ffcf4a'), cm = rm('#fff0b0'), bm = rm('#ffe08a'), rib = m => { const q = new THREE.Mesh(rg, m); q.frustumCulled = false; q.renderOrder = 12; return q; };
    const rays = [4, 11, 17].map((i, n) => ({ x: h_px(i) + .195, z: 4.4, a: rib(hm), b: rib(cm), r: n === 1 ? null : rib(bm) }));
    const place = (q, A, B, w) => { const a = h_vec(A), b = h_vec(B), y = b.clone().sub(a), L = Math.max(1e-3, y.length()); y.divideScalar(L); const x = y.clone().cross(new THREE.Vector3(.12, .35, .93)).normalize(), z = x.clone().cross(y); q.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); q.scale.set(w, L, 1); q.position.copy(a.add(b).multiplyScalar(.5)); };
    // softened ice: flat irregular stains level with the surface, darker and mottled, edges fading to nothing
    const blot = seed => {
      const g = new THREE.RingGeometry(.001, 1, 64, 12), p = g.attributes.position, c = new Float32Array(p.count * 4);
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y), a = Math.atan2(y, x), q = 1 + .2 * Math.sin(a * 2 + seed) + .13 * Math.sin(a * 3 + seed * 2.1) + .08 * Math.sin(a * 7 + seed), m = .82 + .18 * Math.sin(x * 9 + seed) * Math.cos(y * 11 - seed); c.set([m, m, m, Math.pow(k.clamp((1 - r) / .3), 1.2)], i * 4); p.setXYZ(i, x * q, 0, -y * q); }
      g.setAttribute('color', new THREE.BufferAttribute(c, 4)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(p.count * 3).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); return g;
    };
    const wetM = h_m('#557b90', { rough: .5, op: .82, double: true }), dentM = h_m('#a9c4d2', { rough: .6, op: .7, double: true }); wetM.vertexColors = dentM.vertexColors = true;
    const D = [[-1.2, 5.3, .85, .5], [1.7, 5.3, .75, .48], [.3, 3.2, 1.1, .65], [-2.9, 2.6, .85, .7], [2.9, 2.6, .85, .65], [-1.2, -.4, 1.3, .85], [1.9, -2, 1.3, .85]], bl = D.map((_, i) => blot(i * 1.7 + .6));
    const soft = D.map(([x, , ], i) => { const q = new THREE.Mesh(bl[i], wetM); q.renderOrder = 6; q.position.set(x, CL + .002, D[i][1]); return q; }), dents = D.map(([x, z], i) => { const q = new THREE.Mesh(bl[i], dentM); q.renderOrder = 7; q.position.set(x, WH + .003, z); return q; });
    const dm = h_m('#2f9fe8', { rough: .05, em: '#1f7fd0', ei: .25 }), drip = K.many(10, K.box(1, 1, 1, dm, { r: 0 }), () => null), bead = K.many(10, K.ball(.026, dm), () => null); drip.castShadow = bead.castShadow = false;
    // three divider lines on the cut edge; a pair turns yellow to pick out the band being named
    const lines = [0, 1, 2].map(() => h_unit(h_m('#1d4f72', { rough: .7 })));
    const boom = K.group(K.box(.2, .18, 11.5, 'paint', { color: h_YEL, at: [0, 1.82, -.2] }), K.cyl(.06, .06, 10.9, 'metal', { color: h_BLK, at: [0, 1.05, -.3], rot: [Math.PI / 2, 0, 0] }), K.box(.5, .4, .16, 'paint', { color: h_YEL, at: [0, 1.65, -5.93] }), ...[-.18, .18].map(x => K.cyl(.09, .09, .16, 'rubber', { color: '#222', at: [x, 1.46, -5.93], rot: [Math.PI / 2, 0, 0] })), ...[-5, -2.4, .2, 2.8, 4.9].map(z => K.cyl(.035, .035, .78, 'metal', { color: '#555b62', at: [0, 1.43, z] })), K.many(24, K.cone(.06, .13, 'metal', { color: '#aeb5bb', seg: 12 }), i => ({ at: [0, .97, -5.5 + i * .455] })));
    const leg = K.group(K.box(.12, 1.25, .12, 'paint', { color: h_YEL, at: [0, .85, 5.45] }), K.box(.7, .1, .12, 'paint', { color: '#2a2b2e', at: [0, .27, 5.45] }), ...[-.28, .28].map(x => K.cyl(.15, .15, .12, 'rubber', { color: '#222', at: [x, .15, 5.45], rot: [Math.PI / 2, 0, 0] }))); boom.add(leg);
    const cw = h_unit(h_m('#ffffff', { op: .7, em: '#ffffff', ei: .15 }), 10), st = { x: 0 }, drops = K.spray({ n: 180, kind: 'water', from: j => [st.x, .95, (k.rand(j + .3) - .52) * 10.8], dir: [0, -.6, 0], spread: .5, life: .3, size: .045 });
    // solid dark plates that sit behind the two band labels
    const flat = (color, ro) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); q.renderOrder = ro; q.frustumCulled = false; return q; };
    const plates = [0, 1].map(() => { const a = flat('#061525', 60), b = flat('#12395c', 61); a.scale.set(1, 1, 1); b.scale.set(.975, .88, 1); return K.group(a, b); });
    s.world.put(ends, warm, warmF, rays.flatMap(r => (r.r ? [r.a, r.b, r.r] : [r.a, r.b])), soft, dents, drip, bead, lines, boom, cw, drops, plates); return { world: s.world, s, warm, wc, warmF, hm, cm, bm, rays, place, soft, dents, dentM, drip, bead, lines, boom, leg, cw, drops, st, D, plates };
  },
  draw(o, t, d, k, K) {
    const lab = (s, at, a, b, dx, dy) => { if (t >= a && t < b) K.label(s, at, { p: k.clamp((t - a) / .2), dx, dy }); };
    o.s.life(t, 18); o.s.chill.spin(t); const CL = .3, WH = .42, TP = .54;
    const a = k.prog(t, 6.15, 6.95), c = k.prog(t, 7.35, 8.05), xb = t < 7.1 ? k.lerp(-4.1, 4.1, a) : k.lerp(4.1, -4.1, c), on1 = a > 0 && a < 1, on2 = c > 0 && c < 1; o.boom.position.x = xb; o.st.x = xb; o.leg.position.y = t < 7.1 ? CL : WH;
    const wx = a <= 0 ? -h_HX : a >= 1 ? h_HX : xb; h_set(o.s.white, -h_HX, wx, CL + .002, WH, h_ZB, h_ZF + .008);
    const tx = c <= 0 ? h_HX : c >= 1 ? -h_HX : xb; h_set(o.s.top, tx, h_HX, WH + .003, TP, h_ZB, h_ZF); h_set(o.s.topF, tx, h_HX, WH, TP, h_ZF, h_ZF + .012);
    const n1 = t >= 7.1 && t < 7.6, n2 = t >= 7.6, pulse = .5 + .5 * Math.sin((t - 7.6) * 5);
    o.lines.forEach((q, i) => { const y = [CL, WH, TP][i], hot = (n1 && i < 2) || (n2 && i > 0), e = hot ? .009 : .006; h_set(q, i === 2 ? tx : -h_HX, i === 2 ? h_HX : wx, y - e, y + (i === 2 ? .003 : e), h_ZF, h_ZF + .024); q.material.color.set(hot ? h_YEL : '#1d4f72'); q.material.emissive.set(hot ? '#ffb000' : '#000000'); q.material.emissiveIntensity = .5; });
    o.s.white.material.emissiveIntensity = n1 ? .55 : .35; o.s.topF.material.emissiveIntensity = n2 ? .15 + .25 * pulse : .1;
    h_set(o.cw, xb - .03, xb + .03, CL, on1 || on2 ? .95 : CL, -5.6, 5.3); o.cw.material.color.set(on2 ? '#6fbdf0' : '#ffffff'); o.drops.visible = on1 || on2; o.drops.tick(t + 1);
    // sunlight: comes down through the clear ice; once painted, only a faint short bounce
    const V = [.659, .743, .116], dim = 1 - .72 * k.prog(t, 6.3, 7.1); o.hm.opacity = .24 * dim * (.94 + .06 * Math.sin(t * 2)); o.cm.opacity = .34 * dim; o.bm.opacity = .3;
    o.rays.forEach((r, i) => {
      const hit = wx > r.x, y = hit ? WH + .005 : h_Y.sand + .01, g = k.prog(t, -.6 + i * .1, .85 + i * .1, k.linear), at = l => [r.x + V[0] * l, y + V[1] * l, r.z + V[2] * l], lo = 9 * (1 - g);
      r.a.visible = r.b.visible = g > .02; o.place(r.a, at(lo), at(9.02), 1); o.place(r.b, at(lo), at(9.02), .36);
      if (r.r) { const b = hit ? k.clamp((wx - r.x) / 1.4) : 0, L = 1.25 * b; r.r.visible = b > .02; o.place(r.r, [r.x, TP + .01, r.z], [r.x - V[0] * L, TP + .01 + V[1] * L, r.z + V[2] * L], .55); }
    });
    // the base heats up from where the sun lands
    const w = k.prog(t, 1.1, 3.1), cool = 1 - k.prog(t, 6.5, 7.6), R = .4 + 4.6 * w, wp = o.warm.geometry.attributes.position, hot = h_col('#ffb02e'), red = h_col('#ff5a08');
    for (let i = 0; i < wp.count; i++) { const x = wp.getX(i), z = wp.getZ(i) + .075; let m = 0; o.rays.forEach(r => { m = Math.max(m, 1 - Math.hypot(x - r.x, (z - r.z) * .8) / R); }); m = k.clamp(m); const q = red.clone().lerp(hot, m * m); o.wc.setXYZW(i, q.r, q.g, q.b, k.clamp(m * 2.2) * k.clamp(w * 5)); }
    o.wc.needsUpdate = true; o.warm.visible = w * cool > .01; o.warm.material.opacity = .92 * cool * (.94 + .06 * Math.sin(t * 3)); const hw = .3 + 4.1 * k.prog(t, 1.5, 3.1);
    h_set(o.warmF, Math.max(-h_HX, .39 - hw), Math.min(h_HX, .39 + hw), h_Y.sand, h_Y.sand + .13, h_ZF, h_ZF + .014); o.warmF.visible = w * cool > .01; o.warmF.material.opacity = .85 * w * cool;
    // the ice above goes dull and wet, and drips over the cut edge
    const P = i => k.prog(t, 2.9 + i * .1, 4.1 + i * .1, k.out);
    o.soft.forEach((q, i) => { const p = P(i), [x, , A, B] = o.D[i]; q.visible = p > .01 && wx < x + .3; q.scale.set(Math.max(.001, A * p), 1, Math.max(.001, B * p)); });
    const run = i => { const left = 1 - k.prog(t, 6.1, 6.7), g = k.prog(t, 3.3 + k.rand(i) * .5, 4.6 + k.rand(i + 5) * 1.1, k.out); return { x: (i % 2 ? 1.7 : -1.2) + ((i >> 1) - 2) * .22 + (k.rand(i + 9) - .5) * .08, L: (.14 + .3 * k.rand(i + 3)) * g * left }; };
    o.drip.refresh(i => { const r = run(i); return r.L < .01 ? null : { at: [r.x, CL - r.L / 2, 6.045], s: [.024, r.L, .012] }; });
    o.bead.refresh(i => { const r = run(i); if (r.L < .02) return null; const u = i % 3 ? 1 : (t * .9 + k.rand(i)) % 1; return { at: [r.x, CL - r.L * u, 6.05], s: [1, 1.35, .8] }; });
    const firm = k.prog(t, 7.05, 7.7); o.dentM.opacity = .7 * (1 - firm); o.dents.forEach((q, i) => { const [x, , A, B] = o.D[i], f = 1 - .45 * firm; q.visible = wx > x + .5 && firm < .99; q.scale.set(A * f, 1, B * f); });
    // plate placed behind a label, using the same anchor and pixel offset
    const tag = (n, s, at, x1, x2, dx, dy) => {
      const g = o.plates[n], on = t >= x1 && t < x2; g.visible = on; if (!on) return;
      const C = K.cam; C.updateMatrixWorld(); const q = h_vec(at).project(C), p = new THREE.Vector3(q.x + dx / 540, q.y - dy / 960, .5).unproject(C).sub(C.position).normalize(), f = new THREE.Vector3(0, 0, -1).applyQuaternion(C.quaternion), u = 2 * 2 * .57735 / 1920;
      g.position.copy(C.position).addScaledVector(p, 2 / p.dot(f)); g.quaternion.copy(C.quaternion); g.scale.set(560 * u, 124 * u, 1); K.label(s, at, { p: 1, dx, dy });
    };
    o.plates.forEach(g => { g.visible = false; });
    if (t < 4.45) {
      K.shot([2, 4.2, 12.6], [1.2, 3.7, 11.6], [.2, .5, 4.7], [.2, .2, 4.8], t / 4.45, { t }); const m = o.rays[1], at = l => [m.x + V[0] * l, h_Y.sand + V[1] * l, m.z + V[2] * l];
      if (t > .7 && t < 2.2) K.arrow(at(2.6), at(.25), k.prog(t, .7, 1.4), '#ffb91f', 9);
      lab('CLEAR ICE', [-.7, CL, 5.3], .5, 2.3, 0, -230); lab('WARM BASE', [.39, -.01, 6.03], 2.35, 4.45, 0, 105); lab('SOFT AND WET', [-1.2, CL, 5.3], 3.4, 4.45, 90, -290);
    } else if (t < 7.1) K.shot([1.6, 10.9, 18.9], [1.5, 10.5, 18.4], [-.55, -.1, 0], null, (t - 4.45) / 2.65, { t });
    else { K.shot([.9, 1.9, 9.6], [.6, 1.5, 8.8], [.3, .45, 5.2], null, (t - 7.1) / (d - 7.1), { t }); tag(0, 'WHITE PAINT', [.35, .36, 6.03], 7.1, 7.6, 0, -330); tag(1, 'CLEAR COAT', [.35, .48, 6.03], 7.6, d + 1, 0, -300); }
  }
};

window.SCENES[6] = {
  build(K, k) {
    const s = h_site(K, k, { sheet: true, boards: true, sand: true, pipes: true, chiller: true, clear: true, white: true, top: true, gate: true }), men = h_skaters(K, 5), zam = h_zam(K), st = { x: 0, z: 4.3 }, CL = .3, WH = .42, y = h_Y.top;
    s.world.put(K.box(80, .3, 20, 'grass', { color: '#9c9870', mat: { world: true }, at: [0, -3.15, 16.04], r: 0 }), K.many(420, K.cone(.018, .09, 'matte', { seg: 4, color: '#6f7a3e' }), i => ({ at: [(k.rand(i + .2) - .5) * 24, -2.96, 6.3 + k.rand(i + .7) * 11], rot: [0, k.rand(i + 8) * 6, 0], s: .6 + k.rand(i + 2) * .8 })));
    s.world.children.forEach(q => { if (q.isInstancedMesh && q.count === 9000) { q.material.color.set('#66763a'); q.scale.y = .5; } });
    s.frost.visible = false; s.sand.material.color.set('#4b5a66'); s.clearF.material.color.set('#7cc3e6'); s.white.material.emissiveIntensity = .3; s.topF.material.color.set('#5fb2e2');
    h_set(s.clear, -h_HX, h_HX, h_Y.sand, CL, h_ZB, h_ZF); h_set(s.clearF, -h_HX, h_HX, h_Y.sand, CL, h_ZF, h_ZF + .012); h_set(s.white, -h_HX, h_HX, CL + .002, WH, h_ZB, h_ZF + .008);
    const lm = h_m('#2b5f80', { rough: .7 }), lines = [h_unit(lm), h_unit(lm)];
    const pane = (w, l, color, f, ro, n = 12) => { const g = new THREE.PlaneGeometry(w, l, n, n), uv = g.attributes.uv, c = new Float32Array(uv.count * 4); for (let i = 0; i < uv.count; i++) c.set([1, 1, 1, f(uv.getX(i), uv.getY(i))], i * 4); g.setAttribute('color', new THREE.BufferAttribute(c, 4)); g.rotateX(-Math.PI / 2); const q = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, vertexColors: true, transparent: true, depthWrite: false, toneMapped: false })); q.renderOrder = ro; return q; };
    // skates: dark boots on steel blades, and a gliding stance
    const bootM = h_m('#1b1e26', { rough: .5 }), steelM = h_m('#eef5f9', { rough: .15, em: '#cfdde6', ei: .3 });
    men.forEach(m => [4, 5].forEach(j => { const low = m.children[0].children[j].low, boot = low.children[low.children.length - 1]; boot.material = bootM; boot.scale.set(1.15, 1.6, 1.05); boot.position.y = -.4; low.add(K.box(.022, .055, .38, steelM, { at: [0, -.492, .06], r: .004 })); }));
    const glide = (m, ph, on) => { m.pose({}); const b = m.children[0], w = Math.sin(ph * 6.283), lean = .32 * on, f = [k.clamp(.5 - w * 1.3) * on, k.clamp(.5 + w * 1.3) * on]; b.rotation.x = lean; b.position.y = .92 - .013 * on - .03 * Math.min(f[0], f[1]); [4, 5].forEach((j, i) => { const q = b.children[j]; q.rotation.x = k.lerp(-.25 * on, .5, f[i]) - lean; q.rotation.z = (i ? 1 : -1) * .32 * f[i]; q.low.rotation.x = k.lerp(.25 * on, .3, f[i]); }); [2, 3].forEach((j, i) => { b.children[j].rotation.x = (i ? -1 : 1) * w * .55 * on - .1; b.children[j].rotation.z = (i ? 1 : -1) * .3 * on; }); };
    const shadow = men.map(() => pane(.75, .55, '#1d3a4c', (u, v) => .5 * Math.pow(Math.sin(u * 3.14159) * Math.sin(v * 3.14159), 1.5), 9));
    // rear end rebuilt: raised housing, one long straight blade whose near end sticks out in plain view, water bar and towel behind
    zam.children.forEach(c => { if (c.position.z < -1.6) c.visible = false; });
    const bladeM = h_m('#b9cad5', { rough: .2, em: '#8fa6b4', ei: .3 }), edgeM = h_m('#ffffff', { rough: .1, em: '#ffffff', ei: .55 });
    zam.add(K.box(2.3, .28, .46, 'paint', { color: h_YEL, at: [0, .64, -2.05], r: .04 }), K.box(2.32, .06, .5, 'paint', { color: '#2a2b2e', at: [0, .8, -2.05], r: .02 }), K.box(2.87, .5, .045, bladeM, { at: [-.185, .206, -1.95], rot: [-.6, 0, 0], r: .006 }), K.box(2.88, .09, .058, edgeM, { at: [-.185, .034, -1.832], rot: [-.6, 0, 0], r: .004 }), K.many(10, K.ball(.028, 'metal', { color: '#3a3f45' }), i => ({ at: [-1.42 + i * .28, .29, -2.0] })));
    for (const x of [-.85, .85]) zam.add(h_rod(K, [x * .7, .75, -1.4], [x * .7, .66, -1.88], .05), K.box(.1, .14, .07, 'paint', { color: '#2a2b2e', at: [x, .46, -2.09] }), h_rod(K, [x, .56, -2.2], [x, .34, -2.48], .025), h_rod(K, [x, .34, -2.48], [x, .06, -2.6], .02));
    zam.add(K.cyl(.04, .04, 2.2, 'chrome', { color: '#c9d2d8', at: [0, .34, -2.48], rot: [0, 0, Math.PI / 2] }), K.many(12, K.cyl(.012, .012, .3, h_m('#8fd0f5', { rough: .1 }), { seg: 8 }), i => ({ at: [-1.02 + i * .185, .18, -2.48] })), K.box(2.35, .07, .14, 'cloth', { color: '#3a6ea0', at: [0, .04, -2.6] }));
    // one long ribbon of ice rolling up on the exposed end, plus smaller curls along the edge
    const curl = K.group(), sp = [], si = [];
    for (let i = 0; i <= 34; i++) { const f = i / 34 * 8.6, r = .17 - .115 * i / 34; sp.push([r * Math.sin(f), -r * Math.cos(f)]); si.unshift([(r - .026) * Math.sin(f), -(r - .026) * Math.cos(f)]); }
    curl.add(K.slab([...sp, ...si], .34, h_m('#ffffff', { rough: .6, em: '#eaf7ff', ei: .3 }), { rot: [0, -Math.PI / 2, 0], bevel: 0 })); curl.position.set(-1.4, .19, -1.68);
    const curls = K.many(40, K.ring(.06, .011, h_m('#ffffff', { rough: .7, em: '#eaf7ff', ei: .3 }), { arc: 4.2 }), () => null); zam.add(curl, curls);
    const rm = h_m('#e3ecf2', { rough: .95 }), roughA = h_unit(rm), roughB = h_unit(rm), gm = h_m('#c3e6f9', { rough: .03 }); gm.envMap = s.world.environment; gm.envMapIntensity = 1.8; const gloss = h_unit(gm);
    // thin see-through film, glossy, feathered at its tail and sides
    const film = pane(1, 2.4, '#ffffff', (u, v) => Math.min(1, u * 2) * Math.min(1, Math.min(v, 1 - v) * 7), 7, 24); film.material = h_m('#6fbdec', { rough: .02, op: .36 }); film.material.vertexColors = true; film.material.envMap = s.world.environment; film.material.envMapIntensity = 2.6;
    const glare = [0, 1, 2].map(i => pane(.16 + .1 * i, 2, '#ffffff', (u, v) => .75 * Math.pow(Math.sin(u * 3.14159), 2) * Math.sin(v * 3.14159), 8));
    // thin curved skate cuts
    const ag = new THREE.RingGeometry(.984, 1.016, 16, 1, -.55, 1.1).rotateX(-Math.PI / 2).translate(-1, 0, 0), gv = K.many(420, new THREE.Mesh(ag, h_m('#8ea5b3', { rough: .9, double: true })), () => null), shav = K.many(260, new THREE.Mesh(new THREE.IcosahedronGeometry(.028, 0), h_m('#ffffff', { rough: 1, em: '#ffffff', ei: .15 })), () => null); gv.castShadow = false;
    const kick = K.spray({ n: 40, kind: 'snow', from: j => [st.x + .1, y + .05, st.z - 1.1 + k.rand(j + .3) * 1.8], dir: [.6, .7, 0], spread: .3, life: .35, size: .018 });
    const steam = [0, 1, 2].map(i => K.puff({ n: 12, from: [-.5 - i * .75, y + .12, 3.7 + i * .75], size: .5, life: 1.5, rise: 1.5, color: '#ffffff', opacity: .95 })), wisps = K.puff({ n: 10, from: [0, y + .02, 5.8], size: .07, life: 1.2, rise: .2, color: '#ffffff', opacity: .6 });
    // V grooves end-on at the cut; the ice darkens with depth so each cut reads as a groove
    const prof = h_prof('#ffffff', '#7db9dc'), wat = h_prof('#ffffff', '#ffffff', { op: .95 }), tint = q => { q.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(871 * 6), 3)); q.material.vertexColors = true; };
    prof.scale.x = wat.scale.x = .12; tint(prof.children[0]); wat.children.forEach(q => { q.renderOrder = 8; tint(q); }); wat.mt.roughness = .05; wat.mt.envMap = s.world.environment; wat.mt.envMapIntensity = 1.6;
    const ft = h_m('#eef8fd', { rough: .25 }), ff = h_m('#7db9dc', { rough: .4 }), flank = [h_unit(ft), h_unit(ft), h_unit(ff), h_unit(ff)];
    const crumbs = K.many(110, new THREE.Mesh(new THREE.IcosahedronGeometry(.0045, 0), h_m('#ffffff', { rough: 1, em: '#ffffff', ei: .15 })), () => null), glints = [-.1, -.035, .04, .105].map((x, i) => { const q = pane(i % 2 ? .012 : .026, 2.2, '#ffffff', (u, v) => .95 * Math.pow(Math.sin(u * 3.14159), 2) * Math.sin(v * 3.14159), 10); q.position.set(x, y + .007, 4.88); q.userData = { x }; return q; });
    s.world.put(lines, men, shadow, zam, roughA, roughB, film, glare, gloss, gv, shav, kick, steam, wisps, prof, wat, flank, crumbs, glints);
    return { world: s.world, s, lines, men, shadow, glide, zam, curl, curls, roughA, roughB, film, glare, gloss, gv, shav, kick, steam, wisps, prof, wat, flank, crumbs, glints, st };
  },
  draw(o, t, d, k, K) {
    const lab = (s, at, a, b, dx, dy) => { if (t >= a && t < b) K.label(s, at, { p: k.clamp((t - a) / .2), dx, dy }); };
    o.s.life(t, 5); o.s.chill.spin(t); const A = t < 5.5, C1 = t >= 5.5 && t < 7.1, C2 = t >= 7.1 && t < 8.9, R = C1 || C2, D = t >= 8.9, y = h_Y.top, CL = .3, WH = .42, Z0 = 3.05;
    o.lines.forEach((q, i) => { const e = D ? .0015 : .005, h = i ? WH : CL; h_set(q, -h_HX, h_HX, h - e, h + e, h_ZF, h_ZF + .02); });
    o.s.gate(A ? k.prog(t, 1.5, 2.1) : 1);
    const file = (i, T) => { const x = -5.2 + i * .9 - (T - 2.6) * 3.6; return [x, -.1 + Math.min(5.2, Math.max(0, -7.5 - x) * 1.3)]; }, pos = (i, T) => { const a = h_loop(T * .75 + i * 1.257 + .4, i % 2 ? .72 : 1), b = file(i, T), p = k.prog(T, 1.5, 2.6); return [k.lerp(a[0], b[0], p), k.lerp(a[1], b[1], p)]; };
    o.men.forEach((m, i) => {
      const a = pos(i, t), b = pos(i, t + .03), ry = Math.atan2(b[0] - a[0], b[1] - a[1]), n = [-a[0], -.2 - a[1]], side = (n[0] * Math.cos(ry) - n[1] * Math.sin(ry)) / Math.max(.5, Math.hypot(n[0], n[1]));
      m.visible = A && a[0] > -11.5; m.position.set(a[0], h_ramp(a[0]) + (a[0] > -4.5 ? .024 : .005), a[1]); m.rotation.set(0, ry, -.14 * side * (1 - k.prog(t, 1.5, 2.2))); o.glide(m, t * .6 + i * .3, 1);
      const q = o.shadow[i]; q.visible = m.visible && a[0] > -4.1; q.position.set(a[0], y + .03, a[1]);
    });
    const mx = A ? -12.5 + Math.max(0, t - 4.2) * 4.2 : C1 ? k.lerp(.1, .8, (t - 5.5) / 1.6) : k.lerp(1, 2.05, k.clamp((t - 7.1) / 1.8)), mz = A ? -.1 : 4.3, bx = mx - 1.81;
    o.zam.visible = !D; o.zam.drive(mx, mz, 1, mx); o.st.x = bx; o.st.z = mz;
    // shavings peel up along the blade edge
    o.curl.visible = R; o.curl.rotation.x = t * 4.5; o.curls.visible = R; o.curls.refresh(i => { const u = (t * 1.3 + k.rand(i)) % 1; return { at: [-1.58 + 2.78 * k.rand(i + 13), .05 + .85 * u - .9 * u * u, -1.77 + .3 * u], rot: [k.rand(i + 4) * 3 + t * 5, Math.PI / 2 + (k.rand(i + 7) - .5), i], s: (.6 + .8 * k.rand(i + 9)) * Math.sin(Math.min(1, u + .06) * 3.05) }; });
    h_set(o.roughA, -h_HX, h_HX, y, D ? y : y + .02, h_ZB, Z0); h_set(o.roughB, R ? bx : -h_HX, h_HX, y, D ? y : y + .02, Z0, h_ZF + .01); h_set(o.gloss, -h_HX, bx, y, R ? y + .012 : y, Z0, h_ZF + .014);
    const f2 = mx - 2.55, f1 = Math.max(-h_HX + .01, f2 - 2.7); o.film.visible = R; o.film.position.set((f1 + f2) / 2, y + .016, 4.4); o.film.scale.set(Math.max(.01, f2 - f1), 1, 1);
    o.glare.forEach((q, i) => { q.visible = R; q.position.set(Math.max(-h_HX + .2, f2 - .5 - i * .85 + .05 * Math.sin(t * 2 + i)), y + .018, 4.4); q.rotation.y = -.35; q.material.opacity = .8 + .2 * Math.sin(t * 3 + i * 2); });
    const show = k.prog(t, -.4, 1.9, k.linear), free = (x, z, m) => !(R && z > Z0 - .15 && x < bx + m);
    o.gv.refresh(i => {
      if (D || i / 420 > show) return null; const a = k.rand(i) * 6.283, l = h_loop(a, .4 + k.rand(i + 11) * .72), front = i % 3 === 0, x = front ? (k.rand(i + 21) - .5) * 7.4 : l[0], z = front ? 3.7 + k.rand(i + 31) * 1.6 : l[1]; if (Math.abs(x) > 3.7 || z < -5.2 || z > 5.35 || !free(x, z, .7)) return null;
      const q = .5 + .75 * k.rand(i + 7); return { at: [x, y + .0225 + .001 * k.rand(i + 3), z], rot: [0, (front ? k.rand(i + 5) * 3 : Math.atan2(-3.2 * Math.sin(a), 4.4 * Math.cos(a)) + (k.rand(i + 5) - .5) * .9) + (i % 2 ? Math.PI : 0), 0], s: [q, 1, q] };
    });
    o.shav.refresh(i => { if (D || i / 260 > show) return null; const x = (k.rand(i + 60) - .5) * 8.2, z = i % 3 ? (k.rand(i + 90) - .5) * 11 : 3.8 + k.rand(i + 90) * 2.1; return free(x, z, .1) ? { at: [x, y + .028, z], rot: [i, i * 2, 0], s: [.6 + k.rand(i) * 1.1, .5, .5 + k.rand(i + 2) * .6] } : null; });
    o.kick.visible = R; o.kick.tick(t); o.steam.forEach((q, i) => { q.visible = R; q.position.x = mx - 2.5; q.tick(t + i * .23); });
    h_set(o.s.top, -h_HX, h_HX, WH + .003, D ? WH : y, h_ZB, h_ZF); h_set(o.s.topF, -h_HX, h_HX, WH, D ? WH : y, h_ZF, h_ZF + .012); o.prof.visible = o.wat.visible = o.crumbs.visible = o.wisps.visible = D;
    const hi = D ? y : WH; h_set(o.flank[0], -h_HX, -.521, WH, hi, h_ZB, h_ZF); h_set(o.flank[1], .521, h_HX, WH, hi, h_ZB, h_ZF); h_set(o.flank[2], -h_HX, -.521, WH, hi, h_ZF, h_ZF + .014); h_set(o.flank[3], .521, h_HX, WH, hi, h_ZF, h_ZF + .014);
    // the key idea, on the words: fill, melt the edges, level, freeze (slightly earlier on the left)
    const T = x => t - k.clamp(x, -.15, .15) * 1.4, fz = x => k.prog(T(x), 11.45, 12);
    o.glints.forEach((q, i) => { const g = D ? fz(q.userData.x) : 0; q.visible = g > .01; q.material.opacity = g; q.position.x = q.userData.x + .004 * Math.sin(t * 1.2 + i); });
    o.wisps.tick(t - 9.1, 2.6);
    if (D) {
      const N = .085, SX = .12, V = {}; for (let j = -6; j <= 6; j++) V[j] = { c: j * N, w: .026 + .005 * k.rand(j + 20), dp: .056 + .014 * k.rand(j + 30), r: k.prog(T(j * N), 10.35, 11.05) };
      const f = x => { const j0 = Math.round(x / N); let h = y; for (let j = j0 - 1; j <= j0 + 1; j++) { const v = V[j]; if (!v) continue; const q = Math.abs(x - v.c); if (q > v.w * 2) continue; h += -v.dp * k.lerp(k.clamp(1 - q / v.w), .75 * Math.exp(-q * q / (v.w * v.w) * 1.3), v.r) + v.dp * .16 * Math.exp(-Math.pow((q - v.w * 1.1) / (v.w * .14), 2)) * (1 - v.r); } return h; };
      const g = x => {
        const a = f(x), p = k.prog(T(x), 9.15, 9.95, k.linear), m = k.prog(T(x), 10.9, 11.45), rip = (1 - fz(x)) * .0008 * Math.sin(x * 150 - t * 11); let h = a - .003;
        if (p > 0) { const L = k.lerp(y - .072, y - .003, p); if (L > a) h = L + rip; }
        if (m > 0) h = Math.max(h, k.lerp(a - .003, y + .004 + rip, m)); return h;
      };
      o.prof.set(x => f(x * SX), () => WH, h_ZF + .014); o.wat.set(x => g(x * SX), x => f(x * SX) - .003, h_ZF + .017);
      const m = new THREE.Color(), hiC = h_col('#f1f9fd'), loC = h_col('#3f7fa8'), pc = o.prof.children[0].geometry.attributes.color, cols = [[h_col('#3a9fe6'), h_col('#dcf2fd')], [h_col('#1f86d6'), h_col('#7db9dc')]];
      for (let i = 0; i <= 870; i++) { m.copy(hiC).lerp(loC, k.clamp((y - f((-h_HX + i * .01) * SX)) / .06)); pc.setXYZ(i, m.r, m.g, m.b); pc.setXYZ(i + 871, m.r, m.g, m.b); } pc.needsUpdate = true;
      o.wat.children.forEach((q, n) => { const c = q.geometry.attributes.color; for (let i = 0; i <= 870; i++) { m.copy(cols[n][0]).lerp(cols[n][1], fz((-h_HX + i * .01) * SX)); c.setXYZ(i, m.r, m.g, m.b); c.setXYZ(i + 871, m.r, m.g, m.b); } c.needsUpdate = true; });
      o.crumbs.refresh(i => { const x = -.4 + .8 * k.rand(i), q = 1 - k.prog(T(x), 9.3, 9.9); return q <= .02 ? null : { at: [x, f(x) + .002, 5.99 - 1.3 * k.rand(i + 40)], rot: [i, i * 2, 0], s: q * (.5 + k.rand(i + 6)) }; });
    }
    if (A) K.shot([1.6, 10.9, 18.9], [4.3, 6.8, 14.8], [-.55, -.1, 0], [-4.1, .5, -.3], .08 * t / 5.5 + .92 * k.prog(t, 1.9, 4.4), { t });
    else if (C1) { K.shot([bx + 1.4, 1.9, 10.3], [bx + 1.25, 1.75, 9.8], [bx + .2, .65, 5.6], null, (t - 5.5) / 1.6, { t }); lab('BLADE', [bx + .02, y + .05, 5.88], 5.6, 7.1, -230, -230); }
    else if (C2) { K.shot([mx - 5.2, 2.3, 10.9], [mx - 5.3, 2.5, 11.2], [mx - 1.6, .75, 4.6], null, (t - 7.1) / 1.8, { t }); lab('HOT WATER', [mx - 3.1, y + .02, 5.3], 7.2, 8.9, 40, 165); }
    else { K.shot([-.02, .71, 6.94], [.02, .69, 6.86], [-.005, .514, 6], [.005, .514, 6], (t - 8.9) / (d - 8.9), { t, fov: 28 }); lab('GROOVES', [0, .5, 6.02], 8.92, 10.25, 0, -330); lab('EDGES MELT', [.03, .53, 6.02], 10.3, 11.4, 0, -300); lab('SMOOTH ICE', [0, .545, 5.98], 11.45, d + 1, 0, -290); }
  }
};

window.SCENES[7] = {
  build(K, k) {
    const s = h_site(K, k, { sheet: true, boards: true, sand: true, pipes: true, chiller: true, clear: true, white: true, top: true, gate: true }), men = h_skaters(K, 6), zam = h_zam(K), gm = h_m('#e4f3fc', { rough: .04, em: '#ffffff', ei: .1 }), gloss = h_unit(gm), man = h_crew(K, 1), CL = .3, WH = .42, Y = h_Y.top + .008;
    s.world.put(K.box(80, .3, 20, 'grass', { color: '#9c9870', mat: { world: true }, at: [0, -3.15, 16.04], r: 0 }), K.many(420, K.cone(.018, .09, 'matte', { seg: 4, color: '#6f7a3e' }), i => ({ at: [(k.rand(i + .2) - .5) * 24, -2.96, 6.3 + k.rand(i + .7) * 11], rot: [0, k.rand(i + 8) * 6, 0], s: .6 + k.rand(i + 2) * .8 })));
    s.world.children.forEach(q => { if (q.isInstancedMesh && q.count === 9000) { q.material.color.set('#66763a'); q.scale.y = .5; } });
    gm.envMap = s.world.environment; gm.envMapIntensity = 1.5;
    s.frost.visible = false; s.sand.material.color.set('#2f3942'); s.clearF.material.color.set('#7cc3e6'); s.white.material.emissiveIntensity = .3; s.topF.material.color.set('#5fb2e2');
    // the liner edge is a bright turquoise band, so it stands out from soil and pipes
    h_set(s.soil, -4.5, 4.5, -.62, -.16, -6, h_ZF); s.sheet.material.color.set('#eaf4fc'); h_set(s.sheet, -4.37, 4.37, -.16, h_Y.sheet, -5.87, h_ZF + .006);
    const liner = h_set(h_unit(h_m('#1fe0b8', { rough: .5, em: '#12b592', ei: .45 })), -4.37, 4.37, -.16, h_Y.sheet, h_ZF, h_ZF + .02);
    h_set(s.clear, -h_HX, h_HX, h_Y.sand, CL, h_ZB, h_ZF); h_set(s.clearF, -h_HX, h_HX, h_Y.sand, CL, h_ZF, h_ZF + .012); h_set(s.white, -h_HX, h_HX, CL + .002, WH, h_ZB, h_ZF + .008); h_set(s.top, -h_HX, h_HX, WH + .003, h_Y.top, h_ZB, h_ZF); h_set(s.topF, -h_HX, h_HX, WH, h_Y.top, h_ZF, h_ZF + .012);
    const lm = h_m('#2b5f80', { rough: .7 }), lines = [CL, WH].map(y => h_set(h_unit(lm), -h_HX, h_HX, y - .006, y + .006, h_ZF, h_ZF + .022));
    h_set(gloss, -h_HX, h_HX, h_Y.top, Y, h_ZB, h_ZF); man.position.set(5.7, 0, -1); man.rotation.y = -Math.PI / 2;
    // decals lying on the ice: f(u, v) gives the alpha, v = 1 at the far edge
    const pane = (w, l, color, f, ro, n = 12) => { const g = new THREE.PlaneGeometry(w, l, n, n), uv = g.attributes.uv, c = new Float32Array(uv.count * 4); for (let i = 0; i < uv.count; i++) c.set([1, 1, 1, f(uv.getX(i), uv.getY(i))], i * 4); g.setAttribute('color', new THREE.BufferAttribute(c, 4)); g.rotateX(-Math.PI / 2); const q = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, vertexColors: true, transparent: true, depthWrite: false, toneMapped: false })); q.renderOrder = ro; return q; };
    const thin = (u, v) => .12 * v * v, sky = pane(8.7, 11.85, '#7fc0ee', (u, v) => .36 * Math.pow(Math.sin(Math.min(1, v * .95 + .05) * 3.14), 2), 6), back = pane(8.7, .26, '#b5473f', thin, 7), left = pane(11.85, .22, '#b5473f', thin, 7), right = pane(11.85, .22, '#b5473f', thin, 7);
    sky.position.set(0, Y + .002, .075); back.position.set(0, Y + .004, h_ZB + .13); left.rotation.y = Math.PI / 2; left.position.set(-h_HX + .11, Y + .004, .075); right.rotation.y = -Math.PI / 2; right.position.set(h_HX - .11, Y + .004, .075);
    const soft = (u, v) => Math.pow(Math.sin(u * 3.14159), 2) * Math.sin(v * 3.14159), streaks = [[-2.4, 1.6, .8, 6], [.3, .4, 1.3, 8], [2.7, 1.4, .6, 6]].map(([x, z, w, l]) => { const q = pane(w, l, '#ffffff', soft, 8); q.position.set(x, Y + .006, z); q.rotation.y = -.5; q.userData = { x }; return q; }), glint = pane(.75, 2.4, '#ffffff', soft, 12); glint.rotation.y = -.6;
    const wet = pane(1, 2.4, '#7cc6f0', (u, v) => .6 * Math.pow(1 - u, 1.2) * Math.pow(Math.min(1, Math.min(v, 1 - v) * 4.5), 1.3), 9, 28);
    // outline of the first puddle, in the same low corner
    const ring = r => [...Array(56)].map((_, i) => { const a = i / 56 * 6.283, q = r * (1 + .1 * Math.sin(a * 3 + .6) + .05 * Math.sin(a * 5)); return new THREE.Vector2(Math.cos(a) * q, Math.sin(a) * q * .95); });
    const os = new THREE.Shape(ring(1.2)); os.holes.push(new THREE.Path(ring(1.02).reverse()));
    const gmat = (color, op) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }), line = new THREE.Mesh(new THREE.ShapeGeometry(os).rotateX(-Math.PI / 2), gmat('#0f6fc4', 1)), fill = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(ring(1.02))).rotateX(-Math.PI / 2), gmat(h_BLU, .25)), ghost = K.group(line, fill); line.renderOrder = 11; fill.renderOrder = 10; ghost.position.set(-2.9, Y + .009, -4.1);
    // skates: dark boots on steel blades, and a gliding stance with its own reach for each skater
    const bootM = h_m('#1b1e26', { rough: .5 }), steelM = h_m('#dfe9ef', { rough: .15, em: '#b9cad4', ei: .3 });
    men.forEach((m, i) => { m.scale.setScalar([1, .94, 1.03, .9, .98, 1.02][i]); [4, 5].forEach(j => { const low = m.children[0].children[j].low, boot = low.children[low.children.length - 1]; boot.material = bootM; boot.scale.set(1.15, 1.6, 1.05); boot.position.y = -.4; low.add(K.box(.022, .055, .38, steelM, { at: [0, -.492, .06], r: .004 })); }); });
    const glide = (m, ph, lean, arms) => { m.pose({}); const b = m.children[0], w = Math.sin(ph * 6.283), f = [k.clamp(.5 - w * 1.3), k.clamp(.5 + w * 1.3)]; b.rotation.x = lean; b.position.y = .907 - .03 * Math.min(f[0], f[1]); [4, 5].forEach((j, i) => { const q = b.children[j]; q.rotation.x = k.lerp(-.25, .55, f[i]) - lean; q.rotation.z = (i ? 1 : -1) * .34 * f[i]; q.low.rotation.x = k.lerp(.25, .3, f[i]); }); [2, 3].forEach((j, i) => { b.children[j].rotation.x = (i ? -1 : 1) * w * .6 * (1 - arms * .6) - .1; b.children[j].rotation.z = (i ? 1 : -1) * (.25 + arms); }); };
    const shadow = men.map(() => pane(.8, .55, '#1d3a4c', (u, v) => .55 * Math.pow(Math.sin(u * 3.14159) * Math.sin(v * 3.14159), 1.4), 11));
    const steam = K.puff({ n: 10, from: [0, h_Y.top + .1, -.1], size: .7, life: 1.1, rise: .9, color: '#ffffff', opacity: .7 });
    s.world.put(liner, lines, men, shadow, zam, gloss, sky, back, left, right, streaks, glint, wet, ghost, man, steam); return { world: s.world, s, men, shadow, glide, zam, wet, man, streaks, glint, ghost, line, fill, steam, Y };
  },
  draw(o, t, d, k, K) {
    const lab = (s, at, a, b, dx, dy) => { if (t >= a && t < b) K.label(s, at, { p: k.clamp((t - a) / .2), dx, dy }); };
    o.s.life(t, 12); o.s.chill.spin(t); const Y = o.Y;
    // the machine ends its stripe and is out through the gate before anyone steps on
    const mx = -3.2 - 6 * t; o.zam.visible = mx > -14; o.zam.drive(mx, -.1, -1, -mx); o.s.gate(1 - k.prog(t, 4.7, 5.3));
    const w1 = Math.max(-h_HX + .02, mx + 2.42), w2 = w1 + 3; o.wet.visible = t < 1.6; o.wet.material.opacity = 1 - k.prog(t, .6, 1.6); o.wet.position.set((w1 + w2) / 2, Y + .008, -.1); o.wet.scale.set(w2 - w1, 1, 1); o.steam.visible = t < 1.6; o.steam.position.x = Math.max(-3.6, mx + 3); o.steam.tick(t + 1.2, 2.3);
    // skaters then come up the ramp one by one and circle well clear of the old puddle corner
    const late = [0, .42, .95, 1.27, 1.62, 1.95], size = [1, .72, .92, .5, .82, .62];
    const raw = (i, T) => {
      const pts = [[-7.9 - .5 * i, 1.75 + .35 * (i % 2)], [-7.4, -.1], [-4.4, -.1], [-2, .8]]; let S = 4.6 * Math.max(0, T - 1.1 - late[i]);
      for (let j = 0; j < 3; j++) { const a = pts[j], b = pts[j + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (S < L) return [k.lerp(a[0], b[0], S / L), k.lerp(a[1], b[1], S / L)]; S -= L; }
      const a = Math.PI - S / 3.4, q = k.lerp(1, size[i], k.clamp(S / 4)); return [.6 + 2.6 * q * Math.cos(a), .8 + 3.4 * q * Math.sin(a)];
    };
    const pos = (i, T) => { const a = raw(i, T - .14), b = raw(i, T), c = raw(i, T + .14); return [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3]; };
    o.men.forEach((m, i) => {
      const a = pos(i, t), b = pos(i, t + .04), dx = b[0] - a[0], dz = b[1] - a[1], go = Math.hypot(dx, dz) > .004, ry = go ? Math.atan2(dx, dz) : 2.2 + .3 * (i % 3), n = [.6 - a[0], .8 - a[1]], side = (n[0] * Math.cos(ry) - n[1] * Math.sin(ry)) / Math.max(.5, Math.hypot(n[0], n[1]));
      m.position.set(a[0], a[0] > -4.5 ? Y + .002 : h_ramp(a[0]) + .005, a[1]); m.rotation.set(0, ry, a[0] > -2.2 ? -.15 * side : 0);
      if (go) o.glide(m, t * (.5 + .07 * (i % 3)) + i * .37, [.34, .2, .45, .12, .3, .24][i], [.15, .6, 0, 1, .3, .8][i]); else { const b0 = m.children[0]; b0.children.slice(2, 6).forEach(q => { q.rotation.z = 0; }); m.pose({ armL: .1 + .2 * (i % 2), armR: .15 + .1 * Math.sin(t * 4 + i) }); }
      o.shadow[i].visible = a[0] > -4; o.shadow[i].position.set(a[0], Y + .0075, a[1]);
    });
    o.streaks.forEach((q, i) => { q.position.x = q.userData.x + .22 * (t - 3) * (i % 2 ? 1 : .7); q.material.opacity = .8; });
    // the old puddle's outline appears on level ice, a glint crosses it, then it fades
    const g = k.prog(t, 3.5, 3.85, k.out) * (1 - k.prog(t, 5.55, 6)), gs = k.lerp(.8, 1, k.prog(t, 3.5, 3.85, k.out)); o.ghost.visible = g > .01; o.ghost.scale.set(gs, 1, gs); o.line.material.opacity = g; o.fill.material.opacity = .28 * g;
    const u = k.prog(t, 4.2, 5.3, k.linear); o.glint.visible = u > 0 && u < 1; o.glint.position.set(k.lerp(-3.6, -2.1, u), Y + .012, -4.1); o.glint.material.opacity = Math.sin(u * 3.14159);
    o.man.pose({ armR: 1.7 + .2 * Math.sin(t * 7), armL: .1 });
    if (t < 2) K.shot([.2, 14, 22], [.1, 13.7, 21.6], [-1.7, 0, .6], null, t / 2, { t });
    else if (t < 3.4) { K.shot([1.4, 2.8, 11], [.9, 2.5, 10.5], [.1, -.1, 5], null, (t - 2) / 1.4, { t }); lab('SOLID ICE', [-.5, .46, 6.02], 2, 3.4, -60, -240); lab('PIPES', [h_px(11), h_Y.pipe, 6.04], 2, 2.65, 200, 150); lab('SHEET', [.1, -.115, 6.03], 2.7, 3.4, 220, 140); }
    else { K.shot([1.5, 10.4, 18.3], [1.6, 10.9, 18.9], [-.55, -.1, 0], null, k.prog(t, 3.4, d, k.out), { t }); lab('LEVEL AND FROZEN', [-2.9, Y, -4.1], 3.6, d + 1, 170, -200); }
  }
};

window.SFX = [
  [1, .1, 'splash'], [1, 5.9, 'whoosh'], [1, 7.2, 'splash'],
  [2, .4, 'whoosh'], [2, 2.4, 'whoosh'], [2, 4.72, 'thud'], [2, 4.97, 'thud'], [2, 5.22, 'thud'], [2, 5.5, 'rise'],
  [3, 1.7, 'rise'], [3, 7.2, 'thud'], [3, 7.35, 'tick'],
  [4, 1.9, 'splash'], [4, 3.05, 'thud'], [4, 4.1, 'thud'], [4, 4.25, 'whoosh'], [4, 6.05, 'rise'],
  [5, 1.8, 'whoosh'], [5, 7.5, 'thud'],
  [6, 6.2, 'whoosh'], [6, 7.4, 'whoosh'],
  [7, 5.6, 'whoosh'], [7, 9.2, 'splash'], [7, 12, 'ding'],
  [8, .1, 'whoosh'], [8, 3.6, 'ding']
];