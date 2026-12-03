import sys
from pathlib import Path
import unittest

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'tools'))
from b12_recovery_scope import accepts


class RecoveryScopeTests(unittest.TestCase):
    def test_known_recovery_paths(self):
        self.assertTrue(accepts(['tools/serve.py','tools/check_b11.py','.github/workflows/campaign-b-integration.yml']))

    def test_runtime_catalog_or_compiler_changes_need_full_qualification(self):
        for path in ('runtime/person.js','foundry/core.mjs','tools/scene.py','tools/scenelib/foundry.py','dist/character.slim.js'):
            with self.subTest(path=path):
                self.assertFalse(accepts(['tools/serve.py',path]))

    def test_empty_unknown_and_traversal_paths_rejected(self):
        for paths in ([],['unknown'],['tools/../runtime/person.js']):
            self.assertFalse(accepts(paths))
