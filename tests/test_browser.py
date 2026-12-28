import datetime as dt, sys, tempfile, unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import shorts, webpost, buffer_api as buf

M = {"title": "Why T", "youtube_description": "D", "tiktok_caption": "Why T #x", "instagram_caption": "I"}
CH = [{"id": "y", "service": "youtube", "org": "o"}, {"id": "t", "service": "tiktok", "org": "o"}, {"id": "i", "service": "instagram", "org": "o"}]


class Browser(unittest.TestCase):
    def setUp(self):
        t = tempfile.TemporaryDirectory(); self.addCleanup(t.cleanup); root = Path(t.name)
        self.ep = root / "ep" / str(dt.date.today() + dt.timedelta(days=1)); self.ep.mkdir(parents=True)
        (self.ep / "video.mp4").touch(); shorts.write(self.ep / "post.json", M); shorts.write(root / "channels.json", CH)
        self.web, self.buffer = mock.Mock(return_value="link"), mock.Mock(return_value="p")
        for p in (mock.patch.dict(shorts.CFG, approval=False, browser_services=["youtube", "tiktok"], auto_post=True, separate_tiktok=False), mock.patch.object(shorts, "STATE", root), mock.patch.object(shorts, "EPISODES", root / "ep"),
                  mock.patch.object(shorts, "notify"), mock.patch.object(shorts, "log"), mock.patch.object(webpost, "post", self.web), mock.patch.object(buf, "get_key", lambda: "k"),
                  mock.patch.object(buf, "upload", return_value="a"), mock.patch.object(buf, "create_post", self.buffer)):
            p.start(); self.addCleanup(p.stop)

    def states(self):
        return {r["service"]: r["status"] for r in shorts.read(self.ep / "published.json").values()}

    def test_only_instagram_uses_buffer(self):
        self.assertTrue(shorts.publish(self.ep, M)); shorts.publish(self.ep, M)
        self.assertEqual([c.args[0] for c in self.web.call_args_list], ["youtube", "tiktok"])
        self.assertEqual(self.buffer.call_count, 1)
        self.assertEqual(self.buffer.call_args[0][1]["channelId"], "i")

    def test_logged_out_is_retried_at_the_next_slot(self):
        self.web.side_effect = [webpost.LoginNeeded("log in"), None, "link"]
        self.assertFalse(shorts.publish(self.ep, M))
        self.assertEqual(self.states(), {"youtube": "refused", "tiktok": "scheduled", "instagram": "scheduled"})
        shorts.retry_refused()
        self.assertEqual(self.states()["youtube"], "scheduled")
        self.assertEqual((self.web.call_count, self.buffer.call_count), (3, 1))

    def test_unclear_result_is_never_repeated(self):
        self.web.side_effect = webpost.Unclear("?")
        shorts.publish(self.ep, M); shorts.publish(self.ep, M); shorts.retry_refused()
        self.assertEqual(self.web.call_count, 2)  # once per site

    def test_studio_check_settles_an_unclear_upload(self):
        self.web.side_effect = webpost.Unclear("?"); shorts.publish(self.ep, M)
        seen = {"problems": [], "youtube": [{"title": "Why T", "state": "Scheduled", "views": 0, "comments": 0}], "tiktok": []}
        with mock.patch.object(webpost, "stats", return_value=seen): shorts.browser_check()
        self.assertEqual((self.states()["youtube"], self.states()["tiktok"]), ("scheduled", "attempting"))

    def test_error_before_or_after_the_final_button(self):
        self.addCleanup(mock.patch.stopall); real = webpost.__dict__["post"]; mock.patch.object(webpost, "post", real).stop()
        import importlib; w = importlib.reload(webpost)
        for pressed, want in ((False, w.NotPosted), (True, w.Unclear)):
            page = mock.MagicMock()
            def boom(p, *a): p.pressed = pressed; raise RuntimeError("x")
            with mock.patch.object(w, "window") as win, mock.patch.object(w, "tiktok", boom):
                win.return_value.__enter__.return_value = page; win.return_value.__exit__.return_value = False
                with self.assertRaises(want): w.post("tiktok", "v", M, None, "c")

    def test_reads_the_tiktok_list(self):
        r = webpost.parse_tiktok_list("Views\nLikes\n01:12\nWhy T #x\nDec 27, 6:00 PM\nEveryone\n1.2K\n3\n0\n01:17\nOther\nDec 25\nEveryone\n0\n1\n0\n")
        self.assertEqual([(x["title"], x["views"], x["reactions"]) for x in r], [("Why T #x", 1200, 3), ("Other", 0, 1)])


if __name__ == "__main__":
    unittest.main()
