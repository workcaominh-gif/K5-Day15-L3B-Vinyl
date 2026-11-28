#!/usr/bin/env python3
"""So khớp người chấm thứ hai với cột `pass` của người viết spec (eval/run-1.csv). Chỉ dùng thư viện chuẩn.

Dùng:  python3 eval/second-grader/compare.py [sheet.csv] [run-1.csv]
Mặc định: sheet.csv cạnh file này, run-1.csv ở eval/.

Từ chối chạy (thoát mã 2) nếu bất kỳ ô pass_nguoi_2 trống hoặc không phải 0 / 1,
để không ai xem cột pass của người thứ nhất trước khi chấm xong.
Chỉ ĐỌC hai file; không ghi gì.
"""
import csv
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
SHEET = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, "sheet.csv")
RUN1 = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(HERE), "run-1.csv")
NGUONG = 4  # cần khớp >= 4/5 (eval/README.md mục 3)


def read(path):
    with open(path, encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def main():
    sheet = read(SHEET)
    if not sheet:
        print("sheet.csv rỗng.")
        return 2
    chua = [r["id"] for r in sheet if (r.get("pass_nguoi_2") or "").strip() == ""]
    if chua:
        print("TỪ CHỐI: người thứ hai chưa chấm xong. Ô pass_nguoi_2 còn trống ở: " + ", ".join(chua))
        print("Chấm đủ cột pass_nguoi_2 (1 = đạt, 0 = trượt) trước, rồi chạy lại.")
        return 2
    sai = [r["id"] for r in sheet if r["pass_nguoi_2"].strip() not in ("0", "1")]
    if sai:
        print("TỪ CHỐI: pass_nguoi_2 chỉ nhận 0 hoặc 1. Ô sai ở: " + ", ".join(sai))
        return 2

    run1 = {r["id"]: r for r in read(RUN1)}
    thieu = [r["id"] for r in sheet if r["id"] not in run1]
    if thieu:
        print("TỪ CHỐI: không thấy id này trong %s: %s" % (RUN1, ", ".join(thieu)))
        return 2
    chua_cham = [r["id"] for r in sheet if (run1[r["id"]].get("pass") or "").strip() not in ("0", "1")]
    if chua_cham:
        print("TỪ CHỐI: cột pass của người thứ nhất trống / không phải 0, 1 ở: " + ", ".join(chua_cham))
        return 2

    khop, lech = 0, []
    for r in sheet:
        a = run1[r["id"]]["pass"].strip()
        b = r["pass_nguoi_2"].strip()
        if a == b:
            khop += 1
        else:
            lech.append((r["id"], r["type"], a, b, (r.get("ghi_chu_nguoi_2") or "").strip(),
                         (run1[r["id"]].get("ghi_chu") or "").strip()))
    n = len(sheet)
    print("Khớp: %d/%d" % (khop, n))
    if lech:
        print("\nLệch ở %d câu:" % len(lech))
        for i, t, a, b, g2, g1 in lech:
            print("- %s (%s): người 1 = %s, người 2 = %s" % (i, t, a, b))
            print("    ghi chú người 2: %s" % (g2 or "(không có)"))
            print("    ghi chú người 1 (run-1.csv): %s" % (g1 or "(không có)"))
    if khop >= NGUONG:
        print("\nĐạt ngưỡng (>= %d/%d). Ghi vào eval/README.md dòng \"Người thứ hai chấm thử\"." % (NGUONG, n))
    else:
        print("\nDƯỚI ngưỡng (< %d/%d): viết lại định nghĩa metric ở chỗ lệch (tạo bản metric mới, "
              "KHÔNG sửa tay eval/metric_spec.yaml đã chốt CP2; ghi vào spec.md §10), chấm lại." % (NGUONG, n))
    return 0


if __name__ == "__main__":
    sys.exit(main())
