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
const h_machine = Object.defineProperty((K, k, stage) => {
  /* The one machine. h_machine(K, k, stage) and h_machine.v2(K, k, stage) are the same thing; place it with o.pose(state).
     o.c also holds: PAD (front of the red brake pad, left of the drum), TOPY (top of the finial), HUB (hub of the centre gear), TIP (where the right arm stops a tooth), OPEN (first and last camera view).
     pose options besides th, phi, L, Lr, lev, conn, off, on, m, brk, pad:
       fade 1..0.15  whole dial, all three hands and the small 12:1 gears fade, fully gone at .15
       op {part: 0..1}, dark {part: 0..1}  see-through or dimmed parts, e.g. dark: { dw: .4, third: .4, centre: .4 }
       edge true     solid yellow wedge on both tips, with the old blunt outline as white dashes (m 0..1 slopes them)
       flash 0..1    the caught tooth and the tip that holds it light up (right arm after an odd step, left after an even one)
       arm {L, R} 0..1  that arm of the catch glows;  rod 0..1  a glow runs down the pendulum rod
       run (seconds) or lit ['dw','centre','third','esc']  yellow rings on the gears, drum side first
       on: { back: true }  plain dark plate behind the tips for the extreme close-up
     The brake sits on the LEFT post (off.brake x is counted outwards). The drum's lower axle, rD, must come from behind (negative z). */
  const w = K.bench(), C = { ...h_COL, brass: '#D4A63A', cop: '#B86B3C', mid: '#A9713F', pale: '#efd2a0', core: '#d3a868', gold: '#edc766', bronze: '#c08a2c' }, HP = h_PI / 2, DG = h_PI / 180;
  const R = .11, PW = .0096, S = .012, q0 = S / 2 / R, FR = PW / (R * h_STEP), f2 = 1 - Math.acos(q0 / h_A) / h_PI;
  // wheel sizes and shafts: every wheel clears each shaft that crosses its plane
  const R3 = .128, RN = .134, RD = .15, a3 = R3 * 8 / 60, aN = RN * 8 / 64, aD = RD * 8 / 96, TX = .0688, DX = -.06;
  const P = [0, 2.26], W = [0, 2.26 - R * Math.SQRT2], T = [TX, W[1] - Math.sqrt((R3 + a3) ** 2 - TX * TX)], N = [0, T[1] - Math.sqrt((RN + aN) ** 2 - TX * TX)], D = [DX, N[1] - Math.sqrt((RD + aD) ** 2 - DX * DX)], M = [.072, N[1]];
  const r = .085, TOP = 1.6, TOPB = 1.18, LOW = .14, TURN = (TOP - LOW) / r, HOOK = [.16, 2.335, 0];
  const o = { world: w, stage, p: {}, c: { P, W, T, N, D, M, r, R, TOP, LOW, TURN, SHORT: .36, LONG: 1.95, SEC: 1.44, OPEN: [.04, 1.94, 1.75, .22, .1, 0], PAD: [-.1125, W[1] + .015, .066], TOPY: 2.756, HUB: [0, N[1], -.07], TIP: [R * Math.SQRT1_2, W[1] + R * Math.SQRT1_2, .127] } };
  // escape wheel angle after x swings; the drop lands just after the slope ends
  o.th = (x, soft = 1) => { if (x <= 0) return 0; const n = Math.floor(x), f = x - n; let g; if (!soft) g = k.clamp((f - .5) / .04); else { const c = h_A * Math.cos(h_PI * f); g = c > q0 ? 0 : c > -q0 ? (q0 - c) / (2 * q0) * FR : Math.min(1, FR + (f - f2) / .03 * (1 - FR)); } return (n + g) * h_STEP; };
  o.tip = th => [.088 * Math.sin(th + 2.6), W[1] + .088 * Math.cos(th + 2.6), .25];
  const part = (n, at, from, to, ...kids) => { const g = K.group(...kids); g.position.set(...at); w.put(g); o.p[n] = { g, at, from, to }; return g; };
  const cut = (a, b, x, y, z) => K.box(a, b, .008, 'matte', { color: K.CUT, at: [x, y, z], r: 0 }), face = (a, b, x, y, z) => K.box(a, b, .006, 'matte', { color: C.mid, at: [x, y, z], r: 0 });
  const fx = (col, power) => { const m = K.mat('glow', col, { power }).clone(); m.transparent = true; m.depthWrite = false; m.opacity = 0; return m; };
  // oak frame, always the same height
  w.put(K.group(K.box(.66, .1, .5, 'wood', { color: C.oak, at: [0, .05, -.03], r: .012 }),
    ...[-.305, .305].flatMap(x => [K.box(.05, 2.28, .22, 'wood', { color: C.oak, at: [x, 1.24, -.13], r: .006 }), face(.046, 2.26, x, 1.24, -.018)]),
    K.box(.66, .08, .22, 'wood', { color: C.oak, at: [0, 2.4, -.13], r: .008 }), face(.65, .074, 0, 2.4, -.018),
    ...[-.305, .305].flatMap(x => [.16, 2.4].map(y => K.cyl(.01, .01, .01, 'metal', { color: C.brass, at: [x, y, -.012], rot: [HP, 0, 0] })))));
  o.pad = K.box(.5, .04, .2, 'cloth', { color: '#8f9bb0', at: [0, .12, 0], r: .012 });
  o.hook = K.group(K.box(.03, .012, .12, 'metal', { color: C.brass, at: [.16, 2.356, -.03], r: .003 }), K.ring(.013, .004, 'metal', { color: C.brass, at: HOOK }));
  o.str = K.cyl(.005, .005, 1, 'cloth', { color: C.cream, seg: 12 });
  o.weight = K.group(K.cyl(.058, .058, .29, 'metal', { color: '#5a6271', at: [0, .15, 0], mat: { rough: .4 } }), ...[.02, .28].map(y => K.cyl(.061, .061, .02, 'metal', { color: '#8790a0', at: [0, y, 0] })), K.cyl(.016, .025, .03, 'metal', { color: '#8790a0', at: [0, .305, 0] }), K.ring(.014, .0045, 'steel', { color: C.steel, at: [0, .334, 0] }));
  w.put(o.pad, o.hook, o.str, o.weight);
  // warm rim light from the right: lifts the weight and the bob off the wall and the case
  w.put(K.lamp('#ffb878', stage === 10 ? 2.4 : 1.2, [.75, 1.15, .4], 3)); if (stage === 10) w.put(K.lamp('#ffd9b0', 1.3, [-.55, .85, .75], 2.5));
  // rails: each one comes only with the shaft it carries
  const rail = (c, ...more) => [K.box(.56, .03, .07, 'wood', { color: '#cf9f60', at: [0, 0, -.16], r: .006 }), K.cyl(.024, .024, .1, 'metal', { color: C.brass, at: [c[0], 0, -.16], rot: [HP, 0, 0] }), ...more];
  part('rP', [0, P[1], 0], 4, 99, ...rail(P)); part('rW', [0, W[1], 0], 2, 99, ...rail(W)); part('rT', [0, T[1], 0], 8, 99, ...rail(T)); part('rN', [0, N[1], 0], 8, 99, ...rail(N));
  // the lower drum turns on a plain axle standing out of its rear bearing, nothing in front of it
  part('rD', [0, D[1], 0], 8, 99, ...rail(D, h_rod(K, .0085, -.2, .066, C.steel, D[0], 0), K.cyl(.013, .013, .006, 'metal', { color: C.brass, at: [D[0], 0, .066], rot: [HP, 0, 0] })));
  // drum with its string
  const w1 = TURN + .6, w2 = (TOPB - LOW) / r + .6, helix = (wr, f) => { const m = K.tube(Array.from({ length: 181 }, (_, i) => { const a = f(i / 180 * wr); return [r * Math.cos(a), r * Math.sin(a), -.04 + .08 * i / 180]; }), .005, 'cloth', { color: '#fffaf0', seg: 260 }); m.frustumCulled = false; return m; };
  o.h1 = helix(w1, u => w1 - u); o.h2 = helix(w2, u => h_PI - w2 + u);
  part('drum', [...W, 0], 2, 99, K.cyl(.08, .08, .1, 'paint', { color: C.core, rot: [HP, 0, 0] }), ...[-.053, .053].map(z => K.cyl(.1, .1, .012, 'paint', { color: C.pale, at: [0, 0, z], rot: [HP, 0, 0] })), ...[.042, .083].map(q => K.ring(q, .0011, 'matte', { color: '#cfa468', at: [0, 0, .0592], cast: false })),
    K.cyl(.022, .022, .122, 'metal', { color: C.brass, rot: [HP, 0, 0] }), K.many(5, K.cyl(.01, .01, .002, 'matte', { color: '#7a4a24' }), i => ({ at: [.062 * Math.cos(i * 1.2566), .062 * Math.sin(i * 1.2566), .06], rot: [HP, 0, 0] })), o.h1, o.h2);
  // open wheels: toothed rim, five thin spokes and a hub, so what is behind stays visible
  const wheel = (n, rr, z, h, col) => K.group(K.gear(n, rr, h, 'metal', { color: col, at: [0, 0, z], hole: rr * .8 }), ...[0, 1, 2, 3, 4].map(i => K.box(rr * .66, rr * .1, h * .75, 'metal', { color: col, at: [rr * .5 * Math.cos(i * 1.2566), rr * .5 * Math.sin(i * 1.2566), z], rot: [0, 0, i * 1.2566], r: .001 })), K.cyl(rr * .2, rr * .2, h + .012, 'metal', { color: '#f6d88c', at: [0, 0, z], rot: [HP, 0, 0] }));
  const halo = (rr, z) => K.ring(rr, .0045, 'glow', { color: '#FFD21F', at: [0, 0, z], cast: false, mat: { power: 2 } });
  o.gl = [halo(RD * .88, .111), halo(RN * .88, -.075), halo(R3 * .88, .051), halo(.082, .013)];
  part('arbor', [...W, 0], 2, 99, h_rod(K, .0075, -.215, .252, C.steel), h_pinion(K, 8, a3, .04));
  part('hand', [...W, .243], 2, 99, h_hand(K, .088, .009, 0));
  // felt brake, sprung against the left post, away from the string
  o.bm = K.group(K.box(.022, .07, .13, 'cloth', { color: C.red, at: [.1125, 0, 0], r: .005 }), K.box(.008, .08, .13, 'steel', { color: '#9aa2ad', at: [.1275, 0, 0], r: .002 }), K.cyl(.006, .006, .13, 'steel', { color: C.steel, at: [.195, 0, 0], rot: [0, 0, HP] }));
  o.bs = K.spring(.017, .102, 7, .003, 'steel', { rot: [0, 0, -HP] });
  part('brake', [...W, 0], 3, 4, o.bm, o.bs, K.box(.014, .07, .07, 'metal', { color: '#6b7482', at: [.24, 0, 0], r: .003 }), K.box(.085, .022, .06, 'metal', { color: '#6b7482', at: [.28, -.03, .01], r: .004 })).rotation.y = h_PI;
  // pendulum, arbor and catch rock as one piece
  part('parb', [...P, 0], 4, 99, h_rod(K, .0085, -.39, .135, C.steel));
  o.pd = h_pendulum(K); o.pd.children[1].scale.setScalar(.55); o.pd.children[2].scale.setScalar(.55);
  o.rodGlow = K.cyl(.0145, .0145, .1, 'glow', { color: '#FFD21F', cast: false, mat: { power: 2 } }); o.rodGlow.visible = false; o.pd.add(o.rodGlow);
  part('pend', [...P, -.36], 4, 99, o.pd);
  const fT = fx('#fff2a0', 2.4), keep = m => { m.userData.base = Float32Array.from(m.geometry.attributes.position.array); return m; };
  const wedge = (e, dep, m, mo) => keep(K.slab([[-e, -e], [PW + e, -e], [.0161 + e, .0145], [-e, .0145]], dep, m, { bevel: 0, cast: false, ...mo }));
  o.pals = [1, -1].map(s => {
    const m = keep(K.slab([[0, 0], [PW, 0], [.02, .026], [.02, .07], [0, .07]], .05, 'steel', { color: '#8e9aab', bevel: 0, mat: { rough: .35, metal: .55 } }));
    const yel = wedge(.0002, .053, 'glow', { color: '#FFD21F', mat: { power: .9 } }), hot = wedge(.0005, .056, fT, {});
    const dash = (x, y, a, b, rz = 0) => K.box(a, b, .0015, 'glow', { color: '#ffffff', at: [x, y, .0285], rot: [0, 0, rz], r: 0, cast: false, mat: { power: .9 } });
    const e = [yel, ...[.0012, .0048, .0084].map(x => dash(x, -.0007, .0023, .0009)), ...[.003, .0075, .012].map(y => dash(-.001, y, .0009, .0028)), ...[.003, .0075, .012].map(y => dash(PW + .0011 + .4 * y, y, .0009, .0028, -.38))];
    const g = K.group(m, hot, ...e); g.position.set(-s * R * Math.SQRT1_2, -R * Math.SQRT1_2, 0); g.rotation.z = s * h_PI / 4;
    g.m = m; g.e = e; g.hot = hot; g.morph = [m, yel, hot]; g.at = 0; return g;
  });
  const half = [[0, .03], [.042, .03], [.108, .004], [.137, -.036], [.104, -.045], [.078, -.022], [.028, -.016], [0, -.016]];
  o.arms = [half.map(q => [-q[0], q[1]]).reverse(), half].map(q => { const m = K.slab(q, .002, fx('#FFD21F', 1.2), { bevel: 0, cast: false, at: [0, 0, .02] }); m.visible = false; return m; });
  part('catch', [...P, .1], 5, 99, K.slab([[-.137, -.036], [-.108, .004], [-.042, .03], [.042, .03], [.108, .004], [.137, -.036], [.104, -.045], [.078, -.022], [.028, -.016], [-.028, -.016], [-.078, -.022], [-.104, -.045]], .03, 'metal', { color: C.blue, bevel: .003 }), K.cyl(.018, .018, .05, 'metal', { color: C.brass, rot: [HP, 0, 0] }), ...o.arms, ...o.pals);
  const ew = h_escwheel(K); ew.scale.set(R / .17, R / .17, 1); part('esc', [...W, .1], 5, 99, ew, o.gl[3]);
  // plain dark plate behind the tips, on two pillars from the top rail; shown only with on: { back: true }
  part('back', [0, 2.2, 0], 99, 99, K.box(.3, .19, .004, 'matte', { color: '#101a33', at: [0, 0, .066], r: 0 }), ...[-.13, .13].map(x => h_rod(K, .006, -.13, .066, C.steel, x, .06)));
  // gear train: small drives large, shafts step right, centre, left
  part('third', [...T, 0], 8, 99, wheel(60, R3, .04, .014, C.gold), h_pinion(K, 8, aN, -.085), h_rod(K, .0072, -.215, .062, C.steel), o.gl[2]);
  part('centre', [...N, 0], 8, 99, wheel(64, RN, -.085, .013, C.bronze), h_pinion(K, 8, aD, .1), h_rod(K, .0072, -.215, .29, C.steel), o.gl[1]);
  part('dw', [...D, 0], 8, 99, wheel(96, RD, .1, .015, C.gold), h_rod(K, .009, -.215, .122, C.steel), o.gl[0]);
  // twelve-to-one gears and hands
  part('bridge', [0, N[1], 0], 9, 99, K.box(.22, .02, .01, 'steel', { color: '#9aa2ad', at: [.177, 0, .137], r: .003 }), h_rod(K, .009, -.03, .137, C.steel, .278, 0), h_rod(K, .005, .13, .204, C.steel, M[0], 0));
  part('mw', [...M, 0], 9, 99, wheel(36, .054, .165, .01, C.gold), h_pinion(K, 10, .0144, .19, .012));
  part('hw', [...N, 0], 9, 99, wheel(40, .0576, .19, .01, C.bronze), K.cyl(.0135, .0135, .08, 'metal', { color: C.brass, at: [0, 0, .225], rot: [HP, 0, 0] }));
  part('hh', [...N, .262], 9, 99, h_hand(K, .2, .017, 0));
  part('mh', [...N, 0], 9, 99, h_pinion(K, 12, .018, .165, .01), h_rod(K, .0098, .155, .288, '#c4cad3'), h_hand(K, .3, .013, .282));
  // dial, cut open on the right
  if (stage >= 9) {
    const arc = (rr, a, b, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const u = (a + (b - a) * i / n) * DG; return [rr * Math.cos(u), rr * Math.sin(u)]; });
    const main = [...arc(.39, 95, 365, 60), ...arc(.3, 365, 285), ...arc(.04, 285, 450, 8), ...arc(.3, 90, 95, 2)], win = [...arc(.3, -75, 90, 33), ...arc(.04, 90, -75, 6)];
    const trim = win.map((a, i) => { const b = win[(i + 1) % win.length]; return K.box(Math.hypot(b[0] - a[0], b[1] - a[1]) + .003, .006, .015, 'matte', { color: K.CUT, at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0], rot: [0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])], r: 0 }); });
    const sy = W[1] - N[1];
    part('dial', [...N, .222], 9, 99, K.slab(main, .01, 'paint', { color: C.cream, bevel: .001 }), K.slab([...arc(.39, 5, 95), ...arc(.3, 95, 5)], .01, 'paint', { color: C.cream, bevel: .001 }), K.ring(.388, .009, 'metal', { color: C.brass }), ...trim,
      K.many(12, K.box(.011, .034, .004, 'paint', { color: C.black, r: 0 }), i => { const a = i * h_PI / 6; return { at: [.363 * Math.sin(a), .363 * Math.cos(a), .008], rot: [0, 0, -a], s: i % 3 ? 1 : [1.7, 1.05, 1] }; }),
      K.slab(h_circ(.088, 48), .005, 'paint', { color: '#fff7e2', at: [0, sy, .006], bevel: .001, holes: [h_circ(.055, 40)] }), K.many(12, K.box(.004, .016, .003, 'paint', { color: C.black, r: 0 }), i => ({ at: [.074 * Math.sin(i * h_PI / 6), sy + .074 * Math.cos(i * h_PI / 6), .0105], rot: [0, 0, -i * h_PI / 6] })),
      ...[[-.305, -.18], [-.305, .18], [.305, -.18], [.305, 0]].map(q => h_rod(K, .009, -.242, -.006, C.steel, q[0], q[1])));
  }
  if (stage === 10) {
    const lt = '#9a6442', wal = (a, b, c, x, y, z, col) => K.box(a, b, c, 'wood', { color: col || C.walnut, at: [x, y, z], r: .006 }), panel = (a, b, y, col) => K.box(a, b, .02, 'matte', { color: col, at: [0, y, -.45], r: .004 });
    // wide hood, narrow trunk, wide plinth
    part('caseL', [0, 0, 0], 10, 99, wal(.022, 1.12, .7, -.469, 1.93, -.09), wal(.022, .86, .68, -.349, .93, -.1), wal(.022, .48, .72, -.449, .25, -.08),
      wal(.15, .05, .74, -.415, 1.36, -.08, lt), wal(.98, .05, .04, 0, 1.36, .3, lt), wal(.14, .05, .74, -.4, .5, -.08, lt), wal(.94, .05, .04, 0, .5, .3, lt),
      wal(.045, .82, .03, -.338, .93, .27), wal(.66, .45, .024, -.13, .25, .3), wal(.48, .3, .014, -.13, .27, .315, lt), wal(.7, .06, .04, -.12, .03, .31, lt), K.box(.006, .45, .026, 'matte', { color: K.CUT, at: [.203, .25, .3], r: 0 }),
      K.cyl(.02, .02, 1.02, 'wood', { color: lt, at: [-.452, 1.93, .27] }), ...[1.42, 2.44].map(y => K.cyl(.027, .027, .035, 'metal', { color: C.brass, at: [-.452, y, .27] })));
    // back: plain dark behind the brass works, pale behind the iron weight and the copper bob
    part('caseR', [0, 0, 0], 10, 99, panel(.94, 1.12, 1.93, '#54362a'), panel(.7, .86, .93, '#dccdb0'), panel(.9, .48, .25, '#dccdb0'),
      wal(.022, 1.12, .28, .469, 1.93, -.3), wal(.022, .86, .28, .349, .93, -.3), wal(.022, .48, .28, .449, .25, -.3), wal(.15, .05, .28, .415, 1.36, -.3, lt), wal(.14, .05, .28, .4, .5, -.3, lt),
      cut(.022, 1.1, .469, 1.93, -.157), cut(.022, .84, .349, .93, -.157), cut(.022, .46, .449, .25, -.157), cut(.15, .05, .415, 1.36, -.157), cut(.14, .05, .4, .5, -.157));
    // low crown and a short finial: the whole clock ends at o.c.TOPY, clear of the title
    const h = [[.46, 0], [.46, .03], [.36, .045], [.25, .1], [.13, .135], [.075, .12], [.07, .07]];
    part('caseT', [0, 0, 0], 10, 99, wal(.96, .03, .74, 0, 2.485, -.08), wal(1, .045, .78, 0, 2.522, -.08, lt), K.slab([...h, ...h.map(q => [-q[0], q[1]]).reverse()], .05, 'wood', { color: lt, at: [0, 2.546, .24], bevel: .006 }),
      K.cyl(.016, .028, .04, 'metal', { color: C.brass, at: [0, 2.636, .24] }), K.ball(.03, 'metal', { color: C.brass, at: [0, 2.678, .24] }), K.cone(.013, .055, 'metal', { color: C.brass, at: [0, 2.728, .24] }));
  }
  // glowing copy of the one tooth that is being held
  const tq = [[1.1, .0862], [-.35, R + .0005], [1.05, R + .0005], [6.4, .0862]].map(([a, q]) => [q * Math.cos(a * DG), q * Math.sin(a * DG)]);
  o.flash = K.group(K.slab(tq, .026, fT, { bevel: 0, cast: false })); o.flash.position.set(W[0], W[1], .1); w.put(o.flash);

  // see-through or dimmed parts: own copies of the materials, put back when not needed
  const tone = (q, op, dk) => {
    const plain = op > .985 && dk > .985; if (plain && !q.toned) return; q.toned = !plain;
    if (!q.ms) { q.ms = []; q.g.traverse(m => { if (m.isMesh) q.ms.push({ m, a: m.material, c: m.castShadow }); }); }
    q.ms.forEach(e => {
      if (plain) { e.m.material = e.a; e.m.castShadow = e.c; return; }
      if (!e.b) { e.b = e.a.clone(); e.b.transparent = true; }
      e.b.opacity = e.a.opacity * op; e.b.depthWrite = op > .6; e.b.color.copy(e.a.color).multiplyScalar(dk); if (e.b.emissive) e.b.emissive.copy(e.a.emissive).multiplyScalar(dk);
      e.m.material = e.b; e.m.castShadow = e.c && op > .6;
    });
  };
  const FACE = { dial: 1, hand: 1, hh: 1, mh: 1, mw: 1, hw: 1, bridge: 1 }, TRAIN = ['dw', 'centre', 'third', 'esc'];

  // ---------- places every moving part ----------
  o.pose = s => {
    const p = o.p, on = s.on || {}, off = s.off || {}, th = s.th || 0, phi = s.phi || 0, B = !!s.B, conn = s.conn ?? 1, side = s.side ?? (B ? -1 : 1), top = B ? TOPB : TOP, wr = B ? w2 : w1;
    const fd = k.clamp(((s.fade ?? 1) - .15) / .85), ops = s.op || {}, dks = s.dark || {}, fl = k.clamp(s.flash || 0); fT.opacity = fl;
    for (const n in p) {
      const q = p[n], d = off[n] || [0, 0, 0], op = k.clamp(ops[n] ?? 1) * (FACE[n] ? fd : 1), see = on[n] !== undefined ? !!on[n] : stage >= q.from && stage <= q.to;
      q.g.visible = see && op > .02; q.g.position.set(q.at[0] + (n === 'brake' ? -d[0] : d[0]), q.at[1] + d[1], q.at[2] + d[2]); tone(q, op, k.clamp(dks[n] ?? 1));
    }
    const lev = s.lev !== undefined ? s.lev : k.clamp(top - r * th, LOW, top), del = (top - lev) / r, dd = off.drum || [0, 0, 0], dc = (s.dc || [...(B ? D : W), 0]).map((v, i) => v + dd[i]);
    p.drum.g.position.set(...dc); p.drum.g.rotation.z = B ? del : -del;
    const f = k.clamp((wr - del) / wr), rng = Math.max(1, Math.floor(f * 260)) * 72;
    o.h1.visible = !B && conn > .3; o.h2.visible = B && conn > .3; o.h1.geometry.setDrawRange(0, rng); o.h2.geometry.setDrawRange(0, rng);
    const c = [dc[0] + side * r, dc[1] - Math.sqrt(Math.max(0, 1 - side * side)) * r, dc[2] - .04 + .08 * f], e = c.map((v, i) => k.lerp(HOOK[i], v, conn)), wz = k.clamp(e[2], -.05, .05);
    o.weight.position.set(e[0], lev, wz); h_seg(o.str, e, [e[0], lev + .345, wz]); o.hook.visible = s.hook ?? stage === 2;
    const sq = s.pad ?? 1; o.pad.scale.y = sq; o.pad.position.y = .1 + .02 * sq;
    p.arbor.g.rotation.z = p.esc.g.rotation.z = -th; p.hand.g.rotation.z = -th - 2.6; p.catch.g.rotation.z = p.parb.g.rotation.z = phi;
    const L = s.L ?? .36; o.pd.pose(phi, L, s.Lr ?? L + .02, s.bx || 0, s.b2 ?? 9);
    const rg = s.rod || 0; o.rodGlow.visible = rg > 0 && rg < 1; o.rodGlow.position.set(0, -k.lerp(.06, Math.max(.07, L - .1), k.clamp(rg)), 0);
    const arm = s.arm || {}; o.arms.forEach((m, i) => { const v = k.clamp((i ? arm.R : arm.L) || 0); m.visible = v > .01; const e2 = p.catch.toned && p.catch.ms.find(z => z.m === m); (e2 ? e2.a : m.material).opacity = v; });
    // tips: blunt at m = 0, sloped at m = 1; the yellow wedge follows the same shape
    const m = s.m ?? (stage > 6 ? 1 : 0), step = Math.round(th / h_STEP), odd = Math.abs(step) % 2;
    o.pals.forEach((g, i) => {
      g.e.forEach(x => { x.visible = !!s.edge; }); g.hot.visible = fl > .01 && i === odd;
      if (g.at === m) return; g.at = m;
      g.morph.forEach(q => { const a = q.geometry.attributes.position, b = q.userData.base; for (let j = 0; j < a.count; j++) { const v = b[j * 3 + 1]; a.setY(j, v < 1e-4 ? v + m * (S / 2 - S * k.clamp(b[j * 3] / PW)) : v); } a.needsUpdate = true; q.geometry.computeVertexNormals(); });
    });
    o.flash.visible = fl > .01; o.flash.rotation.z = (odd ? 45 : 135) * DG - (th - step * h_STEP);
    const br = s.brk || 0; o.bm.position.x = br; o.bs.position.x = .1315 + br; o.bs.scale.y = (.102 - br) / .102;
    const r3 = h_mesh(-th, 8, 60, h_ang(W, T)), rc = h_mesh(r3, 8, 64, h_ang(T, N)); p.third.g.rotation.z = r3; p.centre.g.rotation.z = rc; p.dw.g.rotation.z = h_mesh(rc, 8, 96, h_ang(N, D));
    const m0 = 48 * DG, mn = s.min !== undefined ? s.min : m0 + th / 60, rm = h_mesh(-mn, 12, 36, 0);
    p.mh.g.rotation.z = -mn; p.mw.g.rotation.z = rm; p.hw.g.rotation.z = h_mesh(rm, 10, 40, h_PI); p.hh.g.rotation.z = -(304 * DG + (mn - m0) / 12);
    const run = s.run ?? -1, lit = s.lit || []; o.gl.forEach((g, i) => { g.visible = lit.includes(TRAIN[i]) || (run > i * .2 && run < i * .2 + .4); });
  };
  // yellow line with a head at both ends
  o.dim = (a, b, p, lw = 9) => { if (p <= .01) return; const m = a.map((v, i) => (v + b[i]) / 2), e = u => m.map((v, i) => k.lerp(v, u[i], .94)); K.arrow(m, e(a), p, '#FFD21F', lw); K.arrow(m, e(b), p, '#FFD21F', lw); };
  return o;
}, 'v2', { get() { return h_machine; }, set() { /* older scene code assigns v2: this version stays */ } });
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

window.SFX = [[2, 0.8, 'tick'], [2, 5.4, 'pop'], [5, 3.2, 'tick'], [8, 5.95, 'tick'], [9, 5.1, 'tick'], [10, 11.1, 'ding']];

window.SCENES[3] = {
  build(K, k) {
    const o = h_machine(K, k, 4), c = h_COL, y = 1.42, L = o.c.SHORT, HP = h_PI / 2, Z = -.36, RT = L + .125;
    o.xa = .865; o.xb = 1.135; o.py = y;
    // low oak stand: two pivots at one height
    o.stand = K.group(K.box(.74, .07, .07, 'wood', { color: c.oak, at: [1, y, -.23], r: .01 }),
      ...[.66, 1.34].flatMap(x => [K.box(.055, y, .06, 'wood', { color: c.oak, at: [x, y / 2, -.23], r: .008 }), K.box(.09, .05, .44, 'wood', { color: c.oak, at: [x, .025, -.23], r: .01 })]),
      K.box(.66, .04, .04, 'wood', { color: '#cf9f60', at: [1, .3, -.23], r: .008 }),
      ...[o.xa, o.xb].flatMap(x => [h_rod(K, .0085, -.39, -.17, c.steel, x, y), K.cyl(.017, .017, .012, 'metal', { color: c.brass, at: [x, y, -.19], rot: [HP, 0, 0] })]));
    o.other = h_pendulum(K); o.other.children[1].scale.setScalar(.55); o.other.children[2].scale.setScalar(.55); o.other.position.set(o.xb, y, Z); o.stand.add(o.other);
    // thick trails, drawn by the first swing from the release end to the far end
    o.trs = [[o.xa, .1745, '#FFD21F'], [o.xb, .0873, '#35e0ff']].map(([x, a, col]) => {
      const pts = Array.from({ length: 13 }, (_, i) => { const u = a - 2 * a * i / 12; return [x + RT * Math.sin(u), y - RT * Math.cos(u), Z]; });
      const line = K.tube(pts, .0115, 'glow', { color: col, seg: 60, cast: false, mat: { power: 1 } });
      const end = s => K.box(.016, .06, .024, 'glow', { color: col, r: 0, cast: false, at: [x + s * RT * Math.sin(a), y - RT * Math.cos(a), Z], rot: [0, 0, s * a], mat: { power: 1 } });
      const near = end(1), far = end(-1); o.stand.add(line, near, far); return { line, near, far };
    });
    // white dashes: where each rod hangs at rest
    o.dash = K.many(22, K.box(.005, .022, .004, 'matte', { color: '#f4f6fb', r: 0, cast: false }), i => ({ at: [i < 11 ? o.xa : o.xb, y - .06 - (i % 11) * .04, -.397] }));
    o.stand.add(o.dash); o.world.put(o.stand);
    // a bright ring round each bob, lit at both ends of the swing
    o.fl = [o.pd, o.other].map(g => { const q = K.ring(.094, .008, 'glow', { color: '#fff2a0', at: [0, -L, 0], cast: false, mat: { power: 2 } }); q.visible = false; g.add(q); return q; });
    // red dashes with a cross, in the open air between the drum and the rod
    const red = { color: '#ff2424', r: 0, cast: false, mat: { power: 1.1 } };
    o.gap = [-.04, -.09, -.14, -.19, -.3].map(z => K.box(.008, .008, .03, 'glow', { ...red, at: [0, 1.988, z] }));
    o.cross = K.group(...[-1, 1].map(s => K.box(.074, .011, .008, 'glow', { ...red, rot: [0, 0, s * h_PI / 4] }))); o.cross.position.set(0, 1.988, -.245);
    o.world.put(...o.gap, o.cross);
    return o;
  },
  draw(o, t, d, k, K) {
    const cc = o.c, L = cc.SHORT, y = o.py, T0 = d - 8, STOP = 10.2; // released at T0, one swing each half second, so the scene ends on a full swing
    const c = t < T0 ? k.prog(t, 2.1, 3) : Math.cos(h_PI * (t - T0) / .5), sway = .035 * Math.sin(t * 6.2832) * (1 - k.prog(t, 1.3, 2.1));
    const phi = k.lerp(.1745, h_A, k.prog(t, 6.6, 7.9)) * c + sway, ph2 = .0873 * c + sway;
    // creeping under the brake, then racing until the weight is down
    const th0 = 8.8 + .15 * k.clamp(t / 7.8), th = t < 7.8 ? th0 : k.lerp(8.95, cc.TURN, Math.pow(k.clamp((t - 7.8) / (STOP - 7.8)), 1.6));
    const dx = o.xa, dy = y - cc.P[1];
    o.pose({ th, phi, brk: .045 * k.prog(t, 7.62, 7.88), off: { pend: h_key(k, t, [[6.65, [dx, dy, 0]], [6.87, [dx, dy, -.16]], [7.42, [0, 0, -.16]], [7.66, [0, 0, 0]]]) } });
    o.p.parb.g.rotation.z = t > 7.66 ? phi : 0;
    o.other.pose(ph2, L, L + .02);
    // trails grow with the first swing and then stay as marks
    const show = t > T0 && t < 6.6, grown = t < T0 + .5 ? (1 - c) / 2 : 1;
    o.trs.forEach(q => { q.line.visible = show && grown > .02; q.line.geometry.setDrawRange(0, Math.max(1, Math.round(grown * 60)) * 72); q.near.visible = show; q.far.visible = show && t >= T0 + .47; });
    o.dash.visible = t > 1.6 && t < 6.6;
    // both rings follow one clock: they can only light together
    const h = (t - T0) / .5, n = Math.round(h), f = n >= 1 && t < 6.5 ? k.clamp(1.25 - Math.abs(h - n) * .5 / .11) : 0;
    o.fl.forEach(q => { q.visible = f > .05; q.scale.setScalar(.92 + .12 * f); });
    o.stand.position.x = 2.4 * k.prog(t, 7.25, 8.4); o.stand.visible = t < 8.4;

    let yaw = 0;
    if (t < 6.6) h_cam(K, k, t, [[0, [1, .98, .84, .04, .06, -.36]], [1.9, [1, 1.05, .69, .07, .06, -.36]], [6.6, [1, 1.05, .655, .12, .06, -.36]]], k.inOut);
    else if (t < 9.1) h_cam(K, k, t, [[6.6, [.42, 1.48, 1.45, -.15, .06, -.2]], [6.85, [.4, 1.5, 1.42, -.17, .06, -.2]], [7.9, [0, 1.93, .86, -.46, .1, -.12]], [9.1, [0, 1.95, .76, -.5, .1, -.12]]], k.inOut);
    else { yaw = k.lerp(.47, .55, k.clamp((t - 9.1) / (d - 9.1))); h_cam(K, k, t, [[9.1, [.04, 1.97, .54, .47, .1, -.15]], [d, [.04, 1.97, .5, .55, .1, -.15]]]); }

    // one tag tied to two parts: both lines end in the same box
    const tag = (s, A, B, a, b, by) => {
      const p = Math.min(k.prog(t, a, a + .3), 1 - k.prog(t, b, b + .2)); if (p <= .01) return;
      K.cam.updateMatrixWorld();
      const px = v => { const q = new THREE.Vector3(...v).project(K.cam); return [540 + 540 * q.x, 960 - 960 * q.y]; }, u = px(A), v = px(B), X = by ? 540 : (u[0] + v[0]) / 2, Y = by || (u[1] + v[1]) / 2;
      K.label(s, A, { p, dx: X - u[0], dy: Y - u[1] }); K.label(s, B, { p, dx: X - v[0], dy: Y - v[1] });
    };
    const on = (x, a, r, z) => [x + r * Math.sin(a), y - r * Math.cos(a), z];
    tag('EQUAL', on(o.xa, phi, .15, -.348), on(o.xb, ph2, .15, -.348), 2.2, 2.95, 0);
    tag('SAME TIME', on(o.xa, phi, L, -.336), on(o.xb, ph2, L, -.336), 4.6, 6.3, 1262);

    // nothing between drum and rod
    const end = t < d - .12;
    o.gap.forEach((q, i) => { q.visible = end && t > 9.3 + i * .07; });
    const g = k.prog(t, 9.62, 9.85, k.back); o.cross.visible = end && t > 9.63; o.cross.scale.setScalar(Math.max(.01, g)); o.cross.rotation.y = yaw;
    h_lab(K, k, t, 'NO LINK', [0, 1.988, -.24], 9.65, 10.7, -320, 235);
  } };
window.SCENES[5] = {
  build(K, k) {
    const o = h_machine(K, k, 6), P = o.c.P, r = o.c.SHORT + .11;
    // the dying swing: carries on from scene 5 (x = 6.6, two swings a second) and settles with a tooth on the left arm
    o.die = u => .028 * k.prog(u, .3, 2.5) + h_A * k.clamp(1 - u / 5) * (1 - k.prog(u, 4.2, 4.7)) * Math.cos(h_PI * (6.6 + 2 * u));
    // one mark is left at the end of every swing, so each can be compared with the last
    const mark = a => { const b = K.box(.0055, .03, .0055, 'glow', { color: '#FFD21F', at: [0, -r, 0], r: 0, cast: false, mat: { power: 1.1 } }), g = K.group(b); g.position.set(0, P[1], -.36); g.rotation.z = a; g.b = b; return g; };
    o.marks = [{ u: -1, g: mark(h_A) }, ...Array.from({ length: 9 }, (_, i) => { const u = .2 + i * .5; return { u, g: mark(o.die(u)) }; })];
    o.even = [mark(h_A), mark(-h_A)];
    o.arcLine = K.ring(r, .0014, 'matte', { color: '#f4f6fb', arc: 2 * h_A, at: [0, P[1], -.36], rot: [0, 0, -h_PI / 2 - h_A], cast: false });
    o.halo = K.ring(.089, .005, 'glow', { color: '#FFD21F', cast: false, mat: { power: 2.4 } });
    o.world.put(...o.marks.map(m => m.g), ...o.even, o.arcLine, o.halo);
    // a point on an arm's tip (s = 1 left, -1 right), in the tip's own directions, wherever the catch has rocked to
    o.onTip = (s, lx, ly, phi, z) => {
      const a = s * h_PI / 4, q = o.c.R * Math.SQRT1_2, x = -s * q + lx * Math.cos(a) - ly * Math.sin(a), y = -q + lx * Math.sin(a) + ly * Math.cos(a);
      return [P[0] + x * Math.cos(phi) - y * Math.sin(phi), P[1] + x * Math.sin(phi) + y * Math.cos(phi), z];
    };
    return o;
  },
  draw(o, t, d, k, K) {
    const P = o.c.P, L = o.c.SHORT, CLOSE = 4.7, GO = 6.2, WIDE = 7.6, TICK = 9.1;
    // swings after the restart: held, slow slide along the slope, drop, then Tick (9.4) and Tock (10.0)
    const x = h_key(k, t, [[GO, 0], [6.7, .35], [8.5, .65], [8.6, .68], [9.4, 1.68], [10, 2.68], [d, 4.8]], k.linear);
    const phi = t < CLOSE ? o.die(t) : h_phi(x);
    const th = 7 * h_STEP + h_free(Math.min(t, CLOSE), u => -o.die(u)) + (t > GO ? o.th(x) : 0);
    const bump = (a, b) => (t > a && t < b ? Math.sin((t - a) / (b - a) * h_PI) : 0), fall = (a, len) => (t >= a && t < a + len ? 1 - (t - a) / len : 0);
    const rod = t < TICK ? k.prog(t, 7.9, 8.6, k.linear) : t < 10.01 ? k.prog(t, 9.4, 10, k.linear) : k.prog(t, 10.02, 10.6, k.linear);
    o.pose({
      th, phi, m: k.prog(t, 4.95, 5.4), edge: t >= CLOSE, on: { back: t >= CLOSE && t < WIDE }, rod,
      flash: Math.max(fall(8.6, .35), fall(9.4, .35), fall(10, .35), fall(10.48, .3)),
      arm: { L: Math.max(t >= WIDE ? bump(7.3, 8.7) : 0, bump(9.72, 10.12)), R: Math.max(bump(9.1, 9.5), bump(10.25, 10.58)) }
    });
    // white dashes: the old blunt outline; solid yellow: the new slope
    o.pals.forEach(g => g.e.forEach((e, i) => { e.visible = i ? t >= CLOSE && t < GO : t >= 4.95; }));

    // swing marks: closing in while it dies, equal once it is kept going
    const dying = t < CLOSE, last = o.marks.reduce((n, m, i) => (t >= m.u ? i : n), 0);
    o.marks.forEach((m, i) => { m.g.visible = dying && t >= m.u; m.g.b.scale.y = i === last ? 1.5 : 1; });
    o.even.forEach(g => { g.visible = t >= WIDE; }); o.arcLine.visible = dying || t >= WIDE;
    // the push arrives at the bob
    const h = Math.max(bump(8.5, 9.1), bump(9.95, 10.3), bump(10.55, 10.95));
    o.halo.visible = h > .01; o.halo.position.set(L * Math.sin(phi), P[1] - L * Math.cos(phi), -.335); o.halo.scale.setScalar(.94 + .1 * h);

    if (t < 3.2) h_cam(K, k, t, [[0, [0, 1.91, .42, -.34, .04, -.36]], [3.2, [0, 1.905, .37, -.3, .04, -.36]]]);
    else if (t < CLOSE) h_cam(K, k, t, [[3.2, [0, 2.15, .39, -.42, .06, .1]], [CLOSE, [-.01, 2.155, .34, -.36, .06, .1]]]);
    else if (t < WIDE) h_cam(K, k, t, [[CLOSE, [0, 2.175, .208, 0, 0, .12]], [5.08, [0, 2.175, .2, 0, 0, .12]], [5.5, [-.068, 2.177, .076, 0, 0, .12]], [GO, [-.069, 2.177, .07, 0, 0, .12]], [6.8, [-.075, 2.18, .115, -.04, .02, .12]], [WIDE, [-.077, 2.182, .103, -.06, .02, .12]]], k.inOut);
    else if (t < TICK) h_cam(K, k, t, [[WIDE, [0, 2.04, .54, -.5, .08, -.05]], [TICK, [0, 2.035, .5, -.52, .08, -.05]]]);
    else h_cam(K, k, t, [[TICK, [-.05, 2.12, .322, -.55, .06, .1]], [10.3, [-.05, 2.12, .305, -.55, .06, .1]], [d, [0, 2.0, .58, -.5, .08, -.05]]], k.inOut);

    h_lab(K, k, t, 'STUCK', o.onTip(1, .001, .002, phi, .126), 3.85, 4.42, -150, 290);
    h_lab(K, k, t, 'SLOPE', o.onTip(1, .0075, .003, phi, .127), 5.2, 6.1, 270, -210);
    // the tooth pushes this arm outward
    if (t > 6.85 && t < WIDE) K.arrow(o.onTip(1, -.011, .012, phi, .126), o.onTip(1, -.011, .036, phi, .126), k.prog(t, 6.9, 7.25), '#FFD21F', 14);
    h_lab(K, k, t, 'PUSH', o.onTip(1, .0075, .003, phi, .127), 6.95, 7.34, 270, -210);
  }
};
window.SCENES[6] = {
  build(K, k) {
    const o = h_machine.v2(K, k, 7), c = o.c, P = c.P;
    o.len = t => h_key(k, t, [[6.5, c.SHORT], [7.7, c.LONG], [9.1, c.LONG], [10.1, c.SEC]]);
    o.sw = t => { let x = 0; const n = Math.floor(t / .01); for (let i = 0; i < n; i++) x += .01 / Math.sqrt(o.len(i * .01 + .005) / c.SEC); return x + (t - n * .01) / Math.sqrt(o.len(t) / c.SEC); };
    o.x1 = o.sw(11.1);
    // cyan target hand on the same shaft: one step a second, the pace the black hand should keep
    o.aim = h_hand(K, .106, .0135, 0, .006); o.aim.position.set(c.W[0], c.W[1], .226);
    const cy = K.mat('glow', '#35e0ff', { power: .7 }); o.aim.children.forEach(m => { m.material = cy; m.castShadow = false; });
    o.th0 = o.th(o.sw(.9) - o.x1 + 20.5);
    // the old bob stays beside the new one as a ghost pendulum of the same length
    o.gb = h_bob(K); o.gb.scale.setScalar(.55); o.gb.position.y = -c.SHORT; o.gm = [];
    o.gb.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.transparent = true; m.castShadow = false; o.gm.push(m.material); } });
    o.gr = K.cyl(.008, .008, c.SHORT - .08, 'steel', { color: '#e8edf5', at: [0, -(c.SHORT - .08) / 2, 0], cast: false }); o.gr.material = o.gr.material.clone(); o.gr.material.transparent = true;
    o.gd = K.many(20, K.box(.015, .0042, .003, 'glow', { color: '#ffffff', r: 0, cast: false, mat: { power: .9 } }), i => { const a = i * h_PI / 10; return { at: [.087 * Math.cos(a), -c.SHORT + .087 * Math.sin(a), .012], rot: [0, 0, a + h_PI / 2] }; }); o.gd.castShadow = false;
    o.ghost = K.group(o.gb, o.gr, o.gd);
    // yellow mark on the rod: where the bob has to stop
    o.mark = K.ring(.0165, .0052, 'glow', { color: '#FFD21F', at: [0, -c.SEC, 0], rot: [h_PI / 2, 0, 0], cast: false, mat: { power: 1.4 } }); o.pd.add(o.mark);
    // end caps of the measure, left of the post
    o.caps = [P[1], P[1] - c.SEC].map(y => K.box(.075, .007, .007, 'glow', { color: '#FFD21F', at: [-.44, y, -.36], r: 0, cast: false, mat: { power: 1 } }));
    o.world.put(o.aim, o.ghost, ...o.caps);
    return o;
  },
  draw(o, t, d, k, K) {
    const c = o.c, P = c.P, W = c.W, x = o.sw(t) - o.x1 + 20.5, L = o.len(t), phi = h_phi(x), th = o.th(x), f = x - Math.floor(x);
    const Lr = t < 9 ? L + .02 : k.lerp(c.LONG + .02, c.SEC + .02, k.prog(t, 10.12, 10.45));
    const lit = t > 10.5 && f > .66 && f < .96 ? Math.sin((f - .66) / .3 * h_PI) : 0;
    o.pose({ th, phi, L, Lr, b2: 0, flash: lit });
    // bob swap: the old one leaves the rod, the heavier one climbs the same rod to the same height
    const bob = o.pd.children[1], heavy = o.pd.children[2];
    bob.visible = t < 3.7; heavy.visible = t >= 3.95;
    heavy.position.y = -L - .6 * (1 - k.prog(t, 3.95, 4.5));
    const g = h_key(k, t, [[3.7, [0, 0]], [3.85, [0, .07]], [4.3, [-.18, .07]], [4.45, [-.18, 0]]]);
    o.ghost.visible = t >= 3.7 && t < 6.3; o.ghost.position.set(P[0] + g[0], P[1], -.36 + g[1]); o.ghost.rotation.z = phi;
    const go = k.lerp(1, .46, k.prog(t, 3.9, 4.4)); o.gm.forEach(m => { m.opacity = go; });
    o.gr.material.opacity = .5 * k.prog(t, 4.1, 4.45); o.gr.visible = t > 4.1; o.gd.visible = t > 4.3;
    // target hand: starts level with the black hand, then falls behind
    const u = Math.max(0, t - .9), n = Math.floor(u), ta = o.th0 + (n + k.clamp((u - n - .85) / .15)) * h_STEP, gs = k.prog(t, .6, .9, k.out);
    o.aim.visible = t > .6 && t < 3.65; o.aim.scale.set(Math.max(.01, gs), Math.max(.01, gs), 1); o.aim.rotation.z = -ta - 2.6;
    o.mark.visible = t >= 9.15 && t < 10.2;

    const bx = L * Math.sin(phi), by = P[1] - L * Math.cos(phi);
    if (t < 3.65) h_cam(K, k, t, [[0, [.02, 2.04, .56, -.3, .1, -.1]], [3.65, [.02, 2.04, .51, -.3, .1, -.1]]]);
    else if (t < 6.3) h_cam(K, k, t, [[3.65, [-.085, 1.88, .56, -.06, 0, -.36]], [6.3, [-.085, 1.88, .53, -.06, 0, -.36]]]);
    else if (t < 9.15) h_cam(K, k, t, [[6.3, [0, 1.98, .82, -.2, .06, 0]], [6.5, [0, 1.98, .8, -.2, .06, 0]], [7.7, [0, .96, 2.02, -.08, .04, 0]], [9.15, [0, .96, 1.99, -.06, .04, 0]]], k.inOut);
    else if (t < 10.5) h_cam(K, k, t, [[0, [.25 * bx, P[1] - L - .04, k.lerp(.64, .6, k.clamp((t - 9.15) / 1.35)), 0, -.1, -.36]]]);
    else h_cam(K, k, t, [[10.5, [-.06, 1.28, 1.6, -.13, .1, -.1]], [d, [-.06, 1.28, 1.52, -.13, .1, -.1]]]);

    // measure from the pivot to the centre of the bob, clear of post and bob
    const p = t > 10.5 ? k.prog(t, 10.55, 10.95) : 0;
    o.caps.forEach(q => { q.visible = p > .02; });
    if (p > 0) o.dim([-.44, P[1], -.36], [-.44, P[1] - c.SEC, -.36], p, 9);

    // the box stands still at X, Y while its dot rides on the moving part
    K.cam.updateMatrixWorld();
    const pin = (s, at, a, b, X, Y) => { if (t < a || t > b + .25) return; const v = new THREE.Vector3(...at).project(K.cam); h_lab(K, k, t, s, at, a, b, X - (v.x + 1) * 540, Y - (1 - v.y) * 960); };
    pin('1 A MINUTE', [W[0] + .1 * Math.sin(ta + 2.6), W[1] + .1 * Math.cos(ta + 2.6), .23], 1.2, 2.3, 760, 1272);
    pin('2 A MINUTE', o.tip(th), 2.6, 3.38, 760, 1272);
    pin('HEAVIER, SAME PACE', [bx, by, -.33], 4.6, 6.04, 540, 1265);
    pin('TOO LONG', [bx, by, -.33], 7.8, 8.88, 810, 1125);
    pin('0.99 m', [-.44, P[1] - c.SEC / 2, -.36], 10.75, d + 1, 228, 775);
    pin('1 SECOND', [bx, by, -.33], 11.75, d + 1, 810, 1060);
  } };
window.SCENES[7] = {
  build(K, k) {
    const o = h_machine.v2(K, k, 8), Y = '#FFD21F', glow = (a, b, c, x, y, z) => K.box(a, b, c, 'glow', { color: Y, at: [x, y, z], r: 0, cast: false, mat: { power: 1.1 } });
    // a yellow mark on the drum, in line with the clock hand: both sweep round together
    o.mark = K.group(glow(.05, .013, .004, .072, 0, .0615), glow(.008, .024, .015, .102, 0, .053), glow(.008, .024, .015, .102, 0, -.053));
    o.mark.rotation.z = h_PI / 2 - 2.6; o.p.drum.g.add(o.mark);
    // bracket along the full drop of the weight, beside the left post
    o.br = { bar: glow(.018, 1, .012, -.37, .6, .03), top: glow(.164, .014, .012, -.297, 1.12, .03), low: glow(.164, .014, .012, -.297, 1.12, .03) };
    o.world.put(o.br.bar, o.br.top, o.br.low); return o;
  },
  draw(o, t, d, k, K) {
    const c = o.c, D = c.D, W = c.W, HIGH = 1.12, PARK = 1.42, B = t >= 3.5;
    // swings: on from the last scene in real time, then time-lapse; after the refit one swing a second, ending where the next scene begins
    const u = Math.max(0, t - .5), fast = u < .4 ? u + 26.25 * u * u : 4.6 + 22 * (u - .4);
    const x = t < 2.4 ? 22.42 + Math.min(t, .5) + fast : t < 6.02 ? 7.5 : t + 1.48;
    const phi = t >= 2.4 && t < 3.5 ? h_A * Math.cos(2 * h_PI * (t - 2.4)) * (1 - k.prog(t, 3, 3.5)) : t >= 3.5 && t < 6.02 ? 0 : h_phi(x);
    // the weight: carried by the string, down on the felt, wound up again
    const hit = t >= 3.2 && t < 3.5 ? Math.exp(-(t - 3.2) * 6) : 0, sq = 1 - .25 * hit;
    const lev = t < 2.4 ? undefined : t < 3.2 ? k.lerp(.48, c.LOW, (t - 2.4) / .8) : t < 3.5 ? .1 + .04 * sq : k.lerp(c.LOW, HIGH, k.prog(t, 5.42, 5.85));
    // wheel, shaft and hand slide straight out along their own axis, let the drum go, and slide home
    const z = h_key(k, t, [[3.5, [0, 0, 0]], [3.72, [0, 0, .46]], [4.05, [0, 0, .46]], [4.4, [0, 0, 0]]]);
    // the drum comes off forwards, goes down, seats on its own axle and rises with it
    const dc = h_key(k, t, [[3.6, [...W, 0]], [3.82, [...W, .14]], [4.2, [D[0], PARK, .14]], [4.42, [D[0], PARK, 0]], [5.2, [D[0], PARK, 0]], [5.42, [...D, 0]]]);
    const axle = [0, h_key(k, t, [[3.5, .6], [3.95, PARK], [5.2, PARK], [5.42, D[1]]]) - D[1], 0];
    // each gear comes with its rail: in from the left, back between the posts, up into mesh
    const seat = (a, b, e, f) => h_key(k, t, [[a, [-1.1, -.16, .4]], [b, [0, -.16, .4]], [e, [0, -.16, 0]], [f, [0, 0, 0]]]);
    const t3 = seat(4.1, 4.4, 4.55, 4.75), tn = seat(4.55, 4.85, 5, 5.2);
    const dw = h_key(k, t, [[5.35, [-1.1, 0, .4]], [5.68, [0, 0, .4]], [5.72, [0, 0, .4]], [5.95, [0, 0, 0]]]);
    const lit = []; if (t > 4.72 && t < 5) lit.push('third'); if (t > 5.17 && t < 5.45) lit.push('centre');
    o.pose({ B, th: o.th(x), phi, L: c.SEC, dc, lev, pad: sq, lit, run: t - 5.95,
      off: { arbor: z, esc: z, hand: z, third: t3, rT: t3, centre: tn, rN: tn, rD: axle, dw },
      on: { rD: B, third: t > 4.1, rT: t > 4.1, centre: t > 4.55, rN: t > 4.55, dw: t > 5.35 } });
    o.mark.visible = t > .3 && t < 2.4; o.mark.scale.setScalar(Math.max(.01, k.prog(t, .3, .6)));
    // the bracket runs down the whole drop
    const g = k.prog(t, 6.95, 7.55), bot = k.lerp(HIGH, c.LOW + .01, g), b = o.br;
    b.bar.visible = b.top.visible = b.low.visible = t > 6.95;
    b.bar.scale.y = Math.max(.001, HIGH - bot); b.bar.position.y = (HIGH + bot) / 2; b.low.position.y = bot;

    if (t < 2.4) h_cam(K, k, t, [[0, [0, 2.04, .54, .7, .12, .07]], [2.4, [0, 2.05, .47, .8, .12, .07]]]);
    else if (t < 3.5) h_cam(K, k, t, [[2.4, [.05, .3, .58, .2, .05]], [3.5, [.06, .29, .5, .12, .05]]]);
    else h_cam(K, k, t, [[3.5, [0, 1.64, 1.02, .55, .1]], [5.1, [0, 1.68, .92, .58, .1]], [5.95, [0, 1.78, .8, .5, .1]], [6.5, [0, 1.79, .78, .45, .1]], [7.2, [-.03, .81, 2, .08, .06]], [d, [-.03, .82, 1.94, .03, .06]]], k.inOut);

    h_lab(K, k, t, 'DRUM', [.098, W[1] + .02, -.047], .45, 1.7, 50, -210);
    h_lab(K, k, t, 'GEARS', [c.T[0] + .115 + t3[0], c.T[1] + t3[1], .05 + t3[2]], 4.6, 5.1, 220, -70);
    h_lab(K, k, t, 'DRUM', [dc[0] + .098, dc[1], .053], 5.25, 5.65, 230, 70);
    h_lab(K, k, t, 'DAYS', [-.37, (HIGH + c.LOW) / 2, .036], 7.5, 9.5, -130, 0);
  } };
window.SCENES[8] = {
  build(K, k) {
    const o = h_machine.v2(K, k, 9), c = o.c, N = c.N, w = o.world, sy = c.W[1] - N[1], brass = '#D4A63A', DG = h_PI / 180;
    const A = (r, a, b, n = 24, y = 0) => Array.from({ length: n + 1 }, (_, i) => { const u = (a + (b - a) * i / n) * DG; return [r * Math.cos(u), y + r * Math.sin(u)]; });
    // the dial as two halves that close behind the hands, each with a notch for the shafts in the middle
    const trim = (a, b) => K.box(Math.hypot(b[0] - a[0], b[1] - a[1]) + .003, .006, .015, 'matte', { color: K.CUT, at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0], rot: [0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])], r: 0 });
    const marks = (n, i0) => [
      K.many(n, K.box(.011, .034, .004, 'paint', { color: h_COL.black, r: 0 }), j => { const i = i0 + j, a = i * h_PI / 6; return { at: [.363 * Math.sin(a), .363 * Math.cos(a), .008], rot: [0, 0, -a], s: i % 3 ? 1 : [1.7, 1.05, 1] }; }),
      K.many(n, K.box(.004, .016, .003, 'paint', { color: h_COL.black, r: 0 }), j => { const a = (i0 + j) * h_PI / 6; return { at: [.074 * Math.sin(a), sy + .074 * Math.cos(a), .0105], rot: [0, 0, -a] }; })];
    const plate = (pts, z, dep, color) => K.slab(pts, dep, 'paint', { color, at: [0, 0, z], bevel: .001 });
    const post = (x, y) => h_rod(K, .009, -.236, -.006, h_COL.steel, x, y);
    const win = [...A(.3, -75, 90, 33), ...A(.04, 90, -75, 6)], edge = win.map((a, i) => [a, win[(i + 1) % win.length]]);
    o.left = K.group(plate([...A(.39, 90, 270, 48), ...A(.0145, 270, 90, 10), ...A(.0085, 270, 90, 8, sy)], 0, .01, h_COL.cream),
      plate([...A(.088, 90, 270, 24, sy), ...A(.055, 270, 90, 20, sy)], .006, .005, '#fff7e2'),
      K.ring(.388, .009, 'metal', { color: brass, arc: h_PI, rot: [0, 0, h_PI / 2] }), ...marks(7, 6), trim(...edge[33]), post(-.305, -.18), post(-.305, .18));
    o.right = K.group(plate([...A(.39, 270, 450, 48), ...A(.3, 450, 285, 40), ...A(.04, 285, 450, 8), ...A(.0145, 90, -90, 10)], 0, .01, h_COL.cream),
      plate([...A(.088, -90, 90, 24, sy), ...A(.055, 90, -90, 20, sy)], .006, .005, '#fff7e2'),
      K.ring(.388, .009, 'metal', { color: brass, arc: h_PI, rot: [0, 0, -h_PI / 2] }), ...marks(5, 1), ...edge.filter((_, i) => i !== 33).map(e => trim(...e)), post(.305, -.18), post(.305, 0));
    // which way the centre gear turns: an arrow bent round its rim, clear of the neighbouring shafts
    o.a0 = 46 * DG; o.a1 = -58 * DG; o.ar = .156;
    o.turn = K.tube(Array.from({ length: 25 }, (_, i) => { const a = k.lerp(o.a0, o.a1, i / 24); return [o.ar * Math.cos(a), o.ar * Math.sin(a), 0]; }), .0045, 'glow', { color: '#FFD21F', seg: 60, cast: false, mat: { power: 1.4 } });
    o.tipc = K.cone(.013, .032, 'glow', { color: '#FFD21F', cast: false, mat: { power: 1.4 } });
    o.turnG = K.group(o.turn, o.tipc); o.turnG.position.set(N[0], N[1], -.085);
    w.put(o.left, o.right, o.turnG); return o;
  },
  draw(o, t, d, k, K) {
    const c = o.c, N = c.N, W = c.W, DG = h_PI / 180, x = .9 + t, th = o.th(x), m0 = 48 * DG;
    const c1 = 2.2, c2 = 4.6, c3 = 5.5, c4 = 7.2, shut = 7.66;
    // one full turn of the minute hand moves the hour hand one twelfth
    const min = m0 + th / 60 - 2 * h_PI * (1 - k.prog(t, 6.38, 7.16, u => u * u * (3 - 2 * u)));
    const mh = h_key(k, t, [[c2, [.42, -.1, .2]], [4.92, [0, 0, .2]], [5.1, [0, 0, 0]]]);
    const inner = h_key(k, t, [[c3, [0, .42, .12]], [5.82, [0, 0, .12]], [5.97, [0, 0, 0]]]);
    const sleeve = h_key(k, t, [[5.7, [0, .5, .16]], [6.05, [0, 0, .16]], [6.2, [0, 0, 0]]]);
    const lift = .24 * Math.min(k.prog(t, c3, 5.68), 1 - k.prog(t, 6.2, 6.36));
    // what is not being talked about steps back
    const op = {}, dark = {};
    if (t < c1) ['third', 'centre', 'dw', 'drum'].forEach(n => { dark[n] = .65; });
    else if (t < c2) { const v = k.lerp(1, .25, k.prog(t, 2.25, 2.65)); ['third', 'dw', 'drum'].forEach(n => { op[n] = v; }); }
    else if (t >= c3) { const v = t < c4 ? k.lerp(1, .4, k.prog(t, c3, 5.7)) : k.lerp(.55, 1, k.prog(t, 7.9, 8.5)); ['third', 'centre', 'dw', 'drum', 'esc'].forEach(n => { dark[n] = v; }); }
    o.pose({ B: 1, th, phi: h_phi(x), L: c.SEC, Lr: c.SEC + (t < c4 ? .02 : .11), lev: t < c4 ? 1.18 : 1, min, op, dark, lit: t > 2.5 && t < c2 ? ['centre'] : [],
      off: { mh, bridge: inner, mw: inner, hw: sleeve, hh: sleeve },
      on: { mh: t >= c2, bridge: t >= c3, mw: t >= c3, hw: t >= 5.7, hh: t >= 5.7, dial: t >= shut } });
    // only the blade draws forward; its tube and small gear stay on the shaft
    o.p.mh.g.children[2].position.z = lift;
    // dial halves close from both sides behind the hands
    const s = .45 * (1 - k.prog(t, c4, 7.64)), half = t >= c4 && t < shut;
    o.left.visible = o.right.visible = half; o.left.position.set(N[0] - s, N[1], .222); o.right.position.set(N[0] + s, N[1], .222);
    // turning arrow
    const g = k.prog(t, 2.95, 3.9), n = Math.round(g * 60), a = k.lerp(o.a0, o.a1, n / 60);
    o.turnG.visible = t < c2 && n > 1; o.turn.geometry.setDrawRange(0, Math.max(1, n) * 72);
    o.tipc.position.set(o.ar * Math.cos(a - .06), o.ar * Math.sin(a - .06), 0); o.tipc.rotation.z = a - .06 + h_PI;

    if (t < c1) h_cam(K, k, t, [[0, [0, 2.075, .39, .1, .06, .12]], [c1, [0, 2.07, .31, .04, .05, .12]]]);
    else if (t < c2) h_cam(K, k, t, [[c1, [0, 1.825, .5, .56, .1, -.085]], [c2, [0, 1.82, .44, .46, .08, -.085]]]);
    else if (t < c3) h_cam(K, k, t, [[c2, [.07, 1.93, .6, 0, -.1, .25]], [c3, [.07, 1.93, .54, .04, -.12, .25]]]);
    else if (t < c4) h_cam(K, k, t, [[c3, [0, 1.83, .54, .98, .1, .28]], [6.3, [0, 1.82, .52, .86, .1, .27]], [c4, [0, 1.82, .54, .66, .08, .25]]]);
    else h_cam(K, k, t, [[c4, [0, 1.8, 1.0, 0, .04, .22]], [d, [0, 1.8, .95, .05, .05, .22]]]);

    h_lab(K, k, t, 'SECONDS', o.tip(th), .75, 1.9, 240, -30);
    h_lab(K, k, t, 'CENTRE GEAR', c.HUB, 2.5, 4.33, 210, -410);
    h_lab(K, k, t, 'MINUTES', [N[0] + .29 * Math.sin(min) + mh[0], N[1] + .29 * Math.cos(min) + mh[1], .288 + mh[2]], 4.88, 5.24, 0, -230);
    h_lab(K, k, t, '12 : 1', [N[0] + .02, N[1] + .05, .196], 6.3, 6.93, 130, -330);
    const ha = 304 * DG + (min - m0) / 12;
    h_lab(K, k, t, 'HOURS', [N[0] + .15 * Math.sin(ha), N[1] + .15 * Math.cos(ha), .268], 7.36, 8.3, -225, -330);
  } };
window.SCENES[9] = {
  build(K, k) {
    const o = h_machine.v2(K, k, 10), c = o.c;
    // end caps of the one-metre line: pivot height and bob-centre height, outside the case
    o.caps = K.group(...[c.P[1], c.P[1] - c.SEC].map(y => K.box(.12, .008, .008, 'glow', { color: '#FFD21F', at: [.56, y, -.36], r: 0, cast: false, mat: { power: 1 } })));
    o.world.put(o.caps); return o;
  },
  draw(o, t, d, k, K) {
    const c = o.c, CUT1 = 5.15, CUT2 = 7.4, CUT3 = 8.75, HIT = 11.18, A = t < CUT1, C = t >= CUT3;
    // one clock number: carries on from scene 9, stops a tooth on "caught", ends on scene 1's first frame
    const x = A ? 18.8 + t * (5.85 / CUT1) : 9.5 + t, th = o.th(x), phi = h_phi(x), lev = A ? 1.12 : 1;
    const bob = r => [r * Math.sin(phi), c.P[1] - r * Math.cos(phi), -.335];
    const back = k.prog(t, 12.1, 12.45);
    const fade = A ? 1 - .85 * k.prog(t, .85, 1.2) : C ? .15 + .85 * back : 1;
    const dk = C ? .4 + .6 * back : 1, dark = { third: dk, centre: dk, dw: dk, drum: dk, rP: dk, rW: dk, rT: dk, rN: dk, rD: dk };
    const flash = t < HIT ? 0 : h_key(k, t, [[HIT, 0], [HIT + .03, 1], [HIT + .33, 1], [HIT + .42, .6], [11.74, .6], [11.84, 0]], k.linear);
    const sL = 1 - k.prog(t, 5.2, 5.95), sR = 1 - k.prog(t, 5.25, 6.05), sT = 1 - k.prog(t, 5.6, 6.3);
    const rod = A ? k.clamp((t - 3.5) / .75) : k.clamp((t - 6.4) / .9);
    o.pose({ B: 1, th, phi, L: c.SEC, Lr: c.SEC + .11, lev, fade, dark, flash, rod, run: A ? t - 2.35 : -1,
      off: { caseL: [-2.2 * sL, 0, 0], caseR: [2.2 * sR, 0, 0], caseT: [0, 1.7 * sT, 0] }, on: { caseL: t > 5.2, caseR: t > 5.2, caseT: t > 5.55 } });

    // ---------- camera ----------
    let v;
    if (A) { // travels along the force: weight, gears, catch, bob
      v = h_key(k, t, [[0, [0, 1.75, 1.15, .5, .1, 0]], [.7, [0, 1.72, 1.08, .48, .1, 0]], [1.45, [-.12, 1.29, .55, .45, .1, 0]], [2, [-.11, 1.3, .52, .42, .1, 0]], [2.45, [0, 1.735, .58, .5, .1, 0]], [2.8, [0, 1.76, .57, .47, .1, 0]],
        [3.12, [0, 2.15, .36, .28, .08, .1]], [3.6, [0, 2.155, .345, .22, .08, .1]], [4.2, [0, .8, .42, .04, .08, -.36]], [CUT1, [0, .8, .4, .04, .08, -.36]]], k.inOut).slice();
      v[0] += .5 * c.SEC * Math.sin(phi) * k.prog(t, 3.6, 4.2);
    } else if (t < CUT2) v = h_key(k, t, [[CUT1, [.03, 1.42, 2.1, .3, .1, 0]], [CUT2, [.05, 1.42, 2.02, .2, .1, 0]]], k.linear);
    else if (!C) v = h_key(k, t, [[CUT2, [0, .62, 1.28, .38, .1, 0]], [CUT3, [0, .64, 1.16, .3, .1, 0]]], k.linear);
    else { // up the rod to the catch, hold, then back to the opening view
      v = h_key(k, t, [[CUT3, [.05, .9, .5, .08, .08, -.3]], [9.85, [0, 2.15, .355, .07, .06, .1]], [11.75, [0, 2.15, .34, .05, .06, .1]], [d, c.OPEN]], k.inOut).slice();
      const u = t - HIT; if (u > 0 && t < 11.75) { const e = Math.exp(-u * 9); v[1] += .02 * v[2] * e * Math.sin(u * 50); v[2] *= 1 - .02 * e * Math.min(1, u * 30); }
    }
    h_cam(K, k, t, [[0, v]]);

    // ---------- arrows and labels ----------
    if (t > 1.6 && t < 2.15) K.arrow([-.245, lev + .3, .04], [-.245, lev + .05, .04], k.prog(t, 1.65, 2), '#FFD21F', 13);
    h_lab(K, k, t, 'WEIGHT', [-.1, lev + .18, .08], 1.35, 1.95, 270, -70);
    h_lab(K, k, t, 'CATCH', [.05, 2.278, .118], 3.12, 3.5, 170, -230);
    if (t < CUT1) h_lab(K, k, t, 'PENDULUM', bob(c.SEC + .06), 4.15, 4.85, 0, 150);
    const m = k.prog(t, 6.3, 6.6); o.caps.visible = t > 6.3 && t < CUT2;
    if (o.caps.visible) { o.dim([.56, c.P[1], -.36], [.56, c.P[1] - c.SEC, -.36], m, 9); h_lab(K, k, t, '1 METRE', [.56, 1.2, -.36], 6.4, 7.8, 70, 0); }
    if (t > 7.55 && t < CUT3) K.arrow([-.145, .95, .04], [-.145, .38, .04], k.prog(t, 7.6, 8.35), '#FFD21F');
    // the label rides on the very tooth that is about to be stopped
    const a = h_PI / 4 + 21 * h_STEP - th;
    h_lab(K, k, t, 'ONE TOOTH', [c.W[0] + .102 * Math.cos(a), c.W[1] + .102 * Math.sin(a), .127], 10.35, 11.7, 50, 330);
  } };