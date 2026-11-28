import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "webapi"))
from http.server import BaseHTTPRequestHandler

from common import body, model_guard, send
from vision import look_comments  # codebase/vision.py

MAX_B64 = 300 * 1024


class handler(BaseHTTPRequestHandler):
    def do_POST(self):
        if not model_guard(self):
            return
        try:
            b = body(self)
            img = b.get("image", "")
            if not isinstance(img, str) or not img:
                return send(self, {"error": "thiếu ảnh"}, 400)
            if len(img) > MAX_B64:
                return send(self, {"error": "ảnh quá lớn"}, 413)
            send(self, {"comments": look_comments(img, b.get("ctx") or {})})
        except Exception as e:
            send(self, {"error": str(e)[:300]}, 500)
