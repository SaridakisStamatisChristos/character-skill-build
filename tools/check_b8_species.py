#!/usr/bin/env python3
"""B8 real-browser morphology, native joint lengths, gait contacts and mixed scene."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import tempfile
from chrome_run import Page45

ROOT = Path(__file__).resolve().parents[1]
SETUP = r"""(() => {
  if(document.title!=='DONE'||aceB8.length!==3||aceB8Mixed.length!==3||aceB8Legacy.length!==3)throw Error('missing B8 actors: '+document.getElementById('status')?.textContent);
  const style=document.createElement('style');style.textContent='main{grid-template-columns:repeat(3,minmax(0,1fr))}.host{max-width:340px}button,select,input{display:none}';document.head.append(style);
  const legs=['tn','tx','sn','sx'];
  const finite=x=>typeof x==='number'&&Number.isFinite(x);
  const distance=(a,b,c,d)=>Math.hypot(a-c,b-d);
  window.b8={
    visible(e){for(let q=e;q&&q.tagName!=='svg';q=q.parentElement){const s=getComputedStyle(q);if(s.display==='none'||s.visibility==='hidden'||s.visibility==='collapse'||Number(s.opacity)===0)return false;}return !e.closest('defs,clipPath,mask,pattern,marker');},
    sample(rig){
      const svg=rig.svg;
      if(!svg||!svg.isConnected)throw Error('missing SVG');
      const nodes=[...svg.querySelectorAll('path,ellipse,circle,rect,line,polygon,polyline')].filter(e=>this.visible(e));
      if(nodes.length<25)throw Error('empty animal');
      const geometry=nodes.map(e=>{const attrs=['d','cx','cy','rx','ry','r','x','y','x1','y1','x2','y2','width','height','points'].map(k=>e.getAttribute(k));const t=e.getCTM(),m=[t.a,t.b,t.c,t.d,t.e,t.f];if(attrs.some(x=>x&&/NaN|Infinity|undefined/.test(x))||!m.every(finite))throw Error('non-finite SVG');return [e.tagName,...attrs,...m];});
      const state=Object.fromEntries(Object.keys(rig.NGHI).map(k=>[k,rig.s[k]]));
      if(Object.values(state).some(x=>typeof x==='number'&&!finite(x)))throw Error('invalid state');
      let jointError=0,contactError=0;
      const feet={};
      for(const k of legs){
        const p=rig.el[k].getAttribute('d').match(/-?(?:\d+(?:\.\d*)?|\.\d+)/g).map(Number);
        if(p.length!==6||!p.every(finite))throw Error('invalid limb path '+k);
        const c=k[0]==='t'?rig.nv.chanT:rig.nv.chanS;
        jointError=Math.max(jointError,Math.abs(distance(...p.slice(0,4))-c.a),Math.abs(distance(...p.slice(2,6))-c.b));
        const planted=Math.abs(rig.s[k+'Y'])<.08&&Math.abs(rig.s.y)<.08&&(k[0]!=='t'||rig.s[k+'Nhac']<.01)&&!rig.s.lan&&!rig.s.nam&&!rig.s.flop;
        // The native rig places ellipse centers at DAT - .36*width;
        // compare the actual lower edge to the fixed ground plane.
        const paw=rig.el[k+'Ban'],box=paw.getBBox(),point=rig._framePoint(paw,box.x+box.width/2,box.y+box.height);
        if(planted)contactError=Math.max(contactError,Math.abs(point.y-292));
        feet[k]={planted,x:point.x,y:point.y};
      }
      for(const spot of ['paw','eye','ear','chin','crown','scruff','back']){const p=rig.carePoint(spot);if(!p||!finite(p.x)||!finite(p.y))throw Error('missing attachment '+spot);}
      return {state,geometry,jointError,contactError,feet};
    },
    signature(s){return JSON.stringify([s.state,s.geometry]);},
    measure(rig,tl){
      let joint=0,contact=0,slide=0,prev=null,flight=0;
      for(let i=0;i<=60;i++){
        tl.progress(i/60);rig.render();const f=this.sample(rig);joint=Math.max(joint,f.jointError);contact=Math.max(contact,f.contactError);
        if(f.state.y<-.5)flight++;
        if(prev)for(const k of legs)if(prev.feet[k].planted&&f.feet[k].planted)slide=Math.max(slide,Math.abs(f.feet[k].x-prev.feet[k].x));
        prev=f;
      }return {joint,contact,slide,flight};
    },
    check(){
      const baseline={};
      for(const p of aceB8Legacy){
        const r=p.actor.rig;r.reset();VGCharacter.seed(8101);let tl=VGCharacter.sequence(r,[['walk',4,80]],{breathe:false});tl.pause();
        baseline[p.id]=this.measure(r,tl);tl.kill();
        // Exercise representative veterinary-facing legacy behavior, not a
        // claim that all historic veterinary compositions have been rerun.
        const vetActions=[];
        for(const name of ['openMouth','shiverAtVet','sitDown','standUp']){
          r.reset();VGCharacter.seed(8101);tl=VGCharacter.sequence(r,[name],{breathe:false});tl.pause();if(!finite(tl.duration())||tl.duration()<=0)throw Error('legacy action duration');tl.progress(.5);r.render();this.sample(r);tl.kill();vetActions.push(name);
        }baseline[p.id].vetActions=vetActions;r.reset();
      }
      const rows=[];
      for(const p of aceB8){
        const r=p.actor.rig,d=p.actor.definition,m=p.actor.metadata,base=baseline[m.base],checks=[];p.rest();const initial=this.sample(r);
        if(initial.jointError>.04)throw Error(d.id+' rest limb length '+initial.jointError);
        if(initial.contactError>Math.max(3,base.contact+2))throw Error(d.id+' rest contact '+initial.contactError);
        let gait=null;
        for(const name of m.capabilities){
          const tl=p.build(name),frames=[];
          for(const f of [0,.37,.73,1,.37,0]){const dur=p.seek(f);if(!finite(dur)||dur<=0)throw Error(d.id+' invalid duration '+name);frames.push(this.sample(r));}
          if(this.signature(frames[0])!==this.signature(frames[5])||this.signature(frames[1])!==this.signature(frames[4]))throw Error(d.id+' nondeterministic '+name);
          if(this.signature(frames[0])===this.signature(frames[1])&&this.signature(frames[0])===this.signature(frames[2]))throw Error(d.id+' no change '+name);
          const joint=Math.max(...frames.map(x=>x.jointError));if(joint>.04)throw Error(d.id+' limb segment drift '+name+': '+joint);
          if(name==='walk'){
            gait=this.measure(r,tl);
            if(Math.abs(r.state.x-80)>.1||gait.joint>.04||gait.contact>Math.max(3,base.contact+2)||gait.slide>base.slide+2)throw Error(d.id+' locomotion bounds '+JSON.stringify({gait,base,endX:r.state.x}));
            if((m.motionFamily==='synchronous_hop')!==(gait.flight>0))throw Error(d.id+' wrong gait');
          }
          if(name==='sitDown'||name==='standUp'){
            const expectedStart=name==='sitDown'?0:1,expectedEnd=1-expectedStart;
            if(Math.abs(frames[0].state.ngoi-expectedStart)>.05||Math.abs(frames[3].state.ngoi-expectedEnd)>.05)throw Error(d.id+' incorrect seated/standing endpoints '+name+' '+JSON.stringify([frames[0].state.ngoi,frames[3].state.ngoi]));
            if(JSON.stringify(frames[0].geometry)===JSON.stringify(frames[3].geometry))throw Error(d.id+' no visible posture transition '+name);
          }
          if(name==='face'){p.seek(1);if(r.state.facing!==-1)throw Error(d.id+' wrong turn direction');}
          checks.push(name);
        }
        p.rest();const head=r.el.dau.getBBox();
        if(!(head.width>40&&head.height>40))throw Error(d.id+' empty skull');
        rows.push({id:d.id,species:d.speciesId,fingerprint:p.actor.visualFingerprint,geometry:initial.geometry,actions:checks,restJointError:initial.jointError,restContactError:initial.contactError,gait,headBounds:[head.x,head.y,head.width,head.height]});
      }
      return {baseline,rows};
    },
    sheet(kind,arg,title){document.querySelector('h1').textContent=title;for(const p of aceB8){if(kind==='rest')p.rest();else{const name=kind==='interaction'?p.actor.metadata.capabilities[8]:kind==='natural'?p.actor.metadata.capabilities[9]:kind;p.build(name);p.seek(arg)}this.sample(p.actor.rig);}return true;},
    mixed(){
      const stage=document.getElementById('scene').getBoundingClientRect(),floor=stage.top+aceB8Floor,human=aceB8Human.rig;
      human.reset();VGCharacter.seed(8120);const wave=VGCharacter.sequence(human,['wave'],{breathe:false});wave.pause();wave.progress(.45);human.render();
      const bounds=[];
      for(const p of aceB8Mixed){
        const r=p.actor.rig;r.reset();r.state.facing=-1;r.render();
        const rect=r.svg.getBoundingClientRect(),floorInView=rect.top+rect.height*292/330;
        if(Math.abs(floorInView-floor)>1.5)throw Error('mixed floor plane mismatch');
        const ground=this.sample(r);if(ground.contactError>8)throw Error('mixed contact failure');
        const tl=p.actor.sequence([['express','curious',1.3]]);tl.pause();tl.progress(.5);r.render();
        const body=r.el.goc.getBoundingClientRect(),h=human.svg.getBoundingClientRect();
        if(body.width<=0||body.height<=0||body.left<stage.left-10||body.right>stage.right+10||body.top<stage.top-10||body.bottom>stage.bottom+10)throw Error('mixed stage clipping '+p.actor.characterId);
        bounds.push({id:p.actor.characterId,floorError:Math.abs(floorInView-floor),width:body.width,height:body.height,humanFrameHeight:h.height});
        tl.kill();
      }wave.kill();return bounds;
    }
  };return true;
})()"""

def evaluate(page, source):
    result=page.evaluate('(() => {try{return {ok:true,value:('+source+')}}catch(e){return {ok:false,error:String(e&&e.stack||e)}}})()')
    if not isinstance(result,dict) or result.get('ok') is not True:raise RuntimeError(f'Browser evidence failed: {result!r}')
    return result['value']

def digest(value):
    return hashlib.sha256(json.dumps(value,separators=(',',':'),sort_keys=True).encode()).hexdigest()

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--chrome',required=True)
    parser.add_argument('--out',required=True,type=Path)
    args=parser.parse_args();args.out.mkdir(parents=True,exist_ok=False)
    report={'schemaVersion':1,'status':'UNVERIFIED','visualReview':'PENDING','contactOracle':'Measured parent rig on same walk, +2 native-unit allowance; not full B0 frozen tolerance'}
    try:
        with tempfile.TemporaryDirectory() as work:
            page=Path(work)/'species.html'
            subprocess.run(['node','foundry/b8-cli.mjs','preview','foundry/collections/b8-pilots.json',str(page)],cwd=ROOT,check=True)
            with Page45(page.as_uri(),args.chrome,size=(1600,1250),wait_js="['DONE','ERROR'].includes(document.title)",timeout=120) as chrome:
                evaluate(chrome,SETUP)
                result=evaluate(chrome,'b8.check()')
                for row in result['rows']:row['geometryDigest']=digest(row.pop('geometry'))
                if len(result['rows'])!=3 or len({r['geometryDigest'] for r in result['rows']})!=3:raise RuntimeError('missing/distinct animal geometry')
                report.update(result);report['mixed']=evaluate(chrome,'b8.mixed()')
                for name,arg in [('rest',0),('walk',.37),('face',1),('sitDown',1),('standUp',.5),('express',.5),('interaction',.5),('natural',.5)]:
                    evaluate(chrome,'b8.sheet('+','.join(json.dumps(x) for x in (name,arg,'B8 Species Foundry / '+name))+')')
                    image=chrome.capture()
                    if not image.startswith(b'\x89PNG\r\n\x1a\n') or len(image)<4096:raise RuntimeError('invalid PNG '+name)
                    (args.out/(name+'.png')).write_bytes(image)
                if chrome.errors():raise RuntimeError('browser errors: '+'; '.join(chrome.errors()[:5]))
        report['screenshots']={p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(args.out.glob('*.png'))};report['status']='PASS'
    except Exception as exc:
        report['status']='FAIL';report['error']=str(exc);raise
    finally:
        (args.out/'report.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
    print(json.dumps({'status':report['status'],'actors':3,'actionChecks':sum(len(r['actions']) for r in report['rows']),'screenshots':len(report['screenshots']),'visualReview':'PENDING'}))

if __name__=='__main__':main()
