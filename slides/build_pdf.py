"""Xuất slides/demo-slides.html → demo-slides.pdf ở thư mục gốc repo (Chrome headless, không cần cài thêm gì).

Chạy: python slides/build_pdf.py [src.html] [out.pdf]   (mặc định: slides/demo-slides.html → demo-slides.pdf)
Font Be Vietnam Pro lấy từ ui/node_modules (chạy `cd ui && npm install` một lần nếu thiếu).
"""
import glob
import os
import shutil
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "slides", "demo-slides.html")
OUT = os.path.join(ROOT, "demo-slides.pdf")
if len(sys.argv) > 1:
    SRC = os.path.abspath(sys.argv[1])
if len(sys.argv) > 2:
    OUT = os.path.abspath(sys.argv[2])

CANDIDATES = [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    shutil.which("google-chrome") or "", shutil.which("chromium") or "", shutil.which("chrome") or "",
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
] + glob.glob(os.path.expanduser("~/Library/Caches/ms-playwright/chromium_headless_shell-*/*/chrome-headless-shell"))

chrome = next((c for c in CANDIDATES if c and os.path.exists(c)), None)
if not chrome:
    sys.exit("Không thấy Chrome. Mở slides/demo-slides.html bằng Chrome → In → Lưu PDF (khổ tuỳ chỉnh 1600×900, lề 0).")

subprocess.run([chrome, "--headless", "--disable-gpu", "--allow-file-access-from-files", "--no-pdf-header-footer",
                "--print-to-pdf=" + OUT, "file://" + SRC], check=True, stderr=subprocess.DEVNULL)
print("Đã xuất", OUT)
