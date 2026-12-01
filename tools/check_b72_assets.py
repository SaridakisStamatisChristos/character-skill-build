#!/usr/bin/env python3
"""B7.2: actual local SVG renders, exact repeated seeks, contact sheet evidence."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import tempfile
from chrome_run import Page45

ROOT = Path(__file__).resolve().parents[1]
SETUP = r"""(() => {
  if(document.title!=='DONE'||!Array.isArray(window.aceVisual)||aceVisual.length!==8)throw Error('missing visual actors: '+document.getElementById('status')?.textContent);
  const style=document.createElement('style');style.textContent='main{grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}.host{max-width:320px}.card{padding:8px}.card small{min-height:44px;font-size:12px}button,select,input{display:none}';document.head.append(style);
  window.b72={
    visible(e){for(let q=e;q&&q.tagName!=='svg';q=q.parentElement){const s=getComputedStyle(q);if(s.display==='none'||s.visibility==='hidden'||s.visibility==='collapse'||Number(s.opacity)===0)return false;}return !e.closest('defs,clipPath,mask,pattern,marker');},
    sample(p){
      const svg=p.host.querySelector('svg'),rig=p.actor.rig;
      if(!svg||!svg.isConnected)throw Error('no SVG');
      for(const e of svg.querySelectorAll('*'))for(const a of e.attributes)if(/(?:^|[^a-z])(?:undefined|NaN|Infinity)(?:$|[^a-z])/.test(a.value))throw Error('invalid real SVG attribute '+e.tagName+' '+a.name+'='+a.value);
      const nodes=[...svg.querySelectorAll('path,ellipse,circle,rect,line,polygon,polyline')].filter(e=>this.visible(e));
      if(nodes.length<25)throw Error('empty character geometry');
      const geometry=nodes.map(e=>{const a=['d','cx','cy','rx','ry','r','x','y','x1','y1','x2','y2','width','height','points'].map(k=>e.getAttribute(k));const t=e.getCTM();const matrix=[t.a,t.b,t.c,t.d,t.e,t.f];if(a.some(v=>v&&/NaN|Infinity|undefined/.test(v))||!matrix.every(Number.isFinite))throw Error('non-finite SVG');return [e.tagName,...a,...matrix];});
      const state=Object.fromEntries(Object.entries(rig.state));if(Object.values(state).some(v=>typeof v==='number'&&!Number.isFinite(v)))throw Error('non-finite state');
      return {state,geometry};
    },
    check(){
      const rows=[];
      for(const p of aceVisual){
        const id=p.actor.definition.characterId,s=p.actor.selection;const actions=[];
        p.rest();const initial=this.sample(p);
        for(const v of [-.65,.65]){p.rest(v);if(JSON.stringify(this.sample(p).geometry)===JSON.stringify(initial.geometry))throw Error(id+' missing turn geometry');}
        for(const name of ['wave','walk','sitDown','profile']){
          p.build(name);const samples=[];
          for(const f of [0,.37,.73,1,.37,0]){const duration=p.seek(f);if(!Number.isFinite(duration)||duration<=0)throw Error(id+' invalid duration');samples.push(this.sample(p));}
          if(JSON.stringify(samples[0])!==JSON.stringify(samples[5])||JSON.stringify(samples[1])!==JSON.stringify(samples[4]))throw Error(id+' nondeterministic '+name);
          if(JSON.stringify(samples[0].geometry)===JSON.stringify(samples[1].geometry)&&JSON.stringify(samples[0].geometry)===JSON.stringify(samples[2].geometry))throw Error(id+' no visible '+name);
          actions.push(name);
        }
        // Verify actual attached groups exist and produce finite nonempty shapes.
        p.rest();const svg=p.host.querySelector('svg'),hair=svg.querySelector('g[id$="-tocTruoc"]'),garment=svg.querySelector('g[id$="-phuKien"]');
        if(!hair||!hair.querySelector('path')||!garment||!garment.querySelector('path'))throw Error(id+' missing asset anchors');
        const hb=hair.getBBox(),gb=garment.getBBox();
        if(!(hb.width>0&&hb.height>0&&gb.width>0&&gb.height>0))throw Error(id+' empty asset anchors');
        rows.push({id,selection:s,fingerprint:p.actor.visualFingerprint,geometry:initial.geometry,actions,hairBounds:[hb.x,hb.y,hb.width,hb.height],garmentBounds:[gb.x,gb.y,gb.width,gb.height]});
      }
      return rows;
    },
    sheet(kind,arg,title){document.querySelector('h1').textContent=title;for(const p of aceVisual){if(kind==='rest')p.rest(arg);else{p.build(kind);p.seek(arg)}this.sample(p)}return true;}
  };return true;
})()"""

def evaluate(page, source):
    result = page.evaluate('(() => {try{return {ok:true,value:('+source+')}}catch(e){return {ok:false,error:String(e&&e.stack||e)}}})()')
    if not isinstance(result, dict) or result.get('ok') is not True:
        raise RuntimeError(f'Browser evidence failed: {result!r}')
    return result['value']

def digest(value):
    return hashlib.sha256(json.dumps(value, separators=(',', ':'), sort_keys=True).encode()).hexdigest()

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--chrome',required=True)
    parser.add_argument('--out',required=True,type=Path)
    args=parser.parse_args()
    args.out.mkdir(parents=True,exist_ok=False)
    report={'schemaVersion':1,'status':'UNVERIFIED','visualReview':'PENDING','views':['front','stylized left/right turn']}
    try:
        with tempfile.TemporaryDirectory() as work:
            page=Path(work)/'atelier.html'
            subprocess.run(['node','foundry/b72-cli.mjs','preview','foundry/collections/b72-pilots.json',str(page)],cwd=ROOT,check=True)
            cast=Path(work)/'cast.js'
            subprocess.run(['node','foundry/b72-cli.mjs','compile','foundry/collections/b72-pilots.json',str(cast)],cwd=ROOT,check=True)
            with Page45(page.as_uri(),args.chrome,size=(1600,1250),wait_js="['DONE','ERROR'].includes(document.title)",timeout=120) as chrome:
                evaluate(chrome,SETUP)
                rows=evaluate(chrome,'b72.check()')
                if len(rows)!=8: raise RuntimeError('missing rows')
                for row in rows: row['geometryDigest']=digest(row.pop('geometry'))
                if len({r['geometryDigest'] for r in rows})!=8: raise RuntimeError('duplicate geometry')
                report['actors']=rows
                sheets=[('rest',0,'front'),('rest',-.65,'left'),('rest',.65,'right'),('wave',.37,'wave'),('walk',.37,'walk'),('sitDown',1,'sit'),('profile',.5,'expression')]
                for kind,arg,label in sheets:
                    evaluate(chrome,'b72.sheet('+','.join(json.dumps(x) for x in (kind,arg,'B7.2 Visual Atelier / '+label))+')')
                    image=chrome.capture()
                    if not image.startswith(b'\x89PNG\r\n\x1a\n') or len(image)<4096:raise RuntimeError('invalid PNG '+label)
                    (args.out/(label+'.png')).write_bytes(image)
                # Execute the generated cast in a fresh browser document to avoid
                # collisions with the preview's deliberately separate registry.
                if chrome.errors(): raise RuntimeError('browser errors: '+'; '.join(chrome.errors()[:5]))
            clean=Path(work)/'compiled.html'
            # Script bytes originate from the verified local repository and generated preload.
            import base64
            def enc(p):return base64.b64encode(p.read_bytes()).decode('ascii')
            scripts=[ROOT/'vendor/gsap-3.15.1.min.js',ROOT/'dist/character.slim.js',cast]
            payload=json.dumps([enc(p) for p in scripts])
            clean.write_text('<!doctype html><meta charset="utf-8"><title>Compile probe</title><div id="host" style="width:300px;height:350px"></div><script>for(const s of '+payload+'){const e=document.createElement("script");e.textContent=new TextDecoder().decode(Uint8Array.from(atob(s),x=>x.charCodeAt(0)));document.head.append(e)}try{window.compiledActor=ACEVisualCast.create(document.getElementById("host"),0);document.title="DONE"}catch(e){document.title="ERROR";throw e}</script>',encoding='utf-8')
            with Page45(clean.as_uri(),args.chrome,size=(800,600),wait_js="['DONE','ERROR'].includes(document.title)",timeout=120) as chrome:
                report['compiled']=evaluate(chrome,'({ok:document.title==="DONE"&&!!document.querySelector("#host svg")&&ACEVisualCast.list().length===8,actors:ACEVisualCast.list().length})')
                if not report['compiled']['ok'] or chrome.errors():raise RuntimeError('compiled cast did not render')
        report['screenshots']={p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(args.out.glob('*.png'))}
        report['status']='PASS'
    except Exception as exc:
        report['status']='FAIL';report['error']=str(exc)
        raise
    finally:
        (args.out/'report.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
    print(json.dumps({'status':report['status'],'actors':8,'actionChecks':32,'screenshots':7,'visualReview':'PENDING'}))

if __name__=='__main__':main()
