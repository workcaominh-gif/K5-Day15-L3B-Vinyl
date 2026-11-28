"""Helper cho ui/server.py: POST /api/summary, POST /api/email -> (status, dict). Không log địa chỉ/nội dung."""
import os
import sys
import time

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "codebase"))

from mailer import send_summary, valid_email  # noqa: E402
from summary import make_summary  # noqa: E402

MAX_EMAILS, WINDOW_S = 3, 3600
_sent = {}


def email_limited(key, now=None):
    """True nếu key đã gửi đủ MAX_EMAILS trong 1 giờ; nếu chưa thì ghi một lượt."""
    now = time.time() if now is None else now
    recent = [t for t in _sent.get(key, []) if now - t < WINDOW_S]
    if len(recent) >= MAX_EMAILS:
        _sent[key] = recent
        return True
    recent.append(now)
    _sent[key] = recent
    return False


def handle_summary(body):
    if not isinstance(body, dict):
        return 400, {"error": "dữ liệu sai"}
    return 200, make_summary(body)


def handle_email(body, key="local"):
    body = body if isinstance(body, dict) else {}
    to = (body.get("to") or "").strip() or os.environ.get("DIGEST_EMAIL", "")  # để trống → email mặc định
    if not valid_email(to):
        return 400, {"ok": False, "cach": "none", "loi": "email không hợp lệ"}
    if not isinstance(body.get("summary"), dict):
        return 400, {"ok": False, "cach": "none", "loi": "thiếu bản tổng kết"}
    if email_limited(key):
        return 429, {"ok": False, "cach": "none", "loi": "tối đa 3 email mỗi giờ"}
    return 200, send_summary(to, body["summary"])
