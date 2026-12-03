"""Focused B2 checks: run with python -m unittest discover -s tests -p test_campaign_b_tooling.py."""
import ast
import copy
import importlib.util
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
BASE = '26c3c6f90f358054cb1c90b692739617bcbb5997'
TOOLS = ROOT / 'tools'
sys.path.insert(0, str(TOOLS))


def module(source, name):
    # Both immutable predecessor and candidate use the same scene compiler.
    # No modified source is written into the working tree.
    import types
    m = types.ModuleType(name)
    m.__file__ = str(TOOLS / 'script.py')
    exec(compile(source, m.__file__, 'exec'), m.__dict__)
    return m


def baseline_source():
    return subprocess.check_output(['git', 'show', BASE + ':tools/script.py'],
                                   cwd=ROOT, text=True, encoding='utf-8')


class IgnorePresentation(ast.NodeTransformer):
    """Retain every condition, expression and statement except declared diagnostic surfaces."""
    def visit_Raise(self, node):
        if isinstance(node.exc, ast.Call) and isinstance(node.exc.func, ast.Name) and node.exc.func.id == 'ScriptError':
            node.exc.args = [ast.Constant(value='<diagnostic>')]
        return self.generic_visit(node)

    def visit_Assign(self, node):
        if (len(node.targets) == 1 and isinstance(node.targets[0], ast.Name)
                and node.targets[0].id == 'where' and isinstance(node.value, ast.JoinedStr)):
            # Context-only localization: preserve the interpolated line-number expression.
            for part in node.value.values:
                if isinstance(part, ast.Constant) and part.value in ('dòng ', 'line '):
                    part.value = '<line> '
        return self.generic_visit(node)


class EnglishToolsTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.before = baseline_source()
        cls.after = (TOOLS / 'script.py').read_text(encoding='utf-8')
        cls.old = module(cls.before, 'ace_b2_old')
        cls.new = module(cls.after, 'ace_b2_new')

    def test_ast_parser_parity(self):
        def parser_ast(source):
            parsed = ast.parse(source)
            parsed.body = [node for node in parsed.body
                           if not (isinstance(node, ast.Expr) and isinstance(node.value, ast.Constant)
                                   and isinstance(node.value.value, str))
                           and not (isinstance(node, ast.FunctionDef) and node.name == 'main')]
            return ast.dump(IgnorePresentation().visit(parsed), include_attributes=False)
        self.assertEqual(parser_ast(self.before), parser_ast(self.after))
        mutant = self.after.replace("if not cast:", "if cast:", 1)
        self.assertNotEqual(parser_ast(self.before), parser_ast(mutant))

    def test_legacy_and_english_dialogue_differential(self):
        samples = [
            (ROOT / 'examples/scene/english-shorthand.txt').read_text(encoding='utf-8'),
            'bối cảnh: phòng khám · máy: tự động · khung: dọc\nbác sĩ (vet) · chó (dog, trên bàn)\nbác sĩ: Chào!\nchó: [vẫy đuôi]\n',
            'bối cảnh: công viên\nDoctor (vet) · Bella (dog)\nDoctor: Καλημέρα 世界!\nBella: [wagTail]\n',
        ]
        for sample in samples:
            with self.subTest(sample=sample[:50]):
                self.assertEqual(self.old.build_film(sample, 'reference.txt'),
                                 self.new.build_film(sample, 'reference.txt'))

    def test_cli_help_and_errors(self):
        def invoke(*args):
            return subprocess.run([sys.executable, str(TOOLS / 'script.py'), *args],
                                  cwd=ROOT, text=True, encoding='utf-8', capture_output=True)
        help_result = invoke('--help')
        self.assertEqual(help_result.returncode, 0)
        self.assertIn('--no-build', help_result.stdout)
        self.assertIn('Legacy shorthand script', help_result.stdout)
        with tempfile.TemporaryDirectory() as work:
            for source, expected in [
                ('bác sĩ (vet)\nbác sĩ: [bay lượn]\n', 'line 2'),
                ('bác sĩ (vet) · chó (dog)\nchó: Gâu!\n', 'is a pet and cannot speak'),
                ('bác sĩ (vet)\nbác sĩ: [giơ bảng]\n', 'requires sign text'),
                ('chó (dog) · bé (boy)\nchó → bé: dắt đi dạo\n', 'requires a person holding the leash'),
            ]:
                path = Path(work) / 'bad.txt'
                path.write_text(source, encoding='utf-8')
                result = invoke(str(path), '--no-build')
                self.assertNotEqual(result.returncode, 0)
                self.assertIn(expected, result.stderr)
                self.assertNotIn('Traceback', result.stderr)

    def test_examples_keep_action_structure(self):
        def structure(turns):
            return [({'together': structure(t['together'])} if 'together' in t else
                     (t.get('who'), [a[0] if isinstance(a, list) else a for a in t.get('do', [])],
                      'say' in t, t.get('shot'), t.get('view'))) for t in turns]
        for name in ('scene','scene-interact','scene-presenter','scene-vertical','scene-3d','scene-ride'):
            directory = ROOT / 'examples' / name
            old = json.loads((directory / 'scene.json').read_text(encoding='utf-8'))
            new = json.loads((directory / 'scene.en.json').read_text(encoding='utf-8'))
            self.assertEqual(structure(old['script']), structure(new['script']))
            self.assertEqual(new['id'], old['id'] + '-en')
            self.assertFalse(any('voice' in c for c in new['characters']))
            for t in new['script']:
                if 'say' in t:
                    self.assertGreater(t['dur'], 0)
                    self.assertNotIn('audio', t)


if __name__ == '__main__':
    unittest.main()
