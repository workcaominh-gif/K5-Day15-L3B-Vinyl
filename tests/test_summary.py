"""Tests tổng kết + gửi mail — không gọi mạng. Chạy: python -m unittest tests.test_summary -v"""
import json
import os
import sys
import unittest
from unittest import mock

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "codebase"))
sys.path.insert(0, os.path.join(ROOT, "ui"))

import mailer  # noqa: E402
import summary  # noqa: E402
import server_summary  # noqa: E402

PAYLOAD = {"notes": [{"doan": "d06-c1", "who": "an", "text": "Embedding là vector. Liên hệ a@b.com", "hoi": "embedding là gì? gọi 0912345678"}],
           "checks": [{"doan": "d06-c1", "cau": "Câu 1", "ket_qua": "sai"}], "flow": "flowchart TD\nA-->B"}
GOOD = {"tieu_de": "T", "tom_tat": ["a", "b", "c"], "khai_niem": [{"ten": "x", "giai_thich": "y"}], "cau_hoi_da_hoi": [], "can_on_lai": ["z"]}


def fake(text=None, boom=False):
    def f(system, user):
        if boom:
            raise RuntimeError("mạng")
        f.user = user
        return {"text": text}
    return f


class T(unittest.TestCase):
    def test_parsed(self):
        with mock.patch.object(summary, "call_model", fake("```json\n" + json.dumps(GOOD) + "\n```")):
            r = summary.make_summary(PAYLOAD)
        self.assertEqual(r["tom_tat"], ["a", "b", "c"])
        self.assertEqual(r["cau_kiem_tra"][0]["ket_qua"], "sai")
        self.assertEqual(r["mermaid"], PAYLOAD["flow"])

    def test_fallback(self):
        with mock.patch.object(summary, "call_model", fake(boom=True)):
            r = summary.make_summary(PAYLOAD)
        self.assertTrue(r["tom_tat"])
        self.assertEqual(r["can_on_lai"], ["d06-c1"])

    def test_bad_json_fallback(self):
        with mock.patch.object(summary, "call_model", fake("không phải json")):
            self.assertTrue(summary.make_summary(PAYLOAD)["tom_tat"])

    def test_pii(self):
        f = fake(json.dumps(GOOD))
        with mock.patch.object(summary, "call_model", f):
            summary.make_summary(PAYLOAD)
        self.assertNotIn("a@b.com", f.user)
        self.assertNotIn("0912345678", f.user)
        with mock.patch.object(summary, "call_model", fake(boom=True)):
            self.assertNotIn("a@b.com", json.dumps(summary.make_summary(PAYLOAD)))

    def test_no_key(self):
        with mock.patch.dict(os.environ, {}, clear=True):
            self.assertEqual(mailer.send_summary("x@y.com", GOOD), {"ok": False, "cach": "none"})

    def test_invalid_email(self):
        for bad in ["", "a", "a@b", "a@b.com,c@d.com", "a b@c.com", None, "<a@b.com>"]:
            r = mailer.send_summary(bad, GOOD)
            self.assertFalse(r["ok"], bad)
        self.assertEqual(server_summary.handle_email({"to": "x", "summary": GOOD})[0], 400)

    def test_resend_ok(self):
        class R:
            def __enter__(s): return s
            def __exit__(s, *a): return False
            def read(s): return b'{"id":"abc"}'
        with mock.patch.dict(os.environ, {"RESEND_API_KEY": "k"}), mock.patch.object(mailer.urllib.request, "urlopen", return_value=R()) as u:
            r = mailer.send_summary("x@y.com", GOOD)
        self.assertEqual((r["ok"], r["cach"]), (True, "resend"))
        self.assertEqual(u.call_args[0][0].get_header("Authorization"), "Bearer k")

    def test_email_limit(self):
        server_summary._sent.clear()
        with mock.patch.object(server_summary, "send_summary", return_value={"ok": True, "cach": "resend"}):
            codes = [server_summary.handle_email({"to": "x@y.com", "summary": GOOD}, "k")[0] for _ in range(4)]
        self.assertEqual(codes, [200, 200, 200, 429])


if __name__ == "__main__":
    unittest.main()
