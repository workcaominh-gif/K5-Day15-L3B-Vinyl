"""Kiểm data/day06_segments.json (kỹ thuật Day 6). Lỗi cứng -> exit 1; cảnh báo -> chỉ in.
Dùng: python scripts/verify_segments.py [đường_dẫn_json]"""
import json
import os
import re
import sys
import unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PATH = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "data", "day06_segments.json")
NEAR = 0.6  # ngưỡng trùng token (Jaccard) coi là "gần như giống"


def norm(s):
    s = unicodedata.normalize("NFD", str(s).lower())
    s = "".join(c for c in s if unicodedata.category(c) != "Mn").replace("đ", "d")
    return re.sub(r"\s+", " ", re.sub(r"[^\w\s,]", " ", s)).strip()


def toks(s):
    return set(re.findall(r"\w+", norm(s)))


def main():
    segs = json.load(open(PATH, encoding="utf-8"))["segments"]
    errors, warns = [], []
    for code, s in segs.items():
        if s.get("loai_doan") == "passive":
            print("[bỏ qua] %s (passive)" % code)
            continue
        for k in ("tu_khoa", "hieu_lam", "cau_kiem_tra", "dap_an"):
            if not s.get(k):
                errors.append("%s: thiếu %s" % (code, k))
        if len(s.get("tu_khoa") or []) < 3:
            errors.append("%s: tu_khoa < 3 (%d)" % (code, len(s.get("tu_khoa") or [])))
        nd, da, hl = norm(s.get("noi_dung", "")), norm(s.get("dap_an", "")), s.get("hieu_lam", "")
        if da and da in nd:
            errors.append("%s: dap_an nằm nguyên văn trong noi_dung (lộ đáp án)" % code)
        a, b = toks(hl), toks(da)
        if a and b:
            j = len(a & b) / len(a | b)
            if norm(hl) == da or j >= NEAR:
                errors.append("%s: hieu_lam ~ dap_an (Jaccard %.2f)" % (code, j))
            else:
                print("[ok] %s hieu_lam vs dap_an Jaccard %.2f" % (code, j))
        for kw in s.get("tu_khoa") or []:
            if norm(kw) not in nd:
                warns.append("%s: tu_khoa %r không xuất hiện trong noi_dung" % (code, kw))
            if len(norm(kw)) <= 2:
                warns.append("%s: tu_khoa %r quá ngắn, so khớp chuỗi con sẽ khớp nhầm" % (code, kw))
        if len(da) <= 4:
            warns.append("%s: dap_an %r rất ngắn; agent.py chặn mọi lời chứa chuỗi này (dễ chặn nhầm)" % (code, s.get("dap_an")))
    for w in warns:
        print("CẢNH BÁO:", w)
    for e in errors:
        print("LỖI:", e)
    print("\n%d đoạn, %d lỗi cứng, %d cảnh báo" % (len(segs), len(errors), len(warns)))
    sys.exit(1 if errors else 0)


if __name__ == "__main__":
    main()
