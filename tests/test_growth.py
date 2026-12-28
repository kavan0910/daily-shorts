import datetime as dt, json, sys, tempfile, unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import growth, tiktok_watch

NOW = dt.datetime.now(dt.timezone.utc)


class Growth(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.state = Path(self.tmp.name) / "state"
        self.state.mkdir()
        self.addCleanup(self.tmp.cleanup)

    def video(self, days_ago, views, shape="build", platform="youtube", plan=None, sent=True):
        d = self.state.parent / "episodes" / (str(dt.date.today() - dt.timedelta(days=days_ago)) + ("-tiktok" if platform == "tiktok" else ""))
        d.mkdir(parents=True)
        (d / "script.json").write_text(json.dumps({"title": f"T{days_ago}", "topic": "x", "shape": shape, "scenes": [{"narration": "You dig."}], "plan": plan or {}}))
        if sent:
            (d / "published.json").write_text(json.dumps({"c": {"service": platform, "status": "sent", "at": (NOW - dt.timedelta(days=days_ago)).isoformat(), "numbers": {"views": views}}}))
        return d.name

    def test_a_few_views_or_few_videos_is_not_a_hit(self):
        self.video(2, 100), self.video(3, 10), self.video(4, 10), self.video(5, 10)
        self.assertEqual(growth.hits(self.state, "youtube"), [])
        self.assertEqual(growth.decide(self.state, "youtube")["mode"], "explore")

    def test_a_hit_is_followed_four_times_then_something_new(self):
        hit = self.video(9, 5000)
        for d in (10, 11, 12):
            self.video(d, 100)
        self.assertEqual(growth.decide(self.state, "youtube")["follows"], hit)
        self.assertIn("sister video", growth.brief(self.state, "youtube"))
        follow = growth.stamp({"title": "a"}, self.state, "2026-12-29", "youtube")["plan"]
        self.assertEqual(follow, {"mode": "follow", "follows": hit})
        for d in (3, 2, 1):
            self.video(d, 0, plan=follow, sent=False)
        self.assertEqual(growth.decide(self.state, "youtube")["mode"], "follow")
        self.video(0, 0, plan=follow, sent=False)
        self.assertEqual(growth.decide(self.state, "youtube")["mode"], "explore")

    def test_a_family_that_stops_working_is_dropped(self):
        hit = self.video(20, 5000)
        for d in (21, 22, 23):
            self.video(d, 100)
        p = {"mode": "follow", "follows": hit}
        self.video(8, 20, plan=p), self.video(7, 20, plan=p), self.video(6, 90, plan={"mode": "explore"})
        self.assertEqual(growth.decide(self.state, "youtube")["mode"], "explore")

    def test_platforms_learn_separately(self):
        self.video(2, 9000, platform="tiktok")
        for d in (3, 4, 5):
            self.video(d, 100, platform="tiktok")
        self.assertEqual(len(growth.hits(self.state, "tiktok")), 1)
        self.assertEqual(growth.hits(self.state, "youtube"), [])

    def test_tiktok_page_rows(self):
        t = dt.datetime(2026, 12, 27, tzinfo=dt.timezone.utc)
        vid = str(int((t - dt.timedelta(days=10)).timestamp()) << 32)
        r = tiktok_watch.parse([[f"https://www.tiktok.com/@a.b/video/{vid}", "843.4K", "A trench"], ["https://www.tiktok.com/@a/video/12", "1K", ""]], "engineering", t)
        self.assertEqual([(x["by"], x["likes"]) for x in r], [("@a.b", 843400)])
        self.assertAlmostEqual(tiktok_watch.per_day(r[0], t), 84340, delta=1)


if __name__ == "__main__":
    unittest.main()
