import datetime as dt, sys, tempfile, unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import shorts


class YouTubeLimit(unittest.TestCase):
    def setUp(self):
        t = tempfile.TemporaryDirectory(); self.addCleanup(t.cleanup); self.root = Path(t.name)
        p = mock.patch.object(shorts, "EPISODES", self.root); p.start(); self.addCleanup(p.stop)
        self.now = dt.datetime.now().astimezone()

    def day(self, n):
        return self.root / str(self.now.date() + dt.timedelta(days=n))

    def slot(self, n):
        return dt.datetime.strptime(f"{self.day(n).name} {shorts.CFG['post_time']}", "%Y-%m-%d %H:%M").astimezone()

    def post(self, n, at, status="sent"):
        shorts.write(self.day(n) / "published.json", {"y": {"service": "youtube", "status": status, "at": at.isoformat()}})

    def test_normal_daily_rhythm_is_untouched(self):
        self.post(1, self.slot(1) + dt.timedelta(minutes=5), "scheduled")
        self.assertEqual(shorts.youtube_due(self.day(2)), self.slot(2))

    def test_late_night_post_pushes_the_next_one_back(self):
        self.post(1, self.slot(2) - dt.timedelta(hours=18))  # what happened on Dec 25
        self.assertEqual(shorts.youtube_due(self.day(2)), self.slot(3))

    def test_overdue_video_does_not_block_a_queued_one(self):
        self.post(1, self.now + dt.timedelta(hours=10), "scheduled")
        t = shorts.youtube_due(self.day(-1))
        self.assertGreaterEqual((t - (self.now + dt.timedelta(hours=10))).total_seconds(), 23.5 * 3600)

    def test_overdue_with_nothing_near_goes_now(self):
        self.assertIsNone(shorts.youtube_due(self.day(-1)))

    def test_failed_post_does_not_hold_a_slot(self):
        self.post(1, self.slot(1), "error")
        self.assertEqual(shorts.youtube_due(self.day(1).with_name(self.day(2).name)), self.slot(2))


if __name__ == "__main__":
    unittest.main()
