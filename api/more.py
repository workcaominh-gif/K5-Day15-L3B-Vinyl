"""Một hàm Vercel cho nhiều đường dẫn (gói Hobby giới hạn 12 hàm): /api/ask, /api/explore, /api/live, /api/look,
/api/summary, /api/email, /api/digest_now → webapi/routes/<tên>.py (vercel.json rewrites thêm ?r=<tên>)."""
import importlib
import os
import sys
from http.server import BaseHTTPRequestHandler
from urllib.parse import parse_qs, urlparse

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "webapi"))
import common  # noqa: E402  (thêm codebase/ vào sys.path)

ROUTES = {"ask", "explore", "live", "look", "summary", "email", "digest_now", "tts"}


def _route(path: str) -> str:
    u = urlparse(path)
    return parse_qs(u.query).get("r", [""])[0] or u.path.rstrip("/").rsplit("/", 1)[-1]


class handler(BaseHTTPRequestHandler):
    def do_POST(self):
        r = _route(self.path)
        if r not in ROUTES:
            return common.send(self, {"error": "không có đường dẫn này"}, 404)
        return importlib.import_module("routes." + r).handler.do_POST(self)
