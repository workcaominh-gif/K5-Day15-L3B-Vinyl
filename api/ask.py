import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "webapi"))
from http.server import BaseHTTPRequestHandler

from common import body, model_guard, send
from classroom import answer_question  # codebase/classroom.py


class handler(BaseHTTPRequestHandler):
    def do_POST(self):
        if not model_guard(self):
            return
        try:
            b = body(self)
            send(self, answer_question(b.get("doan", ""), b.get("cau_hoi", ""), b.get("ctx")))
        except Exception as e:
            send(self, {"error": str(e)[:300]}, 500)
