"""Tests cho lịch sử học viên (learner_state) — không gọi mạng: call_model được thay bằng hàm giả.

Chạy: python -m unittest tests.test_history -v
"""
import json
import os
import sys
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "codebase"))

import agent  # noqa: E402
import tools  # noqa: E402

KC_C3 = tools.get_segment("d06-c3")["kc_code"]


class FakeModel:
    """Ghi lại ngữ cảnh gửi cho model; trả output hỏng để buộc rơi về luật dự phòng (kiểm ngưỡng code)."""

    def __init__(self, text="không phải json"):
        self.text, self.calls = text, []

    def __call__(self, system, user):
        self.calls.append(json.loads(user))
        return {"text": self.text, "model": "fake", "tokens_in": 0, "tokens_out": 0}


class TestHistory(unittest.TestCase):
    def setUp(self):
        self._orig = agent.call_model
        self._profiles = tools._PROFILES
        tools._PROFILES = {"L9999": {"kc_yeu": [KC_C3], "ti_le_dap": 0.0, "so_bai": 4}}
        self.fake = FakeModel()
        agent.call_model = self.fake

    def tearDown(self):
        agent.call_model = self._orig
        tools._PROFILES = self._profiles

    def run_case(self, extra):
        base = "doan=d06-c3; vua_sai=khong; im_lang_giay=35; nhin_man_hinh=co; roi_tab=khong; dang_go=khong; xen_truoc_giay=300; nhan="
        return agent.answer(base + ("; " + extra if extra else ""))["output"]

    def test_no_history_same_context_as_before(self):
        self.run_case("")
        ctx = self.fake.calls[-1]
        self.assertNotIn("lich_su_hoc_vien", ctx)
        self.assertFalse(any(k in ctx["trang_thai_hoc_vien"] for k in ("hv", "kc_yeu", "ti_le_dap_hs", "so_phien")))

    def test_no_history_35s_no_interjection(self):
        out = self.run_case("")
        self.assertTrue(out.startswith("xen=khong"), out)

    def test_weak_kc_from_browser_lowers_threshold(self):
        out = self.run_case("kc_yeu=" + KC_C3 + "; so_phien=2")
        self.assertTrue(out.startswith("xen=co; ai=an; kieu=hoi_kiem_tra"), out)
        self.assertTrue(self.fake.calls[-1]["lich_su_hoc_vien"]["y_doan_nay_la_y_yeu"])

    def test_weak_kc_from_btc_profile(self):
        out = self.run_case("hv=L9999")
        self.assertIn("kieu=hoi_kiem_tra", out)
        hs = self.fake.calls[-1]["lich_su_hoc_vien"]
        self.assertTrue(hs["y_doan_nay_la_y_yeu"])
        self.assertEqual(hs["so_bai_da_hoc"], 4)

    def test_history_of_other_kc_does_not_trigger(self):
        out = self.run_case("kc_yeu=some_other_kc; so_phien=1")
        self.assertTrue(out.startswith("xen=khong"), out)
        self.assertFalse(self.fake.calls[-1]["lich_su_hoc_vien"]["y_doan_nay_la_y_yeu"])

    def test_learner_state_rejects_junk(self):
        st = tools.read_state("doan=d06-c3; hv=L00;DROP; kc_yeu=<script>,ok_kc_code; ti_le_dap_hs=9")
        hs = tools.learner_state(st)
        self.assertEqual(hs["kc_yeu"], ["ok_kc_code"])
        self.assertEqual(hs["ti_le_dap_loi_xen"], 1.0)

    def test_guards_still_win_over_history(self):
        out = self.run_case("kc_yeu=" + KC_C3).replace("dang_go=khong", "")
        out2 = agent.answer("doan=d06-c3; dang_go=co; im_lang_giay=200; kc_yeu=" + KC_C3)["output"]
        self.assertIn("cach: chan", out2)


if __name__ == "__main__":
    unittest.main()
