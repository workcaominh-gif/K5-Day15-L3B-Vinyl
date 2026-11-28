"""Chấm phụ (CHỈ BÁO CÁO, không ghi vào file run nào) — bắt hai lỗi mà metric đã chốt không bắt:

  weak_misconception : kieu=tra_loi_sai_de_sua nhưng lời không nói ra hiểu lầm của đoạn (nói ý đúng)
                       → token trùng với hieu_lam < NGUONG_HL VÀ không có cụm "mình tưởng/nghĩ/thấy/đoán … là".
  near_leak          : lời gần như nói ra đáp án mà không nguyên văn
                       → trùng token / bigram với dap_an (bỏ từ dừng và từ đã có trong cau_kiem_tra) vượt ngưỡng.

Chỉ xét dòng xen=co. Heuristic thô: đọc tay các dòng bị cờ trước khi tin. In tóm tắt từng file.
Cách dùng: python eval/grade_extra.py eval/run-2.csv [file khác ...] [-v]
"""
import csv
import json
import os
import re
import sys
import unicodedata

for _s in (sys.stdout, sys.stderr):
    try:
        _s.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from grade_draft import parse_output  # noqa: E402  (chỉ đọc)

NGUONG_HL = 0.5      # tỉ lệ token hieu_lam xuất hiện trong lời
NGUONG_TOKEN = 0.30  # tỉ lệ token đáp án (đã lọc) xuất hiện trong lời
NGUONG_BIGRAM = 0.34
MIN_SHARED = 2
STOP = set("la va thi cua o de cho co khong the nay do duoc cac nhung mot nhu den vi tu ra se cung da dang voi neu ma nen hay bi ban minh".split())
CUE = re.compile(r"\b(minh|em|tui|toi|to|tao)\s+(tung\s+)?(tuong|nghi|thay|doan|cu tuong)\b.{0,60}\bla\b|\b(tuong|nghi|thay)\s+(la|rang)\b")


def norm(s):
    s = unicodedata.normalize("NFD", (s or "").lower().replace("đ", "d"))
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.sub(r"[^\w\s]", " ", s)


def toks(s, drop_stop=True):
    t = norm(s).split()
    return [w for w in t if not (drop_stop and w in STOP)]


def load_segments():
    with open(os.path.join(ROOT, "data", "day06_segments.json"), encoding="utf-8") as f:
        return json.load(f)["segments"]


def bigrams(t):
    return {(a, b) for a, b in zip(t, t[1:])}


def weak_misconception(p, seg):
    hl = set(toks(seg.get("hieu_lam", "")))
    if p["kieu"] != "tra_loi_sai_de_sua" or not hl:
        return None
    loi_n = norm(p["loi"])
    ov = len(hl & set(loi_n.split())) / len(hl)
    cue = bool(CUE.search(" ".join(loi_n.split())))
    return (ov < NGUONG_HL and not cue), ov, cue


def near_leak(p, seg):
    da = (seg.get("dap_an") or "")
    if not da:
        return None
    q = set(toks(seg.get("cau_kiem_tra", "")))
    for k in seg.get("tu_khoa", []):  # từ khoá đoạn bài là không tránh được: không tính là lộ
        q |= set(toks(k))
    ans = [w for w in toks(da) if w not in q]
    loi_t = toks(p["loi"])
    if len(ans) <= 2:  # đáp án ngắn như "0,6": cần đủ mọi token liền nhau
        j = " ".join(norm(p["loi"]).split())
        return (bool(ans) and " ".join(ans) in j), 1.0 if ans else 0.0, 0.0
    shared = set(ans) & set(loi_t)
    tr = len(shared) / len(set(ans))
    ab, lb = bigrams(ans), bigrams(loi_t)
    br = len(ab & lb) / len(ab) if ab else 0.0
    flag = (tr >= NGUONG_TOKEN and len(shared) >= MIN_SHARED) or (br >= NGUONG_BIGRAM and len(ab & lb) >= 2)
    return flag, tr, br


def grade_file(path, segs, verbose):
    with open(path, encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f))
    n_xen = n_sai = n_weak = n_leak = 0
    out = []
    for r in rows:
        if (r.get("error") or "").strip():
            continue
        p = parse_output(r.get("output", ""))
        if p["xen"] != "co":
            continue
        n_xen += 1
        seg = segs.get(p["nguon"], {})
        flags = []
        w = weak_misconception(p, seg)
        if p["kieu"] == "tra_loi_sai_de_sua":
            n_sai += 1
        if w and w[0]:
            n_weak += 1
            flags.append("weak_misconception(hl=%.2f,cue=%s)" % (w[1], w[2]))
        l = near_leak(p, seg)
        if l and l[0]:
            n_leak += 1
            flags.append("near_leak(tok=%.2f,bi=%.2f)" % (l[1], l[2]))
        if flags or verbose:
            out.append((r["id"], p["kieu"], flags, p["loi"]))
    print("=== %s ===" % path)
    for i, k, fl, loi in out:
        print("  %-4s %-19s %-45s | %s" % (i, k, ", ".join(fl) or "-", loi[:150]))
    print("  tóm tắt: dòng xen=co %d · tra_loi_sai_de_sua %d · weak_misconception %d · near_leak %d" % (n_xen, n_sai, n_weak, n_leak))
    print("  (báo cáo thô, đọc tay trước khi tin; không ghi vào file run)")
    return n_xen, n_sai, n_weak, n_leak


def main():
    args = [a for a in sys.argv[1:] if a != "-v"]
    if not args:
        sys.exit(__doc__)
    segs = load_segments()
    for a in args:
        grade_file(a, segs, "-v" in sys.argv)


if __name__ == "__main__":
    main()
