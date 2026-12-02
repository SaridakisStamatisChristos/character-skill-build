#!/usr/bin/env python3
"""Real browser motion and costume evidence for every expanded core candidate."""
import argparse, hashlib, json, subprocess, tempfile
from pathlib import Path
from check_b7_people import SETUP, evaluate, digest
from chrome_run import Page45
ROOT=Path(__file__).resolve().parents[1]
def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--chrome',required=True);p.add_argument('--out',required=True,type=Path);a=p.parse_args()
    a.out.mkdir(parents=True,exist_ok=False)
    defs=json.loads((ROOT/'foundry/collections/b113-people.json').read_text())
    meta={x['characterId']:x for x in json.loads((ROOT/'foundry/collections/b113-people-metadata.json').read_text())['entries']}
    humans=[d for d in defs if d['family']=='human'];pets=[d for d in defs if d['family']=='pet']
    report={'status':'FAIL','visualReview':'PENDING','primary':[],'alternate':[],'pets':[]}
    def run(batch,mode,i,work):
        inp=work/'input.json';inp.write_text(json.dumps(batch));html=work/f'{mode}-{i}.html'
        subprocess.run(['node','foundry/cli.mjs','preview',str(inp),str(html)],cwd=ROOT,check=True)
        with Page45(html.as_uri(),a.chrome,size=(1600,1300),wait_js="['DONE','ERROR'].includes(document.title)",timeout=120) as page:
            evaluate(page,SETUP.replace('acePreview.length!==12',f'acePreview.length!=={len(batch)}'))
            if mode=='pets':
                rows=evaluate(page,"""acePreview.map(p=>{const actions=[];for(const action of p.actor.metadata.actions){p.build(action);const frames=[0,.37,.73,1,.37,0].map(f=>{p.seek(f);return aceB7.sample(p)});if(JSON.stringify(frames[1])!==JSON.stringify(frames[4])||JSON.stringify(frames[0])!==JSON.stringify(frames[5]))throw Error(p.actor.characterId+' replay '+action);if(action!=='idle'&&JSON.stringify(frames[0].geometry)===JSON.stringify(frames[1].geometry)&&JSON.stringify(frames[0].geometry)===JSON.stringify(frames[2].geometry))throw Error('no motion '+action);actions.push(action)}p.build('idle');p.seek(0);return {id:p.actor.characterId,fingerprint:p.actor.definition.visualFingerprint,geometry:aceB7.sample(p).geometry,actions}})""")
                sheets=[('idle',0),('walk',.37)]
            else:
                rows=evaluate(page,'aceB7.check()');sheets=[('rest',0),('wave',.37),('walk',.37)]
            for row in rows:row['geometryDigest']=digest(row.pop('geometry'))
            if len(rows)!=len(batch):raise RuntimeError('missing rows')
            for action,frac in sheets:
                if mode=='pets':evaluate(page,f"(acePreview.forEach(p=>{{p.build('{action}');p.seek({frac})}}),true)")
                else:evaluate(page,'aceB7.sheet('+','.join(json.dumps(x) for x in [action,frac,f'{mode} {i} {action}'])+')')
                data=page.capture()
                if not data.startswith(b'\x89PNG\r\n\x1a\n') or len(data)<4096:raise RuntimeError('invalid screenshot')
                (a.out/f'{mode}-{i}-{action}.png').write_bytes(data)
            if page.errors():raise RuntimeError(str(page.errors()))
            return rows
    try:
        with tempfile.TemporaryDirectory() as work:
            work=Path(work)
            for i in range(0,len(humans),12):
                batch=humans[i:i+12];report['primary']+=run(batch,'primary',i,work)
                alt=json.loads(json.dumps(batch))
                for d in alt:
                    d['wardrobe']['outfitId']=meta[d['characterId']]['alternateOutfit'];d.pop('assets',None)
                report['alternate']+=run(alt,'alternate',i,work)
            report['pets']=run(pets,'pets',0,work)
        left={x['id']:x for x in report['primary']};right={x['id']:x for x in report['alternate']}
        if len(left)!=78 or left.keys()!=right.keys() or len(report['pets'])!=5:raise RuntimeError('incomplete cast')
        if len({x['geometryDigest'] for x in left.values()})!=78:raise RuntimeError('duplicate geometry')
        if any(left[k]['fingerprint']!=right[k]['fingerprint'] or left[k]['geometryDigest']==right[k]['geometryDigest'] for k in left):raise RuntimeError('wardrobe identity or motion failure')
        report['status']='PASS'
    except Exception as e:
        report['error']=str(e);raise
    finally:
        report['screenshots']={x.name:hashlib.sha256(x.read_bytes()).hexdigest() for x in sorted(a.out.glob('*.png'))};(a.out/'report.json').write_text(json.dumps(report,indent=2)+'\n')
    print(json.dumps({'status':report['status'],'newHumans':78,'newPets':5,'costumeVariants':78,'screenshots':len(report['screenshots']),'visualReview':'PENDING'}))
if __name__=='__main__':main()
