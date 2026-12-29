"""Learning from our own videos: spot what takes off, make more of that kind, and keep testing new things.

Plain code, no Claude tokens. YouTube views are read every hour from our public page; TikTok and Instagram numbers come from the daily check."""
import datetime as dt, json, re, statistics

SHAPES = ("build", "goal", "evolution")
TIMES, FLOOR, PEERS = 3, 300, 3  # a hit: 3 times our usual, at least 300 views, and at least 3 other videos to compare with
MAX_FOLLOWUPS, FRESH_DAYS, STREAK = 12, 45, 4
PATIENCE = 25  # videos without a single hit before the idea itself should change


def _read(p, d):
    try:
        return json.loads(p.read_text())
    except (OSError, ValueError):
        return d


def _now():
    return dt.datetime.now(dt.timezone.utc)


def watch_own(base):
    """Hourly: our public YouTube numbers, so a rising video is noticed the same day."""
    import watcher
    vids, own, t = watcher.parse_channel(watcher.get(f"https://www.youtube.com/channel/{base.CFG['youtube_channel']}/shorts?hl=en&gl=US")), _read(base.STATE / "own.json", {}), _now()
    for v in vids:
        r = own.setdefault(v["id"], {"title": v["title"], "snaps": []})
        if not r["snaps"] or r["snaps"][-1][1] != v["views"]:
            r["snaps"] = (r["snaps"] + [[t.isoformat(), v["views"]]])[-400:]
    base.write(base.STATE / "own.json", own)
    for h in hits(base.STATE, "youtube"):
        r = next((r for r in own.values() if r["title"] == h["title"]), None)
        if r and not r.get("told"):
            r["told"] = True
            base.write(base.STATE / "own.json", own)
            base.log(f"Growth: \"{h['title']}\" is taking off: {h['views']} views, {h['times']}x our usual")
            base.notify(f"Taking off: {h['title']} ({h['views']} views). Similar videos are next.")


def table(state, platform):
    """One row per published video on this platform, newest first."""
    own = {re.sub(r"\W", "", r["title"]).lower(): r for r in _read(state / "own.json", {}).values()} if platform == "youtube" else {}
    stats = {(r["date"], r.get("track", "main")): r for r in _read(state / "metrics.json", {}).values() if r["service"] == platform}
    rows, seen = [], _read(state / "history.json", {}).get("posts", {})
    for d in sorted((state.parent / "episodes").glob("????-??-??*"), reverse=True):
        m = re.fullmatch(r"(\d{4}-\d\d-\d\d)(-tiktok|-noon)?", d.name)
        rec = next((r for r in _read(d / "published.json", {}).values() if r.get("service") == platform and r.get("status") == "sent"), None) if m else None
        if not rec:
            continue
        s, date, track = _read(d / "script.json", {}), m[1], m[2][1:] if m[2] else "main"
        r = stats.get((date, track), {})
        views = max([x[1] for x in own.get(re.sub(r"\W", "", s.get("title", "")).lower(), {}).get("snaps", [])] + [x.get("views") or 0 for x in r.get("snapshots", [])] + [x[1] or 0 for x in seen.get(f"{platform}:{d.name}", {}).get("snaps", [])] + [(rec.get("numbers") or {}).get("views") or 0])
        at = rec.get("at") or r.get("sent")
        age = (_now() - dt.datetime.fromisoformat(at.replace("Z", "+00:00"))).total_seconds() / 3600 if at else 0
        rows.append({"id": d.name, "date": date, "title": s.get("title", ""), "topic": s.get("topic", ""), "hook": (s.get("scenes") or [{}])[0].get("narration", "")[:160], "shape": s.get("shape"), "trend": s.get("trend"),
                     "follows": (s.get("plan") or {}).get("follows"), "views": views, "age_h": round(age, 1)})
    return rows


def hits(state, platform):
    """Our videos far above our usual. Comparing with videos that had at least as long to grow would hide nothing, so a young hit still counts."""
    rows, out = table(state, platform), []
    for r in rows:
        peers = [x["views"] for x in rows if x is not r and x["age_h"] >= 20]
        if len(peers) < PEERS or r["views"] < FLOOR or r["age_h"] > FRESH_DAYS * 24:
            continue
        usual = max(statistics.median(peers), 1)
        if r["views"] >= TIMES * usual:
            out.append({**r, "times": round(r["views"] / usual, 1), "usual": int(usual)})
    return sorted(out, key=lambda r: -r["views"])


def planned(state, platform):
    """Scripts already written, newest first, posted or not: these count when taking turns."""
    out = []
    for d in sorted((state.parent / "episodes").glob("????-??-??*"), reverse=True):
        if re.fullmatch(r"\d{4}-\d\d-\d\d" + ("-tiktok" if platform == "tiktok" else "(-noon)?"), d.name):
            s = _read(d / "script.json", {})
            if s:
                out.append({"id": d.name, "shape": s.get("shape"), "plan": s.get("plan") or {}})
    return out


def decide(state, platform):
    """After a hit, four of every five videos follow it, because hits come in streaks; the fifth tries something new. A family that stops working is dropped."""
    rows, made = {r["id"]: r for r in table(state, platform)}, planned(state, platform)
    for h in hits(state, platform):
        family = [m["id"] for m in made if m["plan"].get("follows") == h["id"]]
        done = [rows[i] for i in family if i in rows and rows[i]["age_h"] >= 48]
        if len(family) >= MAX_FOLLOWUPS or (len(done) >= 2 and all(r["views"] < h["usual"] for r in done[:2])):
            continue
        streak = next((n for n, m in enumerate(made) if m["plan"].get("mode") != "follow"), len(made))
        return {"mode": "explore", "follows": None} if streak >= STREAK else {"mode": "follow", "follows": h["id"], "hit": h}
    return {"mode": "explore", "follows": None}


def shape_scores(state, platform):
    out = {}
    for r in table(state, platform):
        if r["shape"] in SHAPES and r["age_h"] >= 24:
            out.setdefault(r["shape"], []).append(r["views"])
    return {k: (len(v), int(statistics.median(v))) for k, v in out.items()}


def brief(state, platform):
    """What the script writer is told about our own results."""
    d, scores, recent = decide(state, platform), shape_scores(state, platform), [m["shape"] for m in planned(state, platform)[:6] if m["shape"]]
    lines = [f"\nOUR OWN RESULTS ON {platform.upper()} (these outrank every trend below):"]
    lines += [f"- Shape {k}: {n} videos, typically {v:,} views" for k, (n, v) in sorted(scores.items(), key=lambda x: -x[1][1])]
    if d["mode"] == "follow":
        h = d["hit"]
        lines += [f"- OUR HIT: \"{h['title']}\" reached {h['views']:,} views, {h['times']} times our usual. It opened: \"{h['hook']}\"",
                  f"YOUR JOB TODAY: make a sister video to that hit. Same kind of subject, same shape{' (' + h['shape'] + ')' if h['shape'] else ''}, same style of opening and title, but a new subject, new facts and a new surprise, so someone who loved the first wants this one too. Never a remake or part two."]
    else:
        fresh = [s for s in SHAPES if s not in recent[:2]]
        lines += [f"YOUR JOB TODAY: a test of something new for us, taken from the strongest lesson or idea below. Prefer the shape {' or '.join(fresh)}, which we have used least lately."]
    return "\n".join(lines) + "\n"


ENOUGH = 100  # views before a video's numbers say anything


def learn(base, watch):
    """Daily: compare how our Shorts held their viewers and turn the difference into rules for the next one. Asks Claude only when a new video has enough views."""
    f = base.STATE / "viewers.json"
    old = _read(f, {})
    scripts = {_read(d / "script.json", {}).get("title"): _read(d / "script.json", {}) for d in (base.STATE.parent / "episodes").glob("????-??-??")}
    rows = [{**r, "narration": [x["narration"] for x in scripts.get(r["title"], {}).get("scenes", [])]} for r in watch if r.get("watched")]
    known = sorted(r["id"] for r in rows if (r["views"] or 0) >= ENOUGH)
    out = {**old, "rows": [{k: v for k, v in r.items() if k != "narration"} for r in rows]}
    base.write(f, out)
    if len(known) < 2 or known == old.get("compared"):
        return
    S = {"type": "string"}
    r = base.claude(f"""These are our own YouTube Shorts with YouTube's figures: `stayed` = % who did not swipe away, `watched` = average % of the video seen, `at_30s` = % still there at 0:30.
{json.dumps(rows, ensure_ascii=False)}
OUR RULES SO FAR: {json.dumps(old.get("rules", []), ensure_ascii=False)}
YouTube shows a Short to more people when more of them stay, so the first ten seconds decide. Compare the best holder with the weakest, sentence by sentence, above all the first 30 seconds: subject, first line, how soon the surprise comes, what the viewer waits for. Videos under {ENOUGH} views prove nothing, and with fewer than 8 videos each finding is an early sign, not a law.
`why`: two or three plain sentences for the owner: which video held people better, by how much, and the likeliest reason. `rules`: 3 to 5 short, concrete instructions for the next script and its first pictures, most useful first. Keep the old rules the numbers still support. We only make videos in which a machine everybody knows is built up from nothing, so say how each rule works there.""",
                    {"type": "object", "properties": {"why": S, "rules": {"type": "array", "minItems": 3, "maxItems": 5, "items": S}}, "required": ["why", "rules"], "additionalProperties": False}, model=base.CFG["model"])
    base.write(f, {**out, "why": r["why"], "rules": r["rules"], "compared": known, "date": str(dt.date.today())})
    base.log("Learned from our viewers: " + r["why"])


def viewers(state):
    """What the writer, the judge and the animator are told."""
    r = _read(state / "viewers.json", {})
    if not r.get("rules"):
        return ""
    held = "; ".join(f"\"{x['title']}\": {x['stayed']}% stayed, {x['at_30s']}% still watching at 0:30, {x['views']} views" for x in r["rows"] if (x["views"] or 0) >= ENOUGH)
    return f"WHAT OUR OWN VIEWERS DID (measured; follow these unless they break a fact or safety rule): {held}\n- " + "\n- ".join(r["rules"]) + "\n"


def stamp(script, state, day, platform):
    """Record why this video was made, so its result teaches us something."""
    d = decide(state, platform)
    return {**script, "platform": platform, "plan": {"mode": d["mode"], "follows": d["follows"]}}
