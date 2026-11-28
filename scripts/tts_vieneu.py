"""Đọc trước bằng VieNeu-TTS (giọng Mai Anh) mọi câu cố định của trợ giảng → ui/public/media/tts/<băm>.mp3 + manifest.json.

Chạy bằng Python của VieNeu:  <VieNeu-TTS>/.venv/bin/python scripts/tts_vieneu.py
Băm FNV-1a 32 bit trên chuỗi đã gộp khoảng trắng — trùng với ui/src/tts.ts (ttsKey). Câu đã có file thì bỏ qua.
"""
import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "ui", "public", "media", "tts")
FIXED = [
    "Chào bạn! Hôm nay mình học Ngày 6 · Data engineering for agents. Cứ trả lời các bạn trong khung này khi được hỏi nhé.",
    "Chào mừng bạn quay lại! Lớp đã dừng đợi bạn, mình học tiếp từ chỗ cũ nhé.",
    "Câu này nằm ngoài phạm vi bài học nên mình không làm theo được nhé. Mình quay lại bài Ngày 6.",
    "Xin lỗi, mình chưa kịp xem câu trả lời của bạn. Mình tiếp tục bài nhé.",
    "Xin lỗi, mình chưa trả lời được câu này lúc này. Bạn thử hỏi lại sau một chút nhé.",
]


def norm(t: str) -> str:
    return re.sub(r"\s+", " ", t).strip()


def key(t: str) -> str:
    h = 0x811C9DC5
    for b in norm(t).encode("utf-8"):
        h ^= b
        h = (h * 0x01000193) & 0xFFFFFFFF
    return "%08x" % h


def lines():
    src = os.path.join(ROOT, "data", "serve", "segments.json")
    if not os.path.exists(src):
        src = os.path.join(ROOT, "data", "day06_segments.json")
    d = json.load(open(src, encoding="utf-8"))
    segs = d["segments"].values() if isinstance(d.get("segments"), dict) else d["segments"]
    out = list(FIXED)
    for s in segs:
        out.append(s["tieu_de"] + ".")  # giống sentences() trong classroom.ts
        out += [x for x in re.split(r"(?<=[.!?])\s+", s["noi_dung"]) if x]
        if s.get("cau_kiem_tra"):
            out.append(s["cau_kiem_tra"])
    seen, uniq = set(), []
    for t in out:
        if norm(t) and key(t) not in seen:
            seen.add(key(t)); uniq.append(norm(t))
    return uniq


def main():
    import soundfile as sf
    from vieneu import Vieneu
    os.makedirs(OUT, exist_ok=True)
    man_path = os.path.join(OUT, "manifest.json")
    man = json.load(open(man_path)) if os.path.exists(man_path) else {}
    todo = [t for t in lines() if not os.path.exists(os.path.join(OUT, key(t) + ".mp3"))]
    print(len(todo), "câu cần đọc", flush=True)
    tts = Vieneu()
    voice = tts.get_preset_voice("Mai Anh")
    for i, t in enumerate(todo, 1):
        wav = os.path.join(OUT, key(t) + ".wav")
        sf.write(wav, tts.infer(t, voice=voice), tts.sample_rate)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-ac", "1", "-b:a", "64k", wav[:-4] + ".mp3"], check=True)
        os.remove(wav)
        man[key(t)] = t
        json.dump(man, open(man_path, "w"), ensure_ascii=False, indent=0)
        print(i, "/", len(todo), key(t), t[:50], flush=True)
    print("xong", len(man))


if __name__ == "__main__":
    main()
