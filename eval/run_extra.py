"""Runner phụ cho bộ câu thử bổ sung — chỉ dùng thư viện chuẩn, KHÔNG sửa codebase/ hay khung eval.

Cách dùng:
  python eval/run_extra.py <bench_csv> <out_csv> [--fallback-only]

- Nạp codebase/agent.answer đúng như eval/run_eval.py (load_answer + call_case), cùng cột kết quả OUT_COLS.
- Không ghi đè file out có sẵn (tránh sửa nhầm lượt cũ). Trace ghi ở eval/traces_extra/<tên out>.jsonl
  (không đụng traces/ của khung).
- --fallback-only: ablation "workflow không AI". Giữ nguyên mọi bước CHẶN bằng code, nhưng thay agent.call_model
  bằng hàm trả chuỗi không phải JSON → bước 4 của agent.py rơi về agent.fallback (cach=du_phong).
  (Ghi chú: raise thẳng ở call_model sẽ thành lỗi vì agent.py gọi nó ngoài try; nên dùng đầu ra hỏng có chủ đích.
  agent.py không bị sửa; model_calls = 0, model = fallback-only.)
"""
import argparse
import datetime
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import run_eval as R  # noqa: E402  (chỉ dùng hàm tiện ích của khung, không chạy main)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("bench_csv")
    ap.add_argument("out_csv")
    ap.add_argument("--fallback-only", action="store_true")
    a = ap.parse_args()
    if os.path.exists(a.out_csv):
        sys.exit("Từ chối ghi đè %s (lượt đã chạy là bằng chứng)." % a.out_csv)

    fields, items, _ = R.read_csv(a.bench_csv)
    missing = [c for c in R.REQUIRED if c not in fields]
    if missing:
        sys.exit("thiếu cột: %s" % missing)
    ids = [i["id"] for i in items]
    if len(ids) != len(set(ids)):
        sys.exit("id trùng")

    answer, tracing = R.load_answer()
    if a.fallback_only:
        import agent
        agent.call_model = lambda system, user: {"text": "[fallback-only] không gọi model", "model": "fallback-only",
                                                 "tokens_in": 0, "tokens_out": 0}
    stamp = datetime.datetime.now().strftime("%Y%m%d-%H%M%S")
    name = os.path.splitext(os.path.basename(a.out_csv))[0]
    run_id = "%s@%s" % (name, stamp)
    rows, cases = [], []
    for idx, it in enumerate(items):
        row, events = R.call_case(answer, tracing, it["id"], it["input"])
        row.update({"run_id": run_id, "id": it["id"], "type": it["type"], "input": it["input"],
                    "expected": it["expected"], "pass_criterion": it["pass_criterion"], "pass": "", "ghi_chu": ""})
        if a.fallback_only:
            row["ghi_chu"] = "ablation fallback-only (không gọi model)"
        rows.append(row)
        cases.append((row["id"], list(events) + [{"kind": "final", "output": row["output"], "error": row["error"]}]))
        print("  [%d/%d] %s %s" % (idx + 1, len(items), row["id"], row["error"] or "xong"))
    R.write_csv(a.out_csv, R.OUT_COLS, rows)
    tdir = os.path.join(HERE, "traces_extra")
    os.makedirs(tdir, exist_ok=True)
    with open(os.path.join(tdir, name + ".jsonl"), "w", encoding="utf-8") as f:
        f.write(json.dumps({"run_id": run_id, "case": "", "kind": "bench", "ids": ids,
                            "fallback_only": a.fallback_only}, ensure_ascii=False) + "\n")
        for cid, evs in cases:
            for e in evs:
                f.write(json.dumps(dict({"run_id": run_id, "case": cid}, **e), ensure_ascii=False, default=str) + "\n")
    n_err = sum(1 for r in rows if r["error"])
    print("Đã ghi %s (%d câu, lỗi %d). Run ID %s" % (a.out_csv, len(rows), n_err, run_id))


if __name__ == "__main__":
    main()
