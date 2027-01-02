const h_P = Math.PI / 5, h_TIP = .152, h_ROOT = .186, h_B1 = h_P - .175; // ten notches: pitch, tooth tip, notch root, start of the flat root
const h_AX = -.28, h_AY = 1.2, h_TILT = .349; // wheel axle; the catch sits 20 degrees right of the top when the pedals are level
const h_mod = (a, b) => ((a % b) + b) % b;
const h_s = x => { const q = Math.min(1, Math.max(0, x)); return q * q * (3 - 2 * q); };
const h_circ = (r, n) => Array.from({ length: n }, (_, i) => [r * Math.cos(i / n * 2 * Math.PI), r * Math.sin(i / n * 2 * Math.PI)]);
// distance travelled for a list of [time, speed] keys
const h_int = (keys, t) => { let s = 0; const n = keys.length; for (let i = 0; i < n - 1; i++) { const [a, va] = keys[i], [b, vb] = keys[i + 1]; if (t <= a) return s; const u = Math.min(t, b) - a; s += va * u + (vb - va) * u * u / (2 * (b - a)); } const e = keys[n - 1]; return t > e[0] ? s + e[1] * (t - e[0]) : s; };
const h_norm = (keys, t, total) => total * h_int(keys, t) / h_int(keys, keys[keys.length - 1][0]);
const h_pl = (keys, t) => { if (t <= keys[0][0]) return keys[0][1]; for (let i = 0; i < keys.length - 1; i++) { const [a, x] = keys[i], [b, y] = keys[i + 1]; if (t <= b) return x + (y - x) * (t - a) / (b - a); } return keys[keys.length - 1][1]; };

// ---------- notches and catch: one profile, one fold ----------
const h_inner = (ang, p) => { const b = h_mod(ang, h_P), b0 = h_B1 + (.05 - h_B1) * p; return b < b0 ? h_TIP : b < h_B1 ? h_TIP + (h_ROOT - h_TIP) * (b - b0) / (h_B1 - b0) : h_ROOT; };
const h_profile = p => { const b0 = h_B1 + (.05 - h_B1) * p, pts = []; for (let n = 0; n < 10; n++) { const add = (b, r) => pts.push([r * Math.cos(n * h_P + b), r * Math.sin(n * h_P + b)]); add(0, h_TIP); add(b0 / 2, h_TIP); add(b0, h_TIP); for (let i = 1; i < 4; i++) add(b0 + (h_B1 - b0) * i / 3, h_TIP + (h_ROOT - h_TIP) * i / 3); add((h_B1 + h_P) / 2, h_ROOT); add(h_P, h_ROOT); } return pts; };
const h_H = [.092, .100], h_WALL = Math.PI / 2 + .085;
const h_CATCH = [[-.0147, .1834], [-.012, .1495], [-.012, .130], [.010, .118], [.050, .104], [.080, .090], [.092, .088], [.1005, .0915], [.104, .100], [.1005, .1085], [.092, .112], [.055, .126], [.020, .1455], [.0119, .1485], [.0147, .1834]];
const h_TEST = [[-.0147, .1834], [0, .184], [.0147, .1834], [-.0132, .1645], [.0132, .1645], [.020, .1455]];
const h_turn = ([x, y], f) => { const a = x - h_H[0], b = y - h_H[1], c = Math.cos(f), s = Math.sin(f); return [h_H[0] + a * c - b * s, h_H[1] + a * s + b * c]; };
const h_fits = (f, rel, p) => h_TEST.every(q => { const [x, y] = h_turn(q, f); return Math.hypot(x, y) <= h_inner(Math.atan2(y, x) - h_WALL - rel, p) + .0006; });
const h_solve = (rel, p) => { if (h_fits(0, rel, p)) return 0; for (let f = .006; f < .42; f += .006) if (h_fits(f, rel, p)) { let a = f - .006, b = f; for (let i = 0; i < 6; i++) { const m = (a + b) / 2; if (h_fits(m, rel, p)) b = m; else a = m; } return b; } return .42; };
const h_fold = (rel, p, coast) => { if (!coast) return h_solve(rel, p); const x = h_mod(rel + 1e-6, h_P); let f = h_solve(Math.min(x, h_P - .02), p); if (rel > h_P * .5 && x < .06) f = Math.max(f, .36 * (1 - x / .06)); return f; };

// ---------- chain: two arcs, two straight runs, a whole number of links ----------
const h_R1 = .17, h_R2 = .34, h_N = 54, h_PITCH = 2 * Math.PI * h_R1 / 16;
const h_len = D => { const g = Math.asin((h_R2 - h_R1) / D); return 2 * D * Math.cos(g) + h_R2 * (Math.PI + 2 * g) + h_R1 * (Math.PI - 2 * g); };
const h_D = (() => { let a = .8, b = 1.3; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (h_len(m) < h_N * h_PITCH) a = m; else b = m; } return (a + b) / 2; })();
const h_G = Math.asin((h_R2 - h_R1) / h_D), h_TH = Math.PI / 2 + h_G, h_L = h_D * Math.cos(h_G), h_TOT = h_N * h_PITCH;
const h_BY = 1.06, h_BETA = Math.asin((h_BY - h_AY) / h_D), h_BX = h_AX + h_D * Math.cos(h_BETA);
const h_E1 = h_L, h_E2 = h_L + 2 * h_TH * h_R2, h_E3 = h_E2 + h_L;
const h_chainAt = (s0, slack, sagT, sagB) => {
  let s = h_mod(s0, h_TOT); const w = s < h_E1 ? s / h_L : s < h_E2 ? 1 : s < h_E3 ? 1 - (s - h_E2) / h_L : 0; s = h_mod(s - slack * w, h_TOT);
  const c = Math.cos(h_TH), q = Math.sin(h_TH);
  if (s < h_E1) { const u = s / h_L, r = h_R1 + u * (h_R2 - h_R1); return [r * c + u * h_D, r * q - sagT * Math.sin(Math.PI * u)]; }
  if (s < h_E2) { const a = h_TH - (s - h_E1) / h_R2; return [h_D + h_R2 * Math.cos(a), h_R2 * Math.sin(a)]; }
  if (s < h_E3) { const u = (s - h_E2) / h_L, r = h_R2 + u * (h_R1 - h_R2); return [r * c + (1 - u) * h_D, -r * q - sagB * Math.sin(Math.PI * u)]; }
  const a = -h_TH - (s - h_E3) / h_R1; return [h_R1 * Math.cos(a), h_R1 * Math.sin(a)];
};

// ---------- small builders ----------
const h_rod = (K, a, b, r, m, color) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), v = B.clone().sub(A), q = K.cyl(r, r, v.length(), m, { color, seg: 16 }); q.position.copy(A).add(B).multiplyScalar(.5); q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()); return q; };
const h_torus = (K, r, tube, m, color, z) => { const q = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 18, 128), K.mat(m, color)); q.castShadow = q.receiveShadow = true; q.position.z = z || 0; return q; };
const h_annulus = (K, r1, r0, depth, m, color, z, bevel) => K.slab(h_circ(r1, 96), depth, m, { color, holes: [h_circ(r0, 96)], bevel: bevel ?? .002, at: [0, 0, z] });
const h_zcyl = (K, r, l, m, color, x, y, z, seg) => K.cyl(r, r, l, m, { color, at: [x, y, z], rot: [Math.PI / 2, 0, 0], seg: seg || 36 });
const h_pulse = (tube) => { const q = new THREE.Mesh(new THREE.TorusGeometry(1, tube, 10, 72), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })); q.visible = false; return q; };

// ---------- the one machine. Chain side faces +z; turning the rig half round shows the open side ----------
const h_machine = (K, k, shapes) => {
  const w = K.bench(), o = { world: w }, rig = o.rig = K.group(), BR = '#e0a93a', CAST = '#4b515c', ST = '#d5d9de'; w.put(rig);
  // base, sleeves, pedal post, rollers that carry the tyre
  rig.add(K.box(2.5, .05, .9, 'metal', { color: '#7d8592', at: [0, .025, 0], r: .02 }));
  o.arms = [-1, 1].map(s => { const g = K.group(K.box(.05, .78, .04, 'steel', { color: '#aeb6c1', at: [0, .8, 0], r: .008 }), h_zcyl(K, .045, .05, 'steel', '#c4cad2', 0, h_AY, 0), h_zcyl(K, .034, .056, 'metal', CAST, 0, h_AY, 0)); g.position.set(h_AX, 0, s * .34); rig.add(g, K.box(.09, .57, .08, 'metal', { color: CAST, at: [h_AX, .335, s * .34], r: .012 }), K.box(.3, .04, .16, 'metal', { color: CAST, at: [h_AX, .07, s * .34], r: .012 })); return g; });
  rig.add(h_zcyl(K, .03, .74, 'steel', '#e4e8ec', h_AX, h_AY, 0));
  rig.add(K.box(.085, h_BY - .09, .09, 'metal', { color: CAST, at: [h_BX, (h_BY - .03) / 2, 0], r: .012 }), K.box(.28, .04, .3, 'metal', { color: CAST, at: [h_BX, .07, 0], r: .012 }), h_zcyl(K, .055, .15, 'metal', CAST, h_BX, h_BY, 0), h_zcyl(K, .022, .58, 'steel', ST, h_BX, h_BY, 0));
  o.rollers = [-1, 1].map(s => { const x = h_AX + s * .393, y = h_AY - .842, g = K.group(h_zcyl(K, .06, .15, 'steel', '#b9c0ca', 0, 0, 0), K.box(.02, .05, .154, 'matte', { color: '#4b515c', at: [0, .025, 0], r: .004 })); g.position.set(x, y, 0); rig.add(g, h_zcyl(K, .016, .26, 'steel', ST, x, y, 0)); for (const z of [-.11, .11]) rig.add(K.box(.05, y, .03, 'metal', { color: CAST, at: [x, y / 2 + .02, z], r: .008 })); return g; });
  // wheel with the hub shell
  const wh = o.wheel = K.group(); wh.position.set(h_AX, h_AY, 0); rig.add(wh);
  wh.add(h_torus(K, .8, .055, 'rubber', '#25282e'), h_torus(K, .782, .007, 'matte', '#aab2bd', .05), h_torus(K, .782, .007, 'matte', '#aab2bd', -.05), h_torus(K, .735, .022, 'steel', '#e6eaee'));
  wh.add(K.many(72, K.box(.018, .03, .075, 'rubber', { color: '#3b4049', r: .004 }), i => { const a = i / 72 * 2 * Math.PI; return { at: [.852 * Math.cos(a), .852 * Math.sin(a), 0], rot: [0, 0, a] }; }));
  for (let i = 0; i < 16; i++) { const a = Math.floor(i / 2) * Math.PI / 4 + (i % 2 ? .07 : -.07), s = i % 2 ? 1 : -1, b = a + s * .03; wh.add(h_rod(K, [.272 * Math.cos(a), .272 * Math.sin(a), s * .066], [.725 * Math.cos(b), .725 * Math.sin(b), s * .006], .0055, 'steel', '#eef1f4')); }
  wh.add(K.box(.13, .045, .03, 'paint', { color: '#f4f7fa', at: [.55 * Math.cos(.39), .55 * Math.sin(.39), 0], rot: [0, 0, .39], r: .01 }), h_rod(K, [.5 * Math.cos(.39), .5 * Math.sin(.39), 0], [.72 * Math.cos(.39), .72 * Math.sin(.39), 0], .006, 'steel', '#eef1f4'));
  wh.add(h_annulus(K, .26, .2165, .154, 'steel', ST, 0), h_annulus(K, .285, .255, .008, 'steel', '#eef1f4', .066), h_annulus(K, .285, .255, .008, 'steel', '#eef1f4', -.066), h_annulus(K, .258, .116, .016, 'metal', '#69717d', .089), h_annulus(K, .258, .2185, .002, 'matte', K.CUT, -.081, .0005));
  wh.add(K.box(.075, .026, .008, 'paint', { color: '#ffffff', at: [.212 * Math.cos(1.1), .212 * Math.sin(1.1), .102], rot: [0, 0, 1.1], r: .003 }));
  // hub cover
  const cv = o.cover = K.group(h_zcyl(K, .262, .017, 'steel', '#c9d0d8', 0, 0, .0935, 72), h_torus(K, .245, .006, 'steel', '#eef1f4', .102), h_torus(K, .15, .004, 'steel', '#8f98a5', .102), h_zcyl(K, .075, .024, 'steel', '#aeb6c1', 0, 0, .112)); for (let i = 0; i < 6; i++) cv.add(h_zcyl(K, .014, .012, 'metal', BR, .2 * Math.cos(i * 1.0472), .2 * Math.sin(i * 1.0472), .106, 6)); cv.add(K.box(.05, .02, .006, 'paint', { color: '#ffffff', at: [.12, 0, .104], r: .002 })); rig.add(cv);
  // blue notched ring, in every shape this scene needs
  const rg = o.ring = K.group(); rig.add(rg); o.shapes = shapes || [1];
  o.rings = o.shapes.map(p => { const q = K.slab(h_circ(.2145, 80), .138, 'paint', { color: '#1f5be0', holes: [h_profile(p)], bevel: .0012 }); rg.add(q); return q; });
  o.dash = K.many(80, K.box(.0075, .003, .002, 'glow', { color: '#ffffff', r: 0, cast: false, mat: { power: 1 } }), i => { const n = Math.floor(i / 8), j = i % 8, a = n * h_P + (j < 3 ? h_B1 : .09 + (j - 3) * .082), r = j < 3 ? .157 + j * .012 : h_TIP; return { at: [r * Math.cos(a), r * Math.sin(a), .0745], rot: [0, 0, j < 3 ? a : a + Math.PI / 2] }; }); o.dash.visible = false; rg.add(o.dash);
  // cog, its body and bearing
  const cog = o.cog = K.group(); rig.add(cog);
  cog.add(K.gear(16, h_R1, .016, 'metal', { color: BR, hole: .05, at: [0, 0, .17], rot: [0, 0, h_TH + h_BETA + Math.PI / 16] }), h_annulus(K, .138, .05, .05, 'metal', '#c8932f', .131), h_annulus(K, .07, .045, .012, 'metal', '#f0c05a', .186));
  const core = K.group(); core.rotation.set(0, Math.PI, -h_TILT); cog.add(core);
  const body = []; for (let i = 0; i <= 60; i++) { const a = 2.197 + (.944 + 2 * Math.PI - 2.197) * i / 60; body.push([.1 * Math.cos(a), .1 * Math.sin(a)]); } body.push([.032, .081], [.032, .058], [.008, .058], [.008, .081]);
  core.add(K.slab(body, .16, 'metal', { color: '#d09a34', holes: [h_circ(.0495, 40)], bevel: .0015, at: [0, 0, -.02] }), h_zcyl(K, .05, .15, 'metal', '#2d3138', 0, 0, -.022), K.ring(.0365, .004, 'steel', { color: ST, at: [0, 0, .057] }), K.ring(.0485, .004, 'steel', { color: ST, at: [0, 0, .057] }), K.many(9, K.ball(.0058, 'chrome', { color: '#ffffff' }), i => ({ at: [.0425 * Math.cos(i * .698), .0425 * Math.sin(i * .698), .056] })));
  // catch on its lug, spring in its slot
  const mt = o.mount = K.group(K.slab([[.045, .084], [.086, .042], [.103, .092], [.100, .108], [.088, .112], [.078, .106]], .03, 'metal', { color: '#b98a2e', bevel: .0015, at: [0, 0, .013] }), h_zcyl(K, .006, .062, 'steel', '#f2f4f6', h_H[0], h_H[1], .041)); core.add(mt);
  o.catch = K.slab(h_CATCH.map(([x, y]) => [x - h_H[0], y - h_H[1]]), .028, 'paint', { color: '#ff8412', bevel: .0012 }); o.catch.position.set(h_H[0], h_H[1], .049); mt.add(o.catch);
  o.spring = K.spring(.0085, .056, 5, .0022, 'paint', { color: '#ffffff' }); mt.add(o.spring);
  // four bolts
  o.bolts = [0, 1, 2, 3].map(i => { const a = Math.PI / 4 + i * Math.PI / 2, g = K.group(h_zcyl(K, .0145, .016, 'steel', '#eef1f4', 0, 0, .189, 6), h_zcyl(K, .0075, .1, 'steel', '#aeb6c1', 0, 0, .134, 14), K.box(.02, .004, .002, 'matte', { color: '#2d3138', at: [0, 0, .198], r: 0 })); g.position.set(.126 * Math.cos(a), .126 * Math.sin(a), 0); cog.add(g); return g; });
  // chain
  const pill = []; for (let i = 0; i <= 8; i++) pill.push([h_PITCH / 2 + .0135 * Math.cos(-Math.PI / 2 + i * Math.PI / 8), .0135 * Math.sin(-Math.PI / 2 + i * Math.PI / 8)]); for (let i = 0; i <= 8; i++) pill.push([-h_PITCH / 2 + .0135 * Math.cos(Math.PI / 2 + i * Math.PI / 8), .0135 * Math.sin(Math.PI / 2 + i * Math.PI / 8)]);
  const ch = o.chain = K.group(); ch.position.set(h_AX, h_AY, .17); ch.rotation.z = h_BETA; rig.add(ch);
  o.pins = K.many(h_N, K.cyl(.0145, .0145, .05, 'metal', { color: '#a87722', seg: 14 }), () => ({ s: 0 })); o.plates = K.many(h_N * 2, K.slab(pill, .003, 'metal', { color: '#f0bd4c', bevel: .0008 }), () => ({ s: 0 })); ch.add(o.pins, o.plates);
  // chainring, cranks, pedals
  const crankArm = (s, m) => { const q = K.group(K.box(.4, .042, .026, 'metal', { color: BR, at: [s * .2, 0, s * .27], r: .012, mat: m, cast: !m }), h_zcyl(K, .036, .034, 'metal', '#f0c05a', 0, 0, s * .27)), p = K.group(K.box(.17, .012, .022, 'metal', { color: '#f0bd4c', at: [0, .012, s * .026], r: .005, mat: m, cast: !m }), K.box(.17, .012, .022, 'metal', { color: '#f0bd4c', at: [0, .012, s * .116], r: .005, mat: m, cast: !m }), K.box(.02, .034, .11, 'metal', { color: BR, at: [-.078, 0, s * .071], r: .006, mat: m, cast: !m }), K.box(.02, .034, .11, 'metal', { color: BR, at: [.078, 0, s * .071], r: .006, mat: m, cast: !m }), K.box(.05, .03, .1, 'metal', { color: '#c8932f', at: [0, 0, s * .071], r: .008, mat: m, cast: !m })); if (!m) q.add(h_zcyl(K, .012, .15, 'steel', ST, s * .4, 0, s * .335, 16), h_zcyl(K, .027, .032, 'metal', '#f0c05a', s * .4, 0, s * .27)); p.position.set(s * .4, 0, s * .285); q.add(p); q.pedal = p; return q; };
  const cr = o.crank = K.group(K.gear(32, h_R2, .016, 'metal', { color: BR, hole: .27, at: [0, 0, .17], rot: [0, 0, h_TH + h_BETA + h_L / h_R2 + Math.PI / 32] }), h_zcyl(K, .06, .03, 'metal', '#c8932f', 0, 0, .175)); cr.position.set(h_BX, h_BY, 0); rig.add(cr);
  for (let i = 0; i < 5; i++) { const a = i * 1.2566 + .6; cr.add(K.box(.25, .04, .014, 'metal', { color: '#c8932f', at: [.165 * Math.cos(a), .165 * Math.sin(a), .17], rot: [0, 0, a], r: .005 })); }
  o.cranks = [1, -1].map(s => { const q = crankArm(s); cr.add(q); return q; });
  o.ghosts = [.34, .22, .13, .07].map(op => { const a = crankArm(1, { opacity: op }), b = crankArm(-1, { opacity: op }); for (const q of [a, b]) q.children[1].visible = false; const g = K.group(a, b); g.arms = [a, b]; g.position.set(h_BX, h_BY, 0); rig.add(g); return g; });
  // back half of the frame, sawn off at the front
  const fr = o.frame = K.group(), FC = '#565d69', top = [.46, 1.95]; rig.add(fr);
  for (const s of [-1, 1]) { const at = (f, z) => [h_AX + (top[0] - h_AX) * f, h_AY + (top[1] - h_AY) * f, s * z]; fr.add(h_rod(K, [h_AX, h_AY, s * .222], [h_BX, h_BY, s * .222], .0155, 'paint', FC), K.tube([at(0, .225), at(.3, .222), at(.55, .2), at(.8, .125), at(1, .03)], .0155, 'paint', { color: FC }), h_zcyl(K, .052, .016, 'paint', FC, h_AX, h_AY, s * .225), h_zcyl(K, .04, .016, 'paint', FC, h_BX, h_BY, s * .222)); }
  const stub = (a, b, r) => { const q = h_rod(K, a, b, r, 'paint', FC), v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], 0).normalize(), c = h_rod(K, b, [b[0] + v.x * .006, b[1] + v.y * .006, 0], r * .99, 'matte', K.CUT); fr.add(q, c); };
  stub([h_BX, h_BY, 0], [.445, 2.02, 0], .034); stub([.47, 1.92, 0], [.86, 1.95, 0], .032); stub([h_BX, h_BY, 0], [1.03, 1.5, 0], .036); fr.add(h_zcyl(K, .062, .17, 'paint', FC, h_BX, h_BY, 0));
  // click pulses
  o.pulses = [h_pulse(.028), h_pulse(.028)]; o.pulses.forEach(q => rig.add(q)); o.tick = h_pulse(.06); core.add(o.tick);
  return o;
};

const h_glide = (p, dx, dz) => [dx * (1 - h_s(p / .55)), dz * (1 - h_s((p - .4) / .6))];
// every moving part from cog angle C and how far the wheel has run ahead (rel)
const h_place = (o, t, st) => {
  const s = Object.assign({ open: false, C: 0, rel: 0, coast: false, pulse: 0, tick: 0, slack: 0, wob: 0, cover: 0, frame: 0, cog: 1, chain: 1, bolts: 0, ring: 0, p: 1, mount: 0, spring: 1, minFold: 0, armO: 0, armC: 0, shake: 0, blur: 0, out: 0, dash: false }, st), C = s.C, W = C + s.rel;
  o.rig.rotation.y = s.open ? Math.PI : 0; o.rig.position.set(s.shake * Math.sin(t * 47), s.shake * Math.abs(Math.sin(t * 39)), 0);
  o.arms[0].position.y = -.42 * s.armO; o.arms[1].position.y = -.42 * s.armC;
  o.wheel.rotation.z = -W; o.rollers.forEach(r => { r.rotation.z = W * 14.4; });
  const put = (q, p, dx, dz, a) => { const g = h_glide(p, dx, dz); q.visible = p > .001; q.position.set(h_AX - g[0], h_AY, -g[1]); q.rotation.set(0, Math.PI, a); };
  put(o.cover, s.cover, 1.3, .5, W); put(o.ring, s.ring, -1.3, .48, W + h_WALL - h_TILT);
  let best = 0; o.shapes.forEach((q, i) => { if (Math.abs(q - s.p) < Math.abs(o.shapes[best] - s.p)) best = i; }); o.rings.forEach((q, i) => { q.visible = i === best; }); o.dash.visible = s.dash;
  const cg = h_glide(s.cog, .9, .65); o.cog.visible = s.cog > .001; o.cog.position.set(h_AX + cg[0], h_AY, cg[1] + s.out); o.cog.rotation.z = -C;
  // catch and spring
  const f = Math.max(s.ring > .9 ? h_fold(s.rel, o.shapes[best], s.coast) : 0, s.minFold), mg = h_glide(s.mount, .7, .4); o.mount.visible = s.mount > .001; o.mount.position.set(mg[0], 0, mg[1]); o.catch.rotation.z = f;
  const foot = h_turn([.020, .1144], f), sg = h_glide(s.spring, .45, .13); o.spring.visible = s.spring > .001; o.spring.position.set(.020 + sg[0], .058, .049 + sg[1]); o.spring.scale.y = (s.spring > .97 ? foot[1] - .058 : Math.min(.05, .03 + .05 * (1 - s.spring))) / .056;
  o.bolts.forEach((b, i) => { const p = Math.min(1, Math.max(0, s.bolts * 1.3 - i * .1)), a = h_s(p / .5), c = Math.min(1, Math.max(0, (p - .5) / .5)); b.visible = p > .001; b.position.z = .45 * (1 - a) + .06 * (1 - c); b.rotation.z = -c * 12; });
  // chain and pedals
  const crank = (C * h_R1 - s.slack) / h_R2, sT = .627 * Math.sqrt(Math.max(0, s.slack)), sB = .34 * Math.sqrt(Math.max(0, .04 - s.slack)) + s.wob, n = s.chain * h_N, P = []; for (let i = 0; i <= h_N; i++) P.push(h_chainAt(i * h_PITCH + C * h_R1, s.slack, sT, sB));
  o.chain.visible = s.chain > .001; o.pins.refresh(i => i < n ? { at: [P[i][0], P[i][1], 0], rot: [Math.PI / 2, 0, 0] } : null);
  o.plates.refresh(j => { const i = j >> 1; if (i + 1 > n) return null; const a = P[i], b = P[i + 1]; return { at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (j & 1 ? 1 : -1) * (i & 1 ? .0165 : .0215)], rot: [0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])] }; });
  o.crank.rotation.z = -crank; o.cranks.forEach(q => { q.pedal.rotation.z = crank; });
  o.ghosts.forEach((g, i) => { const a = crank - (i + 1) * .12; g.visible = s.blur > 0; g.rotation.z = -a; g.arms.forEach(q => { q.pedal.rotation.z = a; }); });
  o.frame.visible = s.frame > .001; o.frame.position.x = 2.3 * (1 - h_s(s.frame));
  // pulses, born exactly when a notch has passed
  const x = h_mod(s.rel + 1e-6, h_P); o.pulses.forEach((q, j) => { const p = (x + j * h_P) / (2 * h_P); q.visible = s.pulse > 0 && s.rel > (j + 1) * h_P; q.position.set(h_AX, h_AY, s.open ? -.115 : .115); q.scale.setScalar(.292 + .15 * p); q.material.opacity = s.pulse * Math.pow(1 - p, 1.4); });
  const tp = x / .34; o.tick.visible = s.tick > 0 && s.rel >= h_P - 1e-6 && tp < 1; o.tick.position.set(0, .172, .075); o.tick.scale.setScalar(.022 + .05 * tp); o.tick.material.opacity = s.tick * (1 - tp);
};

// ---------- views (world space; the front is always +z) ----------
const h_WIDE = [[-1.14, .4, -.05], [1.16, 2.03, .05]];
const h_OWIDE = (on, fill, yaw, pitch) => ({ on, fill, yaw, pitch });
const h_hub = (open, r) => { const x = open ? -h_AX : h_AX; return [[x - r, h_AY - r, .04], [x + r, h_AY + r, .1]]; };
const h_ped = [[h_BX - .46, h_BY - .4, .1], [h_BX + .48, h_BY + .4, .3]];
const h_tip = (C, r) => { const a = Math.PI / 2 - h_TILT + C - .3, x = -h_AX + .137 * Math.cos(a), y = h_AY + .137 * Math.sin(a); return [[x - r, y - r, .04], [x + r, y + r, .07]]; };
const h_on = (a, r) => [-h_AX + r * Math.cos(a), h_AY + r * Math.sin(a), .075]; // a point on the open hub face
const h_cam = (K, t, a, b, A, B, fov) => K.fit(A, B, (t - a) / (b - a), { fov: fov || 42 });
const h_full = { cover: 1, frame: 1, ring: 1, mount: 1 };
const h_OPEN = h_OWIDE(h_WIDE, .83, 0, 6);

window.SCENES = [
  // 1. the finished wheel clicks while everything brass stands still
  { build(K, k) { return h_machine(K, k, [1]); },
    draw(o, t, d, k, K) {
      const W = h_int([[0, 4.6], [7.2, 4.6], [7.85, 0]], t), on = t < 7.85;
      h_place(o, t, { open: t >= 5.2, C: 0, rel: W, coast: on, pulse: k.clamp((7.85 - t) / .3), cover: 1 - k.prog(t, 7.85, 8.3, k.linear), frame: 1 - k.prog(t, 7.5, 8.1), chain: 1 - k.prog(t, 7.6, 8.15, k.linear), ring: 1 - k.prog(t, 8.05, 8.5, k.linear), mount: 1 - k.prog(t, 8.1, 8.55, k.linear), cog: 1 - k.prog(t, 8.25, 8.72, k.linear), armO: k.prog(t, 7.5, 7.8) * (1 - k.prog(t, 8.6, 8.95)), armC: k.prog(t, 8.0, 8.25) * (1 - k.prog(t, 8.75, 9.0)) });
      if (t < 2.85) h_cam(K, t, 0, 2.85, h_OPEN, h_OWIDE(h_WIDE, .93, 9, 7));
      else if (t < 5.2) { const ch = [[-.47, .78, .1], [1.05, 1.5, .2]]; if (t < 4.3) h_cam(K, t, 2.85, 4.3, h_OWIDE(ch, .8, 32, -1), h_OWIDE(ch, .9, 26, 1)); else K.fit(h_OWIDE(ch, .9, 26, 1), h_OWIDE(h_hub(false, .3), .9, 16, 4), k.prog(t, 4.3, 5.25), { fov: 42 }); K.label('CHAIN', [.197, 1.385, .19], { p: k.prog(t, 3.05, 3.35) * (1 - k.prog(t, 4.2, 4.4)), dx: 130, dy: -210 }); }
      else if (t < 7.45) K.fit(h_OWIDE(h_hub(true, .32), .86, 52, 12), h_OWIDE(h_hub(true, .3), .92, 20, 8), k.prog(t, 5.2, 7.45, k.out), { fov: 42 });
      else h_cam(K, t, 7.45, d, h_OWIDE(h_hub(true, .285), .9, 3, 5), h_OWIDE(h_hub(true, .285), .98, -3, 6));
    } },
  // 2. cog bolted to the wheel: the wheel whips the pedals round
  { build(K, k) { return h_machine(K, k, [1]); },
    draw(o, t, d, k, K) {
      const keys = [[2.25, 0], [3.6, 9], [6.5, 9], [7.25, 0]], C = h_norm(keys, t, 12 * Math.PI), C0 = h_norm(keys, 3.9, 12 * Math.PI), rest = 1 - k.prog(t, 6.7, 7.3), slack = Math.min(.04, Math.max(0, (C - C0) * h_R1)) * rest, wild = t > 4.05 && t < 6.9;
      h_place(o, t, { C, rel: 0, slack, cog: k.prog(t, -.1, .85, k.linear), armC: 1 - k.prog(t, .9, 1.25), bolts: k.prog(t, .75, 1.7, k.linear), chain: k.prog(t, 1.5, 2.25, k.linear), shake: wild ? .009 * rest : 0, blur: wild ? 1 : 0 });
      if (t < 2.05) { h_cam(K, t, 0, 2.05, h_OWIDE(h_hub(false, .25), .84, 34, 12), h_OWIDE(h_hub(false, .23), .92, 24, 9)); const a = .9; K.label('COG', [h_AX + .175 * Math.cos(a), h_AY + .175 * Math.sin(a), .18], { p: k.prog(t, 1.1, 1.35), dx: 190, dy: -170 }); }
      else if (t < 3.65) h_cam(K, t, 2.05, 3.65, h_OWIDE(h_WIDE, .82, 0, 5), h_OWIDE(h_WIDE, .87, -6, 7));
      else if (t < 5.5) h_cam(K, t, 3.65, 5.5, h_OWIDE(h_ped, .84, 40, 0), h_OWIDE(h_ped, .9, 30, 2));
      else h_cam(K, t, 5.5, d, h_OWIDE(h_WIDE, .86, -40, 10), h_OWIDE(h_WIDE, .9, -30, 12));
    } },
  // 3. loose cog: feet rest, but pushing does nothing
  { build(K, k) { return h_machine(K, k, [1]); },
    draw(o, t, d, k, K) {
      const C = h_norm([[3.35, 0], [4.0, 5], [8.5, 5], [9.0, 0]], t, 8 * Math.PI), W = h_norm([[1.1, 0], [1.7, 4.3], [2.5, 4.3], [3.1, 0]], t, 2 * Math.PI);
      h_place(o, t, { open: t >= 8.55, C, rel: W - C, bolts: 1 - k.prog(t, .2, 1.3, k.linear), out: .006 * k.prog(t, 1.0, 1.3) });
      if (t < 1.85) h_cam(K, t, 0, 1.85, h_OWIDE(h_hub(false, .22), .86, 32, 10), h_OWIDE(h_hub(false, .22), .94, 22, 8));
      else if (t < 3.2) h_cam(K, t, 1.85, 3.2, h_OWIDE(h_WIDE, .82, 2, 6), h_OWIDE(h_WIDE, .86, -3, 6));
      else if (t < 5.3) h_cam(K, t, 3.2, 5.3, h_OWIDE(h_hub(false, .27), .9, 26, -4), h_OWIDE(h_hub(false, .26), .96, 14, 0));
      else if (t < 8.55) h_cam(K, t, 5.3, 8.55, h_OWIDE(h_WIDE, .84, -40, 9), h_OWIDE(h_WIDE, .9, -24, 12));
      else { h_cam(K, t, 8.55, d, h_OWIDE(h_hub(true, .28), .9, 4, 5), h_OWIDE(h_hub(true, .2), 1.0, -2, 6)); K.label('GAP', h_on(.75, .158), { p: k.prog(t, 9.0, 9.3), dx: 190, dy: -190 }); }
    } },
  // 4. a springy catch and square notches: it bites, but it is trapped
  { build(K, k) { return h_machine(K, k, [0]); },
    draw(o, t, d, k, K) {
      const last = [[7.25, 8.5], [11.5, 8.5], [12.1, 0]], wide = x => 1.34 + 7 * (x - 4.65);
      const C = t < 3.25 ? 0 : t < 4.65 ? h_int([[3.3, 0], [3.9, 1.1], [4.65, 1.6]], t) : t < 6.25 ? wide(t) : t < 7.25 ? 4 * Math.PI - .12 + h_int([[6.42, 0], [6.5, .55], [7.25, .55]], t) : h_norm(last, t, 12 * Math.PI);
      const slack = t < 4.65 ? 0 : t < 6.25 ? Math.min(.04, Math.max(0, (t - 5.45) * 7 * h_R1)) : .04 * (1 - k.prog(t, 11.6, 12.15));
      const rel = t < 5.45 ? 0 : t < 6.25 ? .0095 : t < 7.25 ? .0095 * k.prog(t, 6.33, 6.42, k.in) : .0095, wild = (t > 5.6 && t < 6.25) || (t > 7.25 && t < 11.7), hit = t > 6.42 && t < 6.9 ? .004 * (1 - (t - 6.42) / .48) : 0;
      h_place(o, t, { open: t < 4.65 || (t >= 6.25 && t < 7.25), C, rel, p: 0, slack, mount: k.prog(t, .1, .85, k.linear), ring: k.prog(t, 1.35, 2.25, k.linear), armO: k.prog(t, 1.1, 1.5) * (1 - k.prog(t, 2.4, 2.8)), minFold: Math.max(.34 * (1 - k.prog(t, .95, 1.06, k.out)), .38 * k.prog(t, 1.72, 1.88) * (1 - k.prog(t, 2.34, 2.42, k.in))), shake: wild ? .008 * (1 - k.prog(t, 11, 11.7)) : hit, blur: wild ? 1 : 0 });
      if (t < 1.55) { h_cam(K, t, 0, 1.55, h_OWIDE(h_hub(true, .17), .9, 5, 5), h_OWIDE(h_hub(true, .165), .98, 0, 7)); K.label('CATCH', h_on(Math.PI / 2 - h_TILT - .25, .137), { p: k.prog(t, .9, 1.15), dx: 190, dy: -170 }); }
      else if (t < 3.25) { h_cam(K, t, 1.55, 3.25, h_OWIDE(h_hub(true, .27), .88, 32, 10), h_OWIDE(h_hub(true, .25), .96, 20, 8)); K.label('NOTCH', h_on(1.85, .178), { p: k.prog(t, 2.35, 2.6), dx: -170, dy: -200 }); }
      else if (t < 4.65) h_cam(K, t, 3.25, 4.65, h_OWIDE(h_tip(C, .105), .92, 2, 4), h_OWIDE(h_tip(C, .1), .98, -3, 5), 38);
      else if (t < 6.25) h_cam(K, t, 4.65, 6.25, h_OWIDE(h_WIDE, .83, 4, 6), h_OWIDE(h_WIDE, .88, -4, 7));
      else if (t < 7.25) { h_cam(K, t, 6.25, 7.25, h_OWIDE(h_tip(C, .088), .95, 10, -2), h_OWIDE(h_tip(C, .078), 1, 4, 0), 38); K.label('TRAPPED', h_on(Math.PI / 2 - h_TILT + C, .17), { p: k.prog(t, 6.6, 6.8), dx: -170, dy: -230 }); }
      else if (t < 9.4) h_cam(K, t, 7.25, 9.4, h_OWIDE(h_WIDE, .86, -42, 10), h_OWIDE(h_WIDE, .9, -30, 12));
      else h_cam(K, t, 9.4, d, h_OWIDE(h_WIDE, .82, 14, 9), h_OWIDE(h_WIDE, .87, 2, 6));
    } },
  // 5. one side sloped: the wheel slips past, click by click
  { build(K, k) { return h_machine(K, k, Array.from({ length: 17 }, (_, i) => i / 16)); },
    draw(o, t, d, k, K) {
      const stop = [[4.45, 8], [4.75, 0]], F = 4 * Math.PI;
      const C = t < 2.35 ? 0 : t < 2.95 ? h_int([[2.4, 0], [2.95, 7]], t) : t < 4.45 ? 2 * Math.PI - .15 + .75 * (t - 2.95) : F - h_int(stop, 4.75) + h_int(stop, t);
      const rel = t < 4.45 ? 0 : t < 5.25 ? 8 * (t - 4.45) - h_int(stop, t) : h_pl([[5.25, .012], [5.6, .07], [6.4, .4], [7.0, .53], [7.42, h_P], [8.5, 2 * h_P], [9.05, 3 * h_P], [9.6, 4 * h_P], [10.15, 5 * h_P], [10.7, 6 * h_P]], t);
      h_place(o, t, { open: t < 2.35 || (t >= 2.95 && t < 4.45) || t >= 5.25, C, rel, coast: t >= 4.5, ring: 1, mount: 1, p: k.prog(t, .4, 1.65), dash: t < 2.35, tick: t >= 5.25 ? 1 : 0, pulse: t >= 4.75 && t < 5.25 ? .8 : 0 });
      if (t < 2.35) { h_cam(K, t, 0, 2.35, h_OWIDE(h_hub(true, .225), .9, 3, 4), h_OWIDE(h_hub(true, .215), .97, -3, 6)); const a = h_WALL - h_TILT + h_P; K.label('SLOPE', h_on(a - .37, .17), { p: k.prog(t, .75, 1.0), dx: 230, dy: -130 }); K.label('STEEP', h_on(a, .17), { p: k.prog(t, 1.5, 1.75), dx: -210, dy: -100 }); }
      else if (t < 2.95) h_cam(K, t, 2.35, 2.95, h_OWIDE(h_WIDE, .84, 0, 6), h_OWIDE(h_WIDE, .87, -3, 6));
      else if (t < 4.45) h_cam(K, t, 2.95, 4.45, h_OWIDE(h_tip(C, .098), .94, 28, 7), h_OWIDE(h_tip(C, .088), .98, 18, 6), 38);
      else if (t < 5.25) h_cam(K, t, 4.45, 5.25, h_OWIDE(h_WIDE, .82, 10, 7), h_OWIDE(h_WIDE, .86, 6, 7));
      else if (t < 8.35) h_cam(K, t, 5.25, 8.35, h_OWIDE(h_tip(0, .1), .93, 5, 5), h_OWIDE(h_tip(0, .088), .97, -3, 6), 38);
      else h_cam(K, t, 8.35, d, h_OWIDE(h_tip(0, .078), .98, 14, -3), h_OWIDE(h_tip(0, .074), 1, 6, 0), 38);
    } },
  // 6. without the spring: silence, and no drive
  { build(K, k) { return h_machine(K, k, [1]); },
    draw(o, t, d, k, K) {
      const W = h_norm([[0, 3.2], [1.95, 3.2], [2.7, 0]], t, 10 * h_P + .698), C = .698 * k.prog(t, 3.85, 4.2, x => x * x), sh = t > 4.2 ? Math.exp(-(t - 4.2) * 1.6) : 0;
      h_place(o, t, { open: t < 2.75 || t >= 6.0, C, rel: W - C, coast: t < 2.7, ring: 1, mount: 1, spring: 1 - k.prog(t, 1.0, 1.75, k.linear), minFold: .42 * k.prog(t, 1.05, 1.3, k.in), tick: t < 1.1 ? 1 : 0, wob: .035 * sh * Math.sin((t - 4.2) * 17) });
      if (t < 1.95) { h_cam(K, t, 0, 1.95, h_OWIDE(h_tip(0, .105), .92, 30, 8), h_OWIDE(h_tip(0, .1), .96, 20, 7), 38); const g = h_glide(1 - k.prog(t, 1.0, 1.75, k.linear), .45, .13), c = Math.cos(-h_TILT), s = Math.sin(-h_TILT), x = .02 + g[0], y = .082; if (t > .75 && t < 1.5) K.label('SPRING', [-h_AX + x * c - y * s, h_AY + x * s + y * c, .06 + g[1]], { p: k.prog(t, .75, .95) * (1 - k.prog(t, 1.38, 1.5)), dx: 200, dy: 190 }); }
      else if (t < 2.75) h_cam(K, t, 1.95, 2.75, h_OWIDE(h_hub(true, .27), .95, 2, 5), h_OWIDE(h_hub(true, .265), 1, -2, 5));
      else if (t < 4.7) { const b = [[h_BX + .12, h_BY - .27, .26], [h_BX + .52, h_BY + .17, .4]]; h_cam(K, t, 2.75, 4.7, h_OWIDE(b, .9, 28, 1), h_OWIDE(b, .98, 20, 3)); const a = C / 2, x = h_BX + .4 * Math.cos(a), y = h_BY - .4 * Math.sin(a), q = .03 * Math.sin(t * 7); if (t < 4.5) K.arrow([x, y + .25 + q, .36], [x, y + .09 + q, .36], k.prog(t, 2.95, 3.3)); }
      else if (t < 6.0) h_cam(K, t, 4.7, 6.0, h_OWIDE(h_WIDE, .82, 0, 6), h_OWIDE(h_WIDE, .88, -4, 6));
      else { h_cam(K, t, 6.0, d, h_OWIDE(h_tip(.698, .11), .92, 6, 3), h_OWIDE(h_tip(.698, .084), .98, -2, 2), 38); K.label('FLAT', h_on(Math.PI / 2 - h_TILT + .698 + .1, .135), { p: k.prog(t, 6.55, 6.8), dx: -190, dy: 190 }); }
    } },
  // 7. spring back in: grips, clicks, and closes up into the opening picture
  { build(K, k) { return h_machine(K, k, [1]); },
    draw(o, t, d, k, K) {
      const go = [[1.75, 7], [2.5, 9], [2.8, 0]], T2 = 2 * Math.PI;
      const C = t < 1.75 ? .698 + h_int([[.95, 0], [1.75, 2.2]], t) : t < 3.25 ? T2 - h_int(go, 2.8) + h_int(go, t) : t < 5.6 ? T2 : t < 6.8 ? T2 + h_norm([[5.7, 0], [5.95, 14], [6.1, 14], [6.45, 0]], t, T2) : 2 * T2;
      const rel = t < 1.75 ? 0 : t < 3.25 ? h_int([[2.5, 0], [2.8, 9], [3.25, 9]], t) : t < 5.6 ? .02 + 1.5 * (t - 3.25) : t < 6.8 ? 2 * h_P + h_int([[5.6, 4], [5.8, 0], [6.1, 0], [6.45, 9], [6.8, 9]], t) : 2 * h_P + 4.6 * (t - 6.8);
      const coast = t >= 2.55 && !(t > 5.78 && t < 6.12);
      h_place(o, t, { open: t < 1.75 || (t >= 3.25 && t < 5.6) || (t >= 6.8 && t < 8.15), C, rel, coast, ring: 1, mount: 1, spring: k.prog(t, 0, .58, k.linear), minFold: .42 * (1 - k.prog(t, .58, .67, k.in)), tick: t >= 3.25 && t < 5.6 ? 1 : 0, pulse: (t > 2.8 && t < 3.25) || (t > 6.4 && t < 6.8) || t >= 6.8 ? 1 : 0, cover: k.prog(t, 6.9, 7.6, k.linear), armO: k.prog(t, 6.75, 7.05) * (1 - k.prog(t, 7.6, 7.95)), frame: k.prog(t, 7.4, 8.1), blur: t > 5.85 && t < 6.25 ? 1 : 0 });
      if (t < 1.75) h_cam(K, t, 0, 1.75, h_OWIDE(h_tip(C, .098), .93, 28, 8), h_OWIDE(h_tip(C, .09), .97, 16, 6), 38);
      else if (t < 3.25) { h_cam(K, t, 1.75, 3.25, h_OWIDE(h_WIDE, .82, 6, 7), h_OWIDE(h_WIDE, .87, 0, 6)); K.label('FREEWHEEL', [h_AX - .2, h_AY + .17, .1], { p: k.prog(t, 2.35, 2.6), dx: 60, dy: -330 }); }
      else if (t < 5.6) h_cam(K, t, 3.25, 5.6, h_OWIDE(h_tip(0, .098), .94, 4, 5), h_OWIDE(h_tip(0, .082), .98, -3, 5), 38);
      else if (t < 6.8) h_cam(K, t, 5.6, 6.8, h_OWIDE(h_ped, .82, 36, 0), h_OWIDE(h_ped, .88, 28, 2));
      else if (t < 8.15) h_cam(K, t, 6.8, 8.15, h_OWIDE(h_hub(true, .29), .9, 34, 9), h_OWIDE(h_hub(true, .31), .88, 22, 8));
      else K.fit(h_OWIDE(h_WIDE, .93, 9, 7), h_OPEN, k.prog(t, 8.15, d, k.out), { fov: 42 });
    } },
];
window.SFX = [[2, 0.85, "pop"], [4, 2.4, "pop"], [5, 8.5, "tick"], [5, 9.05, "tick"], [5, 9.6, "tick"], [7, 0.65, "pop"]];