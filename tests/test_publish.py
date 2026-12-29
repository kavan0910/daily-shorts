"""Posting safeguards, with Buffer replaced by a fake. Run: .venv/bin/python -m unittest discover tests"""
import sys, tempfile, unittest
from pathlib import Path
from unittest import mock
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import shorts, buffer_api as buf

M = {"title": "T", "youtube_description": "D", "tiktok_caption": "C", "instagram_caption": "I"}
CH = [{"id": "y", "service": "youtube", "org": "o", "name": "Y"}, {"id": "t", "service": "tiktok", "org": "o", "name": "T"}]


class Publish(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory(); root = Path(self.tmp.name)
        self.ep = root / "ep"; self.ep.mkdir()
        shorts.write(root / "channels.json", CH)
        self.create = mock.Mock(return_value="p1")
        for p in (mock.patch.dict(shorts.CFG, approval=False, browser_services=[], separate_tiktok=False), mock.patch.object(shorts, "STATE", root), mock.patch.object(shorts, "notify"), mock.patch.object(buf, "get_key", lambda: "k"),
                  mock.patch.object(buf, "upload", return_value="a"), mock.patch.object(buf, "create_post", self.create),
                  mock.patch.object(buf, "wait_sent", return_value={"status": "sent", "externalLink": "u", "error": None})):
            p.start(); self.addCleanup(p.stop)
        self.addCleanup(self.tmp.cleanup)

    def test_posts_once_per_channel(self):
        self.assertTrue(shorts.publish(self.ep, M)); self.assertTrue(shorts.publish(self.ep, M))
        self.assertEqual(self.create.call_count, 2)

    def test_unclear_answer_is_never_repeated(self):
        self.create.side_effect = buf.Ambiguous("timeout")
        self.assertFalse(shorts.publish(self.ep, M)); self.assertFalse(shorts.publish(self.ep, M))
        self.assertEqual(self.create.call_count, 2)

    def test_clear_refusal_can_be_retried(self):
        self.create.side_effect = buf.BufferError("bad"); shorts.publish(self.ep, M)
        self.create.side_effect = None
        self.assertTrue(shorts.publish(self.ep, M))

    def test_upload_failure_sends_nothing_and_leaves_no_record(self):
        with mock.patch.object(buf, "upload", side_effect=buf.BufferError("down")): self.assertFalse(shorts.publish(self.ep, M))
        self.create.assert_not_called(); self.assertEqual(shorts.read(self.ep / "published.json", {}), {})
        self.assertTrue(shorts.publish(self.ep, M))

    def test_future_day_is_queued_once_and_never_reposted(self):
        import datetime as dt
        day = dt.date.today() + dt.timedelta(days=2); ep = self.ep.with_name(str(day)); ep.mkdir()
        self.assertTrue(shorts.publish(ep, M)); self.assertTrue(shorts.publish(ep, M))
        self.assertEqual(self.create.call_count, 2)
        inp = self.create.call_args[0][1]; self.assertEqual(inp["mode"], "customScheduled")
        due = dt.datetime.fromisoformat(inp["dueAt"].replace("Z", "+00:00")).astimezone()
        self.assertEqual((due.date(), f"{due:%H:%M}"), (day, shorts.CFG["post_time"]))

    def test_past_time_goes_out_now(self):
        import datetime as dt
        self.assertIsNone(shorts.due_time(self.ep.with_name(str(dt.date.today() - dt.timedelta(days=1)))))

    def test_analyst_failure_never_stops_videos(self):
        with mock.patch.object(shorts.analyst, "collect", side_effect=RuntimeError("x")): shorts.analyst_run(force=True)

    def test_plan_limit_approves_nothing(self):
        with mock.patch.object(shorts, "animate_prompt", return_value=""), mock.patch.object(shorts, "claude", side_effect=shorts.PlanLimit("x")):
            with self.assertRaises(shorts.PlanLimit):
                shorts.make_animation(self.ep, {"scenes": []}, {})
        self.assertFalse((self.ep / "review.json").exists())


    def test_plan_limit_is_recognised_without_retrying(self):
        out = mock.Mock(stdout='{"is_error": true, "result": "You\'ve hit your 5-hour limit"}')
        with mock.patch.object(shorts.subprocess, "run", return_value=out) as r, self.assertRaises(shorts.PlanLimit): shorts.claude("x")
        self.assertEqual(r.call_count, 1)

    def test_switch_off_and_no_accounts(self):
        with mock.patch.dict(shorts.CFG, auto_post=False): self.assertFalse(shorts.publish(self.ep, M))
        (shorts.STATE / "channels.json").unlink(); self.assertFalse(shorts.publish(self.ep, M))
        self.create.assert_not_called()

    def test_payloads(self):
        y = buf.post_input(CH[0], "a", M, "27"); t = buf.post_input(CH[1], "a", M, "27")
        i = buf.post_input({"id": "i", "service": "instagram"}, "a", M, "27"); self.assertEqual((i["text"], i["metadata"]["instagram"]["type"]), ("I", "reel"))
        self.assertEqual(y["metadata"]["youtube"]["privacy"], "public"); self.assertTrue(t["metadata"]["tiktok"]["isAiGenerated"])


class Description(unittest.TestCase):
    def test_only_description_and_hashtags(self):
        with tempfile.TemporaryDirectory() as t:
            m = shorts.metadata(Path(t), {"title": "T", "description": "D.", "hashtags": ["a b", "#c"], "sources": [{"url": "https://x.org"}], "credits": [{"title": "P", "museum": "M"}]})
        self.assertEqual(m["youtube_description"], "D.\n\n#shorts #ab #c")
        self.assertNotIn("http", str(m))


if __name__ == "__main__":
    unittest.main()
