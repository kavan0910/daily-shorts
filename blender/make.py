"""Makes the Blender version of a day by itself, in <episode>/new. Claude only returns text here: it writes the scene file, looks at the pictures and sends back better functions.
The file is checked before Blender may run it, and the best scored version is the one that gets rendered in full."""
import ast, concurrent.futures as cf, json, os, pathlib, re, shutil, subprocess, sys
HERE = pathlib.Path(__file__).resolve().parent
sys.path[:0] = [str(HERE.parent), str(HERE)]
import shorts
import render, review

ROUNDS, TRIES = 3, 5      # reviews, and attempts to get every shot to render
CAP = 6      # dollars at API prices, for one call of the scene writer. The plan itself is not charged
ALLOWED = {"math", "random", "bpy", "mathutils", "kit", "bench"}
BANNED = {"open", "exec", "eval", "compile", "__import__", "getattr", "globals", "vars", "input", "breakpoint", "os", "sys", "subprocess"}


def safe(code):
    """Why this scene file may not run, or None. It should only build pictures: no files, programs or network."""
    try:
        tree = ast.parse(code)
    except SyntaxError as e:
        return f"line {e.lineno}: {e.msg}"
    for n in ast.walk(tree):
        names = [a.name for a in n.names] if isinstance(n, ast.Import) else [n.module or ""] if isinstance(n, ast.ImportFrom) else []
        if any(x.split(".")[0] not in ALLOWED for x in names):
            return f"line {n.lineno}: only math, random, bpy, mathutils and kit may be imported"
        if isinstance(n, ast.Name) and n.id in BANNED or isinstance(n, ast.Attribute) and (n.attr.startswith("__") or n.attr in ("handlers", "timers", "wm", "script", "app", "utils")):
            return f"line {n.lineno}: {getattr(n, 'id', getattr(n, 'attr', ''))} is not allowed in a scene file"


def merge(code, patch):
    """The file with every function, class or top-level value in `patch` put in place of its old self. New ones go at the end."""
    name = lambda n: n.name if isinstance(n, (ast.FunctionDef, ast.ClassDef)) else ast.unparse(n.targets[0]) if isinstance(n, ast.Assign) else None
    text = lambda src, n: "\n".join(src.splitlines()[min([n.lineno] + [d.lineno for d in getattr(n, "decorator_list", [])]) - 1:n.end_lineno])
    new = {name(n): text(patch, n) for n in ast.parse(patch).body if name(n)}
    lines, out, at = code.splitlines(), [], 0
    for n in ast.parse(code).body:
        if name(n) in new:
            out += lines[at:n.lineno - 1] + [new.pop(name(n))]; at = n.end_lineno
    return "\n".join(out + lines[at:] + ["", *new.values()]) + "\n"


def runnable(code):
    """The checked scene code as a file Blender can start: it finds kit.py, and draws the shot it is asked for."""
    return "import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))\n" + code.rstrip() + "\n\n\nif __name__ == '__main__': run(globals())\n"


def used(code, shot):
    """The source of a shot and of everything it reaches, so two versions of the file can be compared shot by shot."""
    named, rest = {}, []
    for n in ast.parse(code).body:
        names = [n.name] if isinstance(n, (ast.FunctionDef, ast.ClassDef)) else [x.id for t in n.targets for x in ast.walk(t) if isinstance(x, ast.Name)] if isinstance(n, ast.Assign) else []
        for x in names: named.setdefault(x, []).append(n)
        if not names: rest.append(n)
    seen, todo = set(), [shot] + [x.id for n in rest for x in ast.walk(n) if isinstance(x, ast.Name)]
    while todo:
        x = todo.pop()
        if x in seen or x not in named: continue
        seen.add(x); todo += [y.id for n in named[x] for y in ast.walk(n) if isinstance(y, ast.Name)]
    return "\n".join([ast.unparse(n) for n in rest] + [ast.unparse(n) for x in sorted(seen) for n in named[x]])


def reuse(was, new, old, code, shots, tl):
    """Take over the finished pictures of every shot that a note did not change."""
    before, src, dst = dict(render.plan(shorts.read(was / "shots.json")["shots"], tl["duration"], 24)), was / "frames-100-24", new / "frames-100-24"
    dst.mkdir(exist_ok=True); same = [s for s, n in render.plan(shots, tl["duration"], 24) if before.get(s) == n and used(old, s) == used(code, s)]
    shared = max((HERE / f).stat().st_mtime for f in (("bench.py", "kit.py") if "from bench import" in code else ("kit.py",)))      # new metals or walls would not match the old pictures
    same = [s for s in same if (p := src / f"{s}_0001.jpg").exists() and p.stat().st_mtime > shared]
    for s in same:
        for p in src.glob(f"{s}_*"): os.link(p, dst / p.name)
    shorts.log(f"{len(same)} of {len(shots)} shots stay as they are")


def parts(answer):
    """(python, shots) out of an answer; either may be missing."""
    block = lambda kind: next(iter(re.findall(rf"```{kind}\s*\n(.*?)```", answer, re.S)), None)
    return block("python"), json.loads(block("json") or "null")


def brief(script, tl):
    if script.get("format") == "bench":
        return bench_brief(script, tl)
    said = "\n".join(f"SCENE {i + 1} ({s['start']:.2f}s to {s['start'] + s['dur']:.2f}s) {script['scenes'][i]['visual']}\n  " + " ".join(f"{w['word']}@{w['start']:.2f}" for w in tl["words"] if w["scene"] == i) for i, s in enumerate(tl["scenes"]))
    have = lambda d, pat: ", ".join(sorted(p.stem if p.is_file() else p.name for p in (HERE / "assets" / d).glob(pat)))
    return f"""Write the Blender 5.3 (EEVEE) scene file for one realistic 3D story Short, 1080x1920, {tl['duration']:.2f} seconds.
THE STORY: {script['title']}. {script['topic']}
THE LOOK: {script['visual_style']}
WHAT IS SAID, with the second each word starts:
{said}

HOW IT WORKS: the file starts with a docstring, then `from kit import *`, then helpers that build ONE place the same way every time, then one function per shot named a01, a02, b01 and so on, in story order. Do not call run() or read files: that is added for you. Only math, random, bpy and mathutils may be imported besides kit. Metres, Z up. Inside a shot, frames go from 1 to N, SECS is its length, and it ends with cam(...).
SHOTS: 28 to 45, each 1.1 to 4 seconds, cut on the words, the first one already showing the trouble. Each must show exactly what is being said, with something visibly moving or changing. The turning points and the ending get the closest, clearest pictures.
PICTURE RULES, learned from reviews of our own videos:
- The subject fills most of the middle. The bottom quarter is under the captions. Nobody and nothing important is cut off at an edge during the whole camera move.
- A change must be big enough to see on a phone: hold the camera still and close while something slips, tips or slides.
- Whoever causes a movement is in the picture with hands on it. People have different relaxed poses, never arms up or out, and feet on the ground.
- Real physics: falls at 9.8 m/s2, everything rests on something, nothing passes through anything, sizes and places stay the same between shots, water and shade look like water and shade.
- Daylight that is bright and warm, a rich background (walls, trees, plants), real textures from the list, no flat empty lawns or skies.
- An imagined "what if" is shown running backwards afterwards, so it is not mistaken for a real event.

PEOPLE you can use with Person(name): you, uncle, gran, aunt, cousin (summer clothes), tom, jack, sam (old sailors).
MODELS for asset(folder, [object name prefixes], ...): {have('m', '*')}
TEXTURES for tex(name): {have('t', '*')}
SKIES for sky(name): {have('h', '*')}

=== kit.py ===
{(HERE / 'kit.py').read_text()}

=== stone_table.py, a finished video to learn the craft from. Copy helpers you need (garden, people, umbrella, ropes) into your file; tell your own story ===
{(HERE / 'stone_table.py').read_text()}
"""


def said(script, tl):
    return "\n".join(f"STEP {i + 1} ({s['start']:.2f}s to {s['start'] + s['dur']:.2f}s) {script['scenes'][i]['visual']}\n  " + " ".join(f"{w['word']}@{w['start']:.2f}" for w in tl["words"] if w["scene"] == i) for i, s in enumerate(tl["scenes"]))


def bench_brief(script, tl):
    return f"""Write the Blender 5.3 (EEVEE) scene file for one cutaway 3D engineering Short, 1080x1920, {tl['duration']:.2f} seconds.
THE VIDEO: {script['title']}. {script['topic']}
THE MACHINE: {script['visual_style']}
WHAT IS SAID, with the second each word starts:
{said(script, tl)}

HOW IT WORKS: the file starts with a docstring, then `from bench import *` (which brings everything in kit.py too), then the sizes of the machine as constants, functions that build each part, one function that puts every moving part in its place from one number (an angle, a depth, a level), and then one function per shot named a01, a02, b01 and so on, in story order. Do not call run() or read files: that is added for you. Only math, random, bpy and mathutils may be imported besides bench. Metres, Z up. Times inside a shot are seconds from its own start; SECS is its length. Every shot ends with view(...). The room and its light come by themselves.
Also write two top-level lists: KEYS = ['pin', ...], the 12 to 30 spoken words that matter most, shown in yellow; and SFX = [[step number, seconds into the step, 'tick'], ...] with 3 to 6 soft sounds ('tick' or 'ding') for parts that click home.
SHOTS: 18 to 30, each 1.5 to 6 seconds, cut on the words. The first one shows the finished machine already doing the clever thing, close. Then it is built up from the simplest version. Each shot shows exactly what is being said.
RULES, learned from our own videos and the best ones of this kind:
- One big machine in the middle, cut open with cut(...) and cutface(), so the inside is seen from the front. It keeps its size, place and colours in every shot and only grows.
- Compute, never guess: parts that touch are placed by the same formula. A pin rides on the real edge of the key, a rod reaches from the crank to the piston, a gear turns by the ratio of the teeth. Leave a small gap (3 to 6 mm) round everything that slides or turns. Nothing passes through anything.
- Every part is held by something real: an axle, a seat, a spring, a stand on the bench. Only while the machine is being put together may a part glide in once, along a path that is free, and settle.
- A failure is shown really failing: it is tried, jerks against what blocks it two or three times, and flash() turns the part in the way red. Then the same move works after the fix. A still picture with a label is not a failure.
- The payoff of a step is big and clear: a bolt leaves its hole by its own width, a door opens, a bowl empties.
- A part that will be cut, bent or changed starts whole, with no seam or mark, and stays the same part afterwards. The machine is in the picture from the first frame of a shot, never an empty bench.
- Something moves in every second. Movement starts and stops softly.
- The part being talked about has a colour that stands out from what is behind it: never steel on steel or brass on brass.
- PICTURE: the top 27% of the frame is plain wall in every frame, for the words, also at the end of a push-in. The machine stands below it, whole or cleanly cropped, and is the brightest thing. With lens 46 the picture is about 0.78 x the distance high and 0.44 x wide. Two to four labels a minute, 1 or 2 words, beside the machine and never on top of the part, at x 100..1020, y 700..1500.
- NO PEOPLE, hands, faces or animals. No text on objects.
- Light on the computer: under 400 objects a shot, no particle systems from kit.py, booleans only while building.
TEXTURES for tex(name): {', '.join(sorted(p.name for p in (HERE / 'assets/t').glob('*')))}

=== bench.py ===
{(HERE / 'bench.py').read_text()}

=== from kit.py (also available) ===
{(HERE / 'kit.py').read_text().split('# ---------- sky')[0]}

=== lock.py, our finished video that sets the standard. Learn its craft and level of detail; build your own machine ===
{(HERE / 'lock.py').read_text()}
"""


def lists(code):
    """The KEYS and SFX a bench scene file declares."""
    out = {}
    for n in ast.parse(code).body:
        if isinstance(n, ast.Assign) and isinstance(n.targets[0], ast.Name) and n.targets[0].id in ("KEYS", "SFX"):
            try: out[n.targets[0].id] = ast.literal_eval(n.value)
            except ValueError: pass
    return out


def stills(scene, shots, tl, out):
    """One small picture per shot, and what went wrong."""
    out.mkdir(exist_ok=True); [p.unlink() for p in out.glob("*.jpg")]

    def one(x):
        s, n = x
        try:
            r = subprocess.run([render.BLENDER, "-b", "--factory-startup", "-P", str(HERE / f"{scene}.py"), "--", s, str(out), "15", "12", repr(n / 12), "0.6"], capture_output=True, text=True, timeout=240)
        except subprocess.TimeoutExpired:
            return f"{s}: took over four minutes for one picture, make it lighter"
        if not list(out.glob(f"{s}_*.jpg")):
            return f"{s}: " + "\n".join((r.stdout + r.stderr).split("Traceback")[-1].strip().splitlines()[-6:])[-700:]
    with cf.ThreadPoolExecutor(2) as e:
        return [x for x in e.map(one, render.plan(shots, tl["duration"], 12)) if x]


def check(code, shots, tl, bench=False):
    bad = safe(code)
    if bad:
        return [bad]
    if bench:
        used_ = {n.id for n in ast.walk(ast.parse(code)) if isinstance(n, ast.Name)} & {"Person", "crew", "sky", "sea"}
        wrong = ["the file must start with `from bench import *`"] * ("from bench import *" not in code) + [f"{x} may not be used: no people, and the room is built for you" for x in sorted(used_)] + [f"the top-level list {x} is missing" for x in ("KEYS", "SFX") if x not in lists(code)]
        if wrong:
            return wrong
    if not shots:
        return ["the ```json block with the shot list is missing"]
    try:
        render.plan(shots, tl["duration"], 12)
    except (AssertionError, ValueError, TypeError) as e:
        return [f"shot list: {e}"]
    have = {n.name for n in ast.parse(code).body if isinstance(n, ast.FunctionDef)}
    return [f"{s} is in the shot list but has no function" for s, _ in shots if s not in have]


def main(ep, script, tl, note=""):
    """With a note: a changed copy of the finished version, in <episode>/rework-new."""
    was = ep / "new"; new = ep / "rework-new" if note else was
    if (new / "video.mp4").exists():
        return
    new.mkdir(exist_ok=True); scene = "day_" + ep.name.replace("-", "_"); file = HERE / f"{scene}.py"
    for f in ("script.json", "timeline.json", "voice.wav", "music.wav"):
        shutil.copy2(ep / f, new / f)
    if note:
        for f in ("scene.txt", "shots.json"): shutil.copy2(was / f, new / f)
    bench = script.get("format") == "bench"

    def save(c, s):
        file.write_text(runnable(c)); mine = lists(c) if bench else {}
        shorts.write(new / "shots.json", {"scene": scene, "shots": s, **({"keys": [str(k) for k in mine.get("KEYS", [])]} if bench else {})})
        if bench: shorts.write(new / "sfx.json", mine.get("SFX", []))
    base = brief(script, tl); ask = lambda tail, **k: shorts.claude(base + tail, timeout=2700, cap=CAP, **k)
    code, shots = (new / "scene.txt").read_text() if (new / "scene.txt").exists() else None, shorts.read(new / "shots.json", {}).get("shots")
    if not code:
        shorts.log("Writing the Blender scene")
        code, shots = parts(ask("\nReturn two blocks and nothing else: ```python with the whole file, and ```json with the shot list [[\"a01\", 0], [\"a02\", 2.1], ...], each with the second it starts."))
        code = code or ""
    best, change = None, None      # change: names of the shots that a patch touched

    def patch(why, **k):
        """Ask for better functions; a patch that cannot be used is reported back next time."""
        nonlocal code, shots
        c, s = parts(ask(f"\n=== YOUR CURRENT FILE ===\n{code}\nSHOT LIST: {json.dumps(shots)}\n\n{why}\nReturn only what changes: ```python with the complete new version of each changed or new top-level function, class or value (same names replace the old ones), and ```json with the whole shot list only if it changes.", **k))
        try:
            code = merge(code, c) if c and code else c or code
        except SyntaxError as e:
            shorts.log(f"A patch could not be read: {e}")
        shots = s or shots

    asked = f"The owner watched the finished video and asked for this change: {note}\nChange only the shots this is about. Leave shared helpers alone unless the note is about them, because every shot that uses a changed helper must be drawn again."
    if note:
        shorts.log("Changing the scene as asked"); original = code; sheets = sorted(p.name for p in (was / "review").glob("sheet*.jpg"))
        patch((f"First use Read to open {', '.join(sheets)} in the current folder: three frames of each shot.\n" if sheets else "") + asked, **({"tools": "Read", "cwd": was / "review"} if sheets else {}))
        if code == original and shots == shorts.read(was / "shots.json")["shots"]:
            raise shorts.Rejected("The note did not lead to a change")
    rounds = 2 if note else ROUNDS
    for n in range(rounds):
        for t in range(TRIES):
            bad = check(code, shots, tl, bench)
            if not bad:
                save(code, shots); bad = stills(scene, shots, tl, new / "stills")
            if not bad:
                break
            shorts.log(f"{len(bad)} faults in the scene file, first: {bad[0][:160]}")
            if t == TRIES - 1:
                bad = ["broken"]; break
            patch("THESE FAULTS STOP IT FROM RENDERING, fix them all:\n- " + "\n- ".join(bad[:12]))
        if bad:
            break
        (new / "scene.txt").write_text(code)
        shutil.rmtree(new / "frames-25-12", ignore_errors=True); render.main(new, 25, 12)      # any helper may have changed, so every shot is made again
        v = review.main(new, "rough-25.mp4", note); missing = [p for p in v["problems"] if p["shot"] == "NOTE"]
        if not best or note or v["score"] > best[0]["score"]:
            best = (v, code, shots)
        if v["ok"] or n == rounds - 1 or (note and not missing):
            break
        if note:
            patch(asked + "\nThis is still missing:\n" + "\n".join(f"{p['problem']} Fix: {p['fix']}" for p in missing)); continue
        if v["score"] < best[0]["score"]:
            shorts.log(f"That was worse, going back to the {best[0]['score']}/10 version"); v, code, shots = best
        sheets = sorted(p.name for p in (new / "review").glob("sheet*.jpg"))
        patch(f"First use Read to open {', '.join(sheets)} in the current folder: three frames of each shot. It scored {v['score']}/10 and needs {shorts.CFG['min_score']}.\nWHERE THE POINTS WENT, biggest loss first. Make these exact changes in this order:\n" + "\n".join(f"-{g['points']} {g['shots']}: {g.get('lost', '')} CHANGE: {g['change']}" for g in v["improvements"]) +
              "\nPROBLEMS:\n" + "\n".join(f"{'SERIOUS ' if p['serious'] else ''}{p['shot']}: {p['problem']} Fix: {p['fix']}" for p in v["problems"]), tools="Read", cwd=new / "review")
    if not best:
        raise shorts.Rejected("The Blender scene never rendered without faults")
    v, code, shots = best; save(code, shots); (new / "scene.txt").write_text(code); shorts.write(new / "review.json", v)
    if note:
        reuse(was, new, original, code, shots, tl)
    render.main(new, 100, 24)
    for d in ("frames-25-12", "stills"):      # the full pictures stay until the day has passed: a note then only redraws some shots
        shutil.rmtree(new / d, ignore_errors=True)


if __name__ == "__main__":
    e = pathlib.Path(sys.argv[1]).resolve()
    try:
        main(e, shorts.read(e / "script.json"), shorts.read(e / "timeline.json"), shorts.read(e / "new/rework.json")["note"] if sys.argv[2:] == ["rework"] else "")
    except shorts.PlanLimit as x:
        shorts.log(str(x)); sys.exit(3)
