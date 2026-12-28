import sys, tempfile, unittest
from pathlib import Path

import numpy as np, soundfile as sf

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import shorts

TL = {"duration": 40, "scenes": [{"start": 0, "dur": 20}, {"start": 20, "dur": 20}]}


class Sound(unittest.TestCase):
    def play(self, cues):
        with tempfile.TemporaryDirectory() as d:
            shorts.write(Path(d) / "sfx.json", cues)
            return sf.read(shorts.effects(Path(d), TL))[0]

    def test_harsh_sounds_are_silent(self):
        self.assertEqual(np.abs(self.play([[1, 1, "whoosh"], [1, 4, "thud"], [2, 3, "splash"], [2, 9, "rise"], [2, 12, "click"], "bad"])).max(), 0)

    def test_soft_sounds_are_few_quiet_and_apart(self):
        a = self.play([[1, x, "pop"] for x in range(20)] + [[2, x, "ding"] for x in range(20)])
        self.assertTrue(0 < np.abs(a).max() < .12)
        starts = np.flatnonzero(np.abs(a) > .002)
        self.assertLessEqual(1 + int((np.diff(starts) > shorts.SR).sum()), 8)

    def test_no_hiss_at_scene_changes(self):
        n = shorts.SR * 12
        self.assertTrue(np.array_equal(shorts.music(np, n, [{"start": 0}, {"start": 6}], 3), shorts.music(np, n, [{"start": 0}], 3)))


if __name__ == "__main__":
    unittest.main()
