import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "webapi"))
from http.server import BaseHTTPRequestHandler
import hmac

from common import body, send, token_for


class handler(BaseHTTPRequestHandler):
    def do_POST(self):
        pw = os.environ.get("APP_PASSWORD", "")
        got = str(body(self).get("password", ""))
        if pw and hmac.compare_digest(got, pw):
            return send(self, {"token": token_for(pw)})
        return send(self, {"error": "sai mật khẩu"}, 401)
