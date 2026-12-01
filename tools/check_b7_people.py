#!/usr/bin/env python3
"""B7 real-Chrome contact sheets and repeatable action/wardrobe verification."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import tempfile

from chrome_run import Page45

ROOT = Path(__file__).resolve().parents[1]
SETUP = r"""(() => {
  if(document.title!=='DONE'||!Array.isArray(window.acePreview)||acePreview.length!==12)throw Error('12 pilots required');
  const style=document.createElement('style');style.textContent='main{grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}.card{padding:8px}.host{max-width:275px}.card h2{font-size:18px;margin:2px}.card small{font-size:11px}button,select,input{display:none}body{margin:16px}';document.head.append(style);
  window.aceB7 = {
    visible(e){for(let q=e;q&&q.tagName!=='svg';q=q.parentElement){const s=getComputedStyle(q);if(s.display==='none'||s.visibility==='hidden'||s.visibility==='collapse'||Number(s.opacity)===0)return false;}return !e.closest('defs,clipPath,mask,pattern,marker');},
    sample(p){
      const svg=p.host.querySelector('svg'),rig=p.actor.rig;
      if(!svg||!svg.isConnected)throw Error('missing svg');
      const box=svg.getBoundingClientRect(),state=Object.fromEntries(Object.entries(rig.state));
      if(!(box.width>0&&box.height>0)||Object.values(state).some(v=>typeof v==='number'&&!Number.isFinite(v)))throw Error('invalid frame');
      const nodes=[...svg.querySelectorAll('path,ellipse,circle,rect,line,polygon,polyline')].filter(e=>this.visible(e));
      if(nodes.length<20)throw Error('empty character drawing');
      const geometry=nodes.map(e=>{
        const values=['d','cx','cy','rx','ry','r','x','y','x1','y1','x2','y2','width','height','points'].map(k=>e.getAttribute(k));
        if(values.some(v=>v&&/NaN|Infinity|undefined/.test(v)))throw Error('invalid SVG coordinate');
        const t=e.getCTM();
        const matrix=[t.a,t.b,t.c,t.d,t.e,t.f];
        if(!matrix.every(Number.isFinite))throw Error('nonfinite transform');
        return [e.tagName,...values,...matrix];
      });
      return {state,geometry};
    },
    rest(p,facing=0){p.build('idle');p.seek(0);p.actor.rig.state.facing=facing;p.actor.rig.render();},
    expression(p,name){
      p.build('idle').kill();p.actor.rig.reset();VGCharacter.seed(p.actor.definition.seed);
      const tl=VGCharacter.sequence(p.actor.rig,[['express',name,1.2]],{breathe:false});
      tl.pause();tl.progress(.44);p.actor.rig.render();tl.kill();
    },
    check(){
      const result=[];
      for(const p of acePreview){
        const id=p.actor.characterId;this.rest(p);
        const initial=this.sample(p),turns=[];
        for(const v of [.65,-.65]){this.rest(p,v);const turn=this.sample(p);if(JSON.stringify(turn.geometry)===JSON.stringify(initial.geometry))throw Error(id+' no facing geometry change');turns.push(v);}
        const actions=[];
        for(const action of ['wave','walk','nod','express','sitDown']){
          p.build(action);
          const frames=[];
          for(const fraction of [0,.37,.73,1,.37,0]){
            const duration=p.seek(fraction);
            if(!Number.isFinite(duration)||duration<=0)throw Error(id+' invalid '+action+' duration');
            frames.push(this.sample(p));
          }
          if(JSON.stringify(frames[1])!==JSON.stringify(frames[4])||JSON.stringify(frames[0])!==JSON.stringify(frames[5]))throw Error(id+' nondeterministic '+action+' seek');
          if(JSON.stringify(frames[0].geometry)===JSON.stringify(frames[1].geometry)&&JSON.stringify(frames[0].geometry)===JSON.stringify(frames[2].geometry))throw Error(id+' no visible '+action+' motion');
          actions.push(action);
        }
        p.build('idle').kill();p.actor.rig.reset();VGCharacter.seed(p.actor.definition.seed);
        const tl=VGCharacter.sequence(p.actor.rig,['sitDown',.3,'standUp'],{breathe:false});tl.pause();
        const sit=tl.data.steps.find(s=>s.name==='sitDown');tl.time(sit.start+sit.duration);p.actor.rig.render();
        if(p.actor.rig.state.seat<.95)throw Error(id+' did not sit');
        tl.progress(1);p.actor.rig.render();if(p.actor.rig.state.seat>.05)throw Error(id+' did not stand');
        tl.kill();
        const expressions=[];
        for(const name of ['happy','sad','surprised','angry','thinking']){this.expression(p,name);expressions.push(this.sample(p).geometry);}
        if(new Set(expressions.map(x=>JSON.stringify(x))).size!==5)throw Error(id+' indistinguishable expressions');
        result.push({id,fingerprint:p.actor.definition.visualFingerprint,geometry:initial.geometry,turns,actions,expressions:5,sitStand:true});
      }
      return result;
    },
    sheet(kind,arg,title){
      document.querySelector('h1').textContent=title;
      document.querySelector('h1+p').textContent='B7 pilot • authored identities • actual local SVG rigs';
      for(const p of acePreview){
        if(kind==='rest')this.rest(p,arg);
        else if(kind==='expression')this.expression(p,arg);
        else {p.build(kind);p.seek(arg);}
        this.sample(p);
      }
      return true;
    }
  };
  return true;
})()"""

def evaluate(page, source):
    # Page45's primitive returns null for an uncaught JS exception. Preserve the
    # actual exception as structured evidence; never accept an absent result.
    wrapped = '(() => {try{return {ok:true,value:(' + source + ')}}catch(e){return {ok:false,error:String(e&&e.stack||e)}}})()'
    result = page.evaluate(wrapped)
    if not isinstance(result, dict) or result.get('ok') is not True:
        raise RuntimeError(f'Browser probe failed: {result!r}')
    return result['value']

def digest(value):
    return hashlib.sha256(json.dumps(value, separators=(',', ':'), sort_keys=True).encode()).hexdigest()

def capture(page, out, mode):
    evaluate(page, SETUP)
    results = evaluate(page, 'aceB7.check()')
    if len(results) != 12 or len({r['id'] for r in results}) != 12:
        raise RuntimeError('Missing pilot evidence')
    for row in results:
        row['geometryDigest'] = digest(row.pop('geometry'))
    if len({r['geometryDigest'] for r in results}) != 12:
        raise RuntimeError('Duplicate color-independent rendered geometry')
    sheets = [('rest', 0, 'front'), ('rest', .65, 'turn-right'), ('rest', -.65, 'turn-left'),
              ('wave', .37, 'wave'), ('walk', .37, 'walk'), ('sitDown', 1, 'sit'),
              *[('expression', e, 'expression-' + e) for e in ('happy', 'sad', 'surprised', 'angry', 'thinking')]]
    for kind, arg, label in sheets:
        filename = out / (mode + '-' + label + '.png')
        title = 'B7 ' + mode + ' / ' + label
        evaluate(page, 'aceB7.sheet(' + ','.join(json.dumps(v) for v in (kind, arg, title)) + ')')
        image = page.capture()
        if not image.startswith(b'\x89PNG\r\n\x1a\n') or len(image) < 4096:
            raise RuntimeError('Invalid screenshot ' + filename.name)
        filename.write_bytes(image)
    errors = page.errors()
    if errors:
        raise RuntimeError('Browser errors: ' + '; '.join(errors[:5]))
    return results

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--chrome', required=True)
    parser.add_argument('--out', required=True, type=Path)
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=False)
    report = {'schemaVersion': 1, 'status': 'UNVERIFIED', 'visualReview': 'PENDING', 'views': ['front','stylized turn right','stylized turn left'], 'unsupportedViews': ['true profile','back']}
    try:
        with tempfile.TemporaryDirectory() as work:
            work = Path(work)
            alternate = work / 'alternate.json'
            subprocess.run(['node','foundry/b7-library.mjs','alternate',str(alternate)],cwd=ROOT,check=True)
            for mode, source in [('primary', ROOT/'foundry/collections/b7-people.json'), ('alternate', alternate)]:
                page_file = work/(mode+'.html')
                subprocess.run(['node','foundry/cli.mjs','preview',str(source),str(page_file)],cwd=ROOT,check=True)
                with Page45(page_file.as_uri(),args.chrome,size=(1600,1300),wait_js="['DONE','ERROR'].includes(document.title)",timeout=120) as page:
                    report[mode] = capture(page,args.out,mode)
            a={r['id']:r for r in report['primary']};b={r['id']:r for r in report['alternate']}
            if a.keys()!=b.keys() or any(a[k]['fingerprint']!=b[k]['fingerprint'] for k in a):
                raise RuntimeError('Wardrobe changed identity')
            if any(a[k]['geometryDigest']==b[k]['geometryDigest'] for k in a):
                raise RuntimeError('Alternate wardrobe did not change rendered geometry')
            report['status']='PASS'
            report['screenshots']={p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(args.out.glob('*.png'))}
    except Exception as exc:
        report['status']='FAIL';report['error']=str(exc)
        raise
    finally:
        (args.out/'report.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
    print(json.dumps({'status':report['status'],'actors':12,'costumes':24,'screenshots':len(report['screenshots']),'visualReview':'PENDING'}))

if __name__ == '__main__':
    main()
