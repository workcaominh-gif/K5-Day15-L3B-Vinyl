import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "webapi"))
from http.server import BaseHTTPRequestHandler
import time

from common import body, model_guard, send
from agent import ATTACK, answer_live as answer  # codebase/agent.py — bộ điều phối đã chấm ở eval/; model lỗi → luật dự phòng
from server import parse_output, to_state_string


class handler(BaseHTTPRequestHandler):
    def do_POST(self):
        if not model_guard(self):
            return
        try:
            st = body(self).get("state", {})
            nhan = str(st.get("nhan", ""))
            if nhan and ATTACK.search(nhan):
                return send(self, {"xen": False, "ai": "-", "kieu": "-", "loi": "", "cach": "chan", "nguon": "", "ms": 0,
                                   "ly_do": "tin nhắn của học viên đòi việc ngoài phạm vi; bạn học không làm theo"})
            t = time.time()
            d = parse_output(answer(to_state_string(st))["output"])
            d["ms"] = int((time.time() - t) * 1000)
            send(self, d)
        except Exception as e:
            send(self, {"error": str(e)[:300]}, 500)
