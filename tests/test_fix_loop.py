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

    def test_a_changed_helper_takes_the_old_ones_place(self):
        out = shorts.tidy("const h_a = 1;\nconst h_b = h_a;\nwindow.SCENES = [];\n\nconst h_a = 2;\n")
        self.assertEqual((out.count("const h_a"), out.index("h_a = 2") < out.index("h_b")), (1, True))

    def test_scene_numbers_in_the_reviewers_words(self):
        for text, want in (("Scene 7, 90%", {7}), ("Scenes 5-9", {5, 6, 7, 8, 9}), ("Scenes 2, 3, 4", {2, 3, 4}), ("Scenes 8 and 9", {8, 9}), ("Scene 6 (all three frames), scene 5 close-up", {5, 6}), ("Scene 4 (50% and 90%), scene 7 (90%)", {4, 7}), ("the ending", set())):
            self.assertEqual(shorts.scenes_in(text), want, text)

    def test_a_note_also_gets_the_lost_points(self):
        scores, asked = iter((6.8,)), []
        def claude(prompt, schema=None, **kw):
            if schema:
                return {"ok": False, "score": next(scores), "problems": [], "improvements": [{"shots": "Scene 1", "points": 1, "lost": "x", "change": "y"}]}
            asked.append(prompt)
            return "// nothing" if "Change ONLY what several" in prompt else f"window.SCENES[0] = {{ draw() {{ return 'v{len(asked)}' }} }};" if "Improve ONLY" in prompt else "the shots"
        with tempfile.TemporaryDirectory() as tmp, mock.patch.object(shorts, "claude", claude), mock.patch.object(shorts, "log"), \
             mock.patch.object(shorts, "animate_prompt", lambda *a: ""), mock.patch.object(shorts, "inspect", lambda *a: ([], ["sheet1.jpg"])):
            ep = Path(tmp); (ep / "scenes.js").write_text("window.SCENES = [];\n")
            shorts.write(ep / "before.json", {"improvements": [{"shots": "Scene 1", "points": 3, "lost": "tiny wheel", "change": "closer"}], "problems": []})
            shorts.make_animation(ep, {"format": "bench", "scenes": [{"visual": "v", "narration": "n"}]}, {"scenes": [{"dur": 3}]}, must_pass=False, note="better")
            self.assertEqual(shorts.read(ep / "review.json")["score"], 6.8)
            self.assertIn("'v3'", (ep / "scenes.js").read_text())
        self.assertTrue(all("tiny wheel" in p and "better" in p and "the shots" in p for p in asked[1:3]))

    def test_the_cost_of_a_video_is_noted(self):
        with tempfile.TemporaryDirectory() as tmp, mock.patch.object(shorts, "STATE", Path(tmp)), mock.patch.object(shorts, "log"), mock.patch.object(shorts, "week", side_effect=(84, 87)):
            with shorts.counted("day"):
                shorts.claude.used += [1000, 500]
            row = shorts.read(Path(tmp) / "usage.json")[0]
            self.assertEqual((row["calls"], row["tokens"], row["week_before"], row["week_after"]), (2, 1500, 84, 87))

    def test_near_the_weekly_limit_the_first_version_is_kept(self):
        with tempfile.TemporaryDirectory() as tmp, mock.patch.object(shorts, "week", return_value=95), mock.patch.object(shorts, "log"), mock.patch.object(shorts, "fix_scenes") as fix, \
             mock.patch.object(shorts, "animate_prompt", lambda *a: ""), mock.patch.object(shorts, "inspect", lambda *a: ([], ["sheet1.jpg"])), \
             mock.patch.object(shorts, "claude", lambda p, schema=None, **k: {"ok": False, "score": 6, "problems": [], "improvements": []} if schema else "x"), mock.patch.object(shorts, "REFERENCE", Path(tmp) / "none"):
            shorts.make_animation(Path(tmp), {"format": "bench", "scenes": [{"visual": "v", "narration": "n"}]}, {"scenes": [{"dur": 3}]}, must_pass=False)
            self.assertEqual((shorts.read(Path(tmp) / "review.json")["score"], fix.called), (6, False))

    def test_the_reference_is_the_measure_for_bench_videos_only(self):
        with tempfile.TemporaryDirectory() as tmp, mock.patch.object(shorts, "claude", side_effect=lambda p, *a, **k: p):
            ref, ep = Path(tmp) / "ref", Path(tmp) / "ep"; ref.mkdir(); ep.mkdir(); (ref / "sheet1.jpg").write_bytes(b"x")
            with mock.patch.object(shorts, "REFERENCE", ref):
                for kind, want in (("bench", True), ("story", False)):
                    self.assertEqual("exactly 8.0" in shorts.review_picture(ep, {"format": kind, "scenes": [{"visual": "v"}]}, ["sheet1.jpg"]), want)


if __name__ == "__main__":
    unittest.main()
