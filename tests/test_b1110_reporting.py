#!/usr/bin/env python3
"""Exercise the actual main/report path without repeating the expensive browser run."""
import contextlib, copy, io, json, sys, tempfile, unittest
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'tools'))
import check_b1110_performance as bench

class Reporting(unittest.TestCase):
    def test_main_finishes_and_summary_matches_saved_report(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp)
            for label in ('baseline','candidate'):
                for path in bench.BUNDLES:
                    p=root/label/path;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(b'fixture')
                (root/label/'tools').mkdir()
            (root/'tools').mkdir()
            (root/'tools'/'b1110_performance_probe.html').write_text('fixture',encoding='utf-8')
            out=root/'out'
            candidate='a'*40
            @contextlib.contextmanager
            def worktree(repo,ref):
                yield root/('baseline' if ref==bench.FROZEN else 'candidate')
            @contextlib.contextmanager
            def serve(tree):
                yield tree.name
            row={k:10.0 for k in ('startupMs','loadMs','firstFrameMs','seekMsPerFrame','captureMsPerFrame','seekFramesPerSecond','captureFramesPerSecond','heapBytes','domNodes')}
            row.update(memory={'rssBytes':100,'pssBytes':None},browser='fixture',geometryDigests=['g'],pngDigests=['p'])
            def sample(*args):
                return copy.deepcopy(row)
            from types import SimpleNamespace
            # Explicitly simulate only external measurements. All main/report
            # control flow, comparisons, worktree loops and serialization run.
            buf=io.StringIO()
            args=['benchmark','--candidate',candidate,'--chrome','fixture','--out',str(out),'--rounds','3']
            with patch.object(bench,'ROOT',root/'tools'), patch.object(bench,'revision',side_effect=lambda r,v:v), patch.object(bench,'manifest',return_value={}), patch.object(bench,'worktree',worktree), patch.object(bench,'serve',serve), patch.object(bench,'sample',sample), patch.object(bench.subprocess,'run',return_value=SimpleNamespace(returncode=0,stdout=b'',stderr=b'')), patch.object(bench.sys,'argv',args), patch.object(bench.sys,'platform','linux'), contextlib.redirect_stdout(buf):
                # ROOT points to tools for the outside-repository check; the
                # fixture probe is also available at ROOT/tools as expected.
                (root/'tools'/'tools').mkdir()
                (root/'tools'/'tools'/'b1110_performance_probe.html').write_text('fixture',encoding='utf-8')
                bench.main()
            saved=json.loads((out/'report.json').read_text())
            emitted=json.loads(buf.getvalue())
            self.assertEqual(saved['status'],'PASS')
            self.assertEqual(emitted,bench.summarize(saved))
            self.assertEqual(set(emitted['modes']),set(bench.MODES))
            for mode in bench.MODES:
                self.assertEqual(emitted['modes'][mode]['seekMsPerFrame'],1.0)
                self.assertNotIn('pssBytes',emitted['modes'][mode])
                self.assertEqual(len(saved['modes'][mode]['baseline']),3)
                self.assertEqual(len(saved['modes'][mode]['candidate']),3)

if __name__=='__main__':unittest.main()
