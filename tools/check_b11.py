#!/usr/bin/env python3
"""Real browser Foundry workflow in a disposable copy, not the owner's library."""
import argparse
import json
from pathlib import Path
import shutil
import threading
from check_locale import isolated_server, LocalPage, wait as wait_until, check, READY, ROOT
from urllib.parse import urlsplit

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--chrome',required=True)
    parser.add_argument('--out',type=Path,required=True)
    args=parser.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    def wait(page, condition, timeout=20):
        try:
            wait_until(page, condition, timeout)
        except AssertionError:
            # Retain the actual UI/server state for intermittent failures rather
            # than erasing the first failure with a retry.
            state=page.js("""({
                status:document.getElementById('ace-status')?.textContent,
                sheet:document.getElementById('ace-sheet')?.textContent,
                library:document.getElementById('ace-library')?.textContent,
                busy:document.getElementById('ace-foundry-dialog')?.getAttribute('aria-busy'),
                disabled:Object.fromEntries(['save','apply','undo','redo'].map(k=>[k,document.getElementById('ace-'+k)?.disabled]))
            })""")
            requests={e['params']['requestId']:e['params']['request']['url']
                      for e in page.tools.events if e.get('method')=='Network.requestWillBeSent'}
            network=[{'url':requests.get(e['params']['requestId']),
                      'error':e['params'].get('errorText'),'canceled':e['params'].get('canceled',False)}
                     for e in page.tools.events if e.get('method')=='Network.loadingFailed']
            (args.out/'failure.json').write_text(json.dumps({'condition':condition,**state,
                'networkFailures':network,'browserErrors':page.errors()},indent=2),encoding='utf-8')
            raise
    with isolated_server() as (root, faults, origin):
        for directory in ('foundry','dist'):
            shutil.copytree(ROOT/directory,root/directory)
        with LocalPage(origin+'/studio/?nv=vet',args.chrome,size=(1440,1000),wait_js=READY) as page:
            def click(id):
                wait(page,"document.getElementById('ace-foundry-dialog')?.getAttribute('aria-busy') !== 'true'")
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
            entered, release = threading.Event(), threading.Event()
            faults['publication_gate'] = (entered, release)
            try:
                click('save')
                check(entered.wait(5), 'publication request never reached the real server')
                check(page.js("document.getElementById('ace-foundry-dialog').getAttribute('aria-busy') === 'true' && ['save','apply','undo','redo','load','duplicate','generate','import','look-import','look-clear','outfit'].every(k=>document.getElementById('ace-'+k).disabled)"), 'publication must visibly lock mutating controls until completion')
                page.js("document.getElementById('ace-save').click(); document.getElementById('ace-apply').click()")
                check(not (root/'studio-library'/'ace_local_browser--1.json').exists(), 'blocked publication unexpectedly completed')
            finally:
                release.set()
            faults['publication_gate'] = None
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
            faults['save'] = True
            click('save')
            wait(page,"document.getElementById('ace-status').textContent.includes('intentional B1 negative control') && !document.getElementById('ace-save').disabled")
            check(page.js("document.getElementById('ace-sheet').textContent.includes('Unpublished changes')"), 'failed publication lost the draft')
            check(first.read_bytes()==original and not (root/'studio-library'/'ace_local_browser--2.json').exists(), 'failed publication changed immutable revisions')
            faults['save'] = False
            click('save')
            wait(page,"document.getElementById('ace-library').textContent.includes('ace_local_browser · r2')",timeout=30)
            second=root/'studio-library'/'ace_local_browser--2.json'
            check(first.read_bytes()==original,'previous revision overwritten')
            check(json.loads(second.read_bytes())['visualFingerprint']==d['visualFingerprint'],'costume-only edit changed identity fingerprint')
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
            report={'status':'PASS','checks':['curated library','duplicate','actual SVG','delayed publication control lock','failed publication preserves draft and retries','immutable publication','undo/redo','reload pinned revision','environment preview','nonhuman preview','local network only'],'scope':'browser authoring; not full film render'}
            (args.out/'report.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
            print(json.dumps(report))
if __name__=='__main__':
    main()
