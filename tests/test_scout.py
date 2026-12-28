import datetime as dt, json, sys, unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import analyst, scout

T = dt.datetime(2026, 12, 26, 12, tzinfo=dt.timezone.utc)


def row(views, id="yt_a", age=48):
    return {"id": id, "platform": "youtube", "title": "x", "views": views, "age_h": age, "seconds": None, "found": "q", "url": "u"}


class Scout(unittest.TestCase):
    def test_reads_youtube_text(self):
        def item(text, vid):
            return {"shortsLockupViewModel": {"accessibilityText": text, "onTap": {"videoId": vid}}}
        page = "var ytInitialData = " + json.dumps({"c": [item("Why, really, is it round?, 2.5 million views, 3 days ago - play Short", "a"), item("Small one, 1 view, 5 hours ago - play Short", "b"), item("No numbers here", "c")]}) + ";</script>"
        r = scout.parse_youtube(page, "q")
        self.assertEqual([(x["title"], x["views"], x["age_h"]) for x in r], [("Why, really, is it round?", 2500000, 72), ("Small one", 1, 5)])

    def test_changed_page_is_an_error_not_silence(self):
        with self.assertRaises(RuntimeError):
            scout.parse_youtube("<html>consent</html>", "q")

    def test_growth_is_measured_between_visits(self):
        db = scout.merge({}, [row(1000)], T)
        self.assertAlmostEqual(scout.speed(db["yt_a"]), 1000 / 48)
        db = scout.merge(db, [row(4000)], T + dt.timedelta(hours=3))
        self.assertAlmostEqual(scout.speed(db["yt_a"]), 1000)

    def test_old_videos_are_dropped(self):
        db = scout.merge({}, [row(1, "yt_old", 24 * 90), row(1)], T)
        self.assertEqual(list(db), ["yt_a"])
        self.assertEqual(scout.merge(db, [], T + dt.timedelta(days=20)), {})

    def test_advice_uses_only_fresh_fitting_topics(self):
        g = {"videos": 3, "views": 9, "median_views": 5000, "platforms": ["youtube"], "why": ""}
        t = {"date": str(dt.date.today()), "groups": [{**g, "topic": "bridges", "fits_us": True}, {**g, "topic": "film gossip", "fits_us": False}]}
        analyst.CTX["read"] = lambda p, d=None: t if p.name == "trends.json" else d
        a = analyst.advice(Path("."), "2026-12-28")
        self.assertIn("bridges", a)
        self.assertNotIn("film gossip", a)
        t["date"] = "2026-01-01"
        self.assertNotIn("bridges", analyst.advice(Path("."), "2026-12-28"))


if __name__ == "__main__":
    unittest.main()
