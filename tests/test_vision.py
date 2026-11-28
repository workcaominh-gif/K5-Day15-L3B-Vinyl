"""Test codebase/vision.py — không gọi mạng (post_json được thay bằng hàm giả).
Chạy: python -m unittest tests.test_vision -v"""
import json
import os
import sys
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "codebase"))

import vision  # noqa: E402


def reply(items):
    return {"content": [{"type": "text", "text": json.dumps(items, ensure_ascii=False)}]}


class T(unittest.TestCase):
    def run_with(self, fn):
        old = vision.post_json
        vision.post_json = fn
        try:
            return vision.look_comments("QUJD", {"tieu_de": "x", "cau": "y"})
        finally:
            vision.post_json = old

    def test_valid(self):
        r = self.run_with(lambda *a, **k: reply([{"ai": "an", "loi": "Cây xanh đẹp quá!"}, {"ai": "mai", "loi": "☕📚"}]))
        self.assertEqual([c["ai"] for c in r], ["an", "mai"])

    def test_invalid_dropped(self):
        r = self.run_with(lambda *a, **k: reply([
            {"ai": "zzz", "loi": "ok"}, {"ai": "an", "loi": "x" * 101},
            {"ai": "binh", "loi": "gọi 0912345678 nhé"}, {"ai": "linh", "loi": "Cố lên!"}]))
        self.assertEqual(r, [{"ai": "linh", "loi": "Cố lên!"}])

    def test_exception(self):
        def boom(*a, **k):
            raise RuntimeError("net")
        self.assertEqual(self.run_with(boom), [])

    def test_image_block_sent(self):
        seen = {}
        def fake(url, h, body, **k):
            seen.update(body)
            return reply([])
        self.run_with(fake)
        self.assertEqual(seen["messages"][0]["content"][0]["type"], "image")


if __name__ == "__main__":
    unittest.main()
