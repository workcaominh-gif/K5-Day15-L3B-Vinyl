"""Bình luận livestream từ 1 ảnh nhỏ của phòng học (người học tự bật, opt-in). Ảnh không được log, không lưu."""
import json
import re

from agent import PII
from ai import API_KEY, MODEL_NAME, URL_CLAUDE, post_json

AI_IDS = ("an", "binh", "chi", "khoa", "linh", "tu", "mai")

SYSTEM = """Bạn viết 2-3 bình luận livestream ngắn, vui, thân thiện bằng tiếng Việt của các bạn cùng lớp, \
dựa trên ẢNH phòng học của người học (đồ vật xung quanh, ánh sáng, cây cảnh, ly cà phê, bàn gọn/bừa, \
và tâm trạng/biểu cảm nhìn thấy như cười, mệt). Nếu hợp thì gắn với bài đang học.
Các bạn: an (hay hỏi), binh (hay đùa), chi (ghi chép kỹ), khoa (hỏi ví dụ thực tế), linh (hay động viên), \
tu (hỏi ngớ ngẩn vui), mai (tóm tắt bằng emoji).
TUYỆT ĐỐI KHÔNG: chấm điểm/nhận xét ngoại hình hay độ hấp dẫn; đoán tuổi, giới tính, dân tộc, danh tính, \
sức khoẻ; đọc tài liệu, màn hình hay chữ nhìn thấy trong phòng (nếu thấy màn hình có thông tin riêng tư thì bỏ qua); \
nhắc đến khuôn mặt người khác. Mỗi lời tối đa 100 ký tự, không số điện thoại/email.
Chỉ trả JSON thuần: [{"ai": "<id>", "loi": "<lời>"}]"""


def _parse(text: str) -> list:
    m = re.search(r"\[.*\]", text, re.S)
    d = json.loads(m.group(0) if m else text)
    out = []
    for it in d if isinstance(d, list) else []:
        try:
            ai, loi = it.get("ai"), str(it.get("loi", "")).strip()
        except AttributeError:
            continue
        if ai in AI_IDS and 0 < len(loi) <= 100 and not PII.search(loi):
            out.append({"ai": ai, "loi": loi})
    return out[:3]


def look_comments(image_b64: str, ctx: dict) -> list:
    try:
        ctx = ctx or {}
        data = image_b64.split(",", 1)[1] if image_b64.startswith("data:") else image_b64
        txt = "Đoạn bài đang học: %s\nCâu đang nói: %s" % (
            str(ctx.get("tieu_de", ctx.get("title", "")))[:200], str(ctx.get("cau", ctx.get("sentence", "")))[:300])
        resp = post_json(URL_CLAUDE, {"x-api-key": API_KEY, "anthropic-version": "2023-06-01"},
                         {"model": MODEL_NAME, "max_tokens": 400, "system": SYSTEM,
                          "output_config": {"effort": "low"},
                          "messages": [{"role": "user", "content": [
                              {"type": "image", "source": {"type": "base64", "media_type": "image/jpeg", "data": data}},
                              {"type": "text", "text": txt}]}]})
        if resp.get("stop_reason") == "refusal":
            return []
        text = "".join(b.get("text", "") for b in resp.get("content", []) if b.get("type") == "text")
        return _parse(text)
    except Exception:
        return []
