"""Main and TikTok tracks, with every outside service replaced by a fake."""
import datetime as dt, sys, tempfile, unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import shorts, webpost, buffer_api as buf

M = {"title": "T", "youtube_description": "D", "tiktok_caption": "C", "instagram_caption": "I"}
CH = [{"id": "y", "service": "youtube", "org": "o"}, {"id": "t", "service": "tiktok", "org": "o"}, {"id": "i", "service": "instagram", "org": "o"}]
TODAY = dt.date.today()


def at(hour):
    return dt.datetime.combine(TODAY, dt.time(hour))


class Tracks(unittest.TestCase):
    def setUp(self):
        t = tempfile.TemporaryDirectory(); self.addCleanup(t.cleanup); self.root = Path(t.name)
        shorts.write(self.root / "channels.json", CH)
        self.web, self.buffer, self.made = mock.Mock(return_value="link"), mock.Mock(return_value="p"), mock.Mock(return_value=True)
        for p in (mock.patch.dict(shorts.CFG, noon={"on": False}, katha={"on": False}, approval=False, separate_tiktok=True, pause_making=False, auto_post=True, browser_services=["youtube", "tiktok"], days_ahead=2),
                  mock.patch.object(shorts, "STATE", self.root), mock.patch.object(shorts, "EPISODES", self.root / "ep"),
                  mock.patch.object(shorts, "LOGS", self.root / "logs"), mock.patch.object(shorts, "REPORTS", self.root / "reports"),
                  mock.patch.object(shorts, "notify"), mock.patch.object(shorts, "log"), mock.patch.object(shorts, "reconcile"), mock.patch.object(shorts, "browser_check"),
                  mock.patch.object(shorts, "analyst_run"), mock.patch.object(shorts.sync, "sync"), mock.patch.object(webpost, "post", self.web), mock.patch.object(buf, "get_key", lambda: "k"),
                  mock.patch.object(buf, "upload", return_value="a"), mock.patch.object(buf, "create_post", self.buffer),
                  mock.patch.object(buf, "wait_sent", return_value={"status": "sent", "externalLink": "u", "error": None})):
            p.start(); self.addCleanup(p.stop)

    def ep(self, n=0, tiktok=False, video=True, **records):
        d = self.root / "ep" / f"{TODAY + dt.timedelta(days=n)}{'-tiktok' if tiktok else ''}"
        d.mkdir(parents=True, exist_ok=True)
        if video:
            (d / "video.mp4").touch(); shorts.write(d / "post.json", M)
        if records:
            shorts.write(d / "published.json", {k[0]: {"service": k, "status": v, "at": at(18).isoformat()} for k, v in records.items()})
        return d

    def sent(self):
        return [c.args[0] for c in self.web.call_args_list] + [c.args[1]["channelId"] for c in self.buffer.call_args_list]

    def test_main_posts_to_youtube_and_instagram_only(self):
        self.assertTrue(shorts.publish(self.ep(1), M))
        self.assertEqual(self.sent(), ["youtube", "i"])

    def test_tiktok_track_posts_only_to_tiktok(self):
        self.assertTrue(shorts.publish(self.ep(1, tiktok=True), M))
        self.assertEqual(self.sent(), ["tiktok"])

    def test_flag_off_posts_everywhere_and_makes_only_main(self):
        with mock.patch.dict(shorts.CFG, separate_tiktok=False):
            shorts.publish(self.ep(1), M)
            self.assertEqual(self.sent(), ["youtube", "tiktok", "i"])
            shorts.tiktok_fallback(at(12))
            for n in range(3):
                shorts.write(self.ep(n, video=False) / "status.json", {"finished": True})
            with mock.patch.object(shorts, "make_day", self.made):
                shorts.run(post=False)
        self.made.assert_not_called()

    def test_existing_main_record_blocks_the_episode_and_the_fallback(self):
        for status in ("scheduled", "sent", "sending", "attempting", "error"):
            shorts.write(self.ep(0) / "published.json", {"t": {"service": "tiktok", "status": status, "at": at(18).isoformat()}})
            own = self.ep(0, tiktok=True)
            shorts.tiktok_fallback(at(12)); shorts.publish(own, M); shorts.retry_refused()
            self.assertNotIn(own, list(shorts.waiting()))
            self.assertNotIn("tiktok", self.sent(), status)
        shorts.write(self.ep(1) / "published.json", {"t": {"service": "tiktok", "status": "scheduled", "at": at(18).isoformat()}})
        for n in range(3):
            shorts.write(self.ep(n) / "status.json", {"finished": True})
        with mock.patch.object(shorts, "make_day", self.made):
            shorts.run(post=False)
        self.assertEqual(self.made.call_args[0][0].name, f"{TODAY + dt.timedelta(days=2)}-tiktok")

    def test_fallback_runs_once_and_only_after_11(self):
        main = self.ep(0)
        shorts.tiktok_fallback(at(10))
        self.assertEqual(self.sent(), [])
        shorts.tiktok_fallback(at(11)); shorts.tiktok_fallback(at(14))
        self.assertEqual(self.sent(), ["tiktok"])
        self.assertEqual(shorts.read(main / "published.json")["t"]["service"], "tiktok")
        shorts.publish(self.ep(0, tiktok=True), M)  # today's own video can no longer go out
        self.assertEqual(self.sent(), ["tiktok"])

    def test_no_fallback_when_own_video_is_finished_or_may_be_up(self):
        self.ep(0)
        shorts.write(self.ep(0, tiktok=True) / "status.json", {"finished": True})
        shorts.tiktok_fallback(at(12))
        (self.ep(0, tiktok=True) / "status.json").unlink()
        shorts.write(self.ep(0, tiktok=True) / "published.json", {"t": {"service": "tiktok", "status": "attempting", "at": at(18).isoformat()}})
        shorts.tiktok_fallback(at(12))
        self.assertEqual(self.sent(), [])

    def test_refused_fallback_is_tried_again(self):
        self.ep(0)
        self.web.side_effect = [webpost.NotPosted("log in"), "link"]
        shorts.tiktok_fallback(at(11)); shorts.tiktok_fallback(at(14)); shorts.tiktok_fallback(at(18))
        self.assertEqual(self.web.call_count, 2)

    def test_attempting_is_never_retried(self):
        self.web.side_effect = webpost.Unclear("?")
        main, own = self.ep(0, youtube="sent", instagram="sent"), self.ep(1, tiktok=True)
        shorts.tiktok_fallback(at(11)); shorts.publish(own, M)
        shorts.tiktok_fallback(at(14)); shorts.publish(own, M); shorts.publish(main, M, only={"tiktok"}); shorts.retry_refused()
        self.assertEqual(self.web.call_count, 2)

    def test_pause_makes_nothing(self):
        with mock.patch.dict(shorts.CFG, pause_making=True), mock.patch.object(shorts, "make_day") as made:
            shorts.run(post=False)
        made.assert_not_called()

    def test_run_makes_main_days_first_then_tiktok_from_tomorrow(self):
        order = []
        def make(ep, post):
            order.append(ep.name)
            shorts.write(ep / "status.json", {"finished": True})
            return True
        with mock.patch.object(shorts, "make_day", side_effect=make):
            for _ in range(6):
                shorts.run(post=False)
        d = [str(TODAY + dt.timedelta(days=n)) for n in range(3)]
        self.assertEqual(order, d + [f"{d[1]}-tiktok", f"{d[2]}-tiktok"])

    def test_script_has_a_shape(self):
        self.assertEqual(shorts.SCRIPT["properties"]["shape"]["enum"], ["build", "goal", "evolution"])
        self.assertIn("shape", shorts.SCRIPT["required"])

    def test_run_calls_the_fallback(self):
        calls = mock.Mock()
        calls.make_day.return_value = False
        with mock.patch.object(shorts, "tiktok_fallback", calls.fallback), mock.patch.object(shorts, "make_day", calls.make_day):
            with self.assertRaises(SystemExit):
                shorts.run()
            self.assertEqual([c[0] for c in calls.mock_calls], ["fallback", "make_day", "fallback"])
            calls.reset_mock()
            with self.assertRaises(SystemExit):
                shorts.run(post=False)
            calls.fallback.assert_not_called()
            for n in range(3):
                for tiktok in (False, True):
                    shorts.write(self.ep(n, tiktok=tiktok) / "status.json", {"finished": True})
            calls.reset_mock()
            shorts.run()
            self.assertEqual([c[0] for c in calls.mock_calls], ["fallback"])

    def test_no_tiktok_account_means_no_tiktok_episode(self):
        shorts.write(self.root / "channels.json", CH[:1])
        for n in range(3):
            shorts.write(self.ep(n) / "status.json", {"finished": True})
        with mock.patch.object(shorts, "make_day", self.made):
            shorts.run(post=False)
        self.made.assert_not_called()

    def test_main_day_finishes_without_tiktok(self):
        ep = self.ep(1, video=False)
        def post(e, m):
            shorts.write(e / "published.json", {"y": {"service": "youtube", "status": "sent"}, "i": {"service": "instagram", "status": "sent"}})
        s = {"topic": "a", "title": "A", "visual_style": "v"}
        with mock.patch.object(shorts, "make_script", return_value=s), mock.patch.object(shorts, "make_voice"), mock.patch.object(shorts, "make_animation"), \
             mock.patch.object(shorts, "render"), mock.patch.object(shorts, "metadata", return_value=M), mock.patch.object(shorts, "publish", side_effect=post):
            self.assertTrue(shorts.make_day(ep, True))
        self.assertEqual(shorts.read(self.root / "ledger.json")[0]["track"], "main")

    def test_rejected_folders_are_ignored(self):
        for tiktok in (False, True):
            d = self.ep(0, tiktok=tiktok)
            d.rename(d.with_name(f"{d.name}-rejected-{TODAY}-1"))
        self.assertEqual(shorts.episodes(), [])
        self.assertEqual(list(shorts.waiting()), [])
        real = self.ep(0, tiktok=True)
        with mock.patch.object(shorts, "make_script", side_effect=shorts.Rejected("x")):
            self.assertFalse(shorts.make_day(real, False))
        self.assertEqual(shorts.episodes(), [real])
        self.assertEqual([f.name for f in real.iterdir()], ["status.json"])

    def test_due_time_for_both_names(self):
        for tiktok in (False, True):
            due = shorts.due_time(self.ep(2, tiktok=tiktok))
            self.assertEqual((due.date(), f"{due:%H:%M}"), (TODAY + dt.timedelta(days=2), shorts.CFG["post_time"]))
            self.assertIsNone(shorts.due_time(self.ep(-1, tiktok=tiktok)))

    def test_script_is_corrected_judged_again_and_stamped(self):
        ep = self.ep(1, tiktok=True, video=False)
        draft, day = {"title": "A", "topic": "t", "scenes": [{"narration": "w"}]}, str(TODAY + dt.timedelta(days=1))
        shorts.write(self.root / "reference_scripts.json", {"x": "hit", "examples": ["x"], "weak": "bad"})
        v = {"score": 9, "swipe_line": "", "reason": "", "best_line": "", "fixes": []}
        checks = [{"ok": False, "problems": ["wrong"], "sources": []}] + [{"ok": True, "problems": [], "sources": ["s"]}] * 2
        with mock.patch.object(shorts.analyst, "advice", return_value="adv") as advice, mock.patch.object(shorts, "claude", return_value={**draft, "premises": []}), \
             mock.patch.object(shorts, "fact_check", side_effect=checks), mock.patch.object(shorts.stories, "best_of", return_value=[(9, {}, draft, v)]), \
             mock.patch.object(shorts.stories, "judge", side_effect=[({"s": {**v, "score": 5}}, ["s"]), ({"s": {**v, "score": 8}}, ["s"])]), \
             mock.patch.object(shorts.growth, "stamp", side_effect=lambda s, *a: {**s, "k": 1}) as stamp:
            self.assertEqual(shorts.make_script(ep, [])["script_score"], 8)
        self.assertEqual(advice.call_args[0], (self.root, day, "tiktok"))
        self.assertEqual(stamp.call_args[0][1:], (self.root, day, "tiktok"))
        self.assertEqual(shorts.read(ep / "script.json")["k"], 1)

    def test_borrowed_sentences_are_caught_but_ideas_are_not(self):
        hit = "The water climbs to the eighth step and stops again. Then you get the power bill."
        self.assertTrue(shorts.stories.copied("So the water climbs to the eighth step, and stops!", [hit]))
        self.assertEqual(shorts.stories.copied("You dam the stream, and the water gets as far as step eight.", [hit]), [])

    def test_judge_is_blind_and_maps_names_back(self):
        def fake(prompt, schema, model=None):
            self.assertNotIn("OURS", prompt)
            body = {c: prompt.split(f"=== SCRIPT {c} ===\n")[1].split("\n")[0] for c in "AB"}
            return {"scripts": [{"id": f"SCRIPT {c}", "score": 8 if t == "good" else 3} for c, t in body.items()], "ranking": sorted(body, key=lambda c: body[c] != "good")}
        v, rank = shorts.stories.judge(fake, {"OURS": "bad", "other": "good"}, "m")
        self.assertEqual((v["OURS"]["score"], v["other"]["score"], rank), (3, 8, ["other", "OURS"]))

    def test_analyst_rows_keep_the_plain_date(self):
        for tiktok in (False, True):
            shorts.write(self.ep(0, tiktok=tiktok) / "published.json", {"t": {"service": "tiktok", "status": "sent", "via": "browser", "at": at(9).astimezone().isoformat()}})
        with mock.patch.dict(shorts.analyst.CTX, read=shorts.read, write=shorts.write):  # another test file replaces these
            db = shorts.analyst.collect(self.root / "ep", self.root)
        self.assertEqual(sorted((r["date"], r["track"]) for r in db.values()), [(str(TODAY), "main"), (str(TODAY), "tiktok")])
        self.assertIn(f"tiktok-{TODAY}-tiktok", db)

    def test_report_prints_the_newest_dated_one(self):
        (self.root / "reports").mkdir()
        for n in ("2026-01-01", "2026-01-02", "channels", "trends"):
            (self.root / "reports" / f"{n}.md").write_text(n)
        with mock.patch("builtins.print") as out:
            shorts.report()
        out.assert_called_once_with("2026-01-02")

    def test_noon_and_katha_follow_the_main_video_until_tokens_run_low(self):
        tomorrow = TODAY + dt.timedelta(days=1)
        with mock.patch.object(shorts, "make_day", self.made), mock.patch.dict(shorts.CFG, noon={"on": True, "time": "12:00"}, katha={"on": True, "times": ["08:30", "21:30"], "channel": "K"}), \
             mock.patch.object(shorts, "due_time", lambda e: shorts.track(e)[1] == str(tomorrow)), mock.patch.object(shorts, "week", return_value=50) as week:
            shorts.fill_extras()
            self.assertEqual([c[0][0].name for c in self.made.call_args_list], [f"{tomorrow}-noon", f"{tomorrow}-katha1"])
            self.made.reset_mock(); week.return_value = 95
            shorts.fill_extras()
            self.made.assert_not_called()

    def test_katha_from_another_mac_is_drawn_here_even_when_switched_off(self):
        d = self.root / "ep" / f"{TODAY + dt.timedelta(days=1)}-katha1"
        shorts.write(d / "status.json", {"finished": True}); shorts.write(d / "old/picks.json", {})
        with mock.patch.object(shorts, "make_day", self.made), mock.patch.dict(shorts.CFG, katha={"on": False, "times": ["08:30", "21:30"]}):
            shorts.fill_extras()
            self.made.assert_called_once_with(d, False)
            self.made.reset_mock(); shorts.next_katha()  # the free slot after it, never the same one
            self.assertRegex(self.made.call_args[0][0].name, r"-katha[12]$"); self.assertNotEqual(self.made.call_args[0][0], d)
            self.made.reset_mock(); shorts.next_katha(d.name); self.made.assert_not_called()  # already made
            named = f"{TODAY + dt.timedelta(days=2)}-katha2"; shorts.next_katha(named); self.assertEqual(self.made.call_args[0][0].name, named)

    def test_each_track_has_its_time_and_place(self):
        with mock.patch.dict(shorts.CFG, noon={"time": "12:00"}, katha={"times": ["08:30", "21:30"]}, post_time="18:00", separate_tiktok=False):
            for name, time, services in (("", "18:00", 3), ("-noon", "12:00", 3), ("-katha1", "08:30", 1), ("-katha2", "21:30", 1)):
                ep = Path(f"2030-01-02{name}")
                self.assertEqual((shorts.post_time(ep), sum(shorts.meant_for(ep, s) for s in ("youtube", "tiktok", "instagram"))), (time, services))


if __name__ == "__main__":
    unittest.main()
