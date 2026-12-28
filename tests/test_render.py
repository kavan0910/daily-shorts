import pathlib, sys, tempfile, unittest
ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path[:0] = [str(ROOT), str(ROOT / "blender")]
import render


class Render(unittest.TestCase):
    def test_shots_fill_the_whole_video(self):
        got = render.plan([["a", 0], ["b", 1.35], ["c", 2.6]], 4.01, 24)
        self.assertEqual(sum(n for _, n in got), 96)
        self.assertEqual([s for s, _ in got], ["a", "b", "c"])

    def test_long_videos_get_a_lower_rate_so_they_fit_under_100_mb(self):
        self.assertEqual(render.shorts.bitrate(60, 9000), 9000)
        self.assertLess((render.shorts.bitrate(108, 9500) + 192) * 1000 * 108 / 8, 96 * 1024 * 1024)

    def test_shots_out_of_order_stop_the_render(self):
        with self.assertRaises(AssertionError):
            render.plan([["a", 0], ["b", 3], ["c", 2]], 5, 24)

    def test_captions_break_at_sentences_and_never_overlap(self):
        words = [{"word": w, "start": i * .3, "end": i * .3 + .28, "scene": 0} for i, w in enumerate("Fine. Stone. You copy an oak tree, wide at the bottom, so storms fail.".split())]
        p = pathlib.Path(tempfile.mkdtemp()) / "c.ass"; render.captions({"words": words}, p)
        rows = [l.split(",", 4) for l in p.read_text().splitlines() if l.startswith("Dialogue")]
        self.assertEqual([r[4] for r in rows][:3], ["Fine.", "Stone.", "You copy an oak tree,"])
        self.assertTrue(all(a[2] <= b[1] for a, b in zip(rows, rows[1:])))


class Headline(unittest.TestCase):
    def test_key_words_are_yellow_and_labels_follow_their_part(self):
        import json, tempfile
        d = pathlib.Path(tempfile.mkdtemp()); w = [{"word": x, "start": i * .4, "end": i * .4 + .3, "scene": 0} for i, x in enumerate("You just invented the key.".split())]
        (d / "a01_labels.json").write_text(json.dumps([{"text": "PIN", "at": [900, 800], "start": .5, "gold": True, "path": [[500, 900], [510, 910]]}]))
        render.headline({"words": w, "duration": 3}, {"shots": [["a01", 0]], "keys": ["key"]}, d, 24, d / "c.ass"); t = (d / "c.ass").read_text()
        self.assertEqual((t.count("&H3CC9FF&\\t("), t.count("&HFFFFFF&\\t("), t.count("}PIN")), (1, 4, 2)); self.assertIn("0:00:00.50", t)


if __name__ == "__main__":
    unittest.main()
