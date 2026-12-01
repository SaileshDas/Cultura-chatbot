import unittest
import json
import base64
import os
import io
from tts_server import app, sanitize_text_for_speech, DEFAULT_VOICE

class TestTTSServer(unittest.TestCase):
    def setUp(self):
        self.app = app.test_client()
        self.app.testing = True

    def test_sanitize_text(self):
        sample = """
# Welcome to Karnataka
Here is **bold** text and *italic* text.
Check this out: [Hampi](https://en.wikipedia.org/wiki/Hampi)
![Image](https://example.com/pic.jpg)
`inline code`
* Bullet 1
* Bullet 2
1. Numbered 1
"""
        cleaned = sanitize_text_for_speech(sample)
        self.assertNotIn("**", cleaned)
        self.assertNotIn("*italic*", cleaned)
        self.assertNotIn("#", cleaned)
        self.assertNotIn("![Image]", cleaned)
        self.assertIn("Hampi", cleaned)
        self.assertIn("bold text", cleaned)

    def test_health_check(self):
        response = self.app.get('/api/health')
        self.assertEqual(response.status_code, 200)
        data = response.get_json()
        self.assertEqual(data.get('status'), 'ok')
        self.assertEqual(data.get('engine'), 'edge-tts')
        self.assertTrue(data.get('available'))

    def test_list_voices(self):
        response = self.app.get('/api/voices')
        self.assertEqual(response.status_code, 200)
        data = response.get_json()
        voices = data.get('voices', [])
        self.assertGreater(len(voices), 0)
        voice_ids = [v['id'] for v in voices]
        self.assertIn('en-IN-PrabhatNeural', voice_ids)

    def test_generate_tts_missing_payload(self):
        response = self.app.post('/api/generate-tts', json={})
        self.assertEqual(response.status_code, 400)
        data = response.get_json()
        self.assertIn('error', data)

    def test_generate_tts_live(self):
        # Test real Edge TTS generation with short prompt
        response = self.app.post('/api/generate-tts', json={
            'text': 'Namaskara! Welcome to Karnataka.'
        })
        self.assertEqual(response.status_code, 200)
        data = response.get_json()
        self.assertEqual(data.get('status'), 'success')
        self.assertEqual(data.get('engine'), 'edge-tts')
        self.assertTrue(len(data.get('audio_base64', '')) > 100)
        # Verify base64 decoded is non-empty binary
        audio_bytes = base64.b64decode(data['audio_base64'])
        self.assertGreater(len(audio_bytes), 500)

    def test_transcribe_missing_audio(self):
        response = self.app.post('/api/transcribe', data={})
        self.assertEqual(response.status_code, 400)
        data = response.get_json()
        self.assertIn('error', data)

    def test_transcribe_audio_live(self):
        # 1. Generate audio with Edge TTS
        tts_res = self.app.post('/api/generate-tts', json={'text': 'Hello Karnataka'})
        tts_data = tts_res.get_json()
        audio_bytes = base64.b64decode(tts_data['audio_base64'])

        # 2. Transcribe with Whisper
        trans_res = self.app.post('/api/transcribe', data={
            'audio': (io.BytesIO(audio_bytes), 'test.mp3')
        })
        self.assertEqual(trans_res.status_code, 200)
        trans_data = trans_res.get_json()
        self.assertEqual(trans_data.get('status'), 'success')
        self.assertEqual(trans_data.get('engine'), 'whisper')
        self.assertIn('Karnataka', trans_data.get('text', ''))

if __name__ == '__main__':
    unittest.main()
