#!/usr/bin/env python3
"""Actual local English speech, cue/timing alignment and rejected audio inputs."""
import argparse,hashlib,json,os,shutil,subprocess,sys,tempfile,wave
from pathlib import Path
from chrome_run import Page45, find_chrome
from check_b72_assets import evaluate
from check_b116_look import run, ROOT

TEXT='Hello, welcome to our science classroom.'
def speak(path):
    if os.name=='nt':
        ps=shutil.which('powershell.exe')
        if not ps:raise RuntimeError('local Windows speech engine unavailable')
        env=dict(os.environ,ACE_TEST_WAV=str(path),ACE_TEST_TEXT=TEXT)
        subprocess.run([ps,'-NoProfile','-NonInteractive','-Command',
            "Add-Type -AssemblyName System.Speech; $s=New-Object System.Speech.Synthesis.SpeechSynthesizer; try { $s.SetOutputToWaveFile($env:ACE_TEST_WAV); $s.Speak($env:ACE_TEST_TEXT) } finally { $s.Dispose() }"],env=env,check=True,timeout=60)
        return 'Windows System.Speech'
    engine=shutil.which('espeak-ng') or shutil.which('espeak')
    if not engine:raise RuntimeError('local eSpeak unavailable')
    subprocess.run([engine,'-v','en-us','-w',str(path),TEXT],check=True,timeout=30)
    return 'eSpeak local'
def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--out',type=Path,required=True);a=p.parse_args();a.out=a.out.resolve();a.out.mkdir(parents=True,exist_ok=False)
    chrome=find_chrome()
    if not chrome:raise RuntimeError('Chrome unavailable')
    report={'platform':sys.platform,'status':'FAIL','scenes':[]}
    try:
        with tempfile.TemporaryDirectory() as work:
            work=Path(work);audio=work/'line.wav';report['tts']=speak(audio)
            with wave.open(str(audio),'rb') as f: seconds=f.getnframes()/f.getframerate()
            assert 0.5<seconds<15
            report['audioDuration']=seconds;report['audioSHA256']=hashlib.sha256(audio.read_bytes()).hexdigest()
            d=json.loads((ROOT/'foundry/collections/b113-people.json').read_text(encoding='utf-8'))[0]
            definition=work/'native.json';definition.write_text(json.dumps(d),encoding='utf-8')
            pin=json.loads(run(['node','foundry/b11-cast.mjs','pin',str(definition)]).stdout)
            for w,h in [(1920,1080),(1080,1920)]:
                scene={'id':f'audio-{w}','width':w,'height':h,'characters':[{'name':'hero','foundry':pin,'x':w*.5}], 'script':[{'who':'hero','say':TEXT,'audio':'line.wav'}]}
                src=work/'scene.json';src.write_text(json.dumps(scene),encoding='utf-8');out=a.out/str(w)
                run([sys.executable,'tools/scene.py',str(src),'-o',str(out),'--cues','spectral'])
                with Page45((out/'index.html').as_uri(),chrome,size=(w,h),wait_js='window.__sceneTimings',timeout=120) as page:
                    data=evaluate(page,r"""(()=>{const t=window.__sceneTimings,tl=Object.values(window.__timelines)[0],a=document.querySelector('audio'),c=Object.values(window.VOICE_CUES)[0],s=t.speech[0];if(!a||!c||t.speech.length!==1||!s||t.lines.length!==1)throw Error('missing speech');if(Math.abs(Number(a.dataset.start)-s.start)>.011||Math.abs(Number(a.dataset.duration)-s.length)>.011||Math.abs(c.metadata.duration-s.length)>.011)throw Error('audio/cue timing mismatch');const poses=new Set();for(const cue of c.mouthCues){tl.seek(s.start+(cue.start+cue.end)/2,true);poses.add([...document.querySelectorAll('#stage svg path,#stage svg ellipse')].map(e=>[e.getAttribute('d'),e.getAttribute('rx'),e.getAttribute('ry'),e.getAttribute('transform')]).join('|'));}if(poses.size<2||new Set(c.mouthCues.map(q=>q.value)).size<2)throw Error('no visible speech variation');tl.seek(s.start+s.length/2,true);return {start:s.start,length:s.length,cues:c.mouthCues.length,poses:poses.size,text:t.lines[0].text};})()""")
                    assert abs(data['length']-seconds)<.02 and data['text']==TEXT
                    (out/'speech.png').write_bytes(page.capture())
                    if page.errors():raise RuntimeError(str(page.errors()))
                report['scenes'].append({'width':w,'height':h,**data})
                for n,bad in enumerate(['../line.wav','missing.wav',str(audio),'https://example.invalid/line.wav','corrupt.wav']):
                    (work/'corrupt.wav').write_bytes(b'RIFF\x00\x00\x00\x00WAVE')
                    scene['script'][0]['audio']=bad;src.write_text(json.dumps(scene),encoding='utf-8')
                    invalid=work/f'invalid-{w}-{n}'
                    run([sys.executable,'tools/scene.py',str(src),'-o',str(invalid)],False);assert not invalid.exists()
            report['negativeControls']=10
        report['status']='PASS'
    except Exception as e:report['error']=str(e);raise
    finally:(a.out/'report.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
    print(json.dumps(report))
if __name__=='__main__':main()
