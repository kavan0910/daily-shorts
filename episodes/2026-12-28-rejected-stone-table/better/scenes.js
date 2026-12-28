// ---------- timing, geometry and camera helpers ----------
const h_BT = .74, h_FG = .019, h_OFF = .2, h_EL = [[-.22, .13], [.22, .13], [-.22, -.13], [.22, -.13]];
const h_key = (t, a) => { if (t <= a[0][0]) return a[0].slice(1); for (let i = 1; i < a.length; i++) if (t < a[i][0]) { const p = (t - a[i - 1][0]) / (a[i][0] - a[i - 1][0]); return a[i].slice(1).map((v, j) => a[i - 1][j + 1] + (v - a[i - 1][j + 1]) * p); } return a[a.length - 1].slice(1); };
const h_bar = (K, a, b, r, m, o = {}) => { const A = K.V(...a), B = K.V(...b), d = B.clone().sub(A), q = K.cyl(o.r1 || r, r, d.length(), m, { color: o.color, seg: o.seg || 14 }); q.position.copy(A).add(B).multiplyScalar(.5); q.quaternion.setFromUnitVectors(K.V(0, 1, 0), d.normalize()); return q; };
// stretch a 1 m tall cylinder between two points
const h_span = (K, q, a, b) => { const A = K.V(...a), B = K.V(...b), d = B.clone().sub(A), L = Math.max(.001, d.length()); q.position.copy(A).add(B).multiplyScalar(.5); q.scale.set(1, L, 1); q.quaternion.setFromUnitVectors(K.V(0, 1, 0), d.normalize()); };
const h_cam = (K, t, d, list, o = {}) => { let i = 0; while (i < list.length - 1 && t >= list[i + 1][0]) i++; const s = list[i], e = i < list.length - 1 ? list[i + 1][0] : d; K.shot(s[1], s[2], s[3], s[4] || null, (t - s[0]) / (e - s[0]), { t, fov: s[5] || 60, shake: o.shake || 0 }); };
// one low warm sun and one soft sky for the whole film
const h_EL0 = 28, h_AZ0 = 58;
const h_sun = w => {
  const u = w.userData; u.dir.setFromSphericalCoords(1, (90 - h_EL0) * Math.PI / 180, h_AZ0 * Math.PI / 180); u.sun.color.set('#ffc282'); u.sun.intensity = 7.2; w.environmentIntensity *= .72; u.sun.shadow.normalBias = .01; u.sun.shadow.radius = 5; w.shade([0, 0, -.6], 5.8);
  w.fog.color.set('#f0dcb8'); w.traverse(q => { if (q.isHemisphereLight) { q.intensity = .42; q.color.set('#dfe6f2'); q.groundColor.set('#b08a5a'); } if (q.isMesh && q.material.isMeshBasicMaterial && q.material.side === THREE.BackSide) q.material.color.set('#ffe6c4'); });
  (w.clouds || []).forEach(q => { q.material.opacity = .45; q.material.color.set('#fff0de'); q.scale.x *= 1.7; q.scale.y *= .55; });
};

// ---------- worn natural surfaces, made from tileable noise ----------
const h_H = (x, y, s) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const h_N = (x, y, px, py, s) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g), i0 = ((i % px) + px) % px, i1 = (i0 + 1) % px, j0 = ((j % py) + py) % py, j1 = (j0 + 1) % py; const p = h_H(i0, j0, s), q = h_H(i1, j0, s), r = h_H(i0, j1, s), t = h_H(i1, j1, s); return (p + (q - p) * a) * (1 - b) + (r + (t - r) * a) * b; };
const h_F = (u, v, px, py, o, s) => { let a = .5, r = 0, t = 0; for (let i = 0; i < o; i++) { r += a * h_N(u * px, v * py, px, py, s + i * 7); t += a; a *= .5; px *= 2; py *= 2; } return r / t; };
const h_mx = (a, b, p) => { const q = p < 0 ? 0 : p > 1 ? 1 : p; return [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, a[2] + (b[2] - a[2]) * q]; };
const h_st = (x, a, b) => { const p = Math.min(1, Math.max(0, (x - a) / (b - a))); return p * p * (3 - 2 * p); };
// name: [tile in metres, relief in metres, roughness, (u, v) => [r, g, b, height, roughness], pixels]
// stone: colour stays quiet, the pits and grain live in the relief and roughness only
const h_SURF = {
  brick: [.9, .007, .95, (u0, v0) => {
    const u = u0 + (h_F(u0, v0, 14, 14, 2, 3) - .5) * .008, v = v0 + (h_F(u0, v0, 14, 14, 2, 9) - .5) * .006, y = v * 12, r = Math.floor(y), row = ((r % 12) + 12) % 12, x = u * 4 + (row % 2) * .5, c = Math.floor(x), col = ((c % 4) + 4) % 4, fx = x - c, fy = y - r;
    const e = Math.min(Math.min(fx, 1 - fx) * 225, Math.min(fy, 1 - fy) * 75) + (h_F(u0, v0, 50, 50, 2, 5) - .5) * 7, m = h_st(e, 4, 8.5), n = h_F(u0, v0, 60, 60, 3, 11), b = h_F(u0, v0, 3, 3, 4, 21), id = h_H(col, row, 4);
    const pal = [[150, 98, 76], [138, 92, 74], [160, 112, 86], [128, 90, 76], [154, 118, 94], [144, 96, 76]][Math.floor(id * 6) % 6], k1 = (.86 + .22 * h_H(col, row, 8)) * (.78 + .44 * n); let q = h_mx([158 + 34 * n, 147 + 32 * n, 126 + 30 * n], [pal[0] * k1, pal[1] * k1, pal[2] * k1], m);
    q = h_mx(q, [180, 168, 148], h_st(b, .54, .8) * .42); q = h_mx(q, [88, 82, 64], h_st(b, .42, .22) * .4); return [...q, m * .75 + n * .25]; }],
  lime: [.9, .0065, .95, (u, v) => {
    const a = h_F(u, v, 5, 5, 6, 31), b = h_F(u, v, 3, 3, 5, 41), l = h_F(u, v, 7, 7, 5, 61), g = h_F(u, v, 230, 230, 2, 51), p = h_F(u, v, 130, 130, 2, 57), pit = h_st(p, .66, .84);
    let q = h_mx([174, 161, 135], [203, 190, 163], h_st(a, .25, .75)); q = h_mx(q, [152, 143, 120], h_st(b, .48, .82) * .4); q = h_mx(q, [146, 146, 114], h_st(l, .58, .8) * .28); const f = .93 + .14 * g;
    return [q[0] * f, q[1] * f, q[2] * f, a * .62 + g * .2 + .16 - pit * .34, .8 + .2 * g]; }, 1024],
  honey: [1.15, .005, .9, (u, v) => {
    const a = h_F(u, v, 4, 4, 6, 71), b = h_F(u, v, 2, 2, 6, 81), g = h_F(u, v, 260, 260, 2, 97), p = h_F(u, v, 150, 150, 2, 91), pit = h_st(p, .68, .85), w = h_F(u, v, 3, 3, 5, 89), vein = 1 - h_st(Math.abs(w - .5), 0, .012);
    let q = h_mx([178, 156, 118], [206, 184, 145], h_st(a, .25, .75)); q = h_mx(q, [160, 146, 118], h_st(b, .46, .8) * .5); q = h_mx(q, [222, 208, 178], vein * .22); const f = .93 + .14 * g;
    return [q[0] * f, q[1] * f, q[2] * f, a * .6 + g * .2 + .16 - pit * .32 - vein * .05, .66 + .22 * g + .12 * a]; }, 1024],
  flag: [1.3, .012, .93, (u, v) => {
    const a = h_F(u, v, 5, 7, 6, 101), b = h_F(u, v, 3, 3, 5, 111), l = h_F(u, v, 9, 9, 4, 131), g = h_F(u, v, 120, 120, 2, 121); let q = h_mx([142, 132, 113], [180, 168, 145], h_st(a, .25, .75));
    q = h_mx(q, [120, 114, 98], h_st(b, .48, .8) * .45); q = h_mx(q, [176, 174, 150], h_st(l, .62, .8) * .3); const f = .92 + .16 * g; return [q[0] * f, q[1] * f, q[2] * f, a * .8 + g * .12, .78 + .22 * g]; }],
  wood: [.6, .004, .9, (u, v) => {
    const g = h_F(u, v, 40, 2, 4, 141), f = h_F(u, v, 90, 4, 2, 151), b = h_F(u, v, 4, 2, 3, 161); let q = h_mx([126, 101, 74], [174, 146, 111], h_st(g, .28, .7)); q = h_mx(q, [160, 149, 132], h_st(b, .5, .75) * .5);
    const c = h_st(g * .6 + f * .4, .36, .27); q = h_mx(q, [66, 50, 36], c * .42); return [...q, g * .6 + f * .2 + .2 - c * .5]; }],
  lawn: [1.7, .016, 1, (u, v) => {
    const a = h_F(u, v, 5, 5, 4, 171), f = h_F(u, v, 110, 110, 2, 181), b = h_F(u, v, 3, 3, 3, 191); let q = h_mx([70, 78, 36], [124, 126, 66], h_st(f * .7 + a * .3, .25, .75)); q = h_mx(q, [146, 132, 84], h_st(b, .5, .78) * .5); return [...q, f]; }],
  soil: [.8, .02, 1, (u, v) => { const a = h_F(u, v, 14, 14, 5, 201), b = h_F(u, v, 40, 40, 2, 211); return [...h_mx(h_mx([52, 38, 26], [112, 88, 62], h_st(a, .25, .75)), [140, 126, 102], h_st(b, .72, .85) * .5), a]; }]
};
const h_TX = {}, h_MT = {};
const h_tex = name => {
  if (h_TX[name]) return h_TX[name]; const [tile, deep, rough, fn, px] = h_SURF[name], n = px || 512, c = new Uint8Array(n * n * 4), h = new Float32Array(n * n), m = new Uint8Array(n * n * 4), ro = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const q = fn(x / n, y / n), e = (y * n + x) * 4; for (let j = 0; j < 3; j++) { c[e + j] = Math.min(255, Math.max(0, q[j])); ro[e + j] = Math.min(255, (q[4] === undefined ? rough : q[4]) * 255); } c[e + 3] = ro[e + 3] = 255; h[y * n + x] = q[3]; }
  const s = deep / (2 * tile / n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const gx = (h[y * n + (x + 1) % n] - h[y * n + (x + n - 1) % n]) * s, gy = (h[((y + 1) % n) * n + x] - h[((y + n - 1) % n) * n + x]) * s, l = Math.hypot(gx, gy, 1), e = (y * n + x) * 4; m[e] = (-gx / l * .5 + .5) * 255; m[e + 1] = (-gy / l * .5 + .5) * 255; m[e + 2] = (1 / l * .5 + .5) * 255; m[e + 3] = 255; }
  const mk = (d, srgb) => { const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  return h_TX[name] = { map: mk(c, true), nor: mk(m, false), rou: mk(ro, false), tile, rough };
};
// turn: grain runs along x instead of y; vc: multiply by vertex colours
const h_mat = (name, tint = '#ffffff', turn = false, vc = false) => { const key = name + tint + turn + vc; if (h_MT[key]) return h_MT[key]; const s = h_tex(name), tw = q => { if (!turn) return q; const c = q.clone(); c.rotation = Math.PI / 2; c.needsUpdate = true; return c; }; const m = new THREE.MeshStandardMaterial({ map: tw(s.map), normalMap: tw(s.nor), roughnessMap: tw(s.rou), roughness: 1, metalness: 0, color: tint, vertexColors: vc }); m.userData.tile = s.tile; return h_MT[key] = m; };
const h_flat = (geo, m) => { const t = m.userData.tile, p = geo.attributes.position, u = geo.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / t, p.getZ(i) / t); const q = new THREE.Mesh(geo, m); q.receiveShadow = true; return q; };
const h_round = (r, n, wob, s = 1) => [...Array(n)].map((_, i) => { const a = i / n * Math.PI * 2, q = r + wob * (h_N(i / n * 26, .5, 26, 4, s) - .5) * 2; return [Math.cos(a) * q, Math.sin(a) * q]; });
// a cut round stone standing on y = 0: seamless side, soft worn edges, chips that only bite inward, grime in the vertex colours
const h_drum = (name, R, H, o = {}) => {
  const n = 240, e = o.e || .009, sd = o.seed || 1, TA = Math.PI * 2, t = h_tex(name).tile, rep = Math.max(1, Math.round(TA * R / t)), ts = TA * R / rep, uo = h_H(sd, 1, 7), vo = h_H(sd, 2, 7), P = [], U = [], C = [], I = [], starts = [];
  const strip = (rows, cap) => rows.forEach(([r0, y0, d, len], j) => { const b = P.length / 3; starts.push(b); for (let i = 0; i <= n; i++) {
    const f = i / n, a = f * TA, hi = y0 > H / 2, c1 = h_st(h_N(f * 34, hi ? .5 : 3.5, 34, 8, sd), .58, .92) * (.45 + .55 * h_N(f * 90, 1.5, 90, 8, sd + 3)), bite = c1 * Math.max(0, 1 - d / .022), cut = (o.chip || .013) * bite, r = Math.max(0, r0 - cut - .004 * h_N(f * 20, y0 * 12 + .5, 20, 64, sd + 5) * r0 / R), y = y0 + (hi ? -1 : 1) * cut * .7, x = Math.cos(a) * r, z = Math.sin(a) * r;
    P.push(x, y, z); cap ? U.push(x / t + uo, z / t + vo) : U.push(f * rep + uo, len / ts + vo);
    const lf = h_N(x * 5 + y * 3 + 32, z * 5 - y * 4 + 32, 64, 64, sd + 9), l2 = h_N(x * 17 + y * 9 + 32, z * 17 - y * 11 + 32, 64, 64, sd + 13); let m = (.82 + .2 * lf + .1 * l2) * (1 + .14 * bite); if (!cap) { m *= 1 - (o.joint || 0) * Math.exp(-d / .016) * (.55 + .45 * l2); m *= 1 - (o.streak || 0) * h_st(h_N(f * 64, .5, 64, 4, sd + 11), .55, .95) * (.5 + .5 * lf); }
    const ft = (o.foot || 0) * h_st(y + .07 * (lf - .5) + .05 * (l2 - .5), .15, .01); C.push(...h_mx([m, m * .985, m * .955], [.3, .29, .19], ft)); }
    if (j) for (let i = 0; i < n; i++) { const A = b - n - 1 + i, B = A + 1, c = b + i, D = c + 1; I.push(A, c, B, B, c, D); } });
  const q0 = Math.PI / 4, arc = [0, 1, 2, 3, 4].map(j => j * Math.PI / 8), eg = e * q0, inn = [0, .008, .02, .05, .12, .24].filter(v => v < R - e), side = [];
  strip([[0, 0, 1, 0], ...inn.slice().reverse().map(v => [R - e - v, 0, eg + v, 0])], true);
  let L = 0; arc.forEach(q => side.push([R - e + e * Math.sin(q), e - e * Math.cos(q), e * Math.abs(q - q0), e * q])); L = e * Math.PI / 2;
  [e + .006, e + .016, H * .3, H * .5, H * .7, H - e - .016, H - e - .006].filter(y => y > e + .002 && y < H - e - .002).sort((a, b) => a - b).forEach(y => side.push([R, y, eg + Math.min(y - e, H - e - y), L + y - e]));
  arc.forEach(q => side.push([R - e + e * Math.cos(q), H - e + e * Math.sin(q), e * Math.abs(q - q0), L + H - 2 * e + e * q])); strip(side, false);
  strip([...inn.map(v => [R - e - v, H, eg + v, 0]), [0, H, 1, 0]], true);
  // the three strips are joined only by position, so remove the two zero-width bridges by building each strip with its own rows
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
  const N = g.attributes.normal; starts.forEach(b => { const x = N.getX(b) + N.getX(b + n), y = N.getY(b) + N.getY(b + n), z = N.getZ(b) + N.getZ(b + n), l = Math.hypot(x, y, z) || 1; N.setXYZ(b, x / l, y / l, z / l); N.setXYZ(b + n, x / l, y / l, z / l); });
  const q = new THREE.Mesh(g, h_mat(name, o.tint || '#ffffff', false, true)); q.castShadow = q.receiveShadow = true; return q;
};
// flat patch with feathered edges. rows from outside to inside: [radius, alpha]
const h_soft = (rows, shape, color, rough) => { const n = 96, P = [], N = [], C = [], I = []; rows.forEach(([r, al], j) => { for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, q = r * shape(a); P.push(Math.cos(a) * q, 0, Math.sin(a) * q); N.push(0, 1, 0); C.push(1, 1, 1, al); if (j && i < n) { const c = j * (n + 1) + i, A = c - n - 1; I.push(A, c, A + 1, A + 1, c, c + 1); } } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); g.setIndex(I); const q = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, vertexColors: true, transparent: true, depthWrite: false })); q.receiveShadow = true; return q; };

// ---------- planting ----------
const h_geo = (pos, nor, idx) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2)); const both = []; for (let i = 0; i < idx.length; i += 3) both.push(idx[i], idx[i + 1], idx[i + 2], idx[i], idx[i + 2], idx[i + 1]); g.setIndex(both); return g; };
const h_blade = () => h_geo([-.0028, 0, 0, .0028, 0, 0, -.002, .032, .005, .002, .032, .005, 0, .06, .018], [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], [0, 1, 2, 1, 3, 2, 2, 3, 4]);
// a small spray of leaves, facing +z
const h_leaf = (n, spread, len, wd) => { const P = [], N = [], I = [], R = (i, s) => h_H(i, s, 77) * 2 - 1; for (let i = 0; i < n; i++) { const c = [R(i, 1) * spread, R(i, 2) * spread, R(i, 3) * spread * .5], d = new THREE.Vector3(R(i, 4), R(i, 5) - .25, R(i, 6) * .6).normalize(), s = new THREE.Vector3(R(i, 7), R(i, 8), R(i, 9)).cross(d).normalize(), nn = new THREE.Vector3(R(i, 10) * .6, R(i, 11) * .6 + .25, 1).normalize(), L = len * (.7 + .5 * h_H(i, 12, 77)); const at = (a, b) => P.push(c[0] + d.x * a + s.x * b, c[1] + d.y * a + s.y * b, c[2] + d.z * a + s.z * b); at(0, 0); at(L * .22, wd * .36); at(L * .55, wd * .46); at(L * .84, wd * .24); at(L, 0); at(L * .84, -wd * .24); at(L * .55, -wd * .46); at(L * .22, -wd * .36); for (let j = 0; j < 8; j++) { const e = j && j !== 4 ? (j < 4 ? .55 : -.55) : 0; N.push(nn.x + s.x * e, nn.y + s.y * e, nn.z + s.z * e); } const b = i * 8; for (let j = 1; j < 7; j++) I.push(b, b + j, b + j + 1); } return h_geo(P, N, I); };
const h_white = () => h_MT.white || (h_MT.white = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .9 }));
const h_tint = (q, n, f) => { const c = new THREE.Color(); for (let i = 0; i < n; i++) { const [hex, m] = f(i); q.setColorAt(i, c.set(hex).multiplyScalar(m)); } return q; };
// blobs: [{ at, r: [x, y, z], n, s, cols }]
const h_plant = (K, k, geo, blobs, cast = true) => { const L = []; blobs.forEach((b, j) => { for (let i = 0; i < b.n; i++) { const e = j * 997 + i, a = k.rand(e) * k.TAU, y = 1 - 1.75 * k.rand(e + .31), c = Math.sqrt(Math.max(0, 1 - y * y)), D = [Math.cos(a) * c, y, Math.sin(a) * c], q = .74 + .34 * k.rand(e + .63); L.push({ at: b.at.map((v, m) => v + D[m] * b.r[m] * q), rot: [Math.atan2(-D[1], D[2]), Math.asin(k.clamp(D[0], -1, 1)), k.rand(e + .77) * k.TAU], s: b.s * (.7 + .6 * k.rand(e + .5)), c: b.cols[e % b.cols.length], m: (.62 + .3 * (y + .75)) * (.8 + .4 * k.rand(e + .9)) }); } }); const q = K.many(L.length, new THREE.Mesh(geo, h_white()), i => L[i]); q.castShadow = cast; return h_tint(q, L.length, i => [L[i].c, L[i].m]); };

// ---------- rope that can be re-laid along any path every frame; 4th number of a point is its squash ----------
const h_rope = (K, r = .022, n = 210) => {
  const S = 12, pos = new Float32Array(n * S * 3), nor = new Float32Array(n * S * 3), col = new Float32Array(n * S * 3), idx = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < S; j++) { const w = [1, .72, .34, .72][(i + j) % 4] * (.8 + .4 * h_H(i, j, 3)); col.set([.44 * w, .32 * w, .185 * w], (i * S + j) * 3); if (i < n - 1) { const a = i * S + j, b = i * S + (j + 1) % S; idx.push(a, b, a + S, b, b + S, a + S); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
  m.lay = (pts, c0 = 0) => {
    let p = pts.map(q => [q[0], q[1], q[2], q[3] === undefined ? 1 : q[3]]);
    for (let z = 0; z < 2; z++) { const o = [p[0]]; for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1]; o.push(a.map((v, j) => v * .75 + b[j] * .25), a.map((v, j) => v * .25 + b[j] * .75)); } o.push(p[p.length - 1]); p = o; }
    const L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1], p[i][2] - p[i - 1][2]));
    const tot = L[L.length - 1], s0 = Math.min(Math.max(0, c0), tot - .05), R = []; let q = 0;
    for (let i = 0; i < n; i++) { const s = s0 + (tot - s0) * i / (n - 1); while (q < L.length - 2 && L[q + 1] < s) q++; const f = (s - L[q]) / Math.max(1e-6, L[q + 1] - L[q]); R.push(p[q].map((v, j) => v + (p[q + 1][j] - v) * f)); }
    let N = null;
    for (let i = 0; i < n; i++) {
      const a = R[Math.max(0, i - 1)], b = R[Math.min(n - 1, i + 1)]; let T = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const l = Math.hypot(...T) || 1; T = T.map(v => v / l);
      if (!N) N = Math.abs(T[1]) < .9 ? [0, 1, 0] : [1, 0, 0];
      const dt = N[0] * T[0] + N[1] * T[1] + N[2] * T[2]; N = N.map((v, j) => v - T[j] * dt); const nl = Math.hypot(...N) || 1; N = N.map(v => v / nl);
      const B = [T[1] * N[2] - T[2] * N[1], T[2] * N[0] - T[0] * N[2], T[0] * N[1] - T[1] * N[0]], w = R[i][3], wd = 1.8 - .8 * w;
      for (let j = 0; j < S; j++) { const an = j / S * 6.2832, c = Math.cos(an), s = Math.sin(an), x = N[0] * c + B[0] * s, y = N[1] * c + B[1] * s, z = N[2] * c + B[2] * s, e = (i * S + j) * 3, u = r * [1.05, .97, .84, .97][(i + j) % 4]; pos[e] = R[i][0] + x * u * wd; pos[e + 1] = R[i][1] + y * u * w; pos[e + 2] = R[i][2] + z * u * wd; nor[e] = x; nor[e + 1] = y; nor[e + 2] = z; }
    }
    g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true; return m;
  };
  return m;
};
const h_sp = (p, x, y, z) => { const c = Math.cos(p.rz || 0), s = Math.sin(p.rz || 0); return [p.x + x * c - y * s, p.y + x * s + y * c, z]; };
const h_under = (p, Z, flat, low) => [-.24, -.09, .09, .24].map(X => { if (low) return [X, h_BT + .024, Z, 1]; const q = h_sp(p, X - p.x, -.022 + .011 * flat, Z); q.push(1 - .5 * flat); return q; });
const h_hung = (p, Z, hx, hy, slack, flat) => { const side = s => { const e = h_sp(p, s * .51, .085, Z); return [[(e[0] + hx) * .5 + s * .13 * slack, (e[1] + hy) / 2 - .1 * slack, Z * .5], e, h_sp(p, s * .528, .03, Z), h_sp(p, s * .495, -.022, Z)]; }; return [[hx, hy, 0], ...side(-1), ...h_under(p, Z, flat, false), ...side(1).reverse(), [hx, hy, 0]]; };
// slings unhooked: ends on the paving at the left, pulled tight out of the picture on the right
const h_laid = (p, Z, flat, tug, c, low, vib) => { const f = Math.min(1, Math.max(0, (c - 1.7) / .5)), y = low ? h_BT + .024 : p.y - .013, sag = .1 * (1 - tug), mix = (a, b) => a + (b - a) * f, X = p.x;
  return [[X - 1.0, .062, Z * 1.3], [X - .8, .062, Z], [X - .64, .25, Z], [X - .575, y - .08, Z], [X - .49, y, Z], ...h_under(p, Z, flat, low), [X + .54, mix(y, .3), Z], [1.6, mix(y + .07 - sag + vib, .12), Z * 1.08], [2.9, mix(y + .17 - sag - vib, .4), Z * 1.18], [4.4, 1.08, Z * 1.3]]; };

// ---------- small props ----------
const h_ice = K => K.group(K.box(.105, .076, .105, K.mat('glass', '#a3d8ee', { opacity: .68 }), { at: [0, .038, 0], r: .013 }), K.ball(.034, 'matte', { color: '#eaf8ff', at: [.004, .036, -.004], mat: { opacity: .5 } }), K.ball(.022, 'matte', { color: '#ffffff', at: [-.016, .045, .012], mat: { opacity: .34 } }), K.many(12, K.ball(.0028, 'matte', { color: '#ffffff' }), i => ({ at: [(h_H(i, 1, 5) - .5) * .08, .012 + h_H(i, 2, 5) * .052, (h_H(i, 3, 5) - .5) * .08], s: .6 + h_H(i, 4, 5) })));
const h_glass = K => { const liq = K.group(K.cyl(.0345, .031, .1, 'plastic', { color: '#ead27a', at: [0, .05, 0], mat: { opacity: .82, rough: .12 } })); liq.position.y = -.049; const g = K.group(K.cyl(.038, .034, .12, 'glass', { open: true, color: '#eef6f6', cast: false }), K.cyl(.034, .033, .01, 'glass', { at: [0, -.055, 0], color: '#eef6f6' }), K.ring(.038, .002, 'glass', { color: '#ffffff', at: [0, .06, 0], rot: [Math.PI / 2, 0, 0] }), liq); g.liq = liq; return g; };
const h_pot = K => { const soup = K.group(K.cyl(.163, .163, .008, 'matte', { color: '#c8682f', seg: 96 }), K.many(26, K.ball(.008, 'matte', { color: '#566a30' }), i => ({ at: [Math.cos(i * 2.4) * .028 * Math.sqrt(i + 1), .005, Math.sin(i * 2.4) * .028 * Math.sqrt(i + 1)], rot: [0, i, 0], s: [1.3, .35, .6] })), K.many(9, K.cyl(.013, .013, .008, 'ceramic', { color: '#c47d36', seg: 14 }), i => ({ at: [Math.cos(i * 2.1 + 1) * (.04 + .01 * i), .005, Math.sin(i * 2.1 + 1) * (.04 + .01 * i)], rot: [.2, 0, .1] }))); soup.position.y = .176;
  const g = K.group(K.cyl(.166, .152, .18, 'ceramic', { color: '#7e3a2c', at: [0, .09, 0], open: true, mat: { double: true } }), K.cyl(.15, .15, .008, 'ceramic', { color: '#5e2a20', at: [0, .004, 0] }), K.ring(.166, .007, 'ceramic', { color: '#d9cdb4', at: [0, .182, 0], rot: [Math.PI / 2, 0, 0] }), soup, ...[-1, 1].map(s => K.ring(.034, .009, 'ceramic', { color: '#5a2a20', at: [s * .182, .14, 0], rot: [Math.PI / 2, 0, 0] })), h_bar(K, [.03, .14, .03], [.15, .33, .06], .006, 'wood', { color: '#b49a78' })); g.soup = soup; return g; };
const h_stool = (K, tint) => K.group(K.cyl(.165, .16, .035, h_mat('wood', tint), { at: [0, .45, 0] }), h_flat(new THREE.CircleGeometry(.158, 28).rotateX(-Math.PI / 2).translate(0, .4685, 0), h_mat('wood', tint)), ...[0, 1, 2].map(i => { const a = i * 2.094 + .4; return h_bar(K, [Math.cos(a) * .17, 0, Math.sin(a) * .17], [Math.cos(a) * .09, .44, Math.sin(a) * .09], .016, h_mat('wood', tint)); }), K.ring(.128, .007, h_mat('wood', '#b0a088'), { at: [0, .2, 0], rot: [Math.PI / 2, 0, 0] }));
const h_hat = (K, straw, band) => K.group(K.lathe([[.215, .004], [.17, .012], [.115, .01], [.108, .06], [.095, .098], [.05, .108], [0, .104]], 'matte', { color: straw }), K.ring(.112, .011, 'cloth', { color: band, at: [0, .026, 0], rot: [Math.PI / 2, 0, 0] }), ...[.14, .165, .19].map(r => K.ring(r, .0025, 'matte', { color: '#b59a66', at: [0, .014, 0], rot: [Math.PI / 2, 0, 0] })));
const h_clay = (K, r, h) => K.lathe([[0, .01], [r * .68, 0], [r * .95, h * .82], [r * 1.08, h * .83], [r * 1.08, h], [r * .92, h], [r * .88, h * .8], [0, h * .8]], h_mat('lime', '#c48a66'));

// ---------- one garden, at a given stage. s: { tripod, wood, ice, tubIce } ----------
const h_site = (K, k, s = {}) => {
  const w = K.world({ light: 'day', sun: h_AZ0, ground: 'grass', groundColor: '#c0b48c', hillColor: '#87936e', tufts: 0, shadow: 6, exposure: .9 }), o = { world: w }, P2 = Math.PI / 2; h_sun(w);
  const D = w.userData.dir; o.umAt = (x, z, y) => [x + D.x / D.y * (2.1 - y), z + D.z / D.y * (2.1 - y)];
  // the heavy foot sits a little lower on the lawn than on the paving
  o.umY = (x, z) => -.038 * h_st(Math.hypot(x, z), 1.72, 2.1);
  // lawn: textured turf with thousands of short blades
  const turf = new THREE.PlaneGeometry(40, 50, 1, 1).rotateX(-P2).translate(0, .003, -4); w.put(h_flat(turf, h_mat('lawn')));
  const bl = h_blade(), grass = K.many(36000, new THREE.Mesh(bl, h_white()), i => { const x = -1.6 + k.rand(i + 3) * 5.8, z = -3.7 + k.rand(i * 1.7 + 3.4) * 7; return Math.hypot(x, z) < 1.63 + .06 * k.rand(i + .8) ? null : { at: [x, .002, z], rot: [(k.rand(i + 5) - .5) * .9, i * 2.4, (k.rand(i + 8) - .5) * .9], s: .55 + k.rand(i + 2) * .75 }; }); grass.castShadow = false;
  w.put(h_tint(grass, 36000, i => [['#7d8a42', '#93954e', '#69793a', '#a89a60', '#848c48'][i % 5], .75 + .5 * k.rand(i + .2)]));
  // round flagstone patch, bedded in soil with moss and weeds in the joints
  w.put(K.cyl(1.64, 1.66, .024, h_mat('soil'), { at: [0, .008, 0] }), h_flat(new THREE.CircleGeometry(1.64, 64).rotateX(-P2).translate(0, .021, 0), h_mat('soil', '#d8ccb0')), K.slab(h_round(.38, 60, .004), .026, h_mat('flag', '#efe6d2'), { rot: [-P2, 0, 0], at: [0, .021, 0], bevel: .006 }));
  const J = [], ring = (n, a, b, off) => { for (let i = 0; i < n; i++) { const g = .013, t1 = i / n * k.TAU + off + (k.rand(i + n) - .5) * .1, t2 = (i + 1) / n * k.TAU + off + (k.rand((i + 1) % n + n) - .5) * .1, pts = [], wb = j => (k.rand(i * 31 + j + n) - .5) * .014; J.push([t1, a, b]); for (let j = 0; j <= 9; j++) { const q = k.lerp(t1 + g / b, t2 - g / b, j / 9); pts.push([Math.cos(q) * (b + wb(j)), Math.sin(q) * (b + wb(j))]); } for (let j = 9; j >= 0; j--) { const q = k.lerp(t1 + g / a, t2 - g / a, j / 9); pts.push([Math.cos(q) * (a + wb(j + 20)), Math.sin(q) * (a + wb(j + 20))]); } w.put(K.slab(pts, .026, h_mat('flag', ['#ffffff', '#e6dcc8', '#f3e8d2', '#d6cdbb', '#eadcc0'][(i * 3 + n) % 5]), { rot: [-P2, 0, 0], at: [0, .019 + .003 * k.rand(i + n), 0], bevel: .007 })); } };
  ring(7, .42, .975, .2); ring(12, 1.005, 1.585, 0);
  const weeds = K.many(1500, new THREE.Mesh(bl, h_white()), i => { let r, a; const m = i % 5; if (m < 2) { const q = J[i % J.length]; a = -q[0] + (k.rand(i) - .5) * .012; r = k.lerp(q[1], q[2], k.rand(i + .4)); } else { a = k.rand(i) * k.TAU; r = [.99, 1.6, .388][m - 2] + (k.rand(i + .6) - .5) * .016; } return h_N(a * 3 + 20, r * 5, 64, 64, 9) < .45 ? null : { at: [Math.cos(a) * r, .024, Math.sin(a) * r], rot: [(k.rand(i + 5) - .5) * 1.1, i, (k.rand(i + 8) - .5) * 1.1], s: .4 + k.rand(i + 2) * .45 }; });
  w.put(h_tint(weeds, 1500, i => [['#5f7034', '#74803c', '#8a8a4c'][i % 3], .8 + .4 * k.rand(i)]));
  const lf = h_leaf(1, 0, .05, .024); w.put(h_tint(K.many(60, new THREE.Mesh(lf, h_white()), i => { const a = k.rand(i + 60) * k.TAU, r = .5 + 2.1 * k.rand(i + 90); return Math.cos(a) * r < -1.5 ? null : { at: [Math.cos(a) * r, r < 1.6 ? .049 : .05, Math.sin(a) * r], rot: [-P2 + (k.rand(i) - .5) * .35, 0, i], s: .6 + .6 * k.rand(i + 1) }; }), 60, i => [['#a58a48', '#8b7a3e', '#b09a5c', '#7d6a3c'][i % 4], 1]));
  for (let i = 0; i < 9; i++) w.put(K.slab(h_round(.2 + .02 * k.rand(i), 26, .02, i + 2), .02, h_mat('flag', i % 2 ? '#e6dcc8' : '#f6ecd8'), { rot: [-P2, 0, i], at: [1.5 + Math.sin(i * 2) * .06, .014, -1.95 - i * .5], bevel: .006 }));
  // old brick walls with stone copings
  const br = h_mat('brick'), cop = h_mat('lime', '#e8ddc8');
  const wall = (x, y, z, a, b, c) => w.put(K.box(a, b, c, br, { at: [x, y, z], r: .008 }));
  wall(-1.75, .5, -1.2, .24, 1.0, 5.8); wall(-3.05, .95, -4, 7.9, 1.9, .24); wall(5.1, .95, -4, 6, 1.9, .24);
  for (let i = 0; i < 9; i++) w.put(K.box(.335 + .01 * k.rand(i), .06, .648, cop, { at: [-1.75, 1.03 - .002 * k.rand(i + 3), -3.78 + i * .652], rot: [0, (k.rand(i + 7) - .5) * .02, 0], r: .012 }));
  for (let i = 0; i < 12; i++) { const l = i < 6, x = l ? -2.94 + i * .71 : 2.68 + (i - 6) * .71; if (x < .9 || !l) w.put(K.box(.705, .07, .34, cop, { at: [x, 1.935 - .003 * k.rand(i), -4], rot: [0, (k.rand(i + 2) - .5) * .016, 0], r: .014 })); }
  for (const x of [.86, 2.14]) w.put(K.box(.34, 2.1, .34, br, { at: [x, 1.05, -4], r: .008 }), K.box(.43, .08, .43, cop, { at: [x, 2.14, -4], r: .016 }), K.ball(.115, cop, { at: [x, 2.285, -4] }));
  // gate, hinged on its left side
  const gm = h_mat('wood', '#b9c0a6'), gx = h_mat('wood', '#a4ac92', true), gate = K.group(); for (let i = 0; i < 6; i++) gate.add(K.box(.138, 1.5 + .1 * Math.sin((i + .5) / 6 * Math.PI) - .012 * k.rand(i), .025, gm, { at: [.08 + i * .147, .85 + .05 * Math.sin((i + .5) / 6 * Math.PI), 0], r: .005 }));
  gate.add(K.box(.88, .1, .03, gx, { at: [.445, .35, .028], r: .005 }), K.box(.88, .1, .03, gx, { at: [.445, 1.35, .028], r: .005 }), h_bar(K, [.06, .38, .03], [.83, 1.32, .03], .022, gm), ...[.35, 1.35].flatMap(y => [K.box(.3, .035, .012, 'metal', { color: '#3a3029', at: [.13, y, .05], r: .003 }), ...[.03, .13, .23].map(x => K.ball(.008, 'metal', { color: '#241d18', at: [x, y, .057] }))]), K.ring(.035, .007, 'metal', { color: '#3a3029', at: [.82, .95, .035] })); gate.position.set(1.05, 0, -4); w.put(gate); o.gate = gate;
  // lavender bed, ivy, clay pots
  const spr = h_leaf(8, .1, .085, .03), fine = h_leaf(16, .1, .13, .009), lx = i => i < 11 ? -1.42 + i * .19 : 2.6 + (i - 11) * .3;
  w.put(K.box(2.3, .05, .52, h_mat('soil'), { at: [-.5, .012, -3.62], r: .02 }), K.box(2.9, .05, .52, h_mat('soil'), { at: [3.85, .012, -3.62], r: .02 }));
  w.put(h_plant(K, k, fine, [...Array(20)].map((_, i) => ({ at: [lx(i), .15, -3.6 + (i % 2) * .1], r: [.17, .2, .17], n: 60, s: .9, cols: ['#8f9a78', '#7c8a66', '#a3aa88'] }))));
  const lp = i => { const b = i % 20, a = k.rand(i) * k.TAU, r = k.rand(i + 50) * .23, h = .34 + k.rand(i + 9) * .22 - r * .5; return { b, a, r, h, x: lx(b) + Math.cos(a) * r, z: -3.58 + Math.sin(a) * r }; };
  const lav = K.many(900, K.cone(.012, .1, 'matte', { color: '#ffffff', seg: 6 }), i => { const q = lp(i); return { at: [q.x, q.h + .06, q.z], rot: [Math.sin(q.a) * q.r * 1.7, 0, -Math.cos(q.a) * q.r * 1.7], s: .7 + k.rand(i + 4) * .7 }; }); w.put(h_tint(lav, 900, i => [['#7f6a9c', '#8f7cae', '#6e5a8c', '#a08fb4'][i % 4], .85 + .3 * k.rand(i)]));
  w.put(K.many(900, K.cyl(.0025, .0025, 1, 'matte', { color: '#8b9468', seg: 4 }), i => { const q = lp(i); return { at: [q.x - Math.cos(q.a) * q.r * .25, q.h * .5 + .02, q.z - Math.sin(q.a) * q.r * .25], rot: [Math.sin(q.a) * q.r * 1.7, 0, -Math.cos(q.a) * q.r * 1.7], s: [1, q.h, 1] }; }));
  const ivy = ['#4c5c30', '#5d6d38', '#3f4e2a', '#76803f'];
  w.put(h_plant(K, k, spr, [[-1.3, 1.5, .55, .5], [-.75, 1.78, .5, .24], [-1.5, .95, .3, .55], [-.2, 1.9, .3, .13], [2.75, 1.55, .5, .5], [3.4, 1.8, .6, .25], [.62, 1.0, .16, .55], [.7, 1.65, .16, .4]].map(([x, y, a, b]) => ({ at: [x, y, -3.86], r: [a, b, .06], n: Math.round(620 * a * b) + 60, s: .95, cols: ivy })).concat([[-1.68, .8, -2.9, .5, .35], [-1.68, .98, -2.3, .4, .14]].map(([x, y, z, a, b]) => ({ at: [x, y, z], r: [.09, b, a], n: 170, s: .9, cols: ivy })))));
  const pots = [[2.42, -3.42, .15, .27], [-1.36, -2.35, .14, .24], [-1.38, 1.5, .15, .27]]; pots.forEach(([x, z, r, h]) => { const q = h_clay(K, r, h); q.position.set(x, .003, z); w.put(q); }); w.put(h_plant(K, k, spr, pots.map(([x, z, r, h]) => ({ at: [x, h + .1, z], r: [r * 1.15, .17, r * 1.15], n: 90, s: .8, cols: ['#6d7c42', '#83904e', '#56673a'] }))));
  // distance: old house, big trees, hedges on every side the camera can see
  const H = K.make.house({ wall: br, roofColor: '#8f7566', door: '#5a6a68' }); H.position.set(-6.5, 0, -28); H.rotation.y = .25; w.put(H);
  const TR = [[-12, -24, 1.35], [-1.6, -21, 1.15], [3.6, -27, 1.45], [8.5, -23, 1.3], [13, -30, 1.6], [-4, -38, 1.7], [.8, -13, .62], [5.4, -12, .8], [-7.6, -1.2, .95], [-9.5, -7, 1.2], [-9, 4.5, 1.05], [10.5, -6.5, 1.1]], bs = [], big = h_leaf(30, .46, .17, .1), core = K.mat('matte', '#2a3620');
  TR.forEach(([x, z, q], i) => { w.put(h_bar(K, [x, 0, z], [x + .1, 3 * q, z], .2 * q, h_mat('wood', '#8d8172'), { r1: .1 * q })); for (let j = 0; j < 7; j++) { const a = k.rand(i * 9 + j) * k.TAU, r = j ? (.7 + .75 * k.rand(i + j * 3)) * q : 0, R = (.95 + .55 * k.rand(i * 5 + j)) * q, at = [x + Math.cos(a) * r, (3 + 2 * k.rand(i + j * 5)) * q, z + Math.sin(a) * r]; bs.push({ at, r: [R, R * .8, R], n: 130, s: .75 * Math.max(.7, q), cols: ['#66753a', '#7a8745', '#556631', '#8d9450'] }); const c = K.ball(R * .82, core, { at, cast: false }); c.scale.y = .8; w.put(c); } });
  const hedge = (x, z, rx, rz, i) => { bs.push({ at: [x, .75, z], r: [rx, .95 + .3 * k.rand(i), rz], n: 110, s: .5, cols: ['#5e6c36', '#74803f', '#4d5c2e'] }); w.put(K.ball(.8, core, { at: [x, .75, z], cast: false })); };
  for (let i = 0; i < 9; i++) { const x = -7 + i * 1.9; if (Math.abs(x - 1.6) > 1.02) hedge(x, -9.5 - (i % 3) * .6, 1.2, .7, i); }
  for (let i = 0; i < 8; i++) { hedge(-3 + i * 1.4, -14.5, 1.1, .7, i + 20); hedge(-4.4 - (i % 2) * .3, -3.2 + i * 1.15, .75, 1, i + 40); hedge(6.5 + (i % 2) * .3, -3.2 + i * 1.15, .75, 1, i + 60); } w.put(h_plant(K, k, big, bs, false));
  // base: three worn limestone drums, each cut from a different part of the stone
  w.put(K.cyl(.325, .325, .68, h_mat('lime', '#6d6350'), { at: [0, .385, 0] })); for (let i = 0; i < 3; i++) { const q = h_drum('lime', .35, .2325, { seed: 3 + i * 8, tint: ['#e6cfa2', '#f0dab0', '#f8e4bd'][i], joint: .5, streak: .2, foot: i ? 0 : .85 }); q.position.y = .0365 + i * .2353; q.rotation.y = i * 2.1; w.put(q); }
  const mossG = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), h_white()), moss = K.many(1100, mossG, i => { const lv = [0, 0, 0, 1, 2][i % 5], a = k.rand(i + 7) * k.TAU, y = [.044, .2705, .506][lv]; if (h_N(a * 2.5 + 3, lv * 3 + .5, 32, 32, 6) < (lv ? .56 : .42)) return null; const u = k.rand(i + .4), up = lv ? (u - .5) * .012 : u * u * .035, r = lv ? .3465 : .349 + .02 * k.rand(i + .7) * (1 - u); return { at: [Math.cos(a) * r, y + up, Math.sin(a) * r], rot: [0, -a, 0], s: [.0032 + .003 * k.rand(i + 2), .003 + .003 * k.rand(i + 3), .004 + .004 * k.rand(i + 4)] }; });
  w.put(h_tint(moss, 1100, i => [['#5c6a34', '#707a3e', '#4b5a2c', '#84874c'][i % 4], .75 + .5 * k.rand(i + .1)]));
  // soft dirt where the base meets the paving
  const grime = h_soft([[.56, 0], [.47, .14], [.4, .4], [.355, .72], [.3, .72]], a => 1 + .05 * Math.sin(3 * a + 1) + .035 * Math.sin(7 * a), '#3d3424', 1); grime.position.y = .0432; w.put(grime);
  // tabletop, origin at the centre of its underside
  const top = K.group(h_drum('honey', .55, .06, { e: .007, seed: 5, chip: .01, joint: .12 })), slab = K.group(top); w.put(slab); o.slab = slab;
  // tripod, winch, pulley, hook
  const tri = K.group(), feet = [[1.04, .6], [-1.04, .6], [0, -1.2]], poles = ['#f0dcc0', '#dcc6a8', '#cdb696'].map(c => h_mat('wood', c)), iron = '#4a443e', red = '#74402f'; o.tri = tri;
  feet.forEach(([x, z], i) => { const L = 1.07, off = [[.02, .03], [-.03, .02], [0, -.03]][i]; tri.add(h_bar(K, [x, .04, z], [x * (1 - L) + off[0], .04 + 2.86 * L, z * (1 - L) + off[1]], .047, poles[i], { r1: .035 })); const u = f => [x * (1 - f), .04 + 2.86 * f, z * (1 - f)]; tri.add(h_bar(K, u(0), u(.03), .052, 'metal', { color: iron })); [.18, .37, .52, .63, .77].forEach((f, j) => { const p = u(f), q = K.ball(.02, h_mat('wood', '#8a725a')), a = j * 2.3 + i; q.position.set(p[0] + Math.cos(a) * .034, p[1], p[2] + Math.sin(a) * .034); q.scale.set(1, 1.5, 1); tri.add(q); }); });
  for (let i = 0; i < 6; i++) tri.add(K.ring(.07, .011, 'cloth', { color: i % 2 ? '#b3966a' : '#a08458', at: [0, 2.79 + i * .02, 0], rot: [P2 + (i % 2 ? .08 : -.06), 0, 0] }));
  tri.add(h_bar(K, [0, 2.8, 0], [0, 2.72, 0], .012, 'metal', { color: '#333' }), K.cyl(.06, .06, .03, 'metal', { color: '#6a665f', at: [0, 2.68, 0], rot: [P2, 0, 0] }), K.box(.09, .14, .008, 'metal', { color: red, at: [0, 2.69, .024], r: .003 }), K.box(.09, .14, .008, 'metal', { color: red, at: [0, 2.69, -.024], r: .003 }));
  const wf = .3, wp = [1.04 * (1 - wf) + .07, .04 + 2.86 * wf, .6 * (1 - wf) + .04], win = K.group(K.box(.2, .2, .012, 'metal', { color: '#5a4238', at: [0, 0, -.02], r: .003 }), K.cyl(.045, .045, .16, 'metal', { color: '#8c8880', at: [0, 0, .06], rot: [0, 0, P2] }), ...[0, 1, 2, 3, 4, 5, 6].map(i => K.ring(.05, .0065, 'metal', { color: '#5f5a54', at: [-.045 + i * .015, 0, .06], rot: [0, P2, 0] })), ...[-1, 1].map(q => K.cyl(.085, .085, .012, 'metal', { color: red, at: [q * .085, 0, .06], rot: [0, 0, P2] })), ...[-1, 1].flatMap(a => [-1, 1].map(b => K.cyl(.01, .01, .014, 'metal', { color: '#8c8880', at: [a * .08, b * .08, -.01], rot: [P2, 0, 0], seg: 6 }))));
  const crank = K.group(K.box(.014, .2, .03, 'metal', { color: iron, at: [-.02, .09, 0], r: .004 }), K.cyl(.02, .017, .11, h_mat('wood', '#e2c8a0'), { at: [-.075, .18, 0], rot: [0, 0, P2] }), K.cyl(.018, .018, .08, 'metal', { color: iron, rot: [0, 0, P2] })), gear = K.many(18, K.box(.014, .014, .012, 'metal', { color: '#6a4236', r: 0 }), i => ({ at: [.085, Math.cos(i / 18 * k.TAU) * .088, Math.sin(i / 18 * k.TAU) * .088], rot: [i / 18 * k.TAU, 0, 0] })), gg = K.group(gear); gg.position.z = .06; crank.position.set(-.115, 0, .06); win.add(crank, gg); win.position.set(...wp); win.rotation.y = 1.047; tri.add(win, h_bar(K, [wp[0] + .03, wp[1] + .04, wp[2] + .02], [.05, 2.7, .03], .006, 'metal', { color: '#6a665f' }));
  const cable = K.cyl(.007, .007, 1, 'steel', { color: '#6a665f', seg: 8 }), hook = K.group(K.box(.06, .09, .045, 'metal', { color: '#5e4a3e', at: [0, .1, 0], r: .012 }), K.ring(.036, .012, 'steel', { color: '#5a564f', at: [0, .02, 0] })); tri.add(cable, hook);
  tri.visible = s.tripod !== false; w.put(tri); if (s.tripod === false) for (let i = 0; i < 3; i++) w.put(h_bar(K, [-1.25 + i * .15, 0, -3.0], [-1.15 + i * .13, 2.78, -4.03], .047, poles[i], { r1: .035 }));
  o.ropes = [h_rope(K), h_rope(K)]; w.put(...o.ropes);
  // canvas umbrella
  const pw = h_mat('wood', '#e6cfae'), um = K.group(K.cyl(.22, .25, .09, h_mat('lime', '#b5aea0'), { at: [0, .087, 0] }), K.cyl(.035, .045, .18, 'metal', { color: iron, at: [0, .21, 0] }), K.cyl(.021, .021, 2.3, pw, { at: [0, 1.25, 0] }), K.ball(.032, pw, { at: [0, 2.44, 0] }));
  const cm = K.mat('cloth', '#e9dcc0', { double: true, flat: true }), cone = new THREE.Mesh(new THREE.ConeGeometry(.86, .34, 8, 1, true), cm); cone.position.y = 2.23; cone.castShadow = cone.receiveShadow = true; um.add(cone, K.cyl(.86, .85, .09, cm, { seg: 8, open: true, at: [0, 2.017, 0] }));
  for (let i = 0; i < 8; i++) { const a = i / 8 * k.TAU; um.add(h_bar(K, [0, 2.37, 0], [Math.sin(a) * .84, 2.05, Math.cos(a) * .84], .007, pw, { seg: 6 }), h_bar(K, [0, 1.85, 0], [Math.sin(a) * .42, 2.2, Math.cos(a) * .42], .005, pw, { seg: 6 })); }
  const hm = o.umAt(1.35, -1.25, .8); o.umHome = hm; um.position.set(hm[0], o.umY(...hm), hm[1]); w.put(um); o.um = um;
  // side table, crate, lemonade tub with a brass tap
  const st = K.group(), t1 = h_mat('wood', '#ecd6b6'), t2 = h_mat('wood', '#d9c09c'), t3 = h_mat('wood', '#c4ab8a'), tx = h_mat('wood', '#c4ab8a', true); for (let i = 0; i < 5; i++) st.add(K.box(.121, .03, .68, i % 2 ? t1 : t2, { at: [-.25 + i * .125, .645, 0], r: .005 })); for (const x of [-.25, .25]) for (const z of [-.28, .28]) st.add(K.box(.045, .6, .045, t3, { at: [x, .33, z], r: .006 })); st.add(K.box(.5, .06, .025, tx, { at: [0, .59, .28], r: .005 }), K.box(.5, .06, .025, tx, { at: [0, .59, -.28], r: .005 }), K.box(.5, .03, .03, tx, { at: [0, .2, 0], r: .005 }));
  for (let i = 0; i < 4; i++) st.add(K.box(.46, .018, .1, tx, { at: [0, .796, -.265 + i * .11], r: .004 })); for (const x of [-.2, .2]) st.add(K.box(.022, .127, .42, t3, { at: [x, .7235, -.1], r: .004 }));
  const tub = K.group(); tub.position.set(0, .145, -.1); st.add(tub);
  tub.add(K.cyl(.235, .225, .014, 'glass', { color: '#e6efec', at: [0, .668, 0] }), K.cyl(.245, .23, .23, 'glass', { open: true, color: '#e6efec', at: [0, .777, 0], cast: false }), K.ring(.245, .006, 'glass', { color: '#ffffff', at: [0, .892, 0], rot: [P2, 0, 0] }));
  const liq = K.group(K.cyl(.234, .226, .15, 'plastic', { color: '#e8cc68', mat: { opacity: .74, rough: .1 } })); for (let i = 0; i < 5; i++) { const a = i * 1.257 + .4, r = .178; liq.add(K.cyl(.036, .036, .007, 'plastic', { color: '#d8ae34', at: [Math.cos(a) * r, .077, Math.sin(a) * r], rot: [.12, 0, .1], seg: 20 }), K.cyl(.031, .031, .009, 'plastic', { color: '#efdf9a', at: [Math.cos(a) * r, .077, Math.sin(a) * r], rot: [.12, 0, .1], seg: 20 })); } liq.position.y = .752; tub.add(liq);
  const brass = { color: '#a8843f' }, lever = K.group(K.cyl(.006, .006, .03, 'metal', { ...brass, at: [0, .015, 0] }), K.box(.055, .008, .014, 'metal', { ...brass, at: [0, .032, 0], r: .003 })); lever.position.set(0, .7, .275); tub.add(h_bar(K, [0, .69, .222], [0, .69, .29], .011, 'metal', brass), K.cyl(.02, .02, .008, 'metal', { ...brass, at: [0, .69, .236], rot: [P2, 0, 0] }), K.ball(.015, 'metal', { ...brass, at: [0, .69, .275] }), K.cyl(.01, .008, .034, 'metal', { ...brass, at: [0, .674, .29] }), lever); o.lever = lever;
  o.tubIce = [[-.08, -.08], [.08, -.08], [-.08, .08], [.08, .08]].map(([x, z]) => { const q = h_ice(K); q.position.set(x, .75, z); q.visible = !!s.tubIce; tub.add(q); return q; });
  o.tub = (sz, t, sl = 0) => { const a = .01 * Math.sin(t * 1.7) + .05 * sl * Math.sin(t * 9); liq.rotation.set(a, 0, .5 * a); o.tubIce.forEach((q, i) => { q.scale.set(1.33 * sz, 1.45 * sz, 1.33 * sz); q.position.y = .862 - .076 * 1.45 * sz * .72 + .004 * Math.sin(t * 2 + i * 1.7) + .012 * sl * Math.sin(t * 9 + i); q.rotation.set(.04 * Math.sin(t * 1.4 + i) + 2 * a, .06 * Math.sin(t * .8 + i * 2), .04 * Math.cos(t * 1.6 + i)); }); }; o.tub(1, 0);
  st.position.set(1.35, .01, -1.25); w.put(st); o.side = st;
  // spacers on the base
  o.wood = h_EL.map(([x, z], i) => { const q = K.group(K.box(.105, .076, .105, h_mat('wood', ['#fff0d6', '#ecd8b6', '#f6e4c4', '#e2ccaa'][i], i % 2 === 1), { at: [0, .038, 0], r: .006 })); q.position.set(x, h_BT, z); q.visible = !!s.wood; w.put(q); return q; });
  o.ice = h_EL.map(([x, z]) => { const q = h_ice(K); q.position.set(x, h_BT, z); q.visible = !!s.ice; w.put(q); return q; });
  o.film = K.cyl(.335, .335, .003, 'glass', { color: '#b4c8c8', at: [0, h_BT, 0], mat: { opacity: .34 }, cast: false }); o.film.visible = !!s.ice; w.put(o.film);
  o.melt = (l, r) => o.ice.forEach((q, i) => { const f = i % 2 ? r : l, g = .72 + .28 * Math.min(1, f / 4); q.visible = f > .05; q.scale.set(g, Math.max(.01, f / 4), g); q.position.set(h_EL[i][0], h_BT, h_EL[i][1]); });
  o.rest = (l, r) => ({ x: 0, y: h_BT + (l + r) / 2 * h_FG, rz: Math.atan((r - l) * h_FG / .44), ry: -.25 });
  o.drops = K.many(34, K.ball(.0026, 'glass', { color: '#cfeaf5', mat: { opacity: .75 } }), () => ({ s: 0 })); w.put(o.drops);
  o.drip = (t, amt = 1) => o.drops.refresh(i => { if (i / 34 > amt) return null; const a = i * 2.4, q = (t * (.45 + k.rand(i) * .3) + k.rand(i + 20)) % 1; return { at: [Math.cos(a) * .353, h_BT - q * q * .69, Math.sin(a) * .353], s: [1, 1.9, 1] }; });
  // one soft dark wet patch, glossy in the middle and drying at its edge
  o.puddle = h_soft([[.6, 0], [.57, .3], [.53, .58], [.4, .66], [.1, .66]], a => 1 + .1 * Math.sin(2 * a + 1) + .065 * Math.sin(3 * a + .5) + .035 * Math.sin(5 * a) + .02 * Math.sin(11 * a), '#3f3a2f', .1); o.puddle.position.y = .0446; o.puddle.renderOrder = 1; o.puddle.visible = false; w.put(o.puddle); o.wet = g => { o.puddle.visible = g > 0; o.puddle.scale.set(g || 1, 1, g || 1); };
  // dust and grit when stone lands
  const dust = K.puff({ from: [0, .74, .25], size: .5, n: 14, life: 1.3, rise: .12, opacity: .36, color: '#d9c8a4' }), grit = K.spray({ n: 60, from: i => { const a = k.rand(i) * 6.28; return [Math.cos(a) * .37, .75, Math.sin(a) * .37]; }, dir: [0, .3, 0], spread: .6, life: .7, size: .004, floor: .045 }); grit.material = h_mat('lime', '#c9b894'); w.put(dust, grit); o.land = q => { dust.tick(q, 1.6); grit.tick(q, 1.1); };
  // two pale butterflies, drifting motes, and leaf shadows from a tree outside the picture
  const fly = K.many(4, K.box(.03, .002, .04, 'matte', { color: '#efe6cc', r: 0 }), () => ({ s: 0 })), mote = K.many(36, K.ball(.002, 'glow', { color: '#ffeccb', mat: { power: .5 } }), () => ({ s: 0 })); mote.castShadow = false;
  const gh = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), dap = K.many(54, new THREE.Mesh(h_leaf(10, .26, .2, .1), gh), () => ({ s: 0 })); dap.receiveShadow = false; w.put(fly, mote, dap);
  const spots = [[2.3, 0, 1.5], [-.7, 1.1, -3.85], [-1.6, .6, 1.4], [3.1, .8, -3.85], [.7, 0, 2.3], [2.4, 0, -2.5]];
  o.life = t => { fly.refresh(i => { const b = i >> 1, sd = i % 2 ? 1 : -1, f = .3 + .8 * Math.abs(Math.sin(t * 9 + b)), x = -.6 + b * 2.9 + .35 * Math.sin(t * .7 + b * 2), y = .75 + .15 * Math.sin(t * 1.3 + b), z = -3.2 + .25 * Math.cos(t * .6 + b); return { at: [x + sd * .014 * Math.cos(f), y + .014 * Math.sin(f), z], rot: [0, 0, sd * f] }; });
    mote.refresh(i => ({ at: [-1.2 + 3 * k.rand(i) + .15 * Math.sin(t * .3 + i), .5 + 1.3 * k.rand(i + 40) + .08 * Math.sin(t * .4 + i * 2), -2.2 + 2.2 * k.rand(i + 80)], s: .5 + .7 * k.rand(i + 9) }));
    dap.refresh(i => { const q = spots[i % 6], sw = .05 * Math.sin(t * 1.1 + i); return { at: [q[0] + (k.rand(i) - .5) * 1.5 + D.x * 5 + sw, q[1] + (k.rand(i + 30) - .5) * .9 + D.y * 5, q[2] + (k.rand(i + 60) - .5) * 1.1 + D.z * 5 + sw * .6], rot: [i, i * 2 + sw, i * 3], s: .7 + .6 * k.rand(i + 5) }; }); lav.rotation.x = .002 * Math.sin(t * 1.5); };
  // pose the tabletop, hoist and ropes
  o.set = (p, q = {}) => { slab.position.set(p.x, p.y, p.z || 0); slab.rotation.set(p.rx || 0, 0, p.rz || 0); top.rotation.y = p.ry || 0; const sl = q.slack || 0, free = q.hook !== undefined, hy = free ? q.hook : p.y + .84 - sl * .12, hx = free ? .01 * Math.sin((q.t || 0) * 1.8) : p.x * .35; hook.position.set(hx, hy, 0); h_span(K, cable, [hx, hy + .14, 0], [0, 2.66, 0]); crank.rotation.x = hy * 60; gg.rotation.x = -hy * 20;
    o.ropes.forEach((r, i) => { const Z = i ? -.255 : .255; r.visible = q.rope !== 'none'; if (!r.visible) return; if (q.rope === 'laid') { const c = q.out || 0; r.lay(h_laid(p, Z, q.flat || 0, q.tug ?? 1, c, q.low, (q.vib || 0) * (i ? -1 : 1)), c); } else r.lay(h_hung(p, Z, hx, hy, sl, q.flat || 0)); }); };
  return o;
};
// a long peeled stick that runs out of the picture on the right
const h_stick = K => K.cyl(.014, .013, 1, h_mat('wood', '#ffeccb'), { seg: 12 });

window.SCENES = [
  // 1 the stone lands on its own ropes
  { build(K, k) { const o = h_site(K, k, { tubIce: true }); o.sf = [1.45, .06, .1]; o.scr = K.puff({ from: o.sf, size: .28, n: 12, life: .8, rise: .1, opacity: .4, color: '#d9c8a4' }); o.world.put(o.scr); return o; },
    draw(o, t, d, k, K) {
      const f = k.prog(t, -.25, .5, k.in), y = h_BT + .022 + .075 * (1 - f); o.set({ x: 0, y, rz: .01 * Math.sin(t * 9) * (1 - f) }, { slack: k.prog(t, .45, 1.6), flat: k.prog(t, .36, .5) }); o.land(t - .48); o.life(t);
      const dr = k.prog(t, 9.15, 10.9), mv = t > 9.15 && t < 10.9 ? 1 : 0, z = k.lerp(-.05, -1.25, dr); o.side.position.set(1.45 - .1 * dr, .036 - .026 * k.prog(dr, .75, 1), z); o.side.rotation.set(.008 * Math.sin(t * 31) * mv, 0, .01 * Math.sin(t * 23) * mv); o.tub(1, t, k.prog(t, 9.1, 9.4) * (1 - k.prog(t, 11, 13)));
      o.sf[0] = o.side.position.x; o.sf[2] = z + .28; o.scr.tick(t - 9.2, 1.6);
      h_cam(K, t, d, [
        [0, [.5, .52, 2.3], [.38, .55, 2.05], [0, .74, 0]],
        [1.9, [-.9, .38, 3.0], [-.75, .42, 2.75], [0, 1.1, 0]],
        [3.2, [-.6, .66, .84], [-.47, .695, .7], [-.28, .755, .25], null, 46],
        [4.9, [-.5, .97, 1.2], [-.28, .94, .92], [1.1, .92, -3], null, 54],
        [6.7, [.12, 1.75, 1.15], [-.1, 1.5, .9], [0, .78, -.03], null, 52],
        [9.1, [2.25, .55, 1.4], [2.1, .62, .75], [1.42, .55, -.3], [1.36, .62, -1.2]],
        [11.0, [1.7, 1.5, -.45], [1.52, 1.36, -.7], [1.35, .96, -1.33], null, 52]], { shake: t > .48 && t < .8 ? .012 : 0 });
    } },
  // 2 pull, and the table moves instead
  { build(K, k) { return h_site(K, k, { tubIce: true }); },
    draw(o, t, d, k, K) {
      const j = k.prog(t, 6.75, 7.2, k.out), hard = k.prog(t, 5.0, 6.2) * (1 - k.prog(t, 7.2, 8.2)), tug = t < 4.9 ? (t < 2.8 ? .55 + .45 * Math.sin(t * 4.2 + 1.4) : .5) : k.lerp(.45, 1, hard), x = h_OFF * j + (t > 5.7 && t < 6.75 ? .0025 * Math.sin(t * 50) : 0), y = h_BT + .022;
      o.set({ x, y, ry: -.25 * j }, { rope: 'laid', flat: 1, tug, vib: .007 * hard * Math.sin(t * 47) * (t < 6.8 ? 1 : 0), hook: 2.3, t }); o.land(t - 6.78); o.life(t); o.tub(.97, t);
      h_cam(K, t, d, [
        [0, [.18, .95, 1.4], [.28, .91, 1.2], [.42, .75, .1], null, 54],
        [1.7, [-.62, .64, 1.2], [-.52, .66, 1.0], [-.3, .74, .2], null, 48],
        [2.8, [-.1, .7, .88], [-.34, .705, .74], [-.25, .753, .25], null, 40],
        [4.9, [-.4, .5, 1.85], [-.24, .57, 1.7], [-.05, .75, 0]],
        [8.1, [-.3, 2.05, 1.5], [-.1, 1.95, 1.35], [.09, .72, .04]],
        [10.3, [.12, .8, 2.3], [.14, .78, 2.1], [.16, .7, 0], null, 57]], { shake: t > 6.75 && t < 7.3 ? .018 : 0 });
    } },
  // 3 wooden blocks: ropes free, blocks stuck
  { build(K, k) { const o = h_site(K, k, { tubIce: true, wood: true }); o.stick = h_stick(K); o.claw = K.box(.012, .05, .15, 'metal', { color: '#4a443e', r: .003 }); o.world.put(o.stick, o.claw); return o; },
    draw(o, t, d, k, K) {
      const rest = h_BT + .022, onW = h_BT + .076; let p = { x: h_OFF, y: rest, ry: -.25 }, q = {}; o.stick.visible = o.claw.visible = t >= 12.2; o.life(t); o.tub(.93, t);
      o.wood.forEach((b, i) => { b.visible = t >= 5.3; b.position.set(h_EL[i][0], h_BT, h_EL[i][1]); b.rotation.set(0, 0, 0); });
      if (t < 5.3) { const up = k.prog(t, .1, 2.2) * (1 - k.prog(t, 3.0, 3.9)); p.y = rest + .24 * up; p.rz = .015 * Math.sin(t * 2.6) * up; q = { slack: 1 - k.prog(t, -.1, .3) + k.prog(t, 3.9, 4.5), flat: up < .01 ? 1 : 0 }; }
      else if (t < 9) { const u = 1 - k.prog(t, 5.2, 6.95); p.y = onW + .16 * u; p.rz = .01 * Math.sin(t * 2.6) * u; q = { slack: k.prog(t, 6.95, 7.6) }; }
      else if (t < 12.2) { p.y = onW; q = { rope: t < 10.8 ? 'laid' : 'none', out: 3.4 * k.prog(t, 9.1, 10.6), tug: .8, low: true, hook: 2.2, t }; }
      else {
        const th = .1 * k.prog(t, 13.1, 13.45, k.in) + .112 * k.prog(t, 13.65, 14.05, k.in); p = { x: h_OFF, y: onW - th * .102, rx: th * .861, rz: -th * .508, ry: -.25 }; q = { rope: 'none', hook: 2.2, t };
        const tap = .005 * Math.sin(t * 26) * (t < 12.5 ? 1 : 0), bx = .22 + .2 * k.prog(t, 12.5, 12.95), fall = k.prog(t, 12.95, 13.3, k.linear), b = o.wood[1]; b.position.set(bx + .3 * fall, h_BT - (h_BT - .042) * fall * fall, .13 + .16 * fall); b.rotation.set(0, .5 * fall, 0);
        const cx = bx - .061 + tap + 1.0 * k.prog(t, 12.95, 13.35); h_span(K, o.stick, [cx, h_BT + .034, .205], [cx + 3.6, .95, .1]); o.claw.position.set(cx, h_BT + .034, .14);
      }
      o.set(p, q); o.land(t < 5.3 ? t - 3.88 : t < 12.2 ? t - 6.92 : t - 14.03);
      h_cam(K, t, d, [
        [0, [1.44, 1.14, 1.27], [1.32, 1.07, 1.13], [.7, .9, .38], null, 52],
        [1.4, [-.55, .72, 1.05], [-.35, .74, .92], [0, .93, .15], null, 54],
        [3.0, [-.36, .69, .9], [-.44, .7, .78], [-.2, .775, .2], null, 48],
        [5.3, [-.52, .86, .98], [-.4, .82, .84], [-.12, .79, .1], null, 50],
        [7.6, [-.02, .795, 1.05], [.13, .79, .93], [.03, .775, 0], null, 46],
        [9, [.5, .87, 1.42], [.42, .84, 1.26], [.28, .77, .1], null, 52],
        [10.8, [-.42, .785, .88], [-.22, .78, .8], [-.05, .775, 0], null, 44],
        [12.2, [-.06, .83, 1.02], [.04, .81, .95], [.28, .77, .13], null, 50],
        [13.08, [.1, .92, 2.15], [.12, .9, 1.97], [.2, .7, .03]]], { shake: (t > 6.92 && t < 7.2) || (t > 14.03 && t < 14.5) ? .01 : 0 });
    } },
  // 4 lemonade from the tap; the ice is shrinking
  { build(K, k) { const o = h_site(K, k, { tubIce: true, wood: true }); o.glass = h_glass(K); o.glass.position.set(0, .721, .19); o.stream = K.cyl(.0045, .0035, 1, 'plastic', { color: '#ecd88a', seg: 10, mat: { opacity: .85, rough: .08 } }); o.fizz = K.spray({ n: 26, kind: 'water', from: [0, .74, .19], dir: [0, .45, 0], spread: .14, life: .28, size: .0028 }); o.side.add(o.glass, o.stream, o.fizz); return o; },
    draw(o, t, d, k, K) {
      o.set({ x: h_OFF, y: h_BT + .076, ry: -.25 }, { rope: 'none', hook: 2.2, t }); o.life(t); o.land(-1); const lv = .12 + .74 * k.prog(t, 0, 1.95, k.linear), ly = .672 + .1 * lv, on = t < 1.95; o.lever.rotation.y = 1.5 * (1 - k.prog(t, 1.75, 2.05));
      o.glass.liq.scale.set(1, lv, 1); o.glass.liq.rotation.z = .02 * Math.sin(t * 12) * (1 - k.prog(t, 1.9, 3)); o.stream.visible = on; h_span(K, o.stream, [0, ly, .19], [0, .802, .19]); o.stream.scale.x = o.stream.scale.z = 1 + .12 * Math.sin(t * 40); o.fizz.position.y = ly - .74; o.fizz.tick(t + .5, 2.4);
      o.tub(k.lerp(1, .6, k.prog(t, 2.35, 4.4)), t, .15);
      h_cam(K, t, d, [
        [0, [.98, 1.02, -.3], [1.1, .96, -.46], [1.34, .85, -1.08], null, 54],
        [2.3, [1.05, 1.66, -.5], [1.18, 1.46, -.74], [1.35, .97, -1.33], null, 54],
        [4.5, [-.5, .83, 1.05], [-.36, .795, .83], [-.1, .78, .08], null, 46]]);
    } },
  // 5 wood out, ice in, ropes out
  { build(K, k) { const o = h_site(K, k, { wood: true, ice: true }); o.stick = h_stick(K);
      const b1 = h_mat('wood', '#e2ceb0', true), b2 = h_mat('wood', '#bda888'); o.bench = K.group(...[-.135, 0, .135].map(z => K.box(.54, .035, .131, b1, { at: [.63, h_BT - .0185, z], r: .006 })), ...[.42, .84].flatMap(x => [-.15, .15].map(z => K.box(.045, .67, .045, b2, { at: [x, .37, z], r: .005 }))), K.box(.42, .04, .025, b1, { at: [.63, .25, .15], r: .005 }), K.box(.42, .04, .025, b1, { at: [.63, .25, -.15], r: .005 })); o.world.put(o.stick, o.bench); return o; },
    draw(o, t, d, k, K) {
      const y = h_BT + .076 + .2 * k.prog(t, -.1, 1.4) * (1 - k.prog(t, 5.3, 5.95)), hang = k.prog(t, -.1, .3) * (1 - k.prog(t, 5.85, 6.0)); o.life(t); o.land(t - 5.93); o.tub(1, t); o.film.visible = t > 3.5; o.bench.visible = t >= 1.6 && t < 6.6;
      // old blocks pushed off the far side, two at a time
      const tf = h_key(t, [[1.6, .62, .13], [1.95, .275, .13], [2.6, -.55, .13], [2.68, .1, .0], [2.8, .3, -.13], [3.45, -.55, -.13]]), push = a => [Math.min(.22, a - .054), Math.min(-.22, a - .054 - .107)], fr = push(t < 2.6 ? tf[0] : -.55), bk = push(t < 2.68 ? .7 : t < 2.8 ? .3 : tf[0]);
      [fr[1], fr[0], bk[1], bk[0]].forEach((x, i) => { const g = k.clamp((-.34 - x) / .22), b = o.wood[i]; b.visible = t < 3.5; b.position.set(x - .05 * g, h_BT - (h_BT - .042) * g * g, h_EL[i][1] * (1 + .5 * g)); b.rotation.set(0, .3 * g * (i > 1 ? -1 : 1), 0); });
      // ice pushed in off the bench
      const ik = [[[3.7, .5, .13], [4.1, -.22, .13]], [[4.78, .68, .055], [4.98, .22, .13]], [[4.25, .5, -.13], [4.7, -.22, -.13]], [[5.04, .68, -.055], [5.24, .22, -.13]]]; o.ice.forEach((q, i) => { const a = h_key(t, ik[i]); q.visible = t >= 3.5; q.scale.set(1, 1, 1); q.position.set(a[0], h_BT, a[1]); });
      o.stick.visible = t >= 1.6 && t < 6.6; const tp = t < 3.5 ? tf : h_key(t, [[3.5, .75, .13], [3.7, .567, .13], [4.1, -.153, .13], [4.18, .62, 0], [4.25, .567, -.13], [4.7, -.153, -.13], [4.74, .6, 0], [4.78, .747, .055], [4.98, .287, .13], [5.01, .747, 0], [5.04, .747, -.055], [5.24, .287, -.13], [5.42, 1.2, 0], [5.7, 2.2, 0]]); h_span(K, o.stick, [tp[0], h_BT + .04, tp[1]], [tp[0] + 3.6, 1.0, tp[1] * 1.7]);
      let q = { slack: 1 - hang }; if (t >= 6.6) q = { rope: 'laid', out: 3.4 * k.prog(t, 7.05, 8.5), tug: .5 + .4 * k.prog(t, 6.9, 7.2), low: true, hook: 2.2, t };
      o.set({ x: h_OFF, y, rz: .008 * Math.sin(t * 2.4) * hang, ry: -.25 }, q); o.drip(t, t > 5 ? .5 : 0);
      h_cam(K, t, d, [
        [0, [-.42, .88, 1.75], [-.3, .92, 1.5], [.1, .92, 0], null, 58],
        [1.6, [-.62, .93, 1.22], [-.5, .9, 1.06], [-.12, .8, .05], null, 55],
        [3.5, [.06, .92, 1.15], [-.06, .88, .98], [.04, .79, 0], null, 56],
        [5.27, [-.55, .81, .98], [-.42, .79, .82], [-.18, .785, .13], null, 47],
        [6.6, [-.35, .85, 1.18], [-.14, .83, 1.02], [.05, .78, .1], null, 53]], { shake: t > 5.93 && t < 6.2 ? .007 : 0 });
    } },
  // 6 the nudge
  { build(K, k) { const o = h_site(K, k, { ice: true }); o.stick = h_stick(K); o.sq = K.spray({ n: 60, kind: 'water', from: i => { const a = k.rand(i) * 6.28; return [Math.cos(a) * .34, .76, Math.sin(a) * .34]; }, dir: [-.4, .3, .1], spread: .35, life: .6, size: .005, floor: .045 }); o.world.put(o.stick, o.sq); return o; },
    draw(o, t, d, k, K) {
      const x = h_OFF * (1 - k.prog(t, 4.3, 6.6)), y = h_BT + 3.9 * h_FG, press = t > 1.6 && t < 4.3 ? 1 : 0; o.melt(3.9, 3.9); o.set({ x, y, ry: -.25 }, { rope: 'none', hook: 2.2, t }); o.tub(1, t);
      const tx = x + .556 + .3 * (1 - k.prog(t, .5, 1.6)) + .5 * k.prog(t, 6.8, 7.4) + .002 * press * Math.sin(t * 24); o.stick.visible = true; h_span(K, o.stick, [tx, y + .032, 0], [tx + 3.6, 1.02 + .012 * press * Math.sin(t * 5), .02]);
      o.life(t); o.land(-1); o.drip(t, .7); o.sq.tick(t - 4.5, 2);
      h_cam(K, t, d, [
        [0, [-.5, 1.75, 1.65], [-.36, 1.65, 1.5], [.1, .76, 0]],
        [1.4, [-.06, 1.01, .88], [.04, .98, .8], [.7, .83, 0], null, 47],
        [2.8, [-.46, .8, .9], [-.33, .79, .77], [-.16, .78, .12], null, 42],
        [4.2, [-.38, .84, 1.42], [-.2, .82, 1.24], [-.08, .785, 0], null, 57],
        [6.9, [0, .87, 2.3], [0, .84, 2.05], [0, .72, 0], null, 57]]);
    } },
  // 7 early guests, hot wall
  { build(K, k) { const o = h_site(K, k, { tripod: false, ice: true }); o.pot = h_pot(K); o.sp = [0, 1, 0]; o.steam = K.puff({ from: o.sp, size: .16, n: 9, life: 1.3, rise: .28, opacity: .22, color: '#ffffff' });
      o.spill = K.spray({ n: 16, kind: 'water', from: [0, 0, 0], dir: [0, .35, 0], spread: .22, life: .6, size: .005 }); o.spill.material = K.mat('ceramic', '#a5642c'); const gh = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); o.shadeM = K.many(20, K.ball(.3, gh), () => ({ s: 0 })); o.shadeM.receiveShadow = false; o.lemon = K.ball(.034, 'plastic', { color: '#d9b32c' }); o.lemon.scale.set(1.2, .95, .95); o.heat = K.lamp('#ff9a55', 0, [-1.3, .55, .2], 2.4);
      const cols = ['#5d6b36', '#74803f', '#4d5c2e'], bs = []; for (let i = 0; i < 13; i++) { bs.push({ at: [-7 + i * 1.15, .75, 7.6], r: [.9, .95, .6], n: 110, s: .55, cols }); o.world.put(K.ball(.72, 'matte', { color: '#2a3620', at: [-7 + i * 1.15, .7, 7.7], cast: false })); } o.world.put(o.pot, o.steam, o.spill, o.shadeM, o.lemon, o.heat, h_plant(K, k, h_leaf(30, .46, .17, .1), bs, false)); return o; },
    draw(o, t, d, k, K) {
      const lean = k.prog(t, 12.2, 14.6), L = t < 5 ? k.lerp(4, 3, k.prog(t, .1, 2.1, k.linear)) : k.lerp(3, 1.5, lean), R = t < 5 ? L : k.lerp(3, 2.95, lean), p = o.rest(L, R); o.melt(L, R); [0, 2].forEach(i => { const s = o.ice[i].scale; s.x = s.z = s.x * (1 - .3 * lean); }); o.set(p, { rope: 'none' });
      o.drip(t * 1.3, 1); o.life(t); o.land(-1); o.tub(1, t); o.wet(.7 + .015 * t); o.gate.rotation.y = -1.5 * k.prog(t, 3.2, 4.6) + .05 * Math.sin((t - 4.6) * 5) * Math.exp(-Math.max(0, t - 4.6) * 2) * (t > 4.6 ? 1 : 0);
      // the full pot comes across the garden, seen from right above it
      const a = k.prog(t, 5.3, 9.6, k.linear), st = t * 7, P = [k.lerp(1.42, .4, a) + .012 * Math.sin(st / 2), 1.0 + .014 * Math.abs(Math.sin(st / 2)), k.lerp(-3.0, -1.15, a)], hl = Math.hypot(P[0], P[2]), F = [-P[0] / hl, -P[2] / hl]; o.pot.visible = o.steam.visible = o.spill.visible = t >= 5.5 && t < 9.4; o.pot.position.set(...P); o.pot.rotation.set(0, Math.atan2(F[0], F[1]), 0); o.pot.soup.rotation.set(.055 * Math.sin(t * 6.4), 0, .06 * Math.cos(t * 5.3)); o.pot.soup.position.y = .177 + .003 * Math.sin(t * 9);
      o.sp[0] = P[0]; o.sp[1] = P[1] + .2; o.sp[2] = P[2]; o.steam.tick(t); o.spill.position.set(P[0] + F[0] * .15, P[1] + .19, P[2] + F[1] * .15); o.spill.tick(t - 5.5);
      // the edge of the shade crosses the table
      const D = o.world.userData.dir, sl = 3.4 * k.prog(t, 9.2, 11.7); o.shadeM.refresh(i => ({ at: [D.x * 6 + (i % 5 - 2) * .42 - sl, .8 + D.y * 6 + (k.rand(i) - .5) * .3, D.z * 6 + ((i / 5 | 0) - 1.5) * .45 - sl * .3], rot: [0, i, 0], s: .8 + k.rand(i + 4) * .5 })); o.heat.intensity = 2.2 * k.prog(t, 11.2, 12.6);
      const roll = k.prog(t, 14.5, 15.75, k.in), rx = .16 - .76 * roll, fl = k.prog(t, 15.7, 16.1, k.in), c = h_sp(p, rx, .092, .2); o.lemon.position.set(c[0] - .12 * fl, k.lerp(c[1], .075, fl), .2); o.lemon.rotation.set(0, 0, roll * 22);
      h_cam(K, t, d, [
        [0, [-.52, .82, .96], [-.38, .8, .8], [-.1, .78, .08], null, 47],
        [3.1, [.6, 1.35, -.3], [.7, 1.3, -.85], [1.45, .95, -4], null, 54],
        [5.5, [P[0] - F[0] * .34, P[1] + .62, P[2] - F[1] * .34], [P[0] - F[0] * .34, P[1] + .62, P[2] - F[1] * .34], [P[0] + F[0] * .9, .8, P[2] + F[1] * .9]],
        [7.4, [P[0] - F[0] * .24, P[1] + .66, P[2] - F[1] * .24], [P[0] - F[0] * .24, P[1] + .66, P[2] - F[1] * .24], [P[0] + F[0] * .05, P[1] + .17, P[2] + F[1] * .05]],
        [9.4, [.5, 1.7, 2.0], [.3, 1.6, 1.8], [0, .76, 0]],
        [11.6, [.36, .85, 1.15], [.15, .82, .97], [-.33, .77, .05], null, 50],
        [13.3, [.05, .83, 2.15], [0, .81, 1.97], [0, .74, 0]]]);
    } },
  // 8 shade the low side, let the sun do the work
  { build(K, k) { const o = h_site(K, k, { tripod: false, ice: true }); o.pot = h_pot(K); o.sp = [-1.75, 1.28, -.5]; o.steam = K.puff({ from: o.sp, size: .18, n: 9, life: 1.5, rise: .35, opacity: .25, color: '#ffffff' }); o.lemon = K.ball(.034, 'plastic', { color: '#d9b32c', at: [-.72, .078, .2] }); o.uf = [0, .07, 0]; o.scr = K.puff({ from: o.uf, size: .4, n: 14, life: .9, rise: .1, opacity: .4, color: '#d9c8a4' }); o.world.put(o.pot, o.steam, o.scr, o.lemon); return o; },
    draw(o, t, d, k, K) {
      const e = k.prog(t, 11.0, 13.4, k.linear), c = k.prog(t, 6.3, 8.5), L = k.lerp(1.5, 1.45, c) - .2 * e, R = k.lerp(2.95, 1.45, c) - .2 * e, p = o.rest(L, R); o.melt(L, R); [0, 2].forEach(i => { const s = o.ice[i].scale; s.x = s.z = s.x * (.7 + .1 * c); }); o.set(p, { rope: 'none' });
      o.drip(t * (t > 11 ? 1.8 : 1.3), 1); o.life(t); o.land(-1); o.tub(1, t); o.wet(.92 + .01 * t);
      const s = k.prog(t, -.4, 1.05, k.out); o.pot.position.set(-1.75, 1.061, k.lerp(.35, -.5, s)); o.pot.rotation.set(0, .5, 0); o.pot.soup.rotation.set(.05 * Math.sin(t * 7) * Math.exp(-t * .7), 0, .03 * Math.cos(t * 6) * Math.exp(-t * .7)); o.sp[2] = o.pot.position.z; o.steam.tick(t + 2);
      // straight slide between the tub's shade and the low side's shade
      const h = o.umHome, S = o.umAt(-.97, 0, .82), go = t < 7 ? k.prog(t, 1.95, 4.55, k.linear) : 1 - k.prog(t, 9.7, 11.6, k.linear), a = [k.lerp(h[0], S[0], go), k.lerp(h[1], S[1], go)], mv = (t > 1.95 && t < 4.55) || (t > 9.7 && t < 11.6) ? 1 : 0;
      o.um.position.set(a[0], o.umY(...a) + .006 * Math.abs(Math.sin(t * 13)) * mv, a[1]); o.um.rotation.set(.012 * Math.sin(t * 9) * mv, .3 * a[0], .03 * Math.sin(t * 7) * mv + .02 * Math.sin((t - 4.55) * 11) * (t > 4.55 && t < 7 ? Math.exp(-(t - 4.55) * 3) : 0)); o.uf[0] = a[0]; o.uf[2] = a[1]; o.scr.tick(t < 7 ? t - 1.95 : t - 9.7, t < 7 ? 2.8 : 2);
      h_cam(K, t, d, [
        [0, [-.72, 1.46, .75], [-.88, 1.38, .45], [-1.75, 1.12, -.42], null, 52],
        [1.9, [.2, .95, 4.2], [.2, .93, 4.05], [2.6, 1.1, -.3], [1.5, 1.1, .6]],
        [3.8, [-.36, 1.78, 1.8], [-.28, 1.66, 1.62], [-.04, .78, 0]],
        [5.6, [.5, .83, 1.02], [.37, .81, .9], [.15, .78, .1], null, 46],
        [6.9, [.06, .83, 2.08], [0, .81, 1.88], [0, .75, 0]],
        [9.5, [-.9, 1.2, 4.2], [-.8, 1.16, 4.05], [.95, 1.0, .4], [1.3, 1.0, .4]],
        [11.4, [-.5, .8, .94], [-.36, .785, .8], [-.12, .77, .08], null, 45]]);
    } },
  // 9 everything waits at the gate
  { build(K, k) { const o = h_site(K, k, { tripod: false, ice: true }), G = K.group();
      [[.72, -2.95, '#f0dcc0', '#d8bf88', '#6b4030'], [1.12, -2.62, '#cbb99c', '#c9ae78', '#3f5560'], [1.55, -2.45, '#e2ccaa', '#e0c998', '#6d7040'], [1.98, -2.65, '#d5c2a4', '#d2b880', '#7a4a58'], [2.36, -2.98, '#f0dcc0', '#dcc490', '#4a4038']].forEach(([x, z, w, st, bd], i) => { const q = h_stool(K, w), h = h_hat(K, st, bd); h.position.set(.01, .468, 0); h.rotation.set(0, i, 0); if (i === 2) h.scale.setScalar(.76); q.add(h); q.position.set(x, .006, z); q.rotation.y = i * 1.3; G.add(q); });
      const wk = h_mat('wood', '#e8cfa4', true); G.add(K.box(.44, .26, .3, wk, { at: [1.72, .15, -3.2], r: .02 }), K.box(.46, .035, .32, wk, { at: [1.72, .298, -3.2], r: .012 }), K.many(26, K.box(.012, .25, .008, h_mat('wood', '#c9ab7c'), { r: .002 }), i => ({ at: [1.515 + (i % 13) * .034, .15, i < 13 ? -3.048 : -3.352] })), K.tube([[1.54, .3, -3.2], [1.58, .47, -3.2], [1.72, .53, -3.2], [1.86, .47, -3.2], [1.9, .3, -3.2]], .011, wk));
      o.ball = K.ball(.1, 'plastic', { color: '#9c4a38' }); o.ball.add(K.ring(.0985, .006, 'plastic', { color: '#d9cba8' })); o.pot = h_pot(K); o.pot.position.set(-1.75, 1.061, -.5); o.pot.rotation.y = .5; o.world.put(G, o.ball, o.pot); return o; },
    draw(o, t, d, k, K) {
      const f = k.lerp(1.25, .95, k.prog(t, 0, 1.4, k.linear)) - .5 * k.prog(t, 1.8, 5.0), p = o.rest(f, f); o.melt(f, f); o.set(p, { rope: 'none' }); o.drip(t * 1.7, 1); o.life(t); o.land(-1); o.tub(1, t); o.wet(1.05 + .012 * t); o.gate.rotation.y = -1.45 + .06 * Math.sin(t * 1.6);
      const r = k.prog(t, .9, 2.7, k.out); o.ball.position.set(k.lerp(1.55, 1.3, r), .108, k.lerp(-4.9, -3.12, r)); o.ball.rotation.set(r * 17.8, .3, 0);
      h_cam(K, t, d, [
        [0, [-.38, .757, .96], [-.22, .754, .84], [-.06, .75, .1], null, 43],
        [1.25, [-.4, 1.15, -.75], [-.26, 1.06, -.9], [1.45, .6, -2.9], [1.4, .58, -2.9]],
        [3.0, [-.52, .84, 1.2], [-.34, .8, 1.0], [.04, .765, 0], null, 52]]);
    } },
  // 10 lunch
  { build(K, k) { const o = h_site(K, k, { tripod: false, ice: true }); o.pot = h_pot(K); o.food = K.group(); const F = o.food, wd = h_mat('wood', '#dcc09a', true);
      const plate = K.lathe([[0, .006], [.06, .006], [.085, .016], [.088, .018], [.06, 0], [0, 0]], 'ceramic', { color: '#e9e2d2' }); for (let i = 0; i < 5; i++) { const a = i / 5 * k.TAU + .3, q = plate.clone(); q.position.set(Math.cos(a) * .42, .061, Math.sin(a) * .42); F.add(q); }
      F.add(K.lathe([[0, 0], [.05, 0], [.1, .05], [.115, .075], [.108, .075], [.09, .05], [0, .012]], 'ceramic', { color: '#5f7886', at: [-.25, .061, .1] }), h_plant(K, k, h_leaf(5, .02, .05, .026), [{ at: [-.25, .115, .1], r: [.075, .035, .075], n: 60, s: .8, cols: ['#6f8a3c', '#8aa04c', '#587030'] }]), K.many(7, K.ball(.017, 'plastic', { color: '#a83c28' }), i => ({ at: [-.25 + (k.rand(i + 11) - .5) * .12, .148, .1 + (k.rand(i + 14) - .5) * .12] })));
      F.add(K.box(.26, .016, .15, wd, { at: [.24, .069, .2], r: .005 }), ...[0, 1, 2, 3, 4].map(i => { const b = K.ball(.05, h_mat('honey', i % 2 ? '#d29a5c' : '#c48a4c'), { at: [.16 + i * .038, .112, .2] }); b.scale.set(.75, .75, 1); return b; }));
      o.glass = h_glass(K); o.glass.position.set(.02, .121, .4); o.glass.add(h_bar(K, [-.022, -.045, 0], [.034, .13, .01], .0035, 'matte', { color: '#d9c69a' }), K.cyl(.022, .022, .005, 'plastic', { color: '#d8ae34', at: [-.036, .058, .012], rot: [Math.PI / 2, 0, .3], seg: 20 })); const g2 = h_glass(K); g2.position.set(.33, .121, -.12); g2.liq.scale.y = .8; F.add(o.glass, g2);
      o.stools = K.group(); [.15, .95, 2.2, 3.05, 3.9].forEach((a, i) => { const q = h_stool(K, ['#f0dcc0', '#cbb99c', '#e2ccaa', '#d5c2a4', '#f0dcc0'][i]), r = .86; q.position.set(Math.cos(a) * r, .043, -Math.sin(a) * r); q.rotation.y = i; o.stools.add(q); });
      o.sp = [0, 1.05, -.08]; o.steam = K.puff({ from: o.sp, size: .18, n: 9, life: 1.6, rise: .32, opacity: .22, color: '#ffffff' }); o.splash = K.spray({ n: 90, kind: 'water', from: i => { const a = k.rand(i) * 6.28; return [Math.cos(a) * .36, .75, Math.sin(a) * .36]; }, dir: [0, .5, 0], spread: .7, life: .6, size: .006, floor: .047 }); o.world.put(o.pot, F, o.stools, o.steam, o.splash); return o; },
    draw(o, t, d, k, K) {
      const f = .45 * (1 - k.prog(t, -.2, .4, k.in)), y = h_BT + .002 + f * h_FG; o.melt(f, f); o.set({ x: 0, y, ry: -.25 }, { rope: 'none' }); o.drip(t * 1.2, t < 3 ? .8 : .3); o.life(t); o.land(-1); o.splash.tick(t - .3, .9); o.wet(1.1 + .09 * k.prog(t, .2, 1.2)); o.gate.rotation.y = -1.45;
      const lunch = t >= 1.3, st = k.prog(t, 1.1, 1.8, k.in); o.food.visible = o.pot.visible = o.stools.visible = lunch; o.food.position.set(0, y, 0); o.pot.position.set(0, y + .06 + .16 * (1 - st), -.08); o.pot.rotation.set(0, .4, 0); const sw = Math.exp(-Math.max(0, t - 1.8) * 1.2); o.pot.soup.rotation.set(.05 * Math.sin(t * 8) * sw, 0, .04 * Math.cos(t * 7) * sw); o.steam.tick(lunch ? t : -1);
      // one sip: the level in the glass drops
      const sip = k.prog(t, 3.55, 4.6); o.glass.liq.scale.set(1, k.lerp(.92, .4, sip), 1); o.glass.liq.rotation.set(.05 * Math.sin(t * 11) * (t > 3.5 ? Math.exp(-Math.max(0, t - 4.6) * 3) : 0), 0, 0); o.tub(1, t, .12);
      h_cam(K, t, d, [
        [0, [.3, .84, 1.5], [.24, .98, 1.62], [0, .7, .1], [0, .36, .2], 56],
        [1.3, [.42, 1.62, 2.15], [.26, 1.48, 1.95], [0, .78, 0]],
        [3.1, [.36, 1.16, 1.25], [.24, 1.07, 1.02], [.04, .88, .34], null, 48],
        [4.95, [.98, 1.64, -.38], [1.17, 1.5, -.68], [1.35, .97, -1.33], null, 57]]);
    } }
];

window.SFX = [[1, .48, 'pop'], [2, 6.8, 'tick'], [3, 14.05, 'pop'], [6, 6.6, 'ding'], [8, 8.5, 'ding'], [10, .4, 'pop']];
window.SCENES[0] = {
  // the stone lands on its own ropes, crushes them, and the lemonade goes into the shade
  build(K, k) {
    const o = h_site(K, k, { tubIce: true }), w = o.world, P2 = Math.PI / 2;
    o.sf = [1.45, .06, .1]; o.scr = K.puff({ from: o.sf, size: .28, n: 12, life: .8, rise: .1, opacity: .4, color: '#d9c8a4' }); w.put(o.scr);

    // ---- frayed rope where it enters the joint ----
    const fm = K.mat('matte', '#c4a87c'), fs = K.tube([[0, 0, 0], [.002, .003, .012], [-.001, -.001, .024], [.002, -.01, .034]], .0007, fm, { seg: 10 });
    o.fib = K.many(110, fs, () => ({ s: 0 })); o.fib.castShadow = false; w.put(o.fib);
    o.fray = (t, y, g) => o.fib.refresh(i => {
      const s = i % 2 ? 1 : -1, u = k.rand(i + 3), a = k.rand(i + 41), b = k.rand(i + 83), out = u > .3, v = (u - .3) / .7, q = .04 * Math.sin(t * 2.3 + i * 1.9);
      return { at: [s * (out ? .245 + .075 * v : .2 + .15 * u), y - .012 - (out ? .004 * v : 0) + (a - .5) * .011, .255 + (out ? .025 - .004 * v : .026)], rot: [out ? (b - .35) * 1.2 + q : (b - .5) * .15, s * (.15 + .85 * a) + q, 0], s: Math.max(1e-4, g * (out ? .5 + .9 * b : .35)) };
    });
    // one lock of yarn that springs loose
    o.lock = K.group(...[0, 1, 2].map(i => K.tube([[0, 0, 0], [.02, .002 * i, .001 * i], [.045, -.002 + .004 * i, .004 + .002 * i], [.066, -.008 + .008 * i, .003 + .006 * i]], .0021, fm, { seg: 20 }))); w.put(o.lock);
    // crushed stone grains trickling from the two lips
    o.trick = K.spray({ n: 44, from: i => { const s = k.rand(i) < .5 ? 1 : -1; return [s * (.255 + .03 * k.rand(i + 5)), .737, .268 + .012 * k.rand(i + 9)]; }, dir: [0, -.05, .06], spread: .04, life: .55, size: .0021, floor: .047 }); o.trick.material = h_mat('lime', '#d8c6a0'); w.put(o.trick);

    // ---- lemonade: clear yellow, real slices ----
    const tub = o.tubIce[0].parent, liq = tub.children[3], lm = liq.children[0].material.clone(); lm.color.set('#f0cd52'); lm.opacity = .7; lm.depthWrite = false; lm.envMapIntensity = .4; liq.children[0].material = lm; liq.children[0].renderOrder = 1;
    liq.children.slice(1).forEach(q => { q.visible = false; });
    const wedge = new THREE.CircleGeometry(.0272, 6, .07, Math.PI / 4 - .14).rotateX(-P2), flesh = K.mat('plastic', '#f2dc6b', { rough: .42 }), rind = K.mat('plastic', '#e6b41c', { rough: .5 }), pith = K.mat('matte', '#fbf3cf');
    [[.193, 0], [0, .193], [-.193, 0], [0, -.193]].forEach(([x, z], i) => {
      const seg = K.many(8, new THREE.Mesh(wedge, flesh), j => ({ at: [0, .0044, 0], rot: [0, j * Math.PI / 4, 0] })); seg.castShadow = false;
      const s = K.group(K.cyl(.034, .034, .007, rind, { seg: 40 }), K.cyl(.0308, .0308, .0078, pith, { seg: 40 }), seg); s.position.set(x, .077, z); s.rotation.set(.05 * Math.sin(i * 2 + 1), i * .7, .05 * Math.cos(i * 3)); liq.add(s);
    });
    const wall = tub.children[1], wm = wall.material.clone(); wm.opacity = .2; wall.material = wm; wall.renderOrder = 5; tub.children[2].renderOrder = 5;
    // cold beads on the outside of the glass
    const bead = K.many(230, new THREE.Mesh(new THREE.SphereGeometry(.0018, 10, 8), K.mat('plastic', '#f4fbff', { rough: .05, opacity: .55 })), i => { const a = k.rand(i + 11) * k.TAU, y = .685 + .185 * k.rand(i + 57), r = .23 + .015 * (y - .662) / .23 + .0004; return { at: [Math.cos(a) * r, y, Math.sin(a) * r], s: .45 + 1.0 * Math.pow(k.rand(i + 91), 2) }; }); bead.castShadow = false; bead.renderOrder = 6; tub.add(bead);

    // ---- four big clear blocks: frosted edges, cracks, trapped air ----
    const im = o.tubIce[0].children[0].material.clone(); im.color.set('#bfe6f5'); im.opacity = .5; im.roughness = .04; im.envMapIntensity = 2.6;
    const frost = K.mat('matte', '#ffffff', { opacity: .38 }), needle = K.mat('matte', '#fafdff', { opacity: .42 }), crack = K.mat('matte', '#ffffff', { opacity: .2, double: true });
    const bar = K.cyl(.0016, .0016, 1, frost, { seg: 6 }), ndl = K.cyl(.0005, .0009, 1, needle, { seg: 5 });
    o.tubIce.forEach((q, n) => {
      q.children[0].material = im; q.children[0].renderOrder = 2; q.children[1].visible = q.children[2].visible = false;
      const ed = K.many(12, bar, i => { const a = i & 1 ? 1 : -1, b = i & 2 ? 1 : -1, ax = i >> 2; return ax === 0 ? { at: [0, .038 + a * .0342, b * .0487], rot: [0, 0, P2], s: [1, .079, 1] } : ax === 1 ? { at: [a * .0487, .038, b * .0487], s: [1, .05, 1] } : { at: [a * .0487, .038 + b * .0342, 0], rot: [P2, 0, 0], s: [1, .079, 1] }; });
      const nd = K.many(34, ndl, i => { const e = i + n * 50, a = k.rand(e) * k.TAU, y = k.rand(e + .4) * 2 - 1, c = Math.sqrt(1 - y * y), d = [Math.cos(a) * c, y, Math.sin(a) * c], r = .012 + .012 * k.rand(e + .7); return { at: [d[0] * r, .038 + d[1] * r * .8, d[2] * r], rot: [Math.atan2(d[2], d[1]), 0, -Math.asin(k.clamp(d[0], -1, 1))], s: [1, .008 + .016 * k.rand(e + .2), 1] }; });
      ed.castShadow = nd.castShadow = false; ed.renderOrder = nd.renderOrder = 1.5; q.add(ed, nd);
      for (let j = 0; j < 2; j++) {
        const sh = new THREE.Shape([...Array(7)].map((_, i) => { const a = i / 7 * k.TAU, r = .014 + .017 * k.rand(i + n * 9 + j * 31); return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r * .9); }));
        const c = new THREE.Mesh(new THREE.ShapeGeometry(sh), crack); c.position.set((j ? -.014 : .016), .04, (j ? .012 : -.01)); c.rotation.set(.5 + n * .7 + j, n * 1.3 + j * 1.9, j); c.renderOrder = 1.5; q.add(c);
      }
    });
    // small glints that sit on the top edges of the ice
    const sp = new THREE.Shape([...Array(8)].map((_, i) => { const a = i / 8 * k.TAU, r = i % 2 ? .11 : i % 4 ? .7 : 1; return new THREE.Vector2(Math.sin(a) * r, Math.cos(a) * r); })), sg = new THREE.ShapeGeometry(sp), sm = new THREE.MeshBasicMaterial({ color: '#fff6e0', transparent: true, opacity: .9, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
    o.stars = [...Array(16)].map((_, i) => { const q = new THREE.Mesh(sg, sm); q.renderOrder = 8; q.frustumCulled = false; const c = i >> 2; q.userData = { ice: i % 4, at: [[-.047, .077, .047], [.047, .077, .047], [.02 * (i % 3 - 1), .077, .049], [.047, .077, -.047]][c] }; w.put(q); return q; });

    // warm light thrown back by the paving, and a low glint across the tub
    o.bounce = K.lamp('#ffd2a0', 0, [.7, .42, .85], 1.4); o.glint = K.lamp('#ffe6bd', 0, [1.66, 1.5, -1.85], 2.2); w.put(o.bounce, o.glint);
    return o;
  },
  draw(o, t, d, k, K) {
    // the slab drops, lands on the ropes, then crushes them flat as the hoist lets go
    const f = k.prog(t, -.25, .5, k.in), flat = .6 * k.prog(t, .44, .56) + .4 * k.prog(t, 3.3, 4.05), y = h_BT + .044 - .022 * flat + .11 * (1 - f), ring = t > .5 ? .003 * Math.sin((t - .5) * 30) * Math.exp(-(t - .5) * 7) : 0;
    o.set({ x: 0, y, rz: .01 * Math.sin(t * 9) * (1 - f) + ring }, { slack: k.prog(t, .45, 1.6), flat }); o.land(t - .48); o.life(t);
    o.fray(t, y, k.clamp((flat - .15) / .85)); o.trick.tick(t - 2.2, 5.4);
    const sn = k.prog(t, 3.9, 4.5, k.spring); o.lock.visible = flat > .3; o.lock.position.set(.272, y - .013, .28); o.lock.rotation.set(0, -.08 - .72 * sn + .03 * Math.sin(t * 2.1), -.06 - .3 * sn + .03 * Math.sin(t * 2.7));

    // the lemonade is dragged into the shade
    const dr = k.prog(t, 9.15, 10.9), mv = t > 9.15 && t < 10.9 ? 1 : 0, z = k.lerp(-.05, -1.25, dr), S = o.side.position;
    S.set(1.45 - .1 * dr, .036 - .026 * k.prog(dr, .75, 1), z); o.side.rotation.set(.008 * Math.sin(t * 31) * mv, 0, .01 * Math.sin(t * 23) * mv); o.tub(1, t, k.prog(t, 9.1, 9.4) * (1 - k.prog(t, 11, 13)));
    o.sf[0] = S.x; o.sf[2] = z + .28; o.scr.tick(t - 9.2, 1.6);

    // light: bounce follows the joint in view, then fills the tub in the shade
    if (t < 4.9) { o.bounce.position.set(.7, .42, .85); o.bounce.intensity = t < 2 ? 0 : 1.1; }
    else if (t < 8.9) { o.bounce.position.set(-.18, .42, .98); o.bounce.intensity = 1.1 * (1 - k.prog(t, 7.0, 8.6)); }
    else { o.bounce.position.set(2.0, 1.45, -.75); o.bounce.intensity = .95 * k.prog(t, 9.8, 10.8); }
    o.glint.intensity = 1.6 * k.prog(t, 9.8, 10.9);

    // camera
    if (t < 2.0) K.shot([.52, .5, 2.3], [.36, .54, 1.98], [0, .76, 0], null, t / 2, { t, fov: 60, shake: t > .48 && t < .8 ? .012 : 0 });
    else if (t < 4.9) K.shot([.62, .705, .72], [.53, .7, .655], [.275, .752, .262], [.25, .752, .26], (t - 2) / 2.9, { t, fov: 47 });
    else if (t < 8.9) {
      const u = k.clamp((t - 4.9) / 4), c = h_st(t, 6.8, 8.95), mix = (a, b) => a.map((v, i) => k.lerp(v, b[i], c));
      const pos = mix([k.lerp(-.44, -.32, u), .712, k.lerp(.89, .8, u)], [-.5, 1.5, 1.92]), look = mix([k.lerp(-.21, -.17, u), .75, .28], [0, .82, -.08]);
      K.shot(pos, pos, look, null, 0, { t, fov: k.lerp(48, 60, c) });
    } else if (t < 11.1) {
      const u = (t - 8.9) / 2.2, pos = [S.x + .55 - .04 * u, 1.3 + .04 * u, .72 + (z + .05) * .86], look = [S.x, S.y + .89, z - .08];
      K.shot(pos, pos, look, null, 0, { t, fov: 56 });
    } else K.shot([1.12, 1.61, -.6], [1.19, 1.49, -.78], [1.35, .955, -1.29], [1.35, .965, -1.31], (t - 11.1) / (d - 11.1), { t, fov: 52 });

    // glints face the lens and swell slowly, one after another
    o.tubIce.forEach(q => q.updateWorldMatrix(true, false));
    o.stars.forEach((q, i) => {
      const a = Math.pow(Math.max(0, Math.sin(t * 1.9 + i * 2.4)), 4); q.visible = t >= 8.9 && a > .01;
      q.position.set(...q.userData.at); o.tubIce[q.userData.ice].localToWorld(q.position); q.quaternion.copy(K.cam.quaternion); q.scale.setScalar(Math.max(1e-4, a * (.007 + .007 * k.rand(i + 5))));
    });
  }
};
window.SCENES[1] = {
  build(K, k) {
    const o = h_site(K, k, { tubIce: true }), w = o.world;

    // ---------- trees and hedges of this scene: small curved leaf sprigs instead of flat diamonds ----------
    const N = 256, px = new Uint8Array(N * N * 4), leaves = [];
    for (let i = 0; i < 13; i++) {
      const last = i === 12, a = last ? 0 : (i % 2 ? 1 : -1) * (1.02 - .035 * i + .16 * (h_H(i, 1, 91) - .5));
      leaves.push({ x: .5, y: .035 + .05 * i, dx: Math.sin(a), dy: Math.cos(a), len: .3 * (.88 + .2 * h_H(i, 2, 91)), wd: .078 * (.9 + .2 * h_H(i, 3, 91)), tone: .74 + .2 * h_H(i, 4, 91) });
    }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = (x + .5) / N, v = (y + .5) / N, e = (y * N + x) * 4;
      let al = 0, c = [.8, .84, .66];
      if (v < .66 && Math.abs(u - .5) < .007) { al = 1; c = [.66, .56, .4]; }
      for (const q of leaves) {
        const a = ((u - q.x) * q.dx + (v - q.y) * q.dy) / q.len, b = (u - q.x) * q.dy - (v - q.y) * q.dx;
        if (a <= 0 || a >= 1) continue;
        const inside = q.wd * Math.sin(Math.PI * Math.pow(a, .78)) - Math.abs(b), cover = k.clamp(inside * N + .5);
        if (cover < .5) { al = Math.max(al, cover); continue; }
        const rib = 1 - h_st(Math.abs(b), .002, .008), rim = 1 - h_st(inside, .002, .018), m = q.tone * (b > 0 ? 1 : .86) + .12 * rib;
        al = 1; c = [m * (1 + .1 * rim), m * (1 + .05 * rim), m * (.8 - .16 * rim)];
      }
      for (let j = 0; j < 3; j++) px[e + j] = 255 * k.clamp(c[j]);
      px[e + 3] = 255 * al;
    }
    const tex = new THREE.DataTexture(px, N, N, THREE.RGBAFormat);
    tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = 4; tex.needsUpdate = true;

    // one spray = 18 bent cards, each card one sprig
    const P = [], NN = [], U = [], I = [], R = (i, s) => h_H(i, s, 177) * 2 - 1;
    for (let i = 0; i < 18; i++) {
      const c = [R(i, 1) * .46, R(i, 2) * .46, R(i, 3) * .23], size = .24 * (.78 + .44 * h_H(i, 12, 177));
      const up = new THREE.Vector3(R(i, 4), R(i, 5) + .15, R(i, 6) * .6).normalize(), side = new THREE.Vector3(R(i, 7), R(i, 8), R(i, 9)).cross(up).normalize(), out = new THREE.Vector3().crossVectors(side, up);
      if (out.z < 0) { side.negate(); out.negate(); }
      const soft = new THREE.Vector3(R(i, 10) * .6, R(i, 11) * .6 + .25, 1).normalize(), b0 = P.length / 3;
      for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) {
        const u = q - 1, v = r / 2, a = (v - .5) * size, b = u * size / 2, bend = -size * (.16 * u * u + .24 * v * v);
        P.push(c[0] + up.x * a + side.x * b + out.x * bend, c[1] + up.y * a + side.y * b + out.y * bend, c[2] + up.z * a + side.z * b + out.z * bend);
        const n = soft.clone().addScaledVector(side, u * .45).addScaledVector(up, (v - .5) * .5).normalize();
        NN.push(n.x, n.y, n.z); U.push(q / 2, v);
        if (r < 2 && q < 2) { const A = b0 + r * 3 + q; I.push(A, A + 1, A + 3, A + 1, A + 4, A + 3); }
      }
    }
    const sprig = h_geo(P, NN, I); sprig.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    const leafM = new THREE.MeshStandardMaterial({ map: tex, alphaTest: .32, roughness: .82, metalness: 0 });
    // warm sun coming through the thin leaves
    leafM.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * vec3(0.34, 0.29, 0.08);'); };
    const crowns = w.children.find(q => q.isInstancedMesh && q.count > 5000 && q.count < 30000);
    if (crowns) {
      crowns.geometry = sprig; crowns.material = leafM;
      const c = new THREE.Color(), olive = ['#66713c', '#7b844b', '#556235'].map(q => new THREE.Color(q));
      for (let i = 0; i < crowns.count; i++) {
        crowns.getColorAt(i, c); const lum = .3 * c.r + .6 * c.g + .1 * c.b;
        crowns.setColorAt(i, c.copy(olive[Math.floor(k.rand(i + .17) * 3) % 3]).multiplyScalar(k.clamp(lum / .15, .45, 1.55)));
      }
      crowns.instanceColor.needsUpdate = true;
    }
    // the dark inside of each crown: lumpy and deep green, no smooth ball
    const core = K.mat('matte', '#2a3620'), deep = new THREE.MeshStandardMaterial({ color: '#1a2611', roughness: 1, metalness: 0 });
    w.children.filter(q => q.isMesh && q.material === core).forEach((q, i) => {
      const p = q.geometry.attributes.position, r = q.geometry.parameters.radius || .8;
      for (let j = 0; j < p.count; j++) {
        const x = p.getX(j) / r, y = p.getY(j) / r, z = p.getZ(j) / r;
        const n = .5 * Math.sin(5 * x + i) * Math.cos(4 * y + 1.7 * i) + .3 * Math.sin(9 * z + 7 * x + i) + .2 * Math.sin(15 * y + 11 * z + 2 * i), f = r * (.95 + .15 * n);
        p.setXYZ(j, x * f, y * f, z * f);
      }
      p.needsUpdate = true; q.geometry.computeVertexNormals(); q.material = deep;
    });

    // finer sampled ropes: the same twist as the hanging slings, and room for a sharp pinch at the rim
    o.line = [h_rope(K, .022, 340), h_rope(K, .022, 340)];
    // dust pressed out of the joint, front and right
    o.puffs = [[-.24, .735, .37], [.08, .735, .43], [.37, .735, .28]].map((from, i) => K.puff({ from, size: .26 + .03 * i, n: 24, life: 1.45, rise: .1, opacity: .5, color: '#dcc9a2' }));
    // stone crumbs that fall from the joint and stay where they land
    o.crumbs = K.many(150, K.box(1, .65, .8, h_mat('lime', '#d8c6a0'), { r: 0 }), () => ({ s: 0 }));
    // broken fibres where the stone bites the rope
    const hair = K.cyl(.0004, .0007, 1, 'cloth', { color: '#c9a878', seg: 5 });
    hair.geometry.translate(0, .5, 0);
    o.fray = K.many(144, hair, () => ({ s: 0 }));
    // weak warm light thrown back by the sunny paving
    o.bounce = K.lamp('#ffd0a0', 0, [.75, .35, 1.0], 3);
    w.put(...o.line, ...o.puffs, o.crumbs, o.fray, o.bounce);
    return o;
  },
  draw(o, t, d, k, K) {
    const J = 6.78, SIDE = 10.85, bump = (a, b, c) => k.prog(t, a, b) * (1 - k.prog(t, b + .12, c));
    // the slab: stuck, a tiny tremble, then 18% of its width in 0.2 s, stopped dead by friction
    const j = k.prog(t, J, J + .2, k.out), strain = k.prog(t, 5.0, 5.9) * (1 - k.prog(t, J + .16, J + .6));
    const x = h_OFF * j + (t > 5.8 && t < J ? .0014 * Math.sin(t * 46) : 0), y = h_BT + .022, p = { x, y, ry: -.25 * j };
    o.set(p, { rope: 'none', hook: 2.3, t }); o.land(-1); o.life(t); o.tub(.97, t);

    // how hard the ropes are pulled, and how far they have dropped once let go
    const tug = k.clamp(.32 + .55 * bump(-.25, .75, 1.5) + .62 * bump(1.65, 2.1, 2.75) + .42 * bump(3.2, 3.8, 4.6) + .68 * strain), drop = k.prog(t, 9.45, 9.95, k.in);
    const after = t > J + .2 ? Math.exp(-(t - J - .2) * 2.2) : 0, u0 = y - .022, um = y - .011, mix = (a, b) => a + (b - a) * drop;
    o.line.forEach((r, i) => {
      const s = i ? -1 : 1, Z = .255 * s, x0 = x + .53, up = X => .742 + .1 * (X - x0), sl = 1 - tug;
      const q = s * .009 * strain * Math.sin(t * 47 + i) + .035 * after * Math.sin((t - J) * 12 + i * .7) + .006 * sl * Math.sin(t * 2.3 + i) * (1 - drop);
      r.lay([
        // the stiff free end arcs away from the drum, so the flush side of the base stays in plain view
        [x - 1.2, .062, Z * 1.25], [x - .96, .062, Z * 1.12], [x - .81, .14, Z * 1.05], [x - .67, .5, Z], [x - .54, .705, Z],
        [Math.min(x - .45, -.286), u0, Z, 1], [-.285, u0, Z, 1], [-.235, um, Z, .5], [-.09, um, Z, .5], [.09, um, Z, .5], [.235, um, Z, .5], [.285, u0, Z, 1],
        [x + .45, u0, Z, 1], [x0, mix(.742 - .012 * sl, .712), Z],
        [mix(1.0, x + .6), mix(up(1.0) - .07 * sl + q, .45), Z * 1.02],
        [mix(1.6, x + .68), mix(up(1.6) - .19 * sl - q * .8, .1), Z * 1.06],
        [mix(2.9, x + 1.0), mix(up(2.9) - .24 * sl + q * .5, .062), Z * 1.2],
        [mix(4.4, 3.8), mix(1.11, .05), Z * mix(1.3, 1.6)]
      ]);
    });

    o.fray.refresh(i => {
      const s = i % 2 ? -1 : 1, e = i % 4 < 2 ? 1 : -1, a = k.rand(i + 3), w = .1 * Math.sin(t * 5 + i) * (.3 + tug);
      return { at: [e * (.242 + .05 * a), .75 - .012 * a - .008 * k.rand(i + 11), s * (.255 + (.029 - .008 * a) * (k.rand(i + 21) < .8 ? 1 : -1))], rot: [s * (1.35 + 1.1 * k.rand(i + 31) + w), 0, (k.rand(i + 41) - .5) * 1.8], s: [1, .006 + .013 * k.rand(i + 51), 1] };
    });

    // a few crumbs under strain, a burst at the jerk, a last trickle after it
    o.crumbs.refresh(i => {
      const born = i < 16 ? 5.9 + .8 * k.rand(i) : i < 42 ? 7.9 + 1.5 * k.rand(i) : J + .01 + .2 * k.rand(i), a = t - born;
      if (a < 0) return null;
      const big = i >= 42, th = -.25 + 2.9 * k.rand(i + 60), vy = big ? .16 * k.rand(i + 70) : 0, v = big ? .12 + .6 * k.rand(i + 80) : .03 + .08 * k.rand(i + 80);
      const land = (vy + Math.sqrt(vy * vy + 2 * 9.8 * .7)) / 9.8, b = Math.min(a, land), r = .358 + v * b;
      return { at: [Math.cos(th) * r, .747 + vy * b - 4.9 * b * b, Math.sin(th) * r], rot: [b * 9 + i, b * 7, i], s: .0028 + .0052 * k.rand(i + 90) * k.rand(i + 95) + (big ? .001 : 0) };
    });
    o.puffs.forEach((q, i) => q.tick(t - J - .02 - i * .02, .5));

    const macro = t >= 2.8 && t < 4.9, under = t >= 8.1 && t < 9.3, proof = t >= SIDE;
    o.bounce.intensity = macro ? 1.0 : under ? .8 : proof ? .5 : 0;
    o.bounce.position.set(proof ? -.3 : .75, .32, proof ? 1.25 : 1.0);

    h_cam(K, t, d, [
      // two pulls, and the stone does not care
      [0, [.55, 1.62, 2.28], [.45, 1.48, 2.06], [.12, .7, 0], [.1, .71, 0]],
      // at joint height: round rope goes in, flat rope inside
      [2.8, [.62, .747, .86], [.5, .749, .73], [.28, .737, .25], [.25, .739, .25], 44],
      // from the pulling end, between the two ropes
      [4.9, [2.1, 1.24, .05], [1.9, 1.15, .03], [.15, .74, 0], null, 64],
      // square on at slab height: equal overhangs, then the jump
      [6.35, [.02, .87, 2.52], [.04, .845, 2.42], [.1, .62, 0], [.13, .62, 0]],
      // under the new overhang
      [8.1, [.6, .44, 1.2], [.52, .5, 1.06], [.42, .71, 0]],
      // sixty degrees down: the whole heavy disc, as the ropes are dropped
      [9.3, [-.36, 2.76, 1.14], [-.25, 2.62, 1.06], [.17, .62, .1]],
      // the proof: square on at slab height again, flush on the left, hanging far out on the right
      [SIDE, [.03, .8, 2.6], [.05, .795, 2.5], [.2, .6, 0], [.2, .605, 0]]
    ], { shake: t > J && t < J + .13 ? .013 : 0 });
  }
};
window.SCENES[2] = {
  build(K, k) {
    const o = h_site(K, k, { tubIce: true, wood: true }), P2 = Math.PI / 2, brown = h_mat('wood', '#c99a6c'), iron = '#4a443e';
    // plain pushing stick, 3 cm thick, stretched between two points
    o.stick = K.cyl(.015, .014, 1, brown, { seg: 14 });
    // the bench the blocks wait on, level with the top of the base
    const b1 = h_mat('wood', '#e2ceb0', true), b2 = h_mat('wood', '#bda888');
    o.bench = K.group(
      ...[-.135, 0, .135].map(z => K.box(.54, .035, .131, b1, { at: [.63, h_BT - .0185, z], r: .006 })),
      ...[.42, .84].flatMap(x => [-.15, .15].map(z => K.box(.045, .67, .045, b2, { at: [x, .37, z], r: .005 }))),
      K.box(.42, .04, .025, b1, { at: [.63, .25, .15], r: .005 }), K.box(.42, .04, .025, b1, { at: [.63, .25, -.15], r: .005 }));
    // the same kind of stick with two iron fingers that grip a block; origin = centre of the block's underside
    o.jaw = K.group(
      K.cyl(.015, .014, 2.4, brown, { at: [1.122, .034, .0695], rot: [0, 0, P2], seg: 14 }),
      ...[-.0585, .0585].flatMap(x => [
        K.box(.01, .04, .13, 'metal', { color: iron, at: [x, .034, .02], r: .003 }),
        K.cyl(.0175, .0175, .024, 'metal', { color: iron, at: [x, .034, .0695], rot: [0, 0, P2], seg: 14 })]),
      K.cyl(.0168, .0168, .012, 'metal', { color: iron, at: [.12, .034, .0695], rot: [0, 0, P2], seg: 14 }));
    // broken fibres where the rope is pinched
    o.fray = K.many(26, K.cyl(.0009, .0004, .034, 'matte', { color: '#c9ab7c', seg: 5 }), i => ({
      at: [.25 + .06 * k.rand(i), .752 + .016 * (k.rand(i + 5) - .5), .262 + .026 * k.rand(i + 9)],
      rot: [.5 + 1.3 * k.rand(i + 13), 0, (k.rand(i + 17) - .5) * 2.2], s: .6 + .7 * k.rand(i + 21) }));
    // stone grit scraped off the front edge of the base
    o.grit = K.spray({ n: 34, from: i => [.12 + .18 * k.rand(i + 2), .742, .338], dir: [.04, .1, .22], spread: .1, life: .6, size: .0035, floor: .045 });
    o.grit.material = h_mat('lime', '#c9b894');
    // block number, push start, push end, waiting place x and z
    o.push = [[0, 5.0, 5.42, .45, .13], [1, 5.65, 5.97, .68, .055], [2, 6.22, 6.6, .45, -.13], [3, 6.82, 7.08, .68, -.055]];

    // two closed slings: hook, down one side, round the lower edge, flat under the stone, round the other edge, back to the hook
    o.loops = [h_rope(K, .022, 240), h_rope(K, .022, 240)];
    o.sling = (p, slack, flat) => {
      const hx = p.x * .35, hy = p.y + .84 - slack * .12, h = 1 - .5 * flat, u = -.0235 + .0125 * flat;
      o.loops.forEach((r, i) => {
        const Z = i ? -.255 : .255, at = (x, y, w = 1) => [...h_sp(p, x, y, Z), w];
        const side = s => {
          const e = at(s * .514, .085), m = [(e[0] + hx) / 2 + s * .13 * slack, (e[1] + hy) / 2 - .1 * slack, Z * .5, 1];
          return [m, e.map((v, j) => k.lerp(v, m[j], .1)), e, at(s * .517, .045), at(s * .517, .01), at(s * .515, -.012), at(s * .5, -.027)];
        };
        // squashed only where the rope lies between the slab and the base
        r.lay([[hx, hy, 0, 1], ...side(-1),
          at(-.482, -.0245), at(-.445, u, h), at(-.3, u, h), at(-.1, u, h), at(.045, u, h), at(.083, -.0245), at(.28, -.0245), at(.46, -.0245),
          ...side(1).reverse(), [hx, hy, 0, 1]]);
      });
    };

    // dust and grit pressed out beside the pulled block: one burst for the drop, one for the last slip
    o.bursts = [[13.24, .4], [14.0, .48]].map(([t0, opacity], n) => {
      const dust = K.puff({ from: [.4, .755, .2], size: .2, n: 26, life: .85, rise: .1, opacity, color: '#dcc9a2' });
      const grit = K.spray({ n: 80, from: i => { const a = .15 + 1.15 * k.rand(i + 3 + n * 50); return [Math.cos(a) * .357, .742, Math.sin(a) * .357]; }, dir: [.22, .16, .12], spread: .2, life: .6, size: .0038, floor: .047 });
      grit.material = h_mat('lime', '#d2c09a');
      return { t0, dust, grit };
    });
    // weak warm light thrown back by the sunny paving
    o.bounce = K.lamp('#ffd0a0', 0, [.3, .3, 1.1], 2.6);

    o.world.put(o.stick, o.bench, o.jaw, o.fray, o.grit, ...o.loops, ...o.bursts.flatMap(q => [q.dust, q.grit]), o.bounce);
    return o;
  },
  draw(o, t, d, k, K) {
    const rest = h_BT + .022, onW = h_BT + .076, soft = x => x * x * (3 - 2 * x);
    let p = { x: h_OFF, y: rest, ry: -.25 }, q = {};
    o.life(t); o.tub(.93, t);
    o.bench.visible = t >= 4.95 && t < 7.75;
    o.stick.visible = t >= 4.95 && t < 7.75;
    o.jaw.visible = t >= 10.8;
    o.fray.visible = t >= 3.84 && t < 4.95;
    o.wood.forEach((b, i) => { b.visible = t >= 4.95; b.position.set(h_EL[i][0], h_BT, h_EL[i][1]); b.rotation.set(0, 0, 0); });

    const slung = t < 9;
    o.loops.forEach(r => { r.visible = slung; });
    if (slung) {
      // up on the ropes, down on the ropes, up again, then down on the blocks
      if (t < 4.45) p.y = rest + .22 * k.prog(t, .25, 2.2) * (1 - k.prog(t, 3.1, 3.85));
      else p.y = k.lerp(rest + .19 * k.prog(t, 4.45, 5.3), onW, k.prog(t, 7.08, 7.62));
      const free = t < 4.45 ? k.clamp((p.y - rest) / .1) : k.clamp((p.y - rest) / .1) * (1 - k.prog(t, 7.1, 7.6));
      p.rz = .011 * Math.sin(t * 2.6) * free;
      const slack = t < 3.85 ? 1 - k.prog(t, -.1, .3) : t < 7 ? k.prog(t, 3.85, 4.2) * (1 - k.prog(t, 4.28, 4.48)) : k.prog(t, 7.6, 8.5);
      q = { rope: 'none', slack };
      o.sling(p, slack, 1 - k.clamp((p.y - rest) / .022));
    } else if (t < 10.8) {
      p.y = onW;
      q = { rope: 'laid', out: 3.4 * k.prog(t, 9.1, 10.6), tug: .55 + .35 * k.prog(t, 9, 9.3), low: true, hook: 2.2, t };
    } else { p.y = onW; q = { rope: 'none', hook: 2.2, t }; }

    // four blocks pushed in one by one off the bench
    if (t >= 4.95 && t < 7.75) {
      let tip = null, prev = [.504, .13], tp = 4.9;
      o.push.forEach(([i, a, b, x0, z0]) => {
        const g = k.prog(t, a, b, soft), x = k.lerp(x0, h_EL[i][0], g), z = k.lerp(z0, h_EL[i][1], g);
        o.wood[i].position.set(x, h_BT, z);
        if (!tip) {
          if (t < a) tip = h_key((t - tp) / (a - tp), [[0, prev[0], prev[1]], [.6, .78, prev[1]], [.8, .78, z0], [1, x0 + .054, z0]]);
          else if (t <= b) tip = [x + .054, z];
        }
        prev = [h_EL[i][0] + .054, h_EL[i][1]]; tp = b;
      });
      if (!tip) tip = [k.lerp(prev[0], 1.15, k.prog(t, 7.1, 7.45)), prev[1]];
      h_span(K, o.stick, [tip[0], h_BT + .04, tip[1]], [tip[0] + 2.4, .93, tip[1] * 1.7]);
    } else h_span(K, o.stick, [1.15, h_BT + .04, -.13], [3.55, .93, -.22]);

    // one block is gripped and dragged off the base: the slab tips 5 degrees over the two blocks beside it,
    // caught by the gripped block, is levered back up, and the block goes home
    if (t >= 10.8) {
      const strain = t > 11.85 && t < 12.5 ? .0011 * Math.sin(t * 52) : 0;
      const a = k.clamp(k.prog(t, 12.5, 13.15) - k.prog(t, 14.72, 14.95));
      const s = Math.max(0, t - 13.5), bounce = .05 * Math.exp(-s * 8) * Math.abs(Math.sin(s * 14));
      const b = k.clamp((.83 * k.prog(t, 13.18, 13.5, k.in) + .17 * k.prog(t, 13.8, 14.03, k.in) - bounce) * (1 - k.prog(t, 14.35, 14.72)));
      const th = .092 * b, bx = .22 + .18 * a + .04 * k.clamp(b * 4) + strain;
      p.y = onW - .03 * th; p.rx = .861 * th; p.rz = -.508 * th;
      // the block stays flush against the underside of the slab
      const v = K.V(bx - p.x, -.076, .13).applyEuler(new THREE.Euler(p.rx, 0, p.rz));
      const X = v.x + p.x, Y = v.y + p.y, Z = v.z;
      o.wood[1].position.set(X, Y, Z); o.wood[1].rotation.set(p.rx, 0, p.rz);
      o.jaw.position.set(X + .9 * (1 - k.prog(t, 10.95, 11.5)), Y, Z + .15 * (1 - k.prog(t, 11.5, 11.8)));
      o.jaw.rotation.set(p.rx, 0, p.rz);
    } else { o.jaw.position.set(1.12, h_BT, .28); o.jaw.rotation.set(0, 0, 0); }

    o.set(p, q);
    o.land(t < 4.95 ? t - 3.83 : t < 10.8 ? t - 7.6 : -1);
    o.grit.tick(t - 11.9, 1.2);
    o.bursts.forEach(({ t0, dust, grit }) => { dust.tick(t - t0, .45); grit.tick(t - t0, .4); });

    const low = t >= 1.4 && t < 3.0, last = t >= 12.4;
    o.bounce.position.set(last ? 1.1 : .3, .3, last ? .25 : 1.1);
    o.bounce.intensity = low ? .8 : last ? .4 : 0;

    const hit = (t > 3.84 && t < 4.05) || (t > 7.61 && t < 7.75) ? .006 : t > 13.48 && t < 13.64 ? .006 : t > 14.02 && t < 14.22 ? .01 : 0;
    h_cam(K, t, d, [
      // the crank turns and the slab rises behind it
      [0, [1.42, 1.27, 1.85], [1.3, 1.22, 1.66], [.55, .9, .25], null, 56],
      // low from the front left: both slings run right across the underside of the stone
      [1.4, [-.8, .53, 1.76], [-.69, .56, 1.6], [.2, .92, 0], [.2, .94, 0], 60],
      // close on the joint: down on the rope, squashed, and up again
      [3.0, [.9, .67, 1.0], [.74, .69, .84], [.25, .765, .23], [.26, .765, .24], 46],
      // front: the four blocks go in one by one, the slab lands on them
      [4.95, [.1, 1.15, 2.06], [.14, 1.1, 1.93], [.24, .79, 0], null, 60],
      // from the right, level with the gap: four fingers high
      [7.75, [1.26, .788, -.3], [1.12, .785, -.24], [.1, .765, .035], null, 44],
      // from the left, higher: the ropes run out
      [9.0, [-.95, 1.24, 1.68], [-.84, 1.18, 1.56], [.2, .72, 0], null, 60],
      // tight on one squeezed block as the iron fingers take hold
      [10.8, [.57, .8, 1.0], [.5, .795, .89], [.22, .768, .14], null, 36],
      // at block height, straight along the tipping line: the gap closes on the left and opens on the right
      [12.4, [1.7, .796, -.43], [1.54, .784, -.38], [.24, .705, .02], [.25, .71, .025], 68]
    ], { shake: hit });
  }
};
window.SCENES[4] = {
  build(K, k) {
    const o = h_site(K, k, { wood: true, ice: true });
    // smooth step between two times, and a path of [time, x, z] keys that eases in and out of every key
    o.S = (t, a, b) => { const p = k.clamp((t - a) / (b - a)); return p * p * (3 - 2 * p); };
    o.path = (t, a) => { if (t <= a[0][0]) return a[0].slice(1); for (let i = 1; i < a.length; i++) if (t < a[i][0]) { const p = o.S(t, a[i - 1][0], a[i][0]); return [k.lerp(a[i - 1][1], a[i][1], p), k.lerp(a[i - 1][2], a[i][2], p)]; } return a[a.length - 1].slice(1); };
    // the long stick, 3 cm thick, with a blunt leather pad on its end; the pad's flat face is the group's origin
    o.stick = K.cyl(.015, .015, 2.6, h_mat('wood', '#ffe2b8'), { seg: 16 });
    o.pad = K.group(
      K.cyl(.019, .019, .01, 'rubber', { color: '#5a4030', at: [.0055, 0, 0], rot: [0, 0, Math.PI / 2], seg: 24 }),
      K.cyl(.0178, .0178, .032, 'rubber', { color: '#6d4f3a', at: [.026, 0, 0], rot: [0, 0, Math.PI / 2], seg: 24 }));
    // plank bench beside the drum, its top level with the stone
    const b1 = h_mat('wood', '#e2ceb0', true), b2 = h_mat('wood', '#bda888');
    o.bench = K.group(...[-.135, 0, .135].map(z => K.box(.54, .035, .131, b1, { at: [.63, h_BT - .0185, z], r: .006 })), ...[.42, .84].flatMap(x => [-.15, .15].map(z => K.box(.045, .67, .045, b2, { at: [x, .37, z], r: .005 }))), K.box(.42, .04, .025, b1, { at: [.63, .25, .15], r: .005 }), K.box(.42, .04, .025, b1, { at: [.63, .25, -.15], r: .005 }));
    // dark glossy wet stone: a trail behind the pushed ice and thin streaks down the drum
    const wet = new THREE.MeshStandardMaterial({ color: '#3a3327', roughness: .07, metalness: 0, transparent: true, opacity: .38, depthWrite: false, side: THREE.DoubleSide });
    const tg = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(.5, 0, 0);
    o.trails = [0, 1].map(() => { const q = new THREE.Mesh(tg, wet); q.receiveShadow = true; q.renderOrder = 1; return q; });
    const sg = new THREE.CircleGeometry(.5, 24).translate(0, -.5, 0);
    o.streaks = [[0, -.1, .15, .013], [0, .09, .09, .010], [0, .24, .19, .015], [2, .05, .13, .012], [2, -.16, .17, .014], [1, .06, .12, .012], [1, -.14, .17, .014], [3, .1, .15, .013], [3, -.08, .1, .011]].map(([n, da, len, w], i) => {
      const a = Math.atan2(h_EL[n][1], h_EL[n][0]) + da, m = new THREE.Mesh(sg, wet), bead = K.ball(.0026, 'glass', { color: '#eaf5f6', mat: { opacity: .55 }, cast: false });
      m.receiveShadow = true; m.renderOrder = 1; m.position.set(Math.cos(a) * .3514, .737, Math.sin(a) * .3514); m.rotation.y = Math.atan2(Math.cos(a), Math.sin(a));
      bead.scale.set(1, 1.5, 1); bead.position.set(Math.cos(a) * .3516, .73, Math.sin(a) * .3516);
      return { m, bead, len, w, from: [4.85, 5.2, .5, .5][n] + (i % 3) * .12 };
    });
    // a little clear water squeezed from the feet of the ice when the stone lands
    o.squeeze = K.spray({ n: 34, kind: 'water', from: i => { const e = h_EL[(i % 2) * 2]; return [e[0] - .056, .747, e[1] + (k.rand(i + 3) - .5) * .1]; }, dir: [-.22, .26, .04], spread: .16, life: .42, size: .0028, floor: .743 });
    o.squeeze.material = K.mat('glass', '#e8f4f6', { opacity: .5 }); o.squeeze.castShadow = false;
    // warm light thrown back by the sunny paving, into the shade under the slab
    o.bounce = K.lamp('#ffcf96', 0, [-.45, .6, .75], 2.2);
    o.world.put(o.stick, o.pad, o.bench, ...o.trails, ...o.streaks.flatMap(q => [q.m, q.bead]), o.squeeze, o.bounce);
    return o;
  },
  draw(o, t, d, k, K) {
    // cuts: the swap, the landing, the ropes. LAND: the stone touches the ice
    const S = o.S, C1 = 1.6, C2 = 5.1, C3 = 7.12, LAND = 5.93, EDGE = -.325, HALF = .053;
    o.life(t); o.land(-1); o.tub(1, t);
    const swap = t >= C1 && t < C2;

    // ---- the stick: x and z of the pad's flat face. Both blocks are placed from this same number ----
    const [fx, fz] = o.path(t, [
      [1.3, .9, .13], [2.5, -.167, .13], [2.7, -.167, .13],      // comes in, rests on the outer face of the wood
      [3.3, -.329, .13], [3.34, -.329, .13],                     // pushes it off in .6 s
      [3.8, .52, .13], [3.95, .52, .03], [4.05, .473, .03],      // back out, round behind the ice, rests on its outer face
      [4.85, -.167, .13], [4.93, -.167, .13], [5.5, .3, .13]     // slides it to the same spot in .8 s, lets go
    ]);
    o.stick.visible = o.pad.visible = swap;
    o.pad.position.set(fx, h_BT + .04, fz);
    h_span(K, o.stick, [fx + .01, h_BT + .04, fz], [fx + 2.6, h_BT + .12, .2]); o.stick.scale.y /= 2.6;
    o.bench.visible = t < C2;

    // ---- wood: three blocks are already down on the paving after the cut, the last one is pushed off in view ----
    o.wood.forEach((b, i) => { b.visible = t < C2; b.position.set(h_EL[i][0], h_BT, h_EL[i][1]); b.rotation.set(0, 0, 0); });
    if (swap) {
      [[1, -.74, .3, .5], [2, -.53, -.17, .2], [3, -.66, -.31, .9]].forEach(([i, x, z, r]) => { o.wood[i].position.set(x, .046, z); o.wood[i].rotation.set(0, r, 0); });
      // it tips once its middle is past the edge of the drum, with the speed the stick gave it
      const b = o.wood[0], q = t - 3.06, v = .3888;
      if (q <= 0) b.position.set(Math.min(-.22, fx - HALF), h_BT, .13);
      else {
        const slide = q > .392 ? .1 * v * (1 - Math.exp(-(q - .392) * 8)) : 0, g = Math.max(0, q - .03);
        b.position.set(EDGE - v * Math.min(q, .392) - slide, Math.max(.0985, h_BT - 4.9 * g * g), .13);
        b.rotation.set(0, 0, Math.min(Math.PI / 2, 5 * q));
      }
    }

    // ---- ice: four blocks wait on the bench; the back pair is in after the cut; the front one rides ahead of the pad ----
    const m = k.lerp(4, 3.9, S(t, 6.15, 6.6));
    if (t >= C2) o.melt(m, m);
    else {
      const at = t < C1
        ? [[.42, .03], [.62, -.135], [.76, -.135], [.76, .03]]
        : [t < 4.05 ? [.42, .03] : t < 4.85 ? [fx - HALF, fz] : [-.22, .13], [.62, -.135], h_EL[2], h_EL[3]];
      o.ice.forEach((q, i) => { q.visible = true; q.scale.set(1, 1, 1); q.position.set(at[i][0], h_BT, at[i][1]); });
    }
    o.film.visible = t >= C2;
    [[0, 4.05, .33, .044], [2, C1, .33, -.1]].forEach(([n, from, sx, sz], i) => {
      const q = o.trails[i], p = o.ice[n].position, dx = sx - p.x, dz = sz - p.z, L = Math.hypot(dx, dz);
      q.visible = t >= from && t < C2 && dx > .02; q.position.set(p.x, .7422 + i * .0003, p.z); q.rotation.set(0, Math.atan2(-dz, dx), 0); q.scale.set(Math.max(.001, L), 1, .082);
    });
    o.streaks.forEach(q => {
      const g = S(t, q.from, q.from + 2.6), L = Math.max(.001, q.len * (.12 + .88 * g)), on = t >= Math.max(C1, q.from);
      q.m.visible = q.bead.visible = on; q.m.scale.set(q.w, L, 1); q.bead.position.y = .737 - L * .95;
    });

    // ---- the tabletop: hoisted, held on its ropes, then set down on the ice ----
    const p = { x: h_OFF, y: 0, rz: 0, ry: -.25 }; let q;
    if (t < C2) {
      const up = S(t, .1, 1.5);
      p.y = h_BT + .076 + .2 * up; p.rz = .006 * Math.sin(t * 2.4) * up; q = { slack: 1 - S(t, -.5, .12) };
    } else {
      const f = k.clamp((t - C2 + .05) / (LAND - C2 + .05)), a = Math.max(0, t - LAND);
      p.y = h_BT + m * h_FG + .16 * (1 - Math.pow(f, 1.4));
      p.rz = t < LAND ? .005 * Math.sin(t * 2.4) * (1 - f) : .002 * Math.exp(-5 * a) * Math.sin(28 * a);
      q = { slack: S(t, LAND, LAND + .5) };
    }
    if (t >= C3) q = { rope: 'laid', out: 3.4 * S(t, 7.3, 8.75), tug: .5 + .4 * S(t, C3, 7.4), vib: .004 * Math.sin(t * 41) * S(t, 7.2, 7.4) * (1 - S(t, 8, 8.5)), low: true, hook: 2.2, t };
    o.set(p, q);
    o.squeeze.tick(t - LAND + .01, .8);

    const landing = t >= C2 && t < C3;
    o.bounce.intensity = swap ? .7 : landing ? .8 : 0;
    if (landing) o.bounce.position.set(-.95, .62, .25); else o.bounce.position.set(-.45, .6, .75);

    h_cam(K, t, d, [
      // from the front left: ropes tight, crank turning, stone rising off the wood, ice waiting on the bench
      [0, [-1.5, .9, 1.9], [-1.42, .97, 1.78], [.24, .93, 0], [.24, .96, 0], 60],
      // straight from the front, 2.1 m away: whole base top, whole slab, both sides of the ropes, one clean swap
      [C1, [.15, 1.26, 2.12], [.12, 1.22, 2.0], [.13, .8, 0], null, 64],
      // from the left, level with the gap and between the two ropes: the stone comes down on the ice
      [C2, [-1.48, .9, .1], [-1.4, .86, .03], [0, .83, 0], [0, .815, 0], 67],
      // from the sunny side, between the two ropes as they run out
      [C3, [2.3, .92, -.07], [2.06, .89, .06], [.2, .75, 0], null, 60]
    ], { shake: t > LAND && t < LAND + .25 ? .005 : 0 });
  }
};
window.SCENES[5] = {
  build(K, k) {
    const o = h_site(K, k, { ice: true }), w = o.world, P2 = Math.PI / 2;

    // ---- clear pale blue ice with frosted edges; own materials, so the shared ones stay as they are ----
    const iceM = new THREE.MeshPhysicalMaterial({ color: '#8fcdea', emissive: '#3f93c4', emissiveIntensity: .2, roughness: .08, metalness: 0, ior: 1.31, transparent: true, opacity: .62, depthWrite: false });
    const frost = new THREE.MeshStandardMaterial({ color: '#f4fbff', emissive: '#a9d8ee', emissiveIntensity: .16, roughness: .6, transparent: true, opacity: .62, depthWrite: false });
    const crackM = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .5, transparent: true, opacity: .24, depthWrite: false, side: THREE.DoubleSide });
    const edge = new THREE.Mesh(new THREE.CylinderGeometry(.0015, .0015, 1, 6), frost);
    o.ice.forEach((q, n) => {
      const body = q.children[0]; body.material = iceM; body.renderOrder = 2; q.children[1].visible = q.children[2].visible = false;
      const bars = K.many(12, edge, i => {
        const a = i & 1 ? 1 : -1, b = i & 2 ? 1 : -1, ax = i >> 2;
        return ax === 0 ? { at: [0, .038 + a * .0342, b * .0487], rot: [0, 0, P2], s: [1, .079, 1] } : ax === 1 ? { at: [a * .0487, .038, b * .0487], s: [1, .05, 1] } : { at: [a * .0487, .038 + b * .0342, 0], rot: [P2, 0, 0], s: [1, .079, 1] };
      });
      bars.castShadow = false; bars.renderOrder = 3; q.add(bars);
      for (let j = 0; j < 2; j++) {
        const sh = new THREE.Shape([...Array(7)].map((_, i) => { const a = i / 7 * k.TAU, r = .012 + .016 * k.rand(i + n * 9 + j * 31); return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r * .85); }));
        const c = new THREE.Mesh(new THREE.ShapeGeometry(sh), crackM); c.position.set(j ? -.014 : .016, .039, j ? .012 : -.01); c.rotation.set(.5 + n * .7 + j, n * 1.3 + j * 1.9, j); c.renderOrder = 1.5; q.add(c);
      }
    });

    // one long peeled stick with enough rings along it to bow under load
    const g = new THREE.CylinderGeometry(.014, .013, 1, 14, 28), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * .147, u.getY(i) * 6);
    o.stick = new THREE.Mesh(g, h_mat('wood', '#ffeccb')); o.stick.castShadow = o.stick.receiveShadow = true; o.stick.frustumCulled = false; const home = Float32Array.from(g.attributes.position.array);
    o.bow = b => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, home[i * 3] - b * Math.sin(Math.PI * k.clamp(home[i * 3 + 1] + .5))); p.needsUpdate = true; };

    // melt water: from the foot of the ice, over the rim and down the drum, each run ending in one small clear bead
    const wetM = new THREE.MeshStandardMaterial({ color: '#40351f', roughness: .08, metalness: 0, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    const beadM = new THREE.MeshPhysicalMaterial({ color: '#f4fbff', roughness: .03, metalness: 0, ior: 1.33, transparent: true, opacity: .42, envMapIntensity: 1.8, depthWrite: false });
    const lip = [[.305, .7428], [.325, .7426], [.341, .7416], [.3485, .737], [.3515, .729]], ROWS = 30, COLS = 5;
    // angle from the front, half width, length at the start, length at the end
    o.runs = [[-1.0, .0085, .15, .33], [-.86, .006, .07, .19], [-.7, .0075, .1, .26], [.76, .008, .12, .3], [.92, .006, .05, .17], [1.05, .0095, .18, .38]].map(([a, hw, l0, l1], n) => {
      const P = new Float32Array(ROWS * COLS * 3), N = new Float32Array(ROWS * COLS * 3), C = new Float32Array(ROWS * COLS * 4), I = [];
      for (let i = 0; i < ROWS; i++) for (let j = 0; j < COLS; j++) { const e = i * COLS + j, al = [0, .4, .5, .4, 0][j] * Math.min(1, (i + .3) / 2); C.set([1, 1, 1, al], e * 4); if (i < ROWS - 1 && j < COLS - 1) I.push(e, e + COLS, e + 1, e + 1, e + COLS, e + COLS + 1); }
      const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.BufferAttribute(N, 3)); q.setAttribute('color', new THREE.BufferAttribute(C, 4)); q.setIndex(I);
      const m = new THREE.Mesh(q, wetM); m.receiveShadow = true; m.frustumCulled = false; m.renderOrder = 2;
      const bead = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), beadM); bead.scale.set(.0034, .0052, .0024); bead.renderOrder = 3; w.put(m, bead);
      const path = y => a + .022 * Math.sin(y * 19 + n * 2) + .01 * Math.sin(y * 47 + n);
      const lay = len => {
        for (let i = 0; i < ROWS; i++) {
          const L = lip.length, s = i < L ? 0 : (i - L + 1) / (ROWS - L), r = i < L ? lip[i][0] : .3515, y = i < L ? lip[i][1] : .729 - len * s, c = path(y), up = i < 2 ? 1 : i === 2 ? .8 : i === 3 ? .5 : 0, si = Math.sqrt(1 - up * up);
          const wd = hw * (.8 + .25 * Math.sin(y * 60 + n * 3)) * (s > .9 ? Math.sqrt(Math.max(.04, (1 - s) / .1)) : 1) * (i < 3 ? 1.5 : 1);
          for (let j = 0; j < COLS; j++) { const an = c + (j / (COLS - 1) - .5) * 2 * wd / r, e = (i * COLS + j) * 3; P[e] = Math.sin(an) * r; P[e + 1] = y; P[e + 2] = Math.cos(an) * r; N[e] = Math.sin(an) * si; N[e + 1] = up; N[e + 2] = Math.cos(an) * si; }
        }
        q.attributes.position.needsUpdate = true; q.attributes.normal.needsUpdate = true;
        const y = .729 - len + .004, an = path(y); bead.position.set(Math.sin(an) * .351, y, Math.cos(an) * .351); bead.rotation.set(0, an, 0);
      };
      return { lay, l0, l1, n };
    });
    o.tap = K.puff({ from: [h_OFF + .56, .85, 0], size: .06, n: 6, life: .8, rise: .03, opacity: .3, color: '#d9c8a4' });
    // weak warm light thrown back by the sunny paving, so the ice under the slab reads
    o.bounce = K.lamp('#ffe2b8', .45, [.3, .5, 1.1], 1.8);
    w.put(o.stick, o.tap, o.bounce); return o;
  },
  draw(o, t, d, k, K) {
    // stuck, a jolt, a creep, one hard shove, then a free glide that friction brings to rest at 6.6 s
    const V = .2385, G = .1431, M = 3.9;
    const at = q => { if (q < 4.3) return h_OFF; if (q < 4.5) { const u = (q - 4.3) / .2; return .2 - .015 * (1 - (1 - u) * (1 - u)); } if (q < 5.25) { const u = (q - 4.5) / .75; return .185 - .02 * u * u; } if (q < 5.4) { const u = q - 5.25; return .165 - .053 * u - (V - .053) / .15 * u * u / 2; } if (q < 6.6) { const u = (q - 5.4) / 1.2; return G * (1 - u) * (1 - u); } return 0; };
    const x = at(t), base = h_BT + M * h_FG;
    // tiny rock on stopping: the slab pivots on the outer edge of the ice, so it never leaves its support
    const r = t - 6.6, rz = r > 0 ? .021 * Math.exp(-6 * r) * Math.sin(16 * r) * (1 - k.prog(t, 7.0, 7.3)) : 0;
    o.melt(M, M); o.set({ x, y: base + .2725 * Math.abs(rz), rz, ry: -.25 }, { rope: 'none', hook: 2.2, t });
    o.life(t); o.land(-1); o.tub(1, t); o.wet(k.lerp(.55, .7, k.clamp(t / d))); o.film.visible = true;

    // the stick: comes in from the right, touches at 1.65, strains, shoves, then the stone outruns it
    const s = Math.max(0, t - 5.4), tip = t < 5.4 ? x + .549 + .38 * (1 - k.prog(t, .1, 1.65)) : G + .549 - V * .2 * (1 - Math.exp(-5 * s)) + .75 * k.prog(t, 6.8, 7.3);
    const load = k.prog(t, 1.65, 2.9), ease = k.prog(t, 4.3, 4.5, k.out), shove = k.prog(t, 5.0, 5.3) * (1 - k.prog(t, 5.38, 5.6));
    const bow = .115 * load * (1 - .65 * ease) * (1 - k.prog(t, 5.38, 5.65)) + .03 * shove + .0035 * load * (1 - ease) * Math.sin(t * 31) + (s > 0 ? .018 * Math.exp(-4 * s) * Math.sin(s * 22) : 0);
    const ty = base + .03; o.bow(bow); o.stick.visible = true; h_span(K, o.stick, [tip, ty, 0], [tip + 3.6, ty + .2, -.5]);
    o.tap.tick(t - 1.65, 1.6);

    // water creeps down the drum, and faster once the stone starts squeezing it out
    const run = .65 * k.clamp(t / d) + .35 * k.prog(t, 4.3, 6.8); o.runs.forEach(q => q.lay(k.lerp(q.l0, q.l1, run) + .003 * Math.sin(t * 1.3 + q.n * 2)));

    const jolt = t > 4.3 && t < 4.5 ? .006 : t > 6.6 && t < 6.85 ? .004 : 0;
    h_cam(K, t, d, [
      // square on the base, level with the ice: no overhang on the left, all of it on the right
      [0, [0, .78, 2.9], [0, .78, 2.7], [0, .56, 0]],
      // the stick meets the rim, bends, and nothing happens
      [1.4, [1.42, .98, .68], [1.2, .935, .46], [.73, .805, 0], [.745, .815, 0], 44],
      // the same square camera: the slab slides until both overhangs are equal, and the picture holds
      [4.25, [0, .78, 2.75], [0, .78, 2.42], [0, .56, 0], [0, .5, 0]],
      // closer: blue ice standing evenly under the centred stone
      [8.1, [-.1, .785, 1.25], [-.03, .785, 1.17], [0, .72, 0]]], { shake: jolt });
  }
};
window.SCENES[6] = {
  build(K, k) {
    const o = h_site(K, k, { tripod: false, ice: true }), w = o.world, V = K.V, P2 = Math.PI / 2;
    o.drops.visible = false;

    // ---- melting ice: pale blue body, bright worn edges, a few cracks and fine bubbles ----
    const iceGeo = (() => {
      const g = new THREE.BoxGeometry(2, 2, 2, 16, 12, 16), p = g.attributes.position, n = g.attributes.normal, C = new Float32Array(p.count * 4), H = [.0525, .038, .0525], r = .015;
      const body = new THREE.Color('#8fcdea'), rimC = new THREE.Color('#f4fcff'), mixC = new THREE.Color();
      for (let i = 0; i < p.count; i++) {
        const v = [p.getX(i) * H[0], p.getY(i) * H[1], p.getZ(i) * H[2]], c = v.map((q, j) => k.clamp(q, -(H[j] - r), H[j] - r)), d = v.map((q, j) => q - c[j]), l = Math.hypot(...d) || 1, m = d.map(q => q / l), side = 1 - Math.abs(m[1]);
        const dent = side * (.0012 + .0012 * Math.sin(v[1] * 95 + v[0] * 60 + 1.3) * Math.cos(v[2] * 70 + .6)), q = c.map((a, j) => a + m[j] * (r - dent)), edge = h_st(Math.max(...m.map(Math.abs)), .995, .8);
        p.setXYZ(i, q[0], q[1] + H[1], q[2]);
        const b = [m[0] + .15 * side * Math.sin(v[1] * 150 + v[2] * 70), m[1] + .1 * side * Math.cos(v[0] * 90 + v[2] * 80), m[2] + .15 * side * Math.sin(v[1] * 130 + v[0] * 80 + 2)], bl = Math.hypot(...b);
        n.setXYZ(i, b[0] / bl, b[1] / bl, b[2] / bl); mixC.copy(body).lerp(rimC, edge); C.set([mixC.r, mixC.g, mixC.b, k.lerp(.54, .92, edge)], i * 4);
      }
      g.setAttribute('color', new THREE.BufferAttribute(C, 4)); return g;
    })();
    const iceMat = (side, opacity) => new THREE.MeshPhysicalMaterial({ color: '#ffffff', vertexColors: true, transparent: true, opacity, depthWrite: false, roughness: .09, metalness: 0, ior: 1.31, specularIntensity: .4, emissive: '#5fb0d8', emissiveIntensity: .14, side }), mF = iceMat(THREE.FrontSide, .95), mB = iceMat(THREE.BackSide, .5);
    const bub = K.ball(.0011, 'matte', { color: '#ffffff', mat: { opacity: .6 } });
    o.ice.forEach((q, i) => {
      q.children.forEach(c => { c.visible = false; });
      const back = new THREE.Mesh(iceGeo, mB), front = new THREE.Mesh(iceGeo, mF); back.renderOrder = 2; front.renderOrder = 4; front.castShadow = false; q.add(back, front);
      for (let j = 0; j < 3; j++) { const c = h_soft([[.023, 0], [.015, .2], [.003, .34]], a => .75 + .22 * Math.sin(2 * a + j) + .1 * Math.sin(5 * a + i), '#ffffff', .35); c.material.side = THREE.DoubleSide; c.position.set((k.rand(i * 5 + j) - .5) * .036, .037, (k.rand(i * 7 + j + 3) - .5) * .036); c.rotation.set(1.1 + k.rand(i + j * 3) * .9, 0, (k.rand(i * 3 + j) - .5) * 2.2); c.scale.setScalar(.95); c.renderOrder = 3; q.add(c); }
      const bs = K.many(24, bub, j => ({ at: [(k.rand(j + i * 31) - .5) * .034, .012 + .05 * k.rand(j + i * 31 + 9), (k.rand(j + i * 31 + 17) - .5) * .034], s: .5 + .9 * k.rand(j + 4) })); bs.castShadow = false; bs.renderOrder = 3; q.add(bs);
      const pool = h_soft([[.084, 0], [.072, .26], [.055, .36], [.004, .36]], a => 1 + .07 * Math.sin(3 * a + i) + .05 * Math.sin(5 * a + 2 * i), '#2a2720', .06); pool.position.set(h_EL[i][0], .7424, h_EL[i][1]); pool.renderOrder = 1; w.put(pool);
    });

    // ---- wet streaks laid exactly on the drum, each with clear beads running down it ----
    w.updateMatrixWorld(true);
    const dm = ['#e6cfa2', '#f0dab0', '#f8e4bd'].map(c => h_mat('lime', c, false, true)), drums = []; w.traverse(q => { if (q.isMesh && dm.includes(q.material)) drums.push(q); });
    const ray = new THREE.Raycaster(), hit = (a, b) => { ray.set(V(...a), V(...b)); return ray.intersectObjects(drums, false)[0]; };
    const wetM = new THREE.MeshStandardMaterial({ color: '#2d251a', roughness: .12, metalness: 0, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const beadM = new THREE.MeshPhysicalMaterial({ color: '#e2eef0', transparent: true, opacity: .42, depthWrite: false, roughness: .06, metalness: 0, ior: 1.33 }), glintM = new THREE.MeshBasicMaterial({ color: '#fff6e4' }), beadG = new THREE.SphereGeometry(.0032, 18, 14), glintG = new THREE.SphereGeometry(.0006, 8, 6);
    o.streaks = [[37, .3, 1, 0], [24, .3, .42, .25], [47, .25, .34, .6], [143, .27, .45, .1], [134, .23, .36, .55]].map(([deg, r0, rate, ph], id) => {
      const a0 = deg * Math.PI / 180, rows = [];
      for (let i = 0; i < 5; i++) { const r = k.lerp(r0, .343, i / 4), h = hit([Math.cos(a0) * r, .765, Math.sin(a0) * r], [0, -1, 0]), y = h ? Math.max(.725, h.point.y) + .0008 : .7403; rows.push([a0, r, r < .336 ? Math.max(y, .7426) : y, i < 4 ? 0 : .45]); }
      for (let i = 0; i < 38; i++) { const y = i ? .731 - (i - 1) / 36 * .688 : .7365, a = a0 + .012 * k.noise(i * .33, id + 3) * Math.min(1, i / 5), h = hit([Math.cos(a) * .5, y, Math.sin(a) * .5], [-Math.cos(a), 0, -Math.sin(a)]), r = h ? Math.max(.341, Math.hypot(h.point.x, h.point.z)) : .3495; rows.push([a, r + .0008, y, i ? 1 : .75]); }
      const S = [0], xyz = q => [Math.cos(q[0]) * q[1], q[2], Math.sin(q[0]) * q[1]]; for (let i = 1; i < rows.length; i++) { const A = xyz(rows[i - 1]), B = xyz(rows[i]); S.push(S[i - 1] + Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2])); }
      const P = [], N = [], C = [], I = [], off = [-1, -.55, 0, .55, 1], al = [0, .36, .46, .36, 0];
      rows.forEach((q, i) => { const hw = (.0068 + .0022 * k.noise(i * .6, id + 11)) * (i > rows.length - 4 ? 1.25 : 1), f = h_st(i, -.5, 1.5); off.forEach((u, j) => { const a = q[0] + u * hw / q[1], nr = Math.sin(q[3] * P2), ny = Math.cos(q[3] * P2); P.push(Math.cos(a) * q[1], q[2], Math.sin(a) * q[1]); N.push(Math.cos(a) * nr, ny, Math.sin(a) * nr); C.push(1, 1, 1, al[j] * f); if (i && j) { const D = i * 5 + j, c = D - 1, b = D - 5, e = b - 1; I.push(e, b, c, b, D, c); } }); });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); g.setIndex(I);
      const m = new THREE.Mesh(g, wetM); m.receiveShadow = true; m.frustumCulled = false; m.renderOrder = 1; w.put(m);
      const beads = [0, 1].map(() => { const b = new THREE.Mesh(beadG, beadM), gl = new THREE.Mesh(glintG, glintM), q = K.group(b, gl); b.renderOrder = 5; b.scale.set(1, 1.6, .62); gl.position.set(.0009, .0021, .0019); q.rotation.order = 'YXZ'; w.put(q); return q; });
      const tot = S[S.length - 1];
      return { rate, ph, beads, tot,
        wet: s => { let i = 0; while (i < S.length - 1 && S[i + 1] <= s) i++; g.setDrawRange(0, i * 24); },
        put: (q, s, size) => { q.visible = size > .02; const u = k.clamp(s, 0, tot - 1e-4); let i = 0; while (i < S.length - 2 && S[i + 1] < u) i++; const f = (u - S[i]) / Math.max(1e-6, S[i + 1] - S[i]), z = rows[i].map((v, j) => k.lerp(v, rows[i + 1][j], f)); q.position.set(Math.cos(z[0]) * z[1], z[2], Math.sin(z[0]) * z[1]); q.rotation.set(-P2 * (1 - z[3]), P2 - z[0], 0); q.scale.setScalar(Math.max(.02, size)); } };
    });

    // ---- wooden garden trolley, facing +z, deck top at .46 ----
    const cart = K.group(), wa = h_mat('wood', '#ecd6b2'), wb = h_mat('wood', '#d6bd96'), wx = h_mat('wood', '#cdb18a', true), wd = h_mat('wood', '#bda27c'), iron = '#4a443e';
    for (let i = 0; i < 5; i++) cart.add(K.box(.087, .03, .6, i % 2 ? wa : wb, { at: [-.18 + i * .09, .445, 0], r: .005 }));
    for (const s of [-1, 1]) {
      cart.add(K.box(.02, .062, .62, wd, { at: [s * .233, .471, 0], r: .005 }), K.box(.486, .062, .02, wx, { at: [0, .471, s * .301], r: .005 }), K.box(.035, .045, .56, wd, { at: [s * .165, .408, 0], r: .005 }), K.box(.36, .04, .03, wx, { at: [0, .408, s * .24], r: .005 }), K.box(.028, .035, .4, wd, { at: [s * .165, .2, 0], r: .005 }), K.cyl(.011, .011, .47, 'metal', { color: iron, at: [0, .105, s * .2], rot: [0, 0, P2], seg: 14 }));
      for (const z of [-.2, .2]) cart.add(K.box(.038, .33, .038, wd, { at: [s * .165, .25, z], r: .005 }), K.ball(.006, 'metal', { color: '#3a332c', at: [s * .186, .39, z] }));
      cart.add(h_bar(K, [s * .165, .41, -.27], [s * .165, .72, -.46], .014, wd));
      for (const z of [-.28, .28]) for (let i = 0; i < 5; i++) cart.add(K.ball(.0035, 'metal', { color: '#3a332c', at: [-.18 + i * .09, .4602, s * z] }));
    }
    cart.add(h_bar(K, [-.2, .72, -.46], [.2, .72, -.46], .015, wa));
    o.wheels = []; for (const s of [-1, 1]) for (const z of [-.2, .2]) { const q = K.group(K.cyl(.105, .105, .03, 'metal', { color: '#4c453e', rot: [0, 0, P2], seg: 48 }), K.cyl(.094, .094, .034, wa, { rot: [0, 0, P2], seg: 48 }), K.box(.04, .172, .03, wd, { r: .004 }), K.box(.038, .03, .172, wd, { r: .004 }), K.cyl(.02, .02, .046, 'metal', { color: iron, rot: [0, 0, P2], seg: 18 })); q.position.set(s * .222, .105, z); cart.add(q); o.wheels.push(q); }
    cart.rotation.order = 'YXZ'; o.cart = cart; w.put(cart);

    // ---- pot of soup: one red enamel, a wall with real thickness, soup touching it all round ----
    const pot = K.group(), lathe = (pts, m) => { const q = new THREE.Mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), 96), m); q.castShadow = q.receiveShadow = true; return q; };
    // weak mirror strength: seen from above, the wall must stay red and not pick up the pale horizon
    const enamel = new THREE.MeshPhysicalMaterial({ color: '#B8402F', roughness: .35, metalness: 0, specularIntensity: .12, side: THREE.DoubleSide });
    pot.add(lathe([[0, 0], [.145, 0], [.151, .003], [.153, .01], [.166, .176], [.1655, .181], [.158, .181], [.1575, .176], [.146, .012], [0, .012]], enamel));
    const rim = new THREE.Mesh(new THREE.TorusGeometry(.162, .0062, 14, 96), K.mat('ceramic', '#d9cdb4')); rim.rotation.x = P2; rim.position.y = .182; rim.castShadow = rim.receiveShadow = true; pot.add(rim);
    for (const s of [-1, 1]) pot.add(K.ring(.034, .009, 'ceramic', { color: '#5a2a20', at: [s * .182, .14, 0], rot: [P2, 0, 0] }));
    pot.add(h_bar(K, [.03, .12, .03], [.15, .33, .06], .0065, 'wood', { color: '#b49a78' }));
    const NR = 13, NS = 96, sp = [], sc = [], si = [], sR = j => .001 + (.1608 - .001) * j / (NR - 1), col = new THREE.Color();
    for (let j = 0; j < NR; j++) for (let i = 0; i < NS; i++) { const a = i / NS * k.TAU, r = sR(j), x = Math.cos(a) * r, z = Math.sin(a) * r, n = h_N(x * 45 + 32, z * 45 + 32, 64, 64, 5) * .6 + h_N(x * 120 + 32, z * 120 + 32, 64, 64, 8) * .4; sp.push(x, 0, z); col.set('#c8682f').multiplyScalar(.86 + .28 * n); sc.push(col.r, col.g, col.b); if (j < NR - 1) { const A = j * NS + i, B = j * NS + (i + 1) % NS; si.push(A, B, A + NS, B, B + NS, A + NS); } }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3)); sg.setIndex(si); sg.computeVertexNormals();
    const soupTop = new THREE.Mesh(sg, new THREE.MeshPhysicalMaterial({ color: '#ffffff', vertexColors: true, roughness: .42, metalness: 0, specularIntensity: .1 })); soupTop.receiveShadow = true; soupTop.frustumCulled = false;
    const spot = (i, n, s) => { const a = i * 2.39996 + s, r = .142 * Math.sqrt((i + .6) / n) * (.88 + .2 * k.rand(i + s * 9)); return [Math.cos(a) * r, Math.sin(a) * r]; };
    const soup = K.group(soupTop,
      K.many(13, K.cyl(.0145, .014, .007, 'ceramic', { color: '#d98536', seg: 24, mat: { rough: .55 } }), i => { const q = spot(i, 13, 1); return { at: [q[0], .0015, q[1]], rot: [(k.rand(i) - .5) * .3, i, (k.rand(i + 4) - .5) * .3], s: .8 + .4 * k.rand(i + 2) }; }),
      K.many(11, K.box(.019, .012, .017, 'matte', { color: '#e3bd78', r: .004 }), i => { const q = spot(i, 11, 2.6); return { at: [q[0], .001, q[1]], rot: [.15, i * 1.7, .1], s: .8 + .4 * k.rand(i + 6) }; }),
      K.many(46, K.ball(.006, 'matte', { color: '#566a30' }), i => { const q = spot(i, 46, 4.2); return { at: [q[0], .0025, q[1]], rot: [0, i * 1.3, 0], s: [1.2, .28, .5 + .3 * k.rand(i)] }; }));
    soup.position.y = .166; pot.add(soup); o.soup = soup;
    const base = new Float32Array(sp), pa = sg.attributes.position;
    o.ripple = (t, amp) => { for (let i = 0; i < pa.count; i++) { const x = base[i * 3], z = base[i * 3 + 2], r = Math.hypot(x, z); pa.setY(i, amp * (.6 * Math.sin(r * 95 - t * 13) + .5 * Math.sin(x * 46 + t * 9) + .4 * Math.sin(z * 58 - t * 11 + x * 20))); } pa.needsUpdate = true; sg.computeVertexNormals(); };
    // the pot stands straight on the slats, with a dark 2 cm contact shadow round its foot
    const contact = h_soft([[.18, 0], [.17, .4], [.158, .84], [.12, .84]], () => 1, '#140c07', 1); contact.position.y = .4608; contact.renderOrder = 1;
    pot.position.y = .46; cart.add(contact, pot);
    o.steam = K.puff({ from: [0, .67, 0], size: .13, n: 8, life: 1.5, rise: .24, opacity: .1, color: '#fff4e2' }); cart.add(o.steam);

    // ---- the way it rolls: through the gate, along the stones, towards the table ----
    const path = new THREE.CatmullRomCurve3([[1.56, -4.4], [1.56, -3.6], [1.47, -2.95], [.93, -2.05], [.62, -1.5]].map(([x, z]) => V(x, 0, z))), len = path.getLength(), key = [[3.05, 0], [3.3, .06], [4, .4], [4.7, .85], [5.5, 1.3], [7.4, 1.95], [9.4, 2.65], [10.6, 2.95]];
    const slope = i => i <= 0 || i >= key.length - 1 ? 0 : (key[i + 1][1] - key[i - 1][1]) / (key[i + 1][0] - key[i - 1][0]);
    o.run = t => { if (t <= key[0][0]) return 0; if (t >= key[key.length - 1][0]) return key[key.length - 1][1]; let i = 0; while (t >= key[i + 1][0]) i++; const h = key[i + 1][0] - key[i][0], u = (t - key[i][0]) / h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * key[i][1] + (u3 - 2 * u2 + u) * h * slope(i) + (3 * u2 - 2 * u3) * key[i + 1][1] + (u3 - u2) * h * slope(i + 1); };
    o.where = s => { const u = k.clamp(s / len), p = path.getPointAt(u), f = path.getTangentAt(u); return [p.x, p.z, f.x, f.z]; };
    o.ground = (x, z) => { let h = .008 + .036 * h_st(Math.hypot(x, z), 1.7, 1.61); for (let i = 0; i < 9; i++) h = Math.max(h, .008 + .022 * h_st(Math.hypot(x - 1.5 - Math.sin(i * 2) * .06, z + 1.95 + i * .5), .225, .185)); return h; };

    // ---- lemon with its long axis across the slope, so that it can roll ----
    const skin = K.ball(.034, 'plastic', { color: '#d9b32c' }); skin.scale.set(.95, .95, 1.2);
    o.lemon = K.group(skin, ...[-1, 1].map(s => { const q = K.ball(.009, 'plastic', { color: '#cda62a', at: [0, 0, s * .0395] }); q.scale.set(1, 1, .9); return q; }), ...[[.4, .008], [2.6, -.012]].map(([a, z]) => { const q = K.ball(.006, 'matte', { color: '#94762a', at: [Math.cos(a) * .0305, Math.sin(a) * .0305, z] }); q.scale.set(.5, .5, 1.2); return q; }));
    w.put(o.lemon);

    // ---- shade of a tree outside the picture, warmth from the wall, light thrown up by the paving ----
    const gh = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); o.shadeM = K.many(20, K.ball(.3, gh), () => ({ s: 0 })); o.shadeM.receiveShadow = false;
    o.heat = K.lamp('#ff9a55', 0, [-1.08, .6, .36], 2.4); o.bounce = K.lamp('#ffd9a0', 0, [.64, .58, .4], 1.8); w.put(o.shadeM, o.heat, o.bounce);
    return o;
  },
  draw(o, t, d, k, K) {
    // ice melts evenly at first, then faster on the side of the hot wall
    const lean = k.prog(t, 11.3, 15.3), L = t < 5 ? k.lerp(3.9, 3, k.prog(t, .1, 2.3, k.linear)) : k.lerp(3, 1.5, lean), R = t < 5 ? L : k.lerp(3, 2.95, lean), p = o.rest(L, R);
    o.melt(L, R); [0, 2].forEach(i => { const s = o.ice[i].scale; s.x = s.z = s.x * (1 - .3 * lean); });
    o.set(p, { rope: 'none' }); o.life(t); o.land(-1); o.tub(1, t); o.wet(.7 + .015 * t);

    // water: the first streak grows down the dry stone, the others are already wet
    o.streaks.forEach((q, i) => {
      const cyc = (c, b) => q.put(b, q.tot * (.25 * c + .75 * c * c), k.prog(c, 0, .1) * (1 - k.prog(c, .95, 1)));
      if (i === 0 && t < 5) {
        const s = h_key(t, [[.15, 0], [.8, .045], [1.15, .062], [1.9, .125], [2.3, .14], [3.1, .23], [5, q.tot]])[0], s2 = h_key(t, [[1.5, 0], [2.2, .055], [2.6, .07], [3.1, .15], [5, q.tot * .8]])[0];
        q.wet(s); q.put(q.beads[0], s, k.prog(t, .05, .4) * (1 - k.prog(t, 4.8, 5)) * 1.15); q.put(q.beads[1], s2, k.prog(t, 1.4, 1.8) * (1 - k.prog(t, 4.8, 5)));
      } else { const f = i === 0 ? .4 : q.rate, u = i === 0 ? t - 5 : t; q.wet(9); q.beads.forEach((b, j) => cyc((u * f + q.ph + j * .47) % 1, b)); }
    });

    // trolley: position on its path, every wheel following the ground
    const s = o.run(t), [px, pz, fx0, fz0] = o.where(s), fl = Math.hypot(fx0, fz0) || 1, F = [fx0 / fl, fz0 / fl], X = [F[1], -F[0]], h = (a, b) => o.ground(px + X[0] * a + F[0] * b, pz + X[1] * a + F[1] * b);
    const g = [h(-.222, -.2), h(-.222, .2), h(.222, -.2), h(.222, .2)], moving = t > 3.05 && t < 10.6 ? 1 : 0;
    o.cart.position.set(px, (g[0] + g[1] + g[2] + g[3]) / 4 + .0012 * k.noise(s * 38, 4) * moving, pz);
    o.cart.rotation.set(-(g[1] + g[3] - g[0] - g[2]) / 2 / .4, Math.atan2(F[0], F[1]), (g[2] + g[3] - g[0] - g[1]) / 2 / .444);
    o.wheels.forEach(q => { q.rotation.x = s / .105; });
    // the soup rocks with every bump but stays inside the rim
    const jolt = [4.1, 7.1, 8.1].reduce((a, b) => a + (t > b ? Math.exp(-(t - b) * 1.5) * Math.min(1, (t - b) * 8) : 0), 0), J = Math.min(1, jolt), stir = moving * .009 + .02 * J;
    o.soup.rotation.set(stir * Math.sin(t * 7.4), 0, stir * Math.cos(t * 6.6)); o.ripple(t, .0007 * moving + .0016 * J); o.steam.tick(t);

    // the nose of the trolley pushes the gate, then it swings on and rocks
    const nose = pz + F[1] * .311 + 4.0125, push = Math.min(1.4, Math.atan(Math.max(0, nose) / .28)), swing = 1.5 * k.prog(t, 3.3, 4.5) + (t > 4.5 ? .05 * Math.sin((t - 4.5) * 5) * Math.exp(-(t - 4.5) * 2) : 0);
    o.gate.rotation.y = -Math.max(push, swing);

    // the edge of the shade leaves the table
    const D = o.world.userData.dir, sl = .95 + 2.45 * k.prog(t, 9.4, 11.3);
    o.shadeM.refresh(i => ({ at: [D.x * 6 + (i % 5 - 2) * .42 - sl, .8 + D.y * 6 + (k.rand(i) - .5) * .3, D.z * 6 + ((i / 5 | 0) - 1.5) * .45 - sl * .3], rot: [0, i, 0], s: .8 + k.rand(i + 4) * .5 }));
    o.heat.intensity = 1.3 * k.prog(t, 10.8, 12.2); o.bounce.intensity = t < 3.1 ? .32 : 0;

    // lemon: rolls down the slope, drops off the rim, lands on the paving
    const t0 = 13.4, te = t0 + Math.sqrt(.672 / .105), rx = .16 - .105 * Math.pow(k.clamp(t, t0, te) - t0, 2), c = h_sp(p, rx, .0923, .2), fall = Math.max(0, t - te), land = Math.sqrt(Math.max(.01, c[1] - .078) / 4.9), q = Math.min(1, fall / land);
    o.lemon.position.set(fall > 0 ? k.lerp(c[0], -.72, q) : c[0], fall > 0 ? Math.max(.078, c[1] - 4.9 * fall * fall) : c[1], .2);
    o.lemon.rotation.set(0, 0, (.16 - rx) / .0323 + 14 * Math.min(fall, land));

    // camera riding with the trolley, behind and above the pot; the foot of the pot stays above the caption
    const r = k.prog(t, 7.4, 9.4, k.linear), back = k.lerp(-.545, -.515, r), up = k.lerp(1.18, 1.15, r), ride = [px + F[0] * back, up, pz + F[1] * back], see = [px + F[0] * .2, .35, pz + F[1] * .2];
    h_cam(K, t, d, [
      [0, [.535, .768, .575], [.49, .758, .515], [.225, .72, .14], null, 48],
      [3.1, [.85, 1.0, -1.7], [1.03, .92, -1.92], [1.5, .82, -4], [1.5, .68, -3.4]],
      [5.5, [-.15, 1.1, .2], [-.02, 1.06, -.08], [.98, .52, -2.1], [.98, .5, -2.1], 42],
      [7.4, ride, ride, see, null, 66],
      [9.4, [1.55, 1.75, 1.55], [1.36, 1.64, 1.38], [-.16, .78, -.08]],
      [11.6, [.3, .767, .86], [.17, .758, .74], [-.23, .752, .11], null, 42],
      [13.3, [-.34, .9, 2.38], [-.28, .84, 2.26], [-.08, .7, 0]]]);
  }
};
window.SCENES[7] = {
  build(K, k) {
    const o = h_site(K, k, { tripod: false, ice: true }), w = o.world, D = w.userData.dir, TAU = Math.PI * 2;
    w.userData.sun.shadow.radius = 1.6;
    o.drops.visible = false;
    o.sky = (w.clouds || []).map(q => [q, q.position.x]);

    // ---------- trees and hedges: small curved leaves over a rough dark heart ----------
    const leaves = (() => {
      const P = [], N = [], I = [], R = (i, s) => h_H(i, s, 177) * 2 - 1;
      for (let i = 0; i < 64; i++) {
        const c = [R(i, 1) * .48, R(i, 2) * .48, R(i, 3) * .26], d = new THREE.Vector3(R(i, 4), R(i, 5) - .25, R(i, 6) * .7).normalize();
        const s = new THREE.Vector3(R(i, 7), R(i, 8), R(i, 9)).cross(d).normalize(), u = new THREE.Vector3().crossVectors(d, s).normalize(); if (u.z < 0) u.negate();
        const L = .09 * (.7 + .6 * h_H(i, 12, 177)), W = L * .29, b = P.length / 3;
        // along, across, bend: folded along the middle, drooping at the tip
        [[.42, 0, -.05], [0, 0, 0], [.27, 1, .06], [.66, .74, .02], [1, 0, -.2], [.66, -.74, .02], [.27, -1, .06]].forEach(([a, e, h]) => {
          P.push(c[0] + d.x * a * L + s.x * e * W + u.x * h * L, c[1] + d.y * a * L + s.y * e * W + u.y * h * L, c[2] + d.z * a * L + s.z * e * W + u.z * h * L);
          const n = new THREE.Vector3(u.x * .7 - s.x * e * .4, u.y * .7 - s.y * e * .4 + .2, u.z * .7 - s.z * e * .4 + .5).normalize(); N.push(n.x, n.y, n.z);
        });
        for (let j = 1; j < 7; j++) I.push(b, b + j, b + (j === 6 ? 1 : j + 1));
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(P.length / 3 * 2).fill(0), 2)); g.setIndex(I); return g;
    })();
    const leafM = new THREE.MeshStandardMaterial({ color: '#ece4c8', roughness: .9, side: THREE.DoubleSide, emissive: '#3c4414', emissiveIntensity: .3 });
    const coreM = new THREE.MeshStandardMaterial({ color: '#1a2411', roughness: 1 }), oldCore = K.mat('matte', '#2a3620');
    const rough = (q, s) => {
      const p = q.geometry.attributes.position, R = q.geometry.parameters.radius;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i) / R, y = p.getY(i) / R, z = p.getZ(i) / R;
        const n = 1 + .15 * (1.3 * h_N(x * 2.6 + z * 1.1 + 20, y * 2.6 - z * 1.9 + 20, 64, 64, s) + .7 * h_N(x * 6 - y * 2 + 30, z * 6 + y * 3 + 30, 64, 64, s + 3) - 1);
        p.setXYZ(i, x * R * n, y * R * n, z * R * n);
      }
      p.needsUpdate = true; q.geometry.computeVertexNormals(); q.material = coreM; q.castShadow = false; return q;
    };
    let nc = 0;
    w.children.forEach(q => {
      if (q.isInstancedMesh && q.count > 5000 && q.geometry.attributes.position.count === 240) { q.geometry = leaves; q.material = leafM; }
      else if (q.isMesh && !q.isInstancedMesh && q.material === oldCore) rough(q, 300 + nc++);
    });
    // planting on the side that is only seen from behind the table
    const bs = [], olive = ['#66753a', '#7a8745', '#556631'];
    for (let i = 0; i < 9; i++) { const x = 1.2 + i * .9, z = 9.2 - i * .5, h = .75 + .25 * k.rand(i + 70); bs.push({ at: [x, h, z], r: [.85, .95, .7], n: 100, s: .55, cols: olive }); w.put(rough(K.ball(.76, 'matte', { at: [x, h - .05, z], cast: false }), 500 + i)); }
    [[2.6, 12.5, 1.1], [6.8, 11.5, 1.25], [10.8, 8, 1.15]].forEach(([x, z, s], i) => {
      const bar = h_bar(K, [x, 0, z], [x + .1, 3 * s, z], .18 * s, h_mat('wood', '#8d8172'), { r1: .1 * s }); bar.castShadow = false; w.put(bar);
      for (let j = 0; j < 4; j++) { const a = j * 2.1 + i, r = j ? .8 * s : 0, at = [x + Math.cos(a) * r, (3 + .5 * j) * s, z + Math.sin(a) * r], R = (1 + .3 * k.rand(i * 5 + j)) * s; bs.push({ at, r: [R, R * .8, R], n: 110, s: .8, cols: olive }); const c = rough(K.ball(R * .82, 'matte', { at, cast: false }), 540 + i * 4 + j); c.scale.y = .8; w.put(c); }
    });
    const far = h_plant(K, k, leaves, bs, false); far.material = leafM; w.put(far);

    // ---------- umbrella canopy: eight sewn canvas panels that sag between the ribs ----------
    if (!h_SURF.canvas) h_SURF.canvas = [.5, .0012, .95, (u, v) => {
      const n = 96, x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y), a = Math.abs(Math.sin(Math.PI * x)), b = Math.abs(Math.sin(Math.PI * y)), over = (i + j) % 2;
      const h = over ? .3 + .7 * a * (.6 + .4 * b) : .3 + .7 * b * (.6 + .4 * a), warp = h_N(i + .5, v * 6, 96, 6, 301), weft = h_N(u * 6, j + .5, 6, 96, 307), s = h_F(u, v, 3, 3, 3, 311);
      const m = .76 + .17 * (over ? warp : weft) + .1 * h + .1 * (s - .5) - .1 * h_st(over ? warp : weft, .3, .1);
      return [240 * m, 229 * m, 205 * m, h];
    }];
    const um = o.um, A = TAU / 8, tile = .5; um.children[4].visible = um.children[5].visible = false;
    const top = (i, f, v, lift = 0) => {
      const th = (i + f) * A, b = 4 * f * (1 - f), c = Math.cos(A / 2) / Math.cos((f - .5) * A), r = .86 * v * c * (1 - .035 * b * v * v);
      return [Math.sin(th) * r, 2.4 - .34 * v - .046 * b * v * (.45 + .55 * Math.sin(Math.PI * v)) + lift, Math.cos(th) * r];
    };
    const flap = (i, f, q) => { const p = top(i, f, 1), e = 1 + .014 * q; return [p[0] * e, p[1] - q * (.068 + .03 * Math.sin(Math.PI * f)), p[2] * e]; };
    const COL = 14, sewn = (vs, at, along, hem) => {
      const P = [], U = [], C = [], T = [], I = [];
      for (let i = 0; i < 8; i++) vs.forEach((v, j) => {
        for (let c = 0; c <= COL; c++) {
          const f = .5 - .5 * Math.cos(Math.PI * c / COL), p = at(i, f, v), b = P.length / 3, r = Math.hypot(p[0], p[2]);
          const seam = h_st(Math.min(f, 1 - f) * A * r, .035, .008), m = (1 - .14 * seam) * (hem && v > .8 ? .84 : 1) * (.95 + .05 * k.rand(i + 5));
          P.push(...p); U.push((f - .5) * r * .78 / tile + k.rand(i) * 3, along * v / tile + k.rand(i + 9)); C.push(m, m, m); T.push(seam);
          if (j && c < COL) { const a = b - COL - 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
        }
      });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
      // the inside: sunlight that has come through the cloth, darker where it is sewn double
      const inn = g.clone(), N = g.attributes.normal, S = [];
      for (let i = 0; i < N.count; i++) { const l = Math.max(0, N.getX(i) * D.x + N.getY(i) * D.y + N.getZ(i) * D.z) * (1 - .5 * T[i]) * (hem && C[i * 3] < .85 ? .7 : 1); S.push(.26 + 1.45 * l, .235 + 1.06 * l, .195 + .62 * l); }
      inn.setAttribute('color', new THREE.Float32BufferAttribute(S, 3)); return [g, inn];
    };
    const outM = h_mat('canvas', '#dcc8a0', false, true).clone(); outM.side = THREE.FrontSide; outM.shadowSide = THREE.DoubleSide;
    const inM = new THREE.MeshBasicMaterial({ map: h_tex('canvas').map, vertexColors: true, side: THREE.BackSide });
    [sewn([.02, .1, .2, .3, .4, .5, .6, .7, .8, .9, .96, 1], top, .92, false), sewn([0, .25, .5, .78, .82, 1], flap, .1, true)].forEach(([a, b]) => {
      const x = new THREE.Mesh(a, outM), y = new THREE.Mesh(b, inM); x.castShadow = x.receiveShadow = true; um.add(x, y);
    });
    // a tape over every seam, held by two rows of stitches
    const near = (i, d, v, lift) => { const f = Math.min(.5, Math.abs(d) / (.86 * v * A)); return d < 0 ? top(i + 7, 1 - f, v, lift) : top(i, f, v, lift); };
    const tp = [], tu = [], ti = [];
    for (let i = 0; i < 8; i++) for (let j = 0; j <= 20; j++) { const v = .1 + .9 * j / 20; [-.017, 0, .017].forEach((d, c) => { tp.push(...near(i, d, v, .0025)); tu.push(d / tile + i * .13, v * .92 / tile); if (j && c < 2) { const b = tp.length / 3 - 1, a = b - 3; ti.push(a, b, a + 1, a + 1, b, b + 1); } }); }
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3)); tg.setAttribute('uv', new THREE.Float32BufferAttribute(tu, 2)); tg.setIndex(ti); tg.computeVertexNormals();
    const tape = new THREE.Mesh(tg, h_mat('canvas', '#c0a678')); tape.receiveShadow = true;
    const stitch = K.many(640, K.box(.0024, .0014, .012, 'matte', { color: '#7d6643', r: 0 }), n => {
      const i = n % 8, s = (n >> 3) % 2 ? 1 : -1, v = .13 + .85 * (n >> 4) / 39, e = new THREE.Euler(.376, i * A, 0, 'YXZ'); e.reorder('XYZ');
      return { at: near(i, s * .011, v, .0038), rot: [e.x, e.y, e.z] };
    }); stitch.castShadow = false;
    um.add(tape, stitch, K.cyl(.022, .1, .042, h_mat('canvas', '#cbb384'), { seg: 8, at: [0, 2.389, 0] }), K.cyl(.036, .036, .05, h_mat('wood', '#c9ad84'), { at: [0, 1.85, 0] }), K.cyl(.034, .034, .04, h_mat('wood', '#c9ad84'), { at: [0, 2.345, 0] }));

    // ---------- ice: pale blue with frosted edges ----------
    const im = o.ice[0].children[0].material.clone(); im.color.set('#a9dcf2'); im.opacity = .8; im.roughness = .12; im.emissive.set('#2f7596'); im.emissiveIntensity = .2;
    const frost = K.mat('matte', '#f2fbff', { opacity: .55 }), bar = K.cyl(.0016, .0016, 1, frost, { seg: 6 }), P2 = Math.PI / 2;
    o.ice.forEach(q => {
      q.children[0].material = im; q.children[1].visible = q.children[2].visible = false;
      const ed = K.many(12, bar, i => { const a = i & 1 ? 1 : -1, b = i & 2 ? 1 : -1, ax = i >> 2; return ax === 0 ? { at: [0, .038 + a * .0342, b * .0487], rot: [0, 0, P2], s: [1, .079, 1] } : ax === 1 ? { at: [a * .0487, .038, b * .0487], s: [1, .05, 1] } : { at: [a * .0487, .038 + b * .0342, 0], rot: [P2, 0, 0], s: [1, .079, 1] }; });
      ed.castShadow = false; ed.renderOrder = 2; q.add(ed);
    });

    // ---------- soup pot: red enamel, soup that meets the wall of the pot ----------
    const pot = o.pot = h_pot(K), enamel = new THREE.MeshStandardMaterial({ color: '#b8402f', roughness: .35, metalness: 0, side: THREE.DoubleSide });
    pot.children[0].geometry = new THREE.CylinderGeometry(.166, .152, .18, 96, 1, true);
    pot.children[0].material = pot.children[1].material = enamel;
    pot.children[2].geometry = new THREE.TorusGeometry(.166, .007, 16, 96);
    const broth = pot.soup.children[0];
    broth.geometry = new THREE.CylinderGeometry(.1652, .1652, .008, 96);
    broth.material = new THREE.MeshLambertMaterial({ color: '#c8682f' });
    pot.soup.children[2].material = new THREE.MeshLambertMaterial({ color: '#d98a3a' });
    o.contact = h_soft([[.176, 0], [.166, .4], [.152, .8], [.05, .8]], () => 1, '#1c130c', 1); o.contact.renderOrder = 1;
    o.sp = [-1.75, 1.36, -.5];
    o.steam = K.puff({ from: o.sp, size: .15, n: 8, life: 1.6, rise: .34, opacity: .13, color: '#fff4e4' });

    o.lemon = K.ball(.034, 'plastic', { color: '#d9b32c', at: [-.72, .078, .2] });
    o.uf = [0, .07, 0];
    o.scr = K.puff({ from: o.uf, size: .4, n: 14, life: .9, rise: .1, opacity: .4, color: '#d9c8a4' });
    // warm light on the ice of the high side
    o.glow = K.lamp('#ffb468', 0, [.6, .745, .36], 1.0);

    // ---------- wet streaks running down the drum from the foot of each ice block ----------
    const wetM = new THREE.MeshStandardMaterial({ color: '#453d2e', roughness: .12, metalness: 0, vertexColors: true, transparent: true, depthWrite: false });
    const streak = (a, len, wd, j) => {
      const P = [], N = [], C = [], I = [], rows = 18, cols = 4, R = .3508;
      for (let r = 0; r <= rows; r++) {
        const v = r / rows, end = Math.sqrt(Math.max(0, 1 - Math.pow(v, 8)));
        const half = wd / 2 / R * (.85 + .3 * k.noise(v * 6, j)) * (.25 + .75 * end), mid = a + .012 * k.noise(v * 4, j + 20);
        for (let c = 0; c <= cols; c++) {
          const q = mid + (c / cols * 2 - 1) * half, x = Math.cos(q), z = Math.sin(q);
          P.push(x * R, -v * len, z * R); N.push(x, 0, z);
          C.push(1, 1, 1, c === 0 || c === cols ? 0 : .5 * (r === rows ? 0 : 1));
          if (r < rows && c < cols) { const e = r * (cols + 1) + c, B = e + 1, F = e + cols + 1, E = F + 1; I.push(e, B, F, B, E, F); }
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4));
      g.setIndex(I);
      const m = new THREE.Mesh(g, wetM); m.position.y = .737; m.receiveShadow = true; m.renderOrder = 1; return m;
    };
    // [angle, length, width, on the sunny side]
    o.sk = [[.4, .62, .018, 1], [.57, .68, .02, 1], [.8, .5, .014, 1], [1.12, .66, .016, 1], [2.36, .52, .014, 0], [2.58, .67, .019, 0], [2.8, .44, .013, 0], [-.5, .6, .017, 1], [3.68, .6, .017, 0]];
    o.streaks = o.sk.map(([a, l, wd], i) => streak(a, l, wd, i + 1));
    const bead = new THREE.MeshPhysicalMaterial({ color: '#dfe6e2', roughness: .03, metalness: 0, ior: 1.33, transparent: true, opacity: .4, depthWrite: false });
    o.beads = K.many(27, K.ball(.0034, bead), () => ({ s: 0 }));
    o.beads.castShadow = false; o.beads.renderOrder = 2;

    w.put(pot, o.contact, o.steam, o.scr, o.lemon, o.glow, o.streaks, o.beads);
    return o;
  },

  draw(o, t, d, k, K) {
    const soft = (a, b) => { const x = k.clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); };

    // the wall side melts on until the shade arrives (4 degrees of lean), then it holds while the sunny side melts down to it
    const c = soft(6.3, 8.25), e = k.prog(t, 11.0, 13.4, k.linear), low = k.lerp(1.5, 1.33, soft(0, 4.6));
    const L = low - .08 * e, R = k.lerp(2.95, 1.33, c) - .08 * e;
    o.melt(L, R);
    o.ice.forEach((q, i) => { const f = t < 9.5 ? (i % 2 ? k.lerp(1, .85, c) : .7) : (i % 2 ? 1 : .8); q.scale.x *= f; q.scale.z *= f; });
    o.set(o.rest(L, R), { rope: 'none' });
    o.life(t); o.land(-1); o.tub(1, t); o.wet(.92 + .01 * t);
    o.gate.rotation.y = -1.47 + .02 * Math.sin(t * 1.4);
    o.glow.intensity = .42 * soft(4.7, 5.6) * (1 - soft(8.6, 9.4));
    // clouds hurry past while the ice melts: time is running
    o.sky.forEach(([q, x]) => { q.position.x = x + t * 2 + 110 * soft(6.2, 8.4); });

    // melt water
    o.streaks.forEach((q, i) => { q.scale.y = o.sk[i][3] ? .45 + .3 * soft(0, 5.6) + .25 * soft(6.2, 8.3) : .5 + .2 * soft(0, d); });
    o.beads.refresh(i => {
      const j = i % o.sk.length, [a, len, , hot] = o.sk[j];
      const ph = k.rand(i + 13) + t * (.2 + .1 * k.rand(i + 31)) + (hot ? .3 * Math.max(0, t - 5.6) : 0), q = ph - Math.floor(ph);
      const grow = Math.min(1, q * 8) * Math.min(1, (1 - q) * 8);
      if (q < .2) { const r = k.lerp(.27, .3512, q / .2); return { at: [Math.cos(a) * r, .7425, Math.sin(a) * r], rot: [0, -a, 0], s: [grow, .5 * grow, grow] }; }
      const v = Math.pow((q - .2) / .8, 1.5), y = .737 - v * len * o.streaks[j].scale.y * .97;
      return { at: [Math.cos(a) * .3513, y, Math.sin(a) * .3513], rot: [0, -a, 0], s: [.55 * grow, 1.5 * grow, grow] };
    });

    // the pot is put down on the wall and slides the last few centimetres
    const drop = k.prog(t, -.25, .32, k.in), slide = k.prog(t, -.2, 1.0, k.out), calm = Math.exp(-Math.max(0, t - .3) * 1.1);
    o.pot.position.set(-1.75, 1.061 + .07 * (1 - drop), k.lerp(-.12, -.5, slide));
    o.pot.rotation.set(0, .5, 0);
    o.pot.soup.rotation.set(.02 * Math.sin(t * 7.5) * calm, 0, .016 * Math.cos(t * 6.3) * calm);
    o.contact.position.set(-1.75, 1.0612, o.pot.position.z); o.contact.material.opacity = .85 * drop;
    o.sp[2] = o.pot.position.z; o.steam.tick(t + 2);

    // the umbrella is dragged by its heavy foot from the tub to the table, and later back again
    const h = o.umHome, S = o.umAt(-.9, 0, .76), back = t >= 7.5;
    const go = back ? 1 - soft(9.7, 12.4) : soft(1.95, 4.65);
    const a = [k.lerp(h[0], S[0], go), k.lerp(h[1], S[1], go)];
    const mv = back ? soft(9.7, 10.0) * (1 - soft(12.1, 12.4)) : soft(1.95, 2.25) * (1 - soft(4.35, 4.65));
    const stop = t > 4.6 && !back ? Math.sin((t - 4.6) * 9) * Math.exp(-(t - 4.6) * 2.6) : 0;
    o.um.position.set(a[0], o.umY(...a) + .003 * Math.abs(Math.sin(t * 13)) * mv, a[1]);
    o.um.rotation.set(.007 * Math.sin(t * 8) * mv, .1 * (a[0] - h[0]), (back ? 1 : -1) * .018 * mv + .006 * Math.sin(t * 6.5) * mv + .014 * stop);
    o.uf[0] = a[0]; o.uf[2] = a[1];
    o.scr.tick(back ? t - 9.75 : t - 2.0, back ? 2.6 : 2.6);

    // the rope that pulls it: tight while it moves, slack on the ground afterwards
    const rope = o.ropes[0], ul = Math.hypot(S[0] - h[0], S[1] - h[1]), sg = back ? -1 : 1;
    const u = [(S[0] - h[0]) / ul * sg, (S[1] - h[1]) / ul * sg];
    rope.visible = (t >= 1.9 && t < 5.6) || (t >= 9.5 && t < 11.0);
    if (rope.visible) {
      const ten = back ? soft(9.3, 9.7) : 1 - soft(4.6, 5.0);
      rope.lay([[.03, .2, .2], [.27, .165, .165], [.6, .265, .071], [1.2, .45, .071], [2.0, .7, .071], [3.0, 1.0, .071]].map(([s, hi, lo], i) => {
        const q = i > 1 ? (1 - ten) * .07 * Math.sin(s * 5) : 0;
        return [a[0] + u[0] * s - u[1] * q, k.lerp(lo, hi, ten) + (i > 1 && i < 5 ? .004 * ten * mv * Math.sin(t * 37 + s) : 0), a[1] + u[1] * s + u[0] * q];
      }));
    }

    h_cam(K, t, d, [
      // the pot lands on the garden wall
      [0, [-.8, 1.46, .6], [-.94, 1.39, .4], [-1.75, 1.13, -.44], [-1.75, 1.14, -.48], 52],
      // the whole umbrella leaves the lemonade and crosses to the table
      [1.9, [4.62, 2.15, 5.13], [4.5, 2.1, 4.95], [2.85, 1.2, .24], [1.44, 1.2, .75]],
      // from the low side: shade slides over the near edge, the sun glows through the canvas
      [4.0, [-1.42, 1.12, -1.34], [-1.36, 1.08, -1.27], [.3, 1.12, .4], [.3, 1.1, .4]],
      // square side view at slab height: leaning, the sunny ice shrinks, level
      [5.6, [0, .778, 2.28], [0, .775, 2.08], [0, .52, 0], [0, .53, 0]],
      // the umbrella goes back, whole, seen from above on the sunny side
      [9.5, [4.98, 2.6, 3.4], [4.9, 2.68, 3.5], [.8, 1.1, .6], [1.28, 1.1, .03]],
      // the whole rim from above: the last shade slips off, sunlit and level
      [11.0, [1.52, 2.2, 1.8], [1.38, 2.02, 1.64], [-.03, .76, 0], [-.03, .75, 0]]
    ]);
  }
};
window.SCENES[8] = {
  build(K, k) {
    const o = h_site(K, k, { tripod: false, ice: true }), w = o.world;

    // ---------- foliage: small curved leaves instead of big diamonds, rough dark cores ----------
    const leafGeo = (() => {
      const P = [], N = [], I = [], R = (i, s) => h_H(i, s, 91) * 2 - 1;
      for (let i = 0; i < 120; i++) {
        const c = K.V(R(i, 1) * .46, R(i, 2) * .46, R(i, 3) * .24), d = K.V(R(i, 4), R(i, 5) - .3, R(i, 6) * .6).normalize(), nn = K.V(R(i, 10) * .6, R(i, 11) * .6 + .25, 1).normalize();
        const s = K.V(R(i, 7), R(i, 8), R(i, 9)).cross(d).normalize(); if (s.clone().cross(d).dot(nn) < 0) s.negate();
        const L = .068 * (.7 + .6 * h_H(i, 12, 91)), W = L * .56, b = i * 6;
        [[0, 0], [.3, .5], [.3, -.5], [.72, .34], [.72, -.34], [1, 0]].forEach(([a, e]) => {
          const q = c.clone().addScaledVector(d, a * L).addScaledVector(s, e * W).addScaledVector(nn, -.24 * L * a * a), m = nn.clone().addScaledVector(s, e).addScaledVector(d, .5 * a).normalize();
          P.push(q.x, q.y, q.z); N.push(m.x, m.y, m.z);
        });
        I.push(b, b + 1, b + 2, b + 1, b + 3, b + 4, b + 1, b + 4, b + 2, b + 3, b + 5, b + 4);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
    })();
    const leafM = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .85, side: THREE.DoubleSide, emissive: '#6b7626', emissiveIntensity: .1 }), deep = new THREE.MeshStandardMaterial({ color: '#1c2814', roughness: 1 });
    const seen = (x, z) => x < -3 || z > 3, olive = ['#7a8442', '#69753b', '#5b6735'];
    const refine = src => {
      const M = new THREE.Matrix4(), c = new THREE.Color(), keep = [];
      for (let i = 0; i < src.count; i++) { src.getMatrixAt(i, M); if (!seen(M.elements[12], M.elements[14])) continue; src.getColorAt(i, c); keep.push([M.clone(), new THREE.Color(olive[i % 3]).multiplyScalar(k.clamp(c.g / .2, .45, 1.35))]); }
      const q = new THREE.InstancedMesh(leafGeo, leafM, keep.length); keep.forEach(([m, col], i) => { q.setMatrixAt(i, m); q.setColorAt(i, col); });
      q.frustumCulled = false; q.castShadow = false; q.receiveShadow = true; return q;
    };
    const lump = (ball, sd) => {
      const p = ball.geometry.attributes.position, v = K.V();
      for (let i = 0; i < p.count; i++) { v.set(p.getX(i), p.getY(i), p.getZ(i)); const r = v.length() || 1, x = v.x / r, y = v.y / r, z = v.z / r, n = .65 * h_N(x * 3.1 + y * 2.3 + 20, z * 3.1 - y * 1.7 + 20, 64, 64, sd) + .35 * h_N(x * 8 - y * 6 + 30, z * 8 + y * 7 + 30, 64, 64, sd + 5); v.multiplyScalar(1 + .3 * (n - .5)); p.setXYZ(i, v.x, v.y, v.z); }
      p.needsUpdate = true; ball.geometry.computeVertexNormals(); ball.material = deep; return ball;
    };
    const oldCore = K.mat('matte', '#2a3620'), kids = w.children.slice();
    kids.filter(c => c.isInstancedMesh && c.geometry.attributes.position.count === 240).forEach(c => { w.remove(c); w.put(refine(c)); });
    kids.filter(c => c.isMesh && c.material === oldCore).forEach((c, i) => { if (seen(c.position.x, c.position.z)) lump(c, i + 1); else c.visible = false; });
    // the far end of the garden, seen from the gate: a hedge and three trees
    const bs = [], cols = ['#66753a', '#7a8745', '#556631'];
    for (let i = 0; i < 12; i++) { const x = -10.6 + i * 1.15, z = 7.6 + .3 * k.rand(i + 4); bs.push({ at: [x, .75, z], r: [.95, .9 + .25 * k.rand(i), .65], n: 110, s: .55, cols }); w.put(lump(K.ball(.76, deep, { at: [x, .7, z + .05], cast: false }), i + 70)); }
    [[-10.5, 12, 1.1], [-5.4, 13.5, .95], [-1.3, 12, .9]].forEach(([x, z, q], i) => {
      w.put(h_bar(K, [x, 0, z], [x + .1, 3 * q, z], .2 * q, h_mat('wood', '#8d8172'), { r1: .1 * q }));
      for (let j = 0; j < 7; j++) { const a = k.rand(i * 9 + j + 200) * k.TAU, r = j ? (.7 + .75 * k.rand(i + j * 3 + 200)) * q : 0, R = (.9 + .5 * k.rand(i * 5 + j + 200)) * q, at = [x + Math.cos(a) * r, (3 + 1.7 * k.rand(i + j * 5 + 200)) * q, z + Math.sin(a) * r], c = lump(K.ball(R * .82, deep, { at, cast: false }), i * 7 + j + 90); c.scale.y = .8; w.put(c); bs.push({ at, r: [R, R * .8, R], n: 130, s: .75, cols }); }
    });
    w.put(refine(h_plant(K, k, leafGeo, bs, false)));

    // ---------- the family's stools in an arc just inside the gate, all turned to the table ----------
    const G = K.group();
    // two stand squarely on stepping stones, the others on the lawn
    [[1.555, .0295, -2.45, '#e2ccaa', '#e0c998', '#3f5560', .75], [.957, .006, -2.633, '#f0dcc0', '#d8bf88', '#7a3a2c', .75], [1.5, .0295, -1.95, '#cbb99c', '#c9ae78', '#6d7040', .75], [.484, .006, -2.303, '#d5c2a4', '#d2b880', '#7a4a58', .6], [2.2, .006, -2.75, '#f0dcc0', '#dcc490', '#4a4038', .75]].forEach(([x, y, z, wd, st, bd, s]) => {
      const q = h_stool(K, wd), h = h_hat(K, st, bd);
      // the ribbon is tied at the back, so the hat plainly looks at the table
      h.add(K.ball(.012, 'cloth', { color: bd, at: [0, .028, .121] }), ...[-1, 1].map(e => K.box(.017, .003, .058, 'cloth', { color: bd, at: [e * .015, .0175, .147], rot: [.05, e * .32, 0], r: .001 })));
      h.position.set(0, .4685, 0); h.scale.setScalar(s); q.add(h); q.position.set(x, y, z); q.rotation.y = Math.atan2(x, z); G.add(q);
    });

    // ---------- the child's ball: rolls over the paving and comes to rest ----------
    o.roll = K.group(K.ball(.1, 'plastic', { color: '#b03c2a' }), K.ring(.0925, .0088, 'plastic', { color: '#e2d3ae' }), K.ring(.0925, .0088, 'plastic', { color: '#e2d3ae', rot: [0, Math.PI / 2, 0] }));
    o.ball = K.group(o.roll);
    o.b0 = [.834, -1.31]; o.b1 = [.436, -1.0]; o.bl = Math.hypot(o.b1[0] - o.b0[0], o.b1[1] - o.b0[1]); o.ball.rotation.y = Math.atan2(o.b1[0] - o.b0[0], o.b1[1] - o.b0[1]);
    o.contact = h_soft([[.115, 0], [.085, .2], [.05, .6], [.025, .8], [.003, .8]], () => 1, '#17110b', 1); o.contact.renderOrder = 1;

    // left behind by the scenes before: soup on the wall, lemon on the paving
    const pot = h_pot(K); pot.position.set(-1.75, 1.061, -.5); pot.rotation.y = .5; pot.children[0].material = K.mat('ceramic', '#b8402f', { rough: .35, double: true });
    const lemon = K.ball(.034, 'plastic', { color: '#d9b32c', at: [-.72, .078, .2] }); lemon.scale.set(1.2, .95, .95);

    // ---------- the last ice: clear pale blue, carrying a little daylight ----------
    const im = o.ice[0].children[0].material.clone(); im.color.set('#8ccdf0'); im.opacity = .8; im.emissive.set('#4aa6d8'); im.emissiveIntensity = .2;
    o.ice.forEach(q => { q.children[0].material = im; });

    // melt water: from the foot of each ice block, over the rim, down the face of the drum
    const paths = []; h_EL.forEach(([x, z], i) => [-.15, .03, .18].forEach((off, j) => { const n = i * 3 + j; paths.push({ a: Math.atan2(x, z) + off, L: .2 + .36 * k.rand(n + 3), n, hw: .0055 + .0035 * k.rand(n + 11) }); }));
    const ARC = .0108 * Math.PI / 2;
    const run = (p, s) => {
      const a = p.a + .034 * (h_N(s * 22 + 1, p.n + .5, 64, 64, 15) - .5) * Math.min(1, s / .05);
      if (s < .05) return [a, .291 + s, .7418, 0];
      if (s < .05 + ARC) { const q = (s - .05) / .0108; return [a, .341 + .0108 * Math.sin(q), .731 + .0108 * Math.cos(q), Math.sin(q)]; }
      return [a, .351, .731 - (s - .05 - ARC), 1];
    };
    const P = [], N = [], C = [], I = [], ROWS = 44, across = [[-1, 0], [-.6, .8], [0, 1], [.6, .8], [1, 0]];
    paths.forEach(p => {
      for (let j = 0; j <= ROWS; j++) {
        const f = j / ROWS, s = f < .4 ? f / .4 * .075 : .075 + (f - .4) / .6 * (p.L - .075), [a, r, y, side] = run(p, s), up = Math.sqrt(Math.max(0, 1 - side * side));
        const wide = p.hw * (.75 + .6 * h_N(s * 30 + 2, p.n + .5, 64, 64, 27)), fade = h_st(f, 0, .06) * h_st(f, 1, .7), b = P.length / 3;
        across.forEach(([u, al]) => { const q = a + u * wide / r; P.push(Math.sin(q) * r, y, Math.cos(q) * r); N.push(Math.sin(q) * side, up, Math.cos(q) * side); C.push(1, 1, 1, al * fade); });
        if (j) for (let i = 0; i < 4; i++) I.push(b - 5 + i, b + i, b - 4 + i, b - 4 + i, b + i, b + 1 + i);
      }
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); g.setIndex(I);
    const wet = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#5a4c36', roughness: .16, metalness: 0, vertexColors: true, transparent: true, opacity: .46, depthWrite: false, side: THREE.DoubleSide })); wet.receiveShadow = true; wet.renderOrder = 1;
    // small clear beads, each with one highlight
    const nB = paths.length * 3, clear = new THREE.MeshPhysicalMaterial({ color: '#dfe8e6', roughness: .03, metalness: 0, ior: 1.33, transparent: true, opacity: .42, envMapIntensity: 1.8, depthWrite: false });
    const beads = K.many(nB, new THREE.Mesh(new THREE.SphereGeometry(.0016, 14, 10), clear), () => ({ s: 0 })), spark = K.many(nB, K.ball(.00042, 'glow', { color: '#fff3da', mat: { power: 1.2 } }), () => ({ s: 0 }));
    beads.castShadow = spark.castShadow = false; beads.renderOrder = 2;
    const bead = (i, t) => {
      const p = paths[i % paths.length], u = (t * (.34 + .2 * k.rand(i + 5)) + k.rand(i + 41)) % 1, s = p.L * (.3 * u + .7 * u * u);
      return { q: run(p, s), z: (.75 + .5 * k.rand(i + 23)) * h_st(u, 0, .1) * h_st(u, 1, .88) };
    };
    o.water = t => {
      beads.refresh(i => { const { q: [a, r, y, side], z } = bead(i, t); return { at: [Math.sin(a) * r, y, Math.cos(a) * r], rot: [0, a, 0], s: [z, z * (.7 + 1.0 * side), z * (1.3 - .6 * side)] }; });
      spark.refresh(i => { const { q: [a, r, y, side], z } = bead(i, t), e = r + .0011 * side * z, b = a + .0014 * z; return { at: [Math.sin(b) * e, y + .0013 * z, Math.cos(b) * e], s: z }; });
    };

    // the last glint, on the corner of the ice nearest the camera
    const gm = { color: '#fff0cf', mat: { power: 3 }, cast: false }, long = K.ball(1, 'glow', gm), tall = K.ball(1, 'glow', gm), core = K.ball(1, 'glow', gm);
    long.scale.set(.0085, .0005, .0005); tall.scale.set(.0005, .0034, .0005); core.scale.setScalar(.0014);
    o.glint = K.group(long, tall, core); o.glint.rotation.y = -1.28;
    // warm light thrown back up by the sunlit paving
    o.bounce = K.lamp('#ffc88c', 0, [.95, .4, .75], 2);
    o.fill = K.lamp('#ffd3a0', 0, [.7, .95, -1.05], 4);
    w.put(G, o.ball, o.contact, pot, lemon, wet, beads, spark, o.glint, o.bounce, o.fill);
    return o;
  },
  draw(o, t, d, k, K) {
    // the ice keeps thinning evenly, and one centimetre is still there at the cut
    const f = 1.25 - .25 * k.prog(t, 0, 1.25, k.linear) - .47 * k.prog(t, 1.25, 5.0, k.linear);
    o.melt(f, f); [0, 2].forEach(i => { const s = o.ice[i].scale; s.x = s.z = s.x * .8; });
    o.set(o.rest(f, f), { rope: 'none' });
    o.water(t); o.life(t); o.land(-1); o.tub(1, t); o.wet(1.05 + .012 * t);
    o.gate.rotation.y = -1.47 + .03 * Math.sin(t * 1.6);

    // the ball rolls out of the shade into the sun, slows evenly and stops on "gate"
    const r = k.prog(t, 1.2, 2.55, x => 1 - (1 - x) * (1 - x)), bx = k.lerp(o.b0[0], o.b1[0], r), bz = k.lerp(o.b0[1], o.b1[1], r);
    o.ball.position.set(bx, .1422, bz); o.roll.rotation.x = .5 + r * o.bl / .1; o.contact.position.set(bx - .012, .0446, bz - .008);

    const shot = t < 1.25 ? 0 : t < 3.05 ? 1 : 2;
    o.bounce.position.set(...[[.95, .4, .75], [1.6, .95, -3.35], [1.05, .4, -.35]][shot]); o.bounce.intensity = [.55, .9, .6][shot];
    o.fill.intensity = shot === 1 ? 1.7 : 0;

    const gl = Math.pow(Math.sin(Math.PI * k.clamp(t - 4.02)), 2), half = .0525 * (.72 + .28 * f / 4) - .0028;
    o.glint.visible = gl > .01; o.glint.scale.setScalar(Math.max(.01, gl)); o.glint.position.set(.22 + half, h_BT + f * h_FG * .62, -.13 - half);

    h_cam(K, t, d, [
      // one finger: level with the joint, close on one block
      [0, [.7, .757, .7], [.62, .754, .62], [.22, .72, .13], null, 42],
      // from the open gate, over the waiting hats, to the table four metres away
      [1.25, [1.86, 1.1, -3.97], [1.78, 1.04, -3.8], [.09, .12, .042], null, 58],
      // along the joint from the lavender side, closing in on the last sliver of ice
      [3.05, [1.0, .746, -.47], [.8, .746, -.36], [.17, .702, -.08], null, 34]
    ]);
  }
};
window.SCENES[9] = {
  build(K, k) {
    const o = h_site(K, k, { tripod: false, ice: true }), w = o.world, P2 = Math.PI / 2, TAU = Math.PI * 2;
    // the drifting motes read as white specks over the paving
    const mote = w.children.find(c => c.isInstancedMesh && c.count === 36); if (mote) mote.visible = false;

    // ---------- lemon slice: thin rind, pale pith, eight segments ----------
    const n = 128, px = new Uint8Array(n * n * 4);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const u = (x + .5) / n * 2 - 1, v = (y + .5) / n * 2 - 1, q = Math.hypot(u, v), a = (Math.atan2(v, u) / TAU + 1) * 8, fr = a - Math.floor(a), e = q * Math.sin(Math.min(fr, 1 - fr) * TAU / 8);
      const flesh = h_mx([234, 200, 72], [246, 228, 124], h_st(h_N(a * 5, q * 4 + .5, 40, 64, 5), .2, .8)), m = h_st(Math.min(e - .02, .81 - q, q - .07), 0, .035);
      const c = h_mx(h_mx([253, 246, 216], flesh, m), [228, 182, 38], h_st(q, .9, .94)), i = (y * n + x) * 4;
      px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = 255;
    }
    const tex = new THREE.DataTexture(px, n, n, THREE.RGBAFormat); tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = 8; tex.needsUpdate = true;
    const faceM = new THREE.MeshStandardMaterial({ map: tex, roughness: .55, metalness: 0, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: .14 });
    const slice = (r, h) => { const f = new THREE.Mesh(new THREE.CircleGeometry(r, 48).rotateX(-P2).translate(0, h / 2 + .0003, 0), faceM); f.receiveShadow = true; return K.group(K.cyl(r, r, h, 'plastic', { color: '#e4b62a', seg: 48 }), f); };

    // ---------- the tub: clear yellow lemonade, new slices, a surface that can ripple ----------
    const tub = o.tubIce[0].parent, liq = tub.children.find(c => c.isGroup && c.children.length === 11);
    liq.children.forEach((c, i) => { if (i) c.visible = false; });
    const lm = liq.children[0].material.clone(); lm.color.set('#f0cd52'); lm.opacity = .7; lm.depthWrite = false; lm.envMapIntensity = .4; liq.children[0].material = lm; liq.children[0].renderOrder = 1;
    const wm = tub.children[1].material.clone(); wm.opacity = .2; tub.children[1].material = wm; tub.children[1].renderOrder = 5; tub.children[2].renderOrder = 5;
    o.slices = [0, 1, 2, 3, 4].map(i => { const a = i * 1.257 + .4, hold = K.group(), s = slice(.038, .008); hold.rotation.y = -a; hold.add(s); liq.add(hold); return { a, s }; });
    const sg = new THREE.RingGeometry(.0005, .233, 72, 36).rotateX(-P2); sg.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(sg.attributes.position.count * 3).fill(1), 3));
    o.surf = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ color: '#efd35f', roughness: .14, metalness: 0, transparent: true, opacity: .6, depthWrite: false, vertexColors: true, envMap: w.environment, envMapIntensity: .5 }));
    o.surf.receiveShadow = true; o.surf.renderOrder = 3; o.surf.frustumCulled = false; liq.add(o.surf);
    // the slice on the rim slips at T0 and meets the lemonade at T1
    o.T0 = 6.5; o.T1 = 6.76;
    const ca = o.slices[3].a, cx = Math.cos(ca) * .18, cz = Math.sin(ca) * .18;
    o.wave = (x, z, t) => {
      let h = .0003 * Math.sin(x * 40 + t * 2) + .0003 * Math.sin(z * 35 - t * 1.7); const age = t - o.T1 + .02;
      if (age > 0) { const s = .26 * age - Math.hypot(x - cx, z - cz); if (s > 0) h += .0026 * Math.exp(-age * .5) * h_st(s, 0, .03) * Math.exp(-s * 9) * Math.sin(s * 140); }
      return h;
    };
    o.ripple = t => {
      const p = sg.attributes.position, N = sg.attributes.normal, C = sg.attributes.color, e = .002;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), h = o.wave(x, z, t), dx = (o.wave(x + e, z, t) - h) / e, dz = (o.wave(x, z + e, t) - h) / e, l = Math.hypot(dx, 1, dz), b = Math.min(1.45, Math.max(.55, 1 + h * 190)); p.setY(i, .0782 + h); N.setXYZ(i, -dx / l, 1 / l, -dz / l); C.setXYZ(i, b, b, b * .96); }
      p.needsUpdate = N.needsUpdate = C.needsUpdate = true;
    };

    // ---------- soup pot: enamel red, round, full to the wall ----------
    o.pot = h_pot(K);
    const red = K.mat('ceramic', '#b8402f', { rough: .35 });
    o.pot.children[0].geometry = new THREE.CylinderGeometry(.166, .152, .18, 96, 1, true); o.pot.children[0].material = red;
    o.pot.children[1].material = red;
    o.pot.children[2].geometry = new THREE.TorusGeometry(.166, .007, 16, 96);
    o.pot.soup.children[0].geometry = new THREE.CylinderGeometry(.1655, .1655, .008, 96);
    o.pot.soup.children[0].material = new THREE.MeshLambertMaterial({ color: '#c8682f' });

    // ---------- the laid table, every piece with its own place ----------
    o.food = K.group(); const F = o.food, wd = h_mat('wood', '#dcc09a', true), at = (deg, r) => [Math.cos(deg * Math.PI / 180) * r, Math.sin(deg * Math.PI / 180) * r];
    // dark contact line where the pot stands on the stone
    const contact = h_soft([[.182, 0], [.166, .32], [.153, .62], [.1, .62]], () => 1, '#1d140c', 1); contact.position.y = .0608; contact.renderOrder = 1; F.add(contact);
    // plates: the shadow comes from a simple hidden shape, so the glaze stays free of stripes
    const ghost = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    const plate = K.lathe([[0, .006], [.06, .006], [.085, .016], [.088, .018], [.06, 0], [0, 0]], 'ceramic', { color: '#e9e2d2', cast: false });
    [10, 112, 190, 245, 300].forEach(g => {
      const q = plate.clone(), c = at(g, .43), s = new THREE.Mesh(new THREE.CylinderGeometry(.086, .06, .014, 40), ghost);
      q.position.set(c[0], .0605, c[1]); s.position.set(c[0], .0678, c[1]); s.castShadow = true; F.add(q, s);
    });
    const bc = at(145, .37), bowl = K.group(K.lathe([[0, 0], [.05, 0], [.1, .05], [.115, .075], [.108, .075], [.09, .05], [0, .012]], 'ceramic', { color: '#5f7886' }),
      h_plant(K, k, h_leaf(5, .02, .05, .026), [{ at: [0, .066, 0], r: [.066, .024, .066], n: 60, s: .72, cols: ['#6f8a3c', '#8aa04c', '#587030'] }]),
      K.many(7, K.ball(.017, 'plastic', { color: '#a83c28' }), i => ({ at: [Math.cos(i * 2.4) * .021 * Math.sqrt(i + .2), .087, Math.sin(i * 2.4) * .021 * Math.sqrt(i + .2)] })));
    bowl.position.set(bc[0], .0605, bc[1]); F.add(bowl);
    const oc = at(50, .36), board = K.group(K.box(.26, .016, .15, wd, { at: [0, .008, 0], r: .005 }), ...[0, 1, 2, 3, 4].map(i => { const b = K.ball(.05, h_mat('honey', i % 2 ? '#d29a5c' : '#c48a4c'), { at: [-.076 + i * .038, .051, 0] }); b.scale.set(.75, .75, 1); return b; }));
    board.position.set(oc[0], .0605, oc[1]); board.rotation.y = .7; F.add(board);
    const g1 = at(88, .42), g3 = at(332, .42); o.glass = h_glass(K); o.glass.position.set(g1[0], .1205, g1[1]);
    o.straw = K.group(h_bar(K, [-.02, -.046, 0], [.07, .131, 0], .0035, 'matte', { color: '#d9c69a' })); const rimS = slice(.024, .005); rimS.position.set(-.037, .064, 0); rimS.rotation.x = P2; o.glass.add(o.straw, rimS);
    const g2 = h_glass(K); g2.position.set(g3[0], .1205, g3[1]); g2.liq.scale.y = .8; F.add(o.glass, g2);

    // five stools along the gate side, so nothing stands in front of the finished table
    o.stools = K.group(); [109.6, 134.6, 159.6, 184.6, 209.6].forEach((deg, i) => { const q = h_stool(K, ['#f0dcc0', '#cbb99c', '#e2ccaa', '#d5c2a4', '#f0dcc0'][i]), a = deg * Math.PI / 180; q.position.set(Math.sin(a) * .9, .043, Math.cos(a) * .9); q.rotation.y = i; o.stools.add(q); });
    o.steam = K.puff({ from: [0, 1.04, 0], size: .18, n: 9, life: 1.6, rise: .32, opacity: .16, color: '#fff4e4' });
    // the lemon still lies where it rolled off
    const lemon = K.ball(.034, 'plastic', { color: '#d9b32c', at: [-.72, .078, .2] }); lemon.scale.set(1.2, .95, .95);

    // ---------- hedge behind the camera of the wide shot; it closes the background of the last shot ----------
    const bs = [], core = K.mat('matte', '#26321c');
    for (let i = 0; i < 6; i++) { const x = -6.4 + i * 1.1, z = 5.6 + .25 * k.rand(i + 3); bs.push({ at: [x, .75, z], r: [.9, .95 + .2 * k.rand(i), .6], n: 140, s: .6, cols: ['#5e6c36', '#717c42', '#4d5c2e'] }); const c = K.ball(.74, core, { at: [x, .72, z + .05], cast: false }); w.put(c); }
    w.put(h_plant(K, k, h_leaf(30, .46, .11, .058), bs, false));

    // ---------- melt water squeezed out of the joint: a few thin dark runs down the drum ----------
    const NC = 180, NR = 13, fp = new Float32Array((NC + 1) * NR * 3), fc = new Float32Array((NC + 1) * NR * 4).fill(1), fi = [], sp = [], wet = [];
    for (let i = 0; i <= NC; i++) { const f = (i % NC) / NC; sp.push(.7 * h_N(f * 26, .5, 26, 4, 5) + .3 * h_N(f * 70, 1.5, 70, 4, 8)); wet.push(h_st(h_N(f * 60, 2.5, 60, 4, 12), .6, .85)); }
    for (let j = 1; j < NR; j++) for (let i = 0; i < NC; i++) { const c = j * (NC + 1) + i, a = c - NC - 1; fi.push(a, a + 1, c, a + 1, c + 1, c); }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3)); fg.setAttribute('color', new THREE.BufferAttribute(fc, 4)); fg.setIndex(fi);
    o.sheet = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ color: '#4c412f', roughness: .3, metalness: 0, transparent: true, depthWrite: false, vertexColors: true, envMap: w.environment, envMapIntensity: .15 })); o.sheet.receiveShadow = true; o.sheet.frustumCulled = false; o.sheet.renderOrder = 1;
    o.pour = t => {
      o.sheet.visible = t > .12; if (!o.sheet.visible) return;
      const sq = k.prog(t, .12, .42), run = 1.75 * Math.pow(k.clamp((t - .38) / .75), 1.4), bead = .0045 * sq * (1 - .8 * k.prog(t, .5, 1.1)), lip = 1 - k.prog(t, 1.0, 1.5);
      for (let i = 0; i <= NC; i++) {
        const an = -P2 + i / NC * TAU, L = Math.min(.694, .001 + .011 * sq + .68 * run * (.5 + .9 * sp[i])), mid = Math.max(0, L - .036); let last = 0;
        for (let j = 0; j < NR; j++) {
          let dp = j < 5 ? [0, .002, .005, .009, .014][j] : j < 9 ? .014 + mid * (j - 4) / 5 : L - [.02, .01, .004, 0][j - 9]; dp = Math.max(last, Math.min(L, dp)); last = dp;
          const r = .3515 + wet[i] * (bead * (.6 + .8 * sp[i]) * Math.exp(-Math.pow((dp - .005) / .005, 2)) + .002 * lip * Math.exp(-Math.pow((L - dp) / .007, 2))), e = j * (NC + 1) + i;
          fp[e * 3] = Math.cos(an) * r; fp[e * 3 + 1] = .7405 - dp; fp[e * 3 + 2] = Math.sin(an) * r;
          fc[e * 4 + 3] = j < 4 ? sq * (.12 + .4 * wet[i]) : j === NR - 1 ? 0 : wet[i] * (j > 9 ? k.lerp(.3, .55, lip) : .42);
        }
      }
      fg.attributes.position.needsUpdate = fg.attributes.color.needsUpdate = true; fg.computeVertexNormals();
    };

    // ---------- the puddle: a thin film that darkens the stone and only softly mirrors what stands above it ----------
    const D = w.userData.dir, sl = Math.hypot(D.x, D.z);
    const pm = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, toneMapped: false,
      uniforms: { uT: { value: 0 }, uG: { value: .73 }, uA: { value: 0 }, uS: { value: .74 }, uSun: { value: new THREE.Vector2(D.x / sl, D.z / sl) } },
      vertexShader: `
#include <common>
#include <logdepthbuf_pars_vertex>
varying vec3 vW;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vW = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
#include <logdepthbuf_vertex>
}`,
      fragmentShader: `
#include <common>
#include <logdepthbuf_pars_fragment>
uniform float uT;
uniform float uG;
uniform float uA;
uniform float uS;
uniform vec2 uSun;
varying vec3 vW;
float hsh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vns(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hsh(i), hsh(i + vec2(1.0, 0.0)), f.x), mix(hsh(i + vec2(0.0, 1.0)), hsh(i + vec2(1.0, 1.0)), f.x), f.y);
}
vec3 skyCol(vec3 d) {
  vec3 c = mix(vec3(0.42, 0.39, 0.32), vec3(0.17, 0.27, 0.34), smoothstep(0.15, 0.85, d.y));
  vec2 q = d.xz / (d.y + 0.25);
  float cl = 0.7 * vns(q * vec2(2.2, 4.5) + 7.0) + 0.3 * vns(q * vec2(5.0, 10.0) + 3.0);
  c = mix(c, vec3(0.46, 0.42, 0.35), smoothstep(0.4, 0.8, cl) * 0.5);
  float tr = d.y + 0.08 * vns(d.xz * 9.0);
  return mix(vec3(0.08, 0.1, 0.045), c, smoothstep(0.22, 0.42, tr));
}
void main() {
#include <logdepthbuf_fragment>
  vec2 p = vW.xz;
  float r = length(p);
  if (r < 0.33) discard;
  float a = atan(p.y, p.x);
  float da = a - 0.55;
  float db = a - 2.25;
  float R = 0.67 + 0.035 * sin(2.0 * a + 0.8) + 0.025 * sin(3.0 * a + 2.0) + 0.014 * sin(7.0 * a) + 0.008 * sin(13.0 * a + 1.0);
  R += 0.29 * exp(-da * da / 0.3) + 0.09 * exp(-db * db / 0.08);
  float rag = 0.07 * (vns(p * 11.0 + 5.0) - 0.5) + 0.03 * (vns(p * 34.0 + 9.0) - 0.5);
  float inn = R * uG - r + rag;
  if (inn < -0.06) discard;
  float body = smoothstep(0.0, 0.012, inn);
  float damp = 0.46 * smoothstep(-0.06, 0.004, inn);
  vec2 dir = p / r;
  float edge = 1.0 - smoothstep(0.0, 0.016, inn);
  vec2 s = dir * (0.16 * edge + uA * sin((r - 0.35) * 75.0 - uT * 16.0));
  s += 0.02 * (vec2(vns(p * 9.0 + uT * 0.7), vns(p * 9.0 + 31.0 - uT * 0.6)) - 0.5);
  vec3 nn = normalize(vec3(s.x, 1.0, s.y));
  vec3 v = normalize(vW - cameraPosition);
  vec3 d = reflect(v, nn);
  d.y = max(d.y, 0.02);
  d = normalize(d);
  vec3 c = skyCol(d);
  float aa = dot(d.xz, d.xz) + 0.00001;
  float b = dot(p, d.xz);
  float tu = (uS - vW.y) / d.y;
  float under = 1.0 - smoothstep(0.5, 0.6, length(p + d.xz * tu));
  c = mix(c, vec3(0.11, 0.085, 0.052), under);
  float q1 = b * b - aa * (r * r - 0.3025);
  if (r > 0.55 && b < 0.0 && q1 > 0.0) {
    float t1 = (-b - sqrt(q1)) / aa;
    float y1 = vW.y + t1 * d.y;
    float m1 = smoothstep(uS - 0.03, uS + 0.02, y1) * (1.0 - smoothstep(uS + 0.04, uS + 0.09, y1)) * smoothstep(0.0, 0.03, q1);
    float l1 = max(dot((p + d.xz * t1) / 0.55, uSun), 0.0);
    c = mix(c, vec3(0.4, 0.32, 0.2) * (0.35 + 0.8 * l1), m1);
  }
  float q2 = b * b - aa * (r * r - 0.1225);
  if (b < 0.0 && q2 > 0.0) {
    float t2 = (-b - sqrt(q2)) / aa;
    float y2 = vW.y + t2 * d.y;
    float m2 = (1.0 - smoothstep(uS - 0.04, uS + 0.02, y2)) * smoothstep(0.0, 0.015, q2);
    float l2 = max(dot((p + d.xz * t2) / 0.35, uSun), 0.0) * (1.0 - smoothstep(uS - 0.18, uS - 0.08, y2));
    c = mix(c, vec3(0.38, 0.3, 0.19) * (0.3 + 0.8 * l2), m2);
  }
  float fr = 0.32 + 0.18 * pow(1.0 - clamp(dot(-v, nn), 0.0, 1.0), 3.0);
  float thin = 0.75 + 0.5 * vns(p * 6.0 + 17.0);
  vec3 stone = vec3(0.036, 0.027, 0.017);
  vec3 col = mix(stone, stone + c * fr * min(thin, 1.1), body);
  gl_FragColor = vec4(col, max(damp, body * 0.58));
#include <colorspace_fragment>
}` });
    o.pool = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4).rotateX(-P2), pm); o.pool.position.y = .0453; o.pool.renderOrder = 2; o.pu = pm.uniforms;
    o.glowL = K.lamp('#ffdca6', 0, [.75, .45, .8], 3);
    w.put(o.pot, F, o.stools, o.steam, lemon, o.sheet, o.pool, o.glowL);
    return o;
  },
  draw(o, t, d, k, K) {
    // the last of the ice gives way and the slab touches down at 0.42 s
    const f = .45 * (1 - k.prog(t, 0, .42, k.in)), y = h_BT + Math.max(.0012, f * h_FG);
    o.melt(f, f); o.set({ x: 0, y, ry: -.25 }, { rope: 'none' }); o.life(t); o.land(-1); o.wet(0);
    o.gate.rotation.y = -1.45 + .053 * Math.exp(-t * .35) * Math.cos(t * 1.6);
    o.pour(t);
    o.pu.uT.value = t; o.pu.uS.value = y; o.pu.uG.value = k.lerp(.58, .73, k.prog(t, .42, 1.15, k.out)); o.pu.uA.value = .015 * k.prog(t, .45, .7) * Math.exp(-Math.max(0, t - .7) * 1.6);

    // one o'clock: the table is laid
    const lunch = t >= 1.3, sw = Math.exp(-Math.max(0, t - 1.3) * .5);
    o.food.visible = o.pot.visible = o.stools.visible = lunch; o.food.position.set(0, y, 0); o.pot.position.set(0, y + .0602, 0); o.pot.rotation.set(0, .4, 0);
    o.pot.soup.rotation.set(.009 * Math.sin(t * 8) * sw, 0, .008 * Math.cos(t * 7) * sw); o.steam.tick(lunch ? t + 1 : -1);

    // one sip through the straw: the level drops, the straw slides round the rim
    const sip = k.prog(t, 3.55, 4.65), on = k.prog(t, 3.3, 3.6) * (1 - k.prog(t, 4.6, 4.9));
    o.glass.liq.scale.set(1, k.lerp(.92, .38, sip), 1); o.glass.liq.rotation.set(.03 * Math.sin(t * 11) * on, 0, .02 * Math.cos(t * 9) * on); o.straw.rotation.y = -.35 + .3 * k.prog(t, 3.2, 3.7) + .07 * Math.sin(t * 6) * on;

    // the tub: no ice, and one slice slips off the glass and sends out a single ripple
    o.tub(1, t, .1); const fall = k.prog(t, o.T0, o.T1, k.in);
    o.slices.forEach(({ a, s }, i) => {
      if (i === 3) { const ph = .85 * (1 - fall), af = Math.max(0, t - o.T1), bob = fall >= 1 ? Math.sin(af * 12) * Math.exp(-af * 2.5) : 0; s.position.set(.236 - .038 * Math.cos(ph) - .02 * fall, .079 + .036 * Math.sin(ph) + .002 * bob, 0); s.rotation.set(0, 0, ph + .09 * bob); return; }
      const h = o.wave(Math.cos(a) * .178, Math.sin(a) * .178, t); s.position.set(.178, .079 + h, 0); s.rotation.set(.02 * Math.sin(t * 1.4 + i), .1 * Math.sin(t * .5 + i * 2), .02 * Math.cos(t * 1.2 + i) + h * 25);
    });
    o.ripple(t);

    // sunlight thrown back by the paving, then the glow through the canvas on the tub
    const e = k.prog(t, .42, .95);
    if (t < 1.3) { o.glowL.position.set(.75, .45, .8); o.glowL.intensity = .45 * (1 - .9 * e); }
    else if (t < 3.1) { o.glowL.position.set(-1.0, .8, 1.7); o.glowL.intensity = .45; }
    else { o.glowL.position.set(2.3, 1.75, -1.15); o.glowL.intensity = t >= 6.42 ? 1.5 : 0; }

    // the joint closes, then the camera draws back to the small puddle
    if (t < 1.3) K.shot([.61 - .04 * t, .69, .73 - .05 * t], [.75 - .05 * (t - .9), 1.0, 1.5 - .12 * (t - .9)], [.24, .727, .28], [.26, .22, .35], e, { t, fov: k.lerp(38, 58, e), shake: t > .42 ? .006 * Math.exp(-(t - .42) * 9) : 0 });
    else h_cam(K, t, d, [
      // the whole laid table, dead centre, with the open gate behind it
      [1.3, [-1.05, 1.6, 2.91], [-1.19, 1.6, 3.29], [0, .33, 0], null, 48],
      // the sip
      [3.1, [.3, 1.08, 1.08], [.17, 1.0, .86], [.02, .85, .4], [.02, .848, .41], 44],
      // the table again, from the sunny side
      [4.95, [1.95, 1.22, 1.7], [1.8, 1.2, 1.57], [0, .45, 0], null, 56],
      // no ice left in the tub, and the laid table behind it
      [6.42, [2.2, 1.6, -2.2], [2.12, 1.57, -2.12], [1.35, .92, -1.35], null, 50]]);
  }
};