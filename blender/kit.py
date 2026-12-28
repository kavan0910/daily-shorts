"""What every Blender video shares: materials, shapes, sky, camera, people and the render loop. A scene file imports this, defines its shots and ends with run(globals()).
Blender -b --factory-startup -P <scene>.py -- <shot> <out dir> <percent> <fps> <seconds> [one frame, 0..1]
Frames already on disk are kept, so a stopped render carries on where it was."""
import bpy, math, os, random, sys, time
from mathutils import Vector, noise

HERE = os.path.dirname(os.path.abspath(__file__))
A = HERE + '/assets/'
a = sys.argv[sys.argv.index('--') + 1:]
SHOT, OUT, PCT, FPS, SECS = a[0], a[1], int(a[2]), int(a[3]), float(a[4])
ONE = float(a[5]) if len(a) > 5 else None
N = max(2, round(SECS * FPS))
PRE = 30     # frames run before the first picture, so fire and spray are already moving
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
C = sc.collection
random.seed(7)
F = lambda t: 1 + t * (N - 1)      # 0..1 through the shot -> frame


# ---------- materials ----------
def new(name):
    m = bpy.data.materials.new(name); m.use_nodes = True
    return m, m.node_tree, m.node_tree.nodes['Principled BSDF']


def nd(t, kind, **k):
    n = t.nodes.new(kind)
    for x, y in k.items():
        setattr(n, x, y)
    return n


def plain(name, col, rough=.6, metal=0, glow=0):
    m, t, p = new(name)
    p.inputs['Base Color'].default_value = (*col, 1); p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal
    if glow:
        p.inputs['Emission Color'].default_value = (*col, 1); p.inputs['Emission Strength'].default_value = glow
    return m


def tex(name, size=2., tint=(1, 1, 1), bump=.05, wet=None, vary=.25, rot=0):
    """A photographed surface, projected from three sides so nothing stretches. wet: below this world height it turns dark and shiny."""
    m, t, p = new(name); L = t.links
    co = nd(t, 'ShaderNodeTexCoord'); mp = nd(t, 'ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / size,) * 3; mp.inputs['Rotation'].default_value[1] = rot
    oi = nd(t, 'ShaderNodeObjectInfo'); L.new(co.outputs['Object'], mp.inputs[0])
    sh = nd(t, 'ShaderNodeVectorMath', operation='ADD'); cx = nd(t, 'ShaderNodeCombineXYZ'); mu = nd(t, 'ShaderNodeMath', operation='MULTIPLY'); mu.inputs[1].default_value = 7.3
    L.new(oi.outputs['Random'], mu.inputs[0]); [L.new(mu.outputs[0], cx.inputs[i]) for i in range(3)]; L.new(mp.outputs[0], sh.inputs[0]); L.new(cx.outputs[0], sh.inputs[1])
    im = {}
    for k in ('Diffuse', 'Rough', 'Displacement'):
        n = im[k] = nd(t, 'ShaderNodeTexImage', projection='BOX', projection_blend=.25); n.image = bpy.data.images.load(f'{A}t/{name}/{k}.jpg', check_existing=True)
        if k != 'Diffuse': n.image.colorspace_settings.name = 'Non-Color'
        L.new(sh.outputs[0], n.inputs[0])
    hs = nd(t, 'ShaderNodeHueSaturation'); ma = nd(t, 'ShaderNodeMath', operation='MULTIPLY_ADD'); ma.inputs[1].default_value = vary * 2; ma.inputs[2].default_value = 1 - vary
    L.new(oi.outputs['Random'], ma.inputs[0]); L.new(ma.outputs[0], hs.inputs['Value'])
    tn = nd(t, 'ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY'); tn.inputs[0].default_value = 1; tn.inputs[7].default_value = (*tint, 1)
    L.new(im['Diffuse'].outputs[0], tn.inputs[6]); L.new(tn.outputs[2], hs.inputs['Color'])
    b = nd(t, 'ShaderNodeBump'); b.inputs['Distance'].default_value = bump; L.new(im['Displacement'].outputs[0], b.inputs['Height']); L.new(b.outputs[0], p.inputs['Normal'])
    if wet is None:
        L.new(hs.outputs[0], p.inputs['Base Color']); L.new(im['Rough'].outputs[0], p.inputs['Roughness'])
        return m
    ge = nd(t, 'ShaderNodeNewGeometry'); sp = nd(t, 'ShaderNodeSeparateXYZ'); L.new(ge.outputs['Position'], sp.inputs[0])
    ns = nd(t, 'ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = .9; ns.inputs['Detail'].default_value = 6; L.new(ge.outputs['Position'], ns.inputs['Vector'])
    h = nd(t, 'ShaderNodeMath', operation='MULTIPLY_ADD'); h.inputs[1].default_value = -4; L.new(ns.outputs[0], h.inputs[0]); L.new(sp.outputs[2], h.inputs[2])
    mr = nd(t, 'ShaderNodeMapRange'); mr.inputs[1].default_value = wet - 2.6; mr.inputs[2].default_value = wet - .8; mr.inputs[3].default_value = 1; mr.inputs[4].default_value = 0; L.new(h.outputs[0], mr.inputs[0])
    dk = nd(t, 'ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY'); dk.inputs[7].default_value = (.26, .29, .24, 1); L.new(mr.outputs[0], dk.inputs[0]); L.new(hs.outputs[0], dk.inputs[6]); L.new(dk.outputs[2], p.inputs['Base Color'])
    rm = nd(t, 'ShaderNodeMix'); rm.inputs[3].default_value = .16; L.new(mr.outputs[0], rm.inputs[0]); L.new(im['Rough'].outputs[0], rm.inputs[2]); L.new(rm.outputs[0], p.inputs['Roughness'])
    return m


def soft(name, col, alpha=.13, glow=0):
    """Soft-edged see-through ball, for mist, smoke and flame."""
    m, t, p = new(name); m.surface_render_method = 'BLENDED'; t.nodes.remove(p); L = t.links
    di = nd(t, 'ShaderNodeEmission' if glow else 'ShaderNodeBsdfDiffuse'); di.inputs[0].default_value = (*col, 1)
    if glow: di.inputs[1].default_value = glow
    lw = nd(t, 'ShaderNodeLayerWeight'); lw.inputs[0].default_value = .5; iv = nd(t, 'ShaderNodeMath', operation='SUBTRACT'); iv.inputs[0].default_value = 1; pw = nd(t, 'ShaderNodeMath', operation='POWER'); pw.inputs[1].default_value = 2.2
    ml = nd(t, 'ShaderNodeMath', operation='MULTIPLY'); ml.inputs[1].default_value = alpha; ms = nd(t, 'ShaderNodeMixShader')
    L.new(lw.outputs['Facing'], iv.inputs[1]); L.new(iv.outputs[0], pw.inputs[0]); L.new(pw.outputs[0], ml.inputs[0]); L.new(ml.outputs[0], ms.inputs[0])
    L.new(nd(t, 'ShaderNodeBsdfTransparent').outputs[0], ms.inputs[1]); L.new(di.outputs[0], ms.inputs[2]); L.new(ms.outputs[0], t.nodes['Material Output'].inputs[0])
    return m


# ---------- shapes ----------
def mesh(name, v, f, m, smooth=False, bevel=0):
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); me.materials.append(m); o = bpy.data.objects.new(name, me); C.objects.link(o)
    if smooth: me.shade_smooth()
    if bevel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 2; b.limit_method = 'ANGLE'
    return o


def lathe(prof, m, n=48, at=(0, 0, 0), smooth=True):
    v = [(r * math.cos(t * 2 * math.pi / n), r * math.sin(t * 2 * math.pi / n), z) for r, z in prof for t in range(n)]
    o = mesh('lathe', v, [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(prof) - 1) for j in range(n)], m, smooth); o.location = at
    return o


def box(x, y, z, m, at=(0, 0, 0), rot=(0, 0, 0), bevel=.02):
    x, y, z = x / 2, y / 2, z / 2
    o = mesh('box', [(i, j, k) for k in (-z, z) for i, j in ((-x, -y), (x, -y), (x, y), (-x, y))], [(3, 2, 1, 0), (4, 5, 6, 7)] + [(i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i) for i in range(4)], m, bevel=bevel)
    o.location = at; o.rotation_euler = rot
    return o


def ring(r, z, thick, m):
    bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=thick, major_segments=64, location=(0, 0, z)); o = bpy.context.object; o.data.materials.append(m); return o


def asset(name, want, loc=(0, 0, 0), rot=(0, 0, 0), s=1):
    with bpy.data.libraries.load(f'{A}m/{name}/{name}.blend') as (x, y): y.objects = [o for o in x.objects if any(o.startswith(w) for w in want)]
    e = bpy.data.objects.new('hold', None); C.objects.link(e); e.location = loc; e.rotation_euler = rot; e.scale = (s,) * 3
    for o in y.objects:
        C.objects.link(o)
        if o.parent is None: o.location = (0, 0, 0); o.parent = e
    return e


def key(o, path, *tv, linear=False):
    """key(o, 'location', (0, start), (1, end)): times 0..1 of the shot."""
    for t, v in tv:
        setattr(o, path, v); o.keyframe_insert(path, frame=F(t))


def appear(o, t):
    """Time-lapse: in its place from t on. Nothing hovers or drops in."""
    for fr, h in ((F(t) - 1, True), (F(t), False)): o.hide_render = h; o.keyframe_insert('hide_render', frame=fr)


def hang(o, t0, t1, drop, top=(0, 0, 0)):
    """Lowered on a rope from drop metres up, landing gently at t1. top: where the rope is tied, in the object's own space."""
    p = Vector(o.location)
    if t1 <= 0: return
    m = bpy.data.materials.get('rope') or plain('rope', (.42, .32, .2), .9); c = lathe([(.022, 0), (.022, 40)], m, 8); c.parent = o; c.location = top; T = max(F(t1) - F(t0), 1)
    for f in range(1, N + 1):
        u = min(1, max(0, (f - F(t0)) / T)); o.location = p + Vector((.05 * math.sin(f / FPS * 2.2 + p.x) * (1 - u), .04 * math.cos(f / FPS * 1.9) * (1 - u), drop * (1 - u) ** 1.5)); o.keyframe_insert('location', frame=f)
    for fr, h in ((F(t1) + 3, False), (F(t1) + 4, True)): c.hide_render = h; c.keyframe_insert('hide_render', frame=fr)


# ---------- sky, sun and sea ----------
def sky(name, strength, tint=(1, 1, 1), sun=3., col=(1, .7, .42), high=74, side=62, turn=1.2, spin=0):
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; t = w.node_tree; L = t.links; bg = t.nodes.get('Background') or nd(t, 'ShaderNodeBackground')
    out = t.nodes.get('World Output') or nd(t, 'ShaderNodeOutputWorld'); L.new(bg.outputs[0], out.inputs[0])
    en = nd(t, 'ShaderNodeTexEnvironment'); en.image = bpy.data.images.load(f'{A}h/{name}.hdr'); mp = nd(t, 'ShaderNodeMapping'); mp.inputs['Rotation'].default_value[2] = turn
    if spin:
        for f, v in ((1, turn), (N, turn + spin)): mp.inputs['Rotation'].default_value[2] = v; mp.inputs['Rotation'].keyframe_insert('default_value', frame=f)
    tn = nd(t, 'ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY'); tn.inputs[0].default_value = 1; tn.inputs[7].default_value = (*tint, 1)
    L.new(nd(t, 'ShaderNodeTexCoord').outputs['Generated'], mp.inputs[0]); L.new(mp.outputs[0], en.inputs[0]); L.new(en.outputs[0], tn.inputs[6]); L.new(tn.outputs[2], bg.inputs[0]); bg.inputs[1].default_value = strength
    s = bpy.data.lights.new('sun', 'SUN'); s.energy = sun; s.angle = .03; s.color = col; o = bpy.data.objects.new('sun', s); C.objects.link(o); o.rotation_euler = (math.radians(high), 0, math.radians(side))
    return o


def storm(): return sky('kloofendal_overcast_puresky', .26, (.6, .8, 1.05), 3.0, (1, .64, .36))
def dusk(): return sky('qwantani_dusk_2_puresky', .24, (.75, .85, 1.15), .5, (1, .5, .25), 84, 40)
def night(): return sky('qwantani_night_puresky', .11, (.6, .85, 1.4), .35, (.55, .7, 1), 55, 50)
def morning(): return sky('qwantani_sunrise_puresky', .55, (1, .95, 1), 2.4, (1, .66, .42), 80, 60)
def day(spin=0): return sky('kloofendal_48d_partly_cloudy_puresky', .85, (1, .97, .9), 3.8, (1, .88, .7), 52, 40, spin=spin)


def sea(waves=3.9, level=0, foam=.12, speed=1., rep=3, colour=(.004, .045, .055)):
    m, t, p = new('sea'); L = t.links; p.inputs['Base Color'].default_value = (*colour, 1); p.inputs['Roughness'].default_value = .07; p.inputs['IOR'].default_value = 1.33
    fo = nd(t, 'ShaderNodeAttribute', attribute_name='foam'); ge = nd(t, 'ShaderNodeNewGeometry'); fn = nd(t, 'ShaderNodeTexNoise'); fn.inputs['Scale'].default_value = 1.1; fn.inputs['Detail'].default_value = 14; fn.inputs['Roughness'].default_value = .72; L.new(ge.outputs['Position'], fn.inputs['Vector'])
    mu = nd(t, 'ShaderNodeMath', operation='MULTIPLY_ADD'); mu.inputs[1].default_value = -2.6; mu.inputs[2].default_value = 1.12; m2 = nd(t, 'ShaderNodeMath', operation='ADD'); rp = nd(t, 'ShaderNodeValToRGB'); rp.color_ramp.elements[0].position = .32; rp.color_ramp.elements[1].position = .8
    L.new(fn.outputs[0], mu.inputs[0]); mf = nd(t, 'ShaderNodeMath', operation='MULTIPLY'); mf.inputs[1].default_value = .8; mf.use_clamp = True; L.new(fo.outputs['Fac'], mf.inputs[0]); L.new(mu.outputs[0], m2.inputs[0]); L.new(mf.outputs[0], m2.inputs[1]); zz = nd(t, 'ShaderNodeMath', operation='MULTIPLY'); L.new(m2.outputs[0], zz.inputs[0]); L.new(mf.outputs[0], zz.inputs[1]); L.new(zz.outputs[0], rp.inputs[0])
    fd = nd(t, 'ShaderNodeBsdfDiffuse'); fd.inputs[0].default_value = (.78, .84, .86, 1); mx = nd(t, 'ShaderNodeMixShader'); L.new(rp.outputs[0], mx.inputs[0]); L.new(p.outputs[0], mx.inputs[1]); L.new(fd.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], t.nodes['Material Output'].inputs[0])
    b = nd(t, 'ShaderNodeBump'); b.inputs['Strength'].default_value = .25; b.inputs['Distance'].default_value = .05; rn = nd(t, 'ShaderNodeTexNoise'); rn.inputs['Scale'].default_value = 2.8; rn.inputs['Detail'].default_value = 8; L.new(ge.outputs['Position'], rn.inputs['Vector']); L.new(rn.outputs[0], b.inputs['Height']); L.new(b.outputs[0], p.inputs['Normal'])
    s = mesh('sea', [(0, 0, 0)], [], m); o = s.modifiers.new('o', 'OCEAN'); o.geometry_mode = 'GENERATE'; o.repeat_x = o.repeat_y = rep; o.spatial_size = 90; o.resolution = o.viewport_resolution = 16
    o.wave_scale = waves; o.choppiness = 1.25; o.wind_velocity = 17; o.wave_alignment = .35; o.wave_direction = 2.4; o.use_foam = True; o.foam_layer_name = 'foam'; o.foam_coverage = foam - .02; s.location = (-45 * (rep - 1), -45 * (rep - 1), level)
    for f in (1, N): o.time = 3 + (f - 1) / FPS * speed; o.keyframe_insert('time', frame=f)
    # beyond the detailed part, flat water runs to the horizon
    far = plain('far', colour, .12); R, q = 1500, 45 * rep - 3
    mesh('far', [(-R, -R, level - .6), (R, -R, level - .6), (R, R, level - .6), (-R, R, level - .6), (-q, -q, level - .6), (q, -q, level - .6), (q, q, level - .6), (-q, q, level - .6)], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], far)
    global SEA; SEA = s
    return s


SEA = None


def tide(*th):
    """tide((0, 1.), (1, 2.)): water height at the rock over the shot, whatever the waves happen to do there."""
    z = SEA.location.z; got = []
    for f in range(1, N + 1, 6): sc.frame_set(f); got.append(surf(0, -5) - z)
    key(SEA, 'location', *((t, (SEA.location.x, SEA.location.y, h - sum(got) / len(got))) for t, h in th))


def surf(x, y):
    """Height of the water at a point, on the current frame."""
    if not SEA: return -99
    e = SEA.evaluated_get(bpy.context.evaluated_depsgraph_get()); q = SEA.matrix_world.inverted() @ Vector((x, y, 60)); ok, at, *_ = e.ray_cast(q, (0, 0, -1))
    return (SEA.matrix_world @ at).z if ok else -99


def rock(wide=False):
    out = [asset('coast_rocks_05', ['coast_rocks_05_LOD2'], *x) for x in (((0, 0, -2.5), (0, 0, .4), 6.6), ((-1, -2.5, -2.7), (0, 0, 3.3), 6.0), ((-6.5, -2, -2.2), (0, .1, 2.1), 3.4), ((6.5, -3.5, -2.3), (.1, 0, 4.0), 3.3), ((1.5, -7, -2.3), (0, 0, 5.2), 3.0), ((-3, 6, -2.0), (0, 0, 1.2), 3.6), ((12, -12, -1.5), (0, 0, 2.8), 2.2)) + (((3.2, -.6, -2.6), (0, 0, 1.9), 6.4), ((-3.4, .4, -2.7), (0, 0, 5.0), 6.0)) * wide]
    for m in bpy.data.materials:
        if m.name.startswith('coast_rocks_05'):
            for q in m.node_tree.nodes:
                if q.type == 'BSDF_PRINCIPLED':
                    for l in list(q.inputs['Roughness'].links): m.node_tree.links.remove(l)
                    q.inputs['Roughness'].default_value = .3
    return out


GROUND = None


def ground(x, y):
    """Height of the solid ground at a point."""
    global GROUND
    if GROUND is None: GROUND = [(o, o.matrix_world.copy()) for o in sc.objects if o.type == 'MESH' and any(o.name.startswith(k) for k in ('coast_rocks', 'field'))] if not bpy.context.view_layer.update() else []
    got = []
    for o, M in GROUND:
        I = M.inverted(); ok, at, *_ = o.ray_cast(I @ Vector((x, y, 60)), (I.to_3x3() @ Vector((0, 0, -1))).normalized())
        if ok: got.append((M @ at).z)
    return max(got, default=0)


def topple(objs, t):
    """From t on the wave pushes the whole tower over, away from the sea's side; planks tear loose from the bottom up and fall under gravity."""
    from mathutils import Matrix
    P = Vector((0, 2.4, 3.4)); info = [(o, o.matrix_world.copy(), sum((Vector(c) for c in o.bound_box), Vector()) / 8, random.random(), Vector([random.uniform(-1, 1) for _ in range(3)])) for o in objs]
    lean = lambda u: min(1.45, .5 * 2.6 * u * u + .12 * u) if u > 0 else 0
    at = lambda M, mid, u: Matrix.Translation(P) @ Matrix.Rotation(-lean(u), 4, 'X') @ Matrix.Translation(-P) @ M @ Matrix.Translation(mid)
    for o, M, mid, q, w in info:
        o.rotation_mode = 'QUATERNION'; h = (M @ mid).z; loose = .22 + .35 * q + .02 * h; c0 = at(M, mid, loose); v = (c0.translation - at(M, mid, loose - .05).translation) / .05 + w * 1.6
        for f in range(1, N + 1):
            u = (f - 1) / FPS - t * SECS
            if u <= loose: X = at(M, mid, u)
            else: d = u - loose; X = Matrix.Translation(c0.translation + v * d + Vector((0, 0, -4.9 * d * d))) @ (Matrix.Rotation(3 * d * w.length, 4, w.normalized()) @ c0.to_quaternion().to_matrix().to_4x4())
            X = X @ Matrix.Translation(-mid); o.location = X.translation; o.rotation_quaternion = X.to_quaternion(); o.keyframe_insert('location', frame=f); o.keyframe_insert('rotation_quaternion', frame=f)


def derrick(at, high, turn, load, rise=(.3, .8), arm=4.5):
    """A wooden lifting crane with guy ropes and a stone hanging from it, so the building has a way up."""
    d = tex('rough_wood', 1.6, (.55, .42, .3), .02); rp = bpy.data.materials.get('rope') or plain('rope', (.42, .32, .2), .9); e = bpy.data.objects.new('derrick', None); C.objects.link(e); e.location = at; e.rotation_euler = (0, 0, turn)
    def rod(a, b, r, m): a, b = Vector(a), Vector(b); o = lathe([(r, 0), (r * .8, (b - a).length)], m, 12, a); o.rotation_euler = (b - a).to_track_quat('Z', 'Y').to_euler(); o.parent = e
    tip = (arm, 0, high); rod((0, 0, -1), (0, 0, high * .92), .16, d); rod((0, 0, high * .45), tip, .12, d); rod((0, 0, high * .92), tip, .025, rp); rod((0, 0, high * .92), (-3.2, 2.2, -.3), .02, rp); rod((0, 0, high * .92), (-3.2, -2.2, -.3), .02, rp); rod((0, 0, high * .92), (.25, 0, .6), .02, rp)
    z0, z1 = high * rise[0], high * rise[1]; load.parent = e; load.location = (0, 0, 0)
    c = lathe([(.025, 0), (.025, 1)], rp, 8); c.parent = e
    for f in range(1, N + 1, 2): z = z0 + (z1 - z0) * (f - 1) / (N - 1); s = .07 * math.sin(f / FPS * 1.6); load.location = (arm + s, s * .6, z); c.location = (arm + s, s * .6, z + .3); c.scale = (1, 1, high - z - .3); [x.keyframe_insert('location', frame=f) for x in (load, c)]; c.keyframe_insert('scale', frame=f)
    return e


def field(fall=.0004):
    g = tex('aerial_grass_rock', 5, (.42, .55, .27), .15); v = [(x * 2.5, y * 2.5, .9 * noise.noise((x * .09, y * .09, 1)) - fall * (x * x + y * y)) for y in range(-40, 41) for x in range(-40, 41)]
    mesh('field', v, [(j * 81 + i, j * 81 + i + 1, j * 81 + 82 + i, j * 81 + 81 + i) for j in range(80) for i in range(80)], g, True)


def ship(at, rot, s=1.15, to=None, roll=.12):
    e = asset('dutch_ship_medium', ['dutch_ship_medium_hull', 'dutch_ship_medium_sails', 'dutch_ship_medium_rigging'], at, rot, s)
    for f in range(1, N + 1, 3): u = f / FPS * 2 * math.pi / 5.5; e.rotation_euler = (rot[0] + roll * .3 * math.sin(u * .8), rot[1] + roll * math.sin(u + .6), rot[2]); e.keyframe_insert('rotation_euler', frame=f)
    if to: key(e, 'location', (0, at), (1, to))
    return e


# ---------- spray, smoke, fire ----------
def emit(pts, when, last, n, vel, rnd, life, m, size, gravity=1., drag=.05, sub=1, vary=.9, tall=1.):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=1, location=(0, 0, -90)); d = bpy.context.object; d.data.materials.append(m)
    for q in d.data.vertices: k = 1 - .42 * (q.co.z + 1) if tall > 3 else 1; q.co = (q.co.x * k, q.co.y * k, q.co.z * tall)
    if sub > 1: d.data.shade_smooth(); d.visible_shadow = False
    e = mesh('em', pts, [(i, i + 1, i + 2) for i in range(0, len(pts) - 2, 3)], m); e.show_instancer_for_render = False
    e.modifiers.new('p', 'PARTICLE_SYSTEM'); s = e.particle_systems[0].settings; s.count = n; s.frame_start = F(when); s.frame_end = s.frame_start + last * FPS; s.lifetime = life * FPS; s.lifetime_random = .35
    e.particle_systems[0].point_cache.frame_start = 1 - PRE; e.particle_systems[0].point_cache.frame_end = N + 1
    s.emit_from = 'VERT'; s.normal_factor = 0; s.object_align_factor = vel; s.factor_random = rnd; s.render_type = 'OBJECT'; s.instance_object = d; s.particle_size = size; s.size_random = vary; s.drag_factor = drag; s.effector_weights.gravity = gravity
    return e


def burst(at, when, big=1., push=(-1, 1.2), wide=5.5, turn=.15, n=60000, size=.02, haze=.075):
    """A wave breaking on something: fine droplets inside soft mist."""
    p = [(at[0] + wide * (random.random() - .5) * 2 * math.cos(turn), at[1] + wide * (random.random() - .5) * 2 * math.sin(turn), at[2] + random.random() * .6) for _ in range(399)]
    v = lambda k: (push[0] * k, push[1] * k, 11.5 * big ** .5 * k)
    emit(p, when, .45, n, v(1), 4.8 * big ** .5, 3, plain('drop', (.86, .92, .95), .3, 0, .05), size)
    emit(p, when, .45, n // 260, v(.72), 3.3 * big ** .5, 2, soft('mist', (.85, .9, .95), haze), 1.15 * big ** .5, sub=3, drag=.07, vary=.6)


def fire(at, r, when=0, k=1.):
    W = -(PRE - 1) / (N - 1); D = SECS + PRE / FPS + .1
    p = [(at[0] + r * random.uniform(-1, 1), at[1] + r * random.uniform(-1, 1), at[2] + random.random() * r) for _ in range(150)]
    emit(p, W, D, int(2600 * D), (.6, 0, 4.2 * k), 1. * k, .75, soft('flame', (1, .2, .008), .13, 1.5), .15 * k, 0, .02, 3, .8, 3.4)
    emit(p, W, D, int(1300 * D), (.4, 0, 2.9 * k), .6 * k, .5, soft('core', (1, .42, .05), .16, 2.6), .12 * k, 0, .02, 3, .7, 3.)
    emit(p, W, D, int(60 * D), (1.5, .2, 4 * k), 1.8 * k, 2.6, plain('ember', (1, .3, .05), .5, 0, 30), .028 * k, -.05, .02)
    emit(p, W, D, int(22 * D), (1.6, .2, 3.2 * k), .5 * k, 3.4, soft('smoke', (.03, .028, .028), .3), 1.05 * k, 0, .02, 3, .5)
    l = bpy.data.lights.new('fire', 'POINT'); l.color = (1, .36, .1); l.shadow_soft_size = 1; o = bpy.data.objects.new('fire', l); o.location = (at[0], at[1] - r, at[2] + 1); C.objects.link(o)
    for i in range(0, N, 3): l.energy = 5200 * k * k * random.uniform(.7, 1.2); l.keyframe_insert('energy', frame=i + 1)


def cam(p0, p1, t0, t1, lens=26, shake=.0, focus=None, fstop=2.8, ease=True, dry=True, hand=1.):
    c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); C.objects.link(o); sc.camera = o; c.lens = lens; c.clip_end = 4000; c.clip_start = .02
    up = [0] * (N + 1)
    if SEA and dry:
        for f in range(1, N + 1, 5):
            sc.frame_set(f); q = Vector(p0).lerp(Vector(p1), (f - 1) / (N - 1)); up[f] = max(0, max(surf(q.x + i * .5, q.y + j * .7) for i in (-1, 0, 1) for j in (-1, 0, 1, 2)) + 1.0 - q.z)
        up = [max(up[max(0, i - 7):i + 8]) for i in range(N + 1)]; up = [sum(up[max(0, i - 7):i + 8]) / len(up[max(0, i - 7):i + 8]) for i in range(N + 1)]
    for f in range(1, N + 1):
        t = (f - 1) / (N - 1); s = t * t * (3 - 2 * t) * .45 + t * .55 if ease else t; u = f / FPS
        j = Vector([noise.noise((u * 1.1, i * 9.1, 0)) + (shake * noise.noise((u * 11, i * 5.3, 4)) if shake else 0) for i in range(3)]) * .012 * hand * max(1, (Vector(p0) - Vector(t0)).length * .35)
        j.z += up[f]; p = Vector(p0).lerp(Vector(p1), s) + j; q = Vector(t0).lerp(Vector(t1), s) + j * 1.4
        o.location = p; o.rotation_euler = (q - p).to_track_quat('-Z', 'Y').to_euler(); o.keyframe_insert('location', frame=f); o.keyframe_insert('rotation_euler', frame=f)
    if focus:
        c.dof.use_dof = True; c.dof.aperture_fstop = fstop; e = bpy.data.objects.new('focus', None); e.location = focus; C.objects.link(e); c.dof.focus_object = e


def lamp(at, energy, col=(1, .8, .6), size=1.5, to=(0, 0, 0)):
    l = bpy.data.lights.new('l', 'AREA'); l.energy = energy; l.color = col; l.size = size; o = bpy.data.objects.new('l', l); o.location = at; o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler(); C.objects.link(o)


# ---------- people ----------
class Person:
    """One of the crew (blender/people). Feet at `at`, facing -Y when turn is 0. Points are given in the person's own space unless a target object is passed."""
    def __init__(self, who, at=(0, 0, 0), turn=0, parent=None, cap=(.07, .08, .1)):
        with bpy.data.libraries.load(f'{HERE}/people/{who}.blend') as (x, y): y.objects = x.objects
        for o in y.objects: C.objects.link(o)
        self.rig = r = next(o for o in y.objects if o.type == 'ARMATURE'); r.hide_render = True; r.location = at; r.rotation_euler = (0, 0, turn); r.parent = parent; self.pb = r.pose.bones; self.aim = {}
        for b in self.pb: b.rotation_mode = 'QUATERNION'
        for n in ('index', 'middle', 'ring', 'pinky'):      # closed hands
            for k in (1, 2, 3):
                for d in 'lr': self.turn(f'{n}_0{k}_{d}', (0, (1.1 if k < 3 else .7) * (1 if d == 'l' else -1), 0))
        if cap: self.cap(cap)

    def wear(self, c, up=.092, back=-.012, lean=-.14, wide=(.86, 1.06, 1)):
        """Put something on the head, so it turns with it."""
        from mathutils import Matrix
        r = self.rig; h = r.data.bones['head']; c.parent = r; c.parent_type = 'BONE'; c.parent_bone = 'head'; bpy.context.view_layer.update()
        c.matrix_world = r.matrix_world @ Matrix.Translation((0, h.head_local.y + back, h.head_local.z + up)) @ Matrix.Rotation(lean, 4, 'X') @ Matrix.Diagonal((*wide, 1))

    def cap(self, cap):  # knitted
        m = plain('cap', cap, .95); t = m.node_tree; w = nd(t, 'ShaderNodeTexWave'); w.inputs['Scale'].default_value = 28; b = nd(t, 'ShaderNodeBump'); b.inputs['Distance'].default_value = .004; t.links.new(nd(t, 'ShaderNodeTexCoord').outputs['Object'], w.inputs[0]); t.links.new(w.outputs[0], b.inputs['Height']); t.links.new(b.outputs[0], t.nodes['Principled BSDF'].inputs['Normal'])
        c = lathe([(.101, -.005), (.108, .0), (.108, .035), (.1, .04), (.099, .06), (.085, .1), (.055, .128), (.02, .14), (0, .142)], m, 32); self.wear(c)

    def turn(self, bone, rot, frame=None):
        """Turn a bone by x, y, z radians around the person's own axes."""
        from mathutils import Euler
        b = self.pb[bone]; q = self.rig.data.bones[bone].matrix_local.to_quaternion(); b.rotation_quaternion = q.inverted() @ Euler(rot).to_quaternion() @ q
        if frame is not None: b.keyframe_insert('rotation_quaternion', frame=frame)

    def move(self, v, frame=None):
        """Shift the hips."""
        b = self.pb['pelvis']; b.location = self.rig.data.bones['pelvis'].matrix_local.to_quaternion().inverted() @ Vector(v)
        if frame is not None: b.keyframe_insert('location', frame=frame)

    def reach(self, limb, at, bend, frame=None, to=None):
        """limb 'hand_l', 'hand_r', 'foot_l' or 'foot_r' goes to `at`; the elbow or knee points towards `bend`. to: the object `at` is measured from."""
        if limb not in self.aim:
            up, low = (f'upperarm_{limb[-1]}', f'lowerarm_{limb[-1]}') if limb.startswith('hand') else (f'thigh_{limb[-1]}', f'calf_{limb[-1]}'); e, q = (bpy.data.objects.new('aim', None) for _ in 'ab')
            for o in (e, q): C.objects.link(o); o.parent = self.rig
            if to: e.parent = to
            q.location = bend; B = self.rig.data.bones; u, l = B[up], B[low]; k = self.pb[low].constraints.new('IK'); k.target = e; k.pole_target = q; k.chain_count = 2
            ax = u.tail_local - u.head_local; pr = (l.tail_local - u.head_local).cross(Vector(bend) - u.head_local).cross(ax); x = u.matrix_local.to_3x3().col[0]; an = x.angle(pr); k.pole_angle = -an if x.cross(pr).angle(ax) < 1 else an
            self.aim[limb] = e, q
        e, q = self.aim[limb]; e.location = at; q.location = bend
        if frame is not None: e.keyframe_insert('location', frame=frame); q.keyframe_insert('location', frame=frame)

    def stand(self, wide=.14, dip=.03, stride=0):
        self.move((0, 0, -dip))
        bpy.context.view_layer.update()
        for d, s in (('l', 1), ('r', -1)):
            z = self.rig.data.bones[f'foot_{d}'].head_local.z; y = .04 - s * stride; q = self.rig.matrix_world @ Vector((s * wide, y - .07, 0))
            if not self.rig.parent: z += max(-.3, min(.3, ground(q.x, q.y) - q.z))     # each boot on the ground under it
            self.reach(f'foot_{d}', (s * wide, y, z), (s * wide * 1.4, y - 1, .5))
            e = bpy.data.objects.new('sole', None); C.objects.link(e); e.parent = self.rig; e.rotation_mode = 'QUATERNION'; e.rotation_quaternion = self.rig.data.bones[f'foot_{d}'].matrix_local.to_quaternion(); k = self.pb[f'foot_{d}'].constraints.new('COPY_ROTATION'); k.target = e


def crew(at):
    """People standing about their work: (x, y, turn, who), looking up at it."""
    for x, y, tu, who in at: q = Person(who, (x, y, ground(x, y) - .04), tu); q.stand(.18); q.turn('head', (-.4, 0, 0)); q.reach('hand_l', (.24, -.12, .9), (.9, .4, 1.1)); q.reach('hand_r', (-.24, -.12, .9), (-.9, .4, 1.1))


def hull(L, wide, deep, m, floor, gap=.31, low=.55):
    """An open wooden boat, bow towards +X. Returns its empty."""
    e = bpy.data.objects.new('boat', None); C.objects.link(e); prof = lambda x: max(.05, (1 - abs(x / L) ** 2.6)) * wide; ribs = 9; v = []
    for i in range(-12, 13):
        x = i * L / 12
        for j in range(ribs): q = -math.pi / 2 + (j / (ribs - 1) - .5) * 2.9; v.append((x, prof(x) * math.cos(q), deep * math.sin(q) * (.55 + .45 * prof(x) / wide) + .5 + .22 * abs(x / L) ** 2))
    b = mesh('hull', v, [(i * ribs + j, i * ribs + j + 1, (i + 1) * ribs + j + 1, (i + 1) * ribs + j) for i in range(24) for j in range(ribs - 1)], m, True); so = b.modifiers.new('s', 'SOLIDIFY'); so.thickness = .07; b.parent = e
    xs = [i * L / 12 for i in range(-10, 11)]; z = .5 - deep * low - .01; mesh('floor', [(x, q * prof(x) * .95, z) for x in xs for q in (-1, 1)], [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(20)], floor).parent = e
    for k in range(5): box(L * (1.4, 1.15, .7)[abs(k - 2)], wide * (gap - .01), .04, floor, (0, (k - 2) * wide * gap, .5 - deep * low), bevel=.008).parent = e
    return e


# ---------- render ----------
def run(shots):
    r = sc.render; r.engine = 'BLENDER_EEVEE'; r.resolution_x, r.resolution_y, r.resolution_percentage = 1080, 1920, PCT; r.fps = FPS; r.image_settings.file_format = 'JPEG'; r.image_settings.quality = 95; r.use_motion_blur = PCT > 40; r.motion_blur_shutter = .45
    sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .4
    sc.eevee.taa_render_samples = 16 if PCT > 40 else 8; sc.eevee.use_raytracing = True; sc.eevee.use_shadows = True
    sc.frame_start, sc.frame_end = 1, N
    shots[SHOT]()
    os.makedirs(OUT, exist_ok=True); t0 = time.time(); stop = N if ONE is None else round(F(ONE))
    for f in range(1 - PRE, 1): sc.frame_set(f)      # spray and fire build on the frame before
    name = lambda f: f'{OUT}/{SHOT}_{f:04d}.jpg'
    if ONE is None:     # in one go: Blender then keeps the scene on the graphics chip between frames
        have = next((f - 1 for f in range(1, N + 1) if not os.path.exists(name(f))), N)
        if have < N: sc.frame_start = max(1, have); r.use_persistent_data = True; r.filepath = f'{OUT}/{SHOT}_####'; bpy.ops.render.render(animation=True)     # the newest frame is made again, in case it was cut off
    else:
        for f in range(1, stop + 1): sc.frame_set(f)
        r.filepath = name(stop); bpy.ops.render.render(write_still=True)
    print('DONE', SHOT, stop, round(time.time() - t0, 1), flush=True)
