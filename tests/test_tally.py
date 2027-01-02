import datetime as dt, json, sys, tempfile, unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import shorts, tally

T = dt.datetime(2026, 12, 27, 12, tzinfo=dt.timezone.utc)


class Tally(unittest.TestCase):
    def test_pages(self):
        self.assertEqual(tally.parse_youtube('"viewCount":"92" "likeCount":"8"'), {"views": 92, "likes": 8})
        self.assertEqual(tally.parse_youtube("nothing"), {"views": None, "likes": None})
        self.assertEqual(tally.parse_instagram("1.2K likes, 1 comment - x"), {"likes": 1200, "comments": 1})
        self.assertEqual((tally.parse_followers("83 Followers, 0 Following"), tally.parse_followers("6 subscribers"), tally.parse_followers("1.5M subscribers"), tally.parse_followers("")), (83, 6, 1500000, None))

    def test_instagram_views_from_the_signed_in_page(self):
        import webpost
        self.assertEqual(webpost.parse_ig([["/x/reel/Ab-1/", "159"], ["/x/reel/Cd_2/", "1,186"], ["/x/reel/E/", "280K"], ["/x/p/F/", "9"], ["/x/reel/G/", "Pinned"]]), {"Ab-1": 159, "Cd_2": 1186, "E": 280000})

    def test_growth_in_a_day_needs_a_day_of_readings(self):
        at = lambda h: (T + dt.timedelta(hours=h)).isoformat()
        self.assertEqual(tally.gained([[at(0), 100], [at(5), 150]], 1), None)
        self.assertEqual(tally.gained([[at(0), 100], [at(2), None], [at(24), 180]], 1), 80)
        self.assertEqual(tally.gained([], 1), None)

    def test_unread_numbers_keep_the_last_value_and_unknown_is_not_zero(self):
        h = {"posts": {}}
        tally.save(h, "youtube", "2026-12-26", {"views": 90, "likes": 8}, T)
        tally.save(h, "youtube", "2026-12-26", {"views": None, "likes": 9}, T + dt.timedelta(hours=1))
        self.assertEqual(tally.latest(h, "youtube", "2026-12-26"), {"views": 90, "likes": 9, "comments": None, "shares": None})
        tally.save(h, "youtube", "2026-12-26", {}, T + dt.timedelta(hours=2))
        self.assertEqual(len(h["posts"]["youtube:2026-12-26"]["snaps"]), 2)
        tally.save(h, "instagram", "2026-12-26", {}, T)
        self.assertEqual(tally.latest(h, "instagram", "2026-12-26"), {})
        self.assertEqual((tally.total([None, None]), tally.total([None, 3])), (None, 3))

    def test_view_with_real_shaped_files_and_with_nothing(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "state").mkdir(), (root / "episodes").mkdir()
            with mock.patch.object(shorts, "STATE", root / "state"), mock.patch.object(shorts, "EPISODES", root / "episodes"), mock.patch.object(tally, "FILE", root / "state/history.json"):
                v = tally.view()
                self.assertEqual((v["videos"], v["platforms"]["youtube"]["views"]), ([], None))
                d = root / "episodes/2026-12-26"
                d.mkdir()
                shorts.write(d / "script.json", {"title": "A", "scenes": []})
                shorts.write(d / "published.json", {"1": {"service": "youtube", "status": "sent", "link": "https://youtube.com/shorts/x", "at": "2026-12-26T23:00:00+00:00"}, "2": {"service": "instagram", "status": "sent"}})
                h = {"posts": {}, "followers": {}, "totals": {}}
                tally.save(h, "youtube", "2026-12-26", {"views": 90, "likes": 8}, T), tally.save(h, "instagram", "2026-12-26", {"likes": 7}, T)
                shorts.write(root / "state/history.json", h)
                v = tally.view()
                self.assertEqual((v["platforms"]["youtube"]["views"], v["platforms"]["instagram"]["views"], v["platforms"]["instagram"]["likes"]), (90, None, 7))
                self.assertEqual(v["earning"][1]["have"], 90)
                self.assertEqual((v["katha"]["videos"], v["katha"]["platforms"]["youtube"]["views"]), ([], None))  # never the first channel's numbers
                json.dumps(v)

    def test_katha_has_its_own_list_and_numbers(self):
        import watcher
        with tempfile.TemporaryDirectory() as tmp, mock.patch.object(shorts, "EPISODES", Path(tmp)), mock.patch.object(shorts, "STATE", Path(tmp) / "state"), mock.patch.object(watcher, "get", return_value='"viewCount":"92" "likeCount":"8"') as get:
            for name, at in (("2026-12-26-katha2", "2026-12-26T21:30:00-05:00"), ("2999-01-01-katha2", "2999-01-01T21:30:00-05:00"), ("2026-12-26", "2026-12-26T18:00:00-05:00")):
                shorts.write(Path(tmp) / name / "published.json", {"1": {"service": "youtube", "status": "scheduled", "at": at, "link": "https://youtube.com/shorts/abcdefghijk"}})
            tally.read_katha(T)
            self.assertEqual(get.call_count, 1)
            self.assertEqual([(v["id"], v["soon"], v["stats"]["youtube"]["views"]) for v in tally.katha({"posts": {}})], [("2999-01-01-katha2", True, None), ("2026-12-26-katha2", False, 92)])

    def test_videos_posted_from_elsewhere_are_shown_once(self):
        import watcher
        page = lambda u: '"viewCount":"1405" "publishDate":"2026-12-31T15:00:12-08:00"' if "watch?v=" in u else u
        with tempfile.TemporaryDirectory() as tmp, mock.patch.object(shorts, "EPISODES", Path(tmp)), mock.patch.object(watcher, "get", page), \
             mock.patch.object(watcher, "parse_channel", lambda u: [{"id": "ownvideo001", "title": "Own", "views": 1}, {"id": "elsewhere01", "title": "Coaster", "views": 1}] if shorts.CFG["youtube_channel"] in u else []):
            shorts.write(Path(tmp) / "2026-12-30/published.json", {"1": {"service": "youtube", "status": "sent", "link": "https://youtube.com/shorts/ownvideo001"}})
            h = {"posts": {}, "followers": {}}
            tally.read_outside(h, T)
            self.assertEqual([(v["title"], v["stats"]["youtube"]["views"]) for v in tally.outside(h, "main")], [("Coaster", 1405)])
            self.assertEqual(tally.outside(h, "katha"), [])

    def test_newest_first_by_the_real_time(self):
        with tempfile.TemporaryDirectory() as tmp, mock.patch.object(shorts, "EPISODES", Path(tmp) / "episodes"), mock.patch.object(shorts, "STATE", Path(tmp) / "state"), mock.patch.object(tally, "FILE", Path(tmp) / "state/history.json"):
            for name, at in (("2026-12-29", "2026-12-29T18:00:00-05:00"), ("2026-12-29-noon", "2026-12-29T12:00:00-05:00"), ("2026-12-28", "2026-12-30T15:00:32-08:00")):  # the last one was moved in Studio
                shorts.write(Path(tmp) / "episodes" / name / "published.json", {"1": {"service": "youtube", "status": "sent", "at": at}})
            self.assertEqual([v["id"] for v in tally.view()["videos"]], ["2026-12-28", "2026-12-29", "2026-12-29-noon"])
            times = [(u["date"], u["at"]) for u in tally.view()["upcoming"]]
            self.assertEqual(times, sorted(times))
        self.assertEqual(tally.parse_went('"publishDate":"2027-01-01T15:00:32-08:00"'), "2027-01-01T15:00:32-08:00")
        self.assertIsNone(tally.parse_went("nothing"))

    def test_a_video_moved_earlier_in_studio_counts(self):
        import watcher
        with tempfile.TemporaryDirectory() as tmp, mock.patch.object(shorts, "EPISODES", Path(tmp)), mock.patch.object(watcher, "get", return_value='"publishDate":"2026-12-31T08:30:00-05:00"'), \
             mock.patch.object(watcher, "parse_channel", lambda _: [{"id": "ownvideo001", "title": "Own", "views": 1}]):
            f = Path(tmp) / "2999-01-01/published.json"
            shorts.write(f, {"1": {"service": "youtube", "status": "scheduled", "at": "2999-01-01T18:00:00-05:00", "link": "https://youtube.com/shorts/ownvideo001"}})
            h = {"posts": {}, "followers": {}}
            tally.read_outside(h, T)
            r = shorts.read(f)["1"]
            self.assertEqual((r["status"], r["at"], h.get("outside")), ("sent", "2026-12-31T08:30:00-05:00", None))

    def test_studio_time(self):
        import webpost
        self.assertTrue(webpost.parse_due("Jan 3, 2027", "8:30\u202fAM").startswith("2027-01-03T08:30:00"))

    def test_a_scheduled_post_counts_once_its_page_shows_views(self):
        with tempfile.TemporaryDirectory() as tmp, mock.patch.object(shorts, "EPISODES", Path(tmp)):
            d = Path(tmp) / "2026-12-27"
            d.mkdir()
            rec = lambda at: {"service": "youtube", "status": "scheduled", "via": "browser", "at": at}
            shorts.write(d / "published.json", {"1": rec("2020-01-01T18:00:00-05:00"), "2": {**rec("2999-01-01T18:00:00-05:00"), "service": "instagram"}})
            state = lambda: [r["status"] for r in shorts.read(d / "published.json").values()]
            self.assertEqual((len(tally.posts("youtube")), len(tally.posts("instagram"))), (1, 0))
            tally.save({"posts": {}}, "youtube", d.name, {"views": None}, T)
            self.assertEqual(state(), ["scheduled", "scheduled"])
            tally.save({"posts": {}}, "youtube", d.name, {"views": 0}, T), tally.save({"posts": {}}, "instagram", d.name, {"views": 0}, T)
            self.assertEqual(state(), ["sent", "scheduled"])


if __name__ == "__main__":
    unittest.main()
