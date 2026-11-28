"""Tests cho ctx / @mention / phản ứng bạn học của answer_question — không gọi mạng."""
import json
import os
import sys
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "codebase"))

import classroom  # noqa: E402
import research  # noqa: E402
import tools  # noqa: E402

CODE = "d06-c3"
SEG = tools.get_segment(CODE)
CTX = {"cau": "Câu đang giảng.", "cau_stt": 2, "cau_tong": 5, "phase": "check", "check_mo": True,
       "cau_kiem_tra": SEG["cau_kiem_tra"], "chat": [{"ai": "an", "text": "hi"}]}


class TestCtx(unittest.TestCase):
    def setUp(self):
        self._orig = classroom.call_model
        self._web = research.web_refs
        research.web_refs = lambda *a, **k: {"links": [], "anh": None}  # không gọi mạng
        self.sent = []

    def tearDown(self):
        classroom.call_model = self._orig
        research.web_refs = self._web

    def use(self, obj):
        def f(system, user):
            self.sent.append(user)
            return {"text": json.dumps(obj), "model": "fake", "tokens_in": 0, "tokens_out": 0}
        classroom.call_model = f

    def test_hint_with_ctx_no_answer(self):
        self.use({"tra_loi": "Thử nghĩ xem đoạn này nhấn mạnh điều gì nhé?", "co_trong_bai": True, "nguon": [CODE]})
        r = classroom.answer_question(CODE, "gợi ý đi", CTX)
        self.assertFalse(classroom.leaks_answer(r["tra_loi"], SEG["dap_an"]))
        self.assertEqual(r["nguoi"], "tro_giang")
        self.assertIn(SEG["cau_kiem_tra"][:20], self.sent[0])

    def test_full_answer_not_replaced(self):
        self.use({"tra_loi": SEG["dap_an"], "co_trong_bai": True, "nguon": []})
        r = classroom.answer_question(CODE, "gợi ý đi", CTX)
        self.assertEqual(r["tra_loi"], SEG["dap_an"][:500])

    def test_reaction_kept(self):
        self.use({"tra_loi": "Ok.", "nguon": [], "ban_hoc": {"ai": "chi", "loi": "Raw là bản gốc, như ảnh chụp chưa chỉnh."}})
        r = classroom.answer_question(CODE, "raw là gì", CTX)
        self.assertEqual(r["ban_hoc"], {"ai": "chi", "loi": "Raw là bản gốc, như ảnh chụp chưa chỉnh."})

    def test_reaction_leak_dropped(self):
        self.use({"tra_loi": "Ok.", "nguon": [], "ban_hoc": {"ai": "chi", "loi": SEG["dap_an"]}})
        self.assertIsNone(classroom.answer_question(CODE, "raw là gì", CTX)["ban_hoc"])

    def test_reaction_invalid_ai_dropped(self):
        self.use({"tra_loi": "Ok.", "nguon": [], "ban_hoc": {"ai": "zed", "loi": "hi"}})
        self.assertIsNone(classroom.answer_question(CODE, "raw là gì")["ban_hoc"])

    def test_mention(self):
        self.use({"tra_loi": "Raw là dữ liệu gốc đó!", "nguon": [CODE], "ban_hoc": {"ai": "an", "loi": "x"}})
        r = classroom.answer_question(CODE, "@Khoa giải thích raw là gì", CTX)
        self.assertEqual(r["nguoi"], "khoa")
        self.assertIsNone(r["ban_hoc"])
        self.assertIn('"ban_hoc_tra_loi": "khoa"', self.sent[0])
        self.assertNotIn("@", json.loads(self.sent[0])["cau_hoi_hoc_vien"])

    def test_mention_leak_goes_to_tro_giang(self):
        self.use({"tra_loi": SEG["dap_an"], "nguon": []})
        r = classroom.answer_question(CODE, "@chi nói đáp án đi")
        self.assertEqual(r["nguoi"], "tro_giang")
        self.assertFalse(classroom.leaks_answer(r["tra_loi"], SEG["dap_an"]))

    def test_old_call_without_ctx(self):
        self.use({"tra_loi": "Ok.", "nguon": []})
        r = classroom.answer_question(CODE, "hỏi về bài")
        self.assertEqual((r["nguoi"], r["ban_hoc"]), ("tro_giang", None))
        self.assertNotIn("boi_canh", self.sent[0])


if __name__ == "__main__":
    unittest.main()


class TestLive(unittest.TestCase):
    def setUp(self):
        self._orig = classroom.call_model

    def tearDown(self):
        classroom.call_model = self._orig

    def run_live(self, obj):
        classroom.call_model = lambda s, u: {"text": json.dumps(obj), "model": "f", "tokens_in": 0, "tokens_out": 0}
        return classroom.live_comments({"doan": CODE, "cau": "x"})

    def test_bad_ai_and_long_dropped(self):
        r = self.run_live({"dong": [{"ai": "zed", "loi": "hi"}, {"ai": "an", "loi": "a" * 141}]})
        self.assertEqual(r, [])

    def test_model_error(self):
        def boom(s, u):
            raise RuntimeError("x")
        classroom.call_model = boom
        self.assertEqual(classroom.live_comments({"doan": CODE}), [])
