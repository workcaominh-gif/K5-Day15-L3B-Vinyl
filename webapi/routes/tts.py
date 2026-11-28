import os
import sys
import time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "webapi"))
from http.server import BaseHTTPRequestHandler

from common import body, guard, send

LIMIT, WINDOW = 40, 60  # 40 lượt/phút theo token (best-effort theo instance, như common.check_limits)
_hits = {}


def rate_ok(token, now=None):
    now = time.time() if now is None else now
    r = [t for t in _hits.get(token, []) if now - t < WINDOW]
    ok = len(r) < LIMIT
    if ok:
        r.append(now)
    _hits[token] = r
    if len(_hits) > 1000:
        for k in [k for k, v in _hits.items() if not v or now - v[-1] >= WINDOW]:
            del _hits[k]
    return ok


def handle(h, b):
    """(mã, bytes mp3 | dict lỗi)."""
    from voice import eleven_tts
    who, text = str(b.get("who", "tro_giang")), str(b.get("text", "")).strip()
    if not text:
        return 400, {"error": "thiếu text"}
    try:
        return 200, eleven_tts(who, text)
    except RuntimeError as e:
        return 503, {"error": str(e)}
    except Exception:
        return 502, {"error": "ElevenLabs lỗi"}


def respond(h, code, out):
    if isinstance(out, dict):
        return send(h, out, code)
    h.send_response(code)
    h.send_header("Content-Type", "audio/mpeg")
    h.send_header("Cache-Control", "private, max-age=86400")
    h.send_header("Content-Length", str(len(out)))
    h.end_headers()
    h.wfile.write(out)


class handler(BaseHTTPRequestHandler):
    def do_POST(self):
        if not guard(self):
            return
        if not rate_ok(self.headers.get("x-app-token", "")):
            return send(self, {"error": "quá nhiều lượt"}, 429, {"Retry-After": 10})
        try:
            code, out = handle(self, body(self))
        except Exception as e:
            code, out = 500, {"error": str(e)[:200]}
        respond(self, code, out)
