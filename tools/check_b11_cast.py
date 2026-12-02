"""Build real native scenes with core + species Foundry actors in both aspects."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
def run(args, ok=True):
    p = subprocess.run(args, cwd=ROOT, capture_output=True, text=True, timeout=120)
    if (p.returncode == 0) != ok:
        raise RuntimeError(f'unexpected status {p.returncode}: {p.stdout}\n{p.stderr}')
    return p

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--out', required=True, type=Path)
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    records = []
    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        pins = []
        for collection in ('b7-people', 'b8-pilots'):
            source = json.loads((ROOT/'foundry/collections'/f'{collection}.json').read_text(encoding='utf-8'))[0]
            path = tmp/f'{collection}.json'
            path.write_text(json.dumps(source), encoding='utf-8')
            pins.append(json.loads(run(['node','foundry/b11-cast.mjs','pin',str(path)]).stdout))
        for width,height in ((1920,1080),(1080,1920)):
            scene = {'id':f'foundry-{width}', 'width':width, 'height':height,
                     'characters':[{'name':'hero','foundry':pins[0],'x':width*.35},
                                   {'name':'animal','foundry':pins[1],'x':width*.7}],
                     'script':[{'who':'hero','do':[['idle',1]]},{'who':'animal','do':[['idle',1]]}]}
            path = tmp/'scene.json'
            path.write_text(json.dumps(scene),encoding='utf-8')
            out = args.out.resolve()/str(width)
            run([sys.executable,'tools/scene.py',str(path),'-o',str(out)])
            reports = list(out.glob('foundry-cast-*.json'))
            assert len(reports)==1
            report = json.loads(reports[0].read_text(encoding='utf-8'))
            loader = reports[0].with_suffix('.js')
            assert hashlib.sha256(loader.read_bytes()).hexdigest()==report['digest']
            timings = json.loads((out/'timings.json').read_text())
            assert timings['duration']>0
            records.append({'width':width,'height':height,'duration':timings['duration'],'digest':report['digest']})
            scene['characters'][0]['foundry']['digest']='0'*64
            path.write_text(json.dumps(scene),encoding='utf-8')
            bad = tmp/'bad'
            run([sys.executable,'tools/scene.py',str(path),'-o',str(bad)],ok=False)
            assert not bad.exists()
            scene['characters'][0]['foundry']['digest']=report['rows'][0]['ref']['digest']
    (args.out/'report.json').write_text(json.dumps(records,indent=2),encoding='utf-8')
    print(json.dumps(records))

if __name__=='__main__':
    main()
