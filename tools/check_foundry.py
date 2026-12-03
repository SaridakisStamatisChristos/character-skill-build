#!/usr/bin/env python3
"""Real browser Foundry pilot previews; failures are not skipped."""
import argparse
import json
from pathlib import Path
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
PROBE = r"""(() => {
  let context = {phase:"initialization"};
  try {
  if (document.title !== 'DONE' || !Array.isArray(window.acePreview) || acePreview.length !== 4)
    throw Error('Foundry preview did not create all four pilots');
  const results=[];
  for(const p of acePreview){
    const d=p.actor.definition;
    context={actor:d.characterId,phase:"inspect"};
    const svg=p.host.querySelector('svg');
    if(!svg)throw Error('missing SVG '+d.characterId);
    const rect=svg.getBoundingClientRect();
    if(!(rect.width>0&&rect.height>0))throw Error('empty SVG');
    const actions=d.family==='human'?['wave','express','walk']:['wagTail','walk','tiltHead'];
    const snapshots=[];
    for(const action of actions){
      context={actor:d.characterId,action,phase:"build"};
      p.build(action);
      const samples=[];
      for(const f of [0,.37,.73,1,.37,0]){
        context={actor:d.characterId,action,phase:"seek",fraction:f};
        const duration=p.seek(f);
        const state=Object.fromEntries(Object.entries(p.actor.rig.state));
        if(!Number.isFinite(duration)||duration<=0||Object.values(state).some(v=>typeof v==='number'&&!Number.isFinite(v)))throw Error('invalid timeline '+action);
        // Hidden teeth/tongue must have canonical empty paths, not a stale
        // earlier frame's path. Compare actual DOM; no masking or tolerance.
        if(d.family==='human')for(const el of svg.querySelectorAll('path[id$="-rang"],path[id$="-luoi"]')){
          if(el.getAttribute('opacity')==='0'&&el.getAttribute('d')!=='')throw Error('stale hidden mouth geometry '+el.id);
        }
        const geometry=[...svg.querySelectorAll('path,ellipse,circle,rect,g,line,polygon')].map(e=>[e.tagName,...['d','transform','cx','cy','rx','ry','r','x','y','width','height','points','opacity','visibility','display'].map(k=>e.getAttribute(k))]);
        samples.push({f,state,geometry});
      }
      context={actor:d.characterId,action,phase:"seek consistency"};
      for(const [a,b] of [[1,4],[0,5]]) {
        if(JSON.stringify(samples[a])===JSON.stringify(samples[b]))continue;
        const stateKeys=Object.keys(samples[a].state).filter(k=>!Object.is(samples[a].state[k],samples[b].state[k])).slice(0,12);
        const firstGeometry=samples[a].geometry.findIndex((g,i)=>JSON.stringify(g)!==JSON.stringify(samples[b].geometry[i]));
        context={...context,fraction:samples[a].f,stateDiff:stateKeys.map(k=>[k,samples[a].state[k],samples[b].state[k]]),geometryDiff:firstGeometry<0?null:[firstGeometry,samples[a].geometry[firstGeometry],samples[b].geometry[firstGeometry]]};
        throw Error('seek mismatch '+action+' '+d.characterId);
      }
      context={actor:d.characterId,action,phase:"visible motion"};
      if(JSON.stringify(samples[0].geometry)===JSON.stringify(samples[1].geometry)&&JSON.stringify(samples[0].geometry)===JSON.stringify(samples[2].geometry))throw Error('no visible geometric movement '+action);
      snapshots.push({action,geometry:samples[0].geometry});
    }
    p.build(actions[0]);p.seek(.37);
    results.push({id:d.characterId,family:d.family,geometry:snapshots[0].geometry,actions:snapshots.map(x=>x.action)});
  }
  const adult=results.find(x=>x.id==='ace_pilot_adult'),child=results.find(x=>x.id==='ace_pilot_child');
  if(JSON.stringify(adult.geometry)===JSON.stringify(child.geometry))throw Error('geometry not distinct');
  return {ok:true,actors:results.map(({geometry,...rest})=>rest)};
  } catch(error) { return {ok:false,context,error:String(error && error.stack || error)}; }
})()"""

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--chrome', required=True)
    parser.add_argument('--out', required=True, type=Path)
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=False)
    with tempfile.TemporaryDirectory() as work:
        page = Path(work) / 'preview.html'
        subprocess.run(['node', 'foundry/cli.mjs', 'preview', 'foundry/pilots.json', str(page)], cwd=ROOT, check=True)
        result = subprocess.run([sys.executable, 'tools/chrome_run.py', page.as_uri(),
            '--chrome', args.chrome, '--wait', 'DONE,ERROR', '--fail-on-error',
            '--timeout', '120', '--size', '1600x1000', '--eval', PROBE,
            '--log', str(args.out.resolve() / 'page-errors.log'),
            '--screenshot', str(args.out.resolve() / 'pilot-motion.png')],
            cwd=ROOT, text=True, capture_output=True)
        (args.out / 'browser.log').write_text(result.stdout + '\n' + result.stderr, encoding='utf-8')
        if result.returncode:
            print(result.stdout + "\n" + result.stderr, file=sys.stderr)
            raise SystemExit(result.returncode)
        candidates = []
        for line in result.stdout.splitlines():
            try:
                row = json.loads(line)
            except ValueError:
                continue
            if isinstance(row, dict) and isinstance(row.get('ok'), bool):
                candidates.append(row)
        if len(candidates) != 1 or not (args.out / 'pilot-motion.png').is_file():
            raise SystemExit('browser did not return real pilot evidence: ' + result.stdout + '\n' + result.stderr)
        (args.out / 'result.json').write_text(json.dumps(candidates[0], indent=2) + '\n', encoding='utf-8')
        if not candidates[0]['ok']:
            raise SystemExit(json.dumps(candidates[0], indent=2))
    return 0

if __name__ == '__main__':
    sys.exit(main())
