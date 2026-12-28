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
  const u = w.userData; u.dir.setFromSphericalCoords(1, (90 - h_EL0) * Math.PI / 180, h_AZ0 * Math.PI / 180); u.sun.color.set('#ffd3a0'); u.sun.intensity = 5; u.sun.shadow.normalBias = .01; u.sun.shadow.radius = 5; w.shade([0, 0, -.6], 5.8);
  w.fog.color.set('#e4dfd0'); w.traverse(q => { if (q.isHemisphereLight) q.intensity = .78; if (q.isMesh && q.material.isMeshBasicMaterial && q.material.side === THREE.BackSide) q.material.color.set('#ffeedd'); });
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
const h_leaf = (n, spread, len, wd) => { const P = [], N = [], I = [], R = (i, s) => h_H(i, s, 77) * 2 - 1; for (let i = 0; i < n; i++) { const c = [R(i, 1) * spread, R(i, 2) * spread, R(i, 3) * spread * .5], d = new THREE.Vector3(R(i, 4), R(i, 5) - .25, R(i, 6) * .6).normalize(), s = new THREE.Vector3(R(i, 7), R(i, 8), R(i, 9)).cross(d).normalize(), nn = new THREE.Vector3(R(i, 10) * .6, R(i, 11) * .6 + .25, 1).normalize(), L = len * (.7 + .5 * h_H(i, 12, 77)); const at = (a, b) => P.push(c[0] + d.x * a + s.x * b, c[1] + d.y * a + s.y * b, c[2] + d.z * a + s.z * b); at(0, 0); at(L * .45, wd / 2); at(L, 0); at(L * .45, -wd / 2); for (let j = 0; j < 4; j++) N.push(nn.x, nn.y, nn.z); const b = i * 4; I.push(b, b + 1, b + 2, b, b + 2, b + 3); } return h_geo(P, N, I); };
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
const h_ice = K => K.group(K.box(.105, .076, .105, K.mat('glass', '#d5eaf0', { opacity: .55 }), { at: [0, .038, 0], r: .013 }), K.ball(.036, 'matte', { color: '#f4fafb', at: [.004, .036, -.004], mat: { opacity: .36 } }), K.ball(.022, 'matte', { color: '#ffffff', at: [-.016, .045, .012], mat: { opacity: .34 } }), K.many(12, K.ball(.0028, 'matte', { color: '#ffffff' }), i => ({ at: [(h_H(i, 1, 5) - .5) * .08, .012 + h_H(i, 2, 5) * .052, (h_H(i, 3, 5) - .5) * .08], s: .6 + h_H(i, 4, 5) })));
const h_glass = K => { const liq = K.group(K.cyl(.0345, .031, .1, 'plastic', { color: '#ead27a', at: [0, .05, 0], mat: { opacity: .82, rough: .12 } })); liq.position.y = -.049; const g = K.group(K.cyl(.038, .034, .12, 'glass', { open: true, color: '#eef6f6', cast: false }), K.cyl(.034, .033, .01, 'glass', { at: [0, -.055, 0], color: '#eef6f6' }), K.ring(.038, .002, 'glass', { color: '#ffffff', at: [0, .06, 0], rot: [Math.PI / 2, 0, 0] }), liq); g.liq = liq; return g; };
const h_pot = K => { const soup = K.group(K.cyl(.153, .153, .008, 'ceramic', { color: '#a5642c' }), K.many(26, K.ball(.008, 'matte', { color: '#566a30' }), i => ({ at: [Math.cos(i * 2.4) * .028 * Math.sqrt(i + 1), .005, Math.sin(i * 2.4) * .028 * Math.sqrt(i + 1)], rot: [0, i, 0], s: [1.3, .35, .6] })), K.many(9, K.cyl(.013, .013, .008, 'ceramic', { color: '#c47d36', seg: 14 }), i => ({ at: [Math.cos(i * 2.1 + 1) * (.04 + .01 * i), .005, Math.sin(i * 2.1 + 1) * (.04 + .01 * i)], rot: [.2, 0, .1] }))); soup.position.y = .176;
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
  const TR = [[-12, -24, 1.35], [-1.6, -21, 1.15], [3.6, -27, 1.45], [8.5, -23, 1.3], [13, -30, 1.6], [-4, -38, 1.7], [.8, -13, .62], [5.4, -12, .8], [-7.6, -1.2, .95], [-9.5, -7, 1.2], [-9, 4.5, 1.05], [10.5, -6.5, 1.1]], bs = [], big = h_leaf(9, .42, .34, .17), core = K.mat('matte', '#38452a');
  TR.forEach(([x, z, q], i) => { w.put(h_bar(K, [x, 0, z], [x + .1, 3 * q, z], .2 * q, h_mat('wood', '#8d8172'), { r1: .1 * q })); for (let j = 0; j < 7; j++) { const a = k.rand(i * 9 + j) * k.TAU, r = j ? (.7 + .75 * k.rand(i + j * 3)) * q : 0, R = (.95 + .55 * k.rand(i * 5 + j)) * q, at = [x + Math.cos(a) * r, (3 + 2 * k.rand(i + j * 5)) * q, z + Math.sin(a) * r]; bs.push({ at, r: [R, R * .8, R], n: 130, s: .75 * Math.max(.7, q), cols: ['#66753a', '#7a8745', '#556631', '#8d9450'] }); const c = K.ball(R * .82, core, { at, cast: false }); c.scale.y = .8; w.put(c); } });
  const hedge = (x, z, rx, rz, i) => { bs.push({ at: [x, .75, z], r: [rx, .95 + .3 * k.rand(i), rz], n: 110, s: .5, cols: ['#5e6c36', '#74803f', '#4d5c2e'] }); w.put(K.ball(.8, core, { at: [x, .75, z], cast: false })); };
  for (let i = 0; i < 9; i++) { const x = -7 + i * 1.9; if (Math.abs(x - 1.6) > 1.02) hedge(x, -9.5 - (i % 3) * .6, 1.2, .7, i); }
  for (let i = 0; i < 8; i++) { hedge(-3 + i * 1.4, -14.5, 1.1, .7, i + 20); hedge(-4.4 - (i % 2) * .3, -3.2 + i * 1.15, .75, 1, i + 40); hedge(6.5 + (i % 2) * .3, -3.2 + i * 1.15, .75, 1, i + 60); } w.put(h_plant(K, k, big, bs, false));
  // base: three worn limestone drums, each cut from a different part of the stone
  w.put(K.cyl(.325, .325, .68, h_mat('lime', '#6d6350'), { at: [0, .385, 0] })); for (let i = 0; i < 3; i++) { const q = h_drum('lime', .35, .2325, { seed: 3 + i * 8, tint: ['#e8dfcb', '#f4ecda', '#fbf4e4'][i], joint: .5, streak: .2, foot: i ? 0 : .85 }); q.position.y = .0365 + i * .2353; q.rotation.y = i * 2.1; w.put(q); }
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
  o.drops = K.many(34, K.ball(.0045, 'ceramic', { color: '#cfdcdc', mat: { opacity: .8 } }), () => ({ s: 0 })); w.put(o.drops);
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
      const cols = ['#5d6b36', '#74803f', '#4d5c2e'], bs = []; for (let i = 0; i < 13; i++) { bs.push({ at: [-7 + i * 1.15, .75, 7.6], r: [.9, .95, .6], n: 110, s: .55, cols }); o.world.put(K.ball(.72, 'matte', { color: '#38452a', at: [-7 + i * 1.15, .7, 7.7], cast: false })); } o.world.put(o.pot, o.steam, o.spill, o.shadeM, o.lemon, o.heat, h_plant(K, k, h_leaf(9, .42, .34, .17), bs, false)); return o; },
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