"""Tests tóm tắt bài mới hằng ngày — không gọi mạng. Chạy: python -m unittest tests.test_digest -v"""
import json
import os
import sys
import tempfile
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "codebase"))

import digest  # noqa: E402
import mailer  # noqa: E402


def mk(bai="Bài A", n=3, noi="nội dung"):
    return {"bai": bai, "segments": [{"code": "c%d" % i, "tieu_de": "Đoạn %d" % i, "noi_dung": noi, "tu_khoa": ["a", "b"]} for i in range(n)]}


def summ(lesson):
    return {"tieu_de": lesson["bai"], "tom_tat": ["x"], "mermaid": digest.lesson_flow_py(lesson)}


class T(unittest.TestCase):
    def test_fingerprint(self):
        self.assertEqual(digest.lesson_fingerprint(mk()), digest.lesson_fingerprint(mk()))
        self.assertNotEqual(digest.lesson_fingerprint(mk()), digest.lesson_fingerprint(mk(noi="khác")))
        self.assertNotEqual(digest.lesson_fingerprint(mk()), digest.lesson_fingerprint(mk(bai="B")))

    def test_flow_py(self):
        f = digest.lesson_flow_py(mk(n=4))
        self.assertTrue(f.startswith("flowchart TD"))
        for i in range(4):
            self.assertIn('D%d["%d. Đoạn %d"]' % (i, i + 1, i), f)
        self.assertEqual(f.count("Câu kiểm tra"), 3)
        self.assertNotIn('["5.', f)

    def test_run_sends_only_new_and_records_on_ok(self):
        st, sent = {}, []

        def send(to, s):
            sent.append((to, s["tieu_de"]))
            return {"ok": True}
        ls = lambda: [mk("A"), mk("B")]
        g, s = (lambda: st), (lambda x: st.update(x))
        r = digest.run_digest(ls, g, s, send, "x@y.com", summarize=summ)
        self.assertEqual((r["moi"], r["gui"], r["bo_qua"]), (2, ["A", "B"], 0))
        r = digest.run_digest(ls, g, s, send, "x@y.com", summarize=summ)
        self.assertEqual((r["moi"], r["gui"], r["bo_qua"]), (0, [], 2))
        self.assertEqual(len(sent), 2)
        r = digest.run_digest(lambda: [mk("A"), mk("C")], g, s, send, "x@y.com", summarize=summ)
        self.assertEqual((r["moi"], r["gui"], r["bo_qua"]), (1, ["C"], 1))

    def test_not_recorded_on_failure(self):
        st = {}
        r = digest.run_digest(lambda: [mk()], lambda: st, lambda x: st.update(x), lambda t, s: {"ok": False, "cach": "none"}, "x@y.com", summarize=summ)
        self.assertEqual(r["moi"], 1)
        self.assertEqual(r["gui"], [])
        self.assertEqual(st, {})

    def test_prelesson_fallback_and_model(self):
        def boom(a, b):
            raise RuntimeError("x")
        d = digest.prelesson_summary(mk(), model=boom)
        self.assertTrue(d["tom_tat"] and d["mermaid"].startswith("flowchart"))
        good = json.dumps({"tieu_de": "T", "tom_tat": ["a", "b", "c"], "khai_niem": [{"ten": "k", "giai_thich": "g"}], "cau_hoi_chuan_bi": ["q?"]})
        d = digest.prelesson_summary(mk(), model=lambda a, b: {"text": "```" + good + "```"})
        self.assertEqual(d["tieu_de"], "T")
        self.assertEqual(d["cau_hoi_chuan_bi"], ["q?"])

    def test_cron_auth(self):
        self.assertFalse(digest.cron_authorized("Bearer s", secret=""))
        self.assertFalse(digest.cron_authorized("", secret="s"))
        self.assertFalse(digest.cron_authorized("Bearer wrong", secret="s"))
        self.assertTrue(digest.cron_authorized("Bearer s", secret="s"))

    def test_discover_dir_dedup(self):
        with tempfile.TemporaryDirectory() as d:
            with open(os.path.join(d, "a.json"), "w", encoding="utf-8") as f:
                json.dump(mk("Mới"), f)
            with open(os.path.join(d, "b.json"), "w", encoding="utf-8") as f:
                json.dump(mk("Mới"), f)
            got = digest.discover_lessons(d, urls="", current={"segments": {"k": {"tieu_de": "t"}}})
            self.assertEqual([x["bai"] for x in got], ["Ngày 6 · Data engineering for agents", "Mới"])

    def test_file_state_roundtrip(self):
        with tempfile.TemporaryDirectory() as d:
            p = os.path.join(d, "s", "st.json")
            self.assertEqual(digest.file_state_get(p), {})
            digest.file_state_set({"sent": ["a"]}, p)
            self.assertEqual(digest.file_state_get(p), {"sent": ["a"]})

    def test_mailer_chart_image(self):
        h = mailer.render_html({"tieu_de": "T", "tom_tat": ["a"], "mermaid": "flowchart TD\nA-->B", "cau_hoi_chuan_bi": ["q"]})
        self.assertIn('src="cid:so-do"', h)  # ảnh PNG nhúng trong thư, không còn mã nguồn
        self.assertIn('alt="Sơ đồ buổi học"', h)
        self.assertNotIn("<pre", h)


if __name__ == "__main__":
    unittest.main()
