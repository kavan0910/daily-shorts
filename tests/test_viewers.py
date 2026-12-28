import json, sys, tempfile, types, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import growth, webpost


class Viewers(unittest.TestCase):
    def test_reads_the_studio_page(self):
        self.assertEqual(webpost.parse_watch("0:54\nAverage view duration\n69%\nAverage percentage viewed\nIntro\n69.2%\nStill watching at 00:30\n61.3%\nStayed to watch\n38.7%\nSwiped away"), {"stayed": 61.3, "watched": 69.0, "at_30s": 69.2})
        self.assertEqual(webpost.parse_watch("Not enough data"), {"stayed": None, "watched": None, "at_30s": None})

    def test_asks_once_per_new_video_with_enough_views(self):
        with tempfile.TemporaryDirectory() as t:
            state, asked = Path(t) / "state", []
            state.mkdir()
            base = types.SimpleNamespace(STATE=state, CFG={"model": "m"}, log=lambda m: None, write=lambda p, o: p.write_text(json.dumps(o)), claude=lambda *a, **k: asked.append(1) or {"why": "w", "rules": ["show it first"]})
            row = lambda i, views: {"id": i, "title": i, "views": views, "stayed": 60, "watched": 70, "at_30s": 65}
            growth.learn(base, [row("a", 500), row("b", 20)]); self.assertEqual((len(asked), growth.viewers(state)), (0, ""))
            for _ in range(2): growth.learn(base, [row("a", 500), row("b", 200)])
            self.assertEqual(len(asked), 1); self.assertIn("show it first", growth.viewers(state))
            growth.learn(base, []); self.assertIn("show it first", growth.viewers(state))  # a day without numbers forgets nothing


if __name__ == "__main__":
    unittest.main()
