#!/usr/bin/env python3
"""Compare immutable baseline and candidate on the same legacy browser workload."""
import argparse, hashlib, json, math, os, platform, statistics, subprocess, sys, time
from pathlib import Path
from urllib.parse import urlsplit
from campaign_b_baseline import git, revision, manifest, worktree, serve, BUNDLES, save
from chrome_run import find_chrome
from check_locale import LocalPage
ROOT=Path(__file__).resolve().parents[1]
FROZEN='8e4cfee8e416d79d740202bf0e1d7aa8225b4be3'
MODES=('esm','iife','slim')
FRACTIONS=(0,.25,.5,.75,1,.5,0,.75)
def digest(data):return hashlib.sha256(data).hexdigest()
def process_memory(pid):
    # Linux process-tree resident sampling; RSS double-counts shared pages.
    # Record proportional memory when every process exposes smaps_rollup.
    table={}
    for p in Path('/proc').iterdir():
        if not p.name.isdigit():continue
        try:
            d=dict(line.split(':',1) for line in (p/'status').read_text().splitlines() if ':' in line)
            table[int(p.name)]=(int(d['PPid']),int(d.get('VmRSS','0 kB').split()[0])*1024)
        except (OSError,ValueError,KeyError):continue
    nodes={pid}
    while True:
        new=nodes|{p for p,(parent,_) in table.items() if parent in nodes}
        if new==nodes:break
        nodes=new
    rss=sum(table[p][1] for p in nodes if p in table);pss=[]
    for p in nodes:
        try:
            rows=(Path('/proc')/str(p)/'smaps_rollup').read_text().splitlines()
            pss.append(int(next(x for x in rows if x.startswith('Pss:')).split()[1])*1024)
        except (OSError,StopIteration,ValueError):pass
    if rss<=0:raise RuntimeError('Chrome process memory unavailable')
    return {'processes':len(nodes),'rssBytes':rss,'pssBytes':sum(pss) if len(pss)==len(nodes) else None,'pssCoverage':len(pss)}
def sample(origin,mode,chrome,folder,repeat):
    started=time.perf_counter()
    with LocalPage(origin+'/tools/b1110_performance_probe.html?mode='+mode,chrome,size=(720,405),wait_js="window.__bench?.ready||window.__bench?.error",timeout=60) as page:
        startup=(time.perf_counter()-started)*1000
        ready=page.js("({ready:window.__bench.ready,error:window.__bench.error,loadedMs:window.__bench.loadedMs,firstFrameMs:window.__bench.firstFrameMs})")
        if not ready.get('ready'):raise RuntimeError(str(ready))
        version=page.tools.call('Browser.getVersion')
        page.call('Performance.enable')
        loops=[page.js("window.__bench.frameLoop()") for _ in range(3)]
        if any(x['frames']!=60 or x['ms']<=0 for x in loops):raise RuntimeError('invalid seek sample')
        pngs=[];geometries=[];capture=[]
        for i,f in enumerate(FRACTIONS):
            state=page.js('window.__bench.snapshot('+str(f)+')')
            geometry=digest(json.dumps(state,sort_keys=True,ensure_ascii=False,allow_nan=False,separators=(',',':')).encode())
            geometries.append(geometry)
            begin=time.perf_counter();png=page.capture();capture.append((time.perf_counter()-begin)*1000)
            if not png.startswith(b'\x89PNG\r\n\x1a\n') or len(png)<1000:raise RuntimeError('invalid actual frame')
            pngs.append(digest(png))
            if repeat==0 and i==2:(folder/(mode+'-mid.png')).write_bytes(png)
        # Repeated poses must be reproducible within a cold browser instance.
        for i,f in enumerate(FRACTIONS):
            first=FRACTIONS.index(f)
            if geometries[i]!=geometries[first] or pngs[i]!=pngs[first]:raise RuntimeError('legacy fixture reverse seek not deterministic')
        page.call('HeapProfiler.collectGarbage')
        metrics={m['name']:m['value'] for m in page.call('Performance.getMetrics')['metrics']}
        heap=metrics['JSHeapUsedSize']
        if not math.isfinite(heap) or heap<=0:raise RuntimeError('invalid renderer heap sample')
        memory=process_memory(page.chrome.pid)
        requests=[e.get('params',{}).get('request',{}).get('url','') for e in page.tools.events if e.get('method')=='Network.requestWillBeSent']
        if not requests or any(urlsplit(u).scheme in ('http','https') and not u.startswith(origin+'/') for u in requests):raise RuntimeError('external browser request')
        if any('/foundry/' in urlsplit(u).path for u in requests):raise RuntimeError('legacy workload fetched expanded Foundry assets')
        if page.errors():raise RuntimeError(str(page.errors()))
        return {'startupMs':startup,'loadMs':ready['loadedMs'],'firstFrameMs':ready['firstFrameMs'],'seekMsPerFrame':sum(x['ms'] for x in loops)/180,'seekFramesPerSecond':180000/sum(x['ms'] for x in loops),'captureMsPerFrame':statistics.mean(capture),'captureFramesPerSecond':1000/statistics.mean(capture),'heapBytes':heap,'domNodes':metrics.get('Nodes'),'memory':memory,'browser':version['product'],'geometryDigests':geometries,'pngDigests':pngs,'requests':sorted(set(urlsplit(u).path for u in requests)),'seekLoops':loops,'captureMs':capture}
def compare(base,candidate):
    out={};flags=[]
    for key in ('startupMs','loadMs','firstFrameMs','seekMsPerFrame','captureMsPerFrame','seekFramesPerSecond','captureFramesPerSecond','heapBytes','domNodes'):
        x=[r[key] for r in base];y=[r[key] for r in candidate]
        if any(not isinstance(v,(int,float)) or not math.isfinite(v) or v<0 for v in x+y):raise RuntimeError('invalid metric '+key)
        a,b=statistics.median(x),statistics.median(y)
        ratio=b/a if a else None
        out[key]={'baselineMedian':a,'candidateMedian':b,'ratio':ratio,'baselineRange':[min(x),max(x)],'candidateRange':[min(y),max(y)]}
        if key.endswith('Ms') or key.endswith('MsPerFrame'):
            if ratio is not None and ratio>1.10:flags.append(key)
        if key=='heapBytes' and ratio is not None and ratio>1.10 and b-a>4*1024**2:flags.append(key)
    for key in ('rssBytes','pssBytes'):
        x=[r['memory'][key] for r in base];y=[r['memory'][key] for r in candidate]
        if any(v is None for v in x+y):out[key]={'status':'PARTIAL','reason':'not all Chrome processes exposed PSS'};continue
        a,b=statistics.median(x),statistics.median(y)
        out[key]={'baselineMedian':a,'candidateMedian':b,'ratio':b/a,'baselineRange':[min(x),max(x)],'candidateRange':[min(y),max(y)]}
        if b/a>1.10 and b-a>20*1024**2:flags.append(key)
    return out,flags
def summarize(report):
    """Render the already-qualified report without altering raw measurements."""
    return {'status':report['status'],'performanceVerdict':report['performanceVerdict'],'investigation':report['investigation'],'buildRatio':report['build']['ratio'],'nativeChangedPaths':report['nativeChangedPaths'],'modes':{m:{k:round(v['ratio'],4) for k,v in row['metrics'].items() if v.get('ratio') is not None} for m,row in report['modes'].items()}}
def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--baseline',default=FROZEN);p.add_argument('--candidate',required=True);p.add_argument('--chrome',default=find_chrome());p.add_argument('--out',type=Path,required=True);p.add_argument('--rounds',type=int,default=3);a=p.parse_args()
    if sys.platform!='linux' or not a.chrome or not 3<=a.rounds<=7:p.error('Linux, Chrome and 3–7 rounds required')
    refs={'baseline':revision(ROOT,a.baseline),'candidate':revision(ROOT,a.candidate)}
    if refs['baseline']==refs['candidate']:p.error('distinct immutable revisions required')
    out=a.out.resolve()
    if out==ROOT or ROOT in out.parents:p.error('output must be outside source checkout')
    out.mkdir(parents=True,exist_ok=False)
    report={'status':'FAIL','refs':refs,'platform':platform.platform(),'cpuCount':os.cpu_count(),'rounds':a.rounds,'modes':{},'build':{},'investigation':[]}
    try:
        # Compare on two disposable worktrees; identical probe bytes, no owner checkout changes.
        with worktree(ROOT,refs['baseline']) as old,worktree(ROOT,refs['candidate']) as new:
            trees={'baseline':old,'candidate':new}
            a_tree=manifest(ROOT,refs['baseline']);b_tree=manifest(ROOT,refs['candidate'])
            report['nativeChangedPaths']=[k for k in sorted(a_tree.keys()|b_tree.keys()) if k.startswith(('runtime/','dist/','vendor/','characters/')) and a_tree.get(k)!=b_tree.get(k)]
            for label,tree in trees.items():
                folder=out/label;folder.mkdir()
                original={p:{'bytes':(tree/p).stat().st_size,'sha256':digest((tree/p).read_bytes())} for p in BUNDLES}
                report['build'][label]={'bundles':original,'ms':[]}
                (tree/'tools'/'b1110_performance_probe.html').write_bytes((ROOT/'tools'/'b1110_performance_probe.html').read_bytes())
            for build_round in range(a.rounds):
                order=('baseline','candidate') if build_round%2==0 else ('candidate','baseline')
                for label in order:
                    tree=trees[label];started=time.perf_counter()
                    done=subprocess.run([sys.executable,'tools/build.py'],cwd=tree,capture_output=True,timeout=60)
                    elapsed=(time.perf_counter()-started)*1000
                    (out/label/f'build-{build_round}.log').write_bytes(done.stdout+done.stderr)
                    if done.returncode:raise RuntimeError('build failed '+label)
                    rebuilt={p:{'bytes':(tree/p).stat().st_size,'sha256':digest((tree/p).read_bytes())} for p in BUNDLES}
                    if rebuilt!=report['build'][label]['bundles']:raise RuntimeError('non-reproducible bundle '+label)
                    report['build'][label]['ms'].append(elapsed)
            with serve(old) as old_url,serve(new) as new_url:
                origins={'baseline':old_url,'candidate':new_url}
                for mode in MODES:
                    rows={'baseline':[],'candidate':[]};report['modes'][mode]=rows
                    for repeat in range(a.rounds):
                        order=('baseline','candidate') if repeat%2==0 else ('candidate','baseline')
                        for label in order:rows[label].append(sample(origins[label],mode,a.chrome,out/label,repeat))
                        save(out/'report.json',report)
                    first=rows['baseline'][0]
                    for row in rows['baseline']+rows['candidate']:
                        if row['browser']!=first['browser'] or row['geometryDigests']!=first['geometryDigests'] or row['pngDigests']!=first['pngDigests']:raise RuntimeError('workload parity failed '+mode)
                    metrics,flags=compare(rows['baseline'],rows['candidate']);rows['metrics']=metrics;rows['parity']='exact sampled SVG state and PNG hashes';report['investigation'] += [{'mode':mode,'metric':f} for f in flags]
                    save(out/'report.json',report)
            report['build']['ratio']=statistics.median(report['build']['candidate']['ms'])/statistics.median(report['build']['baseline']['ms'])
            if report['build']['ratio']>1.10:report['investigation'].append({'mode':'build','metric':'elapsed'})
            for p in BUNDLES:
                b=report['build']['baseline']['bundles'][p]['bytes'];c=report['build']['candidate']['bundles'][p]['bytes']
                if c/b>1.10:report['investigation'].append({'mode':'bundle','metric':p})
        report['status']='PASS';report['performanceVerdict']='INVESTIGATE' if report['investigation'] else 'NO_TRIGGER'
        output=json.dumps(summarize(report),allow_nan=False)
        print(output)
    except Exception as exc:
        report['status']='FAIL';report['error']=str(exc);raise
    finally:save(out/'report.json',report)
if __name__=='__main__':main()
