#!/usr/bin/env python3
"""Real browser Foundry workflow in a disposable copy, not the owner's library."""
import argparse
import json
from pathlib import Path
import shutil
from check_locale import isolated_server, LocalPage, wait, check, READY, ROOT
from urllib.parse import urlsplit

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--chrome',required=True)
    parser.add_argument('--out',type=Path,required=True)
    args=parser.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    with isolated_server() as (root, faults, origin):
        for directory in ('foundry','dist'):
            shutil.copytree(ROOT/directory,root/directory)
        with LocalPage(origin+'/studio/?nv=vet',args.chrome,size=(1440,1000),wait_js=READY) as page:
            def click(id):
                page.js("document.getElementById('ace-"+id+"').click()")
            def set_value(id,value):
                page.js("document.getElementById('ace-"+id+"').value="+json.dumps(value))
            def preview():
                wait(page,"document.getElementById('ace-status')?.textContent === 'Preview ready'",timeout=30)
                check(page.js("Array.from(document.querySelectorAll('#ace-previews iframe')).every(f=>!!f.contentDocument.querySelector('#stage svg'))"),'missing actual SVG')
            click('foundry-open')
            wait(page,"document.getElementById('ace-foundry-dialog')?.open && document.getElementById('ace-library').options.length >= 19")
            preview()
            set_value('id','ace_local_browser')
            set_value('name','Browser actor')
            click('duplicate')
            wait(page,"document.getElementById('ace-sheet').textContent.includes('ace_local_browser')")
            preview()
            click('save')
            wait(page,"document.getElementById('ace-status').textContent.includes('Published ace_local_browser revision 1') || document.getElementById('ace-library').textContent.includes('ace_local_browser · r1')",timeout=30)
            first=root/'studio-library'/'ace_local_browser--1.json'
            original=first.read_bytes()
            d=json.loads(original)
            set_value('outfit','hoodie' if d['wardrobe']['outfitId']!='hoodie' else 'shirt')
            click('apply')
            wait(page,"document.getElementById('ace-sheet').textContent.includes('Unpublished changes')")
            click('undo')
            wait(page,"!document.getElementById('ace-sheet').textContent.includes('Unpublished changes')")
            click('redo')
            wait(page,"document.getElementById('ace-sheet').textContent.includes('Unpublished changes')")
            click('save')
            wait(page,"document.getElementById('ace-library').textContent.includes('ace_local_browser · r2')",timeout=30)
            second=root/'studio-library'/'ace_local_browser--2.json'
            check(first.read_bytes()==original,'previous revision overwritten')
            check(json.loads(second.read_bytes())['visualFingerprint']==d['visualFingerprint'] or json.loads(second.read_bytes())['morphology']!=d['morphology'],'identity validation failed')
            page.load()
            click('foundry-open')
            wait(page,"document.getElementById('ace-library')?.textContent.includes('ace_local_browser · r2')")
            set_value('library','l:ace_local_browser:2')
            click('load')
            wait(page,"document.getElementById('ace-sheet').textContent.includes('ace_local_browser · revision 2')")
            preview()
            set_value('environment','classroom')
            set_value('aspect','16:9')
            click('preview')
            preview()
            page.js("(()=>{const d=document.querySelector('#ace-previews iframe').contentDocument;const s=d.getElementById('scrub');s.value='700';s.dispatchEvent(new Event('input'));return true})()")
            (args.out/'classroom.png').write_bytes(page.capture())
            set_value('library','a:ace_b8_fern')
            click('load')
            wait(page,"document.getElementById('ace-sheet').textContent.includes('ace_b8_fern')")
            preview()
            (args.out/'species.png').write_bytes(page.capture())
            requests=[e.get('params',{}).get('request',{}).get('url','') for e in page.tools.events if e.get('method')=='Network.requestWillBeSent']
            external=[u for u in requests if urlsplit(u).scheme in ('http','https') and not u.startswith(origin+'/')]
            check(bool(requests) and not external,'external browser request: '+repr(external))
            report={'status':'PASS','checks':['curated library','duplicate','actual SVG','immutable publication','undo/redo','reload pinned revision','environment preview','nonhuman preview','local network only'],'scope':'browser authoring; not full film render'}
            (args.out/'report.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
            print(json.dumps(report))
if __name__=='__main__':
    main()
