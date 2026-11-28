"""Giọng đọc qua ElevenLabs API (gọi trực tiếp, không lưu file). Khoá: biến môi trường ELEVENLABS_API_KEY.

Giọng mỗi người: ELEVEN_VOICE_<TÊN> (vd ELEVEN_VOICE_TRO_GIANG), mặc định là giọng premade bên dưới.
Model: ELEVEN_MODEL (mặc định eleven_flash_v2_5). Không ghi log khoá hay nội dung.
"""
import json
import os
import urllib.error
import urllib.request

DEFAULT_VOICES = {
    "tro_giang": "21m00Tcm4TlvDq8ikWAM",  # Rachel — nữ, ấm
    "an": "EXAVITQu4vr4xnSDxMaL",         # Bella
    "binh": "TxGEqnHWrfWFTfGW9XjX",       # Josh
    "chi": "MF3mGyEYCl7XYWbV9V6O",        # Elli
    "khoa": "ErXwobaYiN019PkySvjV",       # Antoni
    "linh": "AZnzlk1XvdvUeBnXmlld",       # Domi
    "tu": "VR6AewLTigWG4xSOukaG",         # Arnold
    "mai": "pNInz6obpgDQGcFmaJgB",        # Adam (đổi bằng ELEVEN_VOICE_MAI nếu muốn giọng nữ khác)
}
URL = "https://api.elevenlabs.io/v1/text-to-speech/%s?output_format=mp3_44100_64"
TIMEOUT = 20


def voice_id(who: str) -> str:
    return os.environ.get("ELEVEN_VOICE_" + who.upper(), "").strip() or DEFAULT_VOICES.get(who, DEFAULT_VOICES["tro_giang"])


def _post(who, payload, key):
    req = urllib.request.Request(
        URL % voice_id(who), data=json.dumps(payload).encode("utf-8"),
        headers={"xi-api-key": key, "Content-Type": "application/json", "Accept": "audio/mpeg"}, method="POST")
    with urllib.request.urlopen(req, timeout=TIMEOUT) as r:
        return r.read()


def eleven_tts(who: str, text: str) -> bytes:
    key = os.environ.get("ELEVENLABS_API_KEY", "").strip()
    if not key:
        raise RuntimeError("chưa có ELEVENLABS_API_KEY")
    payload = {"text": text[:600], "model_id": os.environ.get("ELEVEN_MODEL", "").strip() or "eleven_flash_v2_5",
               "language_code": "vi"}
    try:
        return _post(who, payload, key)
    except urllib.error.HTTPError as e:
        if e.code in (400, 422) and "language_code" in payload:  # model không nhận language_code → thử lại không có
            payload.pop("language_code")
            return _post(who, payload, key)
        raise
