const h_C = { cream: '#FBF3E0', creamD: '#E6D6B4', creamDD: '#C4AE80', green: '#7DB46C', greenL: '#A9CF97', greenD: '#4F8A4C', greenDD: '#2F5E3B', aqua: '#A8DADC', aquaL: '#CFEBE9', aquaD: '#6FB3BA', aquaDD: '#2F7480', sea: '#4A97A1', stone: '#D9C7A8', stoneL: '#E6D8BE', stoneD: '#BDA680', stoneDD: '#98805C', brick: '#C9785D', brickL: '#DB9479', brickD: '#9F5540', brickDD: '#6E3527', black: '#1F1D1C', blk1: '#383331', blk2: '#4A4441', blk3: '#6B6460', gold: '#FFB000', goldD: '#DB8A00', oil: '#7A4A22', oilL: '#B07A40' };
const h_D = [3.97, 5.32, 8.45, 9.45, 12.07, 7.95, 10.04, 7.07, 9.30];
const h_BT = { t: '#1F1D1C', hi: '#6B6460', ring: '#4A4441', lug: '#383331', groove: '#1F1D1C', top: '#6B6460', mid: '#4A4441', lo: '#383331', side: '#2A2725', rim: '#A8DADC', rimD: '#2F7480' };
const h_CT = { t: '#FBF3E0', hi: '#FFFFFF', ring: '#C4AE80', lug: '#E6D6B4', groove: '#B89F6C', top: '#FFFBF0', mid: '#FBF3E0', lo: '#E6D6B4', side: '#F5EACF', rim: '#A8DADC', rimD: '#2F7480' };
const h_sm = x => x * x * (3 - 2 * x);
const h_box = (c, x, y, w, h, f) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
const h_poly = (c, p, f) => { c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); c.fillStyle = f; c.fill(); };
const h_line = (c, p, col, w) => { if (p.length < 2) return; c.save(); c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.stroke(); c.restore(); };
const h_arc = (c, x, y, r, a, b, col, w, cap = 'round') => { c.save(); c.strokeStyle = col; c.lineWidth = w; c.lineCap = cap; c.beginPath(); c.arc(x, y, Math.max(0, r), a, b); c.stroke(); c.restore(); };
const h_clip = (c, path, fn, rule = 'nonzero') => { c.save(); c.beginPath(); path(); c.clip(rule); fn(); c.restore(); };
const h_cam = (c, k, x, y, z, r, fn) => { c.save(); c.translate(540, 960); c.rotate(r); c.scale(z, z); c.translate(-x, -y); fn(); c.restore(); };
const h_grain = (c, k, seed) => {
  c.save();
  for (let i = 0; i < 64; i++) {
    c.globalAlpha = i % 2 ? .3 : .12;
    c.fillStyle = i % 2 ? h_C.cream : h_C.brickDD;
    const s = 5 + k.rand(i + seed * 91) * 4;
    c.fillRect(k.rand(i * 3 + seed * 17) * 1080, k.rand(i * 5 + seed * 29 + 1) * 1920, s, s);
  }
  c.restore();
};
const h_label = (c, k, s, x, y, size, p, fg = h_C.cream, bg = h_C.brickDD) => {
  if (p <= 0.01) return;
  const w = s.length * size * .66 + size * 1.1, h = size * 1.5;
  k.at(c, x, y, p, 0, () => {
    k.rect(c, -w / 2 + 9, -h / 2 + 10, w, h, h * .3, h_C.stoneD);
    k.rect(c, -w / 2, -h / 2, w, h, h * .3, bg);
    k.text(c, s, 0, 3, size, fg, { maxW: w - size * .6 });
  });
};
const h_leaf = (c, k, x, y, L, r, f, v) => k.at(c, x, y, 1, r, () => {
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(L * .5, -L * .44, L, 0); c.quadraticCurveTo(L * .5, L * .44, 0, 0); c.fillStyle = f; c.fill();
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(L * .5, L * .44, L, 0); c.closePath(); c.fillStyle = v; c.fill();
});
const h_cloud = (c, k, x, y, s, f) => { k.ellipse(c, x, y, 170 * s, 52 * s, 0, f); k.circle(c, x - 60 * s, y - 40 * s, 62 * s, f); k.circle(c, x + 45 * s, y - 55 * s, 78 * s, f); };
const h_slide = (c, k, p, A, B) => {
  if (p <= 0) return A();
  if (p >= 1) return B();
  c.save(); c.translate(-1080 * p, 0); A(); c.restore();
  c.save(); c.translate(1080 * (1 - p), 0); h_clip(c, () => c.rect(0, 0, 1080, 1920), B); c.restore();
};
// side view wheel
const h_wheel = (c, k, x, y, R, a, o) => {
  o = Object.assign({ dep: .09, n: 22 }, o);
  const ri = R * (1 - o.dep), B = o.base || R, n = o.n;
  c.save(); c.translate(x, y);
  c.save(); c.rotate(a); c.fillStyle = o.lug; c.beginPath();
  for (let i = 0; i < n; i++) {
    const q = i / n * k.TAU, w = k.TAU / n * .31, r0 = ri * .96;
    c.moveTo(Math.cos(q - w * 1.15) * r0, Math.sin(q - w * 1.15) * r0);
    c.lineTo(Math.cos(q - w) * R, Math.sin(q - w) * R);
    c.lineTo(Math.cos(q + w) * R, Math.sin(q + w) * R);
    c.lineTo(Math.cos(q + w * 1.15) * r0, Math.sin(q + w * 1.15) * r0);
    c.closePath();
  }
  c.fill(); c.restore();
  k.circle(c, 0, 0, ri, o.t);
  h_arc(c, 0, 0, ri * .94, 0, k.TAU, o.ring, B * .022);
  if (o.band) { k.circle(c, 0, 0, B * .82, o.band); k.circle(c, 0, 0, B * .62, o.t); }
  else h_arc(c, 0, 0, (ri + B * .56) / 2, -1.45, -.35, o.hi, B * .045);
  k.circle(c, 0, 0, B * .56, o.rimD);
  c.save(); c.rotate(a);
  if (o.sp) {
    k.circle(c, 0, 0, B * .49, o.hole || h_C.brickDD);
    for (let i = 0; i < o.sp; i++) k.at(c, 0, 0, 1, i / o.sp * k.TAU, () => { k.rect(c, 0, -B * .04, B * .5, B * .08, 0, h_C.stone); h_box(c, 0, B * .012, B * .5, B * .028, h_C.stoneDD); });
  } else {
    k.circle(c, 0, 0, B * .49, o.rim);
    for (let i = 0; i < 5; i++) { const q = i / 5 * k.TAU; k.circle(c, Math.cos(q) * B * .31, Math.sin(q) * B * .31, B * .085, o.rimD); }
  }
  c.restore();
  k.circle(c, 0, 0, B * .15, o.rimD); k.circle(c, 0, 0, B * .095, h_C.stoneL);
  c.restore();
};
// projected three-quarter tire, tread moves down as ph grows
const h_tire3 = (c, k, cx, cy, R, W, yaw, ph, o) => {
  const ca = Math.cos(yaw), sa = Math.sin(yaw), D = R * 6;
  const P = (th, r, s) => { const f = r * Math.cos(th), z = -s * sa + f * ca, q = D / (D - z); return [cx + (s * ca + f * sa) * q, cy - r * Math.sin(th) * q]; };
  const ring = (r, s, f) => { const a = []; for (let i = 0; i < 48; i++) a.push(P(i / 48 * k.TAU, r, s)); h_poly(c, a, f); };
  const rr = s => R * (1 - .09 * Math.pow(Math.abs(2 * s / W), 3));
  for (let i = 0; i <= 10; i++) { const s = W / 2 - W * i / 10; ring(rr(s) * .965, s, o.groove); }
  const n = 16, pit = k.TAU / n, ribs = [[-.5, -.28], [-.23, -.02], [.02, .23], [.28, .5]];
  for (let j = 3; j >= 0; j--) for (let i = 0; i < n; i++) {
    const s0 = ribs[j][0] * W, s1 = ribs[j][1] * W, sk = s => Math.abs(s / W) * .34;
    const th = (((i + (j % 2) * .5) * pit - ph) % k.TAU + k.TAU + Math.PI) % k.TAU - Math.PI;
    if (Math.abs(th) > 1.62) continue;
    const e = th + pit * .7;
    for (const q of [th, e]) h_poly(c, [P(q + sk(s0), rr(s0), s0), P(q + sk(s1), rr(s1), s1), P(q + sk(s1), rr(s1) * .95, s1), P(q + sk(s0), rr(s0) * .95, s0)], o.lo);
    h_poly(c, [P(th + sk(s0), rr(s0), s0), P(th + sk(s1), rr(s1), s1), P(e + sk(s1), rr(s1), s1), P(e + sk(s0), rr(s0), s0)], th > .55 ? o.top : th > -.6 ? o.mid : o.lo);
  }
  const S = -W / 2;
  ring(R * .92, S, o.ring); ring(R * .89, S * 1.03, o.side);
  if (o.band) { ring(R * .82, S * 1.04, o.band); ring(R * .62, S * 1.04, o.side); }
  else { const a = []; for (let i = 0; i <= 12; i++) a.push(P(.5 + i * .11, R * .73, S * 1.03)); h_line(c, a, o.top, R * .045); }
  ring(R * .56, S * 1.02, o.rimD); ring(R * .49, S * .94, o.rim);
  for (let i = 0; i < 5; i++) { const p = P(i / 5 * k.TAU - ph, R * .31, S * .94); k.ellipse(c, p[0], p[1], R * .085 * Math.max(.25, sa), R * .085, 0, o.rimD); }
  ring(R * .15, S * .96, o.rimD); ring(R * .09, S, h_C.stoneL);
};
const h_disc = (c, k, kind, x, y, R, a) => {
  if (kind === 'cream') h_wheel(c, k, x, y, R, a, h_CT);
  else if (kind === 'black') h_wheel(c, k, x, y, R, a, h_BT);
  else if (kind === 'roller') {
    k.circle(c, x, y, R, h_C.aquaDD); k.circle(c, x, y, R * .95, h_C.aquaD); k.circle(c, x, y, R * .72, h_C.aqua); k.circle(c, x, y, R * .3, h_C.aquaDD); k.circle(c, x, y, R * .2, h_C.stone);
    for (let i = 0; i < 6; i++) k.circle(c, x + Math.cos(a + i * 1.0472) * R * .52, y + Math.sin(a + i * 1.0472) * R * .52, R * .075, h_C.aquaDD);
  } else {
    k.circle(c, x, y, R, h_C.goldD); k.circle(c, x, y, R * .9, h_C.creamD); k.circle(c, x, y, R * .84, h_C.gold);
    for (let i = 0; i < 3; i++) h_arc(c, x, y, R * (.25 + i * .19), a + i * 2, a + i * 2 + 1.7, h_C.goldD, R * .05);
  }
};
const h_roll = (c, k, p, kind, next) => {
  if (p <= 0) return;
  const R = 1160, x = k.lerp(-R - 20, 1080 + R + 20, p);
  if (x > 0) h_clip(c, () => c.rect(0, 0, x, 1920), next);
  if (p < 1) h_disc(c, k, kind, x, 960, R, x / R);
};
const h_end = (c, t, d, k, idx, kind) => h_roll(c, k, k.prog(t, d - .65, d, h_sm), kind, () => window.SCENES[idx](c, 0, h_D[idx], k));
const h_pave = (c, k, yh, H, sc, cols, joint, w = 560) => {
  h_box(c, -400, yh, 1880, 2320 - yh, joint);
  const st = .42;
  for (let j = Math.floor((.6 - sc) / st); ; j++) {
    const b0 = j * st + sc; if (b0 > 6) break;
    const z0 = Math.max(.5, b0), z1 = b0 + st; if (z1 <= .56) continue;
    const y0 = yh + H / z0, y1 = yh + H / z1, off = (j & 1) * .5, M = Math.ceil(900 * z1 / w) + 1;
    for (let m = -M; m <= M; m++) {
      const a = (m + off) * w + 10, b = (m + off + 1) * w - 10;
      h_poly(c, [[540 + a / z0, y0 - 6], [540 + b / z0, y0 - 6], [540 + b / z1, y1], [540 + a / z1, y1]], cols[Math.floor(k.rand(j * 31 + m * 7) * cols.length)]);
    }
  }
};
const h_boards = (c, k, y, a, b, line) => {
  h_box(c, -400, y, 1880, 2320 - y, a);
  for (let i = -9; i < 10; i++) {
    if (i & 1) h_poly(c, [[540 + i * 130, y], [540 + (i + 1) * 130, y], [540 + (i + 1) * 340, 2320], [540 + i * 340, 2320]], b);
    h_line(c, [[540 + i * 130, y], [540 + i * 340, 2320]], line, 9);
  }
};
const h_house = (c, k, x, y, w, h, wall, wallD, roof, cols, rows) => {
  h_box(c, x + 10, y - h + 8, w, h - 8, wallD); h_box(c, x, y - h, w, h, wall);
  h_poly(c, [[x - 24, y - h + 12], [x + w * .16, y - h - 78], [x + w * .84, y - h - 78], [x + w + 24, y - h + 12]], roof);
  h_box(c, x - 24, y - h + 4, w + 48, 18, wallD);
  const cw = w / cols, rh = (h - 60) / rows;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const X = x + cw * (i + .5), Y = y - h + 52 + j * rh, ww = cw * .42, hh = rh * .6;
    if (j === rows - 1 && i === 0) { k.rect(c, X - ww * .55, Y, ww * 1.1, y - Y, [ww * .5, ww * .5, 0, 0], h_C.greenDD); continue; }
    h_box(c, X - ww / 2 - 8, Y - 8, ww + 16, hh + 16, h_C.cream); h_box(c, X - ww / 2, Y, ww, hh, h_C.aquaD); h_poly(c, [[X - ww / 2, Y], [X + ww / 2, Y], [X - ww / 2, Y + hh * .7]], h_C.aqua);
    h_box(c, X - ww / 2 - 14, Y + hh + 6, ww + 28, 14, h_C.green);
  }
};
const h_street = (c, k, t, o = {}) => {
  const s = o.s ?? 1;
  h_cam(c, k, 540, 960, 1.01 + Math.max(0, t) * .006, 0, () => {
    h_box(c, -400, -400, 1880, 1500, '#BFE5E4');
    k.circle(c, 960, 120, 150, '#FFE3A0'); k.circle(c, 960, 120, 112, h_C.gold);
    h_cloud(c, k, 170 + t * 7, 170, 1.15, h_C.cream); h_cloud(c, k, 680 + t * 5, 120, .7, '#E4F4F1');
    k.ellipse(c, 540, 905, 430, 190, 0, h_C.greenL); k.ellipse(c, 640, 930, 260, 150, 0, h_C.green);
    h_box(c, -400, 890, 1880, 120, h_C.stoneL);
    h_pave(c, k, 800, 1000, t * 1.4, [h_C.stone, h_C.stoneL, '#CDB994'], h_C.stoneD);
    h_house(c, k, 205, 1000, 190, 400, h_C.brickL, h_C.brickD, h_C.brickDD, 2, 3);
    h_house(c, k, 700, 1000, 180, 380, h_C.brickL, h_C.brickD, h_C.aquaDD, 2, 3);
    h_house(c, k, -210, 1120, 450, 560, h_C.brick, h_C.brickD, h_C.aquaDD, 3, 3);
    h_house(c, k, 850, 1120, 450, 550, h_C.brick, h_C.brickD, h_C.brickDD, 3, 3);
    const R = 445 * s, gy = 800 + 565 * s, hop = Math.sin(k.clamp((t - 1.55) / .4) * Math.PI) * 20, cy = gy - R - hop;
    h_poly(c, [[540 - 330 * s, gy + 34 * s], [540 + 300 * s, gy + 34 * s], [540 + 120 * s, gy + 120 * s], [540 - 620 * s, gy + 130 * s], [540 - 720 * s, gy + 60 * s]], h_C.stoneDD);
    const ph = t * 2.6 + .1;
    h_tire3(c, k, 540, cy, R, R * .92, .42, ph, h_BT);
    const wp = k.prog(t, 2.4, 3.15, h_sm);
    if (wp > 0) h_clip(c, () => {
      const y = k.lerp(420, 1440, wp); c.moveTo(-50, 300); c.lineTo(1130, 300);
      for (let i = 0; i <= 24; i++) c.lineTo(1130 - i * 50, y + Math.sin(i * 1.3 + t * 5) * 22);
      c.closePath();
    }, () => h_tire3(c, k, 540, cy, R, R * .92, .42, ph, h_CT));
    if (t > 2.9) for (let i = 0; i < 8; i++) {
      const q = t - 2.9 - i * .03, sd = i % 2 ? 1 : -1;
      if (q > 0) k.circle(c, 540 + sd * (330 + q * (170 + 50 * i)), 860 + (i >> 1) * 70 - q * 520 + q * q * 900, 30 - i * 1.6, h_C.cream);
    }
    for (let i = 0; i < 5; i++) {
      const w = Math.sin(t * 1.7 + i) * .06;
      h_leaf(c, k, -20 + i * 16, 1960, 330 - i * 20, -1.75 + i * .33 + w, i % 2 ? h_C.green : h_C.greenD, h_C.greenDD);
      h_leaf(c, k, 1100 - i * 16, 1970, 330 - i * 24, -1.4 - i * .33 + w, i % 2 ? h_C.greenD : h_C.green, h_C.greenDD);
    }
  });
};
const h_grove = (c, k, t) => {
  h_box(c, -400, -400, 1880, 2720, '#DCEFC9');
  k.circle(c, 850, 300, 175, '#F8EDB4'); k.circle(c, 850, 300, 120, h_C.gold);
  for (let i = 0; i < 3; i++) h_poly(c, [[760 + i * 90, 380], [820 + i * 90, 380], [560 + i * 330, 1300], [380 + i * 330, 1300]], '#EEF5CC');
  for (let i = 0; i < 9; i++) h_box(c, -330 + i * 205, -400, 66, 1620, h_C.greenL);
  k.ellipse(c, 540, 1420, 1250, 330, 0, '#93C37E');
  for (let i = 0; i < 4; i++) {
    const x = -260 + i * 420 + (i > 1 ? 90 : 0);
    h_poly(c, [[x, -400], [x + 130, -400], [x + 140, 1200], [x + 175, 1290], [x - 45, 1290], [x - 8, 1200]], h_C.green);
    h_box(c, x + 92, -400, 38, 1610, h_C.greenD);
    h_line(c, [[x + 16, 760], [x + 112, 850]], h_C.cream, 14);
    k.rect(c, x + 74, 890, 70, 60, 14, h_C.brick);
  }
  k.ellipse(c, 640, 1840, 1300, 480, 0, h_C.greenD); k.ellipse(c, 400, 2150, 1300, 470, 0, h_C.greenDD);
  for (let i = 0; i < 12; i++) h_leaf(c, k, k.rand(i + 3) * 1250 - 80, 1440 + k.rand(i + 40) * 480, 120 + k.rand(i) * 70, k.rand(i + 9) * 6, i % 3 ? h_C.green : h_C.creamDD, i % 3 ? '#639C58' : h_C.stoneDD);
  for (let i = 0; i < 15; i++) h_leaf(c, k, -120 + i * 95, -60 + (i % 3) * 40, 300 + (i % 4) * 35, 1.2 + (i % 5) * .22 + Math.sin(t * 1.5 + i) * .06, i % 2 ? h_C.green : h_C.greenD, i % 2 ? h_C.greenD : h_C.greenDD);
};
const h_mound = (c, k, x, y, w, h, t = 0) => {
  const p = [], n = 24;
  for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1; p.push([x + u * w / 2, y - h * Math.pow(Math.cos(u * 1.5708), 1.25) - k.rand(i + 5) * h * .05]); }
  h_poly(c, p, h_C.black);
  h_poly(c, [[x + w * .03, y - h * .88], [x + w * .2, y - h * .55], [x + w * .33, y - h * .2], [x + w * .12, y - h * .36]], h_C.blk2);
  h_poly(c, [[x - w * .1, y - h * .7], [x - w * .04, y - h * .4], [x - w * .24, y - h * .12], [x - w * .27, y - h * .28]], h_C.blk1);
  for (let i = 0; i < 4; i++) { const q = (t * .8 + i / 4) % 1, sd = i % 2 ? 1 : -1; k.circle(c, x + sd * q * w * .42, y - h * Math.pow(Math.cos(q * 1.32), 1.25) - 8, 17, h_C.blk2); }
};
const h_stream = (c, k, x, y0, y1, w, t) => {
  if (y1 <= y0 + 4) return;
  const L = [], R = [], n = 12;
  for (let i = 0; i <= n; i++) { const u = i / n, y = k.lerp(y0, y1, u), g = w * (.5 + u * .22) + Math.sin(u * 9 - t * 14) * w * .09; L.push([x - g, y]); R.unshift([x + g, y]); }
  h_poly(c, L.concat(R), h_C.black);
  for (let i = 0; i < 4; i++) { const u = (t * 1.6 + i / 4) % 1; k.ellipse(c, x + (i % 2 ? .2 : -.2) * w, k.lerp(y0, y1, u), w * .1, Math.min(34, (y1 - y0) * .12), 0, h_C.blk2); }
};
const h_hall = (c, k, t) => {
  h_box(c, -400, -400, 1880, 2720, h_C.aquaL);
  for (let i = 0; i < 5; i++) {
    const x = -290 + i * 350;
    k.rect(c, x - 14, 90, 248, 850, [124, 124, 0, 0], h_C.aquaD); k.rect(c, x, 106, 220, 822, [110, 110, 0, 0], '#FFF2CC');
    k.ellipse(c, x + 90, 900, 110, 170, 0, h_C.greenL);
    h_box(c, x, 906, 220, 40, h_C.aquaD); h_box(c, x + 100, 100, 18, 830, h_C.aquaD); h_box(c, x, 370, 220, 18, h_C.aquaD); h_box(c, x, 640, 220, 18, h_C.aquaD);
  }
  h_box(c, -400, 30, 1880, 46, h_C.aquaD); h_box(c, -400, 76, 1880, 14, h_C.aquaDD);
  h_box(c, -400, 990, 1880, 100, h_C.aqua);
  h_pave(c, k, 900, 1000, .2, [h_C.stone, h_C.stoneL], h_C.stoneD);
  h_box(c, -400, 990, 1880, 90, h_C.aqua);
};
// sheet strokes: cream base with black share m
const h_sheet = (c, path, lw, m, off) => {
  c.save(); c.lineJoin = 'round';
  c.beginPath(); path(); c.strokeStyle = h_C.creamDD; c.lineWidth = lw + 14; c.stroke();
  c.beginPath(); path(); c.strokeStyle = h_C.cream; c.lineWidth = lw; c.stroke();
  if (m > .01) {
    c.strokeStyle = h_C.black;
    if (m < .97) { c.setLineDash([170 * m, 170 * (1 - m)]); c.lineDashOffset = -off; }
    c.lineWidth = lw * Math.min(1, .35 + m * .8); c.beginPath(); path(); c.stroke();
    if (m > .8) { c.setLineDash([60, 200]); c.lineDashOffset = -off; c.strokeStyle = h_C.blk3; c.lineWidth = 12; c.beginPath(); path(); c.stroke(); }
  }
  c.restore();
};
const h_garage = (c, k, t, door) => {
  h_box(c, -400, -400, 1880, 1640, h_C.brick);
  for (let j = 0; j < 15; j++) { h_box(c, -400, -380 + j * 110, 1880, 10, '#B26650'); for (let i = 0; i < 9; i++) h_box(c, -400 + i * 230 + (j % 2) * 115, -380 + j * 110, 10, 110, '#B26650'); }
  for (let i = 0; i < 6; i++) h_box(c, -300 + i * 300 + (i % 2) * 115, -260 + ((i * 5) % 9) * 110, 210, 90, h_C.brickL);
  h_box(c, door - 34, 250, 900, 960, h_C.brickDD); h_box(c, door, 285, 860, 920, h_C.aquaL);
  k.circle(c, door + 150, 420, 80, h_C.gold); k.ellipse(c, door + 260, 900, 420, 190, 0, h_C.greenL); k.ellipse(c, door + 60, 1010, 260, 170, 0, h_C.green);
  h_poly(c, [[door + 130, 860], [door + 170, 860], [door + 460, 1210], [door - 10, 1210]], h_C.stoneL);
  h_box(c, -400, 330, 560, 26, h_C.brickDD);
  k.rect(c, -20, 220, 90, 110, 12, h_C.aquaDD); k.rect(c, 90, 260, 60, 70, 10, h_C.stone);
  h_boards(c, k, 1200, '#A08660', '#8D744F', '#735C3C');
  h_poly(c, [[door - 40, 1200], [door + 460, 1200], [door + 420, 1700], [door - 420, 1700]], '#C0A270');
  k.rect(c, 40, 1700, 330, 150, 18, h_C.aquaDD); k.rect(c, 40, 1700, 330, 46, 18, h_C.aquaD); h_arc(c, 205, 1700, 62, Math.PI, k.TAU, h_C.stone, 20);
  k.at(c, 690, 1770, 1, -.25, () => { k.rect(c, 0, -20, 260, 40, 12, h_C.stoneL); k.circle(c, 270, 0, 54, h_C.stoneL); k.rect(c, 268, -20, 70, 40, 0, '#8D744F'); });
};
const h_car = (c, k, x, y, spin, bob) => {
  c.save(); c.translate(x, y);
  k.ellipse(c, 0, 12, 540, 38, 0, '#6B5435');
  c.save(); c.translate(0, bob);
  k.rect(c, -420, -285, 850, 54, 16, h_C.brickDD);
  h_poly(c, [[-430, -520], [-370, -560], [-330, -390], [-130, -390], [-110, -520], [-60, -540], [-20, -390], [70, -390], [80, -500], [120, -500], [130, -430], [400, -400], [420, -260], [-420, -260]], '#23606B');
  h_poly(c, [[-440, -530], [-380, -570], [-340, -400], [-140, -400], [-120, -530], [-70, -550], [-30, -400], [60, -400], [70, -510], [110, -510], [120, -440], [390, -410], [410, -275], [-430, -275]], h_C.aquaDD);
  k.rect(c, -335, -450, 200, 66, 24, h_C.creamD); k.rect(c, -25, -440, 90, 56, 22, h_C.creamD);
  for (let i = 0; i < 4; i++) h_box(c, 190 + i * 46, -385, 16, 84, h_C.aquaD);
  h_line(c, [[95, -490], [20, -590]], h_C.brickDD, 14); k.ellipse(c, 14, -596, 20, 72, -.65, null, h_C.stone, 14);
  k.circle(c, 425, -385, 46, h_C.stoneDD); k.ellipse(c, 446, -385, 22, 44, 0, h_C.cream);
  c.restore();
  for (const X of [-300, 300]) { h_wheel(c, k, X, -190, 190, spin, Object.assign({}, h_CT, { sp: 10, n: 18, dep: .08, rimD: h_C.greenDD })); h_arc(c, X, -190 + bob, 222, 3.5, 5.9, '#23606B', 40); }
  c.restore();
};
const h_star = (c, k, x, y, r, a) => { if (r <= 1) return; const p = []; for (let i = 0; i < 8; i++) { const q = i / 8 * k.TAU + a, R = i % 2 ? r * .3 : r; p.push([x + Math.cos(q) * R, y + Math.sin(q) * R]); } h_poly(c, p, h_C.gold); };
const h_cluster = (c, k, x, y, s, a) => k.at(c, x, y, s, a, () => {
  const q = [[0, 0, 50], [-54, -24, 40], [50, -34, 42], [34, 46, 42], [-34, 48, 38], [2, -62, 34], [82, 12, 28]];
  q.forEach(p => k.circle(c, p[0], p[1], p[2], h_C.black));
  q.forEach(p => k.circle(c, p[0] + p[2] * .22, p[1] - p[2] * .28, p[2] * .34, h_C.blk3));
});
const h_seaside = (c, k, t) => {
  h_box(c, -400, -400, 1880, 1000, h_C.aquaL);
  h_cloud(c, k, 160 + t * 8, 340, 1, h_C.cream); h_cloud(c, k, 930 + t * 6, 400, .8, h_C.cream);
  h_box(c, -400, 540, 1880, 480, h_C.sea);
  for (let i = 0; i < 14; i++) k.rect(c, ((i * 263 + t * (24 + i % 3 * 14)) % 1500) - 260, 565 + (i % 7) * 55, 150 + (i % 4) * 40, 14, 7, i % 3 ? h_C.aquaD : h_C.aqua);
  h_poly(c, [[930, 520], [1010, 520], [990, 552], [945, 552]], h_C.brick); h_poly(c, [[968, 400], [968, 510], [1030, 510]], h_C.cream);
  h_box(c, -400, 960, 1880, 80, h_C.stoneL);
  for (let i = 0; i < 9; i++) h_box(c, -300 + i * 190, 800, 22, 170, h_C.cream);
  h_box(c, -400, 790, 1880, 22, h_C.cream); h_box(c, -400, 880, 1880, 16, h_C.cream);
  h_box(c, -400, 1040, 1880, 1280, h_C.stoneD); h_box(c, -400, 1040, 1880, 26, h_C.stoneDD);
  for (let i = -2; i < 4; i++) h_poly(c, [[270 + i * 270, 1066], [294 + i * 270, 1066], [200 + i * 560, 2320], [120 + i * 560, 2320]], h_C.cream);
  h_poly(c, [[-400, 1480], [1480, 1400], [1480, 1540], [-400, 1640]], '#AB9470');
  k.ellipse(c, 700, 1760, 330, 84, 0, h_C.sea); k.ellipse(c, 690, 1752, 290, 64, 0, h_C.aquaD);
  for (let i = 0; i < 3; i++) k.rect(c, 520 + i * 90 + Math.sin(t * 2 + i) * 30, 1722 + i * 24, 150, 14, 7, h_C.aqua);
  for (let i = 0; i < 9; i++) k.ellipse(c, k.rand(i + 70) * 1080, 1530 + k.rand(i + 80) * 380, 26, 16, 0, h_C.stoneDD);
};
const h_ray = (c, k, x1, y1, x2, y2, p, t) => {
  if (p <= 0) return;
  k.path(c, [[x1, y1], [x2, y2]], p, h_C.goldD, 44); k.path(c, [[x1, y1], [x2, y2]], p, h_C.gold, 28);
  const u = (t * 1.3) % 1 * p, q = k.clamp(u + .12, 0, p);
  h_line(c, [[k.lerp(x1, x2, u), k.lerp(y1, y2, u)], [k.lerp(x1, x2, q), k.lerp(y1, y2, q)]], '#FFE3A0', 12);
};
const h_drive = (c, k, t) => {
  h_box(c, -400, -400, 1880, 1500, '#CDEBEA');
  k.circle(c, 150, 130, 95, h_C.gold); h_cloud(c, k, 560 + t * 6, 150, .8, h_C.cream);
  h_poly(c, [[620, 330], [760, 130], [1380, 130], [1480, 330]], h_C.brickD); h_box(c, 680, 320, 800, 600, h_C.creamD); h_box(c, 770, 400, 170, 200, h_C.aquaDD);
  for (let i = 0; i < 9; i++) k.circle(c, -260 + i * 200, 900, 190, i % 2 ? h_C.green : h_C.greenD);
  h_box(c, -400, 930, 1880, 200, h_C.green);
  h_pave(c, k, 760, 1000, .1, [h_C.stoneL, h_C.stone], h_C.stoneD, 700);
  h_poly(c, [[-400, 1080], [20, 1080], [-160, 2320], [-400, 2320]], h_C.greenD); h_poly(c, [[1080, 1080], [1480, 1080], [1480, 2320], [1250, 2320]], h_C.greenD);
  h_line(c, Array.from({ length: 34 }, (_, i) => [-60 + i * 38, 1800 + Math.sin(i * .42) * 66]), h_C.greenDD, 32);
  h_line(c, Array.from({ length: 34 }, (_, i) => [-60 + i * 38, 1792 + Math.sin(i * .42) * 66]), h_C.greenD, 14);
  k.ellipse(c, 560, 1560, 330, 56, 0, h_C.aquaD); k.ellipse(c, 560, 1552, 300, 42, 0, h_C.aqua);
  for (let i = 0; i < 7; i++) k.circle(c, 330 + i * 76, 1550 + Math.sin(i * 2 + t * 2) * 14, 24 + (i % 3) * 9, h_C.cream);
};
const h_store = (c, k, sx) => {
  h_box(c, -400, -400, 1880, 1700, '#BB705A');
  const cols = [h_C.stone, h_C.aqua, h_C.green, h_C.creamD, h_C.aquaD];
  for (let j = 0; j < 5; j++) {
    const y = 90 + j * 290, w = 250, f = Math.floor((sx - 420) / w);
    for (let i = f; i < f + 9; i++) {
      const x = i * w - sx, r = Math.floor(k.rand(i * 13 + j * 57) * 4), col = cols[Math.floor(k.rand(i * 7 + j * 23) * 5)];
      if (r === 0) { k.rect(c, x + 14, y - 170, 205, 170, 8, col); h_box(c, x + 14, y - 96, 205, 20, h_C.stoneDD); }
      else if (r === 1) { k.rect(c, x + 30, y - 190, 80, 190, 22, col); k.rect(c, x + 126, y - 140, 80, 140, 22, h_C.stoneL); h_box(c, x + 40, y - 206, 60, 24, h_C.brickDD); }
      else if (r === 2) { k.rect(c, x + 20, y - 150, 195, 150, [80, 80, 20, 20], h_C.creamD); k.rect(c, x + 90, y - 184, 54, 44, 10, h_C.creamDD); }
      else { k.rect(c, x + 20, y - 90, 200, 90, 6, col); k.rect(c, x + 44, y - 172, 150, 78, 6, h_C.stone); }
      if (i % 3 === 0) h_box(c, x - 14, -400, 28, 1700, h_C.brickDD);
    }
    h_box(c, -400, y, 1880, 30, h_C.brickDD); h_box(c, -400, y, 1880, 12, h_C.brickL);
  }
  h_box(c, -400, 1250, 1880, 1070, '#B69A6E');
  for (let j = 0; j < 5; j++) { const y = 1250 + j * 60 + j * j * 26; h_box(c, -400, y, 1880, 12, '#8D744F'); for (let i = 0; i < 6; i++) { const X = ((i * 400 + (j % 2) * 200 - sx) % 2400 + 2400) % 2400 - 500; h_box(c, X, y, 12, 60 + j * 52, '#8D744F'); } }
  h_poly(c, [[-400, 1420], [500, 1250], [820, 1250], [100, 1920], [-400, 1920]], '#C9AF82');
};
// tip at origin, body runs along +x
const h_crayon = (c, k, len, w, col, dk, hl = '#FFE09A') => {
  len = Math.max(len, w * 1.25);
  h_poly(c, [[0, -.15 * w], [0, .15 * w], [.55 * w, .4 * w], [.75 * w, .4 * w], [.75 * w, -.4 * w], [.55 * w, -.4 * w]], col);
  h_poly(c, [[0, .04 * w], [0, .15 * w], [.55 * w, .4 * w], [.75 * w, .4 * w], [.75 * w, .16 * w], [.55 * w, .16 * w]], dk);
  k.rect(c, .7 * w, -w / 2, len - .7 * w, w, w * .07, col);
  h_box(c, .7 * w, .2 * w, len - .74 * w, .28 * w, dk);
  h_box(c, .78 * w, -.36 * w, Math.max(0, len - .9 * w), .1 * w, hl);
  h_box(c, .86 * w, -w / 2, .12 * w, w, h_C.brickDD); h_box(c, len - .2 * w, -w / 2, .1 * w, w, h_C.brickDD);
};
const h_desk = (c, k, t) => {
  h_box(c, -400, -400, 1880, 2720, h_C.cream);
  h_poly(c, [[-400, 260], [560, -400], [1000, -400], [-400, 620]], '#FFEBB8'); h_poly(c, [[-400, 1000], [1480, -260], [1480, 180], [-400, 1440]], '#FFEBB8');
  k.path(c, [[60, 420], [60, 290], [150, 190], [245, 290], [245, 420], [60, 420]], 1, h_C.brick, 18);
  k.path(c, [[850, 330], [900, 250], [930, 340], [975, 240], [1010, 350], [850, 330]], 1, h_C.green, 22, true); k.path(c, [[930, 350], [930, 450]], 1, h_C.brickD, 20);
  k.path(c, [[40, 860], [110, 800], [180, 870], [250, 800]], 1, h_C.aquaD, 20, true);
  h_poly(c, [[-400, 1720], [1480, 1640], [1480, 2320], [-400, 2320]], h_C.creamDD); h_poly(c, [[-400, 1750], [1480, 1670], [1480, 2320], [-400, 2320]], h_C.brick);
  for (let i = 0; i < 3; i++) h_poly(c, [[-400, 1810 + i * 70], [1480, 1730 + i * 70], [1480, 1742 + i * 70], [-400, 1822 + i * 70]], h_C.brickD);
  k.at(c, 640, 1600, 1, .12, () => h_crayon(c, k, 420, 110, h_C.aquaD, h_C.aquaDD, h_C.aqua));
  k.at(c, 60, 1800, 1, -.08, () => h_crayon(c, k, 480, 116, h_C.green, h_C.greenD, h_C.greenL));
};
const h_rd = u => [500 + 250 * Math.sin(u * 5.4 + .3) * (1 - .6 * u) + 60 * u, 1500 - 950 * u, 130 - 112 * u];
const h_ribbon = (c, u0, u1, s, f, dx = 0) => { const L = [], R = []; for (let i = 0; i <= 44; i++) { const p = h_rd(u0 + (u1 - u0) * i / 44); L.push([p[0] - p[2] * s + dx, p[1]]); R.unshift([p[0] + p[2] * s + dx, p[1]]); } h_poly(c, L.concat(R), f); };
const h_land = (c, k, t) => {
  h_box(c, -400, -400, 1880, 1100, '#BFE5E4'); k.circle(c, 820, 270, 150, '#FFE3A0'); k.circle(c, 820, 270, 112, h_C.gold);
  h_cloud(c, k, 230 + t * 8, 300, 1.1, h_C.cream);
  k.ellipse(c, 150, 680, 620, 210, 0, h_C.greenL); k.ellipse(c, 960, 690, 600, 190, 0, '#93C37E');
  h_box(c, -400, 550, 1880, 1770, h_C.green); k.ellipse(c, 1050, 1150, 520, 260, 0, '#93C37E'); k.ellipse(c, 20, 1420, 480, 260, 0, h_C.greenD);
  h_ribbon(c, -.48, 1, 1.14, h_C.stoneDD, 8); h_ribbon(c, -.48, 1, 1, h_C.stoneL);
  for (let i = 0; i < 12; i++) h_ribbon(c, -.46 + i * .12, -.4 + i * .12, .09, h_C.brick);
  for (let i = 0; i < 6; i++) { const x = i % 2 ? 900 + i * 20 : 90 + i * 22, y = 700 + i * 130, s = .6 + i * .14; h_box(c, x - 12 * s, y, 24 * s, 100 * s, h_C.brickDD); k.circle(c, x, y - 30 * s, 84 * s, h_C.greenDD); k.circle(c, x + 18 * s, y - 50 * s, 56 * s, h_C.greenD); }
  for (let i = 0; i < 9; i++) h_leaf(c, k, i * 140 - 30, 1980, 260, -1.9 + (i % 4) * .25 + Math.sin(t * 2 + i) * .06, i % 2 ? h_C.greenD : h_C.greenDD, h_C.greenDD);
};

window.SCENES = [
  // 1
  (c, t, d, k) => {
    h_street(c, k, t);
    k.text(c, 'Why are car', 540, 294, 106, h_C.brickDD, { stroke: h_C.cream, lw: 18 });
    k.text(c, 'tires black?', 540, 390, 106, h_C.brickDD, { stroke: h_C.cream, lw: 18 });
    h_grain(c, k, 1); h_end(c, t, d, k, 1, 'cream');
  },
  // 2
  (c, t, d, k) => {
    const z = k.prog(t, 1.95, 2.4), tilt = k.prog(t, 3.45, 4.15), ry = k.lerp(80, 290, tilt);
    h_cam(c, k, k.lerp(540 + t * 10, 600, z), k.lerp(960, 1233, z), k.lerp(1.02 + t * .02, 1.5, z), 0, () => {
      h_grove(c, k, t);
      h_poly(c, [[-160, -400], [490, -400], [505, 900], [560, 1330], [680, 1480], [-300, 1480], [-170, 1200]], '#234A30');
      h_poly(c, [[-160, -400], [470, -400], [485, 900], [535, 1330], [640, 1465], [-300, 1465], [-170, 1200]], h_C.greenDD);
      h_poly(c, [[340, -400], [440, -400], [455, 900], [500, 1330], [400, 1330], [365, 900]], h_C.greenD);
      for (let i = 0; i < 6; i++) h_line(c, [[20 + (i % 3) * 120, 130 + i * 190], [50 + (i % 3) * 120, 230 + i * 190]], '#234A30', 16);
      h_line(c, [[-60, 440], [470, 850]], '#1F442B', 78); h_line(c, [[-60, 440], [470, 850]], h_C.creamDD, 54); h_line(c, [[-60, 434], [470, 844]], h_C.cream, 38);
      for (let i = 0; i < 5; i++) { const u = (t * .45 + i / 5) % 1; k.ellipse(c, -60 + 530 * u, 440 + 410 * u, 38, 25, .66, '#FFFFFF'); }
      h_poly(c, [[440, 820], [620, 850], [612, 888], [440, 900]], h_C.stoneDD); h_line(c, [[466, 846], [596, 862]], h_C.cream, 24);
      const im = .4, per = .75, ph = ((t - im) % per + per) % per, X = 610, Y = 1130;
      if (tilt < .1) {
        const hang = k.clamp(ph / .35), fall = k.clamp((ph - .4) / .35);
        const dy = k.lerp(884, Y, fall * fall);
        k.ellipse(c, 604, dy + hang * 12, 20 * hang + 2, (26 + fall * 14) * hang + 2, 0, h_C.cream);
      }
      k.ellipse(c, 640, 1480, 330, 60, 0, h_C.greenDD);
      const H = 350 * (1 - tilt);
      if (H > 5) {
        h_poly(c, [[X - 318, Y], [X + 318, Y], [X + 235, Y + H], [X - 235, Y + H]], h_C.brick); k.ellipse(c, X, Y + H, 235, 48 * (1 - tilt), 0, h_C.brick);
        h_poly(c, [[X + 120, Y], [X + 318, Y], [X + 235, Y + H], [X + 90, Y + H + 40 * (1 - tilt)]], h_C.brickD);
        h_poly(c, [[X - 260, Y + 40], [X - 205, Y + 60], [X - 170, Y + H], [X - 205, Y + H]], h_C.brickL);
      }
      k.ellipse(c, X, Y, 320, ry + 24, 0, h_C.brickD); k.ellipse(c, X, Y - 6, 312, ry + 16, 0, h_C.brickL); k.ellipse(c, X, Y, 290, ry, 0, h_C.creamDD); k.ellipse(c, X, Y + 5, 282, Math.max(0, ry - 7), 0, h_C.cream);
      for (let n = -1; n < 5; n++) { const a = t - im - n * per; if (a > 0 && a < 1.3 && im + n * per < 3.5) k.alpha(c, 1 - a / 1.3, () => k.ellipse(c, X, Y + 4, a * 205, a * ry * .7, 0, null, h_C.creamDD, 11)); }
      const sc = k.prog(t, 3.2, 3.6, k.back) * (1 - k.prog(t, 3.95, 4.3, k.in));
      if (sc > 0) k.at(c, 720 + 620 * (1 - sc), 930, 1, -.1 + Math.sin(t * 7) * .02, () => {
        k.rect(c, 120, -22, 420, 46, 20, h_C.stoneDD); k.ellipse(c, 0, -14, 130, 74, 0, h_C.black); k.circle(c, 24, -54, 22, h_C.blk3);
        c.beginPath(); c.arc(0, -10, 150, 0, Math.PI); c.closePath(); c.fillStyle = h_C.stone; c.fill(); h_box(c, -150, -20, 300, 22, h_C.stoneL);
      });
    });
    h_grain(c, k, 2);
    const g = k.prog(t, 4.2, 4.65, k.inOut), r = k.prog(t, 4.67, d, h_sm);
    if (g > 0) {
      if (r > 0) window.SCENES[2](c, 0, h_D[2], k);
      if (r < 1) {
        const R = k.lerp(435, 1180, g), x = k.lerp(555, 540, g) + r * 1800, y = k.lerp(805, 960, g);
        k.circle(c, x, y, R * 1.055, h_C.brickD); k.circle(c, x, y, R * 1.03, h_C.brickL); k.circle(c, x, y, R, h_C.cream);
        for (let i = 0; i < 3; i++) h_arc(c, x, y, R * (.35 + i * .2), i * 2 + r * 2, i * 2 + 2 + r * 2, h_C.creamD, 34);
      }
    }
  },
  // 3
  (c, t, d, k) => {
    const A = () => h_cam(c, k, 540, 960 + k.prog(t, 2.4, 3.2) * 60, 1.03 + t * .035, 0, () => {
      h_hall(c, k, t);
      k.rect(c, 445, -300, 190, 560, 0, h_C.aquaDD); h_box(c, 470, -300, 40, 560, h_C.aquaD); k.rect(c, 415, 230, 250, 56, 12, h_C.aquaDD);
      h_stream(c, k, 540, 280, 800, 74, t);
      h_box(c, -400, 1180, 1880, 1140, h_C.brickD); h_box(c, -400, 1160, 1880, 70, h_C.creamD); h_box(c, -400, 1216, 1880, 22, h_C.creamDD);
      for (let i = 0; i < 4; i++) { k.rect(c, -250 + i * 400, 1310, 360, 250, 16, h_C.brick); k.rect(c, -250 + i * 400, 1600, 360, 270, 16, h_C.brick); k.rect(c, -130 + i * 400, 1400, 120, 34, 16, h_C.stone); k.rect(c, -130 + i * 400, 1700, 120, 34, 16, h_C.stone); }
      k.rect(c, 60, 1140, 960, 50, 24, h_C.cream);
      h_mound(c, k, 540, 1150, 880, 410 + t * 10, t);
      const inn = k.prog(t, .55, .95, k.back), out = k.prog(t, 2.5, 2.95, k.in);
      if (inn > 0 && out < 1) k.at(c, 810 + (1 - inn) * 600 + out * 700, 620 - out * 500, 1, .25 + Math.sin(t * 6) * .04 + out * 1.2, () => {
        h_line(c, [[0, 0], [0, 900]], h_C.brickDD, 32);
        for (let i = 0; i < 20; i++) { const a = i / 20 * k.TAU; h_line(c, [[0, 0], [Math.cos(a) * 185, Math.sin(a) * 185]], i % 2 ? h_C.stoneDD : '#7D6646', 26); }
        k.circle(c, 0, 0, 58, h_C.stone);
        [[-150, -150, 150, 150, 1.85], [150, -150, -150, 150, 2.05]].forEach(q => { const p = k.prog(t, q[4], q[4] + .2, k.out); k.path(c, [[q[0], q[1]], [q[2], q[3]]], p, h_C.cream, 74); k.path(c, [[q[0], q[1]], [q[2], q[3]]], p, h_C.brick, 48); });
      });
    });
    const B = () => {
      const m = k.prog(t, 4.95, 7.4, k.linear), z1 = k.prog(t, 4.5, 5.1), z2 = k.prog(t, 6.7, 7.2), an = t * 1.7;
      h_cam(c, k, k.lerp(540, 480, z2), k.lerp(k.lerp(790, 960, z1), 850, z2), k.lerp(k.lerp(1.16, 1.0, z1), 1.13, z2), 0, () => {
        h_hall(c, k, t);
        h_box(c, 360, -400, 30, 700, h_C.aquaDD); h_box(c, 690, -400, 30, 700, h_C.aquaDD);
        k.rect(c, -420, 396, 720, 116, 0, h_C.aquaDD); h_box(c, -420, 420, 700, 68, h_C.oil);
        for (let i = 0; i < 6; i++) k.rect(c, -400 + ((i * 115 + t * 170) % 640), 440, 70, 18, 9, h_C.oilL);
        k.rect(c, 190, 376, 46, 156, 10, h_C.aquaD); k.rect(c, 10, 376, 46, 156, 10, h_C.aquaD);
        const ch = [[770, 560], [905, 640], [790, 745], [560, 800]];
        k.path(c, ch, 1, h_C.aquaDD, 122, true); k.path(c, ch, 1, h_C.aqua, 88, true); k.path(c, ch, k.prog(t, 4.2, 4.75, k.linear), h_C.black, 56, true);
        k.rect(c, 262, 258, 580, 420, 180, '#23606B'); k.rect(c, 250, 245, 580, 420, 180, h_C.sea); k.rect(c, 330, 262, 330, 26, 13, h_C.aqua);
        k.rect(c, 304, 304, 472, 302, 130, h_C.cream, h_C.aquaDD, 18);
        h_clip(c, () => c.roundRect(314, 314, 452, 282, 120), () => {
          h_box(c, 300, 300, 90, 320, h_C.creamD);
          for (let i = 0; i < 13; i++) { const u = (t * .42 + i / 13) % 1, x = 320 + u * 440, y = 455 + Math.sin(i * 2.4 + u * 5) * (30 + u * 84); if (u < .42) k.ellipse(c, x, y, 28, 17, 0, h_C.oil); else { k.circle(c, x, y, 24, h_C.black); k.circle(c, x + 20, y + 10, 16, h_C.black); } }
        });
        const pu = k.prog(t, 6.9, 7.35, k.back);
        if (pu > 0) { k.arrow(c, 30, 310, 190, 310, pu, h_C.gold, 26); k.rect(c, 60, 396 - 8 * pu, 124, 116 + 16 * pu, 12, null, h_C.gold, 18); }
        h_box(c, -400, 1230, 1880, 1100, h_C.brickD);
        for (let i = 0; i < 4; i++) k.rect(c, -260 + i * 420, 1500, 370, 100, 14, h_C.brick);
        const nip = 1160;
        for (const q of [[215, 1], [865, -1]]) {
          k.circle(c, q[0], nip, 290, h_C.aquaDD); k.circle(c, q[0], nip, 268, h_C.aquaD); k.circle(c, q[0], nip, 205, h_C.aqua);
          h_arc(c, q[0], nip, 236, -2.3, -1.1, h_C.aquaL, 22);
          for (let i = 0; i < 6; i++) k.circle(c, q[0] + Math.cos(i * 1.0472 + an * q[1]) * 142, nip + Math.sin(i * 1.0472 + an * q[1]) * 142, 24, h_C.aquaDD);
          k.circle(c, q[0], nip, 72, h_C.aquaDD); k.circle(c, q[0], nip, 44, h_C.stone);
        }
        const mv = an * 320;
        h_sheet(c, () => c.arc(215, nip, 322, 0, k.TAU), 58, m, mv);
        h_sheet(c, () => { c.moveTo(540, 1090); c.lineTo(540, 1470); c.quadraticCurveTo(540, 1650, 720, 1650); c.lineTo(1480, 1650); }, 62, m, mv);
        if (t > 4.6) h_stream(c, k, 540, 800, k.lerp(800, 1000, k.prog(t, 4.65, 4.85, k.in)), 60, t);
        h_poly(c, [[400, 985], [680, 985], [575, 1130], [505, 1130]], h_C.creamDD); k.ellipse(c, 540, 985, 146, 74 + Math.sin(t * 6) * 6, 0, h_C.creamDD); k.ellipse(c, 540, 981, 134, 64 + Math.sin(t * 6) * 6, 0, h_C.cream);
        for (let i = 0; i < 3; i++) if (m > .02) h_arc(c, 540, 985, 24 + i * 22, an * 1.6 + i * 2, an * 1.6 + i * 2 + 1 + m * 2, h_C.black, 8 + m * 16);
        if (m > .45) { const q = k.clamp((m - .45) / .5); k.ellipse(c, 540, 985, 140 * q, 70 * q, 0, h_C.black); h_poly(c, [[540 - 130 * q, 990], [540 + 130 * q, 990], [540 + 34 * q, 1130], [540 - 34 * q, 1130]], h_C.black); h_arc(c, 540, 985, 46 * q, an * 1.6, an * 1.6 + 2, h_C.blk3, 13); }
        h_box(c, 560, 1694, 920, 34, h_C.stoneDD);
        for (let i = 0; i < 5; i++) { k.circle(c, 620 + i * 150, 1780, 54, h_C.aquaDD); k.circle(c, 620 + i * 150, 1780, 36, h_C.aquaD); h_line(c, [[620 + i * 150, 1780], [620 + i * 150 + Math.cos(an * 3) * 30, 1780 + Math.sin(an * 3) * 30]], h_C.aquaDD, 11); }
        k.circle(c, 230, 1770, 116, h_C.brickDD); k.circle(c, 230, 1770, 90, h_C.stone); for (let i = 0; i < 3; i++) h_line(c, [[230, 1770], [230 + Math.cos(i * 2.09 + t) * 86, 1770 + Math.sin(i * 2.09 + t) * 86]], h_C.brickDD, 20);
      });
    };
    h_slide(c, k, k.prog(t, 3.1, 3.42), A, B);
    h_grain(c, k, 3); h_end(c, t, d, k, 3, 'roller');
  },
  // 4
  (c, t, d, k) => {
    const wo = Object.assign({}, h_CT, { sp: 12, rimD: h_C.greenDD });
    const A = () => h_cam(c, k, 540 - t * 8, 960, 1.02 + t * .012, 0, () => {
      h_garage(c, k, t, 840);
      const a = t * .55, R = 445, X = 450, Y = 795;
      k.ellipse(c, X + 20, 1248, 420, 40, 0, '#6B5435');
      h_poly(c, [[-400, 90], [500, 90], [800, 250], [900, 480], [-400, 480]], h_C.aquaDD); h_box(c, -400, 130, 860, 26, h_C.aquaD);
      h_wheel(c, k, X, Y, R, a, wo);
      h_arc(c, X, Y, 510, 3.3, 5.75, '#23606B', 74); h_arc(c, X, Y, 520, 3.3, 5.75, h_C.aquaDD, 50);
      const off = k.prog(t, 3.3, 3.85, k.linear);
      for (let i = 0; i < 5; i++) {
        const p = k.prog(t, 1.15 + i * .2, 1.33 + i * .2, k.back); if (p <= 0 || off >= 1) continue;
        const q = -2.1 + i * .62 + a, rr = R * .74 + off * 260, x = X + Math.cos(q) * rr, y = Y + Math.sin(q) * rr + off * off * 1000;
        k.at(c, x, y, p * (1 - off * .4), i + off * 3, () => { k.circle(c, 0, 0, 50, h_C.oil); for (let j = 0; j < 6; j++) k.circle(c, Math.cos(j * 1.05) * 54, Math.sin(j * 1.05) * 54, 14 + (j % 3) * 7, h_C.oil); k.circle(c, 10, -12, 16, h_C.oilL); });
      }
    });
    const B = () => h_cam(c, k, 540, 960, 1.0 + (t - 4) * .014, 0, () => {
      h_garage(c, k, t, 800);
      const x = k.lerp(-120, 520, k.prog(t, 4.1, 5.3, k.out));
      h_car(c, k, x, 1240, x / 190, Math.sin(t * 16) * 4);
      [[250, 600, 6.2], [850, 760, 6.45], [560, 480, 6.7]].forEach((s, i) => { const p = k.prog(t, s[2], s[2] + .35, k.back); h_star(c, k, s[0], s[1], 74 * p * (.9 + Math.sin(t * 4 + i) * .1), t * .5); });
    });
    const C = () => {
      const w = k.prog(t, 7.6, 8.75, k.linear), dp = k.lerp(112, 18, w), R = 330 + dp, G = 1250, X = 410, Y = G - R, a = (t - 7) * 3.4;
      h_garage(c, k, t, 900);
      k.ellipse(c, X, G + 6, 340, 34, 0, '#6B5435');
      for (let i = 0; i < 20; i++) {
        const q = t - 7.65 - i * .055; if (q < 0) continue;
        const u = k.clamp(q / .42), x = X - u * (90 + k.rand(i) * 290), y = G + 10 + k.rand(i + 8) * 50 - Math.sin(u * Math.PI) * (60 + k.rand(i + 4) * 90);
        k.at(c, x, y, 1, i + u * 4, () => k.rect(c, -20, -14, 40, 28, 8, i % 3 ? h_C.cream : h_C.creamD));
      }
      h_wheel(c, k, X, Y, R, a, Object.assign({}, wo, { dep: dp / R, base: 420, n: 16, lug: h_C.creamD }));
      const y0 = Y - R, y1 = Y - 330;
      for (const s of [[h_C.brickDD, 28], [h_C.gold, 15]]) { h_line(c, [[X + 40, y0], [905, y0]], s[0], s[1]); h_line(c, [[X + 40, y1], [905, y1]], s[0], s[1]); h_line(c, [[862, y0], [862, y1]], s[0], s[1] + 6); }
      h_label(c, k, 'TREAD DEPTH', 500, 265, 72, k.prog(t, 7.4, 7.75, k.back));
    };
    if (t < 5.5) h_slide(c, k, k.prog(t, 4.0, 4.32), A, B); else h_slide(c, k, k.prog(t, 7.15, 7.45), B, C);
    h_grain(c, k, 4); h_end(c, t, d, k, 4, 'cream');
  },
  // 5
  (c, t, d, k) => {
    const cl = [[0, .24], [0, .7], [2, .46], [2, .8], [3, .2], [4, .62], [5, .34], [5, .5], [5, .8]];
    const arr = j => 5.45 + j * .15, tie = k.prog(t, 6.9, 7.5, k.back);
    const q = t < 5 ? .8 * k.prog(t, 1.9, 3.7) * (1 - k.spring((t - 3.95) / 1.1)) : k.prog(t, 8.75, 9.7) * (1 - k.spring((t - 10.3) / 1.2));
    const pull = k.prog(t, 3.2, 3.8) * (1 - k.prog(t, 4.0, 4.6)), am = 1 - .5 * pull - .22 * tie;
    const S = (i, u) => [-160 + 1400 * u + 100 * am * Math.sin(u * 12 + i * 2.1 + t * .35), 480 + i * 103 + 84 * am * Math.cos(u * 10 + i * 1.7 + t * .5)];
    const sh = p => { const w = k.clamp((p[1] - 380) / 800); return [p[0] - q * 270 * w * w, p[1] + q * 20 * w]; };
    const C = cl.map((g, j) => { const a = S(g[0], g[1]), b = S(g[0] + 1, g[1]); return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, b: k.prog(t, arr(j), arr(j) + .4, k.back), u: g[1], i: g[0] }; });
    const pt = (i, u) => { let p = S(i, u); for (const g of C) if (g.i === i || g.i === i - 1) { const e = (u - g.u) / .055, w = g.b * .82 * Math.exp(-e * e); p = [k.lerp(p[0], g.x, w), k.lerp(p[1], g.y, w)]; } return sh(p); };
    const seg = (i, a, b) => { const r = []; const n = Math.max(6, Math.round((b - a) * 64)); for (let j = 0; j <= n; j++) r.push(pt(i, a + (b - a) * j / n)); return r; };
    const z1 = k.prog(t, 5.1, 5.5) * (1 - k.prog(t, 6.75, 7.2)), z2 = k.prog(t, 8.35, 8.75) * (1 - k.prog(t, 10.2, 10.65));
    const inside = () => h_cam(c, k, 540 + z1 * 40 - z2 * 30, 960 - z1 * 190 + z2 * 50, 1.02 + z1 * .3 + z2 * .2, 0, () => {
      h_box(c, -400, -400, 1880, 2720, h_C.aquaDD);
      for (let i = 0; i < 7; i++) k.ellipse(c, k.rand(i + 2) * 1200 - 60, 100 + i * 190, 230, 120, k.rand(i) * 3, '#3A828E');
      for (let i = 0; i < 4; i++) h_line(c, Array.from({ length: 40 }, (_, j) => [-200 + j * 38, 140 + i * 300 + Math.sin(j * .34 + i * 2 + t * .3) * 90]), '#5199A3', 30);
      const L = [];
      for (let i = 0; i < 7; i++) {
        const br = i === 5 ? 2.75 : i === 6 ? 3.55 : 99;
        if (t > br) { const g = k.lerp(.09, .015, k.prog(t, arr(7), arr(7) + .5)) * k.prog(t, br, br + .3); L.push(seg(i, 0, .5 - g), seg(i, .5 + g, 1)); }
        else L.push(seg(i, 0, 1));
      }
      L.forEach((s, i) => { h_line(c, s.map(p => [p[0] + 8, p[1] + 12]), '#1F5862', 48); h_line(c, s, i % 2 ? h_C.creamD : h_C.cream, 42); h_line(c, s.map(p => [p[0] - 3, p[1] - 10]), i % 2 ? h_C.cream : '#FFFFFF', 9); });
      [[2.75, 5], [3.55, 6]].forEach(b => { const e = t - b[0]; if (e > 0 && e < 1.3) k.at(c, 420 - e * 620, 1080 + e * 60 - Math.sin(e * 3) * 90, 1, -e * 2.4, () => { const s = [[-100, 10], [-40, -34], [30, 28], [100, -10]]; k.path(c, s, 1, h_C.creamDD, 54, true); k.path(c, s, 1, h_C.cream, 40, true); }); });
      C.forEach((g, j) => {
        const p = k.prog(t, arr(j) - .8, arr(j), k.out); if (p <= 0) return;
        const e = sh([g.x, g.y]), sd = j % 2 ? 1 : -1, x = e[0] + (1 - p) * sd * 760, y = e[1] - (1 - p) * 620;
        const f = t - arr(j), f2 = Math.max(k.clamp(1 - Math.abs(t - 7.3) / .5), k.clamp(1 - Math.abs(t - 9.9) / .6));
        if (f > 0 && f < .7) k.circle(c, x, y, 90 + f * 110, null, h_C.gold, 26 * (1 - f / .7) + 1);
        h_cluster(c, k, x, y, .98, (1 - p) * 3 * sd + j);
        if (f > 0) for (const s of [-1, 1]) k.circle(c, x + s * 86, y + s * 12, (22 + f2 * 14) * k.back(k.clamp(f / .3)), h_C.gold);
      });
      const sc = 950 * k.prog(t, 1.4, 4.5, h_sm) + 1300 * k.prog(t, 8.55, 11.7, h_sm) + t * 12, n0 = Math.floor((sc - 420) / 200), pk = [[-420, 2320]], pl = [];
      for (let n = n0; n < n0 + 11; n++) { const x = n * 200 - sc, y = 1140 + k.rand(n) * 90; pk.push([x, 1330], [x + 78, y], [x + 128, y + 26]); pl.push([x, y]); }
      pk.push([1500, 1330], [1500, 2320]); h_poly(c, pk, h_C.stone);
      pl.forEach(p => h_poly(c, [[p[0] + 78, p[1]], [p[0] + 128, p[1] + 26], [p[0] + 200, 1330], [p[0] + 105, 1345]], h_C.stoneDD));
      h_box(c, -400, 1330, 1880, 990, h_C.stoneDD);
      for (let n = n0; n < n0 + 11; n++) for (let j = 0; j < 4; j++) { const x = n * 200 - sc + (j % 2) * 100, r = k.rand(n * 5 + j); k.ellipse(c, x + 8, 1420 + j * 150 + 10, 78 + r * 14, 54, r - .5, '#7D6646'); k.ellipse(c, x, 1420 + j * 150, 78 + r * 14, 54, r - .5, r > .5 ? h_C.stoneD : '#AF9871'); }
    });
    const r = k.lerp(350, 1400, k.prog(t, .3, 1.05, k.in));
    if (r < 1390) {
      h_box(c, 0, 0, 1080, 1920, h_C.black);
      h_cam(c, k, 540, 960, 1 + t * .5, 0, () => { for (let j = -2; j < 9; j++) for (let i = -1; i < 4; i++) { const x = i * 330 - 90, y = j * 250 + (i & 1) * 125; h_poly(c, [[x, y + 40], [x + 280, y], [x + 280, y + 190], [x, y + 230]], h_C.blk2); h_poly(c, [[x, y + 40], [x + 280, y], [x + 280, y + 34], [x, y + 74]], h_C.blk3); } });
      h_clip(c, () => c.arc(540, 800, r, 0, k.TAU), inside);
      k.circle(c, 540, 800, r, null, h_C.gold, 34);
    } else inside();
    if (t < 5) h_label(c, k, 'LOOSE', 540, 270, 84, k.prog(t, 2.5, 2.85, k.back) * (1 - k.prog(t, 4.5, 4.8)));
    else { h_label(c, k, 'LOCKED', 540, 270, 84, k.prog(t, 7.25, 7.6, k.back) * (1 - k.prog(t, 8.1, 8.35))); h_label(c, k, 'HOLDS', 540, 270, 84, k.prog(t, 10.65, 10.95, k.back)); }
    h_grain(c, k, 5); h_end(c, t, d, k, 5, 'black');
  },
  // 6
  (c, t, d, k) => {
    const A = () => h_cam(c, k, 540, 960 - t * 5, 1.01 + t * .012, 0, () => {
      h_seaside(c, k, t);
      const Y = 880, R = 288, a = t * .06;
      h_poly(c, [[-60, 1160], [1140, 1160], [1240, 1290], [60, 1290]], h_C.stoneDD);
      h_wheel(c, k, 250, Y, R, a, h_CT); h_wheel(c, k, 832, Y, R, a, h_BT);
      const pr = i => k.clamp(.35 + k.prog(t, .1 + i * .12, 1.15 + i * .12, k.out) * .65);
      [[120, 760], [240, 690], [385, 745]].forEach((q, i) => h_ray(c, k, 480 + i * 22, 300, q[0], q[1], pr(i), t + i * .3));
      [-2.35, -1.95, -1.55].forEach((g, i) => {
        const x = 832 + Math.cos(g) * (R + 26), y = Y + Math.sin(g) * (R + 26), p = pr(i);
        h_ray(c, k, 556 + i * 22, 296, x, y, p, t + i * .3);
        if (p > .98) { const w = 40 + Math.sin(t * 5 + i) * 8, n = g + Math.PI / 2; h_line(c, [[x - Math.cos(n) * w, y - Math.sin(n) * w], [x + Math.cos(n) * w, y + Math.sin(n) * w]], h_C.gold, 26); }
      });
      k.circle(c, 540, 235, 150, '#FFE3A0'); k.circle(c, 540, 235, 112 + Math.sin(t * 3) * 4, h_C.gold);
      [-2.7, -2.05, -1.45, -.75, .2, 2.9].forEach((g, i) => {
        const p = k.prog(t, 2.55 + i * .1, 3.2 + i * .1, k.out), pts = [];
        for (let j = 0; j < 5; j++) { const r = R * (.93 - j * .078), e = g + (j % 2 ? .1 : -.06); pts.push([250 + Math.cos(e) * r, Y + Math.sin(e) * r]); }
        k.path(c, pts, p, h_C.brickDD, 15);
        if (p > .5) k.path(c, [pts[2], [pts[2][0] + Math.cos(g + 1.2) * 46, pts[2][1] + Math.sin(g + 1.2) * 46]], (p - .5) * 2, h_C.brickDD, 11);
      });
    });
    const B = () => h_cam(c, k, 540, 960, 1.0 + (t - 4) * .012, 0, () => {
      h_seaside(c, k, t);
      const X = 520, Y = 900, R = 430, a0 = -1.98, a1 = -1.16, L = k.prog(t, 4.45, 5.05, k.back), up = L * 118;
      const sec = (x, y) => { c.moveTo(x + Math.cos(a0) * R * .58, y + Math.sin(a0) * R * .58); c.arc(x, y, R * 1.01, a0, a1); c.arc(x, y, R * .58, a1, a0, true); c.closePath(); };
      h_poly(c, [[180, 1320], [860, 1320], [1060, 1420], [360, 1430]], h_C.stoneDD);
      if (L > 0) {
        h_clip(c, () => { c.rect(-400, -400, 1880, 2720); sec(X, Y); }, () => h_wheel(c, k, X, Y, R, .1, h_BT), 'evenodd');
        const e = (r, dx) => [X + Math.cos(a0) * r + dx, Y + Math.sin(a0) * r];
        h_poly(c, [e(R * .58, 0), e(R * .97, 0), e(R * .97, 62), e(R * .58, 62)], h_C.blk2);
        h_poly(c, [[X + Math.cos(a0) * R * .58, Y + Math.sin(a0) * R * .58], [X, Y - R * .58], [X + Math.cos(a1) * R * .58, Y + Math.sin(a1) * R * .58], [X + Math.cos(a1) * R * .58, Y + Math.sin(a1) * R * .58 - 26], [X, Y - R * .58 - 26], [X + Math.cos(a0) * R * .58, Y + Math.sin(a0) * R * .58 - 26]], h_C.blk1);
        for (let i = 7; i >= 1; i--) { c.beginPath(); sec(X + i * 9 * k.clamp(L), Y - up); c.fillStyle = h_C.blk3; c.fill(); }
        c.beginPath(); sec(X, Y - up); c.fillStyle = h_C.black; c.fill();
        h_arc(c, X, Y - up, R * .9, a0 + .08, a1 - .08, h_C.blk2, 14); h_arc(c, X, Y - up, R * .72, a0 + .16, a1 - .3, h_C.blk2, 16);
        k.arrow(c, 950, 505, 822, 505, k.prog(t, 5.3, 5.7, k.back), h_C.gold, 26);
      } else h_wheel(c, k, X, Y, R, .1, h_BT);
    });
    h_slide(c, k, k.prog(t, 3.9, 4.22), A, B);
    h_label(c, k, 'SOLID INSIDE', 540, 245, 74, k.prog(t, 5.1, 5.45, k.back));
    h_grain(c, k, 6); h_end(c, t, d, k, 6, 'black');
  },
  // 7
  (c, t, d, k) => {
    const X = 510, Y = 740, R = 400, G = 1140;
    const A = () => h_cam(c, k, 540, 960, 1.02 + t * .012, 0, () => {
      h_drive(c, k, t);
      h_clip(c, () => c.rect(-400, -400, 1880, 1340), () => { k.ellipse(c, 590, 950, 1050, 730, 0, h_C.aquaDD); k.ellipse(c, 570, 960, 1050, 730, 0, '#86CBCF'); k.ellipse(c, 560, 1010, 900, 720, 0, h_C.aqua); });
      h_box(c, -400, 830, 1880, 34, h_C.cream); h_box(c, -400, 864, 1880, 12, h_C.aquaDD);
      k.circle(c, X, Y, 462, h_C.aquaDD);
      k.ellipse(c, X + 20, G + 8, 380, 36, 0, h_C.stoneDD);
      h_wheel(c, k, X, Y, R, .15, Object.assign({}, h_BT, { band: h_C.cream }));
      const p = k.prog(t, 0, 3.7, k.linear), b = -2.75 + p * 6.1, mid = R * .72, bw = R * .2;
      if (p < 1) { h_arc(c, X, Y, mid, b, -2.75 + 6.1, h_C.stoneDD, bw, 'butt'); for (let i = 0; i < 9; i++) { const g = -2.3 + i * .66; if (g > b + .1) k.ellipse(c, X + Math.cos(g) * mid, Y + Math.sin(g) * mid, 34, 24, g, h_C.oil); } }
      const w = b + Math.sin(t * 13) * .13, bx = X + Math.cos(w) * mid, by = Y + Math.sin(w) * mid;
      for (let i = 0; i < 7; i++) { const g = b - .12 - i * .13; k.circle(c, X + Math.cos(g) * mid + Math.sin(i * 4) * 22, Y + Math.sin(g) * mid, 40 - i * 4, '#FFFFFF', h_C.aqua, 8); }
      k.at(c, bx, by, 1, w + Math.PI / 2, () => { k.rect(c, -125, -30, 250, 66, 14, h_C.creamD); for (let i = 0; i < 6; i++) h_box(c, -108 + i * 40, -26, 12, 60, h_C.creamDD); k.rect(c, -145, -98, 290, 78, 34, h_C.brickD); k.rect(c, -118, -90, 236, 24, 12, h_C.brickL); });
      for (let i = 0; i < 9; i++) {
        const u = (t * .55 + i / 9) % 1, x = X + (k.rand(i + 3) - .5) * 720 + Math.sin(t * 2 + i) * 22, y = 1080 - u * (500 + i * 40), r = 22 + (i % 4) * 9;
        if (u < .88) { k.circle(c, x, y, r, '#EAF7F5', h_C.sea, 8); k.circle(c, x - r * .3, y - r * .3, r * .24, '#FFFFFF'); }
        else for (let j = 0; j < 5; j++) { const g = j * 1.257, e = r + (u - .88) * 260; h_line(c, [[x + Math.cos(g) * r, y + Math.sin(g) * r], [x + Math.cos(g) * e, y + Math.sin(g) * e]], h_C.cream, 9); }
      }
    });
    const B = () => {
      const yaw = k.lerp(1.38, .5, k.prog(t, 4.05, 5.0)), z = k.prog(t, 5.25, 5.7) * (1 - k.prog(t, 6.75, 7.1)), z3 = k.prog(t, 8.2, 9.2);
      h_cam(c, k, 540 - z * 120, 960 + z * 20 - z3 * 15, 1.01 + z * .32 + z3 * .06, 0, () => {
        h_drive(c, k, t);
        h_poly(c, [[-400, 300], [1480, 300], [1480, 930], [820, 930], [800, 600], [180, 600], [160, 930], [-400, 930]], h_C.aquaDD);
        h_box(c, 160, 330, 700, 600, '#23606B');
        k.ellipse(c, X + 10, G + 14, 400, 48, 0, h_C.stoneDD);
        const g = k.prog(t, 7.05, 7.45, k.back);
        if (g > 0) { k.ellipse(c, X + 45, G + 6, 300 * g, 50 * g, 0, h_C.goldD); k.ellipse(c, X + 45, G, 288 * g, 42 * g, 0, h_C.gold); }
        const sq = 1 - .012 * Math.sin(k.clamp((t - 7) / .5) * Math.PI);
        c.save(); c.translate(0, G); c.scale(1, sq); c.translate(0, -G);
        h_tire3(c, k, X, Y, R * .985, 370, yaw, .2 + k.prog(t, 7.2, 9.8, h_sm) * .5, Object.assign({}, h_BT, { band: h_C.cream }));
        c.restore();
        const cl = k.prog(t, 5.55, 5.9, k.back) * (1 - k.prog(t, 6.8, 7.0));
        if (cl > 0) { const x = X - 185 * Math.cos(yaw) * 1.08 - 8, y0 = 1076, y1 = 1148; h_line(c, [[x, y0], [x, k.lerp(y0, y1, cl)]], h_C.gold, 18); h_line(c, [[x - 60 * cl, y0], [x + 60 * cl, y0]], h_C.gold, 18); h_line(c, [[x - 60 * cl, y1], [x + 60 * cl, y1]], h_C.gold, 18); }
        h_poly(c, [[-400, -400], [1480, -400], [1480, 390], [1000, 440], [540, 405], [100, 440], [-400, 400]], h_C.aquaDD);
        h_poly(c, [[-400, 190], [100, 120], [600, 100], [1100, 150], [1480, 220], [1480, 370], [1000, 420], [540, 385], [100, 420], [-400, 380]], '#86CBCF');
        h_poly(c, [[-400, 190], [100, 120], [600, 100], [1100, 150], [1480, 220], [1480, 262], [1000, 200], [540, 168], [100, 210], [-400, 250]], h_C.aqua);
        h_line(c, [[-400, 330], [100, 350], [540, 318], [1000, 350], [1480, 310]], h_C.cream, 22);
        h_poly(c, [[-400, -400], [1480, -400], [1480, 222], [1100, 152], [600, 102], [100, 122], [-400, 192]], '#CDEBEA');
        k.circle(c, 160, 40, 60, h_C.gold);
      });
      h_label(c, k, 'CONTACT PATCH', 545, 1252, 64, k.prog(t, 7.4, 7.75, k.back));
    };
    if (t < 4) A(); else B();
    h_grain(c, k, 7); h_end(c, t, d, k, 7, 'black');
  },
  // 8
  (c, t, d, k) => {
    const A = () => h_cam(c, k, 540 + t * 12, 960, 1.02 + t * .02, 0, () => {
      h_store(c, k, 0);
      const a = k.lerp(1.45, 1.98, k.prog(t, 0, 1.0, k.back)) + Math.sin(t * 9) * .012, SX = 390, SY = 690, mx = SX + Math.sin(a) * 372, my = SY - Math.cos(a) * 372, g = k.prog(t, 0, 2.7, k.linear);
      k.ellipse(c, 700, 1300, 470, 50, 0, '#8D744F');
      h_mound(c, k, 750, 1306, 460 + g * 320, 130 + g * 190, t);
      h_stream(c, k, mx + 14, my, 1250 - g * 130, 76 + k.prog(t, .4, 1.1) * 46, t);
      k.at(c, SX, SY, 1, a, () => {
        const body = (dx, f) => { c.beginPath(); c.moveTo(-100 + dx, -330); c.bezierCurveTo(-140 + dx, -250, -270 + dx, -220, -262 + dx, 60); c.bezierCurveTo(-256 + dx, 330, -200 + dx, 350, dx, 350); c.bezierCurveTo(200 + dx, 350, 256 + dx, 330, 262 + dx, 60); c.bezierCurveTo(270 + dx, -220, 140 + dx, -250, 100 + dx, -330); c.closePath(); c.fillStyle = f; c.fill(); };
        body(14, h_C.creamDD); body(0, h_C.cream);
        h_poly(c, [[130, -230], [262, -60], [256, 220], [180, 335], [110, 345], [180, 100], [165, -100]], h_C.creamD);
        h_line(c, [[-70, -230], [-110, -90], [-90, 60]], h_C.creamDD, 12); h_line(c, [[40, -220], [60, -60], [20, 110]], h_C.creamDD, 12); h_line(c, [[-190, 260], [-60, 290], [80, 285]], h_C.creamDD, 12);
        k.rect(c, -120, -284, 240, 34, 14, h_C.stoneDD);
        k.ellipse(c, 0, -335, 116, 42, 0, h_C.creamD); k.ellipse(c, 0, -338, 92, 28, 0, h_C.black);
      });
      k.rect(c, -80, 1600, 420, 400, 14, h_C.stone); h_box(c, -80, 1700, 420, 26, h_C.stoneDD); h_box(c, -80, 1830, 420, 26, h_C.stoneDD);
      k.ellipse(c, 850, 1780, 170, 90, 0, null, h_C.stoneDD, 40); k.ellipse(c, 850, 1750, 170, 90, 0, null, h_C.creamD, 34);
    });
    const B = () => {
      const tr = k.prog(t, 2.6, 5.0, x => 1 - Math.pow(1 - x, 2)) * 1300, mo = k.prog(t, 3.8, 4.6), op = k.prog(t, 5.0, 5.42, k.out);
      h_store(c, k, 400 + tr);
      const G = 1200, H = k.lerp(320, 190, op), x = k.lerp(540, 200, op) - (1 - k.prog(t, 2.6, 3.3, k.out)) * 120, y = G - H, a = tr / 320, rx = k.lerp(320, 96, op), L = 520 * op;
      k.ellipse(c, x + L * .6, G + 14, 290 + L * .5, 38, 0, '#8D744F');
      if (op > 0) {
        h_poly(c, [[x + L, y - H * .8], [x + L + 210 * op, y - H * .28], [x + L + 210 * op, y + H * .28], [x + L, y + H * .8]], h_C.gold);
        h_poly(c, [[x + L, y + H * .2], [x + L + 210 * op, y + H * .06], [x + L + 210 * op, y + H * .28], [x + L, y + H * .8]], h_C.goldD);
        h_box(c, x, y - H, L, H * 2, h_C.gold); h_box(c, x, y + H * .35, L, H * .65, h_C.goldD); h_box(c, x, y - H * .72, L, H * .18, '#FFE09A');
        h_box(c, x + L * .84, y - H, L * .06, H * 2, h_C.brickDD);
      }
      c.save(); c.translate(x, y); c.scale(rx / 320, H / 320); c.rotate(a);
      k.circle(c, 0, 0, 320, h_C.creamDD); k.circle(c, 0, 0, 300, h_C.cream);
      k.alpha(c, 1 - mo, () => { for (let i = 0; i < 12; i++) h_arc(c, 0, 0, 250, i * .5236, i * .5236 + .28, h_C.stoneDD, 18); h_line(c, [[-190, 0], [190, 0]], h_C.creamDD, 16); h_line(c, [[-60, -130], [30, -60], [-20, 60], [60, 140]], h_C.creamDD, 14); });
      if (mo > 0) { k.circle(c, 0, 0, 320 * mo, h_C.goldD); k.circle(c, 0, 0, 282 * mo, h_C.creamD); k.circle(c, 0, 0, 262 * mo, h_C.gold); h_arc(c, 0, 0, 170 * mo, .4, 2, h_C.goldD, 24 * mo + 1); h_arc(c, 0, 0, 90 * mo, 3, 4.6, h_C.goldD, 24 * mo + 1); }
      c.restore();
      const cs = [[h_C.green, h_C.greenD, h_C.greenL], [h_C.aqua, h_C.aquaD, '#E4F4F1'], [h_C.gold, h_C.goldD, '#FFE09A'], [h_C.sea, h_C.aquaDD, h_C.aquaD], [h_C.cream, h_C.creamD, '#FFFFFF']];
      cs.forEach((q, i) => {
        const o = Math.abs(i - 2), p = k.prog(t, 5.5 + o * .08, 5.92 + o * .08, k.back); if (p <= 0) return;
        k.at(c, 108 + i * 216, k.lerp(2000, 330 + o * 70, p) + Math.sin(t * 3 + i) * 5, 1, Math.PI / 2 + (1 - p) * .15 * (i - 2), () => { h_box(c, 150, -112, 1900, 224, h_C.brickDD); h_crayon(c, k, 2100, 206, q[0], q[1], q[2]); h_box(c, 900, -103, 30, 206, h_C.brickDD); h_box(c, 1290, -103, 60, 206, h_C.brickDD); });
      });
    };
    h_slide(c, k, k.prog(t, 2.6, 2.92), A, B);
    h_grain(c, k, 8); h_end(c, t, d, k, 8, 'crayon');
  },
  // 9
  (c, t, d, k) => {
    const A = () => h_cam(c, k, 540, 960, 1.02 + t * .01, 0, () => {
      h_desk(c, k, t);
      const u = k.lerp(.08, .96, k.prog(t, 0, 2.8, h_sm)), p = h_rd(u);
      h_ribbon(c, -.48, u, 1.06, h_C.goldD, 8); h_ribbon(c, -.48, u, .94, h_C.gold);
      for (let i = 0; i < 12; i++) { const v = -.4 + i * .12; if (v + .07 < u) h_ribbon(c, v, v + .06, .1, h_C.cream); }
      const L = k.lerp(850, 430, k.prog(t, 0, 2.8, k.linear)), r = -.62 + Math.sin(t * 8) * .04;
      k.at(c, p[0] + 30, p[1] + 46, 1, r + .06, () => h_poly(c, [[0, 0], [100, -70], [L, -80], [L, 90], [100, 80]], h_C.stoneD));
      k.at(c, p[0], p[1], 1, r, () => h_crayon(c, k, L, 180, h_C.gold, h_C.goldD));
    });
    const B = () => h_cam(c, k, 540, 960, 1.02 + (t - 3) * .025, 0, () => {
      h_land(c, k, t);
      const u = k.lerp(.86, .2, k.prog(t, 2.9, 4.5, k.linear)), p = h_rd(u), R = p[2] * 2.05;
      k.ellipse(c, p[0] - R * .2, p[1] + 4, R * 1.1, R * .14, 0, h_C.stoneDD);
      h_tire3(c, k, p[0], p[1] - R * .98, R, R * .9, .42, t * 2.6, h_BT);
    });
    const S = () => h_cam(c, k, 540, 960, 1.0 + (t - 4.4) * .02, 0, () => {
      h_desk(c, k, t);
      const w = k.prog(t, 4.4, 5.75, h_sm), n = 5 + Math.floor(w * 13), z = [];
      for (let i = 0; i <= n; i++) z.push([i % 2 ? 640 : 170, 900 + i * 21]);
      h_line(c, z.map(q => [q[0] + 6, q[1] + 8]), h_C.goldD, 34); h_line(c, z, h_C.gold, 30);
      const x = 380 + Math.sin(t * 9) * 90 * (1 - k.prog(t, 5.6, 5.9)), y = 930 + w * 210, L = k.lerp(790, 320, w), r = -.78;
      for (let i = 0; i < 9; i++) if (w > i / 9) k.at(c, 200 + k.rand(i + 11) * 560, 1190 + k.rand(i + 21) * 100, 1, i, () => k.rect(c, -20, -12, 40, 24, 8, i % 2 ? h_C.gold : h_C.goldD));
      k.at(c, x, y, 1, r, () => { h_poly(c, [[60, -80], [150, -122], [790, -122], [790, 122], [150, 122], [60, 80]], h_C.stoneD); h_crayon(c, k, L, 232, h_C.gold, h_C.goldD); });
    });
    const T = () => h_street(c, k, t - d, { s: k.lerp(.3, 1, k.prog(t, 6.1, 8.0, h_sm)) });
    if (t < 3.7) {
      A();
      const q = k.prog(t, 2.8, 3.4, k.in);
      if (q >= 1) B(); else if (q > 0) { const o = h_rd(.96); h_clip(c, () => c.arc(o[0], o[1], q * 1650, 0, k.TAU), B); k.circle(c, o[0], o[1], q * 1650, null, h_C.gold, 30); }
    } else if (t < 5) h_slide(c, k, k.prog(t, 4.1, 4.42), B, S);
    else { const p = k.prog(t, 5.85, 6.5, h_sm); if (p >= 1) T(); else { S(); h_roll(c, k, p, 'black', T); } }
    h_grain(c, k, t > 6.2 ? 1 : 9);
  }
];

window.SFX = [
  [1, 1.95, "thud"], [1, 2.45, "whoosh"], [1, 2.95, "splash"],
  [2, 1.15, "splash"], [2, 1.9, "splash"], [2, 4.25, "rise"],
  [3, 0.9, "pop"], [3, 1.9, "click"], [3, 3.15, "whoosh"], [3, 6.95, "rise"],
  [4, 1.2, "splash"], [4, 3.35, "pop"], [4, 6.25, "ding"], [4, 7.7, "tick"],
  [5, 2.75, "click"], [5, 5.45, "pop"], [5, 10.35, "whoosh"],
  [6, 2.6, "tick"], [6, 4.5, "rise"],
  [7, 7.1, "thud"],
  [8, 2.65, "whoosh"], [8, 5.55, "pop"],
  [9, 4.45, "tick"], [9, 6.0, "whoosh"]
];
window.SCENES[0] = (c, t, d, k, o = {}) => {
  const s = o.s ?? 1, R = 545 * s, gy = 800 + 796 * s, W = R * .92, ph = t * 2.6 + .1;
  const hop = Math.sin(k.clamp((t - 1.55) / .4) * Math.PI) * 9, cy = gy - 556 * s - hop;
  h_street(c, k, t, { s: .001 });
  h_cam(c, k, 540, 960, 1.01 + Math.max(0, t) * .006, 0, () => {
    [[.98, .15, h_C.stoneD], [.85, .115, h_C.stoneDD], [.67, .08, '#6B5840']].forEach(q => k.ellipse(c, 540 - 8 * s, gy + 4 * s, R * q[0], R * q[1], 0, q[2]));
    h_tire3(c, k, 540, cy, R, W, .42, ph, h_BT);
    const wp = k.prog(t, 2.4, 3.15, h_sm);
    if (wp > 0) h_clip(c, () => {
      const y = k.lerp(430, 1680, wp); c.moveTo(-50, 300); c.lineTo(1130, 300);
      for (let i = 0; i <= 24; i++) c.lineTo(1130 - i * 50, y + Math.sin(i * 1.3 + t * 5) * 24);
      c.closePath();
    }, () => h_tire3(c, k, 540, cy, R, W, .42, ph, h_CT));
    if (t > 2.9) for (let i = 0; i < 8; i++) {
      const q = t - 2.9 - i * .03, sd = i % 2 ? 1 : -1;
      if (q > 0) k.circle(c, 540 + sd * (400 + q * (120 + 40 * i)), 800 + (i >> 1) * 90 - q * 520 + q * q * 900, 36 - i * 1.6, h_C.cream, h_C.creamDD, 8);
    }
  });
  if (o.bare) return;
  k.text(c, 'Why are car', 540, 294, 106, h_C.brickDD, { stroke: h_C.cream, lw: 18 });
  k.text(c, 'tires black?', 540, 390, 106, h_C.brickDD, { stroke: h_C.cream, lw: 18 });
  h_grain(c, k, 1); h_end(c, t, d, k, 1, 'cream');
};

window.SCENES[1] = (c, t, d, k) => {
  const z = k.prog(t, 1.95, 2.4), tilt = k.prog(t, 3.45, 4.15), ry = k.lerp(80, 290, tilt);
  const trunk = [[-160, -400], [470, -400], [485, 900], [535, 1330], [640, 1465], [-300, 1465], [-170, 1200]];
  h_cam(c, k, k.lerp(540 + t * 10, 600, z), k.lerp(960, 1233, z), k.lerp(1.02 + t * .02, 1.5, z), 0, () => {
    h_grove(c, k, t);
    h_poly(c, [[-160, -400], [490, -400], [505, 900], [560, 1330], [680, 1480], [-300, 1480], [-170, 1200]], '#234A30');
    h_poly(c, trunk, h_C.greenDD);
    h_poly(c, [[340, -400], [440, -400], [455, 900], [500, 1330], [400, 1330], [365, 900]], h_C.greenD);
    for (let i = 0; i < 6; i++) h_line(c, [[20 + (i % 3) * 120, 130 + i * 190], [50 + (i % 3) * 120, 230 + i * 190]], '#234A30', 16);
    // groove cut into the bark: g(u, off) runs down the diagonal, off is across it
    const g = (u, off) => [-170 + 690 * u - .61 * off, 355 + 534 * u + .79 * off];
    const strip = (o0, o1, f, wob0 = 0, wob1 = 0) => {
      const A = [], B = [];
      for (let i = 0; i <= 26; i++) { const u = i / 26; A.push(g(u, o0 + Math.sin(i * 1.7) * wob0)); B.unshift(g(u, o1 + Math.sin(i * 1.3 + 2) * wob1)); }
      h_poly(c, A.concat(B), f);
    };
    h_clip(c, () => { trunk.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); }, () => {
      strip(-170, -148, '#234A30', 5, 5); strip(-290, -270, '#234A30', 5, 5);
      strip(-80, 82, h_C.greenD, 8, 8);
      strip(-56, 58, '#17331F', 5, 5);
      strip(-14, 56, h_C.stoneDD, 3, 5);
      strip(-20, 34, h_C.creamDD, 3, 4);
      const A = [], B = [];
      for (let i = 0; i <= 30; i++) { const u = i / 30; A.push(g(u, -18 + Math.sin(i * .9 - t * 5) * 4)); B.unshift(g(u, 24 + Math.sin(i * .8 - t * 5 + 1) * 5)); }
      h_poly(c, A.concat(B), h_C.cream);
      for (let i = 0; i < 5; i++) { const u = (t * .4 + i / 5) % 1; h_line(c, [g(u, 4), g(Math.min(1, u + .07), 4)], h_C.creamD, 12); }
    });
    h_poly(c, [[440, 818], [626, 846], [618, 892], [440, 912]], h_C.stoneDD);
    h_poly(c, [[440, 818], [626, 846], [624, 858], [440, 834]], h_C.stoneL);
    h_line(c, [[462, 856], [604, 868]], h_C.cream, 24);
    const X = 610, Y = 1130, cyc = .9;
    if (tilt < .06) {
      k.ellipse(c, 607, 884, 22, 24 + Math.sin(t * 7) * 4, 0, h_C.cream);
      for (let i = 0; i < 3; i++) {
        const u = (t / cyc + i / 3) % 1, y = k.lerp(890, Y, u * u);
        if (u < .5) h_poly(c, [[596, 884], [618, 884], [612, y], [603, y]], h_C.cream);
        k.ellipse(c, 607, y, 21, 26 + u * 14, 0, h_C.cream);
      }
    }
    k.ellipse(c, 640, 1480, 330, 60, 0, h_C.greenDD);
    const H = 350 * (1 - tilt);
    if (H > 5) {
      h_poly(c, [[X - 318, Y], [X + 318, Y], [X + 235, Y + H], [X - 235, Y + H]], h_C.brick); k.ellipse(c, X, Y + H, 235, 48 * (1 - tilt), 0, h_C.brick);
      h_poly(c, [[X + 120, Y], [X + 318, Y], [X + 235, Y + H], [X + 90, Y + H + 40 * (1 - tilt)]], h_C.brickD);
      h_poly(c, [[X - 260, Y + 40], [X - 205, Y + 60], [X - 170, Y + H], [X - 205, Y + H]], h_C.brickL);
    }
    // back rim first, then the drops that fall in front of it, then the milk surface
    k.ellipse(c, X, Y, 320, ry + 24, 0, h_C.brickD); k.ellipse(c, X, Y - 6, 312, ry + 16, 0, h_C.brickL);
    k.ellipse(c, X, Y, 290, ry, 0, h_C.creamDD); k.ellipse(c, X, Y + 5, 282, Math.max(0, ry - 7), 0, h_C.cream);
    if (tilt < .06) for (let i = 0; i < 3; i++) {
      const u = (t / cyc + i / 3) % 1, y = k.lerp(890, Y, u * u);
      k.ellipse(c, 607, y, 21, 26 + u * 14, 0, h_C.cream, y > Y - 100 ? h_C.creamDD : null, 8);
    }
    for (let i = 0; i < 3; i++) {
      const a = (t / cyc + i / 3) % 1;
      k.alpha(c, 1 - a, () => k.ellipse(c, X, Y + 4, 30 + a * 225, (30 + a * 225) / 290 * ry * .92, 0, null, h_C.creamDD, 12));
    }
    const sc = k.prog(t, 3.2, 3.6, k.back) * (1 - k.prog(t, 3.95, 4.3, k.in));
    if (sc > 0) k.at(c, 720 + 620 * (1 - sc), 930, 1, -.1 + Math.sin(t * 7) * .02, () => {
      k.rect(c, 120, -22, 420, 46, 20, h_C.stoneDD); k.ellipse(c, 0, -14, 130, 74, 0, h_C.black); k.circle(c, 24, -54, 22, h_C.blk3);
      c.beginPath(); c.arc(0, -10, 150, 0, Math.PI); c.closePath(); c.fillStyle = h_C.stone; c.fill(); h_box(c, -150, -20, 300, 22, h_C.stoneL);
    });
  });
  h_grain(c, k, 2);
  const gr = k.prog(t, 4.2, 4.65, k.inOut), r = k.prog(t, 4.67, d, h_sm);
  if (gr > 0) {
    if (r > 0) window.SCENES[2](c, 0, h_D[2], k);
    if (r < 1) {
      const O = k.lerp(480, 1180, gr), R = k.lerp(425, 790, gr), x = k.lerp(555, 540, gr) + r * 1800, y = k.lerp(805, 960, gr);
      k.circle(c, x, y, O, h_C.brickD); k.circle(c, x, y, k.lerp(R, O, .72), h_C.brick); k.circle(c, x, y, k.lerp(R, O, .3), h_C.brickL);
      k.circle(c, x, y, R + 14, h_C.creamDD); k.circle(c, x, y, R, h_C.cream);
      for (let i = 0; i < 4; i++) { const a = ((t - 4.2) * .55 + i / 4) % 1; k.alpha(c, Math.min(1, (1 - a) * 2.2), () => k.circle(c, x, y, R * (.06 + a * .86), null, i % 2 ? h_C.creamD : h_C.creamDD, 26)); }
      k.circle(c, x, y, R * .06, h_C.creamDD);
      k.at(c, x, y, gr, r * 2.2, () => h_leaf(c, k, 130, 250, 270, -.5, h_C.green, h_C.greenD));
    }
  }
};

window.SCENES[2] = (c, t, d, k) => {
  const A = () => h_cam(c, k, 540, 960 + k.prog(t, 2.4, 3.2) * 60, 1.03 + t * .035, 0, () => {
    h_hall(c, k, t);
    k.rect(c, 445, -300, 190, 560, 0, h_C.aquaDD); h_box(c, 470, -300, 40, 560, h_C.aquaD); k.rect(c, 415, 230, 250, 56, 12, h_C.aquaDD);
    h_stream(c, k, 540, 280, 800, 74, t);
    h_box(c, -400, 1180, 1880, 1140, h_C.brickD); h_box(c, -400, 1160, 1880, 70, h_C.creamD); h_box(c, -400, 1216, 1880, 22, h_C.creamDD);
    for (let i = 0; i < 4; i++) { k.rect(c, -250 + i * 400, 1310, 360, 250, 16, h_C.brick); k.rect(c, -250 + i * 400, 1600, 360, 270, 16, h_C.brick); k.rect(c, -130 + i * 400, 1400, 120, 34, 16, h_C.stone); k.rect(c, -130 + i * 400, 1700, 120, 34, 16, h_C.stone); }
    k.rect(c, 60, 1140, 960, 50, 24, h_C.cream);
    // a hand scoop digs in, lifts a load and tips it back
    const inn = k.prog(t, .25, .8, k.back), dig = k.prog(t, 1.0, 1.35, k.in), lift = k.prog(t, 1.55, 2.1, k.back), tip = k.prog(t, 2.35, 2.75);
    const sx = 850 + (1 - inn) * 500 - dig * 90 + lift * 70, sy = 640 + dig * 250 - lift * 330, rot = -.25 - dig * .35 + lift * .5 - tip * 1.0;
    const load = k.clamp((t - 1.3) / .2) * (1 - k.prog(t, 2.5, 3.1, k.linear));
    if (tip > .25 && load > .02) h_stream(c, k, sx - 130, sy + 60, 1000, 62 * load + 14, t);
    if (inn > 0) k.at(c, sx, sy, 1.1, rot, () => {
      k.rect(c, 120, -26, 330, 54, 24, h_C.brickDD); k.rect(c, 400, -36, 70, 74, 30, h_C.brickD);
      if (load > .02) { k.ellipse(c, 0, -14, 138, 86 * load, 0, h_C.black); k.ellipse(c, 30, -50 * load, 40, 16 * load, 0, h_C.blk3); }
      c.beginPath(); c.arc(0, -10, 158, 0, Math.PI); c.closePath(); c.fillStyle = h_C.brick; c.fill();
      c.beginPath(); c.arc(0, -10, 158, 0, Math.PI * .42); c.lineTo(0, -10); c.closePath(); c.fillStyle = h_C.brickD; c.fill();
      k.rect(c, -166, -26, 332, 30, 14, h_C.brickL);
    });
    h_mound(c, k, 540, 1150, 880, 410 + t * 10, t);
  });
  const B = () => {
    const m = k.prog(t, 3.5, 7.2, k.linear), z1 = k.prog(t, 4.75, 5.4), z2 = k.prog(t, 6.6, 7.1), an = t * 1.7;
    const ring = (x, yc, R, e, th) => [x - e * Math.sin(th), yc + R * Math.cos(th)];
    const band = (x0, x1, yc, R, e, a, b, f) => { const L = [], Q = []; for (let i = 0; i <= 12; i++) { const th = k.lerp(a, b, i / 12); L.push(ring(x0, yc, R, e, th)); Q.unshift(ring(x1, yc, R, e, th)); } h_poly(c, L.concat(Q), f); };
    const cyl = (x0, x1, yc, R, e, dir) => {
      band(x0, x1, yc, R, e, 0, Math.PI, h_C.aquaD); band(x0, x1, yc, R, e, 0, .9, h_C.aquaDD); band(x0, x1, yc, R, e, 1.95, 2.4, h_C.aquaL);
      for (let i = 0; i < 3; i++) { let th = (i * 2.094 + an) % k.TAU; if (dir < 0) th = k.TAU - th; if (th < Math.PI - .1) band(x0, x1, yc, R, e, th, th + .09, h_C.sea); }
    };
    const cap = (x, yc, R, e) => { k.ellipse(c, x, yc, e, R, 0, h_C.aqua); k.ellipse(c, x, yc, e * .55, R * .55, 0, h_C.aquaDD); k.rect(c, x - 4, yc - R * .2, 70, R * .4, 8, h_C.stone); };
    h_cam(c, k, k.lerp(540, 480, z2), k.lerp(k.lerp(1010, 935, z1), 830, z2), k.lerp(k.lerp(1.12, 1.0, z1), 1.13, z2), 0, () => {
      h_hall(c, k, t);
      h_box(c, 360, -400, 30, 700, h_C.aquaDD); h_box(c, 690, -400, 30, 700, h_C.aquaDD);
      const ch = [[770, 560], [900, 620], [790, 705], [560, 715], [540, 770]];
      k.path(c, ch, 1, h_C.aquaDD, 116, true); k.path(c, ch, 1, h_C.aqua, 84, true); k.path(c, ch, k.prog(t, 3.1, 3.5, k.linear), h_C.black, 54, true);
      k.rect(c, 262, 258, 580, 420, 180, '#23606B'); k.rect(c, 250, 245, 580, 420, 180, h_C.sea); k.rect(c, 330, 262, 330, 26, 13, h_C.aqua);
      k.rect(c, 304, 304, 472, 302, 130, h_C.cream, h_C.aquaDD, 18);
      h_clip(c, () => c.roundRect(314, 314, 452, 282, 120), () => {
        for (let i = 0; i < 14; i++) { const u = (t * .3 + i / 14) % 1, x = 480 + u * 285, y = 455 + Math.sin(i * 2.4 + u * 5) * (26 + u * 84); k.circle(c, x, y, 25, h_C.black); k.circle(c, x + 20, y + 12, 17, h_C.black); }
      });
      // inlet pipe, cut open so the oil drops can be followed into the vessel
      k.rect(c, -420, 396, 765, 116, 10, h_C.aquaDD); h_box(c, -420, 418, 765, 72, '#FFFBF0');
      for (const x of [10, 200]) { h_box(c, x, 376, 40, 42, h_C.aquaD); h_box(c, x, 490, 40, 42, h_C.aquaD); }
      for (let i = 0; i < 9; i++) {
        const x = -410 + ((i * 104 + t * 170) % 936), q = Math.max(0, x - 360), s = 1 - k.clamp((x - 470) / 56);
        k.at(c, x, 454 + q * q * .0016, s, 0, () => { h_poly(c, [[-46, 0], [-8, -23], [-8, 23]], h_C.oil); k.ellipse(c, 0, 0, 30, 25, 0, h_C.oil); k.ellipse(c, 8, -8, 10, 7, 0, h_C.oilL); });
      }
      const pu = k.prog(t, 6.9, 7.35, k.back);
      if (pu > 0) { const b = Math.sin(t * 6) * 8; k.arrow(c, 62 + b, 318, 160 + b, 318, pu, h_C.gold, 28); }
      // two-roll mill
      for (const x of [30, 950]) { k.rect(c, x, 800, 110, 720, 20, h_C.brickDD); k.rect(c, x, 800, 88, 720, 20, h_C.brickD); k.rect(c, x + 10, 880, 68, 90, 12, h_C.stone); k.rect(c, x + 10, 1185, 68, 100, 12, h_C.stone); }
      cyl(130, 930, 925, 90, 18, -1); cap(930, 925, 90, 18);
      h_box(c, 130, 1012, 800, 20, h_C.aquaDD);
      const dk = k.clamp((m - .15) / .5);
      k.rect(c, 262, 962, 536, 66, 33, h_C.creamDD); k.rect(c, 262, 956, 536, 62, 31, h_C.cream);
      if (dk > 0) k.rect(c, 530 - 262 * dk, 958, 524 * dk, 60, 30 * dk, h_C.black);
      for (let i = 0; i < 5; i++) h_arc(c, 320 + i * 105, 988, 17, an * 2 + i, an * 2 + i + 3, dk > .7 ? h_C.blk3 : h_C.creamDD, 9);
      const f = k.prog(t, 3.4, 3.6, k.in);
      if (f > 0) {
        h_stream(c, k, 540, 775, k.lerp(775, 985, f), 58, t);
        for (let i = 0; i < 6; i++) { const u = (t * 1.5 + i / 6) % 1; h_box(c, 540 + (i % 2 ? 1 : -1) * (40 + k.rand(i) * 26), 790 + u * 180, 15, 15, h_C.black); }
        h_poly(c, [[540 - 120 * f, 1010], [500, 960 - 12 * f], [540, 940], [585, 960 - 12 * f], [540 + 120 * f, 1010]], h_C.black);
      }
      const YC = 1230, R = 200, E = 40, RS = 232, x0 = 262, x1 = 800;
      cyl(130, 930, YC, R, E, 1);
      band(x0, x1, YC, RS, E * 1.1, 0, Math.PI, h_C.cream); band(x0, x1, YC, RS, E * 1.1, 0, .8, h_C.creamD); band(x0, x1, YC, RS, E * 1.1, 2.1, 2.4, '#FFFFFF');
      const P = (x, th) => { const q = k.clamp(th, 0, Math.PI); return ring(k.clamp(x, x0, x1), YC, RS, E * 1.1, q); };
      if (m > 0) for (let i = 0; i < 8; i++) {
        const th = (i * k.TAU / 8 + an) % k.TAU, hh = .4 * (.22 + m) * k.clamp(m * 9);
        if (th > Math.PI + hh) continue;
        for (let j = 0; j < 3; j++) {
          const cx = x0 + 538 * (j + .5 + (k.rand(i * 3 + j) - .5) * .5) / 3, hl = 180 * (.3 + m);
          h_poly(c, [P(cx - hl, th), P(cx - hl * .6, th + hh), P(cx + hl * .5, th + hh * .8), P(cx + hl, th + hh * .2), P(cx + hl * .6, th - hh), P(cx - hl * .5, th - hh * .9)], h_C.black);
        }
      }
      const so = k.clamp((m - .76) / .24);
      if (so > 0) {
        band(x0, x1, YC, RS, E * 1.1, 0, Math.PI * so, h_C.black);
        if (so > .75) for (let i = 0; i < 4; i++) { const th = (i * k.TAU / 4 + an) % k.TAU; if (th < Math.PI * so - .12) band(x0 + 40 + i * 50, x1 - 160 + i * 30, YC, RS, E * 1.1, th, th + .1, h_C.blk3); }
      }
      // cut edge shows how thick the sheet is, then the bare metal end in front of it
      k.ellipse(c, x1, YC, E * 1.1, RS, 0, m > .7 ? h_C.blk2 : h_C.creamDD);
      cyl(x1 + 6, 930, YC, R, E, 1); cap(930, YC, R, E);
      // bed plate, floor and finished sheets
      k.rect(c, 0, 1490, 1080, 130, 18, h_C.brickDD); k.rect(c, 0, 1490, 1080, 100, 18, h_C.brick);
      for (let i = 0; i < 6; i++) k.circle(c, 90 + i * 180, 1540, 22, h_C.brickDD);
      h_poly(c, [[0, 1620], [1080, 1620], [1180, 1690], [-100, 1690]], h_C.stoneDD);
      for (let i = 0; i < 4; i++) { k.rect(c, 40 + (i % 2) * 18, 1870 - i * 48, 430, 44, 20, h_C.black); h_box(c, 80 + (i % 2) * 18, 1878 - i * 48, 260, 10, h_C.blk3); }
      for (let i = 0; i < 4; i++) { k.rect(c, 590 + (i % 2) * 18, 1870 - i * 48, 430, 44, 20, i % 2 ? h_C.creamD : h_C.cream); h_box(c, 620 + (i % 2) * 18, 1900 - i * 48, 370, 10, h_C.creamDD); }
    });
  };
  h_slide(c, k, k.prog(t, 3.1, 3.42), A, B);
  h_grain(c, k, 3); h_end(c, t, d, k, 3, 'roller');
};

window.SCENES[3] = (c, t, d, k) => {
  const wo = Object.assign({}, h_CT, { sp: 12, rimD: h_C.greenDD });
  const A = () => h_cam(c, k, 540 - t * 8, 960, 1.02 + t * .012, 0, () => {
    h_garage(c, k, t, 840);
    const a = t * .55, R = 445, X = 450, Y = 795;
    k.ellipse(c, X + 20, 1248, 420, 40, 0, '#6B5435');
    h_poly(c, [[-400, 90], [500, 90], [800, 250], [900, 480], [-400, 480]], h_C.aquaDD); h_box(c, -400, 130, 860, 26, h_C.aquaD);
    h_wheel(c, k, X, Y, R, a, wo);
    h_arc(c, X, Y, 510, 3.3, 5.75, '#23606B', 74); h_arc(c, X, Y, 520, 3.3, 5.75, h_C.aquaDD, 50);
    const off = k.prog(t, 3.3, 3.85, k.linear);
    for (let i = 0; i < 5; i++) {
      const p = k.prog(t, 1.15 + i * .2, 1.33 + i * .2, k.back); if (p <= 0 || off >= 1) continue;
      const q = -2.1 + i * .62 + a, rr = R * .74 + off * 260, x = X + Math.cos(q) * rr, y = Y + Math.sin(q) * rr + off * off * 1000;
      k.at(c, x, y, p * (1 - off * .4), i + off * 3, () => { k.circle(c, 0, 0, 50, h_C.oil); for (let j = 0; j < 6; j++) k.circle(c, Math.cos(j * 1.05) * 54, Math.sin(j * 1.05) * 54, 14 + (j % 3) * 7, h_C.oil); k.circle(c, 10, -12, 16, h_C.oilL); });
    }
  });
  const B = () => h_cam(c, k, 540, 960, 1.0 + (t - 4) * .014, 0, () => {
    h_garage(c, k, t, 800);
    const dx = -90 * (1 - k.prog(t, 3.9, 5.6, k.out)) + (t - 4) * 8, bob = Math.sin(t * 14) * 3, G = 1240, R = 320, Y = G - R, spin = dx / R;
    c.save(); c.translate(dx, 0);
    k.ellipse(c, 690, G + 8, 360, 36, 0, '#6B5435'); k.ellipse(c, -90, G + 8, 360, 36, 0, '#6B5435');
    c.save(); c.translate(0, bob);
    // chassis rail through both hubs, with springs
    h_box(c, -500, 868, 1490, 56, h_C.brickDD); h_box(c, -500, 868, 1490, 16, h_C.brickD);
    // bench seat: back, then cushion
    h_poly(c, [[-120, 410], [-40, 380], [10, 400], [70, 700], [-60, 720]], h_C.creamDD); h_poly(c, [[-120, 410], [-50, 380], [-16, 400], [40, 700], [-60, 720]], h_C.creamD);
    for (let i = 0; i < 3; i++) h_line(c, [[-88 + i * 14, 470 + i * 75], [4 + i * 14, 455 + i * 75]], h_C.creamDD, 12);
    k.rect(c, -20, 640, 270, 90, 36, h_C.creamDD); k.rect(c, -20, 632, 270, 72, 34, h_C.creamD);
    // body tub, floor and scuttle in one piece
    h_poly(c, [[-500, 560], [-120, 560], [-70, 715], [270, 715], [330, 800], [372, 800], [385, 470], [440, 440], [470, 880], [-500, 880]], '#23606B');
    h_poly(c, [[-500, 545], [-130, 545], [-80, 700], [262, 700], [322, 785], [360, 785], [373, 458], [430, 428], [458, 868], [-500, 868]], h_C.aquaDD);
    h_box(c, -40, 760, 290, 18, h_C.aquaD);
    // bonnet, louvres and radiator
    h_poly(c, [[425, 445], [470, 420], [880, 470], [905, 500], [905, 868], [425, 868]], h_C.aquaDD);
    h_poly(c, [[425, 445], [470, 420], [880, 470], [905, 500], [905, 530], [425, 490]], h_C.aquaD);
    for (let i = 0; i < 5; i++) h_line(c, [[520 + i * 62, 540 + i * 5], [520 + i * 62, 640]], '#1F5862', 18);
    k.rect(c, 896, 452, 66, 420, 20, h_C.stoneDD); k.rect(c, 896, 452, 46, 420, 20, h_C.stone); k.rect(c, 906, 424, 34, 36, 8, h_C.stoneDD);
    // steering column runs from the dash up to the wheel
    h_line(c, [[405, 600], [285, 420]], h_C.brickDD, 24); k.ellipse(c, 285, 420, 122, 32, -.588, null, h_C.brickDD, 24); k.ellipse(c, 283, 416, 122, 32, -.588, null, h_C.stone, 9); k.circle(c, 285, 420, 22, h_C.stone);
    // lamp on its bracket
    h_line(c, [[930, 690], [975, 640]], h_C.brickDD, 22); k.circle(c, 975, 600, 58, h_C.stoneDD); k.ellipse(c, 1000, 600, 28, 54, 0, h_C.cream);
    // running board
    k.rect(c, 210, 1010, 210, 40, 12, h_C.brickDD); h_line(c, [[290, 915], [290, 1015]], h_C.brickDD, 20);
    c.restore();
    for (const X of [-90, 690]) {
      h_wheel(c, k, X, Y, R, spin, wo);
      h_arc(c, X, Y + bob, 362, 3.35, 5.85, '#23606B', 56); h_arc(c, X, Y + bob - 8, 366, 3.35, 5.85, h_C.sea, 34);
    }
    const gl = k.prog(t, 5.3, 6.1);
    if (gl > 0 && gl < 1) h_arc(c, 690, Y, R * .76, -2.6 + gl * 2.6, -2.1 + gl * 2.6, h_C.gold, 30);
    [[620, 470, 6.2], [975, 560, 6.45], [90, 560, 6.7]].forEach((s, i) => { const p = k.prog(t, s[2], s[2] + .35, k.back); h_star(c, k, s[0], s[1], 84 * p * (.9 + Math.sin(t * 4 + i) * .1), t * .5); });
    c.restore();
  });
  const C = () => {
    const w = k.prog(t, 7.5, 8.35, h_sm), dp = k.lerp(95, 12, w), ri = 375, R = ri + dp, G = 1250, X = 420, Y = G - R, n = 14, g0 = -.36, pit = k.TAU / n;
    const a = g0 - pit / 2 + 5 * pit * w;
    h_garage(c, k, t, 960);
    k.ellipse(c, X, G + 6, 360, 36, 0, '#6B5435');
    for (let i = 0; i < 20; i++) {
      const q = t - 7.6 - i * .04; if (q < 0) continue;
      const u = k.clamp(q / .42), x = X - 40 - u * (60 + k.rand(i) * 300), y = G + 14 + k.rand(i + 8) * 56 - Math.sin(u * Math.PI) * (60 + k.rand(i + 4) * 90);
      k.at(c, x, y, 1, i + u * 4, () => k.rect(c, -25, -17, 50, 34, 9, i % 3 ? h_C.cream : h_C.creamD));
    }
    h_wheel(c, k, X, Y, R, a, Object.assign({}, wo, { dep: dp / R, base: 385, n, lug: h_C.creamD }));
    // bracket: one tick on the groove floor, one on the block tops
    const p = k.prog(t, 7.3, 7.55, k.back);
    if (p > 0) k.at(c, X, Y, 1, g0, () => {
      for (const s of [[h_C.brickDD, 36], [h_C.gold, 20]]) {
        h_line(c, [[ri - 14, 0], [R + 14, 0]], s[0], s[1]);
        h_line(c, [[ri - 14, -42 * p], [ri - 14, 42 * p]], s[0], s[1]);
        h_line(c, [[R + 14, -62 * p], [R + 14, 62 * p]], s[0], s[1]);
      }
    });
    h_label(c, k, 'TREAD DEPTH', 500, 235, 70, k.prog(t, 7.4, 7.75, k.back));
  };
  if (t < 5.5) h_slide(c, k, k.prog(t, 4.0, 4.32), A, B); else h_slide(c, k, k.prog(t, 7.0, 7.3), B, C);
  h_grain(c, k, 4); h_end(c, t, d, k, 4, 'cream');
};

window.SCENES[4] = (c, t, d, k) => {
  const cl = [[0, .24], [0, .7], [2, .46], [2, .8], [3, .2], [4, .62], [5, .34], [5, .5], [5, .8]];
  const arr = j => 5.45 + j * .15, tie = k.prog(t, 6.9, 7.5, k.back);
  const q = .6 * k.prog(t, 8.85, 9.7) * (1 - k.spring((t - 9.75) / .7)) + k.prog(t, 10.0, 10.8) * (1 - k.spring((t - 10.85) / .55));
  const am = 1 - .22 * tie;
  const S = (i, u, T = t, a = am) => [-160 + 1400 * u + 100 * a * Math.sin(u * 12 + i * 2.1 + T * .35), 480 + i * 103 + 84 * a * Math.cos(u * 10 + i * 1.7 + T * .5)];
  const sh = p => { const w = k.clamp((p[1] - 380) / 800); return [p[0] - q * 230 * w * w, p[1] + q * 20 * w]; };
  // road peaks travel left; each tip position is known, so a strand can hook on it
  const V = 297, scf = T => V * (k.clamp(T - .5, 0, 3.7) + k.clamp(T - 8.6, 0, 2.8));
  const tipX = (n, T) => 548 + 270 * n - scf(T) + scf(.95);
  const drop = T => 130 * k.prog(T, 4.2, 4.8) - 85 * k.prog(T, 8.3, 8.8);
  const tip = (n, T) => [tipX(n, T), 1030 + k.rand(n + 40) * 50 + drop(T)];
  const ev = [[6, .5, .9, 2.0, 1, 1], [5, .5, 2.1, 3.1, 1, 1], [6, .78, 2.55, 3.7, 1, 0], [6, .74, 8.85, 9.75, .78, 0], [5, .66, 9.95, 10.85, .78, 0], [6, .42, 9.95, 10.85, .78, 0]].map(e => {
    const x = S(e[0], e[1], e[2], e[4])[0], n = Math.ceil((x - tipX(0, e[2])) / 270), t0 = e[2] + (tipX(n, e[2]) - x) / V, t1 = e[3];
    const w = k.prog(t, t0 - .1, t0 + .1, k.out) * (t < t1 ? 1 : e[5] ? 1 - k.prog(t, t1, t1 + .2, k.out) : 1 - k.spring((t - t1) / .6));
    return { i: e[0], u: e[1], t1, br: e[5], w, p: tip(n, Math.min(t, t1)) };
  });
  const C = cl.map((g, j) => { const a = S(g[0], g[1]), b = S(g[0] + 1, g[1]); return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, b: k.prog(t, arr(j), arr(j) + .4, k.back), u: g[1], i: g[0] }; });
  const pt = (i, u) => {
    let p = S(i, u);
    for (const g of C) if (g.i === i || g.i === i - 1) { const e = (u - g.u) / .055, w = g.b * .82 * Math.exp(-e * e); p = [k.lerp(p[0], g.x, w), k.lerp(p[1], g.y, w)]; }
    p = sh(p);
    for (const e of ev) if (e.i === i && e.w) { const w = e.w * Math.exp(-Math.abs(u - e.u) / .05); p = [k.lerp(p[0], e.p[0] - 4, w), k.lerp(p[1], e.p[1] - 8, w)]; }
    return p;
  };
  const seg = (i, a, b) => { const r = [], n = Math.max(6, Math.round((b - a) * 100)); for (let j = 0; j <= n; j++) r.push(pt(i, a + (b - a) * j / n)); return r; };
  const z0 = k.prog(t, 1.0, 1.5) * (1 - k.prog(t, 4.1, 4.6)), z1 = k.prog(t, 5.1, 5.5) * (1 - k.prog(t, 6.75, 7.2)), z2 = k.prog(t, 8.35, 8.75) * (1 - k.prog(t, 11.0, 11.4));
  const inside = () => h_cam(c, k, 540 + z1 * 40 - z2 * 20 - z0 * 20, 960 - z1 * 190 + z2 * 60 + z0 * 60, 1.02 + z1 * .3 + z2 * .16 + z0 * .14, 0, () => {
    h_box(c, -400, -400, 1880, 2720, h_C.aquaDD);
    for (let i = 0; i < 7; i++) k.ellipse(c, k.rand(i + 2) * 1200 - 60, 100 + i * 190, 230, 120, k.rand(i) * 3, '#3A828E');
    for (let i = 0; i < 4; i++) h_line(c, Array.from({ length: 40 }, (_, j) => [-200 + j * 38, 140 + i * 300 + Math.sin(j * .34 + i * 2 + t * .3) * 90]), '#5199A3', 30);
    const L = [];
    for (let i = 0; i < 7; i++) {
      const br = i === 6 ? 2.0 : i === 5 ? 3.1 : 99;
      if (t > br) { const g = k.lerp(.07, .012, k.prog(t, arr(7), arr(7) + .5)) * k.prog(t, br, br + .2, k.out); L.push([i, seg(i, 0, .5 - g)], [i, seg(i, .5 + g, 1)]); }
      else L.push([i, seg(i, 0, 1)]);
    }
    L.forEach(o => { const i = o[0], s = o[1]; h_line(c, s.map(p => [p[0] + 8, p[1] + 12]), '#1F5862', 48); h_line(c, s, i % 2 ? h_C.creamD : h_C.cream, 42); h_line(c, s.map(p => [p[0] - 3, p[1] - 10]), i % 2 ? h_C.cream : '#FFFFFF', 9); });
    // the road
    const n0 = Math.floor((-420 - tipX(0, t)) / 270), dy = drop(t), pk = [[-700, 2320], [-700, 1340 + dy]], pl = [];
    for (let n = n0; n < n0 + 9; n++) { const p = tip(n, t); pk.push([p[0] - 105, 1340 + dy], [p[0] - 14, p[1] + 8], [p[0] + 8, p[1]], [p[0] + 52, p[1] + 50]); pl.push(p); }
    pk.push([1900, 1340 + dy], [1900, 2320]); h_poly(c, pk, h_C.stone);
    pl.forEach(p => h_poly(c, [[p[0] + 8, p[1]], [p[0] + 52, p[1] + 50], [p[0] + 165, 1342 + dy], [p[0] + 30, 1350 + dy]], h_C.stoneDD));
    h_box(c, -400, 1335 + dy, 1880, 1000, h_C.stoneDD);
    for (let n = n0; n < n0 + 9; n++) for (let j = 0; j < 4; j++) { const x = tipX(n, t) + (j % 2) * 135, r = k.rand(n * 5 + j), y = 1420 + j * 150 + dy; k.ellipse(c, x + 8, y + 10, 100 + r * 16, 56, r - .5, '#7D6646'); k.ellipse(c, x, y, 100 + r * 16, 56, r - .5, r > .5 ? h_C.stoneD : '#AF9871'); }
    // hooked strands pass over the tip they are caught on
    ev.forEach(e => { if (t < e.t1 && e.w > .5) { const s = seg(e.i, e.u - .035, e.u + .035); h_line(c, s, e.i % 2 ? h_C.creamD : h_C.cream, 42); } });
    // torn bits
    ev.slice(0, 3).forEach((b, i) => { const e = t - b.t1; if (e > 0 && e < 2) for (let j = 0; j < 2; j++) k.at(c, b.p[0] + (j ? 90 : 0) - e * (110 - j * 190), b.p[1] - 30 - e * (420 + j * 90) + e * e * 640, (i === 2 ? .55 : .85) - j * .25, -e * 3 + j, () => { const s = [[-90, 10], [-36, -32], [28, 26], [90, -10]]; k.path(c, s, 1, h_C.creamDD, 56, true); k.path(c, s, 1, h_C.cream, 40, true); }); });
    C.forEach((g, j) => {
      const p = k.prog(t, arr(j) - .8, arr(j), k.out); if (p <= 0) return;
      const e = sh([g.x, g.y]), sd = j % 2 ? 1 : -1, x = e[0] + (1 - p) * sd * 760, y = e[1] - (1 - p) * 620;
      const f = t - arr(j), f2 = Math.max(k.clamp(1 - Math.abs(t - 7.3) / .5), k.clamp(1 - Math.abs(t - 10.8) / .7));
      if (f > 0 && f < .7) k.circle(c, x, y, 90 + f * 110, null, h_C.gold, 26 * (1 - f / .7) + 1);
      h_cluster(c, k, x, y, .98, (1 - p) * 3 * sd + j);
      if (f > 0) for (const s of [-1, 1]) k.circle(c, x + s * 86, y + s * 12, Math.max(0, (22 + f2 * 14) * k.back(k.clamp(f / .3))), h_C.gold);
    });
  });
  const r = k.lerp(350, 1400, k.prog(t, .3, 1.05, k.in));
  if (r < 1390) {
    h_box(c, 0, 0, 1080, 1920, h_C.black);
    h_cam(c, k, 540, 960, 1 + t * .5, 0, () => { for (let j = -2; j < 9; j++) for (let i = -1; i < 4; i++) { const x = i * 330 - 90, y = j * 250 + (i & 1) * 125; h_poly(c, [[x, y + 40], [x + 280, y], [x + 280, y + 190], [x, y + 230]], h_C.blk2); h_poly(c, [[x, y + 40], [x + 280, y], [x + 280, y + 34], [x, y + 74]], h_C.blk3); } });
    h_clip(c, () => c.arc(540, 800, r, 0, k.TAU), inside);
    k.circle(c, 540, 800, r, null, h_C.gold, 34);
  } else inside();
  if (t < 5) h_label(c, k, 'LOOSE', 540, 270, 84, k.prog(t, 2.5, 2.85, k.back) * (1 - k.prog(t, 4.5, 4.8)));
  else { h_label(c, k, 'LOCKED', 540, 270, 84, k.prog(t, 7.25, 7.6, k.back) * (1 - k.prog(t, 8.1, 8.35))); h_label(c, k, 'HOLDS', 540, 270, 84, k.prog(t, 10.3, 10.6, k.back)); }
  h_grain(c, k, 5); h_end(c, t, d, k, 5, 'black');
};

window.SCENES[5] = (c, t, d, k) => {
  const A = () => h_cam(c, k, 540, 960 - t * 5, 1.01 + t * .012, 0, () => {
    h_seaside(c, k, t);
    const Y = 880, R = 288, a = t * .06;
    h_poly(c, [[-60, 1160], [1140, 1160], [1240, 1290], [60, 1290]], h_C.stoneDD);
    h_wheel(c, k, 250, Y, R, a, h_CT); h_wheel(c, k, 832, Y, R, a, h_BT);
    const pr = i => k.clamp(.35 + k.prog(t, .1 + i * .12, 1.15 + i * .12, k.out) * .65);
    const wall = fn => h_clip(c, () => { c.arc(250, Y, R * .905, 0, k.TAU); c.moveTo(250 + R * .575, Y); c.arc(250, Y, R * .575, 0, k.TAU, true); }, fn);
    // pale tire: rays reach the surface, then fade in steps as they sink in
    [-1.95, -1.47, -1.0].forEach((g, i) => {
      const sx = 480 + i * 22, sy = 300, ex = 250 + Math.cos(g) * R * .92, ey = Y + Math.sin(g) * R * .92, l = Math.hypot(ex - sx, ey - sy), ux = (ex - sx) / l, uy = (ey - sy) / l, p = pr(i);
      const sink = k.prog(t, .9 + i * .12, 1.5 + i * .12, k.out);
      if (sink > 0) wall(() => {
        for (let j = 0; j < 3; j++) {
          const s0 = j * 42, s1 = Math.min(s0 + 42, 126 * sink); if (s1 <= s0) continue;
          k.alpha(c, [.8, .5, .24][j], () => h_poly(c, [[ex + ux * s0 - uy * 18, ey + uy * s0 + ux * 18], [ex + ux * s1 - uy * 18, ey + uy * s1 + ux * 18], [ex + ux * s1 + uy * 18, ey + uy * s1 - ux * 18], [ex + ux * s0 + uy * 18, ey + uy * s0 - ux * 18]], h_C.gold));
        }
      });
      h_ray(c, k, sx, sy, ex - ux * 16, ey - uy * 16, p, t + i * .3);
    });
    // black tire: rays stop at the surface
    [-2.35, -1.95, -1.55].forEach((g, i) => {
      const x = 832 + Math.cos(g) * (R + 26), y = Y + Math.sin(g) * (R + 26), p = pr(i);
      h_ray(c, k, 556 + i * 22, 296, x, y, p, t + i * .3);
      if (p > .98) { const w = 40 + Math.sin(t * 5 + i) * 8, n = g + Math.PI / 2; h_line(c, [[x - Math.cos(n) * w, y - Math.sin(n) * w], [x + Math.cos(n) * w, y + Math.sin(n) * w]], h_C.gold, 26); }
    });
    k.circle(c, 540, 235, 150, '#FFE3A0'); k.circle(c, 540, 235, 112 + Math.sin(t * 3) * 4, h_C.gold);
    // fine branching cracks, kept inside the cream sidewall
    if (t > 2.5) wall(() => {
      [-2.75, -2.2, -1.72, -1.24, -.74, -.2, .5, 2.7].forEach((g, i) => {
        const p = k.prog(t, 2.55 + i * .08, 3.35 + i * .08, k.out); if (p <= 0) return;
        const at = (r, e) => [250 + Math.cos(e) * R * r, Y + Math.sin(e) * R * r], T = [];
        for (let j = 0; j < 6; j++) T.push([.92 - j * .056, g + (k.rand(i * 7 + j) - .5) * .11]);
        const pts = T.map(q => at(q[0], q[1]));
        k.path(c, pts, p, h_C.brickDD, 8);
        [[1, 1], [2, -1], [3, 1]].forEach(b => {
          const s = T[b[0]], bp = k.clamp((p - .25 - b[0] * .12) / .35);
          k.path(c, [at(s[0], s[1]), at(s[0] - .035, s[1] + b[1] * .08), at(s[0] - .05, s[1] + b[1] * .17)], bp, h_C.brickDD, 6);
        });
      });
    });
  });
  const B = () => h_cam(c, k, 540, 960, 1.0 + (t - 4) * .012, 0, () => {
    h_seaside(c, k, t);
    const X = 520, Y = 900, R = 430, a0 = -1.98, a1 = -1.16, L = k.prog(t, 4.45, 5.05, k.back), up = L * 118;
    const sec = (x, y) => { c.moveTo(x + Math.cos(a0) * R * .58, y + Math.sin(a0) * R * .58); c.arc(x, y, R * 1.01, a0, a1); c.arc(x, y, R * .58, a1, a0, true); c.closePath(); };
    h_poly(c, [[180, 1320], [860, 1320], [1060, 1420], [360, 1430]], h_C.stoneDD);
    if (L > 0) {
      h_clip(c, () => { c.rect(-400, -400, 1880, 2720); sec(X, Y); }, () => h_wheel(c, k, X, Y, R, .1, h_BT), 'evenodd');
      const e = (r, dx) => [X + Math.cos(a0) * r + dx, Y + Math.sin(a0) * r];
      h_poly(c, [e(R * .58, 0), e(R * .97, 0), e(R * .97, 62), e(R * .58, 62)], h_C.blk2);
      h_poly(c, [[X + Math.cos(a0) * R * .58, Y + Math.sin(a0) * R * .58], [X, Y - R * .58], [X + Math.cos(a1) * R * .58, Y + Math.sin(a1) * R * .58], [X + Math.cos(a1) * R * .58, Y + Math.sin(a1) * R * .58 - 26], [X, Y - R * .58 - 26], [X + Math.cos(a0) * R * .58, Y + Math.sin(a0) * R * .58 - 26]], h_C.blk1);
      for (let i = 7; i >= 1; i--) { c.beginPath(); sec(X + i * 9 * k.clamp(L), Y - up); c.fillStyle = h_C.blk3; c.fill(); }
      c.beginPath(); sec(X, Y - up); c.fillStyle = h_C.black; c.fill();
      h_arc(c, X, Y - up, R * .9, a0 + .08, a1 - .08, h_C.blk2, 14); h_arc(c, X, Y - up, R * .72, a0 + .16, a1 - .3, h_C.blk2, 16);
      k.arrow(c, 950, 505, 822, 505, k.prog(t, 5.3, 5.7, k.back), h_C.gold, 26);
    } else h_wheel(c, k, X, Y, R, .1, h_BT);
  });
  if (t < 4.1) A(); else B();
  h_label(c, k, 'SOLID INSIDE', 540, 245, 74, k.prog(t, 5.1, 5.45, k.back));
  h_grain(c, k, 6); h_end(c, t, d, k, 6, 'black');
};

window.SCENES[6] = (c, t, d, k) => {
  const X = 510, Y = 740, R = 400, G = 1140;
  const A = () => h_cam(c, k, 540, 960, 1.02 + t * .012, 0, () => {
    h_drive(c, k, t);
    h_poly(c, [[-400, 1000], [1480, 1000], [1480, 1120], [1000, 1156], [-400, 1156]], h_C.stoneDD);
    h_box(c, -400, 860, 1880, 50, '#23606B');
    h_clip(c, () => c.rect(-400, -400, 1880, 1264), () => {
      k.ellipse(c, 590, 950, 1050, 730, 0, h_C.aquaDD); k.ellipse(c, 570, 960, 1050, 730, 0, '#86CBCF'); k.ellipse(c, 560, 1010, 900, 720, 0, h_C.aqua);
      h_box(c, -400, 816, 1880, 34, h_C.cream); h_box(c, -400, 850, 1880, 14, h_C.aquaDD);
      k.circle(c, X, Y, 474, '#86CBCF'); k.circle(c, X, Y, 450, h_C.aquaDD);
    });
    k.ellipse(c, X + 20, G + 8, 340, 34, 0, '#7D6646');
    h_wheel(c, k, X, Y, R, .15, Object.assign({}, h_BT, { band: h_C.cream }));
    const p = k.prog(t, 0, 3.7, k.linear), b = -2.75 + p * 6.1, mid = R * .72, bw = R * .2;
    if (p < 1) { h_arc(c, X, Y, mid, b, -2.75 + 6.1, h_C.stoneDD, bw, 'butt'); for (let i = 0; i < 9; i++) { const g = -2.3 + i * .66; if (g > b + .1) k.ellipse(c, X + Math.cos(g) * mid, Y + Math.sin(g) * mid, 34, 24, g, h_C.oil); } }
    const w = b + Math.sin(t * 13) * .13, bx = X + Math.cos(w) * mid, by = Y + Math.sin(w) * mid;
    for (let i = 0; i < 7; i++) { const g = b - .12 - i * .13; k.circle(c, X + Math.cos(g) * mid + Math.sin(i * 4) * 22, Y + Math.sin(g) * mid, 40 - i * 4, '#FFFFFF', h_C.aqua, 8); }
    k.at(c, bx, by, 1, w + Math.PI / 2, () => { k.rect(c, -125, -30, 250, 66, 14, h_C.creamD); for (let i = 0; i < 6; i++) h_box(c, -108 + i * 40, -26, 12, 60, h_C.creamDD); k.rect(c, -145, -98, 290, 78, 34, h_C.brickD); k.rect(c, -118, -90, 236, 24, 12, h_C.brickL); });
    for (let i = 0; i < 9; i++) {
      const u = (t * .55 + i / 9) % 1, x = X + (k.rand(i + 3) - .5) * 720 + Math.sin(t * 2 + i) * 22, y = 1080 - u * (500 + i * 40), r = 22 + (i % 4) * 9;
      if (u < .88) { k.circle(c, x, y, r, '#EAF7F5', h_C.sea, 8); k.circle(c, x - r * .3, y - r * .3, r * .24, '#FFFFFF'); }
      else for (let j = 0; j < 5; j++) { const g = j * 1.257, e = r + (u - .88) * 260; h_line(c, [[x + Math.cos(g) * r, y + Math.sin(g) * r], [x + Math.cos(g) * e, y + Math.sin(g) * e]], h_C.cream, 9); }
    }
  });
  const B = () => {
    const yaw = k.lerp(1.38, .5, k.prog(t, 4.05, 5.0)), z = k.prog(t, 5.25, 5.7) * (1 - k.prog(t, 6.75, 7.1)), z3 = k.prog(t, 8.2, 9.2);
    h_cam(c, k, 540 - z * 120, 960 + z * 20 - z3 * 15, 1.01 + z * .32 + z3 * .05, 0, () => {
      h_drive(c, k, t);
      h_poly(c, [[-400, 300], [1480, 300], [1480, 930], [820, 930], [800, 600], [180, 600], [160, 930], [-400, 930]], h_C.aquaDD);
      h_box(c, 160, 330, 700, 600, '#23606B');
      k.ellipse(c, X + 10, G + 4, 300, 34, 0, h_C.stoneDD);
      const RT = R * .985, W = 370, sq = 1 - .012 * Math.sin(k.clamp((t - 7) / .5) * Math.PI);
      c.save(); c.translate(0, G); c.scale(1, sq); c.translate(0, -G);
      h_tire3(c, k, X, Y, RT, W, yaw, .2 + k.prog(t, 7.2, 9.8, h_sm) * .5, Object.assign({}, h_BT, { band: h_C.cream }));
      c.restore();
      // footprint on the ground, same projection and same width as the tread
      const g = k.prog(t, 7.05, 7.45, k.back);
      if (g > 0) {
        const ca = Math.cos(yaw), sa = Math.sin(yaw), D = RT * 6;
        const P = (s, f, dy) => { const q = D / (D - (-s * sa + f * ca)); return [X + (s * ca + f * sa) * q, Y + RT * q + dy]; };
        const w = W * .47 * k.clamp(g, 0, 1.03), foot = (f0, f1, dy, col) => h_poly(c, [P(-w, f0, dy), P(w, f0, dy), P(w, f1, dy), P(-w, f1, dy)], col);
        foot(20, 150, 12, h_C.goldD); foot(10, 150, 0, h_C.gold);
        for (const s of [-.25, 0, .25]) h_line(c, [P(s * W, 24, 0), P(s * W, 138, 0)], h_C.goldD, 9);
      }
      const cl = k.prog(t, 5.55, 5.9, k.back) * (1 - k.prog(t, 6.8, 7.0));
      if (cl > 0) { const x = X - 185 * Math.cos(yaw) * 1.08 - 8, y0 = 1076, y1 = 1148; h_line(c, [[x, y0], [x, k.lerp(y0, y1, cl)]], h_C.gold, 18); h_line(c, [[x - 60 * cl, y0], [x + 60 * cl, y0]], h_C.gold, 18); h_line(c, [[x - 60 * cl, y1], [x + 60 * cl, y1]], h_C.gold, 18); }
      h_poly(c, [[-400, -400], [1480, -400], [1480, 390], [1000, 440], [540, 405], [100, 440], [-400, 400]], h_C.aquaDD);
      h_poly(c, [[-400, 190], [100, 120], [600, 100], [1100, 150], [1480, 220], [1480, 370], [1000, 420], [540, 385], [100, 420], [-400, 380]], '#86CBCF');
      h_poly(c, [[-400, 190], [100, 120], [600, 100], [1100, 150], [1480, 220], [1480, 262], [1000, 200], [540, 168], [100, 210], [-400, 250]], h_C.aqua);
      h_line(c, [[-400, 330], [100, 350], [540, 318], [1000, 350], [1480, 310]], h_C.cream, 22);
      h_poly(c, [[-400, -400], [1480, -400], [1480, 222], [1100, 152], [600, 102], [100, 122], [-400, 192]], '#CDEBEA');
      k.circle(c, 160, 40, 60, h_C.gold);
    });
    h_label(c, k, 'CONTACT PATCH', 540, 1284, 62, k.prog(t, 7.4, 7.75, k.back));
  };
  if (t < 4) A(); else B();
  h_grain(c, k, 7); h_end(c, t, d, k, 7, 'black');
};

window.SCENES[7] = (c, t, d, k) => {
  const A = () => h_cam(c, k, 540 + t * 12, 960, 1.02 + t * .02, 0, () => {
    h_store(c, k, 0);
    const a = k.lerp(1.5, 1.98, k.prog(t, 0, 1.0, k.back)) + Math.sin(t * 9) * .012, SX = 390, SY = 690, g = k.prog(t, 0, 2.7, k.linear);
    const W = (x, y) => [SX + Math.cos(a) * x - Math.sin(a) * y, SY + Math.sin(a) * x + Math.cos(a) * y];
    k.ellipse(c, 700, 1300, 470, 50, 0, '#8D744F');
    h_mound(c, k, 750, 1306, 460 + g * 320, 130 + g * 190, t);
    k.at(c, SX, SY, 1, a, () => {
      const body = (dx, f) => { c.beginPath(); c.moveTo(-100 + dx, -330); c.bezierCurveTo(-140 + dx, -250, -270 + dx, -220, -262 + dx, 60); c.bezierCurveTo(-256 + dx, 330, -200 + dx, 350, dx, 350); c.bezierCurveTo(200 + dx, 350, 256 + dx, 330, 262 + dx, 60); c.bezierCurveTo(270 + dx, -220, 140 + dx, -250, 100 + dx, -330); c.closePath(); c.fillStyle = f; c.fill(); };
      body(14, h_C.creamDD); body(0, h_C.cream);
      h_poly(c, [[130, -230], [262, -60], [256, 220], [180, 335], [110, 345], [180, 100], [165, -100]], h_C.creamD);
      h_line(c, [[-70, -230], [-110, -90], [-90, 60]], h_C.creamDD, 12); h_line(c, [[40, -220], [60, -60], [20, 110]], h_C.creamDD, 12); h_line(c, [[-190, 260], [-60, 290], [80, 285]], h_C.creamDD, 12);
      k.ellipse(c, 0, -335, 126, 58, 0, h_C.creamDD); k.ellipse(c, 0, -337, 106, 44, 0, h_C.black);
    });
    // powder leaves from inside the opening and spills over the low lip
    const lo = W(98, -338), hi = W(-70, -340), yb = 1262 - g * 130, L = [], Q = [], n = 16;
    for (let i = 0; i <= n; i++) {
      const u = i / n, e = 1 - Math.pow(1 - u, 3), rg = j => (k.rand(Math.floor(i - t * 22) + j) - .5) * 30 * k.clamp(u * 5);
      L.push([k.lerp(lo[0], 684, e) + rg(0), k.lerp(lo[1], yb, u)]);
      Q.unshift([k.lerp(hi[0], 818, e) + rg(400), k.lerp(hi[1], yb, u)]);
    }
    h_poly(c, L.concat(Q), h_C.black);
    for (let i = 0; i < 16; i++) { const u = (t * 1.15 + k.rand(i + 5)) % 1, s = 13 + (i % 3) * 4; k.at(c, 700 + k.rand(i + 60) * 96, k.lerp(lo[1] + 10, yb, u * u * .6 + u * .4), 1, i + t * 5, () => h_box(c, -s / 2, -s / 2, s, s, i % 2 ? h_C.blk3 : h_C.blk2)); }
    for (let i = 0; i < 14; i++) { const u = (t * .95 + i / 14) % 1, sd = i % 2 ? 1 : -1, s = 13 + (i % 3) * 5; k.at(c, 750 + sd * (78 + u * (24 + k.rand(i) * 80)), k.lerp(900, yb + 20, u * u), 1, i + t * 4, () => h_box(c, -s / 2, -s / 2, s, s, h_C.black)); }
    k.at(c, SX, SY, 1, a, () => {
      c.save(); c.beginPath(); c.ellipse(0, -335, 116, 50, 0, .75, Math.PI); c.strokeStyle = h_C.creamD; c.lineWidth = 22; c.lineCap = 'round'; c.stroke(); c.restore();
    });
    k.rect(c, -80, 1600, 420, 400, 14, h_C.stone); h_box(c, -80, 1700, 420, 26, h_C.stoneDD); h_box(c, -80, 1830, 420, 26, h_C.stoneDD);
    k.ellipse(c, 850, 1780, 170, 90, 0, null, h_C.stoneDD, 40); k.ellipse(c, 850, 1750, 170, 90, 0, null, h_C.creamD, 34);
  });
  const B = () => {
    const tr = k.prog(t, 2.6, 5.0, x => 1 - Math.pow(1 - x, 2)) * 1300, m = k.prog(t, 3.85, 4.75), m2 = k.prog(t, 4.6, 5.05, k.back);
    h_store(c, k, 400 + tr);
    const G = 1200, H = k.lerp(300, 190, m), x = k.lerp(330, 200, m) - (1 - k.prog(t, 2.6, 3.3, k.out)) * 120, y = G - H + Math.sin(tr / 60) * 5 * (1 - m), a = tr / 300, rx = k.lerp(205, 96, m), L = k.lerp(420, 520, m);
    // side profile: a stuffed sack that narrows to a tied neck, straightening into a barrel
    const pf = v => k.lerp(v < .5 ? 1 + .05 * Math.sin(v * k.TAU) : k.lerp(1, .24, h_sm((v - .5) / .5)), 1, m);
    const side = (v0, v1, f0, f1, col) => { const U = [], D = []; for (let i = 0; i <= 16; i++) { const v = k.lerp(v0, v1, i / 16), h = pf(v) * H; U.push([x + L * v, y + h * f0]); D.unshift([x + L * v, y + h * f1]); } h_poly(c, U.concat(D), col); };
    k.ellipse(c, x + L * .5, G + 14, 330 + L * .3, 40, 0, '#8D744F');
    const cloth = 1 - m;
    if (cloth > .02) k.at(c, x + L, y, cloth, 0, () => {
      h_poly(c, [[-10, -66], [60, -120], [120, -150], [106, -70], [150, -20], [112, 40], [136, 120], [60, 104], [-10, 66]], h_C.creamD);
      h_poly(c, [[-10, 20], [112, 40], [136, 120], [60, 104], [-10, 66]], h_C.creamDD);
      h_line(c, [[10, -30], [96, -90]], h_C.creamDD, 12); h_line(c, [[10, 0], [110, -18]], h_C.creamDD, 12);
    });
    if (m2 > 0) {
      h_poly(c, [[x + L, y - H * .8], [x + L + 210 * m2, y - H * .28], [x + L + 210 * m2, y + H * .28], [x + L, y + H * .8]], h_C.gold);
      h_poly(c, [[x + L, y + H * .2], [x + L + 210 * m2, y + H * .06], [x + L + 210 * m2, y + H * .28], [x + L, y + H * .8]], h_C.goldD);
    }
    side(0, 1, -1, 1, h_C.creamD); side(0, 1, .4, 1, h_C.creamDD); side(0, 1, -.8, -.6, h_C.cream);
    if (cloth > .05) {
      k.alpha(c, cloth, () => {
        for (let i = 0; i < 9; i++) { const f = i * k.TAU / 9 + a; if (Math.cos(f) < .1) continue; const s = Math.sin(f), P = []; for (let j = 0; j <= 8; j++) { const v = k.lerp(.42 + (i % 3) * .08, .98, j / 8); P.push([x + L * v, y + pf(v) * H * s * .96]); } h_line(c, P, '#A68F62', 13); }
      });
      k.rect(c, x + L * .95 - 17, y - pf(.95) * H - 10, 38, pf(.95) * H * 2 + 20, 16, h_C.brickD);
    }
    // marigold sweeps along the body as the cloth straightens
    if (m > 0) { side(0, m, -1, 1, h_C.gold); side(0, m, .35, 1, h_C.goldD); side(0, m, -.72, -.54, '#FFE09A'); }
    if (m2 > 0) h_box(c, x + L * .84, y - H * k.clamp(m2), L * .06, H * 2 * k.clamp(m2), h_C.brickDD);
    c.save(); c.translate(x, y); c.scale(rx / 300, H / 300); c.rotate(a);
    k.circle(c, 0, 0, 300, h_C.creamDD); k.circle(c, -4, -4, 282, h_C.cream);
    if (m < 1) k.alpha(c, 1 - m, () => {
      h_poly(c, [[-250, -90], [-120, -70], [-20, -110], [-110, -30], [-262, -20]], h_C.creamD);
      h_poly(c, [[60, 262], [70, 130], [20, 40], [120, 120], [130, 236]], h_C.creamD);
      h_poly(c, [[262, -60], [150, -40], [90, 10], [170, 10], [268, 10]], h_C.creamD);
      k.at(c, 60, -140, 1, .3, () => { k.rect(c, -72, -60, 144, 120, 10, h_C.stoneD); for (const s of [-1, 1]) for (let i = -1; i < 2; i++) h_line(c, [[i * 44 - 12, s * 60], [i * 44 + 12, s * 60]], h_C.brickD, 10); });
      k.ellipse(c, -110, 130, 74, 40, .5, h_C.blk3); k.ellipse(c, -100, 136, 44, 22, .5, h_C.black);
    });
    if (m > 0) { k.circle(c, 0, 0, 300 * m, h_C.goldD); k.circle(c, 0, 0, 266 * m, h_C.gold); k.circle(c, 0, 0, 150 * m, null, h_C.goldD, 20 * m + 1); }
    c.restore();
    const cs = [[h_C.green, h_C.greenD, h_C.greenL], [h_C.aqua, h_C.aquaD, '#E4F4F1'], [h_C.gold, h_C.goldD, '#FFE09A'], [h_C.sea, h_C.aquaDD, h_C.aquaD], [h_C.cream, h_C.creamD, '#FFFFFF']];
    cs.forEach((q, i) => {
      const o = Math.abs(i - 2), p = k.prog(t, 5.5 + o * .08, 5.92 + o * .08, k.back); if (p <= 0) return;
      k.at(c, 108 + i * 216, k.lerp(2000, 330 + o * 70, p) + Math.sin(t * 3 + i) * 5, 1, Math.PI / 2 + (1 - p) * .15 * (i - 2), () => { h_box(c, 150, -112, 1900, 224, h_C.brickDD); h_crayon(c, k, 2100, 206, q[0], q[1], q[2]); h_box(c, 900, -103, 30, 206, h_C.brickDD); h_box(c, 1290, -103, 60, 206, h_C.brickDD); });
    });
  };
  h_slide(c, k, k.prog(t, 2.6, 2.92), A, B);
  h_grain(c, k, 8); h_end(c, t, d, k, 8, 'crayon');
};

window.SCENES[8] = (c, t, d, k) => {
  const cam = fn => h_cam(c, k, 540, 960, 1.02 + t * .008, 0, fn);
  const p1 = k.prog(t, 0, 2.8, h_sm), p2 = k.prog(t, 2.8, 4.4, k.linear), p3 = k.prog(t, 4.4, 5.6, h_sm);
  const u = .08 + .5 * p1 + .08 * p2 + .32 * p3, len = 760 - 130 * p1 - 30 * p2 - 220 * p3;
  const line = () => {
    h_ribbon(c, -.48, u, 1.06, h_C.goldD, 8); h_ribbon(c, -.48, u, .94, h_C.gold);
    for (let i = 0; i < 12; i++) { const v = -.46 + i * .12; if (v + .08 < u) h_ribbon(c, v, v + .06, .1, h_C.cream); }
  };
  const desk = () => cam(() => {
    h_desk(c, k, t);
    line();
    // wax crumbs left beside the line as the crayon wears
    for (let i = 0; i < 12; i++) {
      const v = .1 + i * .075; if (v > u - .03) continue;
      const q = h_rd(v), sd = i % 2 ? 1 : -1;
      k.at(c, q[0] + sd * (q[2] + 34), q[1] + 10, 1, i * 1.3, () => k.rect(c, -17, -11, 34, 22, 8, i % 3 ? h_C.gold : h_C.goldD));
    }
    // a small black tire rolls down the finished part of the line
    const pop = k.prog(t, 2.9, 3.2, k.back);
    if (pop > 0 && t < 4.6) {
      const q = h_rd(k.lerp(.42, -.62, k.prog(t, 3.05, 4.55, x => x * x * .6 + x * .4))), R = q[2] * 1.7 * pop;
      if (R > 4) { k.ellipse(c, q[0], q[1] + 4, R * .95, R * .14, 0, h_C.goldD); h_tire3(c, k, q[0], q[1] - R * .98, R, R * .9, .42, t * 4, h_BT); }
    }
    const p = h_rd(u), off = k.prog(t, 5.62, 6.0, k.in), r = -1.15 + Math.sin(t * 8) * .035 * (1 - off), x = p[0] + off * 700, y = p[1] - off * 700;
    if (off < 1) {
      k.at(c, x + 34, y + 40, 1, r + .07, () => h_poly(c, [[0, 0], [100, -70], [len, -80], [len, 90], [100, 80]], h_C.stoneD));
      k.at(c, x, y, 1, r, () => h_crayon(c, k, len, 180, h_C.gold, h_C.goldD));
    }
  });
  const land = () => cam(() => {
    h_land(c, k, t);
    // the same line, in the same place, turns from wax to paving
    const f = 1 - k.prog(t, 6.05, 6.45);
    if (f > 0) k.alpha(c, f, line);
    const q = h_rd(k.lerp(.9, .1, k.prog(t, 6.15, 7.5, k.linear))), R = q[2] * 2.05 * k.prog(t, 6.1, 6.3, k.out);
    if (R > 4) { k.ellipse(c, q[0], q[1] + 4, R * .98, R * .14, 0, h_C.stoneDD); h_tire3(c, k, q[0], q[1] - R * .98, R, R * .9, .42, t * 2.6, h_BT); }
  });
  const street = () => window.SCENES[0](c, t - d, h_D[0], k, { bare: true, s: k.lerp(.3, 1, k.prog(t, 7.15, 8.2, h_sm)) });
  const w = k.prog(t, 7.0, 7.6, h_sm);
  if (w >= 1) street();
  else {
    const g = k.prog(t, 5.65, 6.2, k.in);
    if (g >= 1) land();
    else {
      desk();
      if (g > 0) { const o = h_rd(.98); h_clip(c, () => c.arc(o[0], o[1], g * 1650, 0, k.TAU), land); k.circle(c, o[0], o[1], g * 1650, null, h_C.gold, 30); }
    }
    h_roll(c, k, w, 'black', street);
  }
  h_grain(c, k, t > 7.3 ? 1 : 9);
};

window.SFX = [
  [1, 1.95, "thud"], [1, 2.45, "whoosh"], [1, 2.95, "splash"],
  [2, 1.2, "splash"], [2, 1.8, "splash"], [2, 4.25, "rise"],
  [3, 1.3, "thud"], [3, 3.15, "whoosh"], [3, 6.95, "rise"],
  [4, 1.2, "splash"], [4, 3.35, "pop"], [4, 6.25, "ding"], [4, 7.65, "tick"],
  [5, 2.0, "click"], [5, 5.45, "pop"], [5, 10.87, "whoosh"],
  [6, 2.6, "tick"], [6, 4.5, "rise"],
  [7, 7.1, "thud"],
  [8, 3.95, "rise"], [8, 5.55, "pop"],
  [9, 2.95, "pop"], [9, 5.7, "rise"], [9, 7.1, "whoosh"]
];
window.SCENES[0] = (c, t, d, k, o = {}) => {
  const T = Math.max(0, t);
  const s = o.bare ? (o.s ?? 1) : k.lerp(.8, 1.04, k.prog(T, 0, 3.8, x => 1 - Math.pow(1 - x, 1.4)));
  const R = 545 * s, gy = 800 + 796 * s, W = R * .92, ph = t * 2.6 + .1;
  const hop = Math.sin(k.clamp((t - 1.55) / .4) * Math.PI) * 9, cy = gy - 556 * s - hop;
  h_street(c, k, t, { s: .001 });
  h_cam(c, k, 540, 960, 1.01 + T * .006, 0, () => {
    [[.98, .15, h_C.stoneD], [.85, .115, h_C.stoneDD], [.67, .08, '#6B5840']].forEach(q => k.ellipse(c, 540 - 8 * s, gy + 4 * s, R * q[0], R * q[1], 0, q[2]));
    h_tire3(c, k, 540, cy, R, W, .42, ph, h_BT);
    // a band of latex is already sweeping over the tread on the first frame
    const bp = k.prog(t, .1, .98, k.in);
    if (!o.bare && bp < 1) h_clip(c, () => {
      const ya = k.lerp(cy - R * .42, gy + 70, bp), yb = k.lerp(cy + R * .22, gy + 420, bp);
      for (let i = 0; i <= 24; i++) { const x = -60 + i * 50, y = ya + Math.sin(i * 1.1 + t * 5) * 20; if (i) c.lineTo(x, y); else c.moveTo(x, y); }
      for (let i = 0; i <= 24; i++) c.lineTo(1140 - i * 50, yb + Math.sin(i * 1.4 + t * 5) * 34);
      c.closePath();
    }, () => h_tire3(c, k, 540, cy, R, W, .42, ph, h_CT));
    const wp = k.prog(t, 2.4, 3.15, h_sm);
    if (wp > 0) h_clip(c, () => {
      const y = k.lerp(400, 1780, wp); c.moveTo(-50, 300); c.lineTo(1130, 300);
      for (let i = 0; i <= 24; i++) c.lineTo(1130 - i * 50, y + Math.sin(i * 1.3 + t * 5) * 24);
      c.closePath();
    }, () => h_tire3(c, k, 540, cy, R, W, .42, ph, h_CT));
    if (t > 2.9) for (let i = 0; i < 8; i++) {
      const q = t - 2.9 - i * .03, sd = i % 2 ? 1 : -1;
      if (q > 0) k.circle(c, 540 + sd * (400 + q * (120 + 40 * i)), 800 + (i >> 1) * 90 - q * 520 + q * q * 900, 36 - i * 1.6, h_C.cream, h_C.creamDD, 8);
    }
  });
  if (o.bare) return;
  k.text(c, 'Why are car', 540, 294, 106, h_C.brickDD, { stroke: h_C.cream, lw: 18 });
  k.text(c, 'tires black?', 540, 390, 106, h_C.brickDD, { stroke: h_C.cream, lw: 18 });
  h_grain(c, k, 1); h_end(c, t, d, k, 1, 'cream');
};

window.SCENES[1] = (c, t, d, k) => {
  const z = k.prog(t, 1.95, 2.4), tilt = k.prog(t, 3.45, 4.15), ry = k.lerp(80, 290, tilt);
  const trunk = [[-160, -400], [470, -400], [485, 900], [535, 1330], [640, 1465], [-300, 1465], [-170, 1200]];
  const grove = () => {
    h_box(c, -400, -400, 1880, 2720, '#DCEFC9');
    for (let i = 0; i < 9; i++) h_box(c, -330 + i * 205, -400, 66, 1620, h_C.greenL);
    for (let i = 0; i < 3; i++) h_poly(c, [[700 + i * 220, -400], [800 + i * 220, -400], [560 + i * 300, 1300], [400 + i * 300, 1300]], '#F3F6D2');
    k.ellipse(c, 540, 1420, 1250, 330, 0, '#93C37E');
    for (const x of [-260, 160, 690, 1010]) {
      h_poly(c, [[x, -400], [x + 130, -400], [x + 140, 1200], [x + 175, 1290], [x - 45, 1290], [x - 8, 1200]], h_C.green);
      h_box(c, x + 92, -400, 38, 1610, h_C.greenD);
      for (let i = 0; i < 6; i++) h_line(c, [[x + 18, 170 + i * 180 + (x % 7) * 12], [x + 62, 182 + i * 180 + (x % 7) * 12]], h_C.greenD, 12);
    }
    k.ellipse(c, 640, 1840, 1300, 480, 0, h_C.greenD); k.ellipse(c, 400, 2150, 1300, 470, 0, h_C.greenDD);
    for (let i = 0; i < 12; i++) h_leaf(c, k, k.rand(i + 3) * 1250 - 80, 1440 + k.rand(i + 40) * 480, 120 + k.rand(i) * 70, k.rand(i + 9) * 6, i % 3 ? h_C.green : h_C.creamDD, i % 3 ? '#639C58' : h_C.stoneDD);
    for (let i = 0; i < 15; i++) h_leaf(c, k, -120 + i * 95, -60 + (i % 3) * 40, 300 + (i % 4) * 35, 1.2 + (i % 5) * .22 + Math.sin(t * 1.5 + i) * .06, i % 2 ? h_C.green : h_C.greenD, i % 2 ? h_C.greenD : h_C.greenDD);
  };
  h_cam(c, k, k.lerp(540 + t * 10, 600, z), k.lerp(960, 1233, z), k.lerp(1.02 + t * .02, 1.5, z), 0, () => {
    grove();
    h_poly(c, [[-160, -400], [490, -400], [505, 900], [560, 1330], [680, 1480], [-300, 1480], [-170, 1200]], '#234A30');
    h_poly(c, trunk, h_C.greenDD);
    h_poly(c, [[340, -400], [440, -400], [455, 900], [500, 1330], [400, 1330], [365, 900]], h_C.greenD);
    for (let i = 0; i < 6; i++) h_line(c, [[20 + (i % 3) * 120, 130 + i * 190], [50 + (i % 3) * 120, 230 + i * 190]], '#234A30', 16);
    const g = (u, off) => [-170 + 690 * u - .61 * off, 355 + 534 * u + .79 * off];
    const strip = (o0, o1, f, wob0 = 0, wob1 = 0) => {
      const A = [], B = [];
      for (let i = 0; i <= 26; i++) { const u = i / 26; A.push(g(u, o0 + Math.sin(i * 1.7) * wob0)); B.unshift(g(u, o1 + Math.sin(i * 1.3 + 2) * wob1)); }
      h_poly(c, A.concat(B), f);
    };
    h_clip(c, () => { trunk.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); }, () => {
      strip(-170, -148, '#234A30', 5, 5); strip(-290, -270, '#234A30', 5, 5);
      strip(-80, 82, h_C.greenD, 8, 8);
      strip(-56, 58, '#17331F', 5, 5);
      strip(-14, 56, h_C.stoneDD, 3, 5);
      strip(-20, 34, h_C.creamDD, 3, 4);
      const A = [], B = [];
      for (let i = 0; i <= 30; i++) { const u = i / 30; A.push(g(u, -18 + Math.sin(i * .9 - t * 5) * 4)); B.unshift(g(u, 24 + Math.sin(i * .8 - t * 5 + 1) * 5)); }
      h_poly(c, A.concat(B), h_C.cream);
      for (let i = 0; i < 5; i++) { const u = (t * .4 + i / 5) % 1; h_line(c, [g(u, 4), g(Math.min(1, u + .07), 4)], h_C.creamD, 12); }
    });
    h_poly(c, [[440, 818], [626, 846], [618, 892], [440, 912]], h_C.stoneDD);
    h_poly(c, [[440, 818], [626, 846], [624, 858], [440, 834]], h_C.stoneL);
    h_line(c, [[462, 856], [604, 868]], h_C.cream, 24);
    const X = 610, Y = 1130, cyc = .9;
    k.ellipse(c, 640, 1480, 330, 60, 0, h_C.greenDD);
    const H = 350 * (1 - tilt);
    if (H > 5) {
      h_poly(c, [[X - 318, Y], [X + 318, Y], [X + 235, Y + H], [X - 235, Y + H]], h_C.brick); k.ellipse(c, X, Y + H, 235, 48 * (1 - tilt), 0, h_C.brick);
      h_poly(c, [[X + 120, Y], [X + 318, Y], [X + 235, Y + H], [X + 90, Y + H + 40 * (1 - tilt)]], h_C.brickD);
      h_poly(c, [[X - 260, Y + 40], [X - 205, Y + 60], [X - 170, Y + H], [X - 205, Y + H]], h_C.brickL);
    }
    k.ellipse(c, X, Y, 320, ry + 24, 0, h_C.brickD); k.ellipse(c, X, Y - 6, 312, ry + 16, 0, h_C.brickL);
    k.ellipse(c, X, Y, 290, ry, 0, h_C.creamDD); k.ellipse(c, X, Y + 5, 282, Math.max(0, ry - 7), 0, h_C.cream);
    // ripples stay flat on the milk and are gone before the cup tips
    const calm = 1 - k.prog(t, 3.1, 3.5);
    if (calm > 0) for (let i = 0; i < 3; i++) {
      const a = (t / cyc + i / 3) % 1;
      k.alpha(c, (1 - a) * calm, () => k.ellipse(c, X, Y + 4, 30 + a * 225, (30 + a * 225) * .25, 0, null, h_C.creamDD, 12));
    }
    if (tilt < .06) {
      k.ellipse(c, 607, 884, 22, 24 + Math.sin(t * 7) * 4, 0, h_C.cream);
      h_clip(c, () => c.rect(400, 800, 420, Y - 800), () => {
        for (let i = 0; i < 3; i++) {
          const u = (t / cyc + i / 3) % 1, y = k.lerp(890, Y + 30, u * u);
          if (u < .5) h_poly(c, [[596, 884], [618, 884], [612, y], [603, y]], h_C.cream);
          k.ellipse(c, 607, y, 21, 26 + u * 10, 0, h_C.cream);
        }
      });
    }
    const sc = k.prog(t, 3.2, 3.6, k.back) * (1 - k.prog(t, 3.95, 4.3, k.in));
    if (sc > 0) k.at(c, 720 + 620 * (1 - sc), 930, 1, -.1 + Math.sin(t * 7) * .02, () => {
      k.rect(c, 120, -22, 420, 46, 20, h_C.stoneDD); k.ellipse(c, 0, -14, 130, 74, 0, h_C.black); k.circle(c, 24, -54, 22, h_C.blk3);
      c.beginPath(); c.arc(0, -10, 150, 0, Math.PI); c.closePath(); c.fillStyle = h_C.stone; c.fill(); h_box(c, -150, -20, 300, 22, h_C.stoneL);
    });
  });
  h_grain(c, k, 2);
  const gr = k.prog(t, 4.2, 4.65, k.inOut), r = k.prog(t, 4.67, d, h_sm);
  if (gr > 0) {
    if (r > 0) window.SCENES[2](c, 0, h_D[2], k);
    if (r < 1) {
      const O = k.lerp(480, 1180, gr), R = k.lerp(425, 790, gr), x = k.lerp(555, 540, gr) + r * 1800, y = k.lerp(805, 960, gr);
      k.circle(c, x, y, O, h_C.brickD); k.circle(c, x, y, k.lerp(R, O, .72), h_C.brick); k.circle(c, x, y, k.lerp(R, O, .3), h_C.brickL);
      k.circle(c, x, y, R + 14, h_C.creamDD); k.circle(c, x, y, R, h_C.creamD); k.circle(c, x + R * .03, y + R * .04, R * .945, h_C.cream);
      k.at(c, x, y, gr, r * 2.2, () => h_leaf(c, k, 130, 250, 270, -.5, h_C.green, h_C.greenD));
    }
  }
};

window.SCENES[2] = (c, t, d, k) => {
  // one vessel and one chute, used by both shots
  const plant = (open, pw) => {
    h_box(c, 360, -500, 30, 800, h_C.aquaDD); h_box(c, 690, -500, 30, 800, h_C.aquaDD);
    const ch = [[770, 560], [900, 620], [790, 705], [560, 715], [540, 770]];
    k.path(c, ch, 1, h_C.aquaDD, 116, true); k.path(c, ch, 1, h_C.aqua, 84, true); k.path(c, ch, pw, h_C.black, 54, true);
    k.rect(c, 262, 258, 580, 420, 180, '#23606B'); k.rect(c, 250, 245, 580, 420, 180, h_C.sea); k.rect(c, 330, 262, 330, 26, 13, h_C.aqua);
    if (open) {
      k.rect(c, 304, 304, 472, 302, 130, h_C.cream, h_C.aquaDD, 18);
      h_clip(c, () => c.roundRect(314, 314, 452, 282, 120), () => {
        for (let i = 0; i < 14; i++) { const u = (t * .3 + i / 14) % 1, x = 480 + u * 285, y = 455 + Math.sin(i * 2.4 + u * 5) * (26 + u * 84); k.circle(c, x, y, 25, h_C.black); k.circle(c, x + 20, y + 12, 17, h_C.black); }
      });
      k.rect(c, -420, 396, 765, 116, 10, h_C.aquaDD); h_box(c, -420, 418, 765, 72, '#FFFBF0');
      for (const x of [10, 200]) { h_box(c, x, 376, 40, 42, h_C.aquaD); h_box(c, x, 490, 40, 42, h_C.aquaD); }
      for (let i = 0; i < 9; i++) {
        const x = -410 + ((i * 104 + t * 170) % 936), q = Math.max(0, x - 360), s = 1 - k.clamp((x - 470) / 56);
        k.at(c, x, 454 + q * q * .0016, s, 0, () => { h_poly(c, [[-46, 0], [-8, -23], [-8, 23]], h_C.oil); k.ellipse(c, 0, 0, 30, 25, 0, h_C.oil); k.ellipse(c, 8, -8, 10, 7, 0, h_C.oilL); });
      }
    } else {
      k.rect(c, 304, 304, 472, 302, 130, h_C.aquaD, h_C.aquaDD, 18);
      for (let i = 0; i < 4; i++) { k.circle(c, 420 + i * 80, 340, 14, h_C.aquaDD); k.circle(c, 420 + i * 80, 570, 14, h_C.aquaDD); }
      k.circle(c, 540, 455, 72, h_C.aquaDD); k.circle(c, 540, 455, 54, h_C.cream);
      h_line(c, [[540, 455], [540 + Math.cos(-2 + Math.sin(t * 2) * .3) * 38, 455 + Math.sin(-2 + Math.sin(t * 2) * .3) * 38]], h_C.brickDD, 12);
      k.rect(c, -420, 396, 700, 116, 10, h_C.aquaDD); h_box(c, -420, 414, 690, 34, h_C.aquaD);
      for (const x of [10, 200]) k.rect(c, x, 376, 40, 156, 8, h_C.aqua);
    }
  };
  const A = () => {
    const up = k.prog(t, 1.15, 2.2);
    h_cam(c, k, 540, k.lerp(960, 700, up), k.lerp(1.05, .92, up) + t * .006, 0, () => {
      h_hall(c, k, t);
      c.save(); c.translate(0, -405); plant(false, 1); c.restore();
      h_stream(c, k, 540, 366, 800, 74, t);
      h_box(c, -400, 1180, 1880, 1140, h_C.brickD); h_box(c, -400, 1160, 1880, 70, h_C.creamD); h_box(c, -400, 1216, 1880, 22, h_C.creamDD);
      for (let i = 0; i < 5; i++) { k.rect(c, -250 + i * 400, 1310, 360, 250, 16, h_C.brick); k.rect(c, -250 + i * 400, 1600, 360, 270, 16, h_C.brick); k.rect(c, -130 + i * 400, 1400, 120, 34, 16, h_C.stone); k.rect(c, -130 + i * 400, 1700, 120, 34, 16, h_C.stone); }
      k.rect(c, 60, 1140, 960, 50, 24, h_C.cream);
      h_mound(c, k, 540, 1150, 800 + t * 30, 380 + t * 18, t);
    });
  };
  const B = () => {
    const m = k.prog(t, 3.5, 7.2, k.linear), z1 = k.prog(t, 4.75, 5.4), z2 = k.prog(t, 6.6, 7.1), an = t * 1.7;
    const ring = (x, yc, R, e, th) => [x - e * Math.sin(th), yc + R * Math.cos(th)];
    const band = (x0, x1, yc, R, e, a, b, f) => { const L = [], Q = []; for (let i = 0; i <= 12; i++) { const th = k.lerp(a, b, i / 12); L.push(ring(x0, yc, R, e, th)); Q.unshift(ring(x1, yc, R, e, th)); } h_poly(c, L.concat(Q), f); };
    const cyl = (x0, x1, yc, R, e, dir) => {
      band(x0, x1, yc, R, e, 0, Math.PI, h_C.aquaD); band(x0, x1, yc, R, e, 0, .9, h_C.aquaDD); band(x0, x1, yc, R, e, 1.95, 2.4, h_C.aquaL);
      for (let i = 0; i < 3; i++) { let th = (i * 2.094 + an) % k.TAU; if (dir < 0) th = k.TAU - th; if (th < Math.PI - .1) band(x0, x1, yc, R, e, th, th + .09, h_C.sea); }
    };
    const cap = (x, yc, R, e) => { k.ellipse(c, x, yc, e, R, 0, h_C.aqua); k.ellipse(c, x, yc, e * .55, R * .55, 0, h_C.aquaDD); k.rect(c, x - 4, yc - R * .2, 70, R * .4, 8, h_C.stone); };
    h_cam(c, k, k.lerp(540, 480, z2), k.lerp(k.lerp(1010, 935, z1), 830, z2), k.lerp(k.lerp(1.12, 1.0, z1), 1.13, z2), 0, () => {
      h_hall(c, k, t);
      plant(true, k.prog(t, 3.1, 3.5, k.linear));
      const pu = k.prog(t, 6.9, 7.35, k.back);
      if (pu > 0) { const b = Math.sin(t * 6) * 8; k.arrow(c, 62 + b, 318, 160 + b, 318, pu, h_C.gold, 28); }
      // two-roll mill
      for (const x of [30, 950]) { k.rect(c, x, 800, 110, 720, 20, h_C.brickDD); k.rect(c, x, 800, 88, 720, 20, h_C.brickD); k.rect(c, x + 10, 880, 68, 90, 12, h_C.stone); k.rect(c, x + 10, 1185, 68, 100, 12, h_C.stone); }
      cyl(130, 930, 925, 90, 18, -1); cap(930, 925, 90, 18);
      h_box(c, 130, 1012, 800, 20, h_C.aquaDD);
      const dk = k.clamp((m - .15) / .5);
      k.rect(c, 262, 962, 536, 66, 33, h_C.creamDD); k.rect(c, 262, 956, 536, 62, 31, h_C.cream);
      if (dk > 0) k.rect(c, 530 - 262 * dk, 958, 524 * dk, 60, 30 * dk, h_C.black);
      for (let i = 0; i < 5; i++) h_arc(c, 320 + i * 105, 988, 17, an * 2 + i, an * 2 + i + 3, dk > .7 ? h_C.blk3 : h_C.creamDD, 9);
      const f = k.prog(t, 3.4, 3.6, k.in);
      if (f > 0) {
        h_stream(c, k, 540, 775, k.lerp(775, 985, f), 58, t);
        for (let i = 0; i < 6; i++) { const u = (t * 1.5 + i / 6) % 1; h_box(c, 540 + (i % 2 ? 1 : -1) * (40 + k.rand(i) * 26), 790 + u * 180, 15, 15, h_C.black); }
        h_poly(c, [[540 - 120 * f, 1010], [500, 960 - 12 * f], [540, 940], [585, 960 - 12 * f], [540 + 120 * f, 1010]], h_C.black);
      }
      const YC = 1230, R = 200, E = 40, RS = 232, x0 = 262, x1 = 800;
      cyl(130, 930, YC, R, E, 1);
      band(x0, x1, YC, RS, E * 1.1, 0, Math.PI, h_C.cream); band(x0, x1, YC, RS, E * 1.1, 0, .8, h_C.creamD); band(x0, x1, YC, RS, E * 1.1, 2.1, 2.4, '#FFFFFF');
      const P = (x, th) => ring(k.clamp(x, x0, x1), YC, RS, E * 1.1, k.clamp(th, 0, Math.PI));
      // smears are drawn out along the roll direction, then widen and run together
      if (m > 0) for (let i = 0; i < 16; i++) {
        const born = k.clamp((m - k.rand(i + 90) * .1) * 14); if (born <= 0) continue;
        const r = k.rand(i * 5 + 3), th0 = (k.rand(i * 3 + 11) * k.TAU + an) % k.TAU;
        const hl = k.lerp(.38 + .45 * r, 3.14, Math.pow(k.clamp((m - .3) / .5), 1.5)) * born;
        const hw = k.lerp(9 + k.rand(i + 31) * 12, 74, Math.pow(m, 1.6)) * born;
        const cx = x0 + 538 * (((i * 7) % 16) + .2 + k.rand(i + 51) * .6) / 16;
        for (const sh of [0, -k.TAU]) {
          const th = th0 + sh; if (th - hl > Math.PI || th + hl < 0) continue;
          const L = [], Q = [];
          for (let j = 0; j <= 14; j++) {
            const v = j / 7 - 1, w = hw * Math.pow(Math.max(0, 1 - v * v), .55), bend = Math.sin(v * 2.4 + i) * 14;
            L.push(P(cx + bend - w * (.6 + .7 * k.rand(i * 17 + j)), th + v * hl));
            Q.unshift(P(cx + bend + w * (.6 + .7 * k.rand(i * 19 + j + 200)), th + v * hl));
          }
          h_poly(c, L.concat(Q), h_C.black);
        }
      }
      const so = k.clamp((m - .78) / .12);
      if (so > 0) {
        k.alpha(c, so, () => band(x0, x1, YC, RS, E * 1.1, 0, Math.PI, h_C.black));
        if (so >= 1) for (let i = 0; i < 4; i++) { const th = (i * k.TAU / 4 + an) % k.TAU; if (th < Math.PI - .12) band(x0 + 40 + i * 50, x1 - 160 + i * 30, YC, RS, E * 1.1, th, th + .1, h_C.blk3); }
      }
      k.ellipse(c, x1, YC, E * 1.1, RS, 0, m > .7 ? h_C.blk2 : h_C.creamDD);
      cyl(x1 + 6, 930, YC, R, E, 1); cap(930, YC, R, E);
      k.rect(c, 0, 1490, 1080, 130, 18, h_C.brickDD); k.rect(c, 0, 1490, 1080, 100, 18, h_C.brick);
      for (let i = 0; i < 6; i++) k.circle(c, 90 + i * 180, 1540, 22, h_C.brickDD);
      h_poly(c, [[0, 1620], [1080, 1620], [1180, 1690], [-100, 1690]], h_C.stoneDD);
      for (let i = 0; i < 4; i++) { k.rect(c, 40 + (i % 2) * 18, 1870 - i * 48, 430, 44, 20, h_C.black); h_box(c, 80 + (i % 2) * 18, 1878 - i * 48, 260, 10, h_C.blk3); }
      for (let i = 0; i < 4; i++) { k.rect(c, 590 + (i % 2) * 18, 1870 - i * 48, 430, 44, 20, i % 2 ? h_C.creamD : h_C.cream); h_box(c, 620 + (i % 2) * 18, 1900 - i * 48, 370, 10, h_C.creamDD); }
    });
  };
  h_slide(c, k, k.prog(t, 3.1, 3.42), A, B);
  h_grain(c, k, 3); h_end(c, t, d, k, 3, 'roller');
};

window.SCENES[3] = (c, t, d, k) => {
  const wo = Object.assign({}, h_CT, { sp: 12, rimD: h_C.greenDD });
  // garage with the sunny lane held strictly inside a full door frame
  const garage = (x0, x1) => {
    const w = x1 - x0;
    h_box(c, -400, -400, 1880, 1640, h_C.brick);
    for (let j = 0; j < 15; j++) { h_box(c, -400, -380 + j * 110, 1880, 10, '#B26650'); for (let i = 0; i < 9; i++) h_box(c, -400 + i * 230 + (j % 2) * 115, -380 + j * 110, 10, 110, '#B26650'); }
    for (let i = 0; i < 6; i++) h_box(c, -300 + i * 300 + (i % 2) * 115, -260 + ((i * 5) % 9) * 110, 210, 90, h_C.brickL);
    h_box(c, -400, 330, 500, 26, h_C.brickDD); k.rect(c, -20, 220, 80, 110, 12, h_C.aquaDD);
    h_boards(c, k, 1200, '#A08660', '#8D744F', '#735C3C');
    h_poly(c, [[x0, 1200], [x1, 1200], [x1 - 60, 1700], [x0 - 380, 1700]], '#C0A270');
    h_clip(c, () => c.rect(x0, 285, w, 920), () => {
      h_box(c, x0, 285, w, 920, h_C.aquaL);
      k.circle(c, x0 + w * .8, 360, 58, h_C.gold);
      h_cloud(c, k, x0 + w * .3 + t * 5, 430, .6, h_C.cream);
      k.ellipse(c, x0 + w * .75, 930, w * .7, 210, 0, h_C.greenL); k.ellipse(c, x0 + w * .1, 1030, w * .55, 190, 0, h_C.green);
      h_box(c, x0, 1030, w, 180, h_C.green);
      h_poly(c, [[x0 + w * .5, 830], [x0 + w * .58, 830], [x0 + w * .95, 1210], [x0 + w * .2, 1210]], h_C.stoneL);
    });
    h_box(c, x0 - 40, 245, 40, 965, h_C.brickDD); h_box(c, x1, 245, 40, 965, h_C.brickDD);
    h_box(c, x0 - 14, 285, 14, 920, h_C.creamD); h_box(c, x1, 285, 14, 920, h_C.creamD);
    h_box(c, x0 - 62, 232, w + 124, 54, h_C.brickDD); h_box(c, x0 - 62, 232, w + 124, 14, h_C.brickD);
    h_box(c, x0 - 62, 1194, w + 124, 24, h_C.stoneL);
    k.rect(c, 40, 1700, 330, 150, 18, h_C.aquaDD); k.rect(c, 40, 1700, 330, 46, 18, h_C.aquaD); h_arc(c, 205, 1700, 62, Math.PI, k.TAU, h_C.stone, 20);
    k.at(c, 690, 1770, 1, -.25, () => { k.rect(c, 0, -20, 260, 40, 12, h_C.stoneL); k.circle(c, 270, 0, 54, h_C.stoneL); k.rect(c, 268, -20, 70, 40, 0, '#8D744F'); });
  };
  const A = () => h_cam(c, k, 540 - t * 8, 960, 1.02 + t * .012, 0, () => {
    garage(600, 980);
    const a = t * .55, R = 445, X = 450, Y = 795;
    k.ellipse(c, X + 20, 1248, 420, 40, 0, '#6B5435');
    h_poly(c, [[-400, 90], [500, 90], [800, 250], [900, 480], [-400, 480]], h_C.aquaDD); h_box(c, -400, 130, 860, 26, h_C.aquaD);
    h_wheel(c, k, X, Y, R, a, wo);
    h_arc(c, X, Y, 510, 3.3, 5.75, '#23606B', 74); h_arc(c, X, Y, 520, 3.3, 5.75, h_C.aquaDD, 50);
    const off = k.prog(t, 3.3, 3.85, k.linear);
    for (let i = 0; i < 5; i++) {
      const p = k.prog(t, 1.15 + i * .2, 1.33 + i * .2, k.back); if (p <= 0 || off >= 1) continue;
      const q = -2.1 + i * .62 + a, rr = R * .74 + off * 260, x = X + Math.cos(q) * rr, y = Y + Math.sin(q) * rr + off * off * 1000;
      k.at(c, x, y, p * (1 - off * .4), i + off * 3, () => { k.circle(c, 0, 0, 50, h_C.oil); for (let j = 0; j < 6; j++) k.circle(c, Math.cos(j * 1.05) * 54, Math.sin(j * 1.05) * 54, 14 + (j % 3) * 7, h_C.oil); k.circle(c, 10, -12, 16, h_C.oilL); });
    }
  });
  const B = () => h_cam(c, k, 540, 960, 1.0 + (t - 4) * .014, 0, () => {
    garage(130, 1000);
    const dx = -90 * (1 - k.prog(t, 3.9, 5.6, k.out)) + (t - 4) * 8, bob = Math.sin(t * 14) * 3, G = 1240, R = 320, Y = G - R, spin = dx / R;
    c.save(); c.translate(dx, 0);
    k.ellipse(c, 690, G + 8, 360, 36, 0, '#6B5435'); k.ellipse(c, -90, G + 8, 360, 36, 0, '#6B5435');
    c.save(); c.translate(0, bob);
    h_box(c, -500, 868, 1490, 56, h_C.brickDD); h_box(c, -500, 868, 1490, 16, h_C.brickD);
    h_poly(c, [[-120, 410], [-40, 380], [10, 400], [70, 700], [-60, 720]], h_C.creamDD); h_poly(c, [[-120, 410], [-50, 380], [-16, 400], [40, 700], [-60, 720]], h_C.creamD);
    for (let i = 0; i < 3; i++) h_line(c, [[-88 + i * 14, 470 + i * 75], [4 + i * 14, 455 + i * 75]], h_C.creamDD, 12);
    k.rect(c, -20, 640, 270, 90, 36, h_C.creamDD); k.rect(c, -20, 632, 270, 72, 34, h_C.creamD);
    h_poly(c, [[-500, 560], [-120, 560], [-70, 715], [270, 715], [330, 800], [372, 800], [385, 470], [440, 440], [470, 880], [-500, 880]], '#23606B');
    h_poly(c, [[-500, 545], [-130, 545], [-80, 700], [262, 700], [322, 785], [360, 785], [373, 458], [430, 428], [458, 868], [-500, 868]], h_C.aquaDD);
    h_box(c, -40, 760, 290, 18, h_C.aquaD);
    h_poly(c, [[425, 445], [470, 420], [880, 470], [905, 500], [905, 868], [425, 868]], h_C.aquaDD);
    h_poly(c, [[425, 445], [470, 420], [880, 470], [905, 500], [905, 530], [425, 490]], h_C.aquaD);
    for (let i = 0; i < 5; i++) h_line(c, [[520 + i * 62, 540 + i * 5], [520 + i * 62, 640]], '#1F5862', 18);
    k.rect(c, 896, 452, 66, 420, 20, h_C.stoneDD); k.rect(c, 896, 452, 46, 420, 20, h_C.stone); k.rect(c, 906, 424, 34, 36, 8, h_C.stoneDD);
    h_line(c, [[405, 600], [285, 420]], h_C.brickDD, 24); k.ellipse(c, 285, 420, 122, 32, -.588, null, h_C.brickDD, 24); k.ellipse(c, 283, 416, 122, 32, -.588, null, h_C.stone, 9); k.circle(c, 285, 420, 22, h_C.stone);
    h_line(c, [[930, 690], [975, 640]], h_C.brickDD, 22); k.circle(c, 975, 600, 58, h_C.stoneDD); k.ellipse(c, 1000, 600, 28, 54, 0, h_C.cream);
    k.rect(c, 210, 1010, 210, 40, 12, h_C.brickDD); h_line(c, [[290, 915], [290, 1015]], h_C.brickDD, 20);
    c.restore();
    for (const X of [-90, 690]) {
      h_wheel(c, k, X, Y, R, spin, wo);
      h_arc(c, X, Y + bob, 362, 3.35, 5.85, '#23606B', 56); h_arc(c, X, Y + bob - 8, 366, 3.35, 5.85, h_C.sea, 34);
    }
    const gl = k.prog(t, 5.3, 6.1);
    if (gl > 0 && gl < 1) h_arc(c, 690, Y, R * .76, -2.6 + gl * 2.6, -2.1 + gl * 2.6, h_C.gold, 30);
    [[620, 470, 6.2], [975, 560, 6.45], [90, 560, 6.7]].forEach((s, i) => { const p = k.prog(t, s[2], s[2] + .35, k.back); h_star(c, k, s[0], s[1], 84 * p * (.9 + Math.sin(t * 4 + i) * .1), t * .5); });
    c.restore();
  });
  const C = () => {
    const w = k.prog(t, 7.55, 8.4, h_sm), ri = 295, dp = k.lerp(125, 50, w), R = ri + dp, R0 = 420, G = 1250, X = 400, Y = G - R, n = 14, g0 = -.36, pit = k.TAU / n;
    const a = g0 - pit / 2 + 5 * pit * w, bob = Math.sin(t * 14) * 3 * Math.sin(w * Math.PI), yb = Y + bob;
    garage(660, 1000);
    // bonnet, radiator and chassis rail ride on the hub
    h_poly(c, [[-400, yb - 420], [610, yb - 420], [610, yb + 40], [-400, yb + 40]], h_C.aquaDD); h_box(c, -400, yb - 420, 1010, 36, h_C.aquaD);
    k.rect(c, 590, yb - 440, 56, 480, 18, h_C.stoneDD); k.rect(c, 590, yb - 440, 38, 480, 18, h_C.stone);
    h_box(c, -400, yb + 40, 1310, 62, h_C.brickDD); h_box(c, -400, yb + 40, 1310, 18, h_C.brickD);
    k.circle(c, 910, yb + 71, 42, h_C.brickDD); k.circle(c, 910, yb + 71, 18, h_C.stone);
    k.ellipse(c, X, G + 6, 340, 36, 0, '#6B5435');
    for (let i = 0; i < 20; i++) {
      const q = t - 7.6 - i * .04; if (q < 0) continue;
      const u = k.clamp(q / .42), x = X - 40 - u * (60 + k.rand(i) * 300), y = G + 14 + k.rand(i + 8) * 56 - Math.sin(u * Math.PI) * (60 + k.rand(i + 4) * 90);
      k.at(c, x, y, 1, i + u * 4, () => k.rect(c, -25, -17, 50, 34, 9, i % 3 ? h_C.cream : h_C.creamD));
    }
    h_wheel(c, k, X, Y, R, a, Object.assign({}, wo, { dep: dp / R, base: 310, n, lug: h_C.creamD }));
    // ghost blocks: the tread as it was when new
    const gh = k.clamp((R0 - R - 8) / 24);
    if (gh > 0) k.alpha(c, gh, () => h_clip(c, () => c.rect(-400, -400, 1880, G + 400), () => {
      for (let i = 0; i < n; i++) {
        const q = a + i * pit, e = pit * .31, pt = (r, g) => [X + Math.cos(g) * r, Y + Math.sin(g) * r];
        const s = [pt(R + 4, q - e), pt(R0, q - e), pt(R0 + 3, q), pt(R0, q + e), pt(R + 4, q + e)];
        k.alpha(c, .35, () => h_poly(c, s, h_C.cream));
        h_line(c, s, h_C.brickDD, 18); h_line(c, s, '#FFFFFF', 9);
      }
    }));
    h_arc(c, X, yb, 475, 3.35, 5.1, '#23606B', 56); h_arc(c, X, yb - 8, 479, 3.35, 5.1, h_C.sea, 34);
    const p = k.prog(t, 7.3, 7.55, k.back), cg = Math.cos(g0), sg = Math.sin(g0);
    const tx = X + cg * R + sg * 110, ty = Y + sg * R - cg * 110, lp = k.prog(t, 7.5, 7.75, k.out);
    if (lp > 0) { k.path(c, [[760, 270], [tx, ty]], lp, h_C.brickDD, 30); k.path(c, [[760, 270], [tx, ty]], lp, h_C.gold, 14); }
    if (p > 0) k.at(c, X, Y, 1, g0, () => {
      for (const s of [[h_C.brickDD, 34], [h_C.gold, 20]]) {
        h_line(c, [[ri, 0], [R, 0]], s[0], s[1] + 8);
        h_line(c, [[ri, -110 * p], [ri, 110 * p]], s[0], s[1]);
        h_line(c, [[R, -110 * p], [R, 110 * p]], s[0], s[1]);
      }
    });
    h_label(c, k, 'TREAD DEPTH', 500, 235, 70, k.prog(t, 7.35, 7.65, k.back));
  };
  if (t < 5.5) h_slide(c, k, k.prog(t, 4.0, 4.32), A, B); else h_slide(c, k, k.prog(t, 7.0, 7.3), B, C);
  h_grain(c, k, 4); h_end(c, t, d, k, 4, 'cream');
};

window.SCENES[4] = (c, t, d, k) => {
  const cl = [[0, .24], [0, .7], [2, .46], [2, .8], [3, .2], [4, .62], [5, .34], [5, .5], [5, .8]];
  const arr = j => 5.45 + j * .15, tie = k.prog(t, 6.9, 7.5, k.back);
  const pulse = (T, w) => { const e = (t - T) / w; return e > 0 && e < 1 ? Math.sin(e * Math.PI) : 0; };
  const q = .6 * k.prog(t, 8.85, 9.7) * (1 - k.spring((t - 9.75) / .7)) + k.prog(t, 10.0, 10.8) * (1 - k.spring((t - 10.85) / .55));
  const am = 1 - .22 * tie;
  const S = (i, u, T = t, a = am) => [-160 + 1400 * u + 100 * a * Math.sin(u * 12 + i * 2.1 + T * .35), 480 + i * 103 + 84 * a * Math.cos(u * 10 + i * 1.7 + T * .5)];
  const sh = p => { const w = k.clamp((p[1] - 380) / 800); return [p[0] - q * 230 * w * w, p[1] + q * 20 * w]; };
  // road peaks travel left; each tip position is known, so a strand can hook on it
  const V = 297, scf = T => V * (k.clamp(T - .5, 0, 3.7) + k.clamp(T - 8.6, 0, 2.8));
  const tipX = (n, T) => 548 + 270 * n - scf(T) + scf(.95);
  const drop = T => 130 * k.prog(T, 4.2, 4.8) - 85 * k.prog(T, 8.3, 8.8);
  const tip = (n, T) => [tipX(n, T), 1030 + k.rand(n + 40) * 50 + drop(T)];
  const ev = [[6, .5, .9, 2.0, 1, 1], [5, .5, 2.1, 3.1, 1, 1], [6, .78, 2.55, 3.7, 1, 0], [6, .74, 8.85, 9.75, .78, 0], [5, .66, 9.95, 10.85, .78, 0], [6, .42, 9.95, 10.85, .78, 0]].map(e => {
    const x = S(e[0], e[1], e[2], e[4])[0], n = Math.ceil((x - tipX(0, e[2])) / 270), t0 = e[2] + (tipX(n, e[2]) - x) / V, t1 = e[3];
    const w = k.prog(t, t0 - .1, t0 + .1, k.out) * (t < t1 ? 1 : e[5] ? 1 - k.prog(t, t1, t1 + .2, k.out) : 1 - k.spring((t - t1) / .6));
    return { i: e[0], u: e[1], t1, br: e[5], w, p: tip(n, Math.min(t, t1)) };
  });
  const C = cl.map((g, j) => { const a = S(g[0], g[1]), b = S(g[0] + 1, g[1]); return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, b: k.prog(t, arr(j), arr(j) + .4, k.back), u: g[1], i: g[0] }; });
  const pt = (i, u) => {
    let p = S(i, u);
    for (const g of C) if (g.i === i || g.i === i - 1) { const e = (u - g.u) / .055, w = g.b * .82 * Math.exp(-e * e); p = [k.lerp(p[0], g.x, w), k.lerp(p[1], g.y, w)]; }
    p = sh(p);
    for (const e of ev) if (e.i === i && e.w) { const w = e.w * Math.exp(-Math.abs(u - e.u) / .05); p = [k.lerp(p[0], e.p[0] - 4, w), k.lerp(p[1], e.p[1] - 8, w)]; }
    return p;
  };
  const seg = (i, a, b) => { const r = [], n = Math.max(6, Math.round((b - a) * 100)); for (let j = 0; j <= n; j++) r.push(pt(i, a + (b - a) * j / n)); return r; };
  const z0 = k.prog(t, 1.0, 1.5) * (1 - k.prog(t, 4.1, 4.6)), z1 = k.prog(t, 5.1, 5.5) * (1 - k.prog(t, 6.75, 7.2)), z2 = k.prog(t, 8.35, 8.75) * (1 - k.prog(t, 11.0, 11.4));
  const inside = () => h_cam(c, k, 540 + z1 * 40 - z2 * 20 - z0 * 20, 960 - z1 * 190 + z2 * 60 + z0 * 60, 1.02 + z1 * .3 + z2 * .16 + z0 * .14, 0, () => {
    h_box(c, -400, -400, 1880, 2720, h_C.aquaDD);
    for (let i = 0; i < 7; i++) k.ellipse(c, k.rand(i + 2) * 1200 - 60, 100 + i * 190, 230, 120, k.rand(i) * 3, '#3A828E');
    for (let i = 0; i < 4; i++) h_line(c, Array.from({ length: 40 }, (_, j) => [-200 + j * 38, 140 + i * 300 + Math.sin(j * .34 + i * 2 + t * .3) * 90]), '#5199A3', 30);
    const L = [];
    for (let i = 0; i < 7; i++) {
      const br = i === 6 ? 2.0 : i === 5 ? 3.1 : 99;
      if (t > br) { const g = k.lerp(.07, .012, k.prog(t, arr(7), arr(7) + .5)) * k.prog(t, br, br + .2, k.out); L.push([i, seg(i, 0, .5 - g)], [i, seg(i, .5 + g, 1)]); }
      else L.push([i, seg(i, 0, 1)]);
    }
    L.forEach(o => { const i = o[0], s = o[1]; h_line(c, s.map(p => [p[0] + 8, p[1] + 12]), '#1F5862', 48); h_line(c, s, i % 2 ? h_C.creamD : h_C.cream, 42); h_line(c, s.map(p => [p[0] - 3, p[1] - 10]), i % 2 ? h_C.cream : '#FFFFFF', 9); });
    // the road
    const n0 = Math.floor((-420 - tipX(0, t)) / 270), dy = drop(t), pk = [[-700, 2320], [-700, 1340 + dy]], pl = [];
    for (let n = n0; n < n0 + 9; n++) { const p = tip(n, t); pk.push([p[0] - 105, 1340 + dy], [p[0] - 14, p[1] + 8], [p[0] + 8, p[1]], [p[0] + 52, p[1] + 50]); pl.push(p); }
    pk.push([1900, 1340 + dy], [1900, 2320]); h_poly(c, pk, h_C.stone);
    pl.forEach(p => h_poly(c, [[p[0] + 8, p[1]], [p[0] + 52, p[1] + 50], [p[0] + 165, 1342 + dy], [p[0] + 30, 1350 + dy]], h_C.stoneDD));
    h_box(c, -400, 1335 + dy, 1880, 1000, h_C.stoneDD);
    for (let n = n0; n < n0 + 9; n++) for (let j = 0; j < 4; j++) { const x = tipX(n, t) + (j % 2) * 135, r = k.rand(n * 5 + j), y = 1420 + j * 150 + dy; k.ellipse(c, x + 8, y + 10, 100 + r * 16, 56, r - .5, '#7D6646'); k.ellipse(c, x, y, 100 + r * 16, 56, r - .5, r > .5 ? h_C.stoneD : '#AF9871'); }
    // hooked strands pass over the tip they are caught on
    ev.forEach(e => { if (t < e.t1 && e.w > .5) { const s = seg(e.i, e.u - .035, e.u + .035); h_line(c, s, e.i % 2 ? h_C.creamD : h_C.cream, 42); } });
    // torn bits
    ev.slice(0, 3).forEach((b, i) => { const e = t - b.t1; if (e > 0 && e < 2) for (let j = 0; j < 2; j++) k.at(c, b.p[0] + (j ? 90 : 0) - e * (110 - j * 190), b.p[1] - 30 - e * (420 + j * 90) + e * e * 640, (i === 2 ? .55 : .85) - j * .25, -e * 3 + j, () => { const s = [[-90, 10], [-36, -32], [28, 26], [90, -10]]; k.path(c, s, 1, h_C.creamDD, 56, true); k.path(c, s, 1, h_C.cream, 40, true); }); });
    C.forEach((g, j) => {
      const p = k.prog(t, arr(j) - .8, arr(j), k.out); if (p <= 0) return;
      const e = sh([g.x, g.y]), sd = j % 2 ? 1 : -1, x = e[0] + (1 - p) * sd * 760, y = e[1] - (1 - p) * 620, f = t - arr(j);
      if (f > 0 && f < .7) k.circle(c, x, y, 90 + f * 110, null, h_C.gold, 26 * (1 - f / .7) + 1);
      h_cluster(c, k, x, y, .98, (1 - p) * 3 * sd + j);
    });
    // starbursts sit where a strand actually leaves a cluster
    C.forEach((g, j) => {
      const a = Math.max(pulse(arr(j) + .1, .75), pulse(7.0, .9), pulse(9.65, .7), pulse(10.75, .7)); if (a <= .03 || t < arr(j)) return;
      const e = sh([g.x, g.y]), ways = j % 2 ? [[0, 1], [1, -1]] : [[0, -1], [1, 1], [1, -1]];
      ways.forEach((w, n) => {
        let u = g.u, p = pt(g.i + w[0], u);
        for (let s = 0; s < 22 && Math.hypot(p[0] - e[0], p[1] - e[1]) < 82; s++) { u += w[1] * .006; p = pt(g.i + w[0], u); }
        h_star(c, k, p[0], p[1], (62 - n * 9) * a, j + n * .5);
      });
    });
  });
  const r = k.lerp(350, 1400, k.prog(t, .3, 1.05, k.in));
  if (r < 1390) {
    h_box(c, 0, 0, 1080, 1920, h_C.black);
    h_cam(c, k, 540, 960, 1 + t * .5, 0, () => { for (let j = -2; j < 9; j++) for (let i = -1; i < 4; i++) { const x = i * 330 - 90, y = j * 250 + (i & 1) * 125; h_poly(c, [[x, y + 40], [x + 280, y], [x + 280, y + 190], [x, y + 230]], h_C.blk2); h_poly(c, [[x, y + 40], [x + 280, y], [x + 280, y + 34], [x, y + 74]], h_C.blk3); } });
    h_clip(c, () => c.arc(540, 800, r, 0, k.TAU), inside);
    k.circle(c, 540, 800, r, null, h_C.gold, 34);
  } else inside();
  if (t < 5) h_label(c, k, 'LOOSE', 540, 270, 84, k.prog(t, 2.5, 2.85, k.back) * (1 - k.prog(t, 4.5, 4.8)));
  else { h_label(c, k, 'LOCKED', 540, 270, 84, k.prog(t, 7.25, 7.6, k.back) * (1 - k.prog(t, 8.1, 8.35))); h_label(c, k, 'HOLDS', 540, 270, 84, k.prog(t, 9.0, 9.28, k.back) * (1 - k.prog(t, 10.15, 10.38))); }
  h_grain(c, k, 5); h_end(c, t, d, k, 5, 'black');
};

window.SCENES[5] = (c, t, d, k) => {
  const shore = () => {
    h_box(c, -400, -400, 1880, 1000, h_C.aquaL);
    h_cloud(c, k, 160 + t * 8, 340, 1, h_C.cream); h_cloud(c, k, 930 + t * 6, 400, .8, h_C.cream);
    h_box(c, -400, 540, 1880, 480, h_C.sea);
    for (let i = 0; i < 14; i++) k.rect(c, ((i * 263 + t * (24 + i % 3 * 14)) % 1500) - 260, 565 + (i % 7) * 55, 150 + (i % 4) * 40, 14, 7, i % 3 ? h_C.aquaD : h_C.aqua);
    h_box(c, -400, 960, 1880, 80, h_C.stoneL);
    for (let i = 0; i < 9; i++) h_box(c, -300 + i * 190, 800, 22, 170, h_C.cream);
    h_box(c, -400, 790, 1880, 22, h_C.cream); h_box(c, -400, 880, 1880, 16, h_C.cream);
    h_box(c, -400, 1040, 1880, 1280, h_C.stoneD); h_box(c, -400, 1040, 1880, 26, h_C.stoneDD);
    for (let i = -2; i < 4; i++) h_poly(c, [[270 + i * 270, 1066], [294 + i * 270, 1066], [200 + i * 560, 2320], [120 + i * 560, 2320]], h_C.cream);
    for (let i = 0; i < 9; i++) k.ellipse(c, k.rand(i + 70) * 1080, 1500 + k.rand(i + 80) * 400, 26, 16, 0, h_C.stoneDD);
  };
  // the tire's own shadow, laid out on the car park towards us
  const shadow = (x, y, R) => {
    k.ellipse(c, x, y + R * .5, R * 1.02, R * .54, 0, h_C.stoneDD);
    k.ellipse(c, x, y + R * .56, R * .5, R * .25, 0, h_C.stoneD);
    k.ellipse(c, x, y + 2, R * .62, 34, 0, '#6B5840');
  };
  const A = () => h_cam(c, k, 540, 960 - t * 4, 1.01 + t * .01, 0, () => {
    shore();
    const Y = 900, R = 470, XL = 60, XR = 1020, sx = 540, sy = 270, a = t * .05;
    shadow(XL, Y + R, R); shadow(XR, Y + R, R);
    const pr = i => k.clamp(.4 + k.prog(t, .05 + i * .1, 1.0 + i * .1, k.out) * .6);
    const beam = (X, g) => {
      const ex = X + Math.cos(g) * R, ey = Y + Math.sin(g) * R, l = Math.hypot(ex - sx, ey - sy), ux = (ex - sx) / l, uy = (ey - sy) / l;
      const quad = (s0, s1, f, col, al) => {
        if (s1 <= s0) return;
        const w0 = (12 + s0 / l * 32) * f, w1 = (12 + s1 / l * 32) * f, P = (s, w) => [sx + ux * s - uy * w, sy + uy * s + ux * w];
        k.alpha(c, al, () => h_poly(c, [P(s0, w0), P(s1, w1), P(s1, -w1), P(s0, -w0)], col));
      };
      return { l, quad };
    };
    const GL = [-1.2, -.85, -.5], GR = [-1.94, -2.29, -2.64];
    const light = (X, G) => G.forEach((g, i) => {
      const b = beam(X, g), p = pr(i), e = p * (b.l + 60);
      b.quad(90, e, 1, h_C.gold, .5); b.quad(90, e, .5, h_C.gold, .85);
      const u = 90 + ((t * .9 + i * .33) % 1) * (e - 90); b.quad(u, Math.min(e, u + 80), .5, '#FFE9B5', .9);
    });
    // beams go in behind the tires, so the rubber itself cuts them off at the surface
    light(XL, GL); light(XR, GR);
    h_wheel(c, k, XL, Y, R, a, h_CT); h_wheel(c, k, XR, Y, R, a, h_BT);
    const wall = fn => h_clip(c, () => { c.arc(XL, Y, R * .97, 0, k.TAU); c.moveTo(XL + R * .575, Y); c.arc(XL, Y, R * .575, 0, k.TAU, true); }, fn);
    // pale tire: the light carries on into the rubber and fades
    wall(() => GL.forEach((g, i) => {
      const b = beam(XL, g), sink = 200 * k.prog(t, .85 + i * .1, 1.6 + i * .1, k.out);
      [.8, .55, .32, .16].forEach((al, j) => b.quad(b.l + j * 50, Math.min(b.l + j * 50 + 50, b.l + sink), 1, h_C.gold, al));
    }));
    // black tire: the light spreads along the surface and stops there
    const st = k.prog(t, .95, 1.45, k.back);
    if (st > 0) { h_arc(c, XR, Y, R + 9, -2.29 - .5 * st, -2.29 + .5 * st, h_C.goldD, 32); h_arc(c, XR, Y, R + 11 + Math.sin(t * 4) * 2, -2.29 - .49 * st, -2.29 + .49 * st, h_C.gold, 20); }
    k.circle(c, sx, sy, 142, '#FFE3A0'); k.circle(c, sx, sy, 108 + Math.sin(t * 3) * 4, h_C.gold);
    if (t > 2.5) wall(() => {
      [-1.4, -1.03, -.68, -.3, .08, .46, .85, 1.22].forEach((g, i) => {
        const p = k.prog(t, 2.55 + i * .08, 3.35 + i * .08, k.out); if (p <= 0) return;
        const at = (r, e) => [XL + Math.cos(e) * R * r, Y + Math.sin(e) * R * r], T = [];
        for (let j = 0; j < 6; j++) T.push([.92 - j * .056, g + (k.rand(i * 7 + j) - .5) * .11]);
        k.path(c, T.map(q => at(q[0], q[1])), p, h_C.brickDD, 11);
        [[1, 1], [2, -1], [3, 1]].forEach(b => {
          const s = T[b[0]], bp = k.clamp((p - .25 - b[0] * .12) / .35);
          k.path(c, [at(s[0], s[1]), at(s[0] - .035, s[1] + b[1] * .07), at(s[0] - .05, s[1] + b[1] * .14)], bp, h_C.brickDD, 8);
        });
      });
    });
  });
  const B = () => h_cam(c, k, 540, 960, 1.0 + (t - 4) * .008, 0, () => {
    shore();
    const X = 500, Y = 985, R = 440, ri = R * .72, ro = R * 1.01, a0 = -2.05, a1 = -1.09, ox = 96, oy = -30;
    const L = k.prog(t, 4.45, 5.05, k.back), up = L * 124, dep = k.clamp(L);
    // one outline cuts both the notch and the wedge
    const sec = (x, y) => { c.moveTo(x + Math.cos(a0) * ri, y + Math.sin(a0) * ri); c.arc(x, y, ro, a0, a1); c.arc(x, y, ri, a1, a0, true); c.closePath(); };
    const face = (x, y, g, f) => { const co = Math.cos(g), si = Math.sin(g); return [[x + co * ri, y + si * ri], [x + co * R * .98, y + si * R * .98], [x + co * R * .98 + ox * f, y + si * R * .98 + oy * f], [x + co * ri + ox * f, y + si * ri + oy * f]]; };
    shadow(X, Y + R, R);
    if (L > 0) {
      const fl = [], fb = [];
      for (let i = 0; i <= 10; i++) { const g = k.lerp(a0, a1, i / 10), x = X + Math.cos(g) * ri, y = Y + Math.sin(g) * ri; fl.push([x, y + 4]); fb.unshift([x + ox, y + oy]); }
      h_poly(c, fl.concat(fb), h_C.blk3);
      const nf = face(X, Y, a0, 1); h_poly(c, nf, h_C.black); h_line(c, nf.concat([nf[0]]), h_C.gold, 10);
      h_clip(c, () => { c.rect(-400, -400, 1880, 2720); sec(X, Y); }, () => h_wheel(c, k, X, Y, R, .1, h_BT), 'evenodd');
      for (let i = 8; i >= 1; i--) { c.beginPath(); sec(X + ox * dep * i / 8, Y - up + oy * dep * i / 8); c.fillStyle = h_C.blk3; c.fill(); }
      const wf = face(X, Y - up, a1, dep); h_poly(c, wf, h_C.black);
      h_clip(c, () => sec(X, Y - up), () => h_wheel(c, k, X, Y - up, R, .1, h_BT));
      if (dep > .4) h_line(c, wf.concat([wf[0]]), h_C.gold, 12);
      const ap = k.prog(t, 5.3, 5.7, k.back), n = Math.sin(t * 5) * 6;
      if (ap > 0) k.arrow(c, 1015 + n, 512, 900 + n, 512, ap, h_C.gold, 26);
    } else h_wheel(c, k, X, Y, R, .1, h_BT);
  });
  if (t < 4.1) A(); else B();
  h_label(c, k, 'BLACK ALL THROUGH', 540, 245, 70, k.prog(t, 5.1, 5.45, k.back));
  h_grain(c, k, 6); h_end(c, t, d, k, 6, 'black');
};

window.SCENES[6] = (c, t, d, k) => {
  const X = 510, Y = 740, R = 400, G = 1140;
  const A = () => h_cam(c, k, 540, 960, 1.02 + t * .012, 0, () => {
    h_drive(c, k, t);
    h_poly(c, [[-400, 1000], [1480, 1000], [1480, 1120], [1000, 1156], [-400, 1156]], h_C.stoneDD);
    h_box(c, -400, 860, 1880, 50, '#23606B');
    h_clip(c, () => c.rect(-400, -400, 1880, 1264), () => {
      k.ellipse(c, 590, 950, 1050, 730, 0, h_C.aquaDD); k.ellipse(c, 570, 960, 1050, 730, 0, '#86CBCF'); k.ellipse(c, 560, 1010, 900, 720, 0, h_C.aqua);
      h_box(c, -400, 816, 1880, 34, h_C.cream); h_box(c, -400, 850, 1880, 14, h_C.aquaDD);
      k.circle(c, X, Y, 474, '#86CBCF'); k.circle(c, X, Y, 450, h_C.aquaDD);
    });
    k.ellipse(c, X + 20, G + 8, 340, 34, 0, '#7D6646');
    h_wheel(c, k, X, Y, R, .15, Object.assign({}, h_BT, { band: h_C.cream }));
    const p = k.prog(t, 0, 3.7, k.linear), b = -2.75 + p * 6.1, mid = R * .72, bw = R * .2;
    if (p < 1) { h_arc(c, X, Y, mid, b, -2.75 + 6.1, h_C.stoneDD, bw, 'butt'); for (let i = 0; i < 9; i++) { const g = -2.3 + i * .66; if (g > b + .1) k.ellipse(c, X + Math.cos(g) * mid, Y + Math.sin(g) * mid, 34, 24, g, h_C.oil); } }
    const w = b + Math.sin(t * 13) * .13, bx = X + Math.cos(w) * mid, by = Y + Math.sin(w) * mid;
    for (let i = 0; i < 7; i++) { const g = b - .12 - i * .13; k.circle(c, X + Math.cos(g) * mid + Math.sin(i * 4) * 22, Y + Math.sin(g) * mid, 40 - i * 4, '#FFFFFF', h_C.aqua, 8); }
    k.at(c, bx, by, 1, w + Math.PI / 2, () => { k.rect(c, -125, -30, 250, 66, 14, h_C.creamD); for (let i = 0; i < 6; i++) h_box(c, -108 + i * 40, -26, 12, 60, h_C.creamDD); k.rect(c, -145, -98, 290, 78, 34, h_C.brickD); k.rect(c, -118, -90, 236, 24, 12, h_C.brickL); });
    for (let i = 0; i < 9; i++) {
      const u = (t * .55 + i / 9) % 1, x = X + (k.rand(i + 3) - .5) * 720 + Math.sin(t * 2 + i) * 22, y = 1080 - u * (500 + i * 40), r = 22 + (i % 4) * 9;
      if (u < .88) { k.circle(c, x, y, r, '#EAF7F5', h_C.sea, 8); k.circle(c, x - r * .3, y - r * .3, r * .24, '#FFFFFF'); }
      else for (let j = 0; j < 5; j++) { const g = j * 1.257, e = r + (u - .88) * 260; h_line(c, [[x + Math.cos(g) * r, y + Math.sin(g) * r], [x + Math.cos(g) * e, y + Math.sin(g) * e]], h_C.cream, 9); }
    }
  });
  const B = () => {
    const yaw = k.lerp(1.38, .5, k.prog(t, 4.05, 5.0)), z = k.prog(t, 5.25, 5.7) * (1 - k.prog(t, 6.75, 7.15)), pan = k.prog(t, 6.75, 7.2);
    h_cam(c, k, 540 - z * 120 + pan * 135, 960 + z * 20, 1.01 + z * .32 + k.prog(t, 7.4, 10, k.linear) * .015, 0, () => {
      h_drive(c, k, t);
      h_poly(c, [[-400, 300], [1480, 300], [1480, 930], [820, 930], [800, 600], [180, 600], [160, 930], [-400, 930]], h_C.aquaDD);
      h_box(c, 160, 330, 700, 600, '#23606B');
      const RT = R * .985, W = 370, F = 1136, YT = Y + 12, ph = .2 + k.prog(t, 7.2, 9.8, h_sm) * .5;
      k.ellipse(c, X + 10, F + 6, 300, 34, 0, h_C.stoneDD);
      const g = k.prog(t, 7.05, 7.45, k.back);
      if (g > 0) h_poly(c, [[X - 158 * g, F - 2], [X + 166 * g, F - 2], [X + 156 * g, F + 14], [X - 146 * g, F + 14]], h_C.goldD);
      // the tire is cut level at the ground, so its foot is flat
      const tire = o => h_tire3(c, k, X, YT, RT, W, yaw, ph, o);
      h_clip(c, () => c.rect(-400, -400, 1880, F + 400), () => tire(Object.assign({}, h_BT, { band: h_C.cream })));
      // the same tread blocks, lit marigold only where they press on the drive
      if (g > 0) h_clip(c, () => c.rect(X - 280 * g, F - 46, 560 * g, 46), () => tire(Object.assign({}, h_BT, { band: h_C.cream, groove: h_C.goldD, top: h_C.gold, mid: h_C.gold, lo: h_C.gold })));
      // gap between the white band and the ground
      const cl = k.prog(t, 5.55, 5.9, k.back);
      if (cl > 0) {
        const x0 = X - 180, x1 = x0 - 110 * cl, xm = x0 - 84 * cl, y0 = 1086, y1 = F + 4;
        for (const s of [[h_C.brickDD, 26], [h_C.cream, 12]]) { h_line(c, [[x0, y0], [x1, y0]], s[0], s[1]); h_line(c, [[x0 - 40, y1], [x1, y1]], s[0], s[1]); h_line(c, [[xm, y0], [xm, k.lerp(y0, y1, k.clamp(cl))]], s[0], s[1] + 4); }
      }
      h_poly(c, [[-400, -400], [1480, -400], [1480, 390], [1000, 440], [540, 405], [100, 440], [-400, 400]], h_C.aquaDD);
      h_poly(c, [[-400, 190], [100, 120], [600, 100], [1100, 150], [1480, 220], [1480, 370], [1000, 420], [540, 385], [100, 420], [-400, 380]], '#86CBCF');
      h_poly(c, [[-400, 190], [100, 120], [600, 100], [1100, 150], [1480, 220], [1480, 262], [1000, 200], [540, 168], [100, 210], [-400, 250]], h_C.aqua);
      h_line(c, [[-400, 330], [100, 350], [540, 318], [1000, 350], [1480, 310]], h_C.cream, 22);
      h_poly(c, [[-400, -400], [1480, -400], [1480, 222], [1100, 152], [600, 102], [100, 122], [-400, 192]], '#CDEBEA');
      k.circle(c, 160, 40, 60, h_C.gold);
    });
    const lp = k.prog(t, 7.4, 7.65, k.out), bp = k.prog(t, 7.5, 7.85, k.back);
    if (lp > 0) { const L = [[552, 1124], [600, 1176], [665, 1176]]; k.path(c, L, lp, h_C.brickDD, 28); k.path(c, L, lp, h_C.gold, 13); }
    if (bp > 0) k.at(c, 790, 1195, bp, 0, () => {
      k.rect(c, -141, -72, 300, 164, 30, h_C.stoneD); k.rect(c, -150, -82, 300, 164, 30, h_C.brickDD);
      k.text(c, 'CONTACT', 0, -34, 62, h_C.cream, { maxW: 276 }); k.text(c, 'PATCH', 0, 38, 62, h_C.cream, { maxW: 276 });
    });
  };
  if (t < 4) A(); else B();
  h_grain(c, k, 7); h_end(c, t, d, k, 7, 'black');
};

window.SCENES[7] = (c, t, d, k) => {
  const A = () => h_cam(c, k, 540 + t * 12, 960, 1.02 + t * .02, 0, () => {
    h_store(c, k, 0);
    const a = k.lerp(1.5, 1.98, k.prog(t, 0, 1.0, k.back)) + Math.sin(t * 9) * .012, SX = 390, SY = 690, g = k.prog(t, 0, 2.7, k.linear);
    const W = (x, y) => [SX + Math.cos(a) * x - Math.sin(a) * y, SY + Math.sin(a) * x + Math.cos(a) * y];
    k.ellipse(c, 700, 1300, 470, 50, 0, '#8D744F');
    h_mound(c, k, 750, 1306, 460 + g * 320, 130 + g * 190, t);
    k.at(c, SX, SY, 1, a, () => {
      const body = (dx, f) => { c.beginPath(); c.moveTo(-100 + dx, -330); c.bezierCurveTo(-140 + dx, -250, -270 + dx, -220, -262 + dx, 60); c.bezierCurveTo(-256 + dx, 330, -200 + dx, 350, dx, 350); c.bezierCurveTo(200 + dx, 350, 256 + dx, 330, 262 + dx, 60); c.bezierCurveTo(270 + dx, -220, 140 + dx, -250, 100 + dx, -330); c.closePath(); c.fillStyle = f; c.fill(); };
      body(14, h_C.creamDD); body(0, h_C.cream);
      h_poly(c, [[130, -230], [262, -60], [256, 220], [180, 335], [110, 345], [180, 100], [165, -100]], h_C.creamD);
      h_line(c, [[-70, -230], [-110, -90], [-90, 60]], h_C.creamDD, 12); h_line(c, [[40, -220], [60, -60], [20, 110]], h_C.creamDD, 12); h_line(c, [[-190, 260], [-60, 290], [80, 285]], h_C.creamDD, 12);
      k.ellipse(c, 0, -335, 126, 58, 0, h_C.creamDD); k.ellipse(c, 0, -337, 106, 44, 0, h_C.black);
    });
    // powder leaves from inside the opening and spills over the low lip
    const lo = W(98, -338), hi = W(-70, -340), yb = 1262 - g * 130, L = [], Q = [], n = 16;
    for (let i = 0; i <= n; i++) {
      const u = i / n, e = 1 - Math.pow(1 - u, 3), rg = j => (k.rand(Math.floor(i - t * 22) + j) - .5) * 30 * k.clamp(u * 5);
      L.push([k.lerp(lo[0], 684, e) + rg(0), k.lerp(lo[1], yb, u)]);
      Q.unshift([k.lerp(hi[0], 818, e) + rg(400), k.lerp(hi[1], yb, u)]);
    }
    h_poly(c, L.concat(Q), h_C.black);
    for (let i = 0; i < 16; i++) { const u = (t * 1.15 + k.rand(i + 5)) % 1, s = 13 + (i % 3) * 4; k.at(c, 700 + k.rand(i + 60) * 96, k.lerp(lo[1] + 10, yb, u * u * .6 + u * .4), 1, i + t * 5, () => h_box(c, -s / 2, -s / 2, s, s, i % 2 ? h_C.blk3 : h_C.blk2)); }
    for (let i = 0; i < 14; i++) { const u = (t * .95 + i / 14) % 1, sd = i % 2 ? 1 : -1, s = 13 + (i % 3) * 5; k.at(c, 750 + sd * (78 + u * (24 + k.rand(i) * 80)), k.lerp(900, yb + 20, u * u), 1, i + t * 4, () => h_box(c, -s / 2, -s / 2, s, s, h_C.black)); }
    k.at(c, SX, SY, 1, a, () => {
      c.save(); c.beginPath(); c.ellipse(0, -335, 116, 50, 0, .75, Math.PI); c.strokeStyle = h_C.creamD; c.lineWidth = 22; c.lineCap = 'round'; c.stroke(); c.restore();
    });
    k.rect(c, -80, 1600, 420, 400, 14, h_C.stone); h_box(c, -80, 1700, 420, 26, h_C.stoneDD); h_box(c, -80, 1830, 420, 26, h_C.stoneDD);
    k.ellipse(c, 850, 1780, 170, 90, 0, null, h_C.stoneDD, 40); k.ellipse(c, 850, 1750, 170, 90, 0, null, h_C.creamD, 34);
  });
  const B = () => {
    const tr = k.prog(t, 2.6, 5.0, x => 1 - Math.pow(1 - x, 2)) * 1300, m = k.prog(t, 3.85, 4.75), m2 = k.prog(t, 4.6, 5.05, k.back);
    h_store(c, k, 400 + tr);
    // the round end keeps one size and one place; only the body and colour change
    const G = 1200, H = 230, rx = 125, L = 540, x = 215 - (1 - k.prog(t, 2.6, 3.3, k.out)) * 120, y = G - H, a = tr / 230, cloth = 1 - m;
    const pf = v => k.lerp(v < .5 ? 1 + .05 * Math.sin(v * k.TAU) : k.lerp(1, .24, h_sm((v - .5) / .5)), 1, m);
    const side = (v0, v1, f0, f1, col) => { const U = [], D = []; for (let i = 0; i <= 16; i++) { const v = k.lerp(v0, v1, i / 16), h = pf(v) * H; U.push([x + L * v, y + h * f0]); D.unshift([x + L * v, y + h * f1]); } h_poly(c, U.concat(D), col); };
    k.ellipse(c, x + L * .5, G + 14, 330 + L * .3, 40, 0, '#8D744F');
    if (cloth > .02) k.at(c, x + L, y, cloth, 0, () => {
      h_poly(c, [[-10, -56], [60, -110], [120, -140], [106, -66], [150, -20], [112, 40], [136, 112], [60, 96], [-10, 56]], h_C.creamD);
      h_poly(c, [[-10, 20], [112, 40], [136, 112], [60, 96], [-10, 56]], h_C.creamDD);
      h_line(c, [[10, -30], [96, -86]], h_C.creamDD, 12); h_line(c, [[10, 0], [110, -18]], h_C.creamDD, 12);
    });
    if (m2 > 0) {
      h_poly(c, [[x + L, y - H * .8], [x + L + 210 * m2, y - H * .28], [x + L + 210 * m2, y + H * .28], [x + L, y + H * .8]], h_C.gold);
      h_poly(c, [[x + L, y + H * .2], [x + L + 210 * m2, y + H * .06], [x + L + 210 * m2, y + H * .28], [x + L, y + H * .8]], h_C.goldD);
    }
    side(0, 1, -1, 1, h_C.creamD); side(0, 1, .4, 1, h_C.creamDD); side(0, 1, -.8, -.6, h_C.cream);
    if (cloth > .05) {
      k.alpha(c, cloth, () => {
        for (let i = 0; i < 9; i++) { const f = i * k.TAU / 9 + a; if (Math.cos(f) < .1) continue; const s = Math.sin(f), P = []; for (let j = 0; j <= 8; j++) { const v = k.lerp(.42 + (i % 3) * .08, .98, j / 8); P.push([x + L * v, y + pf(v) * H * s * .96]); } h_line(c, P, '#A68F62', 13); }
        k.rect(c, x + L * .95 - 17, y - pf(.95) * H - 10, 38, pf(.95) * H * 2 + 20, 16, h_C.brickD);
      });
    }
    // marigold sweeps along the body as the cloth straightens
    if (m > 0) { side(0, m, -1, 1, h_C.gold); side(0, m, .35, 1, h_C.goldD); side(0, m, -.72, -.54, '#FFE09A'); }
    if (m2 > 0) h_box(c, x + L * .84, y - H * k.clamp(m2), L * .06, H * 2 * k.clamp(m2), h_C.brickDD);
    // plain round end: a seam circle on the sack becomes the ring on the crayon
    c.save(); c.translate(x, y); c.scale(rx / 300, H / 300); c.rotate(a);
    k.circle(c, 0, 0, 300, h_C.creamDD); k.circle(c, 0, 0, 266, h_C.cream);
    if (m < 1) for (let i = 0; i < 12; i++) h_arc(c, 0, 0, 205, i * .5236, i * .5236 + .28, h_C.stoneDD, 20);
    if (m > 0) { k.circle(c, 0, 0, 300 * m, h_C.goldD); k.circle(c, 0, 0, 266 * m, h_C.gold); k.circle(c, 0, 0, 205 * m, null, h_C.goldD, 20 * m + 1); }
    c.restore();
    const cs = [[h_C.green, h_C.greenD, h_C.greenL], [h_C.aqua, h_C.aquaD, '#E4F4F1'], [h_C.gold, h_C.goldD, '#FFE09A'], [h_C.sea, h_C.aquaDD, h_C.aquaD], [h_C.cream, h_C.creamD, '#FFFFFF']];
    cs.forEach((q, i) => {
      const o = Math.abs(i - 2), p = k.prog(t, 5.5 + o * .08, 5.92 + o * .08, k.back); if (p <= 0) return;
      k.at(c, 108 + i * 216, k.lerp(2000, 330 + o * 70, p) + Math.sin(t * 3 + i) * 5, 1, Math.PI / 2 + (1 - p) * .15 * (i - 2), () => { h_box(c, 150, -112, 1900, 224, h_C.brickDD); h_crayon(c, k, 2100, 206, q[0], q[1], q[2]); h_box(c, 900, -103, 30, 206, h_C.brickDD); h_box(c, 1290, -103, 60, 206, h_C.brickDD); });
    });
  };
  h_slide(c, k, k.prog(t, 2.6, 2.92), A, B);
  h_grain(c, k, 8); h_end(c, t, d, k, 8, 'crayon');
};

window.SFX = [
  [1, 0.35, "whoosh"], [1, 2.45, "whoosh"], [1, 2.95, "splash"],
  [2, 1.2, "splash"], [2, 1.8, "splash"], [2, 4.25, "rise"],
  [3, 1.3, "rise"], [3, 3.15, "whoosh"], [3, 6.95, "pop"],
  [4, 1.2, "splash"], [4, 3.35, "pop"], [4, 6.25, "ding"], [4, 7.65, "tick"],
  [5, 2.0, "click"], [5, 5.45, "pop"], [5, 9.77, "whoosh"],
  [6, 2.6, "tick"], [6, 4.5, "rise"],
  [7, 7.1, "thud"],
  [8, 3.95, "rise"], [8, 5.55, "pop"],
  [9, 2.95, "pop"], [9, 5.7, "rise"], [9, 7.1, "whoosh"]
];
window.SCENES[0] = (c, t, d, k, o = {}) => {
  const T = Math.max(0, t);
  const s = o.bare ? (o.s ?? 1) : k.lerp(.92, 1.05, k.prog(T, 0, 3.8, x => 1 - Math.pow(1 - x, 1.4)));
  const R = 545 * s, gy = 800 + 796 * s, W = R * .92, ph = t * 2.6 + .1;
  const hop = Math.sin(k.clamp((t - 1.55) / .4) * Math.PI) * 14, cy = gy - 556 * s - hop;
  const ca = Math.cos(.42), sa = Math.sin(.42), D = R * 6;
  const P = (th, r, x) => { const f = r * Math.cos(th), q = D / (D - (-x * sa + f * ca)); return [540 + (x * ca + f * sa) * q, cy - r * Math.sin(th) * q]; };
  const trace = a => { a.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); };
  h_street(c, k, t, { s: .001 });
  h_cam(c, k, 540, 960, 1.01 + T * .006, 0, () => {
    [[.98, .15, h_C.stoneD], [.85, .115, h_C.stoneDD], [.67, .08, '#6B5840']].forEach(q => k.ellipse(c, 540 - 8 * s, gy + 4 * s, R * q[0], R * q[1], 0, q[2]));
    const wp = o.bare ? 0 : k.prog(t, 2.35, 3.25, h_sm);
    const cream = () => h_tire3(c, k, 540, cy, R, W, .42, ph, h_CT);
    if (wp >= 1) cream(); else h_tire3(c, k, 540, cy, R, W, .42, ph, h_BT);
    if (wp > 0 && wp < 1) {
      // the cream edge turns with the wheel: down over the tread, then round the sidewall
      const A = 2.15, e = A - k.TAU * wp, S = -W / 2;
      const ed = x => k.clamp(e - .5 * (1 - Math.pow(2 * x / W, 2)), -1.8, 1.6);
      const edge = [], tread = [], side = [], spiral = [];
      for (let i = 0; i <= 14; i++) { const x = S + W * i / 14; edge.push(P(ed(x), i ? R * 1.02 : R * .93, x)); }
      edge.forEach(q => tread.push(q));
      for (let i = 0; i <= 10; i++) tread.push(P(k.lerp(ed(W / 2), 1.6, i / 10), R * 1.03, W / 2));
      for (let i = 0; i <= 8; i++) tread.push(P(1.6, R * 1.06, W / 2 - W * i / 8));
      for (let i = 0; i <= 10; i++) tread.push(P(k.lerp(1.6, ed(S), i / 10), R * .93, S));
      for (let i = 0; i <= 8; i++) spiral.push(P(e + (1 - i / 8) * .5, R * i / 8, S));
      spiral.forEach(q => side.push(q));
      for (let i = 1; i <= 40; i++) side.push(P(k.lerp(e, A, i / 40), R, S));
      h_clip(c, () => trace(tread), cream);
      h_clip(c, () => trace(side), cream);
      if (ed(0) > -1.45 && ed(0) < 1.5) { h_line(c, edge, h_C.creamDD, 34); h_line(c, edge, '#FFFFFF', 22); }
      h_line(c, spiral.slice(5), h_C.creamDD, 28); h_line(c, spiral.slice(5), '#FFFFFF', 18);
    }
    if (!o.bare && t > 2.9) for (let i = 0; i < 8; i++) {
      const q = t - 2.9 - i * .03, sd = i % 2 ? 1 : -1;
      if (q > 0) k.circle(c, 540 + sd * (400 + q * (120 + 40 * i)), 800 + (i >> 1) * 90 - q * 520 + q * q * 900, 36 - i * 1.6, h_C.cream, h_C.creamDD, 8);
    }
  });
  if (o.bare) return;
  k.text(c, 'Why are car', 540, 294, 106, h_C.brickDD, { stroke: h_C.cream, lw: 18 });
  k.text(c, 'tires black?', 540, 390, 106, h_C.brickDD, { stroke: h_C.cream, lw: 18 });
  h_grain(c, k, 1); h_end(c, t, d, k, 1, 'cream');
};

window.SCENES[1] = (c, t, d, k) => {
  const z = k.prog(t, 1.95, 2.4), tilt = k.prog(t, 3.45, 4.15), ry = k.lerp(80, 290, tilt);
  // v runs -1..1 around the visible half of the trunk
  const tx = (v, y) => { const f = Math.pow(k.clamp((y - 780) / 690), 2.2), l = 44 - 150 * f, r = 480 + 165 * f; return (l + r) / 2 + (r - l) / 2 * Math.sin(v * 1.5708); };
  const grove = () => {
    h_box(c, -400, -400, 1880, 2720, '#DCEFC9');
    for (let i = 0; i < 9; i++) h_box(c, -330 + i * 205, -400, 66, 1620, h_C.greenL);
    for (let i = 0; i < 3; i++) h_poly(c, [[700 + i * 220, -400], [800 + i * 220, -400], [560 + i * 300, 1300], [400 + i * 300, 1300]], '#F3F6D2');
    k.ellipse(c, 540, 1420, 1250, 330, 0, '#93C37E');
    for (const x of [-260, 690, 1010]) {
      h_poly(c, [[x, -400], [x + 130, -400], [x + 140, 1200], [x + 175, 1290], [x - 45, 1290], [x - 8, 1200]], h_C.green);
      h_box(c, x + 92, -400, 38, 1610, h_C.greenD);
      for (let i = 0; i < 6; i++) h_line(c, [[x + 18, 170 + i * 180 + (x % 7) * 12], [x + 62, 182 + i * 180 + (x % 7) * 12]], h_C.greenD, 12);
    }
    k.ellipse(c, 640, 1840, 1300, 480, 0, h_C.greenD); k.ellipse(c, 400, 2150, 1300, 470, 0, h_C.greenDD);
    for (let i = 0; i < 12; i++) h_leaf(c, k, k.rand(i + 3) * 1250 - 80, 1440 + k.rand(i + 40) * 480, 120 + k.rand(i) * 70, k.rand(i + 9) * 6, i % 3 ? h_C.green : h_C.creamDD, i % 3 ? '#639C58' : h_C.stoneDD);
  };
  const canopy = () => { for (let i = 0; i < 15; i++) h_leaf(c, k, -120 + i * 95, -60 + (i % 3) * 40, 300 + (i % 4) * 35, 1.2 + (i % 5) * .22 + Math.sin(t * 1.5 + i) * .06, i % 2 ? h_C.green : h_C.greenD, i % 2 ? h_C.greenD : h_C.greenDD); };
  h_cam(c, k, k.lerp(540 + t * 10, 600, z), k.lerp(960, 1233, z), k.lerp(1.02 + t * .02, 1.5, z), 0, () => {
    grove();
    k.ellipse(c, 270, 1468, 400, 46, 0, '#234A30');
    // rounded trunk: tone bands turn from shade, through light, to a darker far edge
    const tone = (v0, v1, f, w0, w1) => {
      const A = [], B = [];
      for (let i = 0; i <= 24; i++) { const y = -400 + i * 78; A.push([tx(v0, y) + Math.sin(i * 1.9 + v0 * 9) * w0, y]); B.unshift([tx(v1, y) + Math.sin(i * 1.9 + v1 * 9) * w1, y]); }
      h_poly(c, A.concat(B), f);
    };
    tone(-1, 1, '#234A30', 5, 5); tone(-.74, .9, h_C.greenDD, 9, 6); tone(-.36, .84, '#3F7347', 11, 6); tone(.2, .7, h_C.greenD, 11, 8);
    const gyv = v => 590 + (v + .72) / 1.34 * 260;
    for (let j = 0; j < 7; j++) for (let i = 0; i < 10; i++) {
      const v = -.84 + j * .27, y = -60 + i * 160 + (j % 2) * 80 + k.rand(i * 7 + j) * 40, q = y + 55 - gyv(v);
      if (q > -215 && q < 100) continue;
      const p = (a, b) => [tx(k.clamp(v + a, -1, 1), y + b), y + b];
      h_poly(c, [p(0, 0), p(.055, 44), p(.02, 112), p(-.045, 60)], '#234A30');
    }
    // thin diagonal groove, following the curve of the bark
    const G = (u, off) => { const v = k.lerp(-.72, .62, u), y = gyv(v) + 26 * Math.sin(u * Math.PI) + off * k.clamp(u * 7 + .12); return [tx(v, y), y]; };
    const strip = (o0, o1, f, wob = 0, sp = 0) => {
      const A = [], B = [];
      for (let i = 0; i <= 28; i++) { const u = i / 28; A.push(G(u, o0 + Math.sin(i * .9 - t * sp) * wob)); B.unshift(G(u, o1 + Math.sin(i * .8 - t * sp + 1) * wob)); }
      h_poly(c, A.concat(B), f);
    };
    strip(-150, -20, '#6BA05D', 5); strip(-122, -110, h_C.greenDD, 3); strip(-78, -66, h_C.greenDD, 3);
    strip(24, 38, h_C.greenL, 2);
    strip(-30, 27, '#17331F', 3); strip(0, 27, h_C.stoneDD, 2);
    strip(-13, 15, h_C.creamDD, 2, 5); strip(-13, 9, h_C.cream, 2, 5);
    for (let i = 0; i < 4; i++) { const u = (t * .4 + i / 4) % 1; h_line(c, [G(u, -2), G(Math.min(1, u + .07), -2)], '#FFFFFF', 9); }
    // spout, nailed to the bark at the low end of the groove
    h_poly(c, [[404, 806], [468, 812], [474, 918], [410, 910]], h_C.brickDD); h_poly(c, [[404, 806], [458, 811], [464, 906], [410, 900]], h_C.stoneDD);
    k.circle(c, 432, 822, 9, h_C.brickDD); k.circle(c, 438, 892, 9, h_C.brickDD);
    h_poly(c, [[424, 832], [628, 850], [618, 892], [430, 890]], h_C.stoneDD);
    h_poly(c, [[424, 832], [628, 850], [626, 861], [425, 846]], h_C.stoneL);
    h_line(c, [[438, 858], [540, 864], [605, 870]], h_C.cream, 22);
    for (let i = 0; i < 5; i++) h_leaf(c, k, 20 + i * 88, 1500, 150, -1.9 + i * .2 + Math.sin(t * 2 + i) * .05, i % 2 ? h_C.green : h_C.greenD, h_C.greenDD);
    canopy();
    const X = 610, Y = 1130, cyc = .9;
    k.ellipse(c, 640, 1480, 330, 60, 0, h_C.greenDD);
    const H = 350 * (1 - tilt);
    if (H > 5) {
      h_poly(c, [[X - 318, Y], [X + 318, Y], [X + 235, Y + H], [X - 235, Y + H]], h_C.brick); k.ellipse(c, X, Y + H, 235, 48 * (1 - tilt), 0, h_C.brick);
      h_poly(c, [[X + 120, Y], [X + 318, Y], [X + 235, Y + H], [X + 90, Y + H + 40 * (1 - tilt)]], h_C.brickD);
      h_poly(c, [[X - 260, Y + 40], [X - 205, Y + 60], [X - 170, Y + H], [X - 205, Y + H]], h_C.brickL);
    }
    k.ellipse(c, X, Y, 320, ry + 24, 0, h_C.brickD); k.ellipse(c, X, Y - 6, 312, ry + 16, 0, h_C.brickL);
    k.ellipse(c, X, Y, 290, ry, 0, h_C.creamDD); k.ellipse(c, X, Y + 5, 282, Math.max(0, ry - 7), 0, h_C.cream);
    const calm = 1 - k.prog(t, 3.1, 3.5);
    if (calm > 0) for (let i = 0; i < 3; i++) {
      const a = (t / cyc + i / 3) % 1;
      k.alpha(c, (1 - a) * calm, () => k.ellipse(c, X, Y + 4, 30 + a * 225, (30 + a * 225) * .25, 0, null, h_C.creamDD, 12));
    }
    if (tilt < .06) {
      k.ellipse(c, 607, 884, 22, 24 + Math.sin(t * 7) * 4, 0, h_C.cream);
      h_clip(c, () => c.rect(400, 800, 420, Y - 800), () => {
        for (let i = 0; i < 3; i++) {
          const u = (t / cyc + i / 3) % 1, y = k.lerp(890, Y + 30, u * u);
          if (u < .5) h_poly(c, [[596, 884], [618, 884], [612, y], [603, y]], h_C.cream);
          k.ellipse(c, 607, y, 21, 26 + u * 10, 0, h_C.cream);
        }
      });
    }
    const sc = k.prog(t, 3.2, 3.6, k.back) * (1 - k.prog(t, 3.95, 4.3, k.in));
    if (sc > 0) k.at(c, 720 + 620 * (1 - sc), 930, 1, -.1 + Math.sin(t * 7) * .02, () => {
      k.rect(c, 120, -22, 420, 46, 20, h_C.stoneDD); k.ellipse(c, 0, -14, 130, 74, 0, h_C.black); k.circle(c, 24, -54, 22, h_C.blk3);
      c.beginPath(); c.arc(0, -10, 150, 0, Math.PI); c.closePath(); c.fillStyle = h_C.stone; c.fill(); h_box(c, -150, -20, 300, 22, h_C.stoneL);
    });
  });
  h_grain(c, k, 2);
  const gr = k.prog(t, 4.2, 4.65, k.inOut), r = k.prog(t, 4.67, d, h_sm);
  if (gr > 0) {
    if (r > 0) window.SCENES[2](c, 0, h_D[2], k);
    if (r < 1) {
      const O = k.lerp(480, 1180, gr), R = k.lerp(425, 790, gr), x = k.lerp(555, 540, gr) + r * 1800, y = k.lerp(805, 960, gr);
      k.circle(c, x, y, O, h_C.brickD); k.circle(c, x, y, k.lerp(R, O, .72), h_C.brick); k.circle(c, x, y, k.lerp(R, O, .3), h_C.brickL);
      k.circle(c, x, y, R + 14, h_C.creamDD); k.circle(c, x, y, R, h_C.creamD); k.circle(c, x + R * .03, y + R * .04, R * .945, h_C.cream);
      k.at(c, x, y, gr, r * 2.2, () => h_leaf(c, k, 130, 250, 270, -.5, h_C.green, h_C.greenD));
    }
  }
};

window.SCENES[2] = (c, t, d, k) => {
  const shine = '#DDB07A';
  const plant = (open, pw) => {
    h_box(c, 360, -500, 30, 800, h_C.aquaDD); h_box(c, 690, -500, 30, 800, h_C.aquaDD);
    const ch = [[770, 560], [900, 620], [790, 705], [560, 715], [540, 770]];
    k.path(c, ch, 1, h_C.aquaDD, 116, true); k.path(c, ch, 1, h_C.aqua, 84, true); k.path(c, ch, pw, h_C.black, 54, true);
    k.rect(c, 262, 258, 580, 420, 180, '#23606B'); k.rect(c, 250, 245, 580, 420, 180, h_C.sea); k.rect(c, 330, 262, 330, 26, 13, h_C.aqua);
    if (open) {
      k.rect(c, 304, 304, 472, 302, 130, h_C.cream, h_C.aquaDD, 18);
      h_clip(c, () => c.roundRect(314, 314, 452, 282, 120), () => {
        // the oil jet narrows and ends where the powder forms
        const U = [], L = [], S = [];
        for (let i = 0; i <= 12; i++) {
          const u = i / 12, x = 320 + u * 210, w = Math.sin(u * 9 - t * 11) * 5, m = 459 + u * u * 26 + w, h = 29 * (1 - u * u * .85);
          U.push([x, m - h]); L.unshift([x, m + h]); if (i < 10) S.push([x, m - h * .5]);
        }
        h_poly(c, U.concat(L), h_C.oil); h_line(c, S, h_C.oilL, 11);
        for (let i = 0; i < 14; i++) { const u = (t * .3 + i / 14) % 1, x = 505 + u * 260, y = 465 + Math.sin(i * 2.4 + u * 5) * (22 + u * 88); k.circle(c, x, y, 25, h_C.black); k.circle(c, x + 20, y + 12, 17, h_C.black); }
      });
      // pipe cut open: one unbroken, glossy stream of oil
      k.rect(c, -420, 396, 765, 116, 10, h_C.aquaDD); h_box(c, -420, 416, 765, 76, '#FFFBF0');
      const top = [], gl = [];
      for (let i = 0; i <= 36; i++) { const x = -420 + i * 21.25, y = 432 + Math.sin(i * .55 - t * 7) * 5; top.push([x, y]); gl.push([x, y + 16]); }
      h_poly(c, top.concat([[345, 490], [-420, 490]]), h_C.oil);
      h_line(c, gl, h_C.oilL, 14);
      h_clip(c, () => c.rect(-420, 416, 765, 76), () => { for (let i = 0; i < 5; i++) { const x = -520 + ((i * 190 + t * 210) % 950); h_line(c, [[x, 449], [x + 62, 449]], shine, 10); h_line(c, [[x + 90, 476], [x + 180, 476]], '#5C3516', 9); } });
      for (const x of [10, 200]) { h_box(c, x, 376, 40, 40, h_C.aquaD); h_box(c, x, 492, 40, 40, h_C.aquaD); }
    } else {
      k.rect(c, 304, 304, 472, 302, 130, h_C.aquaD, h_C.aquaDD, 18);
      for (let i = 0; i < 4; i++) { k.circle(c, 420 + i * 80, 340, 14, h_C.aquaDD); k.circle(c, 420 + i * 80, 570, 14, h_C.aquaDD); }
      const n = -2.6 + k.prog(t, 1.6, 2.6, k.back) * 1.9 + Math.sin(t * 5) * .06;
      k.circle(c, 540, 455, 86, h_C.aquaDD); k.circle(c, 540, 455, 68, h_C.cream); h_arc(c, 540, 455, 52, -1.3, -.2, h_C.gold, 16, 'butt');
      h_line(c, [[540, 455], [540 + Math.cos(n) * 46, 455 + Math.sin(n) * 46]], h_C.brickDD, 14); k.circle(c, 540, 455, 13, h_C.brickDD);
      k.rect(c, -420, 396, 700, 116, 10, h_C.aquaDD); h_box(c, -420, 414, 690, 34, h_C.aquaD);
      for (const x of [10, 200]) k.rect(c, x, 376, 40, 156, 8, h_C.aqua);
    }
  };
  const A = () => {
    const z = k.prog(t, .1, .9), z3 = k.prog(t, 1.5, 2.5);
    h_cam(c, k, 540, k.lerp(k.lerp(880, 960, z), 850, z3), k.lerp(k.lerp(1.2, 1.0, z), 1.08, z3), 0, () => {
      h_hall(c, k, t);
      // hopper legs, then vessel, then the powder it drops
      for (const q of [[170, 100], [910, 980]]) { h_line(c, [[q[0], 1000], [q[1], 1840]], h_C.brickDD, 54); h_line(c, [[q[0] - 6, 1000], [q[1] - 6, 1840]], h_C.brickD, 32); k.rect(c, q[1] - 80, 1830, 160, 40, 10, h_C.brickDD); }
      c.save(); c.translate(540, 200); c.scale(.86, .86); c.translate(-540, -245); plant(false, 1); c.restore();
      k.ellipse(c, 540, 985, 455, 52, 0, '#23606B');
      h_stream(c, k, 540, 648, 830, 70, t);
      h_mound(c, k, 540, 992, 830, 232 + t * 14, t);
      h_poly(c, [[90, 985], [990, 985], [680, 1390], [400, 1390]], h_C.aquaDD);
      h_poly(c, [[90, 985], [640, 985], [570, 1390], [400, 1390]], h_C.sea);
      h_poly(c, [[180, 1020], [270, 1020], [455, 1370], [420, 1370]], h_C.aquaD);
      k.rect(c, 66, 958, 948, 62, 30, h_C.aquaDD); k.rect(c, 66, 952, 948, 50, 25, h_C.aqua);
      for (let i = 0; i < 7; i++) k.circle(c, 150 + i * 130, 977, 11, h_C.aquaDD);
      k.circle(c, 560, 1180, 98, '#23606B'); k.circle(c, 560, 1180, 82, h_C.aqua); k.circle(c, 560, 1180, 66, h_C.black);
      for (let i = 0; i < 3; i++) h_arc(c, 560, 1180, 20 + i * 15, t * 2 + i * 2, t * 2 + i * 2 + 1.3, h_C.blk3, 9);
      k.rect(c, 430, 1380, 220, 100, 14, '#23606B'); k.rect(c, 410, 1376, 260, 34, 12, h_C.aquaD);
      h_stream(c, k, 540, 1478, 1600, 90, t);
      for (let i = 0; i < 5; i++) k.ellipse(c, 540 + ((i * 170 + t * 150) % 850), 1622, 104, 58, 0, h_C.black);
      k.rect(c, -80, 1616, 1260, 76, 38, h_C.brickDD); k.rect(c, -80, 1612, 1260, 30, 15, h_C.stoneDD);
      for (let i = 0; i < 6; i++) { const x = 40 + i * 200; k.circle(c, x, 1690, 50, h_C.aquaDD); k.circle(c, x, 1690, 32, h_C.aquaD); h_line(c, [[x, 1690], [x + Math.cos(t * 4) * 28, 1690 + Math.sin(t * 4) * 28]], h_C.aquaDD, 11); }
    });
  };
  const B = () => {
    const m = k.prog(t, 3.5, 7.2, k.linear), z1 = k.prog(t, 4.75, 5.4), z2 = k.prog(t, 6.6, 7.1), an = t * 1.7;
    const ring = (x, yc, R, e, th) => [x - e * Math.sin(th), yc + R * Math.cos(th)];
    const band = (x0, x1, yc, R, e, a, b, f) => { const L = [], Q = []; for (let i = 0; i <= 12; i++) { const th = k.lerp(a, b, i / 12); L.push(ring(x0, yc, R, e, th)); Q.unshift(ring(x1, yc, R, e, th)); } h_poly(c, L.concat(Q), f); };
    const cyl = (x0, x1, yc, R, e, dir) => {
      band(x0, x1, yc, R, e, 0, Math.PI, h_C.aquaD); band(x0, x1, yc, R, e, 0, .9, h_C.aquaDD); band(x0, x1, yc, R, e, 1.95, 2.4, h_C.aquaL);
      for (let i = 0; i < 3; i++) { let th = (i * 2.094 + an) % k.TAU; if (dir < 0) th = k.TAU - th; if (th < Math.PI - .1) band(x0, x1, yc, R, e, th, th + .09, h_C.sea); }
    };
    const cap = (x, yc, R, e) => { k.ellipse(c, x, yc, e, R, 0, h_C.aqua); k.ellipse(c, x, yc, e * .55, R * .55, 0, h_C.aquaDD); k.rect(c, x - 4, yc - R * .2, 70, R * .4, 8, h_C.stone); };
    h_cam(c, k, k.lerp(540, 480, z2), k.lerp(k.lerp(1010, 935, z1), 830, z2), k.lerp(k.lerp(1.12, 1.0, z1), 1.13, z2), 0, () => {
      h_hall(c, k, t);
      plant(true, k.prog(t, 3.1, 3.5, k.linear));
      const pu = k.prog(t, 6.9, 7.35, k.back);
      if (pu > 0) { const b = Math.sin(t * 6) * 8; k.arrow(c, 62 + b, 318, 160 + b, 318, pu, h_C.gold, 28); }
      for (const x of [30, 950]) { k.rect(c, x, 800, 110, 720, 20, h_C.brickDD); k.rect(c, x, 800, 88, 720, 20, h_C.brickD); k.rect(c, x + 10, 880, 68, 90, 12, h_C.stone); k.rect(c, x + 10, 1185, 68, 100, 12, h_C.stone); }
      cyl(130, 930, 925, 90, 18, -1); cap(930, 925, 90, 18);
      h_box(c, 130, 1012, 800, 20, h_C.aquaDD);
      const dk = k.clamp((m - .15) / .5);
      k.rect(c, 262, 962, 536, 66, 33, h_C.creamDD); k.rect(c, 262, 956, 536, 62, 31, h_C.cream);
      if (dk > 0) k.rect(c, 530 - 262 * dk, 958, 524 * dk, 60, 30 * dk, h_C.black);
      for (let i = 0; i < 5; i++) h_arc(c, 320 + i * 105, 988, 17, an * 2 + i, an * 2 + i + 3, dk > .7 ? h_C.blk3 : h_C.creamDD, 9);
      const f = k.prog(t, 3.4, 3.6, k.in);
      if (f > 0) {
        h_stream(c, k, 540, 775, k.lerp(775, 985, f), 58, t);
        for (let i = 0; i < 6; i++) { const u = (t * 1.5 + i / 6) % 1; h_box(c, 540 + (i % 2 ? 1 : -1) * (40 + k.rand(i) * 26), 790 + u * 180, 15, 15, h_C.black); }
        h_poly(c, [[540 - 120 * f, 1010], [500, 960 - 12 * f], [540, 940], [585, 960 - 12 * f], [540 + 120 * f, 1010]], h_C.black);
      }
      const YC = 1230, R = 200, E = 40, RS = 232, x0 = 262, x1 = 800;
      cyl(130, 930, YC, R, E, 1);
      band(x0, x1, YC, RS, E * 1.1, 0, Math.PI, h_C.cream); band(x0, x1, YC, RS, E * 1.1, 0, .8, h_C.creamD); band(x0, x1, YC, RS, E * 1.1, 2.1, 2.4, '#FFFFFF');
      const P = (x, th) => ring(k.clamp(x, x0, x1), YC, RS, E * 1.1, k.clamp(th, 0, Math.PI));
      if (m > 0) for (let i = 0; i < 16; i++) {
        const born = k.clamp((m - k.rand(i + 90) * .1) * 14); if (born <= 0) continue;
        const r = k.rand(i * 5 + 3), th0 = (k.rand(i * 3 + 11) * k.TAU + an) % k.TAU;
        const hl = k.lerp(.38 + .45 * r, 3.14, Math.pow(k.clamp((m - .3) / .5), 1.5)) * born;
        const hw = k.lerp(9 + k.rand(i + 31) * 12, 74, Math.pow(m, 1.6)) * born;
        const cx = x0 + 538 * (((i * 7) % 16) + .2 + k.rand(i + 51) * .6) / 16;
        for (const sh of [0, -k.TAU]) {
          const th = th0 + sh; if (th - hl > Math.PI || th + hl < 0) continue;
          const L = [], Q = [];
          for (let j = 0; j <= 14; j++) {
            const v = j / 7 - 1, w = hw * Math.pow(Math.max(0, 1 - v * v), .55), bend = Math.sin(v * 2.4 + i) * 14;
            L.push(P(cx + bend - w * (.6 + .7 * k.rand(i * 17 + j)), th + v * hl));
            Q.unshift(P(cx + bend + w * (.6 + .7 * k.rand(i * 19 + j + 200)), th + v * hl));
          }
          h_poly(c, L.concat(Q), h_C.black);
        }
      }
      const so = k.clamp((m - .78) / .12);
      if (so > 0) {
        k.alpha(c, so, () => band(x0, x1, YC, RS, E * 1.1, 0, Math.PI, h_C.black));
        if (so >= 1) for (let i = 0; i < 4; i++) { const th = (i * k.TAU / 4 + an) % k.TAU; if (th < Math.PI - .12) band(x0 + 40 + i * 50, x1 - 160 + i * 30, YC, RS, E * 1.1, th, th + .1, h_C.blk3); }
      }
      k.ellipse(c, x1, YC, E * 1.1, RS, 0, m > .7 ? h_C.blk2 : h_C.creamDD);
      cyl(x1 + 6, 930, YC, R, E, 1); cap(930, YC, R, E);
      k.rect(c, 0, 1490, 1080, 130, 18, h_C.brickDD); k.rect(c, 0, 1490, 1080, 100, 18, h_C.brick);
      for (let i = 0; i < 6; i++) k.circle(c, 90 + i * 180, 1540, 22, h_C.brickDD);
      h_poly(c, [[0, 1620], [1080, 1620], [1180, 1690], [-100, 1690]], h_C.stoneDD);
      for (let i = 0; i < 4; i++) { k.rect(c, 40 + (i % 2) * 18, 1870 - i * 48, 430, 44, 20, h_C.black); h_box(c, 80 + (i % 2) * 18, 1878 - i * 48, 260, 10, h_C.blk3); }
      for (let i = 0; i < 4; i++) { k.rect(c, 590 + (i % 2) * 18, 1870 - i * 48, 430, 44, 20, i % 2 ? h_C.creamD : h_C.cream); h_box(c, 620 + (i % 2) * 18, 1900 - i * 48, 370, 10, h_C.creamDD); }
    });
  };
  h_slide(c, k, k.prog(t, 3.1, 3.42), A, B);
  h_grain(c, k, 3); h_end(c, t, d, k, 3, 'roller');
};

window.SCENES[3] = (c, t, d, k) => {
  // slim early tire: big spoked wheel, narrow rubber, shallow tread
  const slim = (x, y, R, a) => h_wheel(c, k, x, y, R, a, Object.assign({}, h_CT, { sp: 12, rimD: h_C.greenDD, base: R * 1.4, dep: .035, n: 44 }));
  const brass = '#D9B870', brassD = '#94703A';
  const garage = (x0, x1) => {
    const w = x1 - x0;
    h_box(c, -400, -400, 1880, 1640, h_C.brick);
    for (let j = 0; j < 15; j++) { h_box(c, -400, -380 + j * 110, 1880, 10, '#B26650'); for (let i = 0; i < 9; i++) h_box(c, -400 + i * 230 + (j % 2) * 115, -380 + j * 110, 10, 110, '#B26650'); }
    for (let i = 0; i < 6; i++) h_box(c, -300 + i * 300 + (i % 2) * 115, -260 + ((i * 5) % 9) * 110, 210, 90, h_C.brickL);
    h_box(c, -400, 330, 500, 26, h_C.brickDD); k.rect(c, -20, 220, 80, 110, 12, h_C.aquaDD);
    h_boards(c, k, 1200, '#A08660', '#8D744F', '#735C3C');
    h_poly(c, [[x0, 1200], [x1, 1200], [x1 - 60, 1700], [x0 - 380, 1700]], '#C0A270');
    h_clip(c, () => c.rect(x0, 285, w, 920), () => {
      h_box(c, x0, 285, w, 920, h_C.aquaL);
      k.circle(c, x0 + w * .8, 360, 58, h_C.gold);
      h_cloud(c, k, x0 + w * .3 + t * 5, 430, .6, h_C.cream);
      k.ellipse(c, x0 + w * .75, 930, w * .7, 210, 0, h_C.greenL); k.ellipse(c, x0 + w * .1, 1030, w * .55, 190, 0, h_C.green);
      h_box(c, x0, 1030, w, 180, h_C.green);
      h_poly(c, [[x0 + w * .5, 830], [x0 + w * .58, 830], [x0 + w * .95, 1210], [x0 + w * .2, 1210]], h_C.stoneL);
    });
    h_box(c, x0 - 40, 245, 40, 965, h_C.brickDD); h_box(c, x1, 245, 40, 965, h_C.brickDD);
    h_box(c, x0 - 14, 285, 14, 920, h_C.creamD); h_box(c, x1, 285, 14, 920, h_C.creamD);
    h_box(c, x0 - 62, 232, w + 124, 54, h_C.brickDD); h_box(c, x0 - 62, 232, w + 124, 14, h_C.brickD);
    h_box(c, x0 - 62, 1194, w + 124, 24, h_C.stoneL);
    k.rect(c, 40, 1700, 330, 150, 18, h_C.aquaDD); k.rect(c, 40, 1700, 330, 46, 18, h_C.aquaD); h_arc(c, 205, 1700, 62, Math.PI, k.TAU, h_C.stone, 20);
    k.at(c, 690, 1770, 1, -.25, () => { k.rect(c, 0, -20, 260, 40, 12, h_C.stoneL); k.circle(c, 270, 0, 54, h_C.stoneL); k.rect(c, 268, -20, 70, 40, 0, '#8D744F'); });
  };
  const A = () => h_cam(c, k, 540 - t * 8, 960, 1.02 + t * .012, 0, () => {
    garage(600, 980);
    const a = t * .55, R = 445, X = 450, Y = 795;
    k.ellipse(c, X + 20, 1248, 420, 40, 0, '#6B5435');
    h_poly(c, [[-400, 90], [500, 90], [800, 250], [900, 480], [-400, 480]], h_C.aquaDD); h_box(c, -400, 130, 860, 26, h_C.aquaD);
    slim(X, Y, R, a);
    h_arc(c, X, Y, 510, 3.3, 5.75, '#23606B', 74); h_arc(c, X, Y, 520, 3.3, 5.75, h_C.aquaDD, 50);
    const off = k.prog(t, 3.3, 3.85, k.linear);
    for (let i = 0; i < 6; i++) {
      const p = k.prog(t, 1.15 + i * .17, 1.33 + i * .17, k.back); if (p <= 0 || off >= 1) continue;
      const q = -2.3 + i * .6 + a, rr = R * .87 + off * 200, x = X + Math.cos(q) * rr, y = Y + Math.sin(q) * rr + off * off * 1000;
      k.at(c, x, y, p * .78 * (1 - off * .4), i + off * 3, () => { k.circle(c, 0, 0, 50, h_C.oil); for (let j = 0; j < 6; j++) k.circle(c, Math.cos(j * 1.05) * 54, Math.sin(j * 1.05) * 54, 14 + (j % 3) * 7, h_C.oil); k.circle(c, 10, -12, 16, h_C.oilL); });
    }
  });
  const B = () => h_cam(c, k, 540, 960, 1.0 + (t - 4) * .014, 0, () => {
    garage(130, 1000);
    const dx = -110 * (1 - k.prog(t, 3.9, 5.4, k.out)) + (t - 4) * 5, bob = Math.sin(t * 14) * 3, G = 1240, R = 198, Y = G - R, XR = 240, XF = 828;
    c.save(); c.translate(dx, 0);
    k.ellipse(c, 540, G + 10, 520, 40, 0, '#6B5435');
    c.save(); c.translate(0, bob);
    h_box(c, 110, 985, 830, 44, h_C.brickDD);
    // folded canvas top at the back
    k.at(c, 88, 706, 1, -.22, () => { k.rect(c, -78, -40, 176, 84, 40, h_C.creamDD); k.rect(c, -78, -46, 176, 74, 37, h_C.creamD); h_box(c, -30, -46, 18, 80, h_C.brickD); h_box(c, 40, -46, 18, 80, h_C.brickD); });
    // two buttoned leather seats, standing up above the body side
    for (const x of [150, 345]) {
      k.at(c, x, 710, 1, -.1, () => { k.rect(c, -34, -120, 92, 240, 40, h_C.brickDD); k.rect(c, -40, -124, 82, 240, 38, h_C.brickL); for (let i = 0; i < 3; i++) h_line(c, [[-22, -74 + i * 52], [24, -74 + i * 52]], h_C.brickD, 11); });
      k.rect(c, x + 18, 752, 130, 70, 28, h_C.brickD); k.rect(c, x + 18, 746, 130, 40, 20, h_C.brickL);
    }
    // steering column goes down behind the body side into the dash
    h_line(c, [[556, 812], [470, 668]], h_C.brickDD, 20);
    k.ellipse(c, 468, 664, 84, 26, -.54, null, h_C.brickDD, 22); k.ellipse(c, 466, 661, 84, 26, -.54, null, h_C.stone, 8);
    // windscreen: framed glass on the scuttle
    h_line(c, [[612, 520], [712, 760]], brassD, 14);
    h_poly(c, [[556, 748], [524, 506], [604, 478], [636, 726]], '#E9F8F5'); h_poly(c, [[540, 628], [531, 560], [606, 494], [612, 540]], '#FFFFFF');
    h_line(c, [[556, 748], [524, 506], [604, 478], [636, 726], [556, 748]], brassD, 24); h_line(c, [[556, 748], [524, 506], [604, 478], [636, 726], [556, 748]], brass, 13);
    h_line(c, [[540, 626], [620, 602]], brass, 11);
    // body tub, in one curved piece
    const tub = (y, f) => { c.beginPath(); c.moveTo(96, 990 + y); c.bezierCurveTo(30, 930 + y, 34, 800 + y, 66, 742 + y); c.bezierCurveTo(130, 752 + y, 170, 800 + y, 250, 800 + y); c.lineTo(300, 800 + y); c.bezierCurveTo(330, 800 + y, 330, 760 + y, 370, 772 + y); c.bezierCurveTo(400, 824 + y, 440, 834 + y, 500, 824 + y); c.bezierCurveTo(536, 810 + y, 530, 744 + y, 566, 736 + y); c.lineTo(650, 730 + y); c.lineTo(650, 990 + y); c.closePath(); c.fillStyle = f; c.fill(); };
    tub(16, '#1F5862'); tub(0, h_C.aquaDD);
    h_poly(c, [[70, 930], [650, 930], [650, 992], [98, 992]], '#23606B');
    h_line(c, [[62, 868], [250, 880], [650, 868]], h_C.aqua, 11);
    k.path(c, [[404, 842], [404, 940], [424, 972], [520, 972], [540, 950], [540, 822]], 1, '#174751', 11); k.rect(c, 424, 896, 50, 18, 9, brass);
    // closed bonnet with louvres, brass radiator
    h_poly(c, [[646, 730], [690, 726], [880, 768], [880, 990], [646, 990]], h_C.aquaDD);
    h_poly(c, [[646, 730], [690, 726], [880, 768], [880, 800], [646, 772]], h_C.sea);
    h_line(c, [[648, 734], [648, 986]], '#174751', 11);
    for (let i = 0; i < 4; i++) h_line(c, [[700 + i * 42, 840], [700 + i * 42, 905]], '#174751', 15);
    k.rect(c, 874, 742, 60, 256, 18, brassD); k.rect(c, 874, 742, 44, 256, 18, brass); k.rect(c, 886, 716, 26, 34, 8, brassD);
    h_line(c, [[930, 1006], [985, 1006], [985, 1050]], h_C.brickDD, 16);
    // brass lamps
    h_line(c, [[924, 940], [962, 900]], h_C.brickDD, 20);
    k.rect(c, 904, 786, 84, 108, 44, brassD); k.rect(c, 904, 786, 84, 84, 40, brass); k.ellipse(c, 988, 840, 28, 66, 0, brassD); k.ellipse(c, 994, 840, 21, 54, 0, '#FFF6D8');
    k.rect(c, 584, 772, 46, 66, 10, brassD); k.rect(c, 592, 784, 30, 38, 6, '#FFF6D8'); k.rect(c, 594, 752, 26, 24, 6, brass);
    c.restore();
    for (const X of [XR, XF]) slim(X, Y, R, dx / R);
    // sweeping mudguards joined by the running board
    for (const q of [[h_C.brickDD, 0, 42], ['#23606B', -4, 38], [h_C.sea, -13, 16]]) {
      h_arc(c, XR, Y + bob + q[1], R + 32, 3.45, 6.62, q[0], q[2]); h_arc(c, XF, Y + bob + q[1], R + 32, 2.81, 5.85, q[0], q[2]);
    }
    k.rect(c, 446, 1104 + bob, 184, 40, 12, h_C.brickDD); k.rect(c, 446, 1100 + bob, 184, 20, 10, h_C.stone);
    const gl = k.prog(t, 5.3, 6.1);
    if (gl > 0 && gl < 1) h_arc(c, XF, Y, R * .87, -2.4 + gl * 2.2, -1.9 + gl * 2.2, h_C.gold, 22);
    [[930, 660, 6.2], [560, 410, 6.45], [190, 520, 6.7]].forEach((s, i) => { const p = k.prog(t, s[2], s[2] + .35, k.back); h_star(c, k, s[0], s[1], 84 * p * (.9 + Math.sin(t * 4 + i) * .1), t * .5); });
    c.restore();
  });
  const C = () => {
    const w = k.prog(t, 7.55, 8.4, h_sm), ri = 310, R0 = 420, dp = k.lerp(110, 30, w), R = ri + dp, G = 1240, X = 400, Y = G - R, n = 18, pit = k.TAU / n;
    garage(660, 1000);
    h_box(c, -400, Y - 28, 1000, 58, h_C.brickDD); h_box(c, -400, Y - 28, 1000, 16, h_C.brickD);
    k.ellipse(c, X, G + 8, 330, 34, 0, '#6B5435');
    // one clean outline of the tire as it was when new
    const gh = k.clamp((R0 - R - 6) / 20);
    if (gh > 0) k.alpha(c, gh, () => { h_arc(c, X, Y, R0, 3.0, 6.42, h_C.brickDD, 22); h_arc(c, X, Y, R0, 3.0, 6.42, '#FFFFFF', 10); });
    h_wheel(c, k, X, Y, R, -Math.PI / 2 + 5 * pit * w, Object.assign({}, h_CT, { sp: 12, rimD: h_C.greenDD, dep: dp / R, base: 425, n, lug: h_C.creamD }));
    // worn-off rubber heaps up at the foot of the tire
    const hw = 250 * k.prog(t, 7.7, 8.75, k.out), hh = hw * .4, heap = (dy, f, q) => { const a = []; for (let i = 0; i <= 18; i++) { const v = i / 9 - 1; a.push([X + v * hw * q, 1312 + dy - hh * q * Math.pow(Math.cos(v * 1.5708), .9) - k.rand(i + 3) * 14 * k.clamp(hw / 100)]); } h_poly(c, a, f); };
    if (hw > 12) {
      k.ellipse(c, X, 1314, hw * 1.08, 22, 0, '#6B5435'); heap(-12, h_C.brickDD, 1.03); heap(0, h_C.creamD, 1); heap(0, h_C.cream, .74);
    }
    for (let i = 0; i < 30; i++) {
      const q = t - 7.6 - i * .034; if (q < 0) continue;
      const u = k.clamp(q / .4), v = (k.rand(i) - .5) * 1.7, x = k.lerp(X + (i % 2 ? 70 : -70), X + v * 240, u), y = k.lerp(G - 30, 1306 - 88 * Math.cos(v * 1.5) * k.rand(i + 8), u) - Math.sin(u * Math.PI) * (50 + k.rand(i + 4) * 80);
      k.at(c, x, y, 1, i + u * 4, () => { k.rect(c, -27, -18, 54, 38, 10, h_C.creamDD); k.rect(c, -27, -20, 48, 32, 9, i % 3 ? h_C.cream : '#FFFFFF'); });
    }
    // upright gauge: outer frame is the original depth, the marigold inside is what is left
    const p = k.prog(t, 7.3, 7.55, k.back), yb = Y - ri, yt = Y - R0, bx = 745;
    if (p > 0) {
      const xe = k.lerp(X, bx + 82, k.clamp(p));
      for (const q of [[h_C.brickDD, 30], [h_C.gold, 15]]) { h_line(c, [[X, yb], [xe, yb]], q[0], q[1]); h_line(c, [[X, yt], [xe, yt]], q[0], q[1]); }
      if (p > .8) {
        h_box(c, bx - 12, yt - 12, 94, R0 - ri + 24, h_C.brickDD); h_box(c, bx, yt, 70, R0 - ri, h_C.cream); h_box(c, bx, yb - dp, 70, dp, h_C.gold);
        h_box(c, bx - 12, yb - dp - 5, 94, 10, h_C.brickDD);
      }
    }
    h_label(c, k, 'TREAD DEPTH', 500, 235, 70, k.prog(t, 7.35, 7.65, k.back));
  };
  if (t < 5.5) h_slide(c, k, k.prog(t, 4.0, 4.32), A, B); else h_slide(c, k, k.prog(t, 7.0, 7.3), B, C);
  h_grain(c, k, 4); h_end(c, t, d, k, 4, 'cream');
};

window.SCENES[4] = (c, t, d, k) => {
  // each cluster holds n neighbouring strands, starting at strand i
  const cl = [[0, 3, .3], [4, 3, .74], [2, 3, .5], [4, 3, .28], [0, 3, .7], [5, 2, .5]];
  const arr = j => 5.45 + j * .24, tie = k.prog(t, 6.9, 7.5, k.back);
  const pulse = (T, w) => { const e = (t - T) / w; return e > 0 && e < 1 ? Math.sin(e * Math.PI) : 0; };
  const q = .6 * k.prog(t, 8.85, 9.7) * (1 - k.spring((t - 9.75) / .7)) + k.prog(t, 10.0, 10.8) * (1 - k.spring((t - 10.85) / .55));
  const am = 1 - .22 * tie;
  const S = (i, u, T = t, a = am) => [-160 + 1400 * u + 100 * a * Math.sin(u * 12 + i * 2.1 + T * .35), 480 + i * 103 + 84 * a * Math.cos(u * 10 + i * 1.7 + T * .5)];
  const sh = p => { const w = k.clamp((p[1] - 380) / 800); return [p[0] - q * 230 * w * w, p[1] + q * 20 * w]; };
  const V = 297, scf = T => V * (k.clamp(T - .5, 0, 3.7) + k.clamp(T - 8.6, 0, 2.8));
  const baseX = (n, T) => 548 + 270 * n - scf(T) + scf(.95), tipX = (n, T) => baseX(n, T) + (k.rand(n + 70) - .5) * 70;
  const drop = T => 130 * k.prog(T, 4.2, 4.8) - 85 * k.prog(T, 8.3, 8.8);
  const tip = (n, T) => [tipX(n, T), 1025 + k.rand(n + 40) * 85 + drop(T)];
  const ev = [[6, .5, .9, 2.0, 1, 1], [5, .5, 2.1, 3.1, 1, 1], [6, .78, 2.55, 3.7, 1, 0], [6, .39, 8.85, 9.75, .78, 0], [5, .62, 9.95, 10.85, .78, 0], [6, .39, 9.95, 10.85, .78, 0]].map(e => {
    const x = S(e[0], e[1], e[2], e[4])[0], n = Math.ceil((x - baseX(0, e[2])) / 270), t0 = e[2] + (tipX(n, e[2]) - x) / V, t1 = e[3];
    const w = k.prog(t, t0 - .1, t0 + .1, k.out) * (t < t1 ? 1 : e[5] ? 1 - k.prog(t, t1, t1 + .2, k.out) : 1 - k.spring((t - t1) / .6));
    return { i: e[0], u: e[1], t1, br: e[5], w, p: tip(n, Math.min(t, t1)) };
  });
  const C = cl.map((g, j) => {
    let x = 0, y = 0; for (let n = 0; n < g[1]; n++) { const p = S(g[0] + n, g[2]); x += p[0] / g[1]; y += p[1] / g[1]; }
    return { i: g[0], n: g[1], u: g[2], x, y: y - (g[0] > 3 ? 30 : 0), b: k.prog(t, arr(j), arr(j) + .4, k.back) };
  });
  const pt = (i, u) => {
    let p = S(i, u);
    for (const g of C) {
      const n = i - g.i, e = u - g.u, a = Math.abs(e); if (n < 0 || n >= g.n || a > .14 || g.b <= 0) continue;
      // one strand goes over the top, one across the middle, one underneath
      const side = g.n === 3 ? n - 1 : n * 2 - 1, w = g.b * (1 - h_sm(k.clamp((a - .07) / .07)));
      const ty = g.y + side * (32 + 84 * Math.cos(k.clamp(a / .078) * 1.5708));
      p = [k.lerp(p[0], g.x + e * 1650, w), k.lerp(p[1], ty, w)];
    }
    p = sh(p);
    for (const e of ev) if (e.i === i && e.w) { const w = e.w * Math.exp(-Math.abs(u - e.u) / .05); p = [k.lerp(p[0], e.p[0] - 4, w), k.lerp(p[1], e.p[1] - 8, w)]; }
    return p;
  };
  const seg = (i, a, b) => { const r = [], n = Math.max(8, Math.round((b - a) * 100)); for (let j = 0; j <= n; j++) r.push(pt(i, a + (b - a) * j / n)); return r; };
  const strand = (i, s, dark) => { h_line(c, s.map(p => [p[0] + 8, p[1] + 12]), dark, 48); h_line(c, s, i % 2 ? h_C.creamD : h_C.cream, 42); h_line(c, s.map(p => [p[0] - 3, p[1] - 10]), i % 2 ? h_C.cream : '#FFFFFF', 9); };
  const rock = (x, y, rx, ry, sd, f) => { const a = []; for (let i = 0; i < 7; i++) { const g = i / 7 * k.TAU + sd, m = .76 + .3 * k.rand(sd * 11 + i); a.push([x + Math.cos(g) * rx * m, y + Math.sin(g) * ry * m]); } h_poly(c, a, f); };
  const peak = (x, y, rl, rr, sd, b, f, f2) => {
    const h = b - y, r = i => k.rand(sd * 13 + i);
    const R = [[x + 8, y], [x + 26 + 26 * r(1), y + h * (.05 + .08 * r(2))], [x + rr * .62, y + h * (.2 + .2 * r(3))], [x + rr * (.8 + .15 * r(4)), y + h * .6], [x + rr, b]];
    h_poly(c, [[x - rl, b], [x - rl * (.8 + .15 * r(5)), y + h * (.5 + .15 * r(6))], [x - rl * .5, y + h * (.2 + .18 * r(7))], [x - 20 - 14 * r(8), y + 6]].concat(R), f);
    h_poly(c, R.concat([[x + rr * .25, b], [x + rr * .12, y + h * .55], [x + rr * .3, y + h * .3]]), f2);
  };
  const z0 = k.prog(t, 1.0, 1.5) * (1 - k.prog(t, 4.1, 4.6)), z1 = k.prog(t, 5.1, 5.5) * (1 - k.prog(t, 6.75, 7.2)), z2 = k.prog(t, 8.35, 8.75) * (1 - k.prog(t, 11.0, 11.4));
  const inside = () => h_cam(c, k, 540 - z2 * 20 - z0 * 20, 960 - z1 * 150 + z2 * 60 + z0 * 60, 1.02 + z1 * .16 + z2 * .16 + z0 * .14, 0, () => {
    h_box(c, -400, -400, 1880, 2720, h_C.aquaDD);
    for (let i = 0; i < 7; i++) k.ellipse(c, k.rand(i + 2) * 1200 - 60, 100 + i * 190, 230, 120, k.rand(i) * 3, '#3A828E');
    for (let i = 0; i < 4; i++) h_line(c, Array.from({ length: 40 }, (_, j) => [-200 + j * 38, 140 + i * 300 + Math.sin(j * .34 + i * 2 + t * .3) * 90]), '#5199A3', 30);
    const L = [];
    for (let i = 0; i < 7; i++) {
      const br = i === 6 ? 2.0 : i === 5 ? 3.1 : 99;
      if (t > br) { const g = k.lerp(.07, .012, k.prog(t, arr(5), arr(5) + .4)) * k.prog(t, br, br + .2, k.out); L.push([i, seg(i, 0, .5 - g)], [i, seg(i, .5 + g, 1)]); }
      else L.push([i, seg(i, 0, 1)]);
    }
    L.forEach(o => strand(o[0], o[1], '#1F5862'));
    // the road: broken, uneven stones
    const n0 = Math.floor((-420 - baseX(0, t)) / 270), dy = drop(t), b = 1356 + dy;
    for (let n = n0; n < n0 + 9; n++) { const r = k.rand(n + 15), x = tipX(n, t) + 118 + r * 50; peak(x, b - 70 - 95 * k.rand(n + 25), 75 + r * 55, 70 + k.rand(n + 35) * 60, n + 200, b, '#AF9871', '#7D6646'); }
    for (let n = n0; n < n0 + 9; n++) { const p = tip(n, t); peak(p[0], p[1], 80 + k.rand(n + 45) * 75, 85 + k.rand(n + 55) * 80, n + 100, b, n % 2 ? h_C.stone : h_C.stoneL, h_C.stoneDD); }
    h_box(c, -400, 1335 + dy, 1880, 1000, '#7D6646');
    for (let n = n0; n < n0 + 9; n++) for (let j = 0; j < 4; j++) {
      const r = k.rand(n * 5 + j), r2 = k.rand(n * 9 + j + 60), x = baseX(n, t) + (j % 2) * 135 + r * 50, y = 1420 + j * 146 + dy + r2 * 34, rx = 95 + r * 62, ry = 52 + r2 * 34;
      rock(x + 8, y + 12, rx, ry, n * 3 + j, '#5F4C32'); rock(x, y, rx, ry, n * 3 + j, r > .6 ? h_C.stoneD : r > .3 ? '#AF9871' : h_C.stoneDD);
    }
    ev.forEach(e => { if (t < e.t1 && e.w > .5) h_line(c, seg(e.i, e.u - .035, e.u + .035), e.i % 2 ? h_C.creamD : h_C.cream, 42); });
    ev.slice(0, 3).forEach((g, i) => { const e = t - g.t1; if (e > 0 && e < 2) for (let j = 0; j < 2; j++) k.at(c, g.p[0] + (j ? 90 : 0) - e * (110 - j * 190), g.p[1] - 30 - e * (420 + j * 90) + e * e * 640, (i === 2 ? .55 : .85) - j * .25, -e * 3 + j, () => { const s = [[-90, 10], [-36, -32], [28, 26], [90, -10]]; k.path(c, s, 1, h_C.creamDD, 56, true); k.path(c, s, 1, h_C.cream, 40, true); }); });
    C.forEach((g, j) => {
      const p = k.prog(t, arr(j) - .8, arr(j), k.out); if (p <= 0) return;
      const e = sh([g.x, g.y]), sd = j % 2 ? 1 : -1, x = e[0] + (1 - p) * sd * 760, y = e[1] - (1 - p) * 620, f = t - arr(j);
      if (f > 0 && f < .7) k.circle(c, x, y, 120 + f * 110, null, h_C.gold, 26 * (1 - f / .7) + 1);
      h_cluster(c, k, x, y, 1.27, (1 - p) * 3 * sd + j);
      // the held strands lie across the front of the cluster
      if (f > .05) for (let n = 0; n < g.n; n++) strand(g.i + n, seg(g.i + n, g.u - .066, g.u + .066), h_C.black);
    });
    C.forEach((g, j) => {
      const a = Math.max(pulse(arr(j) + .1, .75), pulse(7.0, .9), pulse(9.65, .7), pulse(10.75, .7)); if (a <= .03 || t < arr(j)) return;
      [[0, -.045], [g.n - 1, .045], [g.n === 3 ? 1 : 0, .07]].forEach((w, n) => { const p = pt(g.i + w[0], g.u + w[1]); h_star(c, k, p[0], p[1], (66 - n * 7) * a, j + n * .5); });
    });
  });
  const r = k.lerp(350, 1400, k.prog(t, .3, 1.05, k.in));
  if (r < 1390) {
    h_box(c, 0, 0, 1080, 1920, h_C.black);
    h_cam(c, k, 540, 960, 1 + t * .5, 0, () => { for (let j = -2; j < 9; j++) for (let i = -1; i < 4; i++) { const x = i * 330 - 90, y = j * 250 + (i & 1) * 125; h_poly(c, [[x, y + 40], [x + 280, y], [x + 280, y + 190], [x, y + 230]], h_C.blk2); h_poly(c, [[x, y + 40], [x + 280, y], [x + 280, y + 34], [x, y + 74]], h_C.blk3); } });
    h_clip(c, () => c.arc(540, 800, r, 0, k.TAU), inside);
    k.circle(c, 540, 800, r, null, h_C.gold, 34);
  } else inside();
  if (t < 5) h_label(c, k, 'LOOSE', 540, 270, 84, k.prog(t, 2.5, 2.85, k.back) * (1 - k.prog(t, 4.5, 4.8)));
  else { h_label(c, k, 'LOCKED', 540, 270, 84, k.prog(t, 7.25, 7.6, k.back) * (1 - k.prog(t, 8.1, 8.35))); h_label(c, k, 'HOLDS', 540, 270, 84, k.prog(t, 9.0, 9.28, k.back) * (1 - k.prog(t, 10.15, 10.38))); }
  h_grain(c, k, 5); h_end(c, t, d, k, 5, 'black');
};

window.SCENES[5] = (c, t, d, k) => {
  const shore = () => {
    h_box(c, -400, -400, 1880, 1000, h_C.aquaL);
    h_cloud(c, k, 160 + t * 8, 340, 1, h_C.cream); h_cloud(c, k, 930 + t * 6, 400, .8, h_C.cream);
    h_box(c, -400, 540, 1880, 480, h_C.sea);
    for (let i = 0; i < 14; i++) k.rect(c, ((i * 263 + t * (24 + i % 3 * 14)) % 1500) - 260, 565 + (i % 7) * 55, 150 + (i % 4) * 40, 14, 7, i % 3 ? h_C.aquaD : h_C.aqua);
    h_box(c, -400, 960, 1880, 80, h_C.stoneL);
    for (let i = 0; i < 9; i++) h_box(c, -300 + i * 190, 800, 22, 170, h_C.cream);
    h_box(c, -400, 790, 1880, 22, h_C.cream); h_box(c, -400, 880, 1880, 16, h_C.cream);
    h_box(c, -400, 1040, 1880, 1280, h_C.stoneD); h_box(c, -400, 1040, 1880, 30, h_C.stoneDD);
    // parking bays: painted dividers, a stop line, a lane arrow and a drain
    for (const x of [-420, 0, 420]) h_poly(c, [[540 + x * .72 - 13, 1070], [540 + x * .72 + 13, 1070], [540 + x * 1.22 + 22, 1560], [540 + x * 1.22 - 22, 1560]], h_C.cream);
    h_poly(c, [[-400, 1560], [1480, 1560], [1480, 1600], [-400, 1600]], h_C.cream);
    h_box(c, -400, 1650, 1880, 670, '#AF9871'); h_box(c, -400, 1650, 1880, 12, h_C.stoneDD);
    h_poly(c, [[120, 1764], [470, 1764], [470, 1712], [640, 1790], [470, 1874], [470, 1816], [100, 1816]], h_C.cream);
    h_poly(c, [[760, 1700], [1000, 1700], [1040, 1850], [770, 1850]], h_C.stoneDD); h_poly(c, [[776, 1714], [990, 1714], [1022, 1836], [784, 1836]], h_C.stoneL);
    for (let i = 0; i < 5; i++) h_line(c, [[808 + i * 42, 1734], [814 + i * 48, 1816]], h_C.brickDD, 18);
  };
  const stop = (x, y, w) => { h_box(c, x, y, w, 50, h_C.stoneDD); h_poly(c, [[x + 14, y - 22], [x + w - 14, y - 22], [x + w, y + 6], [x, y + 6]], h_C.stoneL); };
  const contact = (x, y, R) => { k.ellipse(c, x + 14, y + 4, R * .56, 20, 0, h_C.stoneDD); k.ellipse(c, x, y, R * .38, 15, 0, '#5F4C32'); };
  const A = () => h_cam(c, k, 540, 960 - t * 4, 1.01 + t * .01, 0, () => {
    shore();
    const Y = 900, R = 470, XL = 60, XR = 1020, sx = 540, sy = 270, a = t * .05;
    stop(330, 1290, 420);
    contact(XL, Y + R, R); contact(XR, Y + R, R);
    const pr = i => k.clamp(.4 + k.prog(t, .05 + i * .1, 1.0 + i * .1, k.out) * .6);
    const beam = (X, g) => {
      const ex = X + Math.cos(g) * R, ey = Y + Math.sin(g) * R, l = Math.hypot(ex - sx, ey - sy), ux = (ex - sx) / l, uy = (ey - sy) / l;
      const quad = (s0, s1, f, col, al) => {
        if (s1 <= s0) return;
        const w0 = (12 + s0 / l * 32) * f, w1 = (12 + s1 / l * 32) * f, P = (s, w) => [sx + ux * s - uy * w, sy + uy * s + ux * w];
        k.alpha(c, al, () => h_poly(c, [P(s0, w0), P(s1, w1), P(s1, -w1), P(s0, -w0)], col));
      };
      return { l, quad };
    };
    const GL = [-1.2, -.85, -.5], GR = [-1.94, -2.29, -2.64];
    const light = (X, G) => G.forEach((g, i) => {
      const b = beam(X, g), e = pr(i) * (b.l + 60);
      b.quad(90, e, 1, h_C.gold, .5); b.quad(90, e, .5, h_C.gold, .85);
      const u = 90 + ((t * .9 + i * .33) % 1) * (e - 90); b.quad(u, Math.min(e, u + 80), .5, '#FFE9B5', .9);
    });
    light(XL, GL); light(XR, GR);
    h_wheel(c, k, XL, Y, R, a, h_CT); h_wheel(c, k, XR, Y, R, a, h_BT);
    const wall = fn => h_clip(c, () => { c.arc(XL, Y, R * .97, 0, k.TAU); c.moveTo(XL + R * .575, Y); c.arc(XL, Y, R * .575, 0, k.TAU, true); }, fn);
    wall(() => GL.forEach((g, i) => {
      const b = beam(XL, g), sink = 200 * k.prog(t, .85 + i * .1, 1.6 + i * .1, k.out);
      [.8, .55, .32, .16].forEach((al, j) => b.quad(b.l + j * 50, Math.min(b.l + j * 50 + 50, b.l + sink), 1, h_C.gold, al));
    }));
    const st = k.prog(t, .95, 1.45, k.back);
    if (st > 0) { h_arc(c, XR, Y, R + 9, -2.29 - .5 * st, -2.29 + .5 * st, h_C.goldD, 32); h_arc(c, XR, Y, R + 11 + Math.sin(t * 4) * 2, -2.29 - .49 * st, -2.29 + .49 * st, h_C.gold, 20); }
    k.circle(c, sx, sy, 142, '#FFE3A0'); k.circle(c, sx, sy, 108 + Math.sin(t * 3) * 4, h_C.gold);
    if (t > 2.5) wall(() => {
      [-1.4, -1.03, -.68, -.3, .08, .46, .85, 1.22].forEach((g, i) => {
        const p = k.prog(t, 2.55 + i * .08, 3.35 + i * .08, k.out); if (p <= 0) return;
        const at = (r, e) => [XL + Math.cos(e) * R * r, Y + Math.sin(e) * R * r], T = [];
        for (let j = 0; j < 6; j++) T.push([.92 - j * .056, g + (k.rand(i * 7 + j) - .5) * .11]);
        k.path(c, T.map(q => at(q[0], q[1])), p, h_C.brickDD, 11);
        [[1, 1], [2, -1], [3, 1]].forEach(b => {
          const s = T[b[0]], bp = k.clamp((p - .25 - b[0] * .12) / .35);
          k.path(c, [at(s[0], s[1]), at(s[0] - .035, s[1] + b[1] * .07), at(s[0] - .05, s[1] + b[1] * .14)], bp, h_C.brickDD, 8);
        });
      });
    });
  });
  const B = () => h_cam(c, k, 540, 960, 1.0 + (t - 4) * .008, 0, () => {
    shore();
    const X = 470, Y = 1005, R = 425, ri = R * .575, ro = R * 1.01, a0 = -2.08, a1 = -1.06, pv = Y - R * .79, ox = 120, oy = -34;
    const L = k.prog(t, 4.4, 4.9, k.back), turn = k.prog(t, 4.8, 5.3) * Math.PI / 2;
    const sec = () => { c.moveTo(X + Math.cos(a0) * ri, Y + Math.sin(a0) * ri); c.arc(X, Y, ro, a0, a1); c.arc(X, Y, ri, a1, a0, true); c.closePath(); };
    stop(760, 1350, 380);
    contact(X, Y + R, R);
    if (L <= 0) { h_wheel(c, k, X, Y, R, .1, h_BT); return; }
    // the gap: solid black cut wall on its left, inner floor below
    const fl = [], fb = [];
    for (let i = 0; i <= 10; i++) { const g = k.lerp(a0, a1, i / 10), x = X + Math.cos(g) * ri, y = Y + Math.sin(g) * ri; fl.push([x, y + 4]); fb.unshift([x + ox, y + oy]); }
    h_poly(c, fl.concat(fb), h_C.blk3);
    const co = Math.cos(a0), si = Math.sin(a0), nf = [[X + co * ri, Y + si * ri], [X + co * R * .98, Y + si * R * .98], [X + co * R * .98 + ox, Y + si * R * .98 + oy], [X + co * ri + ox, Y + si * ri + oy]];
    h_poly(c, nf, h_C.black); h_line(c, nf.concat([nf[0]]), h_C.gold, 12);
    h_clip(c, () => { c.rect(-400, -400, 1880, 2720); sec(); }, () => h_wheel(c, k, X, Y, R, .1, h_BT), 'evenodd');
    // the wedge lifts out, then turns its cut face to us
    const px = k.lerp(X, 690, L), py = k.lerp(pv, 440, L) + Math.sin(t * 2.4) * 5 * k.clamp(L), cs = Math.cos(turn), sn = Math.sin(turn);
    if (cs > .03) { c.save(); c.translate(px, py); c.scale(cs, 1); c.translate(-X, -pv); h_clip(c, sec, () => h_wheel(c, k, X, Y, R, .1, h_BT)); c.restore(); }
    if (sn > .03) {
      const F = [[-158, -80], [-120, -98], [-78, -102], [-78, -76], [-50, -76], [-50, -104], [-14, -105], [-14, -78], [14, -78], [14, -105], [50, -104], [50, -76], [78, -76], [78, -102], [120, -98], [158, -80], [176, -34], [160, 42], [128, 102], [-128, 102], [-160, 42], [-176, -34]];
      c.save(); c.translate(px, py); c.scale(sn, 1);
      for (let i = 11; i >= 1; i--) { const m = 1 - i * .014; h_poly(c, F.map(p => [p[0] * m - i * 17, p[1] * m + i * i * .5 - i * 4]), (i >> 1) % 2 ? h_C.blk3 : h_C.blk2); }
      h_poly(c, F, h_C.black); h_line(c, F.concat([F[0]]), h_C.gold, 13);
      c.restore();
    }
    const ap = k.prog(t, 5.35, 5.7, k.back), n = Math.sin(t * 5) * 6;
    if (ap > 0) k.arrow(c, 1040 + n, 440, 972 + n, 440, ap, h_C.gold, 26);
  });
  if (t < 4.1) A(); else B();
  h_label(c, k, 'BLACK ALL THROUGH', 540, 245, 70, k.prog(t, 5.1, 5.45, k.back));
  h_grain(c, k, 6); h_end(c, t, d, k, 6, 'black');
};

window.SCENES[6] = (c, t, d, k) => {
  const X = 510, Y = 740, R = 400, G = 1140, chrome = '#EAF4F2', mid = '#86CBCF';
  const drive = () => {
    h_box(c, -400, -400, 1880, 1500, '#D9F0EE');
    k.circle(c, 150, 130, 95, h_C.gold); h_cloud(c, k, 560 + t * 6, 110, .8, h_C.cream);
    h_poly(c, [[620, 330], [760, 130], [1380, 130], [1480, 330]], h_C.brickD); h_box(c, 680, 320, 800, 600, h_C.creamD); h_box(c, 770, 400, 170, 200, h_C.aquaDD);
    for (let i = 0; i < 9; i++) k.circle(c, -260 + i * 200, 900, 190, i % 2 ? h_C.green : h_C.greenD);
    h_box(c, -400, 930, 1880, 200, h_C.green);
    h_pave(c, k, 760, 1000, .1, [h_C.stoneL, h_C.stone], h_C.stoneD, 700);
    h_poly(c, [[-400, 1080], [20, 1080], [-160, 2320], [-400, 2320]], h_C.greenD); h_poly(c, [[1080, 1080], [1480, 1080], [1480, 2320], [1250, 2320]], h_C.greenD);
    // coiled garden hose, its free end running to a nozzle
    k.ellipse(c, 330, 1756, 262, 92, 0, h_C.stoneDD);
    const tail = [[540, 1730], [600, 1800], [500, 1862], [610, 1880], [712, 1838]];
    k.path(c, tail, 1, h_C.greenDD, 48, true); k.path(c, tail, 1, h_C.greenD, 30, true);
    for (let i = 0; i < 4; i++) {
      const y = 1728 - i * 38, w = 212 - (i % 2) * 14, x = 325 + (i % 2) * 12;
      k.ellipse(c, x, y, w, 68, 0, null, h_C.greenDD, 50); k.ellipse(c, x, y - 3, w, 68, 0, null, h_C.greenD, 32); h_arc(c, x, y - 3, 0, 0, .1, h_C.greenD, 8);
      c.save(); c.beginPath(); c.ellipse(x, y - 9, w, 68, 0, .5, 2.5); c.strokeStyle = h_C.greenL; c.lineWidth = 9; c.lineCap = 'round'; c.stroke(); c.restore();
    }
    k.at(c, 712, 1838, 1, -.35, () => { k.rect(c, -14, -30, 50, 60, 10, h_C.brickDD); h_poly(c, [[30, -26], [112, -15], [112, 15], [30, 26]], h_C.stoneDD); h_poly(c, [[30, -26], [112, -15], [112, -4], [30, -8]], h_C.stoneL); k.rect(c, 106, -25, 28, 50, 8, h_C.brickD); });
    const dr = (t * 1.1) % 1; k.ellipse(c, 846 + dr * 10, 1796 + dr * dr * 70, 11, 15, 0, h_C.sea);
    // bucket of suds
    k.ellipse(c, 890, 1806, 160, 34, 0, h_C.stoneDD);
    h_arc(c, 880, 1560, 158, .25, Math.PI - .25, h_C.brickDD, 14);
    h_poly(c, [[720, 1550], [1040, 1550], [996, 1790], [764, 1790]], h_C.brick); k.ellipse(c, 880, 1790, 116, 24, 0, h_C.brick);
    h_poly(c, [[930, 1550], [1040, 1550], [996, 1790], [930, 1812]], h_C.brickD); h_poly(c, [[752, 1580], [786, 1580], [808, 1780], [784, 1780]], h_C.brickL);
    k.ellipse(c, 880, 1550, 166, 42, 0, h_C.brickDD); k.ellipse(c, 880, 1546, 148, 32, 0, h_C.aqua);
    [[770, 1536, 46], [990, 1536, 48], [830, 1512, 58], [930, 1508, 62], [880, 1486, 54], [880, 1546, 60]].forEach((q, i) => { const w = q[2] + Math.sin(t * 2 + i) * 3; k.circle(c, q[0] + 5, q[1] + 6, w, h_C.aqua); k.circle(c, q[0], q[1], w, '#FFFFFF'); });
    h_arc(c, 852, 1500, 28, 3.4, 4.8, h_C.aquaD, 8); h_arc(c, 944, 1500, 30, 3.4, 4.8, h_C.aquaD, 8);
  };
  const lamp = (x, y, r) => {
    k.circle(c, x + 6, y + 8, r * 1.08, h_C.aquaDD); k.circle(c, x, y, r * 1.05, h_C.stoneDD); k.circle(c, x - 3, y - 4, r, chrome); k.circle(c, x, y, r * .76, h_C.aquaDD); k.circle(c, x, y, r * .68, '#FFF6D8');
    for (const s of [-.3, 0, .3]) h_line(c, [[x + s * r, y - r * .5], [x + s * r, y + r * .5]], h_C.creamDD, 9);
    h_poly(c, [[x - r * .5, y - r * .1], [x - r * .1, y - r * .56], [x + r * .06, y - r * .5], [x - r * .42, y + r * .12]], '#FFFFFF');
  };
  const bumper = (x, y, w, h) => { k.rect(c, x, y + 10, w, h, h / 2, h_C.stoneDD); k.rect(c, x, y, w, h * .92, h * .46, chrome); k.rect(c, x + 26, y + h * .56, w - 40, h * .2, h * .1, h_C.aquaD); k.rect(c, x + 26, y + h * .14, w - 40, h * .16, h * .08, '#FFFFFF'); };
  const A = () => h_cam(c, k, 540, 960, 1.02 + t * .012, 0, () => {
    drive();
    h_poly(c, [[-400, 1000], [1480, 1000], [1480, 1120], [1000, 1156], [-400, 1156]], h_C.stoneDD);
    h_box(c, -400, 860, 1480, 60, '#23606B');
    // windscreen, bonnet and door side, then the round front fender
    h_poly(c, [[-400, -80], [-10, -80], [190, 210], [-400, 210]], h_C.cream); h_poly(c, [[-400, -50], [-30, -50], [140, 190], [-400, 190]], h_C.aquaD); h_poly(c, [[-300, 190], [-120, -50], [-60, -50], [-190, 190]], h_C.aquaL);
    h_poly(c, [[-400, 190], [150, 190], [640, 200], [930, 260], [1040, 350], [1070, 864], [-400, 864]], h_C.aquaD);
    h_clip(c, () => c.rect(-400, -400, 1880, 1264), () => {
      k.ellipse(c, 535, 800, 545, 565, 0, h_C.aquaDD); k.ellipse(c, 527, 812, 537, 562, 0, h_C.aqua);
      c.save(); c.beginPath(); c.ellipse(527, 812, 502, 524, 0, 3.7, 5.0); c.strokeStyle = '#E4F4F1'; c.lineWidth = 24; c.lineCap = 'round'; c.stroke(); c.restore();
      k.circle(c, X, Y, 474, mid); k.circle(c, X, Y, 450, '#23606B');
    });
    lamp(1000, 500, 78);
    bumper(915, 800, 300, 84);
    k.ellipse(c, X + 20, G + 8, 340, 34, 0, '#7D6646');
    h_wheel(c, k, X, Y, R, .15, Object.assign({}, h_BT, { band: h_C.cream }));
    const p = k.prog(t, 0, 3.7, k.linear), b = -2.75 + p * 6.1, mr = R * .72, bw = R * .2;
    if (p < 1) { h_arc(c, X, Y, mr, b, -2.75 + 6.1, h_C.stoneDD, bw, 'butt'); for (let i = 0; i < 9; i++) { const g = -2.3 + i * .66; if (g > b + .1) k.ellipse(c, X + Math.cos(g) * mr, Y + Math.sin(g) * mr, 34, 24, g, h_C.oil); } }
    const w = b + Math.sin(t * 13) * .13, bx = X + Math.cos(w) * mr, by = Y + Math.sin(w) * mr;
    for (let i = 0; i < 7; i++) { const g = b - .12 - i * .13; k.circle(c, X + Math.cos(g) * mr + Math.sin(i * 4) * 22, Y + Math.sin(g) * mr, 40 - i * 4, '#FFFFFF', h_C.aqua, 8); }
    k.at(c, bx, by, 1, w + Math.PI / 2, () => { k.rect(c, -125, -30, 250, 66, 14, h_C.creamD); for (let i = 0; i < 6; i++) h_box(c, -108 + i * 40, -26, 12, 60, h_C.creamDD); k.rect(c, -145, -98, 290, 78, 34, h_C.brickD); k.rect(c, -118, -90, 236, 24, 12, h_C.brickL); });
    for (let i = 0; i < 9; i++) {
      const u = (t * .55 + i / 9) % 1, x = X + (k.rand(i + 3) - .5) * 720 + Math.sin(t * 2 + i) * 22, y = 1080 - u * (500 + i * 40), r = 22 + (i % 4) * 9;
      if (u < .88) { k.circle(c, x, y, r, '#EAF7F5', h_C.sea, 8); k.circle(c, x - r * .3, y - r * .3, r * .24, '#FFFFFF'); }
      else for (let j = 0; j < 5; j++) { const g = j * 1.257, e = r + (u - .88) * 260; h_line(c, [[x + Math.cos(g) * r, y + Math.sin(g) * r], [x + Math.cos(g) * e, y + Math.sin(g) * e]], h_C.cream, 9); }
    }
  });
  const B = () => {
    const yaw = k.lerp(1.38, .5, k.prog(t, 4.05, 5.0)), z = k.prog(t, 5.25, 5.7) * (1 - k.prog(t, 6.75, 7.15)), pan = k.prog(t, 6.75, 7.2);
    h_cam(c, k, 540 - z * 120 + pan * 135, 960 + z * 20, 1.01 + z * .32 + k.prog(t, 7.4, 10, k.linear) * .015, 0, () => {
      drive();
      const RT = R * .985, W = 370, F = 1136, YT = Y + 12, ph = .2 + k.prog(t, 7.2, 9.8, h_sm) * .5;
      h_poly(c, [[-400, 940], [1480, 940], [1480, 1050], [900, 1080], [-400, 1040]], h_C.stoneDD);
      h_box(c, -400, 850, 1880, 100, '#23606B');
      // windscreen, door side, bonnet and grille
      h_poly(c, [[-130, 400], [10, 84], [470, 50], [590, 230], [400, 330]], h_C.cream); h_poly(c, [[-70, 380], [36, 116], [452, 84], [540, 226], [380, 310]], h_C.aquaD); h_poly(c, [[90, 350], [180, 105], [270, 98], [200, 340]], h_C.aquaL);
      h_poly(c, [[-400, 400], [120, 350], [120, 880], [-400, 860]], mid); h_line(c, [[-400, 600], [90, 610]], h_C.aquaDD, 28); h_line(c, [[-400, 594], [90, 604]], chrome, 16);
      h_poly(c, [[380, 300], [640, 178], [900, 146], [1480, 140], [1480, 880], [760, 880]], h_C.aquaD); h_poly(c, [[640, 178], [900, 146], [1480, 140], [1480, 200], [900, 210]], mid);
      k.rect(c, 1070, 480, 460, 270, 70, h_C.stoneDD); k.rect(c, 1080, 488, 460, 254, 64, h_C.aquaDD); for (let i = 0; i < 4; i++) h_line(c, [[1120, 530 + i * 56], [1480, 530 + i * 56]], chrome, 22);
      h_clip(c, () => c.rect(-400, -400, 1880, 1300), () => k.ellipse(c, 480, 800, 400, 436, 0, '#1F5862'));
      k.ellipse(c, X + 10, F + 6, 300, 34, 0, '#7D6646');
      const g = k.prog(t, 7.05, 7.45, k.back);
      if (g > 0) h_poly(c, [[X - 158 * g, F - 2], [X + 166 * g, F - 2], [X + 156 * g, F + 14], [X - 146 * g, F + 14]], h_C.goldD);
      const tire = o => h_tire3(c, k, X, YT, RT, W, yaw, ph, o);
      h_clip(c, () => c.rect(-400, -400, 1880, F + 400), () => tire(Object.assign({}, h_BT, { band: h_C.cream })));
      if (g > 0) h_clip(c, () => c.rect(X - 280 * g, F - 46, 560 * g, 46), () => tire(Object.assign({}, h_BT, { band: h_C.cream, groove: h_C.goldD, top: h_C.gold, mid: h_C.gold, lo: h_C.gold })));
      // rounded fender wraps over the tire, with an open wheel arch
      h_clip(c, () => c.rect(-400, -400, 1880, 1284), () => h_clip(c, () => { c.ellipse(500, 770, 490, 570, 0, 0, k.TAU); c.moveTo(865, 800); c.ellipse(480, 800, 385, 420, 0, 0, k.TAU); }, () => {
        h_box(c, -100, 100, 1200, 900, h_C.aquaDD); k.ellipse(c, 494, 780, 484, 566, 0, h_C.aqua);
        k.ellipse(c, 480, 800, 400, 436, 0, null, mid, 46);
        c.save(); c.beginPath(); c.ellipse(494, 780, 436, 520, 0, 3.7, 5.1); c.strokeStyle = '#E4F4F1'; c.lineWidth = 26; c.lineCap = 'round'; c.stroke(); c.restore();
      }));
      lamp(925, 510, 98);
      bumper(872, 790, 680, 96); k.rect(c, 1010, 764, 58, 148, 28, h_C.stoneDD); k.rect(c, 1010, 760, 46, 142, 23, chrome);
      // clear gap between the white band and the ground
      const cl = k.prog(t, 5.55, 5.9, k.back);
      if (cl > 0) {
        const x0 = X - 178, y0 = 1078, y1 = F + 10, xe = x0 - 150 * cl, xm = x0 - 112 * cl;
        h_line(c, [[x0 + 10, y0], [xe, y0]], h_C.brickDD, 24); h_line(c, [[x0 - 34, y1], [xe, y1]], h_C.brickDD, 24); h_line(c, [[xm, y0], [xm, k.lerp(y0, y1, k.clamp(cl))]], h_C.brickDD, 34);
      }
    });
    const lp = k.prog(t, 7.4, 7.65, k.out), bp = k.prog(t, 7.5, 7.85, k.back);
    if (lp > 0) { const L = [[552, 1124], [600, 1176], [665, 1176]]; k.path(c, L, lp, h_C.brickDD, 28); k.path(c, L, lp, h_C.gold, 13); }
    if (bp > 0) k.at(c, 790, 1195, bp, 0, () => {
      k.rect(c, -141, -72, 300, 164, 30, h_C.stoneD); k.rect(c, -150, -82, 300, 164, 30, h_C.brickDD);
      k.text(c, 'CONTACT', 0, -34, 62, h_C.cream, { maxW: 276 }); k.text(c, 'PATCH', 0, 38, 62, h_C.cream, { maxW: 276 });
    });
  };
  if (t < 4) A(); else B();
  h_grain(c, k, 7); h_end(c, t, d, k, 7, 'black');
};

window.SCENES[8] = (c, t, d, k) => {
  const cam = fn => h_cam(c, k, 540, 960, 1.02 + t * .008, 0, fn);
  const p1 = k.prog(t, 0, 2.8, h_sm), p2 = k.prog(t, 2.8, 4.4, k.linear), p3 = k.prog(t, 4.4, 5.6, h_sm);
  const CW = 250, LW = CW * .3, L0 = 820, uEnd = .54;
  const u = .08 + .28 * p1 + .02 * p2 + .16 * p3, len = L0 - 170 * p1 - 30 * p2 - 290 * p3;
  // the wax stroke is exactly as wide as the crayon tip and stops at it
  const stroke = () => {
    const P = []; for (let i = 0; i <= 54; i++) { const q = h_rd(k.lerp(-.5, u, i / 54)); P.push([q[0], q[1]]); }
    h_line(c, P.slice(0, -1).map(q => [q[0] + 6, q[1] + 8]), h_C.goldD, LW); h_line(c, P, h_C.gold, LW);
    for (let i = 0; i < 12; i++) { const v = -.46 + i * .09; if (v + .08 < u) { const a = h_rd(v), b = h_rd(v + .025), e = h_rd(v + .05); h_line(c, [[a[0], a[1]], [b[0], b[1]], [e[0], e[1]]], h_C.cream, 13); } }
  };
  const desk = () => cam(() => {
    h_desk(c, k, t);
    stroke();
    for (let i = 0; i < 12; i++) {
      const v = .02 + i * .045; if (v > u - .03) continue;
      const q = h_rd(v), sd = i % 2 ? 1 : -1;
      k.at(c, q[0] + sd * (72 + k.rand(i) * 26), q[1] + 10, 1, i * 1.3, () => k.rect(c, -19, -12, 38, 25, 8, i % 3 ? h_C.gold : h_C.goldD));
    }
    const pop = k.prog(t, 2.9, 3.2, k.back);
    if (pop > 0 && t < 4.6) {
      const m = k.prog(t, 3.05, 4.55, x => x * x * .6 + x * .4), q = h_rd(k.lerp(.24, -.7, m)), R = k.lerp(105, 165, m) * pop;
      if (R > 4) { k.ellipse(c, q[0], q[1] + 4, R * .95, R * .14, 0, h_C.stoneDD); h_tire3(c, k, q[0], q[1] - R * .98, R, R * .9, .42, t * 4, h_BT); }
    }
    const p = h_rd(u), off = k.prog(t, 5.62, 6.0, k.in), r = -1.35 + Math.sin(t * 8) * .03 * (1 - k.prog(t, 5.3, 5.6)), x = p[0] + off * 500, y = p[1] - off * 900;
    // faint outline of the crayon when it was new
    const gh = k.prog(t, 4.25, 4.6) * (1 - k.prog(t, 5.62, 5.8));
    if (gh > 0) k.alpha(c, gh, () => k.at(c, p[0], p[1], 1, r, () => {
      const w = CW, O = [[0, -.15 * w], [.55 * w, -.4 * w], [.7 * w, -.5 * w], [L0, -.5 * w], [L0, .5 * w], [.7 * w, .5 * w], [.55 * w, .4 * w], [0, .15 * w]];
      h_poly(c, O, '#F0E3C6'); h_line(c, O.concat([O[0]]), h_C.stoneDD, 11);
    }));
    if (off < 1) {
      k.at(c, x + 26, y + 34, 1, r + .05, () => h_poly(c, [[20, 0], [140, -100], [len, -118], [len, 122], [140, 106]], h_C.stoneD));
      k.at(c, x, y, 1, r, () => h_crayon(c, k, len, CW, h_C.gold, h_C.goldD));
    }
  });
  const land = () => cam(() => {
    h_land(c, k, t);
    // the same line widens into the road, then turns from wax to paving
    const m = k.prog(t, 5.75, 6.3), f = 1 - k.prog(t, 6.2, 6.55);
    if (f > 0) k.alpha(c, f, () => {
      const L = [], Q = [], ue = k.lerp(uEnd, 1, m);
      for (let i = 0; i <= 54; i++) { const q = h_rd(k.lerp(-.5, ue, i / 54)), w = k.lerp(LW / 2, q[2] * .96, m); L.push([q[0] - w, q[1]]); Q.unshift([q[0] + w, q[1]]); }
      h_poly(c, L.concat(Q), h_C.gold);
    });
    const q = h_rd(k.lerp(.9, .1, k.prog(t, 6.15, 7.5, k.linear))), R = q[2] * 2.05 * k.prog(t, 6.1, 6.3, k.out);
    if (R > 4) { k.ellipse(c, q[0], q[1] + 4, R * .98, R * .14, 0, h_C.stoneDD); h_tire3(c, k, q[0], q[1] - R * .98, R, R * .9, .42, t * 2.6, h_BT); }
  });
  const street = () => window.SCENES[0](c, t - d, h_D[0], k, { bare: true, s: k.lerp(.3, .92, k.prog(t, 7.15, 8.2, h_sm)) });
  const w = k.prog(t, 7.0, 7.6, h_sm);
  if (w >= 1) street();
  else {
    const g = k.prog(t, 5.65, 6.2, k.in);
    if (g >= 1) land();
    else {
      desk();
      if (g > 0) { const o = h_rd(.98); h_clip(c, () => c.arc(o[0], o[1], g * 1650, 0, k.TAU), land); k.circle(c, o[0], o[1], g * 1650, null, h_C.gold, 30); }
    }
    h_roll(c, k, w, 'black', street);
  }
  h_grain(c, k, t > 7.3 ? 1 : 9);
};

window.SFX = [
  [1, 1.95, "thud"], [1, 2.4, "whoosh"], [1, 2.95, "splash"],
  [2, 1.2, "splash"], [2, 1.8, "splash"], [2, 4.25, "rise"],
  [3, 1.6, "rise"], [3, 3.15, "whoosh"], [3, 6.95, "pop"],
  [4, 1.2, "splash"], [4, 3.35, "pop"], [4, 6.25, "ding"], [4, 7.65, "tick"],
  [5, 2.0, "click"], [5, 5.45, "pop"], [5, 9.77, "whoosh"],
  [6, 2.6, "tick"], [6, 4.45, "rise"],
  [7, 7.1, "thud"],
  [8, 3.95, "rise"], [8, 5.55, "pop"],
  [9, 2.95, "pop"], [9, 5.7, "rise"], [9, 7.1, "whoosh"]
];
window.SCENES[0] = (c, t, d, k, o = {}) => {
  const T = Math.max(0, t);
  const s = o.bare ? (o.s ?? 1) : k.lerp(1, 1.08, k.prog(T, 0, 3.8, x => 1 - Math.pow(1 - x, 1.6)));
  const R = 545 * s, gy = 800 + 796 * s, W = R * .92, ph = .1 + t * 3.1 + .45 * k.prog(t, 0, .6, k.out);
  const hop = Math.sin(k.clamp((t - 1.55) / .4) * Math.PI) * 14, cy = gy - 556 * s - hop;
  const ca = Math.cos(.42), sa = Math.sin(.42), D = R * 6;
  const P = (th, r, x) => { const f = r * Math.cos(th), q = D / (D - (-x * sa + f * ca)); return [540 + (x * ca + f * sa) * q, cy - r * Math.sin(th) * q]; };
  const trace = a => { a.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); };
  h_street(c, k, t, { s: .001 });
  h_cam(c, k, 540, 960, 1.01 + T * .006, 0, () => {
    // one narrow contact shadow, tucked under the lowest blocks
    k.ellipse(c, 545, gy - 6 * s, R * .5, 19 * s, 0, '#7D6646');
    const wp = o.bare ? 0 : k.prog(t, 2.35, 3.25, h_sm);
    const cream = () => h_tire3(c, k, 540, cy, R, W, .42, ph, h_CT);
    if (wp >= 1) cream(); else h_tire3(c, k, 540, cy, R, W, .42, ph, h_BT);
    if (wp > 0 && wp < 1) {
      // the cream edge turns with the wheel: down over the tread, then round the sidewall
      const A = 2.15, e = A - k.TAU * wp, S = -W / 2;
      const ed = x => k.clamp(e - .5 * (1 - Math.pow(2 * x / W, 2)), -1.8, 1.6);
      const edge = [], tread = [], side = [], spiral = [];
      for (let i = 0; i <= 14; i++) { const x = S + W * i / 14; edge.push(P(ed(x), i ? R * 1.02 : R * .93, x)); }
      edge.forEach(q => tread.push(q));
      for (let i = 0; i <= 10; i++) tread.push(P(k.lerp(ed(W / 2), 1.6, i / 10), R * 1.03, W / 2));
      for (let i = 0; i <= 8; i++) tread.push(P(1.6, R * 1.06, W / 2 - W * i / 8));
      for (let i = 0; i <= 10; i++) tread.push(P(k.lerp(1.6, ed(S), i / 10), R * .93, S));
      for (let i = 0; i <= 8; i++) spiral.push(P(e + (1 - i / 8) * .5, R * i / 8, S));
      spiral.forEach(q => side.push(q));
      for (let i = 1; i <= 40; i++) side.push(P(k.lerp(e, A, i / 40), R, S));
      h_clip(c, () => trace(tread), cream);
      h_clip(c, () => trace(side), cream);
      if (ed(0) > -1.45 && ed(0) < 1.5) { h_line(c, edge, h_C.creamDD, 34); h_line(c, edge, '#FFFFFF', 22); }
      h_line(c, spiral.slice(5), h_C.creamDD, 28); h_line(c, spiral.slice(5), '#FFFFFF', 18);
    }
    // a leaf stuck to the tread rides round with it, so the roll is easy to see
    const th = ((1 - ph) % k.TAU + k.TAU + Math.PI) % k.TAU - Math.PI;
    if (Math.abs(th) < 1.3) {
      const a = [], b = [], m = [];
      for (let i = 0; i <= 10; i++) { const u = i / 5 - 1, w = (1 - u * u) * W * .13, x = W * .1 + u * W * .07; a.push(P(th + u * .22, R * 1.012, x - w)); b.unshift(P(th + u * .22, R * 1.012, x + w)); m.push(P(th + u * .22, R * 1.012, x)); }
      h_poly(c, a.concat(b), h_C.green); h_poly(c, m.concat(b), h_C.greenD); h_line(c, m, h_C.greenL, 9);
    }
    if (!o.bare && t > 2.9) for (let i = 0; i < 8; i++) {
      const q = t - 2.9 - i * .03, sd = i % 2 ? 1 : -1;
      if (q > 0) k.circle(c, 540 + sd * (400 + q * (120 + 40 * i)), 800 + (i >> 1) * 90 - q * 520 + q * q * 900, 36 - i * 1.6, h_C.cream, h_C.creamDD, 8);
    }
  });
  if (o.bare) return;
  k.text(c, 'Why are car', 540, 294, 106, h_C.brickDD, { stroke: h_C.cream, lw: 18 });
  k.text(c, 'tires black?', 540, 390, 106, h_C.brickDD, { stroke: h_C.cream, lw: 18 });
  h_grain(c, k, 1); h_end(c, t, d, k, 1, 'cream');
};

window.SCENES[1] = (c, t, d, k) => {
  const z = k.prog(t, 1.95, 2.4), tilt = k.prog(t, 3.45, 4.15), ry = k.lerp(80, 290, tilt);
  const bark = '#806F5C', barkL = '#9C8A73', barkD = '#594B3D', cut = '#33291F';
  // v runs -1..1 around the visible half of the trunk
  const tx = (v, y) => { const f = Math.pow(k.clamp((y - 780) / 690), 2.2), l = 44 - 150 * f, r = 480 + 165 * f; return (l + r) / 2 + (r - l) / 2 * Math.sin(v * 1.5708); };
  const grove = () => {
    h_box(c, -400, -400, 1880, 2720, '#DCEFC9');
    for (let i = 0; i < 9; i++) h_box(c, -330 + i * 205, -400, 66, 1620, h_C.greenL);
    for (let i = 0; i < 3; i++) h_poly(c, [[700 + i * 220, -400], [800 + i * 220, -400], [560 + i * 300, 1300], [400 + i * 300, 1300]], '#F3F6D2');
    k.ellipse(c, 540, 1420, 1250, 330, 0, '#93C37E');
    for (const x of [-260, 690, 1010]) {
      h_poly(c, [[x, -400], [x + 130, -400], [x + 140, 1200], [x + 175, 1290], [x - 45, 1290], [x - 8, 1200]], h_C.green);
      h_box(c, x + 92, -400, 38, 1610, h_C.greenD);
      for (let i = 0; i < 6; i++) h_line(c, [[x + 18, 170 + i * 180 + (x % 7) * 12], [x + 62, 182 + i * 180 + (x % 7) * 12]], h_C.greenD, 12);
    }
    k.ellipse(c, 640, 1840, 1300, 480, 0, h_C.greenD); k.ellipse(c, 400, 2150, 1300, 470, 0, h_C.greenDD);
    for (let i = 0; i < 12; i++) h_leaf(c, k, k.rand(i + 3) * 1250 - 80, 1440 + k.rand(i + 40) * 480, 120 + k.rand(i) * 70, k.rand(i + 9) * 6, i % 3 ? h_C.green : h_C.creamDD, i % 3 ? '#639C58' : h_C.stoneDD);
  };
  h_cam(c, k, k.lerp(540 + t * 10, 600, z), k.lerp(960, 1233, z), k.lerp(1.02 + t * .02, 1.5, z), 0, () => {
    grove();
    k.ellipse(c, 270, 1468, 400, 46, 0, '#234A30');
    // plain round trunk: shaded edges, solid body, one sunlit band
    const tone = (v0, v1, f) => {
      const A = [], B = [];
      for (let i = 0; i <= 24; i++) { const y = -400 + i * 78; A.push([tx(v0, y), y]); B.unshift([tx(v1, y), y]); }
      h_poly(c, A.concat(B), f);
    };
    tone(-1, 1, barkD); tone(-.7, .86, bark); tone(.12, .58, barkL);
    // a few growth rings that follow the curve
    [150, 330, 1110, 1290].forEach((y, i) => {
      const a = i % 2 ? -.2 : -.78, L = [];
      for (let j = 0; j <= 8; j++) { const v = a + j * .07; L.push([tx(v, y), y + 26 * Math.cos(v * 1.5)]); }
      h_line(c, L, barkD, 13);
    });
    // one diagonal cut with latex running along it to the spout
    const G = (u, off) => { const v = k.lerp(-.72, .62, u), y = 590 + 260 * u + 26 * Math.sin(u * Math.PI) + off * k.clamp(u * 7 + .12); return [tx(v, y), y]; };
    const strip = (o0, o1, f, wob = 0) => {
      const A = [], B = [];
      for (let i = 0; i <= 28; i++) { const u = i / 28; A.push(G(u, o0 + Math.sin(i * .9 - t * 5) * wob)); B.unshift(G(u, o1 + Math.sin(i * .8 - t * 5 + 1) * wob)); }
      h_poly(c, A.concat(B), f);
    };
    strip(-38, 34, cut); strip(-10, 26, h_C.cream, 2.5);
    for (let i = 0; i < 4; i++) { const u = (t * .4 + i / 4) % 1; h_line(c, [G(u, 8), G(Math.min(1, u + .07), 8)], h_C.creamDD, 9); }
    // spout, nailed to the bark at the low end of the cut
    h_poly(c, [[404, 806], [468, 812], [474, 918], [410, 910]], h_C.brickDD); h_poly(c, [[404, 806], [458, 811], [464, 906], [410, 900]], h_C.stoneD);
    k.circle(c, 432, 824, 9, h_C.brickDD); k.circle(c, 438, 896, 9, h_C.brickDD);
    h_poly(c, [[414, 832], [628, 850], [618, 894], [424, 892]], h_C.brickDD);
    h_poly(c, [[414, 832], [628, 850], [626, 861], [415, 846]], h_C.stoneL);
    h_line(c, [[424, 858], [540, 864], [605, 871]], h_C.cream, 24);
    for (let i = 0; i < 5; i++) h_leaf(c, k, 20 + i * 88, 1500, 150, -1.9 + i * .2 + Math.sin(t * 2 + i) * .05, i % 2 ? h_C.green : h_C.greenD, h_C.greenDD);
    for (let i = 0; i < 15; i++) h_leaf(c, k, -120 + i * 95, -60 + (i % 3) * 40, 300 + (i % 4) * 35, 1.2 + (i % 5) * .22 + Math.sin(t * 1.5 + i) * .06, i % 2 ? h_C.green : h_C.greenD, i % 2 ? h_C.greenD : h_C.greenDD);
    const X = 610, Y = 1130, cyc = .9;
    k.ellipse(c, 640, 1480, 330, 60, 0, h_C.greenDD);
    const H = 350 * (1 - tilt);
    if (H > 5) {
      h_poly(c, [[X - 318, Y], [X + 318, Y], [X + 235, Y + H], [X - 235, Y + H]], h_C.brick); k.ellipse(c, X, Y + H, 235, 48 * (1 - tilt), 0, h_C.brick);
      h_poly(c, [[X + 120, Y], [X + 318, Y], [X + 235, Y + H], [X + 90, Y + H + 40 * (1 - tilt)]], h_C.brickD);
      h_poly(c, [[X - 260, Y + 40], [X - 205, Y + 60], [X - 170, Y + H], [X - 205, Y + H]], h_C.brickL);
    }
    k.ellipse(c, X, Y, 320, ry + 24, 0, h_C.brickD); k.ellipse(c, X, Y - 6, 312, ry + 16, 0, h_C.brickL);
    k.ellipse(c, X, Y, 290, ry, 0, h_C.creamDD); k.ellipse(c, X, Y + 5, 282, Math.max(0, ry - 7), 0, h_C.cream);
    const calm = 1 - k.prog(t, 3.1, 3.5);
    if (calm > 0) for (let i = 0; i < 3; i++) {
      const a = (t / cyc + i / 3) % 1;
      k.alpha(c, (1 - a) * calm, () => k.ellipse(c, X, Y + 4, 30 + a * 225, (30 + a * 225) * .25, 0, null, h_C.creamDD, 12));
    }
    if (tilt < .06) {
      k.ellipse(c, 607, 884, 22, 24 + Math.sin(t * 7) * 4, 0, h_C.cream);
      h_clip(c, () => c.rect(400, 800, 420, Y - 800), () => {
        for (let i = 0; i < 3; i++) {
          const u = (t / cyc + i / 3) % 1, y = k.lerp(890, Y + 30, u * u);
          if (u < .5) h_poly(c, [[596, 884], [618, 884], [612, y], [603, y]], h_C.cream);
          k.ellipse(c, 607, y, 21, 26 + u * 10, 0, h_C.cream);
        }
      });
    }
    const sc = k.prog(t, 3.2, 3.6, k.back) * (1 - k.prog(t, 3.95, 4.3, k.in));
    if (sc > 0) k.at(c, 720 + 620 * (1 - sc), 930, 1, -.1 + Math.sin(t * 7) * .02, () => {
      k.rect(c, 120, -22, 420, 46, 20, h_C.stoneDD); k.ellipse(c, 0, -14, 130, 74, 0, h_C.black); k.circle(c, 24, -54, 22, h_C.blk3);
      c.beginPath(); c.arc(0, -10, 150, 0, Math.PI); c.closePath(); c.fillStyle = h_C.stone; c.fill(); h_box(c, -150, -20, 300, 22, h_C.stoneL);
    });
  });
  h_grain(c, k, 2);
  const gr = k.prog(t, 4.2, 4.65, k.inOut), r = k.prog(t, 4.67, d, h_sm);
  if (gr > 0) {
    if (r > 0) window.SCENES[2](c, 0, h_D[2], k);
    if (r < 1) {
      const O = k.lerp(480, 1180, gr), R = k.lerp(425, 790, gr), x = k.lerp(555, 540, gr) + r * 1800, y = k.lerp(805, 960, gr);
      k.circle(c, x, y, O, h_C.brickD); k.circle(c, x, y, k.lerp(R, O, .72), h_C.brick); k.circle(c, x, y, k.lerp(R, O, .3), h_C.brickL);
      k.circle(c, x, y, R + 14, h_C.creamDD); k.circle(c, x, y, R, h_C.creamD); k.circle(c, x + R * .03, y + R * .04, R * .945, h_C.cream);
      k.at(c, x, y, gr, r * 2.2, () => h_leaf(c, k, 130, 250, 270, -.5, h_C.green, h_C.greenD));
    }
  }
};

window.SCENES[2] = (c, t, d, k) => {
  const m = k.prog(t, 1.2, 7.0, k.linear), an = t * 1.7, NY = 850, RR = 232;
  // vessel, always cut open: oil in on the left, powder forming, chute out on the right
  const plant = () => {
    h_box(c, 360, -700, 30, 1000, h_C.aquaDD); h_box(c, 690, -700, 30, 1000, h_C.aquaDD);
    const ch = [[770, 560], [900, 620], [790, 705], [560, 715], [540, 770]];
    k.path(c, ch, 1, h_C.aquaDD, 120, true); k.path(c, ch, 1, h_C.cream, 86, true); k.path(c, ch, 1, h_C.black, 58, true);
    for (let i = 0; i < 4; i++) { const u = (t * .9 + i / 4) % 1, q = u * 3.999, j = Math.floor(q), f = q - j; k.circle(c, k.lerp(ch[j][0], ch[j + 1][0], f), k.lerp(ch[j][1], ch[j + 1][1], f), 11, h_C.blk3); }
    k.rect(c, 262, 258, 580, 420, 180, '#23606B'); k.rect(c, 250, 245, 580, 420, 180, h_C.sea); k.rect(c, 330, 262, 330, 26, 13, h_C.aqua);
    k.rect(c, 304, 304, 472, 302, 130, h_C.cream, h_C.aquaDD, 18);
    h_clip(c, () => c.roundRect(314, 314, 452, 282, 120), () => {
      const U = [], L = [], S = [];
      for (let i = 0; i <= 12; i++) {
        const u = i / 12, x = 320 + u * 210, y = 459 + u * u * 26 + Math.sin(u * 9 - t * 11) * 5, h = 29 * (1 - u * u * .85);
        U.push([x, y - h]); L.unshift([x, y + h]); if (i < 10) S.push([x, y - h * .5]);
      }
      h_poly(c, U.concat(L), h_C.oil); h_line(c, S, h_C.oilL, 11);
      for (let i = 0; i < 16; i++) { const u = (t * .3 + i / 16) % 1, x = 505 + u * 260, y = 465 + Math.sin(i * 2.4 + u * 5) * (22 + u * 92); k.circle(c, x, y, 26, h_C.black); k.circle(c, x + 20, y + 12, 18, h_C.black); }
    });
    k.rect(c, -720, 396, 1065, 116, 10, h_C.aquaDD); h_box(c, -720, 416, 1065, 76, '#FFFBF0');
    const top = [], gl = [];
    for (let i = 0; i <= 50; i++) { const x = -718 + i * 21.26, y = 432 + Math.sin(i * .55 - t * 7) * 5; top.push([x, y]); gl.push([x, y + 16]); }
    h_poly(c, top.concat([[345, 490], [-718, 490]]), h_C.oil); h_line(c, gl, h_C.oilL, 14);
    h_clip(c, () => c.rect(-720, 416, 1065, 76), () => { for (let i = 0; i < 6; i++) { const x = -720 + ((i * 190 + t * 210) % 1140); h_line(c, [[x, 449], [x + 62, 449]], '#DDB07A', 10); } });
    for (const x of [-190, 10, 200]) { h_box(c, x, 376, 40, 40, h_C.aquaD); h_box(c, x, 492, 40, 40, h_C.aquaD); }
    const oil = Math.max(k.prog(t, .45, .8, k.back) * (1 - k.prog(t, 2.9, 3.2)), k.prog(t, 6.95, 7.35, k.back));
    if (oil > .02) { const b = Math.sin(t * 6) * 8; k.arrow(c, 62 + b, 322, 160 + b, 322, oil, h_C.gold, 30); }
    const ringP = k.prog(t, 1.75, 2.1, k.back) * (1 - k.prog(t, 2.95, 3.2));
    if (ringP > .02) k.circle(c, 640, 465, (118 + Math.sin(t * 5) * 5) * ringP, null, h_C.gold, 18);
  };
  // the sheet: straight out of the nip, folded back and forth, then carried off to the right
  const Q = [];
  const ln = (x0, y0, x1, y1) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 14); for (let i = 0; i < n; i++) Q.push([k.lerp(x0, x1, i / n), k.lerp(y0, y1, i / n)]); };
  const ar = (x, y, r, a, b) => { const n = Math.ceil(Math.abs(b - a) * r / 12); for (let i = 0; i < n; i++) { const g = k.lerp(a, b, i / n); Q.push([x + Math.cos(g) * r, y + Math.sin(g) * r]); } };
  const hp = Math.PI / 2;
  ln(540, NY, 540, 1070); ar(600, 1070, 60, Math.PI, hp); ln(600, 1130, 790, 1130); ar(790, 1166, 36, -hp, hp);
  ln(790, 1202, 290, 1202); ar(290, 1238, 36, -hp, -3 * hp); ln(290, 1274, 1500, 1274);
  const N = Q.length;
  const cutLine = (a, b, off) => { const L = []; for (let i = Math.max(0, Math.floor(a)); i <= Math.min(N - 1, Math.ceil(b)); i++) { const p = Q[Math.max(0, i - 1)], q = Q[Math.min(N - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; L.push([Q[i][0] - (q[1] - p[1]) / l * off, Q[i][1] + (q[0] - p[0]) / l * off]); } return L; };
  const sheet = () => {
    h_line(c, Q, h_C.creamDD, 74); h_line(c, Q, h_C.cream, 60);
    for (let i = 0; i < 30; i++) {
      const s = (i / 30 * N + k.rand(i) * 5 + t * 28) % N, b = k.clamp(m * 1.7 - .7 * s / N); if (b <= .03) continue;
      const off = (k.rand(i + 40) - .5) * 44 * (1 - b * .4), w = Math.min(k.lerp(9, 40, b), 2 * (30 - Math.abs(off))), hl = k.lerp(3, 12, b), L = cutLine(s - hl, s + hl, off);
      if (w > 2) h_line(c, L, h_C.black, w);
    }
    const so = k.clamp((m * 1.7 - 1) / .7), ns = Math.floor(so * N);
    if (ns > 2) {
      const L = Q.slice(0, ns); h_line(c, L, h_C.blk3, 74); h_line(c, L, h_C.black, 60);
      for (let i = 0; i < 9; i++) { const s = (i / 9 * N + t * 28) % N; if (s < ns - 6) h_line(c, cutLine(s, s + 4, -13), h_C.blk3, 11); }
    }
  };
  const roller = (x, dir) => {
    k.circle(c, x, NY, RR, h_C.aquaDD); k.circle(c, x, NY, RR - 18, h_C.aquaD); k.circle(c, x, NY, RR * .68, h_C.aqua);
    for (let i = 0; i < 6; i++) { const g = i * k.TAU / 6 + an * dir; h_line(c, [[x + Math.cos(g) * RR * .82, NY + Math.sin(g) * RR * .82], [x + Math.cos(g) * RR * .97, NY + Math.sin(g) * RR * .97]], h_C.aquaDD, 18); k.circle(c, x + Math.cos(g) * RR * .46, NY + Math.sin(g) * RR * .46, 25, h_C.aquaDD); }
    k.circle(c, x, NY, 54, h_C.aquaDD); k.circle(c, x, NY, 34, h_C.stone);
    // turning arrow: both rollers carry the rubber down into the gap
    const r = RR * .76, a0 = -hp - .75, a1 = -hp + .75, e = dir > 0 ? a1 : a0, px = x + Math.cos(e) * r, py = NY + Math.sin(e) * r, tn = e + hp * dir;
    h_arc(c, x, NY, r, a0, a1, h_C.cream, 20);
    h_poly(c, [[px + Math.cos(tn) * 50, py + Math.sin(tn) * 50], [px + Math.cos(tn + hp) * 34, py + Math.sin(tn + hp) * 34], [px + Math.cos(tn - hp) * 34, py + Math.sin(tn - hp) * 34]], h_C.cream);
  };
  const z1 = k.prog(t, 3.1, 3.7), z2 = k.prog(t, 6.65, 7.15), drift = k.prog(t, 0, 3.1, k.linear);
  const cx = k.lerp(k.lerp(515 + drift * 10, 540, z1), 505, z2), cyy = k.lerp(k.lerp(575 + drift * 12, 985, z1), 655, z2), zz = k.lerp(k.lerp(1.37 + drift * .03, 1.1, z1) + .02 * k.prog(t, 3.7, 6.6), 1.2, z2);
  h_cam(c, k, cx, cyy, zz, 0, () => {
    h_hall(c, k, t);
    // mill frame stands behind the rollers
    for (const x of [-40, 1010]) { k.rect(c, x, 640, 110, 800, 20, h_C.brickDD); k.rect(c, x, 640, 88, 800, 20, h_C.brickD); }
    h_box(c, -40, 1010, 1160, 46, h_C.brickDD); h_box(c, -40, 1010, 1160, 16, h_C.brickD);
    c.save(); c.translate(540, 200); c.scale(.74, .74); c.translate(-540, -245); plant(); c.restore();
    h_stream(c, k, 540, 584, 684, 46, t);
    for (let i = 0; i < 6; i++) { const u = (t * 1.6 + i / 6) % 1; h_box(c, 533 + (i % 2 ? 1 : -1) * (30 + k.rand(i) * 26), 590 + u * 92, 14, 14, h_C.black); }
    // rolling bank of rubber sitting in the gap
    const q = k.clamp(m * 2.1);
    h_poly(c, [[415, 705], [665, 705], [576, NY + 6], [504, NY + 6]], h_C.cream); k.ellipse(c, 540, 706, 124, 48, 0, h_C.creamDD); k.ellipse(c, 540, 700, 118, 42, 0, h_C.cream);
    if (q > 0) { h_poly(c, [[540 - 125 * q, 706], [540 + 125 * q, 706], [540 + 36 * q, NY + 6], [540 - 36 * q, NY + 6]], h_C.black); k.ellipse(c, 540, 700, 120 * q, 43 * q, 0, h_C.black); }
    k.ellipse(c, 540, 690, 46, 20, 0, h_C.black);
    for (let i = 0; i < 2; i++) h_arc(c, 540, 768, 18 + i * 22, an * 2 + i * 2, an * 2 + i * 2 + 2.2, q > .6 ? h_C.blk3 : h_C.creamDD, 11);
    // carrying belt
    k.rect(c, 170, 1310, 1400, 88, 44, h_C.brickDD); k.rect(c, 170, 1310, 1400, 26, 13, h_C.stoneDD);
    for (let i = 0; i < 8; i++) { const x = 220 + i * 165; k.circle(c, x, 1362, 38, h_C.aquaDD); k.circle(c, x, 1362, 25, h_C.aquaD); h_line(c, [[x, 1362], [x + Math.cos(t * 6) * 22, 1362 + Math.sin(t * 6) * 22]], h_C.aquaDD, 10); }
    sheet();
    roller(540 - RR - 36, 1); roller(540 + RR + 36, -1);
    // base, floor and finished sheets
    k.rect(c, -60, 1440, 1200, 160, 18, h_C.brickDD); k.rect(c, -60, 1440, 1200, 126, 18, h_C.brick);
    for (let i = 0; i < 6; i++) k.circle(c, 90 + i * 180, 1504, 22, h_C.brickDD);
    h_poly(c, [[-60, 1600], [1140, 1600], [1240, 1670], [-160, 1670]], h_C.stoneDD);
    for (let i = 0; i < 4; i++) { k.rect(c, 40 + (i % 2) * 18, 1870 - i * 48, 430, 44, 20, h_C.black); h_box(c, 80 + (i % 2) * 18, 1878 - i * 48, 260, 10, h_C.blk3); }
    for (let i = 0; i < 4; i++) { k.rect(c, 590 + (i % 2) * 18, 1870 - i * 48, 430, 44, 20, i % 2 ? h_C.creamD : h_C.cream); h_box(c, 620 + (i % 2) * 18, 1900 - i * 48, 370, 10, h_C.creamDD); }
  });
  h_grain(c, k, 3); h_end(c, t, d, k, 3, 'roller');
};

window.SCENES[3] = (c, t, d, k) => {
  const brass = '#D9B870', brassD = '#94703A';
  const garage = (x0, x1, dy = 0) => {
    const w = x1 - x0;
    c.save(); c.translate(0, dy);
    h_box(c, -400, -500, 1880, 1740, h_C.brick);
    for (let j = 0; j < 15; j++) { h_box(c, -400, -380 + j * 110, 1880, 10, '#B26650'); for (let i = 0; i < 9; i++) h_box(c, -400 + i * 230 + (j % 2) * 115, -380 + j * 110, 10, 110, '#B26650'); }
    for (let i = 0; i < 6; i++) h_box(c, -300 + i * 300 + (i % 2) * 115, -260 + ((i * 5) % 9) * 110, 210, 90, h_C.brickL);
    h_box(c, -400, 330, 500, 26, h_C.brickDD); k.rect(c, -20, 220, 80, 110, 12, h_C.aquaDD);
    h_boards(c, k, 1200, '#A08660', '#8D744F', '#735C3C');
    h_poly(c, [[x0, 1200], [x1, 1200], [x1 - 60, 1700], [x0 - 380, 1700]], '#C0A270');
    h_clip(c, () => c.rect(x0, 285, w, 920), () => {
      h_box(c, x0, 285, w, 920, h_C.aquaL);
      k.circle(c, x0 + w * .8, 360, 58, h_C.gold);
      h_cloud(c, k, x0 + w * .3 + t * 5, 430, .6, h_C.cream);
      k.ellipse(c, x0 + w * .75, 930, w * .7, 210, 0, h_C.greenL); k.ellipse(c, x0 + w * .1, 1030, w * .55, 190, 0, h_C.green);
      h_box(c, x0, 1030, w, 180, h_C.green);
      h_poly(c, [[x0 + w * .5, 830], [x0 + w * .58, 830], [x0 + w * .95, 1210], [x0 + w * .2, 1210]], h_C.stoneL);
    });
    h_box(c, x0 - 40, 245, 40, 965, h_C.brickDD); h_box(c, x1, 245, 40, 965, h_C.brickDD);
    h_box(c, x0 - 14, 285, 14, 920, h_C.creamD); h_box(c, x1, 285, 14, 920, h_C.creamD);
    h_box(c, x0 - 62, 232, w + 124, 54, h_C.brickDD); h_box(c, x0 - 62, 232, w + 124, 14, h_C.brickD);
    h_box(c, x0 - 62, 1194, w + 124, 24, h_C.stoneL);
    k.rect(c, 40, 1700, 330, 150, 18, h_C.aquaDD); k.rect(c, 40, 1700, 330, 46, 18, h_C.aquaD); h_arc(c, 205, 1700, 62, Math.PI, k.TAU, h_C.stone, 20);
    k.at(c, 690, 1770, 1, -.25, () => { k.rect(c, 0, -20, 260, 40, 12, h_C.stoneL); k.circle(c, 270, 0, 54, h_C.stoneL); k.rect(c, 268, -20, 70, 40, 0, '#8D744F'); });
    c.restore();
  };
  const A = () => h_cam(c, k, 540 - t * 8, 960, 1.02 + t * .012, 0, () => {
    garage(600, 980);
    const a = t * .55, R = 445, X = 450, Y = 795;
    k.ellipse(c, X + 20, 1248, 420, 40, 0, '#6B5435');
    h_poly(c, [[-400, 90], [500, 90], [800, 250], [900, 480], [-400, 480]], h_C.aquaDD); h_box(c, -400, 130, 860, 26, h_C.aquaD);
    h_wheel(c, k, X, Y, R, a, Object.assign({}, h_CT, { sp: 12, rimD: h_C.greenDD, base: R * 1.4, dep: .035, n: 44 }));
    h_arc(c, X, Y, 510, 3.3, 5.75, '#23606B', 74); h_arc(c, X, Y, 520, 3.3, 5.75, h_C.aquaDD, 50);
    const off = k.prog(t, 3.3, 3.85, k.linear);
    for (let i = 0; i < 6; i++) {
      const p = k.prog(t, 1.15 + i * .17, 1.33 + i * .17, k.back); if (p <= 0 || off >= 1) continue;
      const q = -2.3 + i * .6 + a, rr = R * .87 + off * 200, x = X + Math.cos(q) * rr, y = Y + Math.sin(q) * rr + off * off * 1000;
      k.at(c, x, y, p * .78 * (1 - off * .4), i + off * 3, () => { k.circle(c, 0, 0, 50, h_C.oil); for (let j = 0; j < 6; j++) k.circle(c, Math.cos(j * 1.05) * 54, Math.sin(j * 1.05) * 54, 14 + (j % 3) * 7, h_C.oil); k.circle(c, 10, -12, 16, h_C.oilL); });
    }
  });
  // one wheel at wheel height; the camera then pushes in on the same wheel
  const B = () => {
    const z = k.prog(t, 6.95, 7.45), Z = k.lerp(1 + (t - 4) * .008, 1.25, z), cx = k.lerp(540, 682, z), cy = k.lerp(960, 1026, z);
    const w = k.prog(t, 7.6, 8.4, h_sm), ri = 330, dp = k.lerp(48, 8, w), R = ri + dp, G = 1290, X = 520, Y = G - R, n = 30, pit = k.TAU / n, g0 = -.3;
    const dx = -170 * (1 - k.prog(t, 3.9, 5.7, k.out)), bob = Math.sin(t * 14) * 3, sink = 48 - dp + bob, a = g0 - pit / 2 + 8 * pit * w + dx / 378;
    h_cam(c, k, cx, cy, Z, 0, () => {
      garage(640, 1060, 90);
      c.save(); c.translate(dx, 0);
      k.ellipse(c, X - 60, G + 14, 520, 40, 0, '#6B5435');
      c.save(); c.translate(0, sink);
      // body side, cropped by the top of the frame
      h_poly(c, [[-600, -500], [850, -500], [850, 700], [-600, 700]], h_C.aquaDD);
      h_box(c, -600, 60, 1450, 30, h_C.aqua); h_box(c, -600, 90, 1450, 12, '#23606B');
      h_line(c, [[170, 100], [170, 690]], '#1F5862', 14); k.rect(c, 60, 250, 84, 26, 13, brass);
      for (let i = 0; i < 6; i++) h_line(c, [[290 + i * 78, 190], [290 + i * 78, 370]], '#1F5862', 26);
      h_box(c, -600, 620, 1450, 80, '#23606B');
      k.rect(c, 838, -400, 84, 1110, 22, brassD); k.rect(c, 838, -400, 62, 1110, 22, brass); for (let i = 0; i < 5; i++) h_line(c, [[850, 160 + i * 110], [888, 160 + i * 110]], brassD, 12);
      h_box(c, -600, 700, 1580, 58, h_C.brickDD); h_box(c, -600, 700, 1580, 16, h_C.brickD);
      // brass lamp
      h_line(c, [[910, 470], [975, 400]], h_C.brickDD, 26); k.circle(c, 985, 330, 86, brassD); k.circle(c, 979, 324, 78, brass); k.ellipse(c, 1006, 330, 46, 70, 0, '#FFF6D8');
      // running board
      h_line(c, [[88, 830], [50, 960], [-20, 1060]], '#23606B', 54); k.rect(c, -600, 1050, 610, 44, 12, h_C.brickDD); k.rect(c, -600, 1046, 610, 20, 10, h_C.stone);
      c.restore();
      k.ellipse(c, X, G + 6, 230, 22, 0, '#4F3D26');
      h_wheel(c, k, X, Y, R, a, Object.assign({}, h_CT, { sp: 12, rimD: h_C.greenDD, base: 468, dep: dp / R, n, lug: h_C.creamD }));
      h_arc(c, X, Y + bob, 436, 3.25, 5.3, '#23606B', 62); h_arc(c, X, Y + bob - 9, 440, 3.25, 5.3, h_C.sea, 34);
      const gl = k.prog(t, 5.2, 6.1);
      if (gl > 0 && gl < 1) h_arc(c, X, Y, 296, -2.4 + gl * 2.2, -1.9 + gl * 2.2, h_C.gold, 26);
      [[800, 640, 6.2], [230, 720, 6.45], [560, 560, 6.7]].forEach((s, i) => { const p = k.prog(t, s[2], s[2] + .35, k.back) * (1 - k.prog(t, 7.0, 7.25)); h_star(c, k, s[0], s[1], 92 * p * (.9 + Math.sin(t * 4 + i) * .1), t * .5); });
      // worn rubber flies off and heaps up at the foot of the tire
      const hw = 230 * k.prog(t, 7.75, 8.75, k.out);
      if (hw > 12) for (const h of [[1.04, -10, h_C.brickDD], [1, 0, h_C.creamD], [.72, 0, h_C.cream]]) {
        const L = []; for (let i = 0; i <= 18; i++) { const v = i / 9 - 1; L.push([X - 70 + v * hw * h[0], 1326 + h[1] - hw * .36 * h[0] * Math.pow(Math.max(0, Math.cos(v * 1.5708)), .9) - k.rand(i + 3) * 12 * k.clamp(hw / 100)]); } h_poly(c, L, h[2]);
      }
      for (let i = 0; i < 28; i++) {
        const q = t - 7.65 - i * .03; if (q < 0) continue;
        const u = k.clamp(q / .4), v = (k.rand(i) - .5) * 1.8, x = k.lerp(X - 30, X - 70 + v * 230, u), y = k.lerp(G - 14, 1322 - 70 * Math.cos(v * 1.5) * k.rand(i + 8), u) - Math.sin(u * Math.PI) * (50 + k.rand(i + 4) * 90);
        k.at(c, x, y, 1, i + u * 4, () => { k.rect(c, -24, -16, 48, 34, 9, h_C.creamDD); k.rect(c, -24, -18, 43, 28, 8, i % 3 ? h_C.cream : '#FFFFFF'); });
      }
      // bracket sits in one groove: lower tick on the groove floor, upper tick on the block tops
      const p = k.prog(t, 7.3, 7.6, k.back);
      if (p > 0) k.at(c, X, Y, 1, g0, () => {
        for (const s of [[h_C.brickDD, 12], [h_C.gold, 0]]) {
          h_line(c, [[ri - 9, -84 * p], [ri - 9, 84 * p]], s[0], 15 + s[1]);
          h_line(c, [[R + 9, -84 * p], [R + 9, 84 * p]], s[0], 15 + s[1]);
        }
        h_box(c, ri - 4, -15, dp + 8, 30, h_C.gold);
      });
      c.restore();
    });
    const lp = k.prog(t, 7.5, 7.8, k.out);
    if (lp > 0) {
      const wx = X + Math.cos(g0) * (R + 9) + Math.sin(g0) * 84, wy = Y + Math.sin(g0) * (R + 9) - Math.cos(g0) * 84, L = [[820, 296], [(wx - cx) * Z + 540, (wy - cy) * Z + 960]];
      k.path(c, L, lp, h_C.brickDD, 28); k.path(c, L, lp, h_C.gold, 13);
    }
    h_label(c, k, 'TREAD DEPTH', 560, 250, 70, k.prog(t, 7.35, 7.65, k.back));
  };
  h_slide(c, k, k.prog(t, 4.0, 4.32), A, B);
  h_grain(c, k, 4); h_end(c, t, d, k, 4, 'cream');
};

window.SCENES[4] = (c, t, d, k) => {
  // each cluster holds n neighbouring strands, starting at strand i
  const cl = [[0, 3, .3], [4, 3, .74], [2, 3, .5], [4, 3, .28], [0, 3, .7], [5, 2, .5]];
  const arr = j => 5.45 + j * .24, tie = k.prog(t, 6.9, 7.5, k.back);
  const pulse = (T, w) => { const e = (t - T) / w; return e > 0 && e < 1 ? Math.sin(e * Math.PI) : 0; };
  const q = .6 * k.prog(t, 8.85, 9.7) * (1 - k.spring((t - 9.75) / .7)) + k.prog(t, 10.0, 10.8) * (1 - k.spring((t - 10.87) / .5));
  const am = 1 - .22 * tie;
  const S = (i, u, T = t, a = am) => [-160 + 1400 * u + 100 * a * Math.sin(u * 12 + i * 2.1 + T * .35), 480 + i * 103 + 84 * a * Math.cos(u * 10 + i * 1.7 + T * .5)];
  const sh = p => { const w = k.clamp((p[1] - 380) / 800); return [p[0] - q * 290 * w * w, p[1] + q * 24 * w]; };
  // the road moves left; its peaks reach up into the lower strands
  const V = 297, scf = T => V * (k.clamp(T - .5, 0, 3.7) + k.clamp(T - 8.6, 0, 2.8));
  const baseX = (n, T) => 548 + 270 * n - scf(T) + scf(.95), tipX = (n, T) => baseX(n, T) + (k.rand(n + 70) - .5) * 70;
  const drop = T => 180 * k.prog(T, 4.2, 4.8) - 70 * k.prog(T, 8.3, 8.8);
  const tip = (n, T) => [tipX(n, T), 850 + k.rand(n + 40) * 115 + drop(T)];
  const n0 = Math.floor((-420 - baseX(0, t)) / 270), dy = drop(t), tp = [];
  for (let n = n0; n < n0 + 10; n++) tp.push(tip(n, t));
  const lift = x => { let y = 9999; for (const p of tp) y = Math.min(y, p[1] + Math.abs(x - p[0]) * 1.5); return y; };
  const ev = [[6, .5, .9, 2.0, 1, 1], [5, .5, 2.1, 3.1, 1, 1], [6, .78, 2.55, 3.7, 1, 0], [6, .39, 8.85, 9.75, .78, 0], [5, .62, 9.95, 10.87, .78, 0], [6, .39, 9.95, 10.87, .78, 0]].map(e => {
    const x = S(e[0], e[1], e[2], e[4])[0], n = Math.ceil((x - baseX(0, e[2])) / 270), t0 = e[2] + (tipX(n, e[2]) - x) / V, t1 = e[3];
    const w = k.prog(t, t0 - .1, t0 + .1, k.out) * (t < t1 ? 1 : e[5] ? 1 - k.prog(t, t1, t1 + .2, k.out) : 1 - k.spring((t - t1) / .5));
    return { i: e[0], u: e[1], t1, br: e[5], w, p: tip(n, Math.min(t, t1)) };
  });
  const C = cl.map((g, j) => {
    let x = 0, y = 0; for (let n = 0; n < g[1]; n++) { const p = S(g[0] + n, g[2]); x += p[0] / g[1]; y += p[1] / g[1]; }
    if (g[0] > 3) { y -= 30; y -= k.clamp(y + 100 - lift(sh([x, y])[0]), 0, 160) * .45; }
    return { i: g[0], n: g[1], u: g[2], x, y, b: k.prog(t, arr(j), arr(j) + .4, k.back) };
  });
  const pt = (i, u) => {
    let p = S(i, u), hold = 0;
    for (const g of C) {
      const n = i - g.i, e = u - g.u, a = Math.abs(e); if (n < 0 || n >= g.n || a > .14 || g.b <= 0) continue;
      const side = g.n === 3 ? n - 1 : n * 2 - 1, w = g.b * (1 - h_sm(k.clamp((a - .07) / .07)));
      const ty = g.y + side * (32 + 84 * Math.cos(k.clamp(a / .078) * 1.5708));
      p = [k.lerp(p[0], g.x + e * 1650, w), k.lerp(p[1], ty, w)]; hold = Math.max(hold, k.clamp(w));
    }
    p = sh(p);
    for (const e of ev) if (e.i === i && e.w) { const w = e.w * Math.exp(-Math.abs(u - e.u) / .05); p = [k.lerp(p[0], e.p[0] - 4, w), k.lerp(p[1], e.p[1] - 8, w)]; }
    // strands are pushed up and over whatever peak is under them
    if (i > 3) { const y = lift(p[0]) - (7 - i) * 40 + 18; if (p[1] > y) p = [p[0], k.lerp(y, p[1], hold)]; }
    return p;
  };
  const seg = (i, a, b) => { const r = [], n = Math.max(8, Math.round((b - a) * 100)); for (let j = 0; j <= n; j++) r.push(pt(i, a + (b - a) * j / n)); return r; };
  const strand = (i, s, dark) => { h_line(c, s.map(p => [p[0] + 8, p[1] + 12]), dark, 48); h_line(c, s, i % 2 ? h_C.creamD : h_C.cream, 42); h_line(c, s.map(p => [p[0] - 3, p[1] - 10]), i % 2 ? h_C.cream : '#FFFFFF', 9); };
  const rock = (x, y, rx, ry, sd, f) => { const a = []; for (let i = 0; i < 7; i++) { const g = i / 7 * k.TAU + sd, m = .76 + .3 * k.rand(sd * 11 + i); a.push([x + Math.cos(g) * rx * m, y + Math.sin(g) * ry * m]); } h_poly(c, a, f); };
  const z0 = k.prog(t, 1.0, 1.4) * (1 - k.prog(t, 4.1, 4.6)), z1 = k.prog(t, 5.1, 5.5) * (1 - k.prog(t, 6.75, 7.2)), z2 = k.prog(t, 8.35, 8.75) * (1 - k.prog(t, 11.0, 11.4));
  const inside = () => h_cam(c, k, 540 - z2 * 20 - z0 * 20, 960 - z1 * 150 + z2 * 40 + z0 * 20, 1.02 + z1 * .16 + z2 * .13 + z0 * .14, 0, () => {
    h_box(c, -400, -400, 1880, 2720, h_C.aquaDD);
    for (let i = 0; i < 7; i++) k.ellipse(c, k.rand(i + 2) * 1200 - 60, 100 + i * 190, 230, 120, k.rand(i) * 3, '#3A828E');
    for (let i = 0; i < 4; i++) h_line(c, Array.from({ length: 40 }, (_, j) => [-200 + j * 38, 140 + i * 300 + Math.sin(j * .34 + i * 2 + t * .3) * 90]), '#5199A3', 30);
    const L = [];
    for (let i = 0; i < 7; i++) {
      const br = i === 6 ? 2.0 : i === 5 ? 3.1 : 99;
      if (t > br) { const g = k.lerp(.08, .012, k.prog(t, arr(5), arr(5) + .4)) * k.prog(t, br, br + .2, k.out); L.push([i, seg(i, 0, .5 - g)], [i, seg(i, .5 + g, 1)]); }
      else L.push([i, seg(i, 0, 1)]);
    }
    L.forEach(o => strand(o[0], o[1], '#1F5862'));
    // one uneven road surface, with no straight base
    const road = [[tp[0][0], 2400]], fac = [];
    for (let i = 0; i < tp.length - 1; i++) {
      const p = tp[i], e = tp[i + 1], n = n0 + i, D = e[0] - p[0], r = j => k.rand(n * 7 + j), v1 = 1215 + r(1) * 105 + dy * .6, v2 = 1215 + r(2) * 105 + dy * .6, at = (f, y) => [p[0] + D * f, y];
      const a = at(.1, p[1] + 30 + r(3) * 30), b = at(.26, k.lerp(p[1], v1, .42 + r(4) * .16)), g = at(.4, v1);
      road.push(p, a, b, g, at(.5, v1 - 30 - r(5) * 60), at(.62, v2), at(.77, k.lerp(e[1], v2, .45 + r(6) * .14)), at(.93, e[1] + 26));
      fac.push([p, a, b, g, at(.2, v1 + 50), at(.08, k.lerp(p[1], v1, .5))]);
    }
    road.push(tp[tp.length - 1], [tp[tp.length - 1][0], 2400]);
    h_poly(c, road, h_C.stone); fac.forEach(f => h_poly(c, f, h_C.stoneDD));
    for (let n = n0; n < n0 + 10; n++) for (let j = 0; j < 5; j++) {
      const r = k.rand(n * 5 + j), r2 = k.rand(n * 9 + j + 60), x = baseX(n, t) + (j % 2) * 135 + r * 60, y = 1360 + j * 132 + dy * .6 + r2 * 60, rx = 98 + r * 62, ry = 54 + r2 * 34;
      rock(x + 8, y + 12, rx, ry, n * 3 + j, '#6B5840'); rock(x, y, rx, ry, n * 3 + j, j === 0 ? (r > .5 ? h_C.stoneD : '#C4AF8A') : r > .5 ? '#AF9871' : h_C.stoneDD);
    }
    // caught strands lie over the peak that holds them
    ev.forEach(e => { if (t < e.t1 && e.w > .5) { const s = seg(e.i, e.u - .05, e.u + .05); h_line(c, s, h_C.brickDD, 54); h_line(c, s, e.i % 2 ? h_C.creamD : h_C.cream, 42); } });
    // snapped-off bits
    ev.slice(0, 3).forEach((g, i) => {
      const e = t - g.t1; if (e <= 0 || e > 1.8) return;
      if (e < .4) h_star(c, k, g.p[0], g.p[1] - 20, 110 * Math.sin(e / .4 * Math.PI), i);
      for (let j = 0; j < 4; j++) k.at(c, g.p[0] + (j - 1.5) * 50 + e * (j - 1.6) * 190, g.p[1] - 40 - e * (460 + j * 70) + e * e * 660, .9 - j * .13, -e * 3 + j, () => { const s = [[-80, 10], [-32, -30], [26, 24], [80, -10]]; k.path(c, s, 1, h_C.brickDD, 60, true); k.path(c, s, 1, h_C.cream, 42, true); });
    });
    C.forEach((g, j) => {
      const p = k.prog(t, arr(j) - .8, arr(j), k.out); if (p <= 0) return;
      const e = sh([g.x, g.y]), sd = j % 2 ? 1 : -1, x = e[0] + (1 - p) * sd * 760, y = e[1] - (1 - p) * 620, f = t - arr(j);
      if (f > 0 && f < .7) k.circle(c, x, y, 120 + f * 110, null, h_C.gold, 26 * (1 - f / .7) + 1);
      h_cluster(c, k, x, y, 1.27, (1 - p) * 3 * sd + j);
      if (f > .05) for (let n = 0; n < g.n; n++) strand(g.i + n, seg(g.i + n, g.u - .066, g.u + .066), h_C.black);
    });
    C.forEach((g, j) => {
      const a = Math.max(pulse(arr(j) + .1, .75), pulse(7.0, .9), pulse(9.65, .7), pulse(10.75, .6)); if (a <= .03 || t < arr(j)) return;
      [[0, -.045], [g.n - 1, .045], [g.n === 3 ? 1 : 0, .07]].forEach((w, n) => { const p = pt(g.i + w[0], g.u + w[1]); h_star(c, k, p[0], p[1], (66 - n * 7) * a, j + n * .5); });
    });
  });
  const r = k.lerp(350, 1400, k.prog(t, .3, 1.05, k.in));
  if (r < 1390) {
    h_box(c, 0, 0, 1080, 1920, h_C.black);
    h_cam(c, k, 540, 960, 1 + t * .5, 0, () => { for (let j = -2; j < 9; j++) for (let i = -1; i < 4; i++) { const x = i * 330 - 90, y = j * 250 + (i & 1) * 125; h_poly(c, [[x, y + 40], [x + 280, y], [x + 280, y + 190], [x, y + 230]], h_C.blk2); h_poly(c, [[x, y + 40], [x + 280, y], [x + 280, y + 34], [x, y + 74]], h_C.blk3); } });
    h_clip(c, () => c.arc(540, 800, r, 0, k.TAU), inside);
    k.circle(c, 540, 800, r, null, h_C.gold, 34);
  } else inside();
  if (t < 5) h_label(c, k, 'LOOSE', 540, 270, 84, k.prog(t, 2.5, 2.85, k.back) * (1 - k.prog(t, 4.5, 4.8)));
  else { h_label(c, k, 'LOCKED', 540, 270, 84, k.prog(t, 7.25, 7.6, k.back) * (1 - k.prog(t, 8.1, 8.35))); h_label(c, k, 'HOLDS', 540, 270, 84, k.prog(t, 9.8, 10.1, k.back)); }
  h_grain(c, k, 5); h_end(c, t, d, k, 5, 'black');
};

window.SCENES[5] = (c, t, d, k) => {
  const shore = () => {
    h_box(c, -400, -400, 1880, 1000, h_C.aquaL);
    h_cloud(c, k, 160 + t * 8, 340, 1, h_C.cream); h_cloud(c, k, 930 + t * 6, 400, .8, h_C.cream);
    h_box(c, -400, 540, 1880, 480, h_C.sea);
    for (let i = 0; i < 14; i++) k.rect(c, ((i * 263 + t * (24 + i % 3 * 14)) % 1500) - 260, 565 + (i % 7) * 55, 150 + (i % 4) * 40, 14, 7, i % 3 ? h_C.aquaD : h_C.aqua);
    h_box(c, -400, 960, 1880, 80, h_C.stoneL);
    for (let i = 0; i < 9; i++) h_box(c, -300 + i * 190, 800, 22, 170, h_C.cream);
    h_box(c, -400, 790, 1880, 22, h_C.cream); h_box(c, -400, 880, 1880, 16, h_C.cream);
    h_box(c, -400, 1040, 1880, 1280, h_C.stoneD); h_box(c, -400, 1040, 1880, 30, h_C.stoneDD);
    for (const x of [-420, 0, 420]) h_poly(c, [[540 + x * .72 - 13, 1070], [540 + x * .72 + 13, 1070], [540 + x * 1.22 + 22, 1560], [540 + x * 1.22 - 22, 1560]], h_C.cream);
    h_poly(c, [[-400, 1560], [1480, 1560], [1480, 1600], [-400, 1600]], h_C.cream);
    h_box(c, -400, 1650, 1880, 670, '#AF9871'); h_box(c, -400, 1650, 1880, 12, h_C.stoneDD);
    h_poly(c, [[120, 1764], [470, 1764], [470, 1712], [640, 1790], [470, 1874], [470, 1816], [100, 1816]], h_C.cream);
    h_poly(c, [[760, 1700], [1000, 1700], [1040, 1850], [770, 1850]], h_C.stoneDD); h_poly(c, [[776, 1714], [990, 1714], [1022, 1836], [784, 1836]], h_C.stoneL);
    for (let i = 0; i < 5; i++) h_line(c, [[808 + i * 42, 1734], [814 + i * 48, 1816]], h_C.brickDD, 18);
  };
  const stop = (x, y, w) => { h_box(c, x, y, w, 50, h_C.stoneDD); h_poly(c, [[x + 14, y - 22], [x + w - 14, y - 22], [x + w, y + 6], [x, y + 6]], h_C.stoneL); };
  const contact = (x, y, R) => { k.ellipse(c, x + 14, y + 4, R * .56, 20, 0, h_C.stoneDD); k.ellipse(c, x, y, R * .38, 15, 0, '#5F4C32'); };
  const A = () => h_cam(c, k, 540, 960 - t * 4, 1.01 + t * .01, 0, () => {
    shore();
    const Y = 900, R = 470, XL = 60, XR = 1020, sx = 540, sy = 270, a = t * .05;
    stop(330, 1290, 420);
    contact(XL, Y + R, R); contact(XR, Y + R, R);
    const pr = i => k.clamp(.4 + k.prog(t, .05 + i * .1, .75 + i * .1, k.out) * .6);
    const beam = (X, g) => {
      const ex = X + Math.cos(g) * R, ey = Y + Math.sin(g) * R, l = Math.hypot(ex - sx, ey - sy), ux = (ex - sx) / l, uy = (ey - sy) / l;
      const quad = (s0, s1, f, col, al) => {
        if (s1 <= s0) return;
        const w0 = (12 + s0 / l * 32) * f, w1 = (12 + s1 / l * 32) * f, P = (s, w) => [sx + ux * s - uy * w, sy + uy * s + ux * w];
        k.alpha(c, al, () => h_poly(c, [P(s0, w0), P(s1, w1), P(s1, -w1), P(s0, -w0)], col));
      };
      return { l, quad, ex, ey, ux, uy };
    };
    const GL = [-1.2, -.85, -.5], GR = [-1.94, -2.29, -2.64];
    const light = (X, G) => G.forEach((g, i) => {
      const b = beam(X, g), e = pr(i) * (b.l + 60);
      b.quad(90, e, 1, h_C.gold, .5); b.quad(90, e, .5, h_C.gold, .85);
      const u = 90 + ((t * .9 + i * .33) % 1) * (e - 90); b.quad(u, Math.min(e, u + 80), .5, '#FFE9B5', .9);
    });
    light(XL, GL); light(XR, GR);
    h_wheel(c, k, XL, Y, R, a, h_CT); h_wheel(c, k, XR, Y, R, a, h_BT);
    const wall = fn => h_clip(c, () => { c.arc(XL, Y, R * .97, 0, k.TAU); c.moveTo(XL + R * .575, Y); c.arc(XL, Y, R * .575, 0, k.TAU, true); }, fn);
    wall(() => GL.forEach((g, i) => {
      const b = beam(XL, g), sink = 200 * k.prog(t, .7 + i * .1, 1.4 + i * .1, k.out);
      [.8, .55, .32, .16].forEach((al, j) => b.quad(b.l + j * 50, Math.min(b.l + j * 50 + 50, b.l + sink), 1, h_C.gold, al));
    }));
    // black tire: each ray ends in its own small splash of light on the surface
    GR.forEach((g, i) => {
      const p = k.prog(t, .55 + i * .1, .85 + i * .1, k.back); if (p <= 0) return;
      const b = beam(XR, g), w = 1 + Math.sin(t * 5 + i * 2) * .1, back = Math.atan2(-b.uy, -b.ux);
      for (const s of [-1.15, -.62, .62, 1.15]) { const e = back + s; h_line(c, [[b.ex + Math.cos(e) * 44 * p, b.ey + Math.sin(e) * 44 * p], [b.ex + Math.cos(e) * 82 * p * w, b.ey + Math.sin(e) * 82 * p * w]], h_C.goldD, 14); }
      k.circle(c, b.ex, b.ey, 32 * p * w, h_C.gold); k.circle(c, b.ex, b.ey, 19 * p, '#FFF3CF');
    });
    k.circle(c, sx, sy, 142, '#FFE3A0'); k.circle(c, sx, sy, 108 + Math.sin(t * 3) * 4, h_C.gold);
    // one joined web of cracks that starts where the three rays go in
    if (t > 2.45) wall(() => {
      const nd = [[.95, -1.2], [.95, -.85], [.95, -.5], [.82, -1.13], [.8, -.9], [.82, -.58], [.71, -1.22], [.72, -1.01], [.71, -.74], [.74, -.4], [.6, -1.1], [.63, -.87], [.62, -.58], [.64, -.25], [.8, -.16], [.71, .04], [.82, .2], [.62, .26], [.74, .46]];
      const at = n => [XL + Math.cos(nd[n][1]) * R * nd[n][0], Y + Math.sin(nd[n][1]) * R * nd[n][0]];
      [[0, 3, 0], [1, 4, 0], [2, 5, 0], [3, 6, 1], [3, 7, 1], [4, 7, 1], [4, 8, 1], [5, 8, 1], [5, 9, 1], [7, 10, 2], [7, 11, 2], [8, 11, 2], [8, 12, 2], [9, 12, 2], [9, 14, 2], [9, 13, 2], [13, 15, 3], [14, 15, 3], [14, 16, 3], [15, 17, 4], [16, 18, 4]].forEach((e, i) => {
        const p = k.prog(t, 2.5 + e[2] * .2, 2.74 + e[2] * .2, k.linear); if (p <= 0) return;
        const A0 = at(e[0]), B0 = at(e[1]), l = Math.hypot(B0[0] - A0[0], B0[1] - A0[1]) || 1, nx = -(B0[1] - A0[1]) / l, ny = (B0[0] - A0[0]) / l, j1 = (k.rand(i + 5) - .5) * 26, j2 = (k.rand(i + 65) - .5) * 26;
        k.path(c, [A0, [k.lerp(A0[0], B0[0], .35) + nx * j1, k.lerp(A0[1], B0[1], .35) + ny * j1], [k.lerp(A0[0], B0[0], .7) + nx * j2, k.lerp(A0[1], B0[1], .7) + ny * j2], B0], p, h_C.brickDD, Math.max(9, 17 - e[2] * 3));
      });
    });
  });
  const B = () => h_cam(c, k, 540, 960, 1.0 + (t - 4) * .008, 0, () => {
    shore();
    const X = 500, Y = 895, R = 412, ri = R * .575, ro = R * 1.012, a0 = -2.1, a1 = Math.PI * -1 + 2.1, ox = 54;
    const L = k.prog(t, 4.4, 5.0, k.back), up = L * 118;
    // the same outline makes both the notch and the wedge
    const sec = y => { c.moveTo(X + Math.cos(a0) * ri, y + Math.sin(a0) * ri); c.arc(X, y, ro, a0, a1); c.arc(X, y, ri, a1, a0, true); c.closePath(); };
    const face = (g, y) => { const co = Math.cos(g), si = Math.sin(g), r = R * .985; return [[X + co * ri, y + si * ri], [X + co * r, y + si * r], [X + co * r + ox, y + si * r], [X + co * ri + ox, y + si * ri]]; };
    stop(760, 1300, 380);
    contact(X, Y + R, R);
    if (L <= 0) { h_wheel(c, k, X, Y, R, .1, h_BT); return; }
    const nf = face(a0, Y), wf = face(a1, Y - up), show = k.prog(t, 4.55, 4.85);
    h_poly(c, nf, h_C.black); k.alpha(c, show, () => h_line(c, nf.concat([nf[0]]), h_C.gold, 13));
    h_poly(c, wf, h_C.black); k.alpha(c, show, () => h_line(c, wf.concat([wf[0]]), h_C.gold, 13));
    h_clip(c, () => { c.rect(-400, -400, 1880, 2720); sec(Y); }, () => h_wheel(c, k, X, Y, R, .1, h_BT), 'evenodd');
    h_clip(c, () => sec(Y - up), () => h_wheel(c, k, X, Y - up, R, .1, h_BT));
    const ap = k.prog(t, 5.35, 5.7, k.back), n = Math.sin(t * 5) * 6, ay = Y - up + Math.sin(a1) * R * .8, ax = X + Math.cos(a1) * R * .8 + ox + 26;
    if (ap > 0) k.arrow(c, ax + 240 + n, ay, ax + 78 + n, ay, ap, h_C.gold, 26);
  });
  if (t < 4.1) A(); else B();
  h_label(c, k, 'BLACK ALL THROUGH', 540, 245, 70, k.prog(t, 5.1, 5.45, k.back));
  h_grain(c, k, 6); h_end(c, t, d, k, 6, 'black');
};

window.SCENES[6] = (c, t, d, k) => {
  const chrome = '#EAF4F2', mid = '#86CBCF';
  const drive = () => {
    h_box(c, -400, -400, 1880, 1500, '#D9F0EE');
    k.circle(c, 150, 130, 95, h_C.gold); h_cloud(c, k, 560 + t * 6, 110, .8, h_C.cream);
    h_poly(c, [[620, 330], [760, 130], [1380, 130], [1480, 330]], h_C.brickD); h_box(c, 680, 320, 800, 600, h_C.creamD); h_box(c, 770, 400, 170, 200, h_C.aquaDD);
    for (let i = 0; i < 9; i++) k.circle(c, -260 + i * 200, 900, 190, i % 2 ? h_C.green : h_C.greenD);
    h_box(c, -400, 930, 1880, 200, h_C.green);
    h_pave(c, k, 760, 1000, .1, [h_C.stoneL, h_C.stone], h_C.stoneD, 700);
    h_poly(c, [[-400, 1080], [20, 1080], [-160, 2320], [-400, 2320]], h_C.greenD); h_poly(c, [[1080, 1080], [1480, 1080], [1480, 2320], [1250, 2320]], h_C.greenD);
    k.ellipse(c, 330, 1756, 262, 92, 0, h_C.stoneDD);
    const tail = [[540, 1730], [600, 1800], [500, 1862], [610, 1880], [712, 1838]];
    k.path(c, tail, 1, h_C.greenDD, 48, true); k.path(c, tail, 1, h_C.greenD, 30, true);
    for (let i = 0; i < 4; i++) {
      const y = 1728 - i * 38, w = 212 - (i % 2) * 14, x = 325 + (i % 2) * 12;
      k.ellipse(c, x, y, w, 68, 0, null, h_C.greenDD, 50); k.ellipse(c, x, y - 3, w, 68, 0, null, h_C.greenD, 32);
      c.save(); c.beginPath(); c.ellipse(x, y - 9, w, 68, 0, .5, 2.5); c.strokeStyle = h_C.greenL; c.lineWidth = 9; c.lineCap = 'round'; c.stroke(); c.restore();
    }
    k.at(c, 712, 1838, 1, -.35, () => { k.rect(c, -14, -30, 50, 60, 10, h_C.brickDD); h_poly(c, [[30, -26], [112, -15], [112, 15], [30, 26]], h_C.stoneDD); h_poly(c, [[30, -26], [112, -15], [112, -4], [30, -8]], h_C.stoneL); k.rect(c, 106, -25, 28, 50, 8, h_C.brickD); });
    const dr = (t * 1.1) % 1; k.ellipse(c, 846 + dr * 10, 1796 + dr * dr * 70, 11, 15, 0, h_C.sea);
    k.ellipse(c, 890, 1806, 160, 34, 0, h_C.stoneDD);
    h_arc(c, 880, 1560, 158, .25, Math.PI - .25, h_C.brickDD, 14);
    h_poly(c, [[720, 1550], [1040, 1550], [996, 1790], [764, 1790]], h_C.brick); k.ellipse(c, 880, 1790, 116, 24, 0, h_C.brick);
    h_poly(c, [[930, 1550], [1040, 1550], [996, 1790], [930, 1812]], h_C.brickD); h_poly(c, [[752, 1580], [786, 1580], [808, 1780], [784, 1780]], h_C.brickL);
    k.ellipse(c, 880, 1550, 166, 42, 0, h_C.brickDD); k.ellipse(c, 880, 1546, 148, 32, 0, h_C.aqua);
    [[770, 1536, 46], [990, 1536, 48], [830, 1512, 58], [930, 1508, 62], [880, 1486, 54], [880, 1546, 60]].forEach((q, i) => { const w = q[2] + Math.sin(t * 2 + i) * 3; k.circle(c, q[0] + 5, q[1] + 6, w, h_C.aqua); k.circle(c, q[0], q[1], w, '#FFFFFF'); });
  };
  const lamp = (x, y, r) => {
    k.circle(c, x + 6, y + 8, r * 1.08, h_C.aquaDD); k.circle(c, x, y, r * 1.05, h_C.stoneDD); k.circle(c, x - 3, y - 4, r, chrome); k.circle(c, x, y, r * .76, h_C.aquaDD); k.circle(c, x, y, r * .68, '#FFF6D8');
    for (const s of [-.3, 0, .3]) h_line(c, [[x + s * r, y - r * .5], [x + s * r, y + r * .5]], h_C.creamDD, 9);
    h_poly(c, [[x - r * .5, y - r * .1], [x - r * .1, y - r * .56], [x + r * .06, y - r * .5], [x - r * .42, y + r * .12]], '#FFFFFF');
  };
  const A = () => h_cam(c, k, 540, 960, 1.02 + t * .012, 0, () => {
    const X = 510, Y = 740, R = 400, G = 1140;
    drive();
    h_poly(c, [[-400, 1000], [1480, 1000], [1480, 1120], [1000, 1156], [-400, 1156]], h_C.stoneDD);
    h_box(c, -400, 860, 1480, 60, '#23606B');
    h_poly(c, [[-400, -80], [-10, -80], [190, 210], [-400, 210]], h_C.cream); h_poly(c, [[-400, -50], [-30, -50], [140, 190], [-400, 190]], h_C.aquaD); h_poly(c, [[-300, 190], [-120, -50], [-60, -50], [-190, 190]], h_C.aquaL);
    h_poly(c, [[-400, 190], [150, 190], [640, 200], [930, 260], [1040, 350], [1070, 864], [-400, 864]], h_C.aquaD);
    h_clip(c, () => c.rect(-400, -400, 1880, 1264), () => {
      k.ellipse(c, 535, 800, 545, 565, 0, h_C.aquaDD); k.ellipse(c, 527, 812, 537, 562, 0, h_C.aqua);
      c.save(); c.beginPath(); c.ellipse(527, 812, 502, 524, 0, 3.7, 5.0); c.strokeStyle = '#E4F4F1'; c.lineWidth = 24; c.lineCap = 'round'; c.stroke(); c.restore();
      k.circle(c, X, Y, 474, mid); k.circle(c, X, Y, 450, h_C.aquaDD);
    });
    lamp(1000, 500, 78);
    k.rect(c, 915, 810, 300, 84, 42, h_C.stoneDD); k.rect(c, 915, 800, 300, 77, 38, chrome); k.rect(c, 941, 846, 260, 17, 8, h_C.aquaD);
    k.ellipse(c, X + 10, G + 6, 280, 28, 0, '#7D6646');
    // solid black tire with an unbroken white band set well in from the tread
    const B0 = R * .85, mr = B0 * .72, bw = B0 * .2;
    h_wheel(c, k, X, Y, R, .15, Object.assign({}, h_BT, { band: h_C.cream, base: B0, dep: .025, n: 52, lug: h_C.black }));
    const p = k.prog(t, 0, 3.7, k.linear), b = -2.75 + p * k.TAU;
    if (p < 1) { h_arc(c, X, Y, mr, b, -2.75 + k.TAU, '#CDB286', bw + 2, 'butt'); if (p < .85) h_arc(c, X, Y, mr + 14, b + .3, -2.95 + k.TAU, '#BFA274', 14); }
    if (p < 1) {
      const w = b + Math.sin(t * 13) * .1, bx = X + Math.cos(w) * mr, by = Y + Math.sin(w) * mr;
      for (let i = 0; i < 8; i++) { const g = b - .16 - i * .13; k.circle(c, X + Math.cos(g) * mr + Math.sin(i * 4) * 16, Y + Math.sin(g) * mr + Math.cos(i * 3) * 10, 40 - i * 4, '#FFFFFF', h_C.aqua, 8); }
      // brush seen from above, pressed flat on the band, handle running out of frame
      h_line(c, [[bx, by], [1300, 1240]], h_C.brickDD, 54); h_line(c, [[bx, by - 5], [1300, 1235]], h_C.brickL, 30);
      k.at(c, bx, by, 1, w + Math.PI / 2, () => {
        for (let i = 0; i < 12; i++) { const g = i / 12 * k.TAU + .2; k.circle(c, Math.cos(g) * 112, Math.sin(g) * 66, 27 + Math.sin(t * 6 + i * 2) * 5, '#FFFFFF', h_C.aqua, 7); }
        k.rect(c, -112, -64, 224, 128, 44, h_C.creamDD); k.rect(c, -108, -60, 216, 120, 42, h_C.creamD);
        k.rect(c, -92, -44, 184, 88, 34, h_C.brickD); k.rect(c, -72, -32, 144, 24, 12, h_C.brickL);
      });
    } else h_star(c, k, X + mr * .7, Y - mr * .72, 90 * k.prog(t, 3.7, 3.95, k.back), t);
    for (let i = 0; i < 9; i++) {
      const u = (t * .55 + i / 9) % 1, x = X + (k.rand(i + 3) - .5) * 760 + Math.sin(t * 2 + i) * 22, y = 1080 - u * (500 + i * 40), r = 22 + (i % 4) * 9;
      if (u < .88) { k.circle(c, x, y, r, '#EAF7F5', h_C.sea, 8); k.circle(c, x - r * .3, y - r * .3, r * .24, '#FFFFFF'); }
      else for (let j = 0; j < 5; j++) { const g = j * 1.257, e = r + (u - .88) * 260; h_line(c, [[x + Math.cos(g) * r, y + Math.sin(g) * r], [x + Math.cos(g) * e, y + Math.sin(g) * e]], h_C.cream, 9); }
    }
  });
  const B = () => {
    const X = 540, R = 530, W = 440, F = 1165, Y = F - 520, D = R * 6;
    const yaw = k.lerp(1.3, .5, k.prog(t, 4.0, 4.85)), z = k.prog(t, 5.25, 5.65) * (1 - k.prog(t, 6.75, 7.1)), ph = .2 + k.prog(t, 7.2, 9.8, h_sm) * .45;
    const ca = Math.cos(yaw), sa = Math.sin(yaw), S = -W / 2;
    const P = (th, r, s) => { const f = r * Math.cos(th), q = D / (D - (-s * sa + f * ca)); return [X + (s * ca + f * sa) * q, Y - r * Math.sin(th) * q]; };
    const ring = (r, s, f) => { const a = []; for (let i = 0; i < 48; i++) a.push(P(i / 48 * k.TAU, r, s)); h_poly(c, a, f); };
    const tire = o => {
      h_tire3(c, k, X, Y, R, W, yaw, ph, o);
      ring(R * .885, S * 1.035, h_BT.side); ring(R * .7, S * 1.04, h_C.cream); ring(R * .535, S * 1.04, h_BT.side); ring(R * .49, S * 1.02, h_C.aquaDD); ring(R * .43, S * .96, h_C.aqua);
      for (let i = 0; i < 5; i++) { const p = P(i / 5 * k.TAU - ph, R * .28, S * .96); k.ellipse(c, p[0], p[1], R * .07 * Math.max(.25, sa), R * .07, 0, h_C.aquaDD); }
      ring(R * .14, S * .98, h_C.aquaDD); ring(R * .085, S, h_C.stoneL);
    };
    h_cam(c, k, 540 - z * 130, 960 + z * 40, 1.0 + z * .34 + k.prog(t, 7.2, 10, k.linear) * .012, 0, () => {
      drive();
      // shade under the car, then the dark wheel well
      k.ellipse(c, 560, 1080, 900, 90, 0, h_C.stoneDD);
      k.ellipse(c, 540, 470, 900, 200, 0, h_C.aquaDD);
      k.ellipse(c, X + 10, F + 4, 330, 26, 0, '#7D6646');
      const g = k.prog(t, 7.05, 7.45, k.back);
      if (g > 0) { h_poly(c, [[X - 214 * g, F - 4], [X + 224 * g, F - 4], [X + 206 * g, F + 30], [X - 196 * g, F + 30]], h_C.goldD); h_poly(c, [[X - 210 * g, F - 4], [X + 220 * g, F - 4], [X + 210 * g, F + 16], [X - 200 * g, F + 16]], h_C.gold); }
      h_clip(c, () => c.rect(-400, -400, 1880, F + 400), () => tire(h_BT));
      if (g > 0) h_clip(c, () => c.rect(X - 380 * g, F - 66, 760 * g, 66), () => tire(Object.assign({}, h_BT, { groove: h_C.goldD, top: h_C.gold, mid: h_C.gold, lo: h_C.gold })));
      // body across the top, ending in a round wheel arch
      h_box(c, -400, -500, 1880, 760, h_C.aquaD);
      h_clip(c, () => c.ellipse(540, 270, 760, 380, 0, 0, k.TAU), () => h_clip(c, () => { c.rect(-500, -500, 2080, 1600); c.moveTo(X + 505, 650); c.ellipse(X, 650, 505, 460, 0, 0, k.TAU); }, () => {
        h_box(c, -500, -500, 2080, 1600, h_C.aqua);
        k.ellipse(c, X, 650, 505, 460, 0, null, h_C.aquaDD, 76); k.ellipse(c, X, 650, 512, 467, 0, null, chrome, 34);
        h_line(c, [[-100, 150], [200, 66], [540, 36], [700, 40]], '#E4F4F1', 26);
      }, 'evenodd'));
      lamp(930, 180, 92);
      // clearance: white band to road
      const cl = k.prog(t, 5.5, 5.85, k.back) * (1 - k.prog(t, 6.75, 6.95));
      if (cl > .02) {
        const b = P(-Math.PI / 2, R * .7, S * 1.04), y0 = b[1] + 2, y1 = F - 2, my = (y0 + y1) / 2;
        k.arrow(c, b[0], my, b[0], my + (y0 + 45 - my) * cl, 1, h_C.gold, 15); k.arrow(c, b[0], my, b[0], my + (y1 - 45 - my) * cl, 1, h_C.gold, 15);
        h_line(c, [[b[0] - 90 * cl, F + 8], [b[0] + 90 * cl, F + 8]], h_C.gold, 16);
      }
    });
    h_label(c, k, 'CONTACT PATCH', 540, 1254, 64, k.prog(t, 7.4, 7.75, k.back));
  };
  if (t < 4) A(); else B();
  h_grain(c, k, 7); h_end(c, t, d, k, 7, 'black');
};

window.SCENES[7] = (c, t, d, k) => {
  const A = () => h_cam(c, k, 540 + t * 12, 960, 1.02 + t * .02, 0, () => {
    h_store(c, k, 0);
    const a = k.lerp(1.5, 1.98, k.prog(t, 0, 1.0, k.back)) + Math.sin(t * 9) * .012, SX = 390, SY = 690, g = k.prog(t, 0, 2.7, k.linear);
    const W = (x, y) => [SX + Math.cos(a) * x - Math.sin(a) * y, SY + Math.sin(a) * x + Math.cos(a) * y];
    k.ellipse(c, 700, 1300, 470, 50, 0, '#8D744F');
    h_mound(c, k, 750, 1306, 460 + g * 320, 130 + g * 190, t);
    k.at(c, SX, SY, 1, a, () => {
      const body = (dx, f) => { c.beginPath(); c.moveTo(-100 + dx, -330); c.bezierCurveTo(-140 + dx, -250, -270 + dx, -220, -262 + dx, 60); c.bezierCurveTo(-256 + dx, 330, -200 + dx, 350, dx, 350); c.bezierCurveTo(200 + dx, 350, 256 + dx, 330, 262 + dx, 60); c.bezierCurveTo(270 + dx, -220, 140 + dx, -250, 100 + dx, -330); c.closePath(); c.fillStyle = f; c.fill(); };
      body(14, h_C.creamDD); body(0, h_C.cream);
      h_poly(c, [[130, -230], [262, -60], [256, 220], [180, 335], [110, 345], [180, 100], [165, -100]], h_C.creamD);
      h_line(c, [[-70, -230], [-110, -90], [-90, 60]], h_C.creamDD, 12); h_line(c, [[40, -220], [60, -60], [20, 110]], h_C.creamDD, 12); h_line(c, [[-190, 260], [-60, 290], [80, 285]], h_C.creamDD, 12);
      k.ellipse(c, 0, -335, 126, 58, 0, h_C.creamDD); k.ellipse(c, 0, -337, 106, 44, 0, h_C.black);
    });
    const lo = W(98, -338), hi = W(-70, -340), yb = 1262 - g * 130, L = [], Q = [], n = 16;
    for (let i = 0; i <= n; i++) {
      const u = i / n, e = 1 - Math.pow(1 - u, 3), rg = j => (k.rand(Math.floor(i - t * 22) + j) - .5) * 30 * k.clamp(u * 5);
      L.push([k.lerp(lo[0], 684, e) + rg(0), k.lerp(lo[1], yb, u)]);
      Q.unshift([k.lerp(hi[0], 818, e) + rg(400), k.lerp(hi[1], yb, u)]);
    }
    h_poly(c, L.concat(Q), h_C.black);
    for (let i = 0; i < 16; i++) { const u = (t * 1.15 + k.rand(i + 5)) % 1, s = 13 + (i % 3) * 4; k.at(c, 700 + k.rand(i + 60) * 96, k.lerp(lo[1] + 10, yb, u * u * .6 + u * .4), 1, i + t * 5, () => h_box(c, -s / 2, -s / 2, s, s, i % 2 ? h_C.blk3 : h_C.blk2)); }
    for (let i = 0; i < 14; i++) { const u = (t * .95 + i / 14) % 1, sd = i % 2 ? 1 : -1, s = 13 + (i % 3) * 5; k.at(c, 750 + sd * (78 + u * (24 + k.rand(i) * 80)), k.lerp(900, yb + 20, u * u), 1, i + t * 4, () => h_box(c, -s / 2, -s / 2, s, s, h_C.black)); }
    k.at(c, SX, SY, 1, a, () => {
      c.save(); c.beginPath(); c.ellipse(0, -335, 116, 50, 0, .75, Math.PI); c.strokeStyle = h_C.creamD; c.lineWidth = 22; c.lineCap = 'round'; c.stroke(); c.restore();
    });
    k.rect(c, -80, 1600, 420, 400, 14, h_C.stone); h_box(c, -80, 1700, 420, 26, h_C.stoneDD); h_box(c, -80, 1830, 420, 26, h_C.stoneDD);
    k.ellipse(c, 850, 1780, 170, 90, 0, null, h_C.stoneDD, 40); k.ellipse(c, 850, 1750, 170, 90, 0, null, h_C.creamD, 34);
  });
  const B = () => {
    const tr = k.prog(t, 2.6, 5.5, x => 1 - Math.pow(1 - x, 2)) * 1500;
    // end turns solid marigold first, then the paper wrapper sweeps along the body, then the tip pops out
    const e = k.prog(t, 2.85, 3.2, k.back), m = k.prog(t, 3.0, 3.7), m2 = k.prog(t, 3.65, 4.05, k.back);
    h_store(c, k, 400 + tr);
    const G = 1330, H = 335, rx = 150, L = 590, x = 215 - (1 - k.prog(t, 2.6, 3.1, k.out)) * 120, y = G - H + Math.sin(tr / 70) * 5 * (1 - m), a = tr / H, cloth = 1 - m;
    const wax = h_C.gold, paper = '#FFD36E', paperD = '#EDB341';
    const pf = v => k.lerp(v < .5 ? 1 + .04 * Math.sin(v * k.TAU) : k.lerp(1, .24, h_sm((v - .5) / .5)), 1, m);
    const side = (v0, v1, f0, f1, col) => { const U = [], D = []; for (let i = 0; i <= 16; i++) { const v = k.lerp(v0, v1, i / 16), h = pf(v) * H; U.push([x + L * v, y + h * f0]); D.unshift([x + L * v, y + h * f1]); } h_poly(c, U.concat(D), col); };
    // the front edges of the body follow the curve of the round end
    const hoop = (v, w, col) => { c.save(); c.beginPath(); c.ellipse(x + L * v, y, rx * .96, H, 0, -Math.PI / 2, Math.PI / 2); c.strokeStyle = col; c.lineWidth = w; c.stroke(); c.restore(); };
    k.ellipse(c, x + L * .5, G + 12, 460, 42, 0, '#8D744F');
    if (cloth > .02) k.at(c, x + L, y, cloth, 0, () => {
      h_poly(c, [[-10, -80], [70, -150], [150, -180], [130, -84], [180, -20], [136, 60], [160, 150], [70, 130], [-10, 80]], h_C.creamD);
      h_poly(c, [[-10, 26], [136, 60], [160, 150], [70, 130], [-10, 80]], h_C.creamDD);
      h_line(c, [[12, -40], [116, -110]], h_C.creamDD, 13); h_line(c, [[12, 0], [130, -20]], h_C.creamDD, 13);
    });
    if (m2 > 0) {
      const X = x + L, q = 200 * m2;
      h_poly(c, [[X, y - H * .8], [X + q, y - H * .28], [X + q, y + H * .28], [X, y + H * .8]], wax);
      h_poly(c, [[X, y + H * .2], [X + q, y + H * .06], [X + q, y + H * .28], [X, y + H * .8]], h_C.goldD);
    }
    side(0, 1, -1, 1, h_C.creamD); side(0, 1, .4, 1, h_C.creamDD); side(0, 1, -.8, -.6, h_C.cream);
    if (cloth > .05) k.alpha(c, cloth, () => {
      for (let i = 0; i < 9; i++) { const f = i * k.TAU / 9 + a; if (Math.cos(f) < .1) continue; const s = Math.sin(f), P = []; for (let j = 0; j <= 8; j++) { const v = k.lerp(.42 + (i % 3) * .08, .98, j / 8); P.push([x + L * v, y + pf(v) * H * s * .96]); } h_line(c, P, '#A68F62', 14); }
      k.rect(c, x + L * .95 - 17, y - pf(.95) * H - 10, 40, pf(.95) * H * 2 + 20, 16, h_C.brickD);
    });
    if (m > 0) {
      side(0, m, -1, 1, paper); side(0, m, .38, 1, paperD); side(0, m, -.78, -.6, '#FFEBBB');
      // paper seam turns with the crayon
      for (let i = 0; i < 2; i++) { const f = i * Math.PI + a; if (Math.cos(f) > .1) h_line(c, [[x + L * .06, y + Math.sin(f) * H * .97], [x + L * m * .97, y + Math.sin(f) * H * .97]], h_C.goldD, 12); }
      if (m > .45) hoop(.13, 34, h_C.brickDD);
      if (m > .97) { hoop(.62, 34, h_C.brickDD); }
      if (m < 1) side(Math.max(0, m - .035), m, -1, 1, '#FFF3CF');
    }
    c.save(); c.translate(x, y); c.scale(rx / 300, H / 300); c.rotate(a);
    k.circle(c, 0, 0, 300, h_C.creamDD); k.circle(c, 0, 0, 272, h_C.cream);
    if (e > 0) {
      const f = Math.min(1, e); k.circle(c, 0, 0, 300 * f, paperD); k.circle(c, 0, 0, 268 * f, wax);
      h_arc(c, 0, 0, 196 * f, .3, 1.7, h_C.goldD, 24); h_arc(c, 0, 0, 196 * f, 3.4, 4.8, h_C.goldD, 24); h_arc(c, 0, 0, 96 * f, 1.9, 3.3, h_C.goldD, 24);
    } else { h_line(c, [[-180, -60], [-40, -20], [60, -120]], h_C.creamDD, 18); h_line(c, [[-60, 160], [40, 60], [170, 90]], h_C.creamDD, 18); }
    c.restore();
    const cs = [[h_C.green, h_C.greenD, h_C.greenL], [h_C.aqua, h_C.aquaD, '#E4F4F1'], [h_C.gold, h_C.goldD, '#FFE09A'], [h_C.sea, h_C.aquaDD, h_C.aquaD], [h_C.cream, h_C.creamD, '#FFFFFF']];
    cs.forEach((q, i) => {
      const o = Math.abs(i - 2), p = k.prog(t, 5.4 + o * .08, 5.82 + o * .08, k.back); if (p <= 0) return;
      k.at(c, 108 + i * 216, k.lerp(2000, 330 + o * 70, p) + Math.sin(t * 3 + i) * 5, 1, Math.PI / 2 + (1 - p) * .15 * (i - 2), () => { h_box(c, 150, -112, 1900, 224, h_C.brickDD); h_crayon(c, k, 2100, 206, q[0], q[1], q[2]); h_box(c, 900, -103, 30, 206, h_C.brickDD); h_box(c, 1290, -103, 60, 206, h_C.brickDD); });
    });
  };
  h_slide(c, k, k.prog(t, 2.6, 2.92), A, B);
  h_grain(c, k, 8); h_end(c, t, d, k, 8, 'crayon');
};

window.SCENES[8] = (c, t, d, k) => {
  const cam = fn => h_cam(c, k, 540, 960, 1.02 + t * .008, 0, fn);
  const p1 = k.prog(t, 0, 2.8, h_sm), p2 = k.prog(t, 2.8, 4.4, k.linear), p3 = k.prog(t, 4.4, 5.6, h_sm);
  const CW = 250, LW = CW * .3, uEnd = .54;
  const u = .08 + .28 * p1 + .02 * p2 + .16 * p3, len = 820 - 170 * p1 - 30 * p2 - 290 * p3;
  // paper-covered desk; the drawings stay on the left, clear of the crayon
  const paper = () => {
    h_box(c, -400, -400, 1880, 2720, h_C.cream);
    h_poly(c, [[-400, 260], [560, -400], [1000, -400], [-400, 620]], '#FFEBB8'); h_poly(c, [[-400, 1000], [1480, -260], [1480, 180], [-400, 1440]], '#FFEBB8');
    k.path(c, [[60, 420], [60, 290], [150, 190], [245, 290], [245, 420], [60, 420]], 1, h_C.brick, 18);
    k.path(c, [[165, 640], [165, 745]], 1, h_C.brickD, 22);
    k.path(c, [[95, 630], [80, 570], [130, 530], [175, 505], [225, 540], [245, 600], [205, 640], [95, 630]], 1, h_C.green, 22, true);
    k.path(c, [[40, 880], [110, 820], [180, 890], [250, 820]], 1, h_C.aquaD, 20, true);
    h_poly(c, [[-400, 1720], [1480, 1640], [1480, 2320], [-400, 2320]], h_C.creamDD); h_poly(c, [[-400, 1750], [1480, 1670], [1480, 2320], [-400, 2320]], h_C.brick);
    for (let i = 0; i < 3; i++) h_poly(c, [[-400, 1810 + i * 70], [1480, 1730 + i * 70], [1480, 1742 + i * 70], [-400, 1822 + i * 70]], h_C.brickD);
    k.at(c, 640, 1600, 1, .12, () => h_crayon(c, k, 420, 110, h_C.aquaD, h_C.aquaDD, h_C.aqua));
    k.at(c, 60, 1800, 1, -.08, () => h_crayon(c, k, 480, 116, h_C.green, h_C.greenD, h_C.greenL));
  };
  const stroke = () => {
    const P = []; for (let i = 0; i <= 54; i++) { const q = h_rd(k.lerp(-.5, u, i / 54)); P.push([q[0], q[1]]); }
    h_line(c, P.slice(0, -1).map(q => [q[0] + 6, q[1] + 8]), h_C.goldD, LW); h_line(c, P, h_C.gold, LW);
    for (let i = 0; i < 12; i++) { const v = -.46 + i * .09; if (v + .08 < u) { const a = h_rd(v), b = h_rd(v + .025), e = h_rd(v + .05); h_line(c, [[a[0], a[1]], [b[0], b[1]], [e[0], e[1]]], h_C.cream, 13); } }
  };
  const desk = () => cam(() => {
    paper();
    stroke();
    for (let i = 0; i < 12; i++) {
      const v = .02 + i * .045; if (v > u - .03) continue;
      const q = h_rd(v), sd = i % 2 ? 1 : -1;
      k.at(c, q[0] + sd * (72 + k.rand(i) * 26), q[1] + 10, 1, i * 1.3, () => k.rect(c, -19, -12, 38, 25, 8, i % 3 ? h_C.gold : h_C.goldD));
    }
    const pop = k.prog(t, 2.9, 3.2, k.back);
    if (pop > 0 && t < 4.6) {
      const m = k.prog(t, 3.05, 4.55, x => x * x * .6 + x * .4), q = h_rd(k.lerp(.24, -.7, m)), R = k.lerp(105, 165, m) * pop;
      if (R > 4) { k.ellipse(c, q[0], q[1] + 2, R * .6, R * .07, 0, h_C.stoneDD); h_tire3(c, k, q[0], q[1] - R * .98, R, R * .9, .42, t * 4, h_BT); }
    }
    const p = h_rd(u), off = k.prog(t, 5.62, 6.0, k.in), r = -1.35 + Math.sin(t * 8) * .03 * (1 - k.prog(t, 5.3, 5.6)), x = p[0] + off * 500, y = p[1] - off * 900;
    if (off < 1) {
      k.at(c, x + 26, y + 34, 1, r + .05, () => h_poly(c, [[20, 0], [140, -100], [len, -118], [len, 122], [140, 106]], h_C.stoneD));
      k.at(c, x, y, 1, r, () => h_crayon(c, k, len, CW, h_C.gold, h_C.goldD));
    }
  });
  const land = () => cam(() => {
    h_land(c, k, t);
    // the same line widens into the road, then turns from wax to paving
    const m = k.prog(t, 5.75, 6.3), f = 1 - k.prog(t, 6.2, 6.55);
    if (f > 0) k.alpha(c, f, () => {
      const L = [], Q = [], ue = k.lerp(uEnd, 1, m);
      for (let i = 0; i <= 54; i++) { const q = h_rd(k.lerp(-.5, ue, i / 54)), w = k.lerp(LW / 2, q[2] * .96, m); L.push([q[0] - w, q[1]]); Q.unshift([q[0] + w, q[1]]); }
      h_poly(c, L.concat(Q), h_C.gold);
    });
    const q = h_rd(k.lerp(.9, .1, k.prog(t, 6.15, 7.5, k.linear))), R = q[2] * 2.05 * k.prog(t, 6.1, 6.3, k.out);
    if (R > 4) { k.ellipse(c, q[0], q[1] + 2, R * .6, R * .07, 0, h_C.stoneDD); h_tire3(c, k, q[0], q[1] - R * .98, R, R * .9, .42, t * 2.6, h_BT); }
  });
  const street = () => window.SCENES[0](c, t - d, h_D[0], k, { bare: true, s: k.lerp(.3, 1, k.prog(t, 7.15, 8.2, h_sm)) });
  const w = k.prog(t, 7.0, 7.6, h_sm);
  if (w >= 1) street();
  else {
    const g = k.prog(t, 5.65, 6.2, k.in);
    if (g >= 1) land();
    else {
      desk();
      if (g > 0) { const o = h_rd(.98); h_clip(c, () => c.arc(o[0], o[1], g * 1650, 0, k.TAU), land); k.circle(c, o[0], o[1], g * 1650, null, h_C.gold, 30); }
    }
    h_roll(c, k, w, 'black', street);
  }
  h_grain(c, k, t > 7.3 ? 1 : 9);
};

window.SFX = [
  [1, 1.95, "thud"], [1, 2.4, "whoosh"], [1, 2.95, "splash"],
  [2, 1.2, "splash"], [2, 1.8, "splash"], [2, 4.25, "rise"],
  [3, 0.55, "pop"], [3, 1.85, "ding"], [3, 3.2, "whoosh"], [3, 7.05, "pop"],
  [4, 1.2, "splash"], [4, 3.35, "pop"], [4, 6.25, "ding"], [4, 7.65, "tick"],
  [5, 2.0, "click"], [5, 5.45, "pop"], [5, 10.88, "whoosh"],
  [6, 2.5, "tick"], [6, 4.45, "rise"],
  [7, 7.1, "thud"],
  [8, 2.95, "rise"], [8, 5.45, "pop"],
  [9, 5.7, "rise"], [9, 7.1, "whoosh"]
];