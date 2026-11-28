import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "webapi"))
from http.server import BaseHTTPRequestHandler

from common import guard, send
from server import lesson  # ui/server.py — cùng hàm với bản chạy trên máy


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if guard(self):
            send(self, lesson())
