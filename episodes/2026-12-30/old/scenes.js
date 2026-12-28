// ---------- shared sizes: every scene uses the same numbers ----------
const h_PI = Math.PI, h_STEP = Math.PI / 30, h_A = .12, h_R = .17, h_PW = .012, h_S = .012, h_q = h_S / 2 / h_R, h_f2 = 1 - Math.acos(h_q / h_A) / Math.PI;
const h_W = [0, 1.95], h_P = [0, 1.95 + h_R * Math.SQRT2], h_C = [0, 1.72], h_T = [.1542, 1.8442], h_D = [-.15, 1.72 - Math.sqrt(.26 * .26 - .0225)], h_M = [.1, 1.72], h_Q = [-.35, 2.08];
const h_r = .11, h_pr = .07, h_TOP = 1.6, h_LOW = .15, h_TURN = (h_TOP - h_LOW) / h_r, h_WRAP = h_TURN + .6;
const h_SHORT = .323, h_LONG = 1.82, h_SEC = 1.292;
const h_COL = { oak: '#e2b677', walnut: '#7a4a30', walnutD: '#54321f', drum: '#f3d6a4', cream: '#f4ead0', iron: '#3d434e', brass: '#e0a93a', blue: '#2f7fe0', steel: '#d5d9de', copper: '#d0703c', red: '#d8262c', black: '#14161b', cast: '#4b515c' };

// ---------- small maths ----------
const h_key = (k, t, keys, ease) => { // value (number or array) between timed keys
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) { const p = k.prog(t, keys[i - 1][0], keys[i][0], ease || k.inOut), a = keys[i - 1][1], b = keys[i][1]; return Array.isArray(a) ? a.map((v, j) => k.lerp(v, b[j], p)) : k.lerp(a, b, p); }
  return keys[keys.length - 1][1];
};
const h_ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
// rotation of gear 2 (n2 teeth) so that it meshes with gear 1 turned to r1; b = direction from gear 1 to gear 2
const h_mesh = (r1, n1, n2, b) => b + h_PI - h_PI / n2 + (n1 / n2) * (b - r1);
// escape wheel angle after x swings (pendulum = A cos(pi x)); soft = sloped tips
const h_th = (x, soft = 1) => {
  if (x <= 0) return 0;
  const n = Math.floor(x), f = x - n; let g;
  if (!soft) g = Math.min(1, Math.max(0, (f - .5) / .04));
  else { const c = h_A * Math.cos(h_PI * f); g = c > h_q ? 0 : c > -h_q ? (h_q - c) / (2 * h_q) * .667 : Math.min(1, .667 + (f - h_f2) / .03 * .333); }
  return (n + g) * h_STEP;
};
const h_phi = x => h_A * Math.cos(h_PI * x);
// blunt catch with any swing f(t): count the teeth it really lets go
const h_free = (t, f) => { let n = 0, tr = -9; for (let u = 0; u <= t; u += .004) { const p = f(u); if (n % 2 ? p > 0 : p < 0) { n++; tr = u; } } return n ? (n - 1 + Math.min(1, (t - tr) / .05)) * h_STEP : 0; };
// string: straight run from the drum (turning s = +1 or -1) to the top of the guide pulley
const h_tan = (c, s) => { const vx = h_Q[0] - c[0], vy = h_Q[1] - c[1], l = Math.hypot(vx, vy), u = Math.atan2(vy, vx) - Math.asin(Math.max(-1, Math.min(1, (h_pr - s * h_r) / l))), nx = Math.sin(u), ny = -Math.cos(u); return { a: [c[0] + s * h_r * nx, c[1] + s * h_r * ny], pa: u - h_PI / 2, da: s > 0 ? u - h_PI / 2 : u + h_PI / 2 }; };
const h_seg = (m, a, b) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = Math.max(1e-4, A.distanceTo(B)); m.position.copy(A).add(B).multiplyScalar(.5); m.scale.set(1, L, 1); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).divideScalar(L)); };
const h_circ = (r, n = 48, a0 = 0, a1 = 2 * Math.PI) => Array.from({ length: n }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [r * Math.cos(a), r * Math.sin(a)]; });

// ---------- part makers ----------
const h_rod = (K, r, z0, z1, color, x = 0, y = 0) => K.cyl(r, r, z1 - z0, 'steel', { color, at: [x, y, (z0 + z1) / 2], rot: [h_PI / 2, 0, 0], seg: 24 });
const h_bear = (K, c) => K.group(K.cyl(.036, .036, .13, 'metal', { color: h_COL.brass, at: [c[0], c[1], -.165], rot: [h_PI / 2, 0, 0] }), K.ring(.026, .008, 'matte', { color: K.CUT, at: [c[0], c[1], -.1] }));
const h_wheel = (K, n, r, z, h = .016) => K.group(K.gear(n, r, h, 'metal', { color: h_COL.brass, at: [0, 0, z] }), K.cyl(r * .2, r * .2, h + .014, 'metal', { color: '#f0c568', at: [0, 0, z], rot: [h_PI / 2, 0, 0] }),
  K.many(5, K.cyl(r * .17, r * .17, .002, 'matte', { color: '#4a3512', seg: 24 }), i => ({ at: [r * .56 * Math.cos(i * 1.2566), r * .56 * Math.sin(i * 1.2566), z + h / 2 + .0065], rot: [h_PI / 2, 0, 0] })));
const h_pinion = (K, n, r, z, h = .024) => K.gear(n, r, h, 'steel', { color: '#c4cad3', at: [0, 0, z] });
const h_hand = (K, L, wd, z, d = .008) => K.group(K.slab([[-wd * .5, -L * .22], [wd * .5, -L * .22], [wd * .35, 0], [wd, L * .62], [0, L], [-wd, L * .62], [-wd * .35, 0]], d, 'paint', { color: h_COL.black, at: [0, 0, z], bevel: .0015 }), K.cyl(wd * 1.25, wd * 1.25, d + .006, 'paint', { color: h_COL.black, at: [0, 0, z], rot: [h_PI / 2, 0, 0] }));
const h_bob = K => { const b = K.ball(.15, 'metal', { color: h_COL.copper }); b.scale.set(1, 1, .26); return K.group(b, K.ring(.146, .007, 'metal', { color: '#e58b55' }), K.cyl(.022, .022, .088, 'metal', { color: h_COL.brass, rot: [h_PI / 2, 0, 0] })); };
const h_pendulum = K => { const rod = K.cyl(.011, .011, 1, 'steel', { color: h_COL.steel }), bob = h_bob(K), bob2 = h_bob(K); bob2.visible = false; const g = K.group(rod, bob, bob2, K.cyl(.028, .028, .035, 'metal', { color: h_COL.brass, rot: [h_PI / 2, 0, 0] }));
  g.pose = (phi, L, Lr, bx = 0, b2 = 9) => { g.rotation.z = phi; rod.scale.y = Lr; rod.position.y = -Lr / 2; bob.position.set(bx, -L, 0); bob.visible = Math.abs(bx) < 1.4; bob2.position.set(b2, -L, 0); bob2.visible = Math.abs(b2) < 1.4; }; return g; };
const h_helix = (K, s) => { const al = h_tan(s < 0 ? h_W : h_D, s).da, n = 180, m = K.tube(Array.from({ length: n + 1 }, (_, i) => { const u = i / n * h_WRAP, a = s < 0 ? al + h_WRAP - u : al - h_WRAP + u; return [h_r * Math.cos(a), h_r * Math.sin(a), -.04 + .08 * i / n]; }), .006, 'cloth', { color: h_COL.cream, seg: 260 }); m.frustumCulled = false; return m; };
const h_escwheel = K => { const pts = [], D = h_PI / 180, root = .134; for (let i = 0; i < 30; i++) { const a = (135 + 12 * i) * D; for (const [q, r] of [[1.6, root], [0, h_R], [.7, h_R], [6, root], [10, root - .002]]) pts.push([r * Math.cos(a + q * D), r * Math.sin(a + q * D)]); }
  const holes = [0, 1, 2, 3, 4].map(i => { const a = i * 1.2566 + .13, b = a + 1, o = []; for (let j = 0; j <= 8; j++) o.push([.112 * Math.cos(a + (b - a) * j / 8), .112 * Math.sin(a + (b - a) * j / 8)]); for (let j = 8; j >= 0; j--) o.push([.046 * Math.cos(a + (b - a) * j / 8), .046 * Math.sin(a + (b - a) * j / 8)]); return o; });
  return K.group(K.slab(pts, .02, 'metal', { color: h_COL.brass, bevel: .001, holes }), K.cyl(.032, .032, .034, 'metal', { color: '#f0c568', rot: [h_PI / 2, 0, 0] })); };

// ---------- the one machine ----------
const h_machine = (K, k, stage) => {
  const w = K.bench(), o = { world: w, stage, p: {} }, C = h_COL, cut = (a, b, x, y, z, r) => K.box(a, b, .008, 'matte', { color: K.CUT, at: [x, y, z], r: 0, rot: r || [0, 0, 0] });
  const part = (n, at, from, to, ...kids) => { const g = K.group(...kids); g.position.set(...at); w.put(g); o.p[n] = { g, at, from, to }; return g; };
  // oak frame: full height in every scene, right post and top beam sawn in half
  w.put(K.group(
    K.box(1.4, .1, .56, 'wood', { color: C.oak, at: [0, .05, 0], r: .015 }),
    K.box(.09, 2.28, .44, 'wood', { color: C.oak, at: [-.62, 1.24, -.02], r: .01 }),
    K.box(.09, 2.28, .22, 'wood', { color: C.oak, at: [.62, 1.24, -.13], r: .01 }), cut(.088, 2.26, .62, 1.24, -.018),
    K.box(1.4, .08, .22, 'wood', { color: C.oak, at: [0, 2.4, -.13], r: .01 }), cut(1.31, .076, .04, 2.4, -.018),
    ...[h_P[1], h_W[1], h_C[1], h_D[1]].map(y => K.box(1.17, .046, .08, 'wood', { color: '#cf9f60', at: [0, y, -.16], r: .008 })),
    K.box(.036, .24, .03, 'steel', { color: '#8f98a5', at: [h_T[0], 1.835, -.135], r: .006 }),
    h_bear(K, h_P), h_bear(K, h_W), h_bear(K, h_C), h_bear(K, h_D), h_bear(K, h_T),
    K.box(.27, .04, .02, 'metal', { color: C.cast, at: [-.46, h_Q[1], -.052], r: .006 }), h_rod(K, .01, -.06, .032, C.steel, h_Q[0], h_Q[1]),
    ...[-.6, .6].flatMap(x => [.16, 2.3].map(y => K.cyl(.014, .014, .012, 'metal', { color: C.brass, at: [x, y, x < 0 ? .204 : -.01], rot: [h_PI / 2, 0, 0] })))
  ));
  o.pad = K.cyl(.12, .12, .05, 'cloth', { color: '#8f9bb0', at: [-.42, .125, 0] }); w.put(o.pad);
  // guide pulley, string, iron weight
  o.pulley = K.group(K.cyl(.062, .062, .02, 'metal', { color: C.brass, rot: [h_PI / 2, 0, 0] }), ...[-.013, .013].map(z => K.cyl(.078, .078, .006, 'metal', { color: C.brass, at: [0, 0, z], rot: [h_PI / 2, 0, 0] })), K.many(4, K.cyl(.012, .012, .002, 'matte', { color: '#4a3512' }), i => ({ at: [.045 * Math.cos(i * 1.571), .045 * Math.sin(i * 1.571), .0175], rot: [h_PI / 2, 0, 0] })));
  o.pulley.position.set(h_Q[0], h_Q[1], 0);
  o.s1 = K.cyl(.006, .006, 1, 'cloth', { color: C.cream, seg: 12 }); o.s2 = K.cyl(.006, .006, 1, 'cloth', { color: C.cream, seg: 12 });
  o.arc = K.tube(Array.from({ length: 25 }, (_, i) => [h_Q[0] + h_pr * Math.cos(h_PI - i * h_PI / 24), h_Q[1] + h_pr * Math.sin(h_PI - i * h_PI / 24), 0]), .006, 'cloth', { color: C.cream, seg: 60 });
  o.weight = K.group(K.cyl(.075, .075, .29, 'metal', { color: C.iron, at: [0, .15, 0], mat: { rough: .42 } }), ...[.02, .28].map(y => K.cyl(.078, .078, .02, 'metal', { color: '#59616f', at: [0, y, 0] })), K.cyl(.02, .03, .03, 'metal', { color: '#59616f', at: [0, .305, 0] }), K.ring(.016, .005, 'steel', { color: C.steel, at: [0, .334, 0] }));
  w.put(o.pulley, o.s1, o.s2, o.arc, o.weight);
  // drum with its string
  o.h1 = h_helix(K, -1); o.h2 = h_helix(K, 1);
  part('drum', [...h_W, 0], 2, 99, K.cyl(.104, .104, .1, 'wood', { color: C.drum, rot: [h_PI / 2, 0, 0] }), ...[-.053, .053].map(z => K.cyl(.125, .125, .012, 'wood', { color: C.drum, at: [0, 0, z], rot: [h_PI / 2, 0, 0] })), K.cyl(.03, .03, .124, 'metal', { color: C.brass, rot: [h_PI / 2, 0, 0] }), K.many(5, K.cyl(.013, .013, .002, 'matte', { color: '#7a4a24' }), i => ({ at: [.08 * Math.cos(i * 1.2566), .08 * Math.sin(i * 1.2566), .06], rot: [h_PI / 2, 0, 0] })), o.h1, o.h2);
  part('arbor', [...h_W, 0], 2, 99, h_rod(K, .0095, -.235, .252, C.steel), h_pinion(K, 8, .022, .04));
  part('hand', [...h_W, .243], 2, 99, h_hand(K, .13, .011, 0));
  // felt brake on a sprung rod
  o.bm = K.group(K.box(.034, .1, .13, 'cloth', { color: C.red, at: [.1435, 0, 0], r: .008 }), K.box(.014, .11, .13, 'steel', { color: '#9aa2ad', at: [.168, 0, 0], r: .004 }), K.cyl(.009, .009, .33, 'steel', { color: C.steel, at: [.335, 0, 0], rot: [0, 0, h_PI / 2] }));
  o.bs = K.spring(.024, .235, 8, .004, 'steel', { rot: [0, 0, -h_PI / 2] });
  part('brake', [...h_W, 0], 3, 4, o.bm, o.bs, K.box(.03, .1, .1, 'metal', { color: C.cast, at: [.425, 0, 0], r: .006 }), K.box(.2, .03, .05, 'metal', { color: C.cast, at: [.53, -.045, .012], r: .006 }));
  // pendulum, its arbor and the catch: one rigid rocking piece
  part('parb', [...h_P, 0], 4, 99, h_rod(K, .0105, -.33, .135, C.steel));
  o.pd = h_pendulum(K); part('pend', [...h_P, -.3], 4, 99, o.pd);
  o.pals = [1, -1].map(s => { const m = K.slab([[0, 0], [h_PW, 0], [h_PW, .06], [0, .06]], .046, 'metal', { color: '#5aa6ff', bevel: 0 }), g = K.group(m); g.position.set(-s * h_R * Math.SQRT1_2, -h_R * Math.SQRT1_2, 0); g.rotation.z = s * h_PI / 4; m.userData.base = Float32Array.from(m.geometry.attributes.position.array); m.userData.m = 0; g.m = m; return g; });
  part('catch', [...h_P, .1], 5, 99, K.slab([[-.187, -.082], [-.152, -.008], [-.06, .04], [.06, .04], [.152, -.008], [.187, -.082], [.142, -.086], [.11, -.045], [.04, -.03], [-.04, -.03], [-.11, -.045], [-.142, -.086]], .03, 'metal', { color: C.blue, bevel: .004 }), K.cyl(.027, .027, .056, 'metal', { color: C.brass, rot: [h_PI / 2, 0, 0] }), ...o.pals);
  part('esc', [...h_W, .1], 5, 99, h_escwheel(K));
  // gear train
  part('third', [...h_T, 0], 8, 99, h_wheel(K, 60, .165, .04), h_pinion(K, 8, .022, -.085), h_rod(K, .009, -.235, .066, C.steel));
  part('centre', [...h_C, 0], 8, 99, h_wheel(K, 64, .176, -.085, .014), h_pinion(K, 8, .02, .1), h_rod(K, .009, -.235, .29, C.steel));
  part('dw', [...h_D, 0], 8, 99, h_wheel(K, 96, .24, .1), h_rod(K, .011, -.235, .125, C.steel));
  // twelve-to-one reducing gears, hands, dial
  part('bridge', [0, h_C[1], 0], 9, 99, K.box(.27, .026, .012, 'steel', { color: '#9aa2ad', at: [.205, 0, .137], r: .004 }), h_rod(K, .011, -.13, .137, C.steel, .325, 0), h_rod(K, .007, .13, .206, C.steel, h_M[0], 0));
  part('mw', [...h_M, 0], 9, 99, h_wheel(K, 36, .075, .165, .012), h_pinion(K, 10, .02, .19, .014));
  part('hw', [...h_C, 0], 9, 99, h_wheel(K, 40, .08, .19, .012), K.cyl(.017, .017, .08, 'metal', { color: C.brass, at: [0, 0, .225], rot: [h_PI / 2, 0, 0] }));
  part('hh', [...h_C, .262], 9, 99, h_hand(K, .27, .021, 0));
  part('mh', [...h_C, 0], 9, 99, h_pinion(K, 12, .025, .165, .012), h_rod(K, .0125, .155, .288, '#c4cad3'), h_hand(K, .4, .017, .282));
  const a0 = -75 * h_PI / 180, a1 = 80 * h_PI / 180, win = [...h_circ(.405, 30, a0, a1), [.405 * Math.cos(a1), .405 * Math.sin(a1)], [.045 * Math.cos(a1), .045 * Math.sin(a1)], [.045, 0], [.045 * Math.cos(a0), .045 * Math.sin(a0)]];
  part('dial', [...h_C, .222], 9, 99, K.slab(h_circ(.5, 72), .01, 'paint', { color: C.cream, bevel: .002, holes: [win] }), K.ring(.498, .011, 'metal', { color: C.brass }),
    ...win.map((p, i) => { const q = win[(i + 1) % win.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); return K.box(L + .004, .007, .017, 'matte', { color: K.CUT, at: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0], rot: [0, 0, Math.atan2(q[1] - p[1], q[0] - p[0])], r: 0 }); }),
    K.many(12, K.box(.014, .06, .004, 'paint', { color: C.black, r: 0 }), i => ({ at: [.452 * Math.sin(i * h_PI / 6), .452 * Math.cos(i * h_PI / 6), .008], rot: [0, 0, -i * h_PI / 6], s: i % 3 ? 1 : [1.8, 1.1, 1] })),
    K.slab(h_circ(.135, 48), .006, 'paint', { color: '#fff7e2', at: [0, .23, .005], bevel: .001, holes: [h_circ(.088, 40)] }),
    K.many(12, K.box(.005, .022, .003, 'paint', { color: C.black, r: 0 }), i => ({ at: [.116 * Math.sin(i * h_PI / 6), .23 + .116 * Math.cos(i * h_PI / 6), .01], rot: [0, 0, -i * h_PI / 6] })),
    K.box(.27, .03, .014, 'steel', { color: '#8f98a5', at: [-.475, .3, -.016], r: .004 }), K.box(.27, .03, .014, 'steel', { color: '#8f98a5', at: [.485, .3, -.016], r: .004 }), h_rod(K, .012, -.24, -.016, C.steel, .605, .3));
  if (stage === 10) { // walnut case: left shell, sawn right shell with the back, crown
    const wal = (a, b, c, x, y, z, col) => K.box(a, b, c, 'wood', { color: col || C.walnut, at: [x, y, z], r: .01 });
    part('caseL', [0, 0, 0], 10, 99, wal(.05, 1.32, .78, -.8, 1.8, -.03), wal(.05, .72, .74, -.725, .8, -.05), wal(.05, .44, .78, -.8, .22, -.03), wal(.13, .05, .82, -.775, 1.14, -.03, '#8f5a3a'), wal(.13, .05, .82, -.775, .45, -.03, '#8f5a3a'), wal(.07, 1.3, .04, -.79, 1.8, .36), wal(.06, .66, .04, -.72, .8, .32), wal(.09, .42, .04, -.78, .22, .36), K.cyl(.024, .024, 1.18, 'metal', { color: C.brass, at: [-.835, 1.8, .37] }));
    part('caseR', [0, 0, 0], 10, 99, wal(1.56, 2.44, .03, 0, 1.23, -.43, C.walnutD), wal(.05, 1.32, .3, .8, 1.8, -.27), wal(.05, .72, .3, .725, .8, -.27), wal(.05, .44, .3, .8, .22, -.27), wal(.13, .05, .3, .775, 1.14, -.27, '#8f5a3a'), wal(.13, .05, .3, .775, .45, -.27, '#8f5a3a'), cut(.05, 1.3, .8, 1.8, -.117), cut(.05, .68, .725, .8, -.117), cut(.05, .42, .8, .22, -.117), cut(.13, .05, .775, 1.14, -.117), cut(.13, .05, .775, .45, -.117));
    part('caseT', [0, 0, 0], 10, 99, wal(1.7, .06, .84, 0, 2.49, -.03), wal(1.78, .035, .88, 0, 2.535, -.03, '#8f5a3a'), K.slab([[-.8, 0], [.8, 0], [.72, .05], [.4, .07], [.2, .14], [0, .165], [-.2, .14], [-.4, .07], [-.72, .05]], .1, 'wood', { color: C.walnut, at: [0, 2.555, .28], bevel: .008 }), K.ball(.035, 'metal', { color: C.brass, at: [0, 2.735, .28] }));
  }
  return o;
};

// ---------- one function that places every moving part ----------
const h_pose = (o, k, s) => {
  const P = o.p, on = s.on || {}, off = s.off || {}, th = s.th || 0, phi = s.phi || 0, B = !!s.B, conn = s.conn ?? 1;
  for (const n in P) { const q = P[n], d = off[n] || [0, 0, 0]; q.g.visible = on[n] !== undefined ? !!on[n] : o.stage >= q.from && o.stage <= q.to; q.g.position.set(q.at[0] + d[0], q.at[1] + d[1], q.at[2] + d[2]); }
  const lev = s.lev !== undefined ? s.lev : k.clamp(h_TOP - h_r * th, h_LOW, h_TOP), del = (h_TOP - lev) / h_r, dd = off.drum || [0, 0, 0], base = s.dc || [...(B ? h_D : h_W), 0], dc = [base[0] + dd[0], base[1] + dd[1], base[2] + dd[2]];
  P.drum.g.position.set(...dc); P.drum.g.rotation.z = B ? del : -del;
  const f = k.clamp((h_WRAP - del) / h_WRAP), rng = Math.max(1, Math.floor(f * 260)) * 72;
  o.h1.visible = !B && conn > .3; o.h2.visible = B && conn > .3; o.h1.geometry.setDrawRange(0, rng); o.h2.geometry.setDrawRange(0, rng);
  // string: weight - pulley - drum (or a loose end when there is no drum)
  const T = h_tan(dc, B ? 1 : -1), pa = k.lerp(0, T.pa, conn), b = [h_Q[0] + h_pr * Math.cos(pa), h_Q[1] + h_pr * Math.sin(pa), 0], e = [k.lerp(h_Q[0] + h_pr, T.a[0], conn), k.lerp(1.74, T.a[1], conn), k.lerp(0, dc[2] - .04 + .08 * f, conn)];
  h_seg(o.s1, e, b); h_seg(o.s2, [h_Q[0] - h_pr, lev + .35, 0], [h_Q[0] - h_pr, h_Q[1], 0]);
  o.arc.geometry.setDrawRange(0, Math.max(1, Math.round((h_PI - pa) / h_PI * 60)) * 72);
  o.weight.position.set(-.42, lev, 0); o.pulley.rotation.z = del * h_r / h_pr; o.pad.scale.y = s.pad ?? 1;
  // wheel, hand, catch, pendulum
  P.arbor.g.rotation.z = P.esc.g.rotation.z = -th; P.hand.g.rotation.z = -th - 2.6;
  P.catch.g.rotation.z = phi; P.parb.g.rotation.z = phi;
  o.pd.pose(phi, s.L ?? h_SHORT, s.Lr ?? (s.L ?? h_SHORT) + .02, s.bx || 0, s.b2 ?? 9);
  const m = s.m ?? (o.stage > 6 ? 1 : 0);
  o.pals.forEach(g => { const q = g.m; if (q.userData.m === m) return; const a = q.geometry.attributes.position, c = q.userData.base; for (let i = 0; i < a.count; i++) { const u = c[i * 3], v = c[i * 3 + 1]; a.setY(i, v + m * (h_S / 2 - h_S * u / h_PW) * (1 - v / .06)); } a.needsUpdate = true; q.geometry.computeVertexNormals(); q.userData.m = m; });
  // brake
  const br = s.brk || 0; o.bm.position.x = br; o.bs.position.x = .175 + br; o.bs.scale.y = (.235 - br) / .235;
  // train
  const r3 = h_mesh(-th, 8, 60, h_ang(h_W, h_T)), rc = h_mesh(r3, 8, 64, h_ang(h_T, h_C));
  P.third.g.rotation.z = r3; P.centre.g.rotation.z = rc; P.dw.g.rotation.z = h_mesh(rc, 8, 96, h_ang(h_C, h_D));
  const m0 = 48 * h_PI / 180, mn = s.min !== undefined ? s.min : m0 + th / 60, rm = h_mesh(-mn, 12, 36, 0);
  P.mh.g.rotation.z = -mn; P.mw.g.rotation.z = rm; P.hw.g.rotation.z = h_mesh(rm, 10, 40, h_PI); P.hh.g.rotation.z = -(304 * h_PI / 180 + (mn - m0) / 12);
};

// ---------- camera and labels ----------
// view = [x, y, width seen, turn, tilt, z]
const h_cam = (K, k, t, keys, ease) => { const full = keys.map(([a, v]) => [a, [v[0], v[1], v[2], v[3] ?? .22, v[4] ?? .1, v[5] ?? 0]]), v = h_key(k, t, full, ease || k.linear), D = v[2] * 2.442, l = [v[0], v[1], v[5]], c = [v[0] + D * Math.sin(v[3]) * Math.cos(v[4]), v[1] + D * Math.sin(v[4]), v[5] + D * Math.cos(v[3]) * Math.cos(v[4])]; K.shot(c, c, l, l, 0, { fov: 40, t }); };
const h_lab = (K, k, t, s, at, a, b, dx, dy) => { const p = Math.min(k.prog(t, a, a + .3), 1 - k.prog(t, b, b + .25)); if (p > .01) K.label(s, at, { p, dx, dy }); };
const h_OPEN = [0, 1.78, 2.0];

// ---------- scene 7: the rod length and the swings it allows ----------
const h_len = (k, t) => h_key(k, t, [[6.5, h_SHORT], [7.7, h_LONG], [9.1, h_LONG], [10.1, h_SEC]]);
const h_swings = (k, t) => { let x = 0; const n = Math.floor(t / .01); for (let i = 0; i < n; i++) x += .01 / Math.sqrt(h_len(k, i * .01 + .005) / 1.3); return x + (t - n * .01) / Math.sqrt(h_len(k, t) / 1.3); };

window.SCENES = [
  // 1 the finished clock, then everything leaves but the weight
  { build(K, k) { return h_machine(K, k, 10); },
    draw(o, t, d, k, K) {
      const x = 22.45 + t, out = (a, b, dx, dy, z = .9) => { const p = k.clamp((t - a) / (b - a)), q1 = k.inOut(k.clamp(p * 2.2)), q2 = k.in(k.clamp((p - .25) / .75)); return [dx * q2, dy * q2, z * q1]; };
      const T = { caseT: [8.5, 9.3, 0, 2.4, 0], caseL: [8.55, 9.4, -2.6, 0, 0], caseR: [8.6, 9.5, 2.6, 0, 0], mh: [8.75, 9.5, -1.6, 1.8, 1.3], hh: [8.8, 9.55, 1.6, 1.8, 1.15], hand: [8.8, 9.6, 0, 2.2, 1.1], dial: [8.9, 9.7, -2.4, .3, .9], hw: [9.05, 9.8, 2.2, .3, .8], mw: [9.05, 9.8, 2.3, -.2, .8], bridge: [9.1, 9.85, 2.3, 0, .7], esc: [9.15, 9.95, 2.2, .8, .8], arbor: [9.15, 9.95, 2.2, .8, .8], dw: [9.2, 10, -2.3, -.2, .7], catch: [9.25, 10.05, 0, 2, .7], third: [9.3, 10.1, 2.3, 0, .6], drum: [9.35, 10.15, -2.3, .2, .6], centre: [9.45, 10.2, 2.3, -.2, .6], pend: [9.4, 10.3, 2.4, 0, -.3], parb: [9.4, 10.3, 0, 2, .6] };
      const off = {}, on = {}; for (const n in T) { off[n] = out(...T[n]); on[n] = t < T[n][1]; }
      const lev = t < 9.2 ? 1 : k.lerp(1, h_LOW, k.in(k.clamp((t - 9.2) / .75)));
      h_pose(o, k, { B: 1, th: h_th(x), phi: h_phi(x), L: h_SEC, Lr: h_SEC + .19, lev, conn: 1 - k.prog(t, 9.1, 9.4), off, on });
      if (t < 8.45) h_cam(K, k, t, [[0, h_OPEN], [2.6, [0, 1.74, 1.86]], [4.6, [-.06, 1.3, 1.65]], [6.6, [-.05, .86, 1.5]], [8.45, [0, .82, 1.42]]], k.inOut);
      else h_cam(K, k, t, [[8.45, [0, .82, 2.6]], [d, [0, .8, 2.3]]]);
      h_lab(K, k, t, 'WEIGHT', [-.42, 1.15, .08], 5.7, 7.2, 330, -120);
      if (t > 5.3 && t < 7.4) K.arrow([-.42, .92, .1], [-.42, .3, .1], k.prog(t, 5.4, 6.3));
      h_lab(K, k, t, 'ONE SECOND', [.05, .9, -.25], 7.3, 8.2, 220, 230);
    } },
  // 2 drum, string, hand, and the thud
  { build(K, k) { const o = h_machine(K, k, 2); o.puff = K.puff({ n: 9, from: [-.42, .16, .06], size: .15, life: .7, rise: .1, color: '#e3d3ba', opacity: .5 }); o.world.put(o.puff); return o; },
    draw(o, t, d, k, K) {
      const th = t < 3.5 ? h_TURN * (1 - k.prog(t, 1.15, 2.5)) : h_TURN * Math.pow(k.clamp((t - 3.5) / 1.9), 2), z = h_key(k, t, [[0, [.12, 0, .8]], [.35, [0, 0, .5]], [.8, [0, 0, 0]]]);
      const hit = t > 5.4 ? Math.exp(-(t - 5.4) * 6) : 0;
      h_pose(o, k, { th, conn: k.prog(t, .75, 1.12), off: { drum: z, arbor: z, hand: h_key(k, t, [[2.45, [.55, 0, .7]], [2.8, [0, 0, .4]], [3.1, [0, 0, 0]]]) }, on: { hand: t > 2.4 }, pad: 1 - .12 * hit });
      o.puff.tick(t - 5.4, .7);
      const sh = hit * .012 * Math.sin((t - 5.4) * 60);
      if (t < 2.45) h_cam(K, k, t, [[0, [0, .85, 2.3]], [2.45, [-.03, 1, 2.05]]]);
      else if (t < 3.85) h_cam(K, k, t, [[2.45, [-.08, 1.84, 1.0]], [3.85, [-.08, 1.84, .88]]]);
      else h_cam(K, k, t, [[3.85, [-.05, .95 + sh, 2.15]], [d, [-.12, .8 + sh, 1.85]]]);
      h_lab(K, k, t, 'DRUM', [.1, 1.95, .05], 1.75, 2.3, 230, -150);
      h_lab(K, k, t, 'HAND', [.06, 1.86, .25], 2.8, 3.7, 260, 130);
    } },
  // 3 the brake drags and slips
  { build(K, k) { return h_machine(K, k, 3); },
    draw(o, t, d, k, K) {
      const th = h_key(k, t, [[0, 0], [.65, 1.1], [1.25, 1.5], [1.95, 2.2], [2.65, 2.95], [3.35, 3.2], [3.7, 5], [4.3, 5.2], [4.75, 5.35], [5, 6.9], [5.6, 7.05], [5.9, 8.6], [6.7, 8.8]]);
      const slip = (t > 3.35 && t < 3.7) || (t > 4.75 && t < 5) || (t > 5.6 && t < 5.9) ? .004 * Math.abs(Math.sin(t * 70)) : 0;
      h_pose(o, k, { th, brk: .1 * (1 - k.prog(t, .38, .65)) + slip, off: { brake: h_key(k, t, [[0, [.05, 0, .42]], [.4, [0, 0, 0]]]) } });
      if (t < 1.6) h_cam(K, k, t, [[0, [.1, 1.86, 1.15]], [1.6, [.08, 1.88, .95]]]);
      else if (t < 4.6) h_cam(K, k, t, [[1.6, [0, .85, 2.3]], [4.6, [-.05, 1, 2.0]]]);
      else h_cam(K, k, t, [[4.6, [.02, 1.9, .85]], [d, [.02, 1.91, .72]]]);
      h_lab(K, k, t, 'BRAKE', [.15, 2, .06], .35, 1.45, 220, -190);
      h_lab(K, k, t, 'SLIPS', [.1, 1.95, .06], 3.4, 4.0, 270, -60);
    } },
  // 4 two pendulums keep the same time; one moves into the clock
  { build(K, k) {
      const o = h_machine(K, k, 4), c = h_COL, y = 1.42;
      o.stand = K.group(K.box(1.12, .08, .07, 'wood', { color: c.oak, at: [1.25, y, -.17], r: .01 }), ...[.74, 1.76].flatMap(x => [K.box(.07, y, .07, 'wood', { color: c.oak, at: [x, y / 2, -.17], r: .01 }), K.box(.12, .05, .5, 'wood', { color: c.oak, at: [x, .025, -.17], r: .01 })]), K.box(1, .05, .05, 'wood', { color: '#cf9f60', at: [1.25, .3, -.17], r: .01 }), ...[1.02, 1.48].flatMap(x => [h_rod(K, .009, -.33, -.1, c.steel, x, y), K.cyl(.02, .02, .012, 'metal', { color: c.brass, at: [x, y, -.13], rot: [h_PI / 2, 0, 0] })]));
      o.other = h_pendulum(K); o.other.position.set(1.48, y, -.3); o.stand.add(o.other);
      const arc = (x, a, col) => K.ring(h_SHORT, .005, 'glow', { color: col, arc: 2 * a, at: [x, y, -.37], rot: [0, 0, -h_PI / 2 - a], cast: false, mat: { power: .9, opacity: .7 } });
      o.tr = [arc(1.02, .175, '#ffd27a'), arc(1.48, .0873, '#ffd27a')]; o.tr2 = [-1, 1].flatMap(s => [[1.02, .175], [1.48, .0873]].map(([x, a]) => K.ball(.011, 'glow', { color: '#ffd27a', at: [x + s * (h_SHORT + .19) * Math.sin(a), y - (h_SHORT + .19) * Math.cos(a), -.3], mat: { power: 1.2 } })));
      o.stand.add(...o.tr, ...o.tr2); o.world.put(o.stand); return o; },
    draw(o, t, d, k, K) {
      const up = k.prog(t, 2.1, 3), c = t < 3.2 ? up : Math.cos(h_PI * (t - 3.2) / .5), sway = t < 2.1 ? .02 * Math.sin(t * 6.283) * (1 - k.prog(t, 1.4, 2.1)) : 0, amp = k.lerp(.175, h_A, k.prog(t, 6.2, 7.9));
      const th = .15 * k.clamp(t / 7.9) + 12.9 * Math.pow(k.clamp((t - 7.95) / 2.75), 2);
      h_pose(o, k, { th, phi: amp * c + sway, brk: .1 * k.prog(t, 7.75, 8), off: { pend: h_key(k, t, [[6.7, [1.02, 1.42 - h_P[1], 0]], [6.95, [1.02, 1.42 - h_P[1], -.2]], [7.65, [0, 0, -.2]], [7.95, [0, 0, 0]]]) } });
      o.p.parb.g.rotation.z = t > 7.95 ? amp * c : 0;
      o.other.pose(.0873 * c + sway, h_SHORT, h_SHORT + .02);
      o.tr.forEach(q => { q.visible = t > 3.4 && t < 6.7; }); o.tr2.forEach(q => { q.visible = t > 3.4 && t < 6.7; });
      o.stand.position.x = 2.8 * k.prog(t, 7.2, 8.4); o.stand.visible = t < 8.4;
      if (t < 6.5) h_cam(K, k, t, [[0, [.6, 1.0, 2.7]], [1.7, [1.25, 1.12, 1.4]], [6.5, [1.25, 1.14, 1.16]]], k.inOut);
      else if (t < 8.75) h_cam(K, k, t, [[6.5, [.5, 1.1, 2.5]], [8.75, [.05, 1.15, 2.0]]]);
      else h_cam(K, k, t, [[8.75, [0, 1.93, .95, .42, .14, -.08]], [d, [0, 1.93, .8, .66, .16, -.1]]]);
      h_lab(K, k, t, 'EQUAL RODS', [1.25, 1.42, -.12], 2.3, 3.4, 0, -190);
      h_lab(K, k, t, 'SAME TIME', [1.25, 1.42, -.12], 4.7, 6.2, 0, -190);
      h_lab(K, k, t, 'NO LINK', [0, 1.82, -.18], 9.5, 10.6, 260, 200);
    } },
  // 5 the escapement
  { build(K, k) { return h_machine(K, k, 5); },
    draw(o, t, d, k, K) {
      const x = h_key(k, t, [[0, -6], [3, 0], [5.1, .5], [6.1, 1], [7.2, 1.5], [8.6, 2.5], [8.9, 3], [d, 3 + (d - 8.9) * 2]], k.linear), th = t < 2.65 ? 10 * (1 - k.prog(t, .3, 2.5)) : h_th(x, 0);
      h_pose(o, k, { th, phi: h_phi(x), m: 0, brk: .1 * k.prog(t, 0, .25), off: {
        brake: h_key(k, t, [[.22, [0, 0, 0]], [.5, [0, 0, .6]], [.95, [1.7, 0, .8]]]),
        hand: h_key(k, t, [[.6, [0, 0, 0]], [.85, [0, 0, .25]], [1.1, [-.38, .1, .5]], [1.75, [-.38, .1, .5]], [2, [0, 0, .25]], [2.2, [0, 0, 0]]]),
        esc: h_key(k, t, [[.95, [1.4, 0, .6]], [1.4, [0, 0, .45]], [1.75, [0, 0, 0]]]),
        catch: h_key(k, t, [[2.15, [0, 1.2, .45]], [2.8, [0, 0, .4]], [3.2, [0, 0, 0]]]) },
        on: { brake: t < .95, esc: t > .95, catch: t > 2.15 } });
      if (t < 4.1) h_cam(K, k, t, [[0, [0, 1.35, 1.9]], [1.1, [0, 1.85, 1.15]], [4.1, [0, 1.98, .85]]], k.inOut);
      else if (t < 9.05) h_cam(K, k, t, [[4.1, [0, 2.01, .56, .16, .08, .1]], [9.05, [0, 2.02, .46, .2, .08, .1]]]);
      else h_cam(K, k, t, [[9.05, [0, 1.5, 1.5]], [d, [0, 1.0, 2.2]]], k.inOut);
      h_lab(K, k, t, 'TOOTHED WHEEL', [.13, 1.88, .11], 1.4, 2.4, 170, 250);
      h_lab(K, k, t, 'CATCH', [.08, 2.21, .12], 3.15, 4.0, 220, -170);
      h_lab(K, k, t, 'CAUGHT', [.12, 2.07, .12], 6.2, 7.0, 230, -240);
    } },
  // 6 it dies, then sloped tips keep it alive
  { build(K, k) { const o = h_machine(K, k, 6); o.pulse = K.ball(.016, 'glow', { color: '#ffe27a', cast: false, mat: { power: 4 } }); o.halo = K.ring(.158, .007, 'glow', { color: '#ffe27a', cast: false, mat: { power: 3 } }); o.world.put(o.pulse, o.halo); return o; },
    draw(o, t, d, k, K) {
      const die = u => .04 * k.prog(u, .3, 1.8) + h_A * Math.pow(k.clamp(1 - u / 3.6), 1.1) * Math.cos(2 * h_PI * u), T0 = 16 * h_STEP;
      const x = h_key(k, t, [[6.2, 0], [6.9, .38], [8.5, .62], [9, 1], [9.4, 1.5], [10, 2.5], [d, 2.5 + (d - 10) * 2]], k.linear);
      const phi = t < 5.8 ? die(t) : t < 6.2 ? k.lerp(die(5.8), h_A, k.prog(t, 5.8, 6.2)) : h_phi(x), th = T0 + h_free(Math.min(t, 4.5), die) + (t > 6.2 ? h_th(x) : 0);
      h_pose(o, k, { th, phi, m: k.prog(t, 4.9, 5.7) });
      const at = (r, z) => [r * Math.sin(phi), h_P[1] - r * Math.cos(phi), z], p = k.clamp((t - 7.2) / 1.4); o.pulse.visible = p > 0 && p < 1;
      if (p < .35) { const q = p / .35, cs = Math.cos(phi), sn = Math.sin(phi), lx = -.125 * (1 - q), ly = q < .5 ? k.lerp(-.09, .02, q * 2) : k.lerp(.02, 0, q * 2 - 1); o.pulse.position.set(lx * cs - ly * sn, h_P[1] + lx * sn + ly * cs, .135); }
      else if (p < .5) o.pulse.position.set(0, h_P[1], k.lerp(.135, -.28, (p - .35) / .15));
      else o.pulse.position.set(...at(h_SHORT * (p - .5) / .5, -.275));
      const g = k.clamp(Math.min((t - 8.45) / .15, (9.6 - t) / .5)); o.halo.visible = g > .01; o.halo.position.set(...at(h_SHORT, -.28)); o.halo.scale.setScalar(.96 + .06 * g);
      if (t < 4.4) h_cam(K, k, t, [[0, [0, 1.9, 1.05]], [2.4, [0, 1.95, .8]], [4.4, [0, 2.0, .62]]]);
      else if (t < 9) h_cam(K, k, t, [[4.4, [0, 2.06, .42, .14, .06, .1]], [6.1, [0, 2.06, .37, .16, .06, .1]], [7, [-.03, 2.03, .45, .2, .08, .08]], [8, [-.02, 2.0, .56, .22, .08, .02]], [9, [0, 1.95, .74]]], k.inOut);
      else h_cam(K, k, t, [[9, [0, 1.15, 2.1]], [d, [0, 1.3, 1.8]]]);
      h_lab(K, k, t, 'STUCK', [.12, 2.07, .12], 3.4, 4.3, 230, -220);
      h_lab(K, k, t, 'SLOPED TIPS', [-.12, 2.07, .12], 5.1, 6.1, 270, -330);
      h_lab(K, k, t, 'PUSH', [-.12, 2.08, .12], 7.1, 8.2, -160, -230);
    } },
  // 7 heavier changes nothing, longer does
  { build(K, k) { const o = h_machine(K, k, 7); o.x1 = h_swings(k, 11.1); return o; },
    draw(o, t, d, k, K) {
      const x = h_swings(k, t) - o.x1 + 20.5, L = h_len(k, t), Lr = t < 9 ? L + .02 : k.lerp(h_LONG + .02, h_SEC + .02, k.prog(t, 10.15, 10.75));
      h_pose(o, k, { th: h_th(x), phi: h_phi(x), L, Lr, bx: -1.5 * k.prog(t, 3.75, 4.35), b2: t < 4.05 ? 9 : 1.39 * (1 - k.prog(t, 4.05, 4.75)) });
      if (t < 3.5) h_cam(K, k, t, [[0, [0, .85, 2.3]], [3.5, [0, 1.15, 1.9]]]);
      else if (t < 6.2) h_cam(K, k, t, [[3.5, [0, 1.84, 1.1]], [6.2, [0, 1.86, .92]]]);
      else h_cam(K, k, t, [[6.2, [0, .82, 2.35]], [9, [0, .85, 2.25]], [d, [0, 1.12, 1.9]]], k.inOut);
      h_lab(K, k, t, 'HEAVIER', [.08, 1.76, -.26], 4.6, 5.9, 250, 210);
      h_lab(K, k, t, 'TOO LONG', [.1, h_P[1] - L, -.26], 7.75, 8.9, 270, -170);
      h_lab(K, k, t, '0.99 METRES', [.1, h_P[1] - L, -.26], 10.1, 12.7, 270, 200);
    } },
  // 8 gears between drum and wheel
  { build(K, k) { return h_machine(K, k, 8); },
    draw(o, t, d, k, K) {
      const x = t < 2.9 ? h_key(k, t, [[0, 0], [.5, .5], [2.9, 48]], k.linear) : 48 + (t - 2.9), z = h_key(k, t, [[2.95, [0, 0, 0]], [3.25, [0, 0, .62]], [5.65, [0, 0, .62]], [6.1, [0, 0, 0]]]);
      const th = 78 * h_STEP + (t < 2.9 ? h_th(x) : 48 * h_STEP + (t > 6.9 ? h_th(x - 52) : 0)), B = t > 3.6;
      const dc = h_key(k, t, [[3.25, [...h_W, 0]], [3.5, [...h_W, .28]], [3.95, [h_D[0], 1.2, .28]], [4.62, [h_D[0], 1.2, .28]], [4.85, [...h_D, .28]], [5.05, [...h_D, 0]]]);
      h_pose(o, k, { B, th, phi: h_phi(x), L: h_SEC, dc, lev: t < 3.2 ? undefined : k.lerp(h_LOW, h_TOP, k.prog(t, 5.7, 6.8)), conn: B ? k.prog(t, 5.2, 5.6) : 1 - k.prog(t, 2.95, 3.2),
        off: { arbor: z, esc: z, hand: z, centre: h_key(k, t, [[4.0, [1.5, 0, .45]], [4.42, [0, 0, .45]], [4.65, [0, 0, 0]]]), third: h_key(k, t, [[4.65, [1.5, 0, .45]], [5.02, [0, 0, .45]], [5.25, [0, 0, 0]]]), dw: h_key(k, t, [[5.0, [0, -1.2, .5]], [5.4, [0, 0, .5]], [5.65, [0, 0, 0]]]) },
        on: { centre: t > 4.0, third: t > 4.65, dw: t > 5.0 } });
      if (t < 2.95) h_cam(K, k, t, [[0, [0, .9, 2.2]], [2.95, [-.04, .86, 1.95]]]);
      else if (t < 6.45) h_cam(K, k, t, [[2.95, [0, 1.68, 1.3]], [6.45, [0, 1.73, .98]]]);
      else h_cam(K, k, t, [[6.45, [0, .85, 2.3]], [d, [0, 1.05, 2.0]]]);
      h_lab(K, k, t, 'RUNS OUT', [-.42, .35, .08], 2.2, 2.9, 330, -150);
      h_lab(K, k, t, 'GEARS', [.24, 1.84, .06], 4.7, 5.7, 170, 260);
      h_lab(K, k, t, 'DAYS', [-.42, 1.72, .08], 7.4, 8.6, 60, 330);
    } },
  // 9 minute hand, hour hand, dial
  { build(K, k) { return h_machine(K, k, 9); },
    draw(o, t, d, k, K) {
      const x = 10 + t + .2, th = h_th(x), m0 = 48 * h_PI / 180, min = m0 + th / 60 - 2 * h_PI * (1 - k.prog(t, 6.45, 7.6));
      const lift = (a, b, z) => [[a, [0, 0, 0]], [a + .2, [0, 0, z]], [b, [0, 0, z]], [b + .25, [0, 0, 0]]];
      const mh = t < 5.3 ? h_key(k, t, [[4.45, [.7, -.3, .5]], [4.8, [0, 0, .4]], [5.1, [0, 0, 0]]]) : t < 7 ? h_key(k, t, lift(5.4, 6.15, .5)) : h_key(k, t, lift(7.6, 8.2, .5));
      const mg = h_key(k, t, [[5.4, [1.3, 0, .24]], [5.85, [0, 0, .24]], [6.1, [0, 0, 0]]]), hl = h_key(k, t, lift(7.6, 8.15, .45));
      h_pose(o, k, { B: 1, th, phi: h_phi(x), L: h_SEC, lev: 1.58, min, off: { mh, mw: mg, hw: mg, bridge: h_key(k, t, [[5.3, [1.3, 0, .24]], [5.7, [0, 0, .24]], [5.9, [0, 0, 0]]]), hh: t < 7 ? mg : hl, hand: hl, dial: h_key(k, t, [[7.5, [-1.8, 0, .24]], [7.98, [0, 0, .24]], [8.2, [0, 0, 0]]]) },
        on: { mh: t > 4.45, mw: t > 5.4, hw: t > 5.4, hh: t > 5.4, bridge: t > 5.3, dial: t > 7.5 } });
      if (t < 2.15) h_cam(K, k, t, [[0, [0, 1.93, .82]], [2.15, [0, 1.92, .68]]]);
      else if (t < 5.3) h_cam(K, k, t, [[2.15, [.02, 1.86, .78]], [3.1, [.02, 1.73, .62]], [4.5, [.02, 1.74, .66]], [5.3, [.03, 1.77, .92]]], k.inOut);
      else h_cam(K, k, t, [[5.3, [.04, 1.72, .78]], [7.3, [.02, 1.7, 1.05]], [d, [0, 1.66, 1.4]]], k.inOut);
      h_lab(K, k, t, 'SECONDS', [.05, 1.85, .25], .8, 1.9, 250, 200);
      h_lab(K, k, t, 'CENTRE GEAR', [.08, 1.62, -.07], 2.7, 4.3, 190, 250);
      h_lab(K, k, t, 'MINUTES', [.16, 1.87, .29], 4.95, 5.4, 150, -260);
      h_lab(K, k, t, 'HOURS', [-.13, 1.81, .27], 7.2, 8.4, -130, 420);
    } },
  // 10 everything runs, the case closes, back to the opening view
  { build(K, k) { return h_machine(K, k, 10); },
    draw(o, t, d, k, K) {
      const x = 20.5 + (t - 11), sL = 1 - k.prog(t, 5.3, 6.3), sR = 1 - k.prog(t, 5.45, 6.5), sT = 1 - k.prog(t, 6.1, 6.95);
      h_pose(o, k, { B: 1, th: h_th(x), phi: h_phi(x), L: h_SEC, Lr: h_SEC + .19, lev: 1, off: { caseL: [-2.4 * sL, 0, 0], caseR: [2.6 * sR, 0, 0], caseT: [0, 1.9 * sT, 0] }, on: { caseL: t > 5.2, caseR: t > 5.2, caseT: t > 5.9 } });
      if (t < 5.15) h_cam(K, k, t, [[0, [0, .95, 2.35]], [1.2, [-.05, 1.05, 2.0]], [1.9, [-.2, 1.2, 1.15]], [2.7, [.06, 1.72, .85]], [3.4, [.08, 2.0, .62]], [4.4, [0, .98, 1.1]], [5.15, [0, .96, 1.0]]], k.inOut);
      else if (t < 8.5) h_cam(K, k, t, [[5.15, [0, 1.02, 3.0]], [8.5, [0, .98, 2.65]]]);
      else h_cam(K, k, t, [[8.5, [0, .88, 1.25]], [10.1, [.08, 2.0, .62]], [11.5, [.09, 2.02, .5]], [d, h_OPEN]], k.inOut);
      if (t > 1.4 && t < 2.5) K.arrow([-.42, .94, .1], [-.42, .6, .1], k.prog(t, 1.5, 2));
      h_lab(K, k, t, 'WEIGHT', [-.42, 1.18, .08], 1.55, 2.2, 330, -150);
      h_lab(K, k, t, 'CATCH', [.1, 2.19, .12], 3.15, 3.65, 200, -180);
      h_lab(K, k, t, 'PENDULUM', [.08, .9, -.26], 4.1, 4.95, 200, 230);
      h_lab(K, k, t, 'ONE METRE', [.02, 1.15, -.28], 6.6, 7.4, 330, -60);
      if (t > 7.4 && t < 8.45) K.arrow([-.42, .94, .1], [-.42, .28, .1], k.prog(t, 7.6, 8.3));
      h_lab(K, k, t, 'ONE TOOTH', [.12, 2.07, .12], 10.3, 11.4, 130, 330);
    } },
];

window.SFX = [[2, 0.8, 'tick'], [2, 5.4, 'pop'], [5, 3.2, 'tick'], [8, 5.65, 'tick'], [9, 5.1, 'tick'], [10, 6.95, 'ding']];
window.SCENES[0] = {
  // the narrow machine used by every scene: h_machine.v2(K, k, stage) returns the parts and o.pose(state)
  make: h_machine.v2 = (K, k, stage) => {
    const w = K.bench(), C = { ...h_COL, brass: '#D4A63A', cop: '#B86B3C', mid: '#A9713F' }, HP = h_PI / 2;
    const R = .11, PW = .0096, S = .0067, q0 = S / 2 / R, FR = PW / (R * h_STEP), f2 = 1 - Math.acos(q0 / h_A) / h_PI;
    const P = [0, 2.26], W = [0, 2.26 - R * Math.SQRT2], T = [.07, W[1] - Math.sqrt(.153 * .153 - .0049)], N = [0, T[1] - Math.sqrt(.144 * .144 - .0049)], D = [-.06, N[1] - Math.sqrt(.195 * .195 - .0036)], M = [.072, N[1]];
    const r = .085, TOP = 1.6, TOPB = 1.18, LOW = .14, TURN = (TOP - LOW) / r, HOOK = [.16, 2.335, 0];
    const o = { world: w, stage, p: {}, c: { P, W, T, N, D, M, r, R, TOP, LOW, TURN, SHORT: .36, LONG: 1.95, SEC: 1.44, OPEN: [.04, 1.72, 2.12, .22, .1, 0] } };
    // escape wheel angle after x swings; the drop lands just after the slope ends
    o.th = (x, soft = 1) => { if (x <= 0) return 0; const n = Math.floor(x), f = x - n; let g; if (!soft) g = k.clamp((f - .5) / .04); else { const c = h_A * Math.cos(h_PI * f); g = c > q0 ? 0 : c > -q0 ? (q0 - c) / (2 * q0) * FR : Math.min(1, FR + (f - f2) / .03 * (1 - FR)); } return (n + g) * h_STEP; };
    o.tip = th => [.088 * Math.sin(th + 2.6), W[1] + .088 * Math.cos(th + 2.6), .25];
    const part = (n, at, from, to, ...kids) => { const g = K.group(...kids); g.position.set(...at); w.put(g); o.p[n] = { g, at, from, to }; return g; };
    const cut = (a, b, x, y, z) => K.box(a, b, .008, 'matte', { color: K.CUT, at: [x, y, z], r: 0 }), face = (a, b, x, y, z) => K.box(a, b, .006, 'matte', { color: C.mid, at: [x, y, z], r: 0 });
    // oak frame, always the same height
    w.put(K.group(K.box(.66, .1, .5, 'wood', { color: C.oak, at: [0, .05, -.03], r: .012 }),
      ...[-.305, .305].flatMap(x => [K.box(.05, 2.28, .22, 'wood', { color: C.oak, at: [x, 1.24, -.13], r: .006 }), face(.046, 2.26, x, 1.24, -.018)]),
      K.box(.66, .08, .22, 'wood', { color: C.oak, at: [0, 2.4, -.13], r: .008 }), face(.65, .074, 0, 2.4, -.018),
      ...[-.305, .305].flatMap(x => [.16, 2.4].map(y => K.cyl(.01, .01, .01, 'metal', { color: C.brass, at: [x, y, -.012], rot: [HP, 0, 0] })))));
    o.pad = K.box(.5, .04, .2, 'cloth', { color: '#8f9bb0', at: [0, .12, 0], r: .012 });
    o.hook = K.group(K.box(.03, .012, .12, 'metal', { color: C.brass, at: [.16, 2.356, -.03], r: .003 }), K.ring(.013, .004, 'metal', { color: C.brass, at: HOOK }));
    o.str = K.cyl(.005, .005, 1, 'cloth', { color: C.cream, seg: 12 });
    o.weight = K.group(K.cyl(.058, .058, .29, 'metal', { color: '#4a515e', at: [0, .15, 0], mat: { rough: .42 } }), ...[.02, .28].map(y => K.cyl(.061, .061, .02, 'metal', { color: '#6a7382', at: [0, y, 0] })), K.cyl(.016, .025, .03, 'metal', { color: '#6a7382', at: [0, .305, 0] }), K.ring(.014, .0045, 'steel', { color: C.steel, at: [0, .334, 0] }));
    w.put(o.pad, o.hook, o.str, o.weight);
    // rails: each one comes only with the shaft it carries
    const rail = (c, ...more) => [K.box(.56, .03, .07, 'wood', { color: '#cf9f60', at: [0, 0, -.16], r: .006 }), K.cyl(.024, .024, .1, 'metal', { color: C.brass, at: [c[0], 0, -.16], rot: [HP, 0, 0] }), ...more];
    part('rP', [0, P[1], 0], 4, 99, ...rail(P)); part('rW', [0, W[1], 0], 2, 99, ...rail(W)); part('rT', [0, T[1], 0], 8, 99, ...rail(T)); part('rN', [0, N[1], 0], 8, 99, ...rail(N));
    part('rD', [0, D[1], 0], 8, 99, ...rail(D, ...[-.082, .076].flatMap(z => [K.box(.034, .15, .007, 'steel', { color: '#9aa2ad', at: [D[0], -.052, z], r: .002 }), K.cyl(.024, .024, .011, 'metal', { color: C.brass, at: [D[0], 0, z], rot: [HP, 0, 0] })]), K.box(.034, .012, .27, 'steel', { color: '#9aa2ad', at: [D[0], -.122, -.055], r: .003 }), K.box(.034, .12, .01, 'steel', { color: '#9aa2ad', at: [D[0], -.066, -.186], r: .002 })));
    // drum with its string
    const w1 = TURN + .6, w2 = (TOPB - LOW) / r + .6, helix = (wr, f) => { const m = K.tube(Array.from({ length: 181 }, (_, i) => { const a = f(i / 180 * wr); return [r * Math.cos(a), r * Math.sin(a), -.04 + .08 * i / 180]; }), .005, 'cloth', { color: C.cream, seg: 260 }); m.frustumCulled = false; return m; };
    o.h1 = helix(w1, u => w1 - u); o.h2 = helix(w2, u => h_PI - w2 + u);
    part('drum', [...W, 0], 2, 99, K.cyl(.08, .08, .1, 'wood', { color: C.drum, rot: [HP, 0, 0] }), ...[-.053, .053].map(z => K.cyl(.1, .1, .012, 'wood', { color: C.drum, at: [0, 0, z], rot: [HP, 0, 0] })), K.cyl(.022, .022, .122, 'metal', { color: C.brass, rot: [HP, 0, 0] }), K.many(5, K.cyl(.01, .01, .002, 'matte', { color: '#7a4a24' }), i => ({ at: [.062 * Math.cos(i * 1.2566), .062 * Math.sin(i * 1.2566), .06], rot: [HP, 0, 0] })), o.h1, o.h2);
    const wheel = (n, rr, z, h, col) => K.group(K.gear(n, rr, h, 'metal', { color: col, at: [0, 0, z] }), K.cyl(rr * .2, rr * .2, h + .012, 'metal', { color: '#f0c568', at: [0, 0, z], rot: [HP, 0, 0] }), K.many(5, K.cyl(rr * .17, rr * .17, .002, 'matte', { color: '#3d2a14', seg: 24 }), i => ({ at: [rr * .56 * Math.cos(i * 1.2566), rr * .56 * Math.sin(i * 1.2566), z + h / 2 + .0062], rot: [HP, 0, 0] })));
    const halo = (rr, z) => K.ring(rr, .0045, 'glow', { color: '#FFD21F', at: [0, 0, z], cast: false, mat: { power: 2 } });
    o.gl = [halo(.15, .117), halo(.107, -.068), halo(.112, .056), halo(.082, .118)];
    part('arbor', [...W, 0], 2, 99, h_rod(K, .0075, -.215, .252, C.steel), h_pinion(K, 8, .018, .04));
    part('hand', [...W, .243], 2, 99, h_hand(K, .088, .009, 0));
    // felt brake, sprung against the right post
    o.bm = K.group(K.box(.022, .07, .13, 'cloth', { color: C.red, at: [.1125, 0, 0], r: .005 }), K.box(.008, .08, .13, 'steel', { color: '#9aa2ad', at: [.1275, 0, 0], r: .002 }), K.cyl(.006, .006, .13, 'steel', { color: C.steel, at: [.195, 0, 0], rot: [0, 0, HP] }));
    o.bs = K.spring(.017, .102, 7, .003, 'steel', { rot: [0, 0, -HP] });
    part('brake', [...W, 0], 3, 4, o.bm, o.bs, K.box(.014, .07, .07, 'metal', { color: C.cast, at: [.24, 0, 0], r: .003 }), K.box(.085, .022, .04, 'metal', { color: C.cast, at: [.28, -.03, .004], r: .004 }));
    // pendulum, arbor and catch rock as one piece
    part('parb', [...P, 0], 4, 99, h_rod(K, .0085, -.39, .135, C.steel));
    o.pd = h_pendulum(K); o.pd.children[1].scale.setScalar(.55); o.pd.children[2].scale.setScalar(.55); part('pend', [...P, -.36], 4, 99, o.pd);
    o.pals = [1, -1].map(s => {
      const m = K.slab([[0, 0], [PW, 0], [.02, .026], [.02, .07], [0, .07]], .05, 'steel', { color: '#f6f9ff', bevel: 0, mat: { rough: .2, metal: .45 } }), L = Math.hypot(PW, S), gl = (a, b, x, y, z) => K.box(a, .0011, b, 'glow', { color: '#FFD21F', at: [x, y, z], r: 0, cast: false, mat: { power: 1.6 } });
      const e = [gl(L, .0011, PW / 2, 0, .0257), gl(.0011, .05, 0, 0, 0), gl(.0011, .05, PW, 0, 0)], g = K.group(m, ...e); g.position.set(-s * R * Math.SQRT1_2, -R * Math.SQRT1_2, 0); g.rotation.z = s * h_PI / 4;
      m.userData.base = Float32Array.from(m.geometry.attributes.position.array); m.userData.m = 0; g.m = m; g.e = e; return g;
    });
    part('catch', [...P, .1], 5, 99, K.slab([[-.137, -.036], [-.108, .004], [-.042, .03], [.042, .03], [.108, .004], [.137, -.036], [.104, -.045], [.078, -.022], [.028, -.016], [-.028, -.016], [-.078, -.022], [-.104, -.045]], .03, 'metal', { color: C.blue, bevel: .003 }), K.cyl(.018, .018, .05, 'metal', { color: C.brass, rot: [HP, 0, 0] }), ...o.pals);
    const ew = h_escwheel(K); ew.scale.set(R / .17, R / .17, 1); part('esc', [...W, .1], 5, 99, ew);
    o.gl[3].position.z = .013; o.p.esc.g.add(o.gl[3]);
    // gear train, zigzag, brass and copper in turn
    part('third', [...T, 0], 8, 99, wheel(60, .135, .04, .014, C.cop), h_pinion(K, 8, .016, -.085), h_rod(K, .0072, -.215, .062, C.steel), o.gl[2]);
    part('centre', [...N, 0], 8, 99, wheel(64, .128, -.085, .013, C.brass), h_pinion(K, 8, .015, .1), h_rod(K, .0072, -.215, .29, C.steel), o.gl[1]);
    part('dw', [...D, 0], 8, 99, wheel(96, .18, .1, .015, C.cop), h_rod(K, .009, -.215, .122, C.steel), o.gl[0]);
    // twelve-to-one gears and hands
    part('bridge', [0, N[1], 0], 9, 99, K.box(.22, .02, .01, 'steel', { color: '#9aa2ad', at: [.177, 0, .137], r: .003 }), h_rod(K, .009, -.03, .137, C.steel, .278, 0), h_rod(K, .005, .13, .204, C.steel, M[0], 0));
    part('mw', [...M, 0], 9, 99, wheel(36, .054, .165, .01, C.brass), h_pinion(K, 10, .0144, .19, .012));
    part('hw', [...N, 0], 9, 99, wheel(40, .0576, .19, .01, C.cop), K.cyl(.0135, .0135, .08, 'metal', { color: C.brass, at: [0, 0, .225], rot: [HP, 0, 0] }));
    part('hh', [...N, .262], 9, 99, h_hand(K, .2, .017, 0));
    part('mh', [...N, 0], 9, 99, h_pinion(K, 12, .018, .165, .01), h_rod(K, .0098, .155, .288, '#c4cad3'), h_hand(K, .3, .013, .282));
    // dial: a fixed part, and an upper right part that can fade
    if (stage >= 9) {
      const arc = (rr, a, b, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const u = (a + (b - a) * i / n) * h_PI / 180; return [rr * Math.cos(u), rr * Math.sin(u)]; });
      const main = [...arc(.39, 95, 365, 60), ...arc(.3, 365, 285), ...arc(.04, 285, 450, 8), ...arc(.3, 90, 95, 2)], win = [...arc(.3, -75, 90, 33), ...arc(.04, 90, -75, 6)];
      const trim = win.map((a, i) => { const b = win[(i + 1) % win.length], m = K.box(Math.hypot(b[0] - a[0], b[1] - a[1]) + .003, .006, .015, 'matte', { color: K.CUT, at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0], rot: [0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])], r: 0 }); m.userData.f = i >= 16 && i < 33; return m; });
      const tick = (n, i0) => K.many(n, K.box(.011, .034, .004, 'paint', { color: C.black, r: 0 }), j => { const i = i0 + j, a = i * h_PI / 6; return { at: [.363 * Math.sin(a), .363 * Math.cos(a), .008], rot: [0, 0, -a], s: i % 3 ? 1 : [1.7, 1.05, 1] }; }), sy = W[1] - N[1];
      const F = K.group(K.slab([...arc(.39, 5, 95), ...arc(.3, 95, 5)], .01, 'paint', { color: C.cream, bevel: .001 }), tick(3, 0), ...trim.filter(m => m.userData.f),
        K.slab(h_circ(.088, 48), .005, 'paint', { color: '#fff7e2', at: [0, sy, .006], bevel: .001, holes: [h_circ(.055, 40)] }), K.many(12, K.box(.004, .016, .003, 'paint', { color: C.black, r: 0 }), i => ({ at: [.074 * Math.sin(i * h_PI / 6), sy + .074 * Math.cos(i * h_PI / 6), .0105], rot: [0, 0, -i * h_PI / 6] })));
      o.F = []; F.traverse(m => { if (m.material) { m.material = m.material.clone(); m.material.transparent = true; m.castShadow = false; o.F.push(m.material); } });
      part('dial', [...N, .222], 9, 99, K.slab(main, .01, 'paint', { color: C.cream, bevel: .001 }), K.ring(.388, .009, 'metal', { color: C.brass }), tick(9, 3), ...trim.filter(m => !m.userData.f), F, ...[[-.305, -.18], [-.305, .18], [.305, -.18], [.305, 0]].map(q => h_rod(K, .009, -.242, -.006, C.steel, q[0], q[1])));
    }
    if (stage === 10) {
      const lt = '#9a6442', wal = (a, b, c, x, y, z, col) => K.box(a, b, c, 'wood', { color: col || C.walnut, at: [x, y, z], r: .006 });
      // wide hood, narrow trunk, wide plinth
      part('caseL', [0, 0, 0], 10, 99, wal(.022, 1.12, .7, -.469, 1.93, -.09), wal(.022, .86, .68, -.349, .93, -.1), wal(.022, .48, .72, -.449, .25, -.08),
        wal(.15, .05, .74, -.415, 1.36, -.08, lt), wal(.98, .05, .04, 0, 1.36, .3, lt), wal(.14, .05, .74, -.4, .5, -.08, lt), wal(.94, .05, .04, 0, .5, .3, lt),
        wal(.045, .82, .03, -.338, .93, .27), wal(.66, .45, .024, -.13, .25, .3), wal(.48, .3, .014, -.13, .27, .315, lt), wal(.7, .06, .04, -.12, .03, .31, lt), K.box(.006, .45, .026, 'matte', { color: K.CUT, at: [.203, .25, .3], r: 0 }),
        K.cyl(.02, .02, 1.02, 'wood', { color: lt, at: [-.452, 1.93, .27] }), ...[1.42, 2.44].map(y => K.cyl(.027, .027, .035, 'metal', { color: C.brass, at: [-.452, y, .27] })));
      part('caseR', [0, 0, 0], 10, 99, wal(.94, 1.12, .02, 0, 1.93, -.45, '#6e462e'), wal(.7, .86, .02, 0, .93, -.45, '#6e462e'), wal(.9, .48, .02, 0, .25, -.45, '#6e462e'),
        wal(.022, 1.12, .28, .469, 1.93, -.3), wal(.022, .86, .28, .349, .93, -.3), wal(.022, .48, .28, .449, .25, -.3), wal(.15, .05, .28, .415, 1.36, -.3, lt), wal(.14, .05, .28, .4, .5, -.3, lt),
        cut(.022, 1.1, .469, 1.93, -.157), cut(.022, .84, .349, .93, -.157), cut(.022, .46, .449, .25, -.157), cut(.15, .05, .415, 1.36, -.157), cut(.14, .05, .4, .5, -.157));
      const h = [[.46, 0], [.46, .05], [.36, .09], [.25, .2], [.13, .28], [.075, .25], [.07, .16]];
      part('caseT', [0, 0, 0], 10, 99, wal(.96, .03, .74, 0, 2.485, -.08), wal(1, .045, .78, 0, 2.522, -.08, lt), K.slab([...h, ...h.map(q => [-q[0], q[1]]).reverse()], .05, 'wood', { color: C.walnut, at: [0, 2.546, .24], bevel: .006 }),
        K.cyl(.02, .034, .06, 'metal', { color: C.brass, at: [0, 2.735, .24] }), K.ball(.045, 'metal', { color: C.brass, at: [0, 2.8, .24] }), K.cone(.018, .17, 'metal', { color: C.brass, at: [0, 2.915, .24] }));
      w.put(K.lamp('#ffb066', 1.7, [.75, 1.15, .4], 3));
    }
    o.flash = K.ball(.007, 'glow', { color: '#ffffff', at: [R * Math.SQRT1_2, W[1] + R * Math.SQRT1_2, .13], cast: false, mat: { power: 6 } }); w.put(o.flash);

    // ---------- places every moving part ----------
    o.pose = s => {
      const p = o.p, on = s.on || {}, off = s.off || {}, th = s.th || 0, phi = s.phi || 0, B = !!s.B, conn = s.conn ?? 1, side = s.side ?? (B ? -1 : 1), top = B ? TOPB : TOP, wr = B ? w2 : w1;
      for (const n in p) { const q = p[n], d = off[n] || [0, 0, 0]; q.g.visible = on[n] !== undefined ? !!on[n] : stage >= q.from && stage <= q.to; q.g.position.set(q.at[0] + d[0], q.at[1] + d[1], q.at[2] + d[2]); }
      const lev = s.lev !== undefined ? s.lev : k.clamp(top - r * th, LOW, top), del = (top - lev) / r, dd = off.drum || [0, 0, 0], dc = (s.dc || [...(B ? D : W), 0]).map((v, i) => v + dd[i]);
      p.drum.g.position.set(...dc); p.drum.g.rotation.z = B ? del : -del;
      const f = k.clamp((wr - del) / wr), rng = Math.max(1, Math.floor(f * 260)) * 72;
      o.h1.visible = !B && conn > .3; o.h2.visible = B && conn > .3; o.h1.geometry.setDrawRange(0, rng); o.h2.geometry.setDrawRange(0, rng);
      const c = [dc[0] + side * r, dc[1] - Math.sqrt(Math.max(0, 1 - side * side)) * r, dc[2] - .04 + .08 * f], e = c.map((v, i) => k.lerp(HOOK[i], v, conn)), wz = k.clamp(e[2], -.05, .05);
      o.weight.position.set(e[0], lev, wz); h_seg(o.str, e, [e[0], lev + .345, wz]); o.hook.visible = s.hook ?? stage === 2;
      const sq = s.pad ?? 1; o.pad.scale.y = sq; o.pad.position.y = .1 + .02 * sq;
      p.arbor.g.rotation.z = p.esc.g.rotation.z = -th; p.hand.g.rotation.z = -th - 2.6; p.catch.g.rotation.z = p.parb.g.rotation.z = phi;
      const L = s.L ?? .36; o.pd.pose(phi, L, s.Lr ?? L + .02, s.bx || 0, s.b2 ?? 9);
      const m = s.m ?? (stage > 6 ? 1 : 0);
      o.pals.forEach(g => {
        const q = g.m; g.e.forEach(x => { x.visible = !!s.edge; }); g.e[0].rotation.z = -Math.atan2(S * m, PW); g.e[0].scale.x = Math.hypot(PW, S * m) / Math.hypot(PW, S); g.e[1].position.y = S / 2 * m; g.e[2].position.y = -S / 2 * m;
        if (q.userData.m === m) return; const a = q.geometry.attributes.position, b = q.userData.base; for (let i = 0; i < a.count; i++) { const v = b[i * 3 + 1]; a.setY(i, v < 1e-4 ? v + m * (S / 2 - S * b[i * 3] / PW) : v); } a.needsUpdate = true; q.geometry.computeVertexNormals(); q.userData.m = m;
      });
      const br = s.brk || 0; o.bm.position.x = br; o.bs.position.x = .1315 + br; o.bs.scale.y = (.102 - br) / .102;
      const r3 = h_mesh(-th, 8, 60, h_ang(W, T)), rc = h_mesh(r3, 8, 64, h_ang(T, N)); p.third.g.rotation.z = r3; p.centre.g.rotation.z = rc; p.dw.g.rotation.z = h_mesh(rc, 8, 96, h_ang(N, D));
      const m0 = 48 * h_PI / 180, mn = s.min !== undefined ? s.min : m0 + th / 60, rm = h_mesh(-mn, 12, 36, 0);
      p.mh.g.rotation.z = -mn; p.mw.g.rotation.z = rm; p.hw.g.rotation.z = h_mesh(rm, 10, 40, h_PI); p.hh.g.rotation.z = -(304 * h_PI / 180 + (mn - m0) / 12);
      const run = s.run ?? -1; o.gl.forEach((g, i) => { g.visible = run > i * .2 && run < i * .2 + .4; });
      if (o.F) o.F.forEach(x => { x.opacity = s.fade ?? 1; x.depthWrite = (s.fade ?? 1) > .9; });
      const fl = s.flash || 0; o.flash.visible = fl > .01; o.flash.scale.setScalar(Math.max(.01, fl));
    };
    // yellow line with a head at both ends
    o.dim = (a, b, p, lw = 9) => { if (p <= .01) return; const m = a.map((v, i) => (v + b[i]) / 2), e = u => m.map((v, i) => k.lerp(v, u[i], .94)); K.arrow(m, e(a), p, '#FFD21F', lw); K.arrow(m, e(b), p, '#FFD21F', lw); };
    return o;
  },
  build(K, k) {
    const o = h_machine.v2(K, k, 10);
    o.caps = K.group(...[.006, 2.995].map(y => K.box(.13, .012, .012, 'glow', { color: '#FFD21F', at: [.62, y, .2], r: 0, cast: false, mat: { power: 1 } }))); o.world.put(o.caps); return o;
  },
  draw(o, t, d, k, K) {
    const x = 22.45 + t, c = o.c, out = (a, b, dx, dy, z = .9) => { const p = k.clamp((t - a) / (b - a)), q1 = k.inOut(k.clamp(p * 2.2)), q2 = k.in(k.clamp((p - .25) / .75)); return [dx * q2, dy * q2, z * q1]; };
    const T = { caseT: [8.45, 9.25, 0, 2.4, 0], caseL: [8.5, 9.35, -2.4, 0, 0], caseR: [8.55, 9.45, 2.4, 0, 0], mh: [8.7, 9.45, -1.6, 1.8, 1.3], hh: [8.75, 9.5, 1.6, 1.8, 1.15], hand: [8.75, 9.55, 0, 2.2, 1.1], dial: [8.85, 9.65, -2.4, .3, .9], hw: [9, 9.75, 2.2, .3, .8], mw: [9, 9.75, 2.3, -.2, .8], bridge: [9.05, 9.8, 2.3, 0, .7], esc: [9.1, 9.9, 2.2, .8, .8], arbor: [9.1, 9.9, 2.2, .8, .8], dw: [9.15, 9.95, -2.3, -.2, .7], catch: [9.2, 10, 0, 2, .7], third: [9.3, 10.1, 2.3, 0, .6], centre: [9.4, 10.2, 2.3, -.2, .6], drum: [9.5, 10.3, -2.3, .2, .6], pend: [9.35, 10.25, 2.4, 0, -.3], parb: [9.35, 10.25, 0, 2, .6],
      rD: [9.6, 10.4, -2.3, 0, -.45], rN: [9.7, 10.5, 2.3, 0, -.45], rT: [9.8, 10.6, -2.3, 0, -.45], rW: [9.9, 10.7, 2.3, 0, -.45], rP: [10, 10.8, -2.3, 0, -.45] };
    const off = {}, on = {}; for (const n in T) { off[n] = out(...T[n]); on[n] = t < T[n][1]; }
    const lev = k.lerp(1, c.LOW, k.in(k.clamp((t - 9.7) / 1.1)));
    o.pose({ B: 1, th: o.th(x), phi: h_phi(x), L: c.SEC, Lr: c.SEC + .11, lev, conn: 1 - k.prog(t, 9.1, 9.55), off, on, hook: t > 9 });
    if (t < 8.4) h_cam(K, k, t, [[0, c.OPEN], [1.2, [.04, 1.71, 2.06]], [2, [0, 1.88, 1.06]], [3.1, [0, 1.86, 1]], [4.6, [0, 1.5, 1.02]], [6.6, [-.02, 1.02, .95]], [8.4, [.02, .84, .82]]], k.inOut);
    else h_cam(K, k, t, [[8.4, [0, 1.3, 2.15, .22]], [d, [0, 1.24, 1.6, -.28]]], k.inOut);
    o.caps.visible = t < 1.9; o.caps.children[1].visible = t > 1.05;
    if (t < 1.9) K.arrow([.62, .02, .2], [.62, 2.93, .2], k.lerp(.12, 1, k.prog(t, 0, 1.2)), '#FFD21F', 12);
    h_lab(K, k, t, 'WEIGHT', [-.1, 1.2, .06], 5.7, 7.1, 300, -190);
    if (t > 5.3 && t < 7.3) K.arrow([-.145, .95, .06], [-.145, .4, .06], k.prog(t, 5.4, 6.3), '#FFD21F');
    h_lab(K, k, t, 'ONE SECOND', [.02, .76, -.34], 7.3, 8.15, -180, 190);
  } };

window.SCENES[1] = {
  build(K, k) { const o = h_machine.v2(K, k, 2); o.puff = K.puff({ n: 9, from: [.085, .16, .08], size: .13, life: .7, rise: .1, color: '#e3d3ba', opacity: .5 }); o.world.put(o.puff); return o; },
  draw(o, t, d, k, K) {
    const c = o.c, th = t < 3.5 ? c.TURN * (1 - k.prog(t, 1.15, 2.5)) : c.TURN * Math.pow(k.clamp((t - 3.5) / 1.9), 2), z = h_key(k, t, [[0, [-.1, 0, .7]], [.4, [0, 0, .45]], [.8, [0, 0, 0]]]);
    const hit = t > 5.4 ? Math.exp(-(t - 5.4) * 6) : 0, sh = hit * .012 * Math.sin((t - 5.4) * 60);
    o.pose({ th, conn: k.prog(t, .75, 1.12), off: { drum: z, arbor: z, rW: h_key(k, t, [[0, [0, 0, -.5]], [.4, [0, 0, 0]]]), hand: h_key(k, t, [[2.45, [.4, 0, .6]], [2.8, [0, 0, .3]], [3.1, [0, 0, 0]]]) }, on: { hand: t > 2.4 }, pad: 1 - .2 * hit });
    o.puff.tick(t - 5.4, .7);
    if (t < 2.45) h_cam(K, k, t, [[0, [0, 1.24, 1.6, -.28]], [2.45, [.02, 1.42, 1.3, -.3]]]);
    else if (t < 3.85) h_cam(K, k, t, [[2.45, [.04, 1.95, .82, -.3]], [3.85, [.04, 1.96, .7, -.33]]]);
    else h_cam(K, k, t, [[3.85, [.02, 1.26 + sh, 1.55, -.3]], [d, [.03, 1.1 + sh, 1.35, -.3]]]);
    h_lab(K, k, t, 'DRUM', [.08, c.W[1] + .03, .06], 1.75, 2.3, 230, -170);
    h_lab(K, k, t, 'HAND', [.045, c.W[1] - .075, .25], 2.85, 3.5, 190, 170);
  } };

window.SCENES[2] = {
  build(K, k) { return h_machine.v2(K, k, 3); },
  draw(o, t, d, k, K) {
    const y = o.c.W[1], th = h_key(k, t, [[0, 0], [.65, 1.1], [1.25, 1.5], [1.95, 2.2], [2.65, 2.95], [3.35, 3.2], [3.7, 5], [4.3, 5.2], [4.75, 5.35], [5, 6.9], [5.6, 7.05], [5.9, 8.6], [6.7, 8.8]]);
    const slip = (t > 3.35 && t < 3.7) || (t > 4.75 && t < 5) || (t > 5.6 && t < 5.9) ? .003 * Math.abs(Math.sin(t * 70)) : 0;
    o.pose({ th, brk: .045 * (1 - k.prog(t, .38, .65)) + slip, off: { brake: h_key(k, t, [[0, [.04, 0, .35]], [.4, [0, 0, 0]]]) } });
    if (t < 1.6) h_cam(K, k, t, [[0, [.08, 2.02, .74, -.28]], [1.6, [.07, 2.04, .6, -.3]]]);
    else if (t < 4.6) h_cam(K, k, t, [[1.6, [0, 1.26, 1.55, -.3]], [4.6, [.03, 1.42, 1.25, -.32]]]);
    else h_cam(K, k, t, [[4.6, [.05, 1.58, 1.0, -.42]], [d, [.05, 1.56, .93, -.46]]]);
    h_lab(K, k, t, 'BRAKE', [.115, y + .035, .06], .35, 1.45, 170, -260);
    h_lab(K, k, t, 'SLIPS', [.1, y, .06], 3.4, 4.1, 230, 150);
  } };

window.SCENES[3] = {
  build(K, k) {
    const o = h_machine.v2(K, k, 4), c = h_COL, y = 1.42, L = o.c.SHORT;
    o.stand = K.group(K.box(.86, .07, .07, 'wood', { color: c.oak, at: [1, y, -.23], r: .01 }), ...[.61, 1.39].flatMap(x => [K.box(.055, y, .06, 'wood', { color: c.oak, at: [x, y / 2, -.23], r: .008 }), K.box(.09, .05, .44, 'wood', { color: c.oak, at: [x, .025, -.23], r: .01 })]), K.box(.76, .04, .04, 'wood', { color: '#cf9f60', at: [1, .3, -.23], r: .008 }), ...[.8, 1.2].flatMap(x => [h_rod(K, .0085, -.39, -.17, c.steel, x, y), K.cyl(.017, .017, .012, 'metal', { color: c.brass, at: [x, y, -.19], rot: [h_PI / 2, 0, 0] })]));
    o.other = h_pendulum(K); o.other.children[1].scale.setScalar(.55); o.other.children[2].scale.setScalar(.55); o.other.position.set(1.2, y, -.36); o.stand.add(o.other);
    // solid trails under the bobs and dashed centre lines
    const tr = (x, a, col) => K.ring(L + .11, .0038, 'glow', { color: col, arc: 2 * a, at: [x, y, -.36], rot: [0, 0, -h_PI / 2 - a], cast: false, mat: { power: 1 } });
    o.trs = [[.8, .1745, '#FFD21F'], [1.2, .0873, '#35e0ff']].map(([x, a, col]) => K.group(tr(x, a, col), ...[-1, 1].map(s => K.box(.0076, .035, .0076, 'glow', { color: col, r: 0, cast: false, at: [x + s * (L + .11) * Math.sin(a), y - (L + .11) * Math.cos(a), -.36], rot: [0, 0, s * a], mat: { power: 1 } }))));
    o.dash = K.many(26, K.box(.005, .022, .004, 'matte', { color: '#f4f6fb', r: 0, cast: false }), i => ({ at: [i < 13 ? .8 : 1.2, y - .06 - (i % 13) * .04, -.395] }));
    o.stand.add(...o.trs, o.dash); o.world.put(o.stand); return o;
  },
  draw(o, t, d, k, K) {
    const cc = o.c, up = k.prog(t, 2.1, 3), c = t < 3.2 ? up : Math.cos(h_PI * (t - 3.2) / .5), sway = t < 2.1 ? .02 * Math.sin(t * 6.283) * (1 - k.prog(t, 1.4, 2.1)) : 0, amp = k.lerp(.1745, h_A, k.prog(t, 6.2, 7.9)), dy = 1.42 - cc.P[1];
    const th = .15 * k.clamp(t / 7.9) + 12.9 * Math.pow(k.clamp((t - 7.95) / 2.75), 2), phi = amp * c + sway;
    o.pose({ th, phi, brk: .045 * k.prog(t, 7.75, 8), off: { pend: h_key(k, t, [[6.7, [.8, dy, 0]], [6.95, [.8, dy, -.16]], [7.65, [0, 0, -.16]], [7.95, [0, 0, 0]]]) } });
    o.p.parb.g.rotation.z = t > 7.95 ? phi : 0;
    o.other.pose(.0873 * c + sway, cc.SHORT, cc.SHORT + .02);
    const show = t > 3.3 && t < 6.7; o.trs.forEach(q => { q.visible = show; }); o.dash.visible = t > 1.6 && t < 6.7;
    o.stand.position.x = 2.4 * k.prog(t, 7.2, 8.4); o.stand.visible = t < 8.4;
    if (t < 6.5) h_cam(K, k, t, [[0, [.6, 1.25, 1.75, .05]], [1.7, [1, 1.14, 1.08, .08]], [6.5, [1, 1.16, .94, .14]]], k.inOut);
    else if (t < 8.75) h_cam(K, k, t, [[6.5, [.4, 1.45, 1.75, -.1]], [8.75, [0, 1.62, 1.2, -.36]]]);
    else h_cam(K, k, t, [[8.75, [0, 2.03, .74, -.45, .1, -.12]], [d, [0, 2.03, .6, -.64, .1, -.12]]]);
    h_lab(K, k, t, 'EQUAL RODS', [1, 1.42, -.19], 2.3, 3.4, 0, -190);
    h_lab(K, k, t, 'SAME TIME', [1, 1.42, -.19], 4.7, 6.2, 0, -190);
    const a = [0, cc.W[1], .07], g = cc.P[1] - cc.W[1], b = [g * Math.tan(phi), cc.W[1], -.36];
    if (t > 9.25) o.dim(a, b, k.prog(t, 9.3, 9.8), 9);
    h_lab(K, k, t, 'NO LINK', [b[0] / 2, cc.W[1], -.145], 9.6, 10.75, -60, -330);
  } };

window.SCENES[4] = {
  build(K, k) { return h_machine.v2(K, k, 5); },
  draw(o, t, d, k, K) {
    const y = o.c.W[1], x = h_key(k, t, [[0, -6], [3, 0], [5.1, .5], [6.1, 1], [7.2, 1.5], [8.6, 2.5], [8.9, 3], [d, 3 + (d - 8.9) * 2]], k.linear), th = t < 2.65 ? 10 * (1 - k.prog(t, .3, 2.5)) : o.th(x, 0);
    o.pose({ th, phi: h_phi(x), m: 0, brk: .045 * k.prog(t, 0, .25), off: {
      brake: h_key(k, t, [[.22, [0, 0, 0]], [.5, [0, 0, .5]], [.95, [1.2, 0, .7]]]),
      hand: h_key(k, t, [[.6, [0, 0, 0]], [.85, [0, 0, .25]], [1.1, [-.26, .08, .45]], [1.75, [-.26, .08, .45]], [2, [0, 0, .25]], [2.2, [0, 0, 0]]]),
      esc: h_key(k, t, [[.95, [1, 0, .5]], [1.4, [0, 0, .4]], [1.75, [0, 0, 0]]]),
      catch: h_key(k, t, [[2.15, [0, .9, .4]], [2.8, [0, 0, .35]], [3.2, [0, 0, 0]]]) },
      on: { brake: t < .95, esc: t > .95, catch: t > 2.15 } });
    if (t < 4.1) h_cam(K, k, t, [[0, [.02, 1.5, 1.3, -.3]], [1.1, [.02, 2.0, .8, -.28]], [4.1, [.01, 2.12, .56, -.24]]], k.inOut);
    else if (t < 9.05) h_cam(K, k, t, [[4.1, [0, 2.15, .38, -.14, .06, .1]], [9.05, [0, 2.155, .32, -.18, .06, .1]]]);
    else h_cam(K, k, t, [[9.05, [0, 1.75, 1.0, -.3]], [d, [0, 1.27, 1.52, -.3]]], k.inOut);
    h_lab(K, k, t, 'TOOTHED WHEEL', [.09, y - .05, .11], 1.45, 2.4, 40, 330);
    h_lab(K, k, t, 'CATCH', [.06, 2.285, .115], 3.15, 4.0, 150, -210);
    h_lab(K, k, t, 'CAUGHT', [.08, y + .078, .125], 6.2, 7.0, 40, 310);
  } };

window.SCENES[5] = {
  build(K, k) { const o = h_machine.v2(K, k, 6); o.pulse = K.ball(.011, 'glow', { color: '#ffe27a', cast: false, mat: { power: 4 } }); o.halo = K.ring(.089, .005, 'glow', { color: '#ffe27a', cast: false, mat: { power: 3 } }); o.world.put(o.pulse, o.halo); return o; },
  draw(o, t, d, k, K) {
    const P = o.c.P, L = o.c.SHORT, y = o.c.W[1] + .078, die = u => .04 * k.prog(u, .3, 1.8) + h_A * Math.pow(k.clamp(1 - u / 3.6), 1.1) * Math.cos(2 * h_PI * u);
    const x = h_key(k, t, [[6.2, 0], [6.9, .38], [8.5, .62], [9, 1], [9.4, 1.5], [10, 2.5], [d, 2.5 + (d - 10) * 2]], k.linear);
    const phi = t < 5.85 ? die(t) : t < 6.2 ? k.lerp(die(5.85), h_A, k.prog(t, 5.85, 6.2)) : h_phi(x), th = h_free(Math.min(t, 4.5), die) + (t > 6.2 ? o.th(x) : 0);
    o.pose({ th, phi, m: k.prog(t, 5, 5.8), edge: t > 5.05 && t < 6.6 });
    // the push travels: tip, catch, arbor, rod, bob
    const at = (r, z) => [r * Math.sin(phi), P[1] - r * Math.cos(phi), z], p = k.clamp((t - 7.2) / 1.4); o.pulse.visible = p > 0 && p < 1;
    if (p < .35) { const q = p / .35, cs = Math.cos(phi), sn = Math.sin(phi), lx = -.095 * (1 - q), ly = q < .5 ? k.lerp(-.06, .008, q * 2) : k.lerp(.008, 0, q * 2 - 1); o.pulse.position.set(lx * cs - ly * sn, P[1] + lx * sn + ly * cs, .135); }
    else if (p < .5) o.pulse.position.set(0, P[1], k.lerp(.135, -.335, (p - .35) / .15));
    else o.pulse.position.set(...at(L * (p - .5) / .5, -.335));
    const g = k.clamp(Math.min((t - 8.45) / .15, (9.6 - t) / .5)); o.halo.visible = g > .01; o.halo.position.set(...at(L, -.335)); o.halo.scale.setScalar(.96 + .06 * g);
    if (t < 4.4) h_cam(K, k, t, [[0, [0, 2.03, .8, -.3]], [2.4, [0, 2.08, .6, -.26]], [4.4, [-.02, 2.13, .42, -.2]]]);
    else if (t < 9) h_cam(K, k, t, [[4.4, [-.07, y + .008, .125, -.1, .04, .12]], [6.1, [-.072, y + .006, .1, -.12, .04, .12]], [6.9, [-.066, y + .004, .14, -.14, .05, .12]], [7.7, [-.05, 2.16, .26, -.18, .06, .1]], [8.3, [-.02, 2.1, .5, -.28, .08, 0]], [9, [0, 2.04, .62, -.32, .1, 0]]], k.inOut);
    else h_cam(K, k, t, [[9, [0, 1.6, 1.15, -.3]], [d, [0, 1.27, 1.52, -.3]]]);
    h_lab(K, k, t, 'STUCK', [-.078, y, .125], 3.4, 4.3, -120, 300);
    h_lab(K, k, t, 'SLOPED TIPS', [-.074, y, .126], 5.15, 6.1, -215, 300);
    h_lab(K, k, t, 'PUSH', [-.078, y, .126], 7.1, 8.1, -130, 290);
  } };

window.SCENES[6] = {
  build(K, k) {
    const o = h_machine.v2(K, k, 7), c = o.c;
    o.len = t => h_key(k, t, [[6.5, c.SHORT], [7.7, c.LONG], [9.1, c.LONG], [10.1, c.SEC]]);
    o.sw = t => { let x = 0; const n = Math.floor(t / .01); for (let i = 0; i < n; i++) x += .01 / Math.sqrt(o.len(i * .01 + .005) / c.SEC); return x + (t - n * .01) / Math.sqrt(o.len(t) / c.SEC); };
    o.x1 = o.sw(11.1);
    o.caps = K.group(...[c.P[1], c.P[1] - c.SEC].map(y => K.box(.2, .006, .006, 'glow', { color: '#FFD21F', at: [-.12, y, -.33], r: 0, cast: false, mat: { power: 1 } }))); o.world.put(o.caps); return o;
  },
  draw(o, t, d, k, K) {
    const c = o.c, x = o.sw(t) - o.x1 + 20.5, L = o.len(t), Lr = t < 9 ? L + .02 : k.lerp(c.LONG + .02, c.SEC + .02, k.prog(t, 10.15, 10.75));
    o.pose({ th: o.th(x), phi: h_phi(x), L, Lr, bx: -1.5 * k.prog(t, 3.75, 4.35), b2: t < 4.05 ? 9 : 1.39 * (1 - k.prog(t, 4.05, 4.75)) });
    if (t < 3.5) h_cam(K, k, t, [[0, [0, 1.27, 1.53, -.3]], [3.5, [0, 1.6, 1.08, -.32]]]);
    else if (t < 6.2) h_cam(K, k, t, [[3.5, [-.03, 1.98, .76, -.34]], [6.2, [-.03, 1.99, .6, -.38]]]);
    else h_cam(K, k, t, [[6.2, [0, 1.27, 1.53, -.3]], [9, [0, 1.26, 1.48, -.3]], [d, [-.02, 1.45, 1.32, -.3]]], k.inOut);
    h_lab(K, k, t, 'HEAVIER', [0, c.P[1] - c.SHORT - .04, -.33], 4.75, 5.95, -40, 250);
    h_lab(K, k, t, 'TOO LONG', [.02, c.P[1] - L + .06, -.34], 7.75, 8.9, 250, -400);
    const p = k.prog(t, 10.15, 10.7); o.caps.visible = p > .5;
    if (p > 0) o.dim([-.19, c.P[1], -.33], [-.19, c.P[1] - c.SEC, -.33], p, 9);
    h_lab(K, k, t, '0.99 m', [-.19, c.P[1] - c.SEC / 2, -.33], 10.4, 12.8, -130, 0);
  } };

window.SCENES[7] = {
  build(K, k) { return h_machine.v2(K, k, 8); },
  draw(o, t, d, k, K) {
    const c = o.c, D = c.D, x = t < 2.9 ? h_key(k, t, [[0, 0], [.5, .5], [2.9, 48]], k.linear) : 48 + (t - 2.9);
    const th = 116 * h_STEP + (t < 2.9 ? o.th(x) : 48 * h_STEP + (t > 6.9 ? o.th(x - 52) : 0)), B = t > 3.45;
    // the wheel slides straight out along its own axis, lets the drum go, and slides home
    const z = h_key(k, t, [[2.95, [0, 0, 0]], [3.17, [0, 0, .42]], [3.5, [0, 0, .42]], [3.8, [0, 0, 0]]]);
    const dc = h_key(k, t, [[3.17, [...c.W, 0]], [3.72, [D[0], 1.2, 0]], [5.2, [D[0], 1.2, 0]], [5.6, [...D, 0]]]);
    const rise = (a, b) => h_key(k, t, [[a, [.5, -.46, .5]], [a + .3, [0, -.42, .35]], [a + .42, [0, -.42, 0]], [b, [0, 0, 0]]]), t3 = rise(4.02, 4.75), tn = rise(4.62, 5.25);
    const cr = h_key(k, t, [[3.2, [1, dc[1] - D[1], .45]], [3.6, [0, dc[1] - D[1], .3]], [3.85, [0, dc[1] - D[1], 0]]]);
    o.pose({ B, side: t < 3.17 ? 1 : k.lerp(1, -1, k.prog(t, 3.17, 3.72, k.linear)), th, phi: h_phi(x), L: c.SEC, dc, lev: t < 2.9 ? undefined : k.lerp(c.LOW, 1.18, k.prog(t, 5.8, 6.75)),
      off: { arbor: z, esc: z, hand: z, third: t3, rT: t3, centre: tn, rN: tn, rD: cr, dw: h_key(k, t, [[5.45, [0, -.9, .5]], [5.75, [0, 0, .4]], [5.95, [0, 0, 0]]]) },
      on: { third: t > 4.02, rT: t > 4.02, centre: t > 4.62, rN: t > 4.62, rD: t > 3.2, dw: t > 5.45 }, run: t < 5.95 ? -1 : t < 6.95 ? (t - 5.95) : (t - 6.95) });
    if (t < 2.95) h_cam(K, k, t, [[0, [0, 1.27, 1.53, -.3]], [2.95, [.03, 1.12, 1.36, -.3]]]);
    else if (t < 6.45) h_cam(K, k, t, [[2.95, [0, 1.8, 1.0, .02, .06]], [4.4, [0, 1.78, .88, .08, .07]], [6.45, [0, 1.85, .7, .2, .08]]]);
    else h_cam(K, k, t, [[6.45, [0, 1.3, 1.5, .3]], [d, [0, 1.48, 1.2, .3]]]);
    h_lab(K, k, t, 'RUNS OUT', [.1, .42, .05], 2.2, 2.85, 200, -330);
    h_lab(K, k, t, 'GEARS', [.17, c.T[1], .055], 4.8, 5.75, 110, -300);
    h_lab(K, k, t, 'DAYS', [-.16, 1.34, .05], 7.4, 8.5, -130, 170);
  } };

window.SCENES[8] = {
  build(K, k) { return h_machine.v2(K, k, 9); },
  draw(o, t, d, k, K) {
    const c = o.c, N = c.N, x = 10 + t + .2, th = o.th(x), m0 = 48 * h_PI / 180, min = m0 + th / 60 - 2 * h_PI * (1 - k.prog(t, 6.45, 7.6));
    const lift = (a, b, z) => [[a, [0, 0, 0]], [a + .2, [0, 0, z]], [b, [0, 0, z]], [b + .25, [0, 0, 0]]];
    const mh = t < 5.3 ? h_key(k, t, [[4.45, [.5, -.2, .45]], [4.8, [0, 0, .35]], [5.1, [0, 0, 0]]]) : t < 7 ? h_key(k, t, lift(5.4, 6.15, .45)) : h_key(k, t, lift(7.6, 8.2, .45));
    const mg = h_key(k, t, [[5.4, [1, 0, .24]], [5.85, [0, 0, .24]], [6.1, [0, 0, 0]]]), hl = h_key(k, t, lift(7.6, 8.15, .4));
    o.pose({ B: 1, th, phi: h_phi(x), L: c.SEC, lev: 1.12, min, off: { mh, mw: mg, hw: mg, bridge: h_key(k, t, [[5.3, [1, 0, .24]], [5.7, [0, 0, .24]], [5.9, [0, 0, 0]]]), hh: t < 7 ? mg : hl, hand: hl, dial: h_key(k, t, [[7.5, [-1.4, 0, .24]], [7.98, [0, 0, .24]], [8.2, [0, 0, 0]]]) },
      on: { mh: t > 4.45, mw: t > 5.4, hw: t > 5.4, hh: t > 5.4, bridge: t > 5.3, dial: t > 7.5 } });
    if (t < 2.15) h_cam(K, k, t, [[0, [0, 2.08, .64]], [2.15, [0, 2.07, .5]]]);
    else if (t < 5.3) h_cam(K, k, t, [[2.15, [0, 1.96, .64]], [3.1, [0, 1.87, .5]], [4.5, [0, 1.87, .54]], [5.3, [.02, 1.89, .74]]], k.inOut);
    else h_cam(K, k, t, [[5.3, [.02, 1.86, .56]], [7.3, [0, 1.84, .82]], [d, [0, 1.82, 1.02]]], k.inOut);
    h_lab(K, k, t, 'SECONDS', o.tip(th), .8, 1.95, -90, 230);
    h_lab(K, k, t, 'CENTRE GEAR', [-.1, N[1] + .03, -.075], 2.7, 4.3, -20, -230);
    h_lab(K, k, t, 'MINUTES', [.3 * Math.sin(min) + mh[0], N[1] + .3 * Math.cos(min) + mh[1], .285 + mh[2]], 4.9, 5.25, -20, -240);
    const ha = 304 * h_PI / 180 + (min - m0) / 12, ho = t < 7 ? mg : hl; h_lab(K, k, t, 'HOURS', [.2 * Math.sin(ha) + ho[0], N[1] + .2 * Math.cos(ha), .265 + ho[2]], 7.3, 8.45, 0, 300);
  } };

window.SCENES[9] = {
  build(K, k) { return h_machine.v2(K, k, 10); },
  draw(o, t, d, k, K) {
    const c = o.c, y = c.W[1] + .078, x = 20.5 + (t - 11), sL = 1 - k.prog(t, 5.3, 6.1), sR = 1 - k.prog(t, 5.4, 6.25), sT = 1 - k.prog(t, 5.85, 6.55);
    const fade = 1 - .85 * Math.max(Math.min(k.prog(t, 2.7, 3.1), 1 - k.prog(t, 3.8, 4.1)), Math.min(k.prog(t, 9.5, 10.1), 1 - k.prog(t, 11.7, 12.4)));
    o.pose({ B: 1, th: o.th(x), phi: h_phi(x), L: c.SEC, Lr: c.SEC + .11, lev: 1, fade, flash: t > 11.1 && t < 11.3 ? Math.sin((t - 11.1) / .2 * h_PI) : 0,
      off: { caseL: [-2.2 * sL, 0, 0], caseR: [2.2 * sR, 0, 0], caseT: [0, 1.6 * sT, 0] }, on: { caseL: t > 5.2, caseR: t > 5.2, caseT: t > 5.8 } });
    if (t < 5.15) h_cam(K, k, t, [[0, [0, 1.3, 1.6]], [1.1, [-.02, 1.36, 1.35]], [1.8, [-.08, 1.32, .85]], [2.6, [.02, 1.86, .66]], [3.4, [.04, 2.17, .42]], [4.3, [.02, .98, .8]], [5.15, [.02, .94, .72]]], k.inOut);
    else if (t < 8.5) h_cam(K, k, t, [[5.15, [.03, 1.55, 2.08]], [8.5, [.03, 1.52, 1.99]]]);
    else h_cam(K, k, t, [[8.5, [.03, .95, .85]], [10.1, [.07, 2.15, .36, .1, .06, .1]], [10.9, [.08, y, .2, .06, .05, .12]], [11.5, [.08, y, .185, .06, .05, .12]], [d, c.OPEN]], k.inOut);
    if (t > 1.4 && t < 2.3) K.arrow([-.145, .95, .06], [-.145, .7, .06], k.prog(t, 1.5, 2), '#FFD21F');
    h_lab(K, k, t, 'WEIGHT', [-.1, 1.2, .06], 1.55, 2.2, 300, 60);
    h_lab(K, k, t, 'CATCH', [.05, 2.285, .115], 3.15, 3.65, 150, -210);
    h_lab(K, k, t, 'PENDULUM', [.0, c.P[1] - c.SEC - .05, -.33], 4.1, 4.95, 60, 240);
    if (t > 6.5 && t < 8.45) o.dim([.17, c.P[1], -.33], [.17, c.P[1] - c.SEC, -.33], k.prog(t, 6.6, 7.1), 9);
    h_lab(K, k, t, '1 METRE', [.17, 1.2, -.33], 6.7, 8.2, 180, 0);
    if (t > 7.4 && t < 8.45) K.arrow([-.145, .95, .06], [-.145, .3, .06], k.prog(t, 7.6, 8.3), '#FFD21F');
    h_lab(K, k, t, 'ONE TOOTH', [.079, y - .004, .125], 10.4, 11.45, 170, 290);
  } };

window.SFX = [[2, 0.8, 'tick'], [2, 5.4, 'pop'], [5, 3.2, 'tick'], [8, 5.95, 'tick'], [9, 5.1, 'tick'], [10, 11.1, 'ding']];