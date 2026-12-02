#!/usr/bin/env python3
"""B11.05 independent native browser motion/attachment and full asset coverage."""
import argparse, hashlib, json, subprocess, tempfile
from pathlib import Path
from chrome_run import Page45
from check_b72_assets import SETUP, evaluate, digest
ROOT=Path(__file__).resolve().parents[1]
def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--chrome',required=True)
    parser.add_argument('--out',required=True,type=Path)
    args=parser.parse_args();args.out.mkdir(parents=True,exist_ok=False)
    catalog=json.loads((ROOT/'foundry/collections/b72-catalog.json').read_text(encoding='utf-8'))['assets']
    by={k:[a for a in catalog if a['kind']==k] for k in ('hair','clothing','accessory','face','expression')}
    if {k:len(v) for k,v in by.items()}!={'hair':50,'clothing':100,'accessory':100,'face':4,'expression':30}:raise RuntimeError('catalog coverage')
    def ref(kind,i):
        a=by[kind][i%len(by[kind])]
        return {k:a[k] for k in ('id','digest')}
    # Two distinct body types, no palette variants counted as new assets.
    models=[d for d in json.loads((ROOT/'foundry/collections/b7-people.json').read_text(encoding='utf-8')) if d['morphology']['faceDetail']=='none']
    a=models[0];b=next(d for d in models if d['morphology']['bodyPreset']!=a['morphology']['bodyPreset'])
    rows=[{'characterId':(a if i%2==0 else b)['characterId'],'selection':{'schemaVersion':1,'hair':ref('hair',i),'clothing':ref('clothing',i),'accessories':[ref('accessory',i)],'face':ref('face',i),'expression':ref('expression',i)}} for i in range(100)]
    evidence=[];report={'status':'FAIL','visualReview':'PENDING','rows':evidence}
    try:
        with tempfile.TemporaryDirectory() as temp:
            temp=Path(temp)
            for batch_start in range(0,len(rows),8):
                batch=rows[batch_start:batch_start+8];source=temp/'selection.json';source.write_text(json.dumps(batch),encoding='utf-8');page=temp/f'batch-{batch_start}.html'
                subprocess.run(['node','foundry/b72-cli.mjs','preview',str(source),str(page)],cwd=ROOT,check=True)
                with Page45(page.as_uri(),args.chrome,size=(1600,1250),wait_js="['DONE','ERROR'].includes(document.title)",timeout=120) as chrome:
                    evaluate(chrome,SETUP.replace('aceVisual.length!==8',f'aceVisual.length!=={len(batch)}'))
                    results=evaluate(chrome,'b72.check()')
                    if len(results)!=len(batch):raise RuntimeError('missing actors')
                    for i,(row,requested) in enumerate(zip(results,batch)):
                        if row['selection']!=requested['selection'] or row['id']!=requested['characterId']:raise RuntimeError('wrong rendered selection')
                        row['geometryDigest']=digest(row.pop('geometry'));row['index']=batch_start+i
                        evidence.append(row)
                    # Reject detached/empty geometry and confirm visible marks in actual DOM, not merely serialized strings.
                    evaluate(chrome,r"""(()=>{for(const p of aceVisual){p.rest();const svg=p.actor.rig.svg,groups=[svg.querySelector('g[id$="-tocTruoc"]'),svg.querySelector('g[id$="-phuKien"]')];for(const g of groups){const box=g.getBBox(),matrix=g.getCTM();if(!matrix||!Number.isFinite(box.width)||box.width<=0||box.height<=0)throw Error('missing attachment geometry');}const art=[...svg.querySelectorAll('path')].filter(e=>b72.visible(e));if(!art.some(e=>e.getTotalLength()>1))throw Error('no visible paths');}return true})()""")
                    for kind,fraction,label in [('rest',0,'front'),('rest',.65,'turn'),('wave',.37,'wave'),('walk',.37,'walk'),('sitDown',1,'sit')]:
                        evaluate(chrome,'b72.sheet('+','.join(json.dumps(x) for x in (kind,fraction,f'Visual library {batch_start+1}–{batch_start+len(batch)} {label}'))+')')
                        image=chrome.capture()
                        if not image.startswith(b'\x89PNG\r\n\x1a\n') or len(image)<4096:raise RuntimeError('invalid screenshot')
                        (args.out/f'{batch_start:03d}-{label}.png').write_bytes(image)
                    if chrome.errors():raise RuntimeError(str(chrome.errors()))
        counts={}
        for kind in by:
            observed={r['selection'][kind]['id'] for r in evidence} if kind!='accessory' else {a['id'] for r in evidence for a in r['selection']['accessories']}
            if observed!={a['id'] for a in by[kind]}:raise RuntimeError('missing '+kind)
            counts[kind]=len(observed)
        if len(evidence)!=100 or len({r['geometryDigest'] for r in evidence})!=100:raise RuntimeError('duplicate complete visual geometry')
        report.update(status='PASS',coverage=counts,actionChecks=sum(len(r['actions']) for r in evidence))
    except Exception as exc:
        report['error']=str(exc);raise
    finally:
        report['screenshots']={p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(args.out.glob('*.png'))}
        (args.out/'report.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
    print(json.dumps({k:v for k,v in report.items() if k not in ('rows','screenshots')}))
if __name__=='__main__':main()
