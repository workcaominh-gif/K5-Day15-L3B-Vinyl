"""Tests cho hanh_dong (thầy chuyển slide + tô sáng) của answer_question — không gọi mạng."""
import json
import os
import sys
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "codebase"))

import classroom  # noqa: E402
import research  # noqa: E402

SEGS = classroom.LESSON["segments"]
CODES = list(SEGS)
A, B = CODES[0], CODES[-1]
LINES_B = classroom.seg_lines(SEGS[B])
PHRASE = " ".join(LINES_B[1].split()[:3])


class TestActions(unittest.TestCase):
    def setUp(self):
        self._orig, self._web = classroom.call_model, research.web_refs
        research.web_refs = lambda *a, **k: {"links": [], "anh": None}
        self.sent = []

    def tearDown(self):
        classroom.call_model, research.web_refs = self._orig, self._web

    def use(self, act):
        def f(system, user):
            self.sent.append(user)
            return {"text": json.dumps({"tra_loi": "Đây là giải thích.", "co_trong_bai": True, "nguon": [B], "hanh_dong": act}),
                    "model": "fake", "tokens_in": 0, "tokens_out": 0}
        classroom.call_model = f

    def ask(self):
        return classroom.answer_question(A, "câu hỏi về phần khác")

    def test_valid_action_passes(self):
        self.use({"doan": B, "to_sang": PHRASE, "dong": 1})
        self.assertEqual(self.ask()["hanh_dong"], {"doan": B, "to_sang": PHRASE, "dong": 1})

    def test_prompt_has_all_segments(self):
        self.use(None)
        self.ask()
        data = json.loads(self.sent[0])
        self.assertEqual([x["ma"] for x in data["danh_sach_doan"]], CODES)

    def test_unknown_segment_dropped(self):
        self.use({"doan": "x-999", "to_sang": PHRASE, "dong": 1})
        self.assertNotIn("hanh_dong", self.ask())

    def test_phrase_not_in_segment_dropped(self):
        self.use({"doan": B, "to_sang": "cụm này không hề có trong bài", "dong": 1})
        self.assertNotIn("hanh_dong", self.ask())

    def test_wrong_line_inferred(self):
        self.use({"doan": B, "to_sang": PHRASE, "dong": 99})
        self.assertEqual(self.ask()["hanh_dong"]["dong"], 1)

    def test_too_long_phrase_truncated(self):
        self.use({"doan": B, "to_sang": " ".join(LINES_B[1].split()[:9]), "dong": 1})
        self.assertEqual(self.ask()["hanh_dong"]["to_sang"], " ".join(LINES_B[1].split()[:8]))

    def test_backward_compatible(self):
        self.use(None)
        r = self.ask()
        self.assertEqual(r["tra_loi"], "Đây là giải thích.")
        self.assertNotIn("hanh_dong", r)

    def test_non_dict_dropped(self):
        self.use("bậy")
        self.assertNotIn("hanh_dong", self.ask())


if __name__ == "__main__":
    unittest.main()
