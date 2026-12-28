"""Builds a video from its shot list: .venv/bin/python blender/render.py <episode folder> [percent] [fps] [shots at once]
The folder holds script.json, timeline.json (from the voice) and shots.json: {"scene": "lighthouse", "shots": [[shot, start second], ...]}; the scene is a file beside this one. Finished frames are kept, so running it again carries on."""
import concurrent.futures as cf, fcntl, pathlib, subprocess, sys
HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
import shorts

BLENDER = "/Applications/Blender.app/Contents/MacOS/Blender"


def plan(shots, duration, fps):
    """[(shot, frame count)], cut on whole frames so nothing drifts from the voice."""
    cuts = [round(t * fps) for _, t in shots] + [int(duration * fps)]
    assert cuts[0] == 0 and all(a < b for a, b in zip(cuts, cuts[1:])), "shots must start at 0 and go forward"
    return [(s, b - a) for (s, _), a, b in zip(shots, cuts, cuts[1:])]


def captions(tl, path):
    """Small plain white captions, at most two short lines."""
    groups = []
    for w in tl["words"]:
        g = groups[-1] if groups else None
        if g and g[0]["scene"] == w["scene"] and len(g) < 7 and g[-1]["word"][-1] not in ".?!" and not (g[-1]["word"][-1] == "," and len(g) > 3):
            g.append(w)
        else:
            groups.append([w])
    at = lambda s: f"{int(s // 3600)}:{int(s // 60 % 60):02}:{s % 60:05.2f}"
    out = ["[Script Info]", "PlayResX: 1080", "PlayResY: 1920", "WrapStyle: 0", "[V4+ Styles]",
           "Format: Name,Fontname,Fontsize,PrimaryColour,OutlineColour,BackColour,Bold,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV",
           "Style: C,Helvetica Neue,64,&H00FFFFFF,&H50000000,&H70000000,1,1,2.5,2,2,170,170,560", "[Events]", "Format: Layer,Start,End,Style,Text"]
    for g, n in zip(groups, groups[1:] + [None]):
        end = min(g[-1]["end"] + .3, n[0]["start"]) if n else g[-1]["end"] + .5
        out.append(f"Dialogue: 0,{at(g[0]['start'])},{at(end)},C,{' '.join(w['word'] for w in g)}")
    path.write_text("\n".join(out))


def headline(tl, sj, frames, fps, path):
    """Engineering videos: big words at the top that arrive as they are spoken, the ones in `keys` in yellow, and part names with a line that follows the part."""
    at = lambda s: f"{int(s // 3600)}:{int(s // 60 % 60):02}:{s % 60:05.2f}"; bare = lambda w: w.lower().strip(".,?!:;\"'"); keys = {bare(k) for k in sj.get("keys", [])}
    out = ["[Script Info]", "PlayResX: 1080", "PlayResY: 1920", "WrapStyle: 2", "[V4+ Styles]", "Format: Name,Fontname,Fontsize,PrimaryColour,OutlineColour,BackColour,Bold,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV",
           "Style: H,Arial Rounded MT Bold,92,&H00FFFFFF,&H40301808,&H80200F05,0,1,4,3,8,60,60,250", "Style: L,Arial Rounded MT Bold,52,&H00FFFFFF,&H40301808,&H80200F05,0,1,2,1,7,0,0,0", "[Events]", "Format: Layer,Start,End,Style,Text"]
    groups = []
    for w in tl["words"]:
        g = groups[-1] if groups else None
        if g and g[0]["scene"] == w["scene"] and sum(len(x["word"]) + 1 for x in g) + len(w["word"]) <= 31 and g[-1]["word"][-1] not in ".?!" and not (g[-1]["word"][-1] == "," and len(g) > 3):
            g.append(w)
        else:
            groups.append([w])
    for i in range(len(groups) - 1, 0, -1):      # a lone last word joins the words before it
        if len(groups[i]) == 1 and groups[i - 1][-1]["word"][-1] not in ".?!" and groups[i - 1][0]["scene"] == groups[i][0]["scene"]: groups[i - 1] += groups.pop(i)
    for g, n in zip(groups, groups[1:] + [None]):
        end = min(g[-1]["end"] + .35, n[0]["start"]) if n else g[-1]["end"] + .8; total = sum(len(w["word"]) + 1 for w in g); lines, used = [[]], 0      # split where both lines come out about as wide
        for w in g:
            if total > 17 and len(lines) == 1 and lines[0] and used + len(w["word"]) / 2 > total / 2: lines.append([])
            lines[-1].append(w); used += len(w["word"]) + 1
        word = lambda w: (lambda ms: "{\\alpha&HFF&\\1c" + ("&H3CC9FF&" if bare(w["word"]) in keys else "&HFFFFFF&") + f"\\t({ms},{ms + 110},\\alpha&H00&)}}{w['word']}")(max(0, round((w["start"] - g[0]["start"]) * 1000) - 60))
        out.append(f"Dialogue: 1,{at(g[0]['start'])},{at(end)},H," + "\\N".join(" ".join(word(w) for w in l) for l in lines))
    for (s, _), t0 in zip(plan(sj["shots"], tl["duration"], fps), [round(t * fps) / fps for _, t in sj["shots"]]):
        f = frames / f"{s}_labels.json"
        for l in shorts.read(f, []) if f.exists() else []:
            x, y = l["at"]; wide = round(len(l["text"]) * 36.5); left = x < 540; x0 = max(60, x) if left else min(1020, x) - wide; c = "&H3CC9FF&" if l["gold"] else "&HFFFFFF&"; near = x0 + wide if left else x0; n = len(l["path"])
            for i, (px, py) in enumerate(l["path"]):
                a = f"{255 - round(255 * min(1, (i + 1) / (fps * .25), (n - i) / (fps * .2))):02X}"; s0 = t0 + l["start"] + i / fps; fx = f"{{\\pos(0,0)\\bord0\\shad0\\alpha&H{a}&\\1c{c}\\p1}}"; dx, dy = px - near, py - y - 66; k = max(1, (dx * dx + dy * dy) ** .5) / 1.6; ex, ey = -dy / k, dx / k
                p = lambda *q: " ".join(f"{u:.0f} {v:.0f}" for u, v in q); bar = f"m {x0} {y + 64} l {x0 + wide} {y + 64} {x0 + wide} {y + 69} {x0} {y + 69} "; q = [(near + ex, y + 66 + ey), (px + ex, py + ey), (px - ex, py - ey), (near - ex, y + 66 - ey)]; r = 8
                out.append(f"Dialogue: 0,{at(s0)},{at(s0 + 1 / fps)},L,{fx}{bar}m {p(q[0])} l {p(*q[1:])} m {px - r} {py} b {px - r} {py - r * 1.3:.0f} {px + r} {py - r * 1.3:.0f} {px + r} {py} b {px + r} {py + r * 1.3:.0f} {px - r} {py + r * 1.3:.0f} {px - r} {py}")
                out.append(f"Dialogue: 0,{at(s0)},{at(s0 + 1 / fps)},L,{{\\pos({x0},{y})\\alpha&H{a}&\\1c{c}}}{l['text']}")
    path.write_text("\n".join(out))


def main(ep, pct=100, fps=24, jobs=2):
    tl = shorts.read(ep / "timeline.json"); sj = shorts.read(ep / "shots.json"); todo = plan(sj["shots"], tl["duration"], fps); frames = ep / f"frames-{pct}-{fps}"; frames.mkdir(exist_ok=True)

    def one(x):
        s, n = x
        if all((frames / f"{s}_{i:04d}.jpg").exists() for i in range(1, n + 1)) and ("keys" not in sj or (frames / f"{s}_labels.json").exists()):
            return
        r = subprocess.run([BLENDER, "-b", "--factory-startup", "-P", str(HERE / f"{sj['scene']}.py"), "--", s, str(frames), str(pct), str(fps), repr(n / fps)], capture_output=True, text=True)
        done = [l for l in r.stdout.splitlines() if l.startswith("DONE")]
        shorts.log(done[0] if done else f"{s} FAILED: {(r.stdout + r.stderr)[-600:]}")
    with open(shorts.STATE / "blender.lock", "w") as lock, cf.ThreadPoolExecutor(jobs) as e:
        fcntl.flock(lock, fcntl.LOCK_EX)      # one video at a time: two would fill the memory
        list(e.map(one, todo))
    names = [frames / f"{s}_{i:04d}.jpg" for s, n in todo for i in range(1, n + 1)]
    gone = [p.name for p in names if not p.exists()]
    if gone:
        raise SystemExit(f"{len(gone)} frames missing, first {gone[0]}. Run it again to carry on")
    (frames / "list.txt").write_text("".join(f"file '{p}'\nduration {1 / fps:.6f}\n" for p in names))
    headline(tl, sj, frames, fps, ep / "captions.ass") if "keys" in sj else captions(tl, ep / "captions.ass")
    out = ep / ("video.mp4" if pct == 100 else f"rough-{pct}.mp4"); tmp = out.with_suffix(".tmp.mp4")
    top = shorts.bitrate(len(names) / fps, 9500)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(frames / "list.txt"), "-i", str(ep / "voice.wav"), "-i", str(ep / "music.wav"), "-i", str(shorts.effects(ep, tl)),
                    "-filter_complex", shorts.MIX + f";[0:v]fps={fps},scale=1080:1920:flags=lanczos,ass={ep / 'captions.ass'},format=yuv420p[v]", "-map", "[v]", "-map", "[a]",
                    "-c:v", "libx264", "-crf", "18", "-maxrate", f"{top}k", "-bufsize", f"{top * 2}k", "-preset", "medium", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-t", f"{len(names) / fps:.3f}", str(tmp)], check=True)
    if pct == 100:
        shorts.check_video(tmp, len(names) / fps)
    tmp.rename(out); shorts.log(f"Ready: {out}")


if __name__ == "__main__":
    main(pathlib.Path(sys.argv[1]).resolve(), *map(int, sys.argv[2:]))
