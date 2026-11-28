"""Pipeline raw -> clean -> serve (Day 6 data ingestion). Chi dung thu vien chuan.

Dung: python pipeline/build.py --raw <thu-muc-preclass>     (hoac dat PRECLASS_DIR)
Ghi:  data/serve/kc_stats.json, data/serve/segments.json   (commit, chi so tong hop)
      data/private/learner_profiles.json                   (KHONG commit)
"""
import argparse
import csv
import hashlib
import importlib.util
import json
import os
import re
import sys
from collections import Counter, defaultdict
from datetime import datetime, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PIPELINE = "pipeline/build.py v1"
RAW_FILES = ["answers.csv", "events.csv", "class_events.csv", "chat.csv"]
SEG_PATH = os.path.join(ROOT, "data", "day06_segments.json")
MIN_N, T_KHO, T_VUA = 10, 0.5, 0.75
HIEU_LUC_TU = "2026-11-27"
csv.field_size_limit(10**9)


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""):
            h.update(b)
    return h.hexdigest()


def read_csv(path):
    with open(path, encoding="utf-8-sig", newline="") as f:
        for r in csv.DictReader(f):
            yield r


def day_of(*vals):
    """'program-day06:...' hoac 'Day06/...' -> 'day06'; khong co -> None."""
    for v in vals:
        m = re.search(r"day(\d+)", v or "", re.I)
        if m:
            return "day%02d" % int(m.group(1))
    return None


def jload(s):
    try:
        return json.loads(s) if s else {}
    except ValueError:
        return {}


def date_of(ts):
    return (ts or "")[:10]


def difficulty(n, rate):
    if n < MIN_N:
        return "chua_du_data"
    return "kho" if rate < T_KHO else "vua" if rate < T_VUA else "de"


def build_stats(raw):
    """CLEAN: lan_thu=1 & was_correct True/False -> thong ke theo KC + hoc vien."""
    kc = defaultdict(lambda: {"hv": set(), "n": 0, "ok": 0, "days": Counter(), "lessons": Counter()})
    prof = defaultdict(lambda: {"kc": defaultdict(lambda: {"lan_dau": 0, "dung": 0}),
                                "days": set(), "last": ""})
    replied = set()  # (hv, intervention_id)
    for r in read_csv(os.path.join(raw, "answers.csv")):
        hv, ts = r["hv"], date_of(r["created_at"])
        d = day_of(r["lesson_id"])
        p = prof[hv]
        if d:
            p["days"].add(d)
        p["last"] = max(p["last"], ts)
        if r["intervention_id"]:
            replied.add((hv, r["intervention_id"]))
        if r["lan_thu"] != "1" or r["was_correct"] not in ("True", "False") or not r["kc_code"]:
            continue
        ok = r["was_correct"] == "True"
        k = kc[r["kc_code"]]
        k["hv"].add(hv)
        k["n"] += 1
        k["ok"] += ok
        if d:
            k["days"][d] += 1
        if r["lesson_id"]:
            k["lessons"][r["lesson_id"]] += 1
        s = p["kc"][r["kc_code"]]
        s["lan_dau"] += 1
        s["dung"] += ok
    for r in read_csv(os.path.join(raw, "chat.csv")):
        hv = r["hv"]
        d = day_of(r["lesson_id"], r["transcript"])
        p = prof[hv]
        if d:
            p["days"].add(d)
        p["last"] = max(p["last"], date_of(r["asked_at"]))
        if r["intervention_id"]:
            replied.add((hv, r["intervention_id"]))
    shown = defaultdict(set)  # hv -> {intervention_id}
    for r in read_csv(os.path.join(raw, "events.csv")):
        hv = r["hv"]
        if r["actor"] != "learner":
            continue
        p = prof[hv]
        d = day_of(r["lesson_id"])
        if d:
            p["days"].add(d)
        p["last"] = max(p["last"], date_of(r["occurred_at"]))
        if r["type"] == "agent_message_shown":
            j = jload(r["data"])
            if (j.get("agent_id") or "").startswith("classmate") and j.get("intervention_id"):
                shown[hv].add(j["intervention_id"])
    # bai: quyet dinh cua bo dieu phoi theo ngay
    bai = defaultdict(lambda: {"doan_quyet_dinh": 0, "icap": Counter(), "lessons": Counter()})
    for r in read_csv(os.path.join(raw, "class_events.csv")):
        if r["type"] != "director_decided":
            continue
        j = jload(r["data"])
        if j.get("inserted") is None:
            continue
        d = day_of(r["lesson_id"])
        if not d:
            continue
        b = bai[d]
        b["doan_quyet_dinh"] += 1
        b["icap"][j.get("expected_icap") or "unknown"] += 1
        b["lessons"][r["lesson_id"]] += 1
    return kc, prof, replied, shown, bai


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--raw", default=os.environ.get("PRECLASS_DIR"), help="thu muc data/preclass cua BTC")
    a = ap.parse_args()
    if not a.raw or not os.path.isdir(a.raw):
        sys.exit("Thieu --raw (hoac PRECLASS_DIR) tro toi thu muc preclass")
    built = datetime.now(timezone.utc).isoformat(timespec="seconds")

    # RAW: ghi lineage, khong sua gi
    raw_files = {}
    for fn in RAW_FILES:
        p = os.path.join(a.raw, fn)
        raw_files[fn] = {"sha256": sha256(p), "rows": sum(1 for _ in read_csv(p))}
    seg_sha = sha256(SEG_PATH)
    raw_files_all = dict(raw_files)
    rules = ("lan_thu=1, was_correct True/False only (trong = khong cham, bo), co kc_code; "
             "do_kho: n_lan_dau<10 chua_du_data, rate<0.5 kho, <0.75 vua, con lai de; "
             "ngay lay tu lesson_id program-dayNN; icap tu class_events director_decided (expected_icap); "
             "gio UTC; khong xep hang hoc vien")
    meta = {"pipeline": PIPELINE, "built_at": built, "raw_files": raw_files_all, "rules": rules}

    kc, prof, replied, shown, bai = build_stats(a.raw)

    # SERVE 1: kc_stats
    kc_out = {}
    day_kc = defaultdict(list)
    for code in sorted(kc):
        k = kc[code]
        day = k["days"].most_common(1)[0][0] if k["days"] else None
        lesson = k["lessons"].most_common(1)[0][0] if k["lessons"] else None
        rate = round(k["ok"] / k["n"], 4) if k["n"] else None
        kc_out[code] = {"day": day, "lesson_id": lesson, "n_hv": len(k["hv"]), "n_lan_dau": k["n"],
                        "dung_lan_dau": k["ok"], "ti_le_dung_lan_dau": rate, "do_kho": difficulty(k["n"], rate or 0)}
        if day:
            day_kc[day].append(code)
    bai_out = {}
    for d in sorted(set(bai) | set(day_kc)):
        b = bai.get(d)
        les = (b["lessons"].most_common(1)[0][0] if b and b["lessons"] else
               next((kc_out[c]["lesson_id"] for c in day_kc[d] if kc_out[c]["lesson_id"]), None))
        bai_out[d] = {"lesson_id": les, "kc": day_kc.get(d, []),
                      "doan_quyet_dinh": b["doan_quyet_dinh"] if b else 0,
                      "icap": dict(b["icap"]) if b else {}}
    os.makedirs(os.path.join(ROOT, "data", "serve"), exist_ok=True)
    os.makedirs(os.path.join(ROOT, "data", "private"), exist_ok=True)
    dump(os.path.join(ROOT, "data", "serve", "kc_stats.json"), {"_meta": meta, "kc": kc_out, "bai": bai_out})

    # SERVE 2: segments
    src = json.load(open(SEG_PATH, encoding="utf-8"))
    segs, not_found = {}, []
    verify = run_verify(src["segments"])
    for sid, s in src["segments"].items():
        e = dict(s)
        st = kc_out.get(s.get("kc_code") or "")
        if s.get("kc_code") and not st:
            not_found.append(s["kc_code"])
        e.update({"id": sid, "phien_ban": "v1", "nguon_noi_dung": "data/day06_segments.json@" + seg_sha[:12],
                  "hieu_luc_tu": HIEU_LUC_TU,
                  "ti_le_dung_lan_dau": st["ti_le_dung_lan_dau"] if st else None,
                  "n_hv": st["n_hv"] if st else None,
                  "do_kho": st["do_kho"] if st else "chua_du_data" if s.get("kc_code") else None})
        segs[sid] = e
    seg_meta = dict(meta)
    seg_meta["sources"] = {"data/day06_segments.json": {"sha256": seg_sha}, "kc_stats": "data/serve/kc_stats.json"}
    seg_meta["kc_khong_tim_thay_trong_answers"] = not_found
    seg_meta["verify"] = verify
    dump(os.path.join(ROOT, "data", "serve", "segments.json"),
         {"_meta": seg_meta, "ban_hoc": src.get("ban_hoc"), "segments": segs})

    # PRIVATE: learner profiles
    hv_out = {}
    for hv in sorted(prof):
        p = prof[hv]
        thay = shown.get(hv, set())
        dap = sum(1 for i in thay if (hv, i) in replied)
        hv_out[hv] = {
            "kc": {c: dict(v) for c, v in sorted(p["kc"].items())},
            "kc_yeu": sorted(c for c, v in p["kc"].items() if v["lan_dau"] >= 1 and v["dung"] / v["lan_dau"] < 0.5),
            "xen_thay": len(thay), "xen_dap": dap,
            "ti_le_dap": round(dap / len(thay), 4) if thay else None,
            "so_bai": len(p["days"]), "lan_cuoi": p["last"] or None}
    pm = dict(meta)
    pm["private"] = "KHONG commit: du lieu theo tung hoc vien (ma gia danh)"
    dump(os.path.join(ROOT, "data", "private", "learner_profiles.json"), {"_meta": pm, "hv": hv_out})

    # Tom tat
    print("KC co thong ke: %d | hoc vien profile: %d | ngay co quyet dinh: %d" % (len(kc_out), len(hv_out), len(bai_out)))
    print("Day 6 KC:")
    for sid, e in segs.items():
        if e.get("kc_code"):
            print("  %-8s %-40s %s" % (sid, e["kc_code"], "KHONG TIM THAY" if e["kc_code"] in not_found else
                  "rate=%s n=%s n_hv=%s %s" % (e["ti_le_dung_lan_dau"], kc_out[e["kc_code"]]["n_lan_dau"], e["n_hv"], e["do_kho"])))
    print("Day 6 KC khong thay trong answers.csv:", not_found or "khong")
    hard = sorted((v["ti_le_dung_lan_dau"], c, v["n_lan_dau"]) for c, v in kc_out.items() if v["n_lan_dau"] >= MIN_N)[:5]
    print("Top 5 KC kho nhat (n>=10):")
    for r, c, n in hard:
        print("  %.3f  n=%d  %s" % (r, n, c))
    print("verify segments:", verify["ket_qua"], verify["loi"])


def dump(path, obj):
    with open(path, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, indent=1, sort_keys=False)
        f.write("\n")


def run_verify(segs):
    """Kiem toi thieu nhu scripts/verify_segments.py (dung lai norm cua no neu co)."""
    norm = lambda s: str(s).lower()
    vp = os.path.join(ROOT, "scripts", "verify_segments.py")
    if os.path.exists(vp):
        spec = importlib.util.spec_from_file_location("verify_segments", vp)
        m = importlib.util.module_from_spec(spec)
        argv, sys.argv = sys.argv, [vp]
        try:
            spec.loader.exec_module(m)
            norm = m.norm
        finally:
            sys.argv = argv
    errs = []
    for code, s in segs.items():
        if s.get("loai_doan") == "passive":
            continue
        for k in ("tu_khoa", "hieu_lam", "cau_kiem_tra", "dap_an"):
            if not s.get(k):
                errs.append("%s: thieu %s" % (code, k))
        if len(s.get("tu_khoa") or []) < 3:
            errs.append("%s: tu_khoa < 3" % code)
        da = norm(s.get("dap_an", ""))
        if da and da in norm(s.get("noi_dung", "")):
            errs.append("%s: dap_an nguyen van trong noi_dung" % code)
    return {"ket_qua": "dat" if not errs else "loi", "loi": errs, "so_doan": len(segs)}


if __name__ == "__main__":
    main()
