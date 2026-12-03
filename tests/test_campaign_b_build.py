"""Fast build-tool regression tests; no browser, network or CI required."""
import hashlib
import importlib.util
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

BUILDER = Path(__file__).resolve().parents[1] / 'tools' / 'build.py'
SPEC = importlib.util.spec_from_file_location('ace_builder', BUILDER)
builder = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(builder)


class BuildTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        for folder in ('runtime', 'configs', 'tools'):
            (self.root / folder).mkdir()
        shutil.copyfile(BUILDER, self.root / 'tools' / 'build.py')
        (self.root / 'runtime' / 'index.js').write_text(
            "import {\n  n\n} from './number.js';\n"
            "import word from './word.js';\n"
            "export const VERSION = '1.2.3';\n"
            "export const value = n + word;\n"
            "export function __setBakedConfigs(value) {}\n", encoding='utf-8')
        (self.root / 'runtime' / 'number.js').write_text('export const n = 2;\n', encoding='utf-8')
        (self.root / 'runtime' / 'word.js').write_text("export default 'x';\n", encoding='utf-8')
        (self.root / 'configs' / 'a.json').write_text(json.dumps({'name': 'Ελλάδα'}, ensure_ascii=False), encoding='utf-8')

    def run_build(self, *args):
        return subprocess.run([sys.executable, str(self.root / 'tools' / 'build.py'), *args],
                              cwd=self.root, capture_output=True, text=True, encoding='utf-8')

    def snapshot(self):
        return {p.name: (hashlib.sha256(p.read_bytes()).hexdigest(), p.stat().st_mtime_ns)
                for p in (self.root / 'dist').glob('*.js')}

    def test_pure_build_and_import_forms(self):
        bundles, version, modules, configs = builder.build_bundles(self.root)
        self.assertEqual((version, modules, configs), ('1.2.3', 3, 1))
        self.assertFalse((self.root / 'dist').exists())
        full = bundles['character.iife.js']
        self.assertIn("const { n } = __m['runtime/number.js'];", full)
        self.assertIn("const word = __m['runtime/word.js'].default;", full)
        self.assertIn('Ελλάδα', full)
        self.assertEqual(builder.build_bundles(self.root)[0], bundles)

    def test_check_is_nonmutating_and_detects_stale(self):
        self.assertEqual(self.run_build('--check').returncode, 1)
        self.assertFalse((self.root / 'dist').exists())
        self.assertEqual(self.run_build().returncode, 0)
        before = self.snapshot()
        self.assertEqual(self.run_build('--check').returncode, 0)
        self.assertEqual(self.snapshot(), before)
        path = self.root / 'dist' / 'character.slim.js'
        path.write_bytes(path.read_bytes() + b'// mutation\n')
        damaged = self.snapshot()
        result = self.run_build('--check')
        self.assertEqual(result.returncode, 1)
        self.assertIn('character.slim.js', result.stderr)
        self.assertEqual(self.snapshot(), damaged)
        self.assertEqual(self.run_build().returncode, 0)
        self.assertEqual(self.run_build('--check').returncode, 0)

    def test_invalid_config_and_import_fail_before_writing(self):
        self.assertEqual(self.run_build().returncode, 0)
        before = self.snapshot()
        config = self.root / 'configs' / 'a.json'
        valid = config.read_bytes()
        config.write_text('{invalid', encoding='utf-8')
        result = self.run_build()
        self.assertEqual(result.returncode, 1)
        self.assertIn('configs/a.json is not valid JSON', result.stderr)
        self.assertEqual(self.snapshot(), before)
        config.write_bytes(valid)
        (self.root / 'runtime' / 'index.js').write_text("import * as other from './number.js';\n", encoding='utf-8')
        result = self.run_build()
        self.assertEqual(result.returncode, 1)
        self.assertIn('unsupported import form', result.stderr)
        self.assertEqual(self.snapshot(), before)

    def test_slim_preserves_inline_svg_urls(self):
        src = '/* banner */\n// remove\n\n/* block\n */\nconst x = "http://www.w3.org/2000/svg"; // retain\n'
        self.assertEqual(builder.slim(src), '/* banner */\nconst x = "http://www.w3.org/2000/svg"; // retain\n')


if __name__ == '__main__':
    unittest.main()
