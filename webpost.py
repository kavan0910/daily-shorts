"""Uploads to YouTube Studio and TikTok Studio through a separate, logged-in Chrome window on this Mac.

Nothing is guessed: each step checks the page, and any surprise raises before the final button. The caller records
'attempting' first, so a failure after the final button is never retried by itself."""
import contextlib, os, re, signal, socket, subprocess, time
from pathlib import Path

PROFILE = Path.home() / ".daily-shorts-chrome"
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
PORT = 9333


class NotPosted(Exception):
    """It stopped before the final button, so trying again later is safe."""


class LoginNeeded(NotPosted):
    pass


class Unclear(Exception):
    """The final button was pressed but there was no clear confirmation. Never retry this automatically."""


def _listening():
    with socket.socket() as s:
        s.settimeout(1)
        return s.connect_ex(("127.0.0.1", PORT)) == 0


@contextlib.contextmanager
def window():
    """Open the separate Chrome profile, hand over one tab, and always close it again."""
    from playwright.sync_api import sync_playwright
    if _listening():
        raise NotPosted("the upload window is already open; close it first")
    proc = subprocess.Popen([CHROME, f"--user-data-dir={PROFILE}", f"--remote-debugging-port={PORT}", "--remote-debugging-address=127.0.0.1", "--no-first-run", "--no-default-browser-check",
                             "--window-size=1300,1300", "about:blank"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        for _ in range(30):
            if _listening():
                break
            time.sleep(1)
        time.sleep(2)
        with sync_playwright() as p:
            try:
                ctx = p.chromium.connect_over_cdp(f"http://127.0.0.1:{PORT}", timeout=20000).contexts[0]
            except Exception as e:
                raise NotPosted(f"could not control the upload window: {str(e)[:120]}")
            page = ctx.new_page()
            page.set_default_timeout(15000)
            page.on("dialog", lambda d: d.accept())
            yield page
    finally:
        proc.send_signal(signal.SIGTERM)
        try:
            proc.wait(15)
        except subprocess.TimeoutExpired:
            proc.kill()


def _attach(page, selector, path):
    """Give Chrome the file by its path, so size does not matter."""
    page.locator(selector).first.wait_for(state="attached", timeout=30000)
    cdp = page.context.new_cdp_session(page)
    o = cdp.send("Runtime.evaluate", {"expression": f"document.querySelector({selector!r})"})["result"]
    cdp.send("DOM.setFileInputFiles", {"files": [str(path)], "objectId": o["objectId"]})
    cdp.detach()


def _type(page, box, text):
    box.click()
    page.keyboard.press("Meta+A")
    page.keyboard.press("Backspace")
    page.keyboard.insert_text(text)
    page.wait_for_timeout(700)
    squash = lambda s: re.sub(r"\s+", "", s)
    if squash(box.inner_text()) != squash(text):
        raise NotPosted("the text did not go in correctly")


# ---------- YouTube ----------
def _yt_radio(page, d, name):
    r = d.locator(f'tp-yt-paper-radio-button[name="{name}"]').first
    r.click()
    page.wait_for_timeout(500)
    if r.get_attribute("aria-checked") != "true":
        raise NotPosted(f"YouTube did not accept the choice {name}")


def yt_details(page, d, meta):
    """Fill the Details step and walk to Visibility."""
    _type(page, d.locator("#title-textarea #textbox").first, meta["title"])
    _type(page, d.locator("#description-textarea #textbox").first, meta["youtube_description"])
    _yt_radio(page, d, "VIDEO_MADE_FOR_KIDS_NOT_MFK")
    if not d.locator('tp-yt-paper-radio-button[name="VIDEO_HAS_ALTERED_CONTENT_YES"]').first.is_visible():
        d.locator("#toggle-button").first.click()
        page.wait_for_timeout(1000)
    _yt_radio(page, d, "VIDEO_HAS_ALTERED_CONTENT_YES")  # discloses that AI tools were used
    for _ in range(4):
        if d.locator('tp-yt-paper-radio-button[name="PUBLIC"]').first.is_visible():
            return
        d.locator("#next-button").first.click()
        page.wait_for_timeout(2000)
    raise NotPosted("YouTube's Visibility step did not open")


def youtube(page, video, meta, due, channel):
    """Upload one Short. `due` is a local datetime, or None to publish now. Returns the video's link."""
    if any(r["title"] == meta["title"] and r["state"] != "Draft" for r in _yt_list(page, channel)):
        raise Unclear("a video with this title is already on the channel")
    page.goto(f"https://studio.youtube.com/channel/{channel}/videos/short?d=ud", wait_until="domcontentloaded")
    _attach(page, "ytcp-uploads-file-picker input[type=file]", video)
    d = page.locator("ytcp-uploads-dialog")
    d.locator("#title-textarea #textbox").first.wait_for(timeout=60000)
    page.wait_for_timeout(4000)  # YouTube fills in the file name after the box appears
    yt_details(page, d, meta)
    for _ in range(120):  # closing the window mid-upload would lose the file
        if not re.search(r"Uploading|\d+% uploaded", d.inner_text()):
            break
        page.wait_for_timeout(2000)
    else:
        raise NotPosted("the YouTube upload did not finish")
    link = d.locator('a[href*="/shorts/"], a[href*="youtu.be"]').first.get_attribute("href")
    if due:
        d.locator("#second-container-expand-button").first.click()
        page.wait_for_timeout(1200)
        d.locator("#datepicker-trigger").first.click()
        day = f"{due:%b} {due.day}, {due.year}"
        box = page.locator("ytcp-date-picker input").first
        box.fill(day)
        box.press("Enter")
        page.wait_for_timeout(800)
        clock = d.locator("#time-of-day-container input").first
        clock.fill(f"{due.hour % 12 or 12}:{due:%M} {due:%p}")
        clock.press("Enter")
        page.wait_for_timeout(1000)
        got = (d.locator("#datepicker-trigger").first.inner_text().strip(), re.sub(r"\s", " ", clock.input_value()))
        if got != (day, f"{due.hour % 12 or 12}:{due:%M} {due:%p}"):
            raise NotPosted(f"YouTube shows the wrong time: {got}")
    else:
        _yt_radio(page, d, "PUBLIC")
    button = d.locator("#done-button").first
    if button.inner_text().strip() != ("Schedule" if due else "Publish"):
        raise NotPosted(f"unexpected button: {button.inner_text().strip()}")
    page.pressed = True
    button.click()
    try:
        page.get_by_text(re.compile(r"^Video (published|scheduled|processing)|will be set to|will be (public|published)|Scheduled for", re.I)).first.wait_for(timeout=45000)
    except Exception:  # the message is easily missed, so the channel's own list decides
        try:
            there = any(r["title"] == meta["title"] and r["state"] in (("Scheduled",) if due else ("Public",)) for r in _yt_list(page, channel))
        except Exception:
            there = False
        if not there:
            raise Unclear("YouTube gave no clear confirmation")
    return link


# ---------- TikTok ----------
def _dismiss(page, *names):
    for n in names:
        for b in page.get_by_role("button", name=n, exact=True).all():
            if b.is_visible():
                b.click()
                page.wait_for_timeout(600)


def tiktok(page, video, meta, due):
    """Upload one video through TikTok Studio, which keeps HD on. `due` is a local datetime, or None to post now."""
    if any(r["title"].startswith(meta["title"]) for r in _tt_rows(page)):
        raise Unclear("a video with this title is already on the account")
    page.goto("https://www.tiktok.com/tiktokstudio/upload", wait_until="domcontentloaded")
    page.wait_for_timeout(4000)
    if "/tiktokstudio/upload" not in page.url:
        raise LoginNeeded("TikTok is asking you to log in again")
    _attach(page, "input[type=file]", video)
    page.get_by_text("Uploaded").first.wait_for(timeout=240000)
    page.wait_for_timeout(2000)
    _dismiss(page, "Cancel", "Got it")  # offers to turn on automatic checks, and news about features
    box = page.locator('[data-e2e="caption_container"] [contenteditable="true"]').first
    _type(page, box, meta["tiktok_caption"])
    page.get_by_text("When to post", exact=True).first.click()  # closes hashtag suggestions
    if page.get_by_text("Show more", exact=True).count():
        page.get_by_text("Show more", exact=True).first.click()
        page.wait_for_timeout(700)
    switch = page.locator('[data-e2e="aigc_container"] .Switch__content').first
    if switch.get_attribute("aria-checked") != "true":
        switch.click()
        page.wait_for_timeout(800)
        _dismiss(page, "Turn on", "Got it")
    if switch.get_attribute("aria-checked") != "true":
        raise NotPosted("the AI-generated label did not turn on")
    if "Everyone" not in page.locator('[data-e2e="video_visibility_container"]').inner_text():
        raise NotPosted("the post is not set to Everyone")
    if due:
        page.locator('[data-e2e="schedule_container"]').get_by_text("Schedule", exact=True).click()
        page.wait_for_timeout(1200)
        _dismiss(page, "Allow")  # lets TikTok hold the video until its time
        date, clock = page.locator('[aria-label="Select date"]'), page.locator('[aria-label="Select time"]')
        date.click()
        page.wait_for_timeout(700)
        want = re.compile(rf"{due:%B} {due.day}(st|nd|rd|th), {due.year}$")
        if not page.get_by_role("button", name=want).count():
            page.get_by_role("button", name="Next month").click()
            page.wait_for_timeout(700)
        page.get_by_role("button", name=want).first.click()
        page.wait_for_timeout(700)
        if clock.get_attribute("aria-expanded") != "true":
            clock.click()
            page.wait_for_timeout(700)
        page.get_by_role("option", name=f"Hours {due:%H}", exact=True).click()
        page.wait_for_timeout(500)
        page.get_by_role("option", name=f"Minutes {due:%M}", exact=True).click()
        page.wait_for_timeout(500)
        page.get_by_text("When to post", exact=True).first.click()
        page.wait_for_timeout(500)
        got = (date.inner_text().strip(), clock.inner_text().strip())
        if got != (f"{due:%b} {due.day}, {due.year}", f"{due:%H:%M}"):
            raise NotPosted(f"TikTok shows the wrong time: {got}")
    button = page.locator('[data-e2e="post_video_button"]')
    if button.inner_text().strip() != ("Schedule" if due else "Post") or not button.is_enabled():
        raise NotPosted("TikTok's final button is not ready")
    page.pressed = True
    button.click()
    for _ in range(20):
        page.wait_for_timeout(1500)
        if "/tiktokstudio/content" in page.url:
            for _ in range(4):  # the list can lag a little behind
                page.wait_for_timeout(4000)
                if any(r["title"].startswith(meta["title"]) for r in _tt_rows(page)):
                    return None
            break
        _dismiss(page, "Post now", "Schedule now", "Continue")  # asked when its optional check has not finished
    raise Unclear("TikTok gave no clear confirmation")


# ---------- Lists and numbers ----------
def _num(s):
    m = re.fullmatch(r"([\d.,]+)([KMB]?)", s.strip(), re.I)
    return int(float(m[1].replace(",", "")) * {"": 1, "K": 1e3, "M": 1e6, "B": 1e9}[m[2].upper()]) if m else None


def _yt_rows(page):
    rows = page.evaluate("""() => [...document.querySelectorAll('ytcp-video-row')].map(r => { const t = s => (r.querySelector(s)?.innerText || '').trim();
        return {title: t('#video-title'), state: t('.tablecell-visibility').split('\\n')[0], views: t('.tablecell-views'), comments: t('.tablecell-comments')} })""")
    return [{**r, "views": _num(r["views"]), "comments": _num(r["comments"])} for r in rows]


def _yt_list(page, channel):
    """The channel's Shorts. The list can load slowly, and an empty one is an error: it would hide a double post."""
    page.goto(f"https://studio.youtube.com/channel/{channel}/videos/short", wait_until="domcontentloaded")
    for _ in range(20):
        page.wait_for_timeout(2000)
        if f"studio.youtube.com/channel/{channel}" not in page.url:
            raise LoginNeeded("YouTube Studio is asking you to log in again")
        rows = _yt_rows(page)
        if rows and all(r["title"] for r in rows):
            return rows
        if not rows and page.get_by_text("No content available", exact=True).first.is_visible():  # a channel without videos says so
            return []
    raise NotPosted("YouTube Studio's list of videos did not load")


def parse_watch(text):
    """How many stayed, how much they watched and who was left at 0:30, from a Short's Engagement page. None where YouTube has too little data."""
    n = lambda label: (m := re.search(rf"([\d.]+)%\s*{label}", text)) and float(m[1])
    return {"stayed": n("Stayed to watch"), "watched": n("Average percentage viewed"), "at_30s": n("Still watching at 00:30")}


def _yt_watch(page, channel, last=8):
    """Call after _yt_list. Our newest public Shorts, with how well each one held its viewers."""
    rows = page.evaluate("""() => [...document.querySelectorAll('ytcp-video-row')].map(r => ({id: (r.querySelector('a[href*="/video/"]')?.href.match(/video\\/([\\w-]+)/) || [])[1]}))""")
    out = []
    for r, i in list(zip(_yt_rows(page), rows)):
        if r["state"] == "Public" and i.get("id"):
            out.append({"id": i["id"], "title": r["title"], "views": r["views"]})
    for r in out[:last]:
        page.goto(f"https://studio.youtube.com/video/{r['id']}/analytics/tab-interest_viewers/period-default", wait_until="domcontentloaded")
        for _ in range(8):
            page.wait_for_timeout(1500)
            r.update(parse_watch(page.locator("body").inner_text()))
            if r["watched"]:
                break
    return out[:last]


def parse_tiktok_list(text):
    """Each post reads: length, caption, date, privacy, views, likes, comments."""
    lines, rows = [x.strip() for x in text.split("\n") if x.strip()], []
    for i, x in enumerate(lines[:-6]):
        if re.fullmatch(r"\d+:\d\d", x) and all(_num(n) is not None for n in lines[i + 4:i + 7]):
            v = [_num(n) for n in lines[i + 4:i + 7]]
            rows.append({"title": lines[i + 1], "date": lines[i + 2], "state": lines[i + 3], "views": v[0], "reactions": v[1], "comments": v[2]})
    return rows


def _tt_rows(page):
    page.goto("https://www.tiktok.com/tiktokstudio/content", wait_until="domcontentloaded")
    for _ in range(20):
        page.wait_for_timeout(2000)
        if "/tiktokstudio/content" not in page.url:
            raise LoginNeeded("TikTok is asking you to log in again")
        rows = parse_tiktok_list(page.locator("body").inner_text())
        links = page.evaluate("[...document.querySelectorAll('a[href*=\"/video/\"]')].map(a => [a.innerText.trim(), a.href])")
        for r in rows:
            r["link"] = next((u for t, u in links if t and t == r["title"]), None)
        if rows:
            return rows
    raise NotPosted("TikTok Studio's list of posts did not load")


def parse_ig(cells):
    """[[href, first line of the tile]] from our own Reels tab, to {reel code: views}."""
    out = {}
    for href, text in cells:
        m, n = re.search(r"/reel/([\w-]+)", href or ""), _num(text or "")
        if m and n is not None:
            out[m[1]] = n
    return out


def _ig_views(page, handle):
    """Views of our newest reels. Instagram shows them only when signed in. Read only; Instagram is still posted through Buffer."""
    page.goto(f"https://www.instagram.com/{handle}/reels/", wait_until="domcontentloaded")
    for _ in range(10):
        page.wait_for_timeout(1500)
        if "/accounts/login" in page.url or "/challenge" in page.url:
            raise LoginNeeded("Instagram is asking you to log in again")
        views = parse_ig(page.evaluate("""() => [...document.querySelectorAll('a[href*="/reel/"]')].filter(a => a.querySelector('svg[aria-label="View Count Icon"]')).map(a => [a.getAttribute('href'), a.innerText.trim().split('\\n').pop()])"""))
        if views:
            return views
    raise NotPosted("Instagram's view counts did not load")


def stats(channel, instagram=None):
    """Recent posts with their numbers from both Studios, read only. A site that needs a login is reported in `problems`."""
    out = {"problems": []}
    with window() as page:
        for name, read in (("youtube", lambda: _yt_list(page, channel)), ("tiktok", lambda: _tt_rows(page))):
            try:
                out[name] = read()
            except NotPosted as e:  # includes LoginNeeded
                out["problems"].append(str(e))
            if name == "youtube" and out.get(name):
                try:
                    out["watch"] = _yt_watch(page, channel)
                except Exception as e:  # only numbers, so it never holds up the rest
                    out["watch_problem"] = str(e)[:150]
        if instagram:
            try:
                out["instagram_views"] = _ig_views(page, instagram)
            except Exception as e:  # only numbers, so it never holds up the other two
                out["instagram_problem"] = str(e)[:150]
    return out


def post(service, video, meta, due, channel):
    """Post one video. Any failure before the final button is NotPosted, anything after it is Unclear."""
    pressed = False
    try:
        with window() as page:
            page.pressed = False
            try:
                return youtube(page, video, meta, due, channel) if service == "youtube" else tiktok(page, video, meta, due)
            finally:
                pressed = page.pressed
    except (NotPosted, Unclear):
        raise
    except Exception as e:
        raise (Unclear if pressed else NotPosted)(f"{type(e).__name__}: {str(e)[:200]}")
