import json, sys, unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import shorts


class ClaudeUpdate(unittest.TestCase):
    def test_waits_out_an_update(self):
        ok = mock.Mock(stdout=json.dumps({"result": "hi"}), stderr="")
        with mock.patch.object(shorts.subprocess, "run", side_effect=[FileNotFoundError("claude"), ok]) as run, mock.patch.object(shorts.time, "sleep") as nap:
            self.assertEqual(shorts.claude("x"), "hi")
        self.assertEqual(run.call_count, 2)
        self.assertTrue(nap.called)


if __name__ == "__main__":
    unittest.main()
