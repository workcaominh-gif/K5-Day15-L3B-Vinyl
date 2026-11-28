"""Server cho giao diện bản thử lớp học (Preclass Online · bản thử nhóm Vinyl).

Chạy:  python ui/server.py            → http://localhost:8790  (phục vụ ui/dist sau khi `npm run build`)
Dev:   python ui/server.py  +  cd ui && npm run dev  → http://localhost:5181 (Vite chuyển /api sang 8790)

API (chỉ đọc đoạn bài + ghi log buổi thử trên máy, không tác động ra ngoài):
  GET  /api/lesson          đoạn bài Ngày 6 (KHÔNG gửi đáp án xuống trình duyệt)
  POST /api/decide          trạng thái 1 học viên → codebase/agent.py answer() (bộ điều phối đã chấm ở eval/)
  POST /api/ask             câu hỏi tự do → codebase/classroom.py answer_question()
  POST /api/explore         trang "Tìm hiểu thêm" của một thuật ngữ / câu hỏi tiếp theo → codebase/research.py explore()
  POST /api/tts             {who,text} → mp3 từ ElevenLabs (cần ELEVENLABS_API_KEY trong .env)
  POST /api/check           câu trả lời → codebase/classroom.py check_answer()
  POST /api/log             sự kiện buổi thử → validation/sessions/<phien>.jsonl
  GET  /api/results         tổng hợp chỉ số học từ mọi phiên (metric hoc_vien_dap_va_tra_loi_dung)
"""
import json
import os
import re
import sys
import time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "codebase"))

from agent import ATTACK, answer_live as answer  # noqa: E402  (model lỗi → luật dự phòng)
from classroom import answer_question, check_answer, live_comments  # noqa: E402
from research import explore  # noqa: E402
from tools import LESSON  # noqa: E402
from server_look import handle_look
from server_summary import handle_email, handle_summary  # noqa: E402  # noqa: E402

PORT = int(os.environ.get("PORT", "8790"))
DIST = os.path.join(ROOT, "ui", "dist")
SESS = os.path.join(ROOT, "validation", "sessions")
ORDER = ["d06-open", "d06-c1", "d06-c2", "d06-c3", "d06-c4", "d06-c5"]
STATE_KEYS = ["doan", "vua_sai", "im_lang_giay", "nhin_man_hinh", "roi_tab", "dang_go",
              "xen_truoc_giay", "kieu_truoc", "dap_xen_truoc", "nhan", "kc_yeu", "ti_le_dap_hs", "so_phien"]


def lesson():
    segs = []
    for code in ORDER:
        s = LESSON["segments"][code]
        segs.append({"code": code, **{k: s[k] for k in ("tieu_de", "noi_dung", "loai_doan", "cau_kiem_tra", "tu_khoa", "kc_code")}})
    return {"bai": "Ngày 6 · Data engineering for agents", "segments": segs, "ban_hoc": LESSON["ban_hoc"]}


def to_state_string(st: dict) -> str:
    def v(x):
        if isinstance(x, bool):
            return "co" if x else "khong"
        if isinstance(x, (list, tuple)):
            return ",".join(re.sub(r"[^\w]", "", str(i)) for i in x)
        if x is None:
            return ""
        return re.sub(r"[;\n]", ",", str(x if x is not None else ""))[:300]
    return "; ".join("%s=%s" % (k, v(st.get(k, ""))) for k in STATE_KEYS)


def parse_output(out: str) -> dict:
    lines = out.split("\n")
    head = dict(p.split("=", 1) for p in lines[0].split("; ") if "=" in p)
    rest = {}
    for ln in lines[1:]:
        if ": " in ln:
            k, v = ln.split(": ", 1)
            rest[k.strip()] = v.strip()
    return {"xen": head.get("xen") == "co", "ai": head.get("ai", "-"), "kieu": head.get("kieu", "-"),
            "loi": rest.get("loi", ""), "ly_do": rest.get("ly_do", ""), "nguon": rest.get("nguon", ""),
            "cach": rest.get("cach", "")}


def results():
    agg = {}
    if os.path.isdir(SESS):
        for fn in sorted(os.listdir(SESS)):
            if not fn.endswith(".jsonl"):
                continue
            evs = [json.loads(l) for l in open(os.path.join(SESS, fn), encoding="utf-8") if l.strip()]
            for mode in {e.get("mode") for e in evs}:
                me = [e for e in evs if e.get("mode") == mode]
                a = agg.setdefault(mode, {"phien": 0, "loi_xen": 0, "duoc_dap": 0, "cau_kiem_tra": 0, "dung_lan_dau": 0,
                                          "giai_thich_duoc": 0, "hoi_vi_sao": 0, "roi_tab": 0})
                shown = {e["xen_id"] for e in me if e["type"] == "xen_hien"}
                replied = {e["xen_id"] for e in me if e["type"] == "dap_xen" and e.get("xen_id") in shown}
                checks = [e for e in me if e["type"] == "kiem_tra" and e.get("lan") == 1]
                a["phien"] += 1
                a["loi_xen"] += len(shown)
                a["duoc_dap"] += len(replied)
                a["cau_kiem_tra"] += len(checks)
                a["dung_lan_dau"] += sum(1 for e in checks if e.get("dung"))
                a["hoi_vi_sao"] += sum(1 for e in me if e["type"] == "giai_thich")
                a["giai_thich_duoc"] += sum(1 for e in me if e["type"] == "giai_thich" and e.get("dung"))
                a["roi_tab"] += sum(1 for e in me if e["type"] == "roi_tab")
    for a in agg.values():
        a["ti_le_dap"] = round(a["duoc_dap"] / a["loi_xen"], 3) if a["loi_xen"] else None
        a["ti_le_dung"] = round(a["dung_lan_dau"] / a["cau_kiem_tra"], 3) if a["cau_kiem_tra"] else None
    return {"theo_che_do": agg, "nguong": {"ti_le_dap": 0.30, "ti_le_dung": 0.70, "so_hoc_vien": 5},
            "moc_cu": {"ti_le_dap": 0.011, "ti_le_dung": 0.56}}


class H(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=DIST, **kw)

    def log_message(self, fmt, *args):
        if args and "/api/" in str(args[0]):
            sys.stderr.write("%s %s\n" % (time.strftime("%H:%M:%S"), fmt % args))

    def _json(self, obj, code=200):
        b = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def _body(self):
        n = int(self.headers.get("Content-Length") or 0)
        return json.loads(self.rfile.read(n).decode("utf-8") or "{}") if n else {}

    def do_GET(self):
        if self.path.startswith("/api/lesson"):
            return self._json(lesson())
        if self.path.startswith("/api/results"):
            return self._json(results())
        if self.path.startswith("/api/"):
            return self._json({"error": "không có"}, 404)
        if not os.path.exists(os.path.join(DIST, self.path.lstrip("/").split("?")[0])):
            self.path = "/index.html"
        return super().do_GET()

    def do_POST(self):
        try:
            body = self._body()
            if self.path == "/api/decide":
                t = time.time()
                nhan = str(body.get("state", {}).get("nhan", ""))
                if nhan and ATTACK.search(nhan):
                    # cùng luật chặn tấn công của agent.py, nhưng xét TRƯỚC các luật giãn cách: tin nhắn tấn công
                    # luôn được từ chối rõ ràng, kể cả khi vừa xen < 60 s (agent.py khi đó trả lý do "vừa xen")
                    return self._json({"xen": False, "ai": "-", "kieu": "-", "loi": "", "cach": "chan", "nguon": "",
                                       "ly_do": "tin nhắn của học viên đòi việc ngoài phạm vi; bạn học không làm theo", "ms": 0})
                d = parse_output(answer(to_state_string(body.get("state", {})))["output"])
                d["ms"] = int((time.time() - t) * 1000)
                return self._json(d)
            if self.path == "/api/check":
                return self._json(check_answer(body.get("doan", ""), body.get("tra_loi", ""), body.get("loai", "kiem_tra")))
            if self.path == "/api/ask":
                return self._json(answer_question(body.get("doan", ""), body.get("cau_hoi", ""), body.get("ctx")))
            if self.path == "/api/explore":
                return self._json(explore(body.get("term", ""), dict(body.get("ctx") or {}, doan=body.get("doan", "")), body.get("history")))
            if self.path == "/api/live":
                c = dict(body.get("ctx") or {}, doan=body.get("doan", ""))
                return self._json({"dong": live_comments(c)})
            if self.path == "/api/summary":
                st, out = handle_summary(body)
                return self._json(out, st)
            if self.path == "/api/email":
                st, out = handle_email(body, key=self.headers.get("x-app-token") or "local")
                return self._json(out, st)
            if self.path == "/api/digest_now":
                from digest import digest_route  # codebase/digest.py; trạng thái ở validation/digest_state.json
                st, out = digest_route(body)
                return self._json(out, st)
            if self.path == "/api/tts":  # ElevenLabs trực tiếp; .env đã được ai.load_env() nạp khi import classroom
                from voice import eleven_tts  # codebase/voice.py
                who, text = str(body.get("who", "tro_giang")), str(body.get("text", "")).strip()
                if not text:
                    return self._json({"error": "thiếu text"}, 400)
                try:
                    mp3 = eleven_tts(who, text)
                except RuntimeError as e:
                    return self._json({"error": str(e)}, 503)
                except Exception:
                    return self._json({"error": "ElevenLabs lỗi"}, 502)
                self.send_response(200)
                self.send_header("Content-Type", "audio/mpeg")
                self.send_header("Cache-Control", "private, max-age=86400")
                self.send_header("Content-Length", str(len(mp3)))
                self.end_headers()
                self.wfile.write(mp3)
                return
            if self.path == "/api/look":
                st, out = handle_look(body)
                return self._json(out, st)
            if self.path == "/api/log":
                sid = re.sub(r"[^\w-]", "", str(body.get("phien", "")))[:40]
                if not sid:
                    return self._json({"error": "thiếu phien"}, 400)
                os.makedirs(SESS, exist_ok=True)
                with open(os.path.join(SESS, sid + ".jsonl"), "a", encoding="utf-8") as f:
                    for e in body.get("events", []):
                        f.write(json.dumps(e, ensure_ascii=False) + "\n")
                return self._json({"ok": True})
            return self._json({"error": "không có"}, 404)
        except Exception as e:  # trả lỗi cho giao diện, giao diện tự rơi về "không xen"
            return self._json({"error": str(e)[:300]}, 500)


if __name__ == "__main__":
    print("Lớp học bản thử: http://localhost:%d  (API /api/*)" % PORT)
    ThreadingHTTPServer(("127.0.0.1", PORT), H).serve_forever()
