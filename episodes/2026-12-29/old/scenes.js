const h_BX = .5, h_WR = .088, h_REST = 1.025, h_LOW = .575, h_EMPTY = 1.648, h_FULL = 2.2;
// Geometry shared by every scene: the cut plane is z = 0, the back half (z < 0) is kept.
const h_CAST = '#4b515c', h_STEEL = '#d5d9de', h_BRASS = '#e0a93a', h_RED = '#a00d1e', h_REDCUT = '#8c0817';
const h_IN = [[.74, .1], [.779, .1], [.78, .09], [.84, .13], [.92, .24], [1.0, .33], [1.1, .39], [1.25, .43], [1.5, .45]];
const h_OUT = [[.74, .13], [.8, .175], [.88, .29], [.96, .385], [1.08, .45], [1.25, .49], [1.4, .5], [1.42, .53], [1.5, .53]];
const h_tab = (T, y) => { if (y <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (y <= T[i][0]) { const a = T[i - 1], b = T[i]; return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]); } return T[T.length - 1][1]; };
const h_samp = pts => new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], 0)), false, 'catmullrom', .5).getSpacedPoints(240).map(p => [p.x, p.y]);
const h_at = (S, u) => { const f = Math.min(1, Math.max(0, u)) * (S.length - 1), i = Math.min(S.length - 2, Math.floor(f)), q = f - i; return [S[i][0] + (S[i + 1][0] - S[i][0]) * q, S[i][1] + (S[i + 1][1] - S[i][1]) * q]; };
const h_cache = {};
const h_paths = () => {
  if (h_cache.bend) return h_cache;
  h_cache.straight = h_samp([[.5, .779], [.5, .36]]);
  h_cache.bend = h_samp([[.5, .779], [.5, .7], [.44, .58], [.3, .54], [.14, .6], [.05, .74], [-.01, .92], [-.08, 1.06], [-.18, 1.12], [-.28, 1.06], [-.33, .92], [-.35, .7], [-.35, .36]]);
  h_cache.feed = h_samp([[-.5, 1.56], [-.5, 1.5], [-.44, 1.42], [-.3, 1.385], [-.1, 1.375], [.08, 1.365]]);
  h_cache.lip = h_samp([[-.1, 1.02], [-.18, 1.05], [-.25, 1.0], [-.28, .88], [-.31, .7], [-.33, .4], [-.33, .1]]);
  let m = 0; h_cache.bend.forEach((p, i) => { if (i < 120 && p[1] < h_cache.bend[m][1]) m = i; }); h_cache.dip = m;
  return h_cache;
};
const h_dir = (P, u) => { const a = P(Math.max(0, u - .004)), b = P(Math.min(1, u + .004)), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
// where standing water of level L begins and ends inside the bend
const h_pool = L => {
  const S = h_paths().bend, N = S.length - 1, P = u => h_at(S, u), low = i => S[i][1] - h_WR * Math.abs(h_dir(P, i / N)[0]);
  let i = h_paths().dip, j = i; if (low(i) >= L) return null;
  while (i > 0 && low(i) < L) i--; while (j < N && low(j) < L) j++;
  return [i / N, j / N];
};
// a tube whose span, radius and water level are set again every frame; path points may carry a third number, z
const h_tube = (mat, cap = true, n = 80, m = 14) => {
  const g = new THREE.BufferGeometry(), ix = [], N = (n + 1) * (m + 1), pos = new Float32Array(N * 3), nor = new Float32Array(N * 3);
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(ix);
  const q = new THREE.Mesh(g, mat); q.frustumCulled = false; q.renderOrder = cap ? 2 : 4;
  q.flow = (P, r, u0 = 0, u1 = 1, L = 99) => {
    q.visible = u1 - u0 > .003 && r > .001; if (!q.visible) return q;
    for (let i = 0; i <= n; i++) {
      const f = cap ? Math.min(1, Math.max(0, (i - 1) / (n - 2))) : i / n, u = u0 + (u1 - u0) * f, A = P(u), T = h_dir(P, u), end = cap && (i === 0 || i === n), R = end ? 0 : r, z0 = A[2] || 0;
      for (let j = 0; j <= m; j++) {
        const a = j / m * 6.28319 - 1.5708, c = Math.cos(a), s = Math.sin(a), e = (i * (m + 1) + j) * 3;
        let x = A[0] - T[1] * c * R, y = A[1] + T[0] * c * R, nx = -T[1] * c, ny = T[0] * c, nz = s;
        if (end) { const g2 = i === 0 ? -1 : 1; nx = T[0] * g2; ny = T[1] * g2; nz = 0; }
        if (y > L) { const dy = y - L; if (Math.abs(T[1]) > .45) x -= T[0] * dy / T[1]; y = L; nx = 0; ny = 1; nz = 0; }
        pos[e] = x; pos[e + 1] = y; pos[e + 2] = z0 + s * R; nor[e] = nx; nor[e + 1] = ny; nor[e + 2] = nz;
      }
    }
    g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true; return q;
  };
  return q;
};
// a body of water behind the cut: flat front face and moving top, set by one level
const h_liquid = (mat, cx, y0, half, deep) => {
  const nx = 30, ny = 12, nz = 6, w = nx + 1, rows = ny + nz + 2, g = new THREE.BufferGeometry(), pos = new Float32Array(rows * w * 3), ix = [];
  for (let r = 0; r < rows - 1; r++) { if (r === ny) continue; for (let c = 0; c < nx; c++) { const a = r * w + c, b = a + w; ix.push(a, a + 1, b, b, a + 1, b + 1); } }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(ix);
  const q = new THREE.Mesh(g, mat); q.frustumCulled = false; q.renderOrder = 2;
  q.level = (L, t, amp = .003, dip = 0) => {
    q.visible = L > y0 + .006; if (!q.visible) return q;
    const am = Math.min(amp, (L - y0) * .2), dp = Math.min(dip, (L - y0) * .5), wave = (x, z, s) => am * (Math.sin(x * 14 + t * 5) + .6 * Math.sin(x * 23 - t * 7 + z * 9)) - dp * Math.exp(-s * s * 9);
    for (let r = 0; r < rows; r++) for (let c = 0; c <= nx; c++) {
      const s = c / nx * 2 - 1, e = (r * w + c) * 3;
      if (r <= ny) { const f = r / ny, y = y0 + (L - y0) * f, x = cx + s * half(y); pos[e] = x; pos[e + 1] = y + f * f * f * wave(x, 0, s); pos[e + 2] = -.004; }
      else { const h = half(L), x = cx + s * h, z = -.004 - (r - ny - 1) / nz * deep(s, h); pos[e] = x; pos[e + 1] = L + wave(x, z, s); pos[e + 2] = z; }
    }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals(); return q;
  };
  return q;
};
const h_solid = (geo, m) => { const q = new THREE.Mesh(geo, m); q.castShadow = q.receiveShadow = true; return q; };
const h_half = (pts, m, front) => h_solid(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), 44, front ? -Math.PI / 2 : Math.PI / 2, Math.PI), m);
const h_disc = (r, h, m) => h_solid(new THREE.CylinderGeometry(r, r, h, 30, 1, false, Math.PI / 2, Math.PI), m);
const h_clear = q => { q.renderOrder = 4; q.castShadow = false; return q; };
const h_cut = (K, w, h, x, y, z = 0) => K.box(w, h, .01, 'matte', { color: K.CUT, at: [x, y, z], r: 0 });
const h_sec = (K, y0, y1, s) => { const P = [], Q = []; for (let i = 0; i <= 24; i++) { const y = y0 + (y1 - y0) * i / 24; P.push([s * h_tab(h_OUT, y), y]); Q.unshift([s * h_tab(h_IN, y), y]); } return K.slab([...P, ...Q], .01, 'matte', { color: K.CUT, bevel: 0, at: [h_BX, 0, 0] }); };
const h_vessel = (K, r, h) => {
  const g = K.group(K.lathe([[0, -h / 2], [r * .75, -h / 2], [r, h / 2], [r * .93, h / 2], [r * .69, -h / 2 + .02], [0, -h / 2 + .02]], 'steel', { color: h_STEEL }), K.ring(r * .98, .008, 'steel', { color: h_STEEL, at: [0, h / 2, 0], rot: [Math.PI / 2, 0, 0] }), K.cyl(.014, .014, .1, 'metal', { color: h_BRASS, at: [0, 0, -r - .01], rot: [Math.PI / 2, 0, 0] }));
  g.wet = K.cyl(r * .9, r * .9, .008, 'plastic', { color: '#2aa2f6', at: [0, h / 2 - .03, 0] }); g.add(g.wet); g.r = r; g.h = h; return g;
};
// a big, soft crumpled ball: rounded flat facets with a few shallow folds. Radius about .11 to .148; it is squeezed to fit the pipe
const h_paper = K => {
  const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const unit = (i, n, j) => { const y = 1 - (i + .5) * 2 / n, a = i * 2.39996 + rnd(i + j) * .7, q = Math.sqrt(1 - y * y); return [q * Math.cos(a), y, q * Math.sin(a)]; };
  const face = Array.from({ length: 24 }, (_, i) => [...unit(i, 24, 0), 1 / (.116 + .026 * rnd(i + 40))]);
  const line = Array.from({ length: 9 }, (_, i) => ({ n: unit(i, 9, 60), m: unit((i * 4 + 2) % 9, 9, 80), o: (rnd(i + 70) - .5) * .9 }));
  const fold = v => { let s = 0; for (let i = 0; i < 9; i++) { const L = line[i], side = v.x * L.m[0] + v.y * L.m[1] + v.z * L.m[2]; if (side <= 0) continue; const e = (v.x * L.n[0] + v.y * L.n[1] + v.z * L.n[2] - L.o + .1 * Math.sin(side * 6 + i)) / .085; s += Math.min(1, side * 3) * Math.exp(-e * e); } return Math.min(1.3, s); };
  const put = v => { const u = v.clone().normalize(); let s = 0; for (let i = 0; i < 24; i++) { const f = face[i], c = u.x * f[0] + u.y * f[1] + u.z * f[2]; if (c > .2) s += Math.pow(c * f[3] * .1, 20); } return u.multiplyScalar(.1 * Math.pow(s, -1 / 20) - .012 * fold(u)); };
  const g = new THREE.SphereGeometry(1, 104, 72), p = g.attributes.position, nm = g.attributes.normal, col = [];
  for (let i = 0; i < p.count; i++) {
    const v = new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i)).normalize(), a = new THREE.Vector3().crossVectors(v, Math.abs(v.y) < .9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0)).normalize(), b = new THREE.Vector3().crossVectors(v, a), e = .03;
    const da = put(v.clone().addScaledVector(a, e)).sub(put(v.clone().addScaledVector(a, -e))), db = put(v.clone().addScaledVector(b, e)).sub(put(v.clone().addScaledVector(b, -e))), n = da.cross(db).normalize(), q = put(v), s = 1 - .24 * Math.min(1, fold(v));
    if (n.dot(v) < 0) n.negate();
    p.setXYZ(i, q.x, q.y, q.z); nm.setXYZ(i, n.x, n.y, n.z); col.push(s, s, Math.min(1, s * 1.03));
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return h_solid(g, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, metalness: 0, vertexColors: true, emissive: '#ffffff', emissiveIntensity: .12 }));
};
// paper = [x, y, turn, z, squeeze]. Here it lies in the collecting box, floating or resting on the floor
const h_lie = box => [-.02, Math.max(.178, box + .045), 2, -.08, 0];
// the hollow under the flap: red shell, pale pocket of air, small bubbles
const h_dome = K => {
  const H = Math.PI / 2, arc = (r, n = 20) => Array.from({ length: n + 1 }, (_, i) => [-r * Math.cos(i * Math.PI / n), -r * Math.sin(i * Math.PI / n)]);
  const beads = K.many(7, K.ball(.0055, 'glow', { color: '#ffffff', mat: { power: 1 } }), () => null); beads.castShadow = false;
  const g = K.group(h_solid(new THREE.SphereGeometry(.082, 26, 12, Math.PI, Math.PI, H, H), K.mat('rubber', h_RED, { rough: .6, double: true })), K.slab([...arc(.083), ...arc(.066).reverse()], .008, 'matte', { color: h_REDCUT, bevel: 0 }),
    K.slab(arc(.064), .004, 'glow', { color: '#bfe9ff', bevel: 0, at: [0, 0, .003], mat: { power: .55 } }), K.ring(.064, .0035, 'glow', { color: '#ffffff', at: [0, 0, .008], rot: [0, 0, Math.PI], arc: Math.PI, mat: { power: .9 } }), K.box(.128, .006, .006, 'glow', { color: '#ffffff', at: [0, -.002, .008], r: .002, mat: { power: .9 } }), beads);
  g.tick = (t, k) => beads.refresh(i => { const a = Math.PI * (.15 + .7 * k.rand(i)), r = .022 + .025 * k.rand(i + 9); return { at: [-r * Math.cos(a) + .006 * Math.sin(t * 2 + i), -r * Math.sin(a) + .006 * Math.sin(t * 2.7 + i * 2), .008], s: .6 + .6 * k.rand(i + 4) }; });
  return g;
};
// sectioned valve, standing on its own axis: inlet chamber below, seat in the middle, plug above
const h_valve = K => {
  const sec = [[.028, 1.95], [.046, 1.95], [.046, 1.985], [.1, 2.0], [.1, 2.186], [.014, 2.186], [.014, 2.17], [.082, 2.17], [.082, 2.095], [.025, 2.095], [.014, 2.075], [.082, 2.075], [.082, 2.014], [.028, 1.995]];
  const face = y => K.box(.162, .058, .004, 'plastic', { color: '#2aa2f6', at: [0, y, -.007], r: 0, cast: false }), out = face(2.126);
  const plug = K.group(K.cyl(.034, .016, .036, 'rubber', { color: '#17191d', at: [0, -.045, 0] }), K.cyl(.009, .009, .1, 'metal', { color: h_BRASS, at: [0, .018, 0] })); plug.position.y = 2.142;
  const g = K.group(h_half([...sec, sec[0]], K.mat('steel', h_STEEL, { double: true })), K.slab(sec, .008, 'matte', { color: K.CUT, bevel: 0 }), K.slab(sec.map(p => [-p[0], p[1]]), .008, 'matte', { color: K.CUT, bevel: 0 }), face(2.045), out, plug,
    K.tube([[.07, 2.13, -.055], [.13, 2.13, -.055], [.158, 2.115, -.055], [.165, 2.07, -.055]], .021, 'steel', { color: h_STEEL }), K.box(.018, .05, .018, 'steel', { color: h_STEEL, at: [.06, 2.2, -.03], r: .004 }), K.cyl(.011, .011, .016, 'metal', { color: h_BRASS, at: [-.08, 2.193, -.03] }));
  g.out = out; g.plug = plug; return g;
};
const h_tap = K => K.group(K.ring(.09, .012, 'metal', { color: h_BRASS, rot: [Math.PI / 2, 0, 0] }), K.box(.17, .012, .02, 'metal', { color: h_BRASS, r: .004 }), K.box(.02, .012, .17, 'metal', { color: h_BRASS, r: .004 }), K.cyl(.022, .022, .03, 'metal', { color: h_BRASS }), K.cyl(.01, .01, .05, 'steel', { color: h_STEEL, at: [0, -.025, 0] }));
// a round magnifier on its own stand, above the bowl: shows a small part large while the whole machine stays in the picture
const h_lens = (K, ...kids) => {
  const H = Math.PI / 2, g = K.group(K.cyl(.42, .42, .02, 'matte', { color: '#c9d8ee', at: [0, 0, -.27], rot: [H, 0, 0] }), K.cyl(.41, .41, .28, 'metal', { color: h_CAST, at: [0, 0, -.14], rot: [H, 0, 0], open: true, cast: false, mat: { double: true } }), K.ring(.41, .02, 'metal', { color: h_BRASS }),
    K.cyl(.015, .015, 1.6, 'steel', { color: h_STEEL, at: [0, -1.2, -.14] }), K.cyl(.06, .07, .03, 'metal', { color: h_CAST, at: [0, -1.985, -.14] }), ...kids);
  g.slide = off => { g.visible = off < .995; g.position.set(.72 + 1.7 * off, 2.0, -.5); return g; }; return g.slide(0);
};

// THE machine. Everything has one size, place and colour; stage says how far it has grown.
const h_machine = (K, k, stage) => {
  const w = K.bench(), o = { world: w, stage }, wat = K.mat('plastic', '#1f9bf5', { rough: .12, opacity: .66, double: true }), white = K.mat('ceramic', '#f4f4f0', { double: true }), red = K.mat('rubber', h_RED, { rough: .6, double: true }), H = Math.PI / 2, cast = 'metal';
  const tube = () => h_tube(wat);
  // bowl and its frame
  o.gBowl = K.group(h_half([...h_OUT.map(p => [p[1], p[0]]), ...h_IN.slice().reverse().map(p => [p[1], p[0]]), [.13, .74]], white), h_sec(K, .74, 1.5, 1), h_sec(K, .74, 1.3, -1), h_sec(K, 1.435, 1.5, -1));
  o.gBowl.children[0].position.x = h_BX; o.plug = h_sec(K, 1.3, 1.435, -1); o.gBowl.add(o.plug);
  const gp = []; for (let i = 0; i <= 20; i++) gp.push([h_tab(h_IN, .79 + .7 * i / 20), .79 + .7 * i / 20]);
  o.gBowl.add(h_clear(K.slab([...gp, ...gp.slice().reverse().map(p => [-p[0], p[1]])], .005, 'glass', { bevel: 0, at: [h_BX, 0, .012], mat: { opacity: .1 } })));
  o.frame = K.group(...[.14, .84].flatMap(x => [K.box(.055, 1.24, .055, cast, { color: h_CAST, at: [x, .62, -.565], r: .012 }), K.box(.1, .05, .52, cast, { color: h_CAST, at: [x, .025, -.59], r: .012 }), K.cyl(.018, .018, .02, 'steel', { color: h_STEEL, at: [x, 1.2, -.53], rot: [H, 0, 0] })]),
    K.box(.8, .055, .05, cast, { color: h_CAST, at: [.49, 1.2, -.545], r: .012 }), K.ring(.492, .018, 'steel', { color: h_STEEL, at: [h_BX, 1.2, 0], rot: [-H, 0, .27], arc: 2.6 }));
  // collecting box
  const gl = (a, b, c, x, y, z) => h_clear(K.box(a, b, c, 'glass', { at: [x, y, z], r: .004, mat: { opacity: .2 } }));
  o.boxW = K.box(1.33, 1, .37, wat, { at: [.06, .1, -.08], r: 0, cast: false }); o.boxW.renderOrder = 2;
  o.gBox = K.group(K.box(1.4, .03, .44, 'steel', { color: h_STEEL, at: [.06, .015, -.08], r: .01 }), gl(1.36, .38, .012, .06, .22, .115), gl(1.36, .38, .012, .06, .22, -.275), gl(.012, .38, .39, -.615, .22, -.08), gl(.012, .38, .39, .735, .22, -.08), o.boxW);
  // drain pipe and everything that runs in it
  o.glassP = h_tube(K.mat('glass', '#dff1f8', { opacity: .24 }), false); o.collar = K.ring(.112, .013, 'plastic', { color: '#c9ced3', at: [.5, .735, 0], rot: [H, 0, 0] }); o.endRing = K.ring(.1, .012, 'plastic', { color: '#c9ced3', rot: [H, 0, 0] });
  o.poolW = tube(); o.flowW = tube(); o.fallW = tube(); o.trick = tube(); o.bub = K.ball(.072, 'plastic', { color: '#eaf8ff', mat: { opacity: .55 } }); o.bub.castShadow = false; o.bub.renderOrder = 3;
  o.streak = K.many(34, K.ball(.011, 'glow', { color: '#dff5ff', mat: { power: .7 } }), () => null); o.streak.castShadow = false;
  // shallow water in the bottom of the bend
  { const B = h_paths(), P = u => h_at(B.bend, u), e = h_pool(h_LOW), cx = P(B.dip / 240)[0], bed = [];
    for (let i = 0; i <= 40; i++) { const u = k.lerp(e[0], e[1], i / 40), A = P(u), T = h_dir(P, u); bed.push([A[0] - T[1] * .086 - cx, (i % 40 ? Math.min(h_LOW - .0005, A[1] + T[0] * .086) : h_LOW) - .454]); }
    o.lowW = K.slab(bed, .11, 'plastic', { color: '#1f9bf5', bevel: 0, cast: false, mat: { rough: .12, opacity: .72 } }); o.lowW.receiveShadow = false; o.lowW.renderOrder = 2; o.lowW.position.set(cx, .454, 0); }
  o.gPipe = K.group(o.glassP, o.collar, o.endRing, o.poolW, o.lowW, o.flowW, o.fallW, o.trick, o.bub, o.streak);
  // bowl water, swirl, paper, smell
  o.bowlW = h_liquid(wat, h_BX, .78, y => h_tab(h_IN, y) - .002, (s, h) => h * Math.sqrt(Math.max(0, 1 - s * s)));
  o.swirl = K.many(26, K.ball(.011, 'glow', { color: '#e6f8ff', mat: { power: .8 } }), () => null); o.paper = h_paper(K); o.rain = tube(); o.rain.position.z = -.03;
  o.smell = K.many(28, K.ball(.029, 'glow', { color: '#2fd01c', mat: { power: .4 } }), () => null); o.smell.castShadow = o.swirl.castShadow = false;
  o.rim = new THREE.InstancedMesh(new THREE.SphereGeometry(.036, 20, 14), new THREE.MeshBasicMaterial({ color: '#0b4a12', side: THREE.BackSide }), 28); o.rim.instanceMatrix = o.smell.instanceMatrix; o.rim.frustumCulled = false;
  // tank
  const wall = (a, b, c, x, y, z) => K.box(a, b, c, white, { at: [x, y, z], r: .008 }), hole = []; for (let i = 0; i <= 20; i++) hole.push([-.5 - .1 * Math.cos(i * Math.PI / 20), .1 * Math.sin(i * Math.PI / 20)]);
  o.tankW = h_liquid(wat.clone(), -.55, 1.62, () => .488, () => .435);
  o.feedG = h_tube(K.mat('glass', '#dff1f8', { opacity: .24 }), false, 50); o.feedG.flow(u => h_at(h_paths().feed, u), .067);
  o.holePlug = K.group(h_disc(.1, .058, white), h_cut(K, .2, .06, 0, 0)); o.holePlug.position.set(-.5, 1.59, 0); o.holePlug.visible = false;
  o.tank = K.group(wall(1.1, .86, .06, -.55, 1.99, -.47), wall(.06, .86, .5, -1.07, 1.99, -.25), wall(.06, .71, .5, -.03, 1.915, -.25), wall(.06, .07, .5, -.03, 2.385, -.25), wall(.06, .1, .38, -.03, 2.31, -.31),
    K.slab([[-1.1, 0], ...hole, [0, 0], [0, .5], [-1.1, .5]], .056, white, { bevel: .002, at: [0, 1.59, 0], rot: [-H, 0, 0] }),
    h_cut(K, .06, .86, -1.07, 1.99), h_cut(K, .06, .71, -.03, 1.915), h_cut(K, .06, .07, -.03, 2.385), h_cut(K, .44, .06, -.82, 1.59), h_cut(K, .34, .06, -.23, 1.59),
    h_clear(K.box(.98, .74, .006, 'glass', { at: [-.55, 1.99, .012], r: 0, mat: { opacity: .1 } })), K.ring(.075, .012, 'plastic', { color: '#c9ced3', at: [-.5, 1.548, 0], rot: [H, 0, 0] }), o.feedG, o.holePlug, o.tankW);
  o.shelf = K.group(...[-.97, -.06].flatMap(x => [K.box(.055, 2.0, .055, cast, { color: h_CAST, at: [x, 1, -.56], r: .012 }), K.box(.06, .035, .54, cast, { color: h_CAST, at: [x, 1.541, -.29], r: .01 }), K.box(.1, .05, .5, cast, { color: h_CAST, at: [x, .025, -.62], r: .012 })]), K.box(.96, .055, .04, cast, { color: h_CAST, at: [-.515, 1.5, -.56], r: .012 }));
  // thick deep-red flap (with its later air dome), hinge, handle, chain
  const fd = h_disc(.135, .05, red); fd.position.set(-.16, .025, 0);
  o.dome = h_dome(K); o.dome.position.set(-.16, 0, 0);
  o.flap = K.group(fd, K.box(.27, .05, .01, 'matte', { color: h_REDCUT, at: [-.16, .025, .002], r: 0 }), K.box(.05, .045, .07, red, { at: [-.015, .025, -.045], r: .006 }), K.ring(.013, .005, 'metal', { color: h_BRASS, at: [-.16, .062, -.04] }), o.dome); o.flap.position.set(-.34, 1.624, 0);
  o.hinge = K.group(K.box(.028, .045, .1, 'steel', { color: h_STEEL, at: [-.318, 1.642, -.055], r: .006 }), K.cyl(.009, .009, .11, 'steel', { color: h_STEEL, at: [-.336, 1.638, -.05], rot: [H, 0, 0] }));
  o.handle = K.group(K.box(.47, .02, .02, 'metal', { color: h_BRASS, at: [-.235, 0, 0], r: .006 }), K.box(.18, .026, .026, 'metal', { color: h_BRASS, at: [.09, 0, 0], r: .008 }), K.box(.13, .05, .1, 'metal', { color: h_BRASS, at: [.21, 0, 0], r: .02 }), K.cyl(.022, .022, .07, 'metal', { color: h_BRASS, rot: [H, 0, 0] }), K.ring(.012, .004, 'metal', { color: h_BRASS, at: [-.47, -.004, 0] })); o.handle.position.set(-.03, 2.31, -.04);
  o.chain = K.many(25, K.ring(.0155, .0045, 'metal', { color: h_BRASS }), () => null);
  // supply pipe (the part below the tank is its own piece), valve, float arm
  o.valve = h_valve(K); o.valve.position.set(-.92, 0, -.33); o.plugV = o.valve.plug; o.vOut = o.valve.out;
  o.post = K.group(K.cyl(.028, .028, 1.53, 'steel', { color: h_STEEL, at: [-.92, .765, -.33] }), K.cyl(.075, .085, .03, cast, { color: h_CAST, at: [-.92, .015, -.33] }));
  o.sup = K.group(o.post, K.cyl(.028, .028, .44, 'steel', { color: h_STEEL, at: [-.92, 1.75, -.33] }), K.cyl(.046, .046, .025, 'steel', { color: h_STEEL, at: [-.92, 1.633, -.33] }), K.cyl(.046, .046, .025, 'steel', { color: h_STEEL, at: [-.92, 1.545, -.33] }), o.valve);
  o.supS = tube(); o.supS.position.z = -.385; o.jet = K.many(16, K.ball(.008, 'glow', { color: '#e6f8ff', mat: { power: .8 } }), () => null); o.jet.castShadow = false;
  o.arm = K.group(K.cyl(.009, .009, .5, 'steel', { color: h_STEEL, at: [.25, 0, 0], rot: [0, 0, H] }), K.box(.085, .016, .02, 'steel', { color: h_STEEL, at: [-.03, 0, 0], r: .005 }), K.ball(.09, 'plastic', { color: '#ff8a1c', at: [.58, 0, 0], mat: { rough: .3 } }), K.ring(.09, .005, 'plastic', { color: '#c9620a', at: [.58, 0, 0], rot: [H, 0, 0] }), K.cyl(.014, .014, .06, 'metal', { color: h_BRASS, rot: [H, 0, 0] }));
  // upright pipe, and the yellow hose that ends inside its open top
  o.ovf = K.group(h_clear(K.cyl(.032, .032, .84, K.mat('glass', '#dff1f8', { opacity: .3 }), { at: [-.2, 1.85, -.1], open: true })), K.ring(.035, .007, 'matte', { color: '#17408c', at: [-.2, 2.265, -.1], rot: [H, 0, 0] }), K.cyl(.045, .045, .022, 'plastic', { color: '#c9ced3', at: [-.2, 1.632, -.1] }), ...[-1, 1].map(s => K.cyl(.0045, .0045, .84, 'matte', { color: '#17408c', at: [-.2 + s * .034, 1.85, -.09] })));
  const hp = [[-.785, 2.14, -.385], [-.765, 2.27, -.385], [-.62, 2.365, -.27], [-.38, 2.375, -.16], [-.225, 2.35, -.105], [-.2, 2.26, -.1], [-.2, 2.12, -.1]];
  o.hoseP = new THREE.CatmullRomCurve3(hp.map(p => new THREE.Vector3(...p)), false, 'catmullrom', .5).getSpacedPoints(60);
  o.hose = K.group(K.tube(hp, .021, 'plastic', { color: '#ffdf12' }), K.cyl(.04, .04, .02, 'steel', { color: h_STEEL, at: [-.2, 2.282, -.1] }));
  // the top-up stream: hose, upright pipe, feed pipe, side of the bowl
  const sm = K.mat('plastic', '#0f7df0', { rough: .12, opacity: .9, double: true }); o.st = [0, 1, 2].map(() => h_tube(sm)); o.st[2].position.z = -.02;
  o.pulse = K.many(8, K.ball(.027, 'plastic', { color: '#1f8ff0' }), () => null); o.sd = K.many(20, K.ball(.009, 'glow', { color: '#f2fbff', mat: { power: .9 } }), () => null); o.sd.castShadow = false;
  o.feedW = tube(); o.inlet = tube(); o.inlet.position.z = -.03;
  o.streakF = K.many(18, K.ball(.011, 'glow', { color: '#dff5ff', mat: { power: .7 } }), () => null);
  o.sys = K.group(o.shelf, o.tank, o.flap, o.hinge, o.handle, o.chain, o.sup, o.supS, o.jet, o.arm, o.ovf, o.hose, ...o.st, o.pulse, o.sd, o.feedW, o.inlet, o.streakF);
  // pouring stand: one turning head carries both the cup and the bucket
  o.cup = h_vessel(K, .075, .15); o.buk = h_vessel(K, .17, .3); o.cup.position.set(-.34, 0, .125); o.buk.position.set(-.34, 0, .22);
  const limb = () => K.box(.36, .035, .03, cast, { color: h_CAST, at: [-.18, 0, 0], r: .01 }), g1 = K.group(limb(), o.cup), g2 = K.group(limb(), o.buk); g2.rotation.y = -2.2;
  o.car = K.group(g1, g2, K.cyl(.05, .05, .07, 'metal', { color: h_BRASS })); o.car.position.set(1.12, 1.86, -.42);
  o.pourC = tube(); o.pourB = tube();
  o.stand = K.group(K.cyl(.026, .026, 1.84, 'steel', { color: h_STEEL, at: [1.12, .92, -.42] }), K.cyl(.12, .13, .035, cast, { color: h_CAST, at: [1.12, .0175, -.42] }), o.car);
  w.put(o.gBowl, o.frame, o.gBox, o.gPipe, o.bowlW, o.swirl, o.paper, o.rain, o.smell, o.rim, o.sys, o.stand, o.pourC, o.pourB);
  o.gPipe.visible = o.gBox.visible = stage >= 2; o.stand.visible = stage >= 2 && stage <= 5 || stage === 99; o.sys.visible = stage >= 5; o.dome.visible = stage >= 6; o.sup.visible = stage >= 7; o.arm.visible = stage >= 8; o.ovf.visible = o.hose.visible = stage >= 9;
  return o;
};

const h_run = (q, on, P, u0, u1, speed, r, t, k) => { q.visible = !!on; if (on) q.refresh(i => { const u = u0 + (u1 - u0) * ((k.rand(i) + t * speed) % 1), A = P(u), a = k.rand(i + 40) * 6.283, d = r * Math.sqrt(k.rand(i + 80)), T = h_dir(P, u); return { at: [A[0] - T[1] * Math.cos(a) * d, A[1] + T[0] * Math.cos(a) * d, Math.sin(a) * d], s: .6 + k.rand(i + 9) * .8 }; }); };
// the stream leaves the lip, curves toward the bowl and ends just under the water
const h_pour = (q, v, st, bowl, z0, x1, z1) => {
  const [a, u0, u1] = st; v.rotation.z = a; v.wet.visible = a < .45 && u0 <= 0; const lx = .78 - v.r * Math.cos(a) - v.h / 2 * Math.sin(a), ly = 1.86 - v.r * Math.sin(a) + v.h / 2 * Math.cos(a), L = Math.max(.8, bowl) - .03;
  q.flow(u => [lx + .03 + (x1 - lx - .03) * u, ly + .02 + (L - ly - .02) * Math.pow(u, 1.7), z0 + (z1 - z0) * u], a > .8 ? v.r * .36 : 0, u0, u1);
};
// one state in, every moving part placed. cx: where a poured stream lands, to the right of the floating paper
const h_set = (o, k, K, t, q) => {
  const s = { m: 1, bowl: 0, pool: 0, flow: null, tank: 0, handle: 0, flap: 0, float: false, chain: o.stage >= 5 ? 1 : 0, open: 0, hinged: o.stage >= 8, armOff: [0, 0], hose: 0, feed: null, swirl: 0, paper: null, trick: null, box: .1, cup: [0, 0, 0], buk: [0, 0, 0], cx: .64, car: 0, rain: null, amp: .003, tamp: .003, age: 1, fed: o.stage >= 5, clear: .5, ...q }, B = h_paths();
  const P = s.m >= 1 ? u => h_at(B.bend, u) : u => { const a = h_at(B.straight, u), b = h_at(B.bend, u); return [k.lerp(a[0], b[0], s.m), k.lerp(a[1], b[1], s.m)]; }, F = u => h_at(B.feed, u);
  // drain
  o.glassP.flow(P, .1); const E = P(1); o.endRing.position.set(E[0], E[1], 0); o.plug.visible = !s.fed;
  const pl = s.pool > 0 && s.m >= 1 ? h_pool(Math.min(s.pool, 1.028)) : null, lr = (s.pool - .454) / (h_LOW - .454), low = s.m >= 1 && s.pool > 0 && lr > .04 && s.pool <= .635;
  o.lowW.visible = low; if (low) o.lowW.scale.set(lr < 1 ? Math.sqrt(lr) : 1 + .25 * (lr - 1), lr, 1);
  if (pl && !low) o.poolW.flow(P, h_WR, pl[0], pl[1], Math.min(s.pool, 1.028)); else o.poolW.visible = false;
  const fl = s.flow; if (fl) o.flowW.flow(P, h_WR, fl[0], fl[1]); else o.flowW.visible = false;
  h_run(o.streak, fl && fl[1] - fl[0] > .02, P, fl ? fl[0] : 0, fl ? fl[1] : 1, .9, .07, t, k);
  if (fl && fl[1] > .985) o.fallW.flow(u => [E[0], k.lerp(E[1] + .02, s.box, u)], .078); else o.fallW.visible = false;
  o.bub.visible = !!fl && fl[0] > .02 && fl[0] < .97; if (o.bub.visible) { const b = P(fl[0]); o.bub.position.set(b[0], b[1], 0); }
  if (s.trick) o.trick.flow(u => h_at(B.lip, u), .015, s.trick[0], s.trick[1]); else o.trick.visible = false;
  o.boxW.scale.y = Math.max(.002, s.box - .03); o.boxW.position.y = .03 + o.boxW.scale.y / 2;
  // bowl
  o.bowlW.level(s.bowl, t, s.amp + s.swirl * .004, s.swirl * .07);
  o.swirl.visible = s.swirl > .02 && s.bowl > .82; if (o.swirl.visible) { const h = h_tab(h_IN, s.bowl); o.swirl.refresh(i => { const f = (k.rand(i) + t * .55) % 1, r = h * (.95 - .85 * f), a = k.rand(i + 30) * 6.283 + t * 5 + f * 6; return { at: [h_BX + r * .92 * Math.cos(a), s.bowl + .008 - s.swirl * .06 * Math.exp(-Math.pow(r / h, 2) * 9), -h * .42 + r * .38 * Math.sin(a)], s: [2.2 * s.swirl, .5 * s.swirl, s.swirl] }; }); }
  o.paper.visible = !!s.paper; if (s.paper) { o.paper.position.set(s.paper[0], s.paper[1], s.paper[3] ?? -.16); o.paper.rotation.set(s.paper[2] * .7, s.paper[2] * .4, s.paper[2]); o.paper.scale.setScalar(1 - .44 * k.clamp(s.paper[4] || 0)); }
  if (s.rain) o.rain.flow(u => [.5, k.lerp(3.6, s.rain[3], u)], s.rain[2], s.rain[0], s.rain[1]); else o.rain.visible = false;
  // tank, handle, chain and flap: the handle pulls the chain, the chain or the air lifts the flap
  o.tankW.level(s.tank, t, s.tamp); o.tankW.material.opacity = s.clear; o.handle.rotation.z = -s.handle; if (o.stage >= 6) o.dome.tick(t, k);
  const taut = Math.asin(k.clamp(.47 * Math.sin(Math.max(0, s.handle)) / .16, 0, .87)), up = s.float ? Math.asin(k.clamp((s.tank - 1.655) / .16, 0, .87)) : 0, th = Math.max(taut, up, s.flap); o.flap.rotation.z = -th;
  const A = [-.03 - .47 * Math.cos(s.handle), 2.306 + .47 * Math.sin(s.handle)], D = [-.34 - .16 * Math.cos(th) + .062 * Math.sin(th), 1.624 + .16 * Math.sin(th) + .062 * Math.cos(th)], dist = Math.hypot(A[0] - D[0], A[1] - D[1]), sag = Math.sqrt(Math.max(0, .62 * .62 - dist * dist)) * .42;
  o.chain.visible = s.chain > 0; if (s.chain > 0) { const cp = f => [k.lerp(A[0], D[0], f) - sag * Math.sin(Math.PI * f), k.lerp(A[1], D[1], f)]; o.chain.refresh(i => { const f = i / 24; if (f > s.chain) return null; const p = cp(f), a = cp(Math.max(0, f - .02)), b = cp(Math.min(1, f + .02)); return { at: [p[0], p[1], -.04], rot: [0, i % 2 * 1.5708, Math.atan2(b[1] - a[1], b[0] - a[0]) + 1.5708], s: [.8, 1.12, 1] }; }); }
  // float arm drives the valve plug
  const an = Math.asin(k.clamp((Math.max(1.722, s.tank + .01) - 2.21) / .58, -1, 0)); o.arm.rotation.z = an; o.arm.position.set(-.86 + s.armOff[0], 2.21 + s.armOff[1], -.33);
  const lift = s.hinged ? Math.min(.045, .09 * Math.max(0, -Math.sin(an))) : s.open * .045; o.plugV.position.y = 2.142 + lift;
  const run = o.sup.visible ? k.clamp(lift / .02) : 0, lo = Math.max(1.64, Math.min(s.tank, 1.95)); o.vOut.visible = o.jet.visible = run > .03;
  o.supS.flow(u => [-.755, k.lerp(2.085, lo, u)], .02 * run); if (run > .03) o.jet.refresh(i => ({ at: [-.755 + (k.rand(i + 9) - .5) * .03, k.lerp(2.07, lo, (k.rand(i) + t * 1.3) % 1), -.362], s: run * (.6 + k.rand(i + 4) * .7) }));
  // hose, then upright pipe, then feed pipe, then down the side of the bowl into the water
  const hv = s.hose > 0 && run > .05, p = hv ? 4 * k.clamp(s.hose) : 0, by = Math.max(.8, s.bowl);
  o.pulse.visible = hv; if (hv) o.pulse.refresh(i => { const f = (i / 8 + t * .7) % 1; if (f > p) return null; const c = o.hoseP[Math.min(60, Math.floor(f * 60))]; return { at: [c.x, c.y, c.z], s: Math.min(1, f * 10, (1 - f) * 10) }; });
  o.st[0].flow(u => [-.2, k.lerp(2.12, 1.38, u), k.lerp(-.1, -.02, k.clamp((u - .82) / .18))], .021 * run, 0, k.clamp(p - 1)); o.st[1].flow(u => { const c = F(.6 + .4 * u); return [c[0], c[1] - .035, -.01]; }, .024 * run, 0, k.clamp(p - 2));
  o.st[2].flow(u => { const y = k.lerp(1.335, by - .02, u); return [Math.max(.07 + .1 * u, h_BX - h_tab(h_IN, y) + .03), y]; }, .025 * run, 0, k.clamp(p - 3));
  o.sd.visible = p > 1; if (p > 1) o.sd.refresh(i => { const f = (k.rand(i) + t * 1.4) % 1; return f > p - 1 ? null : { at: [-.2 + (k.rand(i + 5) - .5) * .03, k.lerp(2.1, 1.44, f), -.074], s: [.7, 1.8, .7] }; });
  if (s.feed) o.feedW.flow(F, .056, s.feed[0], s.feed[1]); else o.feedW.visible = false; h_run(o.streakF, s.feed && s.feed[1] - s.feed[0] > .05, F, s.feed ? s.feed[0] : 0, s.feed ? s.feed[1] : 1, 1.6, .042, t, k);
  const big = s.feed && s.feed[1] > .97 && s.feed[0] < .9; o.inlet.flow(u => { const y = k.lerp(1.36, by, u); return [Math.max(.07 + .1 * u, h_BX - h_tab(h_IN, y) + .02), y]; }, big ? .034 : 0);
  // pouring stand
  o.car.rotation.y = s.car; h_pour(o.pourC, o.cup, s.cup, s.bowl, -.295, s.cx, -.06); h_pour(o.pourB, o.buk, s.buk, s.bowl, -.2, s.cx, -.11);
  // smell
  o.smell.visible = o.rim.visible = s.smell !== undefined; if (o.smell.visible) { const seal = pl && s.pool > .635 ? pl[1] : fl && fl[1] - fl[0] > .3 ? fl[1] : -1, dip = B.dip / 240, leak = s.pool > 0 && s.pool <= .635;
    o.smell.refresh(i => { const l = (t - s.smell) * .32 - i / 28; if (l < 0) return null; const f = l % 1, j = i + Math.floor(l) * 28, a = k.rand(j) - .5, b = k.rand(j + 99) - .5; let u = 1 - f / .6, fade = Math.min(1, f * 14, (1 - f) * 8);
      if (seal >= 0) { if (u < seal - .25) fade *= 1 - k.clamp(s.age); else if (u < seal + .03) { fade *= k.clamp((u - seal + .25) / .12); u = seal + .03 + k.rand(j + 7) * .06; } } if (fade <= .01) return null;
      if (u >= 0) { const p2 = P(u), T = h_dir(P, u), g = leak ? Math.exp(-Math.pow((u - dip) / .09, 2)) : 0, n = k.lerp(a * .11 + .012 * Math.sin(t * 3 + i), -.066, g); return { at: [p2[0] - T[1] * n, p2[1] + T[0] * n, b * .09 * (1 - g * .6)], s: fade * (1 - g * .25) }; }
      const g = (f - .6) / .4; return { at: [.5 + a * (.1 + .75 * g) + .03 * g * Math.sin(t * 2 + i), .79 + g * 1.2, -.03 - .22 * g + b * .25 * g], s: fade }; }); }
  return { P, th, an, run };
};
// a whole flush. T = [rush starts, bowl high, bend full, bowl empty, column gone, settled]
const h_flush = (k, x, T, box = .16, top = 1.36) => {
  const B = h_paths(), end = h_pool(h_REST)[1], fall = k.prog(x, T[2], T[3], u => u * u * (3 - 2 * u)), c = k.prog(x, T[3], T[4], k.linear), out = T[3] + (T[4] - T[3]) * .3, sl = k.prog(x, T[3] - (T[3] - T[2]) * .28, out, k.in), sink = k.prog(x, T[2], T[3] - (T[3] - T[2]) * .28, k.inOut);
  const bowl = x < T[0] ? h_REST : x < T[2] ? k.lerp(h_REST, top, k.prog(x, T[0], T[1], k.out)) : k.lerp(top, .77, fall), sw = k.prog(x, T[1], T[2]) * (1 - k.prog(x, T[3] - .2, T[3]));
  // the paper floats, circles, is squeezed into the throat, runs through the bend, drops out and opens again in the box
  let paper;
  if (sl <= 0) { const a = 2.45 + x * 5 * sw, r = .13 * (1 - sink), y = k.lerp(bowl + .05, Math.max(.785, bowl - .16), sink); paper = [h_BX + r * Math.cos(a), y, 1 + sw * x * 2, k.lerp(-.16, 0, sink), k.clamp((.98 - y) / .14)]; }
  else if (sl < 1) { const p = h_at(B.bend, sl); paper = [p[0], p[1], 1 + x * 4, 0, 1]; }
  else { const e = h_lie(box), g1 = k.prog(x, out, out + .17, k.linear), g2 = k.prog(x, out + .17, out + .55, k.inOut); paper = [k.lerp(-.35, e[0], g2), k.lerp(k.lerp(.36, .19, g1), e[1], g2 * g2 * g2), k.lerp(1 + out * 4, e[2], k.prog(x, out, out + .55, k.out)), k.lerp(0, e[3], g2), 1 - .5 * g1 - .5 * g2]; }
  return { bowl, pool: x < T[0] ? h_REST : c > .4 ? k.lerp(.47, h_LOW, k.prog(x, k.lerp(T[3], T[4], .4), T[5], k.out)) : 0, flow: x >= T[0] && c < 1 ? [c, k.lerp(end, 1, k.prog(x, T[0], T[2]))] : null, swirl: sw, paper, box: k.lerp(.1, box, k.prog(x, T[2], T[4])) };
};
// one unbroken camera move through keys [time, camera, look]
const h_fly = (K, k, t, C) => { let i = 0; while (i < C.length - 2 && t >= C[i + 1][0]) i++; const e = k.clamp((t - C[i][0]) / (C[i + 1][0] - C[i][0])); K.shot(C[i][1], C[i + 1][1], C[i][2], C[i + 1][2], e * e * (3 - 2 * e), { t, fov: 42 }); };
// where the whole toilet, tank and bowl, sits in the middle of the frame
const h_MID = [-.035, 1.17, -.1];
const h_press = (k, t, a, b, c, e) => .3 * k.prog(t, a, b) * (1 - k.prog(t, c, e, k.spring));

window.SCENES = [
  // 1 the finished machine in full flush, a cup, a bucket, then stripped back to the bowl
  { build(K, k) { return h_machine(K, k, 99); },
    draw(o, t, d, k, K) {
      const T0 = [-1.2, -.8, -.4, 1.3, 1.75, 2.0], T = [6.0, 6.4, 6.75, 7.5, 7.9, 8.2], L = k.lerp(h_LOW, h_REST, k.prog(t, 2.0, 3.0, k.linear)), cup = k.prog(t, 3.5, 4, k.out) * (1 - k.prog(t, 4.3, 5.1));
      const box = .12 + .05 * k.prog(t, 0, 1.75) + .05 * k.prog(t, 6.75, 7.9), rest = h_lie(box), tank = t < 1.45 ? k.lerp(1.97, h_EMPTY, k.prog(t, 0, 1.4, k.linear)) : k.lerp(h_EMPTY, h_FULL, k.prog(t, 1.5, 3.1, k.linear));
      const s = t < 2 ? h_flush(k, t, T0, .17) : t < 6 ? { bowl: L > .79 ? L + cup * .02 : 0, pool: L, paper: rest } : { ...h_flush(k, t, T), paper: rest };
      h_set(o, k, K, t, { ...s, box, tank, tamp: .003 + .003 * (1 - k.prog(t, 2.6, 3.6)), float: t < 1.5, feed: t < 1.6 ? [k.prog(t, 1.2, 1.55, k.in), 1] : null, hose: t > 1.5 && t < 3.2 ? k.prog(t, 1.5, 2.05, k.linear) : 0,
        cup: [1.75 * k.prog(t, 2.95, 3.5) * (1 - k.prog(t, 4.2, 4.7)), k.prog(t, 4.0, 4.4), k.prog(t, 3.3, 3.6, k.in)], car: 2.2 * k.prog(t, 4.75, 5.5), buk: [1.95 * k.prog(t, 5.5, 6.0) * (1 - k.prog(t, 7.1, 7.8)), k.prog(t, 6.4, 6.8), k.prog(t, 5.8, 6.05, k.in)], trick: t > 3.8 && t < 5.5 ? [k.prog(t, 4.8, 5.4), k.prog(t, 3.8, 4.3, k.in)] : null, amp: .003 + .006 * cup, fed: t < 8.86 });
      // the stand glides in once the first flush is over; at the end stand, tank and pipe leave one after another around the bowl
      const a = k.prog(t, 8.05, 9.2, k.in), b = k.prog(t, 8.4, 9.8, k.in), x = -3.4 * k.prog(t, 9.3, 10.25, k.in), z = .6 * k.prog(t, 9.0, 9.4);
      o.stand.visible = t > 2.05; o.stand.position.x = 1.9 * (1 - k.prog(t, 2.1, 2.9, k.out)) + 2.6 * a;
      o.sys.position.set(-3.8 * b, 0, 0); o.gPipe.position.set(x, -.05 * k.prog(t, 8.85, 9.05), z); o.gBox.position.set(x, 0, z); if (t > 8) { o.paper.position.x += x; o.paper.position.z += z; }
      h_fly(K, k, t, [[0, [.3, 1.85, 6.2], h_MID], [2.05, [.1, 1.85, 6.02], h_MID], [2.95, [.4, 2.05, 6.85], [.2, 1.12, -.1]], [8.0, [.25, 1.95, 6.65], [.2, 1.12, -.1]], [9.2, [.32, 1.85, 6.45], [.24, 1.05, -.1]], [10.4, [.61, 1.5, 4.32], [.5, .82, -.1]], [d, [.62, 1.5, 4.3], [.5, .82, -.1]]]);
      if (t > 3.3 && t < 4.8) K.label('CUP', [.8, 1.9, -.25], { p: k.prog(t, 3.35, 3.6), dx: -60, dy: -170 }); if (t > 5.8 && t < 7.4) K.label('BUCKET', [.78, 1.95, -.1], { p: k.prog(t, 5.85, 6.1), dx: -60, dy: -170 });
    } },
  // 2 bowl and straight pipe
  { build(K, k) {
      const o = h_machine(K, k, 2);
      o.drops = K.spray({ n: 70, from: j => [.5 + (k.rand(j + 3) - .5) * .09, .76, (k.rand(j + 8) - .5) * .09], dir: [0, -1.2, 0], spread: .1, life: .4, size: .016, kind: 'water', floor: .12 });
      o.splash = K.spray({ n: 60, from: j => [.5 + (k.rand(j + 3) - .5) * .08, .15, 0], dir: [0, 1.2, 0], spread: .35, life: .3, size: .014, kind: 'water', floor: .1 });
      o.world.put(o.drops, o.splash); return o; },
    draw(o, t, d, k, K) {
      // cup tips, water and paper fall into the bowl, down the pipe and into the box
      const a = 1.72 * k.prog(t, 2.1, 2.65) * (1 - k.prog(t, 3.85, 4.5)), sx = 2.4 * (1 - k.prog(t, .95, 1.95, k.out)), wet = k.prog(t, 2.7, 2.95) * (1 - k.prog(t, 3.75, 4.1)), bx = .06 + .1 * k.prog(t, 2.95, 4.05);
      const q1 = k.prog(t, 2.6, 2.92, k.in), q2 = k.prog(t, 2.92, 3.32, k.in), q3 = k.prog(t, 3.32, 3.8, k.out), mx = .78 - .14 * Math.sin(a) + sx, my = 1.86 + .14 * Math.cos(a), py = k.lerp(.96, .2, q2), side = Math.min(1, q2 * 4);
      // squeezed on the cup and in the pipe, open again in the box
      const paper = t < 2.92 ? [k.lerp(mx, .5, q1), k.lerp(my, .96, q1), 1 + 3 * q1, k.lerp(-.295, -.1, q1), .7 - .4 * q1] : [k.lerp(.5, .21, q3), k.lerp(py, Math.max(.178, bx + .045), q3), 4 + 3 * q2 + q3, k.lerp(k.lerp(-.1, 0, side), -.08, q3), (py > .37 ? k.lerp(.3, 1, k.clamp((.96 - py) / .13)) : k.lerp(1, .5, k.clamp((.37 - py) / .17))) * (1 - q3)];
      h_set(o, k, K, t, { m: 0, box: bx, bowl: .78 + .13 * wet, swirl: .4 * wet, amp: .003 + .008 * wet, paper, cx: .54, cup: [a, k.prog(t, 3.55, 3.85), k.prog(t, 2.5, 2.75, k.in)], smell: 4.0 });
      o.stand.position.x = sx;
      if (t > 2.75 && t < 4.1) o.rain.flow(u => [.5 + .012 * Math.sin(u * 9 - t * 16), k.lerp(.83, bx, u)], .036 + .005 * Math.sin(t * 19), k.prog(t, 3.75, 4.08, k.in), k.prog(t, 2.75, 2.98, k.in));
      o.drops.tick(t - 2.8, 1.35); o.splash.tick(t - 2.95, 1.2);
      o.gBox.position.set(3 * (1 - k.prog(t, .1, .85, k.out)), 0, 0); o.gPipe.visible = t > .75;
      const g = k.prog(t, .8, 1.48, k.out); o.gPipe.position.set(1.6 * (1 - g), -.31 * (1 - k.prog(t, 1.5, 1.95)) + .75 * (1 - g), 1.1 * (1 - g));
      // starts on the last view of scene 1 and opens until box, bowl and stand all stand clear of the edges
      h_fly(K, k, t, [[0, [.62, 1.5, 4.3], [.5, .82, -.1]], [.8, [.55, 1.52, 5.78], [.33, .82, -.1]], [3.6, [.4, 1.5, 5.62], [.33, .82, -.1]], [d, [.22, 1.42, 5.72], [.33, .82, -.1]]]);
      if (t > .5 && t < 1.4) K.label('BOWL', [.95, 1.35, 0], { p: k.prog(t, .6, .85), dx: 0, dy: -170 }); if (t > 1.5 && t < 2.5) K.label('PIPE', [.6, .58, .02], { p: k.prog(t, 1.55, 1.8), dx: 200, dy: -20 }); if (t > 4.2) K.label('SMELL', [.55, .6, .05], { p: k.prog(t, 4.3, 4.6), dx: 230, dy: 20 });
    } },
  // 3 the bend holds water
  { build(K, k) { return h_machine(K, k, 3); },
    draw(o, t, d, k, K) {
      const L = k.lerp(.46, h_REST, k.prog(t, 2.4, 3.55, k.inOut)), cup = k.prog(t, 6.6, 7.2, k.out) * (1 - k.prog(t, 8.4, 9.4)), lev = L + .02 * cup, one = t < 5;
      const a = one ? 1.72 * k.prog(t, 1.8, 2.3) * (1 - k.prog(t, 3.6, 4.2)) : 1.72 * k.prog(t, 6.0, 6.6) * (1 - k.prog(t, 8.2, 8.9)), u0 = one ? k.prog(t, 3.3, 3.6) : k.prog(t, 7.9, 8.3), u1 = one ? k.prog(t, 2.15, 2.4, k.in) : k.prog(t, 6.45, 6.75, k.in);
      // the paper lands in the narrow bottom, then the rising water lifts it to its floating place on the left
      const pf = k.prog(t, 2.28, 2.72, k.in), py = Math.max(.94, lev + .05), up = k.prog(py, .94, 1.07), bob = t > 2.72 ? .025 * Math.exp(-(t - 2.72) * 5) * Math.abs(Math.sin((t - 2.72) * 11)) : 0, px = k.lerp(.5, .4, up) + .012 * Math.sin(t * 1.1) * up * (1 - k.prog(t, d - 1, d));
      h_set(o, k, K, t, { m: k.prog(t, .45, 1.75), pool: t > 2.4 ? L : 0, bowl: t > 2.4 ? lev : 0, amp: .003 + .004 * cup, box: .16 + .01 * k.prog(t, 7.4, 9.2), smell: 2.7, cx: one ? .54 : .64,
        paper: [k.lerp(.78 - .14 * Math.sin(a), px, pf), k.lerp(1.86 + .14 * Math.cos(a), py + bob, pf), 1 + .13 * Math.sin(t * 1.6) * pf, k.lerp(-.295, k.lerp(-.03, -.16, up), pf), .7 * (1 - pf)],
        cup: [a, u0, u1], trick: t > 7.2 && t < 9.6 ? [k.prog(t, 8.7, 9.5), k.prog(t, 7.2, 7.8, k.in)] : null });
      h_fly(K, k, t, [[0, [.55, 1.5, 5.75], [.33, .82, -.1]], [3.9, [.22, 1.42, 5.62], [.33, .82, -.1]], [7.4, [.45, 1.55, 5.62], [.33, .82, -.1]], [d, [.55, 1.5, 5.75], [.33, .82, -.1]]]);
      if (t > 1.3 && t < 2.6) K.label('HUMP', [-.18, 1.2, 0], { p: k.prog(t, 1.6, 1.85), dx: 0, dy: -170 }); if (t > 4.1 && t < 5.8) K.label('SMELL', [-.35, .85, .08], { p: k.prog(t, 4.2, 4.45), dx: 10, dy: -350 });
      if (t > 7.7 && t < 9.4) K.label('TRICKLE', [-.33, .7, .08], { p: k.prog(t, 7.8, 8.05), dx: 20, dy: -430 }); if (t > 9.5) K.label('PAPER', [.4, 1.11, -.05], { p: k.prog(t, 9.6, 9.85), dx: -130, dy: -360 });
    } },
  // 4 the siphon
  { build(K, k) { return h_machine(K, k, 3); },
    draw(o, t, d, k, K) {
      const T = [1.05, 1.9, 4.3, 7.2, 8.5, 8.9], f = h_flush(k, t, T, .28); f.box = k.lerp(.17, .28, k.prog(t, 4.2, 8.5));
      h_set(o, k, K, t, { ...f, car: 2.2 * k.prog(t, 0, .65), buk: [1.95 * k.prog(t, .6, 1.15) * (1 - k.prog(t, 2.6, 3.4)), k.prog(t, 1.6, 2.2), k.prog(t, .9, 1.15, k.in)], amp: .003 + .012 * k.prog(t, 1.05, 1.4) * (1 - k.prog(t, 1.8, 3.2)), smell: t < 1.2 ? -4 : undefined });
      // far enough back that the box on the left and the cup on the right both stay clear of the edges
      h_fly(K, k, t, [[0, [.6, 1.55, 6.15], [.4, .84, -.1]], [3.6, [.45, 1.5, 6.0], [.4, .84, -.1]], [7.1, [.25, 1.42, 6.02], [.4, .84, -.1]], [d, [.5, 1.5, 6.12], [.4, .84, -.1]]]);
      if (t > 4.4 && t < 7.0) { K.arrow([-.35, .98, .12], [-.35, .56, .12], k.prog(t, 4.45, 4.75)); K.label('SIPHON', [-.18, 1.17, .05], { p: k.prog(t, 4.4, 4.6), dx: -30, dy: -200 }); }
      if (t > 7.25 && t < 8.3) K.label('AIR', [.3, .55, .08], { p: k.prog(t, 7.3, 7.5), dx: 250, dy: 90 });
    } },
  // 5 the bucket becomes a tank with a flap that shuts too soon
  { build(K, k) { const o = h_machine(K, k, 5); o.fly = h_vessel(K, .17, .3); o.world.put(o.fly); return o; },
    draw(o, t, d, k, K) {
      const phi = h_press(k, t, 6.7, 7.2, 9.4, 9.8), drop = k.prog(t, 10.35, 10.75, k.in), run1 = k.prog(t, 4.0, 4.4) * (1 - k.prog(t, 5.5, 5.9)), run2 = k.prog(t, 7.1, 7.8) * (1 - k.prog(t, 10.8, 12.0));
      const flap = t < 5.6 ? .95 * (1 - k.prog(t, 5.2, 5.6, k.in)) : t > 7.2 ? 1.04 * (1 - drop) : 0, tank = t < 6.9 ? k.lerp(h_FULL, 2.1, k.prog(t, 3.9, 5.6, k.linear)) : k.lerp(2.1, 1.86, k.prog(t, 7.0, 10.75, k.linear)), sw = Math.max(run1 * .35, run2 * .6), lev = h_REST + .03 * run1 + .1 * run2;
      const feed = t > 3.9 && t < 6.1 ? [k.prog(t, 5.6, 6.0, k.in), k.prog(t, 3.9, 4.3, k.in)] : t > 6.95 && t < 11.3 ? [k.prog(t, 10.75, 11.2, k.in), k.prog(t, 6.95, 7.4, k.in)] : null, big = k.prog(t, 2.75, 3.4, k.out), hx = k.prog(t, 5.6, 6.3, k.out);
      h_set(o, k, K, t, { bowl: lev, pool: h_REST, box: .14 + .03 * run2, tank, handle: phi, flap, chain: k.prog(t, 6.2, 6.6), feed, swirl: sw, car: 2.2, fed: big > .97, tamp: .004, trick: t > 4.4 && t < 6.6 ? [k.prog(t, 6.0, 6.5), k.prog(t, 4.4, 4.9)] : t > 7.6 && t < 12.6 ? [k.prog(t, 11.9, 12.5), k.prog(t, 7.6, 8.1)] : null, paper: [.5 + .075 * Math.cos(t * .5 + 2.4 * k.prog(t, 7.4, 12, k.linear)), lev + .05, 1 + .12 * Math.sin(t * 1.7) + 1.5 * k.prog(t, 7.4, 12), -.16, 0] });
      const g = k.prog(t, .4, 1.5), h = k.prog(t, 1.4, 2.65); o.buk.visible = false; o.fly.visible = big < .6; o.fly.position.set(k.lerp(.78, -.55, h), 1.86 + .42 * g - .5 * k.prog(t, 2.2, 2.75) + .015 * Math.sin(t * 3), k.lerp(-.2, -.25, h)); o.fly.scale.setScalar(1 + big * 1.2); o.fly.wet.visible = true;
      o.shelf.position.x = -2.4 * (1 - k.prog(t, 1.62, 2.4, k.out)); o.tank.visible = t > 2.75; const sc = k.lerp(.3, 1, big); o.tank.scale.setScalar(sc); o.tank.position.set(-.55 * (1 - sc), 1.56 * (1 - sc), -.25 * (1 - sc));
      const hp = Math.max(.001, 1 - k.prog(t, 3.75, 4.2)); o.holePlug.scale.set(hp, 1, hp); o.holePlug.visible = hp > .01; o.stand.position.x = 2.4 * k.prog(t, 1.5, 2.6, k.in);
      o.flap.visible = o.hinge.visible = t > 4.45; const fy = 1.1 * (1 - k.prog(t, 4.5, 5.15, k.out)); o.flap.position.y = 1.624 + fy; o.hinge.position.y = fy; o.handle.visible = t > 5.6; o.handle.position.set(-.03 + 1.6 * (1 - hx), 2.31, -.04);
      h_fly(K, k, t, [[0, [.55, 1.9, 6.75], [.2, 1.12, -.1]], [1.4, [.45, 1.9, 6.7], [.2, 1.12, -.1]], [3.3, [.2, 1.95, 6.1], h_MID], [6.7, [-.35, 2.05, 5.95], h_MID], [10.3, [.35, 1.95, 5.95], h_MID], [d, [.5, 1.85, 6.1], h_MID]]);
      if (t > 3.8 && t < 4.75) K.label('HOLE', [-.5, 1.6, .02], { p: k.prog(t, 3.85, 4.1), dx: -70, dy: 195 }); if (t > 5.2 && t < 6.6) K.label('FLAP', [-.5, 1.65, .02], { p: k.prog(t, 5.3, 5.55), dx: -70, dy: 210 }); if (t > 7.0 && t < 8.6) K.label('HANDLE', [.18, 2.29, 0], { p: k.prog(t, 7.1, 7.35), dx: 170, dy: -90 }); if (t > 10.5 && t < 12) K.label('SHUT', [-.5, 1.65, .02], { p: k.prog(t, 10.7, 10.9), dx: -70, dy: 210 });
    } },
  // 6 trapped air holds the flap open; the magnifier shows the air pocket
  { build(K, k) {
      const o = h_machine(K, k, 6), seg = Array.from({ length: 31 }, (_, i) => { const a = -.05 + (Math.PI + .1) * i / 30; return [.4 * Math.cos(a), .4 * Math.sin(a)]; });
      const fd = h_disc(.31, .115, K.mat('rubber', h_RED, { rough: .6, double: true })); fd.position.y = .0375; o.ld = h_dome(K); o.ld.position.y = -.02;
      const water = K.slab(seg, .01, 'plastic', { color: '#1f9bf5', bevel: 0, cast: false, at: [0, 0, -.2], mat: { rough: .12, opacity: .6 } });
      o.lens = h_lens(K, water, fd, K.box(.62, .115, .012, 'matte', { color: h_REDCUT, at: [0, .0375, .004], r: 0 }), ...[-1, 1].map(s => K.box(.1, .14, .1, 'matte', { color: K.CUT, at: [s * .3, -.092, -.045], r: .004 })), K.ring(.035, .013, 'metal', { color: h_BRASS, at: [0, .125, -.06] }), o.ld);
      o.world.put(o.lens); return o; },
    draw(o, t, d, k, K) {
      const tank = t < 6.1 ? k.lerp(h_FULL, 1.81, k.prog(t, 1.85, 6.1, k.linear)) : k.lerp(1.81, h_EMPTY, k.prog(t, 6.1, 7.2, k.linear)), f = h_flush(k, t, [2.0, 2.65, 5.0, 7.3, 7.8, 8.2], .24); f.box = k.lerp(.14, .24, k.prog(t, 5, 8));
      h_set(o, k, K, t, { ...f, tank, tamp: .004, handle: h_press(k, t, 1.65, 2.0, 2.25, 2.65), float: t > 2.0, feed: t > 1.8 && t < 7.7 ? [k.prog(t, 7.15, 7.6, k.in), k.prog(t, 1.8, 2.15, k.in)] : null });
      const g = Math.max(.01, k.prog(t, .2, .8, k.out)); o.dome.visible = o.ld.visible = g > .02; o.dome.scale.setScalar(g); o.ld.scale.setScalar(2.5 * g); o.ld.tick(t, k); o.lens.slide(k.prog(t, 1.6, 2.2, k.in));
      h_fly(K, k, t, [[0, [.3, 1.95, 6.05], h_MID], [2.3, [.1, 2.0, 5.95], h_MID], [6.3, [-.45, 2.0, 5.9], h_MID], [d, [-.1, 1.9, 6.0], h_MID]]);
      if (t > .65 && t < 1.65) K.label('AIR', [.72, 1.9, -.48], { p: k.prog(t, .75, .95), dx: -10, dy: -275 }); if (t > 2.4 && t < 4.6) K.label('FLOATS', [-.42, 1.76, .02], { p: k.prog(t, 2.55, 2.8), dx: -110, dy: 255 }); if (t > 6.9) K.label('SHUT', [-.5, 1.65, .02], { p: k.prog(t, 7.2, 7.45), dx: -70, dy: 210 });
    } },
  // 7 empty tank, a tap, and no one to close it
  { build(K, k) {
      const o = h_machine(K, k, 7); o.tap = h_tap(K); o.sup.add(o.tap);
      // overflow: one film at the rim that tears into ragged ribbons as it falls
      const film = K.mat('plastic', '#4fb8ff', { rough: .1, opacity: .45, double: true });
      o.over = q => { if (q < .1) { const a = q / .1; return [2.358 + .018 * Math.sin(a * 2.2), -.02 + .05 * a]; } const f = (q - .1) / .9; return [2.3725 - 2.33 * f, .03 + .22 * Math.sqrt(f)]; };
      o.rib = Array.from({ length: 11 }, () => { const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 4, 44), film); q.frustumCulled = false; q.renderOrder = 5; o.world.put(q); return q; });
      o.lines = K.many(80, K.ball(.007, 'glow', { color: '#f2fbff', mat: { power: .9 } }), () => null); o.lines.castShadow = false;
      o.foam = K.many(46, K.ball(.02, 'plastic', { color: '#f4fbff' }), () => null); o.foam.castShadow = false;
      o.trayW = K.box(1.14, .02, .3, 'plastic', { color: '#1f9bf5', at: [-.55, .03, .33], r: .004, mat: { opacity: .8 } });
      o.tray = K.group(K.box(1.22, .016, .38, 'steel', { color: h_STEEL, at: [-.55, .008, .33], r: .004 }), ...[.145, .515].map(z => K.box(1.22, .07, .014, 'steel', { color: h_STEEL, at: [-.55, .035, z], r: .004 })), ...[-1.155, .055].map(x => K.box(.014, .07, .38, 'steel', { color: h_STEEL, at: [x, .035, .33], r: .004 })), o.trayW);
      o.drops = K.spray({ n: 150, from: j => [-1.03 + k.rand(j) * .96, .06, .26], dir: [0, 1.7, .15], spread: .45, life: .42, size: .02, kind: 'water', floor: .03 }); o.world.put(o.lines, o.foam, o.tray, o.drops); return o; },
    draw(o, t, d, k, K) {
      const L = t < 6.6 ? h_EMPTY : t < 9.0 ? k.lerp(h_EMPTY, 2.36, k.prog(t, 6.6, 9.0, k.linear)) : 2.36 + .016 * k.prog(t, 9.0, 9.35) - .006 * k.prog(t, 9.35, 9.8), phi = h_press(k, t, .3, .75, 1.25, 1.6), open = k.prog(t, 6.05, 6.55);
      h_set(o, k, K, t, { bowl: 0, pool: h_LOW, box: .2, tank: L, tamp: .004 * k.clamp((t - 6.4) * 2) + .001, handle: phi, open, hinged: false, paper: h_lie(.2) });
      o.tap.position.set(-.92, 2.26 + .045 * open, -.33); o.tap.rotation.y = .4 + 5 * open;
      const r = k.prog(t, 4.6, 5.7, k.out); o.sup.visible = t > 4.5; o.sup.position.y = -2.4 * (1 - r); o.tray.visible = t > 7.3; o.tray.position.z = 2.2 * (1 - k.prog(t, 7.35, 8.3, k.out));
      const reach = j => k.prog(t, 9.15 + .14 * k.rand(j + 3), 9.75 + .16 * k.rand(j + 8), k.in), mid = (j, q) => -1.03 + (j + .5) * .0873 + .012 * q * Math.sin(q * 9 - t * 6 + j * 2), wide = (j, q, s) => .0455 * (1 - q * (.42 + .3 * k.rand(j + 21))) + .013 * Math.min(1, q * 4) * k.noise(q * 13 - t * 7, j * 2 + s);
      o.rib.forEach((m, j) => { const p = reach(j), a = m.geometry.attributes.position; m.visible = p > .01; if (!m.visible) return;
        for (let i = 0; i <= 44; i++) { const q = p * i / 44, c = o.over(q), x = mid(j, q), l = Math.max(.004, wide(j, q, 0)), w = Math.max(.004, wide(j, q, 1)); for (let n = 0; n <= 4; n++) { const s = n / 2 - 1; a.setXYZ(i * 5 + n, x + (s < 0 ? s * l : s * w), c[0], c[1] + .012 * (1 - s * s) + .005 * Math.sin(q * 40 - t * 18 + j)); } }
        a.needsUpdate = true; m.geometry.computeVertexNormals(); });
      o.lines.visible = t > 9.15; if (o.lines.visible) o.lines.refresh(i => { const j = i % 11, f = (k.rand(i) + t * 1.5) % 1, q = .04 + .96 * f * f; if (q > reach(j)) return null; const c = o.over(q); return { at: [mid(j, q) + (k.rand(i + 60) - .5) * .05 * (1 - .5 * q), c[0], c[1] + .016], s: [.5, 1.5 + 6 * f, .5] }; });
      const hit = k.prog(t, 9.7, 9.95); o.foam.visible = hit > .01; if (o.foam.visible) o.foam.refresh(i => ({ at: [-1.04 + .98 * (i + .5) / 46, .052 + .012 * Math.sin(t * 11 + i * 2), .25 + .05 * (k.rand(i) - .5) + .012 * Math.sin(t * 8 + i)], s: hit * (.5 + .6 * Math.abs(Math.sin(t * 7 + i * 1.7))) }));
      o.trayW.scale.y = 1 + 1.6 * k.prog(t, 9.7, 11.9, k.linear); o.trayW.visible = t > 9.7; o.drops.tick(Math.max(0, t - 9.7));
      h_fly(K, k, t, [[0, [.4, 1.95, 6.05], h_MID], [4.5, [-.05, 2.05, 5.95], h_MID], [7.2, [-.4, 2.1, 5.95], h_MID], [9.1, [-.45, 2.0, 6.35], [-.035, 1.13, -.1]], [d, [-.7, 1.9, 6.25], [-.035, 1.13, -.1]]]);
      if (t > .4 && t < 1.8) K.label('HANDLE', [.18, 2.31, 0], { p: k.prog(t, .45, .7), dx: 170, dy: -90 }); if (t > 3.2 && t < 4.5) K.label('EMPTY', [-.7, 1.66, 0], { p: k.prog(t, 3.65, 3.9), dx: 20, dy: 215 }); if (t > 6.0 && t < 7.4) K.label('TAP', [-.86, 2.3, -.25], { p: k.prog(t, 6.1, 6.3), dx: 90, dy: -150 });
    } },
  // 8 the float shuts the tap; the magnifier shows the plug closing
  { build(K, k) {
      const o = h_machine(K, k, 8); o.tap = h_tap(K); o.sup.add(o.tap);
      o.lv = h_valve(K); o.lv.position.set(-.025, -2.1, 0); o.lj = K.cyl(.017, .017, .06, 'plastic', { color: '#1f9bf5', at: [.165, 2.045, -.055], cast: false }); o.lv.add(o.lj);
      o.la = K.group(K.box(.16, .016, .02, 'steel', { color: h_STEEL, at: [.01, 0, 0], r: .005 }), K.cyl(.014, .014, .05, 'metal', { color: h_BRASS, rot: [Math.PI / 2, 0, 0] })); o.la.position.set(.035, .11, 0);
      const s = K.group(o.lv, o.la); s.scale.setScalar(2.3); o.lens = h_lens(K, s); o.world.put(o.lens); return o; },
    draw(o, t, d, k, K) {
      const L = t < .55 ? k.lerp(2.1, 1.74, k.prog(t, 0, .55, k.linear)) : t < 4.6 ? k.lerp(1.74, 1.9, k.prog(t, .55, 4.6, k.linear)) : k.lerp(1.9, h_FULL, k.prog(t, 4.6, 7.95, u => 1 - Math.pow(1 - u, 1.1))), g = k.prog(t, 2.5, 3.35, k.out), j = k.prog(t, 3.6, 4.3);
      const r = h_set(o, k, K, t, { bowl: 0, pool: h_LOW, box: .2, tank: L, tamp: .005 * (1 - k.prog(t, 7.4, 8.4)) + .0012, handle: .3 * (1 - k.prog(t, .2, .55)), open: 1, hinged: t > 4.3, armOff: [.1 * (1 - j) + .5 * (1 - g), .85 * (1 - g)], feed: t < .8 ? [k.prog(t, .5, .8, k.in), 1] : null, clear: .42, paper: h_lie(.2) });
      o.arm.visible = t > 2.45;
      // the handwheel lifts off, the float arm takes its place
      const up = k.prog(t, 2.5, 3.5, k.in); o.tap.visible = up < 1; o.tap.position.set(-.92, 2.305 + 1.9 * up, -.33); o.tap.rotation.y = 5.4 + 3 * up;
      o.lens.slide(1 - k.prog(t, 5.3, 6.1, k.out)); o.lv.plug.position.y = o.plugV.position.y; o.lv.out.visible = o.vOut.visible; o.la.rotation.z = r.an; o.lj.visible = r.run > .05; o.lj.scale.set(Math.max(.05, r.run), 1, Math.max(.05, r.run));
      h_fly(K, k, t, [[0, [-.4, 2.0, 6.05], h_MID], [2.45, [-.1, 2.05, 5.95], h_MID], [5.4, [.3, 2.05, 5.9], h_MID], [d, [.05, 2.0, 6.0], h_MID]]);
      const a = o.arm.rotation.z, ball = [o.arm.position.x + .58 * Math.cos(a), o.arm.position.y + .58 * Math.sin(a), -.24];
      if (t > 1.6 && t < 2.45) K.label('WATER', [-.15, L, 0], { p: k.prog(t, 1.75, 1.95), dx: 250, dy: -90 }); if (t > 3.1 && t < 5.2) K.label('FLOAT', ball, { p: k.prog(t, 3.15, 3.4), dx: 320, dy: -90 });
      if (t > 7.75) K.label('SHUT', [.66, 2.1, -.48], { p: k.prog(t, 7.82, 8.0), dx: 20, dy: -205 });
    } },
  // 9 the hose tops up the bend; the magnifier shows the air gap
  { build(K, k) {
      const o = h_machine(K, k, 9), B = h_paths(), P = u => h_at(B.bend, u), side = (u, s) => { const A = P(u), T = h_dir(P, u); return [A[0] - T[1] * s, A[1] + T[0] * s]; }, dip = B.dip / 240, roof = [];
      // the air gap between the shallow water and the roof of the passage
      for (let i = 0; i <= 16; i++) roof.push(side(dip - .07 + .14 * i / 16, -.086));
      const ends = [roof[16][0], roof[0][0]], hot = o.hot = K.mat('glow', '#ffd21f', { power: .9 }).clone(); hot.transparent = true; hot.opacity = .6;
      const fill = K.slab([...roof, [ends[0], h_LOW + .003], [ends[1], h_LOW + .003]], .01, hot, { bevel: 0, at: [0, 0, -.055], cast: false }); fill.renderOrder = 3;
      o.gap = K.group(fill, K.tube(roof.map(p => [p[0], p[1], .05]), .007, 'glow', { color: '#ffd21f', cast: false, mat: { power: 1.2 } }), K.tube([[ends[0], h_LOW + .004, .052], [ends[1], h_LOW + .004, .052]], .007, 'glow', { color: '#ffd21f', cast: false, mat: { power: 1.2 } })); o.gPipe.add(o.gap);
      // the same bend, large: outer and inner wall, low water, the gap, and smell slipping through
      const a0 = Math.asin(.22 / .34), sea = Array.from({ length: 29 }, (_, i) => { const a = Math.PI + a0 + (Math.PI - 2 * a0) * i / 28; return [.34 * Math.cos(a), .18 + .34 * Math.sin(a)]; }), air = [[.11, -.037], [-.11, -.037], ...Array.from({ length: 17 }, (_, i) => { const x = -.11 + .22 * i / 16; return [x, .18 - Math.sqrt(.0225 - x * x)]; })];
      const pipe = r => K.ring(r, .012, 'plastic', { color: '#5f78a3', at: [0, .18, 0], rot: [0, 0, Math.PI], arc: Math.PI });
      o.whiff = K.many(9, K.ball(.027, 'glow', { color: '#2fd01c', mat: { power: .4 } }), () => null); o.whiff.castShadow = false;
      o.lens = h_lens(K, pipe(.34), pipe(.15), K.slab(sea, .05, 'plastic', { color: '#1f9bf5', bevel: 0, cast: false, at: [0, 0, -.03] }), K.slab(air, .008, hot, { bevel: 0, cast: false, at: [0, 0, -.05] }), o.whiff); o.world.put(o.lens); return o; },
    draw(o, t, d, k, K) {
      const L = k.lerp(h_LOW, h_REST, k.prog(t, 7.95, 9.2, k.linear)), tank = t < 6 ? k.lerp(1.66, 1.82, t / 6) : k.lerp(1.82, 2.08, k.prog(t, 6, d, k.linear)), bowl = L > .79 ? L : 0;
      h_set(o, k, K, t, { pool: L, bowl, box: .2, tank, tamp: .004, hose: t > 7.35 ? k.prog(t, 7.35, 8.05, k.linear) : 0, smell: -4, age: k.prog(t, 8.1, 8.5), amp: .004, clear: .38, paper: h_lie(.2) });
      o.gap.visible = t > 3.0 && t < 5.7; o.hot.emissiveIntensity = .9 + .5 * Math.sin(t * 7);
      const a = k.prog(t, 5.75, 6.5, k.out), b = k.prog(t, 6.7, 7.35, k.out); o.ovf.visible = t > 5.7; o.ovf.position.y = 1.5 * (1 - a); o.hose.visible = t > 6.65; o.hose.position.y = .9 * (1 - b);
      o.lens.slide(1 - k.prog(t, 2.7, 3.5, k.out) + k.prog(t, 5.5, 6.1, k.in));
      o.whiff.refresh(i => { const f = (i / 9 + t * .24) % 1, q = Math.PI * (1 + f); return { at: [.245 * Math.cos(q), Math.max(-.004, .18 + .245 * Math.sin(q)), .02], s: Math.min(1, f * 9, (1 - f) * 9) }; });
      h_fly(K, k, t, [[0, [.4, 1.95, 6.1], h_MID], [3.6, [.15, 1.9, 5.95], h_MID], [6.4, [-.3, 2.05, 5.9], h_MID], [d, [.2, 1.9, 5.95], h_MID]]);
      if (t > .7 && t < 2.6) K.label('SMELL', [.5, .95, 0], { p: k.prog(t, .8, 1.05), dx: 90, dy: -330 }); if (t > 4.1 && t < 5.5) K.label('GAP', [.72, 1.995, -.45], { p: k.prog(t, 4.3, 4.55), dx: 0, dy: -240 });
      if (t > 7.2 && t < 8.7) K.label('HOSE', [-.45, 2.38, -.18], { p: k.prog(t, 7.4, 7.6), dx: 60, dy: -110 }); if (t > 8.95) K.label('SEALED', [-.06, 1.02, .08], { p: k.prog(t, 9.0, 9.2), dx: -270, dy: 60 });
    } },
  // 10 one unbroken flush, then an ordinary toilet, then back to the opening frame
  { build(K, k) {
      const o = h_machine(K, k, 10), H = Math.PI / 2;
      // solid ceramic, shown only below a rising line, so it never looks half transparent
      const M = new THREE.MeshStandardMaterial({ color: '#f4f4f0', roughness: .24, metalness: 0, side: THREE.DoubleSide }); o.wipe = { value: 0 };
      M.onBeforeCompile = s => { s.uniforms.uWipe = o.wipe; s.vertexShader = 'varying float vWy;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWy = (modelMatrix * vec4(position, 1.0)).y;'); s.fragmentShader = 'uniform float uWipe;\nvarying float vWy;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vWy > uWipe) discard;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += step(uWipe - 0.022, vWy) * vec3(0.3, 0.6, 1.0);'); };
      // bowl, waist and foot in one piece, lofted through [height, back, front, half width]; narrow at the back, under the tank
      const R = [[0, -.5, .64, .3], [.05, -.5, .64, .3], [.15, -.46, .59, .265], [.36, -.47, .575, .25], [.55, -.49, .62, .26], [.72, -.5, .715, .3], [.88, -.52, .82, .36], [1.02, -.55, .93, .43], [1.16, -.6, .99, .485], [1.3, -.68, 1.022, .525], [1.42, -.8, 1.05, .55], [1.5, -.88, 1.05, .55]];
      const c1 = new THREE.CatmullRomCurve3(R.map(r => new THREE.Vector3(r[1], r[2], r[3]))), c2 = new THREE.CatmullRomCurve3(R.map(r => new THREE.Vector3(r[0], 0, 0))), nr = 72, nc = 72, pos = [], ix = [], pw = v => Math.sign(v) * Math.pow(Math.abs(v), .85);
      for (let i = 0; i <= nr; i++) { const A = c1.getPoint(i / nr), y = k.clamp(c2.getPoint(i / nr).x, 0, 1.5), top = k.clamp((y - .9) / .5); for (let j = 0; j <= nc; j++) { const a = -H + j / nc * 2 * Math.PI, x = (A.x + A.y) / 2 + (A.y - A.x) / 2 * pw(Math.cos(a)), u = k.clamp((x + .4) / .75), b = u * u * (3 - 2 * u); pos.push(x, y, -.16 * top * (1 - b) + A.z * k.lerp(.56, 1, b) * pw(Math.sin(a))); } }
      for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) { const a = i * (nc + 1) + j, b = a + nc + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
      const body = new THREE.BufferGeometry(); body.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); body.setIndex(ix); body.computeVertexNormals();
      const cp = [.1, 1.5, 0, ...pos.slice(nr * (nc + 1) * 3)], ci = []; for (let j = 1; j <= nc; j++) ci.push(0, j + 1, j); const cap = new THREE.BufferGeometry(); cap.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3)); cap.setIndex(ci); cap.computeVertexNormals();
      const rr = (x0, y0, x1, y1, r) => [[x1 - r, y0 + r, -H], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, H], [x0 + r, y0 + r, Math.PI]].flatMap(([x, y, a]) => Array.from({ length: 9 }, (_, i) => [x + r * Math.cos(a + i * H / 8), y + r * Math.sin(a + i * H / 8)]));
      // the deck fills the space between the bowl and the tank, so the tank really sits on it
      o.shell = K.group(h_solid(body, M), h_solid(cap, M), K.box(.88, .11, .5, M, { at: [-.46, 1.515, -.17], r: .03 }), K.slab(rr(-1.085, 1.575, -.015, 2.41, .06), .07, M, { bevel: .03, at: [0, 0, .045], holes: [rr(-1.04, 1.66, -.06, 2.36, .07)] }));
      o.lid = K.group(K.box(1.2, .075, .68, 'ceramic', { color: '#f4f4f0', at: [-.55, 2.455, -.2], r: .035 }), K.box(1.08, .04, .56, 'ceramic', { color: '#f4f4f0', at: [-.55, 2.49, -.2], r: .018 }));
      // seat and its closed cover, cut to the outline of the rim and lying on it
      const egg = s => Array.from({ length: 64 }, (_, i) => { const a = i / 64 * 2 * Math.PI, c = Math.cos(a); return [.42 + s * (c > 0 ? .645 * c : -.355 * Math.pow(-c, .6)), s * .565 * Math.sin(a)]; });
      o.seat = K.group(K.slab(egg(.985), .03, 'ceramic', { color: '#fbfbf8', bevel: .01, at: [0, 1.526, 0], rot: [-H, 0, 0] }), K.slab(egg(.965), .02, 'ceramic', { color: '#fbfbf8', bevel: .012, at: [0, 1.577, 0], rot: [-H, 0, 0] }), ...[-.17, .17].map(z => K.cyl(.018, .018, .09, 'steel', { color: h_STEEL, at: [.062, 1.553, z], rot: [H, 0, 0] })));
      o.glint = K.lamp('#ffe2a0', 0, [.3, 2.5, .3], 1.6); o.spark = K.many(4, K.box(1, 1, .004, 'glow', { color: '#fff3cf', r: 0, mat: { power: 3 } }), () => null); o.spark.castShadow = false; o.world.put(o.shell, o.lid, o.seat, o.glint, o.spark); return o; },
    draw(o, t, d, k, K) {
      // the last 1.2 seconds start the very flush that scene 1 opens in the middle of
      const x = t - d, again = t > 8, f = again ? h_flush(k, x, [-1.2, -.8, -.4, 1.3, 1.75, 2.0], .17) : h_flush(k, t, [.85, 1.3, 1.85, 3.0, 3.6, 4.0], .24);
      const tank = t < 3.1 ? k.lerp(h_FULL, h_EMPTY, k.prog(t, .8, 3.1, k.linear)) : x < -1.25 ? k.lerp(h_EMPTY, h_FULL, k.prog(t, 3.4, 9.9, u => 1 - Math.pow(1 - u, 1.2))) : k.lerp(h_FULL, 1.97, k.prog(x, -1.25, 0, k.linear));
      const L = k.lerp(h_LOW, h_REST, k.prog(t, 4.2, 7.4, k.linear)), s = t < 4.2 || again ? f : { pool: L, bowl: L > .79 ? L : 0, paper: h_lie(.24) };
      h_set(o, k, K, t, { ...s, box: again ? .12 : t < 4.2 ? f.box : .24, tank, tamp: .004 * (1 - k.prog(t, 9.2, 10)) + .0006 + .004 * k.prog(x, -1.2, -.6), amp: .003, handle: h_press(k, t, .45, .85, 1.4, 1.75) + .3 * k.prog(x, -1.5, -1.2) * (1 - k.prog(x, -.7, -.3, k.spring)),
        float: t > .85 && t < 3.3 || x > -1.2, feed: t > .8 && t < 3.6 ? [k.prog(t, 3.1, 3.5, k.in), k.prog(t, .8, 1.15, k.in)] : x > -1.2 ? [0, k.prog(x, -1.2, -.85, k.in)] : null, hose: t > 3.45 && t < 9.9 ? k.prog(t, 3.45, 4.1, k.linear) : 0, clear: k.lerp(.5, .38, k.prog(t, 4.6, 5.6) * (1 - k.prog(t, 10.2, 11.2))) });
      // frame, box and the supply pipe under the tank glide off, and come back while the ceramic still hides the bowl
      const away = k.prog(t, 4.35, 4.95, k.in) * (1 - k.prog(t, 10.15, 10.7, k.out)), step = k.prog(t, 4.2, 4.45) * (1 - k.prog(t, 10.65, 10.9)), X = -3.6 * away, on = away < .995;
      o.shelf.position.set(X, 0, -.6 * step); o.frame.position.set(X, 0, -.6 * step); o.post.position.set(X, 0, -.6 * step); o.gBox.position.set(X, 0, .6 * step); o.shelf.visible = o.frame.visible = o.post.visible = o.gBox.visible = on;
      if (t > 4.2 && !again) { o.paper.position.x += X; o.paper.position.z += .6 * step; if (!on) o.paper.visible = false; }
      // one clean wipe up, one clean wipe down
      const W = again ? k.lerp(2.6, -.05, k.prog(t, 10.4, 10.98)) : k.lerp(-.05, 2.6, k.prog(t, 4.7, 5.4)), solid = W > 2.55; o.wipe.value = W; o.shell.visible = W > 0; o.shell.children.forEach(c => { c.castShadow = W > 2.5; });
      o.gBowl.visible = o.gPipe.visible = o.feedG.visible = !solid; if (solid) [o.bowlW, o.swirl, o.paper, o.st[1], o.st[2], o.feedW, o.inlet, o.streakF].forEach(q => { q.visible = false; });
      // tank lid drops from above, the seat slides over the rim and settles on it
      o.lid.visible = t > 4.95 && t < 10.75; o.lid.position.y = 1.9 * (1 - k.prog(t, 5.0, 5.6, k.out) + k.prog(t, 10.1, 10.65, k.in));
      o.seat.visible = t > 4.95 && t < 10.75; o.seat.position.set(2.2 * (1 - k.prog(t, 5.0, 5.55, k.out) + k.prog(t, 10.2, 10.65, k.in)), .14 * (1 - k.prog(t, 5.5, 5.75, k.in) + k.prog(t, 10.05, 10.25)), 0);
      const g = Math.sin(Math.PI * k.prog(t, 9.95, 10.65, k.linear)); o.glint.intensity = 2.5 * g; o.spark.visible = g > .02; o.spark.refresh(i => ({ at: [.2, 2.333, .03], rot: [0, 0, i * .7854 + t * .3], s: i % 2 ? [.1 * g, .006, 1] : [.22 * g, .008, 1] }));
      h_fly(K, k, t, [[0, [.35, 1.8, 6.05], h_MID], [4.4, [.05, 1.85, 6.2], h_MID], [7.0, [.5, 1.95, 6.35], h_MID], [10.0, [-.2, 2.05, 5.95], h_MID], [d, [.3, 1.85, 6.2], h_MID]]);
      const a = o.arm.rotation.z;
      if (t > .6 && t < 1.9) K.label('HANDLE', [.18, 2.33 - .21 * Math.sin(-o.handle.rotation.z), .01], { p: k.prog(t, .7, .95), dx: 160, dy: -100 }); if (t > 2.35 && t < 3.7) K.label('GULP', [-.18, 1.2, 0], { p: k.prog(t, 2.4, 2.6), dx: -230, dy: 60 });
      if (t > 8.7 && t < 10.0) K.label('FLOAT', [o.arm.position.x + .58 * Math.cos(a), o.arm.position.y + .58 * Math.sin(a), -.24], { p: k.prog(t, 8.8, 9.05), dx: 380, dy: 110 });
    } },
];
window.SFX = [[2, 1.93, 'tick'], [5, 5.6, 'pop'], [6, 7.2, 'pop'], [8, 7.9, 'tick'], [9, 7.35, 'tick'], [10, 9.9, 'ding']];