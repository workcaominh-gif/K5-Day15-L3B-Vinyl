"""live_comments ở chế độ nhắc làm câu kiểm tra (check_mo) và camera. Model giả, không gọi mạng.

Chạy: python -m unittest tests.test_live_nudge -v
"""
import json
import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "codebase"))
import classroom  # noqa: E402
from tools import LESSON  # noqa: E402

CODE = next(c for c, g in LESSON["segments"].items() if g.get("dap_an"))
SEG = LESSON["segments"][CODE]


class TestNudge(unittest.TestCase):
    def setUp(self):
        self._orig = classroom.call_model
        self.sent = []

    def tearDown(self):
        classroom.call_model = self._orig

    def run_live(self, obj, ctx=None):
        def fake(system, user):
            self.sent.append((system, user))
            return {"text": json.dumps(obj), "model": "f", "tokens_in": 0, "tokens_out": 0}
        classroom.call_model = fake
        c = {"doan": CODE, "check_mo": True, "cau_kiem_tra": SEG.get("cau_kiem_tra", "q")}
        c.update(ctx or {})
        return classroom.live_comments(c)

    def test_nudge_context_reaches_model(self):
        r = self.run_live({"dong": [{"ai": "linh", "loi": "Câu hỏi hỏi sửa ở đâu: nhớ raw là bản gốc, parser mới là chỗ biến raw thành clean."}]})
        self.assertEqual(len(r), 1)
        self.assertIn("cau_kiem_tra_dang_mo", self.sent[0][1])
        self.assertIn("Socratic", self.sent[0][0])

    def test_leaking_nudge_dropped(self):
        r = self.run_live({"dong": [{"ai": "an", "loi": SEG["dap_an"][:130]}, {"ai": "chi", "loi": "Thử nhớ lại parser nằm ở bước nào giữa raw và clean nhé"}]})
        self.assertEqual([x["ai"] for x in r], ["chi"])

    def test_explanation_up_to_140(self):
        r = self.run_live({"dong": [{"ai": "chi", "loi": "raw " + "x" * 136}, {"ai": "khoa", "loi": "y" * 141}]})
        self.assertEqual([x["ai"] for x in r], ["chi"])

class TestDedupe(TestNudge):
    pass


if __name__ == "__main__":
    unittest.main()
