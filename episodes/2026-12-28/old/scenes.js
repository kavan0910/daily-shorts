const h_PI = Math.PI, h_R = .34, h_B = .348, h_H = .9, h_Y = .82, h_r = .06, h_h = .066, h_Y0 = -.045, h_LU = .2, h_P = .22;
const h_X = [-.4, -.2, 0, .2, .4], h_C = [.08, .02, .11, .04, .09], h_GC = [.08, .02, .11, .075, .09];
const h_L = h_C.map(c => h_R - c);
const h_DARK = '#4b515c', h_STEEL = '#d5d9de', h_BRASS = '#e0a93a', h_BASE = '#2d3138', h_GLOW = '#7df3ff';

// ---- small builders ----
const h_b = (K, x1, x2, y1, y2, z1, z2, color, m = 'metal', r = .008) => K.box(x2 - x1, y2 - y1, z2 - z1, m, { color, at: [(x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2], r });
const h_cut = (K, x1, x2, y1, y2, z = .003) => K.box(x2 - x1, y2 - y1, .006, 'matte', { color: K.CUT, at: [(x1 + x2) / 2, (y1 + y2) / 2, z], r: 0, cast: false });
const h_arc = (r, a0, a1, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [r * Math.cos(a), r * Math.sin(a)]; });
const h_low = (K, L) => K.lathe([[0, 0], [.02, 0], [h_r, .07], [h_r, L - .006], [h_r - .006, L], [0, L]], 'metal', { color: h_BRASS });
const h_up = K => K.lathe([[0, 0], [h_r - .006, 0], [h_r, .006], [h_r, h_LU - .006], [h_r - .006, h_LU], [0, h_LU]], 'metal', { color: h_STEEL });
const h_spr = K => K.spring(.043, .45, 8, .009, 'steel', { color: '#eef1f5' });

// ---- timing helpers ----
const h_cam = (K, t, d, shots, fov = 40) => { let i = 0; while (i < shots.length - 1 && t >= shots[i + 1][0]) i++; const s = shots[i], e = i < shots.length - 1 ? shots[i + 1][0] : d; K.shot(s[1], s[2], s[3], s[4] || null, (t - s[0]) / (e - s[0]), { t, fov }); };
const h_lab = (K, k, s, at, t, a, b, dx, dy) => { if (t >= a && t < b) K.label(s, at, { p: Math.min(k.prog(t, a, a + .3), 1 - k.prog(t, b - .22, b)), dx, dy }); };
const h_rat = (t, a, b) => (t < a || t > b ? 0 : Math.sin(t * 42) * Math.pow(Math.max(0, Math.sin((t - a) * 7)), .5) * Math.min(1, (b - t) * 8));
const h_fall = (k, t, a, len = .45) => 1 - k.in(k.clamp((t - a) / len));
const h_soft = x => 1 - Math.pow(1 - x, 1.5);

// ---- the key: one profile decides both the metal and the pins that ride on it ----
const h_prof = c => { const p = [[-.68, .15], [-.5, .15]]; h_X.forEach((x, i) => { p.push([x - .025, c[i]], [x + .025, c[i]]); if (i < 4) p.push([x + .1, Math.max(c[i], c[i + 1]) + .03]); }); p.push([.47, c[4] + .015], [.558, -.05]); return p; };
const h_yAt = (p, x) => { if (x <= p[0][0]) return .15; for (let i = 1; i < p.length; i++) if (x <= p[i][0]) { const a = p[i - 1], b = p[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return -9; };
const h_lift = (p, x) => { let m = h_Y0; for (let j = -6; j <= 6; j++) { const u = j * .01; m = Math.max(m, h_yAt(p, x + u) - Math.max(0, (Math.abs(u) - .02) * 1.75)); } return m; };
const h_key = (K, c, color, m = 'metal') => {
  const circle = (x, y, r, n) => Array.from({ length: n }, (_, i) => [x + r * Math.cos(i * 2 * h_PI / n), y + r * Math.sin(i * 2 * h_PI / n)]);
  return K.group(
    K.slab([...h_prof(c), [.5, -.2], [-.68, -.2]], .046, m, { color, bevel: .003 }),
    K.box(.06, .4, .07, m, { color, at: [-.652, -.02, 0], r: .012 }),
    K.slab(circle(-.85, -.02, .19, 40), .05, m, { color, bevel: .008, holes: [circle(-.93, -.02, .045, 24).reverse()] }));
};

// a plate with five half-round holes in its sawn front edge
const h_comb = (K, y1, y2, color) => {
  const p = [[-.56, 0]]; h_X.forEach(x => { for (let j = 0; j <= 14; j++) { const a = h_PI - j * h_PI / 14; p.push([x + h_h * Math.cos(a), h_h * Math.sin(a)]); } }); p.push([.6, 0], [.6, .45], [-.56, .45]);
  const g = K.group(K.slab(p, y2 - y1, 'metal', { color, rot: [-h_PI / 2, 0, 0], at: [0, (y1 + y2) / 2, 0], bevel: 0 }));
  const e = [-.56, ...h_X.flatMap(x => [x - h_h, x + h_h]), .6]; for (let i = 0; i < e.length; i += 2) g.add(h_cut(K, e[i], e[i + 1], y1, y2)); return g;
};

// ---- stages 6 and up: the pin tumbler lock, sawn open lengthwise ----
const h_lock = (K, k, w, opt = {}) => {
  const o = {}, m = o.m = K.group(); m.position.y = h_Y;
  // steel block
  o.block = K.group(
    K.slab([[0, -.46], [-.45, -.46], [-.45, h_B], ...h_arc(h_B, h_PI / 2, h_PI * 1.5)], 1.16, 'metal', { color: h_DARK, rot: [0, -h_PI / 2, 0], at: [.02, 0, 0], bevel: 0 }),
    h_comb(K, h_B, h_H, h_DARK), h_cut(K, -.56, .6, -.46, -h_B));
  o.lid = K.group(h_b(K, -.57, .61, h_H, h_H + .06, -.46, 0, '#6a7280'), h_cut(K, -.57, .61, h_H + .002, h_H + .058), ...[-.45, .5].map(x => K.cyl(.045, .045, .035, 'metal', { color: h_STEEL, at: [x, h_H + .075, -.24], seg: 6 })));
  // brass cylinder
  const pl = o.plug = K.group();
  const land = r => [[0, -.205], [-.03, -.205], [-.03, .175], [0, .175], ...h_arc(r, h_PI / 2, h_PI * 1.5)];
  const hole = [[0, -.205], [-.03, -.205], [-.03, h_Y0], [-h_h, h_Y0], ...h_arc(h_R, h_PI / 2 + Math.asin(h_h / h_R), h_PI * 1.5)];
  const seg = (a, b, p) => pl.add(K.slab(p, b - a, 'metal', { color: h_BRASS, rot: [0, -h_PI / 2, 0], at: [(a + b) / 2, 0, 0], bevel: 0 }));
  const e = [-.56, ...h_X.flatMap(x => [x - h_h, x + h_h]), .6];
  for (let i = 0; i < e.length - 1; i++) { seg(e[i], e[i + 1], i % 2 ? hole : land(h_R)); if (i % 2 === 0) pl.add(h_cut(K, e[i] + .004, e[i + 1] - .004, .182, h_R - .018)); }
  seg(-.62, -.56, land(.4));
  pl.add(h_cut(K, -.555, .595, -h_R + .018, -.212), h_cut(K, -.612, -.568, .182, .385), h_cut(K, -.612, -.568, -.385, -.212));
  h_X.forEach(x => { const g = new THREE.Mesh(new THREE.CylinderGeometry(h_h, h_h, h_R - h_Y0 - .008, 18, 1, true, h_PI / 2, h_PI), K.mat('metal', '#a97a26', { double: true })); g.position.set(x, (h_R + h_Y0) / 2 - .004, 0); g.receiveShadow = true; pl.add(g); });
  pl.add(K.cyl(.1, .1, .03, 'metal', { color: h_BRASS, at: [.61, 0, 0], rot: [0, 0, h_PI / 2] }), K.cyl(.28, .28, .06, 'metal', { color: h_BRASS, at: [.65, 0, 0], rot: [0, 0, h_PI / 2] }), K.cyl(.035, .035, .16, 'metal', { color: h_STEEL, at: [.76, h_P, 0], rot: [0, 0, h_PI / 2] }));
  // pins and springs
  o.low = h_L.map(L => h_low(K, L)); o.up = h_L.map(() => h_up(K)); o.spr = h_L.map(() => h_spr(K)); pl.add(...o.low);
  // key
  o.cuts = opt.cuts || h_C; o.prof = h_prof(o.cuts); o.key = h_key(K, o.cuts, opt.color || h_BRASS, opt.mat || 'metal'); pl.add(o.key);
  // bolt with a fork that the peg sits in
  o.bolt = K.group(h_b(K, .7, .82, .11, .33, -.12, -.05, h_STEEL), h_b(K, .7, .82, .258, .33, -.12, .27, h_STEEL), h_b(K, .7, .82, .11, .182, -.12, .27, h_STEEL), h_b(K, .7, .82, .32, .8, -.07, .07, h_STEEL, 'metal', .015));
  // post with a sawn socket and a guide
  o.post = K.group(h_b(K, .87, .99, -h_Y + .07, .92, -.14, 0, h_DARK), h_b(K, .64, .69, .6, .92, -.14, 0, h_DARK), h_b(K, .64, .88, .84, .92, -.14, 0, h_DARK), h_b(K, .64, .88, .6, .9, -.14, -.09, h_DARK),
    h_b(K, .64, .69, .38, .47, -.14, 0, h_DARK), h_b(K, .83, .88, .38, .47, -.14, 0, h_DARK), h_b(K, .64, .88, .38, .47, -.14, -.09, h_DARK),
    h_cut(K, .64, .69, .6, .92), h_cut(K, .69, .87, .84, .92), h_cut(K, .83, .99, .6, .84), h_cut(K, .87, .99, .84, .92), h_cut(K, .64, .69, .38, .47), h_cut(K, .83, .87, .38, .47));
  o.base = K.group(h_b(K, -.6, 1.04, -h_Y, -h_Y + .07, -.42, .3, h_BASE, 'metal', .02), h_b(K, -.46, -.3, -h_Y + .07, -.46, -.36, -.05, h_BASE), h_b(K, .34, .5, -h_Y + .07, -.46, -.36, -.05, h_BASE), ...[[-.5, .2], [.94, .2]].map(([x, z]) => K.cyl(.04, .04, .03, 'metal', { color: h_STEEL, at: [x, -h_Y + .082, z], seg: 6 })));
  // glowing edge line
  o.line = K.group(K.box(1.16, .011, .01, 'glow', { color: h_GLOW, at: [.58, 0, 0], r: 0, cast: false })); o.line.position.set(-.56, h_R + .004, .074); o.line.visible = false;
  m.add(o.block, o.lid, pl, ...o.up, ...o.spr, o.bolt, o.post, o.base, o.line); w.put(m); return o;
};
// one key position and one angle place every part of the lock
const h_set = (o, s = {}) => {
  const a = s.a || 0, lid = s.lid || 0;
  h_X.forEach((x, i) => { const c = s.lifts ? s.lifts[i] : s.shift === undefined ? h_Y0 : h_lift(o.prof, x - s.shift), top = c + h_L[i], b = Math.abs(a) > .05 ? Math.max(top, h_R) : top;
    o.low[i].position.set(x, c, 0); o.up[i].position.set(x, b, 0); o.spr[i].position.set(x, b + h_LU, 0); o.spr[i].scale.y = Math.min(.58, h_H + lid - b - h_LU) / .45; });
  o.plug.rotation.x = a; o.plug.position.set(0, 0, 0); o.bolt.position.y = h_P * (Math.cos(a) - 1); o.lid.position.y = lid;
  o.key.visible = s.shift !== undefined; o.key.position.x = s.shift || 0;
};
const h_line = (o, p) => { o.line.visible = p > .002; o.line.scale.x = Math.max(.002, p); };

// ---- stages 2 to 4: door, bar, pin ----
const h_door = (K, k, w, stage) => {
  const o = {}, blue = '#3f8fe0', fr = K.group();
  fr.add(h_b(K, -1, -.88, 0, 1.92, -.15, .05, blue, 'paint', .015), h_b(K, .52, .98, 0, 1.92, -.15, .05, blue, 'paint', .015), h_b(K, -1, .98, 1.78, 1.92, -.15, .052, blue, 'paint', .015), h_b(K, -1, .98, 0, .1, -.15, .052, blue, 'paint', .015), h_b(K, -1.02, -.84, 0, .06, -.4, .3, h_BASE), h_b(K, .66, .84, 0, .06, -.4, .3, h_BASE));
  for (const y of [.4, 1.52]) fr.add(K.cyl(.028, .028, .17, 'metal', { color: h_BRASS, at: [-.87, y, .06] }));
  // keeper on the frame, front partly sawn away
  fr.add(h_b(K, .56, .88, 1.04, 1.1, .05, .275, h_DARK), h_b(K, .56, .88, .8, .86, .05, .275, h_DARK), h_b(K, .83, .88, .8, 1.1, .05, .275, h_DARK), h_b(K, .7, .88, .8, 1.1, .245, .276, h_DARK), h_cut(K, .56, .7, 1.04, 1.1, .277), h_cut(K, .56, .7, .8, .86, .277), K.box(.006, .18, .03, 'matte', { color: K.CUT, at: [.698, .95, .26], r: 0 }));
  o.hinge = K.group(); o.hinge.position.set(-.86, 0, .05); const D = K.group(); D.position.set(.86, 0, -.05); o.hinge.add(D);
  const cream = '#f3e8d0'; D.add(h_b(K, -.86, .5, .12, 1.76, -.05, .05, cream, 'paint', .012), h_b(K, -.7, .34, .22, .7, .04, .062, '#e6d8ba', 'paint', .01), h_b(K, -.7, -.12, 1.2, 1.64, .04, .062, '#e6d8ba', 'paint', .01));
  const staple = x => [h_b(K, x - .04, x + .04, 1.035, 1.062, .05, .24, h_DARK), h_b(K, x - .04, x + .04, .838, .865, .05, .24, h_DARK), h_b(K, x - .04, x + .04, .838, 1.062, .22, .242, h_DARK)];
  D.add(...staple(-.1));
  o.bar = K.group(K.cyl(.045, .05, .09, 'metal', { color: h_BRASS, at: [-.25, .95, .25], rot: [h_PI / 2, 0, 0] }));
  if (stage === 2) { D.add(...staple(.2)); o.bar.add(h_b(K, -.35, .75, .87, 1.03, .09, .21, h_STEEL, 'metal', .015)); }
  else {
    o.bar.add(h_b(K, -.35, .14, .87, 1.03, .09, .21, h_STEEL, 'metal', .01), h_b(K, .26, .75, .87, 1.03, .09, .21, h_STEEL, 'metal', .01), h_b(K, .13, .27, .872, 1.028, .09, .1, '#8d949e'), h_cut(K, .07, .139, .874, 1.026, .211), h_cut(K, .261, .33, .874, 1.026, .211));
    D.add(h_b(K, 0, .4, .8, 1.52, .05, .066, '#343943'));
    for (const [a, b, c, e] of [[0, .4, .8, .865], [0, .148, 1.035, 1.07], [.252, .4, 1.035, 1.07], [0, .11, 1.42, 1.52], [.29, .4, 1.42, 1.52], [0, .05, 1.36, 1.42], [.35, .4, 1.07, 1.42]]) D.add(h_b(K, a, b, c, e, .05, .15, h_DARK, 'metal', .003), h_cut(K, a, b, c, e, .152));
    o.fill = K.group(h_b(K, 0, .05, 1.07, 1.36, .05, .15, h_DARK, 'metal', .003), h_cut(K, 0, .05, 1.07, 1.36, .152)); D.add(o.fill);
    o.pin = K.group(K.cyl(.045, .045, .72, 'metal', { color: h_BRASS, at: [0, .36, 0] }), K.cyl(.08, .08, .05, 'metal', { color: h_BRASS, at: [0, .305, 0] }), K.cyl(.084, .084, .1, 'metal', { color: h_BRASS, at: [0, .61, 0] }), K.cyl(.05, .06, .05, 'metal', { color: h_BRASS, at: [0, .735, 0] })); D.add(o.pin);
  }
  D.add(o.bar);
  if (stage === 4) {
    o.stick = K.group(K.box(.8, .058, .058, 'wood', { color: '#d9a866', at: [-.4, 0, 0], r: .008 }));
    const X = [0, 0, h_PI / 2]; o.pencil = K.group(K.cyl(.029, .029, .05, 'rubber', { color: '#ef8fa0', at: [-.025, 0, 0], rot: X }), K.cyl(.03, .03, .06, 'metal', { color: '#c9ced6', at: [-.08, 0, 0], rot: X }), K.cyl(.03, .03, .6, 'paint', { color: '#ffc91f', at: [-.41, 0, 0], rot: X, seg: 6 }), K.cone(.03, .09, 'wood', { color: '#e6c08c', at: [-.755, 0, 0], rot: X }), K.cone(.011, .033, 'matte', { color: '#26282c', at: [-.785, 0, 0], rot: X }));
    D.add(o.stick, o.pencil);
  }
  w.put(fr, o.hinge); return o;
};
// open: door angle, bar: 0 locked .. 1 pulled back, pin: height above its seat
const h_dset = (o, open, bar, pin = 0) => { o.hinge.rotation.y = -open; o.bar.position.x = -.3 * bar; if (o.pin) o.pin.position.set(.2, .87 + pin, .15); };

// ---- stage 5: the same lock seen from its end, with one pin ----
const h_slice = (K, k, w) => {
  const o = {}, m = o.m = K.group(); m.position.y = h_Y; const q = Math.asin(h_h / h_B), q2 = Math.asin(h_h / h_R), y1 = -.06;
  const blk = [[-h_h, h_H], ...h_arc(h_B, h_PI / 2 + q, h_PI * 2.5 - q, 72), [h_h, h_H], [.5, h_H], [.5, -.46], [-.5, -.46], [-.5, h_H]];
  const disc = r => { const a = Math.asin(h_h / r); return [...h_arc(r, h_PI / 2 + a, h_PI * 2.5 - a, 72), [h_h, y1], [.03, y1], [.03, -.3], [-.03, -.3], [-.03, y1], [-h_h, y1]]; };
  m.add(K.slab(blk, .4, 'metal', { color: h_DARK, at: [0, 0, -.2], bevel: 0 }), K.slab(blk, .005, 'matte', { color: K.CUT, at: [0, 0, .003], bevel: 0, cast: false }), h_b(K, -.5, .5, -.46, h_H, -.44, -.405, '#2b3038'));
  m.add(h_b(K, -.6, .6, -h_Y, -h_Y + .07, -.5, .3, h_BASE, 'metal', .02), h_b(K, -.42, -.26, -h_Y + .07, -.46, -.36, -.05, h_BASE), h_b(K, .26, .42, -h_Y + .07, -.46, -.36, -.05, h_BASE));
  o.plug = K.group(K.slab(disc(h_R), .4, 'metal', { color: h_BRASS, at: [0, 0, -.2], bevel: 0 }), K.slab(disc(h_R - .024), .005, 'matte', { color: K.CUT, at: [0, 0, .003], bevel: 0, cast: false }));
  o.L = .3; o.low = h_low(K, o.L); o.strip = K.box(.05, .2, .45, 'paint', { color: '#2f8cff', r: .006 }); o.plug.add(o.low, o.strip);
  o.up = h_up(K); o.spr = h_spr(K); o.lid = K.group(h_b(K, -.51, .51, h_H, h_H + .06, -.42, 0, '#6a7280'), h_cut(K, -.51, .51, h_H + .002, h_H + .058));
  o.ring = K.ring(h_R + .004, .0065, 'glow', { color: h_GLOW, at: [0, 0, .074], cast: false });
  m.add(o.plug, o.up, o.spr, o.lid, o.ring); w.put(m); return o;
};

const h_machine = (K, k, stage, opt) => { const w = K.bench(), o = stage <= 4 ? h_door(K, k, w, stage) : stage === 5 ? h_slice(K, k, w) : h_lock(K, k, w, opt); o.world = w; return o; };

// a small stand that carries the key, 1.2 times its size
const h_stand = (K, y, key) => {
  const g = K.group(), b = y - .24; o_: { g.add(K.cyl(.3, .33, .06, 'metal', { color: h_BASE, at: [0, .03, 0] }), K.cyl(.045, .045, b - .1, 'metal', { color: h_STEEL, at: [0, (b - .04) / 2 + .03, 0] })); }
  const top = K.group(h_b(K, -.2, .2, b - .06, b - .005, -.07, .07, h_DARK), h_b(K, -.2, .2, b - .06, b + .05, .036, .07, h_DARK), h_b(K, -.2, .2, b - .06, b + .05, -.07, -.036, h_DARK));
  const hold = K.group(key); hold.scale.setScalar(1.2); hold.position.set(.276, y, 0); top.add(hold); g.add(top); return { g, top, hold };
};

const h_FULL = [[.4, 1.7, 6.25], [-.1, 1.6, 6.0], [-.03, .75, 0]];
const h_DFULL = [[.35, 1.75, 6.5], [-.15, 1.65, 6.25], [0, .85, 0]];

window.SCENES = [
  // 1. the finished lock works, then clears the bench
  { build(K, k) { return h_machine(K, k, 10); },
    draw(o, t, d, k, K) {
      const a = h_PI / 2 * (k.prog(t, 1.35, 2.2) - k.prog(t, 2.95, 3.65));
      const shift = t < 3.7 ? k.lerp(-.62, 0, k.prog(t, -.25, 1.3, h_soft)) : k.lerp(0, -2, k.prog(t, 3.7, 4.6, k.in));
      h_set(o, { shift, a }); o.key.visible = t < 4.62;
      const U = s => 3.8 * k.in(k.clamp((t - s) / .9)), put = (q, s) => { q.position.y += U(s); q.visible = t < s + .9; };
      put(o.lid, 4.5); o.spr.forEach((q, i) => put(q, 4.55 + i * .04)); o.up.forEach((q, i) => put(q, 4.65 + i * .04));
      o.plug.position.set(0, U(5.0), .75 * k.prog(t, 4.75, 5.15)); o.plug.visible = t < 5.9;
      o.block.position.y = U(5.15); o.block.visible = t < 6.05; o.bolt.position.y += U(5.25); o.bolt.visible = t < 6.15; o.post.position.y = U(5.25); o.post.visible = t < 6.15; o.base.position.y = U(5.4); o.base.visible = t < 6.3;
      h_cam(K, t, d, [[0, [-.35, 1.65, 5.35], [.25, 1.6, 5.75], [-.08, .82, 0], [-.03, .8, 0]], [4.5, ...h_FULL]]);
    } },

  // 2. a bar and a door frame
  { build(K, k) { return h_machine(K, k, 2); },
    draw(o, t, d, k, K) {
      const open = .55 * (1 - k.prog(t, .1, 1.15)) + .009 * (1 + h_rat(t, 3.45, 4.75)) * (t > 3.45 && t < 4.75 ? 1 : 0) + .95 * k.prog(t, 6.35, 7.15);
      h_dset(o, open, 1 - k.prog(t, 1.9, 2.95) + k.prog(t, 5.6, 6.3));
      h_cam(K, t, d, [[0, ...h_DFULL], [1.3, [.0, 1.4, 3.9], [.4, 1.35, 3.6], [.2, .95, .1], [.3, .95, .1]], [3.45, [-.3, 1.7, 6.3], [.2, 1.75, 6.5], [0, .85, 0]]]);
      h_lab(K, k, 'BAR', [.1 - .3 * (1 - k.prog(t, 1.9, 2.95)), 1.0, .21], t, 1.5, 3.3, -160, -260);
    } },

  // 3. a pin through the bar
  { build(K, k) { return h_machine(K, k, 3); },
    draw(o, t, d, k, K) {
      const r = h_rat(t, 1.85, 2.95) + h_rat(t, 3.1, 4.4);
      h_dset(o, 0, .045 * r, 1.45 * h_fall(k, t, .35, .8) + .012 * Math.abs(Math.sin((t - 1.15) * 20)) * (t > 1.15 && t < 1.4 ? 1 : 0));
      h_cam(K, t, d, [[0, ...h_DFULL], [1.35, [-.05, 1.45, 3.4], [.3, 1.4, 3.05], [.15, 1.12, .1]]]);
      h_lab(K, k, 'PIN', [.24, 1.6, .2], t, .8, 2.9, 220, -120);
    } },

  // 4. a slot, a stick, a pencil
  { build(K, k) { return h_machine(K, k, 4); },
    draw(o, t, d, k, K) {
      const P = (a, b, e) => k.prog(t, a, b, e);
      const f = P(.7, 1.25, k.in); o.fill.position.set(-1.6 * f, 0, .08 * P(.68, .8)); o.fill.visible = t < 1.25;
      const q1 = P(1.75, 2.2) - P(2.85, 2.95), q2 = P(5.2, 5.48) - P(5.8, 5.87);
      const x1 = k.lerp(-1.55, .155, P(1.2, 1.72) - P(2.95, 3.3, k.in)), x2 = k.lerp(-1.55, .155, P(4.72, 5.18) - P(5.87, 6.15, k.in));
      o.stick.position.set(x1, 1.11 + .19 * q1, .15); o.stick.visible = t > 1.2 && t < 3.3; o.pencil.position.set(x2, 1.11 + .19 * q2, .15); o.pencil.visible = t > 4.72 && t < 6.15;
      const bar = P(2.35, 2.82) - P(4.35, 4.66) + P(5.5, 5.78), rest = t < 2.8 ? 0 : t < 4.67 ? .165 : t < 5.77 ? .165 * h_fall(k, t, 4.67, .12) : .165;
      const pin = Math.max(rest, .19 * Math.max(q1, q2) - .01, 0), wob = t < .7 ? .02 * h_rat(t, 0, .65) : 0;
      h_dset(o, .95 * (P(3.3, 3.9) - P(3.92, 4.35) + P(6.15, 6.85)), bar + wob, pin);
      h_cam(K, t, d, [[0, [.2, 1.6, 4.6], [.1, 1.5, 4.3], [.05, 1.0, .1]], [1.15, [-.35, 1.45, 3.5], [0, 1.4, 3.15], [.05, 1.12, .1]], [3.2, ...h_DFULL]]);
      h_lab(K, k, 'SLOT', [.03, 1.22, .15], t, .95, 1.75, -190, -250); h_lab(K, k, 'STICK', [-.25, 1.14 + .19 * q1, .18], t, 1.8, 3.0, -120, -270); h_lab(K, k, 'PENCIL', [-.3, 1.14 + .19 * q2, .18], t, 5.0, 5.95, -90, -330);
    } },

  // 5. the pin is cut in two, the edge decides
  { build(K, k) {
      const o = h_machine(K, k, 5), A = o.saw = K.group();
      A.add(h_b(K, -.8, .95, 0, .05, -.3, .3, h_BASE, 'metal', .015), K.cyl(.18, .19, .25, 'metal', { color: h_DARK, at: [0, .175, 0] }), K.cyl(.18, .19, .25, 'metal', { color: h_DARK, at: [-.55, .175, 0] }), K.cyl(.16, .16, .55, 'metal', { color: h_BRASS, at: [0, .575, 0] }), K.cyl(.154, .154, .004, 'matte', { color: K.CUT, at: [0, .852, 0] }));
      o.kerf = K.cyl(.16, .16, .015, 'metal', { color: h_BRASS, at: [0, .8575, 0] });
      o.topHalf = K.group(K.cyl(.16, .16, .48, 'metal', { color: h_BRASS, at: [0, .24, 0] }), K.cyl(.14, .16, .02, 'metal', { color: h_BRASS, at: [0, .49, 0] }));
      o.blade = K.group(K.gear(48, .53, .008, 'metal', { color: h_STEEL, rot: [h_PI / 2, 0, 0], bevel: .002 }), K.cyl(.1, .1, .03, 'metal', { color: h_BRASS, at: [0, .02, 0] }), ...[0, 1, 2, 3].map(i => K.cyl(.03, .03, .012, 'matte', { color: '#30353e', at: [.33 * Math.cos(i * h_PI / 2), .004, .33 * Math.sin(i * h_PI / 2)] })));
      o.blade.position.y = .8575; o.car = K.group(o.blade, K.cyl(.035, .035, .2, 'metal', { color: h_STEEL, at: [0, .75, 0] }), h_b(K, -.16, .16, .12, .68, -.16, .16, '#3568c9', 'paint', .03), h_b(K, -.17, .17, .05, .12, -.2, .2, h_BASE));
      o.chips = K.spray({ n: 70, from: [.1, .87, .12], dir: [-.5, .9, 1], spread: .7, life: .45, size: .011, kind: 'spark' }); A.add(o.kerf, o.topHalf, o.car, o.chips); o.world.put(A); return o; },
    draw(o, t, d, k, K) {
      const P = (a, b, e) => k.prog(t, a, b, e), one = t < 3.45; o.saw.visible = one; o.m.visible = !one;
      // saw
      o.car.position.x = t < 2.45 ? k.lerp(k.lerp(1.5, .76, P(.2, 1.6)), .37, P(1.75, 2.38, k.linear)) : k.lerp(.37, 1.6, P(2.45, 3.3)); o.blade.rotation.y = t * 17; o.kerf.visible = t < 2.3; o.chips.tick(t - 1.8, .6);
      const up = P(2.48, 2.8), mv = P(2.7, 3.1), dn = P(3.0, 3.4); o.topHalf.position.set(-.55 * mv, k.lerp(.865 + .16 * up, .3, dn), 0);
      // lock seen from its end
      let c = k.lerp(-.06, -.03, P(5.7, 6.15)); c = k.lerp(c, .12, P(8.15, 8.85)); c = k.lerp(c, h_R - o.L, P(11.0, 12.15));
      const drop = 1.9 * h_fall(k, t, 4.95, .5), turn = P(13.6, 14.7), rat = .018 * (h_rat(t, 6.45, 8.0) + h_rat(t, 9.1, 10.8));
      o.plug.position.z = 1.5 * (1 - P(3.4, 4.25)); o.plug.rotation.z = -2 * h_PI * P(4.3, 5.0) + rat - 1.25 * turn;
      const top = c + o.L, b = turn > .001 ? h_R : top, seen = t > 4.95, lid = 1.9 * (1 - P(5.2, 5.6));
      o.low.visible = o.up.visible = o.spr.visible = seen; o.low.position.set(0, c + drop, 0); o.up.position.set(0, b + drop, 0); o.spr.position.set(0, b + h_LU + drop, 0); o.spr.scale.y = Math.min(.58, h_H + lid - b - h_LU) / .45; o.lid.position.y = lid; o.lid.visible = t > 5.2;
      const st = t < 5.7 ? k.lerp(-.09, -.06, P(5.55, 5.7)) : c; o.strip.visible = t > 5.05; o.strip.position.set(0, st - .1, -.09 + 2.2 * (1 - P(5.05, 5.55)));
      const g = t < 5.6 ? 0 : 1 + .55 * P(12.6, 12.95) * (1 + .4 * Math.sin(t * 7)); o.ring.visible = g > 0; o.ring.scale.set(1, 1, Math.max(.01, g));
      h_cam(K, t, d, [[0, [.4, 1.75, 4.9], [.1, 1.6, 4.5], [.03, .74, 0]], [3.45, [.5, 1.7, 5.1], [.1, 1.55, 4.6], [0, .8, 0]], [5.6, [.25, 1.4, 3.1], [-.12, 1.3, 3.0], [0, 1.02, 0], [0, .98, 0]]]);
      h_lab(K, k, 'PIN', [.12, 1.15, .1], t, .9, 2.4, -270, -170); h_lab(K, k, 'CYLINDER', [.25, h_Y + .1, .05], t, 4.35, 5.4, 190, -330);
      h_lab(K, k, 'TOP HALF', [.05, h_Y + top + .06, .06], t, 6.7, 8.1, 270, -170); h_lab(K, k, 'BOTTOM HALF', [.05, h_Y + top - .03, .06], t, 9.5, 10.9, 270, -210); h_lab(K, k, 'EDGE', [.2, h_Y + .28, .08], t, 12.4, 13.7, 250, -240);
    } },

  // 6. five pins, five springs, a lid
  { build(K, k) { const o = h_machine(K, k, 6); o.strip = K.box(.8, .1, .045, 'paint', { color: '#2f8cff', r: .006 }); o.plug.add(o.strip); return o; },
    draw(o, t, d, k, K) {
      const P = (a, b, e) => k.prog(t, a, b, e), inn = P(-.3, .4), down = P(2.12, 2.25);
      const j = P(.4, .55) * (1 - P(1.35, 1.52)), hunt = .062 + .075 * Math.sin(t * 9), c0 = k.lerp(k.lerp(h_Y0, h_Y0 + hunt, j), h_C[0], P(1.35, 1.52));
      const c = t < .4 ? h_Y0 : k.lerp(c0, h_Y0, down), a = .8 * (P(1.55, 1.85) - P(1.88, 2.1)), lid = 1.9 * (P(2.2, 2.6, k.in) - P(6.0, 6.7));
      h_set(o, { lifts: [c, h_Y0, h_Y0, h_Y0, h_Y0], a, lid });
      o.strip.position.set(k.lerp(-1.7, -.74, inn - P(2.25, 2.65, k.in)), (t < .4 || t > 2.25 ? h_Y0 - .008 : c) - .05, 0); o.strip.visible = t < 2.65;
      for (let i = 1; i < 5; i++) { const l = 2.6 + i * .15, u = 3.7 + i * .15, s = 4.95 + i * .14; o.low[i].visible = t > l; o.low[i].position.y += 2 * h_fall(k, t, l); o.up[i].visible = t > u; o.up[i].position.y += 1.9 * h_fall(k, t, u); o.spr[i].visible = t > s; o.spr[i].position.y += 1.8 * h_fall(k, t, s, .4); }
      h_cam(K, t, d, [[0, [-.3, 1.6, 5.0], [-.1, 1.55, 4.7], [-.1, .85, 0]], [2.3, [.35, 1.75, 5.6], [-.15, 1.65, 5.2], [.02, .82, 0]]]);
      h_lab(K, k, 'FIVE PINS', [0, h_Y + .15, .06], t, 3.1, 4.9, -230, -520); h_lab(K, k, 'SPRINGS', [.2, h_Y + .72, .05], t, 5.3, 7.3, 130, -330);
    } },

  // 7. five sticks, or one stick with five heights
  { build(K, k) {
      const o = { world: K.bench() }, S = o.rack = K.group(); S.scale.setScalar(1.45); S.position.x = -.03;
      S.add(h_b(K, -.6, .64, 0, .3, -.2, .1, h_BASE, 'metal', .02), h_b(K, -.62, -.56, .3, 1.08, -.18, -.04, h_DARK), h_b(K, .6, .66, .3, 1.08, -.18, -.04, h_DARK));
      for (const [a, b] of [[.74, .8], [.98, 1.05]]) { const c = h_comb(K, a, b, h_DARK); c.children[0].scale.y = .35; S.add(c); }
      o.sticks = h_X.map(() => K.box(.085, .45, .085, 'wood', { color: '#d9a866', r: .006 })); o.low = h_L.map(L => h_low(K, L)); o.up = h_L.map(() => h_up(K)); S.add(...o.sticks, ...o.low, ...o.up);
      o.line = K.group(K.box(1.16, .011, .01, 'glow', { color: h_GLOW, at: [.58, 0, 0], r: 0, cast: false })); o.line.position.set(-.56, .9, .074); S.add(o.line);
      const key = o.key = h_key(K, h_C, h_BRASS), p = h_prof(h_C);
      o.fill = h_X.map((x, i) => K.slab([[x - .1, .156], [x - .1, h_yAt(p, x - .1)], [x - .025, h_C[i]], [x + .025, h_C[i]], [x + .1, h_yAt(p, x + .1)], [x + .1, .156]], .056, 'metal', { color: h_BRASS, bevel: 0 })); key.add(...o.fill);
      o.stand = h_stand(K, .75, key);
      // cutting wheel on a rail
      o.gantry = K.group(h_b(K, -1.02, -.94, 0, 1.9, -.05, .05, h_DARK), h_b(K, .98, 1.06, 0, 1.9, -.05, .05, h_DARK), h_b(K, -1.02, 1.06, 1.8, 1.9, -.05, .05, h_STEEL), h_b(K, -1.08, -.88, 0, .05, -.3, .3, h_BASE), h_b(K, .92, 1.12, 0, .05, -.3, .3, h_BASE));
      o.spin = K.group(K.lathe([[0, -.1], [.08, -.1], [.2, -.025], [.2, .025], [.08, .1], [0, .1]], 'metal', { color: h_STEEL }), K.many(22, K.box(.012, .05, .02, 'metal', { color: '#555c68', r: 0 }), i => ({ at: [.199 * Math.cos(i * h_PI / 11), 0, .199 * Math.sin(i * h_PI / 11)], rot: [0, -i * h_PI / 11, 0] })));
      const mid = K.group(o.spin); mid.rotation.z = h_PI / 2; mid.scale.setScalar(1.2);
      o.wheel = K.group(mid, K.cyl(.025, .025, .34, 'metal', { color: h_BRASS, rot: [0, 0, h_PI / 2] }), h_b(K, -.165, -.135, -.04, .32, -.04, .04, h_DARK), h_b(K, .135, .165, -.04, .32, -.04, .04, h_DARK), h_b(K, -.165, .165, .28, .33, -.04, .04, h_DARK), K.cyl(.028, .028, .55, 'metal', { color: h_STEEL, at: [0, .6, 0] }));
      o.slide = h_b(K, -.09, .09, 1.77, 1.93, -.08, .08, '#3568c9', 'paint', .02); o.slideG = K.group(o.slide);
      o.chips = K.spray({ n: 50, from: [0, .9, .06], dir: [0, .8, 1.2], spread: .5, life: .4, size: .01, kind: 'spark' }); o.gantry.add(o.wheel, o.slideG, o.chips);
      o.world.put(S, o.stand.g, o.gantry); return o; },
    draw(o, t, d, k, K) {
      const P = (a, b, e) => k.prog(t, a, b, e), one = t < 4.15, cut = !one && t < 6.85; o.rack.visible = one; o.stand.g.visible = !one; o.gantry.visible = cut;
      const all = P(3.05, 3.5); h_X.forEach((x, i) => { const wrong = [.035, -.05, .045, -.035, .03][i], up = P(.2 + i * .2, .75 + i * .2), y = k.lerp(k.lerp(-.1, wrong + .014 * Math.sin(t * 4 + i * 1.9), up), 0, all), T = .9 - h_L[i] + y;
        o.sticks[i].position.set(x, T - .225, 0); o.low[i].position.set(x, T, 0); o.up[i].position.set(x, T + h_L[i], 0); });
      o.line.scale.x = Math.max(.002, P(2.2, 2.9));
      // cuts, one after another
      const T0 = 4.95, dt = .35, X = i => .276 + 1.2 * h_X[i], Yb = i => .75 + 1.2 * h_C[i] + .24, n = Math.round(k.clamp((t - T0) / dt, 0, 4)), Ti = T0 + n * dt, f = k.clamp(Math.abs(t - Ti) / (dt / 2));
      let x = X(n); if (t > Ti && n < 4) x = k.lerp(X(n), X(n + 1), .5 * k.clamp((t - Ti - .105) / .07)); else if (t < Ti && n > 0) x = k.lerp(X(n - 1), X(n), .5 + .5 * k.clamp((t - Ti + .175) / .07)); if (t < T0) x = k.lerp(.82, X(0), P(4.25, 4.75));
      o.wheel.position.set(x, k.lerp(Yb(n), 1.42, k.inOut(f)), 0); o.spin.rotation.y = t * 21; o.slideG.position.x = x; o.chips.position.x = x; o.chips.tick(t - 4.92, 1.5);
      o.fill.forEach((q, i) => (q.visible = t < T0 + i * dt)); o.stand.hold.position.x = .276 - 1.9 * (1 - P(4.0, 4.62, k.out));
      o.stand.top.rotation.y = t < 6.85 ? 0 : k.lerp(-.45, 2 * h_PI + .12, P(6.75, 9.75, x => x * x * (3 - 2 * x)));
      h_cam(K, t, d, [[0, [.35, 1.6, 5.7], [-.15, 1.5, 5.3], [0, .85, 0]], [4.15, [-.3, 1.65, 6.2], [.25, 1.6, 5.8], [.02, .9, 0]], [6.85, [.2, 1.45, 5.7], [-.1, 1.3, 5.0], [0, .66, 0]]]);
      h_lab(K, k, 'STICKS', [-.3, .62, .08], t, 1.0, 2.6, -150, 160); h_lab(K, k, 'ONE LINE', [.6, 1.31, .1], t, 3.2, 4.1, 60, -330); h_lab(K, k, 'KEY', [0, .86, .05], t, 8.7, 9.8, 160, -330);
    } },

  // 8. the key goes in, the cuts line up, the bolt comes back
  { build(K, k) { return h_machine(K, k, 8); },
    draw(o, t, d, k, K) {
      h_set(o, { shift: k.lerp(-1.35, 0, k.prog(t, .2, 3.85, h_soft)), a: h_PI / 2 * k.prog(t, 6.9, 8.5, x => x * x * (3 - 2 * x)) + .004 * h_rat(t, 3.95, 4.6) });
      h_line(o, k.prog(t, 4.8, 6.0)); o.line.scale.y = 1 + .35 * Math.sin(t * 6);
      h_cam(K, t, d, [[0, ...h_FULL], [1.3, [-.3, 1.5, 3.7], [.12, 1.4, 3.3], [-.05, 1.05, 0], [0, 1.08, 0]], [6.6, [-.1, 1.75, 5.9], [.35, 1.7, 5.5], [0, .78, 0], [.06, .8, 0]]]);
      h_lab(K, k, 'NOTCH', [0, h_Y + .12, .05], t, 3.5, 4.8, -210, 230); h_lab(K, k, 'ONE LINE', [.3, h_Y + h_R, .08], t, 5.6, 6.6, 90, -420); h_lab(K, k, 'BOLT', [.76, h_Y + .52 + o.bolt.position.y, .07], t, 7.6, 9.4, -130, -420);
    } },

  // 9. the neighbour's key
  { build(K, k) { return h_machine(K, k, 9, { cuts: h_GC, color: '#35b365', mat: 'paint' }); },
    draw(o, t, d, k, K) {
      h_set(o, { shift: k.lerp(-1.2, 0, k.prog(t, .1, 2.5, h_soft)), a: .018 * (h_rat(t, 2.6, 3.1) + h_rat(t, 4.95, 6.5)) });
      h_line(o, k.prog(t, 2.6, 3.3)); o.line.scale.y = 1;
      h_cam(K, t, d, [[0, ...h_FULL], [3.2, [.45, 1.42, 2.35], [.25, 1.34, 1.95], [.17, 1.1, 0], [.2, 1.11, 0]]]);
      h_lab(K, k, 'GREEN KEY', [-.8, h_Y + .1, .05], t, 1.7, 3.1, 140, -480); h_lab(K, k, 'TOO HIGH', [.23, h_Y + h_R + .02, .07], t, 4.2, 6.5, 170, -330);
    } },

  // 10. the pins fall back, the key is five measurements
  { build(K, k) {
      const o = h_machine(K, k, 10); const key = h_key(K, h_C, h_BRASS);
      o.rule = h_X.map((x, i) => { const h = .38 - h_C[i], g = K.group(K.box(.012, h, .012, 'glow', { color: h_GLOW, at: [0, h / 2, 0], r: 0, cast: false }), K.box(.045, .012, .012, 'glow', { color: h_GLOW, at: [0, .008, 0], r: 0, cast: false }), K.box(.1, .014, .012, 'glow', { color: h_GLOW, at: [0, h, 0], r: 0, cast: false })); g.position.set(x, h_C[i], 0); key.add(g); return g; });
      o.stand = h_stand(K, .8, key); o.world.put(o.stand.g); return o; },
    draw(o, t, d, k, K) {
      const one = t < 5.35; o.m.visible = one; o.stand.g.visible = !one;
      h_set(o, { shift: -2 * k.prog(t, .25, 5.3, x => x * (.75 + .25 * x)) }); h_line(o, k.prog(t, 4.1, 4.9));
      o.rule.forEach((g, i) => { const p = k.prog(t, 5.85 + i * .38, 6.25 + i * .38, k.back); g.visible = t > 5.85 + i * .38; g.scale.y = Math.max(.001, p); const q = 1 + .7 * Math.max(0, Math.sin((t - 7.7 - i * .14) * 5)) * (t > 7.7 + i * .14 && t < 8.33 + i * .14 ? 1 : 0); g.scale.x = q; });
      o.stand.top.rotation.y = .2 * Math.sin((t - 5.35) * 1.1 - .7);
      h_cam(K, t, d, [[0, ...h_FULL], [2.35, [.25, 1.5, 3.7], [-.1, 1.4, 3.35], [0, 1.06, 0]], [5.35, [-.3, 1.4, 5.6], [.15, 1.25, 4.95], [0, .7, 0]]]);
      h_lab(K, k, 'FIVE PINS', [0, h_Y + .15, .06], t, 2.9, 4.6, -200, 330); h_lab(K, k, 'MEASURED', [.276, 1.25, 0], t, 8.3, 10.3, 0, -240);
    } },
];

window.SFX = [[2, 2.92, 'tick'], [3, 1.15, 'tick'], [5, 12.15, 'tick'], [6, 6.68, 'pop'], [8, 3.8, 'tick'], [8, 8.45, 'ding']];
window.SCENES[1] = {
  build(K, k) {
    const o = h_machine(K, k, 2);
    o.world.put(h_b(K, -.9, .54, .08, 1.8, -.175, -.155, '#ffcf87', 'matte', 0)); // warm room behind the door
    return o;
  },
  draw(o, t, d, k, K) {
    const rattle = t > 3.45 && t < 4.75 ? .009 * (1 + h_rat(t, 3.45, 4.75)) : 0;
    const settle = t > 6.35 ? .04 * Math.sin((t - 6.35) * 9) * Math.exp(-(t - 6.35) * 4) : 0;
    const open = .55 * (1 - k.prog(t, .1, 1.15)) + rattle + 1.05 * k.prog(t, 5.7, 6.35) + settle;
    const bar = 1 - k.prog(t, 1.9, 2.95) + k.prog(t, 5.15, 5.65);
    h_dset(o, open, bar);
    h_cam(K, t, d, [
      [0, [.3, 1.45, 5.85], [-.1, 1.4, 5.6], [0, .78, 0]],
      [1.3, [0, 1.4, 3.9], [.4, 1.35, 3.6], [.2, .95, .1], [.3, .95, .1]],
      [3.45, [-.35, 1.45, 5.75], [.1, 1.55, 5.85], [0, .78, 0]]]);
    h_lab(K, k, 'BAR', [.1 - .3 * (1 - k.prog(t, 1.9, 2.95)), 1.0, .21], t, 1.5, 3.3, -160, -260);
  }
};

window.SCENES[4] = {
  build(K, k) {
    const o = h_machine(K, k, 5), A = o.saw = K.group();
    // dark steel block with the sawn face set inside a steel rim
    o.m.children[1].visible = false;
    const hw = h_h + .014, R2 = h_B + .022, q = Math.asin(hw / R2), top = h_H - .045, RIM = '#5d6673';
    o.m.add(K.slab([[-hw, top], ...h_arc(R2, h_PI / 2 + q, h_PI * 2.5 - q, 72), [hw, top], [.42, top], [.42, -.405], [-.42, -.405], [-.42, top]], .005, 'matte', { color: K.CUT, at: [0, 0, .003], bevel: 0, cast: false }),
      h_b(K, -.505, -.42, -.465, h_H, -.02, .035, RIM, 'metal', .01), h_b(K, .42, .505, -.465, h_H, -.02, .035, RIM, 'metal', .01), h_b(K, -.505, .505, -.465, -.405, -.02, .035, RIM, 'metal', .01),
      h_b(K, .398, .42, -.4, top, .004, .009, '#b93a14', 'matte', 0), h_b(K, -.42, -.408, -.4, top, .004, .009, '#ff8a5c', 'matte', 0));
    o.lid.add(...[-.38, .38].map(x => K.cyl(.045, .045, .035, 'metal', { color: h_STEEL, at: [x, h_H + .075, -.2], seg: 6 })));
    // cylinder face in brass, with a framed keyway and an index mark that turns away from the mark on the block
    o.plug.children[1].material = K.mat('paint', '#f0bd45');
    const ink = '#2b1c08', mk = (x1, x2, y1, y2, c = ink) => K.box(x2 - x1, y2 - y1, .006, 'matte', { color: c, at: [(x1 + x2) / 2, (y1 + y2) / 2, .01], r: 0, cast: false });
    o.plug.add(mk(-.046, -.031, -.315, -.075), mk(.031, .046, -.315, -.075), mk(-.046, .046, -.316, -.3), mk(-.31, -.18, -.024, .024), h_b(K, -.03, .03, -.3, -.06, -.42, -.4, '#1d2027', 'matte', 0));
    o.m.add(mk(-.416, -.37, -.024, .024, '#23262c'));
    A.add(h_b(K, -.8, 1.24, 0, .05, -.3, .3, h_BASE, 'metal', .015), K.cyl(.18, .19, .25, 'metal', { color: h_DARK, at: [0, .175, 0] }), K.cyl(.18, .19, .25, 'metal', { color: h_DARK, at: [-.55, .175, 0] }), K.cyl(.16, .16, .55, 'metal', { color: h_BRASS, at: [0, .575, 0] }), K.cyl(.154, .154, .004, 'matte', { color: K.CUT, at: [0, .852, 0] }));
    // slide rails for the motor
    A.add(h_b(K, .21, 1.22, .05, .064, -.15, -.09, h_STEEL, 'metal', .003), h_b(K, .21, 1.22, .05, .064, .09, .15, h_STEEL, 'metal', .003));
    o.kerf = K.cyl(.16, .16, .015, 'metal', { color: h_BRASS, at: [0, .8575, 0] });
    o.topHalf = K.group(K.cyl(.16, .16, .48, 'metal', { color: h_BRASS, at: [0, .24, 0] }), K.cyl(.14, .16, .02, 'metal', { color: h_BRASS, at: [0, .49, 0] }));
    o.blade = K.group(K.gear(48, .53, .008, 'metal', { color: h_STEEL, rot: [h_PI / 2, 0, 0], bevel: .002 }), K.cyl(.1, .1, .03, 'metal', { color: h_BRASS, at: [0, .02, 0] }), ...[0, 1, 2, 3].map(i => K.cyl(.03, .03, .012, 'matte', { color: '#30353e', at: [.33 * Math.cos(i * h_PI / 2), .004, .33 * Math.sin(i * h_PI / 2)] })));
    o.blade.position.y = .8575;
    // motor: foot plate, finned housing, end caps, bearing boss, terminal box
    o.car = K.group(o.blade, K.cyl(.035, .035, .2, 'metal', { color: h_STEEL, at: [0, .75, 0] }),
      h_b(K, -.165, .165, .064, .105, -.23, .23, h_DARK, 'metal', .01),
      ...[[-.125, -.19], [.125, -.19], [-.125, .19], [.125, .19]].map(([x, z]) => K.cyl(.024, .024, .025, 'metal', { color: h_STEEL, at: [x, .117, z], seg: 6 })),
      K.cyl(.158, .162, .06, 'metal', { color: '#6a7280', at: [0, .135, 0] }),
      K.cyl(.135, .135, .43, 'paint', { color: '#3f7fe0', at: [0, .38, 0] }),
      K.many(24, K.box(.028, .4, .013, 'paint', { color: '#3f7fe0', r: 0 }), i => ({ at: [.145 * Math.cos(i * h_PI / 12), .38, .145 * Math.sin(i * h_PI / 12)], rot: [0, -i * h_PI / 12, 0] })),
      K.cyl(.15, .162, .06, 'metal', { color: '#6a7280', at: [0, .625, 0] }), K.cyl(.065, .08, .05, 'metal', { color: h_STEEL, at: [0, .675, 0] }),
      h_b(K, -.07, .07, .33, .47, .13, .2, h_DARK, 'metal', .012), ...[-.045, .045].map(x => K.cyl(.011, .011, .012, 'metal', { color: h_BRASS, at: [x, .4, .203], rot: [h_PI / 2, 0, 0] })));
    o.chips = K.spray({ n: 70, from: [.1, .87, .12], dir: [-.5, .9, 1], spread: .7, life: .45, size: .011, kind: 'spark' });
    A.add(o.kerf, o.topHalf, o.car, o.chips); o.world.put(A); return o;
  },
  draw(o, t, d, k, K) {
    const P = (a, b, e) => k.prog(t, a, b, e), one = t < 3.45; o.saw.visible = one; o.m.visible = !one;
    // saw
    o.car.position.x = t < 2.45 ? k.lerp(k.lerp(.98, .76, P(.2, 1.6)), .37, P(1.75, 2.38, k.linear)) : k.lerp(.37, 1.0, P(2.45, 3.3)); o.blade.rotation.y = t * 17; o.kerf.visible = t < 2.3; o.chips.tick(t - 1.8, .6);
    const up = P(2.48, 2.8), mv = P(2.7, 3.1), dn = P(3.0, 3.4); o.topHalf.position.set(-.55 * mv, k.lerp(.865 + .16 * up, .3, dn), 0);
    // lock seen from its end
    let c = k.lerp(-.06, -.03, P(5.7, 6.15)); c = k.lerp(c, .12, P(8.15, 8.85)); c = k.lerp(c, h_R - o.L, P(11.0, 12.15));
    const drop = 1.9 * h_fall(k, t, 4.95, .5), turn = P(13.6, 14.7), rat = .018 * (h_rat(t, 6.45, 8.0) + h_rat(t, 9.1, 10.8));
    o.plug.position.z = 1.5 * (1 - P(3.4, 4.25)); o.plug.rotation.z = -2 * h_PI * P(4.3, 5.0) + rat - 1.25 * turn;
    const top = c + o.L, b = turn > .001 ? h_R : top, seen = t > 4.95, lid = 1.9 * (1 - P(5.2, 5.6));
    o.low.visible = o.up.visible = o.spr.visible = seen; o.low.position.set(0, c + drop, 0); o.up.position.set(0, b + drop, 0); o.spr.position.set(0, b + h_LU + drop, 0); o.spr.scale.y = Math.min(.58, h_H + lid - b - h_LU) / .45; o.lid.position.y = lid; o.lid.visible = t > 5.2;
    const st = t < 5.7 ? k.lerp(-.09, -.06, P(5.55, 5.7)) : c; o.strip.visible = t > 5.05; o.strip.position.set(0, st - .1, -.09 + 2.2 * (1 - P(5.05, 5.55)));
    const g = t < 5.6 ? 0 : 1 + .55 * P(12.6, 12.95) * (1 + .4 * Math.sin(t * 7)); o.ring.visible = g > 0; o.ring.scale.set(1, 1, Math.max(.01, g));
    h_cam(K, t, d, [
      [0, [.65, 1.95, 6.2], [.3, 1.8, 5.8], [.32, .7, 0], [.24, .7, 0]],
      [3.45, [.8, 1.8, 5.0], [.35, 1.65, 4.6], [0, .8, 0]],
      [5.6, [.4, 1.42, 3.7], [-.15, 1.32, 3.6], [0, .96, 0], [0, .94, 0]]]);
    h_lab(K, k, 'PIN', [-.05, 1.15, .15], t, .9, 2.4, -230, -190); h_lab(K, k, 'CYLINDER', [.25, h_Y + .1, .05], t, 4.35, 5.4, 190, -330);
    h_lab(K, k, 'TOP HALF', [.05, h_Y + top + .06, .06], t, 6.7, 8.1, 250, -170); h_lab(K, k, 'BOTTOM HALF', [.05, h_Y + top - .03, .06], t, 9.5, 10.9, 230, -210); h_lab(K, k, 'EDGE', [.2, h_Y + .28, .08], t, 12.4, 13.7, 230, -220);
  }
};

window.SFX = [[2, 2.92, 'tick'], [3, 1.15, 'tick'], [5, 12.15, 'tick'], [6, 6.68, 'pop'], [7, 7.2, 'tick'], [8, 8.15, 'ding']];
window.SFX = [[2, 2.92, 'tick'], [3, 1.4, 'tick'], [4, 1.1, 'tick'], [5, 12.15, 'tick'], [6, 6.68, 'pop'], [8, 8.15, 'ding']];
window.SCENES[0] = {
  build(K, k) {
    const o = h_machine(K, k, 10, { mat: K.mat('metal', '#ffd25a', { metal: .5, rough: .3 }) });
    // cylinder: brass faces right up to its edge, orange stays on the housing, bores and keyway are dark
    const cut = K.mat('matte', K.CUT), br = K.mat('metal', h_BRASS), bore = K.mat('metal', '#a97a26', { double: true }), body = K.mat('metal', '#eeb33c', { metal: .75, rough: .34 }), face = K.mat('paint', '#f0bd45');
    o.plug.children.forEach(q => { if (q.material === cut || (Math.abs(q.position.x - .76) < .001 && Math.abs(q.position.y - h_P) < .001)) q.visible = false; else if (q.material === br) q.material = body; else if (q.material === bore) q.material = K.mat('matte', '#2a2019', { double: true }); });
    const F = (x1, x2, y1, y2) => o.plug.add(K.box(x2 - x1, y2 - y1, .006, face, { at: [(x1 + x2) / 2, (y1 + y2) / 2, .003], r: 0, cast: false }));
    const W = (x1, x2, y2) => o.plug.add(K.box(x2 - x1, y2 + .204, .003, 'matte', { color: '#191b23', at: [(x1 + x2) / 2, (y2 - .204) / 2, -.0285], r: 0, cast: false }));
    const e = [-.56, ...h_X.flatMap(x => [x - h_h, x + h_h]), .6]; for (let i = 0; i < e.length - 1; i++) { if (i % 2 === 0) F(e[i], e[i + 1], .176, h_R); W(e[i], e[i + 1], i % 2 ? -.046 : .174); }
    W(-.62, -.56, .174); F(-.56, .6, -h_R, -.206); F(-.618, -.562, .176, .395); F(-.618, -.562, -.395, -.206);
    // light outline along the cut edge of the key
    o.key.add(K.slab([...o.prof, ...o.prof.map(([x, y]) => [x, y - .017]).reverse()], .004, 'glow', { color: '#fff4cc', at: [0, 0, .03], bevel: 0, cast: false, mat: { power: .7 } }));
    // bright cut on every lower pin, dark rim on every bore
    o.low.forEach((q, i) => q.add(K.cyl(.05, .05, .004, 'paint', { color: '#fff0b0', at: [0, h_L[i] - .001, 0], cast: false })));
    o.bores = K.group(...h_X.map(x => K.ring(h_h + .006, .006, 'matte', { color: '#3a2608', at: [x, .338, 0], rot: [-h_PI / 2, 0, 0], arc: h_PI, cast: false }))); o.plug.add(o.bores);
    // end disc with notches, peg, and a fork that is open to the front
    o.plug.add(K.cyl(.31, .31, .064, body, { at: [.65, 0, 0], rot: [0, 0, h_PI / 2] }), K.many(12, K.box(.066, .01, .035, 'matte', { color: '#5a3d0c', r: 0 }), i => ({ at: [.65, .308 * Math.cos(i * h_PI / 6), .308 * Math.sin(i * h_PI / 6)], rot: [i * h_PI / 6, 0, 0] })), K.cyl(.045, .045, .13, 'metal', { color: '#ffcf4a', at: [.745, .25, 0], rot: [0, 0, h_PI / 2] }));
    o.bolt.clear();
    o.bolt.add(h_b(K, .7, .845, .297, .36, -.05, .31, h_STEEL), h_b(K, .7, .845, .14, .203, -.05, .31, h_STEEL), h_b(K, .815, .845, .14, .36, -.05, .31, h_STEEL), h_b(K, .695, .825, .34, .8, -.085, .09, h_STEEL, 'metal', .015));
    o.world.put(K.lamp('#fff0dc', 15, [-1.2, 2.4, 4.6], 14));
    return o;
  },
  draw(o, t, d, k, K) {
    const a = 1.42 * (k.prog(t, 1.35, 2.2) - k.prog(t, 2.95, 3.65));
    const shift = t < 3.7 ? k.lerp(-.22, 0, k.prog(t, -.1, 1.3, h_soft)) : k.lerp(0, -2, k.prog(t, 3.7, 4.6, k.in));
    h_set(o, { shift, a }); o.key.visible = t < 4.62; o.bores.visible = Math.abs(a) > .05;
    o.bolt.position.y = .25 * (Math.cos(a) - 1);
    const U = s => 3.8 * k.in(k.clamp((t - s) / .9)), put = (q, s) => { q.position.y += U(s); q.visible = t < s + .9; };
    put(o.lid, 4.5); o.spr.forEach((q, i) => put(q, 4.55 + i * .04)); o.up.forEach((q, i) => put(q, 4.65 + i * .04));
    o.plug.position.set(0, U(5.0), .75 * k.prog(t, 4.75, 5.15)); o.plug.visible = t < 5.9;
    o.block.position.y = U(5.15); o.block.visible = t < 6.05; o.bolt.position.y += U(5.25); o.bolt.visible = t < 6.15; o.post.position.y = U(5.25); o.post.visible = t < 6.15; o.base.position.y = U(5.4); o.base.visible = t < 6.3;
    h_cam(K, t, d, [
      [0, [-.35, 2.7, 6.2], [.1, 2.6, 5.7], [-.09, .74, 0], [.01, .74, 0]],
      [4.5, [.15, 2.45, 6.0], [-.1, 2.5, 6.25], [0, .76, 0]]]);
  }
};

window.SCENES[2] = {
  build(K, k) {
    const o = h_machine(K, k, 3), D = o.hinge.children[0];
    // the same bar as in the scene before, now with a hole for the pin
    o.bar.clear();
    o.bar.add(K.cyl(.045, .05, .09, 'metal', { color: h_BRASS, at: [-.25, .95, .25], rot: [h_PI / 2, 0, 0] }),
      h_b(K, -.35, .11, .87, 1.03, .09, .21, h_STEEL, 'metal', .01), h_b(K, .29, .75, .87, 1.03, .09, .21, h_STEEL, 'metal', .01), h_b(K, .1, .3, .872, 1.028, .09, .1, '#8d949e'),
      h_cut(K, .04, .109, .874, 1.026, .211), h_cut(K, .291, .36, .874, 1.026, .211));
    // flash where the bar strikes the pin
    const Y = { color: '#fff04a', cast: false, mat: { power: 1.6 } };
    o.flash = K.group(K.ball(.02, 'glow', Y), ...Array.from({ length: 8 }, (_, i) => { const a = i * h_PI / 4 + .2; return K.box(i % 2 ? .035 : .06, .011, .006, 'glow', { ...Y, at: [.066 * Math.cos(a), .066 * Math.sin(a), 0], rot: [0, 0, a], r: 0 }); }));
    o.flash.position.set(.245, .95, .24); D.add(o.flash);
    return o;
  },
  draw(o, t, d, k, K) {
    const P = (a, b, e) => k.prog(t, a, b, e);
    // the bar starts at the same stop as in scenes 2 and 4 and slides home under the block
    const slide = -.3 * (1 - P(.06, .56));
    // one lunge: pull, stop dead on the pin, slide back
    const T0 = 1.95, C = .66, on = t >= T0, u = on ? ((t - T0) % C) / C : 0;
    let x = .045 * P(1.65, 1.92), hit = 0;
    if (on) {
      if (u < .2) x = k.lerp(.045, -.045, k.in(u / .2));
      else if (u < .56) x = -.045 + .014 * Math.abs(Math.sin((u - .2) * 26)) * Math.exp(-(u - .2) * 14);
      else x = k.lerp(-.045, .045, k.prog(u, .56, .92));
      hit = u >= .2 ? k.clamp((.62 - u) / .26) : 0;
    }
    const knock = hit * Math.exp(-(u - .2) * 9);
    const bounce = t > 1.4 && t < 1.62 ? .012 * Math.abs(Math.sin((t - 1.4) * 20)) * (1.62 - t) / .22 : 0;
    const pin = 2.8 * h_fall(k, t, .6, .8) + bounce;
    h_dset(o, .007 * knock, 0, pin);
    o.bar.position.x = slide + x; o.pin.rotation.z = .012 * knock;
    o.flash.visible = hit > .02; o.flash.scale.setScalar(Math.max(.01, hit * (1.1 + .25 * Math.sin(t * 40))));
    h_cam(K, t, d, [
      [0, [.3, 1.6, 6.3], [-.1, 1.55, 6.0], [0, .95, 0]],
      [1.55, [-.05, 1.45, 5.5], [.25, 1.42, 5.25], [.09, .98, .1]],
      [3.1, [.0, 1.4, 4.95], [.22, 1.34, 4.7], [.09, 1.04, .1], [.1, 1.04, .1]]]);
    if (on) K.arrow([-.36, .95, .27], [-.64, .95, .27], u < .56 ? k.clamp(u / .18) : k.clamp((.75 - u) / .19), '#ffd21f', 16);
    h_lab(K, k, 'PIN', [.24, 1.6 + pin, .2], t, 1.0, 2.9, 220, -120);
  }
};

window.SCENES[3] = {
  build(K, k) {
    const o = h_machine(K, k, 4), D = o.hinge.children[0], X = [0, 0, h_PI / 2];
    // same bar as in the scene before
    o.bar.clear();
    o.bar.add(K.cyl(.045, .05, .09, 'metal', { color: h_BRASS, at: [-.25, .95, .25], rot: [h_PI / 2, 0, 0] }),
      h_b(K, -.35, .11, .87, 1.03, .09, .21, h_STEEL, 'metal', .01), h_b(K, .29, .75, .87, 1.03, .09, .21, h_STEEL, 'metal', .01), h_b(K, .1, .3, .872, 1.028, .09, .1, '#8d949e'),
      h_cut(K, .04, .109, .874, 1.026, .211), h_cut(K, .291, .36, .874, 1.026, .211));
    // sill of the slot with a solid wedge in front of it: the rest every tool tips on
    const wedge = [[-.16, 1.071], [.05, 1.071], [.05, 1.098], [-.03, 1.098], [-.092, 1.183], [-.1, 1.189], [-.108, 1.183]];
    o.rest = K.group(K.slab(wedge, .082, 'metal', { color: '#7b8594', at: [0, 0, .108], bevel: 0 }), K.slab(wedge, .005, 'matte', { color: K.CUT, at: [0, 0, .152], bevel: 0, cast: false }));
    D.add(o.rest);
    // bright outline round the open slot
    const gl = (x1, x2, y1, y2) => K.box(x2 - x1, y2 - y1, .008, 'glow', { color: '#00cfff', at: [(x1 + x2) / 2, (y1 + y2) / 2, .161], r: 0, cast: false, mat: { power: .9 } });
    o.edge = K.group(gl(-.018, 0, 1.082, 1.378), gl(.05, .068, 1.082, 1.378), gl(-.018, .068, 1.36, 1.378), gl(-.018, .068, 1.082, 1.1)); D.add(o.edge);
    // a round wooden stick: smooth, with long fine grain and clean pale ends
    o.stick.clear();
    o.stick.add(K.cyl(.032, .032, .75, 'matte', { color: '#cf9250', at: [-.375, 0, 0], rot: X }),
      K.many(26, K.box(.2, .0016, .0036, 'matte', { color: '#9a622c', r: 0, cast: false }), i => { const a = i * 2.4; return { at: [-.12 - .51 * k.rand(i + 3), .0317 * Math.cos(a), .0317 * Math.sin(a)], rot: [a, 0, 0], s: [.45 + .7 * k.rand(i + 11), 1, 1] }; }),
      ...[.0005, -.7505].map(x => K.cyl(.029, .029, .003, 'matte', { color: '#f3d29c', at: [x, 0, 0], rot: X, cast: false })),
      ...[.01, .02].map(r => K.ring(r, .0015, 'matte', { color: '#b67a3c', at: [-.753, 0, 0], rot: [0, h_PI / 2, 0], cast: false })));
    // a pencil of the same thickness, eraser first
    o.pencil.clear();
    o.pencil.add(K.cyl(.031, .031, .06, 'rubber', { color: '#ef8fa0', at: [-.03, 0, 0], rot: X }), K.cyl(.032, .032, .07, 'metal', { color: '#c9ced6', at: [-.092, 0, 0], rot: X }), ...[-.075, -.108].map(x => K.ring(.032, .0025, 'metal', { color: '#8d949e', at: [x, 0, 0], rot: [0, h_PI / 2, 0] })),
      K.cyl(.032, .032, .52, 'paint', { color: '#ffc91f', at: [-.385, 0, 0], rot: X, seg: 6 }), K.cone(.031, .11, 'matte', { color: '#eac690', at: [-.7, 0, 0], rot: X }), K.cone(.011, .039, 'matte', { color: '#26282c', at: [-.737, 0, 0], rot: X }));
    o.world.put(h_b(K, -.9, .54, .08, 1.8, -.175, -.155, '#ffcf87', 'matte', 0));
    return o;
  },
  draw(o, t, d, k, K) {
    const P = (a, b, e) => k.prog(t, a, b, e);
    // the piece in the side wall comes out and leaves a slot, then the sill seats in it
    o.fill.position.set(-1.7 * P(.32, .64, k.in), 0, .13 * P(.2, .32)); o.fill.visible = t < .64;
    o.rest.visible = t > .64; o.rest.position.x = -1.5 * (1 - P(.64, .98, k.out));
    o.edge.visible = t > .66 && t < 1.8 && (t < .95 || Math.sin((t - .95) * 16) > -.6);
    // each tool is a lever on the wedge: its slope alone decides how high the tip and the pin are
    const r = .032, sx = -.1, sy = 1.19, up = m => sy + 2 * r * Math.sqrt(1 + m * m) + m * (.135 - sx) - 1.15;
    const place = (q, m, out) => {
      const th = Math.atan(m), tx = .152 - r * Math.abs(Math.sin(th)), y = sy + r * Math.sqrt(1 + m * m) + m * (tx - sx);
      q.position.set(tx - out * Math.cos(th), y - out * Math.sin(th), .15); q.rotation.z = th;
      return [q.position.x - .5 * Math.cos(th), q.position.y - .5 * Math.sin(th) + .025, .18];
    };
    const m1 = k.lerp(-.485, .26, P(1.78, 2.3) - P(3.98, 4.1)), m2 = k.lerp(-.485, .26, P(5.05, 5.5));
    const s1 = 1.9 * (1 - P(1.3, 1.75, k.out) + P(4.1, 4.42, k.in)), s2 = 1.9 * (1 - P(4.5, 5.0, k.out));
    const p1 = place(o.stick, m1, s1), p2 = place(o.pencil, m2, s2);
    o.stick.visible = t > 1.3 && t < 4.42; o.pencil.visible = t > 4.5;
    const bar = P(2.55, 3.05) - P(4.3, 4.55) + P(5.85, 6.2);
    const rest = bar > .01 ? .162 : t > 4.45 && t < 4.8 ? .162 * h_fall(k, t, 4.55, .12) : 0;
    const pin = Math.max(rest, t > 1.75 && t < 4.1 ? up(m1) : 0, t > 5.0 ? up(m2) : 0, 0), wob = t < .5 ? .1 * h_rat(t, 0, .48) : 0;
    h_dset(o, .95 * (P(3.12, 3.65) - P(3.9, 4.28)) + .85 * P(6.25, 6.85), bar + wob, pin);
    h_cam(K, t, d, [
      [0, [-.45, 1.5, 4.5], [-.6, 1.45, 3.9], [.02, 1.08, .1], [-.04, 1.14, .1]],
      [3.1, [-.3, 1.55, 5.9], [.05, 1.5, 5.75], [0, .8, 0]],
      [4.4, [-.35, 1.5, 4.9], [.05, 1.5, 5.4], [-.03, 1.0, .05], [0, .9, .05]]]);
    if (t > .7 && t < 1.75) K.label('SLOT', [.025, 1.3, .165], { p: t < 1.5 ? k.prog(t, .7, .92) : 1 - k.prog(t, 1.58, 1.75), dx: -190, dy: -400 });
    h_lab(K, k, 'STICK', p1, t, 1.8, 3.08, -40, -300);
    h_lab(K, k, 'PENCIL', p2, t, 4.95, 6.3, -40, -300);
  }
};

window.SCENES[5] = {
  build(K, k) {
    const o = h_machine(K, k, 6), T = [0, -h_PI / 2, 0], quiet = g => g.traverse(q => { q.castShadow = false; });
    // cylinder: brass faces right up to its edge, orange stays on the housing, bores and keyway are dark
    const cut = K.mat('matte', K.CUT), br = K.mat('metal', h_BRASS), bore = K.mat('metal', '#a97a26', { double: true }), body = K.mat('metal', '#eeb33c', { metal: .75, rough: .34 }), face = K.mat('paint', '#f0bd45');
    o.plug.children.forEach(q => { if (q.material === cut || (Math.abs(q.position.x - .76) < .001 && Math.abs(q.position.y - h_P) < .001)) q.visible = false; else if (q.material === br) q.material = body; else if (q.material === bore) q.material = K.mat('matte', '#2a2019', { double: true }); });
    const F = (x1, x2, y1, y2) => o.plug.add(K.box(x2 - x1, y2 - y1, .006, face, { at: [(x1 + x2) / 2, (y1 + y2) / 2, .003], r: 0, cast: false }));
    const W = (x1, x2, y2) => o.plug.add(K.box(x2 - x1, y2 + .204, .003, 'matte', { color: '#191b23', at: [(x1 + x2) / 2, (y2 - .204) / 2, -.0285], r: 0, cast: false }));
    const e = [-.56, ...h_X.flatMap(x => [x - h_h, x + h_h]), .6]; for (let i = 0; i < e.length - 1; i++) { if (i % 2 === 0) F(e[i], e[i + 1], .176, h_R); W(e[i], e[i + 1], i % 2 ? -.046 : .174); }
    W(-.62, -.56, .174); F(-.56, .6, -h_R, -.206); F(-.618, -.562, .176, .395); F(-.618, -.562, -.395, -.206);
    o.low.forEach((q, i) => q.add(K.cyl(.05, .05, .004, 'paint', { color: '#fff0b0', at: [0, h_L[i] - .001, 0], cast: false })));
    o.plug.add(K.cyl(.31, .31, .064, body, { at: [.65, 0, 0], rot: [0, 0, h_PI / 2] }), K.many(12, K.box(.066, .01, .035, 'matte', { color: '#5a3d0c', r: 0 }), i => ({ at: [.65, .308 * Math.cos(i * h_PI / 6), .308 * Math.sin(i * h_PI / 6)], rot: [i * h_PI / 6, 0, 0] })), K.cyl(.045, .045, .13, 'metal', { color: '#ffcf4a', at: [.745, .25, 0], rot: [0, 0, h_PI / 2] }));
    o.bolt.clear();
    o.bolt.add(h_b(K, .7, .845, .297, .36, -.05, .31, h_STEEL), h_b(K, .7, .845, .14, .203, -.05, .31, h_STEEL), h_b(K, .815, .845, .14, .36, -.05, .31, h_STEEL), h_b(K, .695, .825, .34, .8, -.085, .09, h_STEEL, 'metal', .015));
    // the front half of the steel casing: the lock is closed while we swing round from its end, then this half is taken off
    const RIM = '#6f7a8a';
    o.front = K.group(h_b(K, -.56, .6, -.46, h_H, .002, .46, RIM, 'metal', .015), h_b(K, -.57, .61, h_H, h_H + .06, .002, .47, '#7d8896'),
      K.slab(h_arc(.4, -h_PI / 2, h_PI / 2), .06, 'metal', { color: h_BRASS, rot: T, at: [-.59, 0, .002], bevel: 0 }), h_b(K, -.624, -.6, -.205, .175, .002, .03, '#1d2027', 'matte', 0),
      K.slab([[.002, -.4], [.38, -.4], [.38, .855], [.002, .855]], .004, 'matte', { color: K.CUT, rot: T, at: [-.563, 0, 0], bevel: 0, cast: false }),
      ...[-.45, .5].map(x => K.cyl(.045, .045, .035, 'metal', { color: h_STEEL, at: [x, h_H + .075, .24], seg: 6 })));
    o.endB = K.slab([[-.37, -.4], [0, -.4], [0, .855], [-.37, .855]], .004, 'matte', { color: K.CUT, rot: T, at: [-.563, 0, 0], bevel: 0, cast: false });
    o.m.add(o.front, o.endB);
    // nothing that hangs above the picture may throw a shadow on the wall
    quiet(o.front); quiet(o.lid);
    // one bracket under all five pins
    const Y = { color: '#ffffff', r: 0, cast: false, mat: { power: 1.2 } };
    o.brk = K.group(K.box(.93, .018, .012, 'glow', { ...Y, at: [0, -.13, .075] }), ...h_X.map(x => K.box(.016, .06, .012, 'glow', { ...Y, at: [x, -.095, .075] })));
    o.m.add(o.brk); return o;
  },
  draw(o, t, d, k, K) {
    const P = (a, b, e) => k.prog(t, a, b, e);
    // the front half of the casing comes away once the camera is nearly round
    o.front.visible = t < 1.66; o.front.position.set(0, 3.6 * k.in(k.clamp((t - 1.02) / .64)), .55 * P(.8, 1.14)); o.endB.visible = t < 1.66;
    const lid = 1.9 * (P(1.72, 2.2, k.in) - P(6.0, 6.7));
    h_set(o, { lifts: [h_Y0, h_Y0, h_Y0, h_Y0, h_Y0], a: 0, lid }); o.lid.visible = lid < 1.88;
    for (let i = 1; i < 5; i++) { const l = 2.4 + i * .14, u = 3.7 + i * .15, q = 4.95 + i * .14; o.low[i].visible = t > l; o.low[i].position.y += 2 * h_fall(k, t, l); o.up[i].visible = t > u; o.up[i].position.y += 1.9 * h_fall(k, t, u); o.spr[i].visible = t > q; o.spr[i].position.y += 1.8 * h_fall(k, t, q, .4); }
    const bp = P(3.0, 3.35) * (1 - P(4.7, 4.9)); o.brk.visible = bp > .01; o.brk.scale.x = Math.max(.01, bp);
    if (t < 2.32) {
      // from the end view of the last scene round to the side view
      const e = P(.05, 1.5, x => x * x * (3 - 2 * x)), az = k.lerp(1.3, .16, e) - .05 * t, R = k.lerp(4.2, 5.9, e), L = [k.lerp(-.4, .1, e), k.lerp(.96, .85, e), 0];
      const c1 = [L[0] - Math.sin(az) * R, k.lerp(1.42, 1.65, e), Math.cos(az) * R];
      K.shot(c1, c1, L, L, 0, { t, fov: 40 });
    } else {
      const p = (t - 2.32) / (d - 2.32); K.shot([.35, 1.75, 5.6], [-.15, 1.65, 5.2], [.12, .82, 0], [.12, .82, 0], p, { t, fov: 40 });
    }
    h_lab(K, k, 'FIVE PINS', [0, h_Y - .135, .08], t, 3.05, 4.9, 0, 165); h_lab(K, k, 'SPRINGS', [.2, h_Y + .72, .05], t, 5.3, 7.3, 130, -330);
  }
};

window.SCENES[6] = {
  build(K, k) {
    const KB = K.mat('metal', '#ffd25a', { metal: .5, rough: .3 }), o = { world: K.bench() }, S = o.rack = K.group(); S.scale.setScalar(1.45); S.position.x = -.03;
    S.add(h_b(K, -.6, .64, 0, .3, -.2, .1, h_BASE, 'metal', .02), h_b(K, -.62, -.56, .3, 1.08, -.18, -.04, h_DARK), h_b(K, .6, .66, .3, 1.08, -.18, -.04, h_DARK));
    for (const [a, b] of [[.74, .8], [.98, 1.05]]) { const c = h_comb(K, a, b, h_DARK); c.children[0].scale.y = .35; S.add(c); }
    // round sticks of the same smooth wood as the stick that lifted the first pin
    o.sticks = h_X.map((_, n) => K.group(K.cyl(.043, .043, .45, 'matte', { color: '#cf9250' }), K.many(16, K.box(.0036, .14, .0016, 'matte', { color: '#9a622c', r: 0, cast: false }), i => { const a = i * 2.4 + n; return { at: [.0427 * Math.sin(a), -.13 + .26 * k.rand(i + n * 17), .0427 * Math.cos(a)], rot: [0, a, 0], s: [1, .5 + .7 * k.rand(i + n * 5 + 9), 1] }; })));
    o.low = h_L.map(L => h_low(K, L)); o.up = h_L.map(() => h_up(K)); S.add(...o.sticks, ...o.low, ...o.up);
    // thick line through the five cuts, and a mark on every cut
    o.line = K.group(K.box(1.16, .026, .01, 'glow', { color: '#00d8ff', at: [.58, 0, 0], r: 0, cast: false, mat: { power: 1.1 } })); o.line.position.set(-.56, .9, .074);
    o.marks = h_X.map(x => K.box(.12, .034, .01, 'glow', { color: '#ffffff', at: [x, .9, .082], r: 0, cast: false, mat: { power: 1.4 } })); S.add(o.line, ...o.marks);
    // a plain brass strip: the notches are still full, and there is no bow yet
    const key = o.key = h_key(K, h_C, null, KB), p = h_prof(h_C);
    o.bow = K.group(key.children[1], key.children[2]); key.add(o.bow);
    o.fill = h_X.map((x, i) => K.slab([[x - .1, .15], [x - .1, h_yAt(p, x - .1) - .002], [x - .025, h_C[i]], [x + .025, h_C[i]], ...(i < 4 ? [[x + .1, h_yAt(p, x + .1) - .002], [x + .1, .15]] : [[.47, h_C[4] + .013], [.556, -.05], [.556, .15]])], .053, KB, { bevel: 0 })); key.add(...o.fill);
    o.stand = h_stand(K, .75, key);
    // cutting wheel on a rail
    o.gantry = K.group(h_b(K, -1.2, -1.12, 0, 1.9, -.05, .05, h_DARK), h_b(K, 1.02, 1.1, 0, 1.9, -.05, .05, h_DARK), h_b(K, -1.2, 1.1, 1.8, 1.9, -.05, .05, h_STEEL), h_b(K, -1.26, -1.06, 0, .05, -.3, .3, h_BASE), h_b(K, .96, 1.16, 0, .05, -.3, .3, h_BASE));
    o.spin = K.group(K.lathe([[0, -.1], [.08, -.1], [.186, -.025], [.186, .025], [.08, .1], [0, .1]], 'metal', { color: '#c3cad4' }),
      K.many(18, K.box(.044, .046, .034, 'metal', { color: '#f4f6f9', r: 0 }), i => ({ at: [.183 * Math.cos(i * h_PI / 9), 0, .183 * Math.sin(i * h_PI / 9)], rot: [0, -i * h_PI / 9, 0] })),
      K.many(5, K.cyl(.02, .02, .17, 'matte', { color: '#262b34', seg: 16 }), i => ({ at: [.12 * Math.cos(i * h_PI * .4), 0, .12 * Math.sin(i * h_PI * .4)] })),
      K.cyl(.055, .055, .22, 'metal', { color: h_BRASS }));
    const mid = K.group(o.spin); mid.rotation.z = h_PI / 2; mid.scale.setScalar(1.2);
    o.wheel = K.group(mid, K.cyl(.025, .025, .34, 'metal', { color: h_BRASS, rot: [0, 0, h_PI / 2] }), h_b(K, -.165, -.135, -.03, .32, -.03, .03, h_DARK), h_b(K, .135, .165, -.03, .32, -.03, .03, h_DARK), h_b(K, -.165, .165, .28, .33, -.04, .04, h_DARK), K.cyl(.028, .028, .6, 'metal', { color: h_STEEL, at: [0, .62, 0] }));
    o.slideG = K.group(h_b(K, -.09, .09, 1.77, 1.93, -.08, .08, '#3568c9', 'paint', .02));
    o.chips = K.spray({ n: 50, from: [0, 0, .05], dir: [0, .8, 1.2], spread: .5, life: .3, size: .01, kind: 'spark' }); o.gantry.add(o.wheel, o.slideG, o.chips);
    o.world.put(S, o.stand.g, o.gantry, K.lamp('#fff0dc', 10, [-2.2, 2.2, 4.4], 14)); return o;
  },
  draw(o, t, d, k, K) {
    const P = (a, b, e) => k.prog(t, a, b, e), A = 3.95, B = 6.6, one = t < A; o.rack.visible = one; o.stand.g.visible = !one; o.gantry.visible = !one && t < B;
    // sticks are up early, then the line holds
    h_X.forEach((x, i) => { const y = -.12 * (1 - P(.02 + i * .1, .42 + i * .1)), T = .9 - h_L[i] + y;
      o.sticks[i].position.set(x, T - .225, 0); o.low[i].position.set(x, T, 0); o.up[i].position.set(x, T + h_L[i], 0);
      const own = Math.sin(h_PI * k.clamp((t - 1.95 - i * .2) / .4)), all = t > 3.1 ? .6 + .4 * Math.sin((t - 3.1) * 11) : 0, s = Math.max(own, all); o.marks[i].visible = s > .02; o.marks[i].scale.set(1, Math.max(.02, s), 1); });
    const lp = P(.8, 1.12); o.line.visible = lp > .002; o.line.scale.set(Math.max(.002, lp), 1 + .22 * Math.sin(t * 6), 1);
    // each cut: come down into the brass, stay in the notch, lift, move on
    const T0 = 4.47, dt = .4, X = i => .276 + 1.2 * h_X[i], floor = i => .75 + 1.2 * h_C[i], high = 1.2, n = Math.round(k.clamp((t - T0) / dt, 0, 4)), u = (t - T0 - n * dt) / dt;
    const depth = u < 0 ? k.prog(u, -.4, -.12) : 1 - k.prog(u, .2, .36);
    let x = X(n);
    if (u > .36 && n < 4) x = k.lerp(X(n), X(n + 1), k.clamp((u - .36) / .24));
    else if (u < -.4 && n > 0) x = k.lerp(X(n - 1), X(n), k.clamp((u + .64) / .24));
    if (n === 0 && t < T0 - .16) x = k.lerp(.2, X(0), P(3.9, 4.28)); if (t > 6.23) x = k.lerp(X(4), .86, P(6.23, 6.6));
    o.wheel.position.set(x, k.lerp(high, floor(n) + .243, depth), 0); o.spin.rotation.y = t * 9; o.slideG.position.x = x;
    o.chips.position.set(x, floor(n) + .02, 0); o.chips.visible = u > -.28 && u < .24; o.chips.tick(t - 4.0, 2.6);
    o.fill.forEach((q, i) => (q.visible = t < T0 + (i - .1) * dt)); o.stand.hold.position.x = .276;
    // the bow slides onto the end of the notched strip, and only then it is a key
    o.bow.visible = t > B; o.bow.position.x = -1.5 * (1 - P(6.65, 7.3));
    o.stand.top.rotation.y = t < B ? 0 : k.lerp(-.2, 2 * h_PI, P(7.1, 8.75, q => q * q * (3 - 2 * q))) + (t > 8.75 ? .07 * Math.sin((t - 8.75) * 1.8) : 0);
    h_cam(K, t, d, [
      [0, [.35, 1.6, 6.0], [-.15, 1.5, 5.7], [0, .85, 0]],
      [A, [-3.45, 2.0, 6.0], [-3.0, 1.9, 6.15], [-.06, .92, 0], [-.04, .92, 0]],
      [B, [.2, 1.35, 6.1], [-.05, 1.2, 5.8], [-.02, .68, 0], [-.01, .68, 0]]]);
    h_lab(K, k, 'STICKS', [-.03, .52, .08], t, .55, 2.6, 0, 165); h_lab(K, k, 'ONE LINE', [.77, 1.305, .11], t, 2.8, 3.95, -20, -350);
    h_lab(K, k, 'KEY', [-.74, .9, .04], t, 8.65, 10.3, 60, -280);
  }
};

window.SCENES[7] = {
  build(K, k) {
    const o = h_machine(K, k, 8, { mat: K.mat('metal', '#ffd25a', { metal: .5, rough: .3 }) });
    // cylinder: brass faces right up to its edge, orange stays on the housing, bores and keyway are dark
    const cut = K.mat('matte', K.CUT), br = K.mat('metal', h_BRASS), bore = K.mat('metal', '#a97a26', { double: true }), body = K.mat('metal', '#eeb33c', { metal: .75, rough: .34 }), face = K.mat('paint', '#f0bd45');
    o.plug.children.forEach(q => { if (q.material === cut || (Math.abs(q.position.x - .76) < .001 && Math.abs(q.position.y - h_P) < .001)) q.visible = false; else if (q.material === br) q.material = body; else if (q.material === bore) q.material = K.mat('matte', '#2a2019', { double: true }); });
    const F = (x1, x2, y1, y2) => o.plug.add(K.box(x2 - x1, y2 - y1, .006, face, { at: [(x1 + x2) / 2, (y1 + y2) / 2, .003], r: 0, cast: false }));
    const W = (x1, x2, y2) => o.plug.add(K.box(x2 - x1, y2 + .204, .003, 'matte', { color: '#191b23', at: [(x1 + x2) / 2, (y2 - .204) / 2, -.0285], r: 0, cast: false }));
    const e = [-.56, ...h_X.flatMap(x => [x - h_h, x + h_h]), .6]; for (let i = 0; i < e.length - 1; i++) { if (i % 2 === 0) F(e[i], e[i + 1], .176, h_R); W(e[i], e[i + 1], i % 2 ? -.046 : .174); }
    W(-.62, -.56, .174); F(-.56, .6, -h_R, -.206); F(-.618, -.562, .176, .395); F(-.618, -.562, -.395, -.206);
    // light outline along the cut edge of the key
    o.key.add(K.slab([...o.prof, ...o.prof.map(([x, y]) => [x, y - .017]).reverse()], .004, 'glow', { color: '#fff4cc', at: [0, 0, .03], bevel: 0, cast: false, mat: { power: .7 } }));
    // bright cut on every lower pin, dark rim on every bore: they face us once the solid half has come round
    o.low.forEach((q, i) => q.add(K.cyl(.05, .05, .004, 'paint', { color: '#fff0b0', at: [0, h_L[i] - .001, 0], cast: false })));
    o.bores = K.group(...h_X.map(x => K.ring(h_h + .006, .006, 'matte', { color: '#3a2608', at: [x, .338, 0], rot: [-h_PI / 2, 0, 0], arc: h_PI, cast: false }))); o.plug.add(o.bores);
    // end disc with notches, peg, and a fork that is open to the front
    o.plug.add(K.cyl(.31, .31, .064, body, { at: [.65, 0, 0], rot: [0, 0, h_PI / 2] }), K.many(12, K.box(.066, .01, .035, 'matte', { color: '#5a3d0c', r: 0 }), i => ({ at: [.65, .308 * Math.cos(i * h_PI / 6), .308 * Math.sin(i * h_PI / 6)], rot: [i * h_PI / 6, 0, 0] })), K.cyl(.045, .045, .13, 'metal', { color: '#ffcf4a', at: [.745, .25, 0], rot: [0, 0, h_PI / 2] }));
    o.bolt.clear();
    o.bolt.add(h_b(K, .7, .845, .297, .36, -.05, .31, h_STEEL), h_b(K, .7, .845, .14, .203, -.05, .31, h_STEEL), h_b(K, .815, .845, .14, .36, -.05, .31, h_STEEL), h_b(K, .695, .825, .34, .8, -.085, .09, h_STEEL, 'metal', .015));
    // plain dark back of the socket
    o.m.add(K.box(.175, .235, .002, 'matte', { color: '#12141a', at: [.78, .72, -.0885], r: 0, cast: false }));
    o.world.put(K.lamp('#fff0dc', 15, [.2, 2.8, 4.4], 14));
    return o;
  },
  draw(o, t, d, k, K) {
    // the top of the cylinder comes round towards us and brings the lower pins with it
    const a = 1.42 * k.prog(t, 6.9, 8.15, x => x * x * (3 - 2 * x)) + .004 * h_rat(t, 3.95, 4.6);
    h_set(o, { shift: k.lerp(-.8, 0, k.prog(t, .1, 3.85, h_soft)), a });
    o.bores.visible = Math.abs(a) > .05; o.bolt.position.y = .25 * (Math.cos(a) - 1);
    h_line(o, k.prog(t, 3.85, 4.45)); o.line.scale.y = 2 + .4 * Math.sin(t * 6);
    // the whole key and the whole post stay in the picture in every shot
    h_cam(K, t, d, [
      [0, [-.1, 1.75, 7.7], [-.35, 1.65, 6.9], [-.4, .84, 0], [-.23, .84, 0]],
      [1.3, [-.45, 1.4, 6.75], [.1, 1.32, 5.65], [-.23, .92, 0], [0, .96, 0]],
      [6.6, [-.2, 2.6, 6.3], [.3, 2.4, 6.0], [.04, .84, 0], [.05, .86, 0]]]);
    h_lab(K, k, 'NOTCH', [-.2, h_Y + .005, .03], t, 3.4, 5.3, -110, 170); h_lab(K, k, 'ONE LINE', [.3, h_Y + h_R, .08], t, 5.4, 6.6, 0, -430);
    // arrow beside the bolt, along the way it travels
    if (t > 7.5) K.arrow([1.1, h_Y + .8, .05], [1.1, h_Y + .36, .05], k.prog(t, 7.5, 8.15), '#ffd21f', 18);
    h_lab(K, k, 'BOLT', [.77, h_Y + .66 + o.bolt.position.y, .1], t, 7.7, 9.9, -10, -400);
  }
};

window.SCENES[8] = {
  build(K, k) {
    const o = h_machine(K, k, 9, { cuts: h_GC, color: '#35b365', mat: 'paint' }), L = h_L[3];
    // cylinder: brass faces right up to its edge, orange stays on the housing, bores and keyway are dark
    const cut = K.mat('matte', K.CUT), br = K.mat('metal', h_BRASS), bore = K.mat('metal', '#a97a26', { double: true }), body = K.mat('metal', '#eeb33c', { metal: .75, rough: .34 }), face = K.mat('paint', '#f0bd45');
    o.plug.children.forEach(q => { if (q.material === cut || (Math.abs(q.position.x - .76) < .001 && Math.abs(q.position.y - h_P) < .001)) q.visible = false; else if (q.material === br) q.material = body; else if (q.material === bore) q.material = K.mat('matte', '#2a2019', { double: true }); });
    const F = (x1, x2, y1, y2) => o.plug.add(K.box(x2 - x1, y2 - y1, .006, face, { at: [(x1 + x2) / 2, (y1 + y2) / 2, .003], r: 0, cast: false }));
    const W = (x1, x2, y2) => o.plug.add(K.box(x2 - x1, y2 + .204, .003, 'matte', { color: '#191b23', at: [(x1 + x2) / 2, (y2 - .204) / 2, -.0285], r: 0, cast: false }));
    const e = [-.56, ...h_X.flatMap(x => [x - h_h, x + h_h]), .6]; for (let i = 0; i < e.length - 1; i++) { if (i % 2 === 0) F(e[i], e[i + 1], .176, h_R); W(e[i], e[i + 1], i % 2 ? -.046 : .174); }
    W(-.62, -.56, .174); F(-.56, .6, -h_R, -.206); F(-.618, -.562, .176, .395); F(-.618, -.562, -.395, -.206);
    o.low.forEach((q, i) => q.add(K.cyl(.05, .05, .004, 'paint', { color: '#fff0b0', at: [0, h_L[i] - .001, 0], cast: false })));
    o.plug.add(K.cyl(.31, .31, .064, body, { at: [.65, 0, 0], rot: [0, 0, h_PI / 2] }), K.many(12, K.box(.066, .01, .035, 'matte', { color: '#5a3d0c', r: 0 }), i => ({ at: [.65, .308 * Math.cos(i * h_PI / 6), .308 * Math.sin(i * h_PI / 6)], rot: [i * h_PI / 6, 0, 0] })), K.cyl(.045, .045, .13, 'metal', { color: '#ffcf4a', at: [.745, .25, 0], rot: [0, 0, h_PI / 2] }));
    o.bolt.clear();
    o.bolt.add(h_b(K, .7, .845, .297, .36, -.05, .31, h_STEEL), h_b(K, .7, .845, .14, .203, -.05, .31, h_STEEL), h_b(K, .815, .845, .14, .36, -.05, .31, h_STEEL), h_b(K, .695, .825, .34, .8, -.085, .09, h_STEEL, 'metal', .015));
    // the fourth pin stays brass and gets a thick bright outline
    o.out = K.slab([[-.079, L], [-.079, .064], [-.028, -.018], [.028, -.018], [.079, .064], [.079, L]], .004, 'glow', { color: '#ffffff', at: [0, 0, .066], bevel: 0, cast: false, mat: { power: 1.3 }, holes: [[[-.061, L - .004], [-.061, .07], [-.02, .001], [.02, .001], [.061, .07], [.061, L - .004]].reverse()] });
    o.low[3].add(o.out);
    // the gap between the glowing line and the cut of that pin, filled in a warning colour with a dark edge
    const gl = (w, h, x, y, z, color, power) => K.box(w, h, .004, 'glow', { color, at: [x, y, z], r: 0, cast: false, mat: { power } });
    o.band = K.group(gl(.19, .027, 0, 0, 0, '#ff0a4f', 1), K.box(.202, .036, .003, 'matte', { color: '#1c0410', at: [0, 0, -.003], r: 0, cast: false })); o.band.position.set(.2, h_R + .0225, .079);
    o.cutMark = K.group(gl(.2, .009, 0, 0, 0, '#ffffff', 1.6)); o.cutMark.position.set(.2, h_R + .039, .084);
    // curved arrow round the end disc: over the top and down the front
    const A = { color: '#ffd21f', cast: false, mat: { power: 1.1 } }, r = .43, f1 = .3, f2 = 1.72;
    o.turn = K.group(K.tube(Array.from({ length: 13 }, (_, i) => { const f = f1 + (f2 - f1) * i / 12; return [0, r * Math.cos(f), r * Math.sin(f)]; }), .02, 'glow', A), K.cone(.055, .13, 'glow', { ...A, at: [0, r * Math.cos(f2 + .12), r * Math.sin(f2 + .12)], rot: [f2 + .12 + h_PI / 2, 0, 0] }));
    o.turn.position.set(.65, 0, 0);
    // burst where the pin strikes the housing
    const Y = { color: '#fff04a', cast: false, mat: { power: 1.6 } };
    o.flash = K.group(K.ball(.022, 'glow', Y), ...Array.from({ length: 8 }, (_, i) => { const a = i * h_PI / 4 + .2; return K.box(i % 2 ? .04 : .07, .013, .006, 'glow', { ...Y, at: [.08 * Math.cos(a), .08 * Math.sin(a), 0], rot: [0, 0, a], r: 0 }); }));
    o.flash.position.set(.2, h_R + .02, .12);
    o.m.add(o.band, o.cutMark, o.turn, o.flash); return o;
  },
  draw(o, t, d, k, K) {
    const shift = k.lerp(-.95, 0, k.prog(t, .1, 2.5, h_soft));
    // one try: start to turn, stop dead on the pin, fall back
    const T0 = 5.0, C = .66, on = t >= T0, u = on ? ((t - T0) % C) / C : 0;
    const j = !on ? 0 : u < .2 ? k.in(u / .2) : u < .6 ? 1 - .3 * Math.abs(Math.sin((u - .2) * 26)) * Math.exp(-(u - .2) * 13) : 1 - k.prog(u, .6, .92);
    const hit = on && u >= .2 ? k.clamp((.7 - u) / .2) : 0;
    h_set(o, { shift, a: .018 * h_rat(t, 2.6, 3.1) + .055 * j }); o.bolt.position.y = 0;
    o.out.visible = t > 3.25;
    h_line(o, k.prog(t, 2.6, 3.15)); o.line.scale.y = 1;
    const p = k.prog(t, 3.3, 3.5), q = k.prog(t, 3.4, 3.7); o.cutMark.visible = p > 0; o.cutMark.scale.x = Math.max(.002, p);
    o.band.visible = q > 0; o.band.scale.set(Math.max(.002, q), 1 + (t > 3.8 && t < 4.9 ? .1 * Math.sin(t * 12) : 0), 1);
    o.turn.visible = t > 4.9; o.turn.rotation.x = k.lerp(-.5, 0, j);
    o.flash.visible = hit > .02; o.flash.scale.setScalar(Math.max(.01, hit * (1.25 + .2 * Math.sin(t * 40))));
    h_cam(K, t, d, [
      [0, [-.55, 1.7, 8.0], [.05, 1.6, 6.0], [-.47, .82, 0], [0, .82, 0]],
      [3.2, [.28, 1.27, 1.65], [.22, 1.24, 1.32], [.2, 1.15, 0], [.2, 1.16, 0]],
      [4.9, [1.8, 1.8, 5.5], [1.6, 1.7, 5.3], [.08, .92, 0], [.08, .93, 0]]]);
    h_lab(K, k, 'GREEN KEY', [-.85 + shift, h_Y + .12, .05], t, 1.5, 3.1, 90, -470);
    h_lab(K, k, 'TOO HIGH', [.28, h_Y + h_R + .024, .085], t, 3.95, 4.9, 0, -400);
  }
};

window.SCENES[9] = {
  build(K, k) {
    const KB = K.mat('metal', '#ffd25a', { metal: .5, rough: .3 }), o = h_machine(K, k, 10, { mat: KB }), key = h_key(K, h_C, null, KB);
    // cylinder: brass faces right up to its edge, orange stays on the housing, bores and keyway are dark
    const cut = K.mat('matte', K.CUT), br = K.mat('metal', h_BRASS), bore = K.mat('metal', '#a97a26', { double: true }), body = K.mat('metal', '#eeb33c', { metal: .75, rough: .34 }), face = K.mat('paint', '#f0bd45');
    o.plug.children.forEach(q => { if (q.material === cut || (Math.abs(q.position.x - .76) < .001 && Math.abs(q.position.y - h_P) < .001)) q.visible = false; else if (q.material === br) q.material = body; else if (q.material === bore) q.material = K.mat('matte', '#2a2019', { double: true }); });
    const F = (x1, x2, y1, y2) => o.plug.add(K.box(x2 - x1, y2 - y1, .006, face, { at: [(x1 + x2) / 2, (y1 + y2) / 2, .003], r: 0, cast: false }));
    const W = (x1, x2, y2) => o.plug.add(K.box(x2 - x1, y2 + .204, .003, 'matte', { color: '#191b23', at: [(x1 + x2) / 2, (y2 - .204) / 2, -.0285], r: 0, cast: false }));
    const e = [-.56, ...h_X.flatMap(x => [x - h_h, x + h_h]), .6]; for (let i = 0; i < e.length - 1; i++) { if (i % 2 === 0) F(e[i], e[i + 1], .176, h_R); W(e[i], e[i + 1], i % 2 ? -.046 : .174); }
    W(-.62, -.56, .174); F(-.56, .6, -h_R, -.206); F(-.618, -.562, .176, .395); F(-.618, -.562, -.395, -.206);
    // light outline along the cut edge, on the key in the lock and on the key on the stand
    for (const q of [o.key, key]) q.add(K.slab([...o.prof, ...o.prof.map(([x, y]) => [x, y - .017]).reverse()], .004, 'glow', { color: '#fff4cc', at: [0, 0, .03], bevel: 0, cast: false, mat: { power: .7 } }));
    o.low.forEach((q, i) => q.add(K.cyl(.05, .05, .004, 'paint', { color: '#fff0b0', at: [0, h_L[i] - .001, 0], cast: false })));
    o.plug.add(K.cyl(.31, .31, .064, body, { at: [.65, 0, 0], rot: [0, 0, h_PI / 2] }), K.many(12, K.box(.066, .01, .035, 'matte', { color: '#5a3d0c', r: 0 }), i => ({ at: [.65, .308 * Math.cos(i * h_PI / 6), .308 * Math.sin(i * h_PI / 6)], rot: [i * h_PI / 6, 0, 0] })), K.cyl(.045, .045, .13, 'metal', { color: '#ffcf4a', at: [.745, .25, 0], rot: [0, 0, h_PI / 2] }));
    o.bolt.clear();
    o.bolt.add(h_b(K, .7, .845, .297, .36, -.05, .31, h_STEEL), h_b(K, .7, .845, .14, .203, -.05, .31, h_STEEL), h_b(K, .815, .845, .14, .36, -.05, .31, h_STEEL), h_b(K, .695, .825, .34, .8, -.085, .09, h_STEEL, 'metal', .015));
    // one common baseline just above the key, and five thick arrows from it down to the notches
    const C = { color: '#ff2d8a', cast: false, mat: { power: .9 } };
    o.topY = .205;
    o.baseLine = K.group(K.box(1, .02, .02, 'glow', { color: '#ffffff', at: [.5, 0, 0], r: 0, cast: false, mat: { power: 1.1 } })); o.baseLine.position.set(-.5, o.topY + .01, .02); key.add(o.baseLine);
    o.dims = h_X.map((x, i) => {
      const len = o.topY - h_C[i] - .004, g = K.group(), q = { g, len, line: K.group(K.box(.028, 1, .02, 'glow', { ...C, at: [0, -.5, 0], r: 0 })), head: K.cone(.034, .042, 'glow', { ...C, rot: [h_PI, 0, 0] }) };
      g.add(q.line, q.head); g.position.set(x, o.topY, .02); key.add(g); return q;
    });
    o.stand = h_stand(K, .8, key); o.world.put(o.stand.g); return o;
  },
  draw(o, t, d, k, K) {
    const one = t < 5.35; o.m.visible = one; o.stand.g.visible = !one;
    // the key is nearly out by the cut to the pins, then its tip leaves and the last pins drop
    h_set(o, { shift: -.95 * k.prog(t, .25, 2.9, x => x * (.75 + .25 * x)) - 1.3 * k.prog(t, 2.9, 3.75, x => x) }); o.key.visible = t < 3.75;
    h_line(o, k.prog(t, 3.75, 4.7)); o.line.scale.y = 1.4 + .4 * Math.sin(t * 7);
    // baseline first, then one arrow after another down to its notch
    const bl = k.prog(t, 5.5, 5.9); o.baseLine.visible = bl > .002; o.baseLine.scale.x = Math.max(.002, bl);
    o.dims.forEach((q, i) => {
      const s = 5.9 + i * .34, l = k.prog(t, s, s + .32), b = 7.7 + i * .16, beat = t > b && t < b + .5 ? Math.sin((t - b) / .5 * h_PI) : 0;
      const end = Math.max(.044, q.len * l);
      q.g.visible = l > .002; q.line.scale.set(1 + .5 * beat, Math.max(.002, end - .04), 1);
      q.head.position.y = -(end - .021); q.head.scale.set(1 + .3 * beat, 1, 1);
    });
    o.stand.top.rotation.y = .16 * Math.sin((t - 5.35) * 1.1 - .7);
    h_cam(K, t, d, [
      [0, [.3, 1.7, 6.1], [-.55, 1.7, 8.2], [0, .8, 0], [-.475, .84, 0]],
      [2.9, [.42, 1.5, 4.85], [.1, 1.4, 4.6], [.2, 1.0, 0]],
      [5.35, [-.2, 2.1, 6.05], [.12, 2.0, 5.75], [-.01, .84, 0], [-.01, .84, 0]]]);
    h_lab(K, k, 'FIVE PINS', [0, h_Y + .15, .06], t, 2.95, 4.6, -160, 290); h_lab(K, k, 'MEASURED', [.276, .8 + 1.2 * (o.topY + .02), .02], t, 8.3, 10.6, 0, -260);
  }
};

window.SFX = [[2, 2.92, 'tick'], [3, 1.4, 'tick'], [5, 12.15, 'tick'], [6, 6.68, 'pop'], [7, 7.28, 'tick'], [8, 8.15, 'ding']];