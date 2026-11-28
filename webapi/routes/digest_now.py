import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "webapi"))
from http.server import BaseHTTPRequestHandler

from common import body, model_guard, send
from digest import digest_route  # codebase/digest.py
from mailer import valid_email


class handler(BaseHTTPRequestHandler):
    def do_POST(self):
        if not model_guard(self):  # mật khẩu + giới hạn tốc độ (có gọi model)
            return
        try:
            st, out = digest_route(body(self))
            send(self, out, st)
        except Exception as e:
            send(self, {"error": type(e).__name__}, 500)
