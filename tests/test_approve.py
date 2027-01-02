"""Nothing is posted without Kavan's yes, and the mail goes to Kavan only."""
import json, sys, tempfile, unittest
from pathlib import Path
from unittest import mock
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import approve, shorts

DAY = "2030-01-02"


class Approval(unittest.TestCase):
    def setUp(self):
        t = tempfile.TemporaryDirectory(); self.addCleanup(t.cleanup)
        self.ep = Path(t.name) / DAY
        for w, n in (("old", 6), ("new", 8)):
            (self.ep / w).mkdir(parents=True); (self.ep / w / "video.mp4").write_text(w); (self.ep / w / "review.json").write_text(json.dumps({"score": n, "problems": []}))
        (self.ep / "script.json").write_text(json.dumps({"title": "T", "scenes": [{"narration": "a"}]}))
        p = mock.patch.object(approve, "EPISODES", Path(t.name)); p.start(); self.addCleanup(p.stop)

    def test_lost_points_are_shown_with_video_times(self):
        (self.ep / "new/shots.json").write_text(json.dumps({"shots": [["a01", 0], ["e05", 68.5]]}))
        (self.ep / "new/review.json").write_text(json.dumps({"score": 6, "problems": [], "improvements": [{"shots": "e05, z99", "lost": "x", "change": "as in a01", "points": 4}]}))
        got = next(v for v in approve.days()[0]["versions"] if v["id"] == "new")["gains"]
        self.assertEqual(got, [{"points": 4, "shots": "1:08, z99", "lost": "x", "change": "as in 0:00"}])

    def test_no_yes_no_post(self):
        with mock.patch.dict(shorts.CFG, approval=True, auto_post=True), mock.patch.object(shorts.buf, "get_key") as key:
            self.assertFalse(shorts.publish(self.ep, {"title": "T"}))
            approve.choose(DAY, "none", start=False)
            self.assertFalse(shorts.publish(self.ep, {"title": "T"}))
        key.assert_not_called()
        self.assertFalse((self.ep / "video.mp4").exists())

    def test_the_chosen_version_is_the_one_that_goes_out(self):
        approve.choose(DAY, "none", "hm", start=False); approve.choose(DAY, "new", start=False)
        with self.assertRaises(ValueError): approve.choose(DAY, "old", start=False)
        self.assertEqual(((self.ep / "video.mp4").read_text(), approve.approved(self.ep)), ("new", True))

    def test_bad_choices_are_refused(self):
        for day, c in ((DAY, "other"), ("../" + DAY, "old"), ("2030-01-03", "none")):
            with self.assertRaises(ValueError): approve.choose(day, c, start=False)
        (self.ep / "published.json").write_text(json.dumps({"x": {"service": "youtube", "status": "scheduled"}}))
        with self.assertRaises(ValueError): approve.choose(DAY, "old", start=False)

    def test_a_note_sends_one_version_back_without_a_yes(self):
        with self.assertRaises(ValueError): approve.rework(DAY, "old", "  ", start=False)
        with self.assertRaises(ValueError): approve.rework(DAY, "other", "closer", start=False)
        approve.choose(DAY, "none", start=False); approve.rework(DAY, "old", " closer ", start=False)
        with self.assertRaises(ValueError): approve.rework(DAY, "old", "again", start=False)
        d = approve.days()[0]
        self.assertEqual((d["choice"], d["versions"][0]["rework"]["note"], d["versions"][1]["rework"], approve.approved(self.ep)), (None, "closer", None, False))
        approve.choose(DAY, "new", start=False)
        with self.assertRaises(ValueError): approve.rework(DAY, "new", "x", start=False)

    def test_a_test_from_the_pro_is_never_posted_or_redrawn_here(self):
        clip = self.ep.parent / "c.mp4"; clip.write_text("clip"); day = "2030-01-05"
        with self.assertRaises(ValueError): approve.arrive(DAY, clip, "T")
        with mock.patch.object(approve, "mail"), mock.patch.object(approve, "spawn") as spawn:
            approve.arrive(day, clip, "T"); approve.rework(day, "old", "closer")
            with mock.patch.object(shorts, "EPISODES", self.ep.parent), mock.patch.object(shorts, "make_old") as made: shorts.rework()
            approve.choose(day, "old"); ep = self.ep.parent / day
            self.assertFalse(shorts.publish(ep, {"title": "T"}))
            self.assertEqual((approve.days()[0]["test"], approve.approved(ep), (ep / "video.mp4").exists()), (True, True, False))
            spawn.assert_not_called(); made.assert_not_called()
            approve.arrive(day, clip, "T", test=False); self.assertFalse(approve.approved(ep))
            approve.choose(day, "old"); spawn.assert_called_once_with("approved", day)

    def run_rework(self, make):
        (self.ep / "timeline.json").write_text('{"duration": 1}')
        with mock.patch.object(shorts, "EPISODES", self.ep.parent), mock.patch.object(shorts, "make_old", make), mock.patch.object(shorts, "log"), mock.patch.object(shorts, "notify"), mock.patch.object(approve, "mail") as mail:
            shorts.rework()
        return mail

    def test_the_new_version_takes_the_place_of_the_old_one(self):
        approve.rework(DAY, "old", "closer", start=False)
        mail = self.run_rework(lambda ep, s, tl, note: (ep / "rework-old/video.mp4").write_text(note))
        self.assertEqual([(self.ep / "old" / f).read_text() for f in ("video.mp4", "previous.mp4")], ["closer", "old"])
        self.assertEqual((approve.days()[0]["versions"][0]["rework"], approve.days()[0]["versions"][0]["made_from"]), (None, "closer"))
        mail.assert_called_once_with(self.ep, "old"); self.assertFalse((self.ep / "rework-old").exists())

    def test_a_failed_change_keeps_the_video_and_says_so(self):
        approve.rework(DAY, "old", "closer", start=False)
        def broken(*a): raise RuntimeError("no")
        self.run_rework(broken).assert_not_called()
        self.assertEqual(((self.ep / "old/video.mp4").read_text(), approve.days()[0]["versions"][0]["rework"]["failed"]), ("old", True))
        approve.rework(DAY, "old", "try again", start=False)

    def test_a_yes_during_the_change_wins(self):
        approve.rework(DAY, "old", "closer", start=False)
        def make(ep, s, tl, note): (ep / "rework-old/video.mp4").write_text("changed"); approve.choose(DAY, "old", start=False)
        self.run_rework(make).assert_not_called()
        self.assertEqual((self.ep / "old/video.mp4").read_text(), "old")

    def test_mail_goes_once_and_only_to_the_owner(self):
        c = {"SMTP_HOST": "h", "SMTP_PORT": "587", "SMTP_USER": "u@x", "SMTP_PASS": "p", "ALERT_EMAIL_FROM": "u@x", "ALERT_EMAIL_TO": "me@x, friend@x", "SIGNIN_EMAIL_TO": "me@x"}
        with mock.patch.object(approve, "settings", return_value=c), mock.patch.object(approve.smtplib, "SMTP") as smtp:
            self.assertTrue(approve.mail(self.ep)); self.assertFalse(approve.mail(self.ep))
        s = smtp.return_value.__enter__.return_value
        self.assertEqual((s.send_message.call_count, s.send_message.call_args[0][0]["To"]), (1, "me@x"))


    def test_an_unfinished_version_is_reported(self):
        (self.ep / "new/video.mp4").unlink(); (self.ep / "timeline.json").write_text('{"duration": 1}'); (self.ep / "new/frames-100-24").mkdir()
        for i in range(12): (self.ep / f"new/frames-100-24/a_{i}.jpg").touch()
        with mock.patch.object(approve, "looks", return_value=["old", "new"]):
            self.assertEqual([(x["id"], x["percent"]) for x in approve.making()[0]["looks"]], [("new", 50)])
        self.assertEqual(approve.making(), [])  # the Blender look is switched off

    def test_a_failed_mail_never_stops_the_day(self):
        (self.ep / "status.json").write_text('{"finished": true}')
        with mock.patch.object(shorts, "EPISODES", self.ep.parent), mock.patch.object(approve, "settings", side_effect=OSError("bad password")), mock.patch.object(shorts, "log") as log:
            shorts.tell()
        self.assertIn("could not be sent", log.call_args[0][0])


if __name__ == "__main__":
    unittest.main()
