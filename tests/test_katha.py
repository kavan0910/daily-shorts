"""The Katha story step, with Claude replaced by a fake. Drawing and review are the first channel's, tested there."""
import json, sys, tempfile, unittest
from pathlib import Path
from unittest import mock
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import builds, katha, shorts


def story(words):
    return {"title": "T", "source": "S", "description": "D", "say": [{"name": "Nala", "ipa": "nˈʌlə"}], "scenes": [{"narration": " ".join(["w"] * words), "visual": "v"}]}


class Katha(unittest.TestCase):
    def setUp(self):
        t = tempfile.TemporaryDirectory(); self.addCleanup(t.cleanup); self.ep = Path(t.name) / "2030-01-01-katha2"; self.ep.mkdir()
        p = mock.patch.object(shorts, "log"); p.start(); self.addCleanup(p.stop)

    def test_wrong_length_and_wrong_story_are_rewritten(self):
        good, bad = {"ok": True, "problems": [], "sources": [{"url": "u"}]}, {"ok": False, "problems": ["not in the source"], "sources": []}
        with mock.patch.object(shorts, "claude", side_effect=[story(20), story(180), bad, story(180), good]) as c:
            katha.write_script(shorts, self.ep, ["old story"])
        s = json.loads((self.ep / "script.json").read_text())
        self.assertEqual((s["format"], s["say"]), ("katha", {"Nala": "nˈʌlə"}))
        self.assertIn("20 words", c.call_args_list[1][0][0]); self.assertIn("not in the source", c.call_args_list[3][0][0])

    def test_refused_after_three(self):
        with mock.patch.object(shorts, "claude", return_value=story(20)), self.assertRaises(shorts.Rejected):
            katha.write_script(shorts, self.ep, [])

    def test_the_stage_and_rules_reach_the_drawing(self):
        s = {**story(180), "format": "katha", "visual_style": "x", "hook_text": "h"}
        r = builds.animate_rules(s, ["SCENE 1"], "kit2d", (katha.HERE / "kit3d.js").read_text())
        self.assertIn("K.doll", r); self.assertIn("rama", katha.CAST); self.assertIn("ravana", katha.CAST)
        self.assertEqual(shorts.looks(s)[1], katha.CHECKLIST); self.assertEqual(shorts.looks({"format": "bench"})[1], builds.CHECKLIST)


if __name__ == "__main__":
    unittest.main()
