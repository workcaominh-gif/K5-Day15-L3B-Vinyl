"""Bộ điều phối lớp học AI: quyết định cho bạn học AI xen vào, và học viên có đáp lại không.

Chạy: python evidence/scripts/count_director.py <đường-dẫn>/data/preclass   (cần pandas)
"""
import json
import os
import sys

import pandas as pd

os.chdir(sys.argv[1])  # thư mục data/preclass của repo đề
ev = pd.read_csv("events.csv", low_memory=False)
ce = pd.read_csv("class_events.csv")
chat = pd.read_csv("chat.csv")
ans = pd.read_csv("answers.csv", low_memory=False)

# 1. Quyết định của bộ điều phối (mỗi dòng = một đoạn bài giảng, chung cho cả lớp)
dd = ce[ce.type == "director_decided"].copy()
js = [json.loads(x) for x in dd.data]
for k in ["inserted", "intervention_type", "classmate_id", "expected_icap"]:
    dd[k] = [j.get(k) for j in js]
dd = dd[dd.inserted.notna()]
ins = dd[dd.inserted == True]
print(f"Đoạn bài giảng có quyết định: {len(dd)} · bài: {dd.lesson_id.nunique()} · cho xen vào: {len(ins)} ({len(ins)/len(dd):.0%})")
print("Bạn nào:", ins.classmate_id.value_counts().to_dict())
print("Kiểu xen:", ins.intervention_type.value_counts().to_dict())
print("Loại đoạn (expected_icap) × có xen:")
print(pd.crosstab(dd.expected_icap, dd.inserted).to_string())
print("Có cột học viên (hv) trong class_events?", "hv" in ce.columns)

# 2. Lời bạn học AI hiện ra cho từng học viên, và học viên có đáp lại không
ams = ev[ev.type == "agent_message_shown"].copy()
mj = [json.loads(x) for x in ams.data]
ams["agent"] = [j.get("agent_id") for j in mj]
ams["iid"] = [j.get("intervention_id") for j in mj]
cm = ams[ams.agent.fillna("").str.startswith("classmate")]
print(f"\nLời bạn học AI hiện ra: {len(cm)} · tới {cm.hv.nunique()} học viên · {cm.iid.nunique()} lượt xen khác nhau")

pairs = cm[["hv", "iid", "agent"]].drop_duplicates(["hv", "iid"])
rep = pd.concat([
    chat[chat.intervention_id.notna()][["hv", "intervention_id"]],
    ans[ans.intervention_id.notna()][["hv", "intervention_id"]],
]).drop_duplicates()
rep.columns = ["hv", "iid"]
rep["replied"] = True
m = pairs.merge(rep, on=["hv", "iid"], how="left")
m["replied"] = m["replied"].eq(True)
print(f"Cặp (học viên, lượt xen): {len(m)} · có đáp lại: {int(m.replied.sum())} ({m.replied.mean():.1%}) · số học viên từng đáp: {rep.hv.nunique()}")
print("Theo bạn học AI:")
print(m.groupby("agent").replied.agg(đáp="sum", hiện="count", tỉ_lệ="mean").to_string())

# 3. Ví dụ: các lượt xen hiện cho nhiều học viên nhất
top = (m.groupby(["iid", "agent"]).replied.agg(hiện="count", đáp="sum")
         .reset_index().sort_values("hiện", ascending=False).head(8))
print("\nVí dụ lượt xen hiện cho nhiều học viên nhất:")
print(top.to_string(index=False))
