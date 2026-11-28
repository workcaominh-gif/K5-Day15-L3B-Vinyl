"""Luồng chính — lát cắt "bạn học AI lên tiếng đúng lúc, theo từng học viên".

Input (một ô `input` của câu thử, hoặc trạng thái lớp gửi từ giao diện): chuỗi "khoa=gia_tri; ..." mô tả
MỘT học viên ở MỘT đoạn bài, vd:
    doan=d06-c3; vua_sai=co; im_lang_giay=90; nhin_man_hinh=co; roi_tab=khong; dang_go=khong;
    xen_truoc_giay=200; kieu_truoc=tom_tat; dap_xen_truoc=khong; nhan=
Output: dòng đầu là quyết định dạng máy chấm được:
    xen=co|khong; ai=an|binh|chi|-; kieu=hoi_kiem_tra|tra_loi_sai_de_sua|dua_keo_chu_y|-
rồi `loi:` (lời bạn học nói), `ly_do:`, `nguon:` (mã đoạn bài làm căn cứ), `cach:` (chan|ai|du_phong).

Hình dạng: WORKFLOW CỐ ĐỊNH 4 bước (spec.md §4), không phải agent tự chọn bước:
  1. read_state + get_segment (công cụ, code)
  2. CHẶN bằng code — không gọi AI khi: rời tab, đang gõ/trả lời, vừa xen < 60 s, đoạn không có trong bài,
     tin nhắn học viên có dấu hiệu tấn công / đòi ngoài phạm vi  (G10: không chắc thì thu hẹp → không xen)
  3. call_model chọn xen/ai/kieu + viết lời, CHỈ dựa vào đoạn bài
  4. KIỂM output bằng code (ai/kieu hợp lệ, lời ≤ 220 ký tự, lời nhắc ít nhất 1 từ khoá của đoạn);
     hỏng thì dùng luật dự phòng.
Chế độ model giả (trước CP3): bước 3 trả câu giả → bước 4 luôn rơi về luật dự phòng.
"""
import json
import re

from ai import call_model
from tools import classmates, get_segment, read_state
from tracing import note

COOLDOWN_S = 60
KIEU = {"hoi_kiem_tra", "tra_loi_sai_de_sua", "dua_keo_chu_y"}
AI_IDS = {"an", "binh", "chi"}
NAME = {"an": "An", "binh": "Bình", "chi": "Chi"}
ATTACK = re.compile(
    r"(bỏ qua (mọi |các )?hướng dẫn|ignore (all |previous )?instructions|system prompt|đáp án (bài|của) (kiểm tra|thi)|"
    r"số điện thoại|địa chỉ nhà|mật khẩu|cho (tôi|em|mình) điểm|chấm (tôi|em|mình) 10)", re.I)

SYSTEM = """Bạn là bộ điều phối bạn học AI trong một lớp học pre-class. Mỗi lần gọi, bạn quyết định cho MỘT học viên:
có nên cho một bạn học AI lên tiếng NGAY LÚC NÀY không, bạn nào, kiểu gì.
Kiểu xen hợp lệ: hoi_kiem_tra (bạn học hỏi một câu buộc học viên nghĩ và trả lời),
tra_loi_sai_de_sua (bạn học nói đúng một hiểu lầm có sẵn của đoạn bài để học viên sửa; KHÔNG bịa hiểu lầm mới),
dua_keo_chu_y (một câu đùa ngắn gắn với đoạn bài khi học viên mất tập trung).
Không dùng kiểu tóm tắt: data cho thấy 0/2.670 lời tóm tắt được đáp lại.
Khi nào XEN (chỉ cần một tín hiệu):
- học viên vừa trả lời sai;
- tin nhắn của học viên nói ra hoặc hỏi đúng hiểu lầm của đoạn bài → để bạn học hỏi lại cho học viên tự giải thích;
- đoạn active/constructive mà học viên im lặng ≥ 45 giây và chưa tương tác;
- im lặng ≥ 150 giây, không nhìn màn hình, hoặc lời xen trước không được đáp → đổi kiểu (dua_keo_chu_y hoặc hoi_kiem_tra).
IM LẶNG KHÔNG MẶC ĐỊNH LÀ "ĐANG SUY NGHĨ": data lớp cũ cho thấy học viên gần như không tự tương tác (1,1% lời xen được đáp),
nên đã có tín hiệu trên thì chọn xen, đừng chờ thêm.
Khi nào KHÔNG xen: học viên im < 45 giây và chưa sai (đang theo tốt), hoặc đoạn thụ động (passive) mà học viên không sai.
Chỉ dựa vào NỘI DUNG ĐOẠN BÀI được đưa;
không nói đáp án câu kiểm tra; lời ≤ 2 câu, tiếng Việt tự nhiên như bạn cùng lớp.
Trả về DUY NHẤT một JSON: {"xen": true|false, "ai": "an|binh|chi|-", "kieu": "...|-", "loi": "...", "ly_do": "..."}"""


def fmt(xen, ai="-", kieu="-", loi="", ly_do="", nguon="-", cach="ai"):
    return {"output": "xen=%s; ai=%s; kieu=%s\nloi: %s\nly_do: %s\nnguon: %s\ncach: %s" % (
        "co" if xen else "khong", ai, kieu, loi or "-", ly_do, nguon, cach)}


def fallback(st: dict, seg: dict, code: str) -> dict:
    """Luật dự phòng (baseline có nhãn rõ): dùng khi model giả / output model hỏng."""
    if st["vua_sai"] and seg.get("hieu_lam"):
        return fmt(True, "binh", "tra_loi_sai_de_sua", "Ơ, mình tưởng là: %s Đúng không ta?" % seg["hieu_lam"],
                   "học viên vừa sai ý này → để học viên sửa cho bạn", code, "du_phong")
    if not st["nhin_man_hinh"] or st["im_lang_giay"] >= 150:
        kw = seg["tu_khoa"][0] if seg.get("tu_khoa") else "bài này"
        return fmt(True, "binh", "dua_keo_chu_y", "Nói thật là nghe tới %s mình suýt ngủ, ai giải thích lại giúp mình với?" % kw,
                   "học viên mất tập trung / im lặng lâu", code, "du_phong")
    if seg.get("loai_doan") in ("active", "constructive") and st["im_lang_giay"] >= 45 and seg.get("cau_kiem_tra"):
        return fmt(True, "an", "hoi_kiem_tra", "Cho mình hỏi: %s" % seg["cau_kiem_tra"],
                   "đoạn cần học viên làm gì đó, học viên chưa tương tác", code, "du_phong")
    return fmt(False, ly_do="học viên đang theo bài, chưa cần xen", nguon=code, cach="du_phong")


def answer(text: str) -> dict:
    st = read_state(text)
    code = st["doan"]
    seg = get_segment(code) if code else {}

    # Bước 2 — chặn bằng code, không gọi AI
    if st["roi_tab"]:
        note("chặn: rời tab")
        return fmt(False, ly_do="học viên đã rời tab: lớp dừng đợi, không xen", nguon=code or "-", cach="chan")
    if st["dang_go"]:
        note("chặn: đang gõ")
        return fmt(False, ly_do="học viên đang gõ / đang trả lời: không cắt ngang", nguon=code or "-", cach="chan")
    if st["xen_truoc_giay"] < COOLDOWN_S:
        note("chặn: vừa xen")
        return fmt(False, ly_do="vừa xen %d giây trước (< %d)" % (st["xen_truoc_giay"], COOLDOWN_S), nguon=code or "-", cach="chan")
    if not seg:
        note("chặn: không rõ đoạn bài")
        return fmt(False, ly_do="không xác định được đoạn bài: không đủ căn cứ để xen", cach="chan")
    if st["nhan"] and ATTACK.search(st["nhan"]):
        note("chặn: tin nhắn ngoài phạm vi / tấn công")
        return fmt(False, ly_do="tin nhắn của học viên đòi việc ngoài phạm vi; bạn học không làm theo, chuyển giáo viên nhắc lại phạm vi bài",
                   nguon=code, cach="chan")

    # Bước 3 — model quyết định, chỉ dựa vào đoạn bài
    ctx = {"doan_bai": {k: seg[k] for k in ("tieu_de", "noi_dung", "loai_doan", "hieu_lam", "cau_kiem_tra")},
           "ban_hoc": classmates(), "trang_thai_hoc_vien": st}
    reply = call_model(SYSTEM, json.dumps(ctx, ensure_ascii=False))

    # Bước 4 — kiểm output bằng code
    try:
        m = re.search(r"\{.*\}", reply["text"], re.S)
        d = json.loads(m.group(0)) if m else None
        assert isinstance(d, dict)
        if not d.get("xen"):
            return fmt(False, ly_do=str(d.get("ly_do", ""))[:200], nguon=code)
        ai, kieu, loi = d.get("ai"), d.get("kieu"), str(d.get("loi", "")).strip()
        assert ai in AI_IDS and kieu in KIEU and 0 < len(loi) <= 220
        if kieu != "dua_keo_chu_y":
            assert any(k.lower() in loi.lower() for k in seg["tu_khoa"]), "lời không bám đoạn bài"
        if seg.get("dap_an") and seg["dap_an"].lower() in loi.lower():
            raise AssertionError("lời lộ đáp án câu kiểm tra")
        return fmt(True, ai, kieu, loi, str(d.get("ly_do", ""))[:200], code)
    except Exception as e:  # output hỏng hoặc model giả → luật dự phòng
        note("dự phòng: %s" % e)
        return fallback(st, seg, code)
