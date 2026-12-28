"""The stone table video: one garden, one heavy slab, four blocks of ice.
Metres. The base stands at 0, 0; the camera side is -Y, the hot brick wall is on the left (-X), the gate is at the back right."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
from mathutils import Matrix

BASE_R, TOP, R, THICK = .35, .70, .55, .06     # base radius and height, slab radius and thickness
SPOTS = [(.175, .175), (-.175, .175), (-.175, -.175), (.175, -.175)]      # the four supports, between the two crossing ropes
FINGER = .0175
OFF = (.12, 0)      # how far the pull drags the slab off centre
HOOK = 2.05
LEG = math.radians(-32)      # the leg with the winch
NOON, MORNING = Vector((.22, -.48, .85)).normalized(), Vector((.42, -.50, .76)).normalized()
SHADE, STORE = (-.80, -.86), (2.62, .22)      # where the umbrella stands to shade the low side, and the lemonade
TUB = (2.15, 1.05)
smooth = lambda t: max(0, min(1, t)) ** 2 * (3 - 2 * max(0, min(1, t)))


# ---------- materials ----------
def stone(name, col, speck=.5, wet=None):
    """Honed limestone: soft clouds, small fossils and pits. wet: ((time, 0..1), ...), dark streaks run down from the top."""
    m, t, p = new(name); L = t.links; co = nd(t, 'ShaderNodeTexCoord').outputs['Object']; cx = nd(t, 'ShaderNodeValToRGB'); e = cx.color_ramp.elements; e[0].position, e[1].position = .3, .75; e[0].color = (*[c * .72 for c in col], 1); e[1].color = (*[min(1, c * 1.15) for c in col], 1)
    n = nd(t, 'ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 5; n.inputs['Detail'].default_value = 12; n.inputs['Roughness'].default_value = .68; L.new(co, n.inputs['Vector']); L.new(n.outputs[0], cx.inputs[0])
    f = nd(t, 'ShaderNodeTexNoise'); f.inputs['Scale'].default_value = 130; f.inputs['Detail'].default_value = 5; L.new(co, f.inputs['Vector']); mr = nd(t, 'ShaderNodeMapRange'); mr.inputs[1].default_value = .3; mr.inputs[2].default_value = .7; mr.inputs[3].default_value = 1 - speck * .45; mr.inputs[4].default_value = 1 + speck * .2; L.new(f.outputs[0], mr.inputs[0])
    x = nd(t, 'ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY'); x.inputs[0].default_value = 1; L.new(cx.outputs[0], x.inputs[6]); L.new(mr.outputs[0], x.inputs[7]); L.new(x.outputs[2], p.inputs['Base Color'])
    b = nd(t, 'ShaderNodeBump'); b.inputs['Distance'].default_value = .0016; L.new(f.outputs[0], b.inputs['Height']); L.new(b.outputs[0], p.inputs['Normal']); p.inputs['Roughness'].default_value = .62
    if wet:
        sp = nd(t, 'ShaderNodeSeparateXYZ'); L.new(co, sp.inputs[0]); cb = nd(t, 'ShaderNodeCombineXYZ'); L.new(sp.outputs[0], cb.inputs[0]); L.new(sp.outputs[1], cb.inputs[1]); sn = nd(t, 'ShaderNodeTexNoise'); sn.inputs['Scale'].default_value = 11; sn.inputs['Detail'].default_value = 2; L.new(cb.outputs[0], sn.inputs['Vector'])
        def rng(src, a, b, lo=0, hi=1): q = nd(t, 'ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); q.inputs[1].default_value, q.inputs[2].default_value, q.inputs[3].default_value, q.inputs[4].default_value = a, b, lo, hi; L.new(src, q.inputs[0]); return q.outputs[0]
        def mth(op, a, b, c=None): q = nd(t, 'ShaderNodeMath', operation=op); [L.new(v, q.inputs[n]) if hasattr(v, 'node') else setattr(q.inputs[n], 'default_value', v) for n, v in enumerate((a, b, c)) if v is not None]; return q.outputs[0]
        am = nd(t, 'ShaderNodeValue'); wob = nd(t, 'ShaderNodeTexNoise'); wob.inputs['Scale'].default_value = 14; L.new(co, wob.inputs['Vector']); mv = nd(t, 'ShaderNodeVectorMath', operation='MULTIPLY_ADD'); mv.inputs[1].default_value = (.05,) * 3; L.new(wob.outputs[1], mv.inputs[0]); L.new(cb.outputs[0], mv.inputs[2]); L.new(mv.outputs[0], sn.inputs['Vector'])
        ln = nd(t, 'ShaderNodeTexNoise'); ln.inputs['Scale'].default_value = 6; L.new(cb.outputs[0], ln.inputs['Vector']); down = mth('MULTIPLY', am.outputs[0], rng(ln.outputs[0], .3, .7, .25, 1.15)); level = mth('MULTIPLY_ADD', down, TOP, sp.outputs[2]); runs = mth('MULTIPLY', rng(sn.outputs[0], .50, .60), rng(level, TOP - .02, TOP + .05)); rim = mth('MULTIPLY', rng(sp.outputs[2], TOP - .05, TOP - .015), rng(am.outputs[0], 0, .3)); wetness = mth('MAXIMUM', runs, rim)
        k = type('K', (), {'outputs': [wetness]}); dk = nd(t, 'ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY'); dk.inputs[7].default_value = (.46, .43, .40, 1); L.new(k.outputs[0], dk.inputs[0]); L.new(x.outputs[2], dk.inputs[6]); L.new(dk.outputs[2], p.inputs['Base Color']); q = nd(t, 'ShaderNodeMapRange'); q.inputs[3].default_value = .62; q.inputs[4].default_value = .14; L.new(k.outputs[0], q.inputs[0]); L.new(q.outputs[0], p.inputs['Roughness'])
        for u, v in wet: am.outputs[0].default_value = v; am.outputs[0].keyframe_insert('default_value', frame=F(u))
    return m


def ice():
    """Clear at the rim with a cloudy heart, like a block frozen in a tub."""
    m, t, p = new('ice'); L = t.links; m.use_raytrace_refraction = True; m.thickness_mode = 'SLAB'
    p.inputs['Transmission Weight'].default_value = 1; p.inputs['IOR'].default_value = 1.31; p.inputs['Roughness'].default_value = .02; p.inputs['Base Color'].default_value = (.95, .99, 1, 1)
    co = nd(t, 'ShaderNodeTexCoord').outputs['Generated']; ge = nd(t, 'ShaderNodeTexCoord').outputs['Object']; n = nd(t, 'ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 28; n.inputs['Detail'].default_value = 8; L.new(ge, n.inputs['Vector'])
    d = nd(t, 'ShaderNodeVectorMath', operation='DISTANCE'); d.inputs[1].default_value = (.5, .5, .5); L.new(co, d.inputs[0]); mr = nd(t, 'ShaderNodeMapRange'); mr.inputs[1].default_value = .80; mr.inputs[2].default_value = .3; mr.inputs[3].default_value = .32; mr.inputs[4].default_value = 1.35; L.new(d.outputs['Value'], mr.inputs[0])
    mu = nd(t, 'ShaderNodeMath', operation='MULTIPLY'); L.new(mr.outputs[0], mu.inputs[0]); L.new(n.outputs[0], mu.inputs[1]); w = nd(t, 'ShaderNodeBsdfPrincipled'); w.inputs['Base Color'].default_value = (.84, .94, 1, 1); w.inputs['Roughness'].default_value = .12; w.inputs['Emission Color'].default_value = (.75, .9, 1, 1); w.inputs['Emission Strength'].default_value = .22; mx = nd(t, 'ShaderNodeMixShader'); L.new(mu.outputs[0], mx.inputs[0]); L.new(p.outputs[0], mx.inputs[1]); L.new(w.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], t.nodes['Material Output'].inputs[0])
    b = nd(t, 'ShaderNodeBump'); b.inputs['Distance'].default_value = .003; b.inputs['Strength'].default_value = .5; L.new(n.outputs[0], b.inputs['Height']); L.new(b.outputs[0], p.inputs['Normal'])
    return m


def clear(name, col, alpha, rough=.03):
    """Thin see-through glass or liquid: tinted, with a real edge and reflections."""
    m, t, p = new(name); m.surface_render_method = 'BLENDED'; m.use_transparency_overlap = False; L = t.links; p.inputs['Base Color'].default_value = (*col, 1); p.inputs['Roughness'].default_value = rough
    lw = nd(t, 'ShaderNodeLayerWeight'); lw.inputs[0].default_value = .25; a = nd(t, 'ShaderNodeMath', operation='MULTIPLY_ADD'); a.inputs[1].default_value = .55; a.inputs[2].default_value = alpha; a.use_clamp = True; L.new(lw.outputs['Facing'], a.inputs[0]); L.new(a.outputs[0], p.inputs['Alpha'])
    return m


def cloudy(name, col, alpha):
    m, t, p = new(name); p.inputs['Base Color'].default_value = (*col, 1); p.inputs['Roughness'].default_value = .05; p.inputs['Alpha'].default_value = alpha; p.inputs['Emission Color'].default_value = (*col, 1); p.inputs['Emission Strength'].default_value = .12
    return m


def wetfilm():
    """Water on stone: darkens what is under it, mirrors the sky at a low angle, and fades out towards the edge ('wet' is 1 in the middle, 0 at the rim)."""
    m, t, p = new('melt'); m.surface_render_method = 'BLENDED'; t.nodes.remove(p); L = t.links; at = nd(t, 'ShaderNodeAttribute'); at.attribute_name = 'wet'; ns = nd(t, 'ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 16; ad = nd(t, 'ShaderNodeMath', operation='MULTIPLY_ADD'); ad.inputs[1].default_value = .22; L.new(ns.outputs[0], ad.inputs[0]); L.new(at.outputs['Fac'], ad.inputs[2])
    def rng(src, a, b, lo, hi): q = nd(t, 'ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); q.inputs[1].default_value, q.inputs[2].default_value, q.inputs[3].default_value, q.inputs[4].default_value = a, b, lo, hi; L.new(src, q.inputs[0]); return q.outputs[0]
    damp, pond = rng(ad.outputs[0], .10, .26, 0, 1), rng(ad.outputs[0], .20, .27, 0, 1); col = nd(t, 'ShaderNodeMix', data_type='RGBA'); col.inputs[6].default_value = (1, 1, 1, 1); col.inputs[7].default_value = (.50, .455, .40, 1); L.new(damp, col.inputs[0]); tr = nd(t, 'ShaderNodeBsdfTransparent'); L.new(col.outputs[2], tr.inputs[0])
    gl = nd(t, 'ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = .04; fr = nd(t, 'ShaderNodeFresnel'); fr.inputs[0].default_value = 1.33; mu = nd(t, 'ShaderNodeMath', operation='MULTIPLY'); L.new(rng(fr.outputs[0], 0, .30, .16, .92), mu.inputs[0]); L.new(pond, mu.inputs[1]); mx = nd(t, 'ShaderNodeMixShader'); L.new(mu.outputs[0], mx.inputs[0]); L.new(tr.outputs[0], mx.inputs[1]); L.new(gl.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], t.nodes['Material Output'].inputs[0])
    return m


MADE = {}
def once(name, make):
    if name not in MADE: MADE[name] = make()
    return MADE[name]


ROPE = lambda: once('sling', lambda: ropey())
def ropey():
    m, t, p = new('sling'); L = t.links; w = nd(t, 'ShaderNodeTexWave', bands_direction='DIAGONAL'); w.inputs['Scale'].default_value = 26; w.inputs['Distortion'].default_value = 1.5; L.new(nd(t, 'ShaderNodeTexCoord').outputs['Object'], w.inputs[0])
    c = nd(t, 'ShaderNodeValToRGB'); c.color_ramp.elements[0].color = (.27, .17, .08, 1); c.color_ramp.elements[1].color = (.62, .45, .26, 1); L.new(w.outputs[0], c.inputs[0]); L.new(c.outputs[0], p.inputs['Base Color']); b = nd(t, 'ShaderNodeBump'); b.inputs['Distance'].default_value = .006; L.new(w.outputs[0], b.inputs['Height']); L.new(b.outputs[0], p.inputs['Normal']); p.inputs['Roughness'].default_value = .9
    return m


# ---------- light ----------
TURN = [0]
def light(d=NOON, power=4.6, col=(1, .93, .82), fill=.8):
    """One clear sky with its bright spot turned to where our own sun is, and the spot itself capped, so there is only one set of shadows."""
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; t = w.node_tree; L = t.links; t.nodes.clear(); bg = nd(t, 'ShaderNodeBackground'); L.new(bg.outputs[0], nd(t, 'ShaderNodeOutputWorld').inputs[0]); bg.inputs[1].default_value = fill
    en = nd(t, 'ShaderNodeTexEnvironment'); en.image = bpy.data.images.load(A + 'h/kloofendal_43d_clear_puresky.hdr'); mp = nd(t, 'ShaderNodeMapping'); mp.inputs['Rotation'].default_value[2] = -.63 - math.atan2(d.y, d.x) + TURN[0]; L.new(nd(t, 'ShaderNodeTexCoord').outputs['Generated'], mp.inputs[0]); L.new(mp.outputs[0], en.inputs[0])
    cp = nd(t, 'ShaderNodeMix', data_type='RGBA', blend_type='DARKEN'); cp.inputs[0].default_value = 1; cp.inputs[7].default_value = (1.6, 1.6, 1.6, 1); L.new(en.outputs[0], cp.inputs[6])
    # the camera sees the sky as it is; the garden is filled with a warmer light, as sunlit stone and brick would throw back
    tn = nd(t, 'ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY'); tn.inputs[0].default_value = 1; tn.inputs[7].default_value = (1.32, 1.06, .74, 1); L.new(cp.outputs[2], tn.inputs[6]); sw = nd(t, 'ShaderNodeMix', data_type='RGBA'); L.new(nd(t, 'ShaderNodeLightPath').outputs[0], sw.inputs[0]); L.new(tn.outputs[2], sw.inputs[6]); br = nd(t, 'ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY'); br.inputs[0].default_value = 1; br.inputs[7].default_value = (1.15, 1.22, 1.3, 1); L.new(cp.outputs[2], br.inputs[6]); L.new(br.outputs[2], sw.inputs[7]); L.new(sw.outputs[2], bg.inputs[0])
    s = bpy.data.lights.new('sun', 'SUN'); s.energy = power; s.angle = .012; s.color = col; o = bpy.data.objects.new('sun', s); C.objects.link(o); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = d.to_track_quat('Z', 'Y')
    return o


# ---------- the garden ----------
def rod(a, b, r, m, end=None, parent=None):
    a, b = Vector(a), Vector(b); L = (b - a).length; k = 6; o = lathe([(0, 0)] + [(r + ((end or r) - r) * i / k, L * i / k) for i in range(k + 1)] + [(0, L)], m, 16, a); o.rotation_euler = (b - a).to_track_quat('Z', 'Y').to_euler(); o.parent = parent
    return o


def wall(a, b, high, thick, m, cope):
    """A brick wall from a to b, standing on the lawn, with flat stones along the top."""
    a, b = Vector(a), Vector(b); L = (b - a).length; mid = (a + b) / 2; an = math.atan2(b.y - a.y, b.x - a.x); box(L, thick, high + .2, m, (mid.x, mid.y, high / 2 - .1), (0, 0, an), .006); n = max(1, round(L / .62))
    for i in range(n): q = a.lerp(b, (i + .5) / n); box(L / n - .006, thick + .09, .055, cope, (q.x, q.y, high + .0275), (0, 0, an + random.uniform(-.004, .004)), .008)


def many(name, want, spots, up=0):
    """The same plant in many places, sharing one mesh."""
    with bpy.data.libraries.load(f'{A}m/{name}/{name}.blend') as (x, y): y.objects = [o for o in x.objects if any(o.startswith(w) for w in want)]
    src = [o for o in y.objects if o.type == 'MESH']
    for i, (x, yy, z, s) in enumerate(spots): o = bpy.data.objects.new(name, src[i % len(src)].data); C.objects.link(o); o.location = (x, yy, z); o.scale = (s,) * 3; o.rotation_euler = (up, 0, random.uniform(0, 6.3))


WALL = ((-3.35, -4.5), (-2.05, 5.2))      # the hot wall
BACK = 5.2
GATE = (.95, 2.0)


def garden():
    rnd = random.Random(3); soil = tex('leafy_grass', 2.6, (.62, .85, .34), .02, None, 0); mesh('lawn', [(-14, -9, -.045), (14, -9, -.045), (14, 26, -.045), (-14, 26, -.045)], [(0, 1, 2, 3)], soil)
    # a round of pale flagstones, laid in rings with a finger of soil between them
    f = stone('flag', (.40, .33, .235), .9); lathe([(2.32, -.05), (2.3, -.02), (0, -.02)], plain('joint', (.05, .042, .026), .95), 64)
    for r0, r1, n in ((.0, .52, 1), (.54, 1.1, 7), (1.12, 1.7, 12), (1.72, 2.28, 17)):
        cut = [2 * math.pi * (i + rnd.uniform(-.12, .12)) / n for i in range(n)]
        for i in range(n):
            if n == 1: lathe([(.5, -.03), (.52, -.006), (.51, 0), (0, 0)], f, 40); continue
            t = cut[i]; t1 = cut[i + 1] if i + 1 < n else cut[0] + 2 * math.pi; k = 6; g = .009; v = [(r * math.cos(q), r * math.sin(q)) for r, qs in ((r0 + g, range(k + 1)), (r1 - g, range(k, -1, -1))) for q in (t + g / r + (t1 - t - 2 * g / r) * j / k for j in qs)]; z = rnd.uniform(-.003, 0); c = len(v)
            mesh('flag', [(x, y, -.03) for x, y in v] + [(x, y, z) for x, y in v], [tuple(range(c - 1, -1, -1)), tuple(range(c, 2 * c))] + [(j, (j + 1) % c, c + (j + 1) % c, c + j) for j in range(c)], f, bevel=.005)
    brick = tex('brick_wall_006', 2.6, (1, .93, .85), .012, None, .04); cope = stone('cope', (.40, .34, .25), .8); wall(*WALL, 2.25, .3, brick, cope); wall((-2.05, BACK), (GATE[0] - .2, BACK), .98, .3, brick, cope); wall((GATE[1] + .2, BACK), (9, BACK), .98, .3, brick, cope)
    for x in GATE: x += .0 if x > 1.5 else 0; s = 1 if x > 1.5 else -1; box(.42, .42, 1.5, brick, (x + s * .2, BACK, .65), bevel=.006); box(.52, .52, .07, cope, (x + s * .2, BACK, 1.435), bevel=.012)
    turf(rnd); lav = lambda *q: many('flower_heliophila', ['flower_heliophila_small_LOD2', 'flower_heliophila_medium_LOD3'], *q)
    lav([(-2.85 + .134 * (y + 4.5) + rnd.uniform(.0, .42), y, -.04, rnd.uniform(1., 1.6)) for _ in range(150) for y in (rnd.uniform(-3.4, 4.6),)]); lav([(rnd.uniform(-1.6, .5), BACK - rnd.uniform(.3, .6), -.04, rnd.uniform(1., 1.6)) for _ in range(50)] + [(rnd.uniform(2.6, 7), BACK - rnd.uniform(.3, .6), -.04, rnd.uniform(1., 1.6)) for _ in range(60)])
    recolour('flower_heliophila', (.42, .26, .92))
    asset('tree_small_02', ['tree_small_02_LOD1', 'tree_small_02_trunk'], (-2.6, 8.6, -.1), (0, 0, 1), 1.35); asset('tree_small_02', ['tree_small_02_LOD1', 'tree_small_02_trunk'], (4.6, 9.2, -.1), (0, 0, 3.2), 1.5); asset('island_tree_02', ['island_tree_02_LOD1', 'island_tree_02_geometry_nodes'], (1.4, 15, -.1), (0, 0, .6), 2.4)
    wall((9.5, -8.6), (-4.4, -8.6), 1.9, .3, brick, cope); lav([(rnd.uniform(-3.5, 8), -8.1 + rnd.uniform(0, .4), -.04, rnd.uniform(1., 1.6)) for _ in range(90)])
    old = [o for o in C.objects if o.type == 'MESH' and o.name.startswith('tree_small_02')][:2]
    for x, sz, q in ((-2.5, 1.4, 2.), (2.2, 1.7, .4), (6.6, 1.4, 4.)):
        for t in old: o = bpy.data.objects.new('far_tree', t.data); C.objects.link(o); o.location = (x, -11, -.1); o.scale = (sz,) * 3; o.rotation_euler[2] = q
    bush = lambda q: many('shrub_02', ['shrub_02_a_LOD1', 'shrub_02_b_LOD1', 'shrub_02_c_LOD1', 'shrub_02_d_LOD1'], q)
    bush([(x + rnd.uniform(-.3, .3), BACK + rnd.uniform(1.2, 2.6), -.05, rnd.uniform(1.3, 2.)) for x in [i * .75 - 3 for i in range(5)] + [i * .75 + 3 for i in range(9)]]); bush([(x, rnd.uniform(17, 20), -.05, rnd.uniform(2.2, 3.4)) for x in range(-9, 13)]); bush([(4.9, 4.2, -.05, 1.0), (5.7, 3.2, -.05, 1.2), (6.3, 1.8, -.05, 1.3)])


def recolour(name, col, gain=1.):
    """Leaves lit as if they all faced up and let light through, so a lawn does not go black between blades. col tints the pale parts."""
    for m in [x for x in bpy.data.materials if x.name.startswith(name) and x.node_tree]:
        t = m.node_tree; L = t.links; im = {k: n for n in t.nodes if n.type == 'TEX_IMAGE' and n.image for k in ('diff', 'alpha') if f'_{k}' in n.image.name}
        if len(im) < 2: continue
        bw = nd(t, 'ShaderNodeRGBToBW'); L.new(im['diff'].outputs[0], bw.inputs[0]); mr = nd(t, 'ShaderNodeMapRange'); mr.inputs[1].default_value = .12; mr.inputs[2].default_value = .4; L.new(bw.outputs[0], mr.inputs[0]); h = nd(t, 'ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY'); h.inputs[7].default_value = (*col, 1); L.new(im['diff'].outputs[0], h.inputs[6])
        if gain > 1: h.inputs[0].default_value = 1
        else: L.new(mr.outputs[0], h.inputs[0])
        up = nd(t, 'ShaderNodeCombineXYZ'); up.inputs[2].default_value = 1; df, tr, mx, al, ho = nd(t, 'ShaderNodeBsdfDiffuse'), nd(t, 'ShaderNodeBsdfTranslucent'), nd(t, 'ShaderNodeMixShader'), nd(t, 'ShaderNodeMixShader'), nd(t, 'ShaderNodeBsdfTransparent'); mx.inputs[0].default_value = .3
        for q in (df, tr): L.new(h.outputs[2], q.inputs[0])
        L.new(up.outputs[0], df.inputs['Normal']); L.new(df.outputs[0], mx.inputs[1]); L.new(tr.outputs[0], mx.inputs[2]); L.new(im['alpha'].outputs[0], al.inputs[0]); L.new(ho.outputs[0], al.inputs[1]); L.new(mx.outputs[0], al.inputs[2]); L.new(al.outputs[0], next(n for n in t.nodes if n.type == 'OUTPUT_MATERIAL').inputs[0])


def turf(rnd):
    """A lawn: one square of short grass, joined into a single mesh and laid many times."""
    with bpy.data.libraries.load(f'{A}m/grass_bermuda_01/grass_bermuda_01.blend') as (x, y): y.objects = [o for o in x.objects if '_medium_' in o or '_seedling_' in o]
    bpy.ops.object.select_all(action='DESELECT'); got = []; W = .25
    for i in range(150):
        o = bpy.data.objects.new('blade', y.objects[i % len(y.objects)].data); C.objects.link(o); o.location = (rnd.uniform(-W / 2, W / 2), rnd.uniform(-W / 2, W / 2), 0); k = rnd.uniform(.7, 1.15); o.scale = (k, k, k * .75); o.rotation_euler = (rnd.uniform(-.25, .25), rnd.uniform(-.25, .25), rnd.uniform(0, 6.3)); o.select_set(True); got.append(o)
        if i == 0: o.matrix_basis = Matrix()      # the others are joined into this one's own space
    got[0].data = got[0].data.copy(); bpy.context.view_layer.objects.active = got[0]; bpy.ops.object.join(); src = got[0].data; recolour('grass_bermuda', (1.9, 2.5, 1.1), 2); C.objects.unlink(got[0])
    for i in range(-15, 27):
        for j in range(-23, 21):
            x, y_ = (i + .5) * W, (j + .5) * W
            if x < -3.2 + .134 * (y_ + 4.5) or math.hypot(x, y_) < 2.45: continue
            o = bpy.data.objects.new('turf', src); C.objects.link(o); o.location = (x, y_, -.048); o.rotation_euler[2] = rnd.randint(0, 3) * math.pi / 2; o.scale.z = rnd.uniform(.85, 1.15); o.visible_shadow = False


def gate(swing=0):
    """A wooden gate of upright boards, hinged on its left. swing: 0 shut, 1.4 open, or ((time, angle), ...)."""
    w = tex('rough_wood', 1.3, (.62, .50, .36), .006, None, .15); e = bpy.data.objects.new('gate', None); C.objects.link(e); e.location = (GATE[0] + .02, BACK, 0); wide = GATE[1] - GATE[0] - .04
    for i in range(9): h = 1.12 + .16 * math.sin(math.pi * (i + .5) / 9); box(wide / 9 - .008, .025, h, w, (wide * (i + .5) / 9, 0, .06 + h / 2), bevel=.004).parent = e
    for z in (.3, .95): box(wide, .035, .1, w, (wide / 2, .03, z), bevel=.004).parent = e
    if isinstance(swing, (int, float)): e.rotation_euler[2] = swing
    else: key(e, 'rotation_euler', *((t, (0, 0, v)) for t, v in swing))
    return e


def base(wet=0):
    ks = () if not wet else ((0, wet), (1, wet)) if isinstance(wet, (int, float)) else wet
    s = stone('base', (.50, .40, .26), .5, ks); lathe([(.40, 0), (.405, .015), (.40, .07), (.385, .085), (.352, .10), (.345, .3), (.345, TOP - .08), (BASE_R, TOP - .07), (BASE_R, TOP - .006), (BASE_R - .006, TOP), (0, TOP)], s, 96)
    if ks: water(ks)


def water(amount):
    """Meltwater: a film on the base, and a puddle on the flagstones. amount: ((time, 0..1), ...)."""
    m = once('melt', wetfilm); 
    def film(at, r, z, seed, lobes=.28, stretch=1., out=0):
        """A wet shape. out: how far its middle lies from at, the point it spreads from."""
        n = 160; v = [(0, -out, 0)]
        for i in range(n): a = 2 * math.pi * i / n; c, q = math.cos(a), math.sin(a); k = r * (1 + lobes * noise.noise((c * 1.7, q * 1.7, seed)) + lobes * .22 * noise.noise((c * 2.8, q * 2.8, seed + 9))); v.append((c * k * stretch, q * k - out, 0))
        o = mesh('film', v, [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)], m); a = o.data.attributes.new('wet', 'FLOAT', 'POINT'); a.data.foreach_set('value', [1.] + [0.] * n); o.location = (*at, z); o.visible_shadow = False; return o
    top = film((0, 0), .30, TOP + .0012, 1); pool = film((.03, -.33), .44, .0045, 4, .6, 1.35, .24)
    for t, w in amount:
        for o in (top, pool): q = max(.001, w ** .5); o.scale = (q, q, 1); o.keyframe_insert('scale', frame=F(t))


class Slab:
    """The tabletop. put(frame, left, right, off) sets it by the height of its left and right supports, so nothing can float: every shot goes through here."""
    def __init__(self):
        e = .012; self.o = lathe([(0, 0), (R - .02, 0), (R - .004, .006), (R, .02), (R, THICK - .016), (R - .005, THICK - .005), (R - .018, THICK), (0, THICK)], stone('slab', (.54, .385, .21)), 128); self.under = []
    def put(self, f, left, right=None, off=(0, 0)):
        right = left if right is None else right; a = math.atan2(left - right, .35); self.o.location = (*off, TOP + (left + right) / 2 + (right - left) * off[0] / .35); self.o.rotation_euler = (0, a, 0)
        self.o.keyframe_insert('location', frame=f); self.o.keyframe_insert('rotation_euler', frame=f)
        for o, x, kind in self.under: h = max(.0005, (left + right) / 2 + (right - left) * x / .35); g = 1 if kind == 'wood' else .55 + .45 * min(1, h / .07) ** .6; o.scale = (g, g, h / .07); o.keyframe_insert('scale', frame=f)
    def rest(self, kind, spots=SPOTS):
        """Stand it on blocks of wood or ice. Heights follow the slab."""
        self.under = [(block4(kind, i), x, kind) for i, (x, y) in enumerate(spots)]
        for (o, *_), (x, y) in zip(self.under, spots): o.location = (x, y, TOP)
        return [o for o, *_ in self.under]


def block4(kind, i=0, h=.07, w=.105):
    """A block with worn or melted corners, standing on its own origin."""
    rnd = random.Random(i); bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; o.name = kind; me = o.data
    for v in me.vertices: v.co = (v.co.x * w, v.co.y * w, (v.co.z + .5) * h)
    b = o.modifiers.new('b', 'BEVEL'); b.width = .016 if kind == 'ice' else .004; b.segments = 5 if kind == 'ice' else 2
    if kind == 'ice':
        s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = 2; s.subdivision_type = 'SIMPLE'; tx = bpy.data.textures.new('lump', 'CLOUDS'); tx.noise_scale = .05; d = o.modifiers.new('d', 'DISPLACE'); d.texture = tx; d.strength = .006; d.mid_level = .5; d.direction = 'X' if i % 2 else 'Y'; me.materials.append(once('ice', ice)); me.shade_smooth()
    else: me.materials.append(once('beech', lambda: tex('rough_wood', .5, (2.1, 1.55, .95), .002, None, .12)))
    o.rotation_euler[2] = rnd.uniform(-.12, .12)
    return o



class Umbrella:
    """Cream canvas on a pole with a heavy iron foot."""
    def __init__(self, at=STORE):
        self.e = e = bpy.data.objects.new('umbrella', None); C.objects.link(e); e.location = (*at, 0); w = tex('rough_wood', .8, (1.5, 1.15, .8), .002, None, 0); ir = plain('foot', (.06, .06, .065), .5, .6)
        m, t, p = new('canvas'); p.inputs['Base Color'].default_value = (.80, .73, .58, 1); p.inputs['Roughness'].default_value = .9; n = nd(t, 'ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 400; b = nd(t, 'ShaderNodeBump'); b.inputs['Distance'].default_value = .0006; t.links.new(nd(t, 'ShaderNodeTexCoord').outputs['Object'], n.inputs['Vector']); t.links.new(n.outputs[0], b.inputs['Height']); t.links.new(b.outputs[0], p.inputs['Normal'])
        rod((0, 0, .0), (0, 0, 2.42), .021, w, parent=e); lathe([(.27, 0), (.27, .03), (.25, .05), (.05, .06), (.04, .28), (.022, .28)], ir, 48).parent = e; ribs, k, rows = 8, 6, 8; v = [(0, 0, 2.38)]
        for i in range(1, rows + 1):
            q = i / rows
            for j in range(ribs * k): a = 2 * math.pi * j / (ribs * k); d = j % k / k; sag = math.sin(math.pi * d); rr = 1.12 * q * (1 - .085 * sag); v.append((rr * math.cos(a), rr * math.sin(a), 2.38 - .42 * q ** 1.25 - .05 * sag * q))
        n = ribs * k; low = 1 + (rows - 1) * n; f = [(0, 1 + j, 1 + (j + 1) % n) for j in range(n)] + [(1 + i * n + j, 1 + (i + 1) * n + j, 1 + (i + 1) * n + (j + 1) % n, 1 + i * n + (j + 1) % n) for i in range(rows - 1) for j in range(n)]
        c = len(v); v += [(v[low + j][0] * 1.005, v[low + j][1] * 1.005, v[low + j][2] - .09 - .025 * abs(math.sin(math.pi * (j % k) / k))) for j in range(n)]; f += [(low + j, c + j, c + (j + 1) % n, low + (j + 1) % n) for j in range(n)]; o = mesh('canopy', v, f, m, True); o.parent = e; sp = o.modifiers.new('e', 'EDGE_SPLIT'); sp.split_angle = .22; so = o.modifiers.new('s', 'SOLIDIFY'); so.thickness = .003
        for i in range(ribs): a = 2 * math.pi * i / ribs; rod((.03 * math.cos(a), .03 * math.sin(a), 1.75), (.6 * math.cos(a), .6 * math.sin(a), 2.15), .006, w, parent=e)


def side_table(blocks=4, ice_size=1., glass=False, level=.17):
    """The small table with the lemonade. Ice floats nine tenths under."""
    e = bpy.data.objects.new('side', None); C.objects.link(e); e.location = (*TUB, 0); w = tex('wood_planks', 1., (1.15, .9, .66), .002, None, .1); H = .62
    for i in range(5): box(.128, .66, .028, w, (-.264 + .132 * i, 0, H - .014), bevel=.004).parent = e
    for x in (-1, 1):
        for y in (-1, 1): box(.05, .05, H - .028, w, (x * .27, y * .27, (H - .028) / 2), bevel=.004).parent = e
        box(.03, .56, .07, w, (x * .27, 0, H - .065), bevel=.003).parent = e
    r = .205; lathe([(0, .0), (r - .01, 0), (r, .012), (r + .012, .23), (r + .016, .235), (r + .012, .238), (r + .004, .232), (r - .007, .016), (0, .012)], clear('tub', (.80, .90, .88), .07), 96, (0, 0, H)).parent = e
    lem = cloudy('lemonade', (.93, .62, .06), .84); lathe([(0, .013), (r - .009, .017), (r + .001, level), (0, level)], lem, 96, (0, 0, H)).parent = e; rnd = random.Random(2)
    for i in range(blocks):
        b = block4('ice', i); b.scale = (ice_size,) * 3; b.parent = e; x, y = ((-.069, -.069), (.069, -.069), (-.069, .069), (.069, .069))[i]; b.location = (x, y, 0); b.rotation_euler = (rnd.uniform(-.05, .05), rnd.uniform(-.05, .05), rnd.uniform(-.1, .1) * (ice_size < 1.1))
        for f in range(1, N + 1, 6): b.location.z = H + level - .058 * ice_size + .0015 * math.sin(f / FPS * 2 + i * 1.7); b.keyframe_insert('location', frame=f)
    rind, flesh = plain('rind', (.95, .52, .01), .45), plain('flesh', (.95, .68, .12), .3)
    for i, (x, y) in enumerate(((.0, -.172), (-.172, .01), (.01, .172))): a = lathe([(.025, -.004), (.028, 0), (.025, .004)], rind, 32); b = lathe([(.0245, .0042), (0, .0042)], flesh, 32); [setattr(q, 'parent', e) for q in (a, b)]; [setattr(q, 'location', (x, y, H + level)) for q in (a, b)]
    if glass:
        g = tumbler(level=.0 if glass == 'empty' else .085); g.parent = e; g.location = (-.24, -.24, H)
    return e


def tumbler(level=.085):
    e = bpy.data.objects.new('tumbler', None); C.objects.link(e); lathe([(0, 0), (.032, 0), (.034, .004), (.039, .118), (.0375, .12), (.036, .118), (.031, .008), (0, .008)], once('tub', lambda: clear('tub', (.80, .90, .88), .07)), 40).parent = e
    if level: lathe([(0, .009), (.0305, .009), (.031 + .05 * level, level), (0, level)], once('drink', lambda: cloudy('drink', (.95, .58, .03), .96)), 40).parent = e
    return e


class Hoist:
    """Three poles, a pulley at the top and a hand winch on the outside of one leg. lift(frame, height) moves the hook."""
    def __init__(self, slab, slings='tight', turns=3.):
        w = tex('rough_wood', 1.1, (.66, .50, .35), .006, None, .1); ir = plain('iron', (.05, .05, .055), .42, .8); self.slab = slab; ap = self.apex = Vector((OFF[0] * .5, OFF[1] * .5, 2.92)); self.turns = turns; rp = ROPE(); u = [Vector((math.cos(a), math.sin(a), 0)) for a in (LEG, math.radians(82), math.radians(207))]
        for i, d in enumerate(u): rod(d * 1.72, ap + (ap - d * 1.72).normalized() * .22 + Vector((0, 0, .0)) + d.cross(Vector((0, 0, 1))) * .04, .052, w, .038)
        for k in range(5): o = ring(.075, 2.80 + k * .024, .013, rp)
        for o in list(C.objects)[-5:]: o.location.x, o.location.y = ap.x, ap.y
        lathe([(0, -.02), (.05, -.02), (.055, -.015), (.035, 0), (.055, .015), (.05, .02), (0, .02)], ir, 32, (ap.x, ap.y, 2.62)).rotation_euler = (math.pi / 2, 0, LEG); rod((ap.x, ap.y, 2.62), (ap.x, ap.y, 2.84), .009, ir)
        q = lambda z: u[0] * 1.72 + (ap - u[0] * 1.72) * (z / 2.92); s = u[0].cross(Vector((0, 0, 1))); out = u[0] * .13; c = q(1.02) + out; self.crank = k = bpy.data.objects.new('crank', None); C.objects.link(k); k.location = c; k.rotation_mode = 'QUATERNION'; self.axis = s; self.q0 = s.to_track_quat('Z', 'Y')
        rod(c - s * .10, c + s * .16, .013, ir); d = lathe([(.0, -.075), (.075, -.075), (.075, -.065), (.042, -.06), (.047, -.03), (.047, .03), (.042, .06), (.075, .065), (.075, .075), (0, .075)], ir, 40, c); d.rotation_mode = 'QUATERNION'; d.rotation_quaternion = self.q0; d2 = lathe([(.052, -.055), (.058, -.03), (.058, .03), (.052, .055)], rp, 32, c); d2.rotation_mode = 'QUATERNION'; d2.rotation_quaternion = self.q0
        for g in (-.09, .09): o = box(.16, .02, .2, ir, q(1.02) + u[0] * .07 + s * g, (0, 0, LEG), .004)
        rod((0, 0, .16), (.21, 0, .16), .011, ir, parent=k); rod((.21, 0, .16), (.21, 0, .29), .016, w, parent=k); rod(c + Vector((0, 0, .05)) - u[0] * .02, Vector((ap.x, ap.y, 2.645)) + u[0] * .03, .0075, rp)
        self.line = lathe([(.0075, 0), (.0075, 1)], rp, 10); self.hook = bpy.data.objects.new('hook', None); C.objects.link(self.hook); lathe([(0, .13), (.024, .125), (.03, .07), (.02, .03), (0, .025)], ir, 24).parent = self.hook; bpy.ops.mesh.primitive_torus_add(major_radius=.03, minor_radius=.008, location=(0, 0, 0)); t = bpy.context.object; t.data.materials.append(ir); t.parent = self.hook; t.rotation_euler = (math.pi / 2, 0, 0)
        self.legs = []; self.flat = []
        if slings:
            for a in (0, math.pi / 2):
                fl = box(2 * R + .01, .055, .014, rp, bevel=.005); fl.parent = slab.o; fl.location = (0, 0, -.006); fl.rotation_euler = (0, 0, a)
                for s in (1, -1): v = Vector((s * math.cos(a), s * math.sin(a), 0)) * (R + .008); c = box(.016, .05, THICK + .02, rp, bevel=.006); c.parent = slab.o; c.location = v + Vector((0, 0, THICK / 2 - .002)); c.rotation_euler = (0, 0, a); self.legs.append((v + Vector((0, 0, THICK + .004)), lathe([(.0145, 0), (.0145, 1)], rp, 12)))
    def set(self, f, hook=None):
        """Hook over the slab, ropes drawn tight between them; the crank turns with the rope it winds."""
        self.slab.o.keyframe_insert('location', frame=f); L = self.slab.o.location; z = hook if hook is not None else L.z + 1.28; h = Vector((L.x, L.y, z)); self.hook.location = h; self.hook.keyframe_insert('location', frame=f); M = Matrix.Translation(L) @ self.slab.o.rotation_euler.to_matrix().to_4x4(); top = Vector((self.apex.x, self.apex.y, 2.60))
        for o, a, b in [(self.line, h + Vector((0, 0, .12)), top)] + [(o, M @ p, h + Vector((0, 0, -.02))) for p, o in self.legs]:
            d = b - a; o.location = a; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = d.to_track_quat('Z', 'Y'); o.scale = (1, 1, d.length)
            for k in ('location', 'rotation_quaternion', 'scale'): o.keyframe_insert(k, frame=f)
        from mathutils import Quaternion
        self.angle = -(z - 2.0) / .055 * .35 * self.turns; self.crank.rotation_quaternion = Quaternion(self.axis, self.angle) @ self.q0; self.crank.keyframe_insert('rotation_quaternion', frame=f)


def cord(pts, r=.0145):
    """A loose rope through these points. slide(o, ...) pulls it along itself."""
    cu = bpy.data.curves.new('cord', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 5; cu.use_fill_caps = True; cu.resolution_u = 16; s = cu.splines.new('NURBS'); s.points.add(len(pts) - 1); s.use_endpoint_u = True; s.order_u = 3; cu.bevel_factor_mapping_start = cu.bevel_factor_mapping_end = 'SPLINE'
    for q, p in zip(s.points, pts): q.co = (*p, 1)
    cu.materials.append(ROPE()); o = bpy.data.objects.new('cord', cu); C.objects.link(o); return o


def slide(o, *tv):
    """((time, start, end), ...): which part of the drawn path the rope lies on."""
    for t, a, b in tv: o.data.bevel_factor_start = a; o.data.bevel_factor_end = b; o.data.keyframe_insert('bevel_factor_start', frame=F(t)); o.data.keyframe_insert('bevel_factor_end', frame=F(t))


def straw(p):
    """A straw hat."""
    m, t, q = new('straw'); w = nd(t, 'ShaderNodeTexWave', wave_type='RINGS', rings_direction='Z'); w.inputs['Scale'].default_value = 42; t.links.new(nd(t, 'ShaderNodeTexCoord').outputs['Object'], w.inputs[0]); c = nd(t, 'ShaderNodeValToRGB'); c.color_ramp.elements[0].color = (.42, .29, .12, 1); c.color_ramp.elements[1].color = (.78, .62, .34, 1); t.links.new(w.outputs[0], c.inputs[0]); t.links.new(c.outputs[0], q.inputs['Base Color']); q.inputs['Roughness'].default_value = .8; b = nd(t, 'ShaderNodeBump'); b.inputs['Distance'].default_value = .002; t.links.new(w.outputs[0], b.inputs['Height']); t.links.new(b.outputs[0], q.inputs['Normal'])
    h = lathe([(.215, -.012), (.217, -.008), (.16, .004), (.112, .008), (.108, .05), (.10, .085), (.075, .105), (.03, .112), (0, .112)], m, 64); band = lathe([(.1115, .012), (.1095, .038)], plain('band', (.05, .06, .09), .8), 64); p.wear(h, .075, -.012, -.1, (.92, 1.08, 1)); p.wear(band, .075, -.012, -.1, (.92, 1.08, 1))


def person(who, at, turn=0, hat=False, wide=.12):
    p = Person(who, (*at, 0), turn, cap=None); p.stand(wide)
    for d, q in (('l', 1), ('r', -1)): p.reach(f'hand_{d}', (q * .27, -.06, .86), (q * .6, .6, 1.1))     # arms hanging
    if hat: straw(p)
    return p


# ---------- acting ----------
WHO = 'you' if os.path.exists(HERE + '/people/you.blend') else 'tom'
cast = lambda who: who if os.path.exists(f'{HERE}/people/{who}.blend') else {'uncle': 'sam', 'gran': 'jack'}.get(who, 'jack')
face = lambda a, b: math.atan2(b[0] - a[0], a[1] - b[1])      # turn that makes someone at a look at b
warm = lambda: light(MORNING, 4.4, (1, .88, .72), .75)


def you(at, look=(0, 0), **k):
    p = person(WHO, at, face(at, look), True, **k); g = plain('glove', (.42, .25, .11), .8)
    for o in p.rig.children_recursive:      # leather gloves: the hands are the part of the body furthest out
        if o.type == 'MESH' and o.find_armature() and any(v.co.x > .42 for v in o.data.vertices) and any(v.co.z > 1.6 for v in o.data.vertices):
            n = len(o.data.materials); o.data.materials.append(g)
            for q in o.data.polygons:
                if abs(q.center.x) > .3 and q.center.z < 1.5: q.material_index = n
    return p


def hand(p, d, at, f=None, bend=None):
    """Put a hand at a point in the garden."""
    bpy.context.view_layer.update(); q = 1 if d == 'l' else -1; p.reach(f'hand_{d}', p.rig.matrix_world.inverted() @ Vector(at), bend or (q * .75, .25, .75), f)


def walk(p, a, b, t0=0, t1=1, turn=None, stride=.62):
    """Walk from a to b between two times. A planted boot stays where it is on the ground."""
    a, b = Vector((*a, 0)), Vector((*b, 0)); L = (b - a).length; r = p.rig; r.rotation_euler[2] = face(a, b) if turn is None else turn; fw = Vector((math.sin(r.rotation_euler[2]), -math.cos(r.rotation_euler[2]), 0)); way = 1 if (b - a).dot(fw) >= 0 else -1; z = r.data.bones['foot_l'].head_local.z
    for f in range(1, N + 1):
        u = max(0, min(1, ((f - 1) / (N - 1) - t0) / (t1 - t0))); r.location = a.lerp(b, u); r.keyframe_insert('location', frame=f); go = min(1, u * L / .3, (1 - u) * L / .3); c = u * L / (2 * stride)
        for d, s, ph in (('l', 1, 0), ('r', -1, .5)):
            q = (c + ph) % 1; y, h = (-stride / 2 + stride * q * 2, 0) if q < .5 else (stride / 2 - stride * smooth(q * 2 - 1), .11 * math.sin(math.pi * (q * 2 - 1))); p.reach(f'foot_{d}', (s * .1, .04 + way * y * go, z + h * go), (s * .14, -1, .5), f)
        p.move((.012 * math.sin(c * 2 * math.pi) * go, 0, -.035 - .018 * math.cos(c * 4 * math.pi) * go), f)


def stick(p, tip, grip, f=None):
    """A long pole held in both hands: grip is where the front hand is, tip is the far end."""
    if not hasattr(p, 'pole'):
        w = tex('rough_wood', .9, (2.4, 1.7, 1.05), .002, None, 0); p.pole = lathe([(0, -.75), (.015, -.75), (.0145, 1.75), (.0, 1.75)], w, 16); p.pole.rotation_mode = 'QUATERNION'
        p.reach('hand_l', (0, 0, .0), (.7, .5, .8), to=p.pole); p.reach('hand_r', (0, 0, -.5), (-.7, .6, .8), to=p.pole)
    g, t = Vector(grip), Vector(tip); d = (t - g).normalized(); p.pole.location = t - d * 1.75; p.pole.rotation_quaternion = d.to_track_quat('Z', 'Y')
    if f is not None: p.pole.keyframe_insert('location', frame=f); p.pole.keyframe_insert('rotation_quaternion', frame=f)


def stowed():
    """The poles, folded and leaning on the low wall, once the stone is on its ice."""
    w = tex('rough_wood', 1.1, (.66, .50, .35), .006, None, .1)
    for i in range(3): rod((3.0 + .12 * i, 4.25, -.02), (3.3 + .1 * i, 5.28, 2.62), .05, w, .038)


def draped(side=True):
    """Both ropes trapped flat between slab and base, their ends hanging down to the flagstones."""
    out = []
    for a in (0, math.pi / 2):
        c, n = math.cos(a), math.sin(a); half = [(.372, 0, TOP + .005), (.40, .0, TOP + .002), (.435, .005, TOP - .03), (.445, .01, TOP - .3), (.46, .02, .16), (.56, .03, .016), (.80, .08, .015), (1.0, -.02, .015), (1.12, -.12, .015)]
        for q in (1, -1): out.append(cord([(q * (x * c - y * n), q * (x * n + y * c), z) for x, y, z in half]))
        fl = box(.765, .054, .011, ROPE(), (0, 0, TOP + .006), (0, 0, a), .004); out.append(fl)
    return out


def soup(parent=None):
    e = asset('pot_enamel_01', ['pot_enamel_01_base'], (0, 0, 0), (0, 0, 0), 1.45); e.parent = parent; [m.data.materials.__setitem__(j, plain('enamel', (.055, .13, .21), .22)) for m in e.children_recursive + [e] if m.type == 'MESH' for j in range(len(m.data.materials))]; s = lathe([(.118, 0), (0, 0)], plain('soup', (.60, .21, .015), .16), 40); s.parent = e; s.scale = (1 / 1.45,) * 3; s.location = (0, 0, .112); e['soup'] = s.name; g = plain('herb', (.05, .18, .03), .6)
    for i in range(9): a = i * 2.4; q = box(.012, .006, .002, g, (.028 * math.sqrt(i) * math.cos(a), .028 * math.sqrt(i) * math.sin(a), .001), (0, 0, a), .0005); q.parent = s
    return e


def dish(r, at): return lathe([(0, 0), (r * .5, 0), (r * .55, .006), (r * .85, .022), (r, .046), (r * .97, .048), (r * .8, .026), (r * .5, .010), (0, .009)], plain('glaze', (.72, .74, .70), .18), 64, at)
def lunch():
    """The table laid, at last."""
    z = TOP + THICK
    for x, y in ((-.30, -.26), (.31, -.24), (.02, .36), (-.38, .14)): dish(.085, (x, y, z)); q = lathe([(.066, 0), (0, .004)], plain('soup', (.60, .21, .015), .16), 32, (x, y, z + .034))
    soup().location = (.03, .02, z); dish(.12, (.36, .10, z))
    for i, (x, y) in enumerate(((-.05, 0), (.045, .035), (.03, -.05))): asset('lemon', ['lemon'], (.36 + x, .10 + y, z + .045), (1.4, i, i * 2.1), 1.)


def melting(slab, *tv, off=(0, 0)):
    """((time, left, right), ...): heights in metres, eased between."""
    for f in range(1, N + 1, 1 if N < 60 else 2):
        t = (f - 1) / (N - 1); a, b = next(((p, q) for p, q in zip(tv, tv[1:]) if t <= q[0]), (tv[-1], tv[-1])); u = 0 if a is b else (t - a[0]) / (b[0] - a[0]); slab.put(f, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u, off)


def hoisted(slab, h, z0, z1, t0=0, t1=1, off=(0, 0), sway=0):
    for f in range(1, N + 1): u = smooth(((f - 1) / (N - 1) - t0) / (t1 - t0)); slab.put(f, z0 + (z1 - z0) * u, None, (off[0] + sway * math.sin(f / FPS * 2.6), off[1])); h.set(f)


def winding(p, h):
    """Both hands on the crank."""
    for f in range(1, N + 1):
        sc.frame_set(f); bpy.context.view_layer.update(); M = h.crank.matrix_world; G = [M @ Vector((.21, 0, z)) for z in (.17, .28)]; G.sort(key=lambda q: (p.rig.matrix_world.inverted() @ q).x); hand(p, 'r', G[0], f); hand(p, 'l', G[1], f); p.turn('spine_01', (.18 + .1 * math.sin(h.angle), 0, 0), f)


WINCH = (math.cos(LEG) * 1.98, math.sin(LEG) * 1.98)
def cranker(h):
    p = you(WINCH); return p


def scene(sun=None, wet=0, store=True, ice_blocks=4, ice_size=1.24, glass=False, shade=None, swing=0):
    """The garden with everything in its usual place."""
    d = NOON if sun is None else MORNING; light() if sun is None else warm(); garden(); base(wet); gate(swing); side_table(ice_blocks, ice_size, glass)
    u = Umbrella(shade or (TUB[0] + d.x / d.z * 1.45, TUB[1] + d.y / d.z * 1.45)); s = Slab(); return s, u


# ---------- the shots ----------
def a01():  # the stone comes down the last hand's width, on to its own ropes
    s, u = scene(1); h = Hoist(s); hoisted(s, h, .20, .012, -.1, .80, sway=.004); p = cranker(h); winding(p, h)
    cam((1.0, -2.55, .95), (.75, -2.25, .86), (.1, 0, .88), (.05, 0, .80), 26, hand=.3)
def a02():  # the ropes, squashed flat under it
    s, u = scene(1); s.put(1, .012); draped(); cam((-.98, -.78, .69), (-.82, -.66, .695), (-.30, -.06, .70), (-.32, -.02, .70), 44, hand=.1, focus=(-.40, 0, .70), fstop=4)
def a03():  # the garden, and who is in it
    s, u = scene(1); s.put(1, .012); draped(); p = you((1.25, -1.2)); hand(p, 'r', (1.02, -1.0, 1.02)); hand(p, 'l', (1.35, -.92, 1.02)); poles_up(s)
    cam((2.7, -4.6, 1.95), (2.2, -3.9, 1.7), (.55, .1, 1.05), (.6, .1, 1.05), 27, hand=.3)
def poles_up(s, hook=1.75):
    """The hoist standing idle over the table, its hook hanging free."""
    h = Hoist(s, slings=None); h.set(1, hook)
    if hook > 2.3:
        for o in [h.line, *h.hook.children]: o.hide_render = True      # drawn up out of the way of a camera under the pulley
    return h
def a04():  # the empty top
    s, u = scene(1); s.put(1, .012); draped(); poles_up(s); cam((-.9, -1.9, 2.35), (.5, -1.75, 2.0), (0, 0, .76), (0, 0, .76), 28, hand=.3)
def a05():  # the lemonade is dragged into the shade
    s, u = scene(1); s.put(1, .012); draped(); poles_up(s); e = bpy.data.objects['side']; a, b = (TUB[0] - 1.25, TUB[1] + .75), TUB; e.location = (*a, 0); d = (Vector(b) - Vector(a)).normalized(); p = you(a); back = lambda q: Vector(q) + d * .74
    for f in range(1, N + 1): u_ = max(0, min(1, ((f - 1) / (N - 1) - .0) / .85)); q = Vector(a).lerp(Vector(b), u_); e.location = (q.x, q.y, 0); e.keyframe_insert('location', frame=f)
    e.rotation_euler[2] = math.atan2(d.y, d.x); walk(p, back(a), back(b), 0, .85, face(b, a)); p.turn('spine_01', (.42, 0, 0)); p.turn('head', (-.1, 0, 0))
    for q, x in (('l', .2), ('r', -.2)): p.reach(f'hand_{q}', (x, -.42, .63), (x * 3.5, .3, .8))
    cam((.9, -2.0, 1.7), (1.6, -1.8, 1.55), (1.7, 1.5, .85), (2.1, 1.1, .85), 28, hand=.4)
def a06():  # four big blocks of ice
    s, u = scene(1); s.put(1, .012); cam((1.6, .1, 1.35), (1.75, .28, 1.18), (*TUB, .74), (*TUB, .75), 34, hand=.12, focus=(2.12, .98, .8), fstop=4)
GRAB = Vector((1.74, 0, .735))
def pull(lean, slab_off=None):
    """You, leaning back on the rope at the right. lean and slab_off: functions of time."""
    s, u = scene(1); draped()[0].hide_render = True; poles_up(s); p = you((2.02, .02)); c = cord([(.33, 0, TOP + .004), (.37, 0, TOP + .002), (.42, 0, TOP - .004), (.8, 0, .705), (1.2, 0, .715), (1.6, 0, .73), (1.8, 0, .74), (1.95, .0, .745), (2.02, .2, .6), (2.05, .3, .2), (2.1, .38, .015), (2.4, .45, .015)], .0145); c.scale.x = 1
    for f in range(1, N + 1):
        t = (f - 1) / (N - 1); k = lean(t); o = slab_off(t) if slab_off else 0; s.put(f, .012, None, (o, 0)); g = GRAB + Vector((.12 * k + o, 0, .02)); c.location.x = o; c.keyframe_insert('location', frame=f)
        p.move((0, .10 + .22 * k + o, -.10 - .13 * k), f); p.turn('spine_01', (.30 - .42 * k, 0, 0), f); p.turn('spine_02', (.1 - .1 * k, 0, 0), f); p.turn('head', (.12 * k, 0, 0), f); hand(p, 'l', GRAB + Vector((o - .06, 0, .005)), f, (.6, .4, .5)); hand(p, 'r', GRAB + Vector((o + .10, 0, .015)), f, (-.6, .4, .5))
    for d, y in (('l', -.36), ('r', .24)): p.reach(f'foot_{d}', (.13 if d == 'l' else -.13, y, p.rig.data.bones['foot_l'].head_local.z), (.2 if d == 'l' else -.2, -1.2, .5))
    return s
def b01():  # pull: nothing
    pull(lambda t: smooth(t * 2.2) * .75 + .07 * math.sin(t * 38) * smooth(t * 2.2)); cam((3.3, -.78, 1.12), (3.2, -.74, 1.1), (1.5, 0, .84), (1.5, 0, .84), 27, hand=.5)
def b02():  # flat as tape
    s, u = scene(1); s.put(1, .012); draped(); cam((.98, -.42, .712), (.80, -.34, .706), (.36, 0, .70), (.36, 0, .70), 62, hand=.05, focus=(.38, 0, .70), fstop=5.6)
def b03():  # harder, seen from the side
    pull(lambda t: .75 + .35 * smooth(t) + .05 * math.sin(t * 60)); cam((1.25, -3.9, 1.2), (1.3, -3.6, 1.15), (1.25, 0, .92), (1.3, 0, .92), 25, hand=.5)
def b06():  # and the whole stone jumps
    j = .3; pull(lambda t: 1 + .04 * math.sin(t * 40) * (t < j), lambda t: OFF[0] * (0 if t < j else min(1, (t - j) / .18) ** .6)); emit([(.35 * math.cos(i), .35 * math.sin(i), TOP + .004) for i in range(60)], j, .12, 900, (.35, 0, .12), .35, .8, plain('grit', (.62, .50, .34), .9), .004, drag=.2); cam((.36, -1.6, .88), (.36, -1.6, .88), (.33, 0, .715), (.33, 0, .715), 32, hand=.12)
def b04():  # from above: crooked
    s, u = scene(1); s.put(1, .012, None, OFF); draped(); poles_up(s, 2.4); cam((0, -.015, 2.34), (0, -.015, 2.30), (0, 0, .7), (0, 0, .7), 22, hand=0)
def b05():  # and from the side
    s, u = scene(1); s.put(1, .012, None, OFF); draped(); poles_up(s); cam((.06, -2.55, .90), (.06, -2.45, .89), (.06, 0, .70), (.06, 0, .70), 31, hand=.04)
def c01():  # up it goes again
    s, u = scene(1); h = Hoist(s); hoisted(s, h, .012, .15, 0, 1.2, OFF); p = cranker(h); winding(p, h); cam((.35, -3.3, 1.25), (.5, -3.0, 1.22), (1.0, -.4, 1.0), (1.0, -.4, 1.02), 25, hand=.3)
def c02():  # the ropes are what is holding it
    s, u = scene(1); h = Hoist(s); hoisted(s, h, .15, .165, 0, 1, OFF, .006); cam((-1.0, -1.7, .62), (-.8, -1.75, .66), (.05, 0, 1.05), (.05, 0, 1.15), 24, hand=.25)
def c03():  # down, trapped
    s, u = scene(1); h = Hoist(s); hoisted(s, h, .10, .012, 0, .8, OFF); cam((.72, -1.25, .70), (.64, -1.1, .70), (.1, 0, .74), (.1, 0, .73), 40, hand=.1, focus=(.1, -.35, .72), fstop=5)
def c04():  # four wooden blocks
    s, u = scene(1); s.rest('wood'); h = Hoist(s); hoisted(s, h, .135, .07, 0, .55, OFF)
    for o, *_ in s.under: o.animation_data_clear(); o.scale = (1, 1, 1)
    cam((.78, -1.7, .92), (.55, -1.45, .84), (.03, 0, .77), (.03, 0, .76), 34, hand=.15, focus=(0, -.2, .74), fstop=5.6)
THROUGH = [(-1.3, .1, .015), (-1.0, .05, .015), (-.7, .0, .05), (-.5, 0, .5), (-.40, 0, TOP + .02), (-.2, 0, TOP + .0155), (.2, 0, TOP + .0155), (.40, 0, TOP + .02), (.8, 0, .74), (1.1, 0, .77), (1.4, 0, .80), (1.55, -.12, .7), (1.6, -.3, .05), (1.7, -.4, .015), (2.2, -.6, .015), (2.8, -.5, .015)]
def ropes_out(kind):
    s, u = scene(None if kind == 'ice' else 1, ice_blocks=0 if kind == 'ice' else 4, wet=.12 if kind == 'ice' else 0); s.rest(kind); s.put(1, .07, None, OFF); poles_up(s); c = cord(THROUGH); slide(c, (0, .02, .62), (.75, .52, .98)); slide(c, (1, .60, 1)); p = you((1.72, .02))
    for f in range(1, N + 1, 2): t = (f - 1) / FPS * 5.2; [hand(p, d, (1.36 + .10 * math.sin(t + k), 0, .80 + .02 * math.cos(t + k)), f) for d, k in (('l', 0), ('r', math.pi))]
    p.turn('spine_01', (.55, 0, 0)); p.move((0, .08, -.08)); p.turn('head', (-.25, 0, 0)); return s
def c05():  # the ropes come out
    ropes_out('wood'); cam((.75, -3.2, 1.15), (.8, -3.0, 1.12), (.82, 0, .86), (.82, 0, .86), 26, hand=.25)
def c06():  # now the blocks are stuck
    s, u = scene(1); s.rest('wood'); s.put(1, .07, None, OFF); cam((-.15, -1.25, .79), (.22, -1.12, .77), (.0, 0, .745), (.0, 0, .745), 40, hand=.1, focus=(.17, -.23, .74), fstop=4)
def c07():  # thinking it over, from a safe distance
    s, u = scene(1); s.rest('wood'); s.put(1, .07, None, OFF); poles_up(s); p = you((-1.25, .95)); p.turn('head', (.22, 0, .12))
    for f in range(1, N + 1, 3): t = (f - 1) / (N - 1); hand(p, 'r', Vector((-1.22, .72, 1.62)) + Vector((0, 0, .02 * math.sin(t * 16))), f, (-.8, -.2, 1.1)); p.turn('head', (.22, 0, .12 - .25 * smooth(t * 1.6 - .4)), f)
    p.reach('hand_l', (.2, -.12, .98), (.8, .3, 1.)); cam((1.3, -2.9, 1.05), (1.05, -2.6, 1.05), (-.35, .1, 1.0), (-.4, .1, 1.05), 27, hand=.3)
def c08():  # only imagined: one block is pulled out, that corner comes down, and it all runs backwards
    s, u = scene(1); b = s.rest('wood'); poles_up(s); s.under = []; s.put(1, .07, None, OFF); s.o.animation_data_clear(); bpy.context.view_layer.update(); M = s.o.matrix_world.copy(); P = Matrix.Translation((0, 0, TOP + .07)); p = you((2.45, -.32), (0, -.32)); p.turn('spine_01', (.3, 0, 0)); T0, V, GO = .36, 1.6, .22; q = b[3]
    for f in range(1, N + 1):
        t = (f - 1) / FPS; t = t if t < 1.25 else max(0, 1.25 - (t - 1.25) * 2.4); x = .175 + V * max(0, t - GO); d = max(0, t - GO - .13 / V); g = max(.055, TOP + .035 - 4.9 * d * d); a = min(1.5708, 7 * d); q.rotation_euler = (0, a, 0)
        if g > .055: q.location = Vector((x, -.175, g)) - Matrix.Rotation(a, 3, 'Y') @ Vector((0, 0, .035))
        q.keyframe_insert('location', frame=f); q.keyframe_insert('rotation_euler', frame=f); e = max(0, t - T0); k = min(1, (e / .20) ** 2); k -= .10 * math.exp(-9 * (e - .2)) * abs(math.sin((e - .2) * 22)) if e > .2 else 0     # it lands on the rim, .35 out and .07 down
        s.o.matrix_world = P @ Matrix.Rotation(.2 * k, 4, (1, 1, 0)) @ P.inverted() @ M; s.o.keyframe_insert('location', frame=f); s.o.keyframe_insert('rotation_euler', frame=f); xs = min(x, 1.05); stick(p, (xs - .062, -.247, TOP + .036 - .30 * smooth((xs - .30) / .4)), (xs + 1.35, -.30, .95), f)     # down and away, clear of the falling stone
    lathe([(0, 1.742), (.045, 1.742), (.045, 1.75), (0, 1.75)], p.pole.data.materials[0], 20).parent = p.pole; emit([(.25 + .08 * math.cos(i), -.25 + .08 * math.sin(i), TOP + .004) for i in range(40)], T0 + .2, .12, 900, (.2, -.2, .15), .35, .8, plain('grit', (.62, .50, .34), .9), .004, drag=.2)
    cam((.42, -2.5, 1.0), (.42, -2.45, .99), (.16, 0, .68), (.16, 0, .68), 30, hand=.2)
def drink(p, g, k, f):
    """k 0: the glass is held in front of the chest, 1: its rim is at the lips."""
    h = p.rig.data.bones['head'].head_local; lips = Vector((0, h.y - .125, h.z + .035)); q = Vector((-.13, h.y - .32, 1.14)).lerp(lips + Vector((0, -.045, -.10)), k); g.location = q; g.rotation_euler = (.62 * k, 0, 0); g.keyframe_insert('location', frame=f); g.keyframe_insert('rotation_euler', frame=f); p.reach('hand_r', q + Vector((-.095, .035, .02)), (-.8, .0, 1.0), f)
def drinker(at, look, sips):
    p = you(at, look); g = tumbler(.075); g.parent = p.rig; p.reach('hand_l', (.24, -.06, .88), (.6, .6, 1.1))
    for f in range(1, N + 1):
        k = sips((f - 1) / (N - 1)); drink(p, g, k, f); p.turn('head', (-.10 * k, 0, 0), f)
    return p
DRINKER = (TUB[0] - .70, TUB[1] - .02)
def d01():  # a lemonade, to think
    s, u = scene(1, ice_size=1.); s.rest('wood'); s.put(1, .07, None, OFF); poles_up(s); p = you(DRINKER, TUB); g = tumbler(.075); g.parent = p.rig; p.reach('hand_l', (.24, -.06, .88), (.6, .6, 1.1)); bpy.context.view_layer.update(); I = p.rig.matrix_world.inverted(); a, b = I @ Vector((TUB[0] - .162, TUB[1], .775)), I @ Vector((TUB[0] - .20, TUB[1], 1.0)); h = p.rig.data.bones['head'].head_local; c = Vector((-.13, h.y - .32, 1.14))
    for f in range(1, N + 1):
        t = (f - 1) / (N - 1); q = a.lerp(b, smooth((t - .08) / .28)); q = q.lerp(c, smooth((t - .32) / .28)); p.turn('spine_01', (.34 * (1 - smooth((t - .25) / .35)), 0, 0), f)
        if t < .6: g.location = q; g.rotation_euler = (0, 0, 0); g.keyframe_insert('location', frame=f); g.keyframe_insert('rotation_euler', frame=f); p.reach('hand_r', q + Vector((-.08, .05, .07 * (1 - smooth((t - .3) / .3)) + .02)), (-.8, .0, 1.0), f)
        else: drink(p, g, smooth((t - .6) / .34), f)
    cam((1.35, -1.55, 1.5), (1.35, -1.25, 1.48), (1.72, 1.05, 1.12), (1.62, 1.05, 1.25), 34, hand=.3)
def d02():  # the ice has shrunk
    s, u = scene(1, ice_size=1.); s.put(1, .07, None, OFF); cam((1.75, .3, 1.2), (1.9, .5, 1.08), (*TUB, .76), (*TUB, .77), 34, hand=.12, focus=(2.12, 1.0, .8), fstop=4)
def d03():  # the glass stops on the way
    s, u = scene(1, ice_size=1.); s.rest('wood'); s.put(1, .07, None, OFF); poles_up(s); p = drinker(DRINKER, (.9, -1.4), lambda t: .62 - .12 * smooth(t * 2)); [p.turn('head', (-.02, 0, .5 - 1.1 * smooth(t * 1.8 - .5)), F(t)) for t in [i / 12 for i in range(13)]]; cam((.95, -.75, 1.55), (1.0, -.55, 1.55), (1.45, 1.03, 1.5), (1.45, 1.03, 1.52), 38, hand=.3)
def d04():  # the ice comes out of the lemonade
    s, u = scene(1, ice_size=1.); s.rest('wood'); s.put(1, .07, None, OFF); poles_up(s); p = you(DRINKER, TUB); p.turn('spine_01', (.42, 0, 0)); b = next(o for o in C.objects if o.name.startswith('ice') and o.parent and o.location.x < 0 and o.location.y < 0); b.animation_data_clear(); z0 = b.location.z; b.rotation_euler = (0, 0, 0)
    for f in range(1, N + 1): t = (f - 1) / (N - 1); z = z0 + .30 * smooth(t * 1.1); b.location.z = z; b.keyframe_insert('location', frame=f); q = Vector((TUB[0] - .069, TUB[1] - .069, z + .04)); hand(p, 'l', q + Vector((-.045, .062, .0)), f, (.7, .5, 1.)); hand(p, 'r', q + Vector((-.045, -.062, .0)), f, (-.7, .5, 1.))
    emit([(TUB[0] - .069 + .04 * math.cos(i), TUB[1] - .069 + .04 * math.sin(i), .80 + .02 * (i % 5)) for i in range(24)], .25, .9, 60, (0, 0, -.1), .03, .3, once('ice', ice), .004)
    cam((2.0, -.35, 1.30), (2.0, -.2, 1.27), (2.02, 1.0, .90), (2.02, 1.0, .95), 36, hand=.25)
def e01():  # up goes the stone
    s, u = scene(1, ice_blocks=0); s.rest('wood'); h = Hoist(s); hoisted(s, h, .07, .13, .05, .9, OFF)
    for o, *_ in s.under: o.animation_data_clear(); o.scale = (1, 1, 1)
    p = cranker(h); winding(p, h); cam((.25, -3.6, 1.2), (.35, -3.3, 1.18), (.95, -.3, 1.02), (.95, -.3, 1.02), 25, hand=.3)
def swap():
    """The stone hangs, and the stick does the work from the right, along the front pair of supports."""
    s, u = scene(1, ice_blocks=0); h = Hoist(s); hoisted(s, h, .13, .13, 0, 1, OFF, .002); p = you((2.25, -.20), (0, -.2)); p.turn('spine_01', (.3, 0, 0)); return s, p
def shove(p, x, f): stick(p, (x, -.175, TOP + .036), (1.62, -.19, .93), f)
def e06():  # the long stick
    s, p = swap(); b = [block4('wood', i) for i in range(4)]
    for o, (x, y) in zip(b, SPOTS): o.location = (x, y, TOP)
    for f in range(1, N + 1): t = (f - 1) / (N - 1); shove(p, .62 - .38 * smooth(t), f)
    cam((-.3, -3.4, 1.2), (-.2, -3.2, 1.17), (.95, 0, .92), (.92, 0, .90), 27, hand=.3)
def e02():  # out goes the wood
    s, p = swap(); b = [block4('wood', i) for i in range(4)]
    for o, (x, y) in zip(b, SPOTS): o.location = (x, y, TOP)
    V = .50; near, far = b[3], b[2]; w = .108
    for f in range(1, N + 1):
        t = (f - 1) / FPS; tip = .33 - V * t; x1 = min(.175, tip - w / 2); x2 = min(-.175, x1 - w)
        for o, x in ((near, x1), (far, x2)):     # past the edge of the base it tips and falls
            d = max(0, (-.30 - x) / V); g = max(.055, TOP + .035 - 4.9 * d * d); a = -min(1.5708, 6 * d); o.rotation_euler = (0, a, 0); q = Vector((x if g > .06 else o.location.x, -.175, g)); o.location = q - Matrix.Rotation(a, 3, 'Y') @ Vector((0, 0, .035)) if g > .06 else o.location; o.keyframe_insert('location', frame=f); o.keyframe_insert('rotation_euler', frame=f)
        shove(p, tip, f)
    cam((-.15, -2.35, 1.0), (-.18, -2.15, .97), (-.02, 0, .68), (-.10, 0, .64), 29, hand=.25)
def e03():  # in goes the ice
    s, p = swap(); b = [block4('ice', i) for i in range(4)]
    for o, (x, y) in zip(b, SPOTS): o.location = (x, y, TOP)
    for f in range(1, N + 1): t = (f - 1) / (N - 1); x = .30 - .125 * smooth(t * 1.35 - .1); b[3].location.x = x; b[3].keyframe_insert('location', frame=f); shove(p, x + .055, f)
    cam((.35, -1.30, .87), (.28, -1.15, .84), (.10, -.1, .755), (.06, -.1, .755), 36, hand=.2, focus=(.2, -.2, .74), fstop=5)
def e04():  # and it holds
    s, u = scene(1, ice_blocks=0, wet=.06); s.rest('ice'); h = Hoist(s); hoisted(s, h, .11, .07, 0, .7, OFF)
    for o, *_ in s.under: o.animation_data_clear(); o.scale = (1, 1, 1)
    cam((.62, -1.15, .765), (.52, -.98, .745), (.02, 0, .75), (.02, 0, .745), 46, hand=.08, focus=(.17, -.23, .74), fstop=5)
def e05():  # and again
    ropes_out('ice'); cam((.75, -3.2, 1.10), (.8, -3.0, 1.08), (.82, 0, .86), (.82, 0, .86), 26, hand=.25)
def after(wet=.15, poles=False, **k):
    s, u = scene(None, wet=wet, ice_blocks=0, **k); s.rest('ice'); poles_up(s, 2.4 if poles == 'top' else 1.9) if poles else stowed(); return s, u
def f01():  # still crooked
    s, u = after(poles='top'); s.put(1, .068, None, OFF); cam((0, -.015, 2.34), (0, -.015, 2.30), (0, 0, .7), (0, 0, .7), 22, hand=0)
def nudger(s, moves, tipz=TOP + .10):
    """You at the right with the stick on the rim. moves(t): how far the slab still is off centre."""
    p = you((2.35, -.25), (0, 0)); p.turn('spine_01', (.22, 0, 0)); [p.reach(f'foot_{d}', (q * .13, y, p.rig.data.bones['foot_l'].head_local.z), (q * .2, -1.2, .5)) for d, q, y in (('l', 1, -.3), ('r', -1, .28))]
    for f in range(1, N + 1): t = (f - 1) / (N - 1); o = moves(t); s.put(f, .066, None, (o, 0)); stick(p, (R + o + .001, -.0, tipz), (1.62, -.15, 1.02), f); p.move((0, -.05 - (OFF[0] - o) * .8 + .012 * math.sin(t * 30) * (o > .115), -.08), f)
    return p
def f02():  # a nudge
    s, u = after(poles=True); nudger(s, lambda t: OFF[0]); cam((.35, -4.1, 1.3), (.45, -3.8, 1.25), (1.05, 0, .95), (1.05, 0, .95), 26, hand=.4)
def f03():  # nothing
    s, u = after(poles=True); nudger(s, lambda t: OFF[0]); cam((.95, -.95, .92), (.88, -.85, .90), (.52, 0, .79), (.52, 0, .79), 42, hand=.12, focus=(.62, 0, .8), fstop=4)
def f04():  # and then it goes
    s, u = after(poles=True); nudger(s, lambda t: OFF[0] * (1 - smooth((t - .10) / .55))); cam((.06, -1.95, .80), (.06, -1.95, .80), (.06, 0, .70), (.06, 0, .70), 31, hand=.04)
def f05():  # dead centre
    s, u = after(poles='top'); s.put(1, .065); cam((0, -.015, 2.34), (0, -.015, 2.30), (0, 0, .7), (0, 0, .7), 22, hand=0)
def g01():  # four fingers become three
    s, u = after(((0, .15), (1, .45))); melting(s, (0, .066, .066), (1, .0525, .0525)); cam((.62, -.80, .735), (.55, -.70, .732), (.12, -.1, .735), (.12, -.1, .728), 52, hand=.04, focus=(.17, -.23, .735), fstop=5)
def g02():  # the gate squeaks
    s, u = after(.45, swing=((0, 0), (.85, -1.45))); s.put(1, .0525); a = people_at(('uncle', (1.5, 6.1)),); carry(a[0]); cam((1.0, 2.0, 1.25), (1.1, 2.4, 1.25), (1.45, 5.2, .95), (1.45, 5.2, 1.0), 30, hand=.4)
def people_at(*who, look=(0, 0), hat=None):
    out = []
    for w, at in who: p = person(cast(w), at, face(at, look)); out.append(p)
    return out
def carry(p, bob=1):
    """A very full pot, held in front in both hands."""
    e = soup(p.rig); q = bpy.data.objects[e['soup']]
    for f in range(1, N + 1): t = f / FPS; e.location = (0, -.43, 1.02 + .008 * bob * math.sin(t * 11)); e.keyframe_insert('location', frame=f); q.rotation_euler = (.055 * bob * math.sin(t * 7.5), .05 * bob * math.sin(t * 6.1 + 1), 0); q.keyframe_insert('rotation_euler', frame=f)
    for d, s in (('l', 1), ('r', -1)): p.reach(f'hand_{d}', (s * .20, -.39, 1.12), (s * .8, .2, .95))
    return e
def g03():  # your uncle, and the soup
    s, u = after(.45, swing=-1.5); s.put(1, .0525); bough((0, -.05, .05), (1, -.15, .05)); p = people_at(('uncle', (1.6, 5.0)))[0]; carry(p); walk(p, (1.62, 5.4), (1.42, 3.0)); p.turn('head', (.12, 0, 0)); g = people_at(('gran', (1.45, 6.5)))[0]; cam((-.75, -2.0, 1.12), (-.6, -1.75, 1.1), (.7, 2.4, .98), (.55, 2.0, .95), 32, hand=.4)
def g04():  # very full
    s, u = after(.45, swing=-1.5); s.put(1, .0525); p = people_at(('uncle', (1.2, 4.0)))[0]; carry(p, 1.4); a, b = Vector((1.62, 4.2)), Vector((1.46, 2.95)); walk(p, a, b); d = (b - a).normalized(); o = lambda q: (q.x + d.x * 1.15 + .38, q.y + d.y * 1.15, 1.50); cam(o(a), o(b), (a.x + d.x * .34, a.y + d.y * .34, .98), (b.x + d.x * .34, b.y + d.y * .34, .98), 30, hand=.3, ease=False)
def bough(*tv):
    """Dappled shade from a branch out of the picture. ((time, x, y), ...): where its shadow lies on the table."""
    m = plain('leafshade', (.1, .2, .05)); rnd = random.Random(4); e = bpy.data.objects.new('bough', None); C.objects.link(e)
    for i in range(420): a, q = rnd.uniform(0, 6.3), 1.25 * math.sqrt(rnd.random()); o = mesh('leaf', [(-.05, 0, 0), (0, -.025, 0), (.06, 0, 0), (0, .025, 0)], [(0, 1, 2, 3)], m); o.location = (q * math.cos(a), q * math.sin(a), rnd.uniform(-.2, .2)); o.rotation_euler = (rnd.uniform(-.6, .6), rnd.uniform(-.6, .6), a); o.scale = (1.5,) * 3; o.parent = e; o.visible_camera = False
    key(e, 'location', *((t, (x + NOON.x / NOON.z * 3, y + NOON.y / NOON.z * 3, 3.8)) for t, x, y in tv))
def g05():  # the last of the shade slips off the table
    s, u = after(.5); s.put(1, .050); bough((0, -.35, .1), (1, -2.1, .5)); cam((1.1, -1.9, 1.85), (.9, -1.75, 1.75), (-.05, 0, .8), (-.05, 0, .8), 28, hand=.2)
def g06():  # by the hot wall, down to two
    s, u = after(((0, .5), (1, .6))); melting(s, (0, .044, .053), (1, .0355, .0525)); cam((-.02, -1.25, .722), (-.02, -1.12, .720), (-.02, 0, .735), (-.02, 0, .732), 46, hand=.03)
def g07():  # leaning
    s, u = after(((0, .6), (1, .65))); melting(s, (0, .0355, .0525), (1, .034, .0525)); cam((0, -2.5, .80), (0, -2.2, .79), (0, 0, .72), (0, 0, .72), 33, hand=.08)
def h01():  # the soup goes on the wall
    s, u = after(.6, swing=-1.5); s.put(1, .034, .0525); p = people_at(('uncle', (.05, 4.42)), look=(.05, 6))[0]; e = soup(); p.turn('spine_01', (.12, 0, 0))
    for f in range(1, N + 1): k = smooth((f - 1) / (N - 1) * 1.7); q = Vector((.05, 4.86, 1.20)).lerp(Vector((.05, BACK - .02, 1.036)), k); e.location = q; e.keyframe_insert('location', frame=f); [hand(p, d, q + Vector((-x, -.02, .11)), f) for d, x in (('l', .19), ('r', -.19))]
    cam((-1.25, 3.2, 1.62), (-1.05, 3.35, 1.55), (.02, 4.85, 1.12), (.02, 4.9, 1.1), 28, hand=.3)
def lift(u, p):
    """Carry the umbrella by its pole, foot just off the ground."""
    u.e.parent = p.rig; u.e.location = (-.02, -.42, .06); p.reach('hand_l', (.0, -.40, 1.25), (.7, .2, 1.0)); p.reach('hand_r', (-.03, -.40, .92), (-.7, .2, .9))
def h02():  # the umbrella leaves the lemonade
    s, u = after(.6); s.put(1, .034, .0525); p = you((2.4, -.1)); walk(p, (2.75, -.35), (1.15, -1.65)); lift(u, p); cam((.6, -4.6, 1.5), (.2, -4.5, 1.45), (2.1, 0, 1.15), (1.3, -.6, 1.15), 25, hand=.4)
def h03():  # shade slides over the low side
    s, u = after(.62); melting(s, (0, .034, .0525), (1, .033, .051)); a = SHADE; key(u.e, 'location', (0, (a[0] - 1.0, a[1] - .5, .05)), (.6, (a[0], a[1], .05)), (.68, (*a, 0)), (1, (*a, 0))); p = you((-1.6, -1.2)); L = Vector((-.40, -.12, 0))
    for f in range(1, N + 1): sc.frame_set(f); q = u.e.location; p.rig.location = (q.x + L.x, q.y + L.y, 0); p.rig.rotation_euler[2] = face((0, 0), (-L.x, -L.y)); p.rig.keyframe_insert('location', frame=f); hand(p, 'l', (q.x, q.y, 1.25), f); hand(p, 'r', (q.x, q.y, .95), f)
    cam((1.2, -1.75, 1.95), (1.0, -1.6, 1.85), (-.12, 0, .8), (-.1, 0, .8), 30, hand=.2)
def h04():  # the sunny side catches up
    s, u = after(((0, .62), (1, .78)), shade=SHADE); melting(s, (0, .033, .051), (.8, .031, .031), (1, .031, .031)); cam((0, -2.3, .79), (0, -2.3, .79), (0, 0, .72), (0, 0, .72), 36, hand=.03)
def h05():  # level
    s, u = after(.78, shade=SHADE); s.put(1, .031); cam((0, -2.3, .79), (0, -2.3, .79), (0, 0, .72), (0, 0, .72), 36, hand=.03)
def h06():  # umbrella away again
    s, u = after(.8); s.put(1, .030); p = you((-1.2, -1.4)); walk(p, (-1.0, -1.55), (-2.05, -3.0)); lift(u, p); cam((.7, -4.9, 1.55), (.55, -4.0, 1.5), (-.75, -.95, 1.1), (-.12, 0, .9), 27, hand=.3)
def h07():  # the sun finishes the job
    s, u = after(((0, .8), (1, .92))); melting(s, (0, .030, .030), (1, .0175, .0175)); cam((-.62, -.72, .718), (-.40, -.86, .711), (-.02, -.02, .72), (0, -.02, .713), 56, hand=.03, focus=(-.1, -.2, .71), fstop=7)
def i01():  # one finger
    s, u = after(((0, .92), (1, .94))); melting(s, (0, .0175, .0175), (1, .016, .016)); cam((.60, -.64, .7105), (.54, -.58, .710), (.1, -.1, .712), (.1, -.1, .711), 80, hand=.02, focus=(.19, -.19, .71), fstop=7)
CROWD = (('uncle', (.42, 4.25)), ('gran', (1.42, 4.05)), ('aunt', (1.98, 4.25)), ('cousin', (1.72, 4.62)))
def fold(p): p.reach('hand_l', (-.10, -.20, 1.20), (.75, -.1, 1.0)); p.reach('hand_r', (.11, -.25, 1.12), (-.75, -.1, 1.0))
def crowd(y=(-.12, 3.95)):
    out = people_at(*CROWD); fold(out[0]); fold(out[3]); g = out[1]; g.reach('hand_l', (.03, -.17, .88), (.7, .3, 1.0)); g.reach('hand_r', (-.03, -.19, .90), (-.7, .3, 1.0)); out[2].reach('hand_l', (.19, -.06, .92), (.9, .5, 1.)); p = you(y); p.reach('hand_r', (-.19, -.05, .98), (-.9, .5, 1.)); out.append(p)
    for i, p in enumerate(out):
        for f in range(1, N + 1, 3): t = f / FPS; p.turn('spine_01', (.02 * math.sin(t * .9 + i), .03 * math.sin(t * .6 + i * 2), .10 * (i % 3 - 1)), f); p.turn('head', (.16, .16 * smooth((t - .5 - .12 * i) / .6), .04 * math.sin(t * .7 + i * 2) - .10 * (i % 3 - 1)), f)
    return out
def i02():  # the whole family, watching a table
    s, u = after(.94, swing=-1.5); s.put(1, .015); crowd(); soup().location = (-.6, BACK - .02, 1.036); cam((.92, .45, .95), (.92, .65, .95), (.93, 4.2, 1.18), (.93, 4.2, 1.18), 26, hand=.25)
def i03():  # do nothing
    TURN[0] = 2.6; s, u = after(.95, swing=-1.5); s.put(1, .012); crowd(); cam((1.2, 6.7, 2.2), (1.1, 6.4, 2.15), (.35, 0, .85), (.35, 0, .85), 34, hand=.25)
def j01():  # just a puddle
    s, u = after(((0, .96), (1, 1))); melting(s, (0, .004, .004), (.5, .0008, .0008), (1, .0008, .0008))
    for o, *_ in s.under: o.hide_render = True
    cam((.62, -2.0, .40), (.50, -1.85, .36), (0, -.2, .42), (.03, -.4, .22), 34, hand=.08)
def j02():  # one o'clock, dead centre
    s, u = after(1.); s.under = []; [setattr(o, 'hide_render', True) for o in C.objects if o.name.startswith('ice')]; s.put(1, .0005); cam((0, -.015, 2.45), (0, -.015, 3.0), (0, 0, .7), (0, 0, .7), 24, hand=0)
def feast():
    s, u = after(.9, swing=-1.5); s.under = []; [setattr(o, 'hide_render', True) for o in C.objects if o.name.startswith('ice')]; s.put(1, .0005); lunch(); return s
def toast(p, sip):
    """The uncle's glass. sip(t): 0 at his chest, 1 at his lips."""
    g = tumbler(.065); g.parent = p.rig; p.reach('hand_l', (.24, -.06, .9), (.6, .6, 1.1)); [drink(p, g, sip((f - 1) / (N - 1)), f) for f in range(1, N + 1)]
def j03():  # lunch
    feast(); a = people_at(('gran', (-.95, .35)), ('aunt', (-.35, 1.02)), ('cousin', (.45, 1.0))); a[1].reach('hand_l', (.19, -.06, .92), (.9, .5, 1.)); fold(a[2]); y_ = you((1.05, -.35)); g = people_at(('uncle', (.98, .55)))[0]; toast(g, lambda t: .15 + .6 * smooth(t * 1.4 - .4)); cam((-.75, -3.3, 1.6), (-.35, -2.7, 1.5), (.15, .2, .97), (.3, .2, 1.02), 28, hand=.3)
def j04():  # a sip, and a question
    feast(); g = people_at(('gran', (-.62, .75)))[0]; y_ = you((1.12, -.05), (.2, .9)); p = people_at(('uncle', (.42, .95)), look=(.62, -1.4))[0]; T = lambda t, a, b: smooth((t * SECS - a) / (b - a)); toast(p, lambda t: .55 + .45 * T(t, 0, .25) - T(t, 1.0, 1.6))
    for f in range(1, N + 1): t = (f - 1) / (N - 1); p.turn('head', (-.16 * T(t, 0, .25) + .16 * T(t, .9, 1.3) + .34 * T(t, 1.4, 1.8) - .34 * T(t, 2.1, 2.5), 0, .62 * T(t, 2.1, 2.6)), f); y_.turn('head', (.05 * math.sin(t * 9), 0, -.15 + .3 * T(t, 2.9, 3.4)), f)
    cam((.42, -1.45, 1.5), (.50, -.95, 1.5), (.5, .8, 1.36), (.52, .85, 1.44), 31, hand=.25)

if __name__ == '__main__': run(globals())
