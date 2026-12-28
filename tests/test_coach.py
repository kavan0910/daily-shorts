import json, sys, unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import coach


class Coach(unittest.TestCase):
    def test_transcript_is_cleaned(self):
        self.assertEqual(coach.clean("0:07\n7 seconds\nThis one got 279 views. 1:04\n1 minute, 4 seconds\nJust [music] facts."), "This one got 279 views. Just facts.")

    def test_owner_videos_come_first_then_the_most_watched_new_one(self):
        v = lambda i, n, l: {"videoRenderer": {"videoId": i, "viewCountText": {"simpleText": n}, "lengthText": {"simpleText": l}, "title": {"runs": [{"text": i}]}}}
        page = "var ytInitialData = " + json.dumps({"c": [v("a", "90,000 views", "10:00"), v("b", "2,000,000 views", "12:01"), v("short", "9,000,000 views", "0:40"), v("small", "10 views", "9:00")]}) + ";</script>"
        with mock.patch("watcher.get", return_value=page):
            self.assertEqual(coach.pick({"seen": {}}), coach.GIVEN[0])
            seen = dict.fromkeys(coach.GIVEN)
            self.assertEqual(coach.pick({"seen": seen, "asked": ["zzz"]}), "zzz")
            self.assertEqual(coach.pick({"seen": seen}), "b")
            self.assertEqual(coach.pick({"seen": {**seen, "a": 1, "b": 1}}), None)

    def test_writer_only_gets_what_it_can_act_on(self):
        x = lambda a: {"area": a, "how_we_use_it": f"do {a}", "proof": "opinion"}
        a = coach.advice({"strategies": [x("opening"), x("money"), x("posting")]})
        self.assertIn("do opening", a)
        self.assertNotIn("do money", a)
        self.assertEqual(coach.advice(None), "")


if __name__ == "__main__":
    unittest.main()
