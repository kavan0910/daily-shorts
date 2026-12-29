const h_R = Math.PI / 180;
// one set of numbers for every scene. Angles in degrees, heights in scene units.
const h_e = 3, h_nest = 19, h_mw = .0035, h_mt = .0055;            // slot play, twist to full mesh, ledge slope, tooth slope
const h_yF = 2.0, h_yL = h_yF - h_mw * 42, h_Cs = 2.24;            // flat ledge, lowest point of the sloped ledge, collar height in a slot
const h_lift = h_mt * h_nest, h_B0 = h_Cs + h_lift, h_Bmin = h_yL + .04, h_SH = .68;
const h_deep = 1.82, h_B1f = h_yF + h_mt * (h_nest - h_e), h_B5 = h_B1f + .03;
const h_u = (k, t, a, b) => k.clamp((t - a) / (b - a));
const h_at = (r, a, y) => [r * Math.sin(a * h_R), y, r * Math.cos(a * h_R)];
const h_tri = a => { const m = ((a % 45) + 45) % 45; return 1 - Math.min(m, 45 - m) / 22.5; };
const h_dist = x => { const m = (((x - h_nest) % 45) + 45) % 45; return Math.min(m, 45 - m); };

// ring sector between two radii and two angles; bottom and top may be functions of the angle
const h_sec = (K, r0, r1, a0, a1, bot, top, m, color, n) => {
  const P = [], N = [], f = x => (typeof x === 'function' ? x : () => x), lo = f(bot), hi = f(top);
  n = n || Math.max(2, Math.ceil((a1 - a0) / 3));
  const quad = (a, b, c, d, dir, nn) => {
    const u = [0, 1, 2].map(i => c[i] - a[i]), v = [0, 1, 2].map(i => d[i] - b[i]);
    let g = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const flip = g[0] * dir[0] + g[1] * dir[1] + g[2] * dir[2] < 0, L = Math.hypot(...g) || 1;
    g = g.map(x => x / L * (flip ? -1 : 1));
    const q = flip ? [a, d, c, b] : [a, b, c, d];
    [0, 1, 2, 0, 2, 3].forEach(i => { P.push(...q[i]); N.push(...(nn ? nn(q[i]) : g)); });
  };
  for (let i = 0; i < n; i++) {
    const x = a0 + (a1 - a0) * i / n, y = a0 + (a1 - a0) * (i + 1) / n, mid = h_at(1, (x + y) / 2, 0);
    quad(h_at(r1, x, lo(x)), h_at(r1, y, lo(y)), h_at(r1, y, hi(y)), h_at(r1, x, hi(x)), mid, p => [p[0] / r1, 0, p[2] / r1]);
    quad(h_at(r0, x, lo(x)), h_at(r0, y, lo(y)), h_at(r0, y, hi(y)), h_at(r0, x, hi(x)), mid.map(c => -c), p => [-p[0] / r0, 0, -p[2] / r0]);
    quad(h_at(r0, x, hi(x)), h_at(r1, x, hi(x)), h_at(r1, y, hi(y)), h_at(r0, y, hi(y)), [0, 1, 0]);
    quad(h_at(r0, x, lo(x)), h_at(r1, x, lo(x)), h_at(r1, y, lo(y)), h_at(r0, y, lo(y)), [0, -1, 0]);
  }
  if (a1 - a0 < 359.9) for (const [a, s] of [[a0, -1], [a1, 1]])
    quad(h_at(r0, a, lo(a)), h_at(r1, a, lo(a)), h_at(r1, a, hi(a)), h_at(r0, a, hi(a)), [s * Math.cos(a * h_R), 0, -s * Math.sin(a * h_R)]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  const q = new THREE.Mesh(g, K.mat(m, color, { double: true }));
  q.castShadow = q.receiveShadow = true;
  return q;
};

// half of a turned part (the back half, or the front half), from its closed outline [[r, y], ...]
const h_half = (K, pts, m, color, front) => {
  const q = [];
  pts.forEach((p, i) => { q.push(new THREE.Vector2(p[0], p[1])); if (i) q.push(new THREE.Vector2(p[0], p[1])); });
  q.push(new THREE.Vector2(pts[0][0], pts[0][1]));
  const body = new THREE.Mesh(new THREE.LatheGeometry(q, 48, front ? -Math.PI / 2 : Math.PI / 2, Math.PI), K.mat(m, color, { double: true }));
  body.castShadow = m !== 'glass'; body.receiveShadow = true;
  const g = K.group(body);
  if (!front) {
    g.saw = K.group([1, -1].map(s => {
      const c = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(p[0] * s, p[1])))), K.mat('matte', K.CUT, { double: true }));
      c.position.z = .001; c.receiveShadow = true; return c;
    }));
    g.add(g.saw);
  }
  return g;
};

// which parts exist at each stage: 1 empty barrel, 2 tube and button, 3 spring, 4 sleeve and plain collar, 5 slanted teeth, 8 sloped ledges
const h_stage = (o, n) => {
  o.tube.visible = o.btn.visible = o.cap.visible = n >= 2;
  o.spring.visible = n >= 3;
  o.spacer.visible = n >= 2 && n < 4;
  o.sleeve.visible = o.collar.visible = n >= 4;
  o.btnPlain.visible = o.colPlain.visible = n < 5;
  o.btnTeeth.visible = o.colTeeth.visible = n >= 5;
  o.slope.visible = n >= 8; o.slope.scale.set(1, 1, 1);
  o.glow.visible = false; o.front.visible = false; o.barrel.saw.visible = true;
  o.ghost.visible = false; o.guide.glow(0);
};
const h_machine = (K, k, stage) => {
  const w = K.bench(), o = { world: w };
  const steel = '#d5d9de', dark = '#4b515c', brass = '#e0a93a', red = '#e3261c', yellow = '#ffc31a', pale = '#dfe4ea', shell = '#f3f0e8', rubber = '#343a44';
  // lighter teal-blue lower wall and cabinets, a warm mat, a warm fill light low in front
  const swap = { '1d3472': '#2a608a', '1c2f63': '#2b5f86', '243b78': '#357199', '1b2030': '#6b645e' };
  w.traverse(q => { if (q.isMesh && q.material.color) { const c = swap[q.material.color.getHexString()]; if (c) q.material = K.mat('matte', c); } });
  w.put(K.lamp('#ffd9a8', 3, [1.5, 1.0, 3.2], 9));
  // stand: holds nothing but the barrel
  w.put(K.box(1.7, .07, .62, 'metal', { color: dark, at: [0, .035, -.85] }), K.box(1.4, .07, .07, 'metal', { color: dark, at: [0, 2.2, -.7] }));
  for (const s of [-1, 1]) {
    w.put(K.cyl(.045, .045, 2.2, 'steel', { color: '#aeb6c1', at: [s * .66, 1.1, -.7] }), K.cyl(.085, .1, .08, 'metal', { color: brass, at: [s * .66, .1, -.7] }), K.ball(.06, 'metal', { color: brass, at: [s * .66, 2.23, -.7] }));
    for (const y of [1.1, 2.06]) w.put(K.tube([[s * .66, y, -.7], [s * .62, y, -.4], [s * .505, y, -.06]], .032, 'steel', { color: '#aeb6c1' }), K.ball(.06, 'metal', { color: dark, at: [s * .66, y, -.7] }), K.ball(.05, 'metal', { color: brass, at: [s * .515, y, -.03] }));
  }
  for (const y of [1.1, 2.06]) w.put(K.ring(.512, .03, 'steel', { color: '#aeb6c1', arc: Math.PI, at: [0, y, 0], rot: [-Math.PI / 2, 0, 0] }));
  // clear barrel: slim nozzle and grip section below, wide chamber above
  o.barrel = h_half(K, [[.15, .47], [.2, .6], [.29, .68], [.29, .9], [.48, 1.06], [.48, h_T], [.44, h_T], [.44, 1.1], [.25, .93], [.25, .7], [.16, .6], [.1, .5], [.1, .47]], 'glass', '#9fb2c8');
  // ribbed dark grip band
  const ribs = [[.288, .7]];
  for (let i = 0; i < 5; i++) { const y = .7 + i * .037; ribs.push([.325, y], [.325, y + .022], [.306, y + .022], [.306, y + .037]); }
  ribs.push([.288, .885]);
  const grip = h_half(K, ribs, 'rubber', rubber);
  // guide: a ring that touches the ink tube, three spokes to the barrel wall, and the seat of the spring
  const hub = h_half(K, [[.0755, .58], [.105, .58], [.105, .68], [.0755, .68]], 'metal', '#5b6370');
  const seat = h_half(K, [[.15, .655], [.2, .655], [.2, .68], [.15, .68]], 'metal', '#5b6370');
  const spokes = [-102, 102, 180].map(a => h_sec(K, .1, .23, a - 9, a + 9, .64, .679, 'metal', '#5b6370'));
  o.guideMat = K.mat('metal', '#5b6370', { double: true }).clone();
  o.guideMat.emissive.set('#ffb648'); o.guideMat.emissiveIntensity = 0;
  [hub.children[0], seat.children[0], ...spokes].forEach(q => { q.material = o.guideMat; });
  o.guide = K.group(hub, seat, spokes);
  o.guide.glow = v => { o.guideMat.emissiveIntensity = v; };
  o.barrel.saw.add(grip.saw, hub.saw, seat.saw);
  // chrome pocket clip on the rear half, high up near the button
  o.clip = K.group(
    h_sec(K, .535, .565, -107, -91, 2.16, h_T - .03, 'chrome', '#e6ebf1'),
    h_sec(K, .478, .565, -107, -91, h_T - .13, h_T - .03, 'chrome', '#e6ebf1'),
    K.ball(.036, 'chrome', { color: '#e6ebf1', at: h_at(.515, -99, 2.19) }));
  // front half that closes the pen: solid, with steel nozzle and the same grip
  o.front = K.group(
    h_half(K, [[.29, .68], [.29, .9], [.48, 1.06], [.48, h_T], [.44, h_T], [.44, 1.1], [.25, .93], [.25, .68]], 'carpaint', shell, true),
    h_half(K, [[.15, .47], [.2, .6], [.29, .68], [.078, .68], [.078, .6], [.1, .47]], 'steel', steel, true),
    h_half(K, ribs, 'rubber', rubber, true));
  w.put(o.barrel, grip, o.guide, o.clip, o.front);
  // ink tube, origin at the height of the collar's fin tops
  o.tube = K.group(
    h_half(K, [[.115, -1.12], [.14, -1.12], [.14, -.72], [.115, -.72]], 'metal', brass),
    K.cyl(.112, .112, .36, 'plastic', { color: '#2146d8', at: [0, -.93, 0] }),
    K.cyl(.139, .139, .03, 'metal', { color: brass, at: [0, -.735, 0] }),
    K.cyl(.139, .1, .05, 'metal', { color: brass, at: [0, -1.115, 0] }),
    K.cyl(.21, .21, .04, 'metal', { color: '#c98f24', at: [0, -.895, 0] }),
    K.cyl(.075, .075, .38, 'metal', { color: brass, at: [0, -1.31, 0] }),
    K.lathe([[0, -1.72], [.012, -1.716], [.02, -1.7], [.032, -1.67], [.07, -1.58], [.075, -1.5], [0, -1.49]], 'steel', { color: '#eef1f5' }));
  o.spring = K.group(K.spring(.17, .645, 7, .0145, 'steel', { color: '#e6ebf1' }));
  // red button with four long guides that stay in the slots through the whole stroke
  o.btnPlain = h_sec(K, .05, .265, 0, 360, -.5145, .1, 'carpaint', red, 96);
  o.btnTeeth = h_sec(K, .05, .265, -26, 334, a => -.524 + .12375 * h_tri(a + 26), .1, 'carpaint', red, 128);
  o.spacer = K.group(K.cyl(.12, .12, .31, 'metal', { color: '#8d96a3', at: [0, -.6695, 0] }), K.cyl(.43, .43, .045, 'metal', { color: '#a6afbb', at: [0, -.575, 0] }));
  o.btn = K.group(o.btnPlain, o.btnTeeth, o.spacer,
    K.lathe([[0, .1], [.265, .1], [.265, .81 + h_S], [.258, .845 + h_S], [.235, .875 + h_S], [.19, .893 + h_S], [0, .9 + h_S]], 'carpaint', { color: red }),
    [0, 1, 2, 3].map(i => h_sec(K, .255, .385, -45 + i * 90 - 13.5, -45 + i * 90 + 13.5, .03, .23 + h_S, 'carpaint', red)));
  o.cap = K.group(h_sec(K, .272, .485, 0, 360, h_T, h_T + .0655, 'steel', steel, 96));
  // yellow collar with four fins, one with the white dot in its black ring
  o.colPlain = h_sec(K, .05, .28, 0, 360, -.72, -.41, 'paint', yellow, 96);
  o.colTeeth = h_sec(K, .05, .28, 0, 360, -.72, a => -.524 + .12375 * h_tri(a), 'paint', yellow, 128);
  o.collar = K.group(o.colPlain, o.colTeeth,
    [0, 1, 2, 3].map(i => h_sec(K, .278, .385, i * 90 - 14, i * 90 + 14, -.66, a => h_mw * (a - i * 90 - 14), 'paint', yellow)),
    K.cyl(.091, .091, .008, 'matte', { color: '#14161b', at: [0, -.36, .385], rot: [Math.PI / 2, 0, 0] }),
    K.cyl(.074, .074, .01, 'matte', { color: '#ffffff', at: [0, -.36, .388], rot: [Math.PI / 2, 0, 0] }));
  // faint mark where the dot stood before the present step; h_set places and fades it
  const mark = K.cyl(.074, .074, .004, 'matte', { color: '#ffffff', at: [0, -.36, .405], rot: [Math.PI / 2, 0, 0], cast: false });
  mark.material = mark.material.clone(); mark.material.transparent = true; mark.material.depthWrite = false; mark.receiveShadow = false;
  o.ghost = K.group(mark); o.ghost.mark = mark;
  // grey sleeve: skin sawn open, four walls hanging from a hoop, open slots between them, thick cyan ledges
  o.slope = K.group(); o.slope.position.y = h_yF;
  o.sleeve = K.group(
    h_half(K, [[.4, h_yF], [.438, h_yF], [.438, h_T], [.4, h_T]], 'plastic', '#8f99a8'),
    h_sec(K, .4, .438, 0, 360, h_T - .0745, h_T, 'plastic', pale, 96), o.slope);
  for (let i = 0; i < 4; i++) {
    const c = i * 90;
    o.sleeve.add(h_sec(K, .292, .4, c - 28, c + 28, h_yF + .042, h_T, 'plastic', pale), h_sec(K, .292, .4, c - 28, c + 28, h_yF, h_yF + .042, 'plastic', h_cyan));
    o.slope.add(h_sec(K, .292, .4, c - 28, c + 14, a => h_mw * (a - c - 14), 0, 'plastic', h_cyan), h_sec(K, .292, .4, c + 14, c + 28, a => h_mw * (a - c - 14) - h_mw * 42, 0, 'plastic', h_cyan));
  }
  o.glow = h_sec(K, .288, .405, -28.3, 28.3, h_yF - .005, h_yF + .047, 'glow', '#2fdcff');
  o.glow.material = o.glow.material.clone(); o.glow.castShadow = false;
  w.put(o.tube, o.spring, o.btn, o.cap, o.collar, o.sleeve, o.glow, o.ghost);
  h_stage(o, stage);
  return o;
};
// the finished cam: n clicks done, q = how far pushed 0..1, r = how far released 0..1. Every height comes from what touches what.
const h_cam = (n, q, r) => {
  const even = n % 2 === 0, e = even ? h_e : 0, B1 = h_yL + h_mt * (h_nest - e), B2 = h_yL + h_mw * (h_nest - e), rest = (even ? h_Cs : h_yF) + h_lift;
  let x, B, C;
  if (r <= 0) {
    B = rest + (h_Bmin - rest) * q;
    if (B >= B1) x = e * Math.min(1, q * 6); else if (B > B2) x = e + (h_nest - e) * (B1 - B) / (B1 - B2); else x = h_nest;
    C = B - h_mt * (h_nest - x);
  } else if (r < .12) { x = h_nest; B = C = h_Bmin + (B2 - h_Bmin) * r / .12; }
  else {
    const end = even ? 1 : .55, v = Math.min(1, (r - .12) / (end - .12)), z = Math.max(0, (r - end) / (1 - end || 1)), stop = even ? 45 : 42;
    x = h_nest + (stop - h_nest) * v; C = h_yL + h_mw * (x - e);
    if (!even && z > 0) { x = 42 + 3 * Math.min(1, z * 3); C = h_yF + (h_Cs - h_yF) * z; }
    B = C + h_mt * h_dist(x);
  }
  return { x: 45 * n + x, B, C };
};
// flat ledges: the button height alone decides turn and collar height
const h_flat = (k, B) => {
  let x;
  if (B >= h_B1f) x = h_e * k.clamp((h_B0 - B) / .06); else if (B > h_yF) x = h_e + (h_nest - h_e) * (h_B1f - B) / (h_B1f - h_yF); else return { x: h_nest, B, C: B };
  return { x, B, C: B - h_mt * (h_nest - x) };
};
// a list of pushes [start, down, hold, up]
const h_run = (k, t, n0, list) => {
  let s = h_cam(n0, 0, 0);
  list.forEach(([a, dn, ho, up], i) => { if (t >= a) s = h_cam(n0 + i, k.prog(t, a, a + dn), k.prog(t, a + dn + ho, a + dn + ho + up)); });
  return s;
};
// places every moving part
const h_set = (o, s, dot = -45) => {
  o.btn.position.set(0, s.B, 0); o.cap.position.set(0, Math.max(0, s.B - h_B0), 0);
  o.collar.position.set(0, s.C, 0); o.collar.rotation.set(0, (dot + s.x) * h_R, 0);
  o.tube.position.set(0, s.C, 0); o.tube.rotation.set(0, 0, 0);
  o.spring.position.set(0, h_SH, 0); o.spring.rotation.set(0, 0, 0); o.spring.scale.set(1, Math.min(1, (s.C - .915 - h_SH) / .645), 1);
  o.sleeve.position.set(0, 0, 0);
  // ghost dot: the last resting place, shown while the collar is on its way to the next one
  const n = Math.floor(s.x / 45 + 1e-6), f = s.x - n * 45, c = v => Math.min(1, Math.max(0, v)), a = .5 * c((f - 6) / 8) * c((45 - f) / 6);
  o.ghost.visible = o.colTeeth.visible && a > .01;
  o.ghost.mark.material.opacity = a;
  o.ghost.position.set(0, n % 2 === 0 ? h_Cs : h_yF, 0); o.ghost.rotation.set(0, (dot + n * 45) * h_R, 0);
};
const h_v = (x, y0, y1, fill, yaw = 0, pitch = 5) => ({ on: [[-x, y0, -.3], [x, y1, .3]], fill, yaw, pitch });
const h_whole = (yaw, fill = .92) => h_v(.7, .2, 3.25 + h_S, fill * 1.1, yaw, 5);
const h_pushArrow = (K, k, t, a) => {
  if (t < a || t > a + .75) return;
  const y = -.12 * k.prog(t, a, a + .4);
  K.arrow([.68, 3.54 + y, 0], [.68, 3.26 + y, 0], 1);
};
// up out of the barrel, across, down to the bench
const h_fly = (k, p, lift, X, Y, Z) => { const up = (lift + h_S) * k.prog(p, 0, .42), s = k.prog(p, .42, .9); return [X * s, k.lerp(up, Y, k.prog(p, .55, 1)), Z * s]; };
window.SCENES = [
  // 1: the finished pen, then emptied
  { build(K, k) { return h_machine(K, k, 8); },
    draw(o, t, d, k, K) {
      const s = h_run(k, t, 0, [[-.15, .45, .1, .5], [2.0, .45, .1, .5], [4.5, .5, .15, .6], [6.2, .5, .15, .6]]);
      h_stage(o, 8); h_set(o, s, -135);
      if (t < 4.1) {
        h_pushArrow(K, k, t, 0); h_pushArrow(K, k, t, 2.0);
        K.fit(h_whole(-4, .9), h_whole(7, .98), t / 4.1);
      } else if (t < 8.1) {
        K.label('COLLAR', [.27, s.C - .62, .08], { p: k.prog(t, 4.3, 4.6), dx: 230, dy: 130 });
        K.fit(h_v(.46, 1.3, 2.4, .98, 26, 7), h_v(.44, 1.35, 2.35, 1.04, 13, 5), h_u(k, t, 4.1, 8.1));
      } else {
        const b = h_fly(k, h_u(k, t, 8.15, 9.15), 1.0, -1.05, .524 - h_B0, .3), c = h_fly(k, h_u(k, t, 8.65, 9.65), 1.2, 1.0, .72 - h_Cs, .15), l = h_fly(k, h_u(k, t, 9.1, 10.1), .9, -2.0, -h_yL, .2);
        o.btn.position.set(b[0], h_B0 + b[1], b[2]); o.cap.position.set(...b);
        o.collar.position.set(c[0], h_Cs + c[1], c[2]); o.sleeve.position.set(...l);
        const u = h_u(k, t, 9.5, 10.7), f = Math.PI / 2 * k.prog(u, .5, .85), g = k.prog(u, .5, .9), cx = 1.6 * g, cz = .95 * g, cy = k.lerp(h_Cs - 1.22 + 2.2 * k.prog(u, 0, .5), .22, k.prog(u, .6, 1));
        const px = cx - 1.22 * Math.sin(f), py = cy + 1.22 * Math.cos(f);
        o.tube.position.set(px, py, cz); o.tube.rotation.z = f;
        o.spring.position.set(px + 1.56 * Math.sin(f), py - 1.56 * Math.cos(f), cz); o.spring.rotation.z = f;
        K.fit(h_v(1.7, 0, 4.0, .96, -14, 6), h_v(1.7, 0, 3.8, .98, -5, 6), h_u(k, t, 8.1, d));
      }
    } },

  // 2: loose tube, button behind it
  { build(K, k) {
      const o = h_machine(K, k, 2);
      o.sled = K.group(K.box(1.8, .22, .5, 'metal', { color: '#76808e', at: [0, .13, 0] }), K.box(1.8, .04, .54, 'cloth', { color: '#f3ecda', at: [0, .26, 0], r: .015 }), K.box(1.8, .1, .02, 'cloth', { color: '#e4d9bf', at: [0, .215, .268], r: .008 }));
      o.sled.add(K.box(1.7, .02, .3, 'metal', { color: '#4b515c', at: [0, .012, 0], r: .005 }));
      o.lineZ = u => -.07 * Math.sin(u * 7.5) - .03 * Math.sin(u * 17);
      o.ink = K.many(220, K.ball(.017, 'plastic', { color: '#1c3fe0', cast: false }), () => ({ s: 0 }));
      o.sled.add(o.ink); o.world.put(o.sled); return o;
    },
    draw(o, t, d, k, K) {
      h_stage(o, 2);
      const push = k.prog(t, 3.3, 4.3), C = h_Cs - .24 * push, lift = k.prog(t, 5.5, 6.35);
      const s = { x: 0, C: C + 1.9 * (1 - k.prog(t, -.25, 1.35)), B: C + h_lift + .24 * lift + 4 * (1 - k.prog(t, 1.35, 2.7)) };
      h_set(o, s);
      const x = -1.3 + 2.3 * h_u(k, t, 6.45, d), u0 = -x;
      o.sled.visible = t >= 6.4; o.sled.position.set(x, 0, -o.lineZ(u0));
      o.ink.refresh(i => { const u = .89 - i * 1.78 / 220; return u >= u0 ? { at: [u, .281, o.lineZ(u)], s: [1.2, .25, 1] } : null; });
      if (t < 3.1) {
        if (t > .9) K.label('INK TUBE', [.12, s.C - .8, .06], { p: k.prog(t, .9, 1.2), dx: 250, dy: 60 });
        K.fit(h_v(.62, .35, 3.2, .92, 24, 13), h_v(.62, .35, 3.15, .98, 14, 10), t / 3.1);
      } else if (t < 5.3) K.fit(h_v(.4, .12, 1.0, .92, 5, 4), h_v(.38, .12, .92, 1.02, -5, 4), h_u(k, t, 3.1, 5.3));
      else if (t < 6.5) K.fit(h_v(.5, .95, 2.05, .95, -26, 7), h_v(.48, 1.0, 1.95, 1.02, -18, 7), h_u(k, t, 5.3, 6.5));
      else K.fit(h_v(.52, .03, .82, .95, 20, 13), h_v(.48, .05, .78, 1.02, 12, 15), h_u(k, t, 6.5, d));
    } },

  // 3: the spring
  { build(K, k) { return h_machine(K, k, 3); },
    draw(o, t, d, k, K) {
      h_stage(o, 3);
      let C;
      if (t < .85) C = k.lerp(h_yF, 3.14, k.prog(t, 0, .6));
      else if (t < 2.2) C = k.lerp(3.14, h_yF, k.prog(t, .85, 1.75));
      else C = h_yF + .24 * (k.prog(t, 2.25, 2.95) - k.prog(t, 3.45, 4.15) + k.prog(t, 5.0, 5.4, k.out) - k.prog(t, 5.7, 5.98) + k.prog(t, 6.08, 6.4, k.out));
      h_set(o, { x: 0, C, B: t < .85 ? Math.max(h_B0, C + h_lift) : C + h_lift });
      const g = k.prog(t, .05, .82);
      o.spring.position.set(-.9 * (1 - g), h_SH, 1.5 * (1 - g));
      if (t < 2.1) {
        if (t > .95) K.label('SPRING', [.17, 1.0, 0], { p: k.prog(t, .95, 1.25), dx: 260, dy: 40 });
        K.fit(h_v(.52, .35, 1.75, .95, 4, 6), h_v(.5, .38, 1.65, 1.02, -4, 6), t / 2.1);
      } else if (t < 4.8) K.fit(h_v(.4, .14, 1.12, .95, -22, 1), h_v(.4, .14, 1.0, 1.02, -12, 2), h_u(k, t, 2.1, 4.8));
      else K.fit(h_whole(20, .9), h_whole(12, .97), h_u(k, t, 4.8, d));
    } },

  // 4: slotted sleeve and plain collar
  { build(K, k) { return h_machine(K, k, 4); },
    draw(o, t, d, k, K) {
      h_stage(o, 4);
      const dip = .17 * (k.prog(t, 9.6, 10.5) - k.prog(t, 10.9, 11.35, k.out) + k.prog(t, 11.6, 11.9) - k.prog(t, 11.95, 12.25, k.out));
      const s = { x: 0, B: h_B0 - dip, C: h_Cs - dip };
      h_set(o, s);
      const lb = t < 1.3 ? 3.6 * k.prog(t, .1, 1.0) : 3.6 * (1 - k.prog(t, 3.05, 4.2));
      o.spacer.visible = t < 1.3;
      o.btn.position.y = s.B + lb; o.cap.position.y = lb;
      o.sleeve.position.y = 3.2 * (1 - k.prog(t, .75, 1.75));
      const lc = 3.6 * (1 - k.prog(t, 2.0, 3.0)); o.collar.position.y = s.C + lc;
      if (t < 5.1) {
        if (t > 2.85) K.label('FIN', h_at(.386, -45, s.C + lc - .2), { p: k.prog(t, 2.9, 3.2), dx: -230, dy: 90 });
        K.fit(h_v(.6, 1.2, 3.05, .93, -20, 14), h_v(.56, 1.3, 2.95, 1.0, -9, 10), t / 5.1);
      } else if (t < 9.1) {
        o.glow.visible = t > 5.75; o.glow.material.emissiveIntensity = .9 * k.prog(t, 5.75, 6.1) * (1 + .35 * Math.sin((t - 5.75) * 5));
        if (t > 5.8) K.label('LEDGE', h_at(.405, 14, h_yF + .01), { p: k.prog(t, 5.85, 6.1), dx: 240, dy: 170 });
        if (t > 6.6 && t < 8.8) K.arrow([-.17, 1.84, .42], [.08, 1.84, .42], k.prog((t - 6.6) % 1.1, 0, .7));
        K.fit(h_v(.42, 1.62, 2.3, .95, -5, 3), h_v(.38, 1.68, 2.25, 1.0, 5, 0), h_u(k, t, 5.1, 9.1));
      } else K.fit(h_v(.5, 1.25, 2.65, .95, 25, 7), h_v(.48, 1.3, 2.55, 1.02, 14, 6), h_u(k, t, 9.1, d));
    } },

  // 5: ramps, then slanted teeth that cannot turn yet
  { build(K, k) {
      const o = h_machine(K, k, 5), dk = '#4b515c', st = '#aeb6c1';
      o.redR = K.slab([[0, 0], [.5, .28], [.5, 1.05], [0, 1.05]], .3, 'carpaint', { color: '#e3261c', bevel: .004 });
      o.yelR = K.slab([[0, 0], [1, 0], [1, .66], [0, .1]], .3, 'paint', { color: '#ffc31a', bevel: .004 });
      o.ret = K.group(K.spring(.13, 1.11, 9, .016, 'steel', { color: '#e6ebf1' })); o.ret.rotation.z = -Math.PI / 2;
      o.rig = K.group(o.redR, o.yelR, o.ret,
        K.box(2.4, .1, .5, 'steel', { color: st, at: [.3, .05, 0], r: .015 }),
        [-.21, .21].map(z => K.box(2.4, .05, .05, 'metal', { color: '#e0a93a', at: [.3, .12, z], r: .01 })),
        K.box(.08, .5, .5, 'metal', { color: dk, at: [1.4, .35, 0], r: .015 }),
        [-.345, .245].map(x => K.box(.07, .75, .42, 'steel', { color: st, at: [x, 1.2, 0], r: .015 })),
        K.box(.72, .85, .06, 'metal', { color: dk, at: [-.05, 1.16, -.24], r: .015 }),
        K.box(.22, 1.5, .08, 'metal', { color: dk, at: [-.05, .75, -.32], r: .015 }), K.box(.7, .06, .36, 'metal', { color: dk, at: [-.05, .03, -.44], r: .015 }));
      o.rig.position.set(2.3, 0, .5); o.world.put(o.rig); return o;
    },
    draw(o, t, d, k, K) {
      h_stage(o, t < 6.72 ? 4 : 5);
      const p = k.prog(t, .4, 1.5) - k.prog(t, 1.85, 2.4) + k.prog(t, 2.9, 4.7), xy = -.75 + .45 * p;
      o.yelR.position.set(xy, .1, 0); o.redR.position.set(-.3, .2 + .56 * (-.3 - xy) + .004, 0);
      o.ret.position.set(xy + 1.004, .42, 0); o.ret.scale.set(1, (1.36 - xy - 1.004) / 1.11, 1);
      const B = k.lerp(h_B0, h_B5, k.prog(t, 8.75, 9.8)), s = h_flat(k, B);
      if (t > 9.9) { s.x = h_e - 1.9 * Math.max(0, Math.sin((t - 9.9) * 7)) * (1 - k.prog(t, 11.4, 11.95)); s.C = B - h_mt * (h_nest - s.x); }
      h_set(o, s);
      const lb = t < 6.72 ? 3.6 * k.prog(t, 5.9, 6.6, k.in) : 3.6 * (1 - k.prog(t, 7.1, 8.1)), lc = t < 6.72 ? 3.6 * k.prog(t, 6.0, 6.7, k.in) : 3.6 * (1 - k.prog(t, 6.72, 7.55));
      o.btn.position.y = s.B + lb; o.cap.position.y = lb; o.collar.position.y = s.C + lc;
      if (t < 5.9) {
        const m = t < 2.4 ? k.prog(t, .4, 1.2) : k.prog(t, 2.9, 4.0);
        if ((t > .4 && t < 1.8) || (t > 2.9 && t < 5.5)) K.arrow([2.25, 1.98, .5], [2.25, 1.66, .5], m);
        if (t > 4.0 && t < 5.7) K.arrow([2.5, .3, .72], [2.85, .3, .72], k.prog(t, 4.05, 4.8));
        K.fit({ on: [[1.45, 0, .2], [3.65, 1.75, .8]], fill: .95, yaw: -10, pitch: 8 }, { on: [[1.5, 0, .2], [3.6, 1.7, .8]], fill: 1.02, yaw: 4, pitch: 6 }, t / 5.9);
      } else if (t < 8.6) K.fit(h_v(.5, 1.2, 2.45, .95, 22, 14), h_v(.46, 1.3, 2.2, 1.02, 12, 10), h_u(k, t, 5.9, 8.6));
      else {
        if (t > 10.0) K.label('SLOT WALL', h_at(.401, -18, 2.17), { p: k.prog(t, 10.1, 10.4), dx: 270, dy: -110 });
        const bx = (a, b) => [[a, 1.42, -.1], [b, 2.2, .4]];
        K.fit({ on: bx(-.52, .24), fill: .95, yaw: -24, pitch: 5 }, { on: bx(-.48, .2), fill: 1.03, yaw: -14, pitch: 3 }, h_u(k, t, 8.6, d));
      }
    } },

  // 6: a touch further, and the collar jumps onto the ledge
  { build(K, k) { return h_machine(K, k, 5); },
    draw(o, t, d, k, K) {
      h_stage(o, 5);
      let B = k.lerp(h_B5, h_B1f, k.prog(t, .3, 2.5));
      if (t > 3.25) B = k.lerp(h_B1f, h_deep, k.prog(t, 3.25, 4.15));
      if (t > 6.2) B = k.lerp(h_deep, h_yF, k.prog(t, 6.2, 7.9, x => x * x));
      h_set(o, h_flat(k, B));
      if (t < 5.1) K.fit(h_v(.45, 1.32, 2.2, .95, -6, 6), h_v(.42, 1.32, 2.1, 1.02, 7, 4), t / 5.1);
      else if (t < 9.0) {
        if (t > 7.5) K.label('LEDGE', h_at(.401, 16, h_yF + .01), { p: k.prog(t, 7.6, 7.9), dx: 230, dy: 150 });
        K.fit(h_v(.42, 1.5, 2.22, .95, 17, -1), h_v(.36, 1.62, 2.2, 1.02, 8, -2), h_u(k, t, 5.1, 9.0));
      } else K.fit(h_v(.36, .12, .92, .98, -18, 4), h_whole(-3, .95), k.prog(t, 9.4, 10.35) * .97 + .03 * h_u(k, t, 9, d));
    } },

  // 7: fully meshed teeth, nothing turns
  { build(K, k) { return h_machine(K, k, 5); },
    draw(o, t, d, k, K) {
      h_stage(o, 5);
      const dip = .18 * (k.prog(t, 1.9, 2.35) - k.prog(t, 2.5, 2.95) + k.prog(t, 5.7, 6.15) - k.prog(t, 6.4, 6.9) + k.prog(t, 7.95, 8.3) - k.prog(t, 8.4, 8.75)), C = h_yF - dip;
      h_set(o, { x: h_nest, C, B: C + .13 * (k.prog(t, 3.2, 3.75) - k.prog(t, 3.85, 4.4)) });
      if (t < 5.6) K.fit(h_v(.42, 1.22, 1.84, .95, 32, 6), h_v(.36, 1.27, 1.8, 1.02, 20, 5), t / 5.6);
      else if (t < 7.6) {
        if (t > 6.6) K.label('SAME LEDGE', h_at(.401, 17, h_yF + .01), { p: k.prog(t, 6.65, 6.9), dx: 200, dy: -170 });
        K.fit(h_v(.42, 1.45, 2.2, .95, -4, 3), h_v(.4, 1.48, 2.18, 1.0, 4, 3), h_u(k, t, 5.6, 7.6));
      } else K.fit(h_whole(-18, .93), h_v(.38, .12, .95, .98, -8, 4), k.prog(t, 7.75, 9.1));
    } },

  // 8: sloped ledges with a step
  { build(K, k) {
      const o = h_machine(K, k, 8);
      o.old = K.group(h_sec(K, .404, .41, -46, 46, h_yF - .005, h_yF + .005, 'glow', '#ffffff')); o.world.put(o.old); return o;
    },
    draw(o, t, d, k, K) {
      h_stage(o, 8);
      const g = k.prog(t, .5, 1.35); o.slope.visible = g > .001; o.slope.scale.y = Math.max(.001, g);
      o.old.visible = t > .4 && t < 2.2;
      let s;
      if (t < 2.7) { const B = k.lerp(h_yF, h_Bmin, k.prog(t, 0, .45)); s = { x: h_nest, B, C: B }; }
      else if (t < 5.2) s = h_cam(0, 1, k.prog(t, 2.75, 4.6));
      else s = h_run(k, t, 1, [[5.2, .7, .15, .65], [6.8, .25, .02, .34], [7.42, .25, .02, .34], [8.05, .25, .02, .34], [8.75, .5, 1.25, .95]]);
      h_set(o, s, t < 7 ? -45 : -225);   // the same pen seen half a turn later: all four fins are alike
      if (t < 2.2) {
        if (t > 1.1) { K.label('SLOPE', h_at(.402, -14, h_yF - h_mw * 26), { p: k.prog(t, 1.1, 1.35), dx: -230, dy: 190 }); K.label('STEP', h_at(.402, 21, h_yF - .1), { p: k.prog(t, 1.25, 1.5), dx: 230, dy: 190 }); }
        K.fit(h_v(.42, 1.6, 2.22, .95, 5, 2), h_v(.38, 1.65, 2.2, 1.0, -3, 1), t / 2.2);
      } else if (t < 7.0) K.fit(h_v(.42, 1.38, 2.18, .95, -18, -1), h_v(.4, 1.38, 2.12, 1.02, -6, 0), h_u(k, t, 2.2, 7.0));
      else if (t < 9.6) K.fit(h_v(.48, 1.25, 2.6, .95, 14, 12), h_v(.46, 1.3, 2.5, 1.0, 5, 9), h_u(k, t, 7.0, 9.6));
      else K.fit(h_v(.42, .1, 1.15, .95, 7, 4), h_v(.38, .14, 1.0, 1.04, -5, 4), h_u(k, t, 9.6, d));
    } },

  // 9: same push, out; same push, in
  { build(K, k) { return h_machine(K, k, 8); },
    draw(o, t, d, k, K) {
      h_stage(o, 8);
      const s = h_run(k, t, 0, [[.25, .22, .04, .36], [1.18, .22, .04, .36]]);
      h_set(o, s);
      h_pushArrow(K, k, t, .25); h_pushArrow(K, k, t, 1.18);
      if (t > .75) K.label('TIP', [.02, s.C - 1.68, .02], { p: k.prog(t, .75, .95), dx: 230, dy: -30 });
      K.fit(h_whole(19, .92), h_whole(11, 1.0), t / d);
    } },

  // 10: slowly, then closed up as people know it
  { build(K, k) {
      const o = h_machine(K, k, 8), y = h_yF - 1.72;
      o.gauge = K.group(K.box(.2, .04, .2, 'metal', { color: '#4b515c', at: [.4, .02, -.1], r: .01 }), K.cyl(.018, .018, .32, 'steel', { color: '#d5d9de', at: [.4, .18, -.1] }), K.box(.4, .01, .012, 'glow', { color: '#ffffff', at: [.22, y, -.1], r: 0, mat: { power: .9 } }));
      o.world.put(o.gauge); return o;
    },
    draw(o, t, d, k, K) {
      h_stage(o, 8);
      let s;
      if (t < 5.9) s = h_cam(0, k.prog(t, 1.0, 4.2, k.linear), k.prog(t, 4.6, 5.4));
      else if (t < 8.75) s = h_cam(0, 1, k.prog(t, 6.05, 7.15));
      else s = h_cam(1, .3 * k.prog(t, 8.75, d), 0);
      h_set(o, s);
      o.gauge.visible = t >= 3.1 && t < 5.9;
      if (t < 3.1) K.fit(h_v(.46, 1.35, 2.4, .98, -22, 6), h_whole(0, .94), k.prog(t, .3, 2.8) * .97 + .03 * t / 3.1);
      else if (t < 5.9) K.fit(h_v(.4, .08, .82, .95, 18, 2), h_v(.36, .08, .72, 1.02, 9, 2), h_u(k, t, 3.1, 5.9));
      else if (t < 7.3) {
        if (t > 6.3) K.label('LEDGE', h_at(.402, 9, h_yF - .008), { p: k.prog(t, 6.35, 6.6), dx: 230, dy: -170 });
        K.fit(h_v(.4, 1.55, 2.2, .95, 5, 2), h_v(.38, 1.58, 2.18, 1.02, -4, 1), h_u(k, t, 5.9, 7.3));
      } else {
        const c = k.prog(t, 7.35, 8.4);
        o.front.visible = true; o.front.position.set(-.9 * (1 - c), 0, 1.5 * (1 - c)); o.barrel.saw.visible = c < .985;
        K.fit(h_whole(-20, .91), h_whole(-11, .97), h_u(k, t, 7.3, d));
      }
    } },
];

window.SFX = [[1, .9, 'tick'], [4, 4.15, 'tick'], [6, 7.9, 'tick'], [8, 4.55, 'tick'], [9, 1.78, 'pop'], [10, 5.35, 'tick']];
const h_S = .3;                       // extra length of the upper barrel; the working heights stay where they were
const h_T = 2.5745 + h_S;             // top edge of barrel and sleeve
const h_cyan = '#00b4dc';

// which parts exist at each stage: 1 empty barrel, 2 tube and button, 3 spring, 4 sleeve and plain collar, 5 slanted teeth, 8 sloped ledges
// places every moving part
// the whole pen, from just under the tip to the top of the button, filling the height between title and captions
// a full-size arrow that slides down with the push, or no arrow at all
// up out of the barrel, across, down to the bench
