"""Strict audio duration is additive; legacy compiler fallbacks remain unchanged."""
import math
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch
import wave

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'tools'))
from scenelib.audio import audio_length, strict_audio_length


class StrictAudioTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.path = Path(self.temp.name) / 'sample.wav'

    def pcm(self, frames=8000):
        with wave.open(str(self.path), 'wb') as out:
            out.setnchannels(1)
            out.setsampwidth(2)
            out.setframerate(8000)
            out.writeframes(b'\x00\x00' * frames)

    def test_exact_pcm_duration(self):
        self.pcm(2000)
        self.assertEqual(strict_audio_length(self.path), 0.25)
        self.assertEqual(audio_length(str(self.path)), 0.25)

    def test_empty_and_truncated_pcm(self):
        self.pcm(0)
        with self.assertRaises(ValueError):
            strict_audio_length(self.path)
        self.pcm()
        self.path.write_bytes(self.path.read_bytes()[:-3])
        with self.assertRaises(ValueError):
            strict_audio_length(self.path)

    def test_missing_and_corrupt(self):
        with self.assertRaises(ValueError):
            strict_audio_length(self.path)
        self.path.write_bytes(b'RIFF\x00\x00\x00\x00WAVE')
        with self.assertRaises(ValueError):
            strict_audio_length(self.path)

    def test_ffprobe_negative_controls(self):
        self.path.write_bytes(b'non-wav')
        for value in ('nan', 'inf', '-1', '0', 'N/A', ''):
            with self.subTest(value=value), patch('scenelib.audio.subprocess.run') as probe:
                probe.return_value = subprocess.CompletedProcess([], 0, stdout=value)
                with self.assertRaises(ValueError):
                    strict_audio_length(self.path)
        with patch('scenelib.audio.subprocess.run', side_effect=FileNotFoundError):
            with self.assertRaises(ValueError):
                strict_audio_length(self.path)
            self.assertEqual(audio_length(str(self.path)), 1.0)

    def test_ffprobe_positive(self):
        self.path.write_bytes(b'non-wav')
        with patch('scenelib.audio.subprocess.run') as probe:
            probe.return_value = subprocess.CompletedProcess([], 0, stdout='1.25')
            self.assertEqual(strict_audio_length(self.path), 1.25)
            self.assertTrue(probe.call_args.kwargs['check'])
            self.assertIn('-protocol_whitelist', probe.call_args.args[0])


if __name__ == '__main__':
    unittest.main()
