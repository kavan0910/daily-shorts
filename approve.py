"""Kavan's yes before anything is posted. Each day has up to two versions of the same story, episodes/<day>/old and /new; the one Kavan picks becomes video.mp4.

The mail goes out through the SpendLens account. Its settings are read when needed and never copied here."""
import datetime as dt, email.message, html, json, os, re, shutil, smtplib, ssl, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
EPISODES = ROOT / "episodes"
MAIL_ENV = ROOT.parent / "spendlens/.env.local"
LABELS = {"old": "Old look", "new": "New look (Blender)"}
DAY = re.compile(r"\d{4}-\d\d-\d\d(-noon|-katha[12])?")


def _read(p, default=None):
    return json.loads(p.read_text()) if p.exists() else default


def _write(p, obj):
    tmp = p.with_suffix(".tmp")
    tmp.write_text(json.dumps(obj, indent=1, ensure_ascii=False))
    tmp.replace(p)


def video(day, which):
    p = EPISODES / day / which / "video.mp4"
    return p if DAY.fullmatch(day) and which in LABELS and p.is_file() else None


def approved(ep):
    return _read(ep / "approval.json", {}).get("choice") in LABELS


def from_pro(ep):
    """Made on the MacBook Pro: changes go back there by note. {"test": true} is a short test, and a yes to it posts nothing."""
    return _read(ep / "pro.json")


def arrive(day, clip, title, test=True):
    """Put a clip from the MacBook Pro in Review and mail Kavan. A new clip for the same day replaces the last one and needs a new yes."""
    ep, clip = EPISODES / day, Path(clip)
    if not DAY.fullmatch(day) or not clip.is_file() or (ep.exists() and not from_pro(ep)) or _read(ep / "published.json"):
        raise ValueError("That day is taken or the clip is missing")
    (ep / "old").mkdir(parents=True, exist_ok=True)
    for f in ("approval.json", "mailed.json", "old/rework.json", "video.mp4"):
        (ep / f).unlink(missing_ok=True)
    _write(ep / "pro.json", {"test": test})
    _write(ep / "script.json", {"scenes": [], **_read(ep / "script.json", {}), "title": title})
    shutil.copy2(clip, ep / "old/video.tmp.mp4")
    (ep / "old/video.tmp.mp4").replace(ep / "old/video.mp4")
    return mail(ep)


def reworking(ep, which):
    """What Kavan sent back for this version, and how far the new one is. None when nothing is open."""
    r = _read(ep / which / "rework.json")
    if not r:
        return None
    work = ep / f"rework-{which}"; total, have = int((_read(ep / "timeline.json") or {}).get("duration", 0) * 24), len(list((work / "frames-100-24").glob("*.jpg")))
    done = min(99, have * 100 // total) if have and total else None
    return {"note": r["note"], "failed": bool(r.get("failed")), "percent": done, "text": "Stopped" if r.get("failed") else f"Final pictures, {done}%" if done is not None else "Making your changes" if work.is_dir() else "Waiting to start"}


def timed(folder, text):
    """Shot names such as e01 mean nothing to Kavan: show the time in the video instead."""
    at = dict((_read(folder / "shots.json") or {}).get("shots", []))
    return re.sub(r"\b[a-z]\d\d\b", lambda m: f"{int(at[m[0]] // 60)}:{int(at[m[0]] % 60):02}" if m[0] in at else m[0], str(text))


def days(limit=30):
    """What the Review tab shows, newest first."""
    out = []
    for ep in sorted((d for d in EPISODES.glob("????-??-??*") if DAY.fullmatch(d.name)), reverse=True):
        versions = [{"id": w, "label": _read(ep / "post.json", {}).get("labels", {}).get(w, n), "score": r.get("score"), "problems": [(p.get("problem") or p.get("fix", ""))[:200] for p in r.get("problems", [])][:5], "gains": [{"points": g["points"], **{k: timed(ep / w, g.get(k, "")) for k in ("shots", "lost", "change")}} for g in r.get("improvements", [])][:8], "megabytes": round(video(ep.name, w).stat().st_size / 1e6, 1),
                     "rework": reworking(ep, w), "made_from": (_read(ep / w / "notes.json") or [None])[-1]}
                    for w, n in LABELS.items() if video(ep.name, w) for r in [_read(ep / w / "review.json", {})]]
        if not versions:
            continue
        a, s, m, sent = _read(ep / "approval.json", {}), _read(ep / "script.json", {}), _read(ep / "post.json", {}), _read(ep / "published.json", {})
        out.append({"day": ep.name, "title": m.get("title") or s.get("title", ""), "caption": m.get("instagram_caption", ""), "script": [x["narration"] for x in s.get("scenes", [])], "versions": versions, "test": bool((from_pro(ep) or {}).get("test")),
                    "choice": a.get("choice"), "note": a.get("note", ""), "chosen_at": a.get("at"), "posts": [{"service": x["service"], "status": x["status"], "link": x.get("link")} for x in sent.values()]})
    return out[:limit]


def looks():
    return _read(ROOT / "config.json", {}).get("looks", ["old"])


def making():
    """Each coming day whose versions are not all finished, and how far each one is."""
    out = []
    for ep in sorted(d for d in EPISODES.glob("????-??-??*") if DAY.fullmatch(d.name)):
        if ep.name < str(dt.date.today()) or not any((ep / w).is_dir() for w in LABELS) or _read(ep / "approval.json", {}).get("choice"):
            continue
        said = []
        for w in looks():
            if not video(ep.name, w):
                total, have = int((_read(ep / "timeline.json") or {}).get("duration", 0) * 24), len(list((ep / w / "frames-100-24").glob("*.jpg")))
                done = min(99, have * 100 // total) if have and total else None
                said.append({"id": w, "text": "Drawing and checking" if done is None else f"Final pictures, {done}%", "percent": done})
        if said:
            out.append({"day": ep.name, "title": (_read(ep / "script.json") or {}).get("title"), "looks": said})
    return out


def spawn(*args):
    """Run a shorts command that outlives this process."""
    with open(ROOT / "logs/approved.log", "a") as f:
        subprocess.Popen([sys.executable, "-u", str(ROOT / "shorts.py"), *args], cwd=ROOT, stdout=f, stderr=f, start_new_session=True, env={**os.environ, "PATH": "/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin"})


def still_open(ep):
    """Stops a change to a day that is posted, on its way or approved."""
    if any(x["status"] != "refused" for x in _read(ep / "published.json", {}).values()):
        raise ValueError("This day is already posted or on its way")
    if approved(ep):  # a yes starts posting at once, so it cannot be changed or given twice
        raise ValueError("You already approved a version for this day")


def rework(day, which, note, start=True):
    """Kavan's note on one version. It is made again with it, and nothing is approved. The current one stays until the new one is ready."""
    if which not in LABELS or not video(day, which):
        raise ValueError("That version does not exist")
    note, ep = note.strip()[:1000], EPISODES / day
    if not note:
        raise ValueError("Write what should change first")
    still_open(ep)
    if (r := reworking(ep, which)) and not r["failed"]:
        raise ValueError("This version is already being changed")
    _write(ep / which / "rework.json", {"note": note, "at": dt.datetime.now().astimezone().isoformat(timespec="seconds")})
    (ep / "approval.json").unlink(missing_ok=True)  # an earlier "post neither" is open again
    if start and not from_pro(ep):
        spawn("rework")
    return {"day": day, "rework": which}


def choose(day, choice, note="", start=True):
    """choice: old, new, or none (post neither). A yes starts the posting."""
    if choice not in (*LABELS, "none") or (choice != "none" and not video(day, choice)) or not DAY.fullmatch(str(day)) or not (EPISODES / day).is_dir():
        raise ValueError("That version does not exist")
    ep = EPISODES / day
    still_open(ep)
    test = (from_pro(ep) or {}).get("test")
    if choice != "none" and not test:  # copied before the yes is saved, so a yes always has its video
        tmp = ep / "video.tmp.mp4"
        shutil.copy2(video(day, choice), tmp)
        tmp.replace(ep / "video.mp4")
    _write(ep / "approval.json", {"choice": choice, "note": str(note)[:1000], "at": dt.datetime.now().astimezone().isoformat(timespec="seconds")})
    if choice != "none" and start and not test:
        spawn("approved", day)
    return {"day": day, "choice": choice}


def settings(path=None):
    rows = (l.strip().split("=", 1) for l in (path or MAIL_ENV).read_text().splitlines() if "=" in l and not l.lstrip().startswith("#"))
    return {k.strip(): v.strip().strip("\"'") for k, v in rows}


def message(c, day, title, versions, link, again=None):
    """To SIGNIN_EMAIL_TO only: that is Kavan's own inbox, while ALERT_EMAIL_TO also has other people in it."""
    m = email.message.EmailMessage()
    m["Subject"], m["From"], m["To"] = f"{'Changed as you asked' if again else 'Ready for review'}: {title}", c["ALERT_EMAIL_FROM"] or c["SMTP_USER"], c["SIGNIN_EMAIL_TO"]
    rows = [f"{v['label']}: " + (f"picture score {v['score']}/10" if v["score"] is not None else "not scored") for v in versions]
    nice = f"{dt.date.fromisoformat(day[:10]):%A, %B} {int(day[8:10])}" + (f" on Katha Unheard, number {day[-1]} of 2," if "katha" in day else " at noon" if "noon" in day else "")
    ready = f"The {LABELS[again]} for {nice} was made again with your note." if again else f"The video for {nice} is ready."
    m.set_content(f"{ready}\n\n{title}\n\n" + "\n".join(rows) + f"\n\nWatch and approve: {link}\n\nNothing is posted until you approve one.\n")
    m.add_alternative(f"<div style='font:16px/1.5 -apple-system,sans-serif;max-width:480px'><p>{ready}</p><h2 style='margin:0 0 8px'>{html.escape(title)}</h2><ul>" + "".join(f"<li>{html.escape(r)}</li>" for r in rows) +
                      f"</ul><p><a href='{link}' style='display:inline-block;padding:12px 20px;background:#111;color:#fff;border-radius:10px;text-decoration:none'>Watch and approve</a></p><p style='color:#666'>Nothing is posted until you approve one.</p></div>", subtype="html")
    return m


def mail(ep, again=None):
    """Tell Kavan once for every new set of versions, and when the version `again` was made again."""
    d = next((d for d in days(99) if d["day"] == ep.name), None)
    have = sorted(v["id"] for v in d["versions"]) if d else []
    if not have or d["choice"] or (not again and _read(ep / "mailed.json") == have):
        return False
    c = settings()
    host = json.loads((ROOT / "config.json").read_text())["dashboard_host"]
    with smtplib.SMTP(c["SMTP_HOST"], int(c["SMTP_PORT"]), timeout=30) as s:
        s.starttls(context=ssl.create_default_context())
        s.login(c["SMTP_USER"], "".join(c["SMTP_PASS"].split()))  # Gmail shows app passwords with spaces
        s.send_message(message(c, d["day"], d["title"], d["versions"], f"https://{host}/#review", again))
    _write(ep / "mailed.json", have)
    return True
