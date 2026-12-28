import sys, tempfile, unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import shorts


class Review(unittest.TestCase):
    def go(self, scores, ok=True, faults=None):
        """Run the loop with pretend scores. Returns the final file, or the rejection."""
        with tempfile.TemporaryDirectory() as d, mock.patch.object(shorts, "animate_prompt", return_value="base"), mock.patch.object(shorts, "log"), \
             mock.patch.dict(shorts.CFG, min_score=8, max_rounds=5), mock.patch.object(shorts, "inspect", side_effect=faults or (lambda *a: ([], ["sheet1.jpg"]))):
            ep, self.n, it = Path(d), 0, iter(scores)

            def claude(prompt, schema=None, **k):
                if schema:
                    return {"ok": ok, "score": next(it), "problems": [{"scene": 1, "fix": "x"}]}
                self.n += 1
                return f"v{self.n}"
            with mock.patch.object(shorts, "claude", side_effect=claude):
                try:
                    shorts.make_animation(ep, {"scenes": [{"visual": "a"}]}, {})
                except shorts.Rejected as e:
                    self.assertFalse((ep / "review.json").exists())
                    return e
                self.assertTrue(shorts.passed(shorts.read(ep / "review.json")))
                return (ep / "scenes.js").read_text()

    def test_eight_passes_at_once(self):
        self.assertEqual(self.go([8]), "v1")

    def test_seven_never_passes(self):
        self.assertIsInstance(self.go([7] * 5), shorts.Rejected)

    def test_high_score_with_a_real_fault_never_passes(self):
        self.assertIsInstance(self.go([9] * 5, ok=False), shorts.Rejected)

    def test_a_worse_version_is_undone(self):
        self.assertEqual(self.go([7, 5, 8]), "v1\nv3")

    def test_a_crash_after_a_good_version_is_undone(self):
        runs = iter([([], ["s"]), (["the file does not load"], []), ([], ["s"])])
        self.assertEqual(self.go([7, 8], faults=lambda *a: next(runs)), "v1\nv3")

    def test_old_seven_is_not_reused(self):
        self.assertFalse(shorts.passed({"ok": True, "score": 7}))
        self.assertFalse(shorts.passed(None))


if __name__ == "__main__":
    unittest.main()
