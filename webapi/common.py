"""Dùng chung cho các hàm Vercel (để ngoài api/ nên Vercel không biến thành endpoint; được đưa vào hàm qua includeFiles).

Cổng mật khẩu: biến môi trường APP_PASSWORD. Trình duyệt gửi header x-app-token = sha256("vinyl:" + mật khẩu)
(lấy từ /api/login). Thiếu / sai → 401, không gọi model. Không đặt APP_PASSWORD → báo lỗi, không mở cửa.
"""
import hashlib
import hmac
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
for p in (os.path.join(ROOT, "codebase"), os.path.join(ROOT, "ui")):
    if p not in sys.path:
        sys.path.insert(0, p)


def token_for(password: str) -> str:
    return hashlib.sha256(("vinyl:" + password).encode("utf-8")).hexdigest()


def authorized(h) -> bool:
    pw = os.environ.get("APP_PASSWORD", "")
    if not pw:
        return False
    return hmac.compare_digest(h.headers.get("x-app-token", ""), token_for(pw))


def send(h, obj, code=200):
    b = json.dumps(obj, ensure_ascii=False).encode("utf-8")
    h.send_response(code)
    h.send_header("Content-Type", "application/json; charset=utf-8")
    h.send_header("Cache-Control", "no-store")
    h.send_header("Content-Length", str(len(b)))
    h.end_headers()
    h.wfile.write(b)


def body(h) -> dict:
    n = int(h.headers.get("Content-Length") or 0)
    return json.loads(h.rfile.read(n).decode("utf-8") or "{}") if n else {}


def guard(h) -> bool:
    """True = được đi tiếp. False = đã trả 401."""
    if authorized(h):
        return True
    send(h, {"error": "cần mật khẩu"}, 401)
    return False
