import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "webapi"))
from http.server import BaseHTTPRequestHandler

from common import body, model_guard, send
from digest import digest_with_defaults  # codebase/digest.py
from mailer import valid_email


class handler(BaseHTTPRequestHandler):
    def do_POST(self):
        if not model_guard(self):  # mật khẩu + giới hạn tốc độ (có gọi model)
            return
        try:
            b = body(self)
            to = b.get("to") if valid_email(b.get("to")) else os.environ.get("DIGEST_EMAIL", "")
            if not valid_email(to):
                return send(self, {"loi": "chưa có email nhận (đặt DIGEST_EMAIL hoặc nhập email)"}, 400)
            send(self, digest_with_defaults(to, force=bool(b.get("force"))))
        except Exception as e:
            send(self, {"error": type(e).__name__}, 500)
