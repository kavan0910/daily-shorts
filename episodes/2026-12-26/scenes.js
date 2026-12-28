const h_C = { navy: '#14213D', ink: '#0C1529', slate: '#2A3B63', yellow: '#FFC01E', amber: '#EFAA0C', red: '#D7263D', wine: '#B91D33', cream: '#FFF4DC', sand: '#E9D3A2', dune: '#D6BC85', teal: '#3A7D7C', pine: '#28595A', mist: '#8DBDB4', steel: '#9AA5B1', lead: '#6C7888' };
const h_Y = { fill: h_C.yellow, dark: h_C.amber, ink: h_C.navy, t: 'STOP' };
const h_Rd = { fill: h_C.red, dark: h_C.wine, ink: h_C.cream, t: 'STOP' };
const h_fade = [
  h_Rd,
  { fill: '#DF5A68', dark: '#D04A59', ink: h_C.cream, t: 'STOP' },
  { fill: '#E98A90', dark: '#DC7A81', ink: h_C.cream, t: 'STOP' },
  { fill: '#F1B0B0', dark: '#E7A0A1', ink: h_C.cream, t: 'STOP' },
  { fill: '#F6CFCB', dark: '#EDC0BC', ink: '#FFF9EC', t: 'STOP' }
];
const h_shake = (t, t0, f = 22) => t < t0 ? 0 : Math.exp(-5 * (t - t0)) * Math.sin(f * (t - t0));
const h_bump = (t, a, b) => Math.sin(Math.PI * Math.min(1, Math.max(0, (t - a) / (b - a))));
const h_mod = (x, m) => ((x % m) + m) % m;

const h_poly = (c, x, y, r, n, rot) => {
  c.beginPath();
  for (let i = 0; i < n; i++) {
    const a = rot + i * Math.PI * 2 / n;
    if (i) c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    else c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  c.closePath();
};
const h_fill = (c, pts, fill, stroke, lw = 6) => {
  c.beginPath();
  pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]));
  c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.save(); c.lineJoin = 'round'; c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); c.restore(); }
};
const h_cam = (c, s, x, y, fn) => {
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
  c.translate(540, 900); c.scale(s, s); c.translate(-540 + x, -900 + y);
  fn(); c.restore();
};
const h_wipe = (c, k, p, fn) => {
  if (p <= 0) return;
  const x = 1080 * (1 - k.clamp(p));
  c.save(); c.beginPath(); c.rect(x, 0, 1080 - x, 1920); c.clip(); fn(); c.restore();
  if (p < 1) { k.rect(c, x - 14, -10, 28, 1940, 0, h_C.yellow); k.rect(c, x + 14, -10, 10, 1940, 0, h_C.navy); }
};

const h_bolt = (c, k, x, y, r, a = .5, s = 1) => {
  if (s <= 0) return;
  k.at(c, x, y, s, a, () => {
    h_poly(c, 0, 0, r, 6, 0); c.fillStyle = h_C.steel; c.fill();
    c.strokeStyle = h_C.navy; c.lineWidth = r * .3; c.lineJoin = 'round'; c.stroke();
    k.rect(c, -r * .5, -r * .12, r, r * .24, 0, h_C.navy);
  });
};
// flat sign face centred on the origin
const h_face = (c, k, r, o) => {
  if (r < 1) return;
  const n = o.n || 8, rot = o.rot ?? Math.PI / n;
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
  h_poly(c, 0, 0, r, n, rot); c.fillStyle = o.fill; c.fill();
  c.save(); c.clip();
  h_fill(c, [[r * 1.1, -r * .75], [r * 1.1, r * 1.1], [-r * .75, r * 1.1]], o.dark);
  c.restore();
  h_poly(c, 0, 0, r, n, rot); c.strokeStyle = o.line || h_C.navy; c.lineWidth = r * .055; c.stroke();
  if (o.ink) { h_poly(c, 0, 0, r * .87, n, rot); c.strokeStyle = o.ink; c.lineWidth = r * .04; c.stroke(); }
  if (o.t) k.text(c, o.t, 0, r * .03, r * .62, o.ink, { maxW: r * 1.52, weight: 900 });
  if (!o.noBolt) {
    h_bolt(c, k, 0, -r * .62, r * .06, o.ba ?? .5, o.bs ?? 1);
    h_bolt(c, k, 0, r * .62, r * .06, o.bb ?? .9, o.bs2 ?? 1);
  }
  c.restore();
};
const h_back = (c, k, r) => {
  h_face(c, k, r, { fill: h_C.steel, dark: '#87929F', ink: null, noBolt: true });
  k.rect(c, -r * .07, -r * .78, r * .14, r * 1.7, r * .03, h_C.lead, h_C.navy, r * .025);
  [-.42, .42].forEach(q => {
    k.rect(c, -r * .3, r * q - r * .06, r * .6, r * .12, r * .03, '#B9C2CB', h_C.navy, r * .025);
    h_bolt(c, k, -r * .2, r * q, r * .05, .3); h_bolt(c, k, r * .2, r * q, r * .05, 1.1);
  });
};
// spin about the vertical axis: A, then grey back, then B
const h_spin = (c, k, x, y, ang, tilt, r, fA, fB) => {
  const cs = Math.cos(ang), sx = Math.max(.03, Math.abs(cs));
  c.save(); c.translate(x, y); c.rotate(tilt || 0);
  c.save(); c.translate(Math.sin(ang) * r * .07, 0); c.scale(sx, 1);
  h_poly(c, 0, 0, r * 1.02, 8, Math.PI / 8); c.fillStyle = h_C.navy; c.fill(); c.restore();
  c.save(); c.scale(sx, 1);
  if (cs < 0) h_back(c, k, r); else if (ang < Math.PI) fA(); else fB();
  c.restore(); c.restore();
};
const h_glint = (c, k, r, p) => {
  if (p <= 0 || p >= 1) return;
  c.save(); h_poly(c, 0, 0, r * .97, 8, Math.PI / 8); c.clip();
  c.globalAlpha *= .5;
  const x = k.lerp(-r * 1.9, r * 1.6, p);
  h_fill(c, [[x, r], [x + r * .25, r], [x + r * .85, -r], [x + r * .6, -r]], h_C.cream);
  h_fill(c, [[x + r * .35, r], [x + r * .43, r], [x + r * 1.03, -r], [x + r * .95, -r]], h_C.cream);
  c.restore();
};
const h_post = (c, k, x, y1, y2, w = 28) => {
  const h = Math.max(1, y2 - y1);
  k.rect(c, x - w / 2, y1, w, h, 4, h_C.steel, h_C.navy, 6);
  k.rect(c, x + w * .1, y1 + 3, w * .3, Math.max(1, h - 6), 0, h_C.lead);
  for (let y = y1 + 24; y < y2 - 10; y += 42) k.circle(c, x - w * .1, y, 4, h_C.navy);
};
const h_mound = (c, k, x, y, w, col) => k.ellipse(c, x, y, w, w * .24, 0, col || h_C.dune, h_C.navy, 6);
const h_arrowCurve = (c, k, r, col) => {
  k.path(c, [[-r * .2, r * .46], [-r * .2, r * .16], [r * .16, -r * .1], [r * .16, -r * .3]], 1, col, r * .14, true);
  h_fill(c, [[r * .16, -r * .58], [r * .36, -r * .26], [-r * .04, -r * .26]], col, col, r * .04);
};

const h_cloud = (c, k, x, y, s, col) => k.at(c, x, y, s, 0, () => {
  k.rect(c, -110, -10, 220, 40, 20, col);
  k.rect(c, -60, -42, 130, 50, 25, col);
  k.rect(c, -150, 16, 170, 26, 13, col);
});
const h_hills = (c, y, amp, seed, col) => {
  c.beginPath(); c.moveTo(-200, y + 400);
  for (let x = -200; x <= 1280; x += 40) c.lineTo(x, y - amp * (.5 + .3 * Math.sin(x * .007 + seed) + .2 * Math.sin(x * .017 + seed * 2.3)));
  c.lineTo(1280, y + 400); c.closePath(); c.fillStyle = col; c.fill();
};
const h_sun = (c, k, x, y, r, a) => {
  for (let i = 0; i < 12; i++) k.at(c, x, y, 1, a + i * Math.PI / 6, () => h_fill(c, [[r * 1.18, -r * .13], [r * 1.6, 0], [r * 1.18, r * .13]], h_C.yellow, h_C.yellow, 6));
  k.circle(c, x, y, r, h_C.yellow, h_C.navy, 7);
  k.circle(c, x - r * .12, y - r * .12, r * .68, '#FFD866');
};
const h_stars = (c, k, t, yMax) => {
  for (let i = 0; i < 34; i++) k.circle(c, k.rand(i) * 1080, k.rand(i + 50) * yMax, 2.5 + k.rand(i + 90) * 3 + Math.sin(t * 3 + i), i % 5 ? '#7C8AA8' : h_C.cream);
};

const h_wheel = (c, k, x, y, r, a, hub) => {
  k.circle(c, x, y, r, h_C.ink, h_C.navy, 4);
  k.circle(c, x, y, r * .7, hub || h_C.cream);
  for (let i = 0; i < 4; i++) k.at(c, x, y, 1, a + i * Math.PI / 4, () => k.rect(c, -r * .66, -r * .05, r * 1.32, r * .1, 0, h_C.navy));
  k.circle(c, x, y, r * .22, h_C.yellow, h_C.navy, 4);
};
// boxy vintage car, faces right, origin on the ground
const h_car = (c, k, x, y, s, o = {}) => k.at(c, x, y, s, 0, () => {
  c.lineJoin = 'round'; c.lineCap = 'round';
  const N = h_C.ink;
  k.ellipse(c, 0, 2, 235, 12, 0, 'rgba(12,21,41,.45)');
  c.save(); c.translate(145, -48); c.rotate(o.p || 0); c.translate(-145, 48);
  k.rect(c, -222, -88, 40, 18, 6, h_C.steel, N, 5);
  k.rect(c, -192, -250, 258, 186, 16, h_C.teal, N, 8);
  k.rect(c, -186, -140, 246, 72, 6, h_C.pine);
  h_fill(c, [[62, -172], [204, -162], [204, -66], [62, -66]], h_C.teal, N, 8);
  h_fill(c, [[68, -112], [200, -112], [200, -70], [68, -70]], h_C.pine);
  for (let i = 0; i < 5; i++) k.rect(c, 88 + i * 20, -146, 7, 44, 3, N);
  k.rect(c, -208, -272, 292, 28, 14, h_C.navy, N, 6);
  k.rect(c, -196, -268, 220, 7, 3, h_C.slate);
  k.rect(c, -168, -228, 92, 72, 8, h_C.cream, N, 6);
  k.rect(c, -56, -228, 98, 72, 8, h_C.cream, N, 6);
  c.save(); c.beginPath(); c.rect(-53, -225, 92, 66); c.clip();
  k.circle(c, -2 + (o.lean || 0), -180, 20, '#E3A77C', N, 4);
  k.rect(c, -30 + (o.lean || 0), -206, 56, 9, 4, h_C.red, N, 3);
  k.rect(c, -20 + (o.lean || 0), -222, 38, 18, 6, h_C.red, N, 3);
  k.rect(c, -34 + (o.lean || 0), -162, 60, 30, 10, h_C.slate);
  c.restore();
  h_fill(c, [[-150, -226], [-130, -226], [-152, -160], [-165, -160], [-165, -182]], 'rgba(141,189,180,.6)');
  k.path(c, [[-66, -240], [-66, -76]], 1, N, 5);
  k.rect(c, -52, -138, 28, 9, 4, h_C.yellow);
  k.rect(c, 200, -178, 22, 114, 6, h_C.steel, N, 6);
  k.circle(c, 211, -186, 8, h_C.yellow, N, 4);
  k.circle(c, 236, -134, 22, o.lit ? '#FFE59A' : h_C.cream, N, 6);
  if (o.lid > 0) {
    c.save(); c.beginPath(); c.arc(236, -134, 22, 0, Math.PI * 2); c.clip();
    k.rect(c, 210, -160, 54, 26 * o.lid, 0, h_C.teal); k.rect(c, 210, -110 - 16 * o.lid, 54, 30, 0, h_C.teal);
    c.restore(); k.circle(c, 236, -134, 22, null, N, 6);
  }
  k.rect(c, -200, -72, 420, 20, 8, h_C.navy, N, 5);
  k.rect(c, 222, -80, 32, 16, 6, h_C.steel, N, 5);
  c.restore();
  h_wheel(c, k, -140, -48, 48, o.w || 0); h_wheel(c, k, 145, -48, 48, o.w || 0);
  [-140, 145].forEach(q => {
    c.beginPath(); c.arc(q, -48, 60, Math.PI * 1.04, Math.PI * 1.96);
    c.strokeStyle = N; c.lineWidth = 24; c.stroke(); c.strokeStyle = h_C.slate; c.lineWidth = 12; c.stroke();
  });
});
const h_rear = (c, k, x, y, s, t) => k.at(c, x, y, s, 0, () => {
  const N = h_C.ink, b = Math.sin(t * 16) * 1.5;
  k.ellipse(c, 0, 0, 180, 14, 0, 'rgba(12,21,41,.6)');
  [-132, 90].forEach(q => k.rect(c, q, -86, 42, 86, 12, N, h_C.slate, 4));
  c.save(); c.translate(0, b);
  k.rect(c, -112, -268, 224, 170, 24, h_C.teal, N, 8);
  k.rect(c, 40, -262, 66, 150, 18, h_C.pine);
  k.rect(c, -122, -282, 244, 28, 14, h_C.slate, N, 6);
  k.rect(c, -66, -232, 132, 66, 12, h_C.cream, N, 6);
  k.circle(c, -8, -184, 20, h_C.slate); k.rect(c, -38, -204, 60, 9, 4, h_C.red); k.rect(c, -26, -222, 36, 20, 6, h_C.red);
  k.rect(c, -148, -142, 296, 84, 24, h_C.teal, N, 8);
  k.rect(c, -140, -100, 280, 36, 12, h_C.pine);
  k.circle(c, 0, -104, 46, N, h_C.slate, 5); k.circle(c, 0, -104, 26, h_C.cream, N, 4); k.circle(c, 0, -104, 9, h_C.yellow);
  [-112, 112].forEach(q => { k.circle(c, q, -112, 26, 'rgba(215,38,61,.35)'); k.circle(c, q, -112, 15, h_C.red, N, 5); });
  k.rect(c, -160, -62, 320, 20, 9, h_C.steel, N, 6);
  c.restore();
});
const h_puffs = (c, k, x, y, t, n, s, col) => {
  for (let i = 0; i < n; i++) {
    const u = h_mod(t * .8 + i / n, 1);
    k.alpha(c, (1 - u) * .9, () => k.circle(c, x - u * 130 * s, y - u * 120 * s + Math.sin(i * 3) * 8, (14 + u * 36) * s, col || h_C.cream));
  }
};
// steam locomotive, faces right, origin on the rail
const h_loco = (c, k, x, y, s, a, t) => {
  h_puffs(c, k, x + 178 * s, y - 285 * s, t, 6, s, '#FFFDF4');
  k.at(c, x, y, s, 0, () => {
    const N = h_C.ink; c.lineJoin = 'round';
    h_fill(c, [[238, -70], [300, -8], [238, -8]], h_C.red, N, 6);
    k.path(c, [[250, -56], [262, -12]], 1, N, 4);
    k.rect(c, 156, -270, 44, 80, 4, h_C.navy, N, 6); k.rect(c, 146, -286, 64, 24, 6, h_C.red, N, 6);
    k.rect(c, 60, -232, 56, 50, 20, h_C.yellow, N, 6);
    k.rect(c, -90, -202, 330, 120, 24, h_C.teal, N, 8);
    k.rect(c, -84, -138, 318, 50, 16, h_C.pine);
    k.rect(c, 176, -206, 70, 128, 14, h_C.navy, N, 7);
    [-20, 50, 120].forEach(q => k.rect(c, q, -200, 12, 116, 0, h_C.yellow));
    k.circle(c, 250, -178, 18, '#FFE59A', N, 6);
    k.rect(c, -250, -270, 168, 196, 10, h_C.red, N, 8);
    k.rect(c, -244, -130, 156, 50, 4, h_C.wine);
    k.rect(c, -218, -240, 104, 72, 8, h_C.cream, N, 6);
    k.circle(c, -158, -192, 20, '#E3A77C', N, 4); k.rect(c, -182, -218, 50, 16, 6, h_C.slate);
    k.rect(c, -270, -288, 208, 26, 12, h_C.navy, N, 6);
    k.rect(c, -250, -88, 494, 24, 6, h_C.navy, N, 5);
    [-180, -62, 56].forEach(q => h_wheel(c, k, q, -50, 50, a, h_C.red));
    h_wheel(c, k, 172, -29, 29, a * 1.7, h_C.red);
    const rx = Math.cos(a) * 24, ry = Math.sin(a) * 24;
    k.path(c, [[-180 + rx, -50 + ry], [56 + rx, -50 + ry]], 1, N, 20);
    k.path(c, [[-180 + rx, -50 + ry], [56 + rx, -50 + ry]], 1, h_C.steel, 10);
  });
};

// the opening set, shared by scenes 1 and 8 (w = winter amount)
const h_cross = (c, k, t, w = 0) => {
  k.rect(c, -200, -300, 1480, 1500, 0, h_C.teal);
  if (w > 0) k.alpha(c, w, () => k.rect(c, -200, -300, 1480, 1500, 0, '#4C6C80'));
  k.circle(c, 700, 780, 352, '#5A9C98'); k.circle(c, 700, 780, 318, h_C.cream);
  h_cloud(c, k, 200 + t * 9, 545, 1, h_C.cream);
  h_cloud(c, k, 330 + t * 5, 705, .62, h_C.mist);
  h_hills(c, 1010, 170, 1, h_C.pine); h_hills(c, 1015, 90, 3.4, '#1F4749');
  k.rect(c, -200, 1005, 1480, 1200, 0, h_C.sand);
  k.rect(c, -200, 1005, 1480, 34, 0, h_C.dune);
  if (w > 0) k.alpha(c, w, () => { k.rect(c, -200, 1005, 1480, 1200, 0, '#F4F7F5'); k.rect(c, -200, 1005, 1480, 34, 0, '#CFDCDF'); });
  const P = [[96, 1.0], [262, .6], [362, .36]];
  P.forEach(([x, s], i) => {
    if (i < 2) { const n = P[i + 1]; [-1, 1].forEach(q => k.path(c, [[x + q * 44 * s, 1070 - 400 * s], [(x + n[0]) / 2, 1062 - 385 * (s + n[1]) / 2], [n[0] + q * 44 * n[1], 1055 - 400 * n[1]]], 1, h_C.navy, 3, true)); }
    k.rect(c, x - 9 * s, 1060 - 430 * s, 18 * s, 430 * s, 3, h_C.navy);
    k.rect(c, x - 56 * s, 1070 - 400 * s, 112 * s, 14 * s, 3, h_C.navy);
  });
  h_fill(c, [[500, 1006], [520, 1006], [645, 1150], [375, 1150]], h_C.navy);
  for (let i = 0; i < 3; i++) { const y = 1025 + i * 42, q = 2 + i * 2.5; h_fill(c, [[510 - q, y], [510 + q, y], [510 + q * 1.4, y + 18], [510 - q * 1.4, y + 18]], h_C.yellow); }
  k.rect(c, -200, 1150, 1480, 142, 0, h_C.navy);
  h_fill(c, [[330, 1290], [690, 1290], [1190, 1980], [-170, 1980]], h_C.navy);
  k.rect(c, -200, 1156, 560, 7, 0, h_C.cream); k.rect(c, 660, 1156, 640, 7, 0, h_C.cream);
  for (let i = 0; i < 10; i++) k.rect(c, -180 + i * 150, 1217, 84, 9, 4, h_C.yellow);
  if (w > 0) k.alpha(c, w * .85, () => { for (let i = 0; i < 9; i++) k.rect(c, -160 + i * 160, 1168 + k.rand(i) * 95, 120 + k.rand(i + 9) * 90, 16, 8, '#DCE7E8'); });
  [[905, 1100, 1], [990, 1080, .7], [860, 1068, .5]].forEach(([x, y, s]) => {
    k.ellipse(c, x, y, 52 * s, 28 * s, 0, w > .5 ? '#DCE7E8' : h_C.teal, h_C.navy, 5);
    k.ellipse(c, x - 12 * s, y - 8 * s, 28 * s, 13 * s, 0, w > .5 ? '#FFFFFF' : h_C.mist);
  });
};

// receding row of signs, shared by scenes 5 and 6
const h_row = (c, k, t, scroll, angs, A, B) => {
  k.rect(c, -200, -200, 1480, 1300, 0, h_C.mist);
  k.circle(c, 230, 560, 190, '#A9D0C6'); k.circle(c, 230, 560, 130, h_C.cream);
  h_cloud(c, k, 470 + t * 8, 330, .9, h_C.cream); h_cloud(c, k, 960 - t * 5, 270, .6, '#C6E0D8');
  h_hills(c, 700, 120, 2, h_C.teal); h_hills(c, 700, 60, 4.5, h_C.pine);
  k.rect(c, -200, 690, 1480, 1400, 0, h_C.sand); k.rect(c, -200, 690, 1480, 16, 0, h_C.dune);
  for (let i = 0; i < 6; i++) {
    const u = h_mod(i / 6 + scroll * .1, 1), q = u * u; const y = 690 + 640 * q, x = 230 + 1500 * q;
    if (x > 330 && y < 1290) k.ellipse(c, x, y, 70 * q + 4, 16 * q + 2, 0, h_C.dune);
  }
  h_fill(c, [[226, 690], [234, 690], [1278, 1920], [-818, 1920]], h_C.navy);
  h_fill(c, [[232, 690], [234, 690], [1245, 1920], [1195, 1920]], h_C.cream);
  for (let i = 0; i < 9; i++) {
    const u = h_mod(i / 9 + scroll * .1, 1), a = Math.pow(u, 2.2), b = Math.pow(Math.min(1, u + .05), 2.2);
    h_fill(c, [[230 - 30 * a, 690 + 1230 * a], [230 + 30 * a, 690 + 1230 * a], [230 + 30 * b, 690 + 1230 * b], [230 - 30 * b, 690 + 1230 * b]], h_C.yellow);
  }
  [.17, .3, .55, 1].forEach((s, i) => {
    const x = 230 + 545 * s, y = 690 - 150 * s, r = 205 * s, b = 690 + 540 * s;
    h_mound(c, k, x, b, 62 * s);
    k.at(c, x, b, s, 0, () => h_post(c, k, 0, -690, 0, 28));
    h_spin(c, k, x, y, angs[i], .012 * Math.sin(t * 2 + i), r, () => h_face(c, k, r, A), () => h_face(c, k, r, B));
  });
};

window.SCENES = [
  // 1. crossroads, red spins to yellow
  (c, t, d, k) => {
    h_cam(c, 1 + .035 * k.prog(t, 0, d), 0, 0, () => {
      h_cross(c, k, t);
      const R = 270, ang = -.35 * h_bump(t, .75, 1.25) + k.TAU * k.prog(t, 1.2, 2.55, k.back);
      const tilt = .012 * Math.sin(t * 2.2) + .03 * h_shake(t, .35) + .13 * h_shake(t, 3.2) + .13 * h_shake(t, 4.2);
      h_mound(c, k, 700, 1132, 62); h_post(c, k, 700, 740, 1132, 32);
      const tw = k.prog(t, 5.55, 6.2, k.out) * 7;
      h_spin(c, k, 700, 740, ang, tilt, R, () => h_face(c, k, R, h_Rd), () => {
        h_face(c, k, R, { ...h_Y, ba: .5 + tw, bb: .9 + tw, bs: 1 + .8 * h_bump(t, 5.5, 6.2), bs2: 1 + .8 * h_bump(t, 5.6, 6.3) });
        h_glint(c, k, R, k.prog(t, 3.4, 4.1, k.linear));
      });
      if (t > 2.4 && t < 3.1) for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4, p = k.prog(t, 2.4, 3.05, k.out);
        k.alpha(c, 1 - p, () => k.path(c, [[700 + Math.cos(a) * (275 + 25 * p), 740 + Math.sin(a) * (275 + 25 * p)], [700 + Math.cos(a) * (295 + 35 * p), 740 + Math.sin(a) * (295 + 35 * p)]], 1, h_C.red, 12));
      }
      const x = k.lerp(-420, 300, k.prog(t, 2.6, 5.15, x => 1 - Math.pow(1 - x, 2.2)));
      const pitch = .075 * k.prog(t, 4.1, 5.05) * (1 - k.prog(t, 5.15, 5.5)) - .035 * h_shake(t, 5.3, 13);
      if (t > 4.3 && t < 5.9) k.alpha(c, .7 * h_bump(t, 4.3, 5.9), () => { for (let i = 0; i < 4; i++) k.circle(c, x - 215 - i * 34, 1240 - i * 7, 20 - i * 3, h_C.sand); });
      if (t > 2.5) h_car(c, k, x, 1252, 1.2, { w: x / 57, p: pitch, lean: pitch * 130 });
    });
    k.text(c, 'Stop signs used', 540, 292, 92, h_C.cream, { stroke: h_C.navy, lw: 18, weight: 900 });
    k.text(c, 'to be yellow', 540, 390, 92, h_C.yellow, { stroke: h_C.navy, lw: 18, weight: 900 });
  },

  // 2. railroads, traffic lights, and the odd one out
  (c, t, d, k) => {
    h_cam(c, 1.0 + .03 * k.prog(t, 0, d), 0, 0, () => {
      k.rect(c, -200, -200, 1480, 2300, 0, h_C.cream);
      h_fill(c, [[-200, -200], [420, -200], [330, 1230], [-200, 1230]], h_C.mist);
      c.save(); c.beginPath(); c.moveTo(-200, -200); c.lineTo(420, -200); c.lineTo(330, 1230); c.lineTo(-200, 1230); c.clip();
      h_cloud(c, k, 230 + t * 10, 300, .8, '#C6E0D8'); h_hills(c, 1150, 260, .6, h_C.teal); h_hills(c, 1200, 130, 2, h_C.pine); c.restore();
      h_fill(c, [[750, -200], [1280, -200], [1280, 1230], [660, 1230]], h_C.slate);
      c.save(); c.beginPath(); c.moveTo(750, -200); c.lineTo(1280, -200); c.lineTo(1280, 1230); c.lineTo(660, 1230); c.clip();
      [[660, 850, 110], [770, 650, 130], [905, 760, 100], [1000, 560, 170]].forEach(([x, y, w], j) => {
        k.rect(c, x, y, w, 700, 0, j % 2 ? '#1E2C50' : h_C.navy);
        for (let i = 0; i < 14; i++) if (k.rand(i + j * 20) > .4) k.rect(c, x + 18 + (i % 2) * (w * .45), y + 26 + Math.floor(i / 2) * 62, w * .2, 28, 2, k.rand(i + j * 31 + Math.floor(t * .8)) > .3 ? '#D9B65A' : h_C.slate);
      });
      c.restore();
      k.path(c, [[420, -200], [330, 1230]], 1, h_C.navy, 10); k.path(c, [[750, -200], [660, 1230]], 1, h_C.navy, 10);
      k.rect(c, -200, 1228, 1480, 900, 0, h_C.navy);
      // red disc behind the sign
      const dp = k.prog(t, 1.35, 1.8, k.back) + .05 * h_shake(t, 1.95, 18);
      k.circle(c, 540, 760, 196, h_C.sand); k.circle(c, 540, 760, 196 * dp, h_C.red, h_C.navy, dp > .02 ? 8 : 1);
      // semaphore
      h_post(c, k, 150, 320, 1220, 30);
      for (let y = 560; y < 960; y += 60) k.rect(c, 132, y, 66, 10, 4, h_C.navy);
      k.circle(c, 150, 312, 18, h_C.yellow, h_C.navy, 6);
      const arm = -.85 * (1 - k.prog(t, 2.6, 3.15, k.back)) + .03 * Math.sin(t * 5) * (1 - k.prog(t, 2.4, 2.6)), on = t > 2.95;
      if (on) { k.circle(c, 108, 440, 82 + 6 * Math.sin(t * 6), 'rgba(215,38,61,.2)'); k.circle(c, 108, 440, 58, 'rgba(215,38,61,.35)'); }
      k.at(c, 150, 430, 1, arm, () => {
        k.rect(c, -8, -32, 262, 64, 8, h_C.red, h_C.navy, 8); k.rect(c, -4, 6, 254, 22, 0, h_C.wine); k.rect(c, 182, -28, 28, 56, 0, h_C.cream);
        k.circle(c, 0, 0, 20, h_C.steel, h_C.navy, 6);
      });
      k.rect(c, 76, 404, 62, 74, 10, h_C.navy, h_C.ink, 5); k.circle(c, 107, 440, 23, on ? '#FF4B5E' : '#5B2136', h_C.ink, 5);
      if (on) k.circle(c, 100, 433, 7, h_C.cream);
      // rails and locomotive
      k.rect(c, -200, 1218, 532, 14, 0, h_C.steel, h_C.ink, 4);
      const lx = k.lerp(-60, 196, k.prog(t, 0, 3.45, k.out)) + 5 * h_shake(t, 3.4, 20);
      h_loco(c, k, lx, 1218, .53, lx / 24, t);
      if (t > 3.3) k.alpha(c, 1 - k.prog(t, 3.5, 4.6), () => { for (let i = 0; i < 6; i++) { const u = k.prog(t, 3.3, 4.4, k.out); k.circle(c, 200 + (i - 2.5) * 40 * (.6 + u), 1200 - (i % 2) * 24 * u, 14 + 24 * u, '#FFFDF4'); } });
      // traffic light
      k.rect(c, 810, 900, 42, 326, 6, h_C.steel, h_C.ink, 6); k.rect(c, 834, 903, 14, 320, 0, h_C.lead); k.rect(c, 776, 1190, 110, 40, 8, h_C.lead, h_C.ink, 6);
      const st = t < 3.5 ? 2 : t < 4.4 ? 1 : 0, sh = 6 * h_shake(t, 4.4, 26);
      c.save(); c.translate(sh, 0);
      k.rect(c, 738, 366, 186, 556, 28, h_C.yellow, h_C.ink, 9); k.rect(c, 884, 376, 32, 536, 14, h_C.amber); k.rect(c, 770, 338, 122, 32, 10, h_C.amber, h_C.ink, 7);
      [['#FF3C50', '#54202F'], ['#FFD24A', '#594A20'], ['#58B8A4', '#1F4749']].forEach(([a, b], i) => {
        const y = 462 + i * 178, l = st === i;
        if (l) k.circle(c, 829, y, 92 + 5 * Math.sin(t * 6) + (i === 0 ? 40 * h_bump(t, 4.4, 4.9) : 0), i === 0 ? 'rgba(255,60,80,.35)' : 'rgba(255,244,220,.25)');
        k.circle(c, 829, y, 62, l ? a : b, h_C.ink, 8); if (l) k.ellipse(c, 808, y - 24, 18, 10, -.6, h_C.cream);
        c.beginPath(); c.arc(829, y, 68, Math.PI * 1.08, Math.PI * 1.92); c.strokeStyle = h_C.ink; c.lineWidth = 16; c.stroke();
      });
      c.restore();
      // the misfit
      const tilt = -.1 * k.prog(t, .7, 1.2, k.back) + .24 * k.prog(t, 4.85, 5.3, k.back) + .015 * Math.sin(t * 3);
      h_post(c, k, 540, 760, 1222, 26); h_mound(c, k, 540, 1226, 52, h_C.sand);
      k.at(c, 540, 760, 1, tilt, () => h_face(c, k, 158, h_Y));
    });
  },

  // 3. bleaching sun, then darkness
  (c, t, d, k) => {
    const SX = 700, SY = 710, R = 280, z = 1 + .04 * k.prog(t, 0, d);
    h_cam(c, z, 0, 0, () => {
      if (t < 4.8) {
        const q = t * 1.05 + .35, u = q % 1, idx = Math.min(4, Math.floor(q));
        k.rect(c, -200, -200, 1480, 1500, 0, h_C.mist);
        for (let i = 1; i < 14; i++) { const v = i / 14; k.circle(c, k.lerp(-120, 1200, v), 700 - 400 * Math.sin(Math.PI * v), 6, h_C.cream); }
        h_cloud(c, k, 190 + t * 20, 640, .9, h_C.cream);
        h_sun(c, k, k.lerp(-120, 1200, u), 700 - 400 * Math.sin(Math.PI * u), 88, t * 1.5);
        h_hills(c, 1100, 190, .4, h_C.teal); h_hills(c, 1110, 90, 2.6, h_C.pine);
        k.rect(c, -200, 1100, 1480, 1000, 0, h_C.sand);
        h_fill(c, [[SX - 14, 1190], [SX + 14, 1190], [SX + 14 + (.5 - u) * -500, 1150], [SX - 14 + (.5 - u) * -500, 1150]], h_C.dune);
        k.rect(c, -200, 1200, 1480, 900, 0, h_C.navy); k.rect(c, -200, 1208, 1480, 7, 0, h_C.cream);
        h_post(c, k, SX, SY, 1190, 32); h_mound(c, k, SX, 1190, 62);
        const step = (Math.floor(q) - .35) / 1.05;
        k.at(c, SX, SY, 1, .035 * h_shake(t, Math.max(0, step)), () => h_face(c, k, R, h_fade[idx]));
        for (let i = 0; i < 12; i++) {
          const v = h_mod(t * .55 + k.rand(i), 1), fx = SX + (k.rand(i + 20) - .5) * 420 - v * 60;
          k.alpha(c, (1 - v) * k.prog(t, .6, 1.2), () => k.at(c, fx, SY + 60 + v * 420, 1, v * 6 + i, () => h_fill(c, [[-13, -8], [11, -11], [14, 7], [-7, 11]], h_fade[Math.min(3, idx)].fill, h_C.navy, 3)));
        }
      }
      if (t > 4.2) {
        const e = -250 + 2400 * k.prog(t, 4.2, 4.75);
        c.save(); c.beginPath(); c.rect(-300, -300, 1700, Math.max(0, e + 300)); c.clip();
        k.rect(c, -200, -300, 1480, 2400, 0, h_C.navy); h_stars(c, k, t, 900);
        k.circle(c, 160, 700, 52, h_C.cream); k.circle(c, 182, 686, 46, h_C.navy);
        h_hills(c, 1100, 170, .4, '#101B33'); k.rect(c, -200, 1100, 1480, 1000, 0, '#101A31');
        k.rect(c, -200, 1200, 1480, 900, 0, h_C.ink); k.rect(c, -200, 1208, 1480, 6, 0, h_C.slate);
        const cx = k.lerp(-460, 230, k.prog(t, 5.2, 7.1, k.out)), lean = k.prog(t, 7.2, 8.1);
        const dim = k.prog(t, 5.1, 6.4);
        const op = t > 8.8 ? .09 * k.prog(t, 8.85, 9.2, k.back) - .16 * k.prog(t, 9.4, 9.75, k.back) + .02 * Math.sin(t * 9) : .008 * Math.sin(t * 2);
        c.save(); c.translate(SX, 1190); c.rotate(op); c.translate(-SX, -1190);
        h_post(c, k, SX, SY + R * .95, 1190, 32);
        k.alpha(c, 1 - .9 * dim, () => k.at(c, SX, SY, 1, 0, () => h_face(c, k, R, h_Rd)));
        k.alpha(c, dim, () => { h_poly(c, SX, SY, R, 8, Math.PI / 8); c.strokeStyle = '#33415F'; c.lineWidth = 7; c.setLineDash([34, 20]); c.lineDashOffset = -t * 24; c.stroke(); });
        c.restore();
        k.ellipse(c, SX, 1190, 62, 15, 0, '#1C2947', h_C.ink, 6);
        const hx = cx + 280, hy = 1092 + lean * 14, fl = 1 - .15 * (k.noise(t * 9) > .4 ? 1 : 0), hw = 1 - .4 * lean;
        if (t > 5.1) {
          k.alpha(c, .16 * fl, () => h_fill(c, [[hx, hy], [hx + 430, hy - 150 * hw], [hx + 430, hy + 120]], '#FFE59A'));
          k.alpha(c, .22 * fl, () => h_fill(c, [[hx, hy], [hx + 290, hy - 64 * hw], [hx + 290, hy + 74]], '#FFE59A'));
          h_car(c, k, cx + lean * 14, 1250, 1.15, { w: cx / 55, p: .085 * lean + .008 * Math.sin(t * 5), lean: 16 * lean, lit: true, lid: lean * (.72 + .12 * Math.sin(t * 4)) });
        }
        const b = k.prog(t, 9.35, 9.75, k.back);
        if (b > .01) k.at(c, 380, 520, b, -.05 + .02 * Math.sin(t * 5), () => {
          h_fill(c, [[20, 50], [92, 40], [130, 122]], h_C.cream, h_C.ink, 8);
          k.rect(c, -170, -90, 300, 156, 34, h_C.cream, h_C.ink, 8); h_fill(c, [[30, 46], [84, 40], [104, 78]], h_C.cream);
          k.text(c, 'AHEM!', -20, -10, 82, h_C.red, { maxW: 250, weight: 900 });
        });
        c.restore();
        if (t < 4.8) { k.rect(c, -200, e - 24, 1480, 24, 0, h_C.yellow); k.rect(c, -200, e, 1480, 10, 0, h_C.ink); }
      }
    });
  },

  // 4. headlight test and the swap
  (c, t, d, k) => {
    h_cam(c, 1.0 + .045 * k.prog(t, 0, d), 0, 0, () => {
      const LX = 292, RX = 788, SY = 610, R = 212;
      k.rect(c, -200, -300, 1480, 2400, 0, h_C.navy); h_stars(c, k, t, 780);
      k.circle(c, 540, 330, 50, h_C.cream); k.circle(c, 562, 316, 45, h_C.navy);
      h_hills(c, 880, 150, 1.8, '#1B2A4B'); h_hills(c, 885, 70, .3, '#101B33');
      k.rect(c, -200, 880, 1480, 1300, 0, '#1D3A48'); k.rect(c, -200, 880, 1480, 12, 0, '#28505A');
      h_fill(c, [[528, 880], [552, 880], [1180, 1920], [-100, 1920]], h_C.ink);
      h_fill(c, [[528, 880], [531, 880], [-60, 1920], [-100, 1920]], h_C.steel); h_fill(c, [[549, 880], [552, 880], [1180, 1920], [1140, 1920]], h_C.steel);
      for (let i = 0; i < 6; i++) { const a = Math.pow(i / 6 + .04, 2), b = Math.pow(i / 6 + .11, 2); h_fill(c, [[540 - 16 * a, 880 + 1040 * a], [540 + 16 * a, 880 + 1040 * a], [540 + 16 * b, 880 + 1040 * b], [540 - 16 * b, 880 + 1040 * b]], h_C.yellow); }
      const sw = .16 * Math.sin(t * 1.7 + .6);
      [[460, -.37], [620, .37]].forEach(([x, a]) => k.at(c, x, 1080, 1, a + sw * Math.sign(a), () => {
        k.alpha(c, .12, () => h_fill(c, [[-20, 0], [20, 0], [235, -760], [-235, -760]], '#FFE59A'));
        k.alpha(c, .13, () => h_fill(c, [[-14, 0], [14, 0], [135, -640], [-135, -640]], '#FFE59A'));
      }));
      [LX, RX].forEach(x => { h_post(c, k, x, SY, 1090, 30); k.ellipse(c, x, 1090, 58, 14, 0, '#28505A', h_C.ink, 6); });
      // right: yellow, bright from the start
      const pop = 1 + .09 * h_bump(t, .25, .9) + .04 * h_bump(t, 6.8, 7.3);
      k.circle(c, RX, SY, 246 + 6 * Math.sin(t * 4), 'rgba(255,192,30,.16)');
      k.at(c, RX, SY, pop, .02 * h_shake(t, .4), () => h_face(c, k, R, h_Y));
      const rays = (x, a, b) => { if (t > a && t < b) { const p = k.prog(t, a, b, k.out); for (let i = 0; i < 16; i++) { const g = i * Math.PI / 8; k.alpha(c, 1 - p * p, () => k.path(c, [[x + Math.cos(g) * (222 + 10 * p), SY + Math.sin(g) * (222 + 10 * p)], [x + Math.cos(g) * (228 + 30 * p), SY + Math.sin(g) * (228 + 30 * p)]], 1, h_C.yellow, 9)); } } };
      rays(RX, .3, 1.5);
      // left: red out, yellow in
      const top = SY - R * .92;
      let gy = -160;
      if (t < 3.7) gy = k.lerp(-160, top, k.prog(t, 2.1, 3.3, k.back));
      else if (t < 4.75) gy = top + 14 * h_bump(t, 3.7, 3.95) - 760 * k.prog(t, 3.9, 4.7, k.in);
      else if (t < 6.5) gy = k.lerp(-460, top, k.prog(t, 4.75, 5.55, k.out));
      else gy = k.lerp(top, -300, k.prog(t, 6.75, 7.6));
      const grip = t < 4.75 ? k.prog(t, 3.3, 3.65, k.back) : 1 - k.prog(t, 6.3, 6.7);
      const lit = .5 + .5 * Math.sin(t * 1.7 + 2);
      if (t < 4.75) {
        const y = t > 3.65 ? gy + R * .92 : SY;
        k.at(c, LX, y, 1, t > 3.65 ? .05 * Math.sin(t * 14) * k.prog(t, 3.7, 4) : 0, () => {
          h_face(c, k, R, { fill: '#4B1D35', dark: '#3E1A31', ink: '#705365', t: 'STOP', line: h_C.ink });
          k.alpha(c, .16 * lit, () => { h_poly(c, 0, 0, R, 8, Math.PI / 8); c.fillStyle = h_C.red; c.fill(); });
        });
      } else {
        const y = t < 6.3 ? gy + R * .92 : SY;
        if (t > 5.5) k.circle(c, LX, SY, 246 * k.prog(t, 5.5, 5.9, k.out) + 6 * Math.sin(t * 4), 'rgba(255,192,30,.16)');
        const b1 = k.prog(t, 5.95, 6.45, k.out), b2 = k.prog(t, 6.6, 7.1, k.out);
        k.at(c, LX, y, 1 + .03 * h_bump(t, 6.35, 6.6) + .04 * h_bump(t, 7.05, 7.4), .06 * h_shake(t, 5.55), () => h_face(c, k, R, { ...h_Y, bs: b1 > 0 ? 3.4 - 2.4 * b1 : 0, bs2: b2 > 0 ? 3.4 - 2.4 * b2 : 0, ba: b1 * 12, bb: b2 * 12 }));
        rays(LX, 5.5, 6.5); rays(LX, 7.05, 7.9);
      }
      if (t > 2) {
        k.rect(c, LX - 20, -400, 40, Math.max(1, gy + 320), 0, h_C.teal, h_C.ink, 7); k.rect(c, LX + 4, -400, 11, Math.max(1, gy + 316), 0, h_C.pine);
        k.rect(c, LX - 34, gy - 210, 68, 26, 8, h_C.yellow, h_C.ink, 6);
        k.rect(c, LX - 64, gy - 104, 128, 62, 14, h_C.steel, h_C.ink, 7); k.rect(c, LX - 58, gy - 70, 116, 22, 6, h_C.lead);
        [-1, 1].forEach(q => k.at(c, LX + q * 48, gy - 56, 1, -q * .5 * (1 - k.clamp(grip, 0, 1.1)), () => {
          k.path(c, [[0, 0], [q * 62, 34], [q * 58, 104]], 1, h_C.ink, 34); k.path(c, [[0, 0], [q * 62, 34], [q * 58, 104]], 1, h_C.yellow, 20);
          h_bolt(c, k, 0, 0, 14, t);
        }));
      }
      h_puffs(c, k, 700, 1240, t, 4, .5, '#53627F');
      h_rear(c, k, 540, 1264, 1.12, t);
    });
  },

  // 5. exploded sign, endurance test, the 1954 switch
  (c, t, d, k) => {
    const partB = k.prog(t, 5.75, 6.2);
    if (partB < 1) h_cam(c, 1 + .03 * k.prog(t, 0, 6), 0, 0, () => {
      k.rect(c, -200, -200, 1480, 2300, 0, h_C.teal);
      for (let i = 0; i < 13; i++) { k.rect(c, -60 + i * 100, -200, 3, 1430, 0, '#468987'); k.rect(c, -200, -40 + i * 100, 1480, 3, 0, '#468987'); }
      const m = k.prog(t, 1.8, 2.35);
      if (t > 2.3) {
        const u = h_mod((t - 2.35) * .95, 1);
        k.alpha(c, k.prog(t, 2.3, 2.5), () => h_sun(c, k, k.lerp(-140, 1220, u), 690 - 370 * Math.sin(Math.PI * u), 84, t * 1.5));
      }
      h_hills(c, 1230, 150 * m, 1.1, h_C.pine);
      k.rect(c, -200, 1200, 1480, 900, 0, h_C.navy); k.rect(c, -200, 1208, 1480, 7, 0, h_C.cream);
      // ageing neighbour
      const o = k.prog(t, 1.9, 2.4, k.back), idx = Math.min(4, 1 + Math.max(0, Math.floor((t - 2.35) * .95 + .5)));
      if (o > 0) {
        const y = k.lerp(1500, 0, o);
        c.save(); c.beginPath(); c.rect(-200, -200, 1480, 1396); c.clip();
        h_post(c, k, 245, 830 + y, 1196 + y, 26); k.at(c, 245, 830 + y, 1, -.05 + .02 * Math.sin(t * 2), () => h_face(c, k, 168, h_fade[idx])); c.restore();
        for (let i = 0; i < 7; i++) { const v = h_mod(t * .6 + k.rand(i), 1); k.alpha(c, (1 - v) * k.prog(t, 3, 3.5), () => k.at(c, 150 + k.rand(i + 7) * 190 - v * 30, 900 + v * 280, 1, v * 5 + i, () => h_fill(c, [[-10, -7], [9, -9], [11, 6], [-6, 9]], h_fade[idx].fill, h_C.navy, 3))); }
        h_mound(c, k, 245, 1196, 50 * k.clamp(o));
      }
      // layers
      const ex = 1 - k.prog(t, -.6, 1.55), x0 = k.lerp(540, 700, m), y0 = k.lerp(720, 750, m), R = 252;
      const A = k.lerp(.56, 1, m), B = k.lerp(.16, 0, m), jolt = 8 * h_shake(t, 1.5, 28);
      if (m > 0) { h_post(c, k, x0, k.lerp(1200, 750, m), 1196, 32); h_mound(c, k, x0, 1196, 62 * m); }
      if (ex > .02) { c.save(); c.setLineDash([22, 16]); c.lineDashOffset = -t * 40; k.path(c, [[90, 720 - 36], [990, 720 + 36]], 1, h_C.cream, 5); c.restore(); }
      const lay = (off, th, col, fn) => {
        c.save(); c.transform(A, B, 0, 1, x0 + off + jolt, y0 + off * .08);
        c.save(); c.translate(-th * (1 - m), 0); h_poly(c, 0, 0, R, 8, Math.PI / 8); c.fillStyle = col; c.fill(); c.strokeStyle = h_C.navy; c.lineWidth = 12; c.lineJoin = 'round'; c.stroke(); c.restore();
        fn(); c.restore();
      };
      const sp = 330 * ex;
      lay(-sp, 34, h_C.lead, () => h_face(c, k, R, { fill: h_C.steel, dark: '#87929F' }));
      lay(0, 16, '#7E1424', () => h_face(c, k, R, { fill: h_C.red, dark: h_C.wine, noBolt: true }));
      c.save(); c.transform(A, B, 0, 1, x0 + sp + jolt, y0 + sp * .08); c.lineJoin = 'round';
      if (ex > .02) { c.save(); c.translate(-14, 0); h_poly(c, 0, 0, R * .87, 8, Math.PI / 8); c.strokeStyle = h_C.navy; c.lineWidth = 14; c.stroke(); k.text(c, 'STOP', 0, R * .03, R * .62, h_C.navy, { maxW: R * 1.52, weight: 900 }); c.restore(); }
      h_poly(c, 0, 0, R * .87, 8, Math.PI / 8); c.strokeStyle = h_C.cream; c.lineWidth = R * .04; c.stroke();
      k.text(c, 'STOP', 0, R * .03, R * .62, h_C.cream, { maxW: R * 1.52, weight: 900 });
      const b = k.prog(t, 1.45, 1.8, k.out);
      if (b > 0) { h_bolt(c, k, 0, -R * .62, R * .06, b * 9, 3 - 2 * b); h_bolt(c, k, 0, R * .62, R * .06, b * 9, 3 - 2 * b); }
      h_glint(c, k, R, k.prog(t, 2.7, 3.3, k.linear)); h_glint(c, k, R, k.prog(t, 3.8, 4.4, k.linear)); h_glint(c, k, R, k.prog(t, 4.95, 5.5, k.linear));
      c.restore();
      if (t > 1.5 && t < 2.1) for (let i = 0; i < 8; i++) { const g = i * Math.PI / 4 + .39, p = k.prog(t, 1.5, 2.1, k.out); k.alpha(c, 1 - p, () => k.path(c, [[x0 + Math.cos(g) * (230 + 60 * p), y0 + Math.sin(g) * (285 + 40 * p)], [x0 + Math.cos(g) * (250 + 90 * p), y0 + Math.sin(g) * (305 + 70 * p)]], 1, h_C.yellow, 12)); }
    });
    h_wipe(c, k, partB, () => h_cam(c, 1 + .03 * k.prog(t, 5.8, d), 0, 0, () => {
      h_row(c, k, t, t * .9, [8.45, 8.72, 9.0, 9.3].map(a => k.TAU * k.prog(t, a, a + .55, k.back)), h_Y, h_Rd);
      const e = k.prog(t, 6.3, 6.85, k.back), op = k.prog(t, 7.55, 8.15);
      k.at(c, 310, 1125 + 900 * (1 - e), 1, -.03 + .01 * Math.sin(t * 2), () => {
        k.rect(c, -8, -128, 236, 262, 8, h_C.pine, h_C.ink, 7);
        k.rect(c, 0, -120, 220, 246, 4, h_C.cream, h_C.ink, 5);
        for (let i = 0; i < 3; i++) k.rect(c, 32, 66 + i * 18, 150 - i * 30, 7, 3, h_C.steel);
        k.at(c, 110, -32, 1, 0, () => h_face(c, k, 74 * (1 + .12 * h_bump(t, 8.5, 9)), { ...h_Rd, noBolt: true }));
        const sx = Math.cos(Math.PI * op);
        c.save(); c.transform(Math.abs(sx) < .02 ? .02 : sx, -.16 * Math.sin(Math.PI * op), 0, 1, 0, 0);
        k.rect(c, 0, -128, 226, 262, 8, sx > 0 ? h_C.teal : h_C.cream, h_C.ink, 7);
        if (sx > 0) { k.rect(c, 14, -112, 198, 230, 4, null, h_C.yellow, 5); k.text(c, 'MUTCD', 113, -52, 58, h_C.cream, { maxW: 182, weight: 900 }); h_poly(c, 113, 42, 46, 8, Math.PI / 8); c.fillStyle = h_C.yellow; c.fill(); }
        else for (let i = 0; i < 8; i++) k.rect(c, 28, -96 + i * 26, 170 - (i % 3) * 34, 8, 3, h_C.steel);
        c.restore();
      });
    }));
  },

  // 6. rewind, and the question
  (c, t, d, k) => {
    const w = k.prog(t, 1.6, 2.05);
    if (w < 1) h_cam(c, 1.03, 0, 0, () => {
      h_row(c, k, t, 8 - 9 * k.prog(t, -.4, 1.7), [.75, .5, .28, .08].map(a => k.TAU * k.prog(t, a, a + .6, k.back)), h_Rd, h_Y);
      for (let i = 0; i < 7; i++) { const u = h_mod(k.rand(i) - t * 1.3, 1); k.alpha(c, .5 * h_bump(t, -.3, 1.6), () => k.path(c, [[230 + (i - 3) * 260 * u, 690 + 480 * u], [230 + (i - 3) * 300 * u, 690 + 550 * u]], 1, h_C.cream, 3 + 7 * u)); }
    });
    h_wipe(c, k, w, () => h_cam(c, 1 + .03 * k.prog(t, 1.6, d), 0, 0, () => {
      const OX = 292, DX = 780, SY = 640, slide = k.prog(t, 4.2, 5.2, k.in);
      k.rect(c, -200, -200, 1480, 1500, 0, h_C.teal);
      k.circle(c, 540, 700, 470, '#478988'); k.circle(c, 540, 700, 360, '#5A9C98');
      h_cloud(c, k, 200 + t * 10, 330, .8, h_C.mist); h_cloud(c, k, 900 - t * 8, 300, .65, h_C.mist);
      h_hills(c, 1060, 160, 2.2, h_C.pine); h_hills(c, 1065, 80, .9, '#1F4749');
      k.rect(c, -200, 1060, 1480, 1000, 0, h_C.sand); k.rect(c, -200, 1060, 1480, 14, 0, h_C.dune);
      k.rect(c, -200, 1150, 1480, 1000, 0, h_C.navy); k.rect(c, -200, 1158, 1480, 7, 0, h_C.cream);
      for (let i = 0; i < 10; i++) k.rect(c, -180 + i * 150, 1284, 84, 9, 4, h_C.yellow);
      const wob = .1 * h_shake(t, 5.15), ro = .015 * Math.sin(t * 2);
      h_post(c, k, OX, SY, 1112, 30); h_mound(c, k, OX, 1112, 58);
      k.at(c, OX, SY, 1 + .05 * h_bump(t, 5.4, 5.8), ro + wob, () => {
        h_face(c, k, 218, { ...h_Y, t: '' });
      });
      if (slide < 1) 'STOP'.split('').forEach((l, i) => {
        const p = k.prog(t, 4.15 + (3 - i) * .12, 5 + (3 - i) * .07, k.in);
        k.alpha(c, 1 - k.prog(p, .75, 1, k.linear), () => k.at(c, OX + [-116, -40, 42, 122][i], SY + 6 + p * 430 - 24 * h_bump(p, 0, .3), 1, p * (i - 1.5) * .7, () => k.text(c, l, 0, 0, 128, h_C.navy, { weight: 900 })));
      });
      const rise = k.prog(t, 2.1, 3.0, k.back);
      c.save(); c.beginPath(); c.rect(-200, -200, 1480, 1312); c.clip();
      const dy = 760 * (1 - rise);
      h_post(c, k, DX, SY + dy, 1112 + dy, 30);
      k.at(c, DX, SY + dy, 1 + .05 * h_bump(t, 6.3, 6.8), -ro - wob + .05 * h_shake(t, 3), () => {
        h_face(c, k, 236, { ...h_Y, t: '', n: 4, rot: 0 });
        h_glint(c, k, 150, k.prog(t, 3.2, 3.8, k.linear));
      });
      c.restore();
      if (rise > .02 && slide < 1) {
        c.save(); c.beginPath(); c.rect(-200, -200, 1480, 1312); c.clip();
        k.alpha(c, 1 - k.prog(slide, .75, 1, k.linear), () => k.at(c, DX + 30 * slide, SY + dy + slide * 430, 1, slide * .9, () => h_arrowCurve(c, k, 236, h_C.navy)));
        c.restore();
      }
      h_mound(c, k, DX, 1112, 58);
      const q = k.prog(t, 6.2, 6.6, k.back);
      if (q > .01) k.at(c, 540, 400, q, .12 * Math.sin(t * 5), () => k.text(c, '?', 0, 0, 210, h_C.cream, { stroke: h_C.navy, lw: 26, weight: 900 }));
      const hes = k.prog(t, 5.9, 6.1), osc = Math.sin((t - 5.9) * 8) * hes;
      const x = k.lerp(-420, 500, k.prog(t, 4.5, 5.95, k.out)) + 24 * osc;
      if (t > 4.4) h_car(c, k, x, 1262, .98, { w: x / 47, p: .05 * h_bump(t, 5.2, 6.1) + .028 * Math.cos((t - 5.9) * 8) * hes, lean: 12 * osc });
    }));
  },

  // 7. the staircase of danger
  (c, t, d, k) => {
    h_cam(c, 1 + .025 * k.prog(t, 0, d), 0, 0, () => {
      k.rect(c, -200, -200, 1480, 2300, 0, h_C.cream);
      for (let i = 0; i < 9; i++) k.at(c, 850, 590, 1, i * k.TAU / 9 + t * .03, () => h_fill(c, [[0, 0], [1500, -210], [1500, 210]], '#FBE9C2'));
      // trestle
      for (let i = 0; i < 8; i++) { const x = -60 + i * 170; k.path(c, [[x, 652], [x - 24, 1270]], 1, h_C.sand, 12); k.path(c, [[x + 30, 652], [x + 54, 1270]], 1, h_C.sand, 12); k.path(c, [[x - 10, 860], [x + 160, 1060]], 1, h_C.sand, 7); }
      k.rect(c, -200, 640, 1480, 22, 0, h_C.dune, h_C.navy, 5);
      for (let i = 0; i < 26; i++) k.rect(c, -180 + i * 56, 662, 26, 12, 0, h_C.navy);
      if (t > 13.3) { const lx = k.lerp(-330, 960, k.clamp((t - 13.4) / 2.55)); h_loco(c, k, lx, 640 + 1.5 * Math.sin(t * 30), .92, lx / 46, t); }
      // steps
      const S = [[70, 300, 1130, h_C.teal, h_C.pine, h_C.mist], [370, 320, 930, h_C.yellow, h_C.amber, '#FFD866'], [690, 320, 730, h_C.red, h_C.wine, '#E8596A']];
      const up = i => k.prog(t, -.45 + i * .85, .3 + i * .85, k.back);
      k.rect(c, -200, 1262, 1480, 900, 0, h_C.navy);
      S.forEach(([x, w, y, a, b, l], i) => {
        const h = Math.max(0, (1270 - y) * up(i)); if (h < 2) return;
        const lit = 1 - k.clamp(Math.abs(t - (5.0 + i * .6)) * 3);
        k.rect(c, x, 1270 - h, w, h, 6, a, h_C.navy, 8);
        if (h > 40) { k.rect(c, x + w - 34, 1296 - h, 30, h - 30, 0, b); k.rect(c, x + 4, 1274 - h, w - 8, 24, 0, l); }
        if (lit > 0) k.alpha(c, lit * .6, () => k.rect(c, x, 1270 - h, w, h, 6, h_C.cream));
      });
      // step 1: winding road
      const wr = k.prog(t, 7.4, 8.2);
      if (wr > 0) {
        const pts = [[96, 1236], [140, 1184], [186, 1232], [234, 1184], [280, 1232], [318, 1190]];
        k.path(c, pts, wr, h_C.navy, 30, true); k.path(c, pts, wr, h_C.cream, 4, true);
        const m = h_mod((t - 8) * .35, 1) * 5, i = Math.min(4, Math.floor(m)), f = m - i, e = f * f * (3 - 2 * f);
        if (t > 8) k.rect(c, k.lerp(pts[i][0], pts[i + 1][0], f) - 14, k.lerp(pts[i][1], pts[i + 1][1], e) - 10, 28, 20, 6, h_C.red, h_C.cream, 4);
      }
      // step 2: crossroads
      const cr = k.prog(t, 9.0, 9.5, k.back);
      if (cr > 0) k.at(c, 514, 1120, cr, 0, () => {
        k.rect(c, -112, -28, 224, 56, 4, h_C.navy); k.rect(c, -28, -112, 56, 224, 4, h_C.navy);
        for (let i = 0; i < 3; i++) [-1, 1].forEach(q => { k.rect(c, q * (48 + i * 24) - 7, -2.5, 14, 5, 0, h_C.cream); k.rect(c, -2.5, q * (48 + i * 24) - 7, 5, 14, 0, h_C.cream); });
        k.rect(c, -24, 32, 24, 7, 0, h_C.red);
        const p = k.prog(t, 9.3, 9.9, k.out), g = 60 * k.prog(t, 10.3, 11.4);
        k.rect(c, -112 + g * 3.2, -24, 34, 20, 6, h_C.teal, h_C.cream, 4);
        k.rect(c, 3, 88 - 44 * p, 20, 32, 6, h_C.red, h_C.cream, 4);
      });
      // step 3: rails
      const rl = k.prog(t, 13.5, 14.1, k.back);
      if (rl > 0) k.at(c, 834, 1010, rl, 0, () => {
        for (let i = 0; i < 7; i++) k.rect(c, -66, -150 + i * 46, 132, 16, 3, h_C.navy);
        k.rect(c, -42, -172, 13, 340, 3, h_C.cream, h_C.navy, 4); k.rect(c, 29, -172, 13, 340, 3, h_C.cream, h_C.navy, 4);
        const f = Math.floor(t * 4) % 2;
        [-1, 1].forEach((q, i) => k.circle(c, q * 98, -120, 19, f === i ? h_C.yellow : h_C.wine, h_C.navy, 5));
      });
      // empty ranks
      const slot = (x, y, r, n, rot, a, label, la, gone) => {
        const p = k.prog(t, a, a + .4, k.back), g = 1 - k.prog(t, gone, gone + .2);
        if (p <= 0 || g <= 0) return;
        k.alpha(c, g * k.clamp(p * 2), () => k.at(c, x, y - 220 * (1 - p), 1, .03 * Math.sin(t * 2.4 + x), () => {
          h_poly(c, 0, 0, r, n, rot); c.fillStyle = '#FFFBF0'; c.fill();
          c.save(); c.setLineDash([22, 16]); c.lineDashOffset = -t * 30; c.strokeStyle = h_C.navy; c.lineWidth = 8; c.stroke(); c.restore();
          const lp = k.prog(t, la, la + .35, k.back); if (lp > .01) k.at(c, 0, 4, lp, 0, () => k.text(c, label, 0, 0, 120, h_C.red, { weight: 900 }));
        }));
      };
      slot(220, 936, 136, 4, 0, 2.75, '4', 5.0, 7.3); slot(530, 742, 138, 8, Math.PI / 8, 3.1, '8', 5.5, 9.05); slot(850, 590, 138, 48, 0, 3.45, '∞', 6.0, 13.6);
      // risk arrow
      const ra = k.prog(t, 4.75, 6.4) , rg = 1 - k.prog(t, 10.2, 10.6);
      if (ra > 0 && rg > 0) k.alpha(c, rg, () => {
        k.arrow(c, 110, 610, 660 + 8 * Math.sin(t * 4), 318 - 4 * Math.sin(t * 4), ra, h_C.red, 20);
        k.at(c, 250, 380, k.prog(t, 5.2, 5.6, k.back), -.03, () => k.text(c, 'RISK', 0, 0, 104, h_C.navy, { weight: 900 }));
      });
      // diamond
      const dm = k.prog(t, 7.1, 7.5, k.in);
      if (t > 7.1) {
        h_post(c, k, 220, 1060, 1130, 22);
        k.at(c, 220, k.lerp(200, 936, dm), 1, .1 * h_shake(t, 7.5), () => { h_face(c, k, 140, { ...h_Y, t: '', n: 4, rot: 0, noBolt: true }); h_arrowCurve(c, k, 140, h_C.navy); });
      }
      // octagon
      const oc = k.prog(t, 8.75, 9.12, k.in);
      if (t > 8.75) {
        h_post(c, k, 530, 860, 930, 22);
        k.at(c, 530, k.lerp(100, 742, oc), 1, .08 * h_shake(t, 9.12), () => {
          h_face(c, k, 142, h_Y);
          for (let i = 0; i < 8; i++) {
            const p = k.prog(t, 9.15 + i * .09, 9.27 + i * .09, k.linear), a = -Math.PI * .625 + i * Math.PI / 4, b = a + Math.PI / 4;
            if (p > 0) k.path(c, [[Math.cos(a) * 144, Math.sin(a) * 144], [Math.cos(b) * 144, Math.sin(b) * 144]], p, h_C.red, 15 + 9 * h_bump(t, 9.15 + i * .09, 9.5 + i * .09));
          }
        });
      }
      // the copy grows corners, then rolls
      if (t > 10.5) {
        const lift = k.prog(t, 10.55, 11.2, k.back), roll = k.prog(t, 13.0, 13.95), r = 140;
        const x = t < 13 ? k.lerp(530, 560, lift) : k.lerp(560, 850, roll);
        const y = t < 13 ? k.lerp(742, 440, lift) + 6 * Math.sin(t * 3) * k.prog(t, 11.2, 11.6) * (1 - k.prog(t, 12.6, 13)) : k.lerp(440, 590, k.prog(t, 13.35, 13.95, k.in)) - 34 * h_bump(t, 13.95, 14.25);
        const rot = t < 13 ? -290 / r * k.prog(t, 10.7, 11.5) : (x - 850) / r;
        const T = [11.4, 11.8, 12.2, 12.6], n = [8, 12, 16, 24, 64][T.filter(a => t >= a).length];
        const pop = T.reduce((s, a) => s + .1 * h_bump(t, a, a + .3), 1);
        k.at(c, x, y, pop, rot, () => {
          h_face(c, k, r, { ...h_Y, t: '', n, noBolt: true });
          if (n < 64) for (let i = 0; i < n; i++) { const a = Math.PI / n + i * k.TAU / n; k.circle(c, Math.cos(a) * r, Math.sin(a) * r, n > 16 ? 8 : 11, h_C.red, h_C.navy, 4); }
          const xp = k.prog(t, 12.8, 13.3);
          if (xp > 0) {
            k.path(c, [[-80, -80], [80, 80]], xp, h_C.navy, 22); k.path(c, [[80, -80], [-80, 80]], xp, h_C.navy, 22);
            k.alpha(c, xp, () => [-1, 1].forEach(q => k.text(c, 'R', q * 76, 2, 72, h_C.navy, { weight: 900 })));
          }
        });
      }
    });
  },

  // 8. snow, the back, and the return to red
  (c, t, d, k) => {
    const R = 270, SX = 700, SY = 740, w = 1 - k.prog(t, 7.95, 8.6);
    const z = 1 + .05 * k.prog(t, 0, 5) * (1 - k.prog(t, 7.9, 9.2));
    h_cam(c, z, 0, 0, () => {
      h_cross(c, k, t - d, w);
      h_mound(c, k, SX, 1132, 62, w > .5 ? '#F4F7F5' : h_C.dune);
      h_post(c, k, SX, SY, 1132, 32);
      const ang = t < 7.5 ? Math.PI * k.prog(t, 5.8, 6.6) : Math.PI + Math.PI * k.prog(t, 7.85, 8.65, k.back);
      const settle = 1 - k.prog(t, 10.4, 11.2);
      const tilt = (.012 * Math.sin(t * 2) + .05 * h_shake(t, 3.05)) * settle;
      const snowFace = () => {
        h_face(c, k, R, h_Rd);
        c.save(); h_poly(c, 0, 0, R, 8, Math.PI / 8); c.clip();
        for (let i = 0; i < 34; i++) {
          const a = .1 + i * .11, g = k.prog(t, a, a + 1.3, k.out);
          if (g > 0) k.circle(c, (k.rand(i) * 2 - 1) * R * .95, (k.rand(i + 40) * 2 - 1) * R * .95, R * (.2 + .2 * k.rand(i + 80)) * g, i % 4 ? '#FFFFFF' : '#EAF1F2');
        }
        k.rect(c, -R, -R, R * 2, R * (.12 + 2 * k.prog(t, 2.9, 4.8)), 0, '#FFFFFF');
        k.alpha(c, k.prog(t, 4.2, 4.9), () => { k.rect(c, -R, -R, R * 2, R * 2, 0, '#FFFFFF'); h_fill(c, [[R * 1.1, -R * .75], [R * 1.1, R * 1.1], [-R * .75, R * 1.1]], '#E3ECEE'); });
        c.restore();
        h_poly(c, 0, 0, R, 8, Math.PI / 8); c.strokeStyle = h_C.navy; c.lineWidth = R * .055; c.lineJoin = 'round'; c.stroke();
        const cap = k.prog(t, .5, 4.5);
        if (cap > .02) { k.rect(c, -112, -R * .924 - 34 * cap, 224, 40 * cap, 16 * cap, '#FFFFFF', h_C.navy, 6); }
      };
      const flood = k.prog(t, 8.85, 9.85);
      const endFace = () => {
        h_face(c, k, R, h_Rd);
        if (flood < 1) {
          c.save(); h_poly(c, 0, 0, R * 1.12 * (1 - flood), 8, Math.PI / 8); c.clip(); h_face(c, k, R, h_Y); c.restore();
          if (flood > .1) { h_poly(c, 0, 0, R * 1.12 * (1 - flood), 8, Math.PI / 8); c.strokeStyle = h_C.cream; c.lineWidth = 8; c.lineJoin = 'round'; c.stroke(); }
        }
        h_glint(c, k, R, k.prog(t, 10.05, 10.75, k.linear));
      };
      const pop = 1 + .05 * h_bump(t, 9.75, 10.15) + .03 * h_bump(t, 3.0, 3.4);
      k.at(c, SX, SY, pop, 0, () => h_spin(c, k, 0, 0, ang, tilt, R, snowFace, endFace));
      // outline trace: the shape is the message
      const trace = (a, b, e) => {
        if (t < a || t > e) return;
        const pts = []; for (let i = 0; i <= 8; i++) { const g = -Math.PI * .625 + i * Math.PI / 4; pts.push([SX + Math.cos(g) * (R + 14), SY + Math.sin(g) * (R + 14)]); }
        k.alpha(c, 1 - k.prog(t, e - .4, e), () => { k.path(c, pts, k.prog(t, a, b), h_C.navy, 28); k.path(c, pts, k.prog(t, a, b), h_C.yellow, 16); });
      };
      trace(.35, 1.4, 2.5); trace(6.75, 7.5, 7.95);
      // car brakes, then leaves with the camera swing
      const x = k.lerp(-420, 300, k.prog(t, 2.9, 4.95, q => 1 - Math.pow(1 - q, 2.2))), pan = 950 * k.prog(t, 5.7, 6.5);
      const pitch = .075 * k.prog(t, 4.0, 4.9) * (1 - k.prog(t, 4.95, 5.3)) - .035 * h_shake(t, 5.1, 13);
      if (t > 2.8 && t < 6.6) {
        h_car(c, k, x - pan, 1252, 1.2, { w: x / 57, p: pitch, lean: pitch * 130 });
        k.at(c, x - pan, 1252, 1.2, pitch, () => k.rect(c, -200, -292, 270, 24, 12, '#FFFFFF', h_C.ink, 5));
        k.alpha(c, .9 * h_bump(t, 4.0, 5.6), () => { for (let i = 0; i < 5; i++) k.circle(c, x - pan + 268 + i * 18, 1244 - (i % 2) * 14, 18 - i * 2, '#FFFFFF'); });
      }
      if (w > 0) k.alpha(c, w, () => {
        for (let i = 0; i < 80; i++) {
          const v = 130 + k.rand(i + 200) * 190, y = h_mod(k.rand(i) * 1340 + t * v, 1340) - 30;
          k.circle(c, k.rand(i + 100) * 1140 - 30 + 26 * Math.sin(t * 1.4 + i), y, 4 + k.rand(i + 300) * 8, '#FFFFFF');
        }
      });
    });
  }
];
window.SCENES[1] = (c, t, d, k) => {
  h_cam(c, 1.0 + .03 * k.prog(t, 0, d), 0, 0, () => {
    k.rect(c, -200, -200, 1480, 2300, 0, h_C.cream);
    h_fill(c, [[-200, -200], [420, -200], [330, 1230], [-200, 1230]], h_C.mist);
    c.save(); c.beginPath(); c.moveTo(-200, -200); c.lineTo(420, -200); c.lineTo(330, 1230); c.lineTo(-200, 1230); c.clip();
    h_cloud(c, k, 230 + t * 10, 300, .8, '#C6E0D8'); h_hills(c, 1150, 260, .6, h_C.teal); h_hills(c, 1200, 130, 2, h_C.pine); c.restore();
    h_fill(c, [[750, -200], [1280, -200], [1280, 1230], [660, 1230]], h_C.slate);
    c.save(); c.beginPath(); c.moveTo(750, -200); c.lineTo(1280, -200); c.lineTo(1280, 1230); c.lineTo(660, 1230); c.clip();
    [[660, 850, 110], [770, 650, 130], [905, 760, 100], [1000, 560, 170]].forEach(([x, y, w], j) => {
      k.rect(c, x, y, w, 700, 0, j % 2 ? '#1E2C50' : h_C.navy);
      for (let i = 0; i < 14; i++) if (k.rand(i + j * 20) > .4) k.rect(c, x + 18 + (i % 2) * (w * .45), y + 26 + Math.floor(i / 2) * 62, w * .2, 28, 2, k.rand(i + j * 31 + Math.floor(t * .8)) > .3 ? '#D9B65A' : h_C.slate);
    });
    c.restore();
    k.path(c, [[420, -200], [330, 1230]], 1, h_C.navy, 10); k.path(c, [[750, -200], [660, 1230]], 1, h_C.navy, 10);
    k.rect(c, -200, 1228, 1480, 900, 0, h_C.navy);
    // red disc behind the sign
    const dp = k.prog(t, 1.35, 1.8, k.back) + .05 * h_shake(t, 1.95, 18);
    k.circle(c, 540, 760, 196, h_C.sand); k.circle(c, 540, 760, 196 * dp, h_C.red, h_C.navy, dp > .02 ? 8 : 1);
    // semaphore: the lamp lights as the arm locks
    h_post(c, k, 150, 320, 1220, 30);
    for (let y = 560; y < 960; y += 60) k.rect(c, 132, y, 66, 10, 4, h_C.navy);
    k.circle(c, 150, 312, 18, h_C.yellow, h_C.navy, 6);
    const arm = -.85 * (1 - k.prog(t, 2.15, 2.65, k.back)) + .03 * Math.sin(t * 5) * (1 - k.prog(t, 1.95, 2.15)), on = t > 2.5;
    if (on) {
      const g = k.prog(t, 2.5, 2.75, k.back), pu = 6 * Math.sin(t * 6) + 34 * h_bump(t, 2.5, 3.0);
      k.circle(c, 108, 440, 128 * g + pu, 'rgba(255,60,80,.2)');
      k.circle(c, 108, 440, 92 * g + pu * .7, 'rgba(255,60,80,.32)');
      k.circle(c, 108, 440, 62 * g, 'rgba(255,60,80,.5)');
    }
    k.at(c, 150, 430, 1, arm, () => {
      k.rect(c, -8, -32, 262, 64, 8, h_C.red, h_C.navy, 8); k.rect(c, -4, 6, 254, 22, 0, h_C.wine); k.rect(c, 182, -28, 28, 56, 0, h_C.cream);
      k.circle(c, 0, 0, 20, h_C.steel, h_C.navy, 6);
    });
    k.rect(c, 72, 398, 70, 84, 10, h_C.navy, h_C.ink, 5); k.circle(c, 107, 440, 28, on ? '#FF4B5E' : '#5B2136', h_C.ink, 5);
    if (on) { k.circle(c, 107, 440, 15, '#FF8A92'); k.circle(c, 99, 431, 7, h_C.cream); }
    // rails and locomotive
    k.rect(c, -200, 1218, 532, 14, 0, h_C.steel, h_C.ink, 4);
    const lx = k.lerp(-150, 92, k.prog(t, 0, 3.3, k.out)) + 4 * h_shake(t, 3.25, 20);
    h_loco(c, k, lx, 1218, .74, lx / 37, t);
    if (t > 3.15) k.alpha(c, 1 - k.prog(t, 3.4, 4.5), () => { for (let i = 0; i < 6; i++) { const u = k.prog(t, 3.15, 4.3, k.out); k.circle(c, 140 + (i - 2.5) * 40 * (.6 + u), 1200 - (i % 2) * 28 * u, 16 + 24 * u, '#FFFDF4'); } });
    // traffic light
    k.rect(c, 810, 900, 42, 326, 6, h_C.steel, h_C.ink, 6); k.rect(c, 834, 903, 14, 320, 0, h_C.lead); k.rect(c, 776, 1190, 110, 40, 8, h_C.lead, h_C.ink, 6);
    const st = t < 3.5 ? 2 : t < 4.4 ? 1 : 0, sh = 6 * h_shake(t, 4.4, 26);
    c.save(); c.translate(sh, 0);
    k.rect(c, 738, 366, 186, 556, 28, h_C.yellow, h_C.ink, 9); k.rect(c, 884, 376, 32, 536, 14, h_C.amber); k.rect(c, 770, 338, 122, 32, 10, h_C.amber, h_C.ink, 7);
    [['#FF3C50', '#54202F'], ['#FFD24A', '#594A20'], ['#58B8A4', '#1F4749']].forEach(([a, b], i) => {
      const y = 462 + i * 178, l = st === i;
      if (l) k.circle(c, 829, y, 92 + 5 * Math.sin(t * 6) + (i === 0 ? 40 * h_bump(t, 4.4, 4.9) : 0), i === 0 ? 'rgba(255,60,80,.35)' : 'rgba(255,244,220,.25)');
      k.circle(c, 829, y, 62, l ? a : b, h_C.ink, 8); if (l) k.ellipse(c, 808, y - 24, 18, 10, -.6, h_C.cream);
      c.beginPath(); c.arc(829, y, 68, Math.PI * 1.08, Math.PI * 1.92); c.strokeStyle = h_C.ink; c.lineWidth = 16; c.stroke();
    });
    c.restore();
    // the misfit
    const tilt = -.1 * k.prog(t, .7, 1.2, k.back) + .24 * k.prog(t, 4.85, 5.3, k.back) + .015 * Math.sin(t * 3);
    h_post(c, k, 540, 760, 1222, 26); h_mound(c, k, 540, 1226, 52, h_C.sand);
    k.at(c, 540, 760, 1, tilt, () => h_face(c, k, 158, h_Y));
  });
};

window.SCENES[2] = (c, t, d, k) => {
  const SX = 700, SY = 710, R = 280, z = 1 + .04 * k.prog(t, 0, d);
  // headlight cone that dies away along its length, with a rounded far end
  const beam = (x, y, len, up, down, a) => {
    if (a <= 0) return;
    const g = c.createLinearGradient(x, 0, x + len, 0);
    g.addColorStop(0, `rgba(255,229,154,${a})`);
    g.addColorStop(.35, `rgba(255,229,154,${a * .6})`);
    g.addColorStop(.7, `rgba(255,229,154,${a * .18})`);
    g.addColorStop(.95, 'rgba(255,229,154,0)');
    g.addColorStop(1, 'rgba(255,229,154,0)');
    c.beginPath(); c.moveTo(x, y - 12); c.lineTo(x + len * .86, y - up);
    c.quadraticCurveTo(x + len * 1.1, y + (down - up) / 2, x + len * .86, y + down);
    c.lineTo(x, y + 12); c.closePath(); c.fillStyle = g; c.fill();
  };
  h_cam(c, z, 0, 0, () => {
    if (t < 4.8) {
      const q = t * 1.05 + .35, u = q % 1, idx = Math.min(4, Math.floor(q));
      k.rect(c, -200, -200, 1480, 1500, 0, h_C.mist);
      for (let i = 1; i < 14; i++) { const v = i / 14; k.circle(c, k.lerp(-120, 1200, v), 700 - 400 * Math.sin(Math.PI * v), 6, h_C.cream); }
      h_cloud(c, k, 190 + t * 20, 640, .9, h_C.cream);
      h_sun(c, k, k.lerp(-120, 1200, u), 700 - 400 * Math.sin(Math.PI * u), 88, t * 1.5);
      h_hills(c, 1100, 190, .4, h_C.teal); h_hills(c, 1110, 90, 2.6, h_C.pine);
      k.rect(c, -200, 1100, 1480, 1000, 0, h_C.sand);
      h_fill(c, [[SX - 14, 1190], [SX + 14, 1190], [SX + 14 + (.5 - u) * -500, 1150], [SX - 14 + (.5 - u) * -500, 1150]], h_C.dune);
      k.rect(c, -200, 1200, 1480, 900, 0, h_C.navy); k.rect(c, -200, 1208, 1480, 7, 0, h_C.cream);
      h_post(c, k, SX, SY, 1190, 32); h_mound(c, k, SX, 1190, 62);
      const step = (Math.floor(q) - .35) / 1.05;
      k.at(c, SX, SY, 1, .035 * h_shake(t, Math.max(0, step)), () => h_face(c, k, R, h_fade[idx]));
      for (let i = 0; i < 12; i++) {
        const v = h_mod(t * .55 + k.rand(i), 1), fx = SX + (k.rand(i + 20) - .5) * 420 - v * 60;
        k.alpha(c, (1 - v) * k.prog(t, .6, 1.2), () => k.at(c, fx, SY + 60 + v * 420, 1, v * 6 + i, () => h_fill(c, [[-13, -8], [11, -11], [14, 7], [-7, 11]], h_fade[Math.min(3, idx)].fill, h_C.navy, 3)));
      }
    }
    if (t > 4.2) {
      const e = -250 + 2400 * k.prog(t, 4.2, 4.75);
      c.save(); c.beginPath(); c.rect(-300, -300, 1700, Math.max(0, e + 300)); c.clip();
      k.rect(c, -200, -300, 1480, 2400, 0, h_C.navy); h_stars(c, k, t, 900);
      k.circle(c, 160, 700, 52, h_C.cream); k.circle(c, 182, 686, 46, h_C.navy);
      h_hills(c, 1100, 170, .4, '#101B33'); k.rect(c, -200, 1100, 1480, 1000, 0, '#101A31');
      k.rect(c, -200, 1200, 1480, 900, 0, h_C.ink); k.rect(c, -200, 1208, 1480, 6, 0, h_C.slate);
      const cx = k.lerp(-460, 230, k.prog(t, 5.2, 7.1, k.out)), lean = k.prog(t, 7.2, 8.1);
      const dim = k.prog(t, 5.1, 6.4);
      const op = t > 8.8 ? .09 * k.prog(t, 8.85, 9.2, k.back) - .16 * k.prog(t, 9.4, 9.75, k.back) + .02 * Math.sin(t * 9) : .008 * Math.sin(t * 2);
      c.save(); c.translate(SX, 1190); c.rotate(op); c.translate(-SX, -1190);
      h_post(c, k, SX, SY + R * .95, 1190, 32);
      k.alpha(c, 1 - .9 * dim, () => k.at(c, SX, SY, 1, 0, () => h_face(c, k, R, h_Rd)));
      k.alpha(c, dim, () => { h_poly(c, SX, SY, R, 8, Math.PI / 8); c.strokeStyle = '#33415F'; c.lineWidth = 7; c.setLineDash([34, 20]); c.lineDashOffset = -t * 24; c.stroke(); });
      c.restore();
      k.ellipse(c, SX, 1190, 62, 15, 0, '#1C2947', h_C.ink, 6);
      const hx = cx + 280, hy = 1092 + lean * 14, fl = 1 - .15 * (k.noise(t * 9) > .4 ? 1 : 0), hw = 1 - .4 * lean;
      if (t > 5.1) {
        beam(hx, hy, 520, 165 * hw, 125, .24 * fl);
        beam(hx, hy, 430, 105 * hw, 95, .28 * fl);
        beam(hx, hy, 310, 52 * hw, 58, .36 * fl);
        h_car(c, k, cx + lean * 14, 1250, 1.15, { w: cx / 55, p: .085 * lean + .008 * Math.sin(t * 5), lean: 16 * lean, lit: true, lid: lean * (.72 + .12 * Math.sin(t * 4)) });
      }
      const b = k.prog(t, 9.35, 9.75, k.back);
      if (b > .01) k.at(c, 380, 520, b, -.05 + .02 * Math.sin(t * 5), () => {
        h_fill(c, [[20, 50], [92, 40], [130, 122]], h_C.cream, h_C.ink, 8);
        k.rect(c, -170, -90, 300, 156, 34, h_C.cream, h_C.ink, 8); h_fill(c, [[30, 46], [84, 40], [104, 78]], h_C.cream);
        k.text(c, 'AHEM!', -20, -10, 82, h_C.red, { maxW: 250, weight: 900 });
      });
      c.restore();
      if (t < 4.8) { k.rect(c, -200, e - 24, 1480, 24, 0, h_C.yellow); k.rect(c, -200, e, 1480, 10, 0, h_C.ink); }
    }
  });
};

window.SCENES[3] = (c, t, d, k) => {
  h_cam(c, 1.0 + .045 * k.prog(t, 0, d), 0, 0, () => {
    const LX = 292, RX = 788, SY = 610, R = 212;
    k.rect(c, -200, -300, 1480, 2400, 0, h_C.navy); h_stars(c, k, t, 780);
    k.circle(c, 540, 330, 50, h_C.cream); k.circle(c, 562, 316, 45, h_C.navy);
    h_hills(c, 880, 150, 1.8, '#1B2A4B'); h_hills(c, 885, 70, .3, '#101B33');
    k.rect(c, -200, 880, 1480, 1300, 0, '#1D3A48'); k.rect(c, -200, 880, 1480, 12, 0, '#28505A');
    h_fill(c, [[528, 880], [552, 880], [1180, 1920], [-100, 1920]], '#1B2744');
    h_fill(c, [[528, 880], [531, 880], [-60, 1920], [-100, 1920]], h_C.steel); h_fill(c, [[549, 880], [552, 880], [1180, 1920], [1140, 1920]], h_C.steel);
    for (let i = 0; i < 6; i++) { const a = Math.pow(i / 6 + .04, 2), b = Math.pow(i / 6 + .11, 2); h_fill(c, [[540 - 16 * a, 880 + 1040 * a], [540 + 16 * a, 880 + 1040 * a], [540 + 16 * b, 880 + 1040 * b], [540 - 16 * b, 880 + 1040 * b]], h_C.yellow); }
    const sw = .16 * Math.sin(t * 1.7 + .6);
    [[460, -.37], [620, .37]].forEach(([x, a]) => k.at(c, x, 1080, 1, a + sw * Math.sign(a), () => {
      k.alpha(c, .12, () => h_fill(c, [[-20, 0], [20, 0], [235, -760], [-235, -760]], '#FFE59A'));
      k.alpha(c, .13, () => h_fill(c, [[-14, 0], [14, 0], [135, -640], [-135, -640]], '#FFE59A'));
    }));
    [LX, RX].forEach(x => { h_post(c, k, x, SY, 1090, 30); k.ellipse(c, x, 1090, 58, 14, 0, '#28505A', h_C.ink, 6); });
    // right: yellow, bright from the start
    const pop = 1 + .09 * h_bump(t, .25, .9) + .04 * h_bump(t, 6.8, 7.3);
    k.circle(c, RX, SY, 246 + 6 * Math.sin(t * 4), 'rgba(255,192,30,.16)');
    k.at(c, RX, SY, pop, .02 * h_shake(t, .4), () => h_face(c, k, R, h_Y));
    const rays = (x, a, b) => { if (t > a && t < b) { const p = k.prog(t, a, b, k.out); for (let i = 0; i < 16; i++) { const g = i * Math.PI / 8; k.alpha(c, 1 - p * p, () => k.path(c, [[x + Math.cos(g) * (222 + 10 * p), SY + Math.sin(g) * (222 + 10 * p)], [x + Math.cos(g) * (228 + 30 * p), SY + Math.sin(g) * (228 + 30 * p)]], 1, h_C.yellow, 9)); } } };
    rays(RX, .3, 1.5);
    // left: red out, yellow in
    const top = SY - R * .92;
    let gy = -160;
    if (t < 3.7) gy = k.lerp(-160, top, k.prog(t, 2.1, 3.3, k.back));
    else if (t < 4.75) gy = top + 14 * h_bump(t, 3.7, 3.95) - 760 * k.prog(t, 3.9, 4.7, k.in);
    else if (t < 6.5) gy = k.lerp(-460, top, k.prog(t, 4.75, 5.55, k.out));
    else gy = k.lerp(top, -300, k.prog(t, 6.75, 7.6));
    const grip = t < 4.75 ? k.prog(t, 3.3, 3.65, k.back) : 1 - k.prog(t, 6.3, 6.7);
    const lit = .5 + .5 * Math.sin(t * 1.7 + 2);
    if (t < 4.75) {
      const y = t > 3.65 ? gy + R * .92 : SY;
      k.at(c, LX, y, 1, t > 3.65 ? .05 * Math.sin(t * 14) * k.prog(t, 3.7, 4) : 0, () => {
        h_face(c, k, R, { fill: '#4B1D35', dark: '#3E1A31', ink: '#705365', t: 'STOP', line: h_C.ink });
        k.alpha(c, .16 * lit, () => { h_poly(c, 0, 0, R, 8, Math.PI / 8); c.fillStyle = h_C.red; c.fill(); });
      });
    } else {
      const y = t < 6.3 ? gy + R * .92 : SY;
      if (t > 5.5) k.circle(c, LX, SY, 246 * k.prog(t, 5.5, 5.9, k.out) + 6 * Math.sin(t * 4), 'rgba(255,192,30,.16)');
      const b1 = k.prog(t, 5.95, 6.45, k.out), b2 = k.prog(t, 6.6, 7.1, k.out);
      k.at(c, LX, y, 1 + .03 * h_bump(t, 6.35, 6.6) + .04 * h_bump(t, 7.05, 7.4), .06 * h_shake(t, 5.55), () => h_face(c, k, R, { ...h_Y, bs: b1 > 0 ? 3.4 - 2.4 * b1 : 0, bs2: b2 > 0 ? 3.4 - 2.4 * b2 : 0, ba: b1 * 12, bb: b2 * 12 }));
      rays(LX, 5.5, 6.5); rays(LX, 7.05, 7.9);
    }
    if (t > 2) {
      k.rect(c, LX - 20, -400, 40, Math.max(1, gy + 320), 0, h_C.teal, h_C.ink, 7); k.rect(c, LX + 4, -400, 11, Math.max(1, gy + 316), 0, h_C.pine);
      k.rect(c, LX - 34, gy - 210, 68, 26, 8, h_C.yellow, h_C.ink, 6);
      k.rect(c, LX - 64, gy - 104, 128, 62, 14, h_C.steel, h_C.ink, 7); k.rect(c, LX - 58, gy - 70, 116, 22, 6, h_C.lead);
      [-1, 1].forEach(q => k.at(c, LX + q * 48, gy - 56, 1, -q * .5 * (1 - k.clamp(grip, 0, 1.1)), () => {
        k.path(c, [[0, 0], [q * 62, 34], [q * 58, 104]], 1, h_C.ink, 34); k.path(c, [[0, 0], [q * 62, 34], [q * 58, 104]], 1, h_C.yellow, 20);
        h_bolt(c, k, 0, 0, 14, t);
      }));
    }
    h_puffs(c, k, 700, 1230, t, 4, .5, '#53627F');
    // contact shadow, car, then slate tyres below the bumper
    const CY = 1250, cs = 1.12;
    k.at(c, 540, CY, cs, 0, () => {
      k.ellipse(c, 0, 10, 208, 20, 0, '#0A1122');
      k.ellipse(c, -111, 13, 50, 12, 0, '#050912'); k.ellipse(c, 111, 13, 50, 12, 0, '#050912');
    });
    h_rear(c, k, 540, CY, cs, t);
    k.at(c, 540, CY, cs, 0, () => {
      c.save(); c.beginPath(); c.rect(-220, -38, 440, 70); c.clip();
      [-138, 84].forEach(x => {
        k.rect(c, x, -86, 54, 98, 13, h_C.lead, h_C.ink, 6);
        k.rect(c, x + 37, -84, 13, 90, 6, '#4E5A6C');
        k.rect(c, x + 7, -84, 8, 88, 4, '#B9C2CB');
        for (let i = 0; i < 4; i++) k.path(c, [[x + 20, -32 + i * 11], [x + 28, -27 + i * 11], [x + 36, -32 + i * 11]], 1, h_C.ink, 4);
      });
      c.restore();
    });
  });
};

window.SCENES[4] = (c, t, d, k) => {
  // receding row, spaced so every word stays clear of its neighbour
  const row = (scroll, angs, A, B) => {
    const V = 130;
    k.rect(c, -200, -200, 1480, 1300, 0, h_C.mist);
    k.circle(c, 190, 560, 190, '#A9D0C6'); k.circle(c, 190, 560, 130, h_C.cream);
    h_cloud(c, k, 470 + t * 8, 330, .9, h_C.cream); h_cloud(c, k, 960 - t * 5, 270, .6, '#C6E0D8');
    h_hills(c, 700, 120, 2, h_C.teal); h_hills(c, 700, 60, 4.5, h_C.pine);
    k.rect(c, -200, 690, 1480, 1400, 0, h_C.sand); k.rect(c, -200, 690, 1480, 16, 0, h_C.dune);
    for (let i = 0; i < 6; i++) {
      const u = h_mod(i / 6 + scroll * .1, 1), q = u * u, y = 690 + 640 * q, x = V + 1650 * q;
      if (x > 240 && y < 1290) k.ellipse(c, x, y, 70 * q + 4, 16 * q + 2, 0, h_C.dune);
    }
    h_fill(c, [[V - 4, 690], [V + 4, 690], [V + 1168, 1920], [V - 1168, 1920]], h_C.navy);
    h_fill(c, [[V + 2, 690], [V + 4, 690], [V + 1134, 1920], [V + 1084, 1920]], h_C.cream);
    for (let i = 0; i < 9; i++) {
      const u = h_mod(i / 9 + scroll * .1, 1), a = Math.pow(u, 2.2), b = Math.pow(Math.min(1, u + .05), 2.2);
      h_fill(c, [[V - 30 * a, 690 + 1230 * a], [V + 30 * a, 690 + 1230 * a], [V + 30 * b, 690 + 1230 * b], [V - 30 * b, 690 + 1230 * b]], h_C.yellow);
    }
    [.158, .292, .54, 1].forEach((s, i) => {
      const x = V + 690 * s, y = 690 - 150 * s, r = 200 * s, b = 690 + 540 * s;
      h_mound(c, k, x, b, 62 * s);
      k.at(c, x, b, s, 0, () => h_post(c, k, 0, -690, 0, 28));
      h_spin(c, k, x, y, angs[i], .012 * Math.sin(t * 2 + i), r, () => h_face(c, k, r, A), () => h_face(c, k, r, B));
    });
  };
  const partB = k.prog(t, 5.75, 6.2);
  if (partB < 1) h_cam(c, 1 + .03 * k.prog(t, 0, 6), 0, 0, () => {
    k.rect(c, -200, -200, 1480, 2300, 0, h_C.teal);
    for (let i = 0; i < 13; i++) { k.rect(c, -60 + i * 100, -200, 3, 1430, 0, '#468987'); k.rect(c, -200, -40 + i * 100, 1480, 3, 0, '#468987'); }
    const m = k.prog(t, 1.65, 2.3);
    if (t > 2.3) {
      const u = h_mod((t - 2.35) * .95, 1);
      k.alpha(c, k.prog(t, 2.3, 2.5), () => h_sun(c, k, k.lerp(-140, 1220, u), 690 - 370 * Math.sin(Math.PI * u), 84, t * 1.5));
    }
    h_hills(c, 1230, 150 * m, 1.1, h_C.pine);
    k.rect(c, -200, 1200, 1480, 900, 0, h_C.navy); k.rect(c, -200, 1208, 1480, 7, 0, h_C.cream);
    // ageing neighbour
    const o = k.prog(t, 1.9, 2.4, k.back), idx = Math.min(4, 1 + Math.max(0, Math.floor((t - 2.35) * .95 + .5)));
    if (o > 0) {
      const y = k.lerp(1500, 0, o);
      c.save(); c.beginPath(); c.rect(-200, -200, 1480, 1396); c.clip();
      h_post(c, k, 245, 830 + y, 1196 + y, 26); k.at(c, 245, 830 + y, 1, -.05 + .02 * Math.sin(t * 2), () => h_face(c, k, 168, h_fade[idx])); c.restore();
      for (let i = 0; i < 7; i++) { const v = h_mod(t * .6 + k.rand(i), 1); k.alpha(c, (1 - v) * k.prog(t, 3, 3.5), () => k.at(c, 150 + k.rand(i + 7) * 190 - v * 30, 900 + v * 280, 1, v * 5 + i, () => h_fill(c, [[-10, -7], [9, -9], [11, 6], [-6, 9]], h_fade[idx].fill, h_C.navy, 3))); }
      h_mound(c, k, 245, 1196, 50 * k.clamp(o));
    }
    // layers: spread wide, hold, then clamp together
    const ex = k.lerp(.84, 1, k.prog(t, 0, .55, k.back)) * (1 - k.prog(t, 1.15, 1.7));
    const x0 = k.lerp(540, 700, m), y0 = k.lerp(720, 750, m), R = k.lerp(378, 252, m);
    const A = k.lerp(.4, 1, m), B = k.lerp(.16, 0, m), jolt = 9 * h_shake(t, 1.62, 28);
    const bob = i => 9 * Math.sin(t * 3 + i * 1.7) * k.clamp(ex);
    if (m > 0) { h_post(c, k, x0, k.lerp(1200, 750, m), 1196, 32); h_mound(c, k, x0, 1196, 62 * m); }
    if (ex > .02) {
      const sx = 400 * k.clamp(ex);
      c.save(); c.setLineDash([22, 16]); c.lineDashOffset = -t * 40;
      [-190, 0, 190].forEach(q => k.path(c, [[540 - sx, 720 + q - sx * .08], [540 + sx, 720 + q + sx * .08]], 1, h_C.cream, 5));
      c.restore();
    }
    const lay = (off, th, col, i, fn) => {
      c.save(); c.transform(A, B, 0, 1, x0 + off + jolt, y0 + off * .08 + bob(i));
      c.save(); c.translate(-th * (1 - m), 0); h_poly(c, 0, 0, R, 8, Math.PI / 8); c.fillStyle = col; c.fill(); c.strokeStyle = h_C.navy; c.lineWidth = 12; c.lineJoin = 'round'; c.stroke(); c.restore();
      fn(); c.restore();
    };
    const sp = 325 * ex;
    lay(-sp, 40, h_C.lead, 0, () => h_face(c, k, R, { fill: h_C.steel, dark: '#87929F' }));
    lay(0, 20, '#7E1424', 1, () => h_face(c, k, R, { fill: h_C.red, dark: h_C.wine, noBolt: true }));
    c.save(); c.transform(A, B, 0, 1, x0 + sp + jolt, y0 + sp * .08 + bob(2)); c.lineJoin = 'round';
    if (ex > .02) { c.save(); c.translate(-16, 0); h_poly(c, 0, 0, R * .87, 8, Math.PI / 8); c.strokeStyle = h_C.navy; c.lineWidth = 18; c.stroke(); k.text(c, 'STOP', 0, R * .03, R * .62, h_C.navy, { maxW: R * 1.52, weight: 900 }); c.restore(); }
    h_poly(c, 0, 0, R * .87, 8, Math.PI / 8); c.strokeStyle = h_C.cream; c.lineWidth = R * .04; c.stroke();
    k.text(c, 'STOP', 0, R * .03, R * .62, h_C.cream, { maxW: R * 1.52, weight: 900 });
    const b = k.prog(t, 1.6, 1.95, k.out);
    if (b > 0) { h_bolt(c, k, 0, -R * .62, R * .06, b * 9, 3 - 2 * b); h_bolt(c, k, 0, R * .62, R * .06, b * 9, 3 - 2 * b); }
    h_glint(c, k, R, k.prog(t, 2.7, 3.3, k.linear)); h_glint(c, k, R, k.prog(t, 3.8, 4.4, k.linear)); h_glint(c, k, R, k.prog(t, 4.95, 5.5, k.linear));
    c.restore();
    if (t > 1.62 && t < 2.2) for (let i = 0; i < 8; i++) {
      const g = i * Math.PI / 4 + .39, p = k.prog(t, 1.62, 2.2, k.out), rx = A * R + 30, ry = R + 24;
      k.alpha(c, 1 - p, () => k.path(c, [[x0 + Math.cos(g) * (rx + 50 * p), y0 + Math.sin(g) * (ry + 30 * p)], [x0 + Math.cos(g) * (rx + 24 + 80 * p), y0 + Math.sin(g) * (ry + 24 + 55 * p)]], 1, h_C.yellow, 12));
    }
  });
  h_wipe(c, k, partB, () => h_cam(c, 1 + .03 * k.prog(t, 5.8, d), 0, 0, () => {
    row(t * .9, [8.45, 8.72, 9.0, 9.3].map(a => k.TAU * k.prog(t, a, a + .55, k.back)), h_Y, h_Rd);
    const e = k.prog(t, 6.3, 6.85, k.back), op = k.prog(t, 7.55, 8.15);
    k.at(c, 262, 1075 + 900 * (1 - e), .82, -.03 + .01 * Math.sin(t * 2), () => {
      k.rect(c, -8, -128, 236, 262, 8, h_C.pine, h_C.ink, 7);
      k.rect(c, 0, -120, 220, 246, 4, h_C.cream, h_C.ink, 5);
      for (let i = 0; i < 3; i++) k.rect(c, 32, 66 + i * 18, 150 - i * 30, 7, 3, h_C.steel);
      k.at(c, 110, -32, 1, 0, () => h_face(c, k, 74 * (1 + .12 * h_bump(t, 8.5, 9)), { ...h_Rd, noBolt: true }));
      const sx = Math.cos(Math.PI * op);
      c.save(); c.transform(Math.abs(sx) < .02 ? .02 : sx, -.16 * Math.sin(Math.PI * op), 0, 1, 0, 0);
      k.rect(c, 0, -128, 226, 262, 8, sx > 0 ? h_C.teal : h_C.cream, h_C.ink, 7);
      if (sx > 0) { k.rect(c, 14, -112, 198, 230, 4, null, h_C.yellow, 5); k.text(c, 'MUTCD', 113, -52, 58, h_C.cream, { maxW: 182, weight: 900 }); h_poly(c, 113, 42, 46, 8, Math.PI / 8); c.fillStyle = h_C.yellow; c.fill(); }
      else for (let i = 0; i < 8; i++) k.rect(c, 28, -96 + i * 26, 170 - (i % 3) * 34, 8, 3, h_C.steel);
      c.restore();
    });
  }));
};

window.SCENES[5] = (c, t, d, k) => {
  // same receding row as the previous scene
  const V = 130;
  const row = (scroll, angs, A, B) => {
    k.rect(c, -200, -200, 1480, 1300, 0, h_C.mist);
    k.circle(c, 190, 560, 190, '#A9D0C6'); k.circle(c, 190, 560, 130, h_C.cream);
    h_cloud(c, k, 470 + t * 8, 330, .9, h_C.cream); h_cloud(c, k, 960 - t * 5, 270, .6, '#C6E0D8');
    h_hills(c, 700, 120, 2, h_C.teal); h_hills(c, 700, 60, 4.5, h_C.pine);
    k.rect(c, -200, 690, 1480, 1400, 0, h_C.sand); k.rect(c, -200, 690, 1480, 16, 0, h_C.dune);
    for (let i = 0; i < 6; i++) {
      const u = h_mod(i / 6 + scroll * .1, 1), q = u * u, y = 690 + 640 * q, x = V + 1650 * q;
      if (x > 240 && y < 1290) k.ellipse(c, x, y, 70 * q + 4, 16 * q + 2, 0, h_C.dune);
    }
    h_fill(c, [[V - 4, 690], [V + 4, 690], [V + 1168, 1920], [V - 1168, 1920]], h_C.navy);
    h_fill(c, [[V + 2, 690], [V + 4, 690], [V + 1134, 1920], [V + 1084, 1920]], h_C.cream);
    for (let i = 0; i < 9; i++) {
      const u = h_mod(i / 9 + scroll * .1, 1), a = Math.pow(u, 2.2), b = Math.pow(Math.min(1, u + .05), 2.2);
      h_fill(c, [[V - 30 * a, 690 + 1230 * a], [V + 30 * a, 690 + 1230 * a], [V + 30 * b, 690 + 1230 * b], [V - 30 * b, 690 + 1230 * b]], h_C.yellow);
    }
    [.158, .292, .54, 1].forEach((s, i) => {
      const x = V + 690 * s, y = 690 - 150 * s, r = 200 * s, b = 690 + 540 * s;
      h_mound(c, k, x, b, 62 * s);
      k.at(c, x, b, s, 0, () => h_post(c, k, 0, -690, 0, 28));
      h_spin(c, k, x, y, angs[i], .012 * Math.sin(t * 2 + i), r, () => h_face(c, k, r, A), () => h_face(c, k, r, B));
    });
  };
  const w = k.prog(t, 1.6, 2.05);
  if (w < 1) h_cam(c, 1.03, 0, 0, () => {
    row(8 - 9 * k.prog(t, -.4, 1.7), [.75, .5, .28, .08].map(a => k.TAU * k.prog(t, a, a + .6, k.back)), h_Rd, h_Y);
    for (let i = 0; i < 7; i++) { const u = h_mod(k.rand(i) - t * 1.3, 1); k.alpha(c, .5 * h_bump(t, -.3, 1.6), () => k.path(c, [[V + (i - 3) * 260 * u, 690 + 480 * u], [V + (i - 3) * 300 * u, 690 + 550 * u]], 1, h_C.cream, 3 + 7 * u)); }
  });
  h_wipe(c, k, w, () => h_cam(c, 1 + .03 * k.prog(t, 1.6, d), 0, 0, () => {
    const OX = 292, DX = 780, SY = 640, slide = k.prog(t, 4.2, 5.2, k.in);
    k.rect(c, -200, -200, 1480, 1500, 0, h_C.teal);
    k.circle(c, 540, 700, 470, '#478988'); k.circle(c, 540, 700, 360, '#5A9C98');
    h_cloud(c, k, 200 + t * 10, 330, .8, h_C.mist); h_cloud(c, k, 900 - t * 8, 300, .65, h_C.mist);
    h_hills(c, 1060, 160, 2.2, h_C.pine); h_hills(c, 1065, 80, .9, '#1F4749');
    k.rect(c, -200, 1060, 1480, 1000, 0, h_C.sand); k.rect(c, -200, 1060, 1480, 14, 0, h_C.dune);
    k.rect(c, -200, 1150, 1480, 1000, 0, h_C.navy); k.rect(c, -200, 1158, 1480, 7, 0, h_C.cream);
    for (let i = 0; i < 10; i++) k.rect(c, -180 + i * 150, 1284, 84, 9, 4, h_C.yellow);
    const wob = .1 * h_shake(t, 5.15), ro = .015 * Math.sin(t * 2);
    h_post(c, k, OX, SY, 1112, 30); h_mound(c, k, OX, 1112, 58);
    k.at(c, OX, SY, 1 + .05 * h_bump(t, 5.4, 5.8), ro + wob, () => {
      h_face(c, k, 218, { ...h_Y, t: '' });
    });
    if (slide < 1) 'STOP'.split('').forEach((l, i) => {
      const p = k.prog(t, 4.15 + (3 - i) * .12, 5 + (3 - i) * .07, k.in);
      k.alpha(c, 1 - k.prog(p, .75, 1, k.linear), () => k.at(c, OX + [-116, -40, 42, 122][i], SY + 6 + p * 430 - 24 * h_bump(p, 0, .3), 1, p * (i - 1.5) * .7, () => k.text(c, l, 0, 0, 128, h_C.navy, { weight: 900 })));
    });
    const rise = k.prog(t, 2.1, 3.0, k.back);
    c.save(); c.beginPath(); c.rect(-200, -200, 1480, 1312); c.clip();
    const dy = 760 * (1 - rise);
    h_post(c, k, DX, SY + dy, 1112 + dy, 30);
    k.at(c, DX, SY + dy, 1 + .05 * h_bump(t, 6.3, 6.8), -ro - wob + .05 * h_shake(t, 3), () => {
      h_face(c, k, 236, { ...h_Y, t: '', n: 4, rot: 0 });
      h_glint(c, k, 150, k.prog(t, 3.2, 3.8, k.linear));
    });
    c.restore();
    if (rise > .02 && slide < 1) {
      c.save(); c.beginPath(); c.rect(-200, -200, 1480, 1312); c.clip();
      k.alpha(c, 1 - k.prog(slide, .75, 1, k.linear), () => k.at(c, DX + 30 * slide, SY + dy + slide * 430, 1, slide * .9, () => h_arrowCurve(c, k, 236, h_C.navy)));
      c.restore();
    }
    h_mound(c, k, DX, 1112, 58);
    const q = k.prog(t, 6.2, 6.6, k.back);
    if (q > .01) k.at(c, 540, 400, q, .12 * Math.sin(t * 5), () => k.text(c, '?', 0, 0, 210, h_C.cream, { stroke: h_C.navy, lw: 26, weight: 900 }));
    const hes = k.prog(t, 5.9, 6.1), osc = Math.sin((t - 5.9) * 8) * hes;
    const x = k.lerp(-420, 500, k.prog(t, 4.5, 5.95, k.out)) + 24 * osc;
    if (t > 4.4) h_car(c, k, x, 1262, .98, { w: x / 47, p: .05 * h_bump(t, 5.2, 6.1) + .028 * Math.cos((t - 5.9) * 8) * hes, lean: 12 * osc });
  }));
};

window.SCENES[6] = (c, t, d, k) => {
  const RY = 600, OY = 764, OR = 128;
  h_cam(c, 1 + .025 * k.prog(t, 0, d), 0, 0, () => {
    k.rect(c, -200, -200, 1480, 2300, 0, h_C.cream);
    for (let i = 0; i < 9; i++) k.at(c, 850, 590, 1, i * k.TAU / 9 + t * .03, () => h_fill(c, [[0, 0], [1500, -210], [1500, 210]], '#FBE9C2'));
    // trestle
    for (let i = 0; i < 8; i++) { const x = -60 + i * 170; k.path(c, [[x, RY + 12], [x - 24, 1270]], 1, h_C.sand, 12); k.path(c, [[x + 30, RY + 12], [x + 54, 1270]], 1, h_C.sand, 12); k.path(c, [[x - 10, 840], [x + 160, 1050]], 1, h_C.sand, 7); }
    k.rect(c, -200, RY, 1480, 22, 0, h_C.dune, h_C.navy, 5);
    for (let i = 0; i < 26; i++) k.rect(c, -180 + i * 56, RY + 22, 26, 12, 0, h_C.navy);
    if (t > 13.3) { const lx = k.lerp(-330, 960, k.clamp((t - 13.4) / 2.55)); h_loco(c, k, lx, RY + 1.5 * Math.sin(t * 30), .92, lx / 46, t); }
    // steps
    const S = [[70, 300, 1130, h_C.teal, h_C.pine, h_C.mist], [370, 320, 930, h_C.yellow, h_C.amber, '#FFD866'], [690, 320, 730, h_C.red, h_C.wine, '#E8596A']];
    const up = i => k.prog(t, -.45 + i * .45, .3 + i * .45, k.back);
    k.rect(c, -200, 1262, 1480, 900, 0, h_C.navy);
    S.forEach(([x, w, y, a, b, l], i) => {
      const h = Math.max(0, (1270 - y) * up(i)); if (h < 2) return;
      const lit = Math.max(1 - k.clamp(Math.abs(t - (3.65 + i * .3)) * 4), 1 - k.clamp(Math.abs(t - (5.0 + i * .6)) * 3));
      k.rect(c, x, 1270 - h, w, h, 6, a, h_C.navy, 8);
      if (h > 40) { k.rect(c, x + w - 34, 1296 - h, 30, h - 30, 0, b); k.rect(c, x + 4, 1274 - h, w - 8, 24, 0, l); }
      if (lit > 0) k.alpha(c, lit * .6, () => k.rect(c, x, 1270 - h, w, h, 6, h_C.cream));
    });
    // step 1: winding road
    const wr = k.prog(t, 7.4, 8.2);
    if (wr > 0) {
      const pts = [[96, 1236], [140, 1184], [186, 1232], [234, 1184], [280, 1232], [318, 1190]];
      k.path(c, pts, wr, h_C.navy, 30, true); k.path(c, pts, wr, h_C.cream, 4, true);
      const m = h_mod((t - 8) * .35, 1) * 5, i = Math.min(4, Math.floor(m)), f = m - i, e = f * f * (3 - 2 * f);
      if (t > 8) k.rect(c, k.lerp(pts[i][0], pts[i + 1][0], f) - 14, k.lerp(pts[i][1], pts[i + 1][1], e) - 10, 28, 20, 6, h_C.red, h_C.cream, 4);
    }
    // step 2: crossroads
    const cr = k.prog(t, 9.0, 9.5, k.back);
    if (cr > 0) k.at(c, 514, 1120, cr, 0, () => {
      k.rect(c, -112, -28, 224, 56, 4, h_C.navy); k.rect(c, -28, -112, 56, 224, 4, h_C.navy);
      for (let i = 0; i < 3; i++) [-1, 1].forEach(q => { k.rect(c, q * (48 + i * 24) - 7, -2.5, 14, 5, 0, h_C.cream); k.rect(c, -2.5, q * (48 + i * 24) - 7, 5, 14, 0, h_C.cream); });
      k.rect(c, -24, 32, 24, 7, 0, h_C.red);
      const p = k.prog(t, 9.3, 9.9, k.out), g = 60 * k.prog(t, 10.3, 11.4);
      k.rect(c, -112 + g * 3.2, -24, 34, 20, 6, h_C.teal, h_C.cream, 4);
      k.rect(c, 3, 88 - 44 * p, 20, 32, 6, h_C.red, h_C.cream, 4);
    });
    // step 3: rails
    const rl = k.prog(t, 13.5, 14.1, k.back);
    if (rl > 0) k.at(c, 834, 1010, rl, 0, () => {
      for (let i = 0; i < 7; i++) k.rect(c, -66, -150 + i * 46, 132, 16, 3, h_C.navy);
      k.rect(c, -42, -172, 13, 340, 3, h_C.cream, h_C.navy, 4); k.rect(c, 29, -172, 13, 340, 3, h_C.cream, h_C.navy, 4);
      const f = Math.floor(t * 4) % 2;
      [-1, 1].forEach((q, i) => k.circle(c, q * 98, -120, 19, f === i ? h_C.yellow : h_C.wine, h_C.navy, 5));
    });
    // empty ranks
    const slot = (x, y, r, n, rot, a, label, la, gone) => {
      const p = k.prog(t, a, a + .4, k.back), g = 1 - k.prog(t, gone, gone + .2);
      if (p <= 0 || g <= 0) return;
      k.alpha(c, g * k.clamp(p * 2), () => k.at(c, x, y - 220 * (1 - p), 1, .03 * Math.sin(t * 2.4 + x), () => {
        h_poly(c, 0, 0, r, n, rot); c.fillStyle = '#FFFBF0'; c.fill();
        c.save(); c.setLineDash([22, 16]); c.lineDashOffset = -t * 30; c.strokeStyle = h_C.navy; c.lineWidth = 8; c.stroke(); c.restore();
        const lp = k.prog(t, la, la + .35, k.back); if (lp > .01) k.at(c, 0, 4, lp, 0, () => k.text(c, label, 0, 0, 120, h_C.red, { weight: 900 }));
      }));
    };
    slot(530, OY, OR - 2, 8, Math.PI / 8, 2.5, '8', 5.5, 9.05); slot(850, 590, 138, 48, 0, 3.1, '∞', 6.0, 13.6);
    // risk arrow
    const ra = k.prog(t, 1.1, 2.2), rg = 1 - k.prog(t, 10.2, 10.6);
    if (ra > 0 && rg > 0) k.alpha(c, rg, () => {
      const wg = Math.sin(t * 4), beat = h_bump(t, 5.4, 5.9) + h_bump(t, 6.1, 6.7);
      k.arrow(c, 110, 580, 660 + 8 * wg, 318 - 4 * wg, ra, h_C.red, 20 + 5 * beat);
      const rp = k.prog(t, 1.4, 1.8, k.back);
      if (rp > .01) k.at(c, 250, 362, rp * (1 + .08 * beat), -.03, () => k.text(c, 'RISK', 0, 0, 104, h_C.navy, { weight: 900 }));
    });
    // diamond: drops straight away, then flips to its warning on cue
    const dm = k.prog(t, .35, .85, k.in), pg = k.prog(t, .4, .75, k.out);
    if (pg > .02) h_post(c, k, 220, 1130 - 70 * pg, 1130, 22);
    const fp = k.prog(t, 7.15, 7.65), fx = Math.max(.04, Math.abs(Math.cos(Math.PI * fp)));
    const dY = k.lerp(330, 936, dm) - 34 * h_bump(t, -.1, .4) - 60 * h_bump(t, 7.1, 7.7);
    k.at(c, 220, dY, 1, .05 * Math.sin(t * 9) * (1 - dm) + .1 * h_shake(t, .85) + .08 * h_shake(t, 7.7), () => {
      c.save(); c.scale(fx, 1);
      h_face(c, k, 140, { ...h_Y, t: '', n: 4, rot: 0, noBolt: true });
      if (fp >= .5) h_arrowCurve(c, k, 140, h_C.navy);
      else { const lp = k.prog(t, 5.0, 5.35, k.back); if (lp > .01) k.at(c, 0, 4, lp, 0, () => k.text(c, '4', 0, 0, 120, h_C.red, { weight: 900 })); }
      c.restore();
    });
    if (t > .85 && t < 1.4) for (let i = 0; i < 6; i++) {
      const p = k.prog(t, .85, 1.4, k.out), q = i < 3 ? -1 : 1, j = i % 3;
      k.alpha(c, 1 - p, () => k.circle(c, 220 + q * (24 + (30 + j * 26) * p), 1122 - j * 16 * p, 9 + 8 * p, h_C.sand, h_C.navy, 4));
    }
    // octagon
    const oc = k.prog(t, 8.75, 9.12, k.in);
    if (t > 8.75) {
      h_post(c, k, 530, 860, 930, 22);
      k.at(c, 530, k.lerp(100, OY, oc), 1, .08 * h_shake(t, 9.12), () => {
        h_face(c, k, OR, h_Y);
        for (let i = 0; i < 8; i++) {
          const p = k.prog(t, 9.15 + i * .09, 9.27 + i * .09, k.linear), a = -Math.PI * .625 + i * Math.PI / 4, b = a + Math.PI / 4, q = OR + 2;
          if (p > 0) k.path(c, [[Math.cos(a) * q, Math.sin(a) * q], [Math.cos(b) * q, Math.sin(b) * q]], p, h_C.red, 14 + 9 * h_bump(t, 9.15 + i * .09, 9.5 + i * .09));
        }
      });
    }
    // the copy grows corners, then rolls
    if (t > 10.5) {
      const lift = k.prog(t, 10.55, 11.2, k.back), roll = k.prog(t, 13.0, 13.95), r = k.lerp(OR, 140, k.clamp(lift));
      const x = t < 13 ? k.lerp(530, 560, lift) : k.lerp(560, 850, roll);
      const y = t < 13 ? k.lerp(OY, 440, lift) + 6 * Math.sin(t * 3) * k.prog(t, 11.2, 11.6) * (1 - k.prog(t, 12.6, 13)) : k.lerp(440, 590, k.prog(t, 13.35, 13.95, k.in)) - 34 * h_bump(t, 13.95, 14.25);
      const rot = t < 13 ? -290 / 140 * k.prog(t, 10.7, 11.5) : (x - 850) / 140;
      const T = [11.4, 11.8, 12.2, 12.6], n = [8, 12, 16, 24, 64][T.filter(a => t >= a).length];
      const pop = T.reduce((s, a) => s + .1 * h_bump(t, a, a + .3), 1);
      k.at(c, x, y, pop, rot, () => {
        h_face(c, k, r, { ...h_Y, t: '', n, noBolt: true });
        if (n < 64) for (let i = 0; i < n; i++) { const a = Math.PI / n + i * k.TAU / n; k.circle(c, Math.cos(a) * r, Math.sin(a) * r, n > 16 ? 8 : 11, h_C.red, h_C.navy, 4); }
        const xp = k.prog(t, 12.8, 13.3);
        if (xp > 0) {
          k.path(c, [[-80, -80], [80, 80]], xp, h_C.navy, 22); k.path(c, [[80, -80], [-80, 80]], xp, h_C.navy, 22);
          k.alpha(c, xp, () => [-1, 1].forEach(q => k.text(c, 'R', q * 76, 2, 72, h_C.navy, { weight: 900 })));
        }
      });
    }
  });
};