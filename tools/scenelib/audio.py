"""Voice lines (voice-tts), audio lengths and the per-action sound clips."""
import hashlib, math, os, re, shutil, subprocess, wave
from .assets import copy_asset
from .util import fail, slug


def audio_length(path):
    """Legacy duration in seconds: read WAV directly, otherwise query ffprobe; fall back to 1 s."""
    try:
        with wave.open(path) as clip: return clip.getnframes() / clip.getframerate()
    except Exception: pass
    try:
        done = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path], capture_output=True, text=True)
        return float(done.stdout.strip())
    except Exception: return 1.0


def strict_audio_length(path):
    """Measure a local audio file or raise ValueError; never synthesize a duration.

    Unlike audio_length(), this opt-in contract rejects missing, empty, truncated
    and non-finite media. Legacy scene timing continues to use audio_length().
    """
    filename = os.path.abspath(os.fspath(path))
    if not os.path.isfile(filename):
        raise ValueError(f'not a local audio file: {filename}')
    try:
        with wave.open(filename, 'rb') as clip:
            frames, rate = clip.getnframes(), clip.getframerate()
            frame_size = clip.getsampwidth() * clip.getnchannels()
            if frames <= 0 or rate <= 0 or frame_size <= 0:
                raise ValueError('empty or invalid PCM audio')
            remaining = frames
            while remaining:
                count = min(remaining, 65536)
                if len(clip.readframes(count)) != count * frame_size:
                    raise ValueError('truncated PCM audio')
                remaining -= count
            return frames / rate
    except (wave.Error, EOFError):
        # A non-WAV format may be handled by the local ffprobe executable.
        # A recognizable corrupt RIFF/WAVE must not be reinterpreted as valid.
        with open(filename, 'rb') as stream:
            header = stream.read(12)
        if header[:4] == b'RIFF' and header[8:12] == b'WAVE':
            raise ValueError('invalid PCM WAV audio') from None
    try:
        result = subprocess.run(
            ['ffprobe', '-v', 'error', '-protocol_whitelist', 'file',
             '-select_streams', 'a:0', '-show_entries', 'stream=duration',
             '-of', 'default=noprint_wrappers=1:nokey=1', '-i', filename],
            capture_output=True, text=True, timeout=30, check=True)
        seconds = float(result.stdout.strip())
    except (OSError, subprocess.SubprocessError, ValueError) as error:
        raise ValueError(f'could not measure audio duration: {filename}') from error
    if not math.isfinite(seconds) or seconds <= 0:
        raise ValueError(f'invalid audio duration: {filename}')
    return seconds


def place_sounds(html, timings, sounds, base, out, copied):
    """Insert a clip at each matching action start. "who.action" takes precedence over "action".
    Each clip uses its own track so overlapping sounds remain audible."""
    if not sounds: return html, 0
    track = max([int(n) for n in re.findall(r'data-track-index="(\d+)"', html)] + [0]) + 1
    clips = []
    for number, action in enumerate(timings.get('actions', [])):
        spec = sounds.get(f"{action['who']}.{action['name']}") or sounds.get(action['name'])
        if not spec: continue
        name = copy_asset(base, out, spec['file'], copied)
        start, length = float(action['start']) + float(spec.get('at', 0)), audio_length(os.path.join(out, name))
        clips.append(f'  <audio id="sound-{len(clips) + 1}" class="clip" src="{name}" data-start="{start:.2f}" data-duration="{length:.2f}" data-track-index="{track + len(clips)}" data-volume="{float(spec.get("volume", 1)):g}"></audio>')
    if not clips: return html, 0
    marker = '\n\n  <script src="gsap.min.js'
    if marker not in html: marker = '\n\n  <script src="https://cdn.jsdelivr.net/npm/gsap'      # composition created before wave 27
    if marker not in html: fail('could not place the "sounds" clips (the composition has no gsap <script> after its clips)')
    return html.replace(marker, '\n  <!-- "sounds": one clip each time the action plays -->\n' + '\n'.join(clips) + marker, 1), len(clips)


def speak_line(base, who, voice, words, where):
    """Make (once) the voice file of one spoken line with the `voice-tts` command and return its path
    relative to the scene file. The file name carries a hash of the voice and the words, so a line is
    synthesised again only when either changes — TTS output differs from run to run, and a voice that
    changed under a finished scene would move every lip-sync cue and every start time."""
    digest = hashlib.sha256(f'{voice}\n{words}'.encode('utf-8')).hexdigest()[:8]
    relative = os.path.join('voice', f'{slug(who)}-{digest}.wav')
    target = os.path.join(base, relative)
    if os.path.isfile(target): return relative
    program = os.environ.get('VOICE_TTS') or shutil.which('voice-tts') or (os.path.expanduser('~/.local/bin/voice-tts') if os.path.isfile(os.path.expanduser('~/.local/bin/voice-tts')) else None)
    if not program:
        fail(f'{where}: "voice" needs the voice-tts command (Vietnamese text-to-speech), which is not installed.\n'
             '  Install:  uv tool install "git+https://github.com/tinhthanh/voice-process#subdirectory=tts"  &&  voice-tts download-models\n'
             '  Or give the line an "audio" file of your own, or drop "voice" to estimate the mouth from the text.')
    os.makedirs(os.path.dirname(target), exist_ok=True)
    done = subprocess.run([program, 'say', words, '-v', voice, '-o', target, '--sample-rate', '24000'], capture_output=True, text=True)
    if done.returncode != 0 or not os.path.isfile(target):
        fail(f'{where}: voice-tts could not speak this line with voice "{voice}":\n  ' + (done.stderr.strip() or done.stdout.strip() or 'no message').splitlines()[-1] + '\n  (voices: run `voice-tts voices`)')
    print(f'  voice: {relative}  ({voice})')
    return relative
