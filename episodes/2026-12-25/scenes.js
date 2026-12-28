const h_P = { deep: '#1E0B23', plum: '#2B1230', p2: '#3A1840', p3: '#4C2050', mul: '#6B2D5C', m2: '#84406F', m3: '#A35C83', brass: '#C98B3C', bL: '#E8BC74', bD: '#8F5E2B', coral: '#FF7A66', cD: '#C9503F', cL: '#FFA896', mint: '#BFF0DC', mD: '#86C4AE', cream: '#F4DDB4' };
const h_mix = (a, b, p) => { const f = (s, i) => parseInt(s.slice(i, i + 2), 16); const q = Math.min(1, Math.max(0, p)); return 'rgb(' + [1, 3, 5].map(i => Math.round(f(a, i) + (f(b, i) - f(a, i)) * q)).join(',') + ')'; };
const h_bump = (k, t, a, len) => Math.sin(Math.PI * k.clamp((t - a) / len));
// flat paper piece with a soft two-step offset shadow
const h_paper = (c, k, fill, draw, sh = 1, up = 0) => {
  const go = (x, y, f) => { c.save(); c.translate(x, y); c.beginPath(); draw(); c.fillStyle = f; c.fill(); c.restore(); };
  if (sh > 0) { const v = up ? -1 : 1; go(11 * sh, 13 * sh * v, 'rgba(16,4,20,.12)'); go(6 * sh, 7 * sh * v, 'rgba(16,4,20,.22)'); }
  go(0, 0, fill);
};
const h_trace = (c, pts) => { pts.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); };
const h_poly = (c, k, pts, fill, sh = 0, up = 0) => h_paper(c, k, fill, () => h_trace(c, pts), sh, up);
const h_blob = (c, k, x, y, r, seed, j, fill, sh = 0) => {
  const pts = []; for (let i = 0; i < 44; i++) { const a = i / 44 * k.TAU, q = Math.max(0, r) * (1 + (k.rand(seed * 91 + i) - .5) * j); pts.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); }
  h_poly(c, k, pts, fill, sh);
};
const h_cam = (c, k, s, x, y, fn) => { c.save(); c.translate(540 + x, 800 + y); c.scale(s, s); c.translate(-540, -800); fn(); c.restore(); };
const h_shift = (c, x, y, fn) => { c.save(); c.translate(x, y); fn(); c.restore(); };
const h_wave = (c, k, y, col, sx = 0, amp = 20, w = 120, crest = null) => {
  const n0 = Math.floor((-260 - sx) / w), n1 = Math.ceil((1340 - sx) / w);
  const draw = () => {
    c.moveTo(n0 * w + sx, y);
    for (let i = n0; i < n1; i++) { const x = (i + 1) * w + sx; c.quadraticCurveTo(x - w * .5, y + amp * 2, x, y + (k.rand(i + 901) - .5) * amp * .5); }
    c.lineTo(1500, 2200); c.lineTo(-400, 2200); c.closePath();
  };
  h_paper(c, k, crest || col, draw, 1, 1);
  if (crest) h_shift(c, 0, 13, () => h_paper(c, k, col, draw, 0));
};
const h_floor = (c, k, t) => {
  h_wave(c, k, 1283, h_P.plum, Math.sin(t * .8) * 34, 17, 135, h_P.p3);
  h_wave(c, k, 1520, '#260F2B', Math.sin(t * .7 + 1) * 40, 22, 170);
  h_wave(c, k, 1710, h_P.deep, Math.sin(t * .6 + 2) * 46, 26, 210);
};
const h_sea = (c, k, t, y) => {
  h_wave(c, k, y, h_P.m2, Math.sin(t * .6) * 26, 13, 90, h_P.m3);
  h_wave(c, k, y + 55, h_P.mul, Math.sin(t * .7 + 1.4) * 34, 15, 110, h_P.m2);
};
const h_rise = (c, k, i, y, t) => h_wave(c, k, y, [h_P.mul, h_P.p3, h_P.plum][i], (i % 2 ? -1 : 1) * t * 160, 24, 150 + i * 20, [h_P.m2, h_P.mul, h_P.p3][i]);
const h_open = (c, k, t) => { if (t > .85) return; for (let i = 0; i < 3; i++) h_rise(c, k, i, k.lerp(1000 + i * 120, 2060, k.prog(t, (2 - i) * .05, .62 + (2 - i) * .08, x => x * x)), t); };
const h_close = (c, k, t, d) => { if (t < d - .45) return; for (let i = 0; i < 3; i++) h_rise(c, k, i, k.lerp(2060, 1000 + i * 120, k.prog(t, d - .42 + i * .04, d, k.out)), t - d); };
const h_sky = (c, k, t, x, y, warm = 0) => {
  k.bg(c, '#220D28', h_P.plum);
  const col = warm ? ['#34153A', '#4A1F4A', '#6B2D5C', '#8B4468', '#A9605F'] : ['#30143A', '#3E1943', '#50224E', '#642A58', '#783866'];
  [920, 730, 560, 410, 280].forEach((r, i) => h_blob(c, k, x + Math.sin(t * .4 + i) * (4 + i * 2), y + Math.cos(t * .35 + i) * 5, r, i + 3, .045, col[i], .9));
  for (let i = 0; i < 26; i++) { c.globalAlpha = .35 + .35 * Math.sin(t * 2 + i * 1.7); k.circle(c, k.rand(i + 400) * 1080, 40 + k.rand(i + 440) * 560, 2.5 + k.rand(i + 470) * 3, h_P.bL); } c.globalAlpha = 1;
};
const h_cloud = (c, k, x, y, s, col) => k.at(c, x, y, s, 0, () => h_paper(c, k, col, () => {
  [[-120, 0, 60, 34], [-50, -26, 72, 52], [40, -16, 80, 46], [125, 2, 56, 30]].forEach(q => { c.moveTo(q[0] + q[2], q[1]); c.ellipse(q[0], q[1], q[2], q[3], 0, 0, k.TAU); }); c.rect(-150, 0, 300, 30);
}, 1));
const h_skyline = (c, k, x0, x1, y, col, seed, lo, hi, win) => {
  const pts = [[x0, 2200]], ws = []; let x = x0;
  for (let i = 0; x < x1 && i < 40; i++) {
    const r = n => k.rand(seed * 37 + i * 11 + n), w = Math.min(84 + r(0) * 86, x1 - x), top = y - lo - r(1) * (hi - lo), ty = Math.floor(r(2) * 4), j = (r(5) - .5) * 8;
    pts.push([x, top + j]);
    if (ty === 1) pts.push([x + w * .2, top], [x + w * .22, top - 42], [x + w * .78, top - 40], [x + w * .8, top]);
    if (ty === 2) pts.push([x + w * .34, top], [x + w * .4, top - 44], [x + w * .5, top - 105], [x + w * .6, top - 44], [x + w * .66, top]);
    if (ty === 3) pts.push([x + w * .3, top], [x + w * .28, top - 46], [x + w * .5, top - 72], [x + w * .72, top - 46], [x + w * .7, top]);
    pts.push([x + w, top - j]);
    for (let a = 0; a < 3; a++) for (let b = 0; b < 7; b++) if (r(20 + a * 9 + b) > .58 && w > 60) ws.push([x + w * (.18 + a * .25), top + 32 + b * 46]);
    x += w;
  }
  pts.push([x, 2200]); h_poly(c, k, pts, col, 1, 1);
  if (win) { c.fillStyle = win; ws.forEach(q => c.fillRect(q[0], q[1], 13, 21)); }
};
const h_mast = (c, k, x, y0, y1, w, cross = 0) => {
  if (cross) h_poly(c, k, [[x - 60, y0 + 34], [x + 60, y0 + 32], [x + 60, y0 + 42], [x - 60, y0 + 44]], h_P.bD, .6);
  h_poly(c, k, [[x - w * .36, y0], [x + w * .36, y0], [x + w * .5, y1], [x - w * .5, y1]], h_P.bD, .8);
  h_poly(c, k, [[x - w * .36, y0], [x - w * .02, y0], [x, y1], [x - w * .5, y1]], h_P.brass);
  h_paper(c, k, h_P.bL, () => c.arc(x, y0, w * .72, 0, k.TAU), .5);
};
const h_ball = (c, k, x, y, r, kind, rot = 0, t = 0, lit = 1) => {
  r = Math.max(1, r);
  h_shift(c, x, y, () => {
    c.fillStyle = 'rgba(16,4,20,.12)'; c.beginPath(); c.arc(r * .1, r * .14, r, 0, k.TAU); c.fill();
    c.fillStyle = 'rgba(16,4,20,.22)'; c.beginPath(); c.arc(r * .05, r * .07, r, 0, k.TAU); c.fill();
    if (kind === 'brass') {
      k.circle(c, 0, 0, r * .985, h_P.brass);
      const P = (n, i, q, o) => { const a = rot + (i + o) / n * k.TAU; return [Math.cos(a) * r * q, Math.sin(a) * r * q]; }, T = [];
      for (let i = 0; i < 6; i++) {
        const a = P(6, i, .38, 0), b = P(6, i + 1, .38, 0), e = P(12, i * 2, .74, 0), f = P(12, i * 2 + 1, .74, 0), g = P(12, i * 2 + 2, .74, 0);
        T.push([[0, 0], a, b], [a, e, f], [a, b, f], [b, f, g]);
      }
      for (let i = 0; i < 12; i++) { const a = P(12, i, .74, 0), b = P(12, i + 1, .74, 0), e = P(12, i, 1, .5), f = P(12, i - 1, 1, .5); T.push([a, f, e], [a, b, e]); }
      T.forEach((q, i) => {
        const mx = (q[0][0] + q[1][0] + q[2][0]) / 3 / r, my = (q[0][1] + q[1][1] + q[2][1]) / 3 / r;
        const l = k.clamp(.5 - mx * .42 - my * .5 + (k.rand(i + 60) - .5) * .34 + Math.sin(t * 2.6 + i * 1.9) * .07);
        c.fillStyle = l > .5 ? h_mix(h_P.brass, h_P.cream, (l - .5) * 1.7) : h_mix('#70411F', h_P.brass, l * 2);
        c.beginPath(); h_trace(c, q); c.fill();
      });
    } else {
      const C = { dark: [h_P.p2, h_P.mul, h_P.m2], coral: [h_P.cD, h_P.coral, h_P.cL], bulb: ['#3B1A33', '#5B2B45', '#7C4353'] }[kind] || [h_P.p2, h_P.mul, h_P.m2];
      c.save(); c.beginPath(); c.arc(0, 0, r, 0, k.TAU); c.clip();
      k.circle(c, 0, 0, r + 1, C[0]); k.circle(c, -r * .16, -r * .18, r * .9, C[1]); k.circle(c, -r * .34, -r * .38, r * .5, C[2]);
      if (kind !== 'bulb') { c.fillStyle = 'rgba(16,4,20,.28)'; c.fillRect(-r, -r * .06, r * 2, r * .1); }
      c.restore();
      if (kind === 'bulb') for (let a = -3; a <= 3; a++) {
        const la = a * .42, n = 9;
        for (let b = 0; b < n; b++) {
          const lo = b / n * k.TAU + rot + a * .3; if (Math.cos(lo) < .08) continue;
          const bx = Math.sin(lo) * Math.cos(la) * r * .93, by = Math.sin(la) * r * .93, on = k.clamp(lit * 1.6 - k.rand(a * 9 + b + 70) * .6);
          k.circle(c, bx, by, r * .13, 'rgba(191,240,220,' + (.24 * on * (.75 + .25 * Math.sin(t * 5 + a * 2 + b))).toFixed(3) + ')');
          k.circle(c, bx, by, r * .055, on > .5 ? h_P.mint : h_P.bD);
        }
      }
    }
  });
};
const h_halo = (c, k, x, y, r, col = '232,188,116', a = .12) => { [1, .8, .62].forEach(q => k.circle(c, x, y, r * q, 'rgba(' + col + ',' + a + ')')); };
const h_lamp = (c, k, x, y, r) => { h_halo(c, k, x, y, r, '191,240,220', .2); k.circle(c, x, y, r * .3, h_P.mint); };
const h_star = (c, k, x, y, n, r1, r2, rot, fill, sh = 0) => { const p = []; for (let i = 0; i < n * 2; i++) { const a = rot + i / n * Math.PI, r = Math.max(0, i % 2 ? r2 : r1); p.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); } h_poly(c, k, p, fill, sh); };
const h_burst = (c, k, x, y, dt, s, col = h_P.mint) => {
  if (dt < 0 || dt > .8) return; const p = dt / .8, e = k.out(k.clamp(p + .12));
  k.alpha(c, 1 - p * p, () => { h_star(c, k, x, y, 14, s * e, s * .42 * e, p * .5, col); k.circle(c, x, y, s * 1.15 * e, null, col, 12 * (1 - p) + 1); });
};
const h_sun = (c, k, x, y, r, t) => { h_halo(c, k, x, y, r * 2.1); h_star(c, k, x, y, 16, r * 1.42, r * 1.05, t * .25, h_P.bD, .7); h_star(c, k, x, y, 16, r * 1.24, r, -t * .2, h_P.brass); k.circle(c, x, y, r * .94, h_P.bL); k.circle(c, x - r * .14, y - r * .16, r * .68, h_P.cream); };
const h_hand = (c, k, x, y, a, len, w, col) => k.at(c, x, y, 1, a, () => h_poly(c, k, [[-w * .5, len * .16], [w * .5, len * .16], [w * .62, -len * .62], [0, -len], [-w * .62, -len * .62]], col, .45));
const h_clock = (c, k, x, y, r, o = {}) => {
  r = Math.max(1, r); const n = o.n || 12;
  h_paper(c, k, o.rim || h_P.brass, () => c.arc(x, y, r, 0, k.TAU), r / 130);
  k.circle(c, x, y, r * .9, h_P.bD); k.circle(c, x, y, r * .84, o.face || h_P.cream);
  c.fillStyle = 'rgba(107,45,92,.13)'; c.beginPath(); c.arc(x, y, r * .84, -.7, Math.PI - .7); c.fill();
  for (let i = 0; i < n; i++) { const big = i % (n / 4) === 0; k.at(c, x, y, 1, i / n * k.TAU, () => { c.fillStyle = h_P.mul; c.fillRect(-r * (big ? .035 : .018), -r * .78, r * (big ? .07 : .036), r * (big ? .17 : .1)); }); }
  if (o.a != null) h_hand(c, k, x, y, o.a, r * .48, r * .12, o.ca || h_P.plum);
  if (o.b != null) h_hand(c, k, x, y, o.b, r * .7, r * .085, o.cb || h_P.mul);
  k.circle(c, x, y, r * .08, h_P.brass);
};
const h_SH = {
  plum: { hull: h_P.plum, hd: h_P.deep, sail: h_P.cream, sd: '#D9AE78', trim: h_P.brass },
  mint: { hull: '#5E9C8A', hd: '#437767', sail: h_P.mint, sd: h_P.mD, trim: '#E4FFF4' },
  coral: { hull: h_P.cD, hd: '#96382F', sail: h_P.coral, sd: '#E0604F', trim: h_P.cL }
};
// ship: origin at waterline, bow to the right unless flipped
const h_ship = (c, k, x, y, s, rot, kind, t, flip = 0, furl = 0) => {
  const o = h_SH[kind];
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(flip ? -s : s, s);
  h_poly(c, k, [[240, -100], [372, -150], [374, -141], [246, -80]], o.hd, .6);
  if (!furl) { h_poly(c, k, [[172, -370], [362, -146], [214, -132]], o.sd, .7); h_poly(c, k, [[172, -370], [300, -160], [214, -132]], o.sail); }
  [[-150, 385], [8, 470], [156, 392]].forEach((m, i) => {
    const mx = m[0], H = m[1];
    h_poly(c, k, [[mx - 7, -60], [mx - 4, -H], [mx + 4, -H], [mx + 7, -60]], o.hd, .5);
    c.strokeStyle = o.hd; c.lineWidth = 3; c.beginPath(); c.moveTo(mx, -H + 10); c.lineTo(mx - 84, -78); c.moveTo(mx, -H + 10); c.lineTo(mx + 76, -78); c.stroke();
    for (let j = 0; j < 3; j++) {
      const h = (H - 105) / 3, yt = -H + 24 + j * h, yb = yt + h - 9, wt = 34 + j * 13, wb = 46 + j * 13, b = 12 + Math.sin(t * 1.9 + i + j * .6) * 6;
      if (furl) h_paper(c, k, o.sail, () => c.roundRect(mx - wt - 6, yt, wt * 2 + 12, 15, 7), .5);
      else {
        h_paper(c, k, o.sail, () => { c.moveTo(mx - wt, yt); c.lineTo(mx + wt, yt); c.quadraticCurveTo(mx + wt + b + 12, (yt + yb) / 2, mx + wb, yb); c.quadraticCurveTo(mx, yb - 20, mx - wb, yb); c.quadraticCurveTo(mx - wb + b + 6, (yt + yb) / 2, mx - wt, yt); }, .6);
        c.fillStyle = o.sd; c.beginPath(); c.moveTo(mx + wt * .35, yt); c.lineTo(mx + wt, yt); c.quadraticCurveTo(mx + wt + b + 12, (yt + yb) / 2, mx + wb, yb); c.quadraticCurveTo(mx + wb * .6, yb - 9, mx + wb * .32, yb - 11); c.closePath(); c.fill();
      }
      c.fillStyle = o.hd; c.fillRect(mx - wt - 8, yt - 5, wt * 2 + 16, 7);
    }
    const f = Math.sin(t * 5 + i) * 6; h_poly(c, k, [[mx, -H - 4], [mx - 46, -H + 6 + f], [mx, -H + 18]], o.trim);
  });
  const hull = () => { c.moveTo(-276, -104); c.lineTo(-196, -98); c.lineTo(-190, -72); c.quadraticCurveTo(20, -40, 226, -84); c.lineTo(286, -102); c.quadraticCurveTo(262, -6, 196, 52); c.lineTo(-214, 52); c.quadraticCurveTo(-262, 0, -276, -104); };
  h_paper(c, k, o.hull, hull, 1);
  h_paper(c, k, o.hd, () => { c.moveTo(-252, -12); c.quadraticCurveTo(10, 14, 256, -26); c.quadraticCurveTo(236, 18, 196, 52); c.lineTo(-214, 52); c.quadraticCurveTo(-240, 24, -252, -12); }, 0);
  h_paper(c, k, o.trim, () => { c.moveTo(-266, -58); c.quadraticCurveTo(10, -18, 274, -66); c.lineTo(271, -54); c.quadraticCurveTo(10, -6, -264, -46); }, 0);
  for (let i = 0; i < 7; i++) { c.fillStyle = o.trim; c.fillRect(-190 + i * 58, -24 + Math.sin(i / 6 * Math.PI) * 9, 17, 15); }
  c.restore();
};
const h_hat = (c, k, ty, col, band) => {
  const R = (x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  if (ty === 'top') { h_poly(c, k, [[-26, -78], [27, -76], [23, -20], [-23, -20]], col); R(-42, -25, 84, 9); c.fillStyle = band; c.fillRect(-23, -36, 46, 10); }
  if (ty === 'bowler') { k.ellipse(c, 0, -24, 31, 27, 0, col); R(-43, -23, 86, 9); c.fillStyle = band; c.fillRect(-30, -31, 60, 8); }
  if (ty === 'flat') { k.ellipse(c, 5, -22, 40, 14, .08, col); R(0, -16, 46, 7); }
  if (ty === 'wide') { k.ellipse(c, 0, -20, 58, 10, -.06, col); k.ellipse(c, 0, -32, 30, 18, 0, col); k.circle(c, 24, -34, 10, band); }
  if (ty === 'sailor') { k.ellipse(c, 0, -34, 41, 14, -.05, col); R(-31, -32, 62, 17); c.fillStyle = band; c.fillRect(-31, -24, 62, 8); }
  if (ty === 'peak') { h_poly(c, k, [[-44, -46], [-4, -64], [46, -50], [34, -24], [-33, -24]], col); c.fillStyle = band; c.fillRect(-33, -29, 67, 13); h_poly(c, k, [[-6, -17], [36, -17], [54, -3], [20, -7]], h_P.deep); k.circle(c, 14, -40, 7, band); }
  if (ty === 'beanie') { k.ellipse(c, 0, -14, 33, 25, 0, col); k.circle(c, 0, -43, 9, band); c.fillStyle = band; c.fillRect(-32, -15, 64, 8); }
};
const h_man = (c, k, x, y, s, rot, col, hat, band, hatCol) => k.at(c, x, y, s, rot, () => {
  h_paper(c, k, col, () => {
    c.moveTo(-62, 170); c.lineTo(-58, 78); c.quadraticCurveTo(-52, 46, -15, 38); c.lineTo(-13, 15); c.lineTo(13, 15); c.lineTo(15, 38); c.quadraticCurveTo(52, 46, 58, 78); c.lineTo(62, 170); c.closePath();
    c.moveTo(30, 0); c.arc(0, 0, 30, 0, k.TAU);
  }, .8);
  if (hat) h_hat(c, k, hat, hatCol || col, band);
});
const h_crowd = (c, k, t, y, col, col2, old = 0, hop = 0) => {
  const H = old ? ['top', 'bowler', 'flat', 'wide', 'bowler'] : ['beanie', null, 'beanie', null, 'flat'];
  [0, 1].forEach(row => {
    const f = row ? col : col2, yy = y + (row ? 0 : -62);
    for (let i = 0; i < 16; i++) {
      const id = i + row * 40, x = -70 + i * 80 + row * 38 + (k.rand(id + 200) - .5) * 26, s = 1 + k.rand(id + 230) * .26, by = yy + Math.sin(t * 2.6 + k.rand(id + 260) * 6) * 7 - hop * 34 * (.4 + k.rand(id + 280));
      if (k.rand(id + 300) > .68) { const w = Math.sin(t * 3.3 + id) * 14; k.path(c, [[x + 42, by + 80], [x + 66, by + 10], [x + 56 + w, by - 66 - hop * 20]], 1, f, 20); }
      h_man(c, k, x, by, s, Math.sin(t * 1.4 + id) * .04, f, H[Math.floor(k.rand(id + 330) * 5)], row ? h_P.bD : h_P.mul);
    }
    c.fillStyle = f; c.fillRect(-300, yy + 120, 1700, 1000);
  });
};
const h_city = (c, k, x, top, w, col, lite) => {
  const a = w * .5, b = w * .36;
  h_poly(c, k, [[x - a, 2200], [x - a, top + 92], [x - b - 6, top + 90], [x - b, top + 14], [x - b - 12, top + 12], [x - b - 12, top], [x + b + 12, top + 1], [x + b + 12, top + 13], [x + b, top + 14], [x + b + 6, top + 91], [x + a, top + 93], [x + a, 2200]], col, 1);
  c.fillStyle = 'rgba(16,4,20,.26)'; c.fillRect(x + b * .45, top + 14, b * .55, 78); c.fillRect(x + a * .5, top + 92, a * .5, 1100);
  c.fillStyle = lite; c.fillRect(x - b - 12, top, b * 2 + 24, 6); c.fillRect(x - a - 7, top + 90, w + 14, 9);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 9; j++) { c.fillStyle = k.rand(i * 13 + j + 510) > .45 ? h_P.brass : h_P.plum; c.fillRect(x - a + w * (.12 + i * .22), top + 122 + j * 52, w * .1, 28); }
  for (let i = 0; i < 3; i++) { c.fillStyle = h_P.bL; c.fillRect(x - b * .72 + i * b * .56, top + 34, b * .3, 32); }
};
const h_tower = (c, k, x, top, w, bot, col = h_P.mul, lite = h_P.m2) => {
  const a = w / 2, p = [[x - a * 1.08, bot], [x - a * .9, top + w * .2], [x - a, top + w * .16], [x - a, top]];
  for (let i = 0; i < 5; i++) { const q = x - a + i * w / 4.5; p.push([q, top], [q + w / 9, top + 1]); if (i < 4) p.push([q + w / 9, top + w * .07], [q + w / 4.5, top + w * .07]); }
  p.push([x + a, top + w * .16], [x + a * .9, top + w * .2], [x + a * 1.08, bot]); h_poly(c, k, p, col, 1);
  for (let j = 0; j < Math.floor((bot - top - w * .24) / 34) && j < 16; j++) for (let i = 0; i < 5; i++) if (k.rand(i + j * 7 + 610) > .45) { c.fillStyle = k.rand(i + j * 5 + 640) > .4 ? lite : 'rgba(16,4,20,.16)'; c.fillRect(x - a * .82 + i * w * .165 + (j % 2) * w * .05, top + w * .25 + j * 34, w * .125, 24); }
  h_poly(c, k, [[x + a * .45, top + w * .2], [x + a * .9, top + w * .2], [x + a * 1.08, bot], [x + a * .55, bot]], 'rgba(16,4,20,.24)');
  c.fillStyle = lite; c.fillRect(x - a - 5, top + w * .13, w + 10, w * .035);
};
const h_piece = (c, x, y, r, w, h, f, col) => { c.save(); c.translate(x, y); c.rotate(r); c.scale(1, f); c.fillStyle = col; c.fillRect(-w / 2, -h / 2, w, h); c.restore(); };
const h_CC = [h_P.coral, h_P.coral, h_P.cL, h_P.cD, h_P.bL];
const h_confetti = (c, k, t, n) => { for (let i = 0; i < n; i++) h_piece(c, k.rand(i + 700) * 1200 - 60 + Math.sin(t * 1.5 + i) * 40, -60 + ((k.rand(i + 750) * 1400 + t * (110 + k.rand(i + 790) * 150)) % 1400), t * 1.6 + i, 26 + k.rand(i) * 16, 18, Math.cos(t * 3 + i * 2) * .8 + .1, h_CC[i % 5]); };
const h_pop = (c, k, x, y, dt, dir, n) => { if (dt < 0 || dt > 2.2) return; for (let i = 0; i < n; i++) { const a = dir + (k.rand(i + 830) - .5) * 1.1, v = 700 + k.rand(i + 860) * 800, q = (1 - Math.exp(-2.2 * dt)) / 2.2; h_piece(c, x + Math.cos(a) * v * q, y + Math.sin(a) * v * q + 330 * dt * dt, dt * 5 + i, 26, 17, Math.cos(dt * 7 + i), h_CC[i % 5]); } };
const h_LAND = [
  [[-17, 15], [-6, 35], [10, 37], [32, 31], [43, 12], [51, 11], [40, -5], [35, -22], [20, -35], [12, -15], [9, 4], [-8, 5]],
  [[-78, 8], [-50, 0], [-35, -8], [-48, -27], [-66, -54], [-74, -45], [-71, -18], [-81, -4]],
  [[114, -22], [131, -12], [143, -11], [153, -28], [146, -39], [130, -32], [115, -34]],
  [[-9, 38], [-2, 48], [8, 56], [25, 70], [70, 72], [130, 72], [178, 66], [142, 54], [122, 38], [108, 20], [100, 8], [90, 22], [78, 8], [68, 24], [52, 16], [36, 34], [26, 40]],
  [[-165, 65], [-95, 72], [-60, 55], [-75, 38], [-81, 26], [-97, 22], [-84, 10], [-105, 20], [-124, 42], [-140, 60]]
];
const h_proj = (lon, lat, l0) => { const a = (lon - l0) * Math.PI / 180, b = lat * Math.PI / 180; let x = Math.cos(b) * Math.sin(a), y = -Math.sin(b); const z = Math.cos(b) * Math.cos(a); if (z < 0) { const m = Math.hypot(x, y) || 1; x /= m; y /= m; } return [x, y, z]; };
const h_globe = (c, k, x, y, r, l0) => {
  h_paper(c, k, h_P.mul, () => c.arc(x, y, r, 0, k.TAU), 1.6);
  c.save(); c.beginPath(); c.arc(x, y, r, 0, k.TAU); c.clip();
  k.circle(c, x - r * .12, y - r * .12, r * .92, h_P.m2);
  c.strokeStyle = 'rgba(244,221,180,.2)'; c.lineWidth = 3;
  for (let m = 0; m < 12; m++) { c.beginPath(); let on = 0; for (let a = -90; a <= 90; a += 15) { const q = h_proj(m * 30, a, l0); if (q[2] < 0) { on = 0; continue; } on ? c.lineTo(x + q[0] * r, y + q[1] * r) : c.moveTo(x + q[0] * r, y + q[1] * r); on = 1; } c.stroke(); }
  h_LAND.forEach(L => { const q = L.map(p => h_proj(p[0], p[1], l0)); if (q.every(p => p[2] < 0)) return; const v = q.map(p => [x + p[0] * r, y + p[1] * r]); h_poly(c, k, v, h_P.brass, .9); h_shift(c, -5, -6, () => h_poly(c, k, v, h_P.bL)); });
  c.fillStyle = h_P.cream; c.fillRect(x - r, y - 3, r * 2, 6);
  c.fillStyle = 'rgba(30,11,35,.34)'; c.beginPath(); c.arc(x, y, r * 1.02, 0, k.TAU); c.moveTo(x - r * .22 + r * 1.04, y - r * .2); c.arc(x - r * .22, y - r * .2, r * 1.04, 0, k.TAU, true); c.fill('evenodd');
  c.restore();
};
// globe seen from over the South Pole: later (east) runs clockwise, exactly like a clock dial
const h_polar = (c, k, x, y, r) => {
  k.circle(c, x, y, r, h_P.m2); k.circle(c, x - r * .05, y - r * .05, r * .92, h_P.m3);
  c.save(); c.beginPath(); c.arc(x, y, r, 0, k.TAU); c.clip();
  h_LAND.slice(0, 3).forEach(L => h_poly(c, k, L.map(p => { const q = Math.min(1.02, (p[1] + 90) / 90) * r, a = p[0] * Math.PI / 180; return [x + Math.sin(a) * q, y - Math.cos(a) * q]; }), h_P.brass, .8));
  h_blob(c, k, x, y, r * .23, 8, .3, h_P.cream, .6);
  for (let i = 0; i < 12; i++) { const a = i / 12 * k.TAU; k.path(c, [[x, y], [x + Math.sin(a) * r, y - Math.cos(a) * r]], 1, 'rgba(43,18,48,.3)', 3); }
  [.33, .66].forEach(q => k.circle(c, x, y, r * q, null, 'rgba(43,18,48,.3)', 3)); c.restore();
};
const h_label = (c, k, s, x, y, size, col, p = 1, maxW = 500) => { if (p <= 0) return; k.at(c, x, y, Math.max(0, k.back(k.clamp(p))), 0, () => { k.text(c, s, 4, 6, size, 'rgba(16,4,20,.6)', { maxW }); k.text(c, s, 0, 0, size, col, { maxW }); }); };
const h_rocks = (c, k, x, y, s) => k.at(c, x, y, s, 0, () => {
  h_poly(c, k, [[-190, 70], [-150, -70], [-118, -40], [-84, -170], [-40, -96], [-10, -130], [30, -30], [66, -52], [104, 70]], h_P.plum, 1.2);
  h_poly(c, k, [[-150, -70], [-118, -40], [-84, -170], [-76, -40], [-110, 40], [-170, 40]], h_P.p3); h_poly(c, k, [[-10, -130], [0, -30], [-30, 50], [-44, -40]], h_P.p3); h_poly(c, k, [[66, -52], [62, 20], [36, 50], [40, -34]], h_P.p3);
});
const h_street = (c, k, ph, ballY, o = {}) => {
  const p = o.part || 0, sw = Math.sin(ph * .7) * 6;
  h_sky(c, k, ph, 540, 760); h_cloud(c, k, 190 + ph * 7 - p * 300, 560, .8, '#5A2753'); h_cloud(c, k, 900 - ph * 6 + p * 300, 650, .9, '#5A2753');
  if (p > .001 && o.behind) o.behind();
  h_shift(c, -p * 860 + sw * .3, 0, () => h_skyline(c, k, -260, 550, 1180, '#5C2853', 3, 240, 480, '#8F5063'));
  h_shift(c, p * 860 + sw * .3, 0, () => h_skyline(c, k, 540, 1340, 1180, '#5C2853', 9, 240, 480, '#8F5063'));
  h_shift(c, -p * 960 - sw * .6, 0, () => h_skyline(c, k, -260, 350, 1230, h_P.p3, 5, 260, 500, h_P.bD));
  h_shift(c, p * 960 - sw * .6, 0, () => h_skyline(c, k, 735, 1340, 1230, h_P.p3, 14, 260, 500, h_P.bD));
  h_shift(c, 0, p * 1250, () => {
    h_halo(c, k, 540, ballY, 215); h_mast(c, k, 540, 478, 970, 24); h_city(c, k, 540, 960, 270, h_P.mul, h_P.m2);
    h_ball(c, k, 540, ballY, 100, 'brass', (ballY - 600) * .003, ph);
  });
  h_shift(c, -p * 1000 - sw, 0, () => h_skyline(c, k, -260, 130, 1300, h_P.p2, 21, 430, 640, h_P.brass));
  h_shift(c, p * 1000 - sw, 0, () => h_skyline(c, k, 950, 1340, 1300, h_P.p2, 26, 430, 640, h_P.brass));
  h_shift(c, 0, p * 1000, () => h_crowd(c, k, ph, 1190, h_P.plum, '#42193F', 0, o.hop || 0));
};

window.SCENES = [
  // 1. backwards ball, buildings part, ship
  (c, t, d, k) => {
    let y = 600 + 135 * k.prog(t, 0, 1.85, k.out);
    if (t > 1.75 && t < 2.5) y += Math.sin(t * 62) * 6 * h_bump(k, t, 1.75, .75);
    y += 16 * k.prog(t, 2.25, 2.48) - 171 * k.prog(t, 2.48, 3.2, k.back);
    const p = k.prog(t, 3.35, 4.6);
    h_cam(c, k, 1 + .04 * k.prog(t, 0, d, k.linear), 0, 0, () => h_street(c, k, t, y, {
      part: p, hop: h_bump(k, t, 2.55, .6), behind: () => {
        h_blob(c, k, 540, 800, 330, 12, .03, h_P.bD, 1); h_blob(c, k, 530, 790, 296, 13, .03, h_P.brass);
        h_sea(c, k, t, 1050);
        h_ship(c, k, 520, k.lerp(1400, 1130, k.prog(t, 3.5, 4.65, k.back)), 1.12, Math.sin(t * 1.9) * .055, 'plum', t);
        h_wave(c, k, 1150, h_P.p3, Math.sin(t * .9) * 40, 18, 125, h_P.mul); h_wave(c, k, 1215, h_P.p2, -Math.sin(t * .8) * 44, 18, 140, h_P.p3); h_floor(c, k, t);
      }
    }));
    h_label(c, k, 'The ball drop', 540, 293, 98, h_P.cream, 1, 860);
    k.at(c, 540, 390, 1 + .07 * h_bump(k, t, 2.55, .5), 0, () => h_label(c, k, 'is backwards', 0, 0, 98, h_P.coral, 1, 860));
    h_close(c, k, t, d);
  },
  // 2. party ball becomes a time ball
  (c, t, d, k) => {
    const z = k.prog(t, 2.6, 3.4), front = k.lerp(-520, 1660, k.prog(t, 2.4, 3.45));
    const old = () => {
      h_sky(c, k, t, 540, 640); h_skyline(c, k, -260, 1340, 1180, h_P.p3, 31, 200, 520, h_P.bD); h_confetti(c, k, t + 2, 46);
      h_poly(c, k, [[-200, 2200], [-200, 1120], [250, 1116], [252, 1062], [830, 1060], [832, 1118], [1280, 1120], [1280, 2200]], h_P.plum, 1, 1);
      c.fillStyle = h_P.mul; c.fillRect(240, 1060, 602, 16); c.fillStyle = h_P.p3; c.fillRect(-200, 1118, 440, 13); c.fillRect(842, 1118, 440, 13);
      for (let i = 0; i < 7; i++) k.circle(c, 290 + i * 84, 1100, 11, (Math.floor(t * 4) + i) % 2 ? h_P.bL : h_P.bD);
      [[150, 1.3, -1.15], [930, 1.75, -2]].forEach((q, i) => { k.at(c, q[0], 1130, 1 + .3 * h_bump(k, t, q[1] - .1, .3), q[2] + Math.PI / 2, () => { h_poly(c, k, [[-16, 90], [16, 90], [50, -40], [-50, -40]], h_P.brass, .8); h_poly(c, k, [[-28, 40], [28, 40], [36, 10], [-36, 10]], h_P.coral); }); h_pop(c, k, q[0], 1080, t - q[1], q[2], 24); });
    };
    const nu = () => {
      h_sky(c, k, t, 540, 660, 1); h_blob(c, k, 540, 660, 330, 12, .03, h_P.bD, 1); h_blob(c, k, 532, 652, 300, 13, .03, h_P.brass);
      h_cloud(c, k, 150 + t * 14, 500, .9, h_P.mul); h_cloud(c, k, 960 - t * 10, 740, .8, h_P.mul); h_sea(c, k, t, 1090);
      h_tower(c, k, 540, 1056, 380, 1420);
    };
    if (t <= 2.4) old(); else if (t >= 3.45) nu(); else {
      c.save(); c.beginPath(); c.rect(front, 0, 2600, 1920); c.clip(); old(); c.restore();
      c.save(); c.beginPath(); c.rect(-1000, 0, front + 1000, 1920); c.clip(); nu(); c.restore();
      [[-90, h_P.m2, 0], [0, h_P.mul, 60], [80, h_P.p3, 150]].forEach(q => {
        const x = front + q[0], y = q[2]; h_paper(c, k, q[1], () => { c.moveTo(x - 430, 2200); c.quadraticCurveTo(x - 300, 760 + y, x - 50, 280 + y); c.quadraticCurveTo(x + 90, 130 + y, x + 260, 300 + y); c.quadraticCurveTo(x + 90, 270 + y, x + 110, 560 + y); c.quadraticCurveTo(x + 150, 1200, x + 430, 2200); }, 1.4);
        for (let i = 0; i < 5; i++) k.circle(c, x + 20 + i * 52, 215 + y + Math.abs(i - 1.4) * 22, 34 - i * 3, h_P.m3);
      });
    }
    const f = k.prog(t, 2.85, 3.45), sx = Math.max(.03, Math.abs(Math.cos(f * Math.PI))), r = k.lerp(255, 158, z), dt = Math.max(0, t - 3.55);
    let y = k.lerp(610 + t * 26, 530, z);
    if (t > 3.55) { y = Math.min(890, 530 + 760 * dt * dt); if (t > 4.24) y -= 16 * h_bump(k, t, 4.24, .28); }
    y -= 250 * k.prog(t, 5.0, 6.8, k.linear);
    h_mast(c, k, 540, k.lerp(-60, 350, z), 1064, k.lerp(44, 26, z), t > 3.2);
    c.save(); c.translate(540, y); c.scale(sx, 1); h_ball(c, k, 0, 0, r, f < .5 ? 'brass' : 'dark', t * .12, t); c.restore();
    if (t > 3.3) {
      const a = k.prog(t, 4.25, 5.0, k.back), b = k.prog(t, 4.85, 5.6, k.back), q = k.prog(t, 3.3, 4);
      h_ship(c, k, 235, 1560 - 340 * a, .66, Math.sin(t * 1.7) * .04, 'plum', t); h_ship(c, k, 850, 1560 - 325 * b, .56, Math.sin(t * 1.9 + 2) * .045, 'plum', t, 1);
      h_shift(c, 0, 700 * (1 - q), () => { h_wave(c, k, 1225, h_P.p2, Math.sin(t) * 40, 18, 130, h_P.mul); h_floor(c, k, t); });
    }
    h_label(c, k, 'TIME BALL', 540, 272, 72, h_P.cream, k.prog(t, 4.5, 4.9, k.linear));
    h_open(c, k, t); h_close(c, k, t, d);
  },
  // 3. sextant and chronometer make a longitude
  (c, t, d, k) => {
    const out = k.prog(t, 4.7, 5.6), R = 305, cx = 540, cy = 745, sp = t / d;
    const sx = k.lerp(90, 440, sp), sy = 470 - Math.sin(k.lerp(.35, 1.9, sp)) * 145;
    h_sky(c, k, t, 230, 560, 1);
    h_shift(c, -out * 90, 0, () => {
      k.path(c, [[20, 480], [120, 380], [270, 325], [420, 345], [520, 410]], 1, 'rgba(232,188,116,.35)', 6, true);
      h_cloud(c, k, 330 + t * 9, 640, .7, h_P.mul); h_sea(c, k, t, 960);
      h_sun(c, k, sx, sy, 54 * (1 + .18 * h_bump(k, t, 5.6, .7)), t);
      const up = k.prog(t, .15, 1.2, k.back), hx = 350, hy = k.lerp(1090, 872, up);
      const p = k.prog(t, 1.7, 2.35, k.out); if (p > 0) { k.path(c, [[hx + 22, hy - 24], [sx, sy + 62]], p, 'rgba(191,240,220,.3)', 22); k.path(c, [[hx + 22, hy - 24], [sx, sy + 62]], p, h_P.mint, 8); if (p >= 1) h_lamp(c, k, sx, sy + 62, 24 + Math.sin(t * 5) * 4); }
      h_man(c, k, 215, 880, 2.35, Math.sin(t * 1.2) * .02 - .03 * up, h_P.plum, 'sailor', h_P.brass, h_P.cream);
      k.path(c, [[290, 1090], [385, 1040], [hx, hy + 30]], 1, h_P.p2, 46);
      k.at(c, hx, hy, 1.15, -.25 * up, () => { h_paper(c, k, h_P.brass, () => { c.moveTo(0, -70); c.lineTo(66, 44); c.quadraticCurveTo(0, 84, -66, 44); }, .8); h_paper(c, k, h_P.p2, () => { c.moveTo(0, -36); c.lineTo(38, 36); c.quadraticCurveTo(0, 56, -38, 36); }, 0); h_hand(c, k, 0, -50, Math.PI + Math.sin(t * 1.3) * .3, 112, 11, h_P.bL); c.fillStyle = h_P.bD; c.fillRect(-58, -34, 62, 18); });
    });
    h_shift(c, out * 100, 0, () => {
      h_poly(c, k, [[566, -50], [548, 500], [560, 900], [544, 2200], [1400, 2200], [1400, -50]], h_P.p2, 1.6);
      for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? '#43204A' : '#3F1B44'; c.fillRect(572 + i * 128, -20, 118, 1400); }
      k.circle(c, 800, 420, 116, h_P.bD); k.circle(c, 800, 420, 94, h_P.mul); c.save(); c.beginPath(); c.arc(800, 420, 94, 0, k.TAU); c.clip(); c.fillStyle = h_P.m3; c.fillRect(690, 430 + Math.sin(t * 1.4) * 12, 220, 120); c.restore();
      const li = k.prog(t, .5, 1.5, k.back), em = 1 + .07 * h_bump(k, t, 6.6, .6);
      k.at(c, 800, 960, em, 0, () => {
        h_poly(c, k, [[-190, -110], [-176, -110 - 190 * li], [176, -110 - 190 * li], [190, -110]], h_P.bD, 1); h_poly(c, k, [[-160, -118], [-150, -110 - 166 * li], [150, -110 - 166 * li], [160, -118]], h_P.mul);
        h_poly(c, k, [[-200, -112], [200, -110], [192, 190], [-192, 192]], h_P.brass, 1.2); h_poly(c, k, [[-172, -86], [172, -86], [164, 162], [-164, 162]], '#4A2338'); 
        const g = Math.sin(t * 1.6) * .1; k.at(c, 0, 38, 1, g, () => { k.circle(c, 0, 0, 130, null, h_P.bL, 11); k.circle(c, -130, 0, 13, h_P.bL); k.circle(c, 130, 0, 13, h_P.bL); });
        k.at(c, 0, 38, 1, -g * .6, () => h_clock(c, k, 0, 0, 112, { n: 24, a: t < 4.1 ? .55 : null, b: Math.floor(t * 2) / 60 * k.TAU + .03 * Math.sin(t * 40) * Math.exp(-(t * 2 % 1) * 9), cb: h_P.cD }));
        c.fillStyle = h_P.bL; c.fillRect(-26, 170, 52, 16);
      });
    });
    h_floor(c, k, t);
    const L = k.prog(t, 4.05, 5.1), D = k.prog(t, 4.6, 5.4, k.back), wd = k.prog(t, 5.7, 7.2) * Math.PI / 3, G = k.prog(t, 7.15, 7.9);
    if (D > 0) {
      const r = Math.max(1, R * D); h_clock(c, k, cx, cy, r, { n: 24 });
      if (G > 0) k.alpha(c, G, () => h_polar(c, k, cx, cy, r * .86));
      if (wd > .01) { const w = r * (.72 + .14 * G); c.fillStyle = 'rgba(191,240,220,.72)'; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, w, -Math.PI / 2 - wd, -Math.PI / 2); c.closePath(); c.fill(); if (G > 0) { [.4, .7].forEach(q => { c.strokeStyle = 'rgba(43,18,48,' + (.35 * G) + ')'; c.lineWidth = 4; c.beginPath(); c.arc(cx, cy, w * q, -Math.PI / 2 - wd, -Math.PI / 2); c.stroke(); }); } }
    }
    if (L > 0) {
      const ar = Math.sin(L * Math.PI) * 130, len = k.lerp(100, 246, L);
      h_hand(c, k, k.lerp(900, cx, L), k.lerp(998, cy, L) - ar, k.lerp(.55, k.TAU, L), len, 26, h_P.plum);
      h_hand(c, k, k.lerp(260, cx, L), k.lerp(872, cy, L) - ar, k.lerp(-1.2, 0, L) - wd, len * .97, 24, h_P.brass);
      if (L > .95) k.circle(c, cx, cy, 19, h_P.bL);
    }
    h_label(c, k, 'LONGITUDE', 540, 1150, 74, h_P.mint, k.prog(t, 7.45, 7.85, k.linear));
    h_open(c, k, t); h_close(c, k, t, d);
  },
  // 4. four seconds is one nautical mile
  (c, t, d, k) => {
    const z = k.prog(t, 1.65, 2.6), T = [5.0, 5.6, 6.2, 6.8];
    if (z < 1) {
      h_sky(c, k, t, 540, 760);
      h_cam(c, k, 1 + z * 1.6, 0, 0, () => {
        const l0 = 50 - t * 35; h_star(c, k, 900, 330, 5, 0, 0, 0, h_P.brass); h_blob(c, k, 905 + t * 6, 345, 62, 7, .06, h_P.brass, 1); k.circle(c, 893 + t * 6, 334, 42, h_P.bL);
        k.circle(c, 540, 760, 436, 'rgba(163,92,131,.25)'); h_globe(c, k, 540, 760, 395, l0);
        const q = h_proj(-23, 0, l0); if (q[2] > 0) h_lamp(c, k, 540 + q[0] * 395, 760 + q[1] * 395, 34 + Math.sin(t * 6) * 5);
        h_cloud(c, k, 200 + t * 30, 1130, .9, h_P.p3); h_cloud(c, k, 900 - t * 24, 1080, .7, h_P.p3);
      });
    }
    if (z > 0) {
      c.save(); c.beginPath(); c.arc(540, 760, 1400 * z * z, 0, k.TAU); c.clip();
      k.bg(c, h_P.mul, h_P.p3);
      h_cam(c, k, k.lerp(.86, 1, k.prog(t, 1.65, 3, k.out)) + .03 * k.prog(t, 3, d, k.linear), 0, 0, () => {
        const S = Math.sin(t * .5) * 7;
        h_blob(c, k, 90 + S, 860, 520, 41, .12, '#7A3867', 1); h_blob(c, k, 60 + S, 870, 380, 42, .14, h_P.m2, 1); h_blob(c, k, 40 + S, 880, 260, 43, .16, h_P.m3, 1);
        h_blob(c, k, 1130 - S, 340, 260, 44, .14, '#7A3867', 1); h_blob(c, k, 1150 - S, 330, 170, 45, .16, h_P.m2, 1);
        for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(244,221,180,.13)'; c.fillRect(-60 + i * 230, -100, 4, 2200); c.fillRect(-200, 160 + i * 230, 1500, 4); }
        for (let i = 0; i < 24; i++) { c.fillStyle = h_P.brass; c.fillRect(-60 + i * 52, 1010, 32, 9); }
        for (let i = 0; i < 7; i++) { const x = 130 + ((i * 163 + t * 14) % 900), y = 620 + (i * 211 % 560); k.path(c, [[x, y], [x + 20, y + 10], [x + 40, y], [x + 60, y + 10], [x + 80, y]], 1, 'rgba(244,221,180,.2)', 5, true); }
        [[650, 1140], [930, 1140]].forEach((q, i) => { const b = Math.sin(t * 2 + i) * .1; k.at(c, q[0], q[1], 1, b, () => { h_poly(c, k, [[-20, 20], [20, 20], [8, -44], [-8, -44]], h_P.brass, .7); k.circle(c, 0, -52, 10, h_P.mint); }); });
        let n = 0, x = 815; T.forEach(a => { const p = k.prog(t, a, a + .32, k.back); n += t >= a ? 1 : 0; x -= 108 * p; });
        const y = 970, hit = t > 6.95 ? Math.exp(-(t - 6.95) * 4) * Math.sin((t - 6.95) * 34) : 0, tip = k.prog(t, 7.75, 9.1);
        h_rocks(c, k, 128 + hit * 5, 985, 1.02);
        const g = k.prog(t, 4.2, 4.6); h_lamp(c, k, 815, 1070, 30 + 10 * h_bump(k, t, 4.2, .8) + Math.sin(t * 3) * 3);
        h_ship(c, k, 815, y + Math.sin(t * 1.7) * 6, .44, Math.sin(t * 1.5) * .03, 'mint', t, 1);
        if (g > 0) k.alpha(c, .35 + .65 * k.prog(t, 5, 5.4), () => k.alpha(c, g, () => h_ship(c, k, x + hit * 7 + tip * 6, y + Math.sin(t * 1.7) * 6 * (1 - tip) + tip * 22, .44, -.24 * tip + hit * .03 + Math.sin(t * 1.5) * .025, 'coral', t, 1)));
        for (let i = 0; i <= n; i++) if (g > 0) k.circle(c, 815 - i * 108, 1070, i ? 11 : 0, h_P.coral);
        const m = k.prog(t, 6.95, 7.5, k.out); if (m > 0) { k.path(c, [[815, 1105], [815, 1125], [383, 1125], [383, 1105]], m, h_P.cream, 8); }
        for (let i = 0; i < 9; i++) if (t > 6.9) { const u = t - 6.9 - (i % 3) * .3, q = u > 0 ? u % 1.1 : -1; if (q > 0) k.circle(c, 220 + (k.rand(i + 5) - .4) * 150 * q, 960 - 230 * q + 330 * q * q, 13 * (1 - q / 1.1), h_P.cream); }
        const cp = k.prog(t, 2.2, 2.75, k.back); if (cp > 0) {
          const sh = Math.sin(t * 50) * .05 * h_bump(k, t, 2.7, .6);
          k.at(c, 440, 450, Math.max(.01, cp) * (1 + .05 * T.reduce((a, b) => a + h_bump(k, t, b, .3), 0)), sh, () => { h_poly(c, k, [[-24, -190], [24, -190], [20, -140], [-20, -140]], h_P.bD); let a = 0; T.forEach(b => a += k.prog(t, b, b + .16, k.back) * k.TAU / 60); h_clock(c, k, 0, 0, 160, { n: 60 }); c.fillStyle = 'rgba(255,122,102,.55)'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 128, -Math.PI / 2, -Math.PI / 2 + a); c.closePath(); c.fill(); h_hand(c, k, 0, 0, 0, 122, 13, '#5E9C8A'); h_hand(c, k, 0, 0, a, 126, 13, h_P.cD); k.circle(c, 0, 0, 14, h_P.brass); });
        }
        if (n > 0) h_label(c, k, '+' + n + ' s', 725, 450, 104, h_P.coral, k.clamp((t - T[n - 1]) / .25 + .5), 260);
      });
      h_floor(c, k, t); c.restore();
    }
    h_open(c, k, t); h_close(c, k, t, d);
  },
  // 5. sound crawls, light snaps
  (c, t, d, k) => {
    h_sky(c, k, t, 620, 640);
    const lit = t >= 7.5, gx = 318, gy = 668, sx = 800, dt = t - 3.3;
    h_blob(c, k, 860, 640, 120, 15, .04, h_P.bD, .8); k.circle(c, 852, 632, 98, h_P.brass);
    h_cloud(c, k, 660 + t * 12, 720, .8, '#5A2753'); h_cloud(c, k, 330 - t * 7, 560, .7, '#5A2753');
    h_poly(c, k, [[-200, 2200], [-200, 960], [40, 930], [330, 990], [520, 1070], [760, 1050], [1000, 1010], [1290, 960], [1290, 2200]], h_P.p3, 1, 1);
    h_sea(c, k, t, 1075);
    h_poly(c, k, [[-200, 2200], [-200, 1080], [60, 1050], [330, 1075], [400, 1190], [440, 2200]], h_P.p2, 1.2);
    h_mast(c, k, 170, 440, 720, 18, 1); h_ball(c, k, 170, 640, 52, 'dark', 0, t);
    h_tower(c, k, 180, 700, 250, 1140); c.fillStyle = h_P.plum; c.beginPath(); c.roundRect(130, 800, 70, 110, [35, 35, 0, 0]); c.fill(); k.circle(c, 165, 850, 24, lit ? h_P.mint : h_P.bD);
    const rec = dt > 0 ? Math.exp(-dt * 5) * 34 : 0, aim = k.prog(t, 2.3, 3.0, k.back);
    k.at(c, 250 - rec, 690, 1, .2 * (1 - aim) - .06, () => { h_poly(c, k, [[-52, -22], [70, -15], [74, 13], [-52, 20]], h_P.brass, .8); h_poly(c, k, [[-52, 0], [74, 0], [74, 13], [-52, 20]], h_P.bD); k.circle(c, -22, 24, 22, h_P.deep); k.circle(c, -22, 24, 9, h_P.brass); });
    if (dt > 0 && dt < 1.5) for (let i = 0; i < 6; i++) { const q = k.clamp(dt / 1.5); k.alpha(c, 1 - q, () => k.circle(c, gx + 20 + i * 22 * k.out(q) * 1.6, gy - 24 * q * (i % 3) - 16 * Math.sin(i * 2), (14 + i * 5) * k.out(k.clamp(q * 4)), i % 2 ? h_P.m3 : h_P.cream)); }
    if (dt >= 0) h_burst(c, k, gx + 8, gy, dt * 2, 80, h_P.coral);
    const D = 500, gone = 1 - k.prog(t, 6.65, 7.0), jol = t > 6.2 ? Math.exp(-(t - 6.2) * 4) * Math.sin((t - 6.2) * 26) : 0;
    h_ship(c, k, sx, 1150 + Math.sin(t * 1.6) * 7, .64, Math.sin(t * 1.4) * .03 + jol * .05, 'plum', t, 1, 1);
    const cr = k.prog(t, 1.2, 1.7, k.back); [-60, 30, 110].forEach((q, i) => h_man(c, k, sx + q, 1100 - 30 * cr + Math.sin(t * 1.6) * 7 - 14 * h_bump(k, t, 1.2 + i * .15, .4) - 14 * h_bump(k, t, 7.55 + i * .1, .4), .5, 0, h_P.p3, 'sailor', h_P.brass, h_P.cream));
    h_ship(c, k, 2400, 1150, .01, 0, 'plum', t);
    k.path(c, [[1000, 1090], [1040, 1190], [1060, 1300]], 1, h_P.bD, 7, true);
    if (dt > 0 && gone > 0) for (let i = 0; i < 5; i++) {
      const u = dt - i * .3; if (u <= 0) continue; const r = Math.min(D + 60, u / 2.9 * D), a = gone * (1 - i * .16) * (r > D ? k.clamp(1 - (r - D) / 60) : 1);
      c.save(); c.globalAlpha = k.clamp(a); c.strokeStyle = i % 2 ? h_P.cL : h_P.coral; c.lineWidth = 17 - i * 2; c.lineCap = 'round'; c.beginPath(); c.arc(gx, gy, Math.max(0, r), -.2, .82); c.stroke(); c.restore();
    }
    h_wave(c, k, 1185, h_P.mul, Math.sin(t * .8 + 1) * 36, 17, 120, h_P.m2); h_wave(c, k, 1235, h_P.p3, -Math.sin(t * .8) * 36, 17, 130, h_P.mul); h_floor(c, k, t);
    if (lit) {
      const ex = 795, ey = 862, f = 1 + .5 * Math.exp(-(t - 7.5) * 4);
      h_poly(c, k, [[165, 838], [165, 862], [ex + 6, ey + 74 * f], [ex + 6, ey - 74 * f]], 'rgba(191,240,220,.28)'); h_poly(c, k, [[165, 844], [165, 856], [ex, ey + 30 * f], [ex, ey - 30 * f]], 'rgba(191,240,220,.5)'); k.path(c, [[165, 850], [ex, ey]], 1, h_P.mint, 11);
      h_lamp(c, k, 165, 850, 62 + Math.sin(t * 4) * 4); h_lamp(c, k, ex, ey, 74 * f); h_burst(c, k, ex, ey, t - 7.5, 150);
    }
    const cp = k.prog(t, 1.1, 1.6, k.back); if (cp > 0) {
      const wob = Math.sin(t * 4.2) * 1.1 * (1 - k.prog(t, 2.0, 3.0)); let a = wob; [4.3, 5.3, 6.18].forEach(b => a += k.prog(t, b, b + .15, k.back) * k.TAU / 12); a -= k.prog(t, 6.65, 7.25) * k.TAU / 4; a += k.prog(t, 8.5, 8.65, k.back) * k.TAU / 12;
      k.at(c, 470, 410, Math.max(.01, cp) * (1 + .06 * (h_bump(k, t, 4.3, .3) + h_bump(k, t, 5.3, .3) + h_bump(k, t, 6.18, .3))), 0, () => { h_poly(c, k, [[-20, -172], [20, -172], [16, -130], [-16, -130]], h_P.bD); h_clock(c, k, 0, 0, 142, { b: a, cb: t > 3.2 && t < 7 ? h_P.cD : h_P.mul }); });
    }
    if (t > 6.2 && t < 7.1) h_label(c, k, '2.9 s', 760, 410, 88, h_P.coral, k.clamp((t - 6.2) / .3) * (1 - k.prog(t, 6.9, 7.1)), 270);
    if (t > 7.7) h_label(c, k, '0.000003 s', 780, 410, 66, h_P.mint, k.prog(t, 7.7, 8.05, k.linear), 310);
    h_open(c, k, t); h_close(c, k, t, d);
  },
  // 6. Greenwich
  (c, t, d, k) => {
    const s = k.prog(t, 7.6, 8.45), cl = k.prog(t, 1.75, 5.6, k.linear), rel = 6.6;
    let y = 600 - 215 * (cl + .008 * Math.sin(cl * 75) * (cl < 1 ? 1 : 0)); if (t > 6.3 && t < rel) y += Math.sin(t * 70) * 3;
    if (t >= rel) { y = Math.min(600, 385 + 700 * (t - rel) * (t - rel)); y -= 13 * h_bump(k, t, rel + .555, .24); }
    h_sky(c, k, t, k.lerp(540, 430, s), 560, 1);
    h_cloud(c, k, 200 + t * 13, 650, .9, h_P.mul); h_cloud(c, k, 960 - t * 9, 470, .8, h_P.mul);
    if (s > 0) {
      const mx = 430, x = 160 + (t - 8.2) * 120 - (1 - s) * 320, sy = 430 + Math.pow((x - mx) / 270, 2) * 70, on = k.prog(t, 10.3, 10.5);
      const lp = k.prog(t, 8.5, 9.2, k.out); for (let i = 0; i < 15; i++) if (i / 15 < lp) { c.fillStyle = on > .5 ? h_P.mint : h_P.bL; c.fillRect(mx - 4, 262 + i * 29, 8, 18); }
      h_sun(c, k, x, sy, 66, t); if (on > 0) { c.fillStyle = h_P.mint; c.fillRect(mx - 5, 262, 10, 425 * on); h_burst(c, k, mx, 430, t - 10.42, 170); }
    }
    h_poly(c, k, [[-200, 2200], [-200, 1010], [80, 960], [330, 905], [560, 890], [800, 905], [1010, 970], [1290, 1040], [1290, 2200]], h_P.p3, 1.2, 1);
    for (let i = 0; i < 9; i++) h_blob(c, k, 40 + i * 128, 1000 + (i % 3) * 22 - Math.sin(i / 8 * Math.PI) * 55, 46, 50 + i, .2, i % 2 ? '#5C2853' : '#54244F', .7);
    h_shift(c, 230 * s, 0, () => {
      h_poly(c, k, [[130, 940], [132, 806], [410, 806], [410, 940]], h_P.mul, 1); c.fillStyle = h_P.m2; c.fillRect(122, 800, 296, 13);
      h_paper(c, k, h_P.m2, () => { c.moveTo(150, 802); c.arc(270, 802, 120, Math.PI, 0); c.closePath(); }, 1); h_paper(c, k, h_P.m3, () => { c.moveTo(150, 802); c.arc(270, 802, 120, Math.PI, Math.PI * 1.45); c.lineTo(240, 802); }, 0); h_poly(c, k, [[262, 800], [286, 800], [300, 690], [278, 684]], h_P.plum);
      for (let i = 0; i < 4; i++) { c.fillStyle = h_P.brass; c.beginPath(); c.roundRect(158 + i * 60, 846, 28, 60, [14, 14, 0, 0]); c.fill(); }
      h_halo(c, k, 540, y, 160, '255,168,150', .08); h_mast(c, k, 540, 288, 690, 20, 1);
      h_tower(c, k, 540, 680, 300, 960); h_poly(c, k, [[424, 748], [656, 745], [660, 922], [420, 924]], h_P.deep, .6); h_poly(c, k, [[432, 756], [648, 754], [652, 914], [428, 916]], '#4A2338');
      c.fillStyle = h_P.bL; c.fillRect(537, 756, 6, 60);
      const an = cl * 34 - (t > rel ? Math.min(1, (t - rel) * 1.8) * 34 : 0);
      h_man(c, k, 470, 806 + Math.sin(an) * 6, .66, .12, h_P.mul, 'flat', h_P.brass, h_P.m2);
      k.at(c, 570, 850, 1, an, () => { h_star(c, k, 0, 0, 12, 54, 45, 0, h_P.brass, .6); k.circle(c, 0, 0, 34, h_P.bD); for (let i = 0; i < 4; i++) k.at(c, 0, 0, 1, i * Math.PI / 2, () => { c.fillStyle = h_P.bL; c.fillRect(-4, -42, 8, 42); }); k.circle(c, 0, 0, 10, h_P.cream); k.circle(c, 0, -46, 10, h_P.coral); });
      k.path(c, [[500, 856], [540, 872], [570 + Math.sin(an) * 46, 850 - Math.cos(an) * 46]], 1, h_P.mul, 17);
      c.fillStyle = h_P.bL; c.fillRect(498, 902, 140, 9);
      h_ball(c, k, 540, y, 74, 'coral', 0, t);
    });
    h_shift(c, 0, 420 * k.prog(t, 8.0, 8.7), () => {
      h_sea(c, k, t, 1130);
      [[185, 0], [540, .5], [880, 1]].forEach((q, i) => {
        const a = k.prog(t, .4 + i * .3, 1.1 + i * .3, k.back), bob = Math.sin(t * 1.6 + i * 2) * 6; h_ship(c, k, q[0], 1450 - 215 * a + bob, .3, Math.sin(t * 1.5 + i) * .04, 'plum', t, i === 2);
        const cp = k.prog(t, 3.5 + i * .35, 4 + i * .35, k.back); if (cp > 0) { let T = 12.78 + i * .06 + (t - 3.5) * .01; T = k.lerp(T, 13, k.prog(t, rel, rel + .16, k.back)); T -= k.prog(t, 7.55, 8.2); h_burst(c, k, q[0], 1030 + bob, t - rel, 125); h_clock(c, k, q[0], 1030 + bob, 70 * Math.max(.01, cp) * (1 + .14 * h_bump(k, t, rel, .3)), { a: T / 12 * k.TAU, b: T * k.TAU }); }
      });
      h_wave(c, k, 1240, h_P.p2, Math.sin(t * .9) * 36, 16, 120, h_P.mul);
    });
    if (s > 0) {
      const u = k.prog(t, 8.1, 8.9, k.back), px = 320, py = 960;
      h_shift(c, 0, 700 * (1 - u), () => {
        h_poly(c, k, [[-200, 2200], [-200, 1180], [120, 1150], [420, 1170], [760, 1230], [1290, 1270], [1290, 2200]], h_P.p2, 1.2, 1);
        [[-70, 230], [20, 240], [90, 225]].forEach(q => k.path(c, [[px + 24, py - 60], [px + 24 + q[0], py + q[1]]], 1, h_P.bD, 15));
        h_man(c, k, 215, 985, 1.9, .1 + Math.sin(t) * .015, h_P.plum, 'top', h_P.brass);
        k.at(c, px, py, 1, Math.atan2(430 - px, py - 430), () => { h_poly(c, k, [[-22, 70], [22, 70], [27, -120], [-27, -120]], h_P.bD, 1); h_poly(c, k, [[-32, -110], [32, -110], [38, -262], [-38, -262]], h_P.brass, 1); h_poly(c, k, [[4, -110], [32, -110], [38, -262], [6, -262]], h_P.bD); c.fillStyle = h_P.bL; c.fillRect(-42, -274, 84, 17); c.fillRect(-28, 60, 56, 14); });
        k.path(c, [[290, 1160], [370, 1100], [322, 1010]], 1, h_P.p3, 36);
      });
    }
    h_floor(c, k, t); h_open(c, k, t); h_close(c, k, t, d);
  },
  // 7. radio, then 1907
  (c, t, d, k) => {
    const q = k.prog(t, 2.35, 3.4); h_sky(c, k, t, k.lerp(330, 540, q), k.lerp(560, 640, q));
    if (q < 1) {
      h_shift(c, -900 * q, 0, () => h_poly(c, k, [[-200, 2200], [-200, 980], [120, 900], [420, 990], [700, 920], [1000, 960], [1600, 900], [2200, 1000], [2200, 2200]], h_P.p3, 1, 1));
      h_shift(c, -1250 * q, 0, () => {
        for (let i = 0; i < 6; i++) { const r = ((t + .8) * 270 + i * 150) % 900; c.save(); c.globalAlpha = k.clamp(1 - r / 900) * .9; c.strokeStyle = h_P.mint; c.lineWidth = 15; c.lineCap = 'round'; c.beginPath(); c.arc(290, 440, r + 26, -.75, .62); c.stroke(); c.beginPath(); c.arc(290, 440, r + 26, Math.PI - .5, Math.PI + .7); c.stroke(); c.restore(); }
        h_sea(c, k, t, 1130);
        [[520, 960], [660, 890], [800, 970], [930, 905]].forEach((p, i) => {
          const off = k.prog(t, .75 + i * .45, 1.2 + i * .45, x => x * x), by = p[1] - 128 + 82 * off;
          h_poly(c, k, [[p[0] - 110, 1250], [p[0] - 70, p[1] + 170], [p[0] + 70, p[1] + 165], [p[0] + 120, 1250]], h_P.p2, 1); h_mast(c, k, p[0], p[1] - 190, p[1] + 10, 13); h_tower(c, k, p[0], p[1], 104, p[1] + 210);
          if (off < 1) k.alpha(c, 1 - off, () => h_halo(c, k, p[0], by, 78, '255,122,102', .14)); h_ball(c, k, p[0], by, 43, 'dark', 0, t); if (off < 1) k.alpha(c, 1 - off, () => h_ball(c, k, p[0], by, 43, 'coral', 0, t));
        });
        h_poly(c, k, [[-200, 2200], [-200, 1120], [120, 1090], [440, 1110], [560, 1260], [600, 2200]], h_P.p2, 1.2);
        k.path(c, [[190, 1110], [290, 440], [390, 1110]], 1, h_P.brass, 17);
        for (let i = 0; i < 7; i++) { const a = i / 7, b = (i + 1) / 7, f = u => [100 * u, 440 + 670 * u], A = f(a + .02), B = f(b); k.path(c, [[290 - A[0], A[1]], [290 + B[0], B[1]], [290 - B[0], B[1]], [290 + A[0], A[1]]], 1, i % 2 ? h_P.brass : h_P.bD, 9); }
        h_lamp(c, k, 290, 440, 52 + Math.sin(t * 9) * 9);
      });
    }
    if (q > 0) {
      const o = 1 - q, hop = h_bump(k, t, 4.7, .5) * .6 + h_bump(k, t, 6.65, .6), y = k.lerp(440, 668, k.prog(t, 4.0, d + .3, k.linear)), lit = k.prog(t, 3.3, 4.0, k.linear);
      h_shift(c, 1300 * o, 0, () => { h_cloud(c, k, 230 + t * 9, 540, .8, '#5A2753'); h_skyline(c, k, -260, 1340, 1200, '#5C2853', 47, 150, 330, '#8F5063'); });
      h_shift(c, 1500 * o, 0, () => { h_skyline(c, k, -260, 390, 1230, h_P.p3, 52, 160, 330, h_P.bD); h_skyline(c, k, 700, 1340, 1230, h_P.p3, 58, 160, 330, h_P.bD); });
      h_shift(c, 1700 * o, 0, () => {
        k.circle(c, 540, y, 190, 'rgba(191,240,220,' + (.1 * lit) + ')'); k.circle(c, 540, y, 150, 'rgba(191,240,220,' + (.14 * lit) + ')');
        h_mast(c, k, 540, 300, 850, 20);
        [-1, 1].forEach(e => { const pull = Math.sin(t * 5 + e) * 6; h_man(c, k, 540 + e * 84, 790 + pull * .4, .52, -e * .1, h_P.p2, 'flat', h_P.brass, h_P.bD); k.path(c, [[540 + e * 8, 312], [540 + e * 52, 818 + pull]], 1, h_P.bL, 4); });
        h_city(c, k, 540, 845, 250, h_P.mul, h_P.m2); h_ball(c, k, 540, y, 104, 'bulb', Math.sin(t * .5) * .25, t, lit);
      });
      for (let i = 0; i < 34; i++) { const sy = (k.rand(i + 940) * 1300 + t * (60 + k.rand(i + 970) * 60)) % 1300; k.alpha(c, q * .7, () => k.circle(c, k.rand(i + 910) * 1080 + Math.sin(t + i) * 24, sy, 4 + k.rand(i) * 5, h_P.m3)); }
      if (t > 6.6) for (let i = 0; i < 5; i++) { const u = t - 6.6 - i * .07; if (u > 0) k.at(c, 130 + i * 200, 1120 - 560 * u + 470 * u * u, 1.1, u * (i % 2 ? 3 : -3), () => h_shift(c, 0, 40, () => h_hat(c, k, i % 2 ? 'top' : 'bowler', h_P.p2, h_P.brass))); }
      h_shift(c, 0, 620 * o, () => h_crowd(c, k, t, 1190, h_P.plum, '#42193F', 1, hop));
    }
    if (q < 1) h_shift(c, 0, 700 * q, () => { h_wave(c, k, 1225, h_P.p3, Math.sin(t) * 36 - 400 * q, 17, 125, h_P.mul); h_floor(c, k, t); });
    h_open(c, k, t); h_close(c, k, t, d);
  },
  // 8. start versus end
  (c, t, d, k) => {
    const A = 290, B = 760, top = 425, bot = 800, rel = 2.9, g = 2 * (bot - top) / (1.3 * 1.3);
    h_cam(c, k, 1 + .025 * k.prog(t, 0, d, k.linear), 0, 0, () => {
      h_sky(c, k, t, 540, 640);
      h_blob(c, k, A, 610, 226, 61, .04, h_P.mul, 1); h_blob(c, k, A, 610, 196, 62, .04, h_P.m2); h_blob(c, k, B, 610, 226, 63, .04, h_P.mul, 1); h_blob(c, k, B, 610, 196, 64, .04, h_P.m2);
      h_shift(c, Math.sin(t * .6) * 6, 0, () => { h_poly(c, k, [[-200, 2200], [-200, 960], [100, 920], [360, 990], [545, 1060], [560, 2200]], h_P.p3, 1, 1); h_skyline(c, k, 545, 1340, 1220, h_P.p3, 71, 130, 330, h_P.bD); });
      h_mast(c, k, A, 330, 900, 20, 1); h_mast(c, k, B, 330, 900, 20);
      h_tower(c, k, A, 890, 290, 1330); h_city(c, k, B, 890, 280, h_P.mul, h_P.m2);
      let ya = k.lerp(bot, top, k.prog(t, -.6, 2.2, k.linear)); if (t > 2.45 && t < rel) ya += Math.sin(t * 66) * 5 * k.prog(t, 2.45, rel); if (t >= rel) ya = Math.min(bot, top + .5 * g * (t - rel) * (t - rel));
      const yb = k.lerp(top, bot, k.prog(t, 4.85, 7, k.linear)) + (t < 4.85 ? Math.sin(t * 2) * 3 : 0);
      const L = k.prog(t, 7.15, 7.75); if (L > 0) for (let i = 1; i < 16; i++) if (i / 16 < L) k.circle(c, k.lerp(A, B, i / 16), k.lerp(top, bot, i / 16), 9, h_P.mint);
      h_ball(c, k, A, ya, 84, 'dark', 0, t); h_ball(c, k, B, yb, 84, 'brass', (yb - top) * .003, t);
      if (t >= rel) { h_lamp(c, k, A, top, 60 + Math.sin(t * 4) * 5); h_burst(c, k, A, top, t - rel, 210); }
      if (t >= 7) { h_lamp(c, k, B, bot, 60 + Math.sin(t * 4) * 5); h_burst(c, k, B, bot, t - 7, 210); }
      h_shift(c, 0, 0, () => {
        const hop = h_bump(k, t, 7, .5); for (let i = 0; i < 7; i++) { const id = i + 90; h_man(c, k, 580 + i * 76, 1180 + (i % 2) * 26 + Math.sin(t * 2.6 + i * 2) * 6 - 40 * hop * (.5 + k.rand(id)), 1.02, 0, i % 2 ? h_P.plum : '#42193F', ['beanie', null, 'flat', 'beanie'][i % 4], h_P.bD); }
      });
      h_wave(c, k, 1560, h_P.p2, 0, 10, 100);
      c.save(); c.beginPath(); c.rect(-200, 0, 725, 2200); c.clip(); h_wave(c, k, 1150, h_P.mul, Math.sin(t * .8) * 30, 15, 105, h_P.m2);
      h_ship(c, k, 270 + Math.sin(t * .5) * 12, 1225 + Math.sin(t * 1.7) * 6, .36, Math.sin(t * 1.5) * .05, 'plum', t); c.restore();
      const tk = t >= rel ? 1 : 0; h_clock(c, k, 455, 1110, 58 * (1 + .2 * h_bump(k, t, rel, .3)), { a: tk ? k.TAU / 12 : .45, b: tk ? 0 : -.35 + t * .05 });
    });
    h_floor(c, k, t);
    h_label(c, k, 'START', A, 268, 68, h_P.mint, k.prog(t, 3.1, 3.45, k.linear), 300); h_label(c, k, 'END', 935, 812, 62, h_P.mint, k.prog(t, 7.15, 7.5, k.linear), 150);
    h_open(c, k, t); h_close(c, k, t, d);
  },
  // 9. the captain, fifteen miles out, and back to the opening frame
  (c, t, d, k) => {
    const ph = t - d, y = k.lerp(580, 860, k.prog(t, 2.4, 7.8, k.linear)) - 260 * k.prog(t, 8.5, d - .02);
    const sink = k.prog(t, 3.75, 4.6, k.in), up = k.prog(t, 3.8, 4.7, k.out) * (1 - k.prog(t, 8.75, 9.65)), hop = h_bump(k, t, 2.4, .6) * .5 + h_bump(k, t, 7.8, .7);
    h_cam(c, k, 1 + .05 * (1 - k.prog(t, 0, 4.5)), 0, 0, () => {
      h_street(c, k, ph, y, { hop });
      if (t > 7.8) h_burst(c, k, 540, 860, t - 7.8, 330);
      if (sink < 1) h_shift(c, 0, 900 * sink, () => {
        const sn = k.prog(t, 2.4, 2.56, k.back), pk = k.prog(t, 2.95, 3.6), br = Math.sin(t * 1.5) * 4;
        const hx = k.lerp(640, 400, pk), hy = k.lerp(1075, 1215, pk) + br - 16 * h_bump(k, t, 2.2, .5);
        h_blob(c, k, 335, 930, 190, 81, .05, 'rgba(201,139,60,.28)');
        h_man(c, k, 330, 940 + br, 2.35, .05 * k.prog(t, 1.6, 2.2) - .05 * pk, h_P.m2, 'peak', h_P.bL, h_P.plum);
        k.at(c, 330, 940 + br, 2.35, 0, () => { h_poly(c, k, [[-15, 42], [0, 84], [15, 42], [26, 48], [6, 140], [-6, 140], [-26, 48]], h_P.mul); [92, 116].forEach(q => { k.circle(c, -20, q, 4, h_P.bL); k.circle(c, 20, q, 4, h_P.bL); }); });
        const cs = 1 - k.prog(t, 3.3, 3.62); if (cs > .02) { const T = k.lerp(11.86 + t * .012, 12, sn); h_burst(c, k, hx, hy, t - 2.42, 190, h_P.coral); h_poly(c, k, [[hx - 18 * cs, hy - 142 * cs], [hx + 18 * cs, hy - 142 * cs], [hx + 14 * cs, hy - 100 * cs], [hx - 14 * cs, hy - 100 * cs]], h_P.bD); h_clock(c, k, hx, hy, 116 * cs * (1 + .1 * h_bump(k, t, 2.4, .35)), { a: T / 12 * k.TAU, b: T * k.TAU, cb: t > 2.4 ? h_P.cD : h_P.mul }); }
        k.path(c, [[445, 1165 + br], [k.lerp(530, 500, pk), 1255], [hx - 12, hy + 92 - 70 * pk]], 1, h_P.m3, 50); k.circle(c, hx - 8, hy + 88 - 70 * pk, 30, h_P.plum);
        h_wave(c, k, 1285, h_P.plum, Math.sin(ph * .8) * 30, 15, 140, h_P.p3);
      });
    });
    if (t > 7.75) for (let i = 0; i < 70; i++) { const u = t - 7.75 - k.rand(i + 20) * .22; if (u > 0) { const cy = -40 - k.rand(i + 120) * 260 + 560 * u + 240 * u * u; if (cy < 1290) h_piece(c, k.rand(i + 170) * 1080 + Math.sin(u * 4 + i) * 34, cy, u * 4 + i, 28, 18, Math.cos(u * 7 + i), h_CC[i % 5]); } }
    if (up > 0) h_shift(c, 0, 1180 * (1 - up), () => {
      h_wave(c, k, 952, h_P.mul, Math.sin(t * .7) * 26, 13, 108, h_P.m3);
      h_blob(c, k, 150, 1190, 150, 84, .16, h_P.m2, .8); h_blob(c, k, 960, 1230, 120, 85, .16, h_P.m2, .8);
      for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(244,221,180,.12)'; c.fillRect(60 + i * 192, 990, 4, 320); }
      const st = k.clamp((t - 5.3) / 1.8) * 15, n = Math.floor(st), pos = Math.min(15, n + k.out(k.clamp((st - n) * 1.7))), x = 870 - pos * 45, sy = 1185, tip = k.prog(t, 7.7, 8.5), g = k.prog(t, 4.7, 5.2);
      c.fillStyle = h_P.brass; c.fillRect(195, 1240, 675, 7);
      for (let i = 0; i < 16; i++) { const p = k.prog(t, 4.45 + i * .04, 4.75 + i * .04, k.back), on = g > 0 && i <= pos + .01 && t > 5.3; c.fillStyle = i === 0 ? h_P.mint : on ? h_P.coral : h_P.bL; const h = Math.max(0, (i % 5 === 0 ? 40 : 26) * p); c.fillRect(870 - i * 45 - 4, 1243 - h / 2, 8, h); }
      h_ship(c, k, 870, sy + Math.sin(t * 1.7) * 4, .27, Math.sin(t * 1.5) * .03, 'mint', t, 1);
      if (g > 0) k.alpha(c, g, () => h_ship(c, k, x, sy + Math.sin(t * 1.9) * 5 + tip * 8, .27, Math.sin(t * 1.6) * .04 - tip * .2, 'coral', t, 1));
      h_label(c, k, 'TRUE', 870, 1020, 46, h_P.mint, k.prog(t, 4.75, 5.1, k.linear), 170);
      h_label(c, k, 'PLOTTED', 215, 1020, 46, h_P.coral, k.prog(t, 7.0, 7.35, k.linear), 260);
      if (t > 7.95) for (let i = 0; i < 26; i++) { const u = t - 7.95 - k.rand(i + 320) * .5; if (u > 0) { const e = 1140 + k.rand(i + 350) * 80, yy = Math.min(e, 960 + 420 * u * u + 60 * u); h_piece(c, 90 + k.rand(i + 380) * 250, yy, i + Math.min(u, .7) * 5, 20, 13, yy >= e ? .7 : Math.cos(u * 8 + i), h_CC[(i + 2) % 5]); } }
      h_floor(c, k, t);
    });
    h_open(c, k, t);
  }
];
window.SCENES[1] = (c, t, d, k) => {
  const z = k.prog(t, 2.6, 3.4), front = k.lerp(-520, 1660, k.prog(t, 2.4, 3.45));
  const fore = () => { h_wave(c, k, 1225, h_P.p2, Math.sin(t) * 40, 18, 130, h_P.mul); h_floor(c, k, t); };
  const old = () => {
    h_sky(c, k, t, 540, 640); h_skyline(c, k, -260, 1340, 1180, h_P.p3, 31, 200, 520, h_P.bD); h_confetti(c, k, t + 2, 46);
    h_poly(c, k, [[-200, 2200], [-200, 1120], [250, 1116], [252, 1062], [830, 1060], [832, 1118], [1280, 1120], [1280, 2200]], h_P.plum, 1, 1);
    c.fillStyle = h_P.mul; c.fillRect(240, 1060, 602, 16); c.fillStyle = h_P.p3; c.fillRect(-200, 1118, 440, 13); c.fillRect(842, 1118, 440, 13);
    for (let i = 0; i < 7; i++) k.circle(c, 290 + i * 84, 1100, 11, (Math.floor(t * 4) + i) % 2 ? h_P.bL : h_P.bD);
    [[150, 1.3, -1.15], [930, 1.75, -2]].forEach((q, i) => { k.at(c, q[0], 1130, 1 + .3 * h_bump(k, t, q[1] - .1, .3), q[2] + Math.PI / 2, () => { h_poly(c, k, [[-16, 90], [16, 90], [50, -40], [-50, -40]], h_P.brass, .8); h_poly(c, k, [[-28, 40], [28, 40], [36, 10], [-36, 10]], h_P.coral); }); h_pop(c, k, q[0], 1080, t - q[1], q[2], 24); });
  };
  const nu = () => {
    h_sky(c, k, t, 540, 660, 1); h_blob(c, k, 540, 660, 330, 12, .03, h_P.bD, 1); h_blob(c, k, 532, 652, 300, 13, .03, h_P.brass);
    h_cloud(c, k, 150 + t * 14, 500, .9, h_P.mul); h_cloud(c, k, 960 - t * 10, 740, .8, h_P.mul); h_sea(c, k, t, 1090);
    // dark stone tower with a brass rim light and lit windows
    h_tower(c, k, 540, 1056, 380, 1420, h_P.plum, h_P.mul);
    h_poly(c, k, [[369, 1132], [380, 1132], [348, 1420], [335, 1420]], h_P.brass);
    c.fillStyle = h_P.brass; c.fillRect(345, 1104, 390, 9);
    for (let i = 0; i < 5; i++) { c.fillStyle = h_P.bL; c.fillRect(350 + i * 380 / 4.5, 1054, 42, 7); }
    [455, 540, 625].forEach((x, i) => {
      c.fillStyle = 'rgba(232,188,116,' + (.2 + .05 * Math.sin(t * 3 + i * 2)).toFixed(3) + ')'; c.beginPath(); c.roundRect(x - 27, 1138, 54, 76, [27, 27, 0, 0]); c.fill();
      c.fillStyle = h_P.bL; c.beginPath(); c.roundRect(x - 16, 1149, 32, 58, [16, 16, 0, 0]); c.fill();
      c.fillStyle = h_P.plum; c.fillRect(x - 2, 1149, 4, 58); c.fillRect(x - 16, 1176, 32, 4);
    });
    fore();
  };
  if (t <= 2.4) old(); else if (t >= 3.45) nu(); else {
    c.save(); c.beginPath(); c.rect(front, 0, 2600, 1920); c.clip(); old(); c.restore();
    c.save(); c.beginPath(); c.rect(-1000, 0, front + 1000, 1920); c.clip(); nu(); c.restore();
    [[-90, h_P.m2, 0], [0, h_P.mul, 60], [80, h_P.p3, 150]].forEach(q => {
      const x = front + q[0], y = q[2]; h_paper(c, k, q[1], () => { c.moveTo(x - 430, 2200); c.quadraticCurveTo(x - 300, 760 + y, x - 50, 280 + y); c.quadraticCurveTo(x + 90, 130 + y, x + 260, 300 + y); c.quadraticCurveTo(x + 90, 270 + y, x + 110, 560 + y); c.quadraticCurveTo(x + 150, 1200, x + 430, 2200); }, 1.4);
      for (let i = 0; i < 5; i++) k.circle(c, x + 20 + i * 52, 215 + y + Math.abs(i - 1.4) * 22, 34 - i * 3, h_P.m3);
    });
  }
  const f = k.prog(t, 2.85, 3.45), sx = Math.max(.03, Math.abs(Math.cos(f * Math.PI))), r = k.lerp(255, 158, z), dt = Math.max(0, t - 3.55);
  let y = k.lerp(610 + t * 26, 530, z);
  if (t > 3.55) { y = Math.min(890, 530 + 760 * dt * dt); if (t > 4.24) y -= 16 * h_bump(k, t, 4.24, .28); }
  y -= 250 * k.prog(t, 5.0, 6.8, k.linear);
  h_mast(c, k, 540, k.lerp(-60, 350, z), 1064, k.lerp(44, 26, z), t > 3.2);
  c.save(); c.translate(540, y); c.scale(sx, 1); h_ball(c, k, 0, 0, r, f < .5 ? 'brass' : 'dark', t * .12, t); c.restore();
  if (t >= 3.45) {
    // ships glide in from the frame edges, already at their final waterline
    const a = k.prog(t, 3.55, 4.75, k.out), b = k.prog(t, 4.2, 5.4, k.out);
    h_ship(c, k, k.lerp(-330, 185, a) + Math.sin(t * .8) * 5, 1218 + Math.sin(t * 1.6) * 4, .6, Math.sin(t * 1.7) * .035 - .05 * h_bump(k, t, 4.4, .8), 'plum', t);
    h_ship(c, k, k.lerp(1400, 885, b) - Math.sin(t * .7) * 5, 1222 + Math.sin(t * 1.5 + 1) * 4, .54, Math.sin(t * 1.9 + 2) * .04 + .05 * h_bump(k, t, 5.05, .8), 'plum', t, 1);
    fore();
  }
  h_label(c, k, 'TIME BALL', 540, 272, 72, h_P.cream, k.prog(t, 4.5, 4.9, k.linear));
  h_open(c, k, t); h_close(c, k, t, d);
};

window.SCENES[2] = (c, t, d, k) => {
  const out = k.prog(t, 4.2, 5.2), R = 245, cx = 540, cy = 715, sp = t / d, SL = 170, SR = 210;
  const sx = k.lerp(90, 440, sp), sy = 470 - Math.sin(k.lerp(.35, 1.9, sp)) * 145;
  h_sky(c, k, t, 230, 560, 1);
  h_shift(c, -out * SL, 0, () => {
    k.path(c, [[20, 480], [120, 380], [270, 325], [420, 345], [520, 410]], 1, 'rgba(232,188,116,.35)', 6, true);
    h_cloud(c, k, 330 + t * 9, 640, .7, h_P.mul); h_sea(c, k, t, 960);
    h_sun(c, k, sx, sy, 54 * (1 + .18 * h_bump(k, t, 5.6, .7)), t);
    const up = k.prog(t, .15, 1.2, k.back), hx = 350, hy = k.lerp(1090, 872, up);
    const p = k.prog(t, 1.7, 2.35, k.out); if (p > 0) { k.path(c, [[hx + 22, hy - 24], [sx, sy + 62]], p, 'rgba(191,240,220,.3)', 22); k.path(c, [[hx + 22, hy - 24], [sx, sy + 62]], p, h_P.mint, 8); if (p >= 1) h_lamp(c, k, sx, sy + 62, 24 + Math.sin(t * 5) * 4); }
    h_man(c, k, 215, 880, 2.35, Math.sin(t * 1.2) * .02 - .03 * up, h_P.plum, 'sailor', h_P.brass, h_P.cream);
    k.path(c, [[290, 1090], [385, 1040], [hx, hy + 30]], 1, h_P.p2, 46);
    k.at(c, hx, hy, 1.15, -.25 * up, () => { h_paper(c, k, h_P.brass, () => { c.moveTo(0, -70); c.lineTo(66, 44); c.quadraticCurveTo(0, 84, -66, 44); }, .8); h_paper(c, k, h_P.p2, () => { c.moveTo(0, -36); c.lineTo(38, 36); c.quadraticCurveTo(0, 56, -38, 36); }, 0); h_hand(c, k, 0, -50, Math.PI + Math.sin(t * 1.3) * .3, 112, 11, h_P.bL); c.fillStyle = h_P.bD; c.fillRect(-58, -34, 62, 18); });
  });
  h_shift(c, out * SR, 0, () => {
    h_poly(c, k, [[566, -50], [548, 500], [560, 900], [544, 2200], [1400, 2200], [1400, -50]], h_P.p2, 1.6);
    for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? '#43204A' : '#3F1B44'; c.fillRect(572 + i * 128, -20, 118, 1400); }
    k.circle(c, 800, 420, 116, h_P.bD); k.circle(c, 800, 420, 94, h_P.mul); c.save(); c.beginPath(); c.arc(800, 420, 94, 0, k.TAU); c.clip(); c.fillStyle = h_P.m3; c.fillRect(690, 430 + Math.sin(t * 1.4) * 12, 220, 120); c.restore();
    const li = k.prog(t, .5, 1.5, k.back), em = 1 + .07 * h_bump(k, t, 6.6, .6);
    k.at(c, 800, 960, em, 0, () => {
      h_poly(c, k, [[-190, -110], [-176, -110 - 190 * li], [176, -110 - 190 * li], [190, -110]], h_P.bD, 1); h_poly(c, k, [[-160, -118], [-150, -110 - 166 * li], [150, -110 - 166 * li], [160, -118]], h_P.mul);
      h_poly(c, k, [[-200, -112], [200, -110], [192, 190], [-192, 192]], h_P.brass, 1.2); h_poly(c, k, [[-172, -86], [172, -86], [164, 162], [-164, 162]], '#4A2338');
      const g = Math.sin(t * 1.6) * .1; k.at(c, 0, 38, 1, g, () => { k.circle(c, 0, 0, 130, null, h_P.bL, 11); k.circle(c, -130, 0, 13, h_P.bL); k.circle(c, 130, 0, 13, h_P.bL); });
      k.at(c, 0, 38, 1, -g * .6, () => h_clock(c, k, 0, 0, 112, { n: 24, a: t < 4.1 ? .55 : null, b: Math.floor(t * 2) / 60 * k.TAU + .03 * Math.sin(t * 40) * Math.exp(-(t * 2 % 1) * 9), cb: h_P.cD }));
      c.fillStyle = h_P.bL; c.fillRect(-26, 170, 52, 16);
    });
  });
  h_floor(c, k, t);
  // dim the two instruments so the dial owns the frame
  if (out > 0) { c.fillStyle = 'rgba(36,14,42,' + (.62 * out).toFixed(3) + ')'; c.fillRect(0, 0, 1080, 1920); }
  // each source answers with a mint ring when it is named
  const ring = (x, y, a, r0) => { const u = (t - a) / .9; if (u > 0 && u < 1) k.alpha(c, 1 - u, () => k.circle(c, x, y, r0 + 60 * k.out(u), null, h_P.mint, 10 * (1 - u) + 2)); };
  ring(sx - SL * out, sy, 5.6, 70); ring(800 + SR * out, 998, 6.6, 116);
  const L = k.prog(t, 4.05, 5.1), D = k.prog(t, 4.6, 5.4, k.back), wd = k.prog(t, 5.7, 7.2) * Math.PI / 3, G = k.prog(t, 7.15, 7.9);
  if (D > 0) {
    const r = Math.max(1, R * D); h_clock(c, k, cx, cy, r, { n: 24 });
    if (G > 0) k.alpha(c, G, () => h_polar(c, k, cx, cy, r * .86));
    if (wd > .01) { const w = r * (.72 + .14 * G); c.fillStyle = 'rgba(191,240,220,.72)'; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, w, -Math.PI / 2 - wd, -Math.PI / 2); c.closePath(); c.fill(); if (G > 0) { [.4, .7].forEach(q => { c.strokeStyle = 'rgba(43,18,48,' + (.35 * G) + ')'; c.lineWidth = 4; c.beginPath(); c.arc(cx, cy, w * q, -Math.PI / 2 - wd, -Math.PI / 2); c.stroke(); }); } }
  }
  if (L > 0) {
    const ar = Math.sin(L * Math.PI) * 130, len = k.lerp(90, 198, L);
    h_hand(c, k, k.lerp(900, cx, L), k.lerp(998, cy, L) - ar, k.lerp(.55, k.TAU, L), len, 22, h_P.plum);
    h_hand(c, k, k.lerp(260, cx, L), k.lerp(872, cy, L) - ar, k.lerp(-1.2, 0, L) - wd, len * .97, 20, h_P.brass);
    if (L > .95) k.circle(c, cx, cy, 16, h_P.bL);
  }
  h_label(c, k, 'LONGITUDE', 540, 1055, 68, h_P.mint, k.prog(t, 7.3, 7.65, k.linear), 420);
  h_open(c, k, t); h_close(c, k, t, d);
};

window.SCENES[3] = (c, t, d, k) => {
  const z = k.prog(t, 1.65, 2.6), T = [5.0, 5.6, 6.2, 6.8];
  if (z < 1) {
    h_sky(c, k, t, 540, 760);
    h_cam(c, k, 1 + z * 1.6, 0, 0, () => {
      const l0 = 50 - t * 35; h_blob(c, k, 905 + t * 6, 345, 62, 7, .06, h_P.brass, 1); k.circle(c, 893 + t * 6, 334, 42, h_P.bL);
      k.circle(c, 540, 760, 436, 'rgba(163,92,131,.25)'); h_globe(c, k, 540, 760, 395, l0);
      const q = h_proj(-23, 0, l0); if (q[2] > 0) h_lamp(c, k, 540 + q[0] * 395, 760 + q[1] * 395, 34 + Math.sin(t * 6) * 5);
      h_cloud(c, k, 200 + t * 30, 1130, .9, h_P.p3); h_cloud(c, k, 900 - t * 24, 1080, .7, h_P.p3);
    });
  }
  if (z > 0) {
    c.save(); c.beginPath(); c.arc(540, 760, 1400 * z * z, 0, k.TAU); c.clip();
    k.bg(c, h_P.mul, h_P.p3);
    h_cam(c, k, k.lerp(.86, 1, k.prog(t, 1.65, 3, k.out)) + .03 * k.prog(t, 3, d, k.linear), 0, 0, () => {
      const S = Math.sin(t * .5) * 7;
      h_blob(c, k, 90 + S, 860, 520, 41, .12, '#7A3867', 1); h_blob(c, k, 60 + S, 870, 380, 42, .14, h_P.m2, 1); h_blob(c, k, 40 + S, 880, 260, 43, .16, h_P.m3, 1);
      h_blob(c, k, 1130 - S, 340, 260, 44, .14, '#7A3867', 1); h_blob(c, k, 1150 - S, 330, 170, 45, .16, h_P.m2, 1);
      for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(244,221,180,.13)'; c.fillRect(-60 + i * 230, -100, 4, 2200); c.fillRect(-200, 160 + i * 230, 1500, 4); }
      for (let i = 0; i < 24; i++) { c.fillStyle = h_P.brass; c.fillRect(-60 + i * 52, 1010, 32, 9); }
      for (let i = 0; i < 7; i++) { const x = 130 + ((i * 163 + t * 14) % 900), y = 620 + (i * 211 % 560); k.path(c, [[x, y], [x + 20, y + 10], [x + 40, y], [x + 60, y + 10], [x + 80, y]], 1, 'rgba(244,221,180,.2)', 5, true); }
      // single channel buoy, well clear of the measurement
      k.at(c, 935, 1165, 1, Math.sin(t * 2 + 1) * .1, () => { h_poly(c, k, [[-20, 20], [20, 20], [8, -44], [-8, -44]], h_P.brass, .7); k.circle(c, 0, -52, 10, h_P.mint); });
      let n = 0, x = 815; T.forEach(a => { const p = k.prog(t, a, a + .32, k.back); n += t >= a ? 1 : 0; x -= 108 * p; });
      const y = 970, hit = t > 6.95 ? Math.exp(-(t - 6.95) * 4) * Math.sin((t - 6.95) * 34) : 0, tip = k.prog(t, 7.75, 9.1);
      h_rocks(c, k, 128 + hit * 5, 985, 1.02);
      const g = k.prog(t, 4.2, 4.6); h_lamp(c, k, 815, 1070, 30 + 10 * h_bump(k, t, 4.2, .8) + Math.sin(t * 3) * 3);
      h_ship(c, k, 815, y + Math.sin(t * 1.7) * 6, .44, Math.sin(t * 1.5) * .03, 'mint', t, 1);
      if (g > 0) k.alpha(c, .35 + .65 * k.prog(t, 5, 5.4), () => k.alpha(c, g, () => h_ship(c, k, x + hit * 7 + tip * 6, y + Math.sin(t * 1.7) * 6 * (1 - tip) + tip * 22, .44, -.24 * tip + hit * .03 + Math.sin(t * 1.5) * .025, 'coral', t, 1)));
      for (let i = 1; i <= n; i++) k.circle(c, 815 - i * 108, 1070, 12 + 8 * h_bump(k, t, T[i - 1], .35), h_P.coral);
      const m = k.prog(t, 6.95, 7.5, k.out); if (m > 0) k.path(c, [[815, 1105], [815, 1125], [383, 1125], [383, 1105]], m, h_P.cream, 8);
      for (let i = 0; i < 9; i++) if (t > 6.9) { const u = t - 6.9 - (i % 3) * .3, q = u > 0 ? u % 1.1 : -1; if (q > 0) k.circle(c, 220 + (k.rand(i + 5) - .4) * 150 * q, 960 - 230 * q + 330 * q * q, 13 * (1 - q / 1.1), h_P.cream); }
      const cp = k.prog(t, 2.2, 2.75, k.back); if (cp > 0) {
        const sh = Math.sin(t * 50) * .05 * h_bump(k, t, 2.7, .6);
        k.at(c, 440, 450, Math.max(.01, cp) * (1 + .05 * T.reduce((a, b) => a + h_bump(k, t, b, .3), 0)), sh, () => { h_poly(c, k, [[-24, -190], [24, -190], [20, -140], [-20, -140]], h_P.bD); let a = 0; T.forEach(b => a += k.prog(t, b, b + .16, k.back) * k.TAU / 60); h_clock(c, k, 0, 0, 160, { n: 60 }); c.fillStyle = 'rgba(255,122,102,.55)'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 128, -Math.PI / 2, -Math.PI / 2 + a); c.closePath(); c.fill(); h_hand(c, k, 0, 0, 0, 122, 13, '#5E9C8A'); h_hand(c, k, 0, 0, a, 126, 13, h_P.cD); k.circle(c, 0, 0, 14, h_P.brass); });
      }
      if (n > 0) h_label(c, k, '+' + n + ' s', 725, 450, 104, h_P.coral, k.clamp((t - T[n - 1]) / .25 + .5), 260);
    });
    h_floor(c, k, t); c.restore();
  }
  h_open(c, k, t); h_close(c, k, t, d);
};

window.SCENES[4] = (c, t, d, k) => {
  h_sky(c, k, t, 620, 640);
  const lit = t >= 7.5, gx = 318, gy = 668, sx = 800, dt = t - 3.3;
  h_blob(c, k, 860, 640, 120, 15, .04, h_P.bD, .8); k.circle(c, 852, 632, 98, h_P.brass);
  h_cloud(c, k, 660 + t * 12, 720, .8, '#5A2753'); h_cloud(c, k, 330 - t * 7, 560, .7, '#5A2753');
  h_poly(c, k, [[-200, 2200], [-200, 960], [40, 930], [330, 990], [520, 1070], [760, 1050], [1000, 1010], [1290, 960], [1290, 2200]], h_P.p3, 1, 1);
  h_sea(c, k, t, 1075);
  h_poly(c, k, [[-200, 2200], [-200, 1080], [60, 1050], [330, 1075], [400, 1190], [440, 2200]], h_P.p2, 1.2);
  h_mast(c, k, 170, 440, 720, 18, 1); h_ball(c, k, 170, 640, 52, 'dark', 0, t);
  h_tower(c, k, 180, 700, 250, 1140); c.fillStyle = h_P.plum; c.beginPath(); c.roundRect(130, 800, 70, 110, [35, 35, 0, 0]); c.fill(); k.circle(c, 165, 850, 24, lit ? h_P.mint : h_P.bD);
  const rec = dt > 0 ? Math.exp(-dt * 5) * 34 : 0, aim = k.prog(t, 2.3, 3.0, k.back);
  k.at(c, 250 - rec, 690, 1, .2 * (1 - aim) - .06, () => { h_poly(c, k, [[-52, -22], [70, -15], [74, 13], [-52, 20]], h_P.brass, .8); h_poly(c, k, [[-52, 0], [74, 0], [74, 13], [-52, 20]], h_P.bD); k.circle(c, -22, 24, 22, h_P.deep); k.circle(c, -22, 24, 9, h_P.brass); });
  if (dt > 0 && dt < 1.5) for (let i = 0; i < 6; i++) { const q = k.clamp(dt / 1.5); k.alpha(c, 1 - q, () => k.circle(c, gx + 20 + i * 22 * k.out(q) * 1.6, gy - 24 * q * (i % 3) - 16 * Math.sin(i * 2), (14 + i * 5) * k.out(k.clamp(q * 4)), i % 2 ? h_P.m3 : h_P.cream)); }
  if (dt >= 0) h_burst(c, k, gx + 8, gy, dt * 2, 80, h_P.coral);
  const D = 500, gone = 1 - k.prog(t, 6.65, 7.0), jol = t > 6.2 ? Math.exp(-(t - 6.2) * 4) * Math.sin((t - 6.2) * 26) : 0;
  h_ship(c, k, sx, 1150 + Math.sin(t * 1.6) * 7, .64, Math.sin(t * 1.4) * .03 + jol * .05, 'plum', t, 1, 1);
  const cr = k.prog(t, 1.2, 1.7, k.back); [-60, 30, 110].forEach((q, i) => h_man(c, k, sx + q, 1100 - 30 * cr + Math.sin(t * 1.6) * 7 - 14 * h_bump(k, t, 1.2 + i * .15, .4) - 14 * h_bump(k, t, 7.55 + i * .1, .4) - 16 * h_bump(k, t, 8.55 + i * .1, .4), .5, 0, h_P.p3, 'sailor', h_P.brass, h_P.cream));
  k.path(c, [[1000, 1090], [1040, 1190], [1060, 1300]], 1, h_P.bD, 7, true);
  if (dt > 0 && gone > 0) for (let i = 0; i < 5; i++) {
    const u = dt - i * .3; if (u <= 0) continue; const r = Math.min(D + 60, u / 2.9 * D), a = gone * (1 - i * .16) * (r > D ? k.clamp(1 - (r - D) / 60) : 1);
    c.save(); c.globalAlpha = k.clamp(a); c.strokeStyle = i % 2 ? h_P.cL : h_P.coral; c.lineWidth = 17 - i * 2; c.lineCap = 'round'; c.beginPath(); c.arc(gx, gy, Math.max(0, r), -.2, .82); c.stroke(); c.restore();
  }
  h_wave(c, k, 1185, h_P.mul, Math.sin(t * .8 + 1) * 36, 17, 120, h_P.m2); h_wave(c, k, 1235, h_P.p3, -Math.sin(t * .8) * 36, 17, 130, h_P.mul); h_floor(c, k, t);
  if (lit) {
    const ex = 795, ey = 862, f = 1 + .5 * Math.exp(-(t - 7.5) * 4) + .25 * h_bump(k, t, 8.5, .6);
    h_poly(c, k, [[165, 838], [165, 862], [ex + 6, ey + 74 * f], [ex + 6, ey - 74 * f]], 'rgba(191,240,220,.28)'); h_poly(c, k, [[165, 844], [165, 856], [ex, ey + 30 * f], [ex, ey - 30 * f]], 'rgba(191,240,220,.5)'); k.path(c, [[165, 850], [ex, ey]], 1, h_P.mint, 11);
    h_lamp(c, k, 165, 850, 62 + Math.sin(t * 4) * 4); h_lamp(c, k, ex, ey, 74 * f); h_burst(c, k, ex, ey, t - 7.5, 150); h_burst(c, k, ex, ey, t - 8.5, 120);
  }
  const cp = k.prog(t, 1.1, 1.6, k.back); if (cp > 0) {
    // three ticks for sound, then back to exactly 12 before the beam, and it stays there
    let a = 0;
    if (t < 7.2) { a = Math.sin(t * 4.2) * 1.1 * (1 - k.prog(t, 2.0, 3.0)); [4.3, 5.3, 6.18].forEach(b => a += k.prog(t, b, b + .15, k.back) * k.TAU / 12); a -= k.prog(t, 6.65, 7.2) * k.TAU / 4; }
    k.at(c, 470, 410, Math.max(.01, cp) * (1 + .06 * (h_bump(k, t, 4.3, .3) + h_bump(k, t, 5.3, .3) + h_bump(k, t, 6.18, .3) + h_bump(k, t, 8.5, .4))), 0, () => {
      h_poly(c, k, [[-20, -172], [20, -172], [16, -130], [-16, -130]], h_P.bD); h_clock(c, k, 0, 0, 142, { b: a, cb: lit ? '#437767' : t > 3.2 && t < 7 ? h_P.cD : h_P.mul });
      if (lit) k.circle(c, 0, 0, 133, null, h_P.mint, 9);
    });
  }
  if (t > 6.2 && t < 7.1) h_label(c, k, '2.9 s', 760, 410, 88, h_P.coral, k.clamp((t - 6.2) / .3) * (1 - k.prog(t, 6.9, 7.1)), 270);
  if (t > 7.7) h_label(c, k, '0.000003 s', 790, 410, 66, h_P.mint, k.prog(t, 7.7, 8.05, k.linear), 310);
  h_open(c, k, t); h_close(c, k, t, d);
};

window.SCENES[7] = (c, t, d, k) => {
  const A = 290, B = 760, top = 425, bot = 800, rel = 2.9, land = 6.9, g = 2 * (bot - top) / (1.3 * 1.3);
  h_cam(c, k, 1 + .025 * k.prog(t, 0, d, k.linear), 0, 0, () => {
    h_sky(c, k, t, 540, 640);
    h_blob(c, k, A, 610, 226, 61, .04, h_P.mul, 1); h_blob(c, k, A, 610, 196, 62, .04, h_P.m2); h_blob(c, k, B, 610, 226, 63, .04, h_P.mul, 1); h_blob(c, k, B, 610, 196, 64, .04, h_P.m2);
    h_shift(c, Math.sin(t * .6) * 6, 0, () => { h_poly(c, k, [[-200, 2200], [-200, 960], [100, 920], [360, 990], [545, 1060], [560, 2200]], h_P.p3, 1, 1); h_skyline(c, k, 545, 1340, 1220, h_P.p3, 71, 130, 330, h_P.bD); });
    h_mast(c, k, A, 330, 900, 20, 1); h_mast(c, k, B, 330, 900, 20);
    h_tower(c, k, A, 890, 290, 1330); h_city(c, k, B, 890, 280, h_P.mul, h_P.m2);
    let ya = k.lerp(bot, top, k.prog(t, -.6, 2.2, k.linear)); if (t > 2.45 && t < rel) ya += Math.sin(t * 66) * 5 * k.prog(t, 2.45, rel); if (t >= rel) ya = Math.min(bot, top + .5 * g * (t - rel) * (t - rel));
    const yb = k.lerp(top, bot, k.prog(t, 4.85, land, k.linear)) + (t < 4.85 ? Math.sin(t * 2) * 3 : 0);
    // landing burst sits behind the ball, so the landing itself stays visible
    if (t >= land) h_burst(c, k, B, bot, (t - land) * 1.5, 125);
    h_ball(c, k, A, ya, 84, 'dark', 0, t); h_ball(c, k, B, yb, 84, 'brass', (yb - top) * .003, t);
    const L = k.prog(t, land + .1, land + .4, k.linear);
    if (L > 0) for (let i = 1; i < 16; i++) if (i / 16 <= L) k.circle(c, k.lerp(A, B, i / 16), k.lerp(top, bot, i / 16), 9 + 5 * h_bump(k, t, land + .1 + i / 16 * .3, .25), h_P.mint);
    if (t >= rel) { h_lamp(c, k, A, top, 60 + Math.sin(t * 4) * 5); h_burst(c, k, A, top, (t - rel) * 1.35, 190); }
    if (t >= land) h_lamp(c, k, B, bot, (60 + Math.sin(t * 4) * 5) * k.prog(t, land, land + .2, k.back));
    const hop = h_bump(k, t, land, .5); for (let i = 0; i < 7; i++) { const id = i + 90; h_man(c, k, 580 + i * 76, 1180 + (i % 2) * 26 + Math.sin(t * 2.6 + i * 2) * 6 - 40 * hop * (.5 + k.rand(id)), 1.02, 0, i % 2 ? h_P.plum : '#42193F', ['beanie', null, 'flat', 'beanie'][i % 4], h_P.bD); }
    h_wave(c, k, 1560, h_P.p2, 0, 10, 100);
    c.save(); c.beginPath(); c.rect(-200, 0, 725, 2200); c.clip(); h_wave(c, k, 1150, h_P.mul, Math.sin(t * .8) * 30, 15, 105, h_P.m2);
    h_ship(c, k, 270 + Math.sin(t * .5) * 12, 1225 + Math.sin(t * 1.7) * 6, .36, Math.sin(t * 1.5) * .05, 'plum', t); c.restore();
    const tk = t >= rel ? 1 : 0; h_clock(c, k, 455, 1110, 58 * (1 + .2 * h_bump(k, t, rel, .3)), { a: tk ? k.TAU / 12 : .45, b: tk ? 0 : -.35 + t * .05 });
  });
  h_floor(c, k, t);
  h_label(c, k, 'START', A, 268, 68, h_P.mint, k.prog(t, 3.45, 3.8, k.linear), 300);
  h_label(c, k, 'END', 885, 600, 68, h_P.mint, k.prog(t, land + .1, land + .4, k.linear), 180);
  h_open(c, k, t); h_close(c, k, t, d);
};

window.SCENES[8] = (c, t, d, k) => {
  const ph = t - d, y = k.lerp(580, 860, k.prog(t, 2.4, 7.8, k.linear)) - 260 * k.prog(t, 8.5, d - .02);
  const sink = k.prog(t, 3.75, 4.6, k.in), hop = h_bump(k, t, 2.4, .6) * .5 + h_bump(k, t, 7.8, .7);
  // the front waves arrive first and leave last; the chart rises and sinks behind them
  const fl = k.prog(t, 3.65, 4.2, k.out) * (1 - k.prog(t, 9.15, 9.8)), up = k.prog(t, 4.1, 4.75, k.out) * (1 - k.prog(t, 8.7, 9.25));
  h_cam(c, k, 1 + .05 * (1 - k.prog(t, 0, 4.5)), 0, 0, () => {
    h_street(c, k, ph, y, { hop });
    if (t > 7.8) h_burst(c, k, 540, 860, t - 7.8, 330);
    if (sink < 1) h_shift(c, 0, 900 * sink, () => {
      const sn = k.prog(t, 2.4, 2.56, k.back), pk = k.prog(t, 2.95, 3.6), br = Math.sin(t * 1.5) * 4;
      const hx = k.lerp(640, 400, pk), hy = k.lerp(1075, 1215, pk) + br - 16 * h_bump(k, t, 2.2, .5);
      h_blob(c, k, 335, 930, 190, 81, .05, 'rgba(201,139,60,.28)');
      h_man(c, k, 330, 940 + br, 2.35, .05 * k.prog(t, 1.6, 2.2) - .05 * pk, h_P.m2, 'peak', h_P.bL, h_P.plum);
      k.at(c, 330, 940 + br, 2.35, 0, () => { h_poly(c, k, [[-15, 42], [0, 84], [15, 42], [26, 48], [6, 140], [-6, 140], [-26, 48]], h_P.mul); [92, 116].forEach(q => { k.circle(c, -20, q, 4, h_P.bL); k.circle(c, 20, q, 4, h_P.bL); }); });
      const cs = 1 - k.prog(t, 3.3, 3.62); if (cs > .02) { const T = k.lerp(11.86 + t * .012, 12, sn); h_burst(c, k, hx, hy, t - 2.42, 190, h_P.coral); h_poly(c, k, [[hx - 18 * cs, hy - 142 * cs], [hx + 18 * cs, hy - 142 * cs], [hx + 14 * cs, hy - 100 * cs], [hx - 14 * cs, hy - 100 * cs]], h_P.bD); h_clock(c, k, hx, hy, 116 * cs * (1 + .1 * h_bump(k, t, 2.4, .35)), { a: T / 12 * k.TAU, b: T * k.TAU, cb: t > 2.4 ? h_P.cD : h_P.mul }); }
      k.path(c, [[445, 1165 + br], [k.lerp(530, 500, pk), 1255], [hx - 12, hy + 92 - 70 * pk]], 1, h_P.m3, 50); k.circle(c, hx - 8, hy + 88 - 70 * pk, 30, h_P.plum);
      h_wave(c, k, 1285, h_P.plum, Math.sin(ph * .8) * 30, 15, 140, h_P.p3);
    });
  });
  if (t > 7.75) for (let i = 0; i < 70; i++) { const u = t - 7.75 - k.rand(i + 20) * .22; if (u > 0) { const cy = -40 - k.rand(i + 120) * 260 + 560 * u + 240 * u * u; if (cy < 1290) h_piece(c, k.rand(i + 170) * 1080 + Math.sin(u * 4 + i) * 34, cy, u * 4 + i, 28, 18, Math.cos(u * 7 + i), h_CC[i % 5]); } }
  if (up > 0) h_shift(c, 0, 380 * (1 - up), () => {
    const X0 = 850, ST = 44, RY = 1012, LY = 1070, sy = 1235;
    h_wave(c, k, 952, h_P.mul, Math.sin(t * .7) * 26, 13, 108, h_P.m3);
    h_blob(c, k, 150, 1210, 130, 84, .16, '#7A3867', .8); h_blob(c, k, 970, 1230, 120, 85, .16, '#7A3867', .8);
    for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(244,221,180,.12)'; c.fillRect(60 + i * 192, 990, 4, 320); }
    const st = k.clamp((t - 5.3) / 1.8) * 15, n = Math.floor(st), pos = Math.min(15, n + k.out(k.clamp((st - n) * 1.7))), x = X0 - pos * ST, tip = k.prog(t, 7.7, 8.5);
    // ruler runs above the ships
    c.fillStyle = h_P.brass; c.fillRect(X0 - 15 * ST, RY - 3, 15 * ST, 7);
    if (pos > 0) { c.fillStyle = h_P.coral; c.fillRect(x, RY - 3, X0 - x, 7); }
    for (let i = 0; i < 16; i++) { const p = k.prog(t, 4.45 + i * .04, 4.75 + i * .04, k.back), on = i <= pos + .01 && t > 5.3; c.fillStyle = i === 0 ? h_P.mint : on ? h_P.coral : h_P.bL; const h = Math.max(0, (i % 5 === 0 ? 40 : 26) * p); c.fillRect(X0 - i * ST - 4, RY - h / 2, 8, h); }
    if (t > 5.3) k.circle(c, x, RY, 14 * k.prog(t, 5.3, 5.5, k.back), h_P.coral);
    k.circle(c, X0, RY, 12 * k.prog(t, 4.6, 4.9, k.back), h_P.mint);
    h_ship(c, k, X0, sy + Math.sin(t * 1.7) * 4, .27, Math.sin(t * 1.5) * .03, 'mint', t, 1);
    // the wrong ship appears only once it is more than a ship's width away
    const g = k.prog(t, 5.88, 6.12, k.out);
    if (g > 0) k.alpha(c, g, () => h_ship(c, k, x, sy + 30 * (1 - g) + Math.sin(t * 1.9) * 4 + tip * 6, .27, Math.sin(t * 1.6) * .04 - tip * .16, 'coral', t, 1));
    if (t > 7.95) for (let i = 0; i < 26; i++) { const u = t - 7.95 - k.rand(i + 320) * .5; if (u > 0) { const e = 1190 + k.rand(i + 350) * 55, yy = Math.min(e, 965 + 520 * u * u + 80 * u); h_piece(c, 90 + k.rand(i + 380) * 220, yy, i + Math.min(u, .7) * 5, 20, 13, yy >= e ? .7 : Math.cos(u * 8 + i), h_CC[(i + 2) % 5]); } }
    h_label(c, k, 'TRUE', X0, LY, 46, h_P.mint, k.prog(t, 4.7, 5.0, k.linear), 150);
    h_label(c, k, 'PLOTTED', x, LY, 46, h_P.coral, k.prog(t, 5.9, 6.2, k.linear), 220);
  });
  if (fl > 0) h_shift(c, 0, 950 * (1 - fl), () => h_floor(c, k, t));
  h_open(c, k, t);
};
window.SCENES[0] = (c, t, d, k) => {
  let y = 600 + 135 * k.prog(t, 0, 1.85, k.out);
  if (t > 1.75 && t < 2.5) y += Math.sin(t * 62) * 6 * h_bump(k, t, 1.75, .75);
  y += 16 * k.prog(t, 2.25, 2.48) - 171 * k.prog(t, 2.48, 3.2, k.back);
  const p = k.prog(t, 3.35, 4.6), sw = Math.sin(t * .7) * 6;
  // ball, pole and tower drop out faster than the buildings part, and are gone before the ship settles
  const drop = k.prog(t, 3.35, 4.05, x => x * x), fade = 1 - k.prog(t, 3.75, 4.05, k.linear);
  h_cam(c, k, 1 + .04 * k.prog(t, 0, d, k.linear), 0, 0, () => {
    h_sky(c, k, t, 540, 760); h_cloud(c, k, 190 + t * 7 - p * 300, 560, .8, '#5A2753'); h_cloud(c, k, 900 - t * 6 + p * 300, 650, .9, '#5A2753');
    if (p > .001) {
      h_blob(c, k, 540, 800, 330, 12, .03, h_P.bD, 1); h_blob(c, k, 530, 790, 296, 13, .03, h_P.brass);
      h_sea(c, k, t, 1050);
      h_ship(c, k, 520, k.lerp(1400, 1130, k.prog(t, 3.5, 4.65, k.back)), 1.12, Math.sin(t * 1.9) * .055, 'plum', t);
      h_wave(c, k, 1150, h_P.p3, Math.sin(t * .9) * 40, 18, 125, h_P.mul); h_wave(c, k, 1215, h_P.p2, -Math.sin(t * .8) * 44, 18, 140, h_P.p3); h_floor(c, k, t);
    }
    h_shift(c, -p * 860 + sw * .3, 0, () => h_skyline(c, k, -260, 550, 1180, '#5C2853', 3, 240, 480, '#8F5063'));
    h_shift(c, p * 860 + sw * .3, 0, () => h_skyline(c, k, 540, 1340, 1180, '#5C2853', 9, 240, 480, '#8F5063'));
    h_shift(c, -p * 960 - sw * .6, 0, () => h_skyline(c, k, -260, 350, 1230, h_P.p3, 5, 260, 500, h_P.bD));
    h_shift(c, p * 960 - sw * .6, 0, () => h_skyline(c, k, 735, 1340, 1230, h_P.p3, 14, 260, 500, h_P.bD));
    if (fade > 0) k.alpha(c, fade, () => h_shift(c, 0, drop * 1600, () => {
      h_halo(c, k, 540, y, 215); h_mast(c, k, 540, 478, 970, 24); h_city(c, k, 540, 960, 270, h_P.mul, h_P.m2);
      h_ball(c, k, 540, y, 100, 'brass', (y - 600) * .003, t);
    }));
    h_shift(c, -p * 1000 - sw, 0, () => h_skyline(c, k, -260, 130, 1300, h_P.p2, 21, 430, 640, h_P.brass));
    h_shift(c, p * 1000 - sw, 0, () => h_skyline(c, k, 950, 1340, 1300, h_P.p2, 26, 430, 640, h_P.brass));
    if (p < 1) h_shift(c, 0, p * 1000, () => h_crowd(c, k, t, 1190, h_P.plum, '#42193F', 0, h_bump(k, t, 2.55, .6)));
  });
  h_label(c, k, 'The ball drop', 540, 293, 98, h_P.cream, 1, 860);
  k.at(c, 540, 390, 1 + .07 * h_bump(k, t, 2.55, .5), 0, () => h_label(c, k, 'is backwards', 0, 0, 98, h_P.coral, 1, 860));
  h_close(c, k, t, d);
};

window.SCENES[2] = (c, t, d, k) => {
  const out = k.prog(t, 4.2, 5.2), R = 245, cx = 540, cy = 715, sp = t / d, SL = 170, SR = 210;
  const arc = u => [k.lerp(230, 450, u), 470 - Math.sin(k.lerp(.35, 1.9, u)) * 145];
  const sx = arc(sp)[0], sy = arc(sp)[1];
  h_sky(c, k, t, 230, 560, 1);
  h_shift(c, -out * SL, 0, () => {
    k.path(c, [-1, -.6, -.2, .2, .6, 1, 1.4].map(arc), 1, 'rgba(232,188,116,.35)', 6, true);
    h_cloud(c, k, 330 + t * 9, 640, .7, h_P.mul); h_sea(c, k, t, 960);
    h_sun(c, k, sx, sy, 54 * (1 + .18 * h_bump(k, t, 5.6, .7)), t);
    // sextant: eyepiece rests on the face at eye level, index mirror sits just above the tube
    const up = k.prog(t, .15, 1.2, k.back), hx = 325, hy = k.lerp(1140, 925, up), tilt = .1 * up;
    const mx = hx + 57.5 * Math.sin(tilt), my = hy - 57.5 * Math.cos(tilt);
    h_man(c, k, 215, 880, 2.35, Math.sin(t * 1.2) * .02 - .03 * up, h_P.plum, 'sailor', h_P.brass, h_P.cream);
    k.path(c, [[290, 1100], [415, 1065], [hx + 8, hy + 50]], 1, h_P.p2, 46);
    k.at(c, hx, hy, 1.15, tilt, () => {
      h_paper(c, k, h_P.brass, () => { c.moveTo(0, -70); c.lineTo(66, 44); c.quadraticCurveTo(0, 84, -66, 44); }, .8);
      h_paper(c, k, h_P.p2, () => { c.moveTo(0, -36); c.lineTo(38, 36); c.quadraticCurveTo(0, 56, -38, 36); }, 0);
      h_hand(c, k, 0, -50, Math.PI + Math.sin(t * 1.3) * .3, 112, 11, h_P.bL);
      c.fillStyle = h_P.bD; c.fillRect(-50, -34, 66, 18); c.fillStyle = h_P.bL; c.fillRect(-50, -34, 66, 6); c.fillRect(-60, -37, 12, 24);
      k.at(c, 0, -50, 1, .5, () => { c.fillStyle = h_P.cream; c.fillRect(-6, -14, 12, 28); });
    });
    k.circle(c, hx + 8, hy + 56, 25, h_P.p3);
    const p = k.prog(t, 1.7, 2.35, k.out); if (p > 0) {
      k.path(c, [[mx, my], [sx, sy + 62]], p, 'rgba(191,240,220,.3)', 22); k.path(c, [[mx, my], [sx, sy + 62]], p, h_P.mint, 8);
      k.circle(c, mx, my, 10, h_P.mint);
      if (p >= 1) h_lamp(c, k, sx, sy + 62, 24 + Math.sin(t * 5) * 4);
    }
  });
  h_shift(c, out * SR, 0, () => {
    h_poly(c, k, [[566, -50], [548, 500], [560, 900], [544, 2200], [1400, 2200], [1400, -50]], h_P.p2, 1.6);
    for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? '#43204A' : '#3F1B44'; c.fillRect(572 + i * 128, -20, 118, 1400); }
    k.circle(c, 800, 420, 116, h_P.bD); k.circle(c, 800, 420, 94, h_P.mul); c.save(); c.beginPath(); c.arc(800, 420, 94, 0, k.TAU); c.clip(); c.fillStyle = h_P.m3; c.fillRect(690, 430 + Math.sin(t * 1.4) * 12, 220, 120); c.restore();
    const li = k.prog(t, .5, 1.5, k.back), em = 1 + .07 * h_bump(k, t, 6.6, .6);
    k.at(c, 800, 960, em, 0, () => {
      h_poly(c, k, [[-190, -110], [-176, -110 - 190 * li], [176, -110 - 190 * li], [190, -110]], h_P.bD, 1); h_poly(c, k, [[-160, -118], [-150, -110 - 166 * li], [150, -110 - 166 * li], [160, -118]], h_P.mul);
      h_poly(c, k, [[-200, -112], [200, -110], [192, 190], [-192, 192]], h_P.brass, 1.2); h_poly(c, k, [[-172, -86], [172, -86], [164, 162], [-164, 162]], '#4A2338');
      const g = Math.sin(t * 1.6) * .1; k.at(c, 0, 38, 1, g, () => { k.circle(c, 0, 0, 130, null, h_P.bL, 11); k.circle(c, -130, 0, 13, h_P.bL); k.circle(c, 130, 0, 13, h_P.bL); });
      k.at(c, 0, 38, 1, -g * .6, () => h_clock(c, k, 0, 0, 112, { n: 24, a: t < 4.1 ? .55 : null, b: Math.floor(t * 2) / 60 * k.TAU + .03 * Math.sin(t * 40) * Math.exp(-(t * 2 % 1) * 9), cb: h_P.cD }));
      c.fillStyle = h_P.bL; c.fillRect(-26, 170, 52, 16);
    });
  });
  h_floor(c, k, t);
  // dim the two instruments so the dial owns the frame
  if (out > 0) { c.fillStyle = 'rgba(36,14,42,' + (.62 * out).toFixed(3) + ')'; c.fillRect(0, 0, 1080, 1920); }
  // each source answers with a mint ring when it is named
  const ring = (x, y, a, r0) => { const u = (t - a) / .9; if (u > 0 && u < 1) k.alpha(c, 1 - u, () => k.circle(c, x, y, r0 + 60 * k.out(u), null, h_P.mint, 10 * (1 - u) + 2)); };
  ring(sx - SL * out, sy, 5.6, 70); ring(800 + SR * out, 998, 6.6, 116);
  const L = k.prog(t, 4.05, 5.1), D = k.prog(t, 4.6, 5.4, k.back), wd = k.prog(t, 5.7, 7.2) * Math.PI / 3, G = k.prog(t, 7.15, 7.9);
  if (D > 0) {
    const r = Math.max(1, R * D); h_clock(c, k, cx, cy, r, { n: 24 });
    if (G > 0) k.alpha(c, G, () => h_polar(c, k, cx, cy, r * .86));
    if (wd > .01) { const w = r * (.72 + .14 * G); c.fillStyle = 'rgba(191,240,220,.72)'; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, w, -Math.PI / 2 - wd, -Math.PI / 2); c.closePath(); c.fill(); if (G > 0) { [.4, .7].forEach(q => { c.strokeStyle = 'rgba(43,18,48,' + (.35 * G) + ')'; c.lineWidth = 4; c.beginPath(); c.arc(cx, cy, w * q, -Math.PI / 2 - wd, -Math.PI / 2); c.stroke(); }); } }
  }
  if (L > 0) {
    const ar = Math.sin(L * Math.PI) * 130, len = k.lerp(90, 198, L);
    h_hand(c, k, k.lerp(900, cx, L), k.lerp(998, cy, L) - ar, k.lerp(.55, k.TAU, L), len, 22, h_P.plum);
    h_hand(c, k, k.lerp(260, cx, L), k.lerp(890, cy, L) - ar, k.lerp(-1.2, 0, L) - wd, len * .97, 20, h_P.brass);
    if (L > .95) k.circle(c, cx, cy, 16, h_P.bL);
  }
  h_label(c, k, 'LONGITUDE', 540, 1055, 68, h_P.mint, k.prog(t, 7.3, 7.65, k.linear), 420);
  h_open(c, k, t); h_close(c, k, t, d);
};

window.SCENES[3] = (c, t, d, k) => {
  const z = k.prog(t, 1.65, 2.6), T = [5.0, 5.6, 6.2, 6.8];
  if (z < 1) {
    h_sky(c, k, t, 540, 760);
    h_cam(c, k, 1 + z * 1.6, 0, 0, () => {
      const l0 = 50 - t * 35; h_blob(c, k, 905 + t * 6, 345, 62, 7, .06, h_P.brass, 1); k.circle(c, 893 + t * 6, 334, 42, h_P.bL);
      k.circle(c, 540, 760, 436, 'rgba(163,92,131,.25)'); h_globe(c, k, 540, 760, 395, l0);
      const q = h_proj(-23, 0, l0); if (q[2] > 0) h_lamp(c, k, 540 + q[0] * 395, 760 + q[1] * 395, 34 + Math.sin(t * 6) * 5);
      h_cloud(c, k, 200 + t * 30, 1130, .9, h_P.p3); h_cloud(c, k, 900 - t * 24, 1080, .7, h_P.p3);
    });
  }
  if (z > 0) {
    c.save(); c.beginPath(); c.arc(540, 760, 1400 * z * z, 0, k.TAU); c.clip();
    k.bg(c, h_P.mul, h_P.p3);
    h_cam(c, k, k.lerp(.86, 1, k.prog(t, 1.65, 3, k.out)) + .03 * k.prog(t, 3, d, k.linear), 0, 0, () => {
      const S = Math.sin(t * .5) * 7;
      h_blob(c, k, 90 + S, 860, 520, 41, .12, '#7A3867', 1); h_blob(c, k, 60 + S, 870, 380, 42, .14, h_P.m2, 1); h_blob(c, k, 40 + S, 880, 260, 43, .16, h_P.m3, 1);
      h_blob(c, k, 1130 - S, 340, 260, 44, .14, '#7A3867', 1); h_blob(c, k, 1150 - S, 330, 170, 45, .16, h_P.m2, 1);
      for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(244,221,180,.13)'; c.fillRect(-60 + i * 230, -100, 4, 2200); c.fillRect(-200, 160 + i * 230, 1500, 4); }
      for (let i = 0; i < 24; i++) { c.fillStyle = h_P.brass; c.fillRect(-60 + i * 52, 1010, 32, 9); }
      for (let i = 0; i < 7; i++) { const x = 130 + ((i * 163 + t * 14) % 900), y = 620 + (i * 211 % 560); k.path(c, [[x, y], [x + 20, y + 10], [x + 40, y], [x + 60, y + 10], [x + 80, y]], 1, 'rgba(244,221,180,.2)', 5, true); }
      // single channel buoy, well clear of the measurement
      k.at(c, 935, 1165, 1, Math.sin(t * 2 + 1) * .1, () => { h_poly(c, k, [[-20, 20], [20, 20], [8, -44], [-8, -44]], h_P.brass, .7); k.circle(c, 0, -52, 10, h_P.mint); });
      let n = 0, x = 815; T.forEach(a => { const p = k.prog(t, a, a + .32, k.back); n += t >= a ? 1 : 0; x -= 108 * p; });
      const y = 970, hit = t > 6.95 ? Math.exp(-(t - 6.95) * 4) * Math.sin((t - 6.95) * 34) : 0, tip = k.prog(t, 7.75, 9.1);
      h_rocks(c, k, 128 + hit * 5, 985, 1.02);
      const g = k.prog(t, 4.2, 4.6); h_lamp(c, k, 815, 1070, 30 + 10 * h_bump(k, t, 4.2, .8) + Math.sin(t * 3) * 3);
      h_ship(c, k, 815, y + Math.sin(t * 1.7) * 6, .44, Math.sin(t * 1.5) * .03, 'mint', t, 1);
      if (g > 0) k.alpha(c, .35 + .65 * k.prog(t, 5, 5.4), () => k.alpha(c, g, () => h_ship(c, k, x + hit * 7 + tip * 6, y + Math.sin(t * 1.7) * 6 * (1 - tip) + tip * 22, .44, -.24 * tip + hit * .03 + Math.sin(t * 1.5) * .025, 'coral', t, 1)));
      for (let i = 1; i <= n; i++) k.circle(c, 815 - i * 108, 1070, 12 + 8 * h_bump(k, t, T[i - 1], .35), h_P.coral);
      const m = k.prog(t, 6.95, 7.5, k.out); if (m > 0) k.path(c, [[815, 1105], [815, 1125], [383, 1125], [383, 1105]], m, h_P.cream, 8);
      // the size of the error, centred under its bracket
      h_label(c, k, '1 nautical mile', 599, 1182, 56, h_P.cream, k.prog(t, 7.2, 7.55, k.linear), 440);
      for (let i = 0; i < 9; i++) if (t > 6.9) { const u = t - 6.9 - (i % 3) * .3, q = u > 0 ? u % 1.1 : -1; if (q > 0) k.circle(c, 220 + (k.rand(i + 5) - .4) * 150 * q, 960 - 230 * q + 330 * q * q, 13 * (1 - q / 1.1), h_P.cream); }
      const cp = k.prog(t, 2.2, 2.75, k.back); if (cp > 0) {
        const sh = Math.sin(t * 50) * .05 * h_bump(k, t, 2.7, .6);
        k.at(c, 440, 450, Math.max(.01, cp) * (1 + .05 * T.reduce((a, b) => a + h_bump(k, t, b, .3), 0)), sh, () => { h_poly(c, k, [[-24, -190], [24, -190], [20, -140], [-20, -140]], h_P.bD); let a = 0; T.forEach(b => a += k.prog(t, b, b + .16, k.back) * k.TAU / 60); h_clock(c, k, 0, 0, 160, { n: 60 }); c.fillStyle = 'rgba(255,122,102,.55)'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 128, -Math.PI / 2, -Math.PI / 2 + a); c.closePath(); c.fill(); h_hand(c, k, 0, 0, 0, 122, 13, '#5E9C8A'); h_hand(c, k, 0, 0, a, 126, 13, h_P.cD); k.circle(c, 0, 0, 14, h_P.brass); });
      }
      if (n > 0) h_label(c, k, '+' + n + ' s', 725, 450, 104, h_P.coral, k.clamp((t - T[n - 1]) / .25 + .5), 260);
    });
    h_floor(c, k, t); c.restore();
  }
  h_open(c, k, t); h_close(c, k, t, d);
};

window.SCENES[4] = (c, t, d, k) => {
  h_sky(c, k, t, 620, 640);
  const lit = t >= 7.5, gx = 318, gy = 668, sx = 800, dt = t - 3.3, TK = [4.3, 5.3, 6.18];
  h_blob(c, k, 860, 640, 120, 15, .04, h_P.bD, .8); k.circle(c, 852, 632, 98, h_P.brass);
  h_cloud(c, k, 660 + t * 12, 720, .8, '#5A2753'); h_cloud(c, k, 330 - t * 7, 560, .7, '#5A2753');
  h_poly(c, k, [[-200, 2200], [-200, 960], [40, 930], [330, 990], [520, 1070], [760, 1050], [1000, 1010], [1290, 960], [1290, 2200]], h_P.p3, 1, 1);
  h_sea(c, k, t, 1075);
  h_poly(c, k, [[-200, 2200], [-200, 1080], [60, 1050], [330, 1075], [400, 1190], [440, 2200]], h_P.p2, 1.2);
  h_mast(c, k, 170, 440, 720, 18, 1); h_ball(c, k, 170, 640, 52, 'dark', 0, t);
  h_tower(c, k, 180, 700, 250, 1140); c.fillStyle = h_P.plum; c.beginPath(); c.roundRect(130, 800, 70, 110, [35, 35, 0, 0]); c.fill(); k.circle(c, 165, 850, 24, lit ? h_P.mint : h_P.bD);
  const rec = dt > 0 ? Math.exp(-dt * 5) * 34 : 0, aim = k.prog(t, 2.3, 3.0, k.back);
  k.at(c, 250 - rec, 690, 1, .2 * (1 - aim) - .06, () => { h_poly(c, k, [[-52, -22], [70, -15], [74, 13], [-52, 20]], h_P.brass, .8); h_poly(c, k, [[-52, 0], [74, 0], [74, 13], [-52, 20]], h_P.bD); k.circle(c, -22, 24, 22, h_P.deep); k.circle(c, -22, 24, 9, h_P.brass); });
  if (dt > 0 && dt < 1.5) for (let i = 0; i < 6; i++) { const q = k.clamp(dt / 1.5); k.alpha(c, 1 - q, () => k.circle(c, gx + 20 + i * 22 * k.out(q) * 1.6, gy - 24 * q * (i % 3) - 16 * Math.sin(i * 2), (14 + i * 5) * k.out(k.clamp(q * 4)), i % 2 ? h_P.m3 : h_P.cream)); }
  if (dt >= 0) h_burst(c, k, gx + 8, gy, dt * 2, 80, h_P.coral);
  const D = 500, gone = 1 - k.prog(t, 6.65, 7.0), jol = t > 6.2 ? Math.exp(-(t - 6.2) * 4) * Math.sin((t - 6.2) * 26) : 0;
  const shY = 1150 + Math.sin(t * 1.6) * 7, shR = Math.sin(t * 1.4) * .03 + jol * .05;
  // small crew behind the rail, drawn before the ship so the hull hides their legs
  k.at(c, sx, shY, 1, shR, () => [-55, 28, 72].forEach((q, i) => {
    const cr = k.prog(t, 1.2 + i * .12, 1.7 + i * .12, k.back);
    const my = -71 + 55 * (1 - cr) - 9 * h_bump(k, t, 7.55 + i * .1, .4) - 10 * h_bump(k, t, 8.55 + i * .1, .4) + Math.sin(t * 2.3 + i * 2) * 1.5;
    h_man(c, k, q, my - 1, .325, 0, h_P.bL);
    h_man(c, k, q, my, .28, 0, '#C48BA8', 'sailor', h_P.brass, h_P.cream);
  }));
  h_ship(c, k, sx, shY, .64, shR, 'plum', t, 1, 1);
  k.path(c, [[1000, 1090], [1040, 1190], [1060, 1300]], 1, h_P.bD, 7, true);
  if (dt > 0 && gone > 0) for (let i = 0; i < 5; i++) {
    const u = dt - i * .3; if (u <= 0) continue; const r = Math.min(D + 60, u / 2.9 * D), a = gone * (1 - i * .16) * (r > D ? k.clamp(1 - (r - D) / 60) : 1);
    c.save(); c.globalAlpha = k.clamp(a); c.strokeStyle = i % 2 ? h_P.cL : h_P.coral; c.lineWidth = 17 - i * 2; c.lineCap = 'round'; c.beginPath(); c.arc(gx, gy, Math.max(0, r), -.2, .82); c.stroke(); c.restore();
  }
  h_wave(c, k, 1185, h_P.mul, Math.sin(t * .8 + 1) * 36, 17, 120, h_P.m2); h_wave(c, k, 1235, h_P.p3, -Math.sin(t * .8) * 36, 17, 130, h_P.mul); h_floor(c, k, t);
  if (lit) {
    const ex = 795, ey = 862, f = 1 + .5 * Math.exp(-(t - 7.5) * 4) + .25 * h_bump(k, t, 8.5, .6);
    h_poly(c, k, [[165, 838], [165, 862], [ex + 6, ey + 74 * f], [ex + 6, ey - 74 * f]], 'rgba(191,240,220,.28)'); h_poly(c, k, [[165, 844], [165, 856], [ex, ey + 30 * f], [ex, ey - 30 * f]], 'rgba(191,240,220,.5)'); k.path(c, [[165, 850], [ex, ey]], 1, h_P.mint, 11);
    h_lamp(c, k, 165, 850, 62 + Math.sin(t * 4) * 4); h_lamp(c, k, ex, ey, 74 * f); h_burst(c, k, ex, ey, t - 7.5, 150); h_burst(c, k, ex, ey, t - 8.5, 120);
  }
  const cp = k.prog(t, 1.1, 1.6, k.back); if (cp > 0) {
    // three ticks for sound, then back to exactly 12 before the beam, and it stays there
    let a = 0;
    if (t < 7.2) { a = Math.sin(t * 4.2) * 1.1 * (1 - k.prog(t, 2.0, 3.0)); TK.forEach(b => a += k.prog(t, b, b + .15, k.back) * k.TAU / 12); a -= k.prog(t, 6.65, 7.2) * k.TAU / 4; }
    k.at(c, 470, 410, Math.max(.01, cp) * (1 + .06 * (h_bump(k, t, 4.3, .3) + h_bump(k, t, 5.3, .3) + h_bump(k, t, 6.18, .3) + h_bump(k, t, 8.5, .4))), 0, () => {
      h_poly(c, k, [[-20, -172], [20, -172], [16, -130], [-16, -130]], h_P.bD); h_clock(c, k, 0, 0, 142, { b: a, cb: lit ? '#437767' : t > 3.2 && t < 7 ? h_P.cD : h_P.mul });
      if (lit) k.circle(c, 0, 0, 133, null, h_P.mint, 9);
    });
  }
  // coral counter steps with every tick, then clears for the mint reading
  const n = TK.filter(b => t >= b).length;
  if (n > 0 && t < 7.1) h_label(c, k, n + ' s', 790, 410, 66 * (1 + .25 * h_bump(k, t, TK[n - 1], .3)), h_P.coral, k.clamp((t - TK[n - 1]) / .2 + .5) * (1 - k.prog(t, 6.85, 7.1)), 310);
  if (t > 7.7) h_label(c, k, '0.000003 s', 790, 410, 66, h_P.mint, k.prog(t, 7.7, 8.05, k.linear), 310);
  h_open(c, k, t); h_close(c, k, t, d);
};

window.SCENES[8] = (c, t, d, k) => {
  const ph = t - d, y = k.lerp(580, 860, k.prog(t, 2.4, 7.8, k.linear)) - 260 * k.prog(t, 8.5, d - .02);
  const sink = k.prog(t, 3.75, 4.6, k.in), hop = h_bump(k, t, 2.4, .6) * .5 + h_bump(k, t, 7.8, .7);
  // the chart holds its full height through the landing and confetti, then drops quickly behind the front waves
  const fl = k.prog(t, 3.65, 4.2, k.out) * (1 - k.prog(t, 9.47, 9.92)), up = k.prog(t, 4.1, 4.75, k.out) * (1 - k.prog(t, 9.17, 9.5, x => x * x));
  h_cam(c, k, 1 + .05 * (1 - k.prog(t, 0, 4.5)), 0, 0, () => {
    h_street(c, k, ph, y, { hop });
    if (t > 7.8) h_burst(c, k, 540, 860, t - 7.8, 330);
    if (sink < 1) h_shift(c, 0, 900 * sink, () => {
      const sn = k.prog(t, 2.4, 2.56, k.back), pk = k.prog(t, 2.95, 3.6), br = Math.sin(t * 1.5) * 4;
      const hx = k.lerp(640, 400, pk), hy = k.lerp(1075, 1215, pk) + br - 16 * h_bump(k, t, 2.2, .5);
      h_blob(c, k, 335, 930, 190, 81, .05, 'rgba(201,139,60,.28)');
      h_man(c, k, 330, 940 + br, 2.35, .05 * k.prog(t, 1.6, 2.2) - .05 * pk, h_P.m2, 'peak', h_P.bL, h_P.plum);
      k.at(c, 330, 940 + br, 2.35, 0, () => { h_poly(c, k, [[-15, 42], [0, 84], [15, 42], [26, 48], [6, 140], [-6, 140], [-26, 48]], h_P.mul); [92, 116].forEach(q => { k.circle(c, -20, q, 4, h_P.bL); k.circle(c, 20, q, 4, h_P.bL); }); });
      const cs = 1 - k.prog(t, 3.3, 3.62); if (cs > .02) { const T = k.lerp(11.86 + t * .012, 12, sn); h_burst(c, k, hx, hy, t - 2.42, 190, h_P.coral); h_poly(c, k, [[hx - 18 * cs, hy - 142 * cs], [hx + 18 * cs, hy - 142 * cs], [hx + 14 * cs, hy - 100 * cs], [hx - 14 * cs, hy - 100 * cs]], h_P.bD); h_clock(c, k, hx, hy, 116 * cs * (1 + .1 * h_bump(k, t, 2.4, .35)), { a: T / 12 * k.TAU, b: T * k.TAU, cb: t > 2.4 ? h_P.cD : h_P.mul }); }
      k.path(c, [[445, 1165 + br], [k.lerp(530, 500, pk), 1255], [hx - 12, hy + 92 - 70 * pk]], 1, h_P.m3, 50); k.circle(c, hx - 8, hy + 88 - 70 * pk, 30, h_P.plum);
      h_wave(c, k, 1285, h_P.plum, Math.sin(ph * .8) * 30, 15, 140, h_P.p3);
    });
  });
  if (t > 7.75) for (let i = 0; i < 70; i++) { const u = t - 7.75 - k.rand(i + 20) * .22; if (u > 0) { const cy = -40 - k.rand(i + 120) * 260 + 560 * u + 240 * u * u; if (cy < 1290) h_piece(c, k.rand(i + 170) * 1080 + Math.sin(u * 4 + i) * 34, cy, u * 4 + i, 28, 18, Math.cos(u * 7 + i), h_CC[i % 5]); } }
  if (up > 0) h_shift(c, 0, 380 * (1 - up), () => {
    const X0 = 850, ST = 44, RY = 1012, LY = 1070, sy = 1235;
    h_wave(c, k, 952, h_P.mul, Math.sin(t * .7) * 26, 13, 108, h_P.m3);
    h_blob(c, k, 150, 1210, 130, 84, .16, '#7A3867', .8); h_blob(c, k, 970, 1230, 120, 85, .16, '#7A3867', .8);
    for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(244,221,180,.12)'; c.fillRect(60 + i * 192, 990, 4, 320); }
    const st = k.clamp((t - 5.3) / 1.8) * 15, n = Math.floor(st), pos = Math.min(15, n + k.out(k.clamp((st - n) * 1.7))), x = X0 - pos * ST, tip = k.prog(t, 7.7, 8.5);
    // ruler runs above the ships
    c.fillStyle = h_P.brass; c.fillRect(X0 - 15 * ST, RY - 3, 15 * ST, 7);
    if (pos > 0) { c.fillStyle = h_P.coral; c.fillRect(x, RY - 3, X0 - x, 7); }
    for (let i = 0; i < 16; i++) { const p = k.prog(t, 4.45 + i * .04, 4.75 + i * .04, k.back), on = i <= pos + .01 && t > 5.3; c.fillStyle = i === 0 ? h_P.mint : on ? h_P.coral : h_P.bL; const h = Math.max(0, (i % 5 === 0 ? 40 : 26) * p); c.fillRect(X0 - i * ST - 4, RY - h / 2, 8, h); }
    if (t > 5.3) k.circle(c, x, RY, 14 * k.prog(t, 5.3, 5.5, k.back), h_P.coral);
    k.circle(c, X0, RY, 12 * k.prog(t, 4.6, 4.9, k.back), h_P.mint);
    h_ship(c, k, X0, sy + Math.sin(t * 1.7) * 4, .27, Math.sin(t * 1.5) * .03, 'mint', t, 1);
    // the wrong ship appears only once it is more than a ship's width away
    const g = k.prog(t, 5.88, 6.12, k.out);
    if (g > 0) k.alpha(c, g, () => h_ship(c, k, x, sy + 30 * (1 - g) + Math.sin(t * 1.9) * 4 + tip * 6, .27, Math.sin(t * 1.6) * .04 - tip * .16, 'coral', t, 1));
    if (t > 7.95) for (let i = 0; i < 32; i++) { const u = t - 7.95 - k.rand(i + 320) * .8; if (u > 0) { const e = 1190 + k.rand(i + 350) * 55, yy = Math.min(e, 965 + 520 * u * u + 80 * u); h_piece(c, 90 + k.rand(i + 380) * 220, yy, i + Math.min(u, .7) * 5, 20, 13, yy >= e ? .7 : Math.cos(u * 8 + i), h_CC[(i + 2) % 5]); } }
    h_label(c, k, 'TRUE', X0, LY, 46, h_P.mint, k.prog(t, 4.7, 5.0, k.linear), 150);
    h_label(c, k, 'PLOTTED', x, LY, 46, h_P.coral, k.prog(t, 5.9, 6.2, k.linear), 220);
  });
  if (fl > 0) h_shift(c, 0, 950 * (1 - fl), () => h_floor(c, k, t));
  h_open(c, k, t);
};
window.SCENES[2] = (c, t, d, k) => {
  const out = k.prog(t, 4.2, 5.2), R = 245, cx = 540, cy = 715, sp = t / d, SL = 170, SR = 210;
  const arc = u => [k.lerp(230, 450, u), 470 - Math.sin(k.lerp(.35, 1.9, u)) * 145];
  const sx = arc(sp)[0], sy = arc(sp)[1];
  h_sky(c, k, t, 230, 560, 1);
  h_shift(c, -out * SL, 0, () => {
    k.path(c, [-1, -.6, -.2, .2, .6, 1, 1.4].map(arc), 1, 'rgba(232,188,116,.35)', 6, true);
    h_cloud(c, k, 330 + t * 9, 640, .7, h_P.mul); h_sea(c, k, t, 960);
    h_sun(c, k, sx, sy, 54 * (1 + .18 * h_bump(k, t, 5.6, .7)), t);
    // sextant: eyepiece rests on the face at eye level, index mirror sits just above the tube
    const up = k.prog(t, .15, 1.2, k.back), hx = 325, hy = k.lerp(1140, 925, up), tilt = .1 * up;
    const mx = hx + 57.5 * Math.sin(tilt), my = hy - 57.5 * Math.cos(tilt);
    h_man(c, k, 215, 880, 2.35, Math.sin(t * 1.2) * .02 - .03 * up, h_P.plum, 'sailor', h_P.brass, h_P.cream);
    k.path(c, [[290, 1100], [415, 1065], [hx + 8, hy + 50]], 1, h_P.p2, 46);
    k.at(c, hx, hy, 1.15, tilt, () => {
      h_paper(c, k, h_P.brass, () => { c.moveTo(0, -70); c.lineTo(66, 44); c.quadraticCurveTo(0, 84, -66, 44); }, .8);
      h_paper(c, k, h_P.p2, () => { c.moveTo(0, -36); c.lineTo(38, 36); c.quadraticCurveTo(0, 56, -38, 36); }, 0);
      h_hand(c, k, 0, -50, Math.PI + Math.sin(t * 1.3) * .3, 112, 11, h_P.bL);
      c.fillStyle = h_P.bD; c.fillRect(-50, -34, 66, 18); c.fillStyle = h_P.bL; c.fillRect(-50, -34, 66, 6); c.fillRect(-60, -37, 12, 24);
      k.at(c, 0, -50, 1, .5, () => { c.fillStyle = h_P.cream; c.fillRect(-6, -14, 12, 28); });
    });
    k.circle(c, hx + 8, hy + 56, 25, h_P.p3);
    const p = k.prog(t, 1.7, 2.35, k.out); if (p > 0) {
      k.path(c, [[mx, my], [sx, sy + 62]], p, 'rgba(191,240,220,.3)', 22); k.path(c, [[mx, my], [sx, sy + 62]], p, h_P.mint, 8);
      k.circle(c, mx, my, 10, h_P.mint);
      if (p >= 1) h_lamp(c, k, sx, sy + 62, 24 + Math.sin(t * 5) * 4);
    }
  });
  h_shift(c, out * SR, 0, () => {
    h_poly(c, k, [[566, -50], [548, 500], [560, 900], [544, 2200], [1400, 2200], [1400, -50]], h_P.p2, 1.6);
    for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? '#43204A' : '#3F1B44'; c.fillRect(572 + i * 128, -20, 118, 1400); }
    k.circle(c, 800, 420, 116, h_P.bD); k.circle(c, 800, 420, 94, h_P.mul); c.save(); c.beginPath(); c.arc(800, 420, 94, 0, k.TAU); c.clip(); c.fillStyle = h_P.m3; c.fillRect(690, 430 + Math.sin(t * 1.4) * 12, 220, 120); c.restore();
    const li = k.prog(t, .5, 1.5, k.back), em = 1 + .07 * h_bump(k, t, 6.6, .6);
    k.at(c, 800, 960, em, 0, () => {
      h_poly(c, k, [[-190, -110], [-176, -110 - 190 * li], [176, -110 - 190 * li], [190, -110]], h_P.bD, 1); h_poly(c, k, [[-160, -118], [-150, -110 - 166 * li], [150, -110 - 166 * li], [160, -118]], h_P.mul);
      h_poly(c, k, [[-200, -112], [200, -110], [192, 190], [-192, 192]], h_P.brass, 1.2); h_poly(c, k, [[-172, -86], [172, -86], [164, 162], [-164, 162]], '#4A2338');
      const g = Math.sin(t * 1.6) * .1; k.at(c, 0, 38, 1, g, () => { k.circle(c, 0, 0, 130, null, h_P.bL, 11); k.circle(c, -130, 0, 13, h_P.bL); k.circle(c, 130, 0, 13, h_P.bL); });
      k.at(c, 0, 38, 1, -g * .6, () => h_clock(c, k, 0, 0, 112, { n: 24, a: t < 4.1 ? .55 : null, b: Math.floor(t * 2) / 60 * k.TAU + .03 * Math.sin(t * 40) * Math.exp(-(t * 2 % 1) * 9), cb: h_P.cD }));
      c.fillStyle = h_P.bL; c.fillRect(-26, 170, 52, 16);
    });
  });
  h_floor(c, k, t);
  // dim the two instruments so the dial owns the frame
  if (out > 0) { c.fillStyle = 'rgba(36,14,42,' + (.62 * out).toFixed(3) + ')'; c.fillRect(0, 0, 1080, 1920); }
  // each source answers with a mint ring when it is named
  const ring = (x, y, a, r0) => { const u = (t - a) / .9; if (u > 0 && u < 1) k.alpha(c, 1 - u, () => k.circle(c, x, y, r0 + 60 * k.out(u), null, h_P.mint, 10 * (1 - u) + 2)); };
  ring(sx - SL * out, sy, 5.6, 70); ring(800 + SR * out, 998, 6.6, 116);
  const L = k.prog(t, 4.05, 5.1), D = k.prog(t, 4.6, 5.4, k.back), wd = k.prog(t, 5.7, 7.2) * Math.PI / 3, G = k.prog(t, 7.15, 7.9);
  if (D > 0) {
    const r = Math.max(1, R * D); h_clock(c, k, cx, cy, r, { n: 24 });
    if (G > 0) k.alpha(c, G, () => h_polar(c, k, cx, cy, r * .86));
    if (wd > .01) { const w = r * (.72 + .14 * G); c.fillStyle = 'rgba(191,240,220,.72)'; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, w, -Math.PI / 2 - wd, -Math.PI / 2); c.closePath(); c.fill(); if (G > 0) { [.4, .7].forEach(q => { c.strokeStyle = 'rgba(43,18,48,' + (.35 * G) + ')'; c.lineWidth = 4; c.beginPath(); c.arc(cx, cy, w * q, -Math.PI / 2 - wd, -Math.PI / 2); c.stroke(); }); } }
  }
  if (L > 0) {
    const ar = Math.sin(L * Math.PI) * 130, len = k.lerp(76, 198, L), len2 = k.lerp(90, 198, L);
    const ax = k.lerp(800, cx, L), ay = k.lerp(998, cy, L) - ar, aa = k.lerp(.55, k.TAU, L);
    // cream cut-paper edge keeps the dark hand readable while it crosses the box and wall
    const edge = 1 - k.prog(t, 5.1, 5.4, k.linear);
    if (edge > 0) k.alpha(c, edge, () => k.at(c, ax, ay, 1, aa, () => {
      c.beginPath(); h_trace(c, [[-11, len * .16], [11, len * .16], [13.6, -len * .62], [0, -len], [-13.6, -len * .62]]);
      c.strokeStyle = h_P.cream; c.lineWidth = 16; c.lineJoin = 'round'; c.stroke();
    }));
    h_hand(c, k, ax, ay, aa, len, 22, h_P.plum);
    h_hand(c, k, k.lerp(260, cx, L), k.lerp(890, cy, L) - ar, k.lerp(-1.2, 0, L) - wd, len2 * .97, 20, h_P.brass);
    if (L > .95) k.circle(c, cx, cy, 16, h_P.bL);
  }
  h_label(c, k, 'LONGITUDE', 540, 1055, 68, h_P.mint, k.prog(t, 7.3, 7.65, k.linear), 420);
  h_open(c, k, t); h_close(c, k, t, d);
};

window.SCENES[3] = (c, t, d, k) => {
  const z = k.prog(t, 1.65, 2.6), T = [5.0, 5.6, 6.2, 6.8];
  // flat one-colour ship, same outline as h_ship flipped at .44
  const ghost = (x, y, rot, col) => {
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(-.44, .44); c.fillStyle = col;
    const P = pts => { c.beginPath(); h_trace(c, pts); c.fill(); };
    P([[240, -100], [372, -150], [374, -141], [246, -80]]); P([[172, -370], [362, -146], [214, -132]]);
    [[-150, 385], [8, 470], [156, 392]].forEach((m, i) => {
      const mx = m[0], H = m[1]; P([[mx - 7, -60], [mx - 4, -H], [mx + 4, -H], [mx + 7, -60]]);
      for (let j = 0; j < 3; j++) {
        const h = (H - 105) / 3, yt = -H + 24 + j * h, yb = yt + h - 9, wt = 34 + j * 13, wb = 46 + j * 13, b = 12 + Math.sin(t * 1.9 + i + j * .6) * 6;
        c.beginPath(); c.moveTo(mx - wt, yt); c.lineTo(mx + wt, yt); c.quadraticCurveTo(mx + wt + b + 12, (yt + yb) / 2, mx + wb, yb); c.quadraticCurveTo(mx, yb - 20, mx - wb, yb); c.quadraticCurveTo(mx - wb + b + 6, (yt + yb) / 2, mx - wt, yt); c.fill();
        c.fillRect(mx - wt - 8, yt - 5, wt * 2 + 16, 7);
      }
      const f = Math.sin(t * 5 + i) * 6; P([[mx, -H - 4], [mx - 46, -H + 6 + f], [mx, -H + 18]]);
    });
    c.beginPath(); c.moveTo(-276, -104); c.lineTo(-196, -98); c.lineTo(-190, -72); c.quadraticCurveTo(20, -40, 226, -84); c.lineTo(286, -102); c.quadraticCurveTo(262, -6, 196, 52); c.lineTo(-214, 52); c.quadraticCurveTo(-262, 0, -276, -104); c.fill();
    c.restore();
  };
  if (z < 1) {
    h_sky(c, k, t, 540, 760);
    h_cam(c, k, 1 + z * 1.6, 0, 0, () => {
      const l0 = 50 - t * 35; h_blob(c, k, 905 + t * 6, 345, 62, 7, .06, h_P.brass, 1); k.circle(c, 893 + t * 6, 334, 42, h_P.bL);
      k.circle(c, 540, 760, 436, 'rgba(163,92,131,.25)'); h_globe(c, k, 540, 760, 395, l0);
      const q = h_proj(-23, 0, l0); if (q[2] > 0) h_lamp(c, k, 540 + q[0] * 395, 760 + q[1] * 395, 34 + Math.sin(t * 6) * 5);
      h_cloud(c, k, 200 + t * 30, 1130, .9, h_P.p3); h_cloud(c, k, 900 - t * 24, 1080, .7, h_P.p3);
    });
  }
  if (z > 0) {
    c.save(); c.beginPath(); c.arc(540, 760, 1400 * z * z, 0, k.TAU); c.clip();
    k.bg(c, h_P.mul, h_P.p3);
    h_cam(c, k, k.lerp(.86, 1, k.prog(t, 1.65, 3, k.out)) + .03 * k.prog(t, 3, d, k.linear), 0, 0, () => {
      const S = Math.sin(t * .5) * 7;
      h_blob(c, k, 90 + S, 860, 520, 41, .12, '#7A3867', 1); h_blob(c, k, 60 + S, 870, 380, 42, .14, h_P.m2, 1); h_blob(c, k, 40 + S, 880, 260, 43, .16, h_P.m3, 1);
      h_blob(c, k, 1130 - S, 340, 260, 44, .14, '#7A3867', 1); h_blob(c, k, 1150 - S, 330, 170, 45, .16, h_P.m2, 1);
      for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(244,221,180,.13)'; c.fillRect(-60 + i * 230, -100, 4, 2200); c.fillRect(-200, 160 + i * 230, 1500, 4); }
      for (let i = 0; i < 24; i++) { c.fillStyle = h_P.brass; c.fillRect(-60 + i * 52, 1010, 32, 9); }
      for (let i = 0; i < 7; i++) { const x = 130 + ((i * 163 + t * 14) % 900), y = 620 + (i * 211 % 560); k.path(c, [[x, y], [x + 20, y + 10], [x + 40, y], [x + 60, y + 10], [x + 80, y]], 1, 'rgba(244,221,180,.2)', 5, true); }
      // single channel buoy, well clear of the measurement
      k.at(c, 935, 1165, 1, Math.sin(t * 2 + 1) * .1, () => { h_poly(c, k, [[-20, 20], [20, 20], [8, -44], [-8, -44]], h_P.brass, .7); k.circle(c, 0, -52, 10, h_P.mint); });
      let n = 0, x = 815; T.forEach(a => { const p = k.prog(t, a, a + .32, k.back); n += t >= a ? 1 : 0; x -= 108 * p; });
      const y = 970, hit = t > 6.95 ? Math.exp(-(t - 6.95) * 4) * Math.sin((t - 6.95) * 34) : 0, tip = k.prog(t, 7.75, 9.1);
      h_rocks(c, k, 128 + hit * 5, 985, 1.02);
      h_lamp(c, k, 815, 1070, 30 + 10 * h_bump(k, t, 4.2, .8) + Math.sin(t * 3) * 3);
      // the wrong ship slides out from behind the true one as a flat ghost, and gains detail once it is clear
      if (t >= T[0]) {
        const gx = x + hit * 7 + tip * 6, gy = y + Math.sin(t * 1.7) * 6 * (1 - tip) + tip * 22, gr = -.24 * tip + hit * .03 + Math.sin(t * 1.5) * .025, full = k.prog(t, 6.35, 6.65, k.linear);
        if (full < 1) ghost(gx, gy, gr, h_mix('#5E2955', h_P.coral, .5));
        if (full > 0) k.alpha(c, full, () => h_ship(c, k, gx, gy, .44, gr, 'coral', t, 1));
      }
      h_ship(c, k, 815, y + Math.sin(t * 1.7) * 6, .44, Math.sin(t * 1.5) * .03, 'mint', t, 1);
      for (let i = 1; i <= n; i++) k.circle(c, 815 - i * 108, 1070, 12 + 8 * h_bump(k, t, T[i - 1], .35), h_P.coral);
      const m = k.prog(t, 6.95, 7.5, k.out); if (m > 0) k.path(c, [[815, 1105], [815, 1125], [383, 1125], [383, 1105]], m, h_P.cream, 8);
      // the size of the error, centred under its bracket
      h_label(c, k, '1 nautical mile', 599, 1182, 56, h_P.cream, k.prog(t, 7.2, 7.55, k.linear), 440);
      for (let i = 0; i < 9; i++) if (t > 6.9) { const u = t - 6.9 - (i % 3) * .3, q = u > 0 ? u % 1.1 : -1; if (q > 0) k.circle(c, 220 + (k.rand(i + 5) - .4) * 150 * q, 960 - 230 * q + 330 * q * q, 13 * (1 - q / 1.1), h_P.cream); }
      const cp = k.prog(t, 2.2, 2.75, k.back); if (cp > 0) {
        const sh = Math.sin(t * 50) * .05 * h_bump(k, t, 2.7, .6);
        k.at(c, 428, 450, Math.max(.01, cp) * (1 + .05 * T.reduce((a, b) => a + h_bump(k, t, b, .3), 0)), sh, () => { h_poly(c, k, [[-24, -190], [24, -190], [20, -140], [-20, -140]], h_P.bD); let a = 0; T.forEach(b => a += k.prog(t, b, b + .16, k.back) * k.TAU / 60); h_clock(c, k, 0, 0, 160, { n: 60 }); c.fillStyle = 'rgba(255,122,102,.55)'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 128, -Math.PI / 2, -Math.PI / 2 + a); c.closePath(); c.fill(); h_hand(c, k, 0, 0, 0, 122, 13, '#5E9C8A'); h_hand(c, k, 0, 0, a, 126, 13, h_P.cD); k.circle(c, 0, 0, 14, h_P.brass); });
      }
      if (n > 0) h_label(c, k, '+' + n + ' s', 740, 450, 104, h_P.coral, k.clamp((t - T[n - 1]) / .25 + .5), 260);
    });
    h_floor(c, k, t); c.restore();
  }
  h_open(c, k, t); h_close(c, k, t, d);
};

window.SCENES[4] = (c, t, d, k) => {
  h_sky(c, k, t, 620, 640);
  const lit = t >= 7.5, gx = 318, gy = 668, sx = 800, dt = t - 3.3, TK = [4.3, 5.3, 6.18];
  // the time ball climbs to the masthead during the reset, ready to give the light signal
  const bx = 170, by = 640 - 90 * k.prog(t, 6.65, 7.35);
  h_blob(c, k, 860, 640, 120, 15, .04, h_P.bD, .8); k.circle(c, 852, 632, 98, h_P.brass);
  h_cloud(c, k, 660 + t * 12, 720, .8, '#5A2753'); h_cloud(c, k, 330 - t * 7, 560, .7, '#5A2753');
  h_poly(c, k, [[-200, 2200], [-200, 960], [40, 930], [330, 990], [520, 1070], [760, 1050], [1000, 1010], [1290, 960], [1290, 2200]], h_P.p3, 1, 1);
  h_sea(c, k, t, 1075);
  h_poly(c, k, [[-200, 2200], [-200, 1080], [60, 1050], [330, 1075], [400, 1190], [440, 2200]], h_P.p2, 1.2);
  h_mast(c, k, bx, 440, 720, 18, 1); h_ball(c, k, bx, by, 52, 'dark', 0, t);
  h_tower(c, k, 180, 700, 250, 1140); c.fillStyle = h_P.plum; c.beginPath(); c.roundRect(130, 800, 70, 110, [35, 35, 0, 0]); c.fill(); k.circle(c, 165, 850, 24, h_P.bD);
  const rec = dt > 0 ? Math.exp(-dt * 5) * 34 : 0, aim = k.prog(t, 2.3, 3.0, k.back);
  k.at(c, 250 - rec, 690, 1, .2 * (1 - aim) - .06, () => { h_poly(c, k, [[-52, -22], [70, -15], [74, 13], [-52, 20]], h_P.brass, .8); h_poly(c, k, [[-52, 0], [74, 0], [74, 13], [-52, 20]], h_P.bD); k.circle(c, -22, 24, 22, h_P.deep); k.circle(c, -22, 24, 9, h_P.brass); });
  if (dt > 0 && dt < 1.5) for (let i = 0; i < 6; i++) { const q = k.clamp(dt / 1.5); k.alpha(c, 1 - q, () => k.circle(c, gx + 20 + i * 22 * k.out(q) * 1.6, gy - 24 * q * (i % 3) - 16 * Math.sin(i * 2), (14 + i * 5) * k.out(k.clamp(q * 4)), i % 2 ? h_P.m3 : h_P.cream)); }
  if (dt >= 0) h_burst(c, k, gx + 8, gy, dt * 2, 80, h_P.coral);
  const D = 500, gone = 1 - k.prog(t, 6.65, 7.0), jol = t > 6.2 ? Math.exp(-(t - 6.2) * 4) * Math.sin((t - 6.2) * 26) : 0;
  const shY = 1150 + Math.sin(t * 1.6) * 7, shR = Math.sin(t * 1.4) * .03 + jol * .05;
  // small crew behind the rail, drawn before the ship so the hull hides their legs
  k.at(c, sx, shY, 1, shR, () => [-55, 28, 72].forEach((q, i) => {
    const cr = k.prog(t, 1.2 + i * .12, 1.7 + i * .12, k.back);
    const my = -71 + 55 * (1 - cr) - 9 * h_bump(k, t, 7.55 + i * .1, .4) - 10 * h_bump(k, t, 8.55 + i * .1, .4) + Math.sin(t * 2.3 + i * 2) * 1.5;
    h_man(c, k, q, my - 1, .325, 0, h_P.bL);
    h_man(c, k, q, my, .28, 0, '#C48BA8', 'sailor', h_P.brass, h_P.cream);
  }));
  h_ship(c, k, sx, shY, .64, shR, 'plum', t, 1, 1);
  k.path(c, [[1000, 1090], [1040, 1190], [1060, 1300]], 1, h_P.bD, 7, true);
  if (dt > 0 && gone > 0) for (let i = 0; i < 5; i++) {
    const u = dt - i * .3; if (u <= 0) continue; const r = Math.min(D + 60, u / 2.9 * D), a = gone * (1 - i * .16) * (r > D ? k.clamp(1 - (r - D) / 60) : 1);
    c.save(); c.globalAlpha = k.clamp(a); c.strokeStyle = i % 2 ? h_P.cL : h_P.coral; c.lineWidth = 17 - i * 2; c.lineCap = 'round'; c.beginPath(); c.arc(gx, gy, Math.max(0, r), -.2, .82); c.stroke(); c.restore();
  }
  h_wave(c, k, 1185, h_P.mul, Math.sin(t * .8 + 1) * 36, 17, 120, h_P.m2); h_wave(c, k, 1235, h_P.p3, -Math.sin(t * .8) * 36, 17, 130, h_P.mul); h_floor(c, k, t);
  if (lit) {
    const ex = 795, ey = 862, f = 1 + .5 * Math.exp(-(t - 7.5) * 4) + .25 * h_bump(k, t, 8.5, .6);
    h_halo(c, k, bx, by, 96 + Math.sin(t * 4) * 4, '191,240,220', .2);
    h_poly(c, k, [[bx, by - 14], [bx, by + 14], [ex + 6, ey + 74 * f], [ex + 6, ey - 74 * f]], 'rgba(191,240,220,.28)'); h_poly(c, k, [[bx, by - 7], [bx, by + 7], [ex, ey + 30 * f], [ex, ey - 30 * f]], 'rgba(191,240,220,.5)'); k.path(c, [[bx, by], [ex, ey]], 1, h_P.mint, 11);
    // the ball sits over the start of the beam, rimmed in mint, so the light clearly leaves the ball
    h_burst(c, k, bx, by, t - 7.5, 86);
    h_ball(c, k, bx, by, 52, 'dark', 0, t); k.circle(c, bx, by, 52, null, h_P.mint, 9); k.circle(c, bx, by, 17 + 4 * h_bump(k, t, 8.5, .5), h_P.mint);
    h_lamp(c, k, ex, ey, 74 * f); h_burst(c, k, ex, ey, t - 7.5, 150); h_burst(c, k, ex, ey, t - 8.5, 120);
  }
  const cp = k.prog(t, 1.1, 1.6, k.back); if (cp > 0) {
    // three ticks for sound, then back to exactly 12 before the beam, and it stays there
    let a = 0;
    if (t < 7.2) { a = Math.sin(t * 4.2) * 1.1 * (1 - k.prog(t, 2.0, 3.0)); TK.forEach(b => a += k.prog(t, b, b + .15, k.back) * k.TAU / 12); a -= k.prog(t, 6.65, 7.2) * k.TAU / 4; }
    k.at(c, 470, 410, Math.max(.01, cp) * (1 + .06 * (h_bump(k, t, 4.3, .3) + h_bump(k, t, 5.3, .3) + h_bump(k, t, 6.18, .3) + h_bump(k, t, 8.5, .4))), 0, () => {
      h_poly(c, k, [[-20, -172], [20, -172], [16, -130], [-16, -130]], h_P.bD); h_clock(c, k, 0, 0, 142, { b: a, cb: lit ? '#437767' : t > 3.2 && t < 7 ? h_P.cD : h_P.mul });
      if (lit) k.circle(c, 0, 0, 133, null, h_P.mint, 9);
    });
  }
  // both readings share one left edge, just right of the watch rim
  const read = (s, size, col, p) => { if (p > 0) k.at(c, 638, 410, Math.max(0, k.back(k.clamp(p))), 0, () => { k.text(c, s, 4, 6, size, 'rgba(16,4,20,.6)', { align: 'left', maxW: 300 }); k.text(c, s, 0, 0, size, col, { align: 'left', maxW: 300 }); }); };
  const n = TK.filter(b => t >= b).length;
  if (n > 0 && t < 7.1) read(n + ' s', 84 * (1 + .2 * h_bump(k, t, TK[n - 1], .3)), h_P.coral, k.clamp((t - TK[n - 1]) / .2 + .5) * (1 - k.prog(t, 6.85, 7.1)));
  if (t > 7.7) read('0.000003 s', 66, h_P.mint, k.prog(t, 7.7, 8.05, k.linear));
  h_open(c, k, t); h_close(c, k, t, d);
};

window.SCENES[8] = (c, t, d, k) => {
  const ph = t - d, y = k.lerp(580, 860, k.prog(t, 2.4, 7.8, k.linear)) - 260 * k.prog(t, 8.5, d - .02);
  const sink = k.prog(t, 3.75, 4.6, k.in), hop = h_bump(k, t, 2.4, .6) * .5 + h_bump(k, t, 7.8, .7);
  // the chart holds its full height through the landing and confetti, then drops quickly behind the front waves
  const fl = k.prog(t, 3.65, 4.2, k.out) * (1 - k.prog(t, 9.47, 9.92)), up = k.prog(t, 4.1, 4.75, k.out) * (1 - k.prog(t, 9.17, 9.5, x => x * x));
  h_cam(c, k, 1 + .05 * (1 - k.prog(t, 0, 4.5)), 0, 0, () => {
    h_street(c, k, ph, y, { hop });
    if (t > 7.8) h_burst(c, k, 540, 860, t - 7.8, 330);
    if (sink < 1) h_shift(c, 0, 900 * sink, () => {
      const sn = k.prog(t, 2.4, 2.56, k.back), pk = k.prog(t, 2.95, 3.6), br = Math.sin(t * 1.5) * 4;
      const hx = k.lerp(640, 400, pk), hy = k.lerp(1075, 1215, pk) + br - 16 * h_bump(k, t, 2.2, .5);
      h_blob(c, k, 335, 930, 190, 81, .05, 'rgba(201,139,60,.28)');
      h_man(c, k, 330, 940 + br, 2.35, .05 * k.prog(t, 1.6, 2.2) - .05 * pk, h_P.m2, 'peak', h_P.bL, h_P.plum);
      k.at(c, 330, 940 + br, 2.35, 0, () => { h_poly(c, k, [[-15, 42], [0, 84], [15, 42], [26, 48], [6, 140], [-6, 140], [-26, 48]], h_P.mul); [92, 116].forEach(q => { k.circle(c, -20, q, 4, h_P.bL); k.circle(c, 20, q, 4, h_P.bL); }); });
      const cs = 1 - k.prog(t, 3.3, 3.62); if (cs > .02) { const T = k.lerp(11.86 + t * .012, 12, sn); h_burst(c, k, hx, hy, t - 2.42, 190, h_P.coral); h_poly(c, k, [[hx - 18 * cs, hy - 142 * cs], [hx + 18 * cs, hy - 142 * cs], [hx + 14 * cs, hy - 100 * cs], [hx - 14 * cs, hy - 100 * cs]], h_P.bD); h_clock(c, k, hx, hy, 116 * cs * (1 + .1 * h_bump(k, t, 2.4, .35)), { a: T / 12 * k.TAU, b: T * k.TAU, cb: t > 2.4 ? h_P.cD : h_P.mul }); }
      k.path(c, [[445, 1165 + br], [k.lerp(530, 500, pk), 1255], [hx - 12, hy + 92 - 70 * pk]], 1, h_P.m3, 50); k.circle(c, hx - 8, hy + 88 - 70 * pk, 30, h_P.plum);
      h_wave(c, k, 1285, h_P.plum, Math.sin(ph * .8) * 30, 15, 140, h_P.p3);
    });
  });
  if (t > 7.75) for (let i = 0; i < 70; i++) { const u = t - 7.75 - k.rand(i + 20) * .22; if (u > 0) { const cy = -40 - k.rand(i + 120) * 260 + 560 * u + 240 * u * u; if (cy < 1290) h_piece(c, k.rand(i + 170) * 1080 + Math.sin(u * 4 + i) * 34, cy, u * 4 + i, 28, 18, Math.cos(u * 7 + i), h_CC[i % 5]); } }
  if (up > 0) h_shift(c, 0, 380 * (1 - up), () => {
    const X0 = 850, ST = 44, RY = 1012, LY = 1070, sy = 1235;
    h_wave(c, k, 952, h_P.mul, Math.sin(t * .7) * 26, 13, 108, h_P.m3);
    h_blob(c, k, 150, 1210, 130, 84, .16, '#7A3867', .8); h_blob(c, k, 970, 1230, 120, 85, .16, '#7A3867', .8);
    for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(244,221,180,.12)'; c.fillRect(60 + i * 192, 990, 4, 320); }
    const st = k.clamp((t - 5.3) / 1.8) * 15, n = Math.floor(st), pos = Math.min(15, n + k.out(k.clamp((st - n) * 1.7))), x = X0 - pos * ST, tip = k.prog(t, 7.7, 8.5);
    // cream and brass pieces over the chart: most fall behind the ship, a few land in front of it
    const CH = [h_P.cream, h_P.brass, h_P.bL, h_P.cream, h_P.brass, h_P.cream, h_P.bL, h_P.cL];
    const drift = (a, b) => { if (t > 7.95) for (let i = a; i < b; i++) { const u = t - 7.95 - k.rand(i + 320) * .8; if (u > 0) { const e = 1190 + k.rand(i + 350) * 55, yy = Math.min(e, 965 + 520 * u * u + 80 * u); h_piece(c, 75 + k.rand(i + 380) * 260, yy, i + Math.min(u, .7) * 5, 20, 13, yy >= e ? .7 : Math.cos(u * 8 + i), CH[i % 8]); } } };
    // paper name tag: sits above the confetti and keeps a clear margin around the word
    const tag = (s, tx, hw, col, p, maxW) => { if (p > 0) k.at(c, tx, LY, Math.max(0, k.back(k.clamp(p))), 0, () => { h_poly(c, k, [[-hw, -29], [hw - 2, -31], [hw, 29], [-hw + 2, 31]], h_P.plum, .6); k.text(c, s, 0, 2, 46, col, { maxW }); }); };
    drift(0, 24);
    // ruler runs above the ships
    c.fillStyle = h_P.brass; c.fillRect(X0 - 15 * ST, RY - 3, 15 * ST, 7);
    if (pos > 0) { c.fillStyle = h_P.coral; c.fillRect(x, RY - 3, X0 - x, 7); }
    for (let i = 0; i < 16; i++) { const p = k.prog(t, 4.45 + i * .04, 4.75 + i * .04, k.back), on = i <= pos + .01 && t > 5.3; c.fillStyle = i === 0 ? h_P.mint : on ? h_P.coral : h_P.bL; const h = Math.max(0, (i % 5 === 0 ? 40 : 26) * p); c.fillRect(X0 - i * ST - 4, RY - h / 2, 8, h); }
    if (t > 5.3) k.circle(c, x, RY, 14 * k.prog(t, 5.3, 5.5, k.back), h_P.coral);
    k.circle(c, X0, RY, 12 * k.prog(t, 4.6, 4.9, k.back), h_P.mint);
    h_ship(c, k, X0, sy + Math.sin(t * 1.7) * 4, .27, Math.sin(t * 1.5) * .03, 'mint', t, 1);
    // the wrong ship appears only once it is more than a ship's width away
    const g = k.prog(t, 5.88, 6.12, k.out);
    if (g > 0) k.alpha(c, g, () => h_ship(c, k, x, sy + 30 * (1 - g) + Math.sin(t * 1.9) * 4 + tip * 6, .27, Math.sin(t * 1.6) * .04 - tip * .16, 'coral', t, 1));
    drift(24, 32);
    tag('TRUE', X0, 76, h_P.mint, k.prog(t, 4.7, 5.0, k.linear), 130);
    tag('PLOTTED', x, 121, h_P.coral, k.prog(t, 5.9, 6.2, k.linear), 218);
  });
  if (fl > 0) h_shift(c, 0, 950 * (1 - fl), () => h_floor(c, k, t));
  h_open(c, k, t);
};