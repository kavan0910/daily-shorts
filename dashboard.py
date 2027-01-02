"""In-house stats page. Local only, standard library only, stops itself when unused."""
import http.client
import json
import os
import re
import secrets
import sys
import threading
import time
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HOST = "127.0.0.1"
PORT = 8787
PORT_TRIES = 6
IDLE_SECONDS = 600
PAGE = Path(__file__).with_name("dashboard.html")
MARK = ("X-Dashboard-App", "one-strange-reason")  # how we recognise our own server


class Server(ThreadingHTTPServer):
    daemon_threads = True

    def __init__(self, port):
        super().__init__((HOST, port), Handler)
        self.also = ()  # the private Tailscale address, only when run as a service
        self.last_request = time.monotonic()
        self.lock = threading.Lock()
        self.refreshing = False
        self.refresh_error = None

    def start_refresh(self):
        with self.lock:
            if self.refreshing:
                return
            self.refreshing, self.refresh_error = True, None
        threading.Thread(target=self._collect, daemon=True).start()

    def _collect(self):
        error = None
        try:
            import tally
            tally.collect()
        except BaseException as e:  # SystemExit too: the page must hear about it
            error = f"Could not get new numbers. {type(e).__name__}: {e}"[:300]
        finally:
            with self.lock:
                self.refreshing, self.refresh_error = False, error
                self.last_request = time.monotonic()

    def stop_when_idle(self, idle):
        while True:
            time.sleep(min(1.0, idle / 4))
            if not self.refreshing and time.monotonic() - self.last_request > idle:
                self.shutdown()
                return


class Handler(BaseHTTPRequestHandler):
    timeout = 10

    def log_message(self, *args):
        pass

    def _head(self, code, kind, length, nonce=None, extra=()):
        allow = f"'nonce-{nonce}'" if nonce else "'none'"
        self.send_response(code)
        for name, value in (
            ("Content-Type", kind),
            ("Content-Length", str(length)),
            ("Cache-Control", "no-store"),
            ("X-Content-Type-Options", "nosniff"),
            ("Referrer-Policy", "no-referrer"),
            ("Content-Security-Policy",
             f"default-src 'none'; script-src {allow}; style-src {allow}; connect-src 'self'; "
             "img-src 'self' data:; media-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"),
            MARK,
            *extra,
        ):
            self.send_header(name, value)
        self.end_headers()

    def _send(self, code, body, kind="text/plain; charset=utf-8", nonce=None):
        self._head(code, kind, len(body), nonce)
        if self.command != "HEAD":
            self.wfile.write(body)

    def send_error(self, code, message=None, explain=None):
        self._send(code, b"Not available\n")

    def _json(self, code, data):
        self._send(code, json.dumps(data, allow_nan=False).encode(), "application/json")

    def _video(self, path):
        """One file, whole or one byte range of it: iPhone Safari will not play without ranges."""
        with open(path, "rb") as f:
            size = os.fstat(f.fileno()).st_size
            start, end, code, extra = 0, size - 1, 200, [("Accept-Ranges", "bytes")]
            m = re.fullmatch(r"bytes=(\d*)-(\d*)", self.headers.get("Range", "").strip(), re.ASCII)
            first, last = m.groups() if m else ("", "")
            if first and not (last and int(last) < int(first)):
                start, end, code = int(first), min(int(last or end), end), 206
            elif last and not first:
                start, code = max(size - int(last), 0), 206
            if code == 206:
                if start >= size:
                    self._head(416, "video/mp4", 0, extra=[("Content-Range", f"bytes */{size}")])
                    return
                extra.append(("Content-Range", f"bytes {start}-{end}/{size}"))
            try:
                self.connection.settimeout(60)  # a paused player stops reading; do not cut it off at once
                self._head(code, "video/mp4", end - start + 1, extra=extra)
                f.seek(start)
                left = end - start + 1
                while left and (chunk := f.read(min(left, 65536))):
                    self.wfile.write(chunk)
                    left -= len(chunk)
            except OSError:  # closed, reset or stalled: the player asks again for what it needs
                self.close_connection = True

    def _review(self):
        """Kavan's answer for one day."""
        length = self.headers.get("Content-Length", "")
        if not re.fullmatch(r"\d{1,9}", length, re.ASCII):
            return self._json(411, {"error": "The request has no length"})
        if int(length) > 10_000:
            return self._json(413, {"error": "The note is too long"})
        try:
            body = json.loads(self.rfile.read(int(length)))
            day, choice, note = body["day"], body["choice"], body.get("note", "")
            version = body.get("version", "")
            if not all(isinstance(x, str) for x in (day, choice, note, version)):
                raise TypeError
        except (ValueError, TypeError, KeyError, AttributeError, RecursionError, OSError):
            return self._json(400, {"error": "That request could not be read"})
        try:
            import approve
            self._json(200, approve.rework(day, version, note) if choice == "rework" else approve.choose(day, choice, note))
        except ValueError as e:
            self._json(409, {"error": str(e)})
        except Exception as e:
            self._json(500, {"error": f"Could not save your choice. {type(e).__name__}: {e}"[:300]})

    def _host_ok(self):
        port = self.server.server_address[1]
        hosts = self.headers.get_all("Host") or []
        if len(hosts) == 1 and hosts[0] in (f"{HOST}:{port}", f"localhost:{port}", *self.server.also):
            self.server.last_request = time.monotonic()
            return True
        self.send_error(403)
        return False

    def do_GET(self):
        if not self._host_ok():
            return
        if self.path == "/":
            nonce = secrets.token_urlsafe(16)
            page = PAGE.read_text(encoding="utf-8").replace("__NONCE__", nonce)
            self._send(200, page.encode(), "text/html; charset=utf-8", nonce)
        elif self.path == "/api/data":
            try:
                import tally
                data = dict(tally.view())
                with self.server.lock:
                    data["refreshing"] = self.server.refreshing
                    data["refresh_error"] = self.server.refresh_error
                self._json(200, data)
            except BaseException as e:
                self._json(500, {"error": f"Could not read the numbers. {type(e).__name__}: {e}"[:300]})
        elif self.path == "/api/review":
            try:
                import approve
                self._json(200, {"days": approve.days(), "making": approve.making()})
            except Exception as e:
                self._json(500, {"error": f"Could not read the videos. {type(e).__name__}: {e}"[:300]})
        elif m := re.fullmatch(r"/review/(\d{4}-\d\d-\d\d(?:-noon|-katha[12])?)/(old|new)\.mp4", self.path):
            import approve
            video = approve.video(m[1], m[2])
            self._video(video) if video else self.send_error(404)
        elif m := re.fullmatch(r"/thumb/(\d{4}-\d\d-\d\d(?:-noon|-katha[12])?|yt-[\w-]{11})\.jpg", self.path):
            import tally
            picture = tally.thumb(m[1])
            self._send(200, picture.read_bytes(), "image/jpeg") if picture else self.send_error(404)
        else:
            self.send_error(404)

    def do_POST(self):
        if not self._host_ok():
            return
        if self.path not in ("/api/refresh", "/api/review"):
            self.send_error(404)
        elif self.headers.get("X-Dashboard") != "1":
            self.send_error(403)
        elif self.path == "/api/review":
            self._review()
        else:
            self.server.start_refresh()
            self._json(200, {"running": True})


def _probe(port):
    """'free', 'ours' or 'other'."""
    conn = http.client.HTTPConnection(HOST, port, timeout=2)
    try:
        conn.request("GET", "/")
        return "ours" if conn.getresponse().getheader(MARK[0]) == MARK[1] else "other"
    except ConnectionRefusedError:
        return "free"
    except (OSError, http.client.HTTPException):
        return "other"
    finally:
        conn.close()


def serve(port=PORT, idle=IDLE_SECONDS, open_browser=True):
    if os.environ.get("DASHBOARD_NO_BROWSER"):
        open_browser = False
    fixed = json.loads(Path(__file__).with_name("config.json").read_text()).get("dashboard_port")
    for p in [fixed] * (port == PORT and bool(fixed)) + list(range(port, port + PORT_TRIES)):
        found = _probe(p)
        if found == "other":
            continue
        url = f"http://{HOST}:{p}/"
        if found == "free":
            try:
                server = Server(p)
            except OSError:
                continue
        print(f"Dashboard: {url}", flush=True)
        if open_browser:
            webbrowser.open(url)
        if found == "free":
            threading.Thread(target=server.stop_when_idle, args=(idle,), daemon=True).start()
            try:
                server.serve_forever(poll_interval=0.2)
            except KeyboardInterrupt:
                pass
            finally:
                server.server_close()
        return url
    raise SystemExit(f"Could not open the dashboard: ports {port} to {port + PORT_TRIES - 1} are all in use.")


def service():
    """Always on, for the private Tailscale address in config.json. Still listens on this Mac only; Tailscale passes requests on."""
    cfg = json.loads(Path(__file__).with_name("config.json").read_text())
    server = Server(cfg["dashboard_port"])
    server.also = (cfg["dashboard_host"],)
    server.serve_forever()


if __name__ == "__main__":
    if "--service" in sys.argv[1:]:
        raise SystemExit(service())
    serve(open_browser="--no-browser" not in sys.argv[1:])
