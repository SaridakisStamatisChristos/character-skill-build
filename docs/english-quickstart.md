# English local quickstart

Use a checkout of the owner fork. This is a Campaign B candidate, not an accepted release. Consult [STATE](campaign-b/STATE.md) for observed gates. Original upstream: https://github.com/tinhthanh/character-skill-build; retain its MIT notice and vendored third-party notices.

## Linux
Install Python 3, a local Chrome/Chromium, and FFmpeg/ffprobe as required for the selected media operations. Node and the pinned HyperFrames CLI are needed for lint/render, not basic SVG authoring. Install dependencies before offline work.
```sh
python3 tools/build.py
python3 tools/serve.py
```
Open http://127.0.0.1:8300/studio/ and use Save, Undo, Reset and Download config. The server is loopback-only; do not expose it to other hosts. The legacy save endpoint is not yet B11-hardened.

## Windows PowerShell
```powershell
python tools/build.py
python tools/serve.py
```
Set `$env:CHROME_BIN` to the actual local Chrome executable when using the Python browser tools. Shell-based upstream suites require a compatible POSIX shell and its utilities; native Windows parity is a separate qualification gate, not implied by these commands. Keep FFmpeg on PATH for media work.

## English data-first authoring
```sh
python tools/scene.py examples/scene-3d/scene.en.json
python tools/scene.py examples/scene-presenter/scene.en.json
python tools/scene.py examples/scene-vertical/scene.en.json
python tools/scene.py examples/scene-interact/scene.en.json
python tools/scene.py examples/scene/scene.en.json
python tools/scene.py examples/scene-ride/scene.en.json
```
These six English examples retain the legacy cast, action and camera structures. They use explicit estimated dialogue durations, not speech audio; they do not prove lip-sync or film qualification. Original scene.json files and their audio are untouched regression fixtures. The ride example already has no dialogue. To use actual speech, supply a local WAV in an `audio` field, with matching dialogue text; use the existing Studio Kokoro production path for English speech generation. `voice-tts` remains an explicit legacy Vietnamese adapter. No new TTS dependency.

For the legacy shorthand grammar:
```sh
python tools/script.py examples/scene/english-shorthand.txt --no-build
```
The vocabulary is intentionally compatible with the original [grammar](legacy/script-grammar-vi.md). JSON remains the preferred English-keyed input.

## Authoring and verification references
- [Character creation and skill](../SKILL.md)
- [Drawing and attachment slots](../references/slots.md)
- [Actions and signatures](../references/actions.md)
- [Scene and camera reference](../references/hyperframes.md)
- [Lighting](../references/lighting.md)

Use local assets only, pin exact revisions, inspect pose sheets, and run targeted local regression checks before full qualification. The action catalog is a demo catalog, not a count of distinct registered actions. Existing CLI options and machine-output keys remain stable. Full core tests and B0 parity remain mandatory. No hosted CI is initiated by these instructions.
