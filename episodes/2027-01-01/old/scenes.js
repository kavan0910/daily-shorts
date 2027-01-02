const h_WATER = '#2aa6ff', h_GREEN = '#7dff4f', h_BRASS = '#e0a93a', h_STEEL = '#d5d9de', h_DARK = '#4b515c';
const h_r = .088, h_G = .106, h_E = 1.46, h_REST = .97, h_LOW = .43, h_OV = 1.757, h_END = 3.3;
// one path for everything in the bent pipe: bowl hole, U, level arm, upright pipe, tank
const h_S0 = .72, h_S1 = h_S0 + .3 * Math.PI, h_S2 = h_S1 + .2, h_S3 = h_S2 + .07 * Math.PI, h_S4 = h_S3 + .22, h_S5 = h_S4 + .07 * Math.PI;
const h_at = s => {
  if (s <= h_S0) return [-.3, h_E - s, 1, 0];
  if (s <= h_S1) { const a = Math.PI + (s - h_S0) / .3; return [.3 * Math.cos(a), .74 + .3 * Math.sin(a), -Math.cos(a), Math.max(0, -Math.sin(a))]; }
  if (s <= h_S2) return [.3, .74 + s - h_S1, -1, 0];
  if (s <= h_S3) { const a = Math.PI - (s - h_S2) / .14; return [.44 + .14 * Math.cos(a), .94 + .14 * Math.sin(a), Math.cos(a), Math.max(0, Math.sin(a))]; }
  if (s <= h_S4) return [.44 + s - h_S3, 1.08, 0, 1];
  if (s <= h_S5) { const a = Math.PI / 2 - (s - h_S4) / .14; return [.66 + .14 * Math.cos(a), .94 + .14 * Math.sin(a), Math.cos(a), Math.max(0, Math.sin(a))]; }
  return [.8, .94 - (s - h_S5), 1, 0];
};
const h_lerp = (a, b, p) => a + (b - a) * p, h_cl = (x, a, b) => Math.min(b, Math.max(a, x)), h_fr = x => x - Math.floor(x);
// where the centre line meets a water level, left and right of the dip
const h_sL = L => L >= .74 ? h_E - Math.min(L, h_E) : h_S0 + .3 * Math.asin(Math.min(1, (.74 - L) / .3));
const h_sR = R => R >= .94 ? h_S2 + .14 * Math.asin(Math.min(1, (R - .94) / .14)) : R >= .74 ? h_S1 + R - .74 : h_S1 - .3 * Math.asin(Math.min(1, (.74 - R) / .3));
const h_block = R => h_END - h_sR(R) - .075;
// a skin of rings along the path: used for the glass and for all water in it
const h_skin = (m, N = 64, M = 20) => {
  const g = new THREE.BufferGeometry(), ix = [];
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((N + 1) * (M + 1) * 3), 3));
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
  g.setIndex(ix); const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.userData = { N, M }; return q;
};
const h_wrap = (q, s0, s1, o = {}) => {
  if (s1 - s0 < .004) { q.visible = false; return q; } q.visible = true;
  const { N, M } = q.userData, p = q.geometry.attributes.position, r = o.r || h_r, f = o.f ?? 1, L = o.L ?? 9, R = o.R ?? 9, cap = o.cap !== false;
  for (let i = 0; i <= N; i++) {
    const e = cap ? (i === 0 ? 0 : i === N ? 1 : (i - 1) / (N - 2)) : i / N, [x, y, nx, ny] = h_at(h_lerp(s0, s1, e));
    const rr = r * h_lerp(Math.sqrt(f), 1, ny), lev = x < 0 ? L : R;
    const top = h_cl(Math.min(h_lerp(1, 2 * f - 1, ny) * r, (lev - y + 1e-6) / (ny + 1e-6)), -r, r), m = Math.sqrt(Math.max(0, r * r - top * top)), end = cap && (i === 0 || i === N);
    for (let j = 0; j <= M; j++) {
      const a = j / M * Math.PI * 2; let u = Math.cos(a) * rr, z = Math.sin(a) * rr;
      if (end) { u = (Math.min(top, rr) - rr) / 2; z = 0; } else if (u > top) { u = top; z = h_cl(z, -m, m); }
      p.setXYZ(i * (M + 1) + j, x + nx * u, y + ny * u, z);
    }
  }
  p.needsUpdate = true; q.geometry.computeVertexNormals(); return q;
};
// bowl shape
const h_rin = y => { const q = h_cl((y - h_E) / .46, 0, 1); return Math.max(.108, .63 * Math.pow(1 - Math.pow(1 - q, 2.6), .4545)); };
const h_profile = () => {
  const a = [], n = 22;
  for (let i = 0; i <= n; i++) { const q = .0085 + .9915 * Math.pow(i / n, 2); a.push([Math.max(.112, h_rin(h_E + .46 * q)), h_E + .46 * q]); }
  a.push([.64, 1.932], [.67, 1.94], [.705, 1.935], [.722, 1.91], [.712, 1.88]);
  for (let i = n; i >= 0; i--) { const q = .0075 + .9 * Math.pow(i / n, 2); a.push([Math.max(.112, .705 * Math.pow(1 - Math.pow(1 - q, 2.6), .4545)), 1.385 + .535 * q]); }
  return a;
};
const h_collar = (K, x, y, o = {}) => { const r = o.r || h_G, h = o.h || .06, e = o.e || .034; return K.lathe([[r, -h / 2], [r + e - .007, -h / 2], [r + e, -h / 2 + .01], [r + e, h / 2 - .01], [r + e - .007, h / 2], [r, h / 2], [r, -h / 2]], 'metal', { color: h_BRASS, at: [x, y, o.z || 0], rot: o.rot }); };
const h_rod = (K, a, b, r = .015, color = h_STEEL) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), q = K.cyl(r, r, d.length(), 'steel', { color }); q.position.copy(A).add(B).multiplyScalar(.5); q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return q; };
const h_UP = [[.06, 1.80, -.525], [.15, 1.79, -.655], [.34, 1.75, -.63], [.50, 1.68, -.42], [.55, 1.58, -.15], [.55, 1.50, 0], [.55, 1.45, 0]];
const h_DA = [[.55, 1.36, 0], [.55, 1.28, 0], [.55, 1.18, 0]];
const h_DB = [[.55, 1.38, 0], [.53, 1.315, 0], [.46, 1.285, 0], [.2, 1.27, 0], [-.05, 1.258, 0], [-.2, 1.25, 0]];
// routes the smell can take: points [x, y, z, room to wander]
const h_route = p => { const c = [0]; for (let i = 1; i < p.length; i++) c.push(c[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1], p[i][2] - p[i - 1][2])); return { p, c, len: c[c.length - 1] }; };
const h_walk = (r, u) => { let i = 1; while (i < r.c.length - 1 && r.c[i] < u) i++; const e = h_cl((u - r.c[i - 1]) / Math.max(1e-6, r.c[i] - r.c[i - 1]), 0, 1); return r.p[i].map((v, j) => h_lerp(r.p[i - 1][j], v, e)); };
const h_ventAt = (u, top) => { const ex = top - .12, e = Math.max(0, u - ex); return [.8 - e * .25, .12 + Math.min(u, ex) + e * .8, e * .1, .06 + e * .45]; };
const h_routes = () => {
  const main = [], chan = [], out = [[-.27, 1.56, .03, .07], [-.18, 1.72, .08, .14], [-.05, 1.98, .1, .28], [.02, 2.3, .1, .42]];
  for (let s = h_END; s > 0; s -= .03) { const [x, y, nx, ny] = h_at(s), arc = s > h_S0 && s < h_S1 ? ny : 0; main.push([x + nx * .055 * arc, y + ny * .055 * arc, 0, h_lerp(.06, .03, arc)]); }
  for (let s = h_END; s > h_S3 + .11; s -= .03) { const [x, y] = h_at(s); chan.push([x, y, 0, .055]); }
  new THREE.CatmullRomCurve3([...h_UP, ...h_DA].map(q => new THREE.Vector3(...q)), false, 'catmullrom', .5).getPoints(50).reverse().forEach(q => chan.push([q.x, q.y, q.z, .014]));
  chan.push([.03, 1.81, -.47, .03], [-.03, 1.88, -.38, .08], [-.06, 2.02, -.24, .18], [-.02, 2.25, -.1, .3]);
  return { main: h_route([...main, ...out]), chan: h_route(chan), straight: h_route([[-.3, .16, 0, .06], [-.3, .8, 0, .06], [-.3, 1.46, 0, .06], ...out]) };
};
const h_dots = (q, k, rt, c, t, top) => q.refresh(i => {
  if (!c || !(c.reach > .06) || c.sc === 0) return null;
  const Q = c.Q ?? .05, f = h_fr(k.rand(i + 3) + t * (c.v || .15)), u = Math.min(f * (c.reach + Q), c.reach - (Q > .2 ? k.rand(i + 90) * .17 : 0));
  if (u < .01 || u < (c.min || 0)) return null;
  const p = c.r === 'vent' ? h_ventAt(u, top) : h_walk(rt[c.r], u), j = m => (k.rand(i * 3 + m) - .5) * 1.1 * p[3];
  return { at: [p[0] + j(11) + Math.sin(t * 2.3 + i) * .006, p[1] + j(12) + Math.sin(t * 2.9 + i * 2) * .008, p[2] + j(13)], s: (c.sc ?? 1) * Math.min(1, f * 12, (1 - f) * 12) * (.75 + .4 * k.rand(i + 7)) };
});
const h_machine = (K, k) => {
  const w = K.bench(), o = { world: w, rt: h_routes() }, B = h_BRASS, PI = Math.PI;
  o.sun = w.children.find(c => c.isSpotLight);
  const wm = new THREE.MeshPhysicalMaterial({ color: h_WATER, roughness: .12, metalness: 0, transparent: true, opacity: .82, emissive: '#0a5fb0', emissiveIntensity: .4, side: THREE.DoubleSide });
  const wf = wm.clone(); wf.opacity = .62; const wt = wm.clone(); wt.color.set('#7fd0ff'); wt.opacity = .72;
  const gl = { opacity: .22 }, GC = '#d8f1fb', gm = K.mat('glass', GC, gl), wet = q => { q.material = wm; q.castShadow = false; q.renderOrder = 1; return q; }, clear = q => { q.castShadow = false; q.renderOrder = 2; return q; };
  const pipe = (x, y0, y1) => clear(K.cyl(h_G, h_G, y1 - y0, 'glass', { color: GC, open: true, at: [x, (y0 + y1) / 2, 0], mat: gl }));
  // steel frame
  for (const x of [-1.05, 1.05]) w.put(K.cyl(.025, .025, 1.86, 'steel', { color: h_STEEL, at: [x, .93, -.98] }), K.box(.24, .035, .3, 'metal', { color: h_DARK, at: [x, .018, -.98] }));
  w.put(h_rod(K, [-1.07, 1.86, -.98], [1.07, 1.86, -.98], .022), K.ring(.722, .017, 'steel', { color: h_STEEL, arc: PI, at: [-.3, 1.86, 0], rot: [-PI / 2, 0, 0] }), h_rod(K, [-.3, 1.86, -.72], [-.3, 1.86, -.98]), h_rod(K, [-.75, 1.86, -.565], [-.75, 1.86, -.98]), h_rod(K, [.15, 1.86, -.565], [.15, 1.86, -.98]));
  w.put(K.ring(.122, .014, 'steel', { color: h_STEEL, arc: PI, at: [.8, .6, 0], rot: [-PI / 2, 0, 0] }), h_rod(K, [.8, .6, -.13], [1.05, .6, -.98], .012));
  // bowl, back half, with sawn faces
  const pr = h_profile(), half = new THREE.Mesh(new THREE.LatheGeometry(pr.map(p => new THREE.Vector2(...p)), 64, PI / 2, PI), K.mat('ceramic', '#f4f6f8', { double: true }));
  half.position.x = -.3; half.castShadow = half.receiveShadow = true; w.put(half);
  w.put(K.slab(pr, .012, 'matte', { color: K.CUT, bevel: 0, at: [-.3, 0, -.003] }), K.slab(pr.map(p => [-p[0], p[1]]).reverse(), .012, 'matte', { color: K.CUT, bevel: 0, at: [-.3, 0, -.003] }));
  // hole under the rim
  o.hole = K.group(K.cyl(.045, .045, .008, 'matte', { color: '#10151d', rot: [PI / 2, 0, 0] }), K.ring(.047, .009, 'matte', { color: K.CUT, at: [0, 0, .004] }));
  o.hole.position.set(.046, 1.80, -.504); o.hole.rotation.y = -.601; w.put(o.hole);
  // tank
  w.put(K.box(1.54, .03, .46, 'metal', { color: h_DARK, at: [.25, .022, 0] }), clear(K.box(1.5, .22, .4, 'glass', { color: GC, at: [.25, .15, 0], cast: false, mat: gl })), h_collar(K, -.3, .28, { h: .05 }), h_collar(K, .8, .28, { h: .05 }));
  const tw = K.box(1.44, .075, .35, 'plastic', { color: '#1c5f78', at: [.25, .083, 0], cast: false, mat: { opacity: .9 } }); tw.renderOrder = 1; w.put(tw);
  const green = r => K.ball(r, 'glow', { color: h_GREEN, mat: { power: .7 } }), pale = r => K.ball(r, 'glow', { color: '#e6f6ff', mat: { power: .6 } });
  const many = (n, src) => { const q = K.many(n, src, () => null); q.castShadow = false; w.put(q); return q; };
  o.tank = many(20, green(.019)); o.sA = many(64, green(.021)); o.sB = many(64, green(.021)); o.bub = many(80, pale(.011)); o.air = many(60, K.ball(.016, 'glow', { color: '#ffffff', mat: { power: 1 } }));
  const capOn = (x, y) => K.group(K.cyl(.125, .135, .035, 'metal', { color: B, at: [x, y, 0] }), K.cyl(.035, .045, .035, 'metal', { color: B, at: [x, y + .03, 0] }));
  o.capL = capOn(-.3, .322); o.capR = capOn(.8, .322); w.put(o.capL, o.capR);
  // tap
  w.put(K.box(.16, .03, .26, 'metal', { color: h_DARK, at: [-.62, 1.895, -.88] }), K.cyl(.045, .06, .05, 'metal', { color: B, at: [-.62, 1.935, -.8] }), K.cyl(.036, .036, .14, 'metal', { color: B, at: [-.62, 2.02, -.8] }), K.tube([[-.62, 2.04, -.8], [-.6, 2.1, -.66], [-.55, 2.115, -.42], [-.505, 2.08, -.28], [-.5, 2.02, -.25]], .028, 'metal', { color: B }), K.cyl(.034, .034, .03, 'metal', { color: B, at: [-.5, 2.02, -.25] }));
  o.lever = K.group(K.cyl(.042, .042, .03, 'metal', { color: B }), K.box(.19, .022, .035, 'metal', { color: B, at: [-.1, .018, 0], r: .01 })); o.lever.position.set(-.62, 2.1, -.8); w.put(o.lever);
  o.stream = wet(K.cyl(.021, .019, 1, 'plastic')); o.film = wet(K.tube([[-.5, 1.512, -.25], [-.43, 1.5, -.16], [-.36, 1.482, -.07], [-.31, 1.462, -.02]], .02, 'plastic')); w.put(o.stream, o.film);
  // bowl water: flat cut face, top skin
  { const g = new THREE.BufferGeometry(), ix = [], n = 26; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((n + 1) * 6), 3)); for (let i = 0; i < n; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(ix); o.face = new THREE.Mesh(g, wf); o.face.userData = { n }; }
  o.top = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 10, PI, PI, 0, PI / 2), wt); o.lip = new THREE.Mesh(new THREE.CircleGeometry(1, 48, 0, PI), wf);
  for (const q of [o.face, o.top, o.lip]) { q.frustumCulled = false; q.renderOrder = 1; w.put(q); }
  // plug on its chain and pulley
  o.plug = K.group(K.cyl(.116, .095, .07, 'rubber', { color: '#15161a' }), K.cyl(.05, .06, .02, 'rubber', { color: '#24262c', at: [0, .043, 0] }), K.ring(.016, .005, 'metal', { color: B, at: [0, .065, 0] })); o.plug.position.set(-.3, 1.86, 0);
  o.chain = K.many(28, K.ring(.012, .004, 'metal', { color: B }), () => null); o.pulley = K.group(K.cyl(.036, .036, .03, 'metal', { color: B, rot: [PI / 2, 0, 0] }), K.box(.055, .01, .034, 'metal', { color: h_DARK })); o.pulley.position.set(-.34, 2.1, 0);
  o.gant = K.group(h_rod(K, [-.34, 1.86, -.98], [-.34, 2.1, -.98]), h_rod(K, [-.34, 2.1, -.99], [-.34, 2.1, .03]), o.pulley, o.plug, o.chain); w.put(o.gant);
  // straight pipe with its slot, and the disc
  o.str = K.group(pipe(-.3, .27, .8), pipe(-.3, .9, 1.44), h_collar(K, -.3, .335, { h: .05 }), h_collar(K, -.3, 1.34), h_collar(K, -.3, .9, { h: .05 }), h_collar(K, -.3, .8, { h: .05 }), ...[-.36, -.24].map(x => K.cyl(.01, .01, .1, 'metal', { color: B, at: [x, .85, -.122] })), ...[-.1, .1].map(z => K.box(.58, .012, .02, 'metal', { color: B, at: [.09, .827, z], r: .004 })), K.box(.02, .05, .22, 'metal', { color: B, at: [.385, .845, 0], r: .004 })); w.put(o.str);
  o.disc = K.group(K.cyl(.128, .128, .028, 'metal', { color: '#ffc23a' }), K.cyl(.02, .024, .04, 'metal', { color: B, at: [.1, .03, 0] })); o.disc.position.set(-.3, .85, 0); w.put(o.disc);
  o.col = wet(K.cyl(h_r, h_r, 1, 'plastic')); o.fall = wet(K.cyl(.045, .045, 1, 'plastic')); w.put(o.col, o.fall);
  // bent pipe with everything that lives in it
  const bent = h_wrap(h_skin(gm, 120, 28), .02, h_S4, { r: h_G, cap: false }); bent.renderOrder = 2;
  o.pud = h_skin(wm, 96); o.inn = h_skin(wm, 40); o.out = h_skin(wm, 64); for (const q of [o.pud, o.inn, o.out]) q.renderOrder = 1;
  o.tcap = capOn(.8, 1.287); o.port = h_collar(K, .55, 1.192, { r: .042, h: .03, e: .022 }); o.acap = K.group(K.cyl(.058, .066, .024, 'metal', { color: B, at: [.55, 1.212, 0] }));
  o.bend = K.group(bent, pipe(.8, .27, 1.26), h_collar(K, -.3, 1.34), h_collar(K, .68, 1.08, { rot: [0, 0, PI / 2], h: .05 }), h_collar(K, .8, .335, { h: .05 }), h_collar(K, .8, 1.245, { h: .05 }), o.pud, o.inn, o.out, o.tcap, o.port, o.acap); w.put(o.bend);
  // side channel
  const cg = p => clear(K.tube(p, .04, 'glass', { color: GC, mat: { opacity: .3 } }));
  o.cA = wet(K.tube([...h_UP, ...h_DA], .026, 'plastic', { seg: 90 })); o.cB = wet(K.tube([...h_UP, ...h_DB], .026, 'plastic', { seg: 90 }));
  o.up = K.group(cg(h_UP), h_collar(K, .55, 1.45, { r: .04, h: .04, e: .02 })); w.put(o.up, o.cA, o.cB);
  o.grow = K.group(clear(K.cyl(.04, .04, .26, 'glass', { color: GC, open: true, at: [0, -.13, 0], mat: { opacity: .3 } }))); o.grow.position.set(.55, 1.45, 0); o.lowA = K.group(o.grow);
  o.lowB = K.group(cg([h_UP[6], ...h_DB]), h_collar(K, -.18, 1.25, { r: .04, h: .04, e: .022, rot: [0, 0, PI / 2] })); w.put(o.lowA, o.lowB);
  // air pipe and roof
  o.vg = clear(K.cyl(h_G, h_G, 1, 'glass', { color: GC, open: true, mat: gl })); o.vg.position.x = .8; o.vr = K.ring(h_G, .01, 'metal', { color: B, rot: [PI / 2, 0, 0] });
  o.vent = K.group(o.vg, o.vr, h_collar(K, .8, 1.295, { h: .05 })); w.put(o.vent);
  const hole = Array.from({ length: 28 }, (_, i) => [.14 * Math.cos(-i * PI / 14), .14 * Math.sin(-i * PI / 14)]);
  const plate = K.group(K.slab([[-.55, -.36], [.55, -.36], [.55, .36], [-.55, .36]], .05, 'wood', { holes: [hole], rot: [-PI / 2, 0, 0], bevel: 0 }), K.box(1.1, .055, .012, 'matte', { color: K.CUT, at: [0, 0, .367], r: 0 }), K.many(28, K.box(.15, .035, .2, 'paint', { color: '#c8603f', r: .012 }), i => { const x = -.474 + (i % 7) * .158, z = -.27 + Math.floor(i / 7) * .18; return Math.abs(x) < .17 && Math.abs(z) < .2 ? null : { at: [x, .045 + (i % 2) * .006, z], rot: [.09, 0, 0] }; }));
  plate.position.set(.8, 3, 0); plate.rotation.z = -.25;
  o.roof = K.group(plate, h_collar(K, .8, 3.05, { r: .11, h: .09, e: .04 }), h_rod(K, [1.05, 1.86, -.98], [1.05, 2.92, -.98], .022), h_rod(K, [1.05, 2.9, -.98], [1.05, 2.9, -.3], .018)); w.put(o.roof);
  // spill and old level marks
  o.sheet = wet(K.tube([[-.9, 1.94, -.02], [-.98, 1.957, -.02], [-1.045, 1.925, -.02], [-1.06, 1.75, -.02], [-1.07, 1.2, -.02], [-1.075, .6, -.02], [-1.075, .01, -.02]], .016, 'plastic', { seg: 80 })); o.sheet.scale.z = 3.4;
  o.wet = wet(K.cyl(1, 1, .012, 'plastic')); o.wet.position.set(-1.1, .013, .02); w.put(o.sheet, o.wet);
  o.marks = K.many(10, K.box(.032, .012, .008, 'glow', { color: '#ffe066', mat: { power: 1 }, r: .003 }), i => ({ at: [(i < 5 ? -.41 : .19) + (i % 5) * .055, h_REST + .004, .118] })); o.marks.castShadow = false; w.put(o.marks);
  return o;
};
const h_off = (g, k, p, dx, dz = 0, dy = 0) => { g.visible = p < .999; const a = k.clamp(p / .3), b = k.clamp((p - .25) / .75); g.position.set(dx * b, dy * a, dz * a); };
const h_dr = (q, [a, b], n) => { q.visible = b - a > .005; const i = Math.floor(a * n); q.geometry.setDrawRange(i * 72, Math.max(0, Math.ceil(b * n) - i) * 72); };
const h_bar = (q, x, z, y0, y1) => { q.visible = y1 - y0 > .004; q.scale.set(1, Math.max(.001, y1 - y0), 1); q.position.set(x, (y0 + y1) / 2, z); };
// the finished machine at rest; scenes only name what differs
const h_FIN = { tap: 0, B: h_E, bul: 0, plug: 1, gant: 0, bend: 0, str: 1, disc: 2, col: [0, 0], fall: [0, 0], capL: 0, capR: 1, up: 0, la: 1, lg: 1, lb: 0, lbz: -.2, ac: 0, port: 1, hole: 1, tc: 1, vx: 0, vy: 0, top: 3.45, roof: 0, L: h_REST, R: h_REST, inF: 0, inA: 0, inB: 9, outF: 0, outA: 0, outB: h_END, cA: [0, 0], cB: [0, 0], sheet: [0, 0], wet: 0, air: 0, burst: 0, marks: 0, v: 1.1 };
const h_place = (o, k, S1, t) => {
  const S = { ...h_FIN, ...S1 }, sl = h_sL(Math.max(.36, S.L)), sr = h_sR(Math.max(.36, S.R));
  h_off(o.bend, k, S.bend, 3.2, .55); h_off(o.str, k, S.str, -3, .55); h_off(o.capL, k, S.capL, -2.6, .35, .16); h_off(o.capR, k, S.capR, 2.4, .35, .16); h_off(o.tcap, k, S.tc, 2, .1, .3);
  h_off(o.up, k, S.up, 2.8, -.2); h_off(o.lowA, k, S.la, 2.8, S.lbz === -.2 ? -.2 : .6); h_off(o.lowB, k, S.lb, 2.8, S.lbz); h_off(o.acap, k, S.ac, 1.8, .6, .05); h_off(o.roof, k, S.roof, 2.8); h_off(o.gant, k, 0, 0);
  o.gant.position.y = 2.6 * S.gant; o.gant.visible = S.gant < .999; o.grow.scale.y = Math.max(.001, S.lg); o.grow.visible = S.lg > .01; o.port.visible = S.port > .01; o.port.scale.setScalar(Math.max(.001, S.port)); o.port.position.set(.55, 1.192, 0);
  o.hole.visible = S.hole > .01; o.hole.scale.set(Math.max(.01, S.hole), Math.max(.01, S.hole), 1);
  o.disc.visible = S.disc < 1.99; o.disc.position.x = S.disc < 1 ? h_lerp(-.3, .24, S.disc) : h_lerp(.24, 3, S.disc - 1);
  o.vent.visible = Math.abs(S.vx) < .999 && S.vy < .999; o.vent.position.set(3 * S.vx, 1.6 * S.vy, 0); o.vg.scale.y = S.top - 1.27; o.vg.position.y = (S.top + 1.27) / 2; o.vr.position.set(.8, S.top, 0);
  // plug and chain
  const py = h_lerp(1.485, 1.86, S.plug); o.plug.position.y = py; o.pulley.rotation.z = (py - 1.485) / .04;
  o.chain.refresh(i => { const y = py + .083 + i * .021; return y > 2.1 ? null : { at: [-.3, y, 0], rot: [0, i % 2 ? 1.57 : 0, 0] }; });
  // tap and bowl
  o.lever.rotation.y = -1.1 * S.tap; const low = Math.max(1.503, S.B); h_bar(o.stream, -.5, -.25, low, S.tap > .03 ? 2.02 : low); o.stream.scale.x = o.stream.scale.z = .35 + .65 * S.tap;
  o.film.visible = S.tap > .1 && S.B < 1.49 && S.plug > .1;
  const full = S.B > 1.468, n = o.face.userData.n, fp = o.face.geometry.attributes.position, rb = h_rin(S.B); o.face.visible = o.top.visible = full; o.lip.visible = full && S.bul > .003;
  if (full) { for (let i = 0; i <= n; i++) { const y = h_E + (S.B - h_E) * Math.pow(i / n, 2), r = h_rin(y); fp.setXYZ(i * 2, -.3 - r, y, .004); fp.setXYZ(i * 2 + 1, -.3 + r, y, .004); } fp.needsUpdate = true; o.face.geometry.computeVertexNormals(); const g = 1 + S.bul; o.top.position.set(-.3, S.B, .003); o.top.scale.set(rb * g, Math.max(.003, S.bul), rb * g); o.lip.position.set(-.3, S.B, .004); o.lip.scale.set(rb * g, Math.max(.003, S.bul), 1); }
  // water in the pipes
  h_bar(o.col, -.3, 0, ...S.col); h_bar(o.fall, -.3, 0, ...S.fall);
  if (S.L > .36) h_wrap(o.pud, S.L >= .74 ? h_E - Math.min(S.L, h_E) : h_S0, S.R >= .94 ? h_S3 : S.R >= .74 ? h_S1 + S.R - .74 : h_S1, { L: S.L, R: S.R }); else o.pud.visible = false;
  const ib = Math.min(S.inB, sl), oa = Math.max(S.outA, h_S3);
  if (S.inF > .01) h_wrap(o.inn, S.inA, ib, { f: S.inF }); else o.inn.visible = false;
  if (S.outF > .01) h_wrap(o.out, oa, S.outB, { f: Math.min(1, S.outF) }); else o.out.visible = false;
  h_dr(o.cA, S.cA, 90); h_dr(o.cB, S.cB, 90); h_dr(o.sheet, S.sheet, 80); o.wet.visible = S.wet > .01; o.wet.scale.set(Math.max(.01, S.wet), 1, Math.max(.01, S.wet * .7)); o.marks.visible = S.marks > .5;
  // pale bubbles show which way water runs
  o.bub.refresh(i => {
    const q = k.rand(i + 20), z = k.rand(i + 60);
    if (i < 48) { const s = h_fr(q + t * S.v / h_END) * h_END, run = S.inF > .01 || S.outF > .01; if (!run) return null; let f = 0; if (s < sl) { if (S.inF > .01 && s > S.inA && s < ib) f = S.inF; } else if (s < Math.min(sr, h_S3)) f = S.L > .36 ? 1 : 0; else if (S.outF > .01 && s > oa && s < S.outB) f = Math.min(1, S.outF); if (!f) return null;
      const [x, y, nx, ny] = h_at(s), rr = h_r * h_lerp(Math.sqrt(f), 1, ny), u = h_lerp((z - .5) * 1.3 * rr, -h_r * .9 + z * 1.7 * f * h_r, ny); return { at: [x + nx * u, y + ny * u, Math.sqrt(Math.max(0, rr * rr - u * u)) * .97], s: .7 + .7 * k.rand(i) }; }
    if (i < 56) return S.tap > .3 ? { at: [-.5 + (z - .5) * .02, h_lerp(2, low, h_fr(q + t * 2.2)), -.229], s: .7 } : null;
    if (i < 68) { const u = h_fr(q + t * 1.1); if (S.sheet[1] - S.sheet[0] < .05 || u < S.sheet[0] || u > S.sheet[1]) return null; return { at: [-1.062 - u * .014, 1.9 - 1.88 * u, .02 + (z - .5) * .05], s: 1.1 }; }
    const u = h_fr(q + t * 1.7); return S.burst > .02 ? { at: [(i % 2 ? .3 : .1) + (z - .5) * .12, h_lerp(i % 2 ? .6 : .4, i % 2 ? 1 : .52, u), .08], s: S.burst * 2 * Math.sin(u * 3.14) } : null;
  });
  o.air.refresh(i => { if (S.air < .02) return null; const u = h_fr(k.rand(i + 5) + t * .8), y = h_lerp(Math.min(S.top + .22, 2.6), .32, u), out = Math.max(0, y - S.top); return { at: [.8 + (k.rand(i + 31) - .5) * (.11 + out * 1.2), y, .06 + k.rand(i + 77) * .025], s: S.air * (.7 + .5 * k.rand(i)) * Math.min(1, u * 9, (1 - u) * 9) }; });
  o.tank.refresh(i => ({ at: [.25 + (k.rand(i) - .5) * 1.25 + Math.sin(t * .628 + i) * .04, .185 + (k.rand(i + 8) - .5) * .07 + Math.sin(t * 1.256 + i * 2) * .012, (k.rand(i + 4) - .5) * .26 + .04], s: .9 }));
  const A = S.A === undefined ? { r: 'main', reach: h_block(S.R), Q: .9 } : S.A, Bs = S.Bs === undefined ? { r: 'vent', reach: S.top + .58 } : S.Bs;
  h_dots(o.sA, k, o.rt, A, t, S.top); h_dots(o.sB, k, o.rt, Bs, t, S.smTop || S.top);
};
// water let through by the tap between two moments
const h_F = .22, h_run = (k, t, a, b) => {
  const P = (x, y) => k.prog(t, x, y), on = P(a + .5, a + .8) - P(b + .5, b + 1.1), wob = .006 * Math.sin(t * 5) * on;
  return { tap: P(a, a + .2) - P(b, b + .2), inF: t > a + .25 && t < b + .56 ? h_F : 0, inA: .5 * P(b + .2, b + .55), inB: .52 * P(a + .25, a + .55), L: h_REST + .075 * on - wob, R: h_lerp(h_REST, .992 + .176 * h_F, on) + wob * .5, outF: h_F * on, outB: h_lerp(h_S3, h_END, P(a + .6, a + 1)) };
};
// plug up with the air pipe open: rush, gulp of air, puddle rocks and stays
const h_drain = (k, t, t0, m, B0) => {
  const P = (a, b) => k.prog(t, t0 + a * m, t0 + b * m), x = t - t0 - 2 * m; let L = h_REST + .49 * P(.3, .6), R = h_REST + .21 * P(.4, .7);
  if (t > t0 + 1.6 * m) L = h_lerp(h_E, .86, P(1.6, 2)); if (t > t0 + 1.7 * m) R = h_lerp(1.18, 1, P(1.7, 2));
  if (x > 0) { const a = .11 * Math.exp(-1.7 * x) * Math.cos(8 * x); L = h_REST - a; R = Math.min(1, h_REST + a); }
  const away = P(.35, .7) * (1 - P(2.2, 2.9));
  return { L, R, plug: P(0, .5), B: h_lerp(B0, h_E, P(.4, 1.85)), outF: P(.5, .8) * (1 - .5 * P(1, 1.4)) * (1 - P(1.75, 2.2)), outB: h_lerp(h_S3, h_END, P(.5, .95)), air: P(.8, 1) * (1 - P(2.2, 2.6)), v: 2.2, A: { r: 'main', reach: h_block(Math.min(R, 1)) * (1 - away), Q: .9 } };
};
// camera shots: [start, box, fill, yaw, pitch, end view]
const h_cam = (K, k, t, d, L) => { let i = 0; while (i < L.length - 1 && t >= L[i + 1][0]) i++; const [a, on, fill, yaw, pitch, to] = L[i], e = i < L.length - 1 ? L[i + 1][0] : d; K.fit({ on, fill, yaw, pitch }, to || { on, fill: fill * 1.06, yaw: yaw + (i % 2 ? -4 : 4), pitch: pitch + 1 }, (t - a) / (e - a), { fov: 42, t }); };
const h_tag = (K, k, t, s, at, a, b, dx, dy) => { if (t >= a && t < b) K.label(s, at, { p: k.prog(t, a, a + .25), dx, dy }); };
const h_ALL = [[-1.05, 0, 0], [1.05, 2.15, 0]], h_FIRST = [[-1, .33, 0], [.72, 2.1, 0]], h_U = [[-.42, .32, 0], [.42, 1.2, 0]], h_DIP = [[-.42, .32, 0], [.42, 1, 0]], h_ARM = [[-.42, .3, 0], [.92, 1.3, 0]], h_SURF = [[.12, .72, 0], [.62, 1.2, 0]], h_BOWL = [[-1.02, 1.35, 0], [.42, 2.1, 0]], h_SINK = [[-1.02, .3, 0], [.95, 2.1, 0]], h_PLUG = [[-.6, 1.42, 0], [0, 1.95, 0]], h_HOLE = [[-.25, 1.6, -.6], [.35, 1.98, -.4]], h_SLOT = [[-.5, .62, 0], [.3, 1.06, 0]], h_TALL = [[-.6, 0, 0], [1.3, 3.6, 0]];
const h_VIEW1 = { on: h_FIRST, fill: 1, yaw: -4, pitch: 5 };
// how far the machine has grown: nothing between bowl and tank, then the bend alone, then with plug
const h_BARE = { gant: 1, bend: 1, up: 1, lb: 1, ac: 1, port: 0, vx: 1, roof: 1, hole: 0, capR: 0, tc: 0, L: 0, R: 0, A: null, Bs: null, top: 1.27 };
const h_BENT = { ...h_BARE, bend: 0, capR: 1, L: h_REST, R: h_REST, A: undefined };
const h_JOIN = { ...h_BENT, gant: 0, up: 0, lb: 0, ac: 0, port: 1, hole: 1 };
window.SCENES = [
  { build(K, k) { const o = h_machine(K, k); o.ring = K.ring(.05, .013, 'metal', { color: '#ffd04a' }); o.world.put(o.ring); return o; },
    draw(o, t, d, k, K) {
      const P = (a, b) => k.prog(t, a, b), r = h_run(k, t, -5, 6.9), go = P(7.5, 8.4), back = P(7.45, 7.95);
      h_place(o, k, { ...r, up: go, lb: go, vx: go, roof: go, gant: P(7.6, 8.4), bend: P(7.95, 8.9), hole: 1 - P(8.35, 8.65), capR: 1 - P(8.55, 9.02), A: { r: 'main', reach: h_block(r.R) * (1 - back), Q: .9 }, Bs: { r: 'vent', reach: 4.03 * (1 - back) } }, t);
      const s = t < 2.75 ? h_lerp(-.25, .5, k.clamp((t - 2.25) / .5)) : h_lerp(.5, h_S0 + .15 * Math.PI, k.prog(t, 2.75, 3.15, k.out)), [x, y, nx, ny] = h_at(s);
      o.ring.visible = t > 2.25 && t < 3.5; o.ring.position.set(x - nx * .042 * ny, y - ny * .042, .07); o.ring.rotation.set(0, .5 * (1 - P(2.8, 3.15)), t * 3); o.ring.scale.setScalar(Math.max(.01, P(2.25, 2.4) * (1 - P(3.3, 3.5))));
      h_cam(K, k, t, d, [[0, h_FIRST, 1, -4, 5, { on: h_FIRST, fill: 1.01, yaw: 4, pitch: 6 }], [2.2, h_DIP, .95, -24, -4], [3.5, h_SURF, .95, 22, 10], [7.35, h_ALL, .97, -2, 5]]);
      h_tag(K, k, t, 'WATER', [0, .47, .09], .5, 2.1, 0, -130); h_tag(K, k, t, 'SMELL', [.42, 1.06, .09], 1, 2.1, 120, 150); h_tag(K, k, t, 'SMELL', [.36, 1.08, .09], 4.4, 7.1, 250, 330);
    } },
  { build(K, k) { return h_machine(K, k); },
    draw(o, t, d, k, K) {
      const P = (a, b) => k.prog(t, a, b), full = o.rt.straight.len, late = t > 4.7;
      const fall = t < 4 ? [h_lerp(1.46, .1, k.clamp((t - 1.72) / .25)), h_lerp(1.46, .1, k.clamp((t - 2.75) / .25))] : [Math.max(h_lerp(1.46, .865, k.clamp((t - 6.4) / .2)), h_lerp(.865, 1.46, P(6.6, 7.5))), 1.46];
      h_place(o, k, { ...h_BARE, capL: P(.05, .45), str: 1 - P(.3, 1.25), tap: P(1.4, 1.6) - P(2.5, 2.7) + P(6.1, 6.3) - P(8.25, 8.5), fall: t < 1.72 || (t > 3.01 && t < 6.4) ? [0, 0] : fall, col: [.865, h_lerp(.865, 1.46, P(6.6, 7.5))], B: h_lerp(h_E, 1.56, P(7.45, 8.5)), disc: t < 4.95 ? 2 - P(4.65, 4.95) : 1 - P(4.95, 5.3),
        A: late ? { r: 'straight', reach: .655, Q: .9 } : { r: 'straight', reach: full * P(2.85, 4.2) }, Bs: late ? { r: 'straight', reach: full, min: .78, sc: 1 - P(5, 5.6) } : null }, t);
      h_cam(K, k, t, d, [[0, h_ALL, .97, 3, 5], [2.85, [[-.75, .75, 0], [.15, 1.75, 0]], .95, -20, 8], [4.7, h_SLOT, .95, 20, 10], [6.65, [[-1, .75, 0], [.4, 2.05, 0]], .98, -2, 6]]);
      h_tag(K, k, t, 'SMELL', [-.24, 1.2, .08], 3.2, 4.65, 230, 60); h_tag(K, k, t, 'LID', [-.19, .865, .06], 5.15, 6.55, 200, -190);
    } },
  { build(K, k) { return h_machine(K, k); },
    draw(o, t, d, k, K) {
      const P = (a, b) => k.prog(t, a, b); let w;
      if (t < 4.45) { const fill = h_lerp(.34, h_REST, P(3.05, 3.75)), o1 = P(3.6, 3.75) - P(4, 4.4); w = { tap: P(2.65, 2.8) - P(3.25, 3.45), L: t < 3.05 ? 0 : fill + .04 * o1, R: t < 3.05 ? 0 : h_lerp(fill, 1.02, o1), inF: t > 2.85 && t < 3.75 ? h_F : 0, inA: .5 * P(3.4, 3.74), inB: 1.2 * k.clamp((t - 2.85) / .25), outF: .16 * o1, outB: h_lerp(h_S3, h_END, P(3.65, 3.95)) }; } else w = h_run(k, t, 4.45, 5.3);
      const probe = t > 7.4 ? .05 * Math.abs(Math.sin((t - 7.4) * 2.2)) : 0;
      h_place(o, k, { ...h_BARE, ...w, disc: t < 1.1 ? P(.45, .95) : 1 + P(1.2, 1.7), B: h_lerp(1.56, h_E, P(.6, 1.05)), col: [h_lerp(.865, .1, P(.7, .95)), h_lerp(1.46, .1, P(1, 1.35))], str: P(1.45, 2.15), capL: 1 - P(2.1, 2.6), capR: P(1.45, 1.9), bend: 1 - P(1.85, 2.7), A: t < 1.4 ? { r: 'straight', reach: .655 * (1 - P(.5, .8)), Q: .9 } : { r: 'main', reach: (h_block(w.R) - probe) * P(5.85, 6.75), Q: .9 } }, t);
      h_cam(K, k, t, d, [[0, h_SLOT, .85, 26, 12], [1.45, h_ALL, .97, -3, 5], [4.5, h_U, .88, -20, 6], [6.3, h_SURF, .92, 24, -3], [7.4, h_ARM, .88, -3, 4]]);
      h_tag(K, k, t, 'PUDDLE', [-.28, .68, .09], 3.1, 4.45, -230, 60); h_tag(K, k, t, 'SMELL', [.36, 1.08, .09], 6.6, 7.35, 250, 330); h_tag(K, k, t, 'SMELL', [.42, 1.06, .09], 7.6, 9.9, 105, 190);
    } },
  { build(K, k) { return h_machine(K, k); },
    draw(o, t, d, k, K) {
      const P = (a, b) => k.prog(t, a, b), r = h_run(k, t, .5, 1.95);
      h_place(o, k, { ...h_BENT, ...r, tap: P(.5, .7), gant: 1 - P(0, 1.3), plug: 1 - P(1.5, 2.25), B: h_lerp(h_E, 1.925, k.prog(t, 2.3, 4.6, x => Math.pow(x, .8))), bul: .03 * P(4.4, 4.95), sheet: [0, k.clamp((t - 4.9) / .45)], wet: .36 * k.prog(t, 5.3, 6.47, k.out) }, t);
      h_cam(K, k, t, d, [[0, h_PLUG, .95, 12, 24], [2.9, h_BOWL, .9, -3, 9], [4.5, [[-1.15, 1.5, 0], [-.6, 2, 0]], .85, -18, -3], [5.45, h_ALL, .97, 2, 6]]);
      h_tag(K, k, t, 'PLUG', [-.24, 1.51, .09], 2.05, 2.88, 230, -130); h_tag(K, k, t, 'RIM', [-.98, 1.94, .01], 4.6, 5.42, 260, -130);
    } },
  { build(K, k) { return h_machine(K, k); },
    draw(o, t, d, k, K) {
      const P = (a, b) => k.prog(t, a, b), head = .7 * k.clamp((t - .9) / .9) + .3 * k.clamp((t - 2.1) / .85);
      h_place(o, k, { ...h_BENT, gant: 0, plug: 0, tap: 1 - P(5.1, 5.35), up: 1 - P(0, .55), hole: P(.5, .95), la: 0, lg: P(1.75, 2.7), port: P(1.7, 2), B: h_lerp(1.925, h_OV, P(3.3, 4.7)) + .015 * P(4.3, 4.7) * (1 - P(5.3, 5.7)), bul: .03 * (1 - P(3.1, 3.5)), cA: [P(5.45, 6), head], outA: h_S3 + .11, outF: .2 * P(2.9, 3) * (1 - P(5.9, 6.2)), outB: h_lerp(h_S3 + .11, h_END, P(2.95, 3.3)), sheet: [k.clamp((t - 3.7) / .6), 1], wet: .36 + .06 * P(0, 3) - .42 * P(4.3, 6.8), Bs: { r: 'chan', reach: o.rt.chan.len * P(5.95, 7.5) } }, t);
      h_cam(K, k, t, d, [[0, h_HOLE, .95, 16, 16], [1.75, [[-.5, .25, 0], [1, 2, 0]], 1, 10, 6], [4.2, h_HOLE, 1, -26, 12], [5.5, h_ALL, .97, 4, 5], [7.35, [[-.25, 1.62, -.55], [.3, 2.05, -.4]], .95, -8, 20]]);
      h_tag(K, k, t, 'OVERFLOW', [.02, 1.82, -.48], .95, 1.72, -240, -170); h_tag(K, k, t, 'OVERFLOW', [.02, 1.82, -.48], 4.35, 5.45, -200, -190); h_tag(K, k, t, 'SMELL', [.56, 1.42, .04], 6.4, 7.3, 150, -130); h_tag(K, k, t, 'SMELL', [-.03, 1.9, -.36], 7.7, 9.4, -230, -110);
    } },
  { build(K, k) { return h_machine(K, k); },
    draw(o, t, d, k, K) {
      const P = (a, b) => k.prog(t, a, b), R = t < 8.2 ? h_REST + .21 * P(5.5, 5.9) : h_lerp(1.18, h_LOW, P(8.2, 8.75)), L = t < 7.5 ? h_REST + .49 * P(5.35, 5.7) : h_lerp(h_lerp(h_E, .5, P(7.5, 8.3)), h_LOW, P(8.3, 8.7));
      const open = t > 8.9, A = open ? { r: 'main', reach: o.rt.main.len * P(9, 10.3) } : { r: 'main', reach: h_block(h_REST) * (1 - P(5.45, 6)), Q: .9 };
      h_place(o, k, { ...h_JOIN, la: P(.3, .85), lbz: .6, lb: 1 - P(.95, 1.65), ac: 1 - P(.6, 1.05), plug: P(4.95, 5.75), B: h_lerp(h_OV, h_E, P(5.5, 7.5)), L, R, outF: P(5.6, 5.9) * (1 - P(8.6, 8.95)), outB: h_lerp(h_S3, h_END, P(5.7, 6.2)), outA: h_lerp(h_S3, h_END, P(8.3, 8.9)), v: 2.6, burst: P(7.9, 8.2) * (1 - P(9, 9.7)), marks: t > 7.95 ? 1 : 0, A, Bs: { r: 'chan', reach: o.rt.chan.len, sc: 1 - P(0, .4) } }, t);
      h_cam(K, k, t, d, [[0, [[.25, .95, 0], [.85, 1.5, 0]], .95, 18, 8, { on: [[-.45, .95, 0], [.75, 1.5, 0]], fill: .95, yaw: 8, pitch: 7 }], [1.8, h_U, .92, -20, 5], [4.05, h_ALL, .97, 2, 5], [4.85, h_PLUG, .95, -10, 24], [6.7, h_SINK, .98, 2, 5], [7.95, h_U, .95, 20, -4], [9.2, h_DIP, .88, 0, 3], [11.5, h_ALL, .95, -4, 6]]);
      h_tag(K, k, t, 'OLD LEVEL', [-.19, .975, .12], 8.3, 9.15, 190, 10); h_tag(K, k, t, 'OLD LEVEL', [-.19, .975, .12], 9.3, 11.4, 210, 0); h_tag(K, k, t, 'GAP', [0, .5, .06], 9.5, 11.4, 0, -190);
    } },
  { build(K, k) { return h_machine(K, k); },
    draw(o, t, d, k, K) {
      const P = (a, b) => k.prog(t, a, b); let w;
      if (t < 5) { const lev = h_lerp(h_LOW, h_REST, P(1.75, 2.2)); w = { tap: P(1.45, 1.6) - P(3, 3.15), plug: 1 - P(2, 2.4), B: h_lerp(h_E, h_OV, P(2.35, 3.15)), L: lev, R: lev, inF: t > 1.6 && t < 2.5 ? h_F : 0, inB: 1.2 * k.clamp((t - 1.6) / .2), inA: .5 * P(2.2, 2.5), A: t < 1.75 ? { r: 'main', reach: o.rt.main.len } : { r: 'main', reach: h_lerp(h_block(.5), h_block(h_REST), P(1.75, 2.2)), Q: .9 } }; } else w = h_drain(k, t, 5, 1, h_OV);
      h_place(o, k, { ...h_JOIN, ...w, tc: P(3.35, 4.3), marks: t < 3.1 || t > 6.75 && t < 8.1 ? 1 : 0, Bs: { r: 'vent', reach: 1.85 * P(7.8, 9) } }, t);
      h_cam(K, k, t, d, [[0, h_U, .92, -22, -4], [1.6, h_ALL, .97, 3, 5], [3.15, [[.5, .95, 0], [1.1, 1.5, 0]], .9, 22, 22], [5.3, [[-1, .9, 0], [.95, 2, 0]], .96, -2, 6], [6.75, h_U, .9, -18, 6], [8.1, [[.35, 1, 0], [1.05, 1.65, 0]], .9, 16, 8]]);
      h_tag(K, k, t, 'OLD LEVEL', [-.19, .975, .12], .4, 1.55, 190, 10); h_tag(K, k, t, 'AIR', [.8, 1.38, .08], 5.9, 6.72, -70, -240); h_tag(K, k, t, 'SMELL', [.78, 1.42, .06], 8.9, 10.3, 190, -130);
    } },
  { build(K, k) { return h_machine(K, k); },
    draw(o, t, d, k, K) {
      const P = (a, b) => k.prog(t, a, b), top = 1.75 + .75 * P(1.7, 2.35) + .95 * P(3.7, 4.35), sm = t < .9 ? h_lerp(1.27, 1.75, P(.5, .85)) : top;
      h_place(o, k, { ...h_JOIN, tc: 1, vx: 0, vy: 1 - P(.05, .65), top, smTop: sm, roof: 1 - P(2.85, 3.65), plug: 1 - P(5.2, 5.75), tap: P(5.55, 5.75) - P(6.6, 6.8), B: h_lerp(h_E, 1.62, P(5.8, 6.85)), Bs: { r: 'vent', reach: sm + .58 } }, t);
      h_cam(K, k, t, d, [[0, [[.35, 1, 0], [1.1, 1.95, 0]], .95, 18, 8], [1.6, [[-1, .3, 0], [1.05, 2.75, 0]], 1, -2, 5], [3.5, h_TALL, 1.08, -18, 3], [5.1, h_BOWL, .88, -6, 20], [6.3, h_U, .92, 3, 5]]);
      h_tag(K, k, t, 'TOO SHORT', [.84, 1.75, .09], 1, 1.58, 130, -150); h_tag(K, k, t, 'ROOF', [.42, 3.1, .3], 3.9, 5.05, -230, -70);
    } },
  { build(K, k) { return h_machine(K, k); },
    draw(o, t, d, k, K) {
      const P = (a, b) => k.prog(t, a, b), on = P(2.65, 2.85) - P(3.1, 3.38); let w = { plug: 0, B: h_lerp(1.62, h_OV + .015, P(.45, 2.15)) - .015 * P(2.8, 3.2), inF: t > 2.55 && t < 3.3 ? .1 : 0, inA: .21 + .28 * P(3.05, 3.3), inB: .21 + .3 * P(2.55, 2.7), L: h_REST + .05 * on, R: h_REST + .045 * on, outF: .12 * on, outB: h_lerp(h_S3, h_END, P(2.7, 2.95)) };
      if (t > 3.4) w = h_drain(k, t, 3.4, 1.55, h_OV);
      h_place(o, k, { ...w, tap: P(.25, .5) - P(2.8, 3), cB: [P(2.95, 3.25), k.clamp((t - 2.05) / .5)] }, t);
      h_cam(K, k, t, d, [[0, h_TALL, 1.1, -4, 4, { on: h_ALL, fill: 1, yaw: 2, pitch: 5 }], [2, h_HOLE, 1, -24, 13], [3.3, h_PLUG, .95, 10, 22], [4.3, h_SINK, .98, -2, 6, { on: [[-.5, 0, 0], [1, 1.4, 0]], fill: .98, yaw: 2, pitch: 5 }], [5.25, [[.45, .9, 0], [1.05, 1.7, 0]], .95, 18, 8], [6.55, h_U, .94, -20, -4]]);
      h_tag(K, k, t, 'OVERFLOW', [.02, 1.82, -.48], 2.1, 3.25, -200, -190); h_tag(K, k, t, 'AIR', [.84, 1.45, .07], 5.4, 6.5, 190, -110);
    } },
  { build(K, k) { return h_machine(K, k); },
    draw(o, t, d, k, K) {
      const P = (a, b) => k.prog(t, a, b), T = t - d, dry = h_lerp(h_REST, .44, k.clamp((t - 3) / 2.5)), lp = h_run(k, T, -50, 50); let w;
      if (t < 8) w = { L: dry, R: dry, A: t < 5.85 ? { r: 'main', reach: h_block(dry), Q: .9 } : { r: 'main', reach: h_lerp(h_block(.44), o.rt.main.len, P(5.85, 7.2)) } };
      else { const f = P(8.35, 9.05); w = { ...lp, tap: P(7.95, 8.15), inF: t > 8.15 ? h_F : 0, inB: 1.25 * k.clamp((t - 8.15) / .25), L: h_lerp(.44, lp.L, f), R: h_lerp(.44, lp.R, f), outF: h_F * P(8.9, 9.1), outB: h_lerp(h_S3, h_END, P(8.95, 9.35)), A: t < 8.35 ? { r: 'main', reach: o.rt.main.len } : { r: 'main', reach: h_lerp(h_block(.5), h_block(lp.R), f), Q: .9 } }; }
      h_place(o, k, { ...w, marks: t > 2.85 && t < 7.55 ? 1 : 0 }, T);
      if (o.sun) { const e = k.clamp((t - 2.9) / 2.9), a = e * Math.PI * 4; o.sun.position.set(-3.6 + 3.6 * (1 - Math.cos(a)), 5.6, 5); o.sun.intensity = 105 * (.68 + .32 * Math.cos(a * 2)); }
      h_cam(K, k, t, d, [[0, h_SINK, .95, 3, 6, { on: h_U, fill: .85, yaw: -2, pitch: 4 }], [2.85, h_U, .94, -18, 5], [5.8, [[-.25, .33, 0], [.3, .75, 0]], .9, 20, -2], [7.55, h_U, .88, 3, 4, h_VIEW1]]);
      h_tag(K, k, t, 'PUDDLE', [0, .48, .09], 1.9, 2.8, 0, -170); h_tag(K, k, t, 'OLD LEVEL', [-.19, .975, .12], 3.7, 5.75, 190, 10); h_tag(K, k, t, 'GAP', [0, .5, .06], 6, 7.5, 0, -260);
    } },
];
window.SFX = [[2, 1.25, 'tick'], [3, 2.7, 'tick'], [4, 2.25, 'pop'], [6, 1.05, 'tick'], [8, .65, 'tick']];