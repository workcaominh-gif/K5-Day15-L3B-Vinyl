import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "webapi"))
import os
import time
from http.server import BaseHTTPRequestHandler

from common import body, guard, send
from mailer import send_summary, valid_email  # codebase/mailer.py

MAX_EMAILS, WINDOW_S = 3, 3600
_sent = {}  # theo instance (best-effort), khoá = x-app-token


class handler(BaseHTTPRequestHandler):
    def do_POST(self):
        if not guard(self):
            return
        try:
            b = body(self)
            b["to"] = (b.get("to") or "").strip() or os.environ.get("DIGEST_EMAIL", "")  # để trống → email mặc định của nhóm (biến môi trường, không ghi trong repo)
            if not valid_email(b.get("to")) or not isinstance(b.get("summary"), dict):
                return send(self, {"ok": False, "cach": "none", "loi": "email hoặc nội dung không hợp lệ"}, 400)
            key, now = self.headers.get("x-app-token", ""), time.time()
            recent = [t for t in _sent.get(key, []) if now - t < WINDOW_S]
            if len(recent) >= MAX_EMAILS:
                _sent[key] = recent
                return send(self, {"ok": False, "cach": "none", "loi": "tối đa 3 email mỗi giờ"}, 429, {"Retry-After": int(WINDOW_S - (now - recent[0])) + 1})
            recent.append(now)
            _sent[key] = recent
            send(self, send_summary(b["to"], b["summary"]))
        except Exception:
            send(self, {"ok": False, "cach": "none", "loi": "lỗi máy chủ"}, 500)
