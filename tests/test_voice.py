"""Tests cho codebase/voice.py (ElevenLabs) — không gọi mạng: urllib.request.urlopen được thay bằng hàm giả.

Chạy: python -m unittest tests.test_voice -v
"""
import io
import json
import os
import sys
import unittest
import urllib.error
from unittest import mock

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "codebase"))

import voice  # noqa: E402


class Resp:
    def __init__(self, data=b"MP3"):
        self.data = data

    def read(self):
        return self.data

    def __enter__(self):
        return self

    def __exit__(self, *a):
        return False


def env(**kw):
    base = {k: v for k, v in os.environ.items() if not k.startswith(("ELEVEN", "ELEVENLABS"))}
    base.update(kw)
    return mock.patch.dict(os.environ, base, clear=True)


class VoiceTest(unittest.TestCase):
    def test_request_default(self):
        seen = []
        def fake(req, timeout=None):
            seen.append((req, timeout))
            return Resp(b"abc")
        with env(ELEVENLABS_API_KEY="k1"), mock.patch("urllib.request.urlopen", fake):
            out = voice.eleven_tts("tro_giang", "x" * 900)
        self.assertEqual(out, b"abc")
        req, to = seen[0]
        self.assertEqual(to, 20)
        self.assertIn("/v1/text-to-speech/21m00Tcm4TlvDq8ikWAM?output_format=mp3_44100_64", req.full_url)
        self.assertEqual(req.get_header("Xi-api-key"), "k1")
        p = json.loads(req.data)
        self.assertEqual(p["model_id"], "eleven_flash_v2_5")
        self.assertEqual(p["language_code"], "vi")
        self.assertEqual(len(p["text"]), 600)

    def test_voice_per_speaker_and_override(self):
        ids = {voice.voice_id(w) for w in voice.DEFAULT_VOICES}
        self.assertEqual(len(ids), len(voice.DEFAULT_VOICES))  # mỗi người một giọng
        with env(ELEVEN_VOICE_BINH="custom123", ELEVEN_MODEL="eleven_multilingual_v2", ELEVENLABS_API_KEY="k"):
            self.assertEqual(voice.voice_id("binh"), "custom123")
            seen = []
            with mock.patch("urllib.request.urlopen", lambda r, timeout=None: seen.append(r) or Resp()):
                voice.eleven_tts("binh", "chào")
            self.assertIn("/custom123?", seen[0].full_url)
            self.assertEqual(json.loads(seen[0].data)["model_id"], "eleven_multilingual_v2")

    def test_no_key(self):
        with env(), self.assertRaises(RuntimeError) as c:
            voice.eleven_tts("an", "hi")
        self.assertIn("ELEVENLABS_API_KEY", str(c.exception))

    def test_language_code_retry(self):
        calls = []
        def fake(req, timeout=None):
            calls.append(json.loads(req.data))
            if len(calls) == 1:
                raise urllib.error.HTTPError(req.full_url, 422, "bad", {}, io.BytesIO(b"{}"))
            return Resp(b"ok")
        with env(ELEVENLABS_API_KEY="k"), mock.patch("urllib.request.urlopen", fake):
            self.assertEqual(voice.eleven_tts("an", "hi"), b"ok")
        self.assertIn("language_code", calls[0])
        self.assertNotIn("language_code", calls[1])

    def test_other_error_propagates(self):
        def fake(req, timeout=None):
            raise urllib.error.HTTPError(req.full_url, 401, "no", {}, io.BytesIO(b"{}"))
        with env(ELEVENLABS_API_KEY="k"), mock.patch("urllib.request.urlopen", fake):
            with self.assertRaises(urllib.error.HTTPError):
                voice.eleven_tts("an", "hi")


if __name__ == "__main__":
    unittest.main()
