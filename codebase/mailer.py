"""Gửi bản tổng kết qua Resend. Không ghi log địa chỉ hay nội dung."""
import html
import json
import os
import base64
import re
import urllib.error
import urllib.request

EMAIL_RE = re.compile(r"^[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$")
URL = "https://api.resend.com/emails"
ICON = {"dung": "đúng", "sai": "chưa đúng", "bo_qua": "bỏ qua"}


def valid_email(to):
    return isinstance(to, str) and len(to) <= 120 and bool(EMAIL_RE.match(to)) and not re.search(r"[\s,;<>]", to)


def render_html(s):
    e = lambda x: html.escape(str(x or ""))
    h = ['<div style="font-family:Arial,sans-serif;max-width:640px;margin:auto;color:#1c2b33">', "<h2>%s</h2>" % e(s.get("tieu_de"))]
    h.append("<ul>" + "".join("<li>%s</li>" % e(x) for x in s.get("tom_tat", [])) + "</ul>")
    if s.get("khai_niem"):
        h.append('<h3>Khái niệm</h3><table style="border-collapse:collapse;width:100%">' + "".join(
            '<tr><td style="border:1px solid #ccd;padding:6px"><b>%s</b></td><td style="border:1px solid #ccd;padding:6px">%s</td></tr>'
            % (e(k.get("ten")), e(k.get("giai_thich"))) for k in s["khai_niem"]) + "</table>")
    if s.get("cau_hoi_da_hoi"):
        h.append("<h3>Câu bạn đã hỏi</h3><ul>" + "".join("<li><b>%s</b><br>%s</li>" % (e(q.get("hoi")), e(q.get("tra_loi_ngan"))) for q in s["cau_hoi_da_hoi"]) + "</ul>")
    if s.get("cau_kiem_tra"):
        h.append("<h3>Câu kiểm tra</h3><ul>" + "".join("<li>%s — <i>%s</i></li>" % (e(c.get("cau")), ICON.get(c.get("ket_qua"), "")) for c in s["cau_kiem_tra"]) + "</ul>")
    if s.get("can_on_lai"):
        h.append("<h3>Cần ôn lại</h3><ul>" + "".join("<li>%s</li>" % e(x) for x in s["can_on_lai"]) + "</ul>")
    if s.get("cau_hoi_chuan_bi"):
        h.append("<h3>Tự hỏi trước giờ học</h3><ul>" + "".join("<li>%s</li>" % e(x) for x in s["cau_hoi_chuan_bi"]) + "</ul>")
    if s.get("mermaid"):
        img = "https://mermaid.ink/img/" + base64.urlsafe_b64encode(str(s["mermaid"]).encode("utf-8")).decode("ascii")
        h.append('<h3>Sơ đồ buổi học</h3><img src="%s" alt="Sơ đồ buổi học" style="max-width:100%%;height:auto">' % html.escape(img, quote=True))
        h.append('<p style="font-size:12px">Nếu hình không hiện, dán đoạn bên dưới vào <a href="https://mermaid.live">mermaid.live</a>.</p>'
                 '<pre style="background:#f4f6f8;padding:10px;font-size:12px;white-space:pre-wrap">%s</pre>' % e(s["mermaid"]))
    h.append("</div>")
    return "".join(h)


def send_summary(to, summary):
    if not valid_email(to):
        return {"ok": False, "cach": "none", "loi": "email không hợp lệ"}
    if not isinstance(summary, dict):
        return {"ok": False, "cach": "none", "loi": "thiếu bản tổng kết"}
    key = os.environ.get("RESEND_API_KEY", "")
    if not key:
        return {"ok": False, "cach": "none"}
    data = {"from": os.environ.get("MAIL_FROM", "Vinyl Preclass <onboarding@resend.dev>"), "to": [to],
            "subject": str(summary.get("tieu_de") or "Tổng kết buổi học")[:150], "html": render_html(summary)}
    req = urllib.request.Request(URL, json.dumps(data).encode("utf-8"), method="POST",
                                 headers={"Authorization": "Bearer " + key, "Content-Type": "application/json", "User-Agent": "vinyl-preclass/1"})
    try:
        with urllib.request.urlopen(req, timeout=15) as r:
            out = json.loads(r.read().decode("utf-8") or "{}")
        return {"ok": True, "cach": "resend", "id": out.get("id", "")} if out.get("id") else {"ok": False, "cach": "resend", "loi": "phản hồi lạ"}
    except urllib.error.HTTPError as ex:  # báo lại thông điệp của Resend (không chứa key) để biết vì sao bị từ chối
        try:
            msg = json.loads(ex.read().decode("utf-8") or "{}").get("message", "")
        except Exception:
            msg = ""
        return {"ok": False, "cach": "resend", "loi": "Resend %s: %s" % (ex.code, str(msg)[:200])}
    except Exception as ex:
        return {"ok": False, "cach": "resend", "loi": "gửi thất bại (%s)" % type(ex).__name__}
