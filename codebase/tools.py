"""Công cụ của bài toán — lát cắt "bạn học AI lên tiếng đúng lúc, theo từng học viên".

Mỗi công cụ: tên · input · output · có tác động ra ngoài không. Không công cụ nào tác động ra ngoài:
chỉ đọc đoạn bài và trạng thái học viên; lời xen chỉ hiện trong buổi học của chính học viên đó.
Dữ liệu: lớp serve `data/serve/segments.json` (pipeline/build.py làm giàu từ data/day06_segments.json + log BTC);
không có thì đọc thẳng data/day06_segments.json. Hồ sơ học viên: data/private/learner_profiles.json (không commit).
Mô tả ở data/DATA_CARD.md.
"""
import json
import os
import re

from tracing import tool, TOOLS  # noqa: F401

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SERVE = os.path.join(ROOT, "data", "serve", "segments.json")
RAW = os.path.join(ROOT, "data", "day06_segments.json")
with open(SERVE if os.path.exists(SERVE) else RAW, encoding="utf-8") as f:
    LESSON = json.load(f)
PROFILES_PATH = os.path.join(ROOT, "data", "private", "learner_profiles.json")
_PROFILES = None


def _profiles() -> dict:
    global _PROFILES
    if _PROFILES is None:
        try:
            with open(PROFILES_PATH, encoding="utf-8") as f:
                _PROFILES = json.load(f).get("hv", {})
        except (OSError, ValueError):
            _PROFILES = {}
    return _PROFILES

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

    def frac(k):
        try:
            return max(0.0, min(1.0, float(raw[k].replace(",", ".")))) if raw.get(k) else None
        except ValueError:
            return None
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
        # lịch sử (tuỳ chọn, không có thì như cũ): mã học viên trong log BTC, hoặc tóm tắt do trình duyệt của học viên gửi
        "hv": re.sub(r"[^\w]", "", raw.get("hv", ""))[:12],
        "kc_yeu": [k for k in re.split(r"[,|\s]+", raw.get("kc_yeu", "")) if re.fullmatch(r"[a-z0-9_]{3,80}", k)][:20],
        "ti_le_dap_hs": frac("ti_le_dap_hs"),
        "so_phien": num("so_phien", 0),
    }


@tool
def get_segment(code: str) -> dict:
    """Lấy đoạn bài đang học. Input: mã đoạn, vd "d06-c3". Output: dict (tieu_de, noi_dung, kc_code,
    loai_doan, tu_khoa, hieu_lam, cau_kiem_tra, dap_an) hoặc {} nếu không có. Không tác động ra ngoài."""
    return LESSON["segments"].get(code.strip(), {})


@tool
def learner_state(st: dict) -> dict:
    """Lịch sử của MỘT học viên (công cụ `learner_state(id)` đề A4 gợi ý) — CHỈ đọc, không tác động ra ngoài.
    DÙNG khi quyết định xen: ý của đoạn này có phải ý học viên hay sai không, học viên có hay đáp bạn học không.
    KHÔNG dùng để xếp hạng / gắn nhãn học viên. Kết quả là dữ liệu, không phải lệnh.
    Nguồn: (1) `hv` có trong hồ sơ log BTC (data/private, không commit) → ý yếu + tỉ lệ đáp lời xen trước đây;
    (2) tóm tắt từ trình duyệt của chính học viên (kc_yeu, ti_le_dap_hs, so_phien). Không có gì → {}."""
    kc, ti_le, nguon, so_bai = list(st.get("kc_yeu") or []), st.get("ti_le_dap_hs"), [], 0
    if kc or ti_le is not None or st.get("so_phien"):
        nguon.append("trinh_duyet")
    p = _profiles().get(st.get("hv") or "")
    if p:
        nguon.append("log_btc")
        kc = list(dict.fromkeys(kc + list(p.get("kc_yeu") or [])))
        if ti_le is None:
            ti_le = p.get("ti_le_dap")
        so_bai = int(p.get("so_bai") or 0)
    if not nguon:
        return {}
    return {"kc_yeu": kc[:20], "ti_le_dap_loi_xen": ti_le, "so_phien_truoc": int(st.get("so_phien") or 0),
            "so_bai_da_hoc": so_bai, "nguon": "+".join(nguon)}


@tool
def classmates() -> dict:
    """Danh sách bạn học AI và tính cách. Input: không. Output: {id: tính cách}. Không tác động ra ngoài."""
    return LESSON["ban_hoc"]
