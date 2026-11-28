"""Kênh bình luận: các bạn chỉ giải thích lần lượt từng dòng slide, rồi một lời so sánh. Không gọi mạng.

Chạy: python -m unittest tests.test_live_slide -v
"""
import json
import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "codebase"))
import classroom  # noqa: E402
import tools  # noqa: E402

CODE = "d06-c1"
SEG = tools.get_segment(CODE)
SLIDE = ["Raw giữ nguyên bản gốc, chỉ thêm mới, không ghi đè.", "Clean là bản đã parse, dedupe, chuẩn hoá.",
         "Serve là bản đã chunk và index cho agent truy hồi."]


class TestSlide(unittest.TestCase):
    def setUp(self):
        self._orig, self.calls = classroom.call_model, []

    def tearDown(self):
        classroom.call_model = self._orig

    def run_live(self, obj, slide=SLIDE, **extra):
        def fake(system, user):
            self.calls.append(json.loads(user))
            return {"text": json.dumps(obj), "model": "f", "tokens_in": 0, "tokens_out": 0}
        classroom.call_model = fake
        return classroom.live_comments({"doan": CODE, "dong_slide": slide, **extra})

    def test_ordered_explanations_then_compare(self):
        r = self.run_live({"dong": [
            {"ai": "khoa", "so": "so_sanh", "loi": "Raw là kho gốc, clean là đồ đã rửa, serve là món bày sẵn cho agent."},
            {"ai": "chi", "so": 2, "loi": "Clean giống rau đã nhặt và rửa sạch, bỏ lá trùng."},
            {"ai": "an", "so": 1, "loi": "Raw giống cuốn nhật ký gốc: chỉ viết thêm, không ai sửa chữ cũ."},
            {"ai": "mai", "so": 3, "loi": "Serve giống sách có mục lục, agent lật đúng trang thật nhanh."}]})
        self.assertEqual([x["ai"] for x in r], ["an", "chi", "mai", "khoa"])
        self.assertEqual([d["so"] for d in self.calls[-1]["dong_can_giai_thich"]], [1, 2, 3])

    def test_line_must_mention_its_own_term(self):
        r = self.run_live({"dong": [{"ai": "an", "so": 1, "loi": "Mục tiêu bài học giống danh sách đi chợ nhé mọi người."},
                                    {"ai": "khoa", "so": 2, "loi": "Raw giống hộp đồ chơi gốc, không ai được vẽ lên."}]})
        self.assertEqual(r, [])  # dòng 1 không nhắc raw; lời 2 nói raw chứ không phải clean

    def test_compare_needs_two_terms(self):
        r = self.run_live({"dong": [{"ai": "khoa", "so": "so_sanh", "loi": "Ba lớp này giống ba tầng của một ngôi nhà vậy đó."}]})
        self.assertEqual(r, [])

    def test_slide_without_terms_no_model_call(self):
        r = self.run_live({"dong": []}, slide=["Giới thiệu năm ý của bài Ngày 6 và cách học hôm nay."])
        self.assertEqual(r, [])
        self.assertEqual(self.calls, [])

    def test_leak_and_repeat_dropped(self):
        said = "Raw giống cuốn nhật ký gốc: chỉ viết thêm, không ai sửa chữ cũ."
        r = self.run_live({"dong": [{"ai": "an", "so": 1, "loi": said},
                                    {"ai": "tu", "so": 2, "loi": "Clean: " + SEG["dap_an"][:120]}]},
                          da_noi=[{"ai": "chi", "text": said}])
        self.assertEqual(r, [])


if __name__ == "__main__":
    unittest.main()


class TestNoSpill(unittest.TestCase):
    def test_hint_quoting_answer_line_dropped(self):
        ctx = {"dong_slide": SLIDE + ["Có lỗi thì sửa logic xử lý rồi chạy lại từ raw, không sửa tay ở clean hay serve."]}
        bad = "Dòng slide 4: 'Có lỗi thì sửa logic xử lý rồi chạy lại từ raw' nêu cách xử lý."
        ok = "Bảng phí mất do raw thiếu dữ liệu, hay do bước parse ở giữa làm rơi?"
        self.assertTrue(classroom._echoes_answer(bad, SEG, ctx))
        self.assertFalse(classroom._echoes_answer(ok, SEG, ctx))
