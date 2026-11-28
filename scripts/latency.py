"""Độ trễ gọi model từ traces/*.jsonl -> bảng markdown ra stdout.  Dùng: python scripts/latency.py [run-1 run-2 simulate-2]"""
import collections
import glob
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def pct(xs, p):
    xs = sorted(xs)
    if not xs:
        return float("nan")
    k = (len(xs) - 1) * p / 100
    lo, hi = int(k), min(int(k) + 1, len(xs) - 1)
    return xs[lo] + (xs[hi] - xs[lo]) * (k - lo)


def load(name):
    calls, per_case, finals = [], collections.defaultdict(float), set()
    with open(os.path.join(ROOT, "traces", name + ".jsonl"), encoding="utf-8") as f:
        for line in f:
            e = json.loads(line)
            if e.get("kind") == "model" and e.get("latency_s") not in (None, ""):
                v = float(e["latency_s"])
                calls.append(v)
                per_case[e["case"]] += v
            elif e.get("kind") == "final":
                finals.add(e["case"])
    return calls, per_case, finals


def main():
    names = sys.argv[1:] or ["run-1", "run-2", "simulate-2"]
    names = [n for n in names if os.path.exists(os.path.join(ROOT, "traces", n + ".jsonl"))]
    print("## Độ trễ mỗi lần gọi model (giây)\n")
    print("| trace | số lần gọi | p50 | p95 | max |\n|---|---|---|---|---|")
    data = {}
    for n in names:
        data[n] = load(n)
        c = data[n][0]
        print("| %s | %d | %.2f | %.2f | %.2f |" % (n, len(c), pct(c, 50), pct(c, 95), max(c) if c else float("nan")))
    for n in names:
        _, pc, finals = data[n]
        print("\n## Độ trễ theo ca (tổng thời gian model mỗi ca) - %s\n" % n)
        if len(pc) <= 30:
            print("| ca | giây |\n|---|---|")
            for k in sorted(pc):
                print("| %s | %.2f |" % (k, pc[k]))
            blocked = len(finals) - len(pc) if finals else 0
            if blocked > 0:
                print("\n(%d ca khác bị chặn bằng code, không gọi model: 0 giây)" % blocked)
        else:
            v = list(pc.values())
            print("%d ca có gọi model: p50 %.2f · p95 %.2f · max %.2f giây" % (len(v), pct(v, 50), pct(v, 95), max(v)))


if __name__ == "__main__":
    main()
