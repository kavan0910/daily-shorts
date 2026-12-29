"""YouTube's search suggestions feed the ideas and the titles, and a missing connection never stops a video."""
import io, json, sys, unittest
from pathlib import Path
from unittest import mock
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import stories


class Words(unittest.TestCase):
    def setUp(self):
        stories.searched.cache_clear()

    def test_real_searches_reach_the_writer_once_each(self):
        with mock.patch("urllib.request.urlopen", side_effect=lambda *a, **k: io.BytesIO(json.dumps(["q", ["how does a clock work", "clock"]]).encode())):
            rules = stories.draft_rules({"object": "clock"}, "2027-01-01", [])
        self.assertEqual(rules.count("how does a clock work"), 1)

    def test_no_connection_changes_nothing(self):
        with mock.patch("urllib.request.urlopen", side_effect=OSError):
            self.assertEqual(stories.search_note("clock"), "")
            self.assertIn("10 machines", stories.premise_rules("t", "a", "d", "p", "v"))


if __name__ == "__main__":
    unittest.main()
