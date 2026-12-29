"""Katha's pictures, all free and on this Mac: paint a frame, change it, let LTX-2.5 act it out, cut the shots together. The standard they follow is KATHA_STYLE.md.
Needs .venv-art (uv venv --python 3.12 .venv-art && uv pip install --python .venv-art/bin/python mflux) and the Phosphene app, open, with LTX-2.5 downloaded."""
import json, re, subprocess, time, urllib.error, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent
STYLE = "Style: a frame from a prestige hand-drawn epic animated film, textured dark ink linework with fine hatching in the shadows, two-tone cel shadows cut hard across the face, warm golden rim light, richly painted atmospheric background with visible brush strokes, film grain, shallow depth. No text."
MOVE = "Hand-drawn 2D animated film, ink outlines and cel shading, dramatic light. "


def _mflux(tool, model, base, out, prompt, steps, seed, *extra):
    Path(out).unlink(missing_ok=True)  # mflux never overwrites: it would write name_1.png and leave the old picture here
    r = subprocess.run([ROOT / f".venv-art/bin/{tool}", "--model", model, "--base-model", base, "--prompt", prompt, "--width", "768", "--height", "1360", "--steps", str(steps), "--seed", str(seed), "--mlx-cache-limit-gb", "1", "--low-ram", "--output", str(out), *extra], capture_output=True, text=True, timeout=900)
    if r.returncode or not Path(out).exists():
        raise RuntimeError(f"The picture was not painted: {r.stderr[-300:]}")
    return Path(out)


def paint(out, prompt, seed=7):
    """A new picture from words. Use it for master portraits and places."""
    return _mflux("mflux-generate-z-image-turbo", "mflux-community/z-image-turbo-mflux-q4", "z-image-turbo", out, f"{prompt} {STYLE}", 8, seed)


def repaint(out, prompt, refs, seed=7):
    """A new shot or expression of somebody already painted: refs[0] is the master portrait."""
    return _mflux("mflux-generate-flux2-edit", "mflux-community/flux2-klein-4b-mflux-q4", "flux2-klein-4b", out, prompt, 4, seed, "--image-paths", *map(str, refs))


def port():
    """Phosphene picks its own port, so ask macOS which one the app listens on."""
    pids = subprocess.run(["pgrep", "-f", "Phosphene.app/Contents/Resources/studio"], capture_output=True, text=True).stdout.split()
    found = subprocess.run(["lsof", "-nP", "-a", "-iTCP", "-sTCP:LISTEN", "-p", ",".join(pids)], capture_output=True, text=True).stdout if pids else ""
    m = re.search(r"127\.0\.0\.1:(\d+)", found)
    if not m:
        raise RuntimeError("Open the Phosphene app first")
    return m[1]


def act(picture, action, seconds=2.7, seed=7, wait=2400, size=(576, 1024)):
    """LTX-2.5 moves a painted picture, with its own sound. Returns the clip, at 24 pictures a second."""
    base = f"http://127.0.0.1:{port()}"
    form = {"mode": "i2v", "image": str(Path(picture).resolve()), "prompt": MOVE + action, "width": size[0], "height": size[1], "frames": frames(seconds), "frame_rate": 24, "quality": "balanced", "seed": seed, "enhance": "false", "hdr": "false", "upscale": "off", "accel": "off", "temporal_mode": "native", "loras": "[]", "preset_label": f"Katha {Path(picture).stem}"}
    try:
        job = json.load(urllib.request.urlopen(base + "/queue/add", urllib.parse.urlencode(form).encode(), timeout=60))["id"]
    except urllib.error.HTTPError as e:
        raise RuntimeError(f"Phosphene refused the shot: {e.read().decode()[:300]}")
    s = json.load(urllib.request.urlopen(base + "/status", timeout=60))
    got = next(((int(j["params"]["width"]), int(j["params"]["height"])) for j in [s.get("current"), *s["queue"], *s["history"]] if j and j["id"] == job), size)
    if got != tuple(size):  # it quietly makes a shot smaller when this Mac's memory is too small for the size
        urllib.request.urlopen(base + "/queue/remove", urllib.parse.urlencode({"id": job}).encode(), timeout=60)
        raise RuntimeError(f"Phosphene would shrink the shot to {got[0]}x{got[1]}")
    end = time.time() + wait
    while time.time() < end:
        for h in json.load(urllib.request.urlopen(base + "/status", timeout=60))["history"]:
            if h["id"] == job:
                if h["status"] != "done":
                    raise RuntimeError(f"The shot failed: {h.get('error')}")
                return Path(h["output_path"])
        time.sleep(8)
    raise RuntimeError("The shot took too long")


def frames(seconds):
    """LTX only takes 8n+1 frames."""
    return max(25, round(seconds * 24 / 8) * 8 + 1)


def cut(shots, out):
    """[(clip, start, end)] cut hard together into 1080x1920 at 30 a second, each with its own sound."""
    ins, f = [], []
    for i, (clip, a, b) in enumerate(shots):
        ins += ["-i", str(clip)]
        f.append(f"[{i}:v]trim={a}:{b},setpts=PTS-STARTPTS,scale=1080:1920:flags=lanczos,unsharp=5:5:0.6,noise=alls=5:allf=t,fps=30,setsar=1[v{i}];[{i}:a]atrim={a}:{b},asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=stereo,afade=t=in:d=0.06,afade=t=out:st={b - a - .08:.3f}:d=0.08[a{i}]")
    f.append("".join(f"[v{i}][a{i}]" for i in range(len(shots))) + f"concat=n={len(shots)}:v=1:a=1[v][m];[m]loudnorm=I=-16:TP=-1.5[a]")
    subprocess.run(["ffmpeg", "-v", "error", "-y", *ins, "-filter_complex", ";".join(f), "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-crf", "17", "-preset", "slow", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", str(out)], check=True)
    return Path(out)
