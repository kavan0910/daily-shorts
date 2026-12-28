"""The workshop every engineering video is filmed in: one machine on one bench, cut open. No people, ever.
A scene file starts with `from bench import *`, defines its shots and ends with run(globals()); the room, light and labels come by themselves.
Size: the machine is a big model. The bench top is z = 0, the wall is behind (+Y), the camera is on the -Y side, and the machine fills about x -1..1, z 0..2.2.
Every mechanism is computed from one number (an angle, a depth), never keyed by eye: use drive()."""
import kit, json
from kit import *
from bpy_extras.object_utils import world_to_camera_view

ORANGE, BRASS, STEEL, INK = (.80, .075, .010), (.83, .53, .17), (.62, .64, .67), (.05, .055, .07)
_mats, LABELS = {}, []


# ---------- materials ----------
def mat(name, col=None, rough=.35, metal=0, glow=0):
    if name not in _mats: _mats[name] = plain(name, col, rough, metal, glow)
    return _mats[name]


def brushed(name, col, rough=.28):
    """Metal with a fine grain, so it never looks like plastic."""
    if name in _mats: return _mats[name]
    m, t, p = new(name); _mats[name] = m; L = t.links; p.inputs['Base Color'].default_value = (*col, 1); p.inputs['Metallic'].default_value = 1
    n = nd(t, 'ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 3; n.inputs['Detail'].default_value = 6; c = nd(t, 'ShaderNodeTexCoord'); q = nd(t, 'ShaderNodeMapping'); q.inputs['Scale'].default_value = (1, 14, 14); L.new(c.outputs['Object'], q.inputs[0]); L.new(q.outputs[0], n.inputs[0])
    r = nd(t, 'ShaderNodeMapRange'); r.inputs[3].default_value = rough - .07; r.inputs[4].default_value = rough + .12; L.new(n.outputs[0], r.inputs[0]); L.new(r.outputs[0], p.inputs['Roughness'])
    b = nd(t, 'ShaderNodeBump'); b.inputs['Strength'].default_value = .06; b.inputs['Distance'].default_value = .01; L.new(n.outputs[0], b.inputs['Height']); L.new(b.outputs[0], p.inputs['Normal'])
    return m


brass = lambda: brushed('brass', BRASS, .24)
steel = lambda: brushed('steel', STEEL, .26)
dark = lambda: brushed('dark steel', (.17, .18, .2), .38)
copper = lambda: brushed('copper', (.8, .33, .17), .25)
cutface = lambda: mat('cut face', ORANGE, .5)      # every surface made by the saw: tells the eye 'this was cut open'
rubber = lambda: mat('rubber', (.025, .025, .028), .75)
paint = lambda name, col: mat(name, col, .32)
glass = lambda: _glass()


def _glass():
    if 'glass' not in _mats:
        m, t, p = new('glass'); _mats['glass'] = m; p.inputs['Base Color'].default_value = (.85, .95, 1, 1); p.inputs['Roughness'].default_value = .05; p.inputs['Alpha'].default_value = .16; m.surface_render_method = 'BLENDED'
    return _mats['glass']


# ---------- shapes ----------
def empty(at=(0, 0, 0), parent=None):
    e = bpy.data.objects.new('hold', None); C.objects.link(e); e.location = at; e.parent = parent
    return e


def group(*objs, at=(0, 0, 0)):
    """Put parts under one handle at `at`; they keep their own places relative to it."""
    e = empty(at)
    for o in objs: o.parent = e
    return e


def cyl(r, h, m, at=(0, 0, 0), axis='z', bevel=.008, n=64, hole=0):
    """A turned part centred on `at` along an axis, with softened edges and an optional hole."""
    b = min(bevel, h / 3, r / 3); z = h / 2
    p = [(hole, -z), (r - b, -z), (r - b * .3, -z + b * .3), (r, -z + b), (r, z - b), (r - b * .3, z - b * .3), (r - b, z), (hole, z)] + ([(hole, -z)] if hole else [])
    o = flat(lathe(p, m, n, at, False)); aim(o, axis)
    return o


def flat(o, angle=35):
    """Smooth round sides, crisp corners."""
    o.data.shade_smooth(); o.data.set_sharp_from_angle(angle=math.radians(angle))
    return o


def aim(o, axis):
    o.rotation_euler = {'z': (0, 0, 0), 'x': (0, math.pi / 2, 0), 'y': (-math.pi / 2, 0, 0)}[axis]


def plate(pts, thick, m, at=(0, 0, 0), bevel=.006, face='y'):
    """A flat part cut from an outline [(a, b), ...]: face 'y' stands up facing the camera (a = x, b = z), 'z' lies down (a = x, b = y), 'x' faces sideways (a = y, b = z)."""
    n = len(pts); h = thick / 2; put = {'y': lambda a, b, c: (a, c, b), 'z': lambda a, b, c: (a, b, c), 'x': lambda a, b, c: (c, a, b)}[face]
    v = [put(a, b, c) for c in (-h, h) for a, b in pts]
    o = mesh('plate', v, [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)], m); o.location = at; clean(o)
    if bevel: _soft(o, bevel)
    return flat(o)


def _soft(o, w):
    b = o.modifiers.new('b', 'BEVEL'); b.width = w; b.segments = 2; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(40); b.harden_normals = True      # big faces stay dead flat


def clean(o):
    """Faces all pointing out."""
    import bmesh
    b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.recalc_face_normals(b, faces=b.faces); bmesh.ops.triangulate(b, faces=[f for f in b.faces if len(f.verts) > 8], ngon_method='EAR_CLIP'); b.to_mesh(o.data); b.free()


def arc(r, a0, a1, n=24, c=(0, 0)):
    """Outline points on a circle, degrees."""
    return [(c[0] + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)), c[1] + r * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]


def cut(o, *tools, bevel=.004):
    """Saw the tools (closed shapes) out of o. The new faces take each tool's material, so give a saw block cutface(). The tools vanish."""
    bpy.context.view_layer.update()
    for q in (o, *tools): clean(q)
    for q in tools:
        k = o.modifiers.new('cut', 'BOOLEAN'); k.operation = 'DIFFERENCE'; k.solver = 'EXACT'; k.object = q; k.material_mode = 'TRANSFER'
    d = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(d)); o.modifiers.clear(); o.data = me
    for q in tools: bpy.data.objects.remove(q)
    if bevel: _soft(o, bevel)
    return flat(o)


def tube(pts, r, m, res=12, closed=False):
    """A round wire, pipe or hose through the points."""
    c = bpy.data.curves.new('tube', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 5; c.use_fill_caps = True; s = c.splines.new('NURBS' if len(pts) > 3 and res else 'POLY'); s.points.add(len(pts) - 1); s.use_cyclic_u = closed
    for p, q in zip(s.points, pts): p.co = (*q, 1)
    if s.type == 'NURBS': s.order_u = 3; s.use_endpoint_u = True; s.resolution_u = res
    c.materials.append(m); o = bpy.data.objects.new('tube', c); C.objects.link(o)
    return o


def spring(r, h, m, turns=7, wire=.012, at=(0, 0, 0)):
    """A coil standing on `at`, h tall. squeeze(o, new height) presses it."""
    n = turns * 16; o = tube([(r * math.cos(i / 16 * 2 * math.pi), r * math.sin(i / 16 * 2 * math.pi), h * i / n) for i in range(n + 1)], wire, m, 2); o.location = at; o['h'] = h
    return o


def squeeze(o, h): o.scale = (1, 1, h / o['h'])


def gear(teeth, r, thick, m, at=(0, 0, 0), axis='z', hole=0, spokes=0):
    """A spur gear; r is the pitch radius. Two gears mesh when teeth / r is equal, r1 + r2 apart: turn the second by -teeth1 / teeth2, half a tooth on."""
    q = 2 * math.pi / teeth; k = r / teeth * 2; pts = []
    for i in range(teeth):
        for a, d in ((-.36, -1.15), (-.27, -.4), (-.2, .4), (-.11, 1), (.11, 1), (.2, .4), (.27, -.4), (.36, -1.15)): pts.append(((r + d * k) * math.cos((i + a) * q), (r + d * k) * math.sin((i + a) * q)))
    o = plate(pts, thick, m, bevel=min(.006, k * .15), face='z'); cuts = [cyl(hole, thick * 3, m, bevel=0)] if hole else []
    for i in range(spokes): a = 2 * math.pi * i / spokes; cuts.append(cyl(r * .2, thick * 3, m, (r * .56 * math.cos(a), r * .56 * math.sin(a), 0), bevel=0))
    if cuts: cut(o, *cuts)
    o.location = at; aim(o, axis)
    return o


def screw(at, m=None, r=.04, axis='y'):
    """A round-headed screw seen from the camera side."""
    o = cut(cyl(r, r * .7, m or steel(), bevel=r * .25), box(r * 2.4, r * .3, r * .5, dark(), (0, 0, r * .35), bevel=0), bevel=0); g = group(o, at=at); o.rotation_euler = {'y': (math.pi / 2, 0, 0), 'z': (0, 0, 0), 'x': (0, math.pi / 2, 0)}[axis]
    return g


# ---------- movement ----------
def ease(t, a, b):
    """0 before a, 1 after b (seconds), soft at both ends."""
    x = min(1, max(0, (t - a) / max(b - a, 1e-6)))
    return x * x * x * (x * (6 * x - 15) + 10)


def snap(t, a, d=.35):
    """0 to 1 from second a with a small overshoot: a part clicking home, a pin springing back."""
    x = max(0, t - a) / d
    return 1 - math.exp(-5.5 * x) * math.cos(7.5 * x) if x > 0 else 0


def drive(fn, *objs):
    """fn(t) with t in seconds sets every place and angle of the listed objects; it is recorded for every frame."""
    for f in range(1, N + 1):
        fn((f - 1) / FPS)
        for o in objs:
            for p in ('location', 'rotation_euler', 'scale'): o.keyframe_insert(p, frame=f)


def fit(o, t, way=(0, 0, 1.2), dur=.7, turn=(0, 0, 0)):
    """Assembly only: a part glides in along `way` from second t, slows down and seats. It is out of sight before."""
    p, r = Vector(o.location), Vector(o.rotation_euler); show(o, t)
    for f in range(1, N + 1):
        k = 1 - ease((f - 1) / FPS, t, t + dur); o.location = p + Vector(way) * k; o.rotation_euler = r + Vector(turn) * k
        for q in ('location', 'rotation_euler'): o.keyframe_insert(q, frame=f)


def show(o, t0, t1=None):
    """In the picture from second t0 (to t1), with everything under it."""
    for q in [o, *o.children_recursive]:
        for t, h in [(0, t0 > 0), (t0, False)] + ([(t1, True)] if t1 is not None else []): q.hide_render = h; q.keyframe_insert('hide_render', frame=max(1, 1 + round(t * FPS)))


def view(*stops, lens=50, focus=None, blur=5.6):
    """One smooth camera move through stops (second, camera place, looked-at place), with a slow breath of drift. The machine belongs in the lower two thirds: the top third is for the words."""
    c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); C.objects.link(o); sc.camera = o; c.lens = lens; c.clip_start = .02; at = lambda i, k: Vector(stops[i][k])
    for f in range(1, N + 1):
        t = (f - 1) / FPS; i = max([0] + [n for n, s in enumerate(stops) if s[0] <= t]); j = min(i + 1, len(stops) - 1); k = ease(t, stops[i][0], stops[j][0]) if j > i else 0
        p, q = at(i, 1).lerp(at(j, 1), k), at(i, 2).lerp(at(j, 2), k); p += Vector((math.sin(t * .5), 0, math.sin(t * .37 + 1))) * .022 * (p - q).length
        o.location = p; o.rotation_euler = (q - p).to_track_quat('-Z', 'Y').to_euler(); c.dof.focus_distance = (Vector(focus) - p).length if focus else (q - p).length
        o.keyframe_insert('location', frame=f); o.keyframe_insert('rotation_euler', frame=f); c.dof.keyframe_insert('focus_distance', frame=f)
    c.dof.use_dof = True; c.dof.aperture_fstop = blur


def label(text, target, at, t0=.2, t1=None, gold=True, offset=(0, 0, 0)):
    """A short name with a thin line to a moving part. at: where the text sits on the 1080x1920 picture; it stays there while the line follows the part."""
    LABELS.append((text.upper(), target, at, t0, SECS if t1 is None else t1, gold, Vector(offset)))


def spark(at, r, t0, t1, parent=None):
    """A soft glow, e.g. to mark the point that matters."""
    l = bpy.data.lights.new('spark', 'POINT'); l.color = (1, .55, .18); l.shadow_soft_size = r; o = bpy.data.objects.new('spark', l); o.location = at; o.parent = parent; C.objects.link(o)
    for f in range(1, N + 1): t = (f - 1) / FPS; l.energy = 60 * r * ease(t, t0, t0 + .15) * (1 - ease(t, t1 - .3, t1)); l.keyframe_insert('energy', frame=f)
    return o


def flash(o, a, b, col=(.9, .01, .01)):
    """The part in the way pulses red from second a to b."""
    q = o.copy(); q.data = o.data.copy(); q.data.materials.clear(); q.data.materials.append(mat('stop', col, .4, 0, .5)); C.objects.link(q); q.animation_data_clear(); q.parent = o; q.matrix_parent_inverse.identity(); q.location = q.rotation_euler = (0, 0, 0); q.scale = (1.012,) * 3
    for f in range(1, N + 1): t = (f - 1) / FPS; q.hide_render = not (a < t < b and (t - a) % .5 < .3); q.keyframe_insert('hide_render', frame=f)
    return q


# ---------- what flows ----------
def dots(n, space, m, r=.014, speed=.5, seed=1):
    """Air, fuel, steam, electrons or heat as drifting dots that never leave their space. space(t) gives the two corners ((x0, y0, z0), (x1, y1, z1)) at second t: move a corner with the piston and they are squeezed."""
    rnd = random.Random(seed); base = lathe([(0, -r), (r * .7, -r * .7), (r, 0), (r * .7, r * .7), (0, r)], m, 10); mine = [base]
    for _ in range(n - 1): o = bpy.data.objects.new('dot', base.data); C.objects.link(o); mine.append(o)
    q = [[(rnd.random(), rnd.uniform(.4, 1) * speed * rnd.choice((-1, 1))) for _ in 'xyz'] for _ in mine]; wrap = lambda u: 1 - abs((u % 2) - 1)      # they bounce off the walls
    def go(t):
        a, b = space(t)
        for o, s in zip(mine, q): o.location = [lo + r + (hi - lo - 2 * r) * wrap(p + v * t) for lo, hi, (p, v) in zip(a, b, s)]
    drive(go, *mine)
    return mine


def flow(path, n, m, speed=.6, r=.016, t0=0):
    """Dots that run along the points of a pipe or wire, evenly spaced, from second t0 on."""
    P = [Vector(p) for p in path]; L = [0]
    for a, b in zip(P, P[1:]): L.append(L[-1] + (b - a).length)
    base = lathe([(0, -r), (r * .7, -r * .7), (r, 0), (r * .7, r * .7), (0, r)], m, 10); mine = [base]
    for _ in range(n - 1): o = bpy.data.objects.new('dot', base.data); C.objects.link(o); mine.append(o)
    def go(t):
        for i, o in enumerate(mine):
            d = (i / n * L[-1] + max(0, t - t0) * speed) % L[-1]; k = max(j for j in range(len(L) - 1) if L[j] <= d); o.location = P[k].lerp(P[k + 1], (d - L[k]) / (L[k + 1] - L[k]))
    drive(go, *mine)
    return mine


def liquid(name='water', col=(.10, .42, .75)):
    """Clear water or oil for a solid shape: make the shape of the liquid (box, cyl, plate) and set its level by scale or place with drive()."""
    if name not in _mats: m, t, p = new(name); _mats[name] = m; p.inputs['Base Color'].default_value = (*col, 1); p.inputs['Roughness'].default_value = .06; p.inputs['Alpha'].default_value = .62; m.surface_render_method = 'BLENDED'
    return _mats[name]


def heat(name, k, cold=(.35, .36, .38), hot=(1, .16, .02), power=2):
    """A metal that starts to glow: k(t) from 0 (cold) to 1 (red hot) at second t."""
    m, t, p = new(name); p.inputs['Metallic'].default_value = .8; p.inputs['Roughness'].default_value = .35; p.inputs['Emission Color'].default_value = (*hot, 1); p.inputs['Base Color'].default_value = (*cold, 1)
    for f in range(1, N + 1): s = p.inputs['Emission Strength']; s.default_value = power * k((f - 1) / FPS); s.keyframe_insert('default_value', frame=f)
    return m


def arrow(pts, m=None, r=.018, t0=0, t1=None):
    """A bold yellow arrow through the points, showing which way something is pushed or turns."""
    m = m or mat('line', (1, .78, .12), .4, 0, 4); a, b = Vector(pts[-2]), Vector(pts[-1]); d = (b - a).normalized(); o = tube([*pts[:-1], b], r, m); h = lathe([(0, 0), (r * 3, 0), (0, r * 6)], m, 24, b); h.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); g = group(o, h); show(g, t0, t1)
    return g


# ---------- the room ----------
def room():
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; t = w.node_tree; L = t.links; b = t.nodes['Background']; e = nd(t, 'ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(A + 'h/studio_small_09.hdr'); g = nd(t, 'ShaderNodeMapping'); q = nd(t, 'ShaderNodeTexCoord')
    L.new(q.outputs['Generated'], g.inputs[0]); L.new(g.outputs[0], e.inputs[0]); L.new(e.outputs[0], b.inputs[0]); g.inputs['Rotation'].default_value = (0, 0, 2.2); b.inputs[1].default_value = .55
    wall = lambda n, c: mat(n, c, .7)
    box(14, .1, 6, wall('wall', (.028, .055, .165)), (0, 2.35, 2.9), bevel=0); box(14, .12, 1.7, wall('panel', (.012, .024, .085)), (0, 2.33, .1), bevel=0); box(14, .16, .09, wall('rail', (.80, .74, .64)), (0, 2.28, .98), bevel=.02)
    m = tex('rough_wood', 2.6, (1.2, .84, .55), .004, vary=.08)
    for i in range(5): box(9, .69, .14, m, (0, -1.02 + i * .7, -.09), bevel=.012)
    box(9, .05, .07, m, (0, -1.4, -.2), bevel=.01); front = wall('drawer', (.045, .075, .20))
    for i in range(-3, 4): box(1.22, .06, .72, front, (i * 1.27, -1.3, -.64), bevel=.02); box(1.22, .06, 1.2, front, (i * 1.27, -1.3, -1.64), bevel=.02); tube([(i * 1.27 - .17, -1.33, -.5), (i * 1.27 - .17, -1.4, -.5), (i * 1.27 + .17, -1.4, -.5), (i * 1.27 + .17, -1.33, -.5)], .016, brass(), 0)
    box(9, 3.2, 3, front, (0, .35, -1.75), bevel=0); box(3.3, 1.9, .02, mat('mat', (.018, .022, .035), .8), (0, -.1, -.01), bevel=.008)
    lamp((-3.2, -3.6, 4.6), 420, (1, .93, .84), 1.5, (0, 0, .8)); lamp((3.6, -2.8, 2.2), 70, (.65, .78, 1), 2.4, (0, 0, .8)); l = bpy.data.lights.new('rim', 'SPOT'); l.energy = 130; l.color = (1, .82, .62); l.spot_size = .9; l.spot_blend = 1; l.shadow_soft_size = .5; o = bpy.data.objects.new('rim', l); o.location = (2.2, 1.9, 4.2); o.rotation_euler = (Vector((0, 0, 1)) - o.location).to_track_quat('-Z', 'Y').to_euler(); C.objects.link(o)
    sc.view_settings.view_transform = 'Khronos PBR Neutral'; sc.view_settings.look = 'None'; sc.view_settings.exposure = .3; sc.eevee.taa_render_samples = 24 if PCT > 40 else 8


def _tracks():
    """Where each label's part is in the picture, for every frame. render.py draws them, so the letters stay sharp."""
    out = []
    for text, o, at, t0, t1, gold, off in LABELS:
        path = []
        for f in range(1 + round(t0 * FPS), min(N, 1 + round(t1 * FPS)) + 1):
            sc.frame_set(f); d = bpy.context.evaluated_depsgraph_get(); p = world_to_camera_view(sc, sc.camera, o.evaluated_get(d).matrix_world @ off); path.append((round(p.x * 1080), round((1 - p.y) * 1920)))
        out.append({'text': text, 'at': at, 'start': round(t0 * FPS) / FPS, 'gold': gold, 'path': path})
    os.makedirs(OUT, exist_ok=True); json.dump(out, open(f'{OUT}/{SHOT}_labels.json', 'w'))


def run(shots):
    make = shots[SHOT]
    def shot(): room(); make(); _tracks()
    kit.PRE = 0; kit.run({**shots, SHOT: shot})
