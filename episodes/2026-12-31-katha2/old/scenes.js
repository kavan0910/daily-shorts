const h_cl = x => Math.max(0, Math.min(1, x));
const h_mix = (a, b, p) => a.map((v, i) => v + (b[i] - v) * p);
const h_GOLD = '#e8b04a';
const h_SEA = ['#16779c', '#2fb0bd', '#f2fffb'].map(c => new THREE.Color(c));
const h_SAND = ['#b8661a', '#e0922e', '#f7bb5a'].map(c => new THREE.Color(c));
const h_GREEN = ['#2f7a34', '#8cc04a'].map(c => new THREE.Color(c));
const h_dot = (r, m) => new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), m);
const h_br = t => .008 * Math.sin(t * 2.4);
const h_gold = K => K.mat('metal', h_GOLD, { rough: .25 });
const h_lac = (K, c) => K.mat('plastic', c, { rough: .32 });

// ---------- sea that can dry, heave and turn green in places ----------
const h_sea = (K, w, d, h, a) => Object.assign(K.sea({ w, d, h, wave: a }), { D: d, h0: h, a });
const h_roll = (s, t, o = {}) => {
  const all = o.all || 0; s.tick(t, all);
  if (!o.dry && !o.lift && !o.green) return s;
  const G = s.children[0].geometry, P = G.attributes.position, C = G.attributes.color, F = s.children[1].geometry, E = F.attributes.position;
  const c = new THREE.Color(), e = new THREE.Color();
  const pick = (A, q) => (q < .74 ? e.copy(A[0]).lerp(A[1], q / .74) : e.copy(A[1]).lerp(A[2], (q - .74) / .26));
  const dryAt = (x, z) => Math.max(all, o.dry ? o.dry(x, z) : 0), upAt = (x, z, dr) => (o.lift ? o.lift(x, z) * (1 - dr) : 0);
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), z = P.getZ(i), dr = dryAt(x, z), y = s.top(x, z, t, dr), up = upAt(x, z, dr), q = h_cl(((y - s.h0) / s.a + .7 + up * 1.6) / 1.9);
    P.setY(i, y + up); c.copy(pick(h_SEA, q)).lerp(pick(h_SAND, q), dr);
    if (o.green) c.lerp(e.copy(h_GREEN[0]).lerp(h_GREEN[1], q), o.green(x, z));
    C.setXYZ(i, c.r, c.g, c.b);
  }
  const n = E.count / 2;
  for (let i = 0; i < n; i++) { const x = E.getX(i), z = s.D / 2, dr = dryAt(x, z); E.setY(i, s.top(x, z, t, dr) + upAt(x, z, dr)); }
  P.needsUpdate = C.needsUpdate = E.needsUpdate = true; G.computeVertexNormals(); F.computeVertexNormals(); return s;
};
const h_ring = (cx, cz, R) => (x, z) => h_cl((R - Math.hypot(x - cx, z - cz)) / .35);
const h_storm = (amp, t) => (x, z) => { const Z = z - .4, m = Math.max(h_cl((-.42 - Z) / .7), .35 * h_cl((x - .35) / .8)); return amp * m * (.3 + .7 * Math.pow(.5 + .5 * Math.sin(x * 2.1 - t * 1.9 + Z * 1.7), 1.5)); };

// ---------- the shore: sea all round, sand on the left ----------
const h_shore = (K, light) => {
  const w = K.stage({ light }), sea = h_sea(K, 5.6, 3, .34, .055), land = K.land(2.5, 1.4, .46), A = K.group(land), palm = K.palm(1.35, -.2);
  sea.position.set(0, 0, -.4); land.position.set(-1.55, 0, .42); palm.position.set(-2.25, .45, -.05); A.add(palm);
  [[-.33, .4, -.2, 1.5], [-.31, .39, .82, 1.3], [-1.3, .4, -.27, 1.4], [-.36, .4, 1.0, 1], [-1.95, .41, -.26, 1.7]].forEach((p, i) => { const s = K.stone(i); s.position.set(p[0], p[1], p[2]); s.scale.setScalar(p[3]); A.add(s); });
  const shells = K.many(12, h_dot(1, h_lac(K, '#fff0dc')), i => ({ at: [-2.5 + ((i * .77) % 2.1), .462, .72 + ((i * .37) % .36)], rot: [0, i, 0], s: [.022, .01, .015] }));
  const foam = K.many(64, h_dot(1, h_lac(K, '#f4fffb')), () => ({ s: 0 })); A.add(shells, foam); w.put(sea, A);
  return { world: w, sea, A, foam };
};
const h_foam = (o, t) => o.foam.refresh(i => { const back = i < 34, x = back ? -2.7 + i * .072 : -.28, z = back ? -.3 : -.28 + (i - 34) * .046, q = .5 + .5 * Math.sin(t * 1.7 + i * .6); return { at: [x, o.sea.top(x, z + .4, t) + .004, z], s: [.026 + .014 * q, .01, .024 + .008 * q] }; });

// ---------- figures ----------
const h_rama = K => {
  const r = K.doll({ who: 'rama' }), bow = K.bow(.95), gold = h_gold(K), glow = K.mat('glow', '#ffd25a', { power: 5 });
  const q = K.group(K.cyl(.048, .036, .34, h_lac(K, '#a3182c')), K.ring(.047, .009, gold, { at: [0, .16, 0], rot: [Math.PI / 2, 0, 0] }), K.ring(.04, .008, gold, { at: [0, -.1, 0], rot: [Math.PI / 2, 0, 0] }),
    ...[0, 1, 2, 3].flatMap(i => { const x = .02 * Math.cos(i * 1.57), z = .02 * Math.sin(i * 1.57); return [K.cyl(.005, .005, .16, 'plastic', { color: '#f0d9a8', at: [x, .2, z] }), K.ball(.015, h_lac(K, i % 2 ? '#d8322f' : '#f4a91c'), { at: [x, .275, z] })]; }));
  q.position.set(-.07, .17, -.175); q.rotation.z = .32; r.body.add(q);
  const tip = K.group(K.ball(.032, glow), ...[0, 1, 2, 3, 4, 5].map(i => K.ball(.009, glow, { at: [.02 * (i % 2), .07 * Math.cos(i * 1.047), .07 * Math.sin(i * 1.047)] }))), lamp = K.lamp('#ffb84a', 0, [.33, 0, 0], 2.4);
  tip.position.x = .33; bow.shaft.add(tip, lamp); bow.position.x = -.05; r.hold.R.add(bow); r.bow = bow; r.tip = tip; r.tipLamp = lamp; return r;
};
const h_tip = (r, v, t) => { r.tip.scale.setScalar(Math.max(.001, v)); r.tip.rotation.x = t * 5; r.tipLamp.intensity = 2.5 * v; };
const h_aim = (r, p, o = {}) => {
  const a = o.a || 0, y = o.y ?? .76, X = .3 + .2 * p, n = .15 + .27 * p, c = Math.cos(a), s = Math.sin(a);
  r.bow.visible = true; r.bow.pull(o.empty ? 0 : p); r.bow.shaft.visible = !o.empty; r.bow.rotation.set(0, 0, a); r.bow.position.set(-.05 * c, -.05 * s, 0);
  r.pose({ R: [X, y, .17], L: o.L || [X - n * c, y - n * s, .17], look: o.look || 0, nod: o.nod || 0, lean: o.lean || 0, sit: o.sit || 0 });
};
const h_rest = (r, t, o = {}) => {
  r.bow.visible = !o.noBow; r.bow.pull(0); r.bow.shaft.visible = false; r.bow.rotation.set(0, 0, 0); r.bow.position.set(-.05, 0, 0);
  r.pose({ R: o.R || [.36, .6 + h_br(t), .12], L: o.L || [-.23, .39 + h_br(t), .06], look: o.look || 0, nod: o.nod || 0, lean: o.lean || 0, sit: o.sit || 0 });
};
const h_monkey = (K, i) => { const m = K.doll({ who: 'monkey', skin: ['#a8683a', '#8f5a34', '#b87a48', '#9a6038'][i % 4], dress: ['#2f8f8b', '#c8371f', '#7a4fa3', '#3f8f3f'][i % 4] }); m.scale.setScalar(.9); return m; };
const h_nala = K => { const m = K.doll({ who: 'monkey', skin: '#c98a4e', dress: '#f1e3c0', trim: '#1f5fd0', shawl: '#1f5fd0' }); m.scale.setScalar(.9); return m; };
const h_GY = -.57;
const h_god = K => { const g = K.doll({ who: 'ocean' }); g.scale.setScalar(1.9); g.position.set(.55, h_GY, -.85); return g; };
const h_go = (g, a, b, p) => { const m = Math.sin(p * Math.PI * 4); g.position.set(a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p + Math.abs(m) * .022, a[2] + (b[2] - a[2]) * p); g.rotation.z = m * .035; };

// ---------- places and props ----------
const h_diya = (K, at) => {
  const fl = K.ball(.02, K.mat('glow', '#ffc65a', { power: 4 }), { at: [0, .075, 0] }), l = K.lamp('#ffb45a', 0, [0, .14, .03], 3), g = K.group(K.lathe([[.001, 0], [.03, .004], [.055, .03], [.06, .045]], h_gold(K)), K.ball(.045, h_lac(K, '#7a3a14'), { at: [0, .026, 0] }), fl, l);
  g.children[1].scale.y = .4; g.position.set(...at); g.set = (v, t) => { const f = 1 + .12 * Math.sin(t * 13) + .08 * Math.sin(t * 21); fl.visible = v > .02; fl.scale.set(.7 * v + .001, 1.6 * v * f + .001, .7 * v + .001); l.intensity = 1.5 * v * f; }; return g;
};
const h_isle = (K, sx, sz) => { const q = K.lathe([[1.1, 0], [1.05, .2], [.95, .42], [.8, .49], [.001, .5]], 'sand', { color: '#ffd98a' }); q.scale.set(sx, 1, sz); return q; };
const h_lanka = (K, sx, sz, ps, pz) => { const p = K.palace({ s: ps }), l = K.lamp('#ffc05a', 2.5, [0, .49 + ps * .8, pz + ps * .9], 3); p.position.set(0, .485, pz); return K.group(h_isle(K, sx, sz), p, l); };
const h_sita = K => {
  const s = K.doll({ who: 'sita', sad: 1 }), palm = K.palm(1.5, -.45), a = h_diya(K, [-.45, .49, .42]), b = h_diya(K, [.32, .49, .5]), g = K.group(h_isle(K, 1.25, .85), palm, a, b, s);
  palm.position.set(.52, .48, -.3); s.position.set(-.08, .49, .18); s.rotation.y = .4; g.sita = s; g.a = a; g.b = b; return g;
};
const h_groundBow = K => { const b = K.bow(.95); b.shaft.visible = false; b.position.set(-.42, .485, .42); b.rotation.x = Math.PI / 2; return b; };
const h_tree = (K, s, col) => {
  const L = [[0, .62, 0, .2], [-.16, .55, .03, .15], [.17, .56, .02, .15], [.02, .55, .14, .15], [0, .55, -.14, .15], [.06, .76, 0, .13]], g = K.group(K.tube([[0, -.05, 0], [.02, .2, 0], [-.01, .42, 0], [0, .6, 0]], .028, h_lac(K, '#7a4a28'), { seg: 24 }), K.tube([[0, .32, 0], [.09, .42, .04], [.17, .5, .08]], .014, h_lac(K, '#7a4a28'), { seg: 14 }));
  L.forEach((p, i) => g.add(K.ball(p[3], h_lac(K, ['#2f8a3e', '#46a04a', '#3a9444'][i % 3]), { at: [p[0], p[1], p[2]] })));
  const fr = K.group(); for (let i = 0; i < 10; i++) { const p = L[i % 6], a = -1.1 + (i * .83) % 2.2, b = -.5 + (i * .47) % 1; fr.add(K.ball(.032, h_lac(K, col), { at: [p[0] + p[3] * Math.sin(a) * Math.cos(b), p[1] + p[3] * Math.sin(b), p[2] + p[3] * Math.cos(a) * Math.cos(b)] })); }
  g.add(fr); g.fruit = fr; g.s = s; return g;
};
const h_hive = K => { const g = K.group(K.lathe([[.001, -.2], [.05, -.17], [.085, -.1], [.09, -.04], [.06, 0], [.018, .035]], h_lac(K, '#f0a21c')), ...[[.055, -.165], [.086, -.1], [.091, -.045], [.062, 0]].map(p => K.ring(p[0], .01, h_lac(K, '#c97712'), { at: [0, p[1], 0], rot: [Math.PI / 2, 0, 0] })), K.ball(.017, K.mat('glow', '#ffb930', { power: 1.4 }), { at: [0, -.215, 0] })); g.position.set(.17, .43, .11); return g; };
const h_garden = (K, spots, S) => {
  const n = spots.length, u = c => h_dot(1, h_lac(K, c)), Z = () => ({ s: 0 }), leaf = K.many(n * 4, u('#3f9a46'), Z), stem = K.many(n, u('#4c8f3c'), Z), pa = K.many(n * 5, u('#f58bb0'), Z), pb = K.many(n * 5, u('#fff3f6'), Z), eye = K.many(n, u('#ffc52e'), Z), g = K.group(leaf, stem, pa, pb, eye);
  g.grow = (fn, t) => {
    const top = i => { const q = fn(i) * S, p = spots[i]; return [p[0] + Math.sin(t * 1.6 + i) * .014 * q, p[1] + .13 * q, p[2], q]; };
    leaf.refresh(j => { const i = Math.floor(j / 4), a = (j % 4) * 1.57 + i, q = Math.max(.0001, fn(i) * S), p = spots[i]; return { at: [p[0] + Math.cos(a) * .045 * q, p[1] + .03 * q, p[2] + Math.sin(a) * .045 * q], rot: [0, -a, .5], s: [.05 * q, .012 * q, .022 * q] }; });
    stem.refresh(i => { const p = spots[i], q = Math.max(.0001, fn(i) * S); return { at: [p[0], p[1] + .065 * q, p[2]], s: [.007 * q, .07 * q, .007 * q] }; });
    const pet = odd => j => { const i = Math.floor(j / 5); if (i % 2 !== odd) return null; const c = top(i), a = (j % 5) * 1.257 + i, q = Math.max(.0001, c[3]); return { at: [c[0] + Math.cos(a) * .032 * q, c[1], c[2] + Math.sin(a) * .032 * q], rot: [0, -a, .35], s: [.03 * q, .009 * q, .02 * q] }; };
    pa.refresh(pet(0)); pb.refresh(pet(1)); eye.refresh(i => { const c = top(i); return { at: [c[0], c[1] + .008 * c[3], c[2]], s: .016 * c[3] }; }); return g;
  }; return g;
};
const h_grass = (K, k, spots) => { const n = spots.length, q = K.many(n, new THREE.Mesh(new THREE.ConeGeometry(.013, .13, 6), h_lac(K, '#4f9e3e')), () => ({ s: 0 })); q.grow = (fn, t) => q.refresh(i => { const g = fn(i), p = spots[i]; return { at: [p[0], p[1] + .055 * g, p[2]], rot: [.12 * Math.sin(i), 0, .22 * Math.sin(i * 2.3) + .08 * Math.sin(t * 2 + i)], s: Math.max(.0001, g * (.7 + .7 * k.rand(i + 5))) }; }); return q; };
const h_north = K => {
  const sea = h_sea(K, 4.6, 3, .34, .1), m = K.lathe([[1.1, 0], [.95, .2], [.7, .42], [.4, .55], [.001, .6]], 'sand', { color: '#ffd98a' }), p1 = K.palm(.85, .15), p2 = K.palm(.65, -.2);
  sea.position.z = -.4; m.position.set(1.25, 0, -1.45); m.scale.set(.6, 1, .4); p1.position.set(1.2, .57, -1.45); p2.position.set(1.42, .52, -1.4); const g = K.group(sea, m, p1, p2); g.sea = sea; return g;
};
const h_spots = (k, n, sea, seed, z0, z1) => Array.from({ length: n }, (_, i) => { const x = (k.rand(i + seed) - .5) * 2.6, z = z0 + (z1 - z0) * k.rand(i * 1.7 + seed + 40); return [x, sea.top(x, z, 0, 1) - .005, z - .4]; });
const h_boat = (K, i) => {
  const n = 16, low = [], up = []; for (let j = 0; j <= n; j++) { const x = -1 + 2 * j / n; low.push([x * .5, .3 * x * x - .12]); up.push([x * .5, .2 * x * x + .06]); }
  const dark = ['#3a2430', '#2e2a3c', '#40291f'][i % 3], g = K.group(K.slab([...low, ...up.reverse()], .2, h_lac(K, dark), { bevel: .025 }));
  for (const s of [-1, 1]) { g.add(K.tube(up.map(p => [p[0], p[1] + .005, s * .125]), .012, h_gold(K), { seg: 40 })); for (let j = 0; j < 4; j++) { const q = K.ball(.05, h_lac(K, j % 2 ? '#7c1f2a' : '#4b4658'), { at: [-.27 + j * .18, .02, s * .13] }); q.scale.z = .35; g.add(q); } }
  g.add(K.cyl(.014, .018, .85, h_lac(K, '#5b3a22'), { at: [.12, .46, 0] }), K.ball(.026, h_gold(K), { at: [.12, .89, 0] }), K.slab([[0, 0], [.17, .03], [.27, .2], [.24, .4], [.12, .5], [0, .52]], .014, h_lac(K, '#5a1a2c'), { bevel: .008, at: [.14, .3, 0] }));
  const r = K.doll({ who: 'king', crown: 0, skin: '#8d5a38', dress: '#2f2a38', trim: '#6b2230', shawl: '#54202c' }); r.scale.setScalar(.55); r.position.set(-.16, -.14, 0); g.add(r); g.man = r;
  g.oars = [-1, 1].map(s => { const q = K.group(K.cyl(.009, .009, .5, h_lac(K, '#8a5a32'), { at: [0, -.12, 0] }), K.ball(.04, h_lac(K, '#8a5a32'), { at: [0, -.36, 0] })); q.children[1].scale.set(.7, 1.3, .25); q.position.set(-.02, .1, s * .16); q.rotation.x = -s * .7; g.add(q); return q; }); return g;
};

// ---------- arrow flight and strike ----------
const h_at = (A, B, arc, f) => { const p = h_mix(A, B, f); p[1] += arc * 4 * f * (1 - f); return p; };
const h_fly = (dart, A, B, arc, f) => { const p = h_at(A, B, arc, f), dx = B[0] - A[0], dz = B[2] - A[2], dy = B[1] - A[1] + arc * 4 * (1 - 2 * f); dart.position.set(p[0], p[1], p[2]); dart.rotation.set(0, Math.atan2(-dz, dx), Math.atan2(dy, Math.hypot(dx, dz))); };
const h_wake = (K, k, A, B, T, f0) => { const n = 150, life = .55; return K.spray({ n, kind: 'water', life, size: .022, spread: .35, dir: [0, 1.2, 0], floor: .3, from: j => { const b = (k.rand(j % n) + Math.floor(j / n)) * life, f = h_cl(b / T), p = h_mix(A, B, f); return [p[0], f < f0 ? -5 : .38, p[2]]; } }); };
const h_burst = (K, at) => {
  const glow = K.mat('glow', '#ffd25a', { power: 4 }), b = K.ball(.12, glow), r = [0, 1].map(() => K.ring(.3, .016, glow, { rot: [Math.PI / 2, 0, 0] })), l = K.lamp('#ffc15a', 0, [0, .35, .1], 5), g = K.group(b, ...r, l); g.position.set(...at);
  g.tick = u => { const on = u > 0 && u < 1; b.visible = on && u < .6; b.scale.setScalar(Math.max(.001, 1.9 * Math.sin(Math.PI * h_cl(u / .6)))); r.forEach((q, i) => { const v = u - i * .16; q.visible = v > 0 && v < .8; const s = .2 + 3.6 * h_cl(v); q.scale.set(s, s, Math.max(.05, 1 - v * 1.1)); }); l.intensity = on ? 16 * (1 - u) : 0; }; return g;
};

// ---------- Nala's bridge ----------
const h_N = 16;
const h_path = u => (u < 0 ? [-.35 + 1.35 * u, .46, .35 - .5 * u] : [-.35 + 1.35 * u, .475, .35 - 1.3 * u]);
const h_home = i => { const p = h_path((Math.floor(i / 2) + .5) / (h_N / 2)), s = i % 2 ? .13 : -.13; return [p[0] + .694 * s, .36, p[2] + .72 * s]; };
const h_land = i => .3 + 2.35 * Math.pow(i / (h_N - 1), .6);
const h_laid = t => Math.pow(h_cl((t - .3) / 2.35), 1 / .6);
const h_end = (K, light) => {
  const o = h_shore(K, light), L = h_lanka(K, .75, .55, .62, 0); L.position.set(1.45, 0, -1.3);
  o.st = Array.from({ length: h_N }, (_, i) => { const s = K.stone(i); s.scale.setScalar(2.1); return s; }); o.world.put(L, ...o.st); return o;
};
const h_stones = (o, t) => o.st.forEach((s, i) => { const T = h_land(i), H = h_home(i), u = (t - T + .45) / .45, v = t - T; s.visible = u > 0; const p = u < 1 ? h_at([-1.5, 1.75, .9], H, .6, h_cl(u)) : [H[0], H[1] - .06 * Math.exp(-5 * v) * Math.sin(12 * v), H[2]]; s.position.set(p[0], p[1], p[2]); s.rotation.set(u < 1 ? (1 - h_cl(u)) * 4 : 0, i * 1.3, u < 1 ? (1 - h_cl(u)) * 3 : 0); });
const h_DP = [[0, .6], [.4, .55], [.7, .42], [.95, .2], [1.1, 0]];
const h_prof = r => { for (let i = 1; i < h_DP.length; i++) if (r <= h_DP[i][0]) { const a = h_DP[i - 1], b = h_DP[i]; return a[1] + (b[1] - a[1]) * (r - a[0]) / (b[0] - a[0]); } return 0; };
const h_duneAt = (X, Z) => [-1 + X, h_prof(Math.hypot(X, Z)) * 1.35 - .01, -1.35 + Z * .5];

window.SFX = [[1, 1.8, 'tick'], [1, 2.75, 'pop'], [6, 5.8, 'pop'], [7, 3.5, 'ding'], [8, 6.5, 'tick'], [9, 2.65, 'ding']];

window.SCENES = [
  // 1. the shot
  { build(K, k) {
      const o = h_shore(K, 'day'); o.rama = h_rama(K); o.rama.position.set(-.75, .46, .15); o.rama.rotation.y = .45; o.world.put(o.rama); h_aim(o.rama, 1); o.world.updateMatrixWorld(true);
      const p = o.rama.bow.shaft.getWorldPosition(new THREE.Vector3()); o.from = [p.x, p.y, p.z]; o.to = [.95, .38, -.8];
      o.dart = K.dart({ glow: 1 }); o.wake = h_wake(K, k, o.from, o.to, .95, .3); o.burst = h_burst(K, o.to); o.dust = K.puff({ n: 12, from: [.95, .45, -.8], size: .7, color: '#f0c070', rise: .5, life: 1.4, opacity: .6 });
      o.sparks = K.spray({ n: 70, kind: 'spark', from: o.to, dir: [0, 2.2, 0], spread: 1.3, life: .7, size: .018 }); o.world.put(o.dart, o.wake, o.burst, o.dust, o.sparks); return o; },
    draw(o, t, d, k, K) {
      const shot = t >= 1.8, f = h_cl((t - 1.8) / .95), R = 2.3 * k.prog(t, 2.75, 4.15, k.out), rel = k.prog(t, 1.8, 2.05, k.out);
      h_roll(o.sea, t, { dry: t > 2.75 ? h_ring(.95, -.4, R) : null, lift: h_storm(.14, t) }); h_foam(o, t);
      const tr = shot ? 0 : .003 * Math.sin(t * 41);
      h_aim(o.rama, 1, { empty: shot, y: .76 + tr + h_br(t), L: shot ? h_mix([.08, .76, .17], [-.16, .8, .22], rel) : null, look: .12 + .12 * Math.sin(t * 1.3) + .1 * rel, nod: -.04 + .03 * Math.sin(t * 2), lean: -.05 + .04 * rel });
      h_tip(o.rama, 1.15 + .2 * Math.sin(t * 9), t);
      o.dart.visible = shot && f < 1; h_fly(o.dart, o.from, o.to, .25, f); o.wake.tick(t - 1.8, .95); o.burst.tick(t - 2.75); o.dust.tick(t - 2.75, 1); o.sparks.tick(t - 2.75, .35);
      if (t < 2.45) K.fit({ on: [[-1.2, .46, 0], [.3, 1.76, .4]], fill: .97, yaw: -9, pitch: 10 }, { on: [[-1.15, .46, 0], [.3, 1.74, .4]], fill: 1.05, yaw: -3, pitch: 8 }, t / 2.45, { t });
      else K.fit({ on: [[-1.15, .35, -1.5], [1.35, 1.5, .4]], fill: .98, yaw: 4, pitch: 28 }, { on: [[-.9, .35, -1.5], [1.4, 1.35, .3]], fill: 1.04, yaw: 9, pitch: 31 }, (t - 2.45) / 1.77, { t }); } },

  // 2. Lanka at night
  { build(K, k) {
      const w = K.stage({ light: 'night' }), sea = h_sea(K, 5.6, 3, .34, .05), L = h_lanka(K, 2, .95, .95, -.35), S = h_sita(K), rv = K.doll({ who: 'ravana' }); sea.position.z = -.4; L.position.z = -.4; rv.scale.setScalar(1.1);
      const f1 = h_diya(K, [-.62, .49, .3]), f2 = h_diya(K, [.62, .49, .3]), key = K.lamp('#ffd2a0', 5, [-1.3, 2.2, 2], 7), smoke = K.puff({ n: 8, from: [.32, .6, .5], size: .13, color: '#9aa4c4', rise: .5, life: 1.2, opacity: .7 }), A = K.group(L, f1, f2); S.position.set(0, 0, -.05); smoke.position.z = -.05;
      w.put(sea, A, S, rv, key, smoke); return { world: w, sea, A, S, rv, f1, f2, smoke }; },
    draw(o, t, d, k, K) {
      const one = t < 2.35, st = k.prog(t, .35, 1.1, k.out), arm = k.prog(t, 1.15, 1.65); h_roll(o.sea, t); o.A.visible = one; o.S.visible = !one; o.rv.visible = one && t > .35; o.f1.set(1, t); o.f2.set(1, t + 2);
      h_go(o.rv, [-2.6, .49, .06], [0, .49, .06], st); o.rv.rotation.y = .3 * (1 - st);
      o.rv.pose({ L: [-.3, .52 + h_br(t), .13], R: h_mix([.26, .42, .08], [.5, .84, .2], arm), look: .16 * Math.sin(t * 3.2), nod: -.06 + .03 * Math.sin(t * 2.1), lean: -.05 * arm });
      const dn = k.prog(t, 2.3, 4.6); o.S.sita.pose({ L: 'fold', R: 'fold', sit: 1, look: .22 - .3 * k.prog(t, 3, 3.7) + .05 * Math.sin(t * 1.4), nod: .02 + .36 * dn + .02 * Math.sin(t * 2.2), lean: .04 + .05 * dn + h_br(t) });
      o.S.a.set(1, t); o.S.b.set(1 - k.prog(t, 3.75, 4.05), t + 1); o.smoke.tick(t - 4, 1);
      if (one) K.fit({ on: [[-.95, .3, -1], [.95, 2.2, .3]], fill: .93, yaw: -10, pitch: 7 }, { on: [[-.85, .5, -.1], [.85, 2, .2]], fill: .98, yaw: -2, pitch: 3 }, .12 * t + .7 * k.prog(t, .4, 1.5), { t });
      else K.fit({ on: [[-.62, .5, 0], [.5, 1.55, .4]], fill: 1, yaw: 16, pitch: 6 }, { on: [[-.48, .62, 0], [.36, 1.46, .4]], fill: 1.05, yaw: 8, pitch: 4 }, (t - 2.35) / 2.94, { t }); } },

  // 3. how to cross
  { build(K, k) {
      const o = h_shore(K, 'day'); o.rama = h_rama(K); o.m1 = h_monkey(K, 0); o.m2 = h_monkey(K, 1); o.vib = K.doll({ who: 'vibhishana' }); o.gb = h_groundBow(K); o.di = h_diya(K, [-1.12, .46, .74]);
      o.world.put(o.rama, o.m1, o.m2, o.vib, o.gb, o.di); o.world.sky(0, 'dawn'); o.world.sky(0, 'night'); return o; },
    draw(o, t, d, k, K) {
      const s1 = t < 2.85, s3 = t >= 7, ph = (t - 7.15) / .77, ni = ph > 0 && ph < 3 ? .5 - .5 * Math.cos(ph * 6.2832) : 0; h_roll(o.sea, t * (s3 ? .7 : 1)); h_foam(o, t);
      if (t > 9.46) o.world.sky(.7 * k.prog(t, 9.46, 9.85), 'dawn'); else o.world.sky(ni, 'night');
      o.m1.visible = o.m2.visible = s1 && t > 1.2; o.vib.visible = !s1 && !s3; o.gb.visible = o.di.visible = s3; o.di.set(s3 ? .25 + .75 * ni : 0, t);
      h_go(o.m1, [-2.5, .46, 0], [-1.12, .46, 0], k.prog(t, 1.3, 1.95, k.out)); h_go(o.m2, [-2.7, .46, .42], [-1.5, .46, .42], k.prog(t, 1.4, 2.1, k.out)); o.m1.rotation.y = .25; o.m2.rotation.y = .35;
      const sh = k.prog(t, 2.05, 2.4), tk = k.prog(t, 1.85, 2.15);
      o.m1.pose({ L: h_mix([-.23, .4, .05], [-.32, .72, .2], sh), R: h_mix([.23, .4, .05], [.32, .72, .2], sh), look: -.65 * tk + .06 * Math.sin(t * 5), nod: .04 * Math.sin(t * 4) }); o.m2.pose({ L: h_mix([-.23, .4, .05], [-.31, .7, .2], sh), R: h_mix([.23, .4, .05], [.31, .7, .2], sh), look: .6 * tk + .05 * Math.sin(t * 4), nod: .05 * Math.sin(t * 3 + 1) });
      const en = k.prog(t, 2.85, 3.65, k.out), pt = k.prog(t, 5.45, 5.95), tlk = Math.sin(t * 3.4) * h_cl((t - 3.7) * 2) * (1 - pt);
      h_go(o.vib, [-2.6, .46, .5], [-1.1, .46, .5], en); o.vib.rotation.y = .4; o.vib.pose({ L: [-.12, .66 + .04 * tlk, .24], R: h_mix([.2, .6 + .06 * tlk, .22], [.46, .8, .24], pt), look: -.12 + .3 * pt + .06 * Math.sin(t * 1.9), nod: .05 * tlk, lean: .06 * pt });
      if (s1) { const g = k.prog(t, .5, 1); o.rama.position.set(-.55, .46, .2); o.rama.rotation.y = .7; h_rest(o.rama, t, { L: h_mix([-.23, .4, .06], [-.12, .74, .34], g), look: -.3 + .4 * Math.sin(t * 1.4), nod: -.05 + .04 * Math.sin(t * 2) }); }
      else if (!s3) { o.rama.position.set(-.42, .46, .12); o.rama.rotation.y = -.15 + .4 * pt; h_rest(o.rama, t, { look: -.42 + .75 * pt, nod: .04 + .05 * Math.sin(t * 2.2) }); }
      else { const si = k.prog(t, 7, 7.55); o.rama.position.set(-.75, .46, .2); o.rama.rotation.y = .35; h_rest(o.rama, t, { noBow: true, R: 'fold', L: 'fold', sit: si, nod: .1 + .2 * si + .03 * Math.sin(t * 2), look: .05 * Math.sin(t * 1.3), lean: .06 * si + h_br(t) }); }
      if (!s1 && !s3 && t > 3.75) K.label('VIBHISHANA', [-1.05, 1.05, .66], { p: k.prog(t, 3.75, 4.05) * (1 - k.prog(t, 5.3, 5.6)), dy: 210 });
      if (s1) K.fit({ on: [[-1.7, .42, -.2], [.25, 1.75, .4]], fill: .98, yaw: -6, pitch: 14 }, { on: [[-1.75, .42, -.2], [.05, 1.72, .4]], fill: 1, yaw: 4, pitch: 11 }, t / 2.85, { t });
      else if (!s3) K.fit({ on: [[-1.5, .5, 0], [-.05, 1.78, .5]], fill: 1, yaw: 10, pitch: 5 }, { on: [[-1.4, .55, 0], [0, 1.76, .5]], fill: 1.05, yaw: 2, pitch: 7 }, (t - 2.85) / 4.15, { t });
      else K.fit({ on: [[-1.25, .46, 0], [-.2, 1.6, .5]], fill: .97, yaw: 18, pitch: 3 }, { on: [[-1.2, .46, 0], [-.25, 1.55, .5]], fill: 1.04, yaw: 9, pitch: 5 }, (t - 7) / 2.9, { t }); } },

  // 4. the arrow with Brahma's power
  { build(K, k) {
      const o = h_shore(K, 'dawn'); o.rama = h_rama(K); o.gb = h_groundBow(K); o.di = h_diya(K, [-1.12, .46, .74]); o.loose = K.dart(); o.rama.hold.L.add(o.loose); o.rama.position.set(-.75, .46, .2);
      o.clouds = K.puff({ n: 18, from: [.1, 2.75, -2.3], size: 1.7, color: '#2b3348', rise: .15, life: 3, opacity: .75 }); o.flash = K.lamp('#dfe8ff', 0, [1.2, 2.7, -.5], 8);
      o.crest = K.spray({ n: 160, kind: 'water', from: i => [-1.6 + 3.4 * k.rand(i + 3), .85, -1.2 - .5 * k.rand(i + 8)], dir: [.3, 1.1, .1], spread: .7, life: .9, size: .022, floor: .4 }); o.world.put(o.rama, o.gb, o.di, o.clouds, o.flash, o.crest); o.world.sky(0, 'storm'); return o; },
    draw(o, t, d, k, K) {
      const r = o.rama, st = k.prog(t, 4.65, 5.7), amp = .8 * h_cl((t - 4.6) / 2.2); o.world.sky(st, 'storm'); h_roll(o.sea, t * (t < 4.6 ? .5 : 1), { lift: amp > 0 ? h_storm(amp, t) : null }); h_foam(o, t); o.di.set(0, t);
      o.clouds.tick(t - 4.4); o.crest.tick(t - 5.6); const fl = u => (u > 0 ? Math.exp(-u * 7) : 0); o.flash.intensity = 18 * (fl(t - 5.35) + fl(t - 6.55));
      o.gb.visible = t < 1.7; o.loose.visible = t > 2.28 && t < 2.76; r.rotation.y = .35 - .1 * k.prog(t, 2.6, 3.3); h_tip(r, k.prog(t, 2.85, 3.5) * (1.1 + .25 * Math.sin(t * 9)), t);
      if (t < 2.76) {
        const F = [.022, .73, .19], sit = 1 - k.prog(t, 1.62, 2.08), dn = k.prog(t, 1.28, 1.65), up = k.prog(t, 1.7, 2.12), q = k.prog(t, 1.95, 2.28), f = k.prog(t, 2.28, 2.5), n = k.prog(t, 2.5, 2.75);
        const R = h_mix(h_mix(F, [.34, .36, .2], dn), [.3, .76, .17], up), L = h_mix(h_mix(h_mix([-.022, .73, .19], [-.2, .95, -.08], q), [-.3, .82, .22], f), [.15, .76, .17], n), a = -Math.PI / 2 * (1 - k.prog(t, 2.44, 2.75));
        h_rest(r, t, { noBow: t < 1.7, R, L, sit, nod: .42 - .5 * k.prog(t, .2, .85) + .3 * dn * (1 - up), look: .05 * Math.sin(t * 2) + .18 * dn * (1 - up), lean: .06 + .2 * dn * (1 - up) - .08 * up }); r.bow.rotation.set(Math.PI / 2 * (1 - up), 0, 0);
        o.loose.rotation.z = a; o.loose.position.set(.3 * Math.cos(a), .3 * Math.sin(a), 0);
      } else { const p = k.prog(t, 3.3, 4.3); h_aim(r, p, { y: .76 + h_br(t) + .003 * Math.sin(t * 43) * p, look: .15 + .12 * Math.sin(t * 1.6) + .1 * st, nod: -.03 + .03 * Math.sin(t * 2), lean: -.05 * p + .02 * Math.sin(t * 2.3) * st }); }
      if (t < 1.25) K.fit({ on: [[-1.0, .93, .1], [-.42, 1.5, .4]], fill: .95, yaw: 10, pitch: 4 }, { on: [[-1.0, .95, .1], [-.42, 1.52, .4]], fill: 1.03, yaw: 5, pitch: 2 }, t / 1.25, { t, fov: 40 });
      else if (t < 4.55) K.fit({ on: [[-1.25, .46, 0], [.05, 1.76, .4]], fill: .95, yaw: -14, pitch: 4 }, { on: [[-1.15, .52, 0], [.1, 1.76, .4]], fill: 1.04, yaw: -4, pitch: 2 }, (t - 1.25) / 3.3, { t });
      else K.fit({ on: [[-1.25, .4, -.9], [.8, 1.95, .4]], fill: .97, yaw: 10, pitch: 11 }, { on: [[-1.2, .42, -.9], [.7, 1.9, .4]], fill: 1.05, yaw: 0, pitch: 8 }, (t - 4.55) / 2.9, { t, shake: .02 * st }); } },

  // 5. the Ocean god rises
  { build(K, k) {
      const o = h_shore(K, 'storm'); o.rama = h_rama(K); o.rama.position.set(-.75, .46, .15); o.god = h_god(K); o.key = K.lamp('#ffe2b8', 4, [-1.6, 2.4, 1.6], 7);
      o.splash = K.spray({ n: 180, kind: 'water', from: i => { const a = k.rand(i + 2) * 6.283; return [.55 + .42 * Math.cos(a), .36, -.85 + .36 * Math.sin(a)]; }, dir: [0, 2.3, .1], spread: .7, life: .8, size: .028, floor: .34 });
      o.drip = K.spray({ n: 170, kind: 'water', from: i => { const s = i % 2 ? 1 : -1; return [.55 + s * (.24 + .16 * k.rand(i + 4)), .95 - .25 * k.rand(i + 6), -.72 + .12 * k.rand(i + 9)]; }, dir: [0, .1, .12], spread: .2, life: .6, size: .018, floor: .34, gravity: 5 });
      o.world.put(o.rama, o.god, o.splash, o.drip, o.key); return o; },
    draw(o, t, d, k, K) {
      const up = k.prog(t, .3, 1.6, k.out), b = Math.sin(Math.PI * h_cl((t - .05) / 1.6)), amp = .42 - .28 * k.prog(t, 1.6, 5), S = h_storm(amp, t); h_roll(o.sea, t, { lift: (x, z) => S(x, z) + .22 * b * Math.exp(-5 * ((x - .55) ** 2 + (z + .45) ** 2)) }); h_foam(o, t);
      o.god.visible = t > .3; o.god.position.y = k.lerp(-2.75, h_GY, up) + .012 * Math.sin(t * 1.8) * up; o.god.rotation.y = -.3; const fo = k.prog(t, 1.5, 2.15);
      o.god.pose({ L: h_mix([-.34, .62, .18], [-.022, .7, .2], fo), R: h_mix([.34, .62, .18], [.022, .7, .2], fo), look: -.22 * k.prog(t, 1.8, 2.6) + .05 * Math.sin(t * 1.5), nod: .2 * Math.sin(Math.PI * h_cl((t - 1.9) / 1.1)) + .06 * k.prog(t, 5.4, 6), lean: .03 + h_br(t) }); o.splash.tick(t - .3, 1.3); o.drip.tick(t - 1, 4.5);
      const sl = k.prog(t, 3.35, 4.2) * (1 - k.prog(t, 4.6, 4.85)), hard = k.prog(t, 4.6, 5), tr = (.002 + .006 * hard) * Math.sin(t * 47); o.rama.rotation.y = .25 - .06 * sl;
      h_aim(o.rama, 1 - .4 * sl, { a: -.08 * k.prog(t, 3.2, 3.8) - .2 * sl + tr, y: .755 - .05 * sl + tr, look: .12 + .25 * k.prog(t, 3.2, 3.8) + .04 * Math.sin(t * 2), nod: .04 + .16 * k.prog(t, 3.3, 4), lean: -.06 * hard + .015 * Math.sin(t * 6) * hard }); h_tip(o.rama, .9 + .9 * hard + .3 * sl + .2 * Math.sin(t * 11), t);
      if (t < 3.05) K.fit({ on: [[-.3, .42, -1], [1.35, 1.98, -.4]], fill: .95, yaw: 12, pitch: 3 }, { on: [[-.2, .5, -1], [1.3, 1.96, -.4]], fill: 1.03, yaw: 5, pitch: 5 }, t / 3.05, { t });
      else if (t < 5.5) K.fit({ on: [[-1.2, .85, 0], [.02, 1.78, .4]], fill: 1, yaw: 26, pitch: 5 }, { on: [[-1.12, .92, 0], [-.05, 1.76, .4]], fill: 1.05, yaw: 20, pitch: 4 }, (t - 3.05) / 2.45, { t });
      else K.fit({ on: [[-1.0, .95, -.8], [.72, 1.8, .3]], fill: 1.02, yaw: -14, pitch: 15 }, { on: [[-.98, 1, -.8], [.66, 1.78, .3]], fill: 1.08, yaw: -9, pitch: 13 }, (t - 5.5) / 2.1, { t }); } },

  // 6. the northern shore dries up
  { build(K, k) {
      const o = h_shore(K, 'storm'); o.rama = h_rama(K); o.rama.position.set(-.75, .46, .15); o.god = h_god(K); o.key = K.lamp('#ffe2b8', 4, [-1.6, 2.4, 1.6], 7); o.B = h_north(K); o.boats = [0, 1, 2].map(i => h_boat(K, i));
      o.from = [-1.5, .75, .8]; o.to = [.3, .4, -.6]; o.dart = K.dart({ glow: 1 }); o.dart.scale.setScalar(2.3); o.wake = h_wake(K, k, o.from, o.to, 1, 0); o.burst = h_burst(K, o.to);
      o.sparks = K.spray({ n: 100, kind: 'spark', from: o.to, dir: [0, 2.6, 0], spread: 1.6, life: .8, size: .02 }); o.steam = K.puff({ n: 16, from: [.2, .5, -.5], size: 1, color: '#fbe3b4', rise: .7, life: 1.6, opacity: .55 });
      o.wind = K.puff({ n: 14, from: [0, .5, -.4], size: 1, color: '#eebd72', rise: .22, life: 2.6, opacity: .32 }); o.grains = K.spray({ n: 120, kind: 'spark', from: i => [-1.8 + 2.6 * k.rand(i + 2), .55, -1.3 + 1.9 * k.rand(i + 7)], dir: [.8, .3, 0], spread: .15, life: 1.5, size: .006, gravity: .35 });
      o.B.add(...o.boats, o.dart, o.wake, o.burst, o.sparks, o.steam, o.wind, o.grains); o.world.put(o.rama, o.god, o.key, o.B); o.world.sky(0, 'dawn'); return o; },
    draw(o, t, d, k, K) {
      const s1 = t < 2.45; o.A.visible = o.sea.visible = o.rama.visible = o.god.visible = s1; o.B.visible = !s1; o.world.sky(k.prog(t, 6.6, 8.6), 'dawn'); h_roll(o.sea, t, { lift: s1 ? h_storm(.12, t) : null }); h_foam(o, t);
      const pt = k.prog(t, .55, 1.25), sw = k.prog(t, 1.1, 2); o.god.position.y = h_GY + .012 * Math.sin(t * 1.8); o.god.rotation.y = -.25 + .3 * pt;
      o.god.pose({ L: h_mix([-.022, .7, .2], [-.2, .6, .22], pt), R: h_mix([.022, .7, .2], [.45, .9, .14], pt), look: -.2 + .5 * pt - .35 * k.prog(t, 1.7, 2.2), nod: .04 * Math.sin(t * 2.4), lean: h_br(t) });
      o.rama.rotation.y = .25 - .18 * sw; h_aim(o.rama, 1, { a: -.08 + .36 * sw, y: .755 + .004 * Math.sin(t * 45), look: .35 + .06 * Math.sin(t * 2), nod: .12 - .2 * sw, lean: -.05 }); h_tip(o.rama, 1.6 + .2 * Math.sin(t * 11), t);
      const R = 4 * k.prog(t, 5.78, 8.3, k.inOut), all = k.prog(t, 7.6, 8.4); h_roll(o.B.sea, t, { all, dry: t > 5.78 && all < 1 ? h_ring(.3, -.2, R) : null });
      const H = [[-.5, -.25, 1], [.42, .42, 1], [.35, -.95, -1]]; o.boats.forEach((b, i) => { const q = H[i], x = q[0] + .1 * Math.sin(t * .9 + i) + q[2] * 3.2 * k.prog(t, 3.75, 4.6, k.in), row = Math.sin(t * 5 + i); b.visible = t < 4.6; b.position.set(x, o.B.sea.top(Math.max(-2.2, Math.min(2.2, x)), q[1] + .4, t) + .02, q[1]); b.rotation.set(.07 * Math.sin(t * 2 + i), i === 2 ? .3 : -.2, .11 * Math.sin(t * 2.3 + i * 2)); b.oars.forEach(a => (a.rotation.z = .5 * row)); b.man.rotation.y = .3 * (i - 1); b.man.pose({ R: [.3, .95 + .06 * Math.sin(t * 6 + i), .12], L: [-.28, .6, .2 + .05 * row], look: .4 * Math.sin(t * 2.4 + i), lean: .08 * row }); });
      const f = h_cl((t - 4.72) / 1.05); o.dart.visible = t > 4.6 && f < 1; h_fly(o.dart, o.from, o.to, .3, f); o.wake.tick(t - 4.72, 1.05); o.burst.tick(t - 5.77); o.sparks.tick(t - 5.77, .5); o.steam.tick(t - 5.9, 2); o.wind.tick(t - 7.4); o.grains.tick(t - 7.6);
      const b = { on: [[-1.15, .3, -1.4], [1.25, 1.35, .5]], fill: .98, yaw: 12, pitch: 29 };
      if (s1) K.fit({ on: [[-1.05, .46, -.9], [1.2, 1.98, .2]], fill: .97, yaw: -4, pitch: 8 }, { on: [[-.95, .5, -.9], [1.25, 1.98, .2]], fill: 1.03, yaw: 5, pitch: 7 }, t / 2.45, { t });
      else if (t < 4.6) K.fit({ on: [[-1, .3, -1], [1, 1.25, .6]], fill: .98, yaw: -12, pitch: 25 }, { on: [[-.95, .3, -1], [.95, 1.2, .6]], fill: 1.03, yaw: -3, pitch: 21 }, (t - 2.45) / 2.15, { t });
      else if (t < 8.4) K.fit({ on: [[-1.5, .3, -.7], [.5, 1.3, .8]], fill: 1, yaw: -10, pitch: 14 }, b, k.prog(t, 5.3, 7.4), { t });
      else K.fit(b, { on: [[-1.1, .3, -1.3], [1.15, 1.25, .5]], fill: 1.06, yaw: -4, pitch: 20 }, (t - 8.4) / 3.2, { t }); } },

  // 7. the blessing
  { build(K, k) {
      const o = h_shore(K, 'dawn'); o.rama = h_rama(K); o.rama.position.set(-.75, .46, .15); o.orb = K.group(K.ball(.03, K.mat('glow', '#ffe08a', { power: 4 }))); o.orb.position.set(0, .075, .03); o.pl = K.lamp('#ffd070', 0, [-.95, 1.4, .8], 3); o.rama.hold.L.add(o.orb);
      o.motes = K.spray({ n: 70, kind: 'spark', from: i => [-1.0 + .12 * (k.rand(i) - .5), 1.42, .38], dir: [.5, .45, .1], spread: .3, life: 1.2, size: .009, gravity: -.2 });
      o.B = h_north(K); const s = o.B.sea; o.trees = [[-.62, .62, 1.15, '#e8481f'], [.62, .5, 1.1, '#f6b21f'], [-.08, -.2, 1, '#e8481f'], [-1.0, -.5, .95, '#f07a1f'], [.95, -.45, .9, '#d8322f'], [.35, -.85, .85, '#f6b21f'], [-.5, -1, .85, '#f07a1f']].map(p => { const q = h_tree(K, p[2], p[3]); q.position.set(p[0], s.top(p[0], p[1], 0, 1) - .01, p[1] - .4); return q; });
      o.hive = h_hive(K); o.trees[1].add(o.hive); o.bees = K.many(6, h_dot(1, h_lac(K, '#ffc52e')), () => ({ s: 0 })); o.gs = h_spots(k, 260, s, 11, -1.3, 1.4); o.fs = h_spots(k, 54, s, 77, -.6, 1.4); o.grass = h_grass(K, k, o.gs); o.herbs = h_garden(K, o.fs, 1.25);
      o.B.add(...o.trees, o.bees, o.grass, o.herbs); o.S = h_sita(K); o.S.position.z = -.05; o.night = K.lamp('#ffd2a0', 0, [-1.3, 2.2, 2], 7); o.world.put(o.rama, o.pl, o.motes, o.B, o.S, o.night); o.world.sky(0, 'night'); return o; },
    draw(o, t, d, k, K) {
      const s1 = t < 2.15, s3 = t >= 5.95; o.A.visible = o.rama.visible = o.motes.visible = s1; o.sea.visible = s1 || s3; o.B.visible = !s1 && !s3; o.S.visible = s3; o.world.sky(s3 ? 1 : 0, 'night'); o.night.intensity = s3 ? 4 : 0; h_roll(o.sea, t * .8); h_foam(o, t);
      const up = k.prog(t, .35, 1.2); o.rama.rotation.y = .12; h_rest(o.rama, t, { L: h_mix([-.24, .42, .08], [-.3, .87 + h_br(t), .2], up), look: .22 - .2 * up + .06 * Math.sin(t * 1.7), nod: .16 - .2 * up, lean: -.03 * up }); o.orb.scale.setScalar(Math.max(.001, up * (1 + .15 * Math.sin(t * 7)))); o.pl.intensity = s1 ? 3 * up : 0; o.motes.tick(t - .9);
      const gx = k.lerp(-2.9, 3.3, k.prog(t, 2.3, 3.8, k.linear)), gr = (x, z) => h_cl((gx - x - .3 * Math.sin(z * 3)) / .5); h_roll(o.B.sea, t, { all: 1, green: (x, z) => .92 * gr(x, z) }); o.grass.grow(i => gr(o.gs[i][0], o.gs[i][2] + .4), t);
      o.trees.forEach((q, i) => { q.scale.setScalar(Math.max(.001, q.s * k.prog(t, 2.75 + i * .13, 3.3 + i * .13, k.back))); q.rotation.z = .02 * Math.sin(t * 1.7 + i); q.fruit.children.forEach((f, j) => f.scale.setScalar(Math.max(.001, k.prog(t, 3.4 + i * .06 + j * .03, 3.75 + i * .06 + j * .03, k.back)))); });
      const ho = k.prog(t, 4.1, 4.5, k.back); o.hive.scale.setScalar(Math.max(.001, ho)); o.hive.rotation.z = .08 * Math.sin(t * 2.5); const hp = o.trees[1].position; o.bees.refresh(i => { const a = t * (2.4 + .3 * i) + i * 1.1; return { at: [hp.x + .19 + .19 * Math.cos(a), hp.y + .38 + .07 * Math.sin(a * 1.7 + i), hp.z + .14 + .17 * Math.sin(a)], rot: [0, -a, 0], s: [.012 * ho + .0001, .009 * ho + .0001, .016 * ho + .0001] }; });
      o.herbs.grow(i => k.prog(t, 4.65 + (o.fs[i][0] + 1.3) * .28, 5.0 + (o.fs[i][0] + 1.3) * .28, k.back), t);
      const li = k.prog(t, 6.5, 7.5); o.S.a.set(1, t); o.S.b.set(0, t); o.S.sita.pose({ L: 'fold', R: 'fold', sit: 1, look: -.1 + .3 * li + .04 * Math.sin(t * 1.4), nod: .38 - .44 * li, lean: .08 - .06 * li + h_br(t) });
      if (s1) K.fit({ on: [[-1.2, .62, 0], [-.2, 1.76, .4]], fill: .97, yaw: -10, pitch: 1 }, { on: [[-1.2, .72, 0], [-.25, 1.75, .4]], fill: 1.05, yaw: -2, pitch: 3 }, t / 2.15, { t });
      else if (!s3) K.fit({ on: [[-1.15, .3, -1.3], [1.15, 1.4, .4]], fill: .98, yaw: -10, pitch: 29 }, { on: [[-.75, .35, -.4], [1.05, 1.35, .6]], fill: 1.02, yaw: 7, pitch: 17 }, k.lerp((t - 2.15) / 3.8, k.prog(t, 3.4, 5.2), .7), { t });
      else K.fit({ on: [[-.58, .5, 0], [.45, 1.5, .4]], fill: 1.02, yaw: -6, pitch: 6 }, { on: [[-.8, .42, 0], [.7, 1.75, .4]], fill: 1, yaw: -14, pitch: 11 }, k.prog(t, 5.95, 8.47, k.linear), { t }); } },

  // 8. Nala
  { build(K, k) {
      const o = h_shore(K, 'day'); o.rama = h_rama(K); o.rama.position.set(-.5, .46, -.02); o.god = h_god(K); o.nala = h_nala(K); o.nala.position.set(-1.35, .46, .28); o.ms = [0, 1, 2, 3].map(i => h_monkey(K, i));
      o.pile = [[1.9, .56], [1.8, .75], [1.6, .925]].map((p, i) => { const s = K.stone(i); s.scale.setScalar(p[0]); s.position.set(-1.35, p[1], .59); s.rotation.y = i * 1.4; return s; }); o.top = K.stone(4); o.top.scale.setScalar(1.5);
      o.world.put(o.rama, o.god, o.nala, ...o.ms, ...o.pile, o.top); return o; },
    draw(o, t, d, k, K) {
      const s1 = t < 1.95, s3 = t >= 5, ri = Math.sin(Math.PI * h_cl((t - .25) / 1.05)); h_roll(o.sea, t, { lift: s1 ? (x, z) => .15 * ri * Math.exp(-(((Math.abs(x - .55) - .5) / .14) ** 2)) * h_cl((z + .1) / .4) * h_cl((x + .1) / .15) : null }); h_foam(o, t);
      o.god.visible = o.rama.visible = !s3; o.pile.forEach(q => (q.visible = false)); o.top.visible = false;
      const no = h_cl((t - 1.15) * 5) * (1 - k.prog(t, 1.9, 2.3)), pt = k.prog(t, 2.15, 2.7); o.god.position.y = h_GY + .012 * Math.sin(t * 1.8); o.god.rotation.y = -.15 - .3 * pt;
      o.god.pose({ L: h_mix(h_mix([-.2, .55, .2], [-.3, .74, .27], no), [-.5, .8, .2], pt), R: [.2, .55 + h_br(t), .2], look: .34 * Math.sin((t - 1.15) * 7.5) * no - .15 * pt, nod: .06 * Math.sin(t * 2) + .04, lean: .02 + h_br(t) });
      o.rama.rotation.y = .1 - .35 * pt; h_rest(o.rama, t, { look: .3 - .75 * k.prog(t, 2.5, 3.1), nod: .04 * Math.sin(t * 2) });
      const P = [[-1.88, .5, -2.65, .55, 3.5], [-1.68, -.06, -2.6, -.05, 4.3], [-.9, .64, -.48, .9, 3.1], [-1.02, -.1, -1.95, -.16, 3.9]];
      o.ms.forEach((m, i) => { const q = P[i], go = k.prog(t, q[4], q[4] + .55), n = t - q[4]; m.visible = !s1 && !s3; h_go(m, [q[0], .46, q[1]], [q[2], .46, q[3]], go); m.rotation.y = .15 + (i === 2 ? .3 : -.3) * Math.sin(Math.PI * go); const me = Math.sin(Math.PI * h_cl((n + .6) / .7)); m.pose({ L: h_mix([-.23, .42, .06], [-.06, .7, .2], me), R: h_mix([.23, .42, .06], [.32, .66, .2], me), look: .45 * Math.sin(t * 2.6 + i * 1.7) * (1 - go), nod: .06 * Math.sin(t * 3 + i) }); });
      const pl = k.prog(t, 5.4, 6.45), le = k.prog(t, 6.55, 6.95), ra = k.prog(t, 7.45, 9), sx = -.2 * (1 - pl), sy = .77 - .08 * pl + .05 * Math.sin(Math.PI * pl), sz = .345; o.nala.visible = !s1;
      o.nala.rotation.y = 0; o.top.position.set(-1.35 + sx * .9, .46 + sy * .9, .28 + sz * .9); o.top.rotation.y = .6 * pl;
      if (!s3) o.nala.pose({ L: [-.07, .62, .2], R: [.07, .6, .2], look: .2 * Math.sin(t * 2), nod: .22 + .05 * Math.sin(t * 3) });
      else o.nala.pose({ L: h_mix([-.05, .66 + .02 * Math.sin(t * 5), .2], [-.14, .62 + h_br(t), .2], le), R: h_mix(h_mix([.05, .64 - .02 * Math.sin(t * 5), .21], [.16, .6, .22], le), [.33, .96 + .012 * Math.sin(t * 5), .14], ra), look: .1 * Math.sin(t * 1.6) + .16 * Math.sin(Math.PI * h_cl((t - 8.9) / 1.5)), nod: .3 - .34 * k.prog(t, 7.2, 8.1) + .025 * Math.sin(t * 2.4), lean: h_br(t) });
      if (t > 5.05 && t < 7) K.label('NALA', [-1.24, 1.06, .42], { p: k.prog(t, 5.05, 5.35) * (1 - k.prog(t, 6.6, 6.95)), dx: 270, dy: 40 });
      if (s1) K.fit({ on: [[-.15, .5, -.9], [1.25, 1.97, -.5]], fill: .98, yaw: -10, pitch: 3 }, { on: [[-.1, .62, -.9], [1.2, 1.96, -.5]], fill: 1.05, yaw: -3, pitch: 5 }, t / 1.95, { t });
      else if (!s3) K.fit({ on: [[-1.7, .45, -.6], [.75, 1.95, .5]], fill: 1, yaw: 6, pitch: 14 }, { on: [[-2.0, .46, 0], [-.7, 1.62, .6]], fill: 1, yaw: -4, pitch: 9 }, .1 * h_cl((t - 1.95) / 3) + .9 * k.prog(t, 2.75, 3.7), { t });
      else K.fit({ on: [[-1.85, .46, .1], [-.85, 1.6, .7]], fill: .97, yaw: 9, pitch: 12 }, { on: [[-1.72, 1.0, .1], [-.95, 1.62, .5]], fill: 1, yaw: -5, pitch: 2 }, .1 * h_cl((t - 5) / 5.6) + .9 * k.prog(t, 6.8, 8.1), { t }); } },

  // 9. stone by stone
  { build(K, k) {
      const o = h_end(K, 'day'); o.nala = h_nala(K); o.ms = [h_monkey(K, 0), h_monkey(K, 1), h_monkey(K, 2)]; o.ms.forEach((m, i) => { m.load = K.stone(i + 1); m.load.scale.setScalar(.95); m.body.add(m.load); });
      const n = 220, life = .6; o.spl = K.spray({ n, kind: 'water', life, size: .024, spread: .8, dir: [0, 1.7, 0], floor: .34, from: j => { const b = (k.rand(j % n) + Math.floor(j / n)) * life, H = h_home(Math.min(h_N - 1, Math.floor(h_laid(b) * (h_N - 1) + .001))), a = k.rand(j + 5) * 6.283; return [H[0] + .2 * Math.cos(a), b < .3 ? -5 : .36, H[2] + .2 * Math.sin(a)]; } });
      o.last = K.spray({ n: 130, kind: 'water', from: [.98, .4, -.86], dir: [0, 2.6, .3], spread: 1.1, life: .8, size: .026, floor: .36 }); o.world.put(o.nala, ...o.ms, o.spl, o.last); o.world.sky(0, 'night'); return o; },
    draw(o, t, d, k, K) {
      const ph = (t - .75) / .36; o.world.sky(ph > 0 && ph < 5 ? .275 * (1 - Math.cos(ph * 6.2832)) : 0, 'night'); h_roll(o.sea, t * 1.3); h_foam(o, t); h_stones(o, t); o.spl.tick(t, 2.7); o.last.tick(t - 2.63, .4);
      const L = h_laid(t), joy = k.prog(t, 2.75, 3.1, k.back), put = (g, u, f) => { const p = h_path(u); g.position.set(p[0], p[1] + .02 * Math.abs(Math.sin(t * 9 + f)) * (L < 1 ? 1 : .4), p[2]); g.rotation.set(0, .4, .03 * Math.sin(t * 9 + f)); };
      put(o.nala, Math.max(-.3, Math.min(.88, L - .1)), 0); const w = Math.sin(t * 6);
      o.nala.pose({ L: h_mix([-.2, .72 + .1 * w, .26], [-.3, 1.04, .1], joy), R: h_mix([.3, .78 - .08 * w, .24], [.3, 1.04, .1], joy), look: .3 * w * (1 - joy) - .25 * joy, nod: .08 * Math.sin(t * 5) - .08 * joy });
      o.ms.forEach((m, i) => { put(m, Math.max(-.55 - i * .24, L - .37 - i * .25), i + 1); const s = Math.sin(t * 6 + i * 1.6), x = .1 * s, y = .66 + .04 * Math.cos(t * 6 + i * 1.6); m.load.position.set(x, y - .48, .27); m.pose({ L: [x - .11, y, .26], R: [x + .11, y, .26], look: .4 * s, nod: .06 }); });
      if (t < 2.45) K.fit({ on: [[-1.05, .36, -.1], [.2, 1.6, .8]], fill: 1.02, yaw: -27, pitch: 9 }, { on: [[-.05, .36, -1], [1.15, 1.6, -.1]], fill: 1.05, yaw: -20, pitch: 8 }, k.prog(t, 0, 2.6, k.linear), { t });
      else K.fit({ on: [[-.55, .35, -1.3], [1.5, 1.45, .4]], fill: .98, yaw: 25, pitch: 25 }, { on: [[-.4, .35, -1.3], [1.5, 1.45, .3]], fill: 1.05, yaw: 16, pitch: 21 }, (t - 2.45) / 1.57, { t }); } },

  // 10. the first picture, changed
  { build(K, k) {
      const o = h_end(K, 'sunset'); o.rama = h_rama(K); o.nala = h_nala(K); const pr = [[1.1, 0], [.95, .2], [.7, .42], [.4, .55], [.001, .6]];
      const sand = K.lathe(pr, 'sand', { color: '#ffc978' }); sand.position.set(-1, 0, -1.35); sand.scale.set(1, 1.35, .5); o.gm = K.lathe(pr, h_lac(K, '#5da047')); o.gm.position.set(-1, 0, -1.35);
      const sp = (n, seed) => Array.from({ length: n }, (_, i) => { const a = k.rand(i + seed) * 6.283, r = .95 * Math.sqrt(k.rand(i * 1.3 + seed + 20)); return h_duneAt(r * Math.cos(a), Math.abs(r * Math.sin(a)) * (i % 5 ? 1 : -.5)); }); o.gs = sp(150, 5); o.fs = sp(48, 60); o.grass = h_grass(K, k, o.gs); o.herbs = h_garden(K, o.fs, 1.2);
      o.trees = [[-.55, .05, .8, '#e8481f'], [.32, .1, .72, '#f6b21f'], [-.1, -.3, .75, '#f07a1f']].map(p => { const q = h_tree(K, p[2], p[3]); q.position.set(...h_duneAt(p[0], p[1])); return q; });
      o.gold = K.spray({ n: 50, kind: 'spark', from: i => [-1.9 + 1.9 * k.rand(i + 1), .7, -1.5 + .7 * k.rand(i + 6)], dir: [.1, .35, .05], spread: .15, life: 1.8, size: .008, gravity: 0 }); o.key = K.lamp('#ffd9a8', 3.5, [-1.2, 2.3, 2.2], 7); o.world.put(o.rama, o.nala, sand, o.gm, o.grass, o.herbs, ...o.trees, o.gold, o.key); return o; },
    draw(o, t, d, k, K) {
      h_roll(o.sea, t * .8); h_foam(o, t); h_stones(o, 99); const gx = k.lerp(-2.5, .6, k.prog(t, 1.75, 3.0, k.linear)), wv = x => h_cl((gx - x) / .4), g = k.prog(t, 1.7, 2.5); o.gm.visible = g > 0; o.gm.scale.set(.25 + .77 * g, 1.35 * (1 + .03 * g), .5 * (.25 + .77 * g));
      o.grass.grow(i => wv(o.gs[i][0]), t); o.herbs.grow(i => k.back(wv(o.fs[i][0] + .2)), t); o.trees.forEach((q, i) => { q.scale.setScalar(Math.max(.001, q.s * k.prog(t, 1.8 + i * .2, 2.4 + i * .2, k.back))); q.rotation.z = .02 * Math.sin(t * 1.6 + i); }); o.gold.tick(t - 2.2);
      const p = h_path(.1), tu = k.prog(t, .35, 1), nx = k.prog(t, 3.1, 3.8), bow = Math.sin(Math.PI * h_cl((t - 3.85) / 1.25)), far = k.prog(t, 5.0, 5.7); o.rama.position.set(p[0], p[1], p[2]); o.rama.rotation.y = .32 - .22 * tu - .4 * nx + .3 * far;
      h_rest(o.rama, t, { L: h_mix(h_mix([-.23, .4, .06], [-.43, .74 + h_br(t), .16], k.prog(t, 1.4, 2) * (1 - k.prog(t, 2.9, 3.3))), [-.05, .69, .19], nx), look: -.5 * tu * (1 - nx) - .15 * nx + .25 * far + .04 * Math.sin(t * 1.7), nod: -.02 + .03 * Math.sin(t * 2) + .14 * bow, lean: .2 * bow });
      o.nala.visible = t > 3.05; h_go(o.nala, [-1.9, .46, .5], [-.8, .46, .42], k.prog(t, 3.05, 3.85, k.out)); o.nala.rotation.y = .5 - .2 * far; o.nala.pose({ L: 'fold', R: 'fold', look: .12 + .05 * Math.sin(t * 1.9), nod: .04 + .16 * bow - .06 * far, lean: .24 * bow + h_br(t) });
      if (t < 3.15) K.fit({ on: [[-.95, .47, 0], [.5, 1.77, .4]], fill: .97, yaw: -9, pitch: 11 }, { on: [[-1.0, .47, 0], [.42, 1.77, .4]], fill: 1.03, yaw: -3, pitch: 13 }, t / 3.15, { t });
      else K.fit({ on: [[-1.15, .47, 0], [.25, 1.76, .5]], fill: 1, yaw: 4, pitch: 5 }, { on: [[-1.05, .4, -1.2], [1.4, 1.6, .5]], fill: 1, yaw: -8, pitch: 25 }, .06 * h_cl((t - 3.15) / 3.4) + .94 * k.prog(t, 4.5, 6.5), { t }); } },
];