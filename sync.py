"""Keeps this Mac and any other in step through the private GitHub repo: the program, its lessons, the scripts and drawings, and NEXT.md, which says what to make next.

Runs before and after every job. Videos, voices, accounts and keys never go in; each Mac rebuilds voice and video by itself."""
import datetime as dt, json, re, subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def _read(p, d):
    return json.loads(p.read_text()) if p.exists() else d


def covered(ep):
    """Nothing left to do for this day here. A day finished on another Mac arrives without its video, so it is drawn again from its scenes."""
    away = any((ep / "old" / f).exists() for f in ("scenes.js", "picks.json")) and not any((ep / v).exists() for v in ("video.mp4", "old/video.mp4")) and not _read(ep / "published.json", {})
    return bool(_read(ep / "status.json", {}).get("finished")) and not away


def next_up(root=ROOT, today=None):
    """NEXT.md: where every coming day stands, what to build next and what our viewers taught us."""
    today, lines, first = today or dt.date.today(), [], None
    for n in range(_read(root / "config.json", {}).get("days_ahead", 2) + 1):
        ep = root / "episodes" / str(today + dt.timedelta(days=n))
        s, st = _read(ep / "script.json", {}), _read(ep / "status.json", {})
        sent = _read(ep / "published.json", {})
        state = "posted or scheduled" if sent else "finished, waiting for a yes" if st.get("finished") else "drawing not finished" if (ep / "old/scenes.js").exists() else "script ready, not drawn" if s else "nothing yet, needs a new script"
        lines.append(f"- **{ep.name}**: {s.get('title', '(no title)')}: {state}")
        if not first and not sent and not st.get("finished"):
            first = f"{ep.name}, " + (f"\"{s['title']}\", {state}" if s else "a new script")
    v, i = _read(root / "state/viewers.json", {}), _read(root / "state/insights.json", {})
    out = ["# What comes next", "", f"Written by the program, {dt.datetime.now():%Y-%m-%d %H:%M}. `./shorts make` does the next one.", "", f"**Build next:** {first or 'nothing, the coming days are covered'}", "", *lines]
    if v.get("rules"):
        out += ["", "## What our viewers taught us", v["why"], *[f"- {r}" for r in v["rules"]]]
    if i.get("topics"):
        out += ["", "## Ideas in line", *[f"- {t['idea']}" for t in i["topics"]]]
    return "\n".join(out) + "\n"


def sync(log=print, root=ROOT):
    """Commit, take in the other Mac's work, push. A problem is logged and never stops a video."""
    git = lambda *a: subprocess.run(["git", "-C", str(root), *a], capture_output=True, text=True, timeout=180)
    try:
        if git("remote", "get-url", "origin").returncode:
            return False
        text, f = next_up(root), root / "NEXT.md"
        same = lambda t: re.sub(r"Written by the program, [\d: -]+", "", t)
        if not f.exists() or same(f.read_text()) != same(text):
            f.write_text(text)
        git("add", "-A")
        if git("diff", "--cached", "--quiet").returncode:
            git("commit", "-m", f"Update {dt.datetime.now():%Y-%m-%d %H:%M}")
        r = git("pull", "--rebase", "-X", "theirs", "origin", "main")  # in a rebase, "theirs" is this Mac's own work
        if r.returncode and "couldn't find remote ref" not in r.stderr:
            git("rebase", "--abort")
            log(f"GitHub: could not take in the other Mac's work: {r.stderr.strip()[-200:]}")
            return False
        r = git("push", "-u", "origin", "HEAD:main")
        if r.returncode:
            log(f"GitHub: could not push: {r.stderr.strip()[-200:]}")
        return not r.returncode
    except (subprocess.TimeoutExpired, OSError, ValueError) as e:
        log(f"GitHub: {str(e)[:200]}")
        return False


if __name__ == "__main__":
    print("In step with GitHub" if sync() else "Not synced")
