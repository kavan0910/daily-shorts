import json, sys, tempfile, unittest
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
                for b in (None, boxes[1]):
                    for start in ("wide", "close"):
                        for cx, cy, w in katha.windows([katha.area(x, W, H) for x in (a, b) if x], start, W, H):
                            self.assertTrue(w > 0 and cx - w / 2 >= -1e-6 and cx + w / 2 <= W + 1e-6 and cy - w * 8 / 9 >= -1e-6 and cy + w * 8 / 9 <= H + 1e-6, (W, H, a, b))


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
          "hashtags": ["a", "b", "c"], "claims": ["c"], "source": "s", "say": [{"name": "Krishna", "ipa": "kɹˈɪʃnə"}], "scenes": [{"narration": "word " * 20, "visual": "v", "art": ["a", "b", "c"]}] * 7}
CHECK = {"ok": True, "problems": [], "sources": [{"claim": "c", "url": "https://example.org"}]}
PICK = {"scenes": [{"scene": i + 1, "shots": [{"art": i % 7 + 1, "inside": [0, 0, 1, 1], "boxes": [[.3, .3, .2, .2]], "start": "wide"}]} for i in range(7)]}
REVIEW = {"ok": True, "score": 8, "improvements": [{"shots": "1", "lost": "l", "change": "c", "points": 1}] * 3, "problems": []}
NEW = {"scenes": [{"scene": 2, "shots": [{**PICK["scenes"][1]["shots"][0], "art": 9}]}]}


class Make(unittest.TestCase):
    def setUp(self):
        from PIL import Image
        d = tempfile.TemporaryDirectory()
        self.addCleanup(d.cleanup)
        self.tmp = Path(d.name)
        self.ep = self.tmp / "2026-12-30-katha1"
        Image.new("RGB", (1000, 1400), "orange").save(self.tmp / "a.jpg")
        art = [{"title": f"p{i}", "artist": "a", "date": "1", "museum": "m", "page": "https://example.org", "license": "CC0", "url": "u", "file": str(self.tmp / "a.jpg"), "w": 1000, "h": 1400} for i in range(9)]

        def collect(base, ep, script):
            base.write(ep / "art.json", art)
            return art

        p = mock.patch.object(katha, "collect", collect)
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
        work = self.ep / "rework-old"
        work.mkdir()
        base = fake_base(self.tmp, [{"hook_text": "", "narration": [{"scene": 1, "text": "new words"}], "shots": NEW["scenes"]}])
        before = (self.ep / "old/script.json").read_text()
        katha.rework(base, self.ep, work, "change it")
        for f in (self.ep / "old").iterdir():
            self.assertTrue((work / f.name).exists(), f.name)
        self.assertEqual((self.ep / "old/script.json").read_text(), before)
        self.assertEqual((self.ep / "script.json").read_text(), (work / "script.json").read_text())
        self.assertIn("p8", self.titles(work))

    def test_wrong_god_is_repicked(self):
        bad = {**REVIEW, "problems": [{"scene": 2, "fix": "WRONG GOD: x"}]}
        katha.make(fake_base(self.tmp, [dict(SCRIPT), CHECK, PICK, bad, NEW]), self.ep, [])
        self.assertIn("p8", self.titles(self.ep / "old"))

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
