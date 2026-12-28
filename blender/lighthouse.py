"""The lighthouse video: its three towers and its shots."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *


# ---------- the three towers ----------
IRON = lambda: plain('iron', (.03, .03, .035), .42, .8)


def lantern(z, r, lit=1., roof=(.42, .03, .02)):
    """Gallery rail, glass room, lamp and dome."""
    ir = IRON(); k = r / 1.65
    for i in range(20): t = i * math.pi / 10; lathe([(.035, 0), (.035, 1)], ir, 8, (1.9 * r * math.cos(t), 1.9 * r * math.sin(t), z))
    for h in (.5, 1.): ring(1.9 * r, z + h, .04, ir)
    g, t, p = new('glass'); p.inputs['Alpha'].default_value = .13; p.inputs['Roughness'].default_value = .02; p.inputs['Base Color'].default_value = (.8, .9, .9, 1); g.surface_render_method = 'BLENDED'
    lathe([(r, z), (r, z + 2.5 * k)], g)
    for i in range(10): t = i * math.pi / 5; lathe([(.055, 0), (.055, 2.5 * k)], ir, 8, (1.02 * r * math.cos(t), 1.02 * r * math.sin(t), z))
    top = [lathe([(1.18 * r, z + 2.45 * k), (1.15 * r, z + 2.6 * k), (.8 * r, z + 3.4 * k), (.18 * r, z + 3.9 * k), (.18 * r, z + 4.2 * k), (0, z + 4.4 * k)], plain('roof', roof, .4, .3))]
    if lit:
        lathe([(0, z + .6 * k), (.45 * k, z + .9 * k), (.45 * k, z + 1.6 * k), (0, z + 1.9 * k)], plain('lamp', (1, .62, .22), .5, 0, 45 * lit)); l = bpy.data.lights.new('lamp', 'POINT'); l.energy = 2600 * lit; l.color = (1, .6, .25); o = bpy.data.objects.new('lamp', l); o.location = (0, 0, z + 1.3 * k); C.objects.link(o)
    return top


def beam(z, spin=1.2):
    """Two soft light beams sweeping round."""
    e = bpy.data.objects.new('beam', None); C.objects.link(e); e.location = (0, 0, z)
    m, t, p = new('beam'); m.surface_render_method = 'BLENDED'; t.nodes.remove(p); L = t.links; em = nd(t, 'ShaderNodeEmission'); em.inputs[0].default_value = (1, .74, .4, 1); em.inputs[1].default_value = 1.6
    tc = nd(t, 'ShaderNodeTexCoord'); sp = nd(t, 'ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'], sp.inputs[0]); mr = nd(t, 'ShaderNodeMapRange'); mr.inputs[2].default_value = 70; mr.inputs[3].default_value = .12; mr.inputs[4].default_value = 0; L.new(sp.outputs[2], mr.inputs[0])
    lw = nd(t, 'ShaderNodeLayerWeight'); lw.inputs[0].default_value = .4; iv = nd(t, 'ShaderNodeMath', operation='SUBTRACT'); iv.inputs[0].default_value = 1; L.new(lw.outputs['Facing'], iv.inputs[1]); mu = nd(t, 'ShaderNodeMath', operation='MULTIPLY'); L.new(iv.outputs[0], mu.inputs[0]); L.new(mr.outputs[0], mu.inputs[1])
    mx = nd(t, 'ShaderNodeMixShader'); L.new(mu.outputs[0], mx.inputs[0]); L.new(nd(t, 'ShaderNodeBsdfTransparent').outputs[0], mx.inputs[1]); L.new(em.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], t.nodes['Material Output'].inputs[0])
    for s in (1, -1): c = lathe([(.4, 0), (5.5, 70)], m); c.rotation_euler = (0, s * math.pi / 2, 0); c.parent = e; c.visible_shadow = False
    key(e, 'rotation_euler', (0, (0, 0, .5)), (1, (0, 0, .5 + spin)))


def wood_tower(build=None, lit=1., top=True):
    """First tower: eight sides of rough planks on timber legs, a bit crooked. build=(t0, t1) puts it up plank by plank."""
    m = tex('weathered_planks', 2.2, (.95, .8, .62), .04, 3.5, .3); d = tex('rough_wood', 1.6, (.6, .48, .36), .04, 3.5); ir = IRON(); z0, H, parts = 1.6, 11.5, []
    for i in range(8):
        t = i * math.pi / 4 + .39; parts.append((0, box(.34, .34, 4.4, d, (2.9 * math.cos(t), 2.9 * math.sin(t), z0 + 1.2), (0, 0, t)))); lathe([(.09, 0), (.09, 2.4)], ir, 10, (3.25 * math.cos(t), 3.25 * math.sin(t), z0 - .9))
    rows = 26; h = (H - 2.8) / rows
    for k in range(rows):
        z = z0 + 2.8 + (k + .5) * h; r = 3.05 - .85 * k / rows
        for i in range(8):
            t = i * math.pi / 4; parts.append((1 + k, box(.09, 2 * r * math.tan(math.pi / 8) + random.uniform(.0, .12), h * .97, m, (r * math.cos(t), r * math.sin(t), z), (0, random.uniform(-.02, .02) - .06, t + random.uniform(-.01, .01)), .012)))
        if k % 8 == 3:
            for i in range(8): t = i * math.pi / 4; parts.append((1 + k, box(.16, 2 * (r + .1) * math.tan(math.pi / 8), .2, d, ((r + .07) * math.cos(t), (r + .07) * math.sin(t), z), (0, 0, t))))
    if build:
        for k, o in parts: appear(o, build[0] + (build[1] - build[0]) * (k + random.random()) / (rows + 1))
    Z = z0 + H
    if top:
        lathe([(0, Z - .1), (2.9, Z), (2.9, Z + .18), (0, Z + .2)], d, 8, smooth=False); lantern(Z + .2, 1.35, lit, (.06, .05, .045))
    return Z + .2


HULL = lambda h: 3.3 - 1.35 * h / 15


def hull_tower(build=None, lit=1., top=True):
    """Second tower: a smooth cone of tall upright timbers, like a ship's side."""
    m = tex('rough_wood', 2.4, (.78, .6, .42), .03, 4.5, .28, math.pi / 2); tar = tex('rough_wood', 1.2, (.3, .22, .16), .03); z0, H, n = 1.3, 15, 44
    lathe([(HULL(0) - .1, z0), (HULL(15) - .1, z0 + H)], tar)
    for i in range(n):
        t = 2 * math.pi * i / n; q = math.pi / n * .965; v = []
        for h in (0, H):
            r = HULL(h)
            for x, s in ((r - .16, -q), (r - .16, q), (r, q), (r, 0), (r, -q)): v.append((x * math.cos(t + s), x * math.sin(t + s), z0 + h))
        o = mesh('stave', v, [(4, 3, 2, 1, 0), (5, 6, 7, 8, 9)] + [(j, (j + 1) % 5, 5 + (j + 1) % 5, 5 + j) for j in range(5)], m, bevel=.025)
        if build: appear(o, build[0] + (build[1] - build[0]) * i / n)
    ir = IRON()
    for h in (3, 7, 11):
        o = ring(HULL(h) + .02, z0 + h, .07, ir)
        if build: appear(o, build[1])
    if top: lathe([(0, z0 + H), (2.65, z0 + H + .1), (2.65, z0 + H + .35), (0, z0 + H + .35)], m); lantern(z0 + H + .35, 1.3, lit, (.05, .045, .04))
    return z0 + H + .35


STONE = lambda h: 2.35 + 2.3 * math.exp(-h / 3.6)
GR = lambda wet=5.: tex('rock_face_03', 1.7, (1.0, 1.22, 1.5), .045, wet, .2)


def block(r0, r1, a0, a1, z, h, m, lock=.0, gap=.012, bevel=.03, rt=None):
    """One curved stone. lock>0 cuts a dovetail tongue on one side and the matching socket on the other."""
    def side(ang, s):
        rm = (r0 + r1) / 2; w = (r1 - r0) * .17
        if not lock: return [(r0, ang), (r1, ang)]
        return [(r0, ang), (rm - w * .6, ang), (rm - w, ang + lock), (rm + w, ang + lock), (rm + w * .6, ang), (r1, ang)]
    gA = gap / r1; s0, s1 = side(a0 + gA, 1), side(a1 - gA, 1); k = 5
    pts = s0 + [(r1, a0 + (a1 - a0) * i / k) for i in range(1, k)] + s1[::-1] + [(r0, a1 - (a1 - a0) * i / k) for i in range(1, k)]
    n = len(pts); v = [((r + d * (r >= r1 - .001)) * math.cos(t), (r + d * (r >= r1 - .001)) * math.sin(t), zz) for zz, d in ((z + gap, 0), (z + h - gap, (rt or r1) - r1)) for r, t in pts]
    return mesh('stone', v, [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], m, bevel=bevel)


def stone_tower(build=None, lit=1., z0=1.5, H=19., wet=5., upto=1., frm=0., top=True, missing=()):
    m = GR(wet); h = .62; rows = int(H / h); objs = []
    for k in range(int(rows * frm), int(rows * upto)):
        r = STONE(k * h); n = 18
        for i in range(n):
            t = (i + (k % 2) * .5) * 2 * math.pi / n
            o = block(r - .9, r, t, t + 2 * math.pi / n, z0 + k * h, h, m, gap=.01, rt=STONE((k + 1) * h)); objs.append((k, i, o))
            if build: appear(o, build[0] + (build[1] - build[0]) * (k - rows * frm + i / n) / (rows * (upto - frm)))
    Z = z0 + rows * h
    was = set(C.objects)
    if top: lathe([(2.2, Z), (3.2, Z + .25), (3.25, Z + .5), (0, Z + .5)], m); lantern(Z + .5, 1.65, lit)
    if top and build:
        for o in set(C.objects) - was: appear(o, build[1] + .02)
    return Z + .5, objs


# ---------- the shots ----------
def s01():  # cold open: a wave explodes on the bare rock as a ship comes at it
    storm(); sea(2.6, foam=.26); rock(); ship((-9, 27, -.4), (.05, .1, 1.0), 1.25, (-4, 19, -.4)); burst((-1, -7, .3), 0, 1.5, (-.6, 1.5), 6, haze=.035); burst((6, -5, .2), .45, 1.1, (1, .8), 4, haze=.035)
    cam((6, -16, 3.4), (2.5, -11.5, 3.6), (-1, 2, 4.4), (-1.5, 4, 5), 24, 1)
def s02():  # the ship heeling, rock teeth in front
    storm(); sea(4.4); rock(); ship((4, 14, 0), (.1, .3, 1.9), 1.25, (1.5, 9.5, .3), .2); burst((3, 3, .5), .15, 1., (.5, -1), 4)
    cam((-13, -8, 2.2), (-9, -6, 2.7), (1, 8, 6), (1, 7, 7), 28, 1.2)
def s03():  # the promise: the finished tower
    storm(); sea(3.9); rock(True); stone_tower(); burst((-3.5, -9.5, .2), .05); burst((8, -8, .2), .4, .8, (1, .8), 4)
    cam((9, -22, 2.8), (2, -17, 3.4), (0, 0, 10), (0, 0, 11.5), 22, .6)
def s04():  # high tide swallows the rock
    morning(); sea(2.2, foam=.16); rock(); tide((0, .5), (.8, 1.9), (1, 1.9))
    cam((8, -13, 5.4), (5, -11.5, 6.2), (0, -2.5, .4), (0, -2, .6), 30)
def s05():  # two men row out with the iron
    morning(); sea(1.7, foam=.03); rock(); w = tex('weathered_planks', 1.4, (.8, .62, .45), .02); d = tex('rough_wood', 1.2, (.6, .45, .32), .02); e = hull(2.7, .95, 1.1, w, d, .35, .29)
    for x in (-1.3, .95, 1.75): box(.3, {-1.3: 1.4, .95: 1.6, 1.75: 1.1}[x], .06, d, (x, 0, .42)).parent = e
    for i in range(5): o = lathe([(.045, 0), (.045, 1.9)], IRON(), 10, (-2.15 + i * .04, -.32 + i * .15, .55)); o.rotation_euler = (0, 1.5, 0); o.parent = e
    a, b = Person('tom', (.95, 0, -.42), -math.pi / 2, e), Person('jack', (1.75, 0, -.42), math.pi / 2, e, (.3, .1, .07)); grip = {}
    for s in (-1, 1):
        o = bpy.data.objects.new('oar', None); C.objects.link(o); o.parent = e; o.location = (.3, s * .95, .66); p = box(.06, 3.0, .06, d, (0, s * .75, 0)); p.parent = o; p2 = box(.24, .7, .03, d, (0, s * 2.45, 0)); p2.parent = o; grip[s] = o
        for i in range(0, N + 1, 2): u = i / FPS * 4.2; o.rotation_euler = (s * (-.1 + .13 * math.sin(u)), 0, s * .36 * math.cos(u)); o.keyframe_insert('rotation_euler', frame=i + 1)
    for q in (a, b):
        q.move((0, 0, -.06))
        for k, s in (('l', 1), ('r', -1)): q.reach(f'foot_{k}', (s * .16, -.62 if q is a else -.42, .55), (s * .3, -.9, 1.6))
    a.reach('hand_l', (0, .62, .02), (.7, .5, .7), to=grip[-1]); a.reach('hand_r', (0, -.62, .02), (-.7, .5, .7), to=grip[1])
    b.reach('hand_l', (.2, -.42, .98), (.6, .2, .8)); b.reach('hand_r', (-.2, -.42, .98), (-.6, .2, .8)); b.turn('spine_01', (.12, 0, 0))
    for i in range(0, N + 1, 2):
        t = .15 + .6 * i / N; sc.frame_set(i + 1); a.turn('spine_01', (.05 - .3 * math.cos(i / FPS * 4.2), 0, 0), i + 1); a.turn('spine_02', (.03 - .12 * math.cos(i / FPS * 4.2), 0, 0), i + 1); b.turn('head', (0, 0, .35 * math.sin(i / FPS * 1.3)), i + 1)
        x, y = 7 - 3.4 * t, -14 + 6.2 * t; w = [surf(x - k * .48, y + k * .88) for k in (-2.2, -1.1, 0, 1.1, 2.2)]; e.location = (x, y, sum(w) / 5 - .05); e.rotation_euler = (.05 * math.sin(i / FPS * 1.7), -math.atan2(w[3] + w[4] - w[0] - w[1], 6.6) * .8, 2.07); e.keyframe_insert('location', frame=i + 1); e.keyframe_insert('rotation_euler', frame=i + 1)
    cam((9.8, -17.6, 2.5), (6.9, -12.8, 2.3), (6.4, -13, 1.1), (3.0, -6.8, 1.6), 28, .4)
def s06():  # a man drives iron bars into holes in the rock
    morning(); sea(1.5, -1, .05); rock(); ir = IRON(); lead = plain('lead', (.07, .065, .06), .8); Y = -1.2; X = (-1.5, 0, 1.4); g = [ground(x, Y) for x in X]; T = .8; top = 1.02
    for i, x in enumerate(X):
        o = lathe([(0, .02), (.05, 0), (.05, -1.6), (0, -1.6)], ir, 16, (x, Y, g[i] + .8)); lathe([(.16, -.25), (.14, .02), (.1, .04), (.05, .03)], lead, 24, (x, Y, g[i]))
        if i == 1: b = o
    fz = min(ground(x, y) for x in (-.95, -.75) for y in (Y - .15, Y + .15)); a = Person('tom', (-.85, Y, fz), math.pi / 2); a.stand(.15, .04, .2); w = Person('sam', (.8, Y + 1.0, ground(.8, Y + 1.0) - .02), -.6, cap=(.25, .2, .12)); w.stand(); w.turn('head', (.25, 0, -.2)); w.reach('hand_l', (.12, -.22, 1.02), (.7, .2, 1.)); w.reach('hand_r', (-.1, -.24, 1.08), (-.7, .2, 1.))
    h = bpy.data.objects.new('mallet', None); C.objects.link(h); lathe([(.02, -.1), (.018, .84), (0, .84)], tex('rough_wood', .8, (.75, .55, .36), .01), 12).parent = h; q = box(.26, .13, .13, ir, (0, 0, .78), bevel=.02); q.parent = h; lamp((4, -7, g[1] + 4), 260, (1, .8, .6), 2, (0, Y, g[1] + 1))
    for k in range(int(SECS / T) + 1):
        if k * T + T * .97 < SECS: emit([(.08 * math.cos(i), Y + .08 * math.sin(i), g[1] + .06) for i in range(30)], (k * T + T * .97) / SECS, .05, 60, (0, -.3, 1.2), .8, .6, plain('chip', (.5, .38, .26), .9), .012)
    for f in range(1, N + 1):
        u = (f - 1) / FPS + .25; ph = (u % T) / T; k = int(u / T); up = math.sin(min(1, ph / .68) * math.pi / 2) if ph < .68 else 1 - ((ph - .68) / .32) ** 2; z = g[1] + top + .12 - .13 * k; b.location.z = z; b.keyframe_insert('location', frame=f)
        an = math.pi / 2 - up * 2.1; p = Vector((-.78 - .1 * up, Y, z + .06 + .78 * up)); h.rotation_euler = (0, an, 0); h.location = p; h.keyframe_insert('rotation_euler', frame=f); h.keyframe_insert('location', frame=f)
        a.turn('spine_01', (.42 - .5 * up, 0, 0), f); a.turn('spine_02', (.2 - .28 * up, 0, 0), f); a.turn('head', (-.1 + .2 * up, 0, 0), f); a.move((0, .02, -.07 + .05 * up), f)
    a.reach('hand_l', (0, .0, .2), (.7, -.2, .9), to=h); a.reach('hand_r', (0, 0, -.02), (-.7, -.2, .9), to=h)
    cam((2.0, Y - 3.9, g[1] + 1.5), (1.2, Y - 3.2, g[1] + 1.45), (-.25, Y, g[1] + 1.05), (-.3, Y, g[1] + 1.05), 27, .5, (-.5, Y, g[1] + 1.2), 4)
def s07():  # the wooden tower goes up
    day(.5); sea(2.0, foam=.05); rock(True); wood_tower((-.05, .85), 0, False); derrick((4.6, .6, 1.2), 13.5, 2.9, box(.35, 3.2, .3, tex('rough_wood', 1.2, (.6, .48, .36), .03)), (.3, .75), 1.2); crew(((-3.9, -2.4, 1.0, 'tom'), (3.9, -2.2, -2.4, 'jack')))
    cam((11, -14, 3.0), (-6, -17, 7.0), (0, 0, 4), (0, 0, 8), 24)
def s08():  # first light
    dusk(); sea(2.2, foam=.05); rock(True); z = wood_tower(None, 1.3); beam(z + 1.1, 1.0); ship((-24, 34, -.4), (0, 0, .7), 1.1, (-19, 30, -.4), .06)
    cam((7, -20, 4.5), (4, -15, 7), (-1, 0, 9), (-.6, 0, 11), 24)
def s09():  # the great storm, from under the tower
    storm(); sc.view_settings.exposure = -.3; sea(6.5, 0, .3, 1.5); rock(True); wood_tower(None, 1.2); burst((-2, -6, 1), 0, 2., (-.3, 1.2), 6, haze=.03); burst((5, -4, 1), .4, 2, (-1, 1), 5, haze=.03)
    cam((6, -13, 3.2), (4, -11, 3.6), (0, 0, 10), (0, 0, 9), 20, 3)
def s10():  # one great wave pushes the tower over
    storm(); sc.view_settings.exposure = -.3; sea(6, 0, .35, 1.6); rock(True); was = set(C.objects); wood_tower(None, 0); bpy.context.view_layer.update(); topple([o for o in set(C.objects) - was if o.type == 'MESH' and not (o.data.materials[0].name.startswith('iron') and o.matrix_world.translation.z < 4)], .1); burst((-1, -6, 1), -.15, 2.6, (0, 1.1), 5, haze=.03); burst((2, -5, 1), .1, 3, (-.2, 1), 5, haze=.03)
    cam((13, -17, 5), (12, -16, 5.5), (0, 1, 7.5), (0, 3, 6.5), 22, 3)
def s11():  # morning: only bent bars
    morning(); sea(1.8, 0, .14); rock(); tide((0, .3), (1, .3)); ir = IRON()
    for i in range(8):
        t = i * math.pi / 4 + .39; r = random.Random(i); o = lathe([(.09, 0), (.09, r.uniform(1.2, 2.3))], ir, 10, (3.0 * math.cos(t), 3.0 * math.sin(t) - .5, 1.5)); o.rotation_euler = (r.uniform(-.6, .6), r.uniform(-.6, .6), 0)
    a = Person('tom', (-.55, -2.5, ground(-.55, -2.5) - .03), math.pi - .25); a.stand(.17); a.reach('hand_l', (.13, -.02, 1.66), (.9, .1, 1.6)); a.reach('hand_r', (-.13, -.02, 1.66), (-.9, .1, 1.6)); [a.turn('head', (.1, 0, .35 * math.sin(f / N * 5)), f) for f in range(1, N + 1, 4)]
    w = tex('weathered_planks', 2.2, (.8, .66, .5), .03); o = box(.1, .5, 2.6, w, (1.6, -3.6, 2.35), (1.25, .3, .5)); box(.1, .4, 1.8, w, (-1.2, -4.2, 2.2), (1.4, -.2, 1.4))
    cam((2.6, -7, 3.2), (8.5, -21, 5.6), (0, -1.5, 1.9), (0, -1, 2.4), 30)
def s12():  # second tower: tall timbers swing in
    day(.4); sea(2.0, foam=.05); rock(True); hull_tower((-.1, .85), 0, False); derrick((4.9, .4, 1.0), 19, 2.95, box(.3, .3, 6.5, tex('rough_wood', 1.4, (.7, .54, .38), .03)), (.3, .62), 1.3); crew(((-4.2, -1.8, .8, 'jack'), (4.1, -2.2, -2.2, 'sam')))
    cam((-10, -14, 2.6), (8, -15, 6), (0, 0, 5), (0, 0, 8.5), 22)
def s13():  # sliding up its wet side as a wave runs past
    storm(); sea(3.8, .2); rock(True); hull_tower(); burst((-4.4, -4.5, 1.4), .05, 1.2, (-1.6, .4), 2.5)
    cam((-2.4, -8.4, 2.6), (3.6, -8.0, 9.5), (-.2, -2, 5.5), (0, -1, 14), 24, .6)
def s14():  # years pass
    day(3.4); sea(2.6, foam=.08, speed=3); rock(True); hull_tower()
    cam((14, -17, 6), (10, -18, 8.5), (0, 0, 9), (0, 0, 10), 25)
def s15():  # candles in the lantern
    night(); wax = plain('wax', (.86, .74, .5), .45); wax.node_tree.nodes['Principled BSDF'].inputs['Subsurface Weight'].default_value = .4; w = tex('rough_wood', .9, (.7, .5, .34), .01); br = plain('brass', (.7, .45, .16), .25, 1)
    box(3, 1.6, .1, w, (0, 0, -.05)); box(3, .1, 2.4, w, (0, .7, 1.1))
    for i in range(12):
        x = -.33 + .22 * (i % 4) + .1 * (i // 4 % 2); y = -.18 + .24 * (i // 4); h = .22 + .12 * ((i * 37) % 10) / 10; lathe([(0, 0), (.085, 0), (.09, .02), (.045, .03), (.045, .06)], br, 24, (x, y, 0)); lathe([(.036, .05), (.036, h), (.03, h + .006), (0, h - .004)], wax, 24, (x, y, 0)); lathe([(.003, h - .01), (.003, h + .022)], IRON(), 6, (x, y, 0))
        f = lathe([(0, 0), (.012, .012), (.0165, .03), (.011, .06), (.004, .085), (0, .1)], plain('flame', (1, .36, .06), .5, 0, 7), 16, (x, y, h + .012)); l = bpy.data.lights.new('c', 'POINT'); l.color = (1, .5, .18); l.shadow_soft_size = .02; o = bpy.data.objects.new('c', l); o.location = (x, y - .02, h + .07); C.objects.link(o)
        for k in range(0, N + 1, 2): q = random.uniform(.85, 1.2); f.scale = (1, 1, q); f.rotation_euler = (random.uniform(-.08, .08), random.uniform(-.1, .16), 0); l.energy = 1.5 * q; f.keyframe_insert('scale', frame=k + 1); f.keyframe_insert('rotation_euler', frame=k + 1); l.keyframe_insert('energy', frame=k + 1)
    cam((-.42, -1.15, .5), (.2, -.92, .42), (-.05, 0, .28), (.05, 0, .3), 30, .2, (0, -.18, .33), 2)
def s16():  # the top is on fire
    night(); sea(2.6, foam=.08); rock(True); z = hull_tower(None, 0); fire((0, 0, z + .4), 1.6, 0, 1.35)
    cam((5, -9, z - 5), (2.6, -10.5, z - 1.5), (0, 0, z + 1), (0, 0, z + 2.6), 24, .8)
def s17():  # a tiny fire in a huge sea
    night(); sea(2.4, foam=.05); rock(True); z = hull_tower(None, 0); fire((0, 0, z + .4), 1.6, 0, 1.6)
    cam((6, -26, 4), (10, -44, 8.5), (0, 0, 10), (0, 0, 12), 26)
def s18():  # the oak: a trunk that spreads at the foot
    day(); field(); asset('island_tree_02', ['island_tree_02_LOD1', 'island_tree_02_geometry_nodes'], (0, 0, -.1), (0, 0, .6), 3.6); v = []; n, R = 96, 34
    for k in range(R):
        z = -.4 + k * .1
        for i in range(n): t = 2 * math.pi * i / n; w = math.exp(-max(0, z) / .8); r = .62 + 1.25 * w + .34 * w * math.sin(7 * t + 1.3 * math.sin(2 * t)) + .1 * noise.noise((math.cos(t) * 2, math.sin(t) * 2, z)); v.append((r * math.cos(t), r * math.sin(t), z))
    mesh('trunk', v, [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(R - 1) for i in range(n)], tex('bark_brown_02', 1.3, (.42, .4, .38), .08), True)
    cam((3.2, -9, 1.5), (.5, -17, 2.6), (0, 0, 2.0), (0, 0, 4.6), 24)
def s33():  # "Stone.": one huge block lands
    day(.4); sea(2.0, foam=.05); rock(True); z = sorted(ground(x, y) for x in (-1, 0, 1) for y in (-2.6, -1.8, -1))[5]; m = GR(None); b = box(2.6, 1.9, 1.3, m, (0, -1.8, z + .4), (.03, .05, .25), .05); hang(b, -.5, .42, 3.4, (0, 0, .65))
    for who, x, tu in (('tom', -2.1, math.pi / 2), ('sam', 2.1, -math.pi / 2)): q = Person(who, (x, -1.6, min(ground(x + i, -1.6 + k) for i in (-.12, .12) for k in (-.12, .12))), tu); q.stand(.18); q.turn('spine_01', (.3, 0, 0)); q.reach('hand_l', (.22, -.66, 1.05), (.8, .1, 1.)); q.reach('hand_r', (-.22, -.66, 1.05), (-.8, .1, 1.))
    cam((3.6, -8.4, z + 1.2), (2.8, -7.2, z + 1.4), (0, -1.8, z + 1.2), (0, -1.8, z + .8), 26, 1.5)
def s19():  # the same shape in stone
    day(.4); sea(2.2, foam=.05); rock(True); stone_tower((-.12, .9), 0, upto=.62, top=False); derrick((5.6, .3, .6), 16, 2.9, box(1.1, .8, .62, GR(None)), (.5, .85), 2.3); crew(((-5.3, -1.2, 1.2, 'tom'), (5.0, -2.6, -2.4, 'jack')))
    cam((8, -13, 2.8), (-4, -16, 5.5), (0, 0, 4), (0, 0, 7), 24)
def s20():  # the sea sucks one stone out
    storm(); sea(3.6, 1.2, .2); rock(True); _, o = stone_tower(None, 0, upto=.3, top=False)
    q = min((x for x in o if x[0] == 5), key=lambda x: abs(((x[1] + .5 + .5) * 20 - 270)))[2]; bpy.context.view_layer.update(); c = sum((Vector(x) for x in q.bound_box), Vector()) / 8; slide = 1.15
    for f in range(1, N + 1):
        u = max(0, (f - 1) / FPS - .35); v = .62 * min(u, slide) ** 2; d = max(0, u - slide); y = -v - 1.43 * d; z = -4.9 * d * d; a = 2.2 * d; k = Vector((0, y, z)) + c; M = __import__('mathutils').Matrix.Rotation(a, 3, 'X'); q.location = k - M @ c; q.rotation_euler = (a, 0, 0); q.keyframe_insert('location', frame=f); q.keyframe_insert('rotation_euler', frame=f)
    burst((-1.5, -6.2, 1.6), .1, .55, (-.4, .6), 2, n=60000, size=.006, haze=.04)
    cam((3.4, -9.6, 4.4), (2.3, -8.2, 4.9), (0, -4, 4.4), (0, -4, 4.5), 30, .8)
def jig(z, h, m, start, end, spread=1.7):
    """One full course of dovetailed stones sliding together."""
    n = 12
    for ri, (r0, r1, cnt) in enumerate(((.02, 1.1, 0), (1.12, 2.35, 8), (2.37, 3.7, n))):
        if not cnt: lathe([(0, z + .012), (1.09, z + .012), (1.1, z + .03), (1.1, z + h - .03), (1.08, z + h - .012), (0, z + h - .012)], m, 40); continue
        for i in range(cnt):
            t0 = 2 * math.pi * i / cnt; o = block(r0, r1, t0, t0 + 2 * math.pi / cnt, z, h, m, .24 if ri == 1 else .15, .014, .022)
            if start is not None:
                u = start + (end - start) * ((i * 5) % cnt + (0 if ri == 1 else cnt * .7)) / (cnt * 1.7); mid = t0 + math.pi / cnt
                if spread == 7 and math.sin(mid) < -.55: continue     # those by the camera are already laid
                hang(o, u - .22, u, spread, ((r0 + r1) / 2 * math.cos(mid), (r0 + r1) / 2 * math.sin(mid), z + h))
def s21():  # jigsaw stones, close
    day(); m = GR(None); jig(0, .75, m, None, None); jig(.75, .75, m, -.35, .95, 7); sea(1.4, -1.6, .03); [setattr(x, 'location', x.location - Vector((0, 0, 2.05))) for x in rock(True)]
    cam((3.6, -5.4, 5.4), (.8, -6.0, 4.8), (.4, -1.4, 1.3), (.1, -1.0, 1.3), 28, .2, (.4, -2.2, 1.3), 3.5)
def s22():  # from straight above, locking shut
    day(); m = GR(None); jig(0, .75, m, None, None); jig(.75, .75, m, -.35, .82, 12); sea(1.4, -1.6, .03); [setattr(x, 'location', x.location - Vector((0, 0, 2.05))) for x in rock(True)]
    cam((.8, -1.4, 10.5), (0, -.5, 7.6), (0, 0, 1), (0, 0, 1), 30)
def mortar(R=3.6, wash=None):
    """A course of stone with wet mortar trowelled on top. wash=(t0, t1): it is eaten away in patches, front edge first."""
    g = GR(None); jig(.3, .7, g, None, None); mo = plain('mortar', (.4, .35, .28), .42); t = mo.node_tree; p = t.nodes['Principled BSDF']; ns = nd(t, 'ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 5; ns.inputs['Detail'].default_value = 8; b = nd(t, 'ShaderNodeBump'); b.inputs['Distance'].default_value = .06; t.links.new(ns.outputs[0], b.inputs['Height']); t.links.new(b.outputs[0], p.inputs['Normal'])
    n = 120; k = 60; o = lathe([(R * i / k, 1.0) for i in range(k, -1, -1)], mo, n); o.shape_key_add(name='a'); gone = o.shape_key_add(name='gone'); gone.value = 0; o.data.flip_normals()
    for q, e in zip(o.data.vertices, gone.data):
        r = q.co.length_squared ** .5; r = math.hypot(q.co.x, q.co.y); h = .13 * min(1, max(0, R + .12 * noise.noise(q.co * 2) - r) * 5) ** .5 + .05 * noise.noise(Vector((q.co.x * 1.6, q.co.y * 5, 0))) + .03 * noise.noise(q.co * 7) - .02
        z = 1.0 + h; q.co.z = z; o.data.shape_keys.key_blocks['a'].data[q.index].co.z = z; e.co = (q.co.x, q.co.y - .15, z - .2 - .5 * max(0, .35 + noise.noise(q.co * 1.3) - q.co.y * .16))
    if wash:
        for t0, v in ((wash[0], 0), (wash[1], 1)): gone.value = v; gone.keyframe_insert('value', frame=F(t0))
    return g
def s23():  # ordinary mortar washes away
    morning(); sea(1.6, 0, .3); rk = rock(True); [setattr(r, 'location', r.location - Vector((0, 0, 1.75))) for r in rk]; tide((0, -.1), (1, .1)); mortar(wash=(.22, .95))
    burst((-.5, -4.6, .3), .12, .28, (0, 1.6), 3, .05, 14000, .009, .03); burst((.5, -4.6, .3), .5, .3, (-.2, 1.6), 3, .05, 14000, .009, .03)
    cam((3.4, -7.6, 5.4), (1.4, -6.6, 4.6), (0, -.9, .9), (0, -1.2, .9), 28, .5)
def s24():  # the good mortar holds under clear water
    morning(); sea(.7, -5, .1); mortar(3.74); g = GR(None); m, t, p = new('clear'); m.surface_render_method = 'BLENDED'; t.nodes.remove(p); L = t.links
    tr = nd(t, 'ShaderNodeBsdfTransparent'); tr.inputs[0].default_value = (.42, .74, .78, 1); gl = nd(t, 'ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = .05; fr = nd(t, 'ShaderNodeFresnel'); fr.inputs[0].default_value = 1.33; mx = nd(t, 'ShaderNodeMixShader'); ns = nd(t, 'ShaderNodeTexNoise', noise_dimensions='4D'); ns.inputs['Scale'].default_value = 1.1; b = nd(t, 'ShaderNodeBump'); b.inputs['Distance'].default_value = .12
    for f, v in ((1, 0), (N, SECS * .8)): ns.inputs['W'].default_value = v; ns.inputs['W'].keyframe_insert('default_value', frame=f)
    ge = nd(t, 'ShaderNodeNewGeometry'); L.new(ge.outputs['Position'], ns.inputs['Vector']); L.new(ns.outputs[0], b.inputs['Height']); L.new(b.outputs[0], gl.inputs['Normal']); L.new(b.outputs[0], fr.inputs['Normal']); L.new(fr.outputs[0], mx.inputs[0]); L.new(tr.outputs[0], mx.inputs[1]); L.new(gl.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], t.nodes['Material Output'].inputs[0])
    w = mesh('clear', [(-90, -90, 0), (90, -90, 0), (90, 90, 0), (-90, 90, 0)], [(0, 1, 2, 3)], m); w.visible_shadow = False; key(w, 'location', (0, (0, 0, .5)), (.3, (0, 0, 2.1)), (1, (0, 0, 2.3)))
    for i in range(12):
        b = block(2.37, 3.7, math.pi * i / 6, math.pi * (i + 1) / 6, 1.12, .7, g, .15, .014, .022); u = .3 + .045 * ((i * 5 + 3) % 12); k = math.pi * (i + .5) / 6; hang(b, u - .3, u, 6, (3.05 * math.cos(k), 3.05 * math.sin(k), 1.82))
    for r in rock(True): r.location.z -= 1.75
    cam((-3.2, -7.2, 6.4), (-1.0, -6.4, 5.6), (0, -.9, 1.2), (0, -1.1, 1.2), 28, .4, dry=False)
def s25():  # storm after storm
    storm(); sea(5.2, 0, .22, 1.3); rock(True); stone_tower(None, 1.3); burst((-3, -6, .8), 0, 2.2, (-.5, 1.3), 5.5); burst((4, -6, .8), .3, 2.4, (.4, 1.2), 5.5); burst((-1, -7, .8), .62, 2.6, (0, 1.2), 6)
    cam((-9, -17, 3), (-4, -14, 3.6), (0, 0, 10), (0, 0, 11), 20, 2)
def s26():  # 120 years of days and nights
    sun = day(5.5); sea(2.6, foam=.07, speed=4); rock(True); stone_tower()
    for i in range(0, N + 1, 2): u = i / N * 4 * 2 * math.pi; sun.rotation_euler = (math.radians(58 + 14 * math.cos(u)), 0, u * .5); sun.data.energy = 3.2 + 1.4 * math.sin(u); sun.keyframe_insert('rotation_euler', frame=i + 1); sun.data.keyframe_insert('energy', frame=i + 1)
    cam((-13, -18, 7), (-6, -21, 11), (0, 0, 9), (0, 0, 11), 24)
def s27():  # it shakes
    storm(); sea(4.6, 0, .2); rock(True); z, _ = stone_tower(None, 1.4, frm=.72); burst((-3, -5, 6), .1, 1.6, (.2, .8), 4)
    cam((4.4, -8.6, z - 3.2), (3.2, -7.6, z - 2), (0, 0, z + .6), (0, 0, z + 1), 24, 11)
def s28():  # cutaway below the water: the rock is hollowed out
    day(); w = sc.world.node_tree.nodes; next(n for n in w if n.type == 'BACKGROUND').inputs[1].default_value = .6; rm = tex('rock_face_03', 5, (.5, .5, .5), .3); v, f = [], []; nz, na = 40, 72
    for k in range(nz):
        z = 1.5 - k * .32;
        for i in range(na):
            t = 2 * math.pi * i / na; r = 5.2 + k * .16; bite = math.exp(-((z + 2.6) / 1.7) ** 2) * max(0, -math.sin(t)) ** .6 * 3.3; q = Vector((math.cos(t) * 1.6, math.sin(t) * 1.6, z * .45)); r = max(1.3, r - bite) + 1.1 * noise.noise(q) + .5 * noise.noise(q * 3.1) + .2 * noise.noise(q * 8); v.append((r * math.cos(t), r * math.sin(t), z))
    v.append((0, 0, 1.5)); c = len(v) - 1; f = [(k * na + (i + 1) % na, k * na + i, (k + 1) * na + i, (k + 1) * na + (i + 1) % na) for k in range(nz - 1) for i in range(na)] + [(c, i, (i + 1) % na) for i in range(na)]; mesh('core', v, f, rm, True)
    stone_tower(None, 1., z0=1.4, wet=4, upto=1); s = sea(1.2, .0, .06)
    for i in range(7):
        b = asset('coast_rocks_05', ['coast_rocks_05_LOD3'], (0, 0, 0), (i, i * 2, i * 3), .75 + .15 * (i % 3)); x = -2.4 + .8 * i; u = .1 + .11 * i; key(b, 'location', (0, (x, -3.4, -1.0)), (u, (x, -3.4, -1.0)), (min(1, u + .75), (x * 1.2, -6.2, -5.2))); key(b, 'rotation_euler', (u, (i, i * 2, i * 3)), (min(1, u + .75), (i + 1, i * 2 + .6, i * 3)))
    # the water is sliced open in front of the tower, so the bite under it shows
    s.location = (-90, 54, 0); lamp((4, -11, 3), 1500, (.6, .9, 1), 4, (0, 0, -3)); lamp((-6, -8.6, -5), 700, (.3, .8, .9), 4, (0, 0, -3))
    back = plain('deep', (.004, .035, .045), .9); g, t, p = new('slab'); g.surface_render_method = 'BLENDED'; t.nodes.remove(p); mx = nd(t, 'ShaderNodeMixShader'); mx.inputs[0].default_value = .42; em = nd(t, 'ShaderNodeEmission'); em.inputs[0].default_value = (.01, .16, .2, 1); em.inputs[1].default_value = .55
    t.links.new(nd(t, 'ShaderNodeBsdfTransparent').outputs[0], mx.inputs[1]); t.links.new(em.outputs[0], mx.inputs[2]); t.links.new(mx.outputs[0], t.nodes['Material Output'].inputs[0]); q = mesh('slab', [(x * .5 - 40, -9, z) for z in (-60, 0) for x in range(161)], [(i, i + 1, 162 + i, 161 + i) for i in range(160)], g); q.visible_shadow = False
    for i in range(161): q.data.vertices[161 + i].co.z = .35 * noise.noise((i * .17, 0, 3))
    mesh('back', [(-200, 9, -60), (200, 9, -60), (200, 9, .3), (-200, 9, .3)], [(0, 1, 2, 3)], back)
    cam((4, -17, 2.5), (1.5, -14, -1.2), (0, 0, 2), (0, 0, -1.0), 22, .8, dry=False)
def s29():  # rebuilt above the town, stone by stone
    day(); field(.0009); sea(1.4, -9, .02, 1); stone_tower((-.55, .62), .6, z0=-.3 - 7 * .62, wet=-9, frm=.24); wl = tex('white_plaster_rough_01', 3, (1, .97, .9), .02, None, .12); rf = tex('roof_slates_02', 2.2, (.36, .38, .44), .05); st = tex('plaster_stone_wall_01', 2.4, (1, .95, .85), .06); wd = plain('paint', (.06, .13, .16), .5); gl = plain('pane', (.03, .04, .05), .08); wh = plain('trim', (.8, .78, .72), .5)
    lathe([(2.4, .02), (7.2, .03), (7.4, -.6)], tex('cobblestone_floor_08', 2.2, (1, .95, .88), .04), 64); G = lambda x, y: ground(x, y)
    def house(x, y, turn, wide, tall, deep=5.5):
        e = bpy.data.objects.new('house', None); C.objects.link(e); z = -.2 + .9 * noise.noise((x * .09, y * .09, 1)) - .0009 * (x * x + y * y); parts = [box(wide, deep, tall + 1, wl, (0, 0, tall / 2 - .5))]; k = deep * .5; hh = k * .85
        parts += [mesh('gable', [(s * wide / 2, -k, tall), (s * wide / 2, k, tall), (s * wide / 2, 0, tall + hh)], [(0, 1, 2)], wl) for s in (-1, 1)] + [box(wide + .4, math.hypot(k, hh) + .35, .14, rf, (0, s * (k / 2 + .08), tall + hh / 2 - .02), (-s * math.atan2(hh, k), 0, 0)) for s in (-1, 1)] + [box(.75, .75, 1.9, st, (s * wide * .42, 0, tall + hh + .25)) for s in (-1, 1)]; n = max(2, int(wide / 1.9))
        for r in range(int(tall / 2.6)):
            for i in range(n):
                a, zz = (i + .5) * wide / n - wide / 2, 1.5 + r * 2.6
                if r == 0 and i == n // 2: parts += [box(1.0, .12, 2.1, wd, (a, -k - .03, 1.05)), box(1.3, .3, .14, wh, (a, -k - .1, 2.2))]; continue
                parts += [box(1.02, .08, 1.42, wh, (a, -k - .01, zz)), box(.84, .1, 1.24, gl, (a, -k - .02, zz)), box(.05, .12, 1.24, wh, (a, -k - .03, zz)), box(.84, .12, .05, wh, (a, -k - .03, zz)), box(1.2, .26, .09, st, (a, -k - .06, zz - .76))]
        for o in parts: o.parent = e
        e.location = (x, y, z); e.rotation_euler = (0, 0, turn)
    for i, (x, y, tu, a, b) in enumerate(((-15, 15, .35, 7, 5.4), (-7.5, 18.5, .15, 6.5, 5.6), (-.4, 20, .05, 6, 5.2), (6.4, 20, -.08, 6.8, 5.7), (13.8, 18.5, -.25, 7, 5.3), (-22, 10.5, .7, 7, 5.2), (21, 14.5, -.5, 7, 5.5))): house(x, y, tu, a, b)
    derrick((5.6, 1.8, -.2), 17.5, 3.0, box(1.1, .8, .62, GR(None)), (.35, .8), 2.5)
    for x, y, tu, who in ((-3.7, -4.6, 2.5, 'tom'), (-2.7, -5.1, 2.8, 'jack'), (3.6, -5.0, 3.6, 'sam')): a = Person(who, (x, y, G(x, y)), tu); a.stand(); a.turn('head', (-.45, 0, 0)); a.turn('neck_01', (-.15, 0, 0)); a.reach('hand_l', (.24, -.1, .88), (.9, .4, 1.1)); a.reach('hand_r', (-.24, -.1, .88), (-.9, .4, 1.1))
    a.reach('hand_r', (-.16, -.7, 1.75), (-.9, -.2, 1.1)); g = GR(None)
    for i in range(7): box(1.1, .75, .58, g, (5.0 + (i % 3) * 1.25 - .6 * (i > 5), -3.2 + (i // 3 % 2) * .95, G(5.5, -3) + .28 + .58 * (i > 5)), (0, 0, random.uniform(-.1, .1)), .03)
    cam((8, -14.5, 1.9), (4.5, -19, 3.4), (-.6, 0, 6), (-.4, 0, 7.6), 23)
def s30():  # the stump is still out there, and the rock gives way first
    morning(); sea(1.2, -.5, .07); rock(True); stone_tower(None, 0, upto=.24, top=False); burst((-4, -7, .2), .02, .5, (-.4, 1), 3, n=20000, size=.012)
    b = asset('coast_rocks_05', ['coast_rocks_05_LOD2'], (4.6, -4.6, .2), (.3, .2, 1), 2.4); T = .52
    for f in range(1, N + 1): u = max(0, (f - 1) / FPS - T * SECS); k = min(u, .7); d = u - k; b.location = (4.6 + .7 * k * k + .98 * d, -4.6 - 1.1 * k * k - 1.54 * d, .2 - .5 * k * k - .7 * d - 4.9 * d * d); b.rotation_euler = (.3 + .5 * k * k + .9 * d, .2 + .3 * k * k + .5 * d, 1); b.keyframe_insert('location', frame=f); b.keyframe_insert('rotation_euler', frame=f)
    burst((5.6, -6.6, .1), T + 1.0 / SECS, .45, (.3, -.3), 1.6, n=30000, size=.012, haze=.012)
    cam((6, -14, 3.4), (8, -19, 4.6), (.6, 0, 3.0), (1.2, -1, 3.0), 28, .3)
def s31():  # the tide washing over the rock, close
    morning(); sea(1.1, foam=.25); rock(); tide((0, -.2), (1, 1.1)); burst((-1.5, -4.9, 1.0), .35, .35, (.2, 1), 2.5, n=20000, size=.007, haze=.015)
    cam((-4.6, -8.2, 5.2), (-2.6, -7.2, 4.8), (-.4, -1.4, 1.4), (-.4, -1.4, 1.5), 28, .5)
def s32():  # a man on a rope checks the stones by lantern light
    storm(); sea(3.6); rock(True); stone_tower(None, 1.2); H = 9.5; r = STONE(H - 1.5); e = bpy.data.objects.new('seat', None); C.objects.link(e); y = -r - .62; key(e, 'location', (0, (0, y, H + .55)), (1, (0, y, H - .35)))
    d = tex('rough_wood', 1.2, (.6, .45, .32), .02); rp = plain('rope', (.42, .32, .2), .9); box(.62, .26, .04, d, (0, .02, -.02), bevel=.008).parent = e
    for s in (-1, 1): o = lathe([(.014, 0), (.014, 1.25)], rp, 8, (s * .29, .02, 0)); o.rotation_euler = (0, -s * .235, 0); o.parent = e
    lathe([(.018, 1.2), (.018, 12)], rp, 8, (0, .02, 0)).parent = e; a = Person('sam', (0, 0, -.93), math.pi, e, (.3, .1, .07)); a.move((0, 0, -.02)); a.turn('spine_01', (.1, 0, 0)); a.turn('head', (.05, 0, .3))
    for k, s in (('l', 1), ('r', -1)): a.reach(f'foot_{k}', (s * .2, -.5, .5), (s * .5, -.9, 1.5))
    l = asset('wooden_lantern_01', ['wooden_lantern_01'], (0, 0, 0), (0, 0, 0), 1.); l.parent = e; l.location = (-.5, .28, .16); q = bpy.data.lights.new('lan', 'POINT'); q.energy = 38; q.color = (1, .55, .2); q.shadow_soft_size = .05; o = bpy.data.objects.new('lan', q); C.objects.link(o); o.parent = l; o.location = (0, -.02, .2)
    a.reach('hand_l', (.5, -.27, 1.5), (.9, .3, 1.)); T = .55
    for f in range(1, N + 1, 2): t = f / FPS; a.reach('hand_r', (-.22 + .1 * math.sin(t * 2), -.42 + .1 * max(0, math.sin(t * 9)), 1.42 + .08 * math.sin(t * 2.6)), (-.9, .3, 1.), f); a.turn('head', (.05, 0, .3 * math.sin(t * 1.8)), f); e.rotation_euler = (0, .03 * math.sin(t * 1.7), .05 * math.sin(t * 1.2)); e.keyframe_insert('rotation_euler', frame=f)
    cam((2.6, y - 2.1, H + .5), (-1.7, y - 1.9, H - .1), (0, y + .4, H + .75), (0, y + .4, H + .1), 24, .8, (0, y, H + .4), 5.6)
def s34():  # the lantern room sails home on a barge
    day(.3); sea(2.2, foam=.06); rock(True); stone_tower(None, 0, upto=.62, top=False); w = tex('weathered_planks', 2., (.55, .42, .32), .03); d = tex('rough_wood', 1.6, (.62, .48, .34), .02); e = hull(6.2, 2.3, 1.5, w, d); g = GR(None); was = set(C.objects)
    lathe([(0, 0), (1.9, 0), (1.95, .22), (0, .22)], g); lantern(.22, 1.15, .4)
    for o in set(C.objects) - was: o.parent = e; o.location += Vector((-.9, 0, .1))
    for i in range(7): o = box(1.05, .7, .55, g, (1.9 + (i % 2) * 1.16, -.5 + (i // 2 % 2) * .85, .05 + .56 * (i // 4)), (0, 0, random.uniform(-.08, .08)), .03); o.parent = e
    for who, at, tu in (('jack', (-3.7, .3, -.3), 1.6), ('sam', (1.05, -1.25, -.3), .5)): a = Person(who, at, tu, e); a.stand(); a.reach('hand_l', (.3, -.25, .95), (.9, .3, 1.)); a.reach('hand_r', (-.3, -.25, .95), (-.9, .3, 1.))
    for i in range(0, N + 1, 2): t = i / N; sc.frame_set(i + 1); x, y = 5.4 + 1.9 * t, -14.4 - .9 * t; e.location = (x, y, sum(surf(x + k, y) for k in (-3, 0, 3)) / 3 + .35); e.rotation_euler = (.04 * math.sin(i / FPS * 1.5), .035 * math.cos(i / FPS * 1.9), -.44); e.keyframe_insert('location', frame=i + 1); e.keyframe_insert('rotation_euler', frame=i + 1)
    cam((8.5, -25.5, 3.2), (10.5, -26, 3.6), (4.6, -12, 3.6), (6.4, -12, 3.6), 24, .4)


run(globals())
