import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "webapi"))
from http.server import BaseHTTPRequestHandler

from common import body, model_guard, send
from summary import make_summary  # codebase/summary.py


class handler(BaseHTTPRequestHandler):
    def do_POST(self):
        if not model_guard(self):
            return
        try:
            send(self, make_summary(body(self)))
        except Exception as e:
            send(self, {"error": str(e)[:300]}, 500)
