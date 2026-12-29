const h_P = .17, h_TOP = 1.845, h_MID = 1.165, h_LOW = .485, h_U = .14, h_SX = .161;
const h_STEEL = '#b9c0c9', h_BRASS = '#e0a93a', h_DARK = '#4b515c', h_RED = '#e0101c', h_COPPER = '#cf7440', h_WOOD = '#d9ab72', h_DENIM = '#1f3766';
const h_REST = [.42, .052, .55, .9];
const h_sm = x => { const q = Math.min(1, Math.max(0, x)); return q * q * (3 - 2 * q); };
// keyframes [[time, value], ...]: the value at time t, whatever order the frames are drawn in
const h_key = (t, a) => { if (t <= a[0][0]) return a[0][1]; for (let i = 0; i < a.length - 1; i++) if (t < a[i + 1][0]) return a[i][1] + (a[i + 1][1] - a[i][1]) * h_sm((t - a[i][0]) / (a[i + 1][0] - a[i][0])); return a[a.length - 1][1]; };
// distance of a tooth from the middle line, from its height u above the slider's centre and the sideways pull p
const h_x = (u, p) => u <= .2 ? .05 + .12 * h_sm((u + .15) / .35) : .17 + (.12 + .28 * p) * (1 - Math.exp(-(u - .2) / .5));
const h_wall = u => h_x(u, 1) + .097;
const h_post = p => .86 + .12 * p;
const h_bulge = (x, p) => { const X = h_post(p), q = Math.min(1, Math.max(0, (x - .42) / (X - .42))); return -.09 * Math.max(0, 1 - p) * Math.sin(Math.PI * q); };
const h_lift = a => .13 * Math.sin(Math.min(Math.PI, Math.max(0, a)));
const h_swing = (t, t0, a) => t < t0 ? 0 : a * Math.abs(Math.sin((t - t0) * 7)) * Math.exp(-(t - t0) * 1.6);
const h_bx = (s, x0, u0, z0, x1, u1, z1) => [[x0, s + u0, z0], [x1, s + u1, z1]];
const h_FULL = [[-1.1, 0, -.3], [1.1, 2.46, .3]];
const h_OPEN = { on: h_bx(h_TOP, -.55, -.42, -.2, .6, .6, .4), fill: .9, yaw: 36, pitch: 8 };
const h_US = [.30, .25, .2, .15, .1, .05, 0, -.05, -.1, -.15, -.34];

// slider body: front plate sawn through the spike hole, back plate, side walls, wedge
const h_body = (K, nc, nr) => {
  const g = K.group(), fr = K.group(), bk = K.group();
  const outL = h_US.map(u => [-(h_wall(u) + .045), u]), inL = h_US.map(u => [-h_wall(u), u]);
  const mir = a => a.map(p => [-p[0], p[1]]);
  const notch = Array.from({ length: 13 }, (_, i) => { const a = -Math.PI / 2 - Math.PI * i / 12; return [h_SX + .052 * Math.cos(a), nc + nr * Math.sin(a)]; });
  const front = [...outL, [h_SX, -.34], ...notch, [h_SX, .30]];
  const back = [...outL, ...mir(outL).reverse()];
  const fl = [...outL, ...inL.slice().reverse()], flR = mir(fl);
  const steel = { color: h_STEEL, bevel: .004 };
  fr.add(K.slab(front, .052, 'steel', { ...steel, at: [0, 0, .175] }), K.slab(fl, .072, 'steel', { ...steel, at: [0, 0, .11] }));
  const lowH = nc - nr + .34, upH = .30 - nc - nr;
  fr.add(K.box(.004, lowH, .058, 'matte', { color: K.CUT, r: 0, at: [.1675, -.34 + lowH / 2, .175] }), K.box(.004, upH, .058, 'matte', { color: K.CUT, r: 0, at: [.1675, .30 - upH / 2, .175] }));
  const rim = K.ring(.052, .006, 'matte', { color: K.CUT, arc: Math.PI, rot: [0, 0, Math.PI / 2], at: [h_SX, nc, .206] }); rim.scale.x = nr / .052; fr.add(rim);
  bk.add(K.slab(back, .052, 'steel', { ...steel, at: [0, 0, -.175] }), K.slab(fl, .072, 'steel', { ...steel, at: [0, 0, -.11] }), K.slab(flR, .072, 'steel', { ...steel, at: [0, 0, -.11] }));
  const wu = [.28, .2, .14, .08, .03], wl = wu.map(u => [-(h_x(u, 0) - .101), u]);
  g.add(K.slab([...wl, ...mir(wl).reverse()], .3, 'steel', { color: '#8f98a5', bevel: .004 }), fr, bk);
  return { g, fr, bk };
};

// copper tab, hung from its hinge at the group's origin
const h_tab = (K, sy) => {
  const body = K.slab([[-.07, 0], [.07, 0], [.08, -.1 * sy], [.08, -.36 * sy], [.05, -.42 * sy], [-.05, -.42 * sy], [-.08, -.36 * sy], [-.08, -.1 * sy]], .026, 'steel', { color: h_COPPER, bevel: .005, at: [-.11, 0, 0], holes: [[[-.04, -.23 * sy], [-.04, -.35 * sy], [.04, -.35 * sy], [.04, -.23 * sy]]] });
  return K.group(body, K.cyl(.042, .042, .165, 'steel', { color: h_COPPER, rot: [0, 0, Math.PI / 2], at: [-.11, 0, 0] }));
};

const h_tooth = K => K.box(.17, .07, .18, 'metal', { color: h_BRASS, r: .016 });

// the second slider: the red prong is fixed to its tab and curves round the hinge
const h_pair = K => {
  const g = K.group(), Y = .8, b = h_body(K, .115, .075), R = .381, tab = h_tab(K, 1.25);
  b.g.position.y = Y;
  b.fr.add(K.box(.3, .33, .03, 'steel', { color: '#9aa3af', r: .008, at: [-.1, .345, .223] }));
  for (const x of [-.225, .005]) b.fr.add(K.box(.02, .09, .09, 'steel', { color: '#9aa3af', r: .006, at: [x, .455, .255] }));
  b.fr.add(K.cyl(.018, .018, .26, 'metal', { color: h_BRASS, rot: [0, 0, Math.PI / 2], at: [-.11, .455, .265] }));
  const pts = Array.from({ length: 9 }, (_, i) => { const f = .664 * i / 8; return [h_SX, -R * Math.cos(f), -R * Math.sin(f)]; });
  tab.add(K.box(.3, .05, .034, 'steel', { color: h_COPPER, r: .008, at: [.035, -R, 0] }), K.tube(pts, .02, 'glow', { color: h_RED, seg: 24, mat: { power: .5 } }), K.ball(.02, 'glow', { color: h_RED, mat: { power: .5 }, at: pts[8] }));
  tab.position.set(0, .455, .265); b.fr.add(tab);
  const tooth = h_tooth(K);
  g.add(b.g,
    K.many(8, tooth, i => { const u = .055 + (i - 4) * h_P; return { at: [h_x(u, 0), Y + u, 0] }; }),
    K.many(8, tooth, i => { const u = .14 + (i - 4) * h_P; return { at: [-h_x(u, 0), Y + u, 0] }; }),
    K.many(34, K.box(1, 1, 1, 'cloth', { color: h_DENIM, r: 0 }), i => { const s = i % 2 ? 1 : -1, u = -.68 + Math.floor(i / 2) * .085, a = h_x(u, 0) + .03, e = .52; return { at: [s * (a + e) / 2, Y + u, 0], s: [e - a, .086, .024] }; }));
  for (const s of [-1, 1]) g.add(K.box(.09, 1.5, .12, 'wood', { color: h_WOOD, r: .01, at: [s * .54, .79, -.075] }), K.box(.08, 1.42, .025, 'wood', { color: h_WOOD, r: .006, at: [s * .54, .8, .026] }), K.box(.16, .05, .5, 'wood', { color: h_WOOD, r: .01, at: [s * .54, .025, -.05] }));
  g.add(K.box(1.15, .07, .06, 'wood', { color: h_WOOD, r: .01, at: [0, .09, -.25] }), K.box(1.15, .07, .06, 'wood', { color: h_WOOD, r: .01, at: [0, 1.5, -.165] }));
  for (const s of [-1, 1]) g.add(K.box(.07, .07, .12, 'wood', { color: h_WOOD, r: .008, at: [s * .54, .09, -.18] }));
  g.scale.setScalar(.8);
  return { g, tab };
};

// bench clamp: two stands, each with a carriage that rides on its post
const h_clamp = K => {
  const col = '#2f9a8c', cf = K.group(), cb = K.group(), carF = K.group(), carB = K.group();
  cf.add(K.cyl(.04, .04, 1.9, 'steel', { color: '#d5d9de', at: [-1.3, .95, .53] }), K.box(.34, .07, .4, 'paint', { color: col, at: [-1.3, .035, .53] }));
  carF.add(K.box(.13, .16, .13, 'paint', { color: col, at: [-1.3, -.17, .53] }), K.box(1.44, .07, .06, 'paint', { color: col, r: .012, at: [-.59, -.17, .53] }), K.box(.06, .46, .06, 'paint', { color: col, r: .012, at: [-.272, .03, .53] }), K.box(.05, .12, .3, 'steel', { color: '#8c97a6', r: .008, at: [-.272, .2, .36] }), K.box(.1, .15, .3, 'steel', { color: '#8c97a6', r: .008, at: [.08, -.17, .36] }));
  cb.add(K.cyl(.04, .04, 1.9, 'steel', { color: '#d5d9de', at: [0, .95, -.95] }), K.box(.34, .07, .4, 'paint', { color: col, at: [0, .035, -.95] }));
  carB.add(K.box(.13, .16, .13, 'paint', { color: col, at: [0, 0, -.95] }), K.box(.09, .09, .66, 'paint', { color: col, r: .012, at: [0, 0, -.59] }), K.box(.34, .3, .05, 'steel', { color: '#8c97a6', r: .008, at: [0, 0, -.236] }));
  cf.add(carF); cb.add(carB);
  return { cf, cb, carF, carB };
};

const h_machine = (K, k, stage) => {
  const w = K.bench(), o = { world: w }, wood = { color: h_WOOD, r: .012 };
  w.put(K.lamp('#ffe6c8', 7, [2.3, 2.5, 2.3], 9));
  // fixed part of the frame
  for (const y of [.12, 2.38]) w.put(K.box(2.3, .12, .12, 'wood', { ...wood, at: [0, y, -.3] }));
  for (const s of [-1, 1]) w.put(K.box(.1, 2.4, .1, 'wood', { ...wood, at: [s * .7, 1.24, -.41] }), K.box(.16, .07, 1, 'wood', { ...wood, at: [s * .7, .035, -.15] }));
  w.put(K.box(.3, .066, .2, 'metal', { color: h_BRASS, r: .014, at: [0, .036, 0] }));
  // the two uprights that slide outward
  o.posts = [-1, 1].map(() => { const g = K.group(K.box(.14, 2.38, .2, 'wood', { ...wood, at: [0, 1.27, -.135] }), K.box(.11, 2.3, .03, 'wood', { ...wood, r: .008, at: [0, 1.25, .029] }), K.many(6, K.cyl(.022, .022, .014, 'metal', { color: h_BRASS, rot: [Math.PI / 2, 0, 0] }), i => ({ at: [0, .22 + i * .412, .048], rot: [Math.PI / 2, 0, 0] }))); w.put(g); return g; });
  const tooth = h_tooth(K);
  o.R = K.many(14, tooth, () => ({ s: 1 })); o.L = K.many(14, tooth, () => ({ s: 1 }));
  o.den = K.many(392, K.box(1, 1, 1, 'cloth', { color: h_DENIM, r: 0 }), () => ({ s: 0 }));
  o.stitch = K.many(156, K.box(.01, .036, .006, 'matte', { color: '#e39a42', r: 0 }), () => ({ s: 0 }));
  w.put(o.R, o.L, o.den, o.stitch);
  o.marks = [0, 1].map(() => { const m = K.box(.15, .018, .006, 'matte', { color: '#ffffff', r: 0 }); w.put(m); return m; });
  // slider
  const b = h_body(K, h_U, .052); o.sl = b.g; o.fr = b.fr; o.bk = b.bk; w.put(o.sl);
  for (const x of [-.225, .062]) o.fr.add(K.box(.018, .08, .09, 'steel', { color: '#9aa3af', r: .006, at: [x, h_U, .25] }));
  o.fr.add(K.cyl(.018, .018, .32, 'metal', { color: h_BRASS, rot: [0, 0, Math.PI / 2], at: [-.082, h_U, .265] }));
  o.tab = h_tab(K, 1); o.tab.position.set(0, h_U, .265); o.fr.add(o.tab);
  const cam = []; for (let i = 0; i <= 12; i++) { const a = Math.PI * i / 12; cam.push([.042 * Math.cos(a), .042 * Math.sin(a)]); } for (let i = 0; i <= 12; i++) { const a = Math.PI + Math.PI * i / 12; cam.push([.042 * Math.cos(a), -.13 + .042 * Math.sin(a)]); }
  o.tab.add(K.slab(cam, .036, 'steel', { color: h_COPPER, bevel: .003, rot: [0, -Math.PI / 2, 0], at: [.013, 0, 0] }));
  // thin outline of where the plates used to be
  const line = (sx, sy, x, y, z) => K.box(sx, sy, .007, 'glow', { color: '#fff3b0', r: 0, cast: false, mat: { power: 1.1 }, at: [x, y, z] });
  o.ghost = K.group(line(.545, .007, -.11, .312, .209), line(.77, .007, 0, .312, -.209), line(.007, .4, .178, -.13, .209)); o.sl.add(o.ghost);
  // red spike, lying along z
  const red = { color: h_RED, mat: { power: .5 } };
  o.spk = K.group(K.lathe([[0, .01], [.02, .012], [.043, .05], [.043, .29], [0, .291]], 'glow', { ...red, rot: [Math.PI / 2, 0, 0] }), K.cyl(.049, .049, .055, 'glow', { ...red, rot: [Math.PI / 2, 0, 0], at: [0, 0, .3175] })); w.put(o.spk);
  // steel arm that hooks over the hinged end of the tab
  const arm = { color: '#eef2f6', r: .006 };
  o.arm = K.group(K.box(.11, .03, .03, 'steel', { ...arm, at: [.05, h_U, .325] }), K.box(.042, .26, .03, 'steel', { ...arm, at: [.013, .11, .325] }), K.box(.042, .02, .085, 'steel', { ...arm, at: [.013, .255, .2975] }), K.ring(.06, .011, 'steel', { color: '#eef2f6', at: [h_SX, h_U, .325] })); w.put(o.arm);
  // yellow leaf spring on two small pillars
  o.leaf = K.many(14, K.box(.058, .0205, .011, 'paint', { color: '#ffd21f', r: .002 }), () => ({ s: 0 }));
  o.spring = K.group(o.leaf); for (const u of [0, .28]) o.spring.add(K.cyl(.014, .014, .136, 'steel', { color: '#d5d9de', rot: [Math.PI / 2, 0, 0], at: [.09, u, .272] }), K.cyl(.02, .02, .012, 'metal', { color: h_BRASS, rot: [Math.PI / 2, 0, 0], at: [.09, u, .353] })); w.put(o.spring);
  // steel cap, a real shell
  const cp = { color: '#a4adb9', r: .008 };
  o.cap = K.group(K.box(.495, .345, .022, 'steel', { ...cp, at: [-.0025, .1425, .374] }), K.box(.495, .018, .17, 'steel', { ...cp, at: [-.0025, .306, .295] }), K.box(.016, .345, .17, 'steel', { ...cp, at: [-.242, .1425, .295] }), K.box(.016, .345, .17, 'steel', { ...cp, at: [.237, .1425, .295] }), K.box(.36, .2, .012, 'steel', { color: '#c3cad3', r: .005, at: [-.0025, .1425, .387] })); w.put(o.cap);
  if (stage === 'clamp') { o.clamp = h_clamp(K); w.put(o.clamp.cf, o.clamp.cb); }
  if (stage === 'pair') { o.pair = h_pair(K); w.put(o.pair.g); }
  return o;
};

// everything that moves, from one small state: s slider height, pull 0..1, tab angle, out = how far the spike is drawn out, pinch 0..1
const h_pose = (o, q) => {
  const s = q.s, p = q.pull || 0, out = q.out || 0, pi = (q.pinch || 0) * .05, X = h_post(p);
  o.R.refresh(i => { const y = .2 + i * h_P; return { at: [h_x(y - s, p), y, 0] }; });
  o.L.refresh(i => { const y = .115 + i * h_P; return { at: [-h_x(y - s, p), y, 0] }; });
  o.den.refresh(i => { const sd = i % 2 ? 1 : -1, n = Math.floor(i / 2), c = n % 7, y = .06 + (Math.floor(n / 7) + .5) * .085, a = h_x(y - s, p) + .03, x1 = a + (X - a) * c / 7, x2 = a + (X - a) * (c + 1) / 7, z1 = h_bulge(x1, p), z2 = h_bulge(x2, p); return { at: [sd * (x1 + x2) / 2, y, (z1 + z2) / 2], rot: [0, -sd * Math.atan2(z2 - z1, x2 - x1), 0], s: [Math.hypot(x2 - x1, z2 - z1) + .003, .0855, .024] }; });
  o.stitch.refresh(i => { const sd = i % 2 ? 1 : -1, n = Math.floor(i / 2), y = .1 + Math.floor(n / 2) * .06, a = h_x(y - s, p) + .03, x = a + (X - a) * (n % 2 ? .5 : .44); return { at: [sd * x, y, h_bulge(x, p) + .017] }; });
  o.posts[0].position.x = -X; o.posts[1].position.x = X;
  o.marks.forEach((m, i) => { const y = q.marks && q.marks[i]; m.visible = !!y; m.position.set(-.5, y || 0, h_bulge(.5, p) + .022); });
  o.sl.position.set(0, s, 0); o.fr.position.z = -pi; o.bk.position.z = pi; o.tab.rotation.x = -(q.tab || 0); o.ghost.visible = !!q.ghost;
  if (q.spikeAt) { o.spk.position.set(q.spikeAt[0], q.spikeAt[1], q.spikeAt[2]); o.spk.rotation.y = q.spikeAt[3] || 0; } else { o.spk.position.set(h_SX, s + h_U, out); o.spk.rotation.y = 0; }
  const seat = (g, v, z) => { g.visible = !!v; const f = Array.isArray(v) ? v : [0, 0, 0]; g.position.set(f[0], s + f[1], z + f[2]); };
  seat(o.arm, q.arm, out); seat(o.spring, q.spring, 0); seat(o.cap, q.cap, 0);
  const bow = q.bow === undefined ? out : q.bow;
  o.leaf.refresh(i => { const v = -1 + (i + .5) / 7, m = -bow * .5 * Math.PI * Math.sin(Math.PI * v) / .14; return { at: [.09, h_U + .14 * v, .347 + bow * (.5 + .5 * Math.cos(Math.PI * v))], rot: [Math.atan(m), 0, 0], s: [1, Math.sqrt(1 + m * m), 1] }; });
};

// arrows beside the frame while it pulls
const h_tug = (K, p) => { if (p > .05) for (const s of [-1, 1]) K.arrow([s * 1.1, 1.3, .1], [s * 1.32, 1.3, .1], Math.min(1, p), '#ffd21f', 14); };

window.SFX = [[4, 2.4, 'tick'], [5, 1.2, 'tick'], [6, 1.25, 'pop'], [6, 3.05, 'tick'], [7, 2.55, 'pop'], [7, 9.1, 'ding']];

window.SCENES = [
  // 1: the finished zip, tugged again and again, and the slider stays
  { build(K, k) { const o = h_machine(K, k, 'full'); o.sweep = K.lamp('#fff0cf', 1.6, [.5, 1.9, .8], 3); o.world.put(o.sweep); return o; },
    draw(o, t, d, k, K) {
      const pull = .75 * Math.pow(Math.sin(Math.PI * 4 * t / d), 2);
      h_pose(o, { s: h_TOP - .007 * Math.min(1, pull * 1.6), pull, tab: 0, out: 0, arm: true, spring: true, cap: true });
      const mid = t >= 2.8 && t < 5.9;
      o.sweep.position.set(.45, mid ? k.lerp(1.5, .7, (t - 2.8) / 3.1) : 1.95 + .1 * Math.sin(t * 2), .7);
      if (t < 2.8) {
        K.fit(h_OPEN, { on: h_bx(h_TOP, -.28, -.185, -.1, .44, .415, .3), fill: .92, yaw: 43, pitch: 7 }, k.prog(t, 0, 2.8), {});
        K.label('SPIKE', [.2, h_TOP + h_U, .12], { p: k.prog(t, 1.5, 1.8), dx: 190, dy: 210 });
      } else if (mid) {
        K.fit({ on: [[-.18, 1.1, -.09], [.18, 1.4, .1]], fill: .95, yaw: -8, pitch: -4 }, { on: [[-.18, .74, -.09], [.18, 1.04, .1]], fill: .95, yaw: 9, pitch: -2 }, (t - 2.8) / 3.1, {});
        K.label('TEETH', [.12, 1.05, .09], { p: k.prog(t, 3.5, 3.8), dx: 230, dy: -150 });
      } else K.fit({ on: h_bx(h_TOP, -.02, -.02, -.05, .34, .30, .22), fill: .9, yaw: 50, pitch: 10 }, { on: h_bx(h_TOP, .02, .02, -.04, .31, .26, .2), fill: .95, yaw: 43, pitch: 5 }, (t - 5.9) / (d - 5.9), {});
    } },

  // 2: without the spike the pulled teeth shove the slider down
  { build(K, k) { return h_machine(K, k, 'bare'); },
    draw(o, t, d, k, K) {
      const s = h_key(t, [[.95, h_TOP], [1.38, h_MID], [1.44, h_MID], [1.9, h_TOP], [5.25, h_TOP], [5.42, h_TOP - h_P], [5.8, h_TOP - h_P], [6, h_TOP - 3 * h_P], [6.3, h_TOP - 3 * h_P], [6.55, h_TOP - 5 * h_P], [6.75, h_TOP - 5 * h_P], [7.4, h_LOW]]);
      const pull = h_key(t, [[2.45, 0], [3.4, .6], [4.2, .6], [4.65, 1]]) + (t > 7.4 ? .05 * Math.sin((t - 7.4) * 6) * Math.exp(-(t - 7.4) * .8) : 0);
      const tab = h_key(t, [[.75, 0], [.95, 1], [1.38, 1], [1.5, 2], [1.88, 2], [2.15, 0]]) + h_swing(t, 5.3, .22) + h_swing(t, 7.3, .3);
      const off = [-1.3 * k.prog(t, .4, 1), .45 * k.prog(t, .35, 1), .55 * k.prog(t, .08, .55)], on = t < 1 ? off : false;
      const dn = k.prog(t, .95, 1.5), z = .62 * k.prog(t, .35, .95), sy = h_TOP + h_U;
      h_pose(o, { s, pull, tab, out: 0, bow: 0, arm: on, spring: on, cap: on, spikeAt: [k.lerp(h_SX, h_REST[0], dn), k.lerp(sy, h_REST[1], dn), k.lerp(z, h_REST[2], dn), h_REST[3] * dn], marks: t > 2.2 ? [h_TOP + .3] : null });
      if (t < 1) K.fit({ on: h_bx(h_TOP, -.42, -.36, -.2, .4, .34, .4), fill: .9, yaw: -30, pitch: 10 }, { on: h_bx(h_TOP, -.4, -.34, -.2, .4, .36, .45), fill: .92, yaw: -22, pitch: 12 }, t, {});
      else if (t < 2.45) K.fit({ on: h_FULL, fill: .95, yaw: 4, pitch: 7 }, { on: h_FULL, fill: 1, yaw: -4, pitch: 6 }, (t - 1) / 1.45, {});
      else if (t < 6.05) {
        K.fit({ on: h_bx(h_TOP, -.52, -.12, -.1, .52, .56, .25), fill: .92, yaw: -8, pitch: 14 }, { on: h_bx(h_TOP, -.45, -.14, -.1, .45, .5, .25), fill: .96, yaw: 7, pitch: 9 }, (t - 2.45) / 3.6, {});
        if (t < 4.15) for (const q of [-1, 1]) K.arrow([q * .42, 2.3, .08], [q * .62, 2.3, .08], k.prog(t, 2.6, 3.2), '#ffd21f', 14);
        K.label('TEETH PUSH', [h_x(.25, pull) + .085, s + .25, .05], { p: k.prog(t, 4.5, 4.8), dx: 60, dy: 300 });
      } else {
        K.fit({ on: h_FULL, fill: .94, yaw: 24, pitch: 1 }, { on: h_FULL, fill: 1.02, yaw: 14, pitch: 3 }, (t - 6.05) / (d - 6.05), {});
        h_tug(K, t < 8 ? 1 : 0);
      }
    } },

  // 3: squeezing the slider: too little slips, too much sticks
  { build(K, k) { return h_machine(K, k, 'clamp'); },
    draw(o, t, d, k, K) {
      const A = h_MID + 2 * h_P, strain = t > 5.05 ? Math.pow(Math.abs(Math.sin((t - 5.05) * 6.5)), .6) * Math.min(1, (t - 5.05) * 3) : 0;
      const s = h_key(t, [[.04, h_LOW], [.4, A], [2.2, A], [2.36, A - h_P], [2.52, A - h_P], [2.68, h_MID]]) + .02 * strain;
      const pull = h_key(t, [[0, 1], [.35, 0], [1.75, 0], [2.1, 1], [2.8, 1], [3.1, 0], [4, 0], [4.18, 1], [4.55, 1], [4.85, .25]]);
      const pinch = h_key(t, [[.8, 0], [1.1, .5], [3.45, .5], [3.75, 1]]);
      const tab = h_key(t, [[0, 0], [.08, 1.9], [.36, 1.9], [.52, 0], [4.7, 0], [5.1, 2.35]]) + .12 * strain + h_swing(t, 2.25, .15) * (t < 4.7 ? 1 : 0);
      h_pose(o, { s, pull, tab, pinch, out: 0, bow: 0, arm: false, spring: false, cap: false, spikeAt: h_REST, ghost: t > .6 && t < 4.65, marks: [A + .3, h_MID + .3] });
      const c = o.clamp, ax = h_key(t, [[0, -1.6], [.48, 0], [1.5, 0], [2, -2.6], [2.8, -2.6], [3.18, 0], [4, 0], [4.5, -2.6]]), az = h_key(t, [[.48, .6], [.8, 0], [1.2, 0], [1.5, .6], [3.18, .6], [3.45, 0], [3.8, 0], [4, .6]]), y = h_key(t, [[2.1, A], [2.75, h_MID]]);
      c.cf.position.set(ax, 0, az - pinch * .05); c.cb.position.set(ax, 0, -az + pinch * .05); c.carF.position.y = y; c.carB.position.y = y;
      if (t < .55) K.fit({ on: h_FULL, fill: .95, yaw: 10, pitch: 5 }, { on: h_FULL, fill: 1.05, yaw: 2, pitch: 8 }, t / .55, {});
      else if (t < 1.7) {
        K.fit({ on: h_bx(A, -.4, -.3, -.22, .4, .34, .3), fill: .9, yaw: -32, pitch: 40 }, { on: h_bx(A, -.38, -.2, -.22, .38, .34, .28), fill: .95, yaw: -22, pitch: 44 }, (t - .55) / 1.15, {});
        K.label('GAP', [-.27, A + .3, .12 - pinch * .02], { p: k.prog(t, .6, .8), dx: -170, dy: -170 });
      } else if (t < 3.15) {
        K.fit({ on: h_bx(h_MID, -.6, -.35, -.15, .6, .72, .25), fill: .95, yaw: -3, pitch: 6 }, { on: h_bx(h_MID, -.56, -.35, -.15, .56, .7, .25), fill: 1, yaw: 8, pitch: 5 }, (t - 1.7) / 1.45, {});
        K.label('SLIPS', [.25, s + .1, .1], { p: k.prog(t, 2.25, 2.4), dx: 210, dy: 190 });
      } else if (t < 4.65) K.fit({ on: h_bx(h_MID, -.12, -.2, -.18, .36, .34, .25), fill: .95, yaw: 52, pitch: 20 }, { on: h_bx(h_MID, -.1, -.18, -.16, .36, .33, .24), fill: 1, yaw: 44, pitch: 15 }, (t - 3.15) / 1.5, {});
      else {
        K.fit({ on: h_FULL, fill: .96, yaw: 26, pitch: 6 }, { on: h_FULL, fill: 1.05, yaw: 17, pitch: 4 }, (t - 4.65) / (d - 4.65), {});
        K.label('STUCK', [.26, h_MID + .1, .1], { p: k.prog(t, 5.9, 6.1), dx: 250, dy: 120 });
      }
    } },

  // 4: the spike goes back between two teeth: nothing slips, but nothing opens either
  { build(K, k) { return h_machine(K, k, 'spike'); },
    draw(o, t, d, k, K) {
      const end = t > 9.7 ? Math.pow(Math.sin(Math.PI * 2 * (t - 9.7) / (d - 9.7)), 2) : 0;
      const pull = h_key(t, [[0, .25], [.4, 0], [4.2, 0], [4.45, 1], [4.8, 1], [4.98, .55], [5.2, 1], [5.5, 1], [5.8, 0]]) + .9 * end;
      const push = t > 6.4 ? Math.pow(Math.abs(Math.sin((t - 6.4) * 2.6)), .5) * Math.min(1, (t - 6.4) * 4) : 0;
      const s = h_key(t, [[.9, h_MID], [1.35, h_TOP]]) - .007 * Math.max(Math.min(1, pull * 1.5) * (t > 3 ? 1 : 0), push);
      const tab = h_key(t, [[0, 2.35], [1.3, 2], [1.55, 0], [5.95, 0], [6.4, 1.05]]) - .13 * push;
      const up = k.prog(t, .45, 1.4), z = h_key(t, [[1.5, .62], [2.4, 0]]);
      h_pose(o, { s, pull, tab, pinch: h_key(t, [[.4, 1], [.88, 0]]), out: 0, bow: 0, arm: false, spring: false, cap: false, ghost: t < 1.3, marks: t > 3.9 ? [h_TOP + .3] : null,
        spikeAt: t < 2.4 ? [k.lerp(h_REST[0], h_SX, up), k.lerp(h_REST[1], h_TOP + h_U, up), t < 1.5 ? k.lerp(h_REST[2], .62, up) : z, h_REST[3] * (1 - up)] : null });
      if (t < 1.5) K.fit({ on: h_bx(h_MID, -.42, -.36, -.22, .42, .36, .35), fill: .9, yaw: -32, pitch: 24 }, { on: h_bx(h_TOP, -.42, -.36, -.22, .42, .36, .35), fill: .9, yaw: -24, pitch: 14 }, h_key(t, [[.8, 0], [1.4, 1]]), {});
      else if (t < 4) {
        K.fit({ on: h_bx(h_TOP, -.04, -.03, -.06, .36, .31, .32), fill: .9, yaw: 54, pitch: 12 }, { on: h_bx(h_TOP, .02, .01, -.04, .31, .27, .2), fill: .98, yaw: 42, pitch: 6 }, k.prog(t, 1.5, 4, h_sm), {});
        K.label('SPIKE', [.2, h_TOP + h_U, .13], { p: k.prog(t, 2.6, 2.9), dx: 200, dy: 230 });
      } else if (t < 5.85) {
        K.fit({ on: h_FULL, fill: .95, yaw: -7, pitch: 5 }, { on: h_FULL, fill: 1.02, yaw: 3, pitch: 5 }, (t - 4) / 1.85, {});
        h_tug(K, pull);
      } else if (t < 9.7) {
        K.fit({ on: h_bx(h_TOP, -.36, -.34, -.15, .42, .36, .5), fill: .92, yaw: 38, pitch: 9 }, { on: h_bx(h_TOP, -.02, -.06, -.05, .34, .28, .24), fill: .95, yaw: 47, pitch: 13 }, h_key(t, [[5.85, 0], [6.7, .12], [8, .85], [9.7, 1]]), {});
        K.label('BLOCKED', [.2, 1.9, .092], { p: k.prog(t, 6.6, 6.9), dx: 130, dy: 250 });
      } else K.fit({ on: h_FULL, fill: .96, yaw: 20, pitch: 8 }, { on: h_FULL, fill: 1.02, yaw: -8, pitch: 5 }, (t - 9.7) / (d - 9.7), {});
    } },

  // 5: the tab draws the spike out, but nothing pushes it back
  { build(K, k) { return h_machine(K, k, 'arm'); },
    draw(o, t, d, k, K) {
      const s = h_key(t, [[4.15, h_TOP], [4.65, h_MID - h_P], [4.76, h_MID - h_P], [5.25, h_TOP], [9.35, h_TOP], [9.48, h_TOP - h_P], [9.62, h_TOP - h_P], [9.8, h_TOP - 3 * h_P], [9.9, h_TOP - 3 * h_P], [10.5, h_LOW]]);
      const base = h_key(t, [[0, .98], [.3, 0], [2.1, 0], [3.6, 1.5], [4, 1.5], [4.15, 1], [4.65, 1], [4.78, 2], [5.25, 2], [5.6, 1.6], [6.4, 0]]);
      const tab = base + h_swing(t, 6.4, .16) + h_swing(t, 9.4, .2);
      const pull = h_key(t, [[8.95, 0], [9.35, 1]]) + (t > 10.5 ? .05 * Math.sin((t - 10.5) * 7) : 0);
      const out = t < 2.1 ? 0 : t < 3.6 ? h_lift(base) : h_lift(1.5);
      const a = 1 - k.prog(t, .15, 1.2, h_sm);
      h_pose(o, { s, pull, tab, out, bow: 0, arm: [0, 0, .6 * a], spring: false, cap: false, marks: t > 8.9 ? [h_TOP + .3] : null });
      if (t < 2) {
        K.fit({ on: h_bx(h_TOP, -.3, -.12, .1, .3, .36, .5), fill: .9, yaw: -34, pitch: 18 }, { on: h_bx(h_TOP, -.22, -.06, .12, .26, .32, .4), fill: .95, yaw: -24, pitch: 13 }, t / 2, {});
        K.label('ARM', [.05, h_TOP + h_U, .34 + .6 * a], { p: k.prog(t, .5, .75), dx: 190, dy: -230 });
      } else if (t < 4) K.fit({ on: h_bx(h_TOP, -.02, -.02, -.02, .34, .3, .42), fill: .92, yaw: 56, pitch: 9 }, { on: h_bx(h_TOP, .02, .0, -.02, .32, .28, .36), fill: .96, yaw: 47, pitch: 6 }, (t - 2) / 2, {});
      else if (t < 5.4) K.fit({ on: h_FULL, fill: 1.08, yaw: 3, pitch: 7 }, { on: h_FULL, fill: 1.14, yaw: -6, pitch: 6 }, (t - 4) / 1.4, {});
      else if (t < 8.95) {
        K.fit({ on: h_bx(h_TOP, -.26, -.26, -.05, .4, .34, .45), fill: .92, yaw: 42, pitch: -6 }, { on: h_bx(h_TOP, .02, .0, -.03, .32, .28, .26), fill: .98, yaw: 53, pitch: 2 }, h_key(t, [[5.4, 0], [6.5, .2], [7.8, .9], [8.95, 1]]), {});
        K.label('GAP', [.18, h_TOP + h_U, .115], { p: k.prog(t, 7.6, 7.9), dx: 180, dy: 240 });
      } else {
        K.fit({ on: h_FULL, fill: .95, yaw: -24, pitch: 4 }, { on: h_FULL, fill: 1.02, yaw: -14, pitch: 5 }, (t - 8.95) / (d - 8.95), {});
        h_tug(K, pull);
      }
    } },

  // 6: one leaf spring snaps the spike home
  { build(K, k) { return h_machine(K, k, 'spring'); },
    draw(o, t, d, k, K) {
      const pull = h_key(t, [[0, 1], [.35, 0], [4, 0], [4.25, 1], [4.75, 1], [4.93, .5], [5.15, 1]]);
      const s = h_key(t, [[.08, h_LOW], [.55, h_TOP]]) - (t > 3.5 ? .007 * Math.min(1, pull * 1.5) : 0);
      const tab = h_key(t, [[0, 0], [.1, 1.9], [.52, 1.9], [.7, 1.5], [1.95, 1.5], [2.85, .85], [3.05, 0]]);
      const out = t < 1.95 ? h_lift(1.5) : h_lift(tab), a = 1 - k.prog(t, .5, 1.25, h_sm);
      h_pose(o, { s, pull, tab, out, arm: true, spring: t < .3 ? false : [.25 * a, .12 * a, .75 * a], cap: false, marks: t > 3.8 ? [h_TOP + .3] : null });
      if (t < .6) K.fit({ on: h_FULL, fill: .98, yaw: -12, pitch: 5 }, { on: h_FULL, fill: 1.1, yaw: -20, pitch: 8 }, t / .6, {});
      else if (t < 1.9) {
        K.fit({ on: h_bx(h_TOP, -.26, -.1, .1, .32, .38, .5), fill: .92, yaw: -36, pitch: 15 }, { on: h_bx(h_TOP, -.18, -.06, .12, .28, .34, .48), fill: .96, yaw: -27, pitch: 11 }, (t - .6) / 1.3, {});
        K.label('SPRING', [.09 + .25 * a, h_TOP + .2 + .12 * a, .44 + .75 * a], { p: k.prog(t, .9, 1.1), dx: 150, dy: -240 });
      } else if (t < 3.9) K.fit({ on: h_bx(h_TOP, -.02, -.03, -.03, .34, .32, .42), fill: .92, yaw: 55, pitch: 10 }, { on: h_bx(h_TOP, .02, .01, -.04, .31, .27, .22), fill: .98, yaw: 45, pitch: 6 }, k.prog(t, 1.9, 3.7, h_sm), {});
      else {
        K.fit({ on: h_FULL, fill: .95, yaw: 6, pitch: 6 }, { on: h_FULL, fill: 1.04, yaw: -3, pitch: 5 }, (t - 3.9) / (d - 3.9), {});
        h_tug(K, pull);
      }
    } },

  // 7: the simpler slider, then the finished zip again
  { build(K, k) { return h_machine(K, k, 'pair'); },
    draw(o, t, d, k, K) {
      const last = t > 9.2 ? .6 * Math.pow(Math.sin(Math.PI * (t - 9.2) / (d - 9.2)), 2) : 0;
      const pull = h_key(t, [[0, 1], [.4, 0]]) + last;
      const s = h_key(t, [[5.5, h_TOP], [5.95, h_MID - h_P], [6.03, h_MID - h_P], [6.5, h_TOP]]) - .007 * Math.min(1, pull * 1.5);
      const tab = h_key(t, [[3.9, 0], [5, 1.5], [5.35, 1.5], [5.5, 1], [5.95, 1], [6.07, 2], [6.5, 2], [6.62, 1.6], [7, .85], [7.18, 0]]);
      const c = 1 - k.prog(t, 8.2, 9.1, h_sm);
      h_pose(o, { s, pull, tab, out: h_lift(tab), arm: true, spring: true, cap: t >= 7.95 ? [0, .22 * c * c, .9 * c] : false });
      const b = o.pair; b.g.visible = t < 4.4; b.g.position.set(h_key(t, [[0, .75], [.5, 0], [3.1, 0], [4.1, 2.9]]), 0, .92);
      b.tab.rotation.x = -(h_key(t, [[.5, 1.3], [1, 1.12], [1.6, 1.3], [2.25, .55], [2.55, 0]]));
      if (t < 3.6) {
        K.fit({ on: [[-.32, .4, .8], [.36, 1.06, 1.25]], fill: .9, yaw: 36, pitch: 12 }, { on: [[-.18, .5, .85], [.32, .95, 1.16]], fill: .95, yaw: 47, pitch: 9 }, k.prog(t, .4, 3.1, h_sm), {});
        K.label('NO SPRING', [-.02, .97, 1.15], { p: k.prog(t, .5, .8) * (1 - k.prog(t, 1.5, 1.7)), dx: -120, dy: -240 });
      } else if (t < 5.42) K.fit({ on: h_bx(h_TOP, -.36, -.32, -.1, .42, .36, .5), fill: .9, yaw: 40, pitch: -5 }, { on: h_bx(h_TOP, -.26, -.2, -.1, .4, .36, .5), fill: .95, yaw: 50, pitch: 2 }, (t - 3.6) / 1.82, {});
      else if (t < 6.6) K.fit({ on: h_FULL, fill: .97, yaw: -5, pitch: 6 }, { on: h_FULL, fill: 1.04, yaw: 4, pitch: 6 }, (t - 5.42) / 1.18, {});
      else if (t < 7.95) {
        K.fit({ on: h_bx(h_TOP, -.02, -.02, -.03, .34, .31, .4), fill: .92, yaw: 57, pitch: 11 }, { on: h_bx(h_TOP, .02, .01, -.04, .31, .27, .22), fill: .97, yaw: 48, pitch: 7 }, k.prog(t, 6.6, 7.7, h_sm), {});
        K.label('LOCK', [.2, h_TOP + h_U, .12], { p: k.prog(t, 7.2, 7.4), dx: 190, dy: 230 });
      } else K.fit({ on: h_FULL, fill: .97, yaw: 8, pitch: 6 }, h_OPEN, k.prog(t, 8.1, d - .15, h_sm), {});
    } },
];