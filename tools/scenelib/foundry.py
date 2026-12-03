"""Opt-in digest-pinned Foundry cast; no changes to legacy scene paths."""
import hashlib
import json
import math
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

def _acting_step(step):
    return step == 'aceAct' or (isinstance(step, list) and bool(step) and step[0] == 'aceAct')

def _acting_turns(scene):
    result = []
    script=scene.get('script')
    if not isinstance(script,list): return result
    for entry in script:
        turns = entry.get('together', []) if isinstance(entry, dict) and 'together' in entry else [entry]
        if not isinstance(turns,list): continue
        for turn in turns:
            if isinstance(turn, dict) and isinstance(turn.get('do'), list) and any(_acting_step(s) for s in turn['do']):
                if entry is not turn or set(turn) != {'who','do'} or len(turn['do']) != 1:
                    fail('aceAct requires a standalone exclusive recipe turn')
                result.append(turn)
    return result

def _validate_acting_scene(scene, pinned, acting_turns):
    if not acting_turns:
        return
    # Deliberately narrow admission: stationary actors, explicit flat marks,
    # no external prop/partner state and no automatic camera changes.
    if scene.get('camera') is not False or set(scene) & {'set','foundryEnvironment','mechanicalCast','cameraTrack','props','layout','sides','marks','sounds','intro','outro','hook'}:
        fail('aceAct production requires a flat scene with camera:false and no additional stage tracks')
    if len(pinned) != len(scene['characters']) or len(pinned) > 8:
        fail('aceAct requires a fully pinned cast of at most eight actors')
    width=scene.get('width',1920)
    height=scene.get('height',1080)
    if type(width) is not int or type(height) is not int or not 360<=width<=3840 or not 360<=height<=3840:
        fail('aceAct invalid frame size')
    named=set()
    for c in pinned:
        x,h=c.get('x'),c.get('height')
        if type(x) not in (int,float) or type(h) not in (int,float) or not math.isfinite(x) or not math.isfinite(h) or not 100<=h<=min(350,height*.8) or not 0<=x<=width:
            fail('aceAct requires explicit bounded x and height for all actors')
        if c.get('name') in named or set(c)-{'name','foundry','x','height'}:
            fail('aceAct requires distinct standing cast members with explicit marks')
        named.add(c.get('name'))
    if any(not isinstance(t.get('who'),str) for t in acting_turns):
        fail('aceAct actor must have an explicit name')
    active={t['who'] for t in acting_turns}
    if not active <= named or len(active)!=len(acting_turns):
        fail('aceAct actor must be pinned and own one recipe per scene')
    for entry in scene.get('script') or []:
        if not isinstance(entry,dict) or 'together' in entry:
            fail('aceAct scene uses sequential standalone turns')
        if not isinstance(entry.get('who'),str): fail('aceAct scene has invalid actor')
        if entry['who'] in active and entry not in acting_turns:
            fail('aceAct actor cannot have another turn in the scene')
        if entry['who'] not in named:
            fail('aceAct scene has unknown actor')
        if entry not in acting_turns:
            if set(entry)-{'who','do','say','audio','dur'} or not isinstance(entry.get('do',[]),list):
                fail('aceAct scene other cast requires stationary standalone turns')
            for step in entry.get('do',[]):
                name=step[0] if isinstance(step,list) and step else step
                if name not in ('idle','wave','express','aceProfile'):
                    fail('aceAct scene other cast must remain at their marks')

def _expand_acting_scene(scene, pinned, acting_turns, rows):
    if not acting_turns:
        return
    width=scene.get('width',1920)
    occupied=[]
    for c in pinned:
        row=rows[c['name']]
        scale=c['height']/(470 if row['family']=='human' else 330)
        half=200*scale
        pad=(row.get('acting') or {}).get('minimumClearance',0)*scale
        lo,hi=c['x']-half-pad,c['x']+half+pad
        if lo<0 or hi>width:
            fail('aceAct mark lacks frame-edge clearance')
        if any(max(lo,a)<min(hi,b) for a,b in occupied):
            fail('aceAct cast marks lack recipe clearance')
        occupied.append((lo,hi))
    for turn in acting_turns:
        recipe=rows[turn['who']].get('acting')
        if not recipe or recipe['pin']!=turn['do'][0][1]:
            fail('aceAct missing compiler-authorized recipe')
        turn['do']=recipe['steps']

def prepare_foundry_cast(st, scene):
    acting_turns=_acting_turns(scene)
    characters = scene.get('characters')
    if not isinstance(characters, list):
        if acting_turns: fail('aceAct requires digest-pinned cast')
        return
    pinned = [c for c in characters if isinstance(c, dict) and 'foundry' in c]
    if not pinned:
        if acting_turns: fail('aceAct requires digest-pinned cast')
        return
    _validate_acting_scene(scene,pinned,acting_turns)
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
    _expand_acting_scene(scene,pinned,acting_turns,rows)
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
