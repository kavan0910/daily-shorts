import http.client
import json
import sys
import tempfile
import threading
import time
import types
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import approve
import dashboard


def fake_tally(view=None, collect=None):
    tally = types.ModuleType("tally")
    tally.view = view or (lambda: {"updated": None, "platforms": {"instagram": {"views": None, "likes": 0}}})
    tally.collect = collect or (lambda: None)
    return mock.patch.dict(sys.modules, {"tally": tally})


class Running(unittest.TestCase):
    def setUp(self):
        self.server = dashboard.Server(0)
        self.port = self.server.server_address[1]
        threading.Thread(target=self.server.serve_forever, args=(0.05,), daemon=True).start()
        self.addCleanup(self.server.server_close)
        self.addCleanup(self.server.shutdown)

    def ask(self, method="GET", path="/", headers=None, host=None, body=None):
        conn = http.client.HTTPConnection("127.0.0.1", self.port, timeout=5)
        conn.putrequest(method, path, skip_host=True)
        conn.putheader("Host", host or f"127.0.0.1:{self.port}")
        for name, value in (headers or {}).items():
            conn.putheader(name, value)
        conn.endheaders(body)
        res = conn.getresponse()
        body = res.read()
        conn.close()
        return res, body

    def data(self):
        return json.loads(self.ask(path="/api/data")[1])

    def refresh(self):
        return self.ask("POST", "/api/refresh", {"X-Dashboard": "1", "Content-Length": "0"})

    def wait_done(self):
        for _ in range(200):
            if not self.server.refreshing:
                return
            time.sleep(0.01)
        self.fail("refresh never finished")

    def test_binds_to_loopback(self):
        self.assertEqual(self.server.server_address[0], "127.0.0.1")

    def test_page_and_security_headers(self):
        res, body = self.ask()
        self.assertEqual(res.status, 200)
        csp = res.getheader("Content-Security-Policy")
        nonce = csp.split("'nonce-")[1].split("'")[0]
        self.assertIn(f'<script nonce="{nonce}">'.encode(), body)
        self.assertIn("default-src 'none'", csp)
        self.assertNotIn("unsafe-inline", csp)
        self.assertEqual(res.getheader("Cache-Control"), "no-store")

    def test_host_check(self):
        with fake_tally():
            for host in ("evil.example", f"evil.example:{self.port}", "127.0.0.1", "127.0.0.1:1"):
                for method, path in (("GET", "/"), ("GET", "/api/data"), ("POST", "/api/refresh")):
                    res, _ = self.ask(method, path, {"X-Dashboard": "1"}, host=host)
                    self.assertEqual(res.status, 403, (host, path))
                    self.assertEqual(res.getheader("Cache-Control"), "no-store")
            self.assertEqual(self.ask(host=f"localhost:{self.port}")[0].status, 200)
        self.assertFalse(self.server.refreshing)

    def test_unknown_paths_and_methods(self):
        for path in ("/dashboard.py", "/dashboard.html", "/../config.json", "/state/", "/api", "/api/data?x=1"):
            res, _ = self.ask(path=path)
            self.assertEqual(res.status, 404, path)
            self.assertIn("default-src 'none'", res.getheader("Content-Security-Policy"))
        for method in ("PUT", "DELETE", "HEAD", "OPTIONS"):
            res, _ = self.ask(method)
            self.assertEqual(res.status, 501, method)
            self.assertEqual(res.getheader("Cache-Control"), "no-store")
        self.assertEqual(self.ask("POST", "/api/data", {"X-Dashboard": "1"})[0].status, 404)

    def test_refresh_needs_header(self):
        calls = []
        with fake_tally(collect=lambda: calls.append(1)):
            self.assertEqual(self.ask("POST", "/api/refresh")[0].status, 403)
            self.assertEqual(self.ask(path="/api/refresh")[0].status, 404)
            self.assertEqual(calls, [])

    def test_no_double_refresh(self):
        calls, release = [], threading.Event()

        def collect():
            calls.append(1)
            release.wait(5)

        with fake_tally(collect=collect):
            for _ in range(3):
                self.assertEqual(json.loads(self.refresh()[1]), {"running": True})
            self.assertTrue(self.data()["refreshing"])
            release.set()
            self.wait_done()
            self.assertEqual(len(calls), 1)
            self.assertFalse(self.data()["refreshing"])

    def test_collect_error_is_shown_then_cleared(self):
        for error in (RuntimeError("no internet"), SystemExit("stopped")):
            def collect(error=error):
                raise error

            with fake_tally(collect=collect):
                self.refresh()
                self.wait_done()
                self.assertIn(str(error), self.data()["refresh_error"])
        with fake_tally():
            self.refresh()
            self.wait_done()
            self.assertIsNone(self.data()["refresh_error"])

    def test_null_stays_null(self):
        with fake_tally():
            got = self.data()
        self.assertIsNone(got["updated"])
        self.assertIsNone(got["platforms"]["instagram"]["views"])
        self.assertEqual(got["platforms"]["instagram"]["likes"], 0)

    def test_video_ranges(self):
        clip = bytes(range(256)) * 1000
        with tempfile.TemporaryDirectory() as tmp, mock.patch.object(approve, "EPISODES", Path(tmp)):
            (Path(tmp) / "2026-01-02" / "new").mkdir(parents=True)
            (Path(tmp) / "2026-01-02" / "new" / "video.mp4").write_bytes(clip)
            url, size = "/review/2026-01-02/new.mp4", len(clip)
            res, body = self.ask(path=url)
            self.assertEqual((res.status, body), (200, clip))
            self.assertEqual(res.getheader("Content-Type"), "video/mp4")
            self.assertEqual(res.getheader("Accept-Ranges"), "bytes")
            self.assertIn("media-src 'self'", res.getheader("Content-Security-Policy"))
            for asked, start, end in (("bytes=0-1", 0, 1), ("bytes=100-", 100, size - 1), ("bytes=-500", size - 500, size - 1),
                                      ("bytes=70000-99999999", 70000, size - 1), ("bytes=-99999999", 0, size - 1)):
                res, body = self.ask(path=url, headers={"Range": asked})
                self.assertEqual((res.status, body), (206, clip[start:end + 1]), asked)
                self.assertEqual(res.getheader("Content-Range"), f"bytes {start}-{end}/{size}", asked)
                self.assertEqual(res.getheader("Content-Length"), str(end - start + 1))
            for asked in (f"bytes={size}-", "bytes=-0"):
                res, body = self.ask(path=url, headers={"Range": asked})
                self.assertEqual((res.status, body), (416, b""), asked)
                self.assertEqual(res.getheader("Content-Range"), f"bytes */{size}")
            for asked in ("bytes=5-2", "bytes=0-1,4-5", "lines=1-2"):
                self.assertEqual(self.ask(path=url, headers={"Range": asked})[0].status, 200, asked)
            for path in ("/review/2026-01-03/new.mp4", "/review/2026-01-02/old.mp4", "/review/2026-01-02/none.mp4",
                         "/review/../new.mp4", "/review/2026-01-02/../../config.json", "/review/2026-01-02/new/video.mp4",
                         "/review/%2e%2e/new.mp4", "/review/2026-01-02/new.mp4?x=1"):
                self.assertEqual(self.ask(path=path)[0].status, 404, path)
            self.assertEqual(self.ask(path=url, host="evil.example")[0].status, 403)

    def test_review_list(self):
        with mock.patch.object(approve, "days", lambda: [{"day": "2026-01-02"}]), mock.patch.object(approve, "making", lambda: ["x"]):
            res, body = self.ask(path="/api/review")
        self.assertEqual((res.status, json.loads(body)), (200, {"days": [{"day": "2026-01-02"}], "making": ["x"]}))

    def review(self, body, **headers):
        headers = {"X-Dashboard": "1", "Content-Length": str(len(body)), **headers}
        res, got = self.ask("POST", "/api/review", headers, body=body)
        return res.status, got

    def test_review_choice(self):
        good = json.dumps({"day": "2026-01-02", "choice": "new", "note": "yes"}).encode()
        with mock.patch.object(approve, "choose", return_value={"day": "2026-01-02", "choice": "new"}) as choose:
            self.assertEqual(self.ask("POST", "/api/review", {"Content-Length": str(len(good))}, body=good)[0].status, 403)
            self.assertEqual(self.ask("POST", "/api/review", {"X-Dashboard": "1"}, host="evil.example")[0].status, 403)
            self.assertEqual(self.ask("POST", "/api/review", {"X-Dashboard": "1"})[0].status, 411)
            self.assertEqual(self.ask("POST", "/api/review", {"X-Dashboard": "1", "Content-Length": "10001"})[0].status, 413)
            for bad in (b"", b"nope", b"[1]", b'"x"', b"{}", b"\xff", b'{"day": 1, "choice": "new"}',
                        b'{"day": "2026-01-02", "choice": ["new"]}', b'{"day": "2026-01-02", "choice": "new", "note": 5}'):
                self.assertEqual(self.review(bad)[0], 400, bad)
            choose.assert_not_called()
            status, got = self.review(good)
            self.assertEqual((status, json.loads(got)), (200, {"day": "2026-01-02", "choice": "new"}))
            choose.assert_called_once_with("2026-01-02", "new", "yes")
            with mock.patch.object(approve, "rework", return_value={}) as rework:
                self.assertEqual(self.review(b'{"day": "2026-01-02", "choice": "rework", "version": "old", "note": "closer"}')[0], 200)
            rework.assert_called_once_with("2026-01-02", "old", "closer"); choose.assert_called_once()
            choose.side_effect = ValueError("This day is already posted or on its way")
            status, got = self.review(good)
            self.assertEqual((status, json.loads(got)), (409, {"error": "This day is already posted or on its way"}))

    def test_view_failure_is_plain_json(self):
        def view():
            raise ValueError("bad file")

        with fake_tally(view=view):
            res, body = self.ask(path="/api/data")
        self.assertEqual(res.status, 500)
        self.assertIn("bad file", json.loads(body)["error"])


class Serving(unittest.TestCase):
    def start(self, **kwargs):
        thread = threading.Thread(target=dashboard.serve, kwargs=kwargs, daemon=True)
        thread.start()
        return thread

    def free_port(self):
        server = ThreadingHTTPServer(("127.0.0.1", 0), BaseHTTPRequestHandler)
        port = server.server_address[1]
        server.server_close()
        return port

    def wait_ours(self, port):
        for _ in range(200):
            if dashboard._probe(port) == "ours":
                return
            time.sleep(0.01)
        self.fail("server did not start")

    def test_idle_stop(self):
        with mock.patch("webbrowser.open"):
            thread = self.start(port=self.free_port(), idle=0.3, open_browser=False)
            thread.join(5)
        self.assertFalse(thread.is_alive())

    def test_does_not_stop_during_refresh(self):
        port, release = self.free_port(), threading.Event()
        with fake_tally(collect=lambda: release.wait(5)):
            thread = self.start(port=port, idle=0.3, open_browser=False)
            self.wait_ours(port)
            conn = http.client.HTTPConnection("127.0.0.1", port, timeout=5)
            conn.request("POST", "/api/refresh", headers={"X-Dashboard": "1"})
            conn.getresponse().read()
            conn.close()
            thread.join(1)
            self.assertTrue(thread.is_alive())
            release.set()
            thread.join(5)
        self.assertFalse(thread.is_alive())

    def test_reuses_our_own_dashboard(self):
        port = self.free_port()
        with mock.patch("webbrowser.open") as browser:
            thread = self.start(port=port, idle=0.5, open_browser=False)
            self.wait_ours(port)
            self.assertEqual(dashboard.serve(port=port), f"http://127.0.0.1:{port}/")
            browser.assert_called_once_with(f"http://127.0.0.1:{port}/")
            thread.join(5)

    def test_skips_a_port_used_by_something_else(self):
        other = ThreadingHTTPServer(("127.0.0.1", 0), type(
            "Quiet", (BaseHTTPRequestHandler,), {"log_message": lambda *a: None}))
        port = other.server_address[1]
        threading.Thread(target=other.serve_forever, args=(0.05,), daemon=True).start()
        self.addCleanup(other.server_close)
        self.addCleanup(other.shutdown)
        with mock.patch("webbrowser.open") as browser:
            url = dashboard.serve(port=port, idle=0.3)
        self.assertNotEqual(url, f"http://127.0.0.1:{port}/")
        browser.assert_called_once_with(url)


if __name__ == "__main__":
    unittest.main()
