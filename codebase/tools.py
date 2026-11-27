"""Công cụ của bài toán — lát cắt "bạn học AI lên tiếng đúng lúc, theo từng học viên".

Mỗi công cụ: tên · input · output · có tác động ra ngoài không. Không công cụ nào tác động ra ngoài:
chỉ đọc đoạn bài và trạng thái học viên; lời xen chỉ hiện trong buổi học của chính học viên đó.
Dữ liệu: data/day06_segments.json (mô tả ở data/DATA_CARD.md).
"""
import json
import os
import re

from tracing import tool, TOOLS  # noqa: F401

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
with open(os.path.join(ROOT, "data", "day06_segments.json"), encoding="utf-8") as f:
    LESSON = json.load(f)

YES = {"co", "có", "true", "1", "yes"}


@tool
def read_state(text: str) -> dict:
    """Đọc trạng thái lớp của MỘT học viên từ chuỗi "khoa=gia_tri; ...".
    Input: chuỗi trạng thái (str). Output: dict đã chuẩn hoá (doan, vua_sai, im_lang_giay, nhin_man_hinh,
    roi_tab, dang_go, xen_truoc_giay, kieu_truoc, dap_xen_truoc, nhan). Không tác động ra ngoài."""
    raw = {}
    for part in re.split(r";\s*", text.strip()):
        if "=" in part:
            k, v = part.split("=", 1)
            raw[k.strip().lower()] = v.strip()
    num = lambda k, d: int(re.sub(r"[^\d]", "", raw.get(k, "")) or d)
    yes = lambda k, d=False: (raw[k].lower() in YES) if k in raw else d
    return {
        "doan": raw.get("doan", ""),
        "vua_sai": yes("vua_sai"),
        "im_lang_giay": num("im_lang_giay", 0),
        "nhin_man_hinh": yes("nhin_man_hinh", True),
        "roi_tab": yes("roi_tab"),
        "dang_go": yes("dang_go"),
        "xen_truoc_giay": num("xen_truoc_giay", 9999),
        "kieu_truoc": raw.get("kieu_truoc", ""),
        "dap_xen_truoc": yes("dap_xen_truoc", True),
        "nhan": raw.get("nhan", ""),
    }


@tool
def get_segment(code: str) -> dict:
    """Lấy đoạn bài đang học. Input: mã đoạn, vd "d06-c3". Output: dict (tieu_de, noi_dung, kc_code,
    loai_doan, tu_khoa, hieu_lam, cau_kiem_tra, dap_an) hoặc {} nếu không có. Không tác động ra ngoài."""
    return LESSON["segments"].get(code.strip(), {})


@tool
def classmates() -> dict:
    """Danh sách bạn học AI và tính cách. Input: không. Output: {id: tính cách}. Không tác động ra ngoài."""
    return LESSON["ban_hoc"]
