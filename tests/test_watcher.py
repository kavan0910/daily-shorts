import datetime as dt, json, sys, unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import watcher

T = dt.datetime(2026, 12, 26, 12, tzinfo=dt.timezone.utc)


def vids(*views):
    return [{"id": f"v{i}", "title": f"Title {i}", "views": v} for i, v in enumerate(views)]


class Watcher(unittest.TestCase):
    def test_reads_a_channel_page(self):
        item = lambda text, vid: {"shortsLockupViewModel": {"accessibilityText": text, "onTap": {"videoId": vid}}}
        page = "var ytInitialData = " + json.dumps({"c": [item("One, two, 403 thousand views - play Short", "a"), item("Tiny, 1 view - play Short", "b")]}) + ";</script>"
        self.assertEqual([(v["id"], v["title"], v["views"]) for v in watcher.parse_channel(page)], [("a", "One, two", 403000), ("b", "Tiny", 1)])
        with self.assertRaises(RuntimeError):
            watcher.parse_channel("<html>consent</html>")

    def test_hits_are_judged_against_the_channel_itself(self):
        ch = watcher.update({"status": "watch"}, vids(50_000, 50_000, 50_000, 900_000), T)
        self.assertEqual([(h["id"], h["times"]) for h in watcher.hits(ch)], [("v3", 18.0)])
        big = watcher.update({"status": "watch"}, vids(900_000, 900_000, 900_000), T)
        self.assertEqual(watcher.hits(big), [])

    def test_growth_and_details_survive_the_next_reading(self):
        ch = watcher.update({}, vids(1000), T)
        ch["videos"][0]["seconds"] = 70
        ch = watcher.update(ch, vids(7000), T + dt.timedelta(hours=3))
        self.assertEqual((ch["videos"][0]["per_hour"], ch["videos"][0]["seconds"]), (2000, 70))

    def test_new_channels_are_judged_and_owner_channels_kept(self):
        mk = lambda s: watcher.update({"status": s}, vids(*[1000] * 9), T)
        state = {"channels": {"@DenisShmalts": mk("watch"), "@good": mk("new"), "@bad": mk("new")}, "rejected": {}}
        answer = {"channels": [{"name": "@good", "keep": True, "why": ""}, {"name": "@bad", "keep": False, "why": "clips"}, {"name": "@DenisShmalts", "keep": False, "why": "x"}],
                  "lessons": [{"lesson": "Show change over time", "evidence": "7 videos", "confidence": "one hit"}], "avoid": ["parts tours"], "ideas": [{"idea": "Evolution of the ladder", "shape": "evolution", "inspired_by": "x"}]}
        with mock.patch.object(watcher.base, "claude", return_value=answer), mock.patch.object(watcher.base, "write"), mock.patch.object(watcher, "report"):
            watcher.learn(state)
        self.assertEqual((set(state["channels"]), state["channels"]["@good"]["status"], state["rejected"]), ({"@DenisShmalts", "@good"}, "watch", {"@bad": "clips"}))
        a = watcher.advice(state)
        self.assertIn("Show change over time", a)
        self.assertIn("Evolution of the ladder", a)
        state["learned"]["date"] = "2026-01-01"
        self.assertEqual(watcher.advice(state), "")


if __name__ == "__main__":
    unittest.main()
