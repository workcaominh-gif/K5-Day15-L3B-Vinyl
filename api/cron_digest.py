import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "webapi"))
from http.server import BaseHTTPRequestHandler

from common import send
from digest import cron_authorized, digest_with_defaults, get_settings  # codebase/digest.py


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if not cron_authorized(self.headers.get("Authorization", "")):
            return send(self, {"error": "không được phép"}, 401)
        cfg = get_settings()
        if not cfg["bat"]:
            return send(self, {"bo_qua": "tự động gửi đang tắt"})
        to = cfg["to"] or os.environ.get("DIGEST_EMAIL", "")
        if not to:
            return send(self, {"error": "thiếu DIGEST_EMAIL"}, 500)
        try:
            send(self, digest_with_defaults(to))
        except Exception as e:
            send(self, {"error": type(e).__name__}, 500)
