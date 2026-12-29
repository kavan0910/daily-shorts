import json, os, sys, tempfile, unittest
from pathlib import Path
from types import SimpleNamespace
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import katha
import shorts


class Licence(unittest.TestCase):
    def test_only_public_domain_or_cc0(self):
        for ok in (("Public domain", "pd"), ("CC0", "cc0"), ("Public domain", None), ("CC0 1.0",)):
            self.assertTrue(katha.free(*ok), ok)
        for bad in (("CC BY 4.0", "cc-by-4.0"), ("CC BY-SA 3.0",), ("Public domain", "cc-by-sa-4.0"), (None, ""), ("GFDL",), ("not public domain",)):
            self.assertFalse(katha.free(*bad), bad)


class Crop(unittest.TestCase):
    def test_windows_never_leave_the_picture(self):
        boxes = [(0, 0, .1, .1), (.9, .9, .3, .3), (0, 0, 1, 1), (.4, .2, .2, .6), (-1, 2, 5, 0)]
        for W, H in ((900, 900), (3400, 2000), (1000, 3000), (4000, 900)):
            for a in boxes:
                for pull in (0, 1):
                    for cx, cy, w in katha.window(katha.area(a, W, H), pull, W, H):
                        self.assertTrue(w > 0 and cx - w / 2 >= -1e-6 and cx + w / 2 <= W + 1e-6 and cy - w * 8 / 9 >= -1e-6 and cy + w * 8 / 9 <= H + 1e-6, (W, H, a))


class Pictures(unittest.TestCase):
    def test_no_framing_is_held_long_or_repeated(self):
        shot = {"art": 1, "boxes": [[.2, .2, .5, .5]]}
        row = katha.sequence({0: [shot]}, {"scenes": [{"dur": 12}]})[0]
        self.assertEqual(len(row), 3)
        self.assertTrue(all(a[1] != b[1] for a, b in zip(row, row[1:])))

    def test_library_filter(self):
        self.assertTrue(katha.suitable("Krishna lifts Mount Govardhan", ""))
        for title in ("Portrait of a ruler worshiping Krishna", "Gopis bathing, Krishna steals clothes", "A nobleman", "Mahavira and Indra"):
            self.assertFalse(katha.suitable(title, ""), title)

    def test_unreachable_sources_leave_the_saved_library(self):
        with tempfile.TemporaryDirectory() as d:
            old = [{"id": str(i), "museum": "Wikimedia Commons" if i % 2 else "Cleveland Museum of Art"} for i in range(120)]
            path = Path(d) / "art" / "library.json"
            shorts.write(path, old)
            os.utime(path, (0, 0))  # a month old, so it tries to refresh
            base = SimpleNamespace(STATE=Path(d), read=shorts.read, write=shorts.write, log=lambda m: None, Rejected=shorts.Rejected)
            with mock.patch.object(katha, "fetch", side_effect=OSError("down")), mock.patch.object(katha.time, "sleep"):
                self.assertCountEqual([x["id"] for x in katha.library(base)], [x["id"] for x in old])

    def test_library_lines_fit_the_budget(self):
        lib = [{"id": f"c{i}", "title": "t" * 90, "note": "n" * 160, "group": f"g{i % 50}"} for i in range(2000)]
        self.assertLessEqual(len(katha.library_lines(lib, "d")), katha.LINES_CHARS)


def fake_base(tmp, answers):
    def claude(prompt, schema=None, **kw):
        a = answers.pop(0)
        if isinstance(a, Exception):
            raise a
        return a

    def make_voice(ep, script):
        import numpy as np, soundfile as sf
        tl = {"duration": 14, "scenes": [{"start": i * 2.0, "dur": 2.0} for i in range(7)], "words": [], "captions": [], "accent": "#FFC24B"}
        sf.write(ep / "voice.wav", np.zeros(14 * 8000), 8000)
        sf.write(ep / "music.wav", .1 * np.sin(np.arange(14 * 8000)), 8000)
        shorts.write(ep / "timeline.json", tl)
        return tl

    return SimpleNamespace(S=shorts.S, obj=shorts.obj, CHECK=shorts.CHECK, REVIEW=shorts.REVIEW, account=shorts.account, builds=shorts.builds, read=shorts.read, write=shorts.write,
                           Rejected=shorts.Rejected, PlanLimit=shorts.PlanLimit, CFG=shorts.CFG, STATE=tmp, MIN_S=62, log=lambda m: None, claude=claude, make_voice=make_voice,
                           inspect=lambda ep, tl: ([], ["sheet1.jpg"]), render=lambda ep, tl: (ep / "video.mp4").write_bytes(b"v"))


SCRIPT = {"title": "t", "hook_text": "h", "topic": "x", "kind": "famous", "voice": "hm_omega", "accent": "#FFC24B", "visual_style": "p", "format": "katha", "description": "d",
          "hashtags": ["a", "b", "c"], "claims": ["c"], "source": "s", "say": [{"name": "Krishna", "ipa": "kɹˈɪʃnə"}], "scenes": [{"narration": "word " * 20, "visual": "v", "art": [f"c{i}"]} for i in range(7)]}
CHECK = {"ok": True, "problems": [], "sources": [{"claim": "c", "url": "https://example.org"}]}
SHOT = {"art": 1, "fits": True, "why": "", "inside": [0, 0, 1, 1], "boxes": [[.3, .3, .2, .2]]}
PICK = {"scenes": [{"scene": i + 1, "shots": [{**SHOT, "art": i + 1}]} for i in range(7)]}
REVIEW = {"ok": True, "score": 8, "improvements": [{"shots": "1", "lost": "l", "change": "c", "points": 1}] * 3, "problems": []}
NEW = [{"scene": 2, "shots": [{**SHOT, "art": 7}]}]


class Make(unittest.TestCase):
    def setUp(self):
        from PIL import Image
        d = tempfile.TemporaryDirectory()
        self.addCleanup(d.cleanup)
        self.tmp = Path(d.name)
        self.ep = self.tmp / "2026-12-30-katha1"
        Image.new("RGB", (1000, 1400), "orange").save(self.tmp / "a.jpg")
        lib = [{"id": f"c{i}", "title": f"p{i}", "note": "", "group": "g", "artist": "a", "date": "1", "museum": "m", "page": "https://example.org", "license": "CC0", "url": "u", "w": 1000, "h": 1400} for i in range(7)]
        for name, fn in (("library", lambda base: lib), ("download", lambda base, chosen: chosen), ("picture", lambda base, a: self.tmp / "a.jpg")):
            p = mock.patch.object(katha, name, fn)
            p.start()
            self.addCleanup(p.stop)

    def titles(self, folder):
        return [c["title"] for c in json.loads((folder / "script.json").read_text())["credits"]]

    def test_end_to_end_then_rework(self):
        base = fake_base(self.tmp, [dict(SCRIPT), CHECK, PICK, REVIEW])
        katha.make(base, self.ep, [])
        for f in (*katha.FILES, *(f"old/{x}" for x in (*katha.FILES, "scenes.js", "review.json", "video.mp4"))):
            self.assertTrue((self.ep / f).exists(), f)
        s = json.loads((self.ep / "script.json").read_text())
        self.assertEqual(s["say"], {"Krishna": "kɹˈɪʃnə"})
        self.assertEqual(len(s["credits"]), 7)
        self.assertEqual(base.MIN_S, 62)
        answer = {"hook_text": "", "narration": [{"scene": 1, "text": "new words"}], "shots": NEW}
        before = (self.ep / "old/script.json").read_text()
        work = self.ep / "rework-old"
        work.mkdir()
        katha.rework(fake_base(self.tmp, [answer, CHECK]), self.ep, work, "change it")
        for f in (self.ep / "old").iterdir():
            if f.name != "first_review.json":
                self.assertTrue((work / f.name).exists(), f.name)
        self.assertEqual((self.ep / "old/script.json").read_text(), before)
        self.assertEqual((self.ep / "script.json").read_text(), (work / "script.json").read_text())
        import shutil
        shutil.rmtree(work)
        work.mkdir()
        with self.assertRaises(shorts.Rejected):
            katha.rework(fake_base(self.tmp, [{**answer, "narration": [{"scene": 1, "text": "wrong words"}]}, {"ok": False, "problems": ["no"], "sources": []}]), self.ep, work, "n")

    def test_wrong_god_is_dropped(self):
        bad = {**REVIEW, "problems": [{"scene": 2, "fix": "WRONG GOD: x"}]}
        katha.make(fake_base(self.tmp, [dict(SCRIPT), CHECK, PICK, bad]), self.ep, [])
        self.assertNotIn("p1", self.titles(self.ep / "old"))

    def test_plan_limit_passes_through(self):
        base = fake_base(self.tmp, [shorts.PlanLimit("used up")])
        with self.assertRaises(shorts.PlanLimit):
            katha.make(base, self.ep, [])
        self.assertEqual(base.MIN_S, 62)

    def test_rejected_after_two_failed_checks(self):
        no = {"ok": False, "problems": ["wrong"], "sources": []}
        with self.assertRaises(shorts.Rejected):
            katha.make(fake_base(self.tmp, [dict(SCRIPT), no, dict(SCRIPT), no]), self.ep, [])


if __name__ == "__main__":
    unittest.main()
