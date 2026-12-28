import sys, tempfile, unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import shorts


class Tidy(unittest.TestCase):
    def test_only_replaced_scenes_go(self):
        first = "const h_a = 1;\nwindow.SCENES = [];\nwindow.SCENES[0] = {\n draw() { return 'old' }\n};\nwindow.SCENES[1] = { draw() {} };\n"
        out = shorts.tidy(first + "\nwindow.SCENES[0] = { draw() { return 'new' } };\nwindow.SFX = [];\n")
        self.assertNotIn("old", out)
        for x in ("new", "h_a", "SCENES[1]", "SFX", "SCENES = []"):
            self.assertIn(x, out)

    def test_code_that_would_break_is_left_alone(self):
        odd = "window.SCENES[0] = `\nwindow.SCENES[0] = x`;\n"
        self.assertEqual(shorts.tidy(odd), odd)

    def test_out_of_tokens_keeps_the_best_version_only_when_it_will_be_judged(self):
        review = {"ok": False, "score": 5, "problems": [{"scene": 1, "fix": "x"}]}
        def claude(prompt, schema=None, **kw):
            if schema:
                return dict(review)
            raise RuntimeError("cap")
        for must_pass in (False, True):
            with tempfile.TemporaryDirectory() as tmp, mock.patch.object(shorts, "claude", claude), mock.patch.object(shorts, "log"), \
                 mock.patch.object(shorts, "animate_prompt", lambda *a: ""), mock.patch.object(shorts, "inspect", lambda *a: ([], ["sheet1.jpg"])):
                ep = Path(tmp)
                (ep / "scenes.js").write_text("first")
                run = lambda: shorts.make_animation(ep, {"scenes": [{"visual": "v"}]}, {}, must_pass=must_pass)
                if must_pass:
                    self.assertRaises(RuntimeError, run)
                else:
                    run()
                    self.assertEqual((shorts.read(ep / "review.json")["score"], (ep / "scenes.js").read_text()), (5, "first"))

    def test_a_note_may_change_some_scenes_or_the_whole_file(self):
        old = "const h_a = 1;\nwindow.SCENES = [];\nwindow.SCENES[0] = { draw() { return 'old' } };\n"
        for answer, kept in (("window.SCENES[0] = { draw() { return 'new' } };", True), ("const h_b = 2;\nwindow.SCENES = [{ draw() { return 'new' } }];", False)):
            asked = []
            def claude(prompt, schema=None, **kw):
                asked.append(prompt)
                return {"ok": True, "score": 6, "problems": []} if schema else answer
            with tempfile.TemporaryDirectory() as tmp, mock.patch.object(shorts, "claude", claude), mock.patch.object(shorts, "log"), \
                 mock.patch.object(shorts, "animate_prompt", lambda *a: ""), mock.patch.object(shorts, "inspect", lambda *a: ([], ["sheet1.jpg"])):
                (Path(tmp) / "scenes.js").write_text(old)
                shorts.make_animation(Path(tmp), {"scenes": [{"visual": "v"}]}, {}, must_pass=False, note="like the reference")
                code = (Path(tmp) / "scenes.js").read_text()
            self.assertEqual(("h_a" in code, "new" in code, "'old'" in code, len(asked)), (kept, True, False, 2))
            self.assertTrue(all("like the reference" in p and "Mildly Elsewhere" in p for p in asked))


if __name__ == "__main__":
    unittest.main()
