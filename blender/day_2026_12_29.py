import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
"""How a lock knows its key: a sliding bolt, a pin that blocks it, the pin sawn in two, then five of them. The finished video that new ones learn from."""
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
    g = lock(); flat_pins(g); k = key(); drive(lambda t: set_lock(g, 0, 1.25 * (ease(t, .1, 1.0) - ease(t, 1.4, 2.3)), key=k), *moving(g, k))
    view((0, (2.21, -4.99, 2.04), (-0.05, 0, 1.42)), (2.4, (-1.14, -6.03, 1.84), (-0.12, 0, 1.42)), lens=46)


def a03():      # so let's build one: it comes apart, sideways, below the words
    g = lock()
    def go(t):
        set_lock(g, 9); g['cap'].location = (3 * ease(t, .2, 1.1), 0, ZC + TOP + .02 + .05 * ease(t, .05, .25))
        for i in range(5):
            u = (t - .15 - .1 * (2 - abs(i - 2))) / .95      # the outer columns leave first
            for n in ('spring', 'top'): g[n][i].location += aside(i, u)
        g['turn'].location.x = 3.6 * ease(t, 1.0, 2.15)      # the cylinder leaves with the lower pins inside it
    drive(go, *moving(g, g['cap'])); view((0, (-0.58, -5.3, 1.9), (0, 0, 1.5)), (2.5, (0.12, -5.7, 1.95), (0, 0, 1.5)), lens=46)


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
    view((0, (0.22, -3.71, 1.65), (0.08, 0, 1.48)), (1.0, (0.05, -3.85, 1.70), (0.07, 0, 1.60)), (2.8, (-0.42, -3.80, 1.68), (0.06, 0, 1.60)), lens=46)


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


def e05():      # swap the bar for a cylinder that turns: same housing, same bore
    g = door(); [setattr(o, 'hide_render', True) for o in g['pin'].children]; p = small_plug()
    def go(t):
        set_door(g, -2.6 * ease(t, .08, .95))      # the bar leaves to the left
        p.location = (PX + 1.9 * (1 - ease(t, .7, 1.45)), 0, ZB)      # the cylinder follows from the right through the frame's bore, and seats
        p.rotation_euler = (math.pi / 4 - math.pi / 2 * ease(t, 1.6, 2.2), 0, 0)      # a quarter turn: the keyway goes from flat to upright
    drive(go, g['bar'], p)
    view((0, (1.45, -3.35, 1.95), (.12, 0, 1.64)), (1.6, (1.72, -2.80, 1.98), (.12, 0, 1.68)), (2.5, (1.80, -2.74, 1.98), (.12, 0, 1.68)), lens=46)


def _try(h0, h1, up, hits, turn, cam0, cam1, end):
    """One go at the single pin: the strip lifts it from h0 to h1 by second up. Then the cylinder knocks against the pin (hits), or turns by `turn`."""
    g = lock(**ONEPIN); flat_pins(g); marks(g); s = flat_stick(paint('strip', (.05, .38, .85))); s.parent = g['turn']; high = h1 > .06
    def go(t):
        h = h0 + (h1 - h0) * ease(t, .15, up); set_lock(g, press=[h], turn=turn * ease(t, up + .15, up + 1.25) if turn else 0); s.location = (0, 0, h)
        if hits:
            r = knock(t, hits); g['turn'].rotation_euler.x = r
            if high: stand(g['low'][0], r)
    drive(go, *moving(g, s))
    for a, b in hits: flash(g['low' if high else 'top'][0], a + .14, b)
    line(ZC + R, -.42, .42); view((0, *cam0), (end, *cam1), lens=46)
    return g


def e02(): _try(REST, -.04, .85, [(1.0, 1.42), (1.62, 1.98), (2.16, 99)], 0, ((2.42, -4.05, 1.95), (.22, 0, 1.63)), ((2.30, -3.85, 1.90), (.22, 0, 1.65)), 2.55)      # too little
def e03(): _try(-.04, .165, .9, [(1.05, 1.47), (1.68, 2.04), (2.25, 99)], 0, ((2.30, -3.85, 1.90), (.22, 0, 1.65)), ((2.22, -3.80, 1.88), (.22, 0, 1.66)), 2.65)      # too far
def e04(): _try(.165, .06, 2.65, [], 1.25, ((2.22, -3.80, 1.88), (.22, 0, 1.66)), ((2.05, -4.15, 2.0), (.20, 0, 1.62)), 4.4)      # exactly on the edge, then it turns


def f01():      # five pins, each cut at a different height, with springs: they come in from the sides, below the words
    g = lock()
    def go(t):
        set_lock(g, 9)
        for i in range(5):
            k = abs(i - 2)      # the middle one first
            for n, a in (('low', 1.4 + .16 * k), ('top', 1.95 + .16 * k), ('spring', 4.6 + .1 * k)): g[n][i].location += aside(i, 1 - (t - a) / .95)
        g['cap'].location = (3 * (1 - ease(t, 5.7, 6.5)), 0, ZC + TOP + .02 + .05 * (1 - ease(t, 6.45, 6.75)))
    drive(go, *moving(g, g['cap'])); label('Springs', g['spring'][4], (1040, 1420), 5.6, gold=False, offset=(0, 0, .2)); view((0, (1.39, -6.26, 2.12), (0, 0, 1.5)), (3.2, (-0.23, -4.99, 1.87), (0, 0, 1.53)), (5.0, (0, -4.18, 1.78), (0, 0, 1.59)), (7.4, (0.35, -5.1, 1.85), (0, 0, 1.54)), lens=46)


def g01():      # five sticks, five heights, all at once: up through the bottom of the lock
    g = lock(below=.045, legs=.74); m = tex('rough_wood', .6, (1.5, 1.1, .75), .004); w = [cyl(.036, 1.5, m, (0, 0, -.75), bevel=.012, n=20) for _ in PINS]; tip = lambda i, t: -.62 + (CUTS[i] + .62) * ease(t, .15 + i * .24, 1.2 + i * .24)
    def go(t):
        set_lock(g, press=[max(REST, tip(i, t)) for i in range(5)])
        for i, o in enumerate(w): o.location = (PINS[i], 0, ZC + tip(i, t) - .75)
    box(1.36, .16, .012, mat('hole', (.005, .005, .008), .9), (0, 0, .004), bevel=0); drive(go, *moving(g, *w)); line(ZC + R, -.86, .86, 2.2); view((0, (0.7, -4.9, 1.6), (0, 0, 1.38)), (4.1, (-0.4, -4.1, 1.5), (0, 0, 1.42)), lens=46)


def blank():
    """The key as a plain strip that can be cut: shape keys c0..c4 make the five notches."""
    k = bright_key([.15] * 5); o = bpy.data.objects[k['blade']]; o.modifiers['b'].width = .008; n = 170; xs = [-.98 + 1.78 * i / n for i in range(n + 1)][::-1]; o.shape_key_add(name='plain'); m = len(o.data.vertices) // 2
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
    def go(t):      # over to the next notch, down as deep as it must be, up again; at the end it leaves to the right, below the words
        j = max([0] + [i for i in range(5) if t > T[i] - .2]); x0 = PINS[max(0, j - 1)]; x = x0 + (PINS[j] - x0) * (ease(t, T[j] - .2, T[j]) if j else 1); dip = ease(t, T[j], T[j] + .16) * (1 - ease(t, T[j] + .16, T[j] + .24)); out = ease(t, T[4] + .26, T[4] + .85)
        wheel.location = (.30 + x * .72 + 2.0 * out, 0, .95 + .72 * .15 + .29 - (.72 * (.15 - CUTS[j]) + .05) * dip + .12 * out); w.rotation_euler = (-math.pi / 2, t * 16, 0)
    drive(go, wheel, w); view((0, (-.5, -4.72, 1.7), (-.017, 0, 1.12)), (2.7, (.2, -4.74, 1.5), (-.017, 0, 1.12)), lens=46)


def show_key():
    """The finished key on a turning post, held by its bow. Returns the handle; turn it with rotation z."""
    hold = empty((-1.1, 0, 1.0)); k = bright_key(); bpy.data.objects.remove(bpy.data.objects[k['blade']])
    blade = plate([(-.98, -.21), (.70, -.21)] + notches()[::-1], .062, gold(), bevel=.012); blade.parent = k
    k.parent = hold; k.location = (1.32, 0, 0); hold.scale = (.72,) * 3; cyl(.045, .76, dark(), (-1.1, 0, .38)); cyl(.3, .05, dark(), (-1.1, 0, .025))
    return hold


def g03():      # look at that: you just invented the key
    hold = show_key(); drive(lambda t: setattr(hold, 'rotation_euler', (0, 0, .55 * (1 - ease(t, 0, 2.9)))), hold); view((0, (.25, -4.72, 1.65), (-.467, 0, 1.12)), (3.1, (-.1, -4.75, 1.5), (-.467, 0, 1.1)), lens=46)


def h01():      # slide it in: every pin rides over the bumps
    g = lock(); k = key(); drive(lambda t: set_lock(g, 1.75 * (1 - (.12 * ease(t, 0, .8) + .88 * ease(t, .7, 3.7))), key=k), *moving(g, k)); view((0, (-1.45, -5.1, 1.74), (-0.35, 0, 1.44)), (1.6, (-0.61, -3.7, 1.64), (-0.15, 0, 1.55)), (4.5, (0.11, -3.6, 1.64), (0.02, 0, 1.57)), lens=46)


def h02():      # five cuts, one straight line
    g = lock(); k = key(); drive(lambda t: set_lock(g, 0, key=k), *moving(g, k)); line(ZC + R, -.86, .86, .55); view((0, (0.11, -3.6, 1.64), (0.02, 0, 1.57)), (2.1, (0, -3.3, 1.64), (0, 0, 1.62)), lens=46)


def bolt():
    """The crank on the end of the cylinder and the upright bolt it pulls down: the peg runs in the yoke's slot, and the stem runs in two guides fixed to the end of the housing. In the lock's own space. Returns the bolt (its z is peg z), the disc and the peg."""
    x = LEN / 2 + .08; bx = x + .06; m = brass(); L = 1.264      # stem length above the peg: its tip reaches into the receiver
    b = cut(plate([(-.32, -.10), (-.32, .10), (-.10, .10), (-.10, L), (.10, L), (.10, .10), (.32, .10), (.32, -.10)], .07, steel(), bevel=0, face='x'), plate([(-.245, -.045), (.245, -.045), (.245, .045), (-.245, .045)], .3, steel(), bevel=0, face='x')); b.location = (bx, 0, ZC + .20)
    d = cyl(.27, .05, m, (LEN / 2 + .055, 0, 0), 'x'); q = cyl(.036, .22, m, (bx, 0, .20), 'x', .006)
    for z in (.42, .85): cut(box(.215, .28, .06, dark(), (LEN / 2 + .1075, 0, ZC + z), bevel=0), box(.082, .212, .3, dark(), (bx, 0, ZC + z), bevel=0))
    return b, d, q


def h03():      # it turns, the bolt drops clear of the frame, and the door swings open
    g, k, b, hinge = lock_door(); a = lambda t: math.pi * ease(t, .2, 1.5)
    def go(t): set_lock(g, 0, a(t), key=k); b.location.z = ZC + .20 * math.cos(a(t)); hinge.rotation_euler = (0, 0, math.radians(40) * ease(t, 1.85, 2.7))
    drive(go, *moving(g, k, b, hinge)); view((0, (1.49, -4.84, 1.95), (-.25, 0, 1.45)), (2.9, (1.35, -5.26, 1.95), (-.27, 0, 1.43)), lens=46)


WRONG = [.02, .10, -.05, .125, -.02]


def i01():      # your neighbour's key: almost the same
    g = lock(); k = key(WRONG, brushed('their key', (.06, .55, .34), .24)); drive(lambda t: set_lock(g, 1.7 * (1 - ease(t, .2, 2.1)), key=k, cuts=WRONG), *moving(g, k)); view((0, (-1.12, -4.99, 1.72), (-0.25, 0, 1.42)), (2.8, (-0.12, -3.71, 1.64), (0.05, 0, 1.55)), lens=46)


def i02():      # one pin sits a hair too high, and nothing moves
    g = lock(); flat_pins(g); marks(g); k = key(WRONG, brushed('their key', (.06, .55, .34), .24)); hits = [(1.62, 2.04), (2.46, 2.85), (3.36, 99)]
    def go(t): set_lock(g, 0, key=k, cuts=WRONG); r = knock(t, hits); g['turn'].rotation_euler.x = r; k.rotation_euler.x = r; stand(g['low'][3], r)
    drive(go, *moving(g, k)); [flash(g['low'][3], a + .14, b) for a, b in hits]; l = line(ZC + R, -.86, .86); l.location.y = -.03
    view((0, (-0.12, -3.71, 1.64), (0.05, 0, 1.55)), (1.5, (2.07, -3.18, 1.92), (0.38, 0, 1.74)), (3.8, (2.10, -3.06, 1.90), (0.38, 0, 1.75)), lens=46)


def j01():      # five little pins, waiting to line up
    g = lock(); k = key(); drive(lambda t: set_lock(g, 1.9 * ease(t, .2, 2.4), key=k), *moving(g, k)); view((0, (0.23, -3.48, 1.62), (0, 0, 1.45)), (4.9, (-0.93, -5.57, 1.87), (0, 0, 1.4)), lens=46)


def j02():      # the bumps on the key in your pocket: five measurements, one by one
    hold = show_key(); white = mat('measure', (1, 1, 1), .4, 0, 5); T = [2.2 + i * .3 for i in range(5)]; marks = []
    for x, h, t in zip(PINS, CUTS, T):
        H = h + .21; e = group(*[tube(p, .027, white, 0) for p in ([(0, 0, 0), (0, 0, H)], [(-.06, 0, H), (.06, 0, H)], [(-.06, 0, 0), (.06, 0, 0)])], at=(1.32 + x, -.065, -.21)); e.parent = hold; show(e, t); marks.append(e)
    def go(t):
        hold.rotation_euler = (0, 0, -.35 * (1 - ease(t, 0, 1.9)) + .10 * ease(t, 3.5, 4.9))
        for e, a in zip(marks, T): e.scale = (max(.001, snap(t, a)),) * 3
    drive(go, hold, *marks); view((0, (-.1, -4.75, 1.55), (-.467, 0, 1.12)), (4.8, (-.75, -4.7, 1.4), (-.467, 0, 1.12)), lens=46)


KEYS = ['your', 'key', 'bar', 'anyone', 'pin', 'stick', 'two', 'cylinder', 'little', 'far', 'exactly', 'edge', 'turns', 'five', 'lucky', 'springs', 'heights', 'invented', 'bumps', 'line', 'bolt', 'slides', "neighbour's", 'high', 'never', 'measurements', 'notches', 'measurement', 'key.', 'edge']
SFX = [[2, 2.65, 'tick'], [3, 0.8, 'tick'], [5, 2.0, 'tick'], [8, 3.6, 'tick'], [8, 5.2, 'ding'], [10, 7.65, 'tick']]

def flat_pins(g):
    """Crisp flat tops on the lower pins, so they read as sawn-off rods flush with the cylinder, not balls."""
    for o in g['low']: flat(o, 44)
def knock(t, hits):
    """The cylinder tries to turn: for each (a, b) it runs 5 degrees from second a, stops dead on the pin, is held there until b, and springs back."""
    for a, b in hits:
        if a <= t < a + .14: return .087 * ((t - a) / .14) ** 2
        if a + .14 <= t <= b: return .087
        if b < t < b + .18: return .087 * (1 - ease(t, b, b + .18))
    return 0
def stand(o, r):
    """Keep a blocking lower pin upright in the housing's hole while the cylinder under it leans by r."""
    h = o.location.z; o.location.y = h * math.sin(r); o.location.z = h * math.cos(r); o.rotation_euler = (-r, 0, 0)
def small_plug():
    """The bar's replacement: a whole brass cylinder of the same radius, with a keyway across its right end and a groove along its side, on a handle that turns about x."""
    black = mat('hole', (.005, .005, .008), .9)
    o = cut(cyl(BAR, .54, mat('plug', (.90, .60, .20), .27, 1), (.04, 0, 0), 'x', .006), box(.14, .028, .3, black, (.31, 0, 0), (math.pi / 4, 0, 0), bevel=0), box(.6, .03, .022, black, (.04, -BAR, 0), bevel=0), bevel=.002)
    return group(o, at=(PX, 0, ZB))
def gold(): return brushed('bright brass', (1, .72, .24), .2)
def bright_key(cuts=CUTS):
    """The key when it is the star: brighter brass, a turned bow with a wide bevel, and a soft light from behind the camera."""
    k = key(cuts, gold())
    for o in [o for o in k.children if o.name.startswith('plate') and o.name != k['blade']]: bpy.data.objects.remove(o)
    bow = cut(cyl(.36, .075, gold(), (-1.32, 0, -.03), 'y', .022, 96), cyl(.12, .3, gold(), (-1.45, 0, -.03), 'y', 0)); bow.parent = k
    lamp((.3, -6.5, 1.9), 120, (1, .95, .85), 2.5, (-.2, 0, 1.1))
    return k
def notches():
    """The true corners of the key's edge, left to right: the same shape as key_top(), with no points between, so it takes a wide bevel."""
    P = list(zip(PINS, CUTS)); e = [(-.98, .15), (PINS[0] - .035 - (.15 - CUTS[0]) / 1.15, .15)]
    for i, (p, h) in enumerate(P):
        e += [(p - .035, h), (p + .035, h)]
        if i < len(P) - 1:
            q, k = P[i + 1]; x = (p + q) / 2 + (k - h) / 2.3; z = h + 1.15 * (x - p - .035)
            e += [(x, z)] if z <= .15 else [(p + .035 + (.15 - h) / 1.15, .15), (q - .035 - (.15 - k) / 1.15, .15)]
    p, h = P[-1]; x = (.15 + 1.75 * .60 - h + 1.15 * (p + .035)) / 2.9
    return e + [(x, .15 - 1.75 * (x - .60)), (.80, -.20)]

def aside(i, u):
    """The way in or out for a part of column i, below the words: u = 0 seated, 1 out of the picture. Forward out of the open half of its hole, then sideways."""
    return Vector(((-3 if i < 2 else 3) * ease(u, .26, 1), -.35 * ease(u, 0, .42), 0))
def marks(g):
    """White index marks on the right end: a pointer on the cylinder and a fixed one on the housing, in one line when the cylinder is at rest."""
    white = mat('measure', (1, 1, 1), .4, 0, 5); x = LEN / 2
    p = box(.012, .28, .024, white, (x + .035, .20, 0), bevel=0); p.parent = g['turn']
    box(.041, .10, .024, white, (x + .0205, .405, ZC), bevel=0)
LOCK_AT, LOCK_S = (-.29, -.10, 1.28), .55      # where the lock's axis sits on the full-size door, and its scale there
def lock_door():
    """The door and frame of b01, full size, with the finished lock on it. The upright bolt reaches into an orange-faced receiver on the frame. Returns the lock, key, bolt and hinge."""
    old = set(bpy.data.objects); g = lock(); flat_pins(g); k = key(); b, d, q = bolt(); d.parent = q.parent = g['turn']
    mine = [o for o in bpy.data.objects if o not in old and o.parent is None]; legs = [o for o in mine if o.name.startswith('box') and o.location.z < .5]
    H = Vector((-1.12, .25, 0)); hinge = empty(H); hold = empty(Vector(LOCK_AT) - H - Vector((0, 0, LOCK_S * ZC)), hinge); hold.scale = (LOCK_S,) * 3
    for o in mine:
        if o not in legs: o.parent = hold
    for o in legs: bpy.data.objects.remove(o)      # the door carries it now
    wood, post = paint('door', (.86, .80, .68)), paint('post', (.05, .16, .42)); X, Y, Z = LOCK_AT
    parts = [box(1.50, .10, 1.86, wood, (-.36, .25, 1.0), bevel=.015)] + [box(1.16, .03, .52, paint('inset', (.74, .67, .54)), (-.36, .195, z), bevel=.02) for z in (.42, 1.62)] + [box(.86, .06, .10, dark(), (X, .175, Z + .02), bevel=.006)]      # the last one holds the housing to the door
    for o in parts: o.location = Vector(o.location) - H; o.parent = hinge
    for z in (.4, 1.6): cyl(.035, .2, brass(), (-1.14, .19, z))
    box(.34, .20, 2.06, post, (.60, .25, 1.03), bevel=.015); box(.14, .20, 2.06, post, (-1.22, .25, 1.03), bevel=.015); box(2.02, .20, .14, post, (-.27, .25, 2.05), bevel=.015); box(2.1, .5, .05, post, (-.27, .25, .025), bevel=.01)
    x = X + LOCK_S * (LEN / 2 + .14)      # in line with the bolt
    cut(box(.20, .34, .13, dark(), (x, -.02, 2.055), bevel=0), box(1, 1, 1, cutface(), (x, Y - .5, 2.055), bevel=0), box(.050, .122, .22, steel(), (x, Y, 1.99), bevel=0), bevel=.002)
    return g, k, b, hinge


if __name__ == '__main__': run(globals())
