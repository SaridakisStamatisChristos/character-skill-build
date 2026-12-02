"""Opt-in digest-pinned Foundry cast; no changes to legacy scene paths."""
import hashlib
import json
import subprocess
from pathlib import Path
from .util import ROOT, fail
from .audio import strict_audio_length

def _contains_target(value, names):
    if isinstance(value, str):
        return value.startswith('@') and value[1:] in names
    if isinstance(value, list):
        return any(_contains_target(v, names) for v in value)
    if isinstance(value, dict):
        return any(_contains_target(v, names) for v in value.values())
    return False

def prepare_foundry_cast(st, scene):
    characters = scene.get('characters')
    if not isinstance(characters, list):
        return
    pinned = [c for c in characters if isinstance(c, dict) and 'foundry' in c]
    if not pinned:
        return
    entries = {}
    for c in pinned:
        name = c.get('name')
        if not isinstance(name, str) or name in entries:
            fail('invalid or duplicate Foundry cast name')
        if set(c) - {'name', 'foundry', 'x', 'z', 'height', 'faces', 'side'}:
            fail(f'Foundry cast {name}: unsupported actor options (use pinned wardrobe)')
        if not isinstance(c['foundry'], dict):
            fail(f'Foundry cast {name}: explicit pinned definition required')
        entries[name] = {'name': name, 'ref': c['foundry'], 'steps': []}
    for entry in scene.get('script') or []:
        turns = entry.get('together', []) if isinstance(entry, dict) and 'together' in entry else [entry]
        for turn in turns:
            if not isinstance(turn, dict):
                continue
            who = turn.get('who')
            steps = turn.get('do', [])
            if _contains_target(steps, entries):
                fail('implicit partner actions on Foundry cast are not yet qualified')
            if who not in entries:
                continue
            if set(turn) - {'who', 'do', 'say', 'dur', 'view', 'camera', 'audio'}:
                fail(f'Foundry cast {who}: unsupported turn options')
            ref = entries[who]['ref']
            definition = ref.get('definition', {})
            if 'say' in turn and (not isinstance(definition, dict) or definition.get('family') != 'human'):
                fail('Foundry non-human speech is not supported')
            if 'audio' in turn:
                # The local English TTS pipeline supplies a real audio file.
                # Never invoke voice-tts implicitly or admit external paths.
                audio = turn['audio']
                if not isinstance(turn.get('say'), str) or not turn['say'].strip() or not isinstance(audio, str) or not audio:
                    fail('Foundry audio requires local spoken text and a relative file')
                base = Path(st.args.scene).resolve().parent
                relative = Path(audio)
                if relative.is_absolute() or '..' in relative.parts or '\\' in audio or ':' in audio:
                    fail('Foundry audio path must remain inside scene directory')
                try:
                    path = (base / relative).resolve(strict=True)
                    if not path.is_relative_to(base):
                        fail('Foundry audio escaped scene directory')
                    strict_audio_length(path)
                except (OSError, ValueError) as exc:
                    fail(f'Foundry invalid local audio: {exc}')
            if not isinstance(steps, list):
                fail('Foundry explicit action list required')
            for step in steps:
                entries[who]['steps'].append([step] if isinstance(step, str) else step)
    try:
        payload = json.dumps(list(entries.values()), ensure_ascii=False, allow_nan=False).encode()
        if len(payload) > 2000000:
            fail('Foundry cast exceeds input budget')
        run = subprocess.run(['node', str(Path(ROOT) / 'foundry' / 'b11-cast.mjs'), 'compile'],
                             input=payload, capture_output=True, timeout=30)
        if run.returncode:
            fail('Foundry validation: ' + run.stderr.decode(errors='replace').strip())
        report = json.loads(run.stdout)
        if hashlib.sha256(report['loader'].encode()).hexdigest() != report['digest']:
            fail('Foundry compiler output digest mismatch')
    except (OSError, ValueError, subprocess.TimeoutExpired) as exc:
        fail(f'Foundry cast compilation failed: {exc}')
    rows = {row['name']: row for row in report['rows']}
    for c in pinned:
        row = rows[c['name']]
        c.pop('foundry')
        c['id' if row['family'] == 'human' else 'species'] = row['base']
    st.keep(foundry_cast=rows, foundry_report=report)

def write_foundry_assets(st, out):
    report = getattr(st, 'foundry_report', None)
    if not report:
        return
    digest = report['digest']
    name = f'foundry-cast-{digest}.js'
    meta = {k: v for k, v in report.items() if k != 'loader'}
    for filename, data in [(name, report['loader'].encode()),
                           (f'foundry-cast-{digest}.json', (json.dumps(meta, sort_keys=True, ensure_ascii=False, indent=2)+'\n').encode())]:
        path = Path(out) / filename
        if path.is_symlink():
            fail('Foundry output symlink rejected')
        try:
            with path.open('xb') as f:
                f.write(data)
        except FileExistsError:
            if not path.is_file() or path.read_bytes() != data:
                fail('Foundry content-addressed asset conflict: '+filename)
    st.keep(foundry_asset=name)
