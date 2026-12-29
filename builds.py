"""The 'how it gets built' format: one physical build, told as problem, fix, new problem, drawn in 3D.

Learned from what does best on large build channels. We take the format, never their subjects, titles, wording or shots.
"""
import re

# already used by the channel this format was studied on


EXAMPLE = """// one finished scene, to show the level of detail and movement expected
const h_site = (K, o) => { const w = K.world({ light: 'day', ground: 'grass', pit: { x: 0, z: 0, w: 6, d: 5, cut: true }, ...o }); const H = K.make.house(); H.position.set(6, 0, -15); H.rotation.y = -.3; w.put(H);
  [[-9, -17, 1.5], [-4, -21, 1.8], [1, -23, 1.6], [13, -20, 1.7], [-14, -12, 1.4]].forEach(([x, z, s], i) => { const t = K.make.tree(s, i + 1); t.position.set(x, 0, z); w.put(t); }); return w; };
window.SCENES = [
  { build(K, k) { const w = h_site(K), ex = K.make.excavator('#f2a900'), dirt = K.spray({ n: 140, from: () => ex.tip().toArray(), dir: [0, .5, 0], spread: .9, kind: 'dirt', size: .1 }), dust = K.puff({ from: [0, .1, 0], size: 2.4 });
      ex.position.set(-5.2, 0, -.6); ex.rotation.y = 1.45; w.put(ex, dirt, dust); return { world: w, ex, dirt, dust }; },
    draw(o, t, d, k, K) { const c = (t * .55) % 1, down = k.prog(c, 0, .35) - k.prog(c, .45, .8); o.world.dig(.5 + 2.4 * k.prog(t, 0, d, k.linear), 0, t);
      o.ex.pose(.75 - down * .5, .55 - down * .25, k.prog(c, .3, .5) - k.prog(c, .85, 1), .25 * k.prog(c, .6, .8) - .25 * k.prog(c, .9, 1)); o.ex.load.visible = c > .4 && c < .85; o.dirt.tick(t); o.dust.tick(t);
      if (t < d * .5) K.shot([4.5, 3.2, 11], [2.5, 2.8, 9.5], [-.5, 1, 0], null, t / (d * .5), { t, shake: .03 }); else K.shot([1.5, 1.4, 7.5], [.6, 1, 6.6], [0, -.4, 0], null, (t - d * .5) / (d * .5), { t, fov: 66 });
      K.label('CLAY', [1.8, -1.6, 2.45], { p: k.prog(t, d * .6, d * .6 + .4), dy: -210 }); } },
];"""


def reference(kit):
    """What the drawing model may call: the kit's own shape, prop and effect source, without the renderer internals."""
    a, b = kit.index("const PLAIN ="), kit.index("// ---------- camera, labels")
    names = ", ".join(re.findall(r"^  (\w+): \[", kit[kit.index("const PAINT ="):a], re.M))
    c = kit[b:kit.index("const proj =")]
    return f"SURFACES for mat(): {names}; plain: metal, steel, chrome, paint, carpaint, plastic, rubber, matte, skin, cloth, ceramic, glass, glow\n{kit[a:b]}\n{c}"


LOOK = "What the owner means by the reference: realistic 3D story shorts such as Mildly Elsewhere and The Universe Disagrees. A real-looking place with rich, layered surroundings, worn natural materials (stone, wood, soil, rope) instead of flat toy colours, warm low sun with long soft shadows, close moving shots of the one object in trouble, and almost no labels."


def animate_rules(script, lines, kit2d, kit3d):
    if script.get("format") == "bench":
        return bench_rules(script, lines, kit2d, kit3d)
    if script.get("format") == "katha":
        import katha
        return katha.rules(script, lines, kit2d, reference(kit3d))
    return f"""Build this episode as 3D scenes in code. Return ONLY JavaScript, with no markdown fence and no commentary.

FORMAT: `window.SCENES = [ {{ build(K, k) {{ ...; return {{ world, ... }}; }}, draw(o, t, d, k, K) {{ ... }} }}, ... ];` with exactly {len(lines)} scenes. Put shared helpers above it at top level as `const h_name = ...` (every helper name starts with h_).
- build runs once: make a world with K.world (or K.room indoors), add everything with world.put(...), and return the objects draw needs.
- draw runs for every frame, in any order: set EVERY moving thing purely from t (seconds since the scene began) and d (scene length), then place the camera once with K.fit(...) (or K.shot(...) for a special move). Never add, remove or accumulate anything in draw; use .visible, position, rotation, scale. Anything draw changes must be set on every call.
- K is the 3D kit, k is the small maths kit (k.prog, k.lerp, k.clamp, k.rand, k.noise and eases). THREE is available. No Math.random, Date, DOM, images, fonts, network or timers.
- Units are metres, y up, ground at y = 0, the camera usually looks from +z towards -z. People are 1.75 m, so keep real sizes.

THE BUILD IS THE STAR. One place, growing. Write one h_site helper that makes the same location with the build at a given stage, and use it in every outdoor scene, so viewers watch one thing take shape. Show each problem really happening (water rushes in, a wall leans and slides, the ground slumps, it floats up) and each fix going in with weight: heavy parts are lowered, land, settle and throw up dust.
- Model the main thing from many parts at true proportions: seams, bolts, beams, edges, supports. Bare boxes and balls as the subject are a failure. Parts must touch what holds them up. Nothing floats or passes through anything else.
- Use the cutaway pit (pit.cut) or a slab with holes whenever the point is underground or inside a wall. Mark a force with one K.arrow, a part with one K.label of 1 to 3 words. At most two labels at once.
- When the story has one honest number that keeps changing (year, water height, weight lifted, layers), show it with K.meter(left, right) in every scene, changing at the spoken word. Use only numbers from the narration.
- Something large moves in every shot, plus small life: dust, spray, leaves, birds, moving water.
- NO PEOPLE and no body parts on screen, even when the scene plan or the words mention someone. The owner finds the kit's figures bad. Show what the person does through the things themselves: the winch handle turns, the rope goes tight, the block slides in, and frame it close enough that nobody is missed.
- {LOOK} This wins over any rule here that asks for toy-bright colours, a meter, labels or arrows: use those only where the story cannot be understood without them.

CAMERA: fov 60 is normal. Each scene has 2 or 3 shots, cut on a spoken word: a wide with the horizon in the upper third, a low close one, a cutaway or a view from inside the hole. Always moving slowly (push in, slide, rise). Work out that the camera is never under the ground, inside an object, or blocked by one. In outdoor shots keep the whole subject in frame, 60 to 90 percent of the width, in the area x 70..1010, y 200..1290 of the 1080x1920 frame. Captions cover y 1340..1470, and app buttons cover y > 1500 and x > 940 below y 900, so only ground, soil or water goes there. No large area of the frame may be empty: fill the distance with trees, houses, hills or a skyline.
LIGHT AND COLOUR: {script['visual_style']}. Bright and clear, with strong object colours that stand out from the ground. Phones show this small and compressed: big shapes, clear tones.
TIMING: use the word cues, so each thing happens as it is said. Something new at least every 2 seconds. Begin mid-action: at t = 0 the surprising thing in sentence one is already happening, big and unmistakable. Someone with the sound off must see from the very first frame what is going on and why it is odd. No strobing or flashing.
- Scene 1 also shows "{script['hook_text']}" large at the top: it is added for you, so keep y 200..440 to sky in scene 1.
- Speed: under 1500 separate meshes a scene; use K.many for repeated things. Reuse helpers.
- Also set `window.SFX = [[sceneNumber, seconds, "kind"], ...]` with 3 to 6 quiet sounds, only on the moments that matter most. Kinds: pop, tick, ding. sceneNumber starts at 1.

TITLE: {script['title']}
MATHS KIT k:
{kit2d}
3D KIT K (source; read it, do not redeclare it):
{reference(kit3d)}
WORKED EXAMPLE:
{EXAMPLE}

{chr(10).join(lines)}"""


# used by both picture reviewers: a score must say where its points went and what wins each of them back
LOST_POINTS = """`improvements`: the full account of your score. Start at 10 and take points off; every point you took off is listed here, biggest loss first, and together the `points` add up to exactly 10 minus your score. Each entry is one cause:
- `shots`: the shots or scenes it touches, by name or number.
- `lost`: what the viewer sees there now that costs the points, in one plain sentence.
- `change`: the exact change that wins them back, so precise that an animator can make it without asking: which part, how much bigger, further or brighter, which colour, at which spoken word or second, from which camera distance. Never "improve", "make clearer" or "add polish" without saying how. It must be possible in 3D animation made from code.
- `points`: what this change alone would add to your score.
Include what separates a decent video from an excellent one (clear story, framing, light, movement, pace), not only repairs."""

BENCH_EXAMPLE = """// one finished scene, to show the level of detail and movement expected
const h_R = .32, h_L = 1.05, h_crank = a => ({ pin: [0, .62 + h_R * Math.cos(a), h_R * Math.sin(a)], y: .62 + h_R * Math.cos(a) + Math.sqrt(h_L * h_L - (h_R * Math.sin(a)) ** 2) }); // one angle decides where everything is
const h_engine = (K, k) => { const w = K.bench(), o = { world: w };
  const wall = (x, s) => [K.box(.16, 1.5, .5, 'metal', { color: '#4b515c', at: [x, 1.95, -.26], r: .01 }), K.box(.16, 1.5, .012, 'matte', { color: K.CUT, at: [x, 1.95, -.004], r: 0 })];
  o.piston = K.group(K.cyl(.395, .395, .4, 'steel', { color: '#d5d9de' }), ...[.06, .11, .16].map(y => K.ring(.394, .012, 'metal', { color: '#22252b', at: [0, y, 0], rot: [Math.PI / 2, 0, 0] })));
  o.rod = K.box(.1, h_L, .08, 'steel', { color: '#9aa2ad' }); o.wheel = K.group(K.gear(30, .5, .1, 'steel', { color: '#8f98a5', at: [0, 0, -.2] }), K.cyl(.06, .06, .34, 'metal', { color: '#e0a93a', at: [0, h_R, 0], rot: [Math.PI / 2, 0, 0] })); o.wheel.position.set(0, .62, 0);
  w.put(...wall(-.485), ...wall(.485), ...[-.62, .62].map(x => K.box(.12, 1.9, .16, 'metal', { color: '#7d8592', at: [x, .95, -.42] })), ...[-.62, .62].map(x => K.box(.34, .05, .5, 'metal', { color: '#4b515c', at: [x, .025, -.4] })), K.box(1.13, .14, .5, 'metal', { color: '#4b515c', at: [0, 2.76, -.26] }), K.box(.2, .62, .3, 'metal', { color: '#2d3138', at: [0, .31, -.45] }), o.piston, o.rod, o.wheel); return o; };
window.SCENES = [
  { build(K, k) { return h_engine(K, k); },
    draw(o, t, d, k, K) { const a = t * 3, c = h_crank(a), x = h_R * Math.sin(a); o.wheel.rotation.z = -a; o.piston.position.set(0, c.y, 0);
      o.rod.position.set(x / 2, (c.pin[1] + c.y) / 2, .06); o.rod.rotation.z = Math.asin(x / h_L);
      K.shot([1.1, 1.9, 5.4], [-.3, 1.8, 4.6], [0, 1.75, 0], null, t / d, { t, fov: 42 }); K.label('PISTON', [.2, c.y, .4], { p: k.prog(t, .5, .8), dx: 260, dy: 40 }); } },
];"""


def bench_rules(script, lines, kit2d, kit3d):
    return f"""Build this episode as 3D scenes in code. Return ONLY JavaScript, with no markdown fence and no commentary.

FORMAT: `window.SCENES = [ {{ build(K, k) {{ ...; return {{ world, ... }}; }}, draw(o, t, d, k, K) {{ ... }} }}, ... ];` with exactly {len(lines)} scenes. Put shared helpers above it at top level as `const h_name = ...` (every helper name starts with h_).
- build runs once: start with `const w = K.bench()` (wall, workbench, light: the same in every scene), add parts with w.put(...), and return {{ world: w, ... }}.
- draw runs for every frame, in any order: set EVERY moving thing purely from t (seconds since the scene began) and d (scene length), then place the camera once with K.fit(...) (or K.shot(...) for a special move). Never add, remove or accumulate anything in draw; use .visible, position, rotation, scale.
- K is the 3D kit, k is the small maths kit (k.prog, k.lerp, k.clamp, k.rand, k.noise and eases). THREE is available. No Math.random, Date, DOM, images, fonts, network or timers.
- The bench top is y = 0 and the camera looks from +z. The machine is a big model filling about x -1..1, y 0..2.4, in front of the wall.

ONE MACHINE, CUT OPEN, GROWING. Write one h_machine(K, k, stage) helper that builds the machine as far as it has got, with the same sizes, places and colours in every scene, and one function that places every moving part from a single number (an angle, a depth, a level). Then nothing can slip, overlap or drift: a wheel and what it drives always agree.
- Cut the front half away so the inside is seen. Every sawn face is painted K.CUT (orange-red). Model from true parts: rings, springs (K.spring), gears (K.gear), bolts, rods, seals, bearings, with softened edges. Metals: dark cast '#4b515c', steel '#d5d9de', brass '#e0a93a'. One bright colour for the part being talked about.
- Real mechanics: parts touch what holds, pushes or turns them, turn round their own axle, never pass through each other, and stop when something blocks them. A new part may glide in once along a believable path and seat; after that it is held by something real. Everything stands on the bench by a stand or feet.
- NO PEOPLE, hands or body parts on screen, even if the plan mentions someone. Parts move by themselves.
- Air, water, heat and electricity are shown as moving dots, coloured levels, glow or puffs that stay inside their channel.
- Show a failure really failing (it jams, leaks, slips back), then the fix working.

CAMERA: fov 38 to 46. Each scene has 1 to 3 shots, cut on a spoken word: the whole machine, then close on the part that matters. Always drifting slowly. The machine stands in the middle: x 90..990, y 520..1300 of the 1080x1920 frame. y 200..440 stays plain wall in scene 1 for the title. Captions cover y 1340..1470, so only bench or drawers go there.
LIGHT AND COLOUR: {script['visual_style']}. {BENCH_LOOK}
TIMING: use the word cues, so each part arrives, moves or fails exactly as it is said. Something moves in every second. At t = 0 of scene 1 the finished machine is already working, close and unmistakable.
- One K.label of 1 to 2 words for the part being named, at most two at once. No meter unless one honest number runs through the whole video.
- Speed: under 1500 separate meshes a scene; use K.many for repeated things. Reuse helpers.
- Also set `window.SFX = [[sceneNumber, seconds, "kind"], ...]` with 3 to 6 quiet sounds, only when a part clicks home. Kinds: tick, pop, ding. sceneNumber starts at 1.
- Scene 1 also shows "{script['hook_text']}" large at the top: it is added for you.

TITLE: {script['title']}
MATHS KIT k:
{kit2d}
3D KIT K (source; read it, do not redeclare it):
{reference(kit3d)}
WORKED EXAMPLE:
{BENCH_EXAMPLE}

{chr(10).join(lines)}"""


# every line is a loss that kept coming back in our reviews; one list for whoever plans, draws, fixes and reviews
CHECKLIST = """CHECKLIST (each line has cost us points again and again; a full-marks video breaks none of them):
1. SIZE. The part being talked about fills at least half the picture; in a wide view the machine fills 80% of the width, or for a tall machine the height between title and captions. No bare wall above with cupboards below. Use K.fit for every shot, it works out the distance.
2. VARIETY. Never two shots in a row from the same distance and angle. Wide shows where, close shows how, wide again shows what it did. A payoff word ("tick", "it flushes") is seen close.
3. NOTHING HIDES IT. No gear, dial, arm, label, arrow or caption in front of the part that matters. Stagger wheels sideways, move the front part away, or go round it.
4. CLEAR WITH THE SOUND OFF. The flaw is seen failing and the fix is seen working. A change of shape is large and in the bright colour, with the old outline beside it. Uneven or equal timing leaves marks one can compare.
5. LABELS touch the exact part they name, never a neighbour; at most two. An arrow means movement, never "no connection".
6. SUPPORT AND CONTACT. Every part has a stand, axle or seat from the moment it is fitted. What drives touches what is driven. Nothing passes through, overlaps or tangles. Water, air and light stop when their valve shuts.
7. FIRST TEN SECONDS. Large, bright and working from frame one, clear of the title, something new every two seconds, never a thin or empty picture.
8. THE ENDING SHOWS WHAT IT SAYS. The finished real object, whole, large, closed up as people know it, doing its job; a last close-up shows the mechanism with nothing ghosted across it.
9. LIGHT. The moving parts stand out from what is behind them: no dark part on dark wood, no pale part on pale."""
BENCH_LOOK = "The reference is clean cutaway engineering animation: one big, well-made metal model on a wooden workbench against a calm deep-blue wall, brass and steel that shine, sawn faces in bright orange, soft light from the upper left, everything sharp and simple, and the machine always the brightest thing in the picture. " + "THE FIRST TEN SECONDS decide whether anyone stays (our own viewers left there when little happened): the finished machine fills at least two thirds of the width from the very first frame and is already doing the surprising thing, something new happens every two seconds, and the stage is never empty. When the finished machine gives way to the first simple part, that part is already in the picture before the rest is gone.\n" + CHECKLIST
BENCH_REVIEW = "This is a cutaway engineering video on a workbench: a machine everyone knows is built up part by part. There are no people on purpose: never ask for them, and report any human figure or hand as a problem. New parts may glide in through the air while the machine is being put together, and that is fine. Once fitted, look hard for: parts that float without a stand, axle or seat, parts that pass through each other, gears, rods or pins that do not agree with what drives them, a machine that changes size, colour or place between scenes, a part you cannot recognise, bare boxes instead of real parts, a step whose problem or fix cannot be understood with the sound off, the machine too small, cut off or behind the words, moments when nothing moves, and any frame in the first ten seconds where the stage is empty, the machine is small or nothing new happens (this costs at least a full point).\n" + CHECKLIST
REVIEW_RULES = "People are left out of the pictures on purpose, whatever the scene plan says: never ask for them, and report any human figure as a problem. This is a 3D 'how it gets built' video, so also look for: objects floating, sunk into or passing through each other, a camera inside or blocked by something, a subject cropped so it cannot be recognised, bare boxes standing in for real objects, a build that does not visibly grow from scene to scene, and a problem or fix that cannot be understood from the picture alone."

# Kavan's choice: build on proven hits. Ideas, questions and title patterns are free to use; a creator's words, exact chain of events and pictures are not.
REMAKE = "Build on proven hits: take the question, predicament or promise that worked and tell our own version. Same pull, same kind of title, hook and caption, but our own place, objects, turns, wording and ending, with something added: a better reason, a twist the original missed or a clearer trick. Never its sentences, its exact chain of events, its title word for word, or its shots."
FORMAT_NOTE = f"FORMAT (fixed, so every topic idea must fit it): 3D engineering videos. A machine or everyday object that practically everyone on Earth knows and uses (a lock, a toilet, an engine, a lift, a fridge, a clock) is invented from nothing on a workbench, one part at a time: the simplest version has a flaw, one new part fixes it and causes the next flaw, until you have built the real thing. It opens with the question everybody has half wondered about. Big cutaway model, no people at all. No obscure devices, no history, no list of facts, no places or buildings. WHAT PULLS (numbers of 127 Shorts from the three channels Kavan follows, 2026-12-29): a few videos bring most of the views, and they share three things. (1) A subject people already admire or argue about, big and powerful first: engines, gearboxes, planes, ships, submarines, tanks, trains, lifts; a small household object only when its puzzle is truly strange. (2) A title that holds an impossible-sounding condition or something about to go wrong ('without electricity', 'with nothing holding it up'), never just the name of a mechanism. (3) The trouble is visible in the first picture. Of two ideas, take the one a stranger would stop for with the sound off. {REMAKE}"
