import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
"""How does a toilet flush with no electricity? A cutaway siphonic toilet, built up from a bowl and a straight pipe.
The saw plane is y = 0: every part lies behind it, so the camera (at -Y) always sees the inside. The drain and tank are on the left, the bowl on the right.
All water is a set of shapes worked out from the real walls (level in the bowl, length along the pipe) and blended with shape keys."""
from bench import *

# ---------- sizes ----------
BX, PR, BZ, BTOP = .42, .07, .72, 1.24      # bowl axis, drain radius, bowl outlet height, highest water in the bowl
HI = 1.17      # bowl level just after a bucket goes in
DX = BX - .85      # where the drain comes down
TZ, TF, TE, RIM = 1.665, 2.15, 1.69, 2.26      # tank: floor, full, empty, edge of the front glass
HX = -.12      # hole in the tank floor
HGX, HGZ, RING = -.27, 1.68, .20      # flap hinge, and how far along the flap the chain is tied
LVX, LVZ, LV = .078, 2.40, .163      # handle pivot, length of its inner arm
VX, VY, VZ = -.84, .15, 2.12      # valve opening
AX, AZ, AL, AS = -.74, 2.17, .50, .10      # float arm hinge, long side, short side
SX, SY, ZP, REACH = 1.04, .18, 1.72, .42      # tipping stand
SHX, SHZ = -.43, 1.615      # middle and top of the shelf
KR, NB, NL, NW, JP = 10, 15, 12, 240, 30

KEYS = ['toilet', 'motor', 'bucket', 'empties', 'smell', 'bend', 'hump', 'trickles', 'siphon', 'drags', 'flap', 'hole', 'drops', 'air', 'floats', 'empty', 'pipe', 'float', 'shuts', 'hose', 'hiss', 'gulp']
SFX = [[2, 1.1, 'tick'], [5, 5.3, 'tick'], [5, 10.5, 'tick'], [6, 7.1, 'tick'], [8, 7.8, 'ding'], [10, 6.2, 'tick']]


# ---------- lines and walls ----------
class Line:
    """A smooth line in the picture plane. at(0..1) gives the place and the direction to its left, by true length."""
    def __init__(self, pts, n=14):
        p = [Vector((q[0], q[1])) for q in pts]; m = len(p); d = [(p[min(i + 1, m - 1)] - p[max(i - 1, 0)]).normalized() for i in range(m)]; q = []
        for i in range(m - 1):
            L = (p[i + 1] - p[i]).length
            for k in range(n):
                t = k / n; q.append(p[i] * (2 * t ** 3 - 3 * t * t + 1) + d[i] * (L * (t ** 3 - 2 * t * t + t)) + p[i + 1] * (3 * t * t - 2 * t ** 3) + d[i + 1] * (L * (t ** 3 - t * t)))
        q.append(p[-1]); self.p = q; self.l = [0]; e = len(q) - 1
        for u, w in zip(q, q[1:]): self.l.append(self.l[-1] + (w - u).length)
        self.d = [(q[min(i + 1, e)] - q[max(i - 1, 0)]).normalized() for i in range(e + 1)]

    def at(self, u):
        x = min(1, max(0, u)) * self.l[-1]; k = 0
        while k < len(self.p) - 2 and self.l[k + 1] < x: k += 1
        f = (x - self.l[k]) / max(self.l[k + 1] - self.l[k], 1e-9); t = self.d[k].lerp(self.d[k + 1], f).normalized()
        return self.p[k].lerp(self.p[k + 1], f), Vector((-t.y, t.x))


BEND = Line([(BX - u, z) for u, z in ((0, .72), (0, .62), (.05, .54), (.15, .505), (.27, .56), (.37, .70), (.50, .90), (.58, 1.02), (.68, 1.085), (.79, 1.04), (.84, .92), (.85, .70), (.85, .37))])
STRAIGHT = Line([(BX, .72), (BX, .54), (BX, .37)])
_walls = [BEND.at(i / NW) for i in range(NW + 1)]
FLOOR = [c + n * PR for c, n in _walls]      # the side the water lies on
CEIL = [c - n * PR for c, n in _walls]
IC = max(range(NW + 1), key=lambda i: FLOOR[i].y)      # the lip of the hump
IF = min(range(IC), key=lambda i: FLOOR[i].y)
IK = min(range(IC), key=lambda i: CEIL[i].y)
LIP, SC = FLOOR[IC].y, IC / NW      # resting level: exactly the lip
LOW = CEIL[IK].y - .03      # after a flush: just under the ceiling of the bend, so air slips by
WC = 1 + 1 / 10      # pipe state 'full up to the lip'

_bowl = Line([(.072, .72), (.085, .76), (.13, .80), (.20, .86), (.27, .94), (.325, 1.02), (.365, 1.10), (.40, 1.20), (.415, 1.28), (.418, 1.30)], 6).p


def rb(z):
    """Inner radius of the bowl at height z."""
    for a0, b0 in zip(_bowl, _bowl[1:]):
        if a0.y <= z <= b0.y: return a0.x + (b0.x - a0.x) * (z - a0.y) / max(b0.y - a0.y, 1e-9)
    return _bowl[0].x if z < _bowl[0].y else _bowl[-1].x


# ---------- materials ----------
_own = {}
cer = lambda: paint('ceramic', (.93, .93, .90))
rimgrey = lambda: paint('pale rim', (.70, .74, .78))
water = lambda: liquid('water', (.04, .40, .95))
red = lambda: mat('red rubber', (.80, .035, .03), .5)
foamy = lambda: mat('foam', (.80, .93, 1), .3, 0, .5)
green = lambda: mat('smell', (.28, .85, .20), .6, 0, .7)
airy = lambda: mat('pale air', (.86, .95, 1), .5, 0, .5)


def oak():
    if 'oak' not in _own: _own['oak'] = tex('rough_wood', 1.2, (1.35, 1.0, .68), .003, vary=.06)
    return _own['oak']


# ---------- shapes that change ----------
_last = {}


def morph(shapes, faces, m):
    """One mesh that passes through a row of shapes; setm(o, 3.5) is halfway between shape 3 and 4."""
    o = mesh('morph', shapes[0], faces, m, True); o.shape_key_add(name='k0', from_mix=False)
    for i, s in enumerate(shapes[1:]): k = o.shape_key_add(name=f'k{i + 1}', from_mix=False); k.data.foreach_set('co', [c for v in s for c in v]); k.value = 0
    return o


def setm(o, k, t):
    kb = o.data.shape_keys.key_blocks; n = len(kb); k = min(max(k, 0), n - 1); i = min(int(k), n - 2); u = k - i; f = 1 + round(t * FPS); w = _last.setdefault(o.name, {})
    for j in range(1, n):
        v = round(1 - u if j == i else u if j == i + 1 else 0, 4)
        if w.get(j) == v: continue
        if j in w and f > 1: kb[j].value = w[j]; kb[j].keyframe_insert('value', frame=f - 1)
        kb[j].value = v; kb[j].keyframe_insert('value', frame=f); w[j] = v


ladder = lambda n: [(2 * j, 2 * j + 1, 2 * j + 3, 2 * j + 2) for j in range(n)]


def ribbon(line, half, y, s0=0, J=28, deep=.025, K=12):
    """A round, tapering stream along a line. State 0: none, 1: it reaches the end, 2: the last of it has left. half and y may change along it."""
    if not isinstance(line, Line): line = Line(line)
    val = lambda v, s: v(s) if callable(v) else v; T = line.l[-1]
    def shape(p, q):
        v = []
        for j in range(J + 1):
            s = p + (q - p) * j / J; c, n = line.at(s); h = val(half, s); yc = val(y, s)
            for d, tapered in (((q - s) * T, q < .9999), ((s - p) * T, p > s0 + 1e-6)):
                if tapered: k = min(1, max(0, d) / .09); h *= math.sqrt(max(0, 1 - (1 - k) ** 2))
            b = min(deep, h * .8)
            for k in range(K): a = 2 * math.pi * k / K; w = h * math.cos(a); v.append((c.x + n.x * w, yc + b * math.sin(a), c.y + n.y * w))
        return v
    e = lambda i: s0 + (1 - s0) * i / KR
    faces = [(j * K + k, j * K + (k + 1) % K, (j + 1) * K + (k + 1) % K, (j + 1) * K + k) for j in range(J) for k in range(K)] + [tuple(range(K)), tuple(range(J * K + K - 1, J * K - 1, -1))]
    o = morph([shape(s0, e(i)) for i in range(KR + 1)] + [shape(e(i), 1) for i in range(1, KR + 1)], faces, stream()); ripples(o, .35 * val(half, .5))
    return o


def on(w, f):
    i = min(int(f), len(w) - 2); return w[i].lerp(w[i + 1], f - i)


def reach(w, L, i, j):
    """Where along the wall w, between i and j, its height passes L."""
    for k in range(i, j):
        p, q = w[k].y, w[k + 1].y
        if p != q and (p - L) * (q - L) <= 0: return k + (L - p) / (q - p)
    return j


def strip(a0, a1, b0, b1, L=9):
    v = []
    for j in range(JP + 1):
        p, q = on(FLOOR, a0 + (a1 - a0) * j / JP), on(CEIL, b0 + (b1 - b0) * j / JP); v += [(p.x, .03, min(p.y, L)), (q.x, .03, min(q.y, L))]
    return v


def wet(L):
    """Still water in the bend with its surface at height L."""
    a0 = 0 if L >= BZ else reach(FLOOR, L, 0, IF); a1 = reach(FLOOR, L, IF, IC)
    if L <= CEIL[IK].y: b0 = b1 = IK
    else: b0 = 0 if L >= BZ else reach(CEIL, L, 0, IK); b1 = reach(CEIL, L, IK, IC)
    return strip(a0, a1, b0, b1, L)


def bend_water():
    s = [wet(LOW + (LIP - LOW) * i / NL) for i in range(NL + 1)] + [strip(0, IC, 0, IC)]
    for i in range(1, 10): e = IC + (NW - IC) * i / 9; s.append(strip(0, e, 0, e))
    return morph(s, ladder(JP), water())


def bowl_water():
    zs = [BZ + (BTOP - BZ) * i / NB for i in range(NB + 1)]; M = 20; shapes = []
    for L in zs:
        v = []
        for z in zs: h = min(z, L); r = math.sqrt(max(rb(h) ** 2 - .0009, 0)); v += [(BX - r, .03, h), (BX + r, .03, h)]
        r = rb(L) - .002 if L > BZ else .001
        v += [(BX + r * math.cos(math.pi * i / M), .002 + r * math.sin(math.pi * i / M), L) for i in range(M + 1)]; shapes.append(v)
    k = 2 * (NB + 1)
    return morph(shapes, ladder(NB) + [tuple(range(k, k + M + 1))], water())


def pool(x0, x1, d, z0):
    """Water in a square vessel, one metre high, set by scale z: blue back and surface, a faint front and a bright line where the surface meets the glass."""
    y = .003; v = [(x0, y, 1), (x1, y, 1), (x1, d, 1), (x0, d, 1), (x0, y, 0), (x1, y, 0), (x1, d, 0), (x0, d, 0), (x0, y - .001, .982), (x1, y - .001, .982), (x1, y - .001, 1), (x0, y - .001, 1)]
    o = mesh('pool', v, [(0, 1, 2, 3), (3, 2, 6, 7), (0, 1, 5, 4), (8, 9, 10, 11)], water()); o.data.materials.append(see('water front', (.04, .40, .95), .20)); o.data.materials.append(mat('waterline', (.70, .90, 1), .3, 0, .7))
    for i, k in ((2, 1), (3, 2)): o.data.polygons[i].material_index = k
    o.location = (0, 0, z0)
    return o


# ---------- solid parts ----------
def half(prof, m, face, n=40):
    """The back half of a turned part, already sawn at y = 0. prof is a closed outline of (radius, height); face is the colour of the sawn surface."""
    k = len(prof); v = [(r * math.cos(math.pi * i / n), r * math.sin(math.pi * i / n), z) for i in range(n + 1) for r, z in prof]
    f = [(i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j) for i in range(n) for j in range(k)] + [tuple(range(k)), tuple(range(n * k + k - 1, n * k - 1, -1))]
    o = mesh('half', v, f, m); o.data.materials.append(face)
    for p in o.data.polygons[-2:]: p.material_index = 1
    clean(o)
    return flat(o)


def ball(r, m, at=(0, 0, 0)):
    return lathe([(max(.0005, r * math.sin(math.pi * i / 16)), -r * math.cos(math.pi * i / 16)) for i in range(17)], m, 32, at)


def under(build):
    """Everything build() makes hangs on one handle at the origin."""
    old = {o.name for o in C.objects}; r = empty(); build()
    for o in list(C.objects):
        if o.name not in old and o.name != r.name and o.parent is None: o.parent = r
    return r


def glasspipe(lines, r, n=60, w=.012):
    """A clear pipe, sawn in half, with a pale grey rim. Several lines: it can change from one to the next."""
    shapes = []
    for l in lines:
        v = []
        for i in range(n + 1):
            c, d = l.at(i / n)
            for k in range(11): a0 = math.pi * k / 10; h = (r + w) * math.cos(a0); v.append((c.x + d.x * h, (r + w) * math.sin(a0), c.y + d.y * h))
            for s in (1, -1):
                for h, y in ((r, -.003), (r + w, -.003), (r + w, .022), (r, .022)): v.append((c.x + d.x * h * s, y, c.y + d.y * h * s))
        shapes.append(v)
    fs, ms = [], []
    for i in range(n):
        p, q = i * 19, i * 19 + 19
        for k in range(10): fs.append((p + k, p + k + 1, q + k + 1, q + k)); ms.append(0)
        for b in (11, 15):
            for k in range(4): j = (k + 1) % 4; fs.append((p + b + k, p + b + j, q + b + j, q + b + k)); ms.append(1)
        fs.append((p + 11, p + 15, q + 15, q + 11)); ms.append(0)
    o = morph(shapes, fs, glass()) if len(shapes) > 1 else mesh('pipe', shapes[0], fs, glass())
    o.data.materials.append(rimgrey())
    for p, i in zip(o.data.polygons, ms): p.material_index = i
    flat(o)
    if len(lines) == 1:
        for s in (0, 1):
            c, d = lines[0].at(s); tube([(c.x + d.x * (r + w / 2) * math.cos(math.pi * k / 12), (r + w / 2) * math.sin(math.pi * k / 12), c.y + d.y * (r + w / 2) * math.cos(math.pi * k / 12)) for k in range(13)], .008, rimgrey(), 0)
    return o


def bowl_outline():
    inner = [(p.x, p.y) for p in _bowl[::2]]
    if inner[-1][1] < 1.2999: inner.append((.418, 1.30))
    return inner + [(.485, 1.30), (.495, 1.288), (.495, 1.235), (.450, 1.215)] + [(rb(z) + .048, z) for z in (1.16, 1.10, 1.02, .94, .86, .81)] + [(.125, .765), (.118, .72)]


def base(g):
    """The bowl in its frame, on an oak top."""
    box(3.6, 2.1, .012, oak(), (0, -.1, -.003), bevel=.004)
    b = half(bowl_outline(), cer(), cutface(), 48); b.location = (BX, 0, 0)
    zs = [BZ + (1.295 - BZ) * i / 20 for i in range(21)]; mesh('pane', [q for z in zs for q in ((BX - rb(z), -.008, z), (BX + rb(z), -.008, z))], ladder(20), see('sight glass', (.85, .95, 1), .04))
    g['bowl'] = bowl_water(); g['R_frame'] = under(lambda: frame(g))


def bend(g):
    glasspipe([BEND], PR); g['pipe'] = bend_water(); g['slug'] = band(BEND, PR, .03, SC)
    side = [(_walls[i][0] + _walls[i][1] * (PR - .019)) for i in range(IC, NW + 1, 6)]
    g['trick'] = ribbon([(p.x, p.y) for p in side], .016, .03, 0, 28, .013); g['fall'] = ribbon([(DX, .38), (DX, .22), (DX, .06)], .058, .036, 0, 12, .03)


def pail(r, z0, z1):
    o = lathe([(.001, z0), (r * .86, z0), (r, z1), (r + .006, z1 + .004), (r - .008, z1 + .004), (r * .86 - .008, z0 + .01), (.001, z0 + .01)], steel(), 48); clean(o)
    return flat(o)


def stand(g):
    """A post with two arms: a small cup and a bucket. swing 0 puts the cup over the bowl, 1 the bucket, 2 turns both away."""
    cyl(.022, 1.80, dark(), (SX, SY, .90)); cyl(.12, .03, dark(), (SX, SY, .015)); g['spin'] = empty((SX, SY, ZP))
    for name, r, z0, z1, turn in (('cup', .075, -.11, .04, 0), ('buck', .17, -.24, .06, math.pi / 2)):
        h = empty((0, 0, 0), g['spin']); h.rotation_euler = (0, 0, turn)
        t = tube([(0, 0, 0), (-.06, .20, 0), (-.20, .24, 0), (-REACH, .24, 0)], .013, dark()); t.parent = h
        x = cyl(.011, .24 - r + .012, brass(), (-REACH, (.24 + r) / 2, 0), 'y', .002); x.parent = h
        p = empty((-REACH, 0, 0), h); b = pail(r, z0, z1); b.parent = p; g[name] = p
    g['sc'] = ribbon([(.625, 1.652), (.592, 1.645), (.578, 1.55), (.570, 1.30), (.566, .985)], lambda s: .015 - .004 * s, SY, 0, 28, .014)
    g['sb'] = ribbon([(.655, 1.592), (.592, 1.577), (.545, 1.50), (.525, 1.35), (.515, 1.15), (.51, .985)], lambda s: .046 - .012 * s + .006 * math.sin(s * 11), SY, 0, 32, .045)
    g['mov'] += [g['spin'], g['cup'], g['buck']]


def shelf():
    box(1.06, .32, .05, oak(), (SHX, .36, SHZ - .025), bevel=.008)
    for x in (-.66, -.24): box(.06, .06, SHZ - .05, oak(), (x, .49, (SHZ - .05) / 2), bevel=.006); box(.16, .14, .03, oak(), (x, .49, .015), bevel=.006)


CHUTE = [(HX, 1.66), (HX, 1.58), (-.04, 1.485), (.08, 1.425)]


def chain_ends(lev, phi):
    return Vector((LVX - LV * math.cos(lev), .07, LVZ + LV * math.sin(lev))), Vector((HGX + RING * math.cos(phi) - .02 * math.sin(phi), .07, HGZ + RING * math.sin(phi) + .02 * math.cos(phi)))


_a, _b = chain_ends(0, 0)
CHAIN = (_a - _b).length + .008      # just slack when the flap is shut


def pull(lev):
    """How far the chain lifts the flap when the handle is tipped by lev."""
    far = lambda f: (chain_ends(lev, f)[0] - chain_ends(lev, f)[1]).length - CHAIN
    if far(0) <= 0: return 0
    lo, hi = 0, 1.2
    for _ in range(24): m = (lo + hi) / 2; lo, hi = (m, hi) if far(m) > 0 else (lo, m)
    return hi


buoy = lambda lev: math.asin(min(.93, max(0, (lev - TE) / .2)))      # a flap with air under it stands up, but never higher than the water


def tank(g, dome):
    """The white tank with its hole, chute, flap, chain and handle. Its inside is grey-blue, so every part stands out."""
    inside = paint('tank inside', (.30, .39, .52)); links = brushed('chain brass', (.62, .34, .07), .26)
    cut(box(1.06, .80, .72, cer(), (SHX, 0, 1.98), bevel=0), box(.97, .955, .935, inside, (SHX, -.1225, 2.1325), bevel=0), cyl(.085, .3, cer(), (HX, 0, 1.64), bevel=0), box(2, 1, 2, cutface(), (SHX, -.5, 1.98), bevel=0))
    a, b = SHX - .485, SHX + .485; mesh('front', [(a, -.006, TZ), (b, -.006, TZ), (b, -.006, RIM), (a, -.006, RIM)], [(0, 1, 2, 3)], see('sight glass', (.85, .95, 1), .04)); tube([(a, -.006, RIM), (b, -.006, RIM)], .004, rimgrey(), 0)
    g['tankw'] = pool(-.912, .052, .35, TZ); g['mov'].append(g['tankw'])
    g['gush'] = ribbon(GUSH, lambda s: .055 if s < .3 else .055 - .025 * min(1, (s - .3) / .45), lambda s: .030 + .030 * ease(s, .3, .5) - .015 * ease(s, .8, .95), 0, 40, .025)
    g['R_chute'] = under(lambda: glasspipe([Line(CHUTE)], PR, 30))
    def flap():
        d = half([(.001, -.011), (.115, -.011), (.115, .011), (.001, .011)], red(), red(), 32); d.location = (.15, 0, 0); arm = box(.09, .06, .016, red(), (.025, .04, 0), bevel=.004)
        r = tube([(RING + .012 * math.cos(i * math.pi / 5), .07, .018 + .012 * math.sin(i * math.pi / 5)) for i in range(10)], .004, links, 0, True); g['flap'] = group(d, arm, r, at=(HGX, 0, HGZ))
        cyl(.013, .10, brass(), (HGX, .05, HGZ), 'y', .003); box(.02, .10, .014, brass(), (HGX, .05, TZ + .005), bevel=.002)
        if dome:
            k = 12; q = [(max(.001, .062 * math.sin(i * math.pi / 2 / k)), -.082 * math.cos(i * math.pi / 2 / k)) for i in range(k + 1)] + [(max(.001, .050 * math.sin(i * math.pi / 2 / k)), -.070 * math.cos(i * math.pi / 2 / k)) for i in range(k, -1, -1)]
            s = half(q, red(), mat('red cut', (1, .22, .16), .5), 28); air = plate([(.048 * math.cos(math.pi * i / 16), -.067 * math.sin(math.pi * i / 16)) for i in range(17)], .004, airy(), (0, .006, 0), bevel=0)
            g['dome'] = group(s, air, at=(.15, 0, -.011)); g['dome'].parent = g['flap']; g['air'] = air
    g['R_flap'] = under(flap); g['mov'].append(g['flap'])
    def handle():
        t = tube([(-LV, 0, 0), (0, 0, 0), (.12, 0, 0), (.17, 0, -.012), (.25, 0, -.045)], .013, brass()); k = ball(.026, brass(), (.255, 0, -.047)); p = cyl(.018, .07, brass(), (0, .02, 0), 'y', .003)
        g['lever'] = group(t, k, p, at=(LVX, .10, LVZ)); box(.03, .02, .085, brass(), (LVX, .145, 2.375), bevel=.003)
    g['R_lever'] = under(handle); g['mov'].append(g['lever'])
    loop = [(.010 * math.cos(i * math.pi / 5), .031 * math.sin(i * math.pi / 5)) for i in range(10)]
    two = [tube([(x, 0, z) for x, z in loop], .0062, links, 0, True), tube([(0, x, z) for x, z in loop], .0062, links, 0, True)]; g['links'] = list(two)
    for i in range(2, 14): o = bpy.data.objects.new('link', two[i % 2].data); C.objects.link(o); g['links'].append(o)
    g['mov'] += g['links']


def valve(g):
    """The steel water pipe and its big valve, cut open: a rubber plug sits on the opening at the top."""
    def feed(): cyl(.040, 1.62, steel(), (VX, VY, .81)); cyl(.065, .03, dark(), (VX, VY, .015)); cyl(.048, .025, dark(), (VX, VY, 1.600))
    g['feed'] = under(feed); cyl(.040, .334, steel(), (VX, VY, 1.785)); cyl(.062, .025, dark(), (VX, VY, TZ + .012))
    cut(box(.13, .13, .17, steel(), (VX, VY, VZ - .085), bevel=0), cyl(.030, .4, steel(), (VX, VY, VZ - .085), bevel=0), box(.4, .2, .5, cutface(), (VX, VY - .1, VZ - .085), bevel=0), bevel=.002)
    cyl(.026, .136, stream(), (VX, VY, VZ - .102), bevel=0)
    g['plug'] = group(cyl(.024, .030, rubber(), (0, 0, -.015), bevel=.006), cyl(.044, .016, rubber(), (0, 0, .010), bevel=.004), cyl(.008, .036, brass(), (0, 0, .034), bevel=.001), at=(VX, VY, VZ)); g['mov'].append(g['plug'])
    g['jet'] = ribbon([(-.812, VZ + .018), (-.78, 2.143), (-.752, 2.10), (-.742, 1.95), (-.738, 1.675)], .016, .13, 0, 28, .015)


def floater(g):
    """The hollow float on its steel arm. It turns on a brass pin; the short end of the arm carries the plug."""
    b = ball(.075, mat('float', (1, .11, .01), .3), (AL, .02, 0)); r = group(tube([(-AS, 0, 0), (AL - .06, 0, 0)], .013, steel(), 0), cyl(.009, .08, brass(), (-AS, -.035, 0), 'y', .001))
    g['ball'], g['rod'] = b, r; g['arm'] = group(b, r, at=(AX, .22, AZ)); g['mov'].append(g['arm'])
    g['brack'] = group(box(.075, .02, .035, dark(), (-.762, .19, 2.08), bevel=.003), box(.036, .02, .13, dark(), (AX, .19, 2.128), bevel=.003), cyl(.017, .09, brass(), (AX, .205, AZ), 'y', .003))


def upright(g):
    glasspipe([Line([(-.36, 2.21), (-.36, 1.58), (-.34, 1.54), (-.28, 1.525), (-.17, 1.505)])], .028, 40, .009)
    g['hose'] = ribbon(HOSE, .013, lambda s: .014 + .036 * ease(s, .5, .72), 0, 44, .011)


def hose():
    y = paint('yellow hose', (1, .68, .02)); tube([(-.79, .18, 2.00), (-.765, .09, 2.02), (-.74, .07, 2.12), (-.73, .05, 2.26), (-.62, .03, 2.34), (-.46, .02, 2.36), (-.37, .015, 2.31), (-.36, .015, 2.20)], .013, y); box(.075, .03, .022, y, (-.36, .02, 2.215), bevel=.004)


def tray(g):
    """A shallow tray in front, and the uneven runs of water that spill over the rim: some reach the tray, some break into drops under the tank."""
    m = steel(); box(1.10, .34, .012, m, (SHX, -.22, .008), bevel=.003)
    for y in (-.39, -.05): box(1.10, .012, .06, m, (SHX, y, .03), bevel=.003)
    for x in (SHX - .55, SHX + .55): box(.012, .34, .06, m, (x, -.22, .03), bevel=.003)
    g['runs'] = []
    for i, x in enumerate((-.91, -.80, -.69, -.585, -.46, -.33, -.17, -.02)):
        far = i < 4; end = .03 if far else 1.595; T = RIM + .008 - end; k = [0, .3, .6, 1]
        pts = [(x + .012 * math.sin(i * 2.1 + u * 5), RIM + .008 - T * u) for u in k]
        w = lambda s, i=i, T=T: .013 + .050 * math.exp(-s * T / .045) + .008 * abs(math.sin(s * T * 8 + i * 1.7))
        y = lambda s, T=T, far=far: .018 - .046 * ease(s * T, 0, .06) - (.09 * s * s if far else 0)
        g['runs'].append(ribbon(pts, w, y, 0, 60 if far else 28, .009, 10))
    g['bead'] = tube([(SHX - .475, -.004, RIM + .006), (SHX, -.008, RIM + .010), (SHX + .475, -.004, RIM + .006)], .011, stream(), 0); g['puddle'] = box(1.07, .31, .004, stream(), (SHX, -.22, .018), bevel=0)


def machine(n, hold=False, paper=False, spill=False):
    """n: 0 bowl, 1 + bend, 2 + tank with a flat flap, 3 + dome, 4 + water pipe, 5 + float, 6 + upright pipe and hose."""
    g = {'mov': [], 'tops': []}; base(g)
    if n > 0: g['R_bend'] = under(lambda: bend(g))
    def add(name, f): g[name] = under(f); g['tops'].append(g[name])
    if n > 1: add('R_shelf', shelf); add('R_tank', lambda: tank(g, n > 2))
    if n > 3: add('R_valve', lambda: valve(g))
    if n > 4: add('R_float', lambda: floater(g))
    if n > 5: add('R_up', lambda: upright(g)); add('R_hose', hose)
    if hold: g['R_stand'] = under(lambda: stand(g))
    if spill: tray(g)
    if paper: g['paper'] = scrap(); g['mov'].append(g['paper'])
    return g


def scrap():
    """One small crumpled piece of paper."""
    rnd = random.Random(4); v, f, n, k = [], [], 10, 7
    for i in range(k + 1):
        for j in range(n): r = .046 * rnd.uniform(.70, 1.08); p, q = math.pi * i / k, 2 * math.pi * j / n; v.append((r * math.sin(p) * math.cos(q), .45 * r * math.sin(p) * math.sin(q), r * .85 * math.cos(p)))
    for i in range(k):
        for j in range(n): f.append((i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j))
    return mesh('paper', v, f, mat('paper', (.97, .96, .93), .85, 0, .15))


# ---------- one place for every moving part ----------
def put(g, t, bowl=LIP, pipe=1, slug=0, trick=0, fall=0, box=.10, tank=TF, lever=0, flap=0, gush=0, valve=0, jet=0, hose=0, over=0, swing=0, cup=0, buck=0, sc=0, sb=0, lift=(0, 0, 0), paper=None):
    """Levels are heights in metres; running water goes 0 none, 1 running, 2 gone; cup and buck go 0 upright, 1 tipped."""
    if 'bowl' in g: setm(g['bowl'], (bowl - BZ) / (BTOP - BZ) * NB, t)
    if 'pipe' in g: setm(g['pipe'], pipe * NL if pipe <= 1 else NL + (pipe - 1) * 10, t)
    todo = [(g[k], v) for k, v in (('slug', slug), ('trick', trick), ('fall', fall), ('gush', gush), ('jet', jet), ('hose', hose), ('sc', sc), ('sb', sb)) if k in g]
    todo += [(o, max(0, min(1, over * 1.7 - .7 * ((i * .618) % 1)))) for i, o in enumerate(g.get('runs', []))]
    for o, v in todo: setm(o, v * KR, t); o.scale = (1, 1, 1) if 0 < v < 2 else (.0001,) * 3
    g['boxw'].scale = (1, 1, max(.001, box - .03))
    if 'tankw' in g:
        g['tankw'].scale = (1, 1, max(.001, tank - TZ)); phi = max(flap, pull(lever)); g['lever'].rotation_euler = (0, lever, 0); g['flap'].rotation_euler = (0, -phi, 0)
        p, q = chain_ends(lever, phi); d = (p - q).length; s = 2 / math.pi * math.sqrt(max(0, d * (CHAIN - d))); side = Vector((-.55, .83, 0)); n = len(g['links']); pos = lambda u: p.lerp(q, u) + side * (s * math.sin(math.pi * u))
        for i, o in enumerate(g['links']):
            e = (pos(i / n) - pos((i + 1) / n)).normalized(); o.location = pos((i + .5) / n); o.rotation_euler = (-math.asin(max(-1, min(1, e.y))), math.atan2(e.x, e.z), 0)
    if 'arm' in g:
        a0 = math.asin(max(-.84, min(.2, (tank + .02 - AZ) / AL))); g['arm'].rotation_euler = (0, -a0, 0); g['plug'].location = (AX - AS * math.cos(a0), VY, VZ - AS * math.sin(a0))
    elif 'plug' in g: g['plug'].location = (VX, VY, VZ + .06 * valve)
    if 'spin' in g:
        g['spin'].rotation_euler = (0, 0, -math.pi / 2 * swing); g['cup'].rotation_euler = (0, -1.83 * cup, 0); g['buck'].rotation_euler = (0, -1.83 * buck, 0); g['buck'].location = Vector((-REACH, 0, 0)) + Vector(lift)
        g['sc'].location = lip(.081, .044, cup) - lip(.081, .044, 1); g['sb'].location = lip(.176, .064, buck) - lip(.176, .064, 1)      # the stream stays on the pouring edge
    if 'paper' in g:
        x, z, r = paper or (BX - .06, bowl + .018, 0); g['paper'].location = (x, .012, z); g['paper'].rotation_euler = (0, r, 0)


def film(g, fn, *more, also=None):
    def go(t):
        put(g, t, **fn(t))
        if also: also(t)
    drive(go, *g['mov'], *[g[k] for k in FLOWS if k in g], *g.get('runs', []), *more)


def level(L):
    """Still water, the same height in the bowl and the bend."""
    return dict(bowl=max(L, BZ), pipe=(min(L, LIP) - LOW) / (LIP - LOW))


afloat = lambda t, L=LIP: (BX - .06 + .025 * math.sin(t * 1.3), L + .018 + .004 * math.sin(t * 2.6), .15 * math.sin(t * 1.1))


def ride(q, L, t):
    """The paper: 0 floating, 1 at the end of the drain, 1.2 in the box."""
    if q <= 0: return afloat(t, L)
    if q < .25: k = q / .25; x, z, r = afloat(t, L); return (x + (BX - x) * k, z + (BZ - z) * k, r + k)
    if q < 1: c, _ = BEND.at((q - .25) / .75); return (c.x, c.y, 1 + (q - .25) * 6)
    return (DX, .37 - (q - 1) / .2 * .22, 5.5)


def siphon(t, a, d=2.3, f=.85, b0=.10):
    """A whole flush of the bowl from second a: the level jumps, the bend is full at a + f, air breaks the flow at a + d."""
    x = t - a; s = dict(box=b0 + .13 * ease(x, f, d + .6), fall=ease(x, f - .1, f + .12) + ease(x, d + .35, d + .7))
    if x < d: s.update(bowl=LIP + (HI - LIP) * ease(x, 0, .45) - (HI - BZ) * ease(x, f - .25, d), pipe=1 + ease(x, .25, f), slug=0)
    else: y = x - d; s.update(bowl=BZ, pipe=WC * (1 - ease(y, 0, .5)) + (.05 * abs(math.sin((y - .5) * 8)) * math.exp(-(y - .5) * 3) if y > .5 else 0), slug=1 + ease(y, 0, .6))
    s['paper'] = ride(1.2 * ease(x, f + .1, d - .05), s['bowl'], t)
    return s


def flush(t, a, D=2.6, w=.5, d=2.3, f=.85, hold=.15):
    """The tank does it: handle tips at a, the flap floats while the tank empties over D seconds, the siphon starts w later."""
    s = siphon(t, a + w, d, f); s['tank'] = TF - (TF - TE) * ease(t, a + .2, a + .2 + D)
    s.update(lever=.75 * (ease(t, a, a + .35) - ease(t, a + .35 + hold, a + .75 + hold)), gush=ease(t, a + .15, a + .5) + ease(t, a + D - .1, a + D + .25), flap=buoy(s['tank']) * ease(t, a + .15, a + .7))
    return s


# ---------- small things that drift ----------
def many(n, r, m):
    b = lathe([(.0005, -r), (r * .7, -r * .7), (r, 0), (r * .7, r * .7), (.0005, r)], m, 12); out = [b]
    for _ in range(n - 1): o = bpy.data.objects.new('dot', b.data); C.objects.link(o); out.append(o)
    return out


def smell(n, place, t0=-1, t1=99, T=2.6, off=0):
    """Soft green wisps with a few small dots that travel place(0..1) and fade at both ends."""
    dots_ = many(n, .010, green()); fog = many(1, .036, wisp())[:0]; b = ball(.036, wisp()); fog.append(b)
    for _ in range(n * 2 // 3 - 1): o = bpy.data.objects.new('wisp', b.data); C.objects.link(o); fog.append(o)
    rnd = random.Random(3); q = [(rnd.uniform(.8, 1.2), rnd.uniform(-1, 1), rnd.uniform(.5, 1.15), rnd.random()) for _ in range(len(dots_) + len(fog))]
    def go(t):
        for i, (o, (v, w, s, p)) in enumerate(zip(dots_ + fog, q)):
            big = i >= len(dots_); u = ((t + off) / T * v + p) % 1; x, y, z = place(u, w * math.cos(t * .9 + i) * (.6 if big else 1)); o.location = (x, .03 if big else y, z)
            k = max(.001, min(1, u * 8, (1 - u) * 5) * ease(t, t0, t0 + .5) * (1 - ease(t, t1, t1 + .5)) * s); o.scale = (k * (1 + .2 * math.sin(t * 2 + i)), k * .5, k * 1.35) if big else (k,) * 3
    drive(go, *dots_, *fog)
    return dots_


def smell_straight(u, w):
    z = .24 + 1.45 * u; h = .045 if z < .78 else .045 + (z - .78) * .42
    return (BX + w * h, .012, z)


def smell_stopped(u, w):
    c, n = BEND.at(1 - (1 - SC - .035) * (1 - (1 - u) ** 2.4)); return (c.x + n.x * w * .043, .012, c.y + n.y * w * .043)


def smell_through(u, w):
    if u < .72: c, n = BEND.at(1 - u / .72); h = -.050 + .004 * w; return (c.x + n.x * h, .012, c.y + n.y * h)
    k = (u - .72) / .28; return (BX - .05 * (1 - k) + w * .28 * k, .012, .73 + .80 * k)


def foam(t0, t1):
    """Uneven bubbles and streaks in the full bend: they run faster over the hump."""
    os_ = many(30, .0085, foamy()); rnd = random.Random(9); q = [(rnd.random(), rnd.uniform(.62, .95), rnd.uniform(-.80, .80), rnd.uniform(.45, 1.25), rnd.choice((1, 1.3, 3.2, 4.5))) for _ in os_]
    def go(t):
        k = ease(t, t0 - .15, t0 + .15) * (1 - ease(t, t1 - .15, t1 + .1))
        for i, (o, (p, v, w, s, long)) in enumerate(zip(os_, q)):
            u = (p + v * t) % 1; u += .045 * (math.sin(2 * math.pi * (u - .62)) + math.sin(2 * math.pi * .62)); c, n = BEND.at(u); h = PR * .85 * w * (1 + .12 * math.sin(t * 7 + i))
            o.location = (c.x + n.x * h, .012, c.y + n.y * h); o.rotation_euler = (0, -math.atan2(-n.x, n.y), 0); a = max(.001, k * s); o.scale = (a * long, a * .7, a * (1 if long < 2 else .55))
    drive(go, *os_)


def swirl(lev, act, n=14):
    """Foam and curved streaks circling on the water in the bowl, faster as it narrows."""
    os_ = many(n, .013, foamy()); arms = []
    for i in range(4):
        a = tube([(math.cos(j * .12), math.sin(j * .12), 0) for j in range(15)], .032, foamy(), 0); a.parent = empty(); arms.append(a)
    def go(t):
        L = lev(t); R = rb(L); k = max(.001, act(t)); fast = 1 + .5 * (1 - min(1, R / .35))
        for i, o in enumerate(os_):
            r = R * (.25 + .55 * ((i * .618) % 1)); p = i * 2.4 + t * (5 + 2 * (i % 3)); o.location = (BX + r * math.cos(p), .02 + r * .42 * (1 + math.sin(p)), L + .004); o.scale = (k * (.6 + .5 * ((i * .37) % 1)),) * 3
        for i, a in enumerate(arms):
            r = R * (.30 + .17 * i); e = a.parent; e.location = (BX, .02 + r * .42, L + .003); e.scale = (r * k, r * .42 * k, r * .3 * k); a.rotation_euler = (0, 0, i * 1.9 + t * (7.5 - i) * fast)
    drive(go, *os_, *arms, *[a.parent for a in arms])


def V(t, d, x, z, side=0):
    """A camera stop: d metres away, looking at (x, z), a little from above."""
    return (t, (x + side * d, -d, z + .10 * d), (x, 0, z))


pulse = lambda t, a, b, up=.35, down=.35: ease(t, a, a + up) + ease(t, b, b + down)


# ---------- the story ----------
def a01():      # the finished machine, in the middle of a flush
    g = machine(6, hold=True, paper=True); st = lambda t: dict(flush(t, -.8, 3.0), jet=ease(t, .3, .7)); film(g, st); foam(.35, 2.0); spots(st, 'gush', 'fall')
    swirl(lambda t: st(t)['bowl'], lambda t: 1 - ease(t, 1.5, 1.95)); view(V(0, 4.1, .10, 1.68), V(3.04, 4.7, -.01, 1.62), lens=46, blur=8)


def a02():      # a cup of water: nothing happens
    g = machine(6, hold=True, paper=True)
    st = lambda t: dict(cup=ease(t, .1, .55) - ease(t, 1.25, 1.65), sc=pulse(t, .4, 1.15), bowl=LIP + .012 * (ease(t, .7, 1.2) - ease(t, 1.5, 2.2)), trick=pulse(t, .8, 1.7, .5, .6), swing=ease(t, 1.7, 2.47), paper=afloat(t))
    film(g, st); spots(st, 'sc'); view(V(0, 4.7, .06, 1.61), V(1.5, 4.35, .10, 1.64), V(2.47, 4.45, .10, 1.63), lens=46, blur=8)


def a03():      # a bucket: it empties itself
    g = machine(6, hold=True, paper=True); st = lambda t: dict(siphon(t, .35, 1.8, .7), swing=1, buck=ease(t, 0, .45), sb=pulse(t, .22, .75, .25, .3)); film(g, st); foam(1.0, 2.15); spots(st, 'sb', 'fall')
    swirl(lambda t: st(t)['bowl'], lambda t: ease(t, .5, .8) * (1 - ease(t, 1.7, 2.1))); view(V(0, 4.45, .10, 1.63), V(2.53, 4.15, .10, 1.67), lens=46, blur=8)


def a04():      # let's build one: everything but the bowl glides away
    g = machine(6, hold=True)
    def out(t):
        for i, r in enumerate(g['tops'][::-1]): k = ease(t, .05 + i * .10, 1.15 + i * .10); r.location = (-2.9 * k, 0, 0)
        g['R_stand'].location = (2.2 * ease(t, .1, 1.3), 0, 0); g['R_bend'].location = (-2.4 * ease(t, .8, 2.0), 0, 0)
    film(g, lambda t: dict(bowl=BZ, pipe=0, swing=1, buck=1 - ease(t, 0, .6), box=.23 - .18 * ease(t, .9, 2.3)), *g['tops'], g['R_stand'], g['R_bend'], also=out)
    view(V(0, 4.4, .10, 1.63), V(2.48, 3.3, .28, 1.02), lens=46, blur=8)


def b01():      # a bowl and a straight pipe: everything leaves
    g = machine(0, hold=True, paper=True); sp = under(lambda: glasspipe([STRAIGHT], PR, 20)); fit(sp, .25, (1.5, 0, 0), .85); fit(g['R_stand'], .6, (1.6, 0, 0), .8)
    run_ = ribbon([(.56, 1.02), (.53, .90), (.47, .80), (BX, .71), (BX, .40), (BX, .10)], .046, lambda s: .17 - .135 * ease(s, 0, .36), 0, 30); drop = Line([(.56, 1.45), (.52, 1.10), (BX, .75), (BX, .40), (BX, .19)]); show(g['paper'], 2.15)
    def st(t):
        c, _ = drop.at(ease(t, 2.1, 3.4)); return dict(swing=1, buck=ease(t, 1.6, 2.15), sb=pulse(t, 1.87, 2.7, .35, .4), bowl=BZ + .10 * (ease(t, 2.2, 2.55) - ease(t, 2.95, 3.5)), box=.05 + .12 * ease(t, 2.5, 3.9), paper=(c.x, c.y, 4 * ease(t, 2.1, 3.5)))
    state = lambda t: KR * pulse(t, 2.15, 3.05, .4, .5)
    def also(t): v = state(t); setm(run_, v, t); run_.scale = (1, 1, 1) if 0 < v < 2 * KR else (.0001,) * 3
    film(g, st, run_, also=also); splash(BX, .06, lambda t: st(t)['box'], lambda t: landed(state(t) / KR), .07)
    view(V(0, 3.3, .28, 1.02), V(1.5, 3.9, .29, 1.18), V(2.5, 3.8, .28, 1.18), V(4.05, 3.5, .29, 1.06), lens=46, blur=8)


def b02():      # but the smell comes right back up
    g = machine(0, paper=True); glasspipe([STRAIGHT], PR, 20); film(g, lambda t: dict(bowl=BZ, box=.17, paper=(BX + .02 * math.sin(t), .19 + .003 * math.sin(t * 2.2), 4)))
    smell(30, smell_straight, -.2, T=2.9); label('Smell', empty((BX - .10, 0, 1.40)), (150, 700), .2); view(V(0, 3.5, .29, 1.06), V(2.79, 3.25, .31, 1.09), lens=46, blur=8)


def c01():      # bend the pipe up over a hump
    g = machine(0); mix = [Line([STRAIGHT.at(i / 30)[0].lerp(BEND.at(i / 30)[0], k / 8) for i in range(31)], 3) for k in range(9)]; p = glasspipe(mix, PR)
    film(g, lambda t: dict(bowl=BZ, box=.17), also=lambda t: setm(p, 8 * ease(t, .2, 1.75), t)); view(V(0, 3.7, .19, .99), V(2.35, 3.55, .16, .96), lens=46, blur=8)


def c02():      # water sits in the bend, the smell stops there
    g = machine(1); film(g, lambda t: dict(level(LIP - .16 * (1 - ease(t, -.2, 1.1)) - .006 * math.sin((t - 1.1) * 7) * math.exp(-max(0, t - 1.1) * 2) * (t > 1.1)), box=.17))
    smell(20, smell_stopped, .5, T=3.2); c = _walls[IC][0]; label('Hump', empty((c.x, 0, c.y + .08)), (140, 700), .4, gold=False); view(V(0, 3.55, .16, .96), V(3.56, 3.45, .15, .94), lens=46, blur=8)


def c03():      # a cup only trickles over, and the paper stays put
    g = machine(1, hold=True, paper=True); up = lambda t: LIP + .014 * (ease(t, .9, 1.5) - ease(t, 2.6, 3.6))
    st = lambda t: dict(cup=ease(t, .15, .75) - ease(t, 2.1, 2.7), sc=pulse(t, .55, 1.95), bowl=up(t), trick=pulse(t, 1.15, 3.6, .8, .8), box=.17 + .012 * ease(t, 2, 4), paper=(BX - .06 + .035 * math.sin(t * 1.6), up(t) + .020 + .010 * math.sin(t * 3.4), .3 * math.sin(t * 1.9)))
    film(g, st); spots(st, 'sc'); splash(DX + PR - .02, .03, lambda t: .17 + .012 * ease(t, 2, 4), lambda t: landed(st(t)['trick']), .03, 8)
    view(V(0, 4.0, .22, 1.14), V(2.9, 3.6, .17, 1.10), V(5.49, 3.45, .16, 1.12), lens=46, blur=8)


def d01():      # tip in the whole bucket at once
    g = machine(1, hold=True, paper=True); st = lambda t: dict(siphon(t, 1.75, 5.55, 1.85, .18), swing=ease(t, -.35, .55), buck=ease(t, .75, 1.4), sb=pulse(t, 1.12, 2.3, .4, .5)); film(g, st); spots(st, 'sb')
    swirl(lambda t: st(t)['bowl'], lambda t: ease(t, 1.6, 2.1)); view(V(0, 4.0, .25, 1.20), V(2.39, 3.8, .22, 1.20), lens=46, blur=8)


def d02():      # the bend fills, and the falling water drags the rest behind it
    g = machine(1, hold=True, paper=True); o = 2.39; st = lambda t: dict(siphon(t + o, 1.75, 5.55, 1.85, .18), swing=1 + ease(t, .8, 1.7), buck=1, sb=pulse(t + o, 1.12, 2.3, .4, .5)); film(g, st); foam(1.0, 4.85); spots(st, 'sb', 'fall')
    x = DX - .145; arrow([(x, -.03, 1.02), (x, -.03, .80), (x, -.03, .60)], t0=1.75, t1=4.5)
    swirl(lambda t: st(t)['bowl'], lambda t: 1 - ease(t, 4.2, 4.8)); view(V(0, 3.8, .22, 1.20), V(2.0, 3.2, .05, .97), V(4.88, 3.1, .04, .95), lens=46, blur=8)


def d03():      # gulp: air breaks it
    g = machine(1, hold=True, paper=True); o = 2.39 + 4.88; st = lambda t: dict(siphon(t + o, 1.75, 5.55, 1.85, .18), swing=2 - ease(t, .8, 1.9), buck=1 - ease(t, .4, 1.4)); film(g, st); spots(st, 'fall')
    b = ball(.052, airy()); show(b, 0, .75); more = many(5, .014, airy()); [show(q, 0, .8) for q in more]
    def go(t):
        c, _ = BEND.at(SC * ease(t, -.15, .7)); b.location = (c.x, .015, c.y); b.scale = (1 + .12 * math.sin(t * 22), .6, 1 - .12 * math.sin(t * 22))
        for i, q in enumerate(more): c, n = BEND.at(max(0, SC * ease(t, -.15, .7) - .05 - .03 * i)); h = .04 * math.sin(i * 2.3 + t * 9); q.location = (c.x + n.x * h, .012, c.y + n.y * h)
    drive(go, b, *more); c = _walls[IC][0]; label('Siphon', empty((c.x, 0, c.y)), (150, 740), .7); view(V(0, 3.1, .04, .95), V(2.38, 4.0, .20, 1.18), lens=46, blur=8)


def e01():      # who wants to lift a bucket every time?
    g = machine(1, hold=True, paper=True); fit(under(shelf), 0, (-1.6, 0, 0), .7)
    def st(t): k = ease(t, .5, 2.2); return dict(swing=1, box=.18, paper=afloat(t), lift=((SHX - SX + REACH) * k, .02 * k, (SHZ + .24 - ZP) * k + .42 * math.sin(math.pi * k)))
    film(g, st); view(V(0, 4.3, .20, 1.30), V(1.3, 4.8, .06, 1.50), V(2.56, 4.6, .02, 1.55), lens=46, blur=8)


def e02():      # hang it above the bowl: a hole, a flap, a chain and a handle
    g = machine(2, paper=True); late = [g['R_chute'], g['R_flap'], g['R_lever'], *g['links']]; root = g['R_tank']; b = growing(); show(b, 0, 1.12)
    k = half([(.001, -.0225), (.084, -.0225), (.084, .0225), (.001, .0225)], cer(), cutface(), 24); k.location = (HX, 0, 1.6425); k.parent = root
    for o in list(root.children):
        if o not in late: show(o, .8 if o == g['tankw'] else 1.12)
    fit(g['R_chute'], .4, (0, -3.4, -.9), .85); fit(g['R_flap'], 1.95, (0, -3.2, -.3), .85); fit(g['R_lever'], 2.8, (1.0, 0, .05), .6)
    for o in g['links']: show(o, 3.35)
    def grow(t): setm(b, ease(t, .15, .75) + ease(t, .75, 1.1), t); q = max(.001, 1 - ease(t, 1.22, 1.58)); k.scale = (q, q, 1)
    st = lambda t: dict(tank=TF - .07 * ease(t, 1.45, 2.6), gush=pulse(t, 1.45, 2.3, .4, .4), bowl=LIP + .012 * (ease(t, 1.8, 2.3) - ease(t, 2.8, 3.7)), trick=pulse(t, 1.9, 3.0, .6, .6), box=.18, paper=afloat(t))
    film(g, st, k, also=grow); spots(st, 'gush')
    label('Flap', g['flap'], (960, 900), 2.6, offset=(.24, 0, 0)); view(V(0, 4.6, .02, 1.55), V(1.6, 4.3, -.05, 1.66), V(4.15, 3.9, -.10, 1.74), lens=46, blur=8)


def weak(T):
    """The handle is let go too soon: the flat flap only stays up while the chain pulls it."""
    return dict(lever=.75 * (ease(T, .05, .5) - ease(T, 3.45, 3.85)), tank=TF - .07 - .18 * ease(T, .3, 3.95), gush=pulse(T, .2, 3.65), bowl=LIP + .055 * (ease(T, .6, 1.6) - ease(T, 4.0, 5.6)), trick=pulse(T, .9, 5.2, .7, .9), box=.18 + .05 * ease(T, 1.4, 5.8), paper=afloat(T * 1.6, LIP + .055 * (ease(T, .6, 1.6) - ease(T, 4.0, 5.6))))


def e03():      # tip the handle, and down it all comes
    g = machine(2, paper=True); film(g, weak); spots(weak, 'gush'); swirl(lambda t: weak(t)['bowl'], lambda t: .7 * ease(t, .7, 1.3), 8); view(V(0, 3.8, -.12, 1.82), V(1.1, 3.8, -.10, 1.82), V(2.57, 4.5, -.01, 1.68), lens=46, blur=8)


def e04():      # let go too soon: the flap drops, half a flush
    g = machine(2, paper=True); o = 2.57; st = lambda t: weak(t + o); film(g, st); spots(st, 'gush'); swirl(lambda t: st(t)['bowl'], lambda t: .7 * (1 - ease(t, 1.8, 3.2)), 8)
    view(V(0, 4.5, -.01, 1.68), V(1.3, 3.6, -.15, 1.84), V(2.0, 3.6, -.15, 1.84), V(3.81, 4.5, .0, 1.62), lens=46, blur=8)


def f01():      # trap some air under the flap
    g = machine(3); film(g, lambda t: dict(tank=TF + .004 * math.sin(t * 3), box=.2), g['dome'], also=lambda t: setattr(g['dome'], 'scale', (max(.001, ease(t, .25, 1.0)),) * 3))
    label('Air', g['air'], (240, 1480), .75, offset=(0, 0, -.03)); view(V(0, 3.0, -.22, 1.88), V(1.4, 2.45, -.20, 1.98), V(2.29, 2.4, -.20, 1.99), lens=46, blur=8)


def f02():      # it floats, holds itself open, then settles shut
    g = machine(3, paper=True); st = lambda t: flush(t, .1, 4.6, .6, 4.3, 1.1); film(g, st); foam(1.8, 5.0); spots(st, 'gush', 'fall'); swirl(lambda t: st(t)['bowl'], lambda t: ease(t, .8, 1.3) * (1 - ease(t, 4.4, 4.95)))
    view(V(0, 2.65, -.20, 2.02), V(2.9, 2.55, -.20, 1.97), V(5.0, 4.4, -.01, 1.63), lens=46, blur=8)


def g01():      # one perfect flush, and now it is dead
    g = machine(3); nod = lambda t: .75 * (ease(t, 1.95, 2.3) - ease(t, 2.6, 2.95) + ease(t, 3.25, 3.55) - ease(t, 3.8, 4.15)); st = lambda t: dict(siphon(t, -1.7, 2.4), tank=TE - .02 * ease(t, 2.0, 2.4), lever=nod(t))
    film(g, st); spots(st, 'fall'); foam(0, .7); view(V(0, 4.6, -.02, 1.62), V(1.8, 3.9, -.10, 1.80), V(4.57, 3.2, -.20, 1.93), lens=46, blur=8)


def g02():      # run in a water pipe, with a tap
    g = machine(4); fit(g['R_valve'], .05, (0, 0, -2.3), 1.15); film(g, lambda t: dict(level(LOW), tank=TE - .02 + .05 * ease(t, 1.8, 2.7), valve=ease(t, 1.3, 1.6), jet=ease(t, 1.45, 1.85), box=.2))
    splash(-.738, .13, lambda t: TE - .02 + .05 * ease(t, 1.8, 2.7), lambda t: ease(t, 1.8, 1.95), .045, 9)
    label('Tap', g['plug'], (130, 700), 1.2, offset=(0, 0, -.03)); view(V(0, 4.5, -.06, 1.66), V(1.3, 3.3, -.28, 2.05), V(2.38, 3.15, -.31, 2.08), lens=46, blur=8)


def g03():      # it fills, and keeps filling
    g = machine(4, spill=True); over = lambda t: ease(t, 2.3, 3.5); lv = lambda t: 1.71 + (RIM - 1.71) * ease(t, -.5, 2.3) + .008 * ease(t, 2.1, 2.4)
    film(g, lambda t: dict(level(LOW), tank=lv(t), valve=1, jet=1, over=over(t), box=.2)); show(g['bead'], 2.35); show(g['puddle'], 3.0); drive(lambda t: setattr(g['puddle'], 'location', (SHX, -.22, .016 + .028 * ease(t, 3.0, 4.9))), g['puddle'])
    splash(-.738, .13, lv, lambda t: 1 - ease(t, 1.9, 2.2), .045, 9); drops = many(18, .013, stream()); rnd = random.Random(5); q = [((-.46, -.33, -.17, -.02)[i % 4] + rnd.uniform(-.02, .02), rnd.random(), rnd.uniform(.5, 1.1)) for i in range(18)]
    def fall(t):
        for o, (x, p, s) in zip(drops, q): u = (t / .75 + p) % 1; o.location = (x, -.035 - .10 * u, 1.59 - 1.55 * u * u); k = max(.001, s * ease(t, 2.9, 3.3) * min(1, u * 6)); o.scale = (k, k, k * (1 + 1.6 * u))
    drive(fall, *drops)
    for x in (-.91, -.69, -.33, -.02): splash(x, -.16, lambda t: .045, lambda t: ease(t, 3.25, 3.6), .055, 9)
    view(V(0, 3.15, -.31, 2.04), V(1.9, 3.5, -.25, 1.85), V(3.4, 4.75, -.05, 1.58), V(4.95, 4.65, -.05, 1.60), lens=46, blur=8)


def h01():      # the water is rising: put a float on it, and join that to the tap
    g = machine(5); lv = lambda t: 1.72 + .13 * ease(t, -1.5, 6.5); parts = (g['ball'], g['rod'], g['brack']); [show(o, 1.9) for o in parts]
    def glide(t):      # in from the left, in front of the tank, then back onto its pin
        w = Vector((-1.7 * (1 - ease(t, 1.95, 2.85)), -.6 * (1 - ease(t, 2.6, 3.4)), 0)); a0 = math.asin(max(-.84, min(.2, (lv(t) + .02 - AZ) / AL))); l = Vector((w.x * math.cos(a0), w.y, -w.x * math.sin(a0)))
        g['ball'].location = Vector((AL, .02, 0)) + l; g['rod'].location = l; g['brack'].location = w
    film(g, lambda t: dict(level(LOW), tank=lv(t), jet=1, box=.2), *parts, also=glide); splash(-.738, .13, lv, lambda t: 1, .045, 9); spark((AX, .06, AZ + .03), .05, 3.6, 4.7)
    view(V(0, 3.0, -.38, 1.92), V(1.9, 2.6, -.42, 1.98), V(3.5, 2.5, -.44, 2.0), V(4.5, 1.9, -.60, 2.11), V(5.21, 1.88, -.60, 2.11), lens=46, blur=8)


def h02():      # up comes the water, up comes the float, and the tap shuts itself
    g = machine(5); lv = lambda t: 1.835 + (TF - 1.835) * ease(t, -.7, 2.62); film(g, lambda t: dict(level(LOW), tank=lv(t), jet=1 + ease(t, 2.2, 2.62), box=.2)); splash(-.738, .13, lv, lambda t: 1 - ease(t, 2.35, 2.62), .045, 9)
    view(V(0, 2.5, -.45, 2.0), V(1.3, 2.45, -.45, 2.0), V(2.1, 1.35, -.70, 2.13), V(3.05, 1.32, -.70, 2.13), V(3.93, 2.6, -.42, 1.98), lens=46, blur=8)


def i01():      # only, the smell is back
    g = machine(5); film(g, lambda t: dict(level(LOW), tank=1.74 + .04 * t, jet=1, box=.22)); smell(34, smell_through, -.3, T=3.4)
    view(V(0, 4.7, -.01, 1.62), V(2.01, 4.4, .0, 1.63), lens=46, blur=8)


def i02():      # the siphon pulled so hard, it left the bend too low (close on the bowl and bend alone)
    g = machine(1); st = lambda t: siphon(t, -1.0, 2.3); film(g, st); foam(0, 1.25); spots(st, 'fall'); smell(34, smell_through, 1.7, T=3.4); swirl(lambda t: st(t)['bowl'], lambda t: 1 - ease(t, .8, 1.25))
    label('Air gap', empty((CEIL[IK].x, 0, CEIL[IK].y - .012)), (1020, 1430), 1.8); view(V(0, 3.3, .16, .92), V(1.9, 2.4, .24, .91), V(4.05, 2.2, .25, .93), lens=46, blur=8)


def i03():      # while the tank fills, a thin hose tops up the bowl
    g = machine(6); fit(g['R_up'], 0, (0, -3.6, -.9), .9); fit(g['R_hose'], .95, (0, -3.4, -1.0), .9)
    st = lambda t: dict(level(LOW + (LIP - LOW) * ease(t, 2.0, 3.65)), tank=1.80 + .20 * ease(t, -.5, 4.2), jet=1, hose=ease(t, 1.75, 2.3), box=.22); film(g, st); spots(st, 'hose'); smell(34, smell_through, -.3, 2.2, T=3.4)
    view(V(0, 4.5, -.02, 1.62), V(3.69, 4.35, -.01, 1.63), lens=46, blur=8)


# ---------- the last shot: three pieces of one take ----------
J2, J3 = 95.09 - 90.56, 97.56 - 90.56


def final(T):
    """The whole machine from one number: seconds since the last step began."""
    s = flush(T, .5, 2.5, .35, 1.9, .8, .55)
    if T > 3.25: s.update(tank=TE + (TF - TE) * ease(T, 3.3, 10.6), flap=0)
    if T > 3.95: s.update(level(LOW + (LIP - LOW) * ease(T, 3.95, 8.6)))
    s.update(jet=pulse(T, 1.6, 10.2, .4, .4), hose=pulse(T, 3.1, 10.1, .8, .5)); s.pop('paper')
    return s


def shell(g, off):
    """Glazed china that closes over the machine: the tank front from the left, the pan from the right. Once it stands by itself, the frame, shelf and pipe sink away."""
    m = mat('china', (.92, .92, .89), .13)
    def left():
        cut(pillow(rounded(-.985, .125, 1.60, 2.365, .07), -.095, -.012, .045, m), box(.84, .4, .48, cutface(), (-.48, -.05, 2.04), bevel=0), bevel=0)
        pillow(rounded(-1.01, .15, 2.35, 2.48, .035), -.125, -.012, .03, m); box(1.14, .42, .03, m, (SHX, .20, 2.462), bevel=.008)
    def right():
        up = Line([(-.66, .004), (-.63, .14), (-.585, .50), (-.60, 1.0), (-.70, 1.38), (-.86, 1.615)], 8).p; down = Line([(.10, 1.615), (.20, 1.48), (.27, 1.33), (.50, 1.25), (.74, 1.16), (.65, .88), (.55, .62), (.52, .38), (.56, .14), (.66, .004)], 8).p
        pillow([(p.x, p.y) for p in up + down], -.17, -.015, .07, m); b = half(bowl_outline(), m, m, 48); b.location = (BX, -.012, 0); b.rotation_euler = (0, 0, math.pi)
        cyl(.500, .018, m, (BX, 0, 1.311), bevel=.006, n=96); cyl(.488, .024, m, (BX, 0, 1.334), bevel=.010, n=96)
    a, b = under(left), under(right); low = [g['R_frame'], g['R_shelf'], g['feed']]
    def go(t):
        T = t + off; a.location = (-2.8 * (1 - ease(T, 5.0, 6.2)), 0, 0); b.location = (2.8 * (1 - ease(T, 4.9, 6.1)), 0, 0)
        for o in low: o.location = (0, 0, -1.8 * ease(T, 6.0, 6.95))
    drive(go, a, b, *low)


def onward(stop, T):
    """Start where the last piece ended, with the camera's slow drift at that moment."""
    _, p, q = stop; d = (Vector(p) - Vector(q)).length * .022; return (0, (p[0] + math.sin(T * .5) * d, p[1], p[2] + (math.sin(T * .37 + 1) - math.sin(1)) * d), q)


CAM1, CAM2, CAM3 = V(0, 4.5, .0, 1.60), V(0, 4.7, .02, 1.60), V(0, 5.0, .03, 1.60)
stop_at = lambda t, s: (t, s[1], s[2])


def j01():      # tip the handle, let go: gulp
    g = machine(6); film(g, final); foam(1.65, 2.72); spots(final, 'gush', 'fall', 'hose'); swirl(lambda t: final(t)['bowl'], lambda t: ease(t, .9, 1.3) * (1 - ease(t, 2.2, 2.65)))
    view(stop_at(0, cam(0)), stop_at(SECS, cam(1)), lens=46, blur=8)


def j02():      # just a bucket of water, dropped all at once
    g = machine(6); film(g, lambda t: final(t + J2)); shell(g, J2); view(onward(cam(1), J2), stop_at(SECS, cam(2)), lens=46, blur=8)


def j03():      # that hiss is the bucket, filling itself back up
    g = machine(6); film(g, lambda t: final(t + J3)); shell(g, J3); spark((LVX + .27, -.16, LVZ + .06), .10, 4.0, 5.15)
    view(onward(cam(2), J3 - J2), V(3.9, 5.0, -.02, 1.60), V(5.22, 5.05, -.02, 1.60), lens=46, blur=8)

FLOWS = ('slug', 'trick', 'fall', 'gush', 'jet', 'hose', 'sc', 'sb')
GUSH = [(-.12, 1.66), (-.12, 1.58), (-.04, 1.485), (.08, 1.425), (.17, 1.35), (.235, 1.20), (.275, 1.02), (.33, .88), (.39, .77), (.41, .70)]
HOSE = [(-.36, 2.20), (-.36, 1.60), (-.33, 1.545), (-.24, 1.52), (-.12, 1.485), (0, 1.42), (.07, 1.385), (.14, 1.30), (.18, 1.15), (.22, .98), (.30, .84), (.36, .77), (.405, .72)]
def see(name, col, alpha, rough=.05):
    """A clear layer: glass you only notice at its edge, or the front of a body of water."""
    if name not in _own:
        m, t, p = new(name); _own[name] = m; p.inputs['Base Color'].default_value = (*col, 1); p.inputs['Roughness'].default_value = rough; p.inputs['Alpha'].default_value = alpha; m.surface_render_method = 'BLENDED'
    return _own[name]
def stream():
    """Running water: solid, glossy blue with long ripples, so it never mixes its colour with what is behind it."""
    if 'stream' not in _own:
        m, t, p = new('stream'); _own['stream'] = m; L = t.links; c = (.08, .44, .96, 1)
        p.inputs['Base Color'].default_value = c; p.inputs['Roughness'].default_value = .08; p.inputs['Emission Color'].default_value = c; p.inputs['Emission Strength'].default_value = .22
        o = nd(t, 'ShaderNodeTexCoord'); q = nd(t, 'ShaderNodeMapping'); q.inputs['Scale'].default_value = (1, 1, .22); n = nd(t, 'ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 34; b = nd(t, 'ShaderNodeBump'); b.inputs['Strength'].default_value = .45; b.inputs['Distance'].default_value = .01
        L.new(o.outputs['Object'], q.inputs[0]); L.new(q.outputs[0], n.inputs[0]); L.new(n.outputs[0], b.inputs['Height']); L.new(b.outputs[0], p.inputs['Normal'])
    return _own['stream']
def wisp():
    if 'wisp' not in _own: _own['wisp'] = soft('wisp', (.16, .74, .14), .55, 1)
    return _own['wisp']
def band(line, half, y, s0=0, J=24):
    """Flat water that fills a pipe: 0 none, 1 it reaches the end, 2 the last of it has left."""
    if not isinstance(line, Line): line = Line(line)
    def shape(p, q):
        v = []
        for j in range(J + 1): c, n = line.at(p + (q - p) * j / J); v += [(c.x + n.x * half, y, c.y + n.y * half), (c.x - n.x * half, y, c.y - n.y * half)]
        return v
    e = lambda i: s0 + (1 - s0) * i / KR
    return morph([shape(s0, e(i)) for i in range(KR + 1)] + [shape(e(i), 1) for i in range(1, KR + 1)], ladder(J), water())
def ripples(o, amp):
    """Bumps that travel down a stream."""
    try:
        if 'ripple' not in _own:
            x = bpy.data.textures.new('ripple', 'CLOUDS'); x.noise_scale = .07; e = empty(); _own['ripple'] = (x, e); drive(lambda t: setattr(e, 'location', (0, 0, -1.3 * t)), e)
        x, e = _own['ripple']; d = o.modifiers.new('w', 'DISPLACE'); d.texture = x; d.texture_coords = 'OBJECT'; d.texture_coords_object = e; d.strength = amp; d.mid_level = .5
    except (AttributeError, TypeError, RuntimeError): pass
def along(path, z):
    """Where a falling path is, sideways, at height z."""
    for p, q in zip(path, path[1:]):
        if q[1] <= z <= p[1] and p[1] > q[1]: return p[0] + (q[0] - p[0]) * (p[1] - z) / (p[1] - q[1])
    return path[-1][0]
def splash(x, y, lev, act, r=.10, n=14):
    """Rings, foam and hopping drops where a stream lands. x and r may depend on the level."""
    os_ = many(n, .011, foamy()); rnd = random.Random(11); q = [(rnd.uniform(0, 6.28), rnd.uniform(.35, 1), rnd.random(), rnd.uniform(.5, 1.15)) for _ in os_]
    rings = [lathe([(.84, 0), (.92, .10), (1, 0)], foamy(), 40) for _ in range(2)]; val = lambda v, L: v(L) if callable(v) else v
    def go(t):
        L = lev(t); a = act(t); X, R = val(x, L), val(r, L)
        for i, (o, (p, d, u0, s)) in enumerate(zip(os_, q)):
            u = (t * 2.2 + u0) % 1
            if i % 3 == 0: w = R * d * .7; h = .004 + .004 * math.sin(t * 9 + p); p += t * 1.5
            else: w = R * d * (.3 + 1.1 * u); h = R * 2.4 * d * u * (1 - u)
            v = y + w * math.sin(p) * .6; o.location = (X + w * math.cos(p), max(.012, v) if y > 0 else v, L + h); o.scale = (max(.001, a * s),) * 3
        for i, o in enumerate(rings):
            u = (t * 1.5 + i / 2) % 1; s = R * (.35 + .9 * u); o.location = (X, y, L + .002); o.scale = (max(.0001, s * a), max(.0001, s * .6 * a), max(.0001, R * .6 * (1 - u) * a))
    drive(go, *os_, *rings)
def landed(v):
    """1 while a stream in state v really reaches the end of its path."""
    return max(0, min(1, (v - .85) / .15, (2 - v) * 3))
def spots(st, *names):
    """A splash under each named stream, on the water it falls into."""
    fits = lambda r: (lambda L: r * min(1, rb(L) / .32))
    G = {'sb': (.51, .18, fits(.12)), 'sc': (.566, .18, fits(.05)), 'gush': (lambda L: along(GUSH, L), .06, fits(.09)), 'hose': (lambda L: along(HOSE, L), .05, fits(.035)), 'fall': (DX, .07, .07)}
    for n in names:
        x, y, r = G[n]; splash(x, y, lambda t, n=n: st(t).get('box' if n == 'fall' else 'bowl', .10 if n == 'fall' else LIP), lambda t, n=n: landed(st(t).get(n, 0)), r)
def frame(g):
    """What holds the bowl, and the clear box under the drain."""
    tube([(BX + .475 * math.cos(math.pi * i / 24), .475 * math.sin(math.pi * i / 24), 1.195) for i in range(25)], .02, steel(), 0)
    for x in (BX - .52, BX + .52): box(.045, .045, 1.2, steel(), (x, .52, .60), bevel=.006); box(.14, .16, .03, steel(), (x, .52, .015), bevel=.006)
    tube([(BX - .52, .52, 1.195), (BX + .52, .52, 1.195)], .02, steel(), 0)
    x0, x1, y1 = -.60, .62, .34; xm = (x0 + x1) / 2; w = x1 - x0
    for y in (-.004, y1): box(w, .008, .34, glass(), (xm, y, .19), bevel=0)
    for x in (x0, x1): box(.008, y1, .34, glass(), (x, y1 / 2, .19), bevel=0)
    box(w, y1, .02, rimgrey(), (xm, y1 / 2, .012), bevel=.004)
    tube([(x0, -.004, .36), (x1, -.004, .36), (x1, y1, .36), (x0, y1, .36)], .008, rimgrey(), 0, True)
    for x in (x0, x1): tube([(x, -.004, .02), (x, -.004, .36)], .007, rimgrey(), 0)
    g['boxw'] = pool(x0 + .006, x1 - .006, y1 - .008, .03); g['mov'].append(g['boxw'])
def lip(r, z, k):
    """Where the pouring edge of the cup or bucket is, from its axle, when it is tipped by k."""
    a = -1.83 * k
    return Vector((-r * math.cos(a) + z * math.sin(a), 0, r * math.sin(a) + z * math.cos(a)))
def growing():
    """The bucket on its shelf as one mesh: 0 bucket, 1 a wide box the size of the tank, 2 the box with its front gone. The metal turns to ceramic on the way."""
    m, _, p = new('bucket to tank'); Q = 12; a, b, w = SHX - .53, SHX + .53, .045; col, me, ro = p.inputs['Base Color'], p.inputs['Metallic'], p.inputs['Roughness']
    for f in range(1, N + 1):
        k = ease((f - 1) / FPS, .15, .75); col.default_value = (*[u + (v - u) * k for u, v in zip(STEEL, (.93, .93, .90))], 1); me.default_value = 1 - k; ro.default_value = .28 + .05 * k
        for s in (col, me, ro): s.keyframe_insert('default_value', frame=f)
    rect = lambda a, b, c, d: [(a + (b - a) * i / Q, c) for i in range(Q)] + [(b, c + (d - c) * i / Q) for i in range(Q)] + [(b - (b - a) * i / Q, d) for i in range(Q)] + [(a, d - (d - c) * i / Q) for i in range(Q)]
    circ = lambda r: [(SHX + r * math.cos(math.pi * (1.25 + i / (2 * Q))), .20 + r * math.sin(math.pi * (1.25 + i / (2 * Q)))) for i in range(4 * Q)]
    lay = lambda rows: [(x, y, z) for pts, z in rows for x, y in pts]; out, inn = rect(a, b, 0, .40), rect(a + w, b - w, .02, .355)
    s0 = lay([(circ(.146), SHZ), (circ(.17), SHZ + .30), (circ(.162), SHZ + .30), (circ(.138), SHZ + .01)]); s1 = lay([(out, 1.62), (out, 2.34), (inn, 2.34), (inn, TZ)]); s2 = list(s1); n = 4 * Q
    for row in (1, 2):
        for i in range(1, Q): x, y, z = s1[row * n + i]; x = a + w + .001 if i == 1 else b - w - .001 if i == Q - 1 else x; s2[row * n + i] = (x, y, TZ + .001)
    o = morph([s0, s1, s2], [(r * n + i, r * n + (i + 1) % n, (r + 1) * n + (i + 1) % n, (r + 1) * n + i) for r in range(3) for i in range(n)] + [tuple(range(n)), tuple(range(3 * n, 4 * n))], m); o.data.shade_flat()
    return o
def rounded(x0, x1, z0, z1, r):
    """Outline of a box with round corners."""
    return arc(r, 180, 270, 7, (x0 + r, z0 + r)) + arc(r, 270, 360, 7, (x1 - r, z0 + r)) + arc(r, 0, 90, 7, (x1 - r, z1 - r)) + arc(r, 90, 180, 7, (x0 + r, z1 - r))
def pillow(pts, y0, y1, r, m):
    """A thick standing shape with a softly rounded front edge, from an outline in the picture plane. y0 is its front."""
    P = [Vector((p[0], p[1])) for p in pts]; n = len(P)
    if sum(P[i].x * P[(i + 1) % n].y - P[(i + 1) % n].x * P[i].y for i in range(n)) < 0: P = P[::-1]
    nor = []
    for i in range(n): d = (P[(i + 1) % n] - P[i - 1]).normalized(); nor.append(Vector((-d.y, d.x)))
    lay = [(y1, 0)] + [(y0 + r - r * math.sin(math.radians(a)), r * (1 - math.cos(math.radians(a)))) for a in range(0, 91, 15)] + [(y0, r + .008)]
    v = [(p.x + q.x * d, y, p.y + q.y * d) for y, d in lay for p, q in zip(P, nor)]; k = len(lay)
    f = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(k - 1) for i in range(n)] + [tuple(range(n)), tuple(range(k * n - 1, (k - 1) * n - 1, -1))]
    o = mesh('china', v, f, m); clean(o)
    return flat(o)
def cam(k):
    """Where the last shot's camera is at the end of each piece."""
    return V(0, *((4.7, -.02, 1.63), (4.75, -.02, 1.62), (4.85, -.02, 1.60))[k])


if __name__ == '__main__': run(globals())
