"""How a lock knows its key: a sliding bolt, a pin that blocks it, the pin sawn in two, then five of them. The finished video that new ones learn from."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bench import *

ZC, R, LEN = 1.05, .30, 1.7      # height of the cylinder's axis, its radius (the line where it can turn), its length
PINS = [-.56, -.28, 0, .28, .56]
CUTS = [.02, .10, -.05, .07, -.02]      # how high the key lifts each pin, from the axis
REST = -.13      # where a pin lands when there is no key
PR, TOP = .068, 1.12      # pin radius, top of the housing above the axis
DRIVER = .30


def key_top(x, cuts=CUTS):
    """Height of the key's edge at x, measured along the key when it is fully in. The tip is at the right end."""
    if x > .80: return -9
    best = .15
    for p, h in zip(PINS, cuts): best = min(best, h + max(0, abs(x - p) - .035) * 1.15)
    return min(best, .15 - max(0, x - .60) * 1.75)      # the nose slopes down, so it can slip under the pins


def key(cuts=CUTS, m=None):
    """The key as seen from the side, on its own handle. Slide it with location.x: 0 is fully in."""
    n = 170; xs = [-.98 + 1.78 * i / n for i in range(n + 1)]; edge = [(x, key_top(x, cuts)) for x in xs]
    blade = plate([(-.98, -.21), (.70, -.21), (.80, -.19)] + edge[::-1], .062, m or brass(), bevel=.004)
    bow = plate(arc(.36, 0, 360, 48, (-1.32, -.03))[:-1], .075, m or brass(), bevel=.014); cut(bow, cyl(.12, .3, m or brass(), (-1.45, 0, -.03), 'y', 0)); neck = box(.24, .085, .30, m or brass(), (-1.02, 0, -.04), bevel=.012); groove = box(1.5, .066, .022, dark(), (-.12, 0, -.13), bevel=0)
    g = group(blade, bow, neck, groove, at=(0, 0, ZC)); g['blade'] = blade.name
    return g


def housing(pins=PINS, opened=True, length=LEN, below=0):
    """The block that never moves: round below, a tower above for the pins and springs."""
    L = length; o = plate(arc(.46, 180, 360, 40) + [(.46, .10), (.27, .36), (.27, TOP), (-.27, TOP), (-.27, .36), (-.46, .10)], L, dark(), (0, 0, ZC), bevel=0, face='x')
    saw = [cyl(R + .004, L * 1.2, steel(), (0, 0, ZC), 'x', 0, 96)] + [cyl(PR + .006, 1.0, steel(), (x, 0, ZC + R + .33), 'z', 0) for x in pins]
    if opened: saw.append(box(L * 1.2, 1, 3, cutface(), (0, -.5, ZC), bevel=0))
    o = cut(o, *saw)
    return cut(o, *[cyl(below, .37, steel(), (x, .001, ZC - .415), 'z', 0, 24) for x in pins]) if below else o      # holes from underneath


def plug(pins=PINS, opened=True, below=0):
    """The part that turns: solid, with a slot for the key and a hole above it for each pin."""
    o = cyl(R - .003, LEN + .06, mat('plug', (.90, .60, .20), .27, 1), (0, 0, 0), 'x', .008, 96); saw = [box(3, .075, .43, steel(), (0, 0, -.035), bevel=0)] + [cyl(PR + .004, .6, steel(), (x, 0, REST + .3 + .03), 'z', 0) for x in pins] + [cyl(below, .26, steel(), (x, .001, -.29), 'z', 0, 24) for x in pins if below]
    bpy.context.view_layer.update()
    if opened: saw.insert(0, box(3, 1, 1, mat('plug cut', (1, .42, .06), .45), (0, -.5, 0), bevel=0))
    return cut(o, *saw)


def low_pin(h):
    """The half that touches the key; its length makes the cut land on the line. Its tip is at the origin."""
    L = R - h
    return lathe([(0, 0), (.022, 0), (PR, .055), (PR, L - .008), (PR - .008, L), (0, L)], brass(), 40)


def top_pin(): return cyl(PR, DRIVER, steel(), bevel=.01)


def lift(x, s, cuts=CUTS):
    """How high the tip of the pin at x sits when the key is s short of fully in: the highest bit of key under its narrow foot."""
    return max(REST, max(key_top(x + s + d, cuts) - max(0, abs(d) - .022) * .9 for d in (-.05, -.022, 0, .022, .05)))


def lock(pins=PINS, cuts=CUTS, opened=True, caps=True, below=0, legs=.6):
    """Everything, on a stand. Returns handles; put it in a state with set_lock()."""
    g = {}; g['body'] = housing(pins, opened, below=below); g['turn'] = empty((0, 0, ZC)); p = plug(pins, opened, below); p.parent = g['turn']; g['plug'] = p
    g['low'] = [low_pin(h) for h in cuts]; g['top'] = [top_pin() for _ in pins]; g['spring'] = [spring(PR * .72, .42, steel(), 7, .0105) for _ in pins]; g['pins'], g['cuts'] = pins, cuts
    for o in g['low']: o.parent = g['turn']
    if caps: g['cap'] = box(LEN, .54, .05, steel(), (0, 0, ZC + TOP + .02), bevel=.01)
    for x in (-legs, legs): box(.12, .30, ZC - .44, dark(), (x, .12, (ZC - .44) / 2), bevel=.01); box(.34, .62, .05, dark(), (x, .08, .03), bevel=.012)
    return g


def set_lock(g, s=9, turn=0, press=None, key=None, cuts=None):
    """s: how far the key still has to go (9 = no key). turn: radians, only when every cut is on the line. press: heights of the pin tips, instead of a key."""
    g['turn'].rotation_euler = (turn, 0, 0)
    for i, x in enumerate(g['pins']):
        h = press[i] if press else lift(x, s, cuts or g['cuts']); g['low'][i].location = (x, 0, h); z = h + (R - g['cuts'][i])
        if turn: z = R
        g['top'][i].location = (x, 0, ZC + z + DRIVER / 2); a = ZC + z + DRIVER; g['spring'][i].location = (x, 0, a); squeeze(g['spring'][i], ZC + TOP - a)
    if key: key.location = (-s, 0, ZC); key.rotation_euler = (turn, 0, 0)


moving = lambda g, *more: [g['turn'], *g['low'], *g['top'], *g['spring'], *more]


def line(z, x0=-.95, x1=.95, t0=0, t1=None):
    """The edge every cut must meet, as a thin glowing line in front of the machine."""
    o = tube([(x0, -.075, z), (x1, -.075, z)], .007, mat('line', (1, .78, .12), .4, 0, 6), 0); show(o, t0, t1)
    return o


def flat_stick(m, at=0):
    """A thin strip whose raised tip reaches the pin at x = at. Its top is at z = 0 of its own space."""
    return plate([(at - 2.6, -.10), (at + .09, -.10), (at + .07, -.012), (at + .04, 0), (at - .04, 0), (at - .09, -.05), (at - 2.6, -.05)], .05, m, bevel=.004)


jam = lambda t, a, b: .05 * abs(math.sin((t - a) * 9)) if a < t < b else 0      # rattling against the pin: only the play in the hole


# ---------- the small door ----------
ZB, BAR, PX = 1.02, .085, .08      # height of the bar, its radius, where the pin goes through


def door():
    """A little door in half a frame, with a bar lock cut open in front. hinge turns it; bar.location.x: 0 shut, -.52 open; pin.location.z: 0 down, .17 up."""
    wood = paint('door', (.86, .80, .68)); post = paint('post', (.05, .16, .42)); g = {'hinge': empty((-1.12, .25, 0))}; put = lambda o: (setattr(o, 'parent', g['hinge']), setattr(o, 'location', Vector(o.location) - Vector((-1.12, .25, 0))))[0]
    put(box(1.50, .10, 1.86, wood, (-.36, .25, 1.0), bevel=.015)); [put(box(1.16, .03, .52, paint('inset', (.74, .67, .54)), (-.36, .195, z), bevel=.02)) for z in (.42, 1.62)]
    for z in (.4, 1.6): cyl(.035, .2, brass(), (-1.14, .19, z))
    box(.34, .20, 2.06, post, (.60, .25, 1.03), bevel=.015); box(.14, .20, 2.06, post, (-1.22, .25, 1.03), bevel=.015); box(2.02, .20, .14, post, (-.27, .25, 2.05), bevel=.015); box(2.1, .5, .05, post, (-.27, .25, .025), bevel=.01)
    saw = lambda x: box(1, 1, 3, cutface(), (x, -.5, ZB), bevel=0); bore = lambda x: cyl(BAR + .005, 1, steel(), (x, 0, ZB), 'x', 0)
    put(cut(box(.26, .34, .34, dark(), (-.66, .03, ZB), bevel=0), saw(-.66), bore(-.66))); cut(box(.28, .34, .34, dark(), (.60, .03, ZB), bevel=0), saw(.6), bore(.6))
    put(cut(box(.34, .34, .86, dark(), (PX, .03, ZB + .26), bevel=0), saw(PX), bore(PX), cyl(.105, .36, steel(), (PX, 0, ZB + .31), bevel=0), cyl(.049, 1, steel(), (PX, 0, ZB + .6), bevel=0), box(.3, .07, .10, steel(), (PX - .2, 0, ZB + .15), bevel=0)))
    b = cut(cyl(BAR, 1.28, steel(), (.14, 0, ZB), 'x', .012), cyl(.062, .4, dark(), (PX, 0, ZB), bevel=0), box(.30, 1, 1, cutface(), (PX, -.5, ZB), bevel=0)); g['bar'] = empty((1.12, -.25, 0), g['hinge']); b.parent = g['bar']; knob = cyl(.04, .16, brass(), (-.36, -.15, ZB), 'y', .012); knob.parent = g['bar']
    p = cyl(.045, .74, brass(), (0, 0, .37), bevel=.012); c = cyl(.092, .045, brass(), (0, 0, .235), bevel=.01); g['pin'] = group(p, c); g['pin'].parent = g['hinge']; g['p0'] = Vector((PX + 1.12, -.25, ZB - .06)); g['pin'].location = g['p0']
    return g


def set_door(g, bar=0, pin=0, swing=0):
    g['bar'].location.x = 1.12 + bar; g['pin'].location = g['p0'] + Vector((0, 0, pin)); g['hinge'].rotation_euler = (0, 0, swing)


def rod(kind):
    """What lifts the pin: a wooden stick, or somebody else's pencil. Its tip is at the origin, the rest goes left."""
    if kind == 'pencil': return group(cyl(.026, 1.3, paint('pencil', (1, .62, .04)), (-.75, 0, 0), 'x', .002, 6), aimed(lathe([(.026, 0), (.007, .08), (0, .1)], mat('tip', (.85, .62, .4), .6), 12)), cyl(.028, .08, steel(), (-1.42, 0, 0), 'x'), cyl(.027, .09, paint('eraser', (.95, .35, .38)), (-1.5, 0, 0), 'x', .01))
    return group(cyl(.024, 1.5, tex('rough_wood', .5, (1.5, 1.1, .75), .004), (-.75, 0, 0), 'x', .008, 10))


def aimed(o): aim(o, 'x'); o.location = (-.1, 0, 0); return o


# ---------- the story ----------
def a01():      # how does a lock know it's your key?
    g = lock(); k = key(); drive(lambda t: set_lock(g, 1.25 * (1 - ease(t, -.5, 1.55)), key=k), *moving(g, k))
    view((0, (-0.86, -4.64, 1.69), (-0.08, 0, 1.56)), (1.9, (-0.17, -4.06, 1.64), (0, 0, 1.54)), lens=46)


def a02():      # no battery, no memory, just metal
    g = lock(); k = key(); drive(lambda t: set_lock(g, 0, 1.25 * (ease(t, .1, 1.0) - ease(t, 1.4, 2.3)), key=k), *moving(g, k))
    view((0, (2.21, -4.99, 2.04), (-0.05, 0, 1.42)), (2.4, (-1.14, -6.03, 1.84), (-0.12, 0, 1.42)), lens=46)


def a03():      # so let's build one: it comes apart, top first
    g = lock(); up = lambda t, a: 3.2 * ease(t, a, a + 1.1)
    def go(t):
        set_lock(g, 9); g['cap'].location.z = ZC + TOP + .02 + up(t, .1)
        for i in range(5):
            for n, k in (('spring', .25), ('top', .38), ('low', .52)): g[n][i].location.z += up(t, k + i * .06)
        g['turn'].location.x = 3.6 * ease(t, 1.1, 2.2)
    drive(go, *moving(g, g['cap'])); view((0, (-0.58, -5.1, 1.84), (0, 0, 1.42)), (2.5, (0.12, -5.6, 1.9), (0, 0, 1.42)), lens=46)


def b01():      # a metal bar slides into the frame, and the door stays shut
    g = door(); g['pin'].hide_render = True; [setattr(o, 'hide_render', True) for o in g['pin'].children]
    drive(lambda t: set_door(g, -.52 * (1 - ease(t, 1.7, 2.6)), swing=.75 * (1 - ease(t, .1, 1.5)) + .012 * math.sin(t * 24) * (3.6 < t < 4.3)), g['hinge'], g['bar'])
    label('Bar', g['bar'], (170, 1330), 1.3, 4.4, offset=(-.35, 0, ZB)); label('Frame', empty((.62, .1, 1.6)), (960, 800), 2.5, 4.4, False)
    view((0, (-1.01, -6.5, 2.0), (-0.28, 0, 1.36)), (3.2, (0.42, -5.6, 1.66), (-0.2, 0, 1.38)), lens=46)


def b02():      # but anyone can slide it back
    g = door(); [setattr(o, 'hide_render', True) for o in g['pin'].children]
    drive(lambda t: set_door(g, -.52 * ease(t, .3, 1.2), swing=.95 * ease(t, 1.2, 2.3)), g['hinge'], g['bar'])
    view((0, (0.42, -5.6, 1.66), (-0.2, 0, 1.38)), (2.4, (-0.66, -6.3, 1.86), (-0.28, 0, 1.36)), lens=46)


def c01():      # so drop a pin through the bar
    g = door(); drop = lambda t: 1.3 * max(0, 1 - (max(0, t - .25) / .52) ** 2) if t < .77 else .02 * abs(math.sin((t - .77) * 14)) * math.exp(-(t - .77) * 7)
    drive(lambda t: set_door(g, 0, drop(t)), g['pin']); label('Pin', g['pin'], (900, 760), .8, offset=(0, 0, .6))
    view((0, (0.34, -4.52, 1.85), (0.05, 0, 1.62)), (1.7, (0.22, -3.71, 1.65), (0.08, 0, 1.48)), lens=46)


def c02():      # now it can't move, not even for you
    g = door(); drive(lambda t: set_door(g, .016 * math.sin(t * 17) * (.2 < t < 1.1 or 1.5 < t < 2.4), 0), g['bar']); [flash(o, .2, 1.1) for o in g['pin'].children]; [flash(o, 1.5, 2.4) for o in g['pin'].children]
    view((0, (0.22, -3.71, 1.65), (0.08, 0, 1.48)), (2.8, (-0.42, -3.13, 1.55), (0.06, 0, 1.4)), lens=46)


def _lift(kind, a, back):
    g = door(); s = rod(kind); s.parent = g['hinge']; X = PX + 1.12; h = lambda t: .17 * ease(t, a + .65, a + 1.25)
    def go(t):
        u = ease(t, a, a + .6); w = ease(t, a + 1.35, a + 2.0); set_door(g, -.52 * w, h(t), back * ease(t, a + 2.0, a + 2.9)); s.location = (X - 1.3 * (1 - u) - .02, -.25, ZB + .128 + h(t)); s.rotation_euler = (0, 0, 0)
    drive(go, g['hinge'], g['bar'], g['pin'], s)
    return g, s


def d01():      # leave a slot, lift the pin with a stick, it opens
    g, s = _lift('stick', .7, .5); label('Slot', empty((PX - .17, 0, ZB + .16)), (120, 800), .1, 1.9); view((0, (-0.4, -3.36, 1.6), (-0.05, 0, 1.45)), (2.2, (-0.32, -4.18, 1.7), (-0.15, 0, 1.45)), (4.4, (-0.55, -6.26, 1.8), (-0.2, 0, 1.38)), lens=46)


def d02():      # for you, and for anybody with a stick
    g, s = _lift('pencil', .15, .7); view((0, (-0.56, -4.29, 1.75), (-0.15, 0, 1.45)), (2.8, (-0.32, -6.03, 1.8), (-0.2, 0, 1.38)), lens=46)


def e01():      # cut the pin in two: one whole pin until the blade is through, then two halves, and the upper one turns to steel
    H = 1.24; whole = cyl(.17, H, brass(), (0, 0, .28 + H / 2), bevel=.03); lo = cyl(.17, .635, brass(), (0, 0, .28 + .3175), bevel=.012); m, tr, p = new('turning'); up = cyl(.17, .595, m, (0, 0, .925 + .2975), bevel=.012); cyl(.24, .28, dark(), (0, 0, .14), bevel=.02)
    p.inputs['Metallic'].default_value = 1; p.inputs['Roughness'].default_value = .24; a, b = BRASS, STEEL
    for f in range(1, N + 1): k = ease((f - 1) / FPS, 1.95, 2.4); q = p.inputs['Base Color']; q.default_value = (*[u + (v - u) * k for u, v in zip(a, b)], 1); q.keyframe_insert('default_value', frame=f)
    blade = gear(56, .58, .012, steel()); foot = box(.34, .4, .06, dark(), (0, 0, -.89), bevel=.01); w = group(blade, cyl(.05, .84, dark(), (0, 0, -.45)), cyl(.09, .05, dark(), (0, 0, .02)), foot); X = lambda t: 1.75 - .98 * ease(t, 0, .75) - .33 * ease(t, .75, 1.65) + 1.9 * ease(t, 1.75, 2.5)
    show(whole, 0, 1.65); show(lo, 1.65); show(up, 1.65)
    def go(t): w.location = (X(t), 0, .92); blade.rotation_euler = (0, 0, -t * 14); up.location = (.09 * ease(t, 1.9, 2.3), 0, .925 + .2975)
    drive(go, w, blade, up); label('Top half', up, (980, 820), 2.1, gold=False); label('Bottom half', lo, (980, 1240), 2.1)
    view((0, (-0.7, -4.9, 1.75), (.12, 0, 1.12)), (2.9, (0.23, -4.3, 1.6), (0.05, 0, 1.08)), lens=46)


ONEPIN = dict(pins=[0], cuts=[.06])


def e05():      # swap the bar for a cylinder that turns
    g = lock(**ONEPIN); fall = lambda t, a: 2.4 * (1 - ease(t, a, a + .6))
    def go(t):
        set_lock(g, 9); g['turn'].location.x = -3.4 * (1 - ease(t, 0, .9)); g['turn'].rotation_euler.x = 2 * math.pi * ease(t, .9, 1.7)
        for n, a in (('low', 1.55), ('top', 1.65), ('spring', 1.75)): g[n][0].location.z += fall(t, a)
        g['cap'].location.z = ZC + TOP + .02 + fall(t, 1.95)
    drive(go, *moving(g, g['cap'])); g['low'][0].parent = None; g['low'][0].location = (0, 0, 0)
    def low(t): g['low'][0].location = (0, 0, ZC + REST + fall(t, 1.55))
    drive(low, g['low'][0]); label('Cylinder', g['turn'], (190, 1330), .5, offset=(-.6, 0, .2)); view((0, (-1.62, -6.5, 1.94), (0, 0, 1.44)), (2.6, (-0.35, -5.1, 1.74), (0, 0, 1.49)), lens=46)


def _try(h0, h1, a, turn, cam0, cam1, end, text):
    """One go at the single pin: the strip lifts it from h0 to h1, then the cylinder tries to turn at second a."""
    g = lock(**ONEPIN); s = flat_stick(paint('strip', (.05, .38, .85))); s.parent = g['turn']
    def go(t):
        h = h0 + (h1 - h0) * ease(t, .15, a - .15); set_lock(g, press=[h], turn=turn * ease(t, a, a + 1.1) if turn else 0); s.location = (0, 0, h)
        if not turn: g['turn'].rotation_euler.x = jam(t, a, end - .1)
    drive(go, *moving(g, s))
    if not turn: flash(g['top' if h1 < .06 else 'low'][0], a, end - .1)
    line(ZC + R, -.42, .42); view((0, *cam0), (end, *cam1), lens=46)
    if text: label(text, g['top' if h1 < .06 else 'low'][0], (1000, 760 if h1 < .06 else 1330), a - .1, gold=h1 > .06, offset=(0, 0, 0 if h1 < .06 else .16))
    return g


def e02(): _try(REST, -.04, 1.15, 0, ((-.3, -4.03, 1.70), (0, 0, 1.52)), ((-.1, -3.3, 1.66), (0, 0, 1.63)), 2.5, 'Too low')      # too little
def e03(): _try(-.04, .165, 1.0, 0, ((-.1, -3.3, 1.66), (0, 0, 1.63)), ((.15, -3.2, 1.66), (0, 0, 1.65)), 2.6, 'Too high')      # too far
def e04(): _try(.165, .06, 2.8, 1.25, ((.15, -3.2, 1.66), (0, 0, 1.65)), ((-.5, -4.6, 1.80), (0, 0, 1.45)), 4.4, None)      # exactly on the edge, then it turns


def f01():      # five pins, each cut at a different height, with springs
    g = lock(); fall = lambda t, a: 2.4 * (1 - ease(t, a, a + .65))
    def go(t):
        set_lock(g, 9)
        for i in range(5):
            for n, a in (('low', 1.5), ('top', 1.95), ('spring', 4.7)): g[n][i].location.z += fall(t, a + i * (.16 if n != 'spring' else .1))
        g['cap'].location.z = ZC + TOP + .02 + fall(t, 5.8)
    drive(go, *moving(g, g['cap'])); label('Springs', g['spring'][4], (1040, 1420), 5.6, gold=False, offset=(0, 0, .2)); view((0, (1.39, -6.26, 2.12), (0, 0, 1.47)), (3.2, (-0.23, -4.99, 1.87), (0, 0, 1.5)), (5.0, (0, -4.18, 1.72), (0, 0, 1.48)), (7.4, (0.35, -5.1, 1.82), (0, 0, 1.52)), lens=46)


def g01():      # five sticks, five heights, all at once: up through the bottom of the lock
    g = lock(below=.045, legs=.74); m = tex('rough_wood', .6, (1.5, 1.1, .75), .004); w = [cyl(.036, 1.5, m, (0, 0, -.75), bevel=.012, n=20) for _ in PINS]; tip = lambda i, t: -.62 + (CUTS[i] + .62) * ease(t, .15 + i * .24, 1.2 + i * .24)
    def go(t):
        set_lock(g, press=[max(REST, tip(i, t)) for i in range(5)])
        for i, o in enumerate(w): o.location = (PINS[i], 0, ZC + tip(i, t) - .75)
    box(1.36, .16, .012, mat('hole', (.005, .005, .008), .9), (0, 0, .004), bevel=0); drive(go, *moving(g, *w)); line(ZC + R, -.86, .86, 2.2); view((0, (0.7, -4.9, 1.6), (0, 0, 1.38)), (4.1, (-0.4, -4.1, 1.5), (0, 0, 1.42)), lens=46)


def blank():
    """The key as a plain strip that can be cut: shape keys c0..c4 make the five notches."""
    k = key([.15] * 5); o = bpy.data.objects[k['blade']]; n = 170; xs = [-.98 + 1.78 * i / n for i in range(n + 1)][::-1]; o.shape_key_add(name='plain'); m = len(o.data.vertices) // 2
    for j in range(5):
        c = [.15] * 5; c[j] = CUTS[j]; s = o.shape_key_add(name=f'c{j}'); s.value = 0
        for i, x in enumerate(xs):
            for q in (3 + i, m + 3 + i): s.data[q].co.z = key_top(x, c)
    return k, o


def g02():      # or one stick with five heights cut into it
    k, o = blank(); k.location = (.30, 0, .95); k.scale = (.72,) * 3; w = gear(40, .24, .02, steel()); aim(w, 'y'); arm = cyl(.03, 2.4, dark(), (0, 1.1, 0), 'y'); wheel = group(w, arm); cyl(.045, .74, dark(), (.30 - 1.32 * .72, 0, .37)); cyl(.3, .05, dark(), (.30 - 1.32 * .72, 0, .025)); T = [.4 + i * .4 for i in range(5)]
    for f in range(1, N + 1):
        t = (f - 1) / FPS
        for j in range(5): q = o.data.shape_keys.key_blocks[f'c{j}']; q.value = ease(t, T[j], T[j] + .16); q.keyframe_insert('value', frame=f)
    def go(t):      # over to the next notch, down as deep as it must be, up again
        j = max([0] + [i for i in range(5) if t > T[i] - .2]); x0 = PINS[max(0, j - 1)]; x = x0 + (PINS[j] - x0) * (ease(t, T[j] - .2, T[j]) if j else 1); dip = ease(t, T[j], T[j] + .16) * (1 - ease(t, T[j] + .16, T[j] + .24)); wheel.location = (.30 + x * .72, 0, .95 + .72 * .15 + .29 - (.72 * (.15 - CUTS[j]) + .05) * dip + 1.8 * ease(t, T[4] + .3, T[4] + .9)); w.rotation_euler = (-math.pi / 2, t * 16, 0)
    drive(go, wheel, w); view((0, (-.7, -4.7, 1.75), (-.02, 0, 1.12)), (2.7, (.25, -4.0, 1.5), (.0, 0, 1.1)), lens=46)


def show_key():
    """The finished key on a turning post, held by its bow. Returns the handle; turn it with rotation z."""
    hold = empty((-1.1, 0, 1.0)); k = key(); k.parent = hold; k.location = (1.32, 0, 0); hold.scale = (.72,) * 3; cyl(.045, .76, dark(), (-1.1, 0, .38)); cyl(.3, .05, dark(), (-1.1, 0, .025))
    return hold


def g03():      # look at that: you just invented the key
    hold = show_key(); drive(lambda t: setattr(hold, 'rotation_euler', (0, 0, .85 - 1.15 * ease(t, 0, 2.8))), hold); view((0, (.35, -5.4, 1.75), (-.38, 0, 1.12)), (3.1, (-.4, -4.7, 1.5), (-.38, 0, 1.1)), lens=46)


def h01():      # slide it in: every pin rides over the bumps
    g = lock(); k = key(); drive(lambda t: set_lock(g, 1.75 * (1 - (.12 * ease(t, 0, .8) + .88 * ease(t, .7, 3.7))), key=k), *moving(g, k)); view((0, (-1.45, -5.1, 1.74), (-0.35, 0, 1.44)), (1.6, (-0.61, -3.7, 1.64), (-0.15, 0, 1.55)), (4.5, (0.11, -3.6, 1.64), (0.02, 0, 1.57)), lens=46)


def h02():      # five cuts, one straight line
    g = lock(); k = key(); drive(lambda t: set_lock(g, 0, key=k), *moving(g, k)); line(ZC + R, -.86, .86, .55); view((0, (0.11, -3.6, 1.64), (0.02, 0, 1.57)), (2.1, (0, -3.3, 1.64), (0, 0, 1.62)), lens=46)


def bolt():
    """The crank on the back of the cylinder and the bolt it pulls: the peg runs in the slot. Returns the bolt; its y is peg y."""
    x = LEN / 2 + .08; m = brass(); slot = [(-.045, -.245), (.045, -.245), (.045, .245), (-.045, .245)]
    b = cut(plate([(-.10, -.32), (.10, -.32), (.10, -.10), (.88, -.10), (.88, .10), (.10, .10), (.10, .32), (-.10, .32)], .07, steel(), bevel=0, face='x'), plate(slot, .3, steel(), bevel=0, face='x')); b.location = (x + .06, 0, ZC)
    d = cyl(.27, .05, m, (LEN / 2 + .055, 0, 0), 'x'); q = cyl(.036, .22, m, (x + .06, .20, 0), 'x', .006)
    f = cut(box(.4, .34, 2.0, paint('post', (.05, .16, .42)), (x + .06, 1.06, 1.0), bevel=0), box(.085, .30, .215, dark(), (x + .06, 1.03, ZC), bevel=0), box(1, 1, 3, cutface(), (x + .60, 1.06, 1.1), bevel=0)); box(.9, .8, .05, paint('post', (.05, .16, .42)), (x + .06, 1.06, .025), bevel=.01)
    return b, d, q


def h03():      # it turns, and the bolt slides back
    g = lock(); k = key(); b, d, q = bolt(); d.parent = q.parent = g['turn']; a = lambda t: math.pi * ease(t, .2, 1.55)
    def go(t): set_lock(g, 0, a(t), key=k); b.location.y = .20 * math.cos(a(t))
    drive(go, *moving(g, k, b)); label('Bolt', b, (900, 1330), 1.0, offset=(0, .45, 0)); view((0, (3.31, -4.66, 2.14), (0.35, 0.1, 1.42)), (2.9, (5.0, -2.3, 2.0), (0.8, 0.45, 1.36)), lens=46)


WRONG = [.02, .10, -.05, .125, -.02]


def i01():      # your neighbour's key: almost the same
    g = lock(); k = key(WRONG, brushed('their key', (.06, .55, .34), .24)); drive(lambda t: set_lock(g, 1.7 * (1 - ease(t, .2, 2.1)), key=k, cuts=WRONG), *moving(g, k)); view((0, (-1.12, -4.99, 1.72), (-0.25, 0, 1.42)), (2.8, (-0.12, -3.71, 1.64), (0.05, 0, 1.55)), lens=46)


def i02():      # one pin sits a hair too high, and nothing moves
    g = lock(); k = key(WRONG, brushed('their key', (.06, .55, .34), .24))
    def go(t): set_lock(g, 0, key=k, cuts=WRONG); r = jam(t, 1.7, 3.5); g['turn'].rotation_euler.x = r; k.rotation_euler.x = r
    drive(go, *moving(g, k)); flash(g['low'][3], 1.7, 3.5); line(ZC + R, -.86, .86); label('Too high', g['low'][3], (1010, 1440), .5, offset=(0, 0, .2)); view((0, (-0.12, -3.71, 1.64), (0.05, 0, 1.55)), (1.6, (0.2, -2.75, 1.7), (0.12, 0, 1.71)), (3.8, (0.24, -2.6, 1.7), (0.14, 0, 1.73)), lens=46)


def j01():      # five little pins, waiting to line up
    g = lock(); k = key(); drive(lambda t: set_lock(g, 1.9 * ease(t, .2, 2.4), key=k), *moving(g, k)); view((0, (0.23, -3.48, 1.62), (0, 0, 1.45)), (4.9, (-0.93, -5.57, 1.87), (0, 0, 1.4)), lens=46)


def j02():      # the bumps on the key in your pocket: five measurements
    hold = show_key()
    for i, (x, h) in enumerate(zip(PINS, CUTS)):
        t = 1.7 + i * .16
        for a, b in (((x, -.21), (x, h)), ((x - .05, h), (x + .05, h)), ((x - .05, -.21), (x + .05, -.21))): o = tube([(1.32 + a[0], -.045, a[1]), (1.32 + b[0], -.045, b[1])], .009, mat('line', (1, .78, .12), .4, 0, 6), 0); o.parent = hold; show(o, t)
    drive(lambda t: setattr(hold, 'rotation_euler', (0, 0, -.35 + .35 * ease(t, 0, 1.6))), hold); view((0, (.2, -5.1, 1.6), (-.46, 0, 1.14)), (4.6, (-.3, -4.6, 1.4), (-.46, 0, 1.12)), lens=46)


if __name__ == '__main__': run(globals())
