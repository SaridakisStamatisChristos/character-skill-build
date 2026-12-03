"""Opt-in B9/B82 world bridge; validate before any output is written."""
import hashlib
import json
import subprocess
from pathlib import Path
from .util import ROOT, fail

def prepare_foundry_world(st, scene):
    if 'foundryEnvironment' not in scene:
        if 'mechanicalCast' in scene or 'cameraTrack' in scene: fail('mechanicalCast and cameraTrack require foundryEnvironment')
        return
    if set(scene) & {'set','background','props','camera','layout','sides','marks','sounds'}:
        fail('Foundry environment cannot be combined with legacy layout or camera options')
    request={'environment':scene['foundryEnvironment'],'mechanical':scene.get('mechanicalCast',[]),'width':scene.get('width',1920),'height':scene.get('height',1080),'cameraTrack':scene.get('cameraTrack',[])}
    try:
        run=subprocess.run(['node',str(Path(ROOT)/'foundry'/'b117-world.mjs'),'compile'],input=json.dumps(request,allow_nan=False).encode(),capture_output=True,timeout=30)
        if run.returncode: fail('Foundry world validation: '+run.stderr.decode(errors='replace').strip())
        report=json.loads(run.stdout)
        if hashlib.sha256(report['loader'].encode()).hexdigest()!=report['digest']: fail('Foundry world compiler digest mismatch')
    except (OSError,ValueError,subprocess.TimeoutExpired) as exc: fail(f'Foundry world compilation failed: {exc}')
    marks={m['id']:m for m in report['marks']}
    actors=scene.get('characters')
    if not isinstance(actors,list) or not actors: fail('Foundry world requires at least one native cast member')
    used=[(m['x'],m['z']) for m in report['mechanical']]
    names={m['name'] for m in report['mechanical']}
    for c in actors:
        if not isinstance(c,dict) or 'foundry' not in c or 'mark' not in c or set(c)-{'name','foundry','mark','height'}:
            fail('Foundry world native cast requires a pinned character and named mark')
        name=c.get('name')
        if not isinstance(name,str) or name in names: fail('duplicate world cast name')
        names.add(name)
        mark=marks.get(c.pop('mark'))
        if not mark or mark['id'] not in ('center','partner','seat','interaction'): fail('unsupported native world mark')
        c['x'],c['z']=mark['x'],mark['z']
        ref=c['foundry']
        if not isinstance(ref,dict): fail('world requires pinned native identity')
        c.setdefault('height',150 if ref.get('kind')=='species' else 300)
        if type(c['height']) not in (int,float) or not 100<=c['height']<=350: fail('world native height outside qualified range')
        used.append((c['x'],c['z']))
    if len(used)!=len(set(used)): fail('duplicate world actor placement')
    # Conservative clearance for new moving tracks. Envelopes may not enter
    # another actor's occupied corridor; legacy one-step scenes are unchanged.
    for m in report['mechanical']:
        seq=m.get('sequence')
        if not seq: continue
        lo=m['x']+seq['min']*m['height']/330-55
        hi=m['x']+seq['max']*m['height']/330+55
        for x,z in used:
            if (x,z)==(m['x'],m['z']): continue
            if abs(z-m['z'])<100 and lo-55<x<hi+55: fail('mechanical travel enters another actor corridor')
        for other in report['mechanical']:
            if other['name']==m['name'] or not other.get('sequence'): continue
            o=other['sequence'];a=other['x']+o['min']*other['height']/330-55;b=other['x']+o['max']*other['height']/330+55
            if abs(other['z']-m['z'])<100 and max(lo,a)<min(hi,b): fail('mechanical travel corridors overlap')
    for entry in scene.get('script') or []:
        turns=entry.get('together',[]) if isinstance(entry,dict) and 'together' in entry else [entry]
        for turn in turns:
            if not isinstance(turn,dict) or set(turn)-{'who','do','say','audio','dur'}: fail('world uses fixed native camera and explicit native actions')
            if turn.get('who') in {m['name'] for m in report['mechanical']}: fail('mechanical actors use explicit tracks, not native dialogue turns')
            for step in turn.get('do',[]):
                action=step[0] if isinstance(step,list) and step else step
                if action not in ('idle','wave','express','aceProfile'): fail('world native action not qualified: '+str(action))
    scene.pop('foundryEnvironment');scene.pop('mechanicalCast',None);scene.pop('cameraTrack',None);scene['set']={}
    st.keep(foundry_world=report)

def write_foundry_world(st,out):
    report=getattr(st,'foundry_world',None)
    if not report:return
    digest=report['digest'];name=f'foundry-world-{digest}.js'
    meta={k:v for k,v in report.items() if k!='loader'}
    for filename,data in [(name,report['loader'].encode()),(f'foundry-world-{digest}.json',(json.dumps(meta,sort_keys=True,ensure_ascii=False,indent=2)+'\n').encode())]:
        path=Path(out)/filename
        if path.is_symlink():fail('Foundry world output symlink rejected')
        try:
            with path.open('xb') as f:f.write(data)
        except FileExistsError:
            if not path.is_file() or path.read_bytes()!=data:fail('Foundry world asset conflict')
    st.keep(foundry_world_asset=name)
