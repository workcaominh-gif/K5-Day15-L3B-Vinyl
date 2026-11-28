"""Helper cho ui/server.py: POST /api/look  body {image, ctx} -> (status, dict). Không log ảnh."""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "codebase"))

from vision import look_comments  # noqa: E402

MAX_B64 = 300 * 1024


def handle_look(body):
    body = body if isinstance(body, dict) else {}
    img = body.get("image", "")
    if not isinstance(img, str) or not img:
        return 400, {"error": "thiếu ảnh"}
    if len(img) > MAX_B64:
        return 413, {"error": "ảnh quá lớn"}
    return 200, {"comments": look_comments(img, body.get("ctx") or {})}
