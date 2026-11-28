"""Dùng chung cho các hàm Vercel (để ngoài api/ nên Vercel không biến thành endpoint; được đưa vào hàm qua includeFiles).

Cổng mật khẩu: biến môi trường APP_PASSWORD. Trình duyệt gửi header x-app-token = sha256("vinyl:" + mật khẩu)
(lấy từ /api/login). Thiếu / sai → 401, không gọi model. Không đặt APP_PASSWORD → báo lỗi, không mở cửa.
"""
import hashlib
import hmac
import json
import os
import sys
import threading
import time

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


def send(h, obj, code=200, headers=None):
    b = json.dumps(obj, ensure_ascii=False).encode("utf-8")
    h.send_response(code)
    h.send_header("Content-Type", "application/json; charset=utf-8")
    h.send_header("Cache-Control", "no-store")
    h.send_header("Content-Length", str(len(b)))
    for k, v in (headers or {}).items():
        h.send_header(k, str(v))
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


# ---------------------------------------------------------------------------
# Chặn chi phí (mẫu Day 14: 401 / 429 / 402) — dùng cho endpoint GỌI MODEL (api/decide.py, api/check.py).
# LƯU Ý TRUNG THỰC: hàm Vercel không có trạng thái và có thể chạy nhiều bản (instance) song song, nên bộ đếm
# dưới đây nằm trong RAM của TỪNG instance — chỉ là "best-effort theo instance", KHÔNG phải giới hạn toàn cục.
# Cold start là đếm lại từ 0. Muốn giới hạn thật thì cần kho chung (Redis/KV) — chưa làm.
# Thứ tự: 401 (mật khẩu) → 429 (quá tốc độ, kèm Retry-After) → 402 (hết ngân sách ngày, env DAILY_CALL_CAP, mặc định 3000).
# ---------------------------------------------------------------------------
RATE_LIMIT = 20       # số lần gọi model tối đa
RATE_WINDOW_S = 60    # trong cửa sổ trượt này, theo (x-app-token + IP khách)
_lock = threading.Lock()
_hits = {}            # key -> [thời điểm các lần gọi]
_daily = {"day": None, "n": 0}


def _reset_limits():
    """Cho test: xoá bộ đếm."""
    with _lock:
        _hits.clear()
        _daily.update(day=None, n=0)


def _client_key(h) -> str:
    ip = (h.headers.get("x-forwarded-for", "") or "").split(",")[0].strip()
    if not ip:
        ca = getattr(h, "client_address", None)
        ip = ca[0] if ca else "?"
    return h.headers.get("x-app-token", "") + "|" + ip


def check_limits(h, now=None):
    """Trả (None, None, None) nếu được đi tiếp, hoặc (mã, dict_phản_hồi, header). Có tác dụng phụ: ghi 1 lượt gọi."""
    now = time.time() if now is None else now
    day = time.strftime("%Y-%m-%d", time.gmtime(now))
    try:
        cap = int(os.environ.get("DAILY_CALL_CAP", "3000"))
    except ValueError:
        cap = 3000
    key = _client_key(h)
    with _lock:
        if _daily["day"] != day:
            _daily.update(day=day, n=0)
        recent = [t for t in _hits.get(key, []) if now - t < RATE_WINDOW_S]
        if len(recent) >= RATE_LIMIT:
            _hits[key] = recent
            wait = max(1, int(RATE_WINDOW_S - (now - recent[0])) + 1)
            return 429, {"error": "quá nhiều lượt, thử lại sau %d giây" % wait}, {"Retry-After": wait}
        if _daily["n"] >= cap:
            _hits[key] = recent
            return 402, {"error": "hết ngân sách ngày"}, {}
        recent.append(now)
        _hits[key] = recent
        _daily["n"] += 1
        if len(_hits) > 2000:  # dọn khoá cũ để RAM không phình
            for k in [k for k, v in _hits.items() if not v or now - v[-1] >= RATE_WINDOW_S]:
                del _hits[k]
    return None, None, None


def model_guard(h) -> bool:
    """Cổng cho endpoint gọi model: mật khẩu (401) rồi tốc độ (429) rồi ngân sách ngày (402). True = đi tiếp."""
    if not guard(h):
        return False
    code, obj, hdr = check_limits(h)
    if code:
        send(h, obj, code, hdr)
        return False
    return True
