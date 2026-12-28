"""Scores a Blender video before it may be posted: .venv/bin/python blender/review.py <episode folder> [video file]
Three frames of every shot go to two separate reviewers. The average counts, and a fault either of them calls serious stops it. Writes review.json, with the changes that would raise the score most."""
import concurrent.futures as cf, pathlib, subprocess, sys
from PIL import Image, ImageDraw
HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
import builds, shorts

P = shorts.obj(shot={"type": "string"}, problem={"type": "string"}, fix={"type": "string"}, serious={"type": "boolean"})
SCHEMA = shorts.obj(score={"type": "number"}, best={"type": "string"}, improvements={"type": "array", "minItems": 3, "maxItems": 8, "items": shorts.GAIN}, problems={"type": "array", "items": P})


def verdict(reviews, floor):
    """Average score, and whether it may be posted."""
    score = round(sum(r["score"] for r in reviews) / len(reviews), 1); bad = [p for r in reviews for p in r["problems"] if p["serious"]]
    return {"score": score, "ok": score >= floor and not bad, "scores": [r["score"] for r in reviews], "problems": [p for r in reviews for p in r["problems"]],
            "improvements": shorts.account(min(reviews, key=lambda r: r["score"])["improvements"], score)}      # of the stricter one: both lists together would count the same loss twice


def sheets(ep, video, shots, duration):
    out = ep / "review"; out.mkdir(exist_ok=True); [p.unlink() for p in out.glob("*.jpg")]; ends = [t for _, t in shots[1:]] + [duration]; jobs = [(i, k, t + (e - t) * f) for i, ((_, t), e) in enumerate(zip(shots, ends)) for k, f in enumerate((.06, .5, .94))]
    grab = lambda j: subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", f"{j[2]:.3f}", "-i", str(video), "-frames:v", "1", "-vf", "scale=320:-2", str(out / f"f{j[0]:02}{j[1]}.jpg")], check=True)
    with cf.ThreadPoolExecutor(4) as e: list(e.map(grab, jobs))
    names = []
    for a in range(0, len(shots), 6):
        im = Image.new("RGB", (6 * 320 + 20, 3 * 569), "white")
        for i in range(a, min(a + 6, len(shots))):
            for k in range(3): c = i - a; im.paste(Image.open(out / f"f{i:02}{k}.jpg"), (c % 2 * 980 + k * 320, c // 2 * 569)); ImageDraw.Draw(im).rectangle((c % 2 * 980, c // 2 * 569, c % 2 * 980 + 46, c // 2 * 569 + 16), fill="white"); ImageDraw.Draw(im).text((c % 2 * 980 + 6, c // 2 * 569 + 2), shots[i][0], fill="red")
        names.append(f"sheet{a // 6 + 1}.jpg"); im.save(out / names[-1], quality=90)
    return names


def bench_ask(s, names, plan):
    return f"""You are a strict art director and a mechanical engineer. Use Read to open every one of these: {', '.join(names)}. They show a vertical short video made with 3D animation. Each shot is three frames in a row (its start, middle and end), with the shot's name in red at the top left (the red name is not in the video), and two shots per line, left then right.
THE VIDEO, by shot, with the words spoken during each:
{plan}
THE LOOK IT AIMS FOR: {builds.BENCH_LOOK}
{builds.BENCH_REVIEW}
Judge it as a viewer on a phone would, against the best cutaway engineering shorts that get millions of views. Mark a problem serious only if an ordinary viewer would notice it and think the video is broken or wrong. Give a precise fix for each.
{builds.LOST_POINTS}
Score 1 to 10, one decimal allowed. Score honestly: it is compared with a fixed standard you are not told."""


def main(ep, video="video.mp4", note=""):
    s, tl, shots = shorts.read(ep / "script.json"), shorts.read(ep / "timeline.json"), shorts.read(ep / "shots.json")["shots"]; names = sheets(ep, ep / video, shots, tl["duration"]); ends = [t for _, t in shots[1:]] + [tl["duration"]]
    plan = "\n".join(f"{n} ({e - t:.1f}s): " + " ".join(w["word"] for w in tl["words"] if t <= w["start"] < e) for (n, t), e in zip(shots, ends))
    if s.get("format") == "bench":
        ask = bench_ask(s, names, plan)
    else: ask = f"""You are a strict art director and a physics teacher. Use Read to open every one of these: {', '.join(names)}. They show a vertical short video made with 3D animation. Each shot is three frames in a row (its start, middle and end), with the shot's name in red at the top left (the red name is not in the video), and two shots per line, left then right.
THE STORY, by shot, with the words spoken during each:
{plan}
THE LOOK IT AIMS FOR: {s['visual_style']}
Judge it as a viewer on a phone would, against the best realistic 3D story shorts that get millions of views. Look at every shot for: anything that could not happen in the real world (floating, sinking into or passing through something, no support, wrong shadows, an object that changes size, place or number between shots without a reason), bodies or hands that look broken or do not hold what they should hold, a subject that is cut off, hidden, too small or behind the captions, a picture that does not show what the words say, ugly or crude objects, and shots that hardly change. Things may differ for a good reason: time passes, ice melts, and people move things between shots.
Mark a problem serious only if an ordinary viewer would notice it and think the video is broken or wrong. Give a precise fix for each.
{builds.LOST_POINTS}
Score 1 to 10, one decimal allowed. Score honestly: it is compared with a fixed standard you are not told."""
    if note: ask += f'\nThe owner asked for this change: {note}\nIf the pictures do not clearly show that it was done, add a serious problem with shot "NOTE" that says what is still missing.'
    with cf.ThreadPoolExecutor(2) as e: r = list(e.map(lambda _: shorts.claude(ask, SCHEMA, tools="Read", cwd=ep / "review", timeout=900, model="opus"), range(2)))
    v = verdict(r, shorts.CFG["min_score"]); shorts.write(ep / "review.json", v); shorts.log(f"Picture score {v['score']}/10 {v['scores']}, {'passed' if v['ok'] else 'not passed'}")
    return v


if __name__ == "__main__":
    v = main(pathlib.Path(sys.argv[1]).resolve(), *sys.argv[2:])
    print("WHERE THE POINTS WENT")
    for g in v["improvements"]: print(f"-{g['points']} {g['shots']} | {g['lost']} | CHANGE: {g['change']}")
    for p in v["problems"]: print("SERIOUS" if p["serious"] else "minor", p["shot"], "|", p["problem"], "| FIX:", p["fix"])
