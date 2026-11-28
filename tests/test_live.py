"""answer_live: model lỗi → luật dự phòng (bản chạy thật); answer() vẫn ném lỗi để bộ câu thử thấy. Không gọi mạng.

Chạy: python -m unittest tests.test_live -v
"""
import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "codebase"))
import agent  # noqa: E402

BASE = "doan=d06-c3; im_lang_giay=20; nhin_man_hinh=co; roi_tab=khong; dang_go=khong; xen_truoc_giay=600; nhan="


def boom(*_):
    raise RuntimeError("HTTP 529 overloaded")


class TestLive(unittest.TestCase):
    def setUp(self):
        self._orig, agent.call_model = agent.call_model, boom

    def tearDown(self):
        agent.call_model = self._orig

    def test_model_down_uses_fallback(self):
        out = agent.answer_live(BASE + "; vua_sai=co")["output"]
        self.assertIn("cach: du_phong", out)
        self.assertIn("kieu=tra_loi_sai_de_sua", out)
        self.assertIn("model không trả lời được", out)

    def test_guards_unchanged_when_model_down(self):
        self.assertIn("cach: chan", agent.answer_live(BASE + "; dang_go=co")["output"])

    def test_eval_path_still_raises(self):
        with self.assertRaises(RuntimeError):
            agent.answer(BASE)


if __name__ == "__main__":
    unittest.main()
