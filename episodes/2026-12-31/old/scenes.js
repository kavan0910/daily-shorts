const h_PI = Math.PI, h_SY = 1.45, h_FL = .08, h_TX = 1.35, h_TZ = .5, h_TH = .2, h_ZI = .19, h_ZO = .33, h_ZC = .26, h_VX = -.28, h_PX = -.125, h_HD = .88, h_UP = 1.36;
const h_YEL = '#f6b81c', h_BRASS = '#e0a93a', h_STEEL = '#d5d9de', h_CAST = '#4b515c', h_BRONZE = '#c07f3c';
const h_fr = x => x - Math.floor(x);
const h_bob = t => .008 * Math.sin(t * 1.7);

// ---------- small tools ----------
const h_clear = (c, op, rough = .15) => new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: 0, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide });
const h_flat = (c, op) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide });
const h_msh = (g, m, ro = 0) => { const q = new THREE.Mesh(g, m); q.castShadow = false; q.receiveShadow = false; q.renderOrder = ro; return q; };
const h_ro = (q, ro) => { q.renderOrder = ro; q.castShadow = false; q.receiveShadow = false; return q; };
const h_many = (K, n, src, ro = 0) => { const q = K.many(n, src, () => null); q.castShadow = false; q.receiveShadow = false; q.renderOrder = ro; return q; };
const h_dot = (K, r, c, p = .5) => new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), K.mat('glow', c, { power: p }));
const h_curve = pts => new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'catmullrom', .5);
const h_along = (k, pts, p) => { const n = pts.length - 1, u = k.clamp(p) * n, i = Math.min(n - 1, Math.floor(u)), f = u - i; return pts[i].map((v, j) => k.lerp(v, pts[i + 1][j], f)); };
// smooth value through [time, value] keys, never overshooting
const h_keys = (t, a) => {
  const n = a.length; if (t <= a[0][0]) return a[0][1]; if (t >= a[n - 1][0]) return a[n - 1][1];
  let i = 0; while (i < n - 2 && t > a[i + 1][0]) i++;
  const sl = j => (a[j + 1][1] - a[j][1]) / (a[j + 1][0] - a[j][0]);
  const m = j => { if (j <= 0 || j >= n - 1) return 0; const p = sl(j - 1), q = sl(j); return p * q <= 0 ? 0 : 2 * p * q / (p + q); };
  const h = a[i + 1][0] - a[i][0], u = (t - a[i][0]) / h, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * a[i][1] + (u3 - 2 * u2 + u) * h * m(i) + (-2 * u3 + 3 * u2) * a[i + 1][1] + (u3 - u2) * h * m(i + 1);
};
const h_v = (on, fill, yaw, pitch) => ({ on, fill, yaw, pitch });
const h_bx = (x0, x1, y0, y1, z0 = -.15, z1 = .15) => [[x0, y0, z0], [x1, y1, z1]];
const h_boat = (y, x = 0) => h_bx(x - .97, x + 1.05, y - .22, y + .36);
// cuts: [[start, viewA, viewB], ...], each drifting from A to B until the next begins
const h_cuts = (K, k, t, d, s) => { let i = 0; while (i < s.length - 1 && t >= s[i + 1][0]) i++; const e = i < s.length - 1 ? s[i + 1][0] : d; K.fit(s[i][1], s[i][2], k.clamp((t - s[i][0]) / (e - s[i][0])), { fov: 42 }); };
// one unbroken move through [[time, view], ...]
const h_path = (K, k, t, s) => { let i = 0; while (i < s.length - 2 && t >= s[i + 1][0]) i++; const u = k.clamp((t - s[i][0]) / (s[i + 1][0] - s[i][0])); K.fit(s[i][1], s[i + 1][1], u * u * (3 - 2 * u), { fov: 42 }); };
const h_lab = (K, k, s, at, t, a, b, dx, dy) => { if (t > a && t < b) K.label(s, at, { p: Math.min(k.prog(t, a, a + .3), 1 - k.prog(t, b - .2, b)), dx, dy }); };

// ---------- the glass tank of water ----------
const h_aqua = (K, k, w) => {
  const q = {}, W = h_TX, Z = h_TZ, H = h_SY - h_FL, my = h_FL + H / 2;
  w.put(K.box(2 * W + .1, .07, 2 * Z + .1, 'metal', { color: '#8d97a5', at: [0, .035, 0], r: .012 }), K.box(2 * W, .012, 2 * Z, 'matte', { color: '#7fb4cf', at: [0, .074, 0], r: 0 }));
  const gl = h_clear('#dff3fb', .1), ed = h_clear('#e6f7ff', .5);
  w.put(h_ro(K.box(2 * W, 1.54, .012, gl, { at: [0, .85, -Z], r: 0 }), 1), h_ro(K.box(2 * W, 1.54, .01, h_clear('#dff3fb', .035), { at: [0, .85, Z], r: 0 }), 9));
  for (const s of [-1, 1]) w.put(h_ro(K.box(.012, 1.54, 2 * Z, gl, { at: [s * W, .85, 0], r: 0 }), 2), h_ro(K.box(.016, 1.54, .016, ed, { at: [s * W, .85, Z], r: 0 }), 9), h_ro(K.box(.016, 1.54, .016, ed, { at: [s * W, .85, -Z], r: 0 }), 2), h_ro(K.box(.016, .016, 2 * Z, ed, { at: [s * W, 1.62, 0], r: 0 }), 9));
  w.put(h_ro(K.box(2 * W, .016, .016, ed, { at: [0, 1.62, -Z], r: 0 }), 2));
  q.back = h_msh(new THREE.PlaneGeometry(2 * W, H), h_flat('#3fa9dc', .62), 1); q.back.position.set(0, my, -Z + .02);
  q.front = h_msh(new THREE.PlaneGeometry(2 * W, H), h_flat('#5cc4ef', .09), 8); q.front.position.set(0, my, Z - .012);
  w.put(q.back, q.front);
  for (const s of [-1, 1]) { const p = h_msh(new THREE.PlaneGeometry(2 * Z, H), h_flat('#4fb6e4', .18), 2); p.rotation.y = h_PI / 2; p.position.set(s * (W - .012), my, 0); w.put(p); }
  const sg = new THREE.PlaneGeometry(1, 1).rotateX(-h_PI / 2), sm = h_flat('#a8e6ff', .36), hz = .35;
  const strip = m => { const p = h_msh(sg, m, 5); p.position.y = h_SY; w.put(p); return p; };
  for (const s of [-1, 1]) { const p = strip(sm); p.scale.set(2 * W, 1, Z - hz); p.position.z = s * (Z + hz) / 2; }
  q.l = strip(sm); q.r = strip(sm); q.mid = strip(h_flat('#a8e6ff', .36));
  q.line = h_many(K, 108, K.box(.0505, .007, .006, 'glow', { color: '#d9f5ff', r: 0, mat: { power: .7 } })); w.put(q.line);
  q.motes = h_many(K, 60, h_dot(K, .006, '#d6f3ff', .4)); w.put(q.motes);
  q.streak = h_many(K, 44, K.box(.2, .005, .005, 'glow', { color: '#dff6ff', r: 0, mat: { power: .6 } })); w.put(q.streak);
  const c0 = new THREE.Color('#3fa9dc'), c1 = new THREE.Color('#1a5796');
  q.set = (t, s) => {
    const out = s.gone || s.y - .3 > h_SY, hx = out ? 0 : s.hx, x = out ? 0 : s.x, a = .003 + .013 * (s.wave || 0);
    const lay = (p, x0, x1) => { p.scale.set(Math.max(.001, x1 - x0), 1, 2 * hz); p.position.x = (x0 + x1) / 2; };
    lay(q.l, -W, x - hx); lay(q.r, x + hx, W); lay(q.mid, x - hx, x + hx); q.mid.visible = !out; q.mid.material.opacity = .36 * k.clamp((h_SY - s.y - .24) / .12);
    q.line.refresh(i => { const f = i < 54, px = -W + .025 + (i % 54) * .05; return { at: [px, h_SY + a * (Math.sin(px * 7 + t * 3.1) + .6 * Math.sin(px * 13 - t * 4.3)), f ? Z - .008 : -Z + .035] }; });
    q.back.material.color.copy(c0).lerp(c1, s.deep || 0); q.back.material.opacity = .62 + .2 * (s.deep || 0);
    q.motes.refresh(i => ({ at: [(h_fr(k.rand(i) + t * .012 * (1 + k.rand(i + 5))) - .5) * 2.6, h_FL + .05 + h_fr(k.rand(i + 70) + t * .02 * (.5 + k.rand(i + 9))) * (H - .1), -.38 - .07 * k.rand(i + 30)], s: .5 + k.rand(i + 11) }));
    const v = s.speed || 0; q.streak.visible = v > .01;
    if (v > .01) q.streak.refresh(i => { const px = -1.24 + h_fr(k.rand(i) + t * (.45 + .2 * k.rand(i + 3))) * 2.48, near = i % 4 === 0, py = near ? s.y + (i % 8 ? -.3 - .12 * k.rand(i + 8) : -.34) : .2 + k.rand(i + 8) * 1.15; if (py < .12 || py > 1.4) return null; return { at: [px, py, near ? .42 : -.4], s: [v * Math.min(1, (1.25 - Math.abs(px)) * 4), v, v] }; });
  };
  return q;
};

// ---------- a ballast tank: side s, half length HL, arm height ya ----------
const h_ballast = (K, k, s, HL, ya, fair) => {
  const g = K.group(), q = { g }, z = s * h_ZC, D = h_ZO - h_ZI, TH = h_TH, nh = HL > .5 ? 6 : 5, pit = 2 * HL / nh, hw = pit * .29, hd = .042, X = i => -HL + pit * (i + .5);
  const rect = (a, b, x = 0) => [[x - a, -b], [x + a, -b], [x + a, b], [x - a, b]], yp = c => ({ color: c, r: .004 });
  g.add(K.slab(rect(HL, D / 2), .012, 'paint', { color: h_YEL, at: [0, -.006, z], rot: [h_PI / 2, 0, 0], bevel: 0, holes: Array.from({ length: nh }, (_, i) => rect(hw, hd, X(i))) }));
  const rims = h_many(K, nh, K.slab(rect(hw + .009, hd + .009), .008, 'matte', { color: K.CUT, bevel: 0, holes: [rect(hw, hd)] })); g.add(rims);
  q.cov = h_many(K, nh, K.box(2 * hw, .012, 2 * hd, 'paint', { color: '#ffcf4a', r: .002 })); g.add(q.cov);
  const acr = h_clear('#e6f6ff', .13, .08);
  g.add(h_ro(K.box(2 * HL, TH, .006, acr, { at: [0, TH / 2, s * (h_ZO - .003)], r: 0 }), 6), h_ro(K.box(2 * HL, TH, .006, acr, { at: [0, TH / 2, s * (h_ZI + .003)], r: 0 }), 4));
  const circ = Array.from({ length: 24 }, (_, i) => [h_VX + .034 * Math.cos(i * h_PI / 12), .034 * Math.sin(i * h_PI / 12)]);
  g.add(h_ro(K.slab(rect(HL, D / 2), .008, h_clear('#e6f6ff', .24, .08), { at: [0, TH, z], rot: [h_PI / 2, 0, 0], bevel: 0, holes: [circ] }), 6));
  for (const zz of [h_ZI, h_ZO]) { g.add(K.box(2 * HL, .012, .012, 'paint', { ...yp(h_YEL), at: [0, TH, s * zz] })); for (const e of [-1, 1]) g.add(K.box(.013, TH, .013, 'paint', { ...yp(h_YEL), at: [e * HL, TH / 2, s * zz] })); }
  for (const e of [-1, 1]) {
    g.add(K.box(.013, .012, D, 'paint', { ...yp(h_YEL), at: [e * HL, TH, z] }));
    if (fair) { g.add(K.box(.01, TH + .012, D + .012, 'paint', { ...yp(h_YEL), at: [e * HL, TH / 2, z] })); const c = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18, 0, h_PI), K.mat('paint', h_YEL)); c.castShadow = c.receiveShadow = true; c.rotation.y = e * h_PI / 2; c.scale.set(.07, .1, .1); c.position.set(e * HL, .1, z); g.add(c); }
    else g.add(h_ro(K.box(.006, TH, D, acr, { at: [e * HL, TH / 2, z], r: 0 }), 5));
    const xa = fair ? e * .45 : (e < 0 ? -.4 : .38);
    g.add(K.box(.03, .016, h_ZO, 'steel', { color: '#aab2bc', at: [xa, ya, s * h_ZO / 2], r: .004 }), K.box(.03, Math.max(.012, ya - TH), .03, 'steel', { color: '#aab2bc', at: [xa, (ya + TH) / 2, z], r: .004 }), K.cyl(.007, .007, .012, 'metal', { color: h_BRASS, at: [xa, ya + .012, z] }));
    if (fair) g.add(K.box(.04, .04, .022, 'steel', { color: '#8f98a5', at: [xa, .187, s * .012], r: .004 }));
  }
  // brass valve on its seat, guided by a yoke
  g.add(K.ring(.037, .007, 'metal', { color: h_BRASS, at: [h_VX, TH + .006, z], rot: [h_PI / 2, 0, 0] }), K.box(.15, .012, .022, 'metal', { color: '#b98a30', at: [h_VX, TH + .104, z], r: .004 }));
  for (const e of [-1, 1]) g.add(K.cyl(.005, .005, .1, 'metal', { color: '#b98a30', at: [h_VX + e * .064, TH + .052, z] }));
  q.lid = K.group(K.cyl(.04, .044, .014, 'metal', { color: h_BRASS }), K.ring(.03, .004, 'metal', { color: '#f4cf72', at: [0, .008, 0], rot: [h_PI / 2, 0, 0] }), K.cyl(.0065, .0065, .12, 'steel', { color: h_STEEL, at: [0, .06, 0] })); g.add(q.lid);
  q.wat = h_ro(K.box(2 * HL - .016, 1, D - .016, h_clear('#2492ee', .5), { r: 0 }), 5); g.add(q.wat);
  q.line = h_many(K, 26, K.box((2 * HL - .016) / 26 + .001, .006, .005, 'glow', { color: '#d8f4ff', r: 0, mat: { power: .8 } }), 5); g.add(q.line);
  q.air = h_many(K, 110, h_dot(K, .0088, '#f4fbff', .55)); q.jet = h_many(K, 72, h_dot(K, .0085, '#a6e6ff', .55)); g.add(q.air, q.jet);
  rims.refresh(i => ({ at: [X(i), -.016, z], rot: [h_PI / 2, 0, 0] }));
  q.hole = i => [X(i), -.016, z];
  q.set = (st, t) => {
    const lv = st.lv, top = lv * TH, cnt = 110 * k.clamp((1 - lv) / .9);
    q.wat.visible = lv > .006; q.wat.scale.y = Math.max(.001, top); q.wat.position.set(0, top / 2, z);
    const on = lv > .012 && lv < .985; q.line.visible = on;
    if (on) q.line.refresh(i => { const x = -HL + .008 + (i + .5) * (2 * HL - .016) / 26; return { at: [x, top + .0022 * Math.sin(x * 22 + t * 5) + .0014 * Math.sin(x * 41 - t * 7), s * (h_ZO - .01)] }; });
    const lo = top + .013, hi = TH - .012;
    q.air.refresh(i => i >= cnt || hi <= lo ? null : { at: [(k.rand(i) - .5) * (2 * HL - .05) + .005 * Math.sin(t * 2.6 + i), lo + (hi - lo) * k.clamp(k.rand(i + 200) + .05 * Math.sin(t * 3.1 + i * 2.3)), z + (k.rand(i + 400) - .5) * (D - .035)] });
    const j = st.jet, jo = Math.abs(j) > .02 || st.slosh > .02; q.jet.visible = jo;
    if (jo) q.jet.refresh(i => {
      const h = i % nh, r1 = k.rand(i + 31) - .5, r2 = k.rand(i + 77) - .5;
      if (Math.abs(j) <= .02) return { at: [X(h) + r1 * hw * 1.6 + .008 * Math.sin(t * 1.9 + i), -.022 + .032 * Math.sin(t * 2.6 + i * 1.7), z + r2 * hd * 1.6], s: .65 * st.slosh };
      const ph = h_fr(t * (1.5 + .5 * k.rand(i + 9)) + k.rand(i));
      return j > 0 ? { at: [X(h) + r1 * hw * 1.6 * (1 + .9 * ph), .015 - ph * .17, z + r2 * hd * 1.6 * (1 + .7 * ph)], s: j * 1.15 * (1.1 - .6 * ph) } : { at: [X(h) + r1 * hw * 1.6 * (1.6 - .6 * ph), -.15 + ph * (.15 + Math.min(.06, top)), z + r2 * hd * 1.6], s: -j * (.5 + .6 * ph) };
    });
    q.lid.position.set(h_VX, TH + .02 + .056 * st.valve, z);
    q.cov.visible = !!st.cover; if (st.cover) q.cov.refresh(i => { const c = st.cover(i); return { at: [X(i), -.008 - c, z], rot: [Math.min(.5, c * 1.4) * (c > 1.2 ? 0 : 1), 0, 0] }; });
  };
  return q;
};

// ---------- electric motor, centred on its shaft ----------
const h_motor = (K, long) => {
  const rz = [0, 0, h_PI / 2], g = K.group(K.cyl(.056, .056, .13, 'metal', { color: h_CAST, rot: rz }), K.cyl(.0585, .0585, .055, 'metal', { color: '#dc7b3e', rot: rz }), K.cyl(.036, .036, .152, 'metal', { color: h_BRASS, rot: rz }));
  for (const s of [-1, 1]) g.add(K.box(.03, .045, .1, 'metal', { color: h_CAST, at: [s * .042, -.0675, 0], r: .005 }), K.cyl(.006, .006, .012, 'metal', { color: h_BRASS, at: [s * .042, -.042, .046] }));
  g.rotor = K.group(K.cyl(.008, .008, .06, 'steel', { color: h_STEEL, at: [.095, 0, 0], rot: rz }), K.cyl(.04, .04, .014, 'steel', { color: h_STEEL, at: [.105, 0, 0], rot: rz }));
  for (let i = 0; i < 4; i++) g.rotor.add(K.box(.018, .014, .014, 'paint', { color: i ? '#ffd21f' : K.CUT, at: [.105, .042 * Math.cos(i * h_PI / 2), .042 * Math.sin(i * h_PI / 2)], r: .003 }));
  g.shaft = K.cyl(.008, .008, .46, 'steel', { color: h_STEEL, at: [.335, 0, 0], rot: rz }); g.shaft.visible = !!long; g.rotor.add(g.shaft); g.add(g.rotor);
  return g;
};

// ---------- the square steel box, its walls made of strips so that they can bow ----------
const h_boxhull = (K, k) => {
  const g = K.group(), q = { g }, m = K.mat('steel', h_STEEL, { rough: .4, metal: .6 }).clone(), mi = K.mat('paint', '#c9d2dc').clone(), c0 = new THREE.Color(h_STEEL), c1 = new THREE.Color('#ff9a4a'), ci = new THREE.Color('#c9d2dc');
  const n = 24, sw = 1 / n, b = x => Math.cos(h_PI * x) ** 2, e = y => Math.cos(h_PI * y / .5) ** 2, op = i => i >= 4 && i < 12, X = i => -.5 + (i + .5) * sw;
  const add = (c, s) => { const a = h_many(K, c, s); a.castShadow = a.receiveShadow = true; g.add(a); return a; };
  const top = add(48, K.box(sw + .002, .025, .34, m, { r: 0 })), bot = add(24, K.box(sw + .002, .025, .34, m, { r: 0 })), back = add(24, K.box(sw + .002, 1, .02, mi, { r: 0 })), ends = add(24, K.box(.025, .0395, .34, m, { r: 0 }));
  const cut = add(72, K.box(1, 1, .006, 'matte', { color: K.CUT, r: 0 }));
  q.pane = h_ro(K.box(.95, .45, .005, h_clear('#e8f7ff', .07, .05), { at: [0, 0, .168], r: 0 }), 7); g.add(q.pane);
  q.lid = K.group(K.box(.345, .018, .225, 'steel', { color: '#b7bfc9', at: [0, .002, .105], r: .005 }), K.box(.09, .016, .02, 'metal', { color: h_BRASS, at: [0, .018, .15], r: .005 }), K.cyl(.008, .008, .33, 'metal', { color: h_BRASS, at: [0, 0, -.004], rot: [0, 0, h_PI / 2] })); g.add(q.lid);
  q.old = K.group(...[-1, 1].flatMap(s => [K.box(1, .006, .006, 'glow', { color: '#f4fbff', at: [0, s * .25, .182], r: 0, mat: { power: .8 }, cast: false }), K.box(.006, .5, .006, 'glow', { color: '#f4fbff', at: [s * .5, 0, .182], r: 0, mat: { power: .8 }, cast: false }), K.box(.006, .006, .35, 'glow', { color: '#f4fbff', at: [s * .5, .25, 0], r: 0, mat: { power: .8 }, cast: false })])); g.add(q.old);
  let last = -1;
  q.set = (B, lid) => {
    q.lid.position.set(-.1667, .26 - B * .72, -.105); q.lid.rotation.x = -1.9 * lid; q.old.visible = B > .003; q.pane.visible = B < .003;
    if (B === last) return; last = B; const f = k.clamp(B / .07); m.color.copy(c0).lerp(c1, f); mi.color.copy(ci).lerp(c1, f * .45);
    const ty = x => .2375 - B * b(x), by = x => -.2375 + .35 * B * b(x), tr = x => Math.atan(B * h_PI * Math.sin(2 * h_PI * x)), br = x => -Math.atan(.35 * B * h_PI * Math.sin(2 * h_PI * x));
    top.refresh(i => { const j = i % n, x = X(j); if (i >= n && !op(j)) return null; return { at: [x, ty(x), op(j) ? (i < n ? .135 : -.135) : 0], rot: [0, 0, tr(x)], s: [1, 1, op(j) ? .07 / .34 : 1] }; });
    bot.refresh(i => { const x = X(i); return { at: [x, by(x), 0], rot: [0, 0, br(x)] }; });
    back.refresh(i => { const x = X(i); return { at: [x, (ty(x) + by(x)) / 2, -.16 + .5 * B * b(x)], s: [1, ty(x) - by(x), 1] }; });
    const E = i => { const s = i < 12 ? -1 : 1, y = -.225 + ((i % 12) + .5) * .0375; return [s * (.4875 - .6 * B * e(y)), y, s * Math.atan(.6 * B * 2 * h_PI * Math.sin(4 * h_PI * y)) * -1]; };
    ends.refresh(i => { const p = E(i); return { at: [p[0], p[1], 0], rot: [0, 0, p[2]] }; });
    cut.refresh(i => { if (i < 24) { const x = X(i); return { at: [x, ty(x), .172], rot: [0, 0, tr(x)], s: [sw + .002, .025, 1] }; } if (i < 48) { const x = X(i - 24); return { at: [x, by(x), .172], rot: [0, 0, br(x)], s: [sw + .002, .025, 1] }; } const p = E(i - 48); return { at: [p[0], p[1], .172], rot: [0, 0, p[2]], s: [.025, .0395, 1] }; });
  };
  q.set(0, 0); return q;
};

// ---------- far half of a rounded hull that can change from box to tube ----------
const h_shell = m => {
  const A = 15, B = 15, R = A + 3, C = B + 3, pos = new Float32Array(R * C * 3), nor = new Float32Array(R * C * 3), idx = [];
  for (let r = 0; r < R - 1; r++) for (let c = 0; c < C - 1; c++) { const a = r * C + c; idx.push(a, a + C, a + 1, a + 1, a + C, a + C + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setIndex(idx);
  const q = new THREE.Mesh(geo, m); q.castShadow = q.receiveShadow = true; q.frustumCulled = false;
  q.form = (L, H, D, e) => {
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      const th = Math.min(A, Math.max(0, r - 1)) / A * h_PI, ph = Math.min(B, Math.max(0, c - 1)) / B * h_PI, nx = -Math.cos(th), sr = Math.sin(th), ny = sr * Math.cos(ph), nz = -sr * Math.sin(ph), sx = nx < 0 ? -1 : 1, sy = Math.cos(ph) > 0 ? 1 : -1, i = (r * C + c) * 3;
      const cap = r === 0 || r === R - 1, edge = c === 0 || c === C - 1;
      pos[i] = cap ? sx * L : sx * (L - e) + e * nx; pos[i + 1] = cap ? 0 : sy * (H - e) + e * ny; pos[i + 2] = cap || edge ? 0 : -(D - e) + e * nz;
      nor[i] = nx; nor[i + 1] = ny; nor[i + 2] = nz;
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.normal.needsUpdate = true; return q;
  };
  return q;
};
const h_rim = m => {
  const N = 64, pos = new Float32Array((N + 1) * 6), nor = new Float32Array((N + 1) * 6), idx = [];
  for (let i = 0; i <= N; i++) { nor[i * 6 + 2] = 1; nor[i * 6 + 5] = 1; if (i < N) idx.push(2 * i, 2 * i + 2, 2 * i + 1, 2 * i + 1, 2 * i + 2, 2 * i + 3); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setIndex(idx);
  const q = new THREE.Mesh(geo, m); q.frustumCulled = false; q.receiveShadow = true;
  q.form = (L, H, c, th) => {
    for (let i = 0; i <= N; i++) { const a = 2 * h_PI * ((i % N) + .5) / N, x = Math.cos(a), y = Math.sin(a), sx = x < 0 ? -1 : 1, sy = y < 0 ? -1 : 1, ci = Math.max(.002, c - th); pos.set([sx * (L - c) + c * x, sy * (H - c) + c * y, .002, sx * (L - th - ci) + ci * x, sy * (H - th - ci) + ci * y, .002], i * 6); }
    geo.attributes.position.needsUpdate = true; return q;
  };
  return q;
};
const h_tube = (K, k) => {
  const g = K.group(), q = { g }, dbl = (n, c, o) => { const m = K.mat(n, c, o).clone(); m.side = THREE.DoubleSide; return m; };
  const outer = h_shell(dbl('steel', h_STEEL)), inner = h_shell(dbl('paint', '#cdd6df')), rim = h_rim(dbl('matte', K.CUT)); inner.castShadow = false; g.add(outer, inner, rim);
  q.fit = K.group(K.box(1.18, .012, .16, 'metal', { color: '#8f98a5', at: [.01, -.096, -.03], r: .003 }), K.ring(.014, .006, 'metal', { color: h_BRASS, at: [.95, 0, 0], rot: [0, h_PI / 2, 0] }));
  for (const s of [-1, 1]) {
    q.fit.add(K.box(.05, .04, .22, 'metal', { color: h_CAST, at: [s * .4, -.187, 0], r: .006 }), K.cyl(.011, .011, 1.1, 'metal', { color: h_CAST, at: [0, -.204, s * .1], rot: [0, 0, h_PI / 2] }));
    q.fit.add(K.ring(.157, .008, 'steel', { color: '#aab2bc', arc: h_PI, at: [s * .84, 0, 0], rot: [0, -h_PI / 2, -h_PI / 2] }));
    for (const z of [-1, 1]) q.fit.add(K.cyl(.018, .018, .03, 'metal', { color: h_BRONZE, at: [s * .84, 0, z * .168], rot: [h_PI / 2, 0, 0] }), K.cyl(.009, .009, .05, 'metal', { color: '#e6a55c', at: [s * .84, 0, z * .195], rot: [h_PI / 2, 0, 0] }));
  }
  g.add(q.fit); let last = -1;
  q.set = p => { if (p === last) return; last = p; const L = k.lerp(.5, .95, p), H = k.lerp(.25, .17, p), c = k.lerp(.02, .17, p), h = .018; outer.form(L, H, .17, c); inner.form(L - h, H - h, .17 - h, Math.max(.004, c - h)); rim.form(L, H, c, h); const f = k.clamp((p - .6) / .4); q.fit.visible = f > .01; q.fit.scale.set(Math.max(.01, f), Math.max(.01, f), Math.max(.01, f)); };
  q.set(1); return q;
};

// ---------- small green end tanks, pipe and pump ----------
const h_trim = (K, k, x) => {
  const g = K.group(), q = { g }, gm = h_clear('#6fe39a', .3), y0 = -.13, H = .1;
  g.add(h_ro(K.box(.16, H, .14, gm, { at: [x, y0 + H / 2, 0], r: .006 }), 6));
  for (const e of [-1, 1]) for (const f of [-1, 1]) g.add(K.box(.16, .006, .006, 'paint', { color: '#3fae6c', at: [x, y0 + H / 2 + e * H / 2, f * .068], r: 0 }), K.box(.006, H, .006, 'paint', { color: '#3fae6c', at: [x + e * .078, y0 + H / 2, f * .068], r: 0 }));
  const wat = h_ro(K.box(.15, 1, .13, h_clear('#1f8df0', .75), { r: 0 }), 5), line = K.box(.15, .005, .004, 'glow', { color: '#e2f7ff', r: 0, mat: { power: .9 }, cast: false }); g.add(wat, line);
  q.set = (lv, t) => { const h = lv * (H - .008); wat.scale.y = h; wat.position.set(x, y0 + .003 + h / 2, 0); line.position.set(x, y0 + .003 + h + .0012 * Math.sin(t * 5), .066); };
  return q;
};
const h_TP = [[-.62, -.108, .05], [-.57, -.106, .078], [-.3, -.105, .08], [.0, -.105, .08], [.3, -.105, .08], [.59, -.106, .078], [.64, -.108, .05]];
const h_pump = (K, k) => {
  const g = K.group(), q = { g }, c = h_curve(h_TP);
  g.add(h_ro(K.tube(h_TP, .011, new THREE.MeshStandardMaterial({ color: '#f0b742', roughness: .25, metalness: .5, transparent: true, opacity: .5, depthWrite: false }), { seg: 90 }), 6));
  for (const x of [-.45, -.15, .1, .4]) g.add(K.ring(.012, .0035, 'metal', { color: h_BRASS, at: [x, -.105, .08], rot: [0, h_PI / 2, 0] }));
  g.add(K.cyl(.033, .033, .014, 'metal', { color: '#39414e', at: [.225, -.105, .088], rot: [h_PI / 2, 0, 0] }), K.ring(.032, .006, 'metal', { color: h_BRASS, at: [.225, -.105, .097] }));
  q.rot = K.group(K.cyl(.007, .007, .014, 'metal', { color: h_BRASS, rot: [h_PI / 2, 0, 0] }), ...[0, 1, 2, 3].map(i => K.box(.007, .021, .008, 'paint', { color: i ? '#f3f6fa' : K.CUT, at: [-.0145 * Math.sin(i * h_PI / 2), .0145 * Math.cos(i * h_PI / 2), 0], rot: [0, 0, i * h_PI / 2], r: .002 }))); q.rot.position.set(.225, -.105, .1); g.add(q.rot);
  q.dots = h_many(K, 64, h_dot(K, .0075, '#48bcff', .8)); g.add(q.dots);
  q.set = a => { q.rot.rotation.z = -a * 9; q.dots.refresh(i => { const p = c.getPoint(h_fr(i / 64 + a * .28)); return { at: [p.x, p.y, p.z] }; }); };
  return q;
};

// ---------- spare air: bottles, manifold, tap and pipes to both roofs ----------
const h_bottle = (K, k, x, dir) => {
  const g = K.group(), q = { g }, pr = [[.001, -.125], [.022, -.124], [.034, -.113], [.04, -.092], [.04, .08], [.031, .104], [.013, .115], [.012, .122]], y = -.05;
  const m = K.mat('paint', '#e8661c').clone(); m.side = THREE.DoubleSide;
  const b = new THREE.Mesh(new THREE.LatheGeometry(pr.map(p => new THREE.Vector2(...p)), 24, h_PI / 2, h_PI), m); b.castShadow = b.receiveShadow = true; b.rotation.z = -dir * h_PI / 2; b.position.set(x, y, 0); g.add(b);
  const up = pr.map(p => [p[1] * dir, p[0]]), dn = pr.map(p => [p[1] * dir, -p[0]]).reverse(), iu = pr.slice(1, 7).map(p => [p[1] * .95 * dir, Math.max(.004, p[0] - .006)]), il = iu.map(p => [p[0], -p[1]]).reverse();
  g.add(K.slab([...up, ...dn], .003, 'matte', { color: K.CUT, at: [x, y, .001], bevel: 0, holes: [[...iu, ...il]] }));
  g.add(K.cyl(.013, .013, .014, 'metal', { color: h_BRASS, at: [x + dir * .119, y, 0], rot: [0, 0, h_PI / 2] }));
  for (const e of [-1, 1]) g.add(K.box(.016, .024, .01, 'steel', { color: '#aab2bc', at: [x + e * .07, -.078, .04], r: .003 }), K.box(.016, .04, .01, 'steel', { color: '#aab2bc', at: [x + e * .07, -.07, -.045], r: .003 }));
  q.dots = h_many(K, 170, h_dot(K, .0062, '#f6fcff', .7)); g.add(q.dots);
  q.set = (f, t) => q.dots.refresh(i => { if (i >= 170 * f) return null; const a = k.rand(i + 3) * 2 * h_PI, r = Math.sqrt(k.rand(i + 50)) * .027; return { at: [x + (k.rand(i + 90) - .52 * (dir > 0 ? 1 : .96)) * .2 + .002 * Math.sin(t * 9 + i), y + r * Math.sin(a), r * Math.cos(a) * .7 - .004] }; });
  return q;
};
const h_BR = s => [[h_PX, .235, 0], [h_PX, .242, s * .1], [h_PX, .242, s * .2], [h_PX, .232, s * .25], [h_PX, .19, s * .26]];
const h_air = (K, k) => {
  const g = K.group(), q = { g }, pm = new THREE.MeshStandardMaterial({ color: '#f0b742', roughness: .25, metalness: .5, transparent: true, opacity: .5, depthWrite: false }), cs = [1, -1].map(s => h_curve(h_BR(s)));
  g.add(K.box(.048, .036, .04, 'metal', { color: h_BRASS, at: [h_PX, -.05, 0], r: .005 }), h_ro(K.cyl(.009, .009, .27, pm, { at: [h_PX, .1, 0] }), 6), K.ring(.013, .006, 'metal', { color: h_BRASS, at: [h_PX, .176, 0], rot: [h_PI / 2, 0, 0] }), K.ball(.02, 'metal', { color: h_BRASS, at: [h_PX, .238, 0] }));
  for (const s of [1, -1]) g.add(h_ro(K.tube(h_BR(s), .009, pm, { seg: 40 }), 6), K.ring(.012, .005, 'metal', { color: h_BRASS, at: [h_PX, .208, s * .26], rot: [h_PI / 2, 0, 0] }));
  q.tap = K.group(K.cyl(.006, .006, .03, 'steel', { color: h_STEEL, at: [0, .005, 0] }), K.box(.085, .011, .016, 'paint', { color: '#e23c2a', at: [0, .022, 0], r: .004 }), K.ball(.009, 'metal', { color: h_BRASS, at: [0, .028, 0] })); q.tap.position.set(h_PX, .258, 0); g.add(q.tap);
  q.dots = h_many(K, 84, h_dot(K, .0066, '#f8fdff', .9)); g.add(q.dots);
  q.set = (tap, flow, t) => { q.tap.rotation.y = tap * h_PI / 2; q.dots.visible = flow > .02; if (flow > .02) q.dots.refresh(i => { const u = h_fr(i / 84 + t * .9 + k.rand(i) * .02); if (u < .5) return { at: [h_PX, k.lerp(-.03, .235, u * 2), 0], s: flow }; const p = cs[i % 2].getPoint((u - .5) * 2); return { at: [p.x, p.y, p.z], s: flow }; }); };
  return q;
};

// ---------- propeller, wings, skins, tower ----------
const h_fin = (K, k, o) => {
  o.prop = K.group(K.cyl(.024, .03, .06, 'metal', { color: h_BRONZE, rot: [0, 0, -h_PI / 2] }), K.ball(.024, 'metal', { color: '#e0a060', at: [.03, 0, 0] }));
  for (let i = 0; i < 4; i++) { const b = K.ball(.055, 'metal', { color: '#d08c48' }); b.scale.set(.14, 1.05, .62); b.position.y = .078; const h = K.group(b); b.rotation.y = .65; h.rotation.x = i * h_PI / 2; o.prop.add(h); }
  o.wings = []; for (const e of [-1, 1]) for (const s of [1, -1]) { const w = K.group(K.slab([[-.072, .012], [.05, .012], [.034, .165], [-.036, .165]], .011, 'metal', { color: '#d08c48', rot: [s * h_PI / 2, 0, 0], bevel: .003 }), K.cyl(.014, .014, .04, 'metal', { color: h_BRONZE, at: [0, 0, s * .025], rot: [h_PI / 2, 0, 0] })); w.e = e; w.s = s; o.wings.push(w); o.sub.add(w); }
  const m = K.mat('paint', h_YEL).clone(); m.side = THREE.DoubleSide;
  const f = h_shell(m).form(.957, .177, .177, .177), n = h_shell(m).form(.957, .177, .177, .177); n.scale.z = -1;
  o.skinF = K.group(f); o.skinN = K.group(n);
  for (const x of [-.42, -.14, .14, .42]) { const a = .45, p = K.group(K.ring(.03, .007, 'metal', { color: h_BRASS }), K.cyl(.028, .028, .006, 'plastic', { color: '#12324a', rot: [h_PI / 2, 0, 0], mat: { rough: .1 } })); p.position.set(x, -Math.sin(a) * .176, Math.cos(a) * .176); p.rotation.x = a; o.skinN.add(p); }
  const t = K.cyl(.095, .115, .17, m, { at: [0, .087, 0] }); t.scale.z = .55; const r = K.ring(.094, .008, 'metal', { color: h_BRASS, at: [0, .172, 0], rot: [h_PI / 2, 0, 0] }); r.scale.y = .55; const hc = K.cyl(.05, .055, .014, 'steel', { color: h_STEEL, at: [-.02, .177, 0] }); hc.scale.z = .7;
  o.tower = K.group(t, r, hc, K.cyl(.007, .007, .1, 'steel', { color: h_STEEL, at: [.05, .22, 0] }), K.box(.03, .014, .014, 'steel', { color: h_STEEL, at: [.042, .27, 0], r: .004 }));
  o.sub.add(o.prop, o.skinF, o.skinN, o.tower);
};

// ---------- THE MACHINE ----------
const h_machine = (K, k, f = {}) => {
  const w = K.bench(), o = { world: w, f }; o.aq = h_aqua(K, k, w); o.sub = K.group(); o.core = K.group(); o.sub.add(o.core); w.put(o.sub);
  o.motor = h_motor(K, f.tube); o.core.add(o.motor);
  o.wts = h_many(K, 8, K.box(.108, .066, .14, 'metal', { color: '#3a3f48', r: .01, mat: { rough: .55, metal: .6 } })); o.wts.castShadow = o.wts.receiveShadow = true; o.core.add(o.wts);
  if (f.box) { o.bh = h_boxhull(K, k); o.core.add(o.bh.g); o.flood = h_ro(K.box(.948, 1, .32, h_clear('#2492ee', .5), { r: 0 }), 5); o.core.add(o.flood); if (f.box > 1) { o.bt = [1, -1].map(s => h_ballast(K, k, s, .44, .258, 0)); o.bt.forEach(b => o.sub.add(b.g)); } }
  if (f.tube) { o.tube = h_tube(K, k); o.core.add(o.tube.g); o.tt = [1, -1].map(s => h_ballast(K, k, s, .62, .212, 1)); o.tt.forEach(b => o.sub.add(b.g)); }
  if (f.trim) { o.trN = h_trim(K, k, -.7); o.trT = h_trim(K, k, .72); o.pump = h_pump(K, k); o.core.add(o.trN.g, o.trT.g, o.pump.g); for (const x of [-.7, .72]) for (const e of [-1, 1]) o.core.add(K.box(.018, .022, .1, 'steel', { color: '#8f98a5', at: [x + e * .05, -.141, 0], r: .003 })); }
  if (f.air) { o.b1 = h_bottle(K, k, -.275, 1); o.b2 = h_bottle(K, k, .025, -1); o.air = h_air(K, k); o.core.add(o.b1.g, o.b2.g, o.air.g); }
  if (f.fin) h_fin(K, k, o);
  o.bub = h_many(K, 110, h_dot(K, .0125, '#f1fbff', .55)); w.put(o.bub);
  o.hd = K.box(2 * h_TX - .05, .014, .012, 'glow', { color: '#f3ffff', at: [0, h_HD, -.43], r: 0, mat: { power: 1.3 }, cast: false }); w.put(o.hd);
  return o;
};
const h_IN = [[0, 1.6, .42], [0, 0, .42], [0, 0, 0]];
// one state places every moving part
const h_pose = (o, s0, t, K, k) => {
  const f = o.f, s = Object.assign({ x: 0, y: h_UP, r: 0, lv: .1, valve: 0, tap: 0, vent: 0, jet: 0, slosh: 0, flow: 0, bot: .85, nose: .2, tail: .8, pump: 0, spin: 0, prop: 1, wing: 1, tilt: 0, line: 0, q: f.tube ? 1 : 0, bow: 0, lid: 0, flood: 0, skinF: 1, skinN: 1, tower: 1, deep: 0, speed: 0, wave: 0, sl: 1, out: f.air ? 1 : 0, bt: 1, ap: 1, tr: 1, pp: 1, tk: 1, off: {} }, s0), q = s.q, off = n => s.off[n] || [0, 0, 0];
  if (s.lv > .1) s.lv = Math.min(s.lv, Math.max(.1, (h_SY - s.y) / h_TH));
  s.hx = s.hx || k.lerp(.51, .96, q);
  o.aq.set(t, s); o.sub.visible = !s.gone; o.sub.position.set(s.x, s.y, 0); o.sub.rotation.z = s.r; o.core.position.set(...off('core'));
  const lift = s.bow * .28;
  o.motor.position.set(k.lerp(.22, .46, q), k.lerp(-.135, 0, q) + lift, 0); o.motor.rotor.rotation.x = s.spin; o.motor.shaft.visible = q >= 1;
  const def = i => {
    if (q < .7 && i > 5) return null;
    const j = i % 6, b = [j % 2 ? -.11 : -.25, -.192 + Math.floor(j / 2) * .067 + lift, 0], u = i === 0 ? [-.24 - .26 * s.sl, -.057, 0] : i === 1 ? [.225, -.057, 0] : i < 5 ? [-.12 + (i - 2) * .115, -.057, 0] : [-.06 + (i - 5) * .115, .01, 0], p = b.map((v, n) => k.lerp(v, u[n], q));
    if (i > 1 && s.out > 0) { const e = k.clamp(s.out * 1.6 - (7 - i) * .1); if (e >= 1) return null; return { at: h_along(k, [p, [p[0], p[1], .12], [p[0], -.057, .12], [p[0], -.057, .42], [p[0], 1.75, .42]], e) }; }
    return { at: p, s: i > 5 ? k.clamp((q - .7) / .3) : 1 };
  };
  o.wts.refresh(s.W || def);
  if (o.bh) { o.bh.g.visible = q <= 0; if (q <= 0) o.bh.set(s.bow, s.lid); o.flood.visible = s.flood > .005; o.flood.scale.y = Math.max(.001, s.flood * .45); o.flood.position.set(0, -.225 + s.flood * .225, 0); }
  if (o.tube) { o.tube.g.visible = q > 0; if (q > 0) o.tube.set(q); }
  const tanks = (a, on, sc) => a && a.forEach((b, i) => { b.g.visible = on; if (!on) return; const n = i ? 'tankF' : 'tankN', d = off(n), sg = i ? -1 : 1, e = s.tk < 1 ? h_along(k, [[0, 1.6, .12 * sg], [0, 0, .12 * sg], [0, 0, 0]], s.tk) : [0, 0, 0]; b.g.position.set(d[0] + e[0], d[1] + e[1], d[2] + e[2]); b.g.scale.x = sc; b.set(s, t); });
  tanks(o.bt, q < .5 && s.tk > 0, 1 + .4 * q); tanks(o.tt, q >= .5, .8 + .2 * k.clamp(q * 2 - 1));
  if (o.trN) { const e = h_along(k, h_IN, s.tr), a = h_along(k, h_IN.map(p => [p[0], p[1], p[2] * .85]), s.pp); o.trN.g.position.set(...e); o.trT.g.position.set(...e); o.trN.g.visible = o.trT.g.visible = s.tr > 0; o.pump.g.position.set(...a); o.pump.g.visible = s.pp > 0; o.trN.set(s.nose, t); o.trT.set(s.tail, t); o.pump.set(s.pump); }
  if (o.air) { const e = h_along(k, h_IN, s.bt); for (const b of [o.b1, o.b2]) { b.g.visible = s.bt > 0; b.g.position.set(...e); b.set(s.bot, t); } o.air.g.visible = s.ap > 0; o.air.g.position.set(0, 1.6 * (1 - s.ap), 0); o.air.set(s.tap, s.flow, t); }
  if (o.prop) {
    const p = off('prop'), e = h_along(k, [[.17, .9, 0], [.17, 0, 0], [0, 0, 0]], s.prop); o.prop.visible = s.prop > 0; o.prop.position.set(1.0 + p[0] + e[0], p[1] + e[1], p[2]); o.prop.rotation.x = s.spin;
    for (const w of o.wings) { const d = off('wings'), a = h_along(k, [[0, .8, .12], [0, 0, .12], [0, 0, 0]], s.wing); w.visible = s.wing > 0; w.position.set(w.e * .84 + d[0], d[1] + a[1], w.s * (.19 + a[2] + d[2])); w.rotation.z = w.e < 0 ? s.tilt : -.4 * s.tilt; }
    const a = off('skinF'), n = off('skinN'), v = off('tower'); o.skinF.visible = s.skinF > .01; o.skinF.scale.x = Math.max(.01, s.skinF); o.skinF.position.set(a[0] + .957 * (1 - s.skinF), a[1], a[2]);
    o.skinN.visible = s.skinN > .01; o.skinN.rotation.x = h_PI * (1 - s.skinN); o.skinN.position.set(...n);
    o.tower.visible = s.tower > .01; o.tower.position.set(h_PX + v[0], .17 + v[1] + 1.3 * (1 - s.tower), v[2]);
  }
  o.bub.visible = s.vent > .02;
  if (o.bub.visible) { const y0 = s.y + h_TH + .045, wet = y0 < h_SY - .01; o.bub.refresh(i => { const sg = i % 2 ? 1 : -1, r = k.rand(i + 13), a = k.rand(i + 57) * 6.283, ph = h_fr(t * (.55 + .5 * r) + k.rand(i)), rad = .042 + .03 * ph; return { at: [s.x + h_VX + rad * Math.cos(a) + .008 * Math.sin(t * 6 + i), wet ? y0 + ph * (h_SY - y0) : y0 + ph * .3, sg * h_ZC + rad * Math.sin(a) * .8], s: s.vent * (.45 + .8 * r) * (wet ? 1 : 1 - ph) }; }); }
  o.hd.visible = s.line > .01; o.hd.scale.x = Math.max(.01, s.line);
  return s;
};
// mesh arrows whose tips stop exactly at a surface: f(i) = {p: tip, a: direction, l: length}
const h_arrows = (K, n) => {
  const a = h_many(K, n, K.cyl(.0065, .0065, 1, 'glow', { color: '#f2faff', seg: 10, mat: { power: .8 } })), b = h_many(K, n, K.cone(.018, .04, 'glow', { color: '#f2faff', seg: 14, mat: { power: .8 } })), g = K.group(a, b);
  g.set = f => { const at = (e, d) => [e.p[0] - Math.cos(e.a) * d, e.p[1] - Math.sin(e.a) * d, e.p[2]], ok = e => e && e.l > .05; a.refresh(i => { const e = f(i); return ok(e) ? { at: at(e, .038 + (e.l - .038) / 2), rot: [0, 0, e.a - h_PI / 2], s: [1, e.l - .038, 1] } : null; }); b.refresh(i => { const e = f(i); return ok(e) ? { at: at(e, .02), rot: [0, 0, e.a - h_PI / 2] } : null; }); };
  return g;
};
const h_ALL = { tube: 1, trim: 1, air: 1, fin: 1 };
const h_holes = (y, f, yaw, pitch) => h_v(h_bx(-.42, .22, y - .03, y + .05, .2, .32), f, yaw, pitch);

window.SCENES = [
  // 1 ---------------------------------------------------------------- the finished submarine, holes and all
  { build(K, k) { const o = h_machine(K, k, h_ALL); o.nb = h_boxhull(K, k); o.nm = h_motor(K); o.nm.position.set(.22, -.135, 0); o.ng = K.group(o.nb.g, o.nm); o.world.put(o.ng); return o; },
    draw(o, t, d, k, K) {
      const p = (a, b, e) => k.prog(t, a, b, e), up = p(5.3, 6.1), sp = p(5.95, 6.5), sd = p(6.1, 7.15), X = 4.6 * sd;
      const s = h_pose(o, { y: h_UP + h_bob(t) * (1 - up) + .64 * up, r: .012 * Math.sin(t * 1.1) * (1 - up), spin: t * 5, slosh: 1 - p(5.2, 5.5), wave: .35 + .5 * p(5.3, 5.8) * (1 - p(6.3, 7.4)), gone: t > 7.16,
        off: { core: [-X, 0, 0], tankN: [-X, -.12 * sp, .45 * sp], tankF: [X, -.12 * sp, -.45 * sp], skinN: [X, 0, .25 * sp], skinF: [X, 0, -.2 * sp], tower: [X, .32 * sp, 0], prop: [X, 0, 0], wings: [-X, 0, .25 * sp] } }, t, K, k);
      o.ng.visible = t > 5.5; o.ng.position.set(0, k.lerp(4.3, 2.3, p(5.7, 7.75)), 0);
      const y = h_UP, T = h_bx(-1.35, 1.35, .0, 2.2, -.5, .5);
      h_cuts(K, k, t, d, [
        [0, h_v(h_boat(y), .94, -16, 4), h_v(h_boat(y), 1.0, -24, 1)],
        [1.36, h_v(h_bx(-.75, .1, y - .06, y + .1, .15, .33), .85, -34, -14), h_holes(y, .92, -10, -38)],
        [4.1, h_v(h_bx(-.21, .01, y - .03, y + .03, .2, .32), .95, 14, -40), h_v(h_bx(-.21, .01, y - .03, y + .03, .2, .32), 1.05, 4, -46)],
        [5.3, h_v(T, .97, 22, 15), h_v(T, 1.0, 10, 11)]]);
      h_lab(K, k, 'Open holes', [-.103 - .06, s.y - .016, h_ZC], t, 1.9, 4.0, -160, 250);
    } },
  // 2 ---------------------------------------------------------------- a sealed box, weighted until it sinks
  { build(K, k) { const o = h_machine(K, k, { box: 1 }); o.mark = K.group(...[-1, 1].map(s => K.box(.07, .01, .008, 'glow', { color: '#ffd21f', at: [s * .462, -.12, .18], r: 0, mat: { power: .8 } }))); o.core.add(o.mark); return o; },
    draw(o, t, d, k, K) {
      const p = (a, b, e) => k.prog(t, a, b, e), W0 = i => 3.42 + i * .14; let load = 0; for (let i = 0; i < 6; i++) load += k.prog(t, W0(i) + .3, W0(i) + .52);
      const af = Math.max(0, t - .85), bob = t > .85 ? -.13 * Math.exp(-1.5 * af) * Math.sin(7.5 * af) + .016 * Math.sin(t * 3.4) * Math.min(1, af) * (1 - p(3.3, 4)) : 0, fall = p(4.72, 5.55);
      const y = k.lerp(k.lerp(2.3, 1.57, p(.1, .85, x => x * x)) + bob - .055 * load, .33, fall);
      const s = h_pose(o, { y, r: .035 * Math.exp(-1.2 * af) * Math.sin(5 * af) * (1 - fall), lid: p(2.9, 3.35) - p(4.42, 4.7), wave: p(.7, .95) * (1 - .6 * p(1.2, 3)) * (1 - p(5, 6)), hx: .51,
        W: i => { if (i > 5 || t < W0(i)) return null; const e = k.prog(t, W0(i), W0(i) + .36, x => x * x); return { at: [i % 2 ? -.11 : -.25, -.192 + Math.floor(i / 2) * .067 + 1.15 * (1 - e), 0] }; } }, t, K, k);
      o.mark.visible = t > 2.1;
      h_cuts(K, k, t, d, [
        [0, h_v(h_bx(-.52, .52, 1.3, 2.3, -.17, .17), .94, 28, 15), h_v(h_bx(-.52, .52, 1.28, 1.95, -.17, .17), .96, 12, 17)],
        [3.42, h_v(h_bx(-.5, .5, 1.1, 1.75), .94, 0, 4), h_v(h_bx(-.5, .5, .98, 1.6), .98, -5, 3)],
        [5.08, h_v(h_bx(-.5, .5, .1, .8, -.17, .17), .9, -32, 3), h_v(h_bx(-.5, .5, .08, .62, -.17, .17), .96, -24, 2)]]);
      h_lab(K, k, 'Iron weights', [-.25, s.y - .12, .08], t, 3.85, 5.0, -60, 330);
    } },
  // 3 ---------------------------------------------------------------- let water in: it drowns; hang air outside: it floats
  { build(K, k) {
      const o = h_machine(K, k, { box: 2 }), rz = [0, 0, h_PI / 2];
      o.cover = K.group(K.cyl(.053, .053, .012, 'steel', { color: '#aab2bc', rot: rz }), K.box(.012, .02, .05, 'metal', { color: h_BRASS, at: [-.008, 0, 0], r: .004 }));
      o.port = K.group(K.ring(.046, .009, 'metal', { color: h_BRASS, at: [-.502, .02, 0], rot: [0, h_PI / 2, 0] }), K.cyl(.043, .043, .032, 'glow', { color: '#1d86d8', at: [-.488, .02, 0], rot: rz, mat: { power: .5 } }), o.cover); o.core.add(o.port);
      o.pour = h_many(K, 90, h_dot(K, .015, '#5cc6ff', .6)); o.pb = h_many(K, 26, h_dot(K, .012, '#f1fbff', .55)); o.core.add(o.pour, o.pb); return o;
    },
    draw(o, t, d, k, K) {
      const p = (a, b, e) => k.prog(t, a, b, e), u = k.clamp((t - 3.35) / .6), fl = .72 * (p(3.0, 3.95, k.linear) - p(4.3, 4.74)), op = p(2.92, 3.08) - p(4.55, 4.74), pour = p(2.98, 3.1) * (1 - p(4.0, 4.2));
      const rise = p(6.75, 7.65), af = Math.max(0, t - 7.55), y = k.lerp(.33, h_UP, rise) + .06 * Math.exp(-2.2 * af) * Math.sin(9 * af) + h_bob(t) * rise;
      const s = h_pose(o, { y, lv: 0, tk: p(4.86, 5.8), flood: fl, spin: 9 * Math.min(t, 3.35) + 2.7 * (1 - (1 - u) * (1 - u)), cover: () => 0, r: .03 * Math.exp(-1.6 * af) * Math.sin(6 * af), wave: .2 + .7 * p(7.3, 7.6) * Math.exp(-af) }, t, K, k);
      o.port.visible = t > 2.85 && t < 4.78; o.cover.position.set(-.515, .02 + .115 * op, 0);
      o.pour.visible = pour > .02; if (o.pour.visible) o.pour.refresh(i => { const h = h_fr(t * 2.1 + i / 90), yy = .02 - .245 * h * h + (k.rand(i) - .5) * .05; if (yy < -.225 + fl * .45) return null; return { at: [-.47 + .3 * h + (k.rand(i + 7) - .5) * .03, yy, (k.rand(i + 9) - .5) * .06], s: pour }; });
      o.pb.visible = pour > .02; if (o.pb.visible) o.pb.refresh(i => { const h = h_fr(t * .9 + k.rand(i)); return { at: [-.53 - .03 * k.rand(i + 4) - .02 * h, .055 + h * .6, (k.rand(i + 9) - .5) * .05], s: pour * (.5 + .7 * k.rand(i + 2)) }; });
      h_cuts(K, k, t, d, [
        [0, h_v(h_bx(-.32, .42, .09, .42), .95, -8, 5), h_v(h_bx(.08, .4, .09, .32, -.06, .06), .85, 6, 4)],
        [2.88, h_v(h_bx(-.55, .38, .09, .58, -.17, .17), .98, -44, 12), h_v(h_bx(-.52, .38, .09, .56, -.17, .17), 1.04, -36, 9)],
        [4.8, h_v(h_bx(-.5, .5, .08, .95, -.33, .33), .96, 24, 24), h_v(h_bx(-.5, .5, .08, .62, -.33, .33), 1.02, 16, 18)],
        [6.72, h_v(h_bx(-.5, .5, y - .25, y + .3, -.2, .33), .92, -10, 3), h_v(h_bx(-.5, .5, y - .25, y + .3, -.2, .33), .98, -20, 2)]]);
      h_lab(K, k, 'Motor', [.22, s.y - .1, .056], t, .5, 2.7, 110, -270);
      h_lab(K, k, 'Air', [.16, s.y + .12, .33], t, 5.85, 8.1, 200, -300);
    } },
  // 4 ---------------------------------------------------------------- holes below, valve on top
  { build(K, k) { return h_machine(K, k, { box: 2 }); },
    draw(o, t, d, k, K) {
      const p = (a, b, e) => k.prog(t, a, b, e), y = h_keys(t, [[0, h_UP], [9.2, h_UP], [10.4, 1.235], [11.4, 1.16], [13.04, 1.0]]) + h_bob(t) * (1 - p(9, 10)), op = p(7.95, 8.4), fl = p(8.6, 11.7, k.linear);
      const settle = t > 4.6 ? .012 * Math.exp(-2.5 * (t - 4.6)) * Math.sin(8 * (t - 4.6)) : 0;
      const s = h_pose(o, { y, lv: fl > 0 ? k.lerp(.1, 1, fl) : .1 * p(3.45, 4.65, k.out) + settle, valve: op, vent: p(8.2, 8.6) * (.5 + .5 * p(9.3, 9.7)) * (1 - p(11.5, 12.0)), jet: t > 9.3 ? -p(9.3, 9.8) * (1 - p(11.5, 11.9)) : 0, slosh: p(.9, 1.4), wave: .25 + .4 * p(9.6, 10.2) * (1 - p(11.5, 12.6)),
        cover: t < 3.4 ? i => { const a = .55 + i * .1, e = Math.max(0, t - a); return Math.min(1.262, .28 * e * e + .22 * e); } : null }, t, K, k);
      const N = (f, a, b) => h_v(h_bx(-.44, .44, h_UP - .03, h_UP + .24, .19, .33), f, a, b), V = (f, a, b) => h_v(h_bx(h_VX - .1, h_VX + .1, y + .17, y + .33, .19, .33), f, a, b);
      h_cuts(K, k, t, d, [
        [0, N(.94, -24, -22), N(.98, -10, -32)],
        [3.4, N(.96, 6, 4), h_v(h_bx(-.2, .4, h_UP - .03, h_UP + .22, .2, .33), .96, -4, 2)],
        [7.58, V(.62, 30, 24), V(.55, 14, 30)],
        [10.46, h_v(h_bx(-.5, .5, y - .26, y + .32, -.2, .33), .9, -6, 5), h_v(h_bx(-.5, .5, y - .26, y + .32, -.2, .33), .95, 6, 3)]]);
      h_lab(K, k, 'Trapped air', [.14, s.y + .13, .3], t, 5.75, 7.5, 40, -330);
      h_lab(K, k, 'Valve', [h_VX + .03, s.y + h_TH + .025 + .056 * op, h_ZC + .03], t, 8.15, 9.7, 230, 230);
    } },
  // 5 ---------------------------------------------------------------- the squeeze: walls bow, tanks do not, a tube holds
  { build(K, k) { const o = h_machine(K, k, { box: 2, tube: 1 }); o.arr = h_arrows(K, 40); o.sub.add(o.arr); return o; },
    draw(o, t, d, k, K) {
      const p = (a, b, e) => k.prog(t, a, b, e), y = k.lerp(1.0, .78, t / d), B = .075 * (p(1.65, 2.5) - p(6.5, 7.2)), q = p(8.25, 9.05), PI = h_PI;
      const s = h_pose(o, { y, lv: 1, valve: 1, q, bow: B, sl: 0, deep: .15 + .85 * p(.2, 3) }, t, K, k);
      const pul = 1 + .06 * Math.sin(t * 5), g1 = p(.7, 2.4) * (1 - p(3.9, 4.35)) * pul, g2 = p(4.3, 4.95) * (1 - p(6.2, 6.55)) * pul, g3 = p(9.1, 9.75) * pul;
      const TX = [-.16, -.04, .08, .2, .31], BX = [-.3, -.15, 0, .15, .3], UX = [-.76, -.6, -.3, -.15, 0, .15, .3, .6, .76];
      o.arr.set(i => {
        if (g1 > .01) { const l = .05 + .17 * g1; if (i < 5) { const x = BX[i]; return { p: [x, .275 - B * Math.cos(PI * x) ** 2, 0], a: -PI / 2, l }; } if (i < 10) { const x = BX[i - 5]; return { p: [x, -.253 + .35 * B * Math.cos(PI * x) ** 2, .08], a: PI / 2, l }; } if (i < 16) { const e = i < 13 ? -1 : 1, yy = ((i - 10) % 3 - 1) * .13; return { p: [e * (.503 - .6 * B * Math.cos(2 * PI * yy) ** 2), yy, 0], a: e < 0 ? 0 : PI, l }; } return null; }
        if (g2 > .01) { const l = .15 * g2; if (i < 5) return { p: [TX[i], h_TH + .01, h_ZC], a: -PI / 2, l }; if (i < 10) return { p: [TX[i - 5], h_TH - .008, h_ZC], a: PI / 2, l }; if (i < 14) { const e = i % 2 ? 1 : -1, out = i < 12; return { p: [e * (out ? .447 : .434), .1, h_ZC], a: (e < 0) === out ? 0 : PI, l: .09 * g2 }; } return null; }
        if (g3 > .01) { const l = .16 * g3; if (i < 9) return { p: [UX[i], .173, 0], a: -PI / 2, l }; if (i < 18) return { p: [UX[i - 9], -.173, 0], a: PI / 2, l }; if (i < 28) { const e = i < 23 ? -1 : 1, a = ((i - 18) % 5 - 2) * .62; return { p: [e * (.78 + .173 * Math.cos(a)), .173 * Math.sin(a), 0], a: e < 0 ? -Math.atan2(Math.sin(a), Math.cos(a)) : PI + a, l }; } }
        return null;
      });
      const bx = h_bx(-.5, .5, y - .25, y + .3, -.17, .33), nt = h_bx(-.44, .44, y - .06, y + .3, .19, .33), tb = h_bx(-1.0, 1.0, y - .24, y + .3, -.2, .3);
      h_path(K, k, t, [[0, h_v(bx, .92, 6, 5)], [1.5, h_v(bx, .9, 10, 6)], [2.6, h_v(bx, .98, 46, 17)], [3.9, h_v(bx, 1.02, 38, 15)], [4.9, h_v(nt, .84, -14, -14)], [6.3, h_v(nt, .88, -6, -10)], [7.7, h_v(tb, .84, 22, 20)], [9.3, h_v(tb, .9, 18, 19)], [d, h_v(tb, .95, 6, 14)]]);
      h_lab(K, k, 'Equal push', [.31, s.y + h_TH, h_ZO], t, 4.85, 6.3, 30, 330);
    } },
  // 6 ---------------------------------------------------------------- a long tube tips; end tanks trim it
  { build(K, k) { const o = h_machine(K, k, { tube: 1, trim: 1 }); o.ref = K.box(2.3, .008, .006, 'glow', { color: '#ffe48a', r: 0, mat: { power: .9 }, cast: false }); o.world.put(o.ref); return o; },
    draw(o, t, d, k, K) {
      const p = (a, b, e) => k.prog(t, a, b, e), y = k.lerp(.78, .5, t / d), mv = p(4.1, 6.0), r = .135 * (p(.6, 1.7) - p(5.1, 6.2)) + .006 * Math.sin(t * 1.6);
      const run = t < 4 ? 0 : t < 6 ? t - 4 : 2;
      const s = h_pose(o, { y, r, lv: 1, valve: 1, deep: 1, sl: p(.35, 1.4), tr: p(2.1, 3.25), pp: p(3.05, 3.95), nose: k.lerp(.5, .2, mv), tail: k.lerp(.5, .8, mv), pump: run * 1.6 }, t, K, k);
      const vis = p(.1, .5) * (1 - p(6.3, 6.7)); o.ref.visible = vis > .02 && (t < 2.1 || t > 5.2); o.ref.scale.x = Math.max(.01, vis); o.ref.position.set(0, y, -.38);
      const S = h_boat(y);
      h_cuts(K, k, t, d, [
        [0, h_v(S, .96, 0, 3), h_v(S, 1.0, -5, 4)],
        [2.08, h_v(h_bx(-.98, -.46, y - .3, y + .12, -.1, .16), .84, -40, 9), h_v(h_bx(-.94, -.5, y - .3, y + .06, -.1, .12), .92, -30, 5)],
        [4.05, h_v(h_bx(.02, .46, y - .2, y + .0, 0, .11), .9, 14, 2), h_v(h_bx(.1, .5, y - .22, y - .02, 0, .11), .95, 2, 0)],
        [5.2, h_v(S, .94, 12, 13), h_v(S, 1.0, -14, 9)]]);
      const L = (x, yy) => [x * Math.cos(r) - yy * Math.sin(r), s.y + x * Math.sin(r) + yy * Math.cos(r), .07];
      h_lab(K, k, 'Nose tank', L(-.7, -.08), t, 3.2, 4.0, 60, 300);
      h_lab(K, k, 'Nose tank', L(-.7, -.1), t, 5.4, 7.0, 60, 260);
      h_lab(K, k, 'Tail tank', L(.72, -.1), t, 5.4, 7.0, -60, 260);
    } },
  // 7 ---------------------------------------------------------------- squeezed air blows the water out
  { build(K, k) { return h_machine(K, k, { tube: 1, trim: 1, air: 1 }); },
    draw(o, t, d, k, K) {
      const p = (a, b, e) => k.prog(t, a, b, e), af = Math.max(0, t - 11.65), y = h_keys(t, [[0, .5], [.95, .3], [9.7, .3], [10.8, .55], [11.7, 1.375], [12.1, h_UP]]) + (h_bob(t) + .035 * Math.exp(-2 * af) * Math.sin(7 * af)) * p(11.5, 11.9);
      const bl = p(7.95, 10.95, k.linear), flow = p(7.6, 7.9) * (1 - p(11.1, 11.35));
      const s = h_pose(o, { y, lv: k.lerp(1, .1, bl), valve: 1 - p(6.6, 6.98, k.in), tap: p(7.35, 7.75) - p(11.1, 11.45), flow, jet: p(8.0, 8.3) * (1 - p(10.95, 11.25)), slosh: p(11.3, 11.7), bot: 1 - .2 * bl, bt: p(4.0, 5.35), ap: p(4.85, 5.75), out: k.clamp((t - 3.3) / 1.5), deep: 1 - p(10.7, 11.8), r: .03 * Math.exp(-1.2 * af) * Math.sin(5 * af) * (t > 11.65 ? 1 : 0), wave: p(11.2, 11.6) * (1 - .7 * p(12, 14)) }, t, K, k);
      const S = h_boat(y);
      h_cuts(K, k, t, d, [
        [0, h_v(h_bx(-.97, .97, .1, .85), .94, 8, 7), h_v(h_bx(-.97, .97, .1, .7), 1.02, -8, 5)],
        [3.28, h_v(h_bx(-.46, .34, .12, .55, -.1, .2), .92, -26, 7), h_v(h_bx(-.42, .2, .16, .4, -.06, .14), .95, -14, 3)],
        [6.55, h_v(h_bx(-.37, -.04, .47, .64, -.05, .32), .9, 34, 30), h_v(h_bx(-.36, -.05, .47, .62, -.05, .32), .96, 20, 36)],
        [8.16, h_v(h_bx(-.4, .42, y - .18, y + .22, .19, .33), .94, 12, -3), h_v(h_bx(-.32, .34, y - .16, y + .21, .19, .33), .96, -6, -5)],
        [10.76, h_v(S, .9, -30, 6), h_v(S, .96, -20, 4)],
        [12.16, h_holes(h_UP, .92, 16, -36), h_v(h_bx(-.5, .4, h_UP - .04, h_UP + .2, .2, .33), .95, -8, -22)]]);
      h_lab(K, k, 'Spare air', [-.29, s.y - .05, .02], t, 5.35, 6.5, 60, 320);
      h_lab(K, k, 'Ballast tank', [.103, s.y + .1, h_ZO], t, 13.4, 15.1, 40, -330);
    } },
  // 8 ---------------------------------------------------------------- all or nothing: no stopping halfway
  { build(K, k) { return h_machine(K, k, { tube: 1, trim: 1, air: 1 }); },
    draw(o, t, d, k, K) {
      const p = (a, b, e) => k.prog(t, a, b, e), af = Math.max(0, t - 4.75), y = h_keys(t, [[0, h_UP], [1.8, h_UP], [2.3, 1.2], [3.45, .42], [3.75, .42], [4.75, 1.39], [5.1, h_UP]]) + h_bob(t) * (1 - p(1.7, 2) + p(4.9, 5.3)) + .03 * Math.exp(-2.4 * af) * Math.sin(8 * af);
      const s = h_pose(o, { y, line: p(.15, 1.0), lv: t < 3.1 ? k.lerp(.1, 1, p(1.8, 2.5)) : k.lerp(1, .1, p(3.55, 4.5, k.linear)), valve: p(1.6, 1.82) - p(3.2, 3.42), vent: p(1.72, 1.9) * (1 - p(2.6, 2.95)), jet: t < 3.1 ? -p(1.8, 1.95) * (1 - p(2.45, 2.6)) : p(3.5, 3.65) * (1 - p(4.45, 4.7)), tap: p(3.4, 3.6) - p(4.55, 4.8), flow: p(3.5, 3.62) * (1 - p(4.5, 4.65)), slosh: 1, bot: .8 - .12 * p(3.5, 4.5), wave: .25 + .7 * p(4.5, 4.7) * (1 - p(5, 6.3)), deep: .3 }, t, K, k);
      const W = h_bx(-1.0, 1.05, .45, 1.65);
      h_cuts(K, k, t, d, [
        [0, h_v(h_bx(-.97, 1.0, .8, 1.65), .92, 28, 18), h_v(h_bx(-.97, 1.0, .8, 1.65), .97, 18, 14)],
        [1.72, h_v(W, .96, 0, 4), h_v(W, 1.0, -4, 3)],
        [3.46, h_v(W, .92, -28, 0), h_v(W, .97, -20, -2)],
        [5.24, h_v(h_bx(-.95, -.73, h_UP - .08, h_UP + .08, .14, .22), .5, -16, 6), h_v(h_bx(-.95, -.73, h_UP - .08, h_UP + .08, .14, .22), .56, -8, 7)],
        [6.2, h_v(h_bx(-.95, -.73, h_UP - .08, h_UP + .08, .14, .22), .56, -8, 7), h_v(h_bx(.62, 1.0, h_UP - .2, h_UP + .1, .1, .22), .62, 12, 9)]]);
      h_lab(K, k, 'Half depth', [.55, h_HD, -.42], t, .75, 1.7, -60, 210);
    } },
  // 9 ---------------------------------------------------------------- propeller and wings: it flies
  { build(K, k) { return h_machine(K, k, h_ALL); },
    draw(o, t, d, k, K) {
      const p = (a, b, e) => k.prog(t, a, b, e), af = Math.max(0, t - 12.15);
      const y = h_keys(t, [[0, h_UP], [.3, h_UP], [1.4, 1.14], [4.5, .96], [6.6, .9], [8.0, .56], [9.3, 1.02], [10.0, h_HD], [11.3, h_HD], [12.15, 1.385], [12.6, h_UP]]), x = h_keys(t, [[2.3, 0], [4.5, -.08], [6.8, -.14], [9.3, -.22], [12.2, -.28]]);
      const tilt = h_keys(t, [[5.6, 0], [6.1, .4], [7.8, .4], [8.4, -.4], [9.2, -.4], [9.8, -.1], [11.2, -.1], [11.7, 0]]), r = h_keys(t, [[6.5, 0], [7.1, .14], [7.8, .14], [8.5, -.14], [9.2, -.14], [9.9, -.015], [11.3, -.015], [11.9, 0]]);
      const s = h_pose(o, { x, y, r, tilt, line: 1, deep: .5 * p(.5, 2) * (1 - p(11.3, 12)), lv: t < 6 ? k.lerp(.1, 1, p(.1, 1.15)) : k.lerp(1, .1, p(11.2, 12.05, k.linear)), valve: p(0, .22) - p(1.2, 1.45), vent: p(.1, .3) * (1 - p(1.1, 1.4)), jet: t < 6 ? -p(.12, .3) * (1 - p(1.0, 1.2)) : p(11.2, 11.4) * (1 - p(12.05, 12.3)), tap: p(11.05, 11.25) - p(12.1, 12.35), flow: p(11.15, 11.3) * (1 - p(12.05, 12.2)), slosh: 1, bot: .68 - .12 * p(11.2, 12.1),
        prop: p(1.2, 1.95), spin: t < 2 ? 0 : (t - 2) * 11 * Math.min(1, (t - 2) / .8), wing: p(4.4, 5.1), speed: p(2.4, 3.2) * (1 - .7 * p(11.8, 12.5)), skinF: p(11.0, 11.5), tower: p(10.95, 11.6), skinN: p(11.5, 12.1), wave: .25 + .75 * p(11.9, 12.1) }, t, K, k);
      const W = h_bx(-1.18, .98, .35, 1.3);
      h_cuts(K, k, t, d, [
        [0, h_v(h_boat(1.28), .94, -4, 4), h_v(h_boat(1.2), .97, 4, 5)],
        [1.36, h_v(h_bx(.76, 1.12, y - .16, y + .18, -.14, .14), .72, 50, 12), h_v(h_bx(.78, 1.08, y - .15, y + .15, -.14, .14), .76, 38, 8)],
        [2.48, h_v(h_bx(-1.1, 1.0, .75, 1.4), .94, 28, 20), h_v(h_bx(-1.15, .96, .7, 1.3), .97, 16, 15)],
        [4.42, h_v(h_bx(x - 1.0, x - .62, y - .12, y + .26, .1, .4), .82, -40, 15), h_v(h_bx(x - .98, x - .66, y - .12, y + .14, .12, .38), .8, -26, 9)],
        [6.72, h_v(W, .97, -2, 3), h_v(W, 1.0, 5, 4)],
        [9.26, h_v(h_bx(x - .97, x + 1.05, .62, 1.18), .94, -18, 10), h_v(h_bx(x - .97, x + 1.05, .64, 1.16), 1.0, -10, 7)],
        [11.16, h_v(h_bx(x - .97, x + 1.05, .7, 1.4), .9, -28, 1), h_v(h_bx(x - .97, x + 1.05, .98, 1.7), .95, -20, -3)]]);
      h_lab(K, k, 'Wing', [s.x - .85, s.y, .3], t, 5.15, 6.65, 170, 280);
    } },
  // 10 --------------------------------------------------------------- the cup in the sink, and the same trapped air
  { build(K, k) {
      const o = h_machine(K, k, h_ALL), w = o.world, X = 2.1, gl = h_clear('#e4f6ff', .2, .06);
      w.put(K.box(.62, .03, .5, 'metal', { color: '#8d97a5', at: [X, .015, 0], r: .008 }));
      for (const s of [-1, 1]) w.put(h_ro(K.box(.01, .38, .44, gl, { at: [X + s * .28, .22, 0], r: 0 }), 7), h_ro(K.box(.57, .38, .008, s > 0 ? h_clear('#e4f6ff', .07, .06) : gl, { at: [X, .22, s * .22], r: 0 }), s > 0 ? 9 : 1), K.box(.57, .01, .012, 'steel', { color: '#cfe0ea', at: [X, .41, s * .22], r: .003 }), K.box(.012, .01, .44, 'steel', { color: '#cfe0ea', at: [X + s * .28, .41, 0], r: .003 }));
      o.bw = h_ro(K.box(.55, 1, .43, h_clear('#2492ee', .4), { r: 0 }), 2); o.bl = h_many(K, 24, K.box(.0235, .006, .005, 'glow', { color: '#d9f5ff', r: 0, mat: { power: .8 } })); w.put(o.bw, o.bl);
      const cup = K.lathe([[.106, 0], [.114, .002], [.1, .27], [.09, .288], [0, .29]], h_clear('#f2fbff', .26, .04), { cast: false }); cup.renderOrder = 6;
      o.cw = h_ro(K.cyl(.1, .102, .024, h_clear('#1f8df0', .7), { at: [0, .012, 0] }), 4); o.cl = K.ring(.103, .0032, 'glow', { color: '#e2f7ff', at: [0, .026, 0], rot: [h_PI / 2, 0, 0], mat: { power: .9 }, cast: false });
      o.ca = h_ro(K.cyl(.09, .1, .245, h_clear('#ffffff', .2), { at: [0, .155, 0] }), 4); o.cd = h_many(K, 130, h_dot(K, .0085, '#f6fcff', .6));
      o.cup = K.group(cup, K.ring(.11, .004, 'steel', { color: '#f4fbff', rot: [h_PI / 2, 0, 0], cast: false }), o.cw, o.cl, o.ca, o.cd, K.cyl(.02, .02, .03, 'metal', { color: h_BRASS, at: [0, .302, 0] }), K.box(.026, .02, .33, 'metal', { color: h_BRASS, at: [0, .325, -.165], r: .005 }), K.cyl(.024, .024, .06, 'metal', { color: h_BRASS, at: [0, .325, -.33] })); w.put(o.cup);
      w.put(K.cyl(.011, .011, .98, 'steel', { color: h_STEEL, at: [X, .5, -.33] }), K.box(.2, .025, .14, 'metal', { color: h_CAST, at: [X, .0125, -.34], r: .006 })); return o;
    },
    draw(o, t, d, k, K) {
      const p = (a, b, e) => k.prog(t, a, b, e), X = 2.1, y = h_UP + h_bob(t), s = h_pose(o, { y, r: .012 * Math.sin(t * 1.1), spin: t * 5, slosh: 1, wave: .35 }, t, K, k);
      const back = t > 2.85 ? 1 - Math.exp(-4 * (t - 2.85)) * Math.cos(9 * (t - 2.85)) : 0, cy = k.lerp(.43, .075, p(.35, 2.0)) + .06 * back + .003 * Math.sin(t * 3), wet = k.clamp((.32 - cy) / .1), lvl = .32 + .022 * k.clamp((.32 - cy) / .25);
      o.cup.position.set(X, cy, 0); o.cw.visible = o.cl.visible = wet > .05; o.cl.position.y = .026 + .0015 * Math.sin(t * 6);
      const lo = .012 + .026 * wet; o.cd.refresh(i => { const a = k.rand(i) * 6.283, r = Math.sqrt(k.rand(i + 40)) * .088; return { at: [r * Math.cos(a) + .003 * Math.sin(t * 3 + i), lo + .012 + (.262 - lo) * k.clamp(k.rand(i + 90) + .03 * Math.sin(t * 2.7 + i * 2)) * .98, r * Math.sin(a)] }; });
      o.bw.scale.y = lvl - .03; o.bw.position.set(X, .03 + (lvl - .03) / 2, 0); const rip = .002 + .006 * p(1.0, 1.3) * (1 - .7 * p(3.6, 5)); o.bl.refresh(i => { const x = -.27 + i * .0235; return { at: [X + x, lvl + rip * Math.sin(x * 26 + t * 6), .212] }; });
      const c1 = h_v(h_bx(X - .28, X + .28, .03, .62, -.12, .12), .84, -4, 6), c2 = h_v(h_bx(X - .24, X + .24, .03, .46, -.12, .12), .92, 6, 5), c3 = h_v(h_bx(X - .19, X + .19, .05, .42, -.1, .1), .95, -16, -2), c4 = h_v(h_bx(X - .19, X + .19, .05, .42, -.1, .1), 1.0, -8, -3), B = h_boat(h_UP);
      if (t < 2.78) K.fit(c1, c2, t / 2.78, { fov: 42 });
      else if (t < 4.2) K.fit(c3, c4, (t - 2.78) / 1.42, { fov: 42 });
      else h_path(K, k, t, [[4.2, c4], [5.5, h_v(B, .93, 24, 9)], [6.75, h_v(B, .97, 14, 6)], [7.75, h_holes(h_UP, .9, -6, -32)], [d, h_holes(h_UP, .96, -14, -38)]]);
      h_lab(K, k, 'Trapped air', [X + .05, cy + .17, .08], t, 1.7, 4.1, 130, -330);
    } },
];
window.SFX = [[2, 4.7, "tick"], [3, 5.78, "tick"], [7, 5.72, "tick"], [7, 6.98, "tick"], [9, 1.95, "tick"], [9, 5.1, "tick"]];