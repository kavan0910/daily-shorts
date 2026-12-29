"""Cutting shots together, with test pictures instead of painted ones."""
import subprocess, sys, tempfile, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import film


class Film(unittest.TestCase):
    def test_frames_fit_ltx(self):
        self.assertEqual([film.frames(s) for s in (.1, 2.7, 4)], [25, 65, 97])

    def test_cut(self):
        with tempfile.TemporaryDirectory() as t:
            c = Path(t, "c.mp4")
            subprocess.run(["ffmpeg", "-v", "error", "-f", "lavfi", "-i", "testsrc=s=576x1024:r=24:d=2", "-f", "lavfi", "-i", "sine=d=2", "-pix_fmt", "yuv420p", "-c:a", "aac", str(c)], check=True)
            o = film.cut([(c, .5, 1.5), (c, 0, .5)], Path(t, "o.mp4"))
            p = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "stream=width,height:format=duration", "-of", "csv=p=0", str(o)], capture_output=True, text=True).stdout
            self.assertIn("1080,1920", p); self.assertAlmostEqual(float(p.split()[-1]), 1.5, delta=.1)


if __name__ == "__main__":
    unittest.main()
