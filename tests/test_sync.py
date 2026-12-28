import datetime as dt, json, subprocess, sys, tempfile, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import sync

RUN = lambda *a: subprocess.run(a, check=True, capture_output=True)


class Sync(unittest.TestCase):
    def setUp(self):
        t = tempfile.TemporaryDirectory(); self.addCleanup(t.cleanup); self.t = Path(t.name)
        RUN("git", "init", "--bare", "-b", "main", str(self.t / "hub"))
        for n in "ab":
            RUN("git", "clone", str(self.t / "hub"), str(self.t / n)); RUN("git", "-C", str(self.t / n), "checkout", "-B", "main")
            for k, v in (("user.name", "t"), ("user.email", "t@example.com")): RUN("git", "-C", str(self.t / n), "config", k, v)

    def put(self, n, f, text):
        p = self.t / n / f; p.parent.mkdir(parents=True, exist_ok=True); p.write_text(text)

    def test_two_macs_meet(self):
        self.put("a", "x.txt", "one"); self.assertTrue(sync.sync(self.fail, self.t / "a"))
        self.assertTrue(sync.sync(self.fail, self.t / "b")); self.assertEqual((self.t / "b/x.txt").read_text(), "one")
        self.put("a", "x.txt", "from a"); self.put("b", "x.txt", "from b"); self.put("b", "episodes/2026-01-02/script.json", "{}")
        self.assertTrue(sync.sync(self.fail, self.t / "a")); self.assertTrue(sync.sync(self.fail, self.t / "b")); self.assertTrue(sync.sync(self.fail, self.t / "a"))
        self.assertEqual((self.t / "a/x.txt").read_text(), "from b"); self.assertTrue((self.t / "a/episodes/2026-01-02/script.json").exists())

    def test_next_and_covered(self):
        ep = "episodes/2026-01-02"
        self.put("a", "config.json", '{"days_ahead": 1}'); self.put("a", f"{ep}/script.json", '{"title": "Zip"}')
        self.assertIn("**Build next:** 2026-01-02, \"Zip\", script ready", sync.next_up(self.t / "a", dt.date(2026, 1, 2)))
        self.put("a", f"{ep}/status.json", '{"finished": true}')
        self.assertIn("**Build next:** 2026-01-03, a new script", sync.next_up(self.t / "a", dt.date(2026, 1, 2)))
        self.assertTrue(sync.covered(self.t / "a" / ep)); self.put("a", f"{ep}/old/scenes.js", "s"); self.assertFalse(sync.covered(self.t / "a" / ep)); self.put("a", f"{ep}/old/video.mp4", "v"); self.assertTrue(sync.covered(self.t / "a" / ep))


if __name__ == "__main__":
    unittest.main()
