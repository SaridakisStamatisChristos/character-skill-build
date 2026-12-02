#!/usr/bin/env python3
"""Actual native scene qualification of every admitted stationary acting recipe."""
import argparse,copy,hashlib,json,sys,tempfile
from pathlib import Path
from chrome_run import Page45,find_chrome
from check_b72_assets import evaluate
from check_b116_look import run,ROOT

ORACLE=r"""(spec=>{const tl=Object.values(window.__timelines)[0],turns=window.__sceneTimings.turns;if(turns.length!==spec.length||talk.turns.length!==spec.length)throw Error('unexpected turns '+JSON.stringify(turns));const out=[];
for(let i=0;i<spec.length;i++){
 const e=spec[i],host=document.getElementById(e.name),svg=host?.querySelector('svg');if(!svg||!svg.isConnected)throw Error('missing actor SVG '+e.name);
 const actual=talk.turns[i].steps.map(x=>x.name);let at=0;for(const n of actual){if(n===e.steps[at])at++}if(at!==e.steps.length)throw Error('native step order mismatch '+e.id+' '+JSON.stringify({actual,expected:e.steps}));
 const [start,end]=turns[i];if(!(end>start))throw Error('empty turn '+e.id);
 const sig=t=>{tl.seek(t,true);const b=svg.getBoundingClientRect();if(!(b.width>0&&b.height>0)||b.left<-.5||b.right>innerWidth+.5)throw Error('invalid actor bounds '+e.id);const nodes=[...svg.querySelectorAll('path,ellipse,circle,line,rect,polygon,polyline')].filter(n=>{if(n.closest('defs,clipPath,mask,pattern,marker'))return false;for(let p=n;p&&p!==svg;p=p.parentElement){const s=getComputedStyle(p);if(s.display==='none'||s.visibility==='hidden'||Number(s.opacity)===0)return false}return true;});if(nodes.length<10)throw Error('empty visible geometry '+e.id);return JSON.stringify(nodes.map(n=>{const a=[...n.attributes].map(x=>[x.name,x.value]);if(a.some(x=>/NaN|Infinity|undefined/.test(x[1])))throw Error('invalid SVG '+e.id);const m=n.getCTM();return [n.tagName,a,m.a,m.b,m.c,m.d,m.e,m.f]}));};
 const times=[.05,.25,.45,.65,.85,.95].map(f=>start+(end-start)*f),states=times.map(sig);
 if(new Set(states).size<2)throw Error('no visible acting motion '+e.id);
 for(let j=times.length-1;j>=0;j--)if(sig(times[j])!==states[j])throw Error('reverse mismatch '+e.id+' '+j);
 for(const j of [2,0,5,1,4,3])if(sig(times[j])!==states[j])throw Error('random mismatch '+e.id+' '+j);
 out.push({id:e.id,steps:actual,samples:states.length,visibleSignatures:new Set(states).size,duration:end-start});
}
tl.seek((turns[0][0]+turns[0][1])/2,true);return out;})(SPEC)"""

def read(name):return json.loads((ROOT/'foundry/collections'/f'{name}.json').read_text(encoding='utf-8'))

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--chrome',default=find_chrome());p.add_argument('--out',type=Path,required=True);a=p.parse_args();a.out=a.out.resolve();a.out.mkdir(parents=True,exist_ok=False)
    report={'status':'FAIL','scenes':[],'negativeControls':0}
    try:
        catalog=json.loads(run(['node','foundry/b11-cast.mjs','acting-list']).stdout)
        raw={e['id']:e for e in read('b10-acting')['composites']}
        assert len(catalog)==30
        with tempfile.TemporaryDirectory() as temp:
            temp=Path(temp);src=temp/'scene.json';definition=temp/'definition.json'
            def pin(d):
                definition.write_text(json.dumps(d),encoding='utf-8')
                return json.loads(run(['node','foundry/b11-cast.mjs','pin',str(definition)]).stdout)
            people=read('b113-people')
            humans=[pin(d) for d in [d for d in people if d['family']=='human'][:3]]
            art=read('b72-catalog')['assets']
            def asset(id):
                e=next(x for x in art if x['id']==id);return {'id':e['id'],'digest':e['digest']}
            visual=pin({'family':'human','base':people[3],'selection':{'schemaVersion':1,'hair':asset('french_twist'),'clothing':asset('lantern_robe'),'face':asset('freckles'),'accessories':[asset('star_pin')],'expression':asset('hope')}})
            animals={f:pin(d) for f,d in zip(('dog','cat','rabbit'),read('b8-pilots'))}
            # Interleave animal and human entries, then check every admitted
            # recipe at least once with real pinned actors in native scenes.
            h=[e for e in catalog if e['family']=='human'];pets=[e for e in catalog if e['family']!='human']
            order=[]
            while h or pets:
                order.extend(h[:2]);del h[:2]
                if pets:order.append(pets.pop(0))
            groups=[order[i:i+3] for i in range(0,len(order),3)]
            groups.append(groups[0]) # same mixed recipe workload in opposite aspect
            for i,group in enumerate(groups):
                w,height=(1920,1080) if i%2==0 else (1080,1920)
                if i==len(groups)-1:w,height=1080,1920
                characters=[];script=[];spec=[]
                for j,e in enumerate(group):
                    name=f'actor{j}'
                    ref=(visual if (i+j)%3==0 else humans[j%3]) if e['family']=='human' else animals[e['family']]
                    characters.append({'name':name,'foundry':ref,'x':w*(j+.5)/len(group),'height':150})
                    recipe={'id':e['id'],'digest':e['digest']}
                    script.append({'who':name,'do':[['aceAct',recipe]]})
                    spec.append({'name':name,'id':e['id'],'steps':[s[0] if isinstance(s,list) else s for s in raw[e['id']]['steps']]})
                scene={'id':f'acting-{i}','width':w,'height':height,'camera':False,'characters':characters,'script':script}
                src.write_text(json.dumps(scene),encoding='utf-8');out=a.out/str(i)
                run([sys.executable,'tools/scene.py',str(src),'-o',str(out)])
                meta=next(out.glob('foundry-cast-*.json'));data=json.loads(meta.read_text(encoding='utf-8'))
                assert hashlib.sha256(meta.with_suffix('.js').read_bytes()).hexdigest()==data['digest']
                assert [row['acting']['pin']['id'] for row in data['rows']]==[e['id'] for e in group]
                with Page45((out/'index.html').as_uri(),a.chrome,size=(w,height),wait_js='window.__sceneTimings',timeout=120) as page:
                    rows=evaluate(page,ORACLE.replace('SPEC',json.dumps(spec)))
                    png=page.capture();assert png.startswith(b'\x89PNG\r\n\x1a\n') and len(png)>1000
                    (out/'acting.png').write_bytes(png)
                    if page.errors():raise RuntimeError(str(page.errors()))
                report['scenes'].append({'aspect':f'{w}:{height}','recipes':rows})
                (a.out/'report.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
                if i==0:
                    def negative(label,mutate):
                        bad=copy.deepcopy(scene);mutate(bad);src.write_text(json.dumps(bad),encoding='utf-8');target=temp/label
                        run([sys.executable,'tools/scene.py',str(src),'-o',str(target)],False);assert not target.exists()
                        report['negativeControls']+=1
                    negative('stale',lambda s:s['script'][0]['do'][0][1].update(digest='0'*64))
                    negative('duplicate',lambda s:s['script'].append(copy.deepcopy(s['script'][0])))
                    negative('camera',lambda s:s.update(camera=True))
                    negative('overlap',lambda s:s['characters'][1].update(x=s['characters'][0]['x']))
                    negative('unqualified',lambda s:s['script'][0]['do'][0].append({'args':[]}))
                    negative('direct',lambda s:s['script'][0].update(do=['salute']))
                    negative('together',lambda s:s['script'].__setitem__(0,{'together':[s['script'][0]]}))
                    negative('wrong-family',lambda s:s['script'][0]['do'][0].__setitem__(1,{'id':next(e['id'] for e in catalog if e['family']=='cat'),'digest':next(e['digest'] for e in catalog if e['family']=='cat')}))
                    negative('moving-other',lambda s:s['script'][1].update(do=[['walk',4,50]]))
            qualified={e['id'] for row in report['scenes'] for e in row['recipes']}
            assert qualified=={e['id'] for e in catalog}
        report['status']='PASS';report['qualifiedRecipes']=len(qualified)
    except Exception as exc:report['error']=str(exc);raise
    finally:(a.out/'report.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
    print(json.dumps({'status':report['status'],'qualifiedRecipes':report['qualifiedRecipes'],'scenes':len(report['scenes']),'negativeControls':report['negativeControls']}))
if __name__=='__main__':main()
