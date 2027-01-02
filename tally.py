"""Real numbers for our own posts on YouTube and Instagram, read every hour from public pages, logged out, with no Claude tokens.

YouTube shows views and likes. Instagram shows views only when signed in, so those come once a day from shorts.browser_check.
A number we could not read stays unknown (None). It is never written as 0."""
import datetime as dt, fcntl, json, re, subprocess, time, urllib.request

import growth
import shorts as base

FILE = base.STATE / "history.json"
SITES = {"youtube": ("YouTube", "@onestrangereason", "https://www.youtube.com/@onestrangereason"),
         "instagram": ("Instagram", "@cine.clipslover", "https://www.instagram.com/cine.clipslover/")}
HOURLY = 12  # the newest posts are read every hour, older ones once a day


def now():
    return dt.datetime.now(dt.timezone.utc)


def number(s):
    from scout import count
    return count(s.replace(" ", "")) if s else None


def flat(s):
    return re.sub(r"\W", "", s or "").lower()


def due(r):
    """Scheduled in the browser, and its time has passed. Its public page tells whether it really went out."""
    return r.get("via") == "browser" and r.get("status") == "scheduled" and bool(r.get("at")) and dt.datetime.fromisoformat(r["at"]) < now()


def went_out(ep, platform):
    """A public page with a view count is proof the scheduled post is up."""
    for account, r in base.read(base.EPISODES / ep / "published.json", {}).items():
        if r.get("service") == platform and due(r):
            base.confirm(base.EPISODES / ep, account, status="sent")


def posts(platform):
    """Every published post on a platform, newest first: (episode folder, its record)."""
    out = []
    for d in reversed(base.episodes()):
        for r in base.read(d / "published.json", {}).values():
            if r.get("service") == platform and (r.get("status") == "sent" or due(r)):
                out.append((d, r))
    return out


# ---------- Reading pages ----------
def parse_youtube(html):
    v, l = re.search(r'"viewCount":"(\d+)"', html), re.search(r'"likeCount":"?(\d+)', html)
    return {"views": int(v[1]) if v else None, "likes": int(l[1]) if l else None}


def parse_went(html):
    """When YouTube really made it public, which wins over our plan: posts get moved in Studio."""
    m = re.search(r'"publishDate":"(\d{4}-\d\d-\d\dT[^"]+)"', html)
    return m[1] if m else None


def utc(at):
    return dt.datetime.fromisoformat(at).astimezone(dt.timezone.utc).isoformat()


def local_day(at):
    return str(dt.datetime.fromisoformat(at).astimezone().date())


def parse_instagram(text):
    m = re.search(r"([\d.,]+[KM]?) likes?, ([\d.,]+[KM]?) comments?", text or "")
    return {"likes": number(m[1]), "comments": number(m[2])} if m else {}


def parse_followers(text):
    m = re.search(r"([\d.,]+\s?(?:[KM]|thousand|million)?) (?:followers?|subscribers?)", text or "", re.I)
    return number(m[1]) if m else None


# ---------- Collecting ----------
def save(h, platform, ep, got, t):
    """Add a reading, filling anything unread from the last one. Unchanged numbers are stored at most every 6 hours."""
    if got.get("views") is not None:
        went_out(ep, platform)
    p = h["posts"].setdefault(f"{platform}:{ep}", {"snaps": []})
    last = p["snaps"][-1] if p["snaps"] else [None] * 5
    new = [got.get(k) if got.get(k) is not None else last[i + 1] for i, k in enumerate(("views", "likes", "comments", "shares"))]
    p["read"] = t.isoformat()
    if all(x is None for x in new):
        return
    if not p["snaps"] or new != last[1:] or (t - dt.datetime.fromisoformat(last[0])).total_seconds() > 6 * 3600:
        p["snaps"] = (p["snaps"] + [[t.isoformat(), *new]])[-2000:]


def followers(h, platform, n, t):
    f = h["followers"].setdefault(platform, [])
    if n is not None and (not f or f[-1][1] != n or f[-1][0][:10] != t.isoformat()[:10]):
        f.append([t.isoformat(), n])


def wanted(h, platform, t):
    for i, (d, r) in enumerate(posts(platform)):
        read = h["posts"].get(f"{platform}:{d.name}", {}).get("read")
        if i < HOURLY or not read or (t - dt.datetime.fromisoformat(read)).total_seconds() > 22 * 3600:
            yield d.name, r


def read_youtube(h, t):
    import watcher
    page = watcher.get(f"https://www.youtube.com/channel/{base.CFG['youtube_channel']}/shorts?hl=en&gl=US")
    m = re.search(r'"([\d.,]+ ?\w* subscribers?)\b', page)
    followers(h, "youtube", parse_followers(m[1]) if m else None, t)
    by_title = {flat(v["title"]): v for v in watcher.parse_channel(page)}
    for ep, r in wanted(h, "youtube", t):
        m = re.search(r"(?:v=|shorts/|youtu\.be/)([\w-]{11})", r.get("link") or "")
        listed = by_title.get(flat(base.read(base.EPISODES / ep / "script.json", {}).get("title")), {})
        vid = m[1] if m else listed.get("id")
        if vid:
            page = watcher.get(f"https://www.youtube.com/watch?v={vid}&hl=en&gl=US")
            got = parse_youtube(page)
            if at := parse_went(page):
                for account, x in base.read(base.EPISODES / ep / "published.json", {}).items():
                    if x.get("service") == "youtube" and x.get("at") != at:
                        base.confirm(base.EPISODES / ep, account, at=at)
            save(h, "youtube", ep, {**got, "comments": (r.get("numbers") or {}).get("comments")}, t)
            time.sleep(1)


def read_katha(t):
    """The second channel's public numbers. They stay in each video's own record, so they never mix with the first channel's totals."""
    import watcher
    for d in base.episodes(20, katha=True):
        done = base.read(d / "published.json", {})
        for r in done.values():
            m = re.search(r"(?:v=|shorts/|youtu\.be/)([\w-]{11})", r.get("link") or "")
            if r["service"] != "youtube" or not m or not r.get("at") or dt.datetime.fromisoformat(r["at"]) > t:
                continue
            page = watcher.get(f"https://www.youtube.com/watch?v={m[1]}&hl=en&gl=US")
            got = {k: v for k, v in parse_youtube(page).items() if v is not None}
            if "views" in got:
                r["at"] = parse_went(page) or r["at"]
                r["status"], r["numbers"] = "sent", {**(r.get("numbers") or {}), **got}
                base.write(d / "published.json", done)


def read_outside(h, t):
    """Videos on our channels that this Mac did not post: from the phone, YouTube Studio or another Mac."""
    import watcher
    ours = {r["link"][-11:]: (d.parent, account, r) for d in base.EPISODES.glob("*/published.json") for account, r in base.read(d, {}).items() if r.get("service") == "youtube" and r.get("link")}
    for track, platform, channel in (("main", "youtube", base.CFG["youtube_channel"]), ("katha", "katha", base.CFG["katha"]["channel"])):
        listed = watcher.get(f"https://www.youtube.com/channel/{channel}/shorts?hl=en&gl=US")
        if track == "katha":
            m = re.search(r'"([\d.,]+ ?\w* subscribers?)\b', listed)
            followers(h, "katha", parse_followers(m[1]) if m else None, t)
        for v in watcher.parse_channel(listed):
            ep, account, rec = ours.get(v["id"], (None, None, {}))
            if ep and rec.get("status") == "sent":
                continue
            page = watcher.get(f"https://www.youtube.com/watch?v={v['id']}&hl=en&gl=US")
            if ep:  # listed, so it is public, even if our plan says later
                base.confirm(ep, account, status="sent", at=parse_went(page) or t.isoformat())
                continue
            old = h.setdefault("outside", {}).get(v["id"], {})
            h["outside"][v["id"]] = {"title": v["title"], "track": track, "at": parse_went(page) or old.get("at") or t.isoformat()}
            save(h, platform, f"yt-{v['id']}", parse_youtube(page), t)


def outside(h, track):
    """The same videos, shaped like our own for the dashboard."""
    out, platform = [], "katha" if track == "katha" else "youtube"
    for vid, v in h.get("outside", {}).items():
        if v["track"] == track:
            x, snaps = latest(h, platform, f"yt-{vid}"), h["posts"].get(f"{platform}:yt-{vid}", {}).get("snaps", [])
            out.append({"id": f"yt-{vid}", "date": local_day(v["at"]), "posted": utc(v["at"]), "track": track, "title": v["title"], "thumb": f"/thumb/yt-{vid}.jpg",
                        "stats": {"youtube": {"status": "sent", "link": f"https://youtube.com/shorts/{vid}", "at": v["at"], **{k: x.get(k) for k in ("views", "likes", "comments", "shares")}, "history": [[s[0], s[1]] for s in snaps if s[1] is not None][-200:], "times": None}}})
    return out


def read_pages(h, t, problems):
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch()
        try:
            page = b.new_page(locale="en-US")

            def open_(url):
                page.goto(url, wait_until="domcontentloaded", timeout=20000)
                page.wait_for_timeout(1800)

            try:
                og = "() => document.querySelector('meta[property=\"og:description\"]')?.content || ''"
                open_(SITES["instagram"][2])
                followers(h, "instagram", parse_followers(page.evaluate(og)), t)
                late = {r["date"]: r["snapshots"][-1] for r in base.read(base.STATE / "metrics.json", {}).values() if r["service"] == "instagram" and r["snapshots"]}
                for ep, r in wanted(h, "instagram", t):
                    if (r.get("link") or "").startswith("https://www.instagram.com/"):
                        open_(r["link"])
                        b_ = late.get(ep[:10], {})
                        save(h, "instagram", ep, {**parse_instagram(page.evaluate(og)), "views": (r.get("numbers") or {}).get("views", b_.get("views")), "shares": b_.get("shares")}, t)
            except Exception as e:
                problems.append(f"Instagram: {str(e)[:100]}")
        finally:
            b.close()


def latest(h, platform, ep):
    s = h["posts"].get(f"{platform}:{ep}", {}).get("snaps")
    return dict(zip(("views", "likes", "comments", "shares"), s[-1][1:])) if s else {}


def total(values):
    known = [v for v in values if v is not None]
    return sum(known) if known else None


def collect():
    lock = open(base.STATE / "tally.lock", "w")
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        return
    h, t, problems = base.read(FILE, {}) or {}, now(), []
    for k in ("posts", "followers", "totals"):
        h.setdefault(k, {})
    try:
        base.ask_buffer()
    except (Exception, SystemExit) as e:
        problems.append(f"Instagram: {str(e)[:100]}")
    try:
        read_outside(h, t)
    except Exception as e:
        problems.append(f"Other videos on YouTube: {str(e)[:100]}")
    try:
        read_youtube(h, t)
    except Exception as e:
        problems.append(f"YouTube: {str(e)[:100]}")
    try:
        read_katha(t)
    except Exception as e:
        problems.append(f"Katha Unheard: {str(e)[:100]}")
    read_pages(h, t, problems)
    for p in (*SITES, "katha"):
        now_ = [v["stats"]["youtube"] for v in katha(h) if not v.get("soon")] if p == "katha" else [latest(h, p, d.name) for d, _ in posts(p)] + [v["stats"]["youtube"] for v in outside(h, "main") if p == "youtube"]
        row, rows = [total(x.get("views") for x in now_), total(x.get("likes") for x in now_)], h["totals"].setdefault(p, [])
        if row != [None, None]:
            rows.append([t.isoformat(), *row])
            h["totals"][p] = rows[-3000:]
    h.update(updated=t.isoformat(), problems=problems)
    base.write(FILE, h)
    base.log("Tally: " + ("; ".join(problems) if problems else "YouTube and Instagram read"))


# ---------- For the dashboard ----------
def thumb(ep):
    """A small picture from the finished video, made once. None until the video exists."""
    video, out = base.EPISODES / ep / "video.mp4", base.STATE / "thumbs" / f"{ep}.jpg"
    if ep.startswith("yt-"):  # posted from elsewhere, so YouTube's own picture
        if not out.exists():
            import watcher
            out.parent.mkdir(exist_ok=True)
            for name in ("oardefault", "hqdefault"):
                try:
                    out.write_bytes(urllib.request.urlopen(urllib.request.Request(f"https://i.ytimg.com/vi/{ep[3:]}/{name}.jpg", headers={"User-Agent": watcher.UA}), timeout=15).read())
                    break
                except OSError:
                    continue
        return out if out.exists() else None
    if not video.exists():
        return None
    if not out.exists() or out.stat().st_mtime < video.stat().st_mtime:
        out.parent.mkdir(exist_ok=True)
        tmp = out.with_suffix(f".{time.time_ns()}.tmp.jpg")
        r = subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", "1", "-i", str(video), "-frames:v", "1", "-vf", "scale=360:-2", "-q:v", "4", str(tmp)], timeout=20)
        if r.returncode or not tmp.exists():
            return None
        tmp.replace(out)
    return out


def gained(rows, i, hours=24):
    """How much a running total grew in the last day. None until readings cover most of a day."""
    rows = [r for r in rows if r[i] is not None]
    if not rows:
        return None
    cut = dt.datetime.fromisoformat(rows[-1][0]) - dt.timedelta(hours=hours)
    before = [r for r in rows if dt.datetime.fromisoformat(r[0]) <= cut + dt.timedelta(hours=4)]
    return rows[-1][i] - before[-1][i] if before else None


def upcoming():
    out, today = [], dt.date.today()
    for n in range(base.CFG["days_ahead"] + 1):
        day = str(today + dt.timedelta(days=n))
        for name in [day] + ([f"{day}-noon"] if base.CFG.get("noon", {}).get("on") and (n == 1 or (base.EPISODES / f"{day}-noon").exists()) else []):
            d = base.EPISODES / name
            recs = [r for r in base.read(d / "published.json", {}).values()]
            if n == 0 and any(r["status"] == "sent" for r in recs):
                continue
            st, s = base.read(d / "status.json", {}), base.read(d / "script.json", {})
            busy = d.exists() and time.time() - max([f.stat().st_mtime for f in d.iterdir()] + [d.stat().st_mtime]) < 1800 and bool(s)
            state = "ready" if st.get("finished") else "making" if busy else "failed today" if st.get("tries", 0) >= 3 and st.get("tried_on") == str(today) else "planned"
            where = [r["service"] for r in recs if r["status"] in ("scheduled", "sent")] or ["youtube", "instagram"]
            out.append({"id": name, "date": day, "track": base.track(d)[0], "title": s.get("title"), "state": state, "platforms": where, "thumb": f"/thumb/{name}.jpg" if (d / "video.mp4").exists() else None, "at": base.post_time(d)})
    return sorted(out, key=lambda u: (u["date"], u["at"]))


def why(s):
    p = s.get("plan") or {}
    if p.get("mode") == "follow":
        return f"Similar to our hit: {base.read(base.EPISODES / str(p.get('follows')) / 'script.json', {}).get('title', p.get('follows'))}"
    return "A test of something new" if p.get("mode") == "explore" else None


def alerts(h, vids):
    out = []
    # posts sent before posting times were kept count from the end of their own day
    old = lambda s: (now() - (dt.datetime.fromisoformat(s["at"].replace("Z", "+00:00")) if s.get("at") else dt.datetime.fromisoformat(s["date"] + "T23:59").astimezone())).total_seconds() > 18 * 3600
    if h.get("updated") and (now() - dt.datetime.fromisoformat(h["updated"])).total_seconds() > 3 * 3600:
        out.append({"level": "warning", "text": "These numbers are more than 3 hours old. Your Mac was probably asleep. Press Refresh now."})
    for v in vids[:14]:
        for p, s in v["stats"].items():
            if s["status"] in ("refused", "error", "attempting"):
                out.append({"level": "warning", "text": f"{SITES[p][0]}: \"{v['title']}\" was not confirmed as posted."})
    for p in SITES:
        for x in growth.hits(base.STATE, p)[:1]:
            out.append({"level": "good", "text": f"Taking off on {SITES[p][0]}: \"{x['title']}\" has {x['views']:,} views, {x['times']} times your usual. Similar videos are next."})
    for p in ("youtube",):
        n = len(growth.table(base.STATE, p))
        if n >= growth.PATIENCE and not growth.hits(base.STATE, p):
            out.append({"level": "warning", "text": f"{SITES[p][0]}: {n} videos and no clear hit yet. Time to change the kind of video, not the posting time."})
    for x in h.get("problems", []):
        out.append({"level": "info", "text": f"Could not read everything last time ({x.split(':')[0]}). It tries again every hour."})
    return out


def katha(h):
    """Katha Unheard's videos, newest first, wherever they were posted from. `soon` ones have a time but are not out yet."""
    out = []
    for d in reversed(base.episodes(katha=True)):
        r = next((x for x in base.read(d / "published.json", {}).values() if x["service"] == "youtube"), None)
        if not r:
            continue
        sent, n = r["status"] == "sent", r.get("numbers") or {}
        at = dt.datetime.fromisoformat(r["at"]).astimezone() if r.get("at") else None
        out.append({"id": d.name, "date": str(at.date()) if at else base.track(d)[1], "posted": utc(r["at"]) if at else base.track(d)[1], "track": "katha", "title": base.read(d / "post.json", {}).get("title") or d.name, "soon": r["status"] == "scheduled", "state": "ready", "platforms": ["youtube"], "at": f"{at:%H:%M}" if at else base.post_time(d),
                    "stats": {"youtube": {"status": r["status"], "link": r.get("link") if sent else None, "at": r.get("at"), "views": n.get("views") if sent else None, "likes": n.get("likes", n.get("reactions")) if sent else None, "comments": n.get("comments") if sent else None, "shares": None, "history": [], "times": None}},
                    "thumb": f"/thumb/{d.name}.jpg" if (d / "video.mp4").exists() else None})
    have = {v["title"] for v in out}
    for r in base.read(base.STATE / "katha_channel.json", []):  # scheduled from elsewhere, seen in Studio once a day
        if r["state"] == "Scheduled" and r.get("at") and r["title"] not in have and dt.datetime.fromisoformat(r["at"]) > now():
            at = dt.datetime.fromisoformat(r["at"]).astimezone()
            out.append({"id": f"yt-{r['id']}", "date": str(at.date()), "posted": utc(r["at"]), "track": "katha", "title": r["title"], "soon": True, "state": "ready", "platforms": ["youtube"], "at": f"{at:%H:%M}", "stats": {}, "thumb": None})
    return sorted(out + outside(h, "katha"), key=lambda v: v["posted"], reverse=True)


def platform(h, key, name, handle, url, mine):
    fans, sums = h["followers"].get(key, []), h["totals"].get(key, [])
    return {"name": name, "handle": handle, "url": url, "followers": fans[-1][1] if fans else None, "followers_history": fans, "day": {"views": gained(sums, 1), "likes": gained(sums, 2), "followers": gained(fans, 1)},
            **{k: total(x.get(k) for x in mine) for k in ("views", "likes", "comments", "shares")}, "posted": len(mine), "note": None}


def earning(subs, vids):
    since, late = str(dt.date.today() - dt.timedelta(days=90)), dt.date.today() >= dt.date(2027, 2, 1)
    recent = total(v["stats"]["youtube"]["views"] for v in vids if v["stats"].get("youtube") and v["date"] >= since)
    return [{"label": "YouTube subscribers for fan support", "have": subs, "need": 500, "note": "First step: members and tips, no ads yet"},
            {"label": "YouTube Shorts views for fan support", "have": recent, "need": 3_000_000, "note": "In the last 90 days"},
            {"label": "YouTube subscribers for ad money", "have": subs, "need": 1000, "note": "Needed together with the views below"},
            {"label": "YouTube Shorts views for ad money", "have": recent, "need": 20_000_000 if late else 10_000_000, "note": "In the last 90 days" + ("" if late else ". Rises to 20 million on February 1, 2027")}]


def katha_view(h):
    """The second channel in the same shape as the first, so the dashboard draws it with the same code."""
    every = katha(h)
    vids = [v for v in every if not v.get("soon")]
    yt = platform(h, "katha", "YouTube", "@katha.unheard", f"https://www.youtube.com/channel/{base.CFG['katha']['channel']}", [v["stats"]["youtube"] for v in vids if v["stats"]["youtube"]["status"] == "sent"])
    return {"platforms": {"youtube": yt}, "history": {"youtube": h["totals"].get("katha", [])}, "videos": vids, "upcoming": [v for v in reversed(every) if v.get("soon")], "earning": earning(yt["followers"], vids), "growth": {}, "lessons": {}, "alerts": []}


def view():
    h = base.read(FILE, {}) or {}
    for k in ("posts", "followers", "totals"):
        h.setdefault(k, {})
    vids, hit = [], {p: {x["id"]: x["times"] for x in growth.hits(base.STATE, p)} for p in SITES}
    for d in reversed(base.episodes()):
        recs, s = base.read(d / "published.json", {}), base.read(d / "script.json", {})
        if not recs or not any(r["status"] not in ("scheduled",) for r in recs.values()):
            continue
        track, date = base.track(d)
        stats = {}
        for r in recs.values():
            p, sent = r["service"], r["status"] == "sent"
            x = latest(h, p, d.name) if sent else {}
            stats[p] = {"status": r["status"], "link": r.get("link") if sent else None, "at": r.get("at"), **{k: x.get(k) for k in ("views", "likes", "comments", "shares")}, "history": [[s_[0], s_[1]] for s_ in h["posts"].get(f"{p}:{d.name}", {}).get("snaps", []) if s_[1] is not None][-200:] if sent else [], "times": hit[p].get(d.name)}
        at = next((stats[p]["at"] for p in SITES if stats.get(p, {}).get("status") == "sent" and stats[p]["at"]), None)  # YouTube first
        vids.append({"id": d.name, "date": local_day(at) if at else date, "posted": utc(at) if at else date, "track": track, "title": s.get("title") or d.name, "shape": s.get("shape"), "trend": s.get("trend"), "why": why(s), "stats": stats, "thumb": f"/thumb/{d.name}.jpg" if (d / "video.mp4").exists() else None})
    vids = sorted(vids + outside(h, "main"), key=lambda v: v["posted"], reverse=True)
    plats = {}
    for p, (name, handle, url) in SITES.items():
        mine = [v["stats"][p] for v in vids if v["stats"].get(p, {}).get("status") == "sent"]
        plats[p] = platform(h, p, name, handle, url, mine)
        if p == "instagram" and plats[p]["views"] is None:
            plats[p]["note"] = "Instagram keeps view counts private. They are read once a day while the posting browser is signed in."
    grow = {}
    for p in ("youtube",):
        d = growth.decide(base.STATE, p)
        grow[p] = {"mode": d["mode"], "text": f"Next: a video like \"{d['hit']['title']}\", which reached {d['hit']['views']:,} views." if d["mode"] == "follow" else "Trying different kinds of video until one clearly takes off."}
    learn = lambda f: [x["lesson"] for x in (base.read(base.STATE / f, {}) or {}).get("learned", {}).get("lessons", [])]
    return {"updated": h.get("updated"), "account_age_note": None, "platforms": plats, "history": {p: h["totals"].get(p, []) for p in SITES}, "videos": vids, "upcoming": upcoming(), "katha": katha_view(h), "earning": earning(plats["youtube"]["followers"], vids), "growth": grow,
            "lessons": {"youtube": learn("channels_watch.json") + [f"From strategy videos: {x['strategy']}" for x in (base.read(base.STATE / "coach.json", {}) or {}).get("strategies", [])[:6]]}, "alerts": alerts(h, vids)}
