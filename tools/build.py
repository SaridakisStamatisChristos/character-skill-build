#!/usr/bin/env python3
"""Build the library as a plain-script bundle exposing window.VGCharacter.

    python tools/build.py          regenerate both distribution files
    python tools/build.py --check  verify committed bundles without writing

No Node or third-party bundler is required. Only the ES import/export forms
used by this repository are supported; unsupported forms fail explicitly.
Saved configs are embedded in both bundles.
"""
import argparse
import glob
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GLOBAL_NAME = 'VGCharacter'
ENTRY = 'runtime/index.js'


def resolve(path, importer):
    return os.path.normpath(os.path.join(os.path.dirname(importer), path)).replace(os.sep, '/')


def build_bundles(root=ROOT):
    """Return ordered generated text and module/config counts; do not write files."""
    order, seen, code = [], set(), {}

    def load(module):
        if module in seen:
            return
        seen.add(module)
        with open(os.path.join(root, module), encoding='utf-8') as f:
            source = f.read()
        # Join multiline named imports before processing individual lines.
        source = re.sub(r"^import\s+\{[^}]*\}\s+from\s+'[^']+';", lambda m: re.sub(r'\s*\n\s*', ' ', m.group(0)), source, flags=re.M)
        exports, lines = [], []
        for line in source.split('\n'):
            m = re.match(r"^import\s+(.+?)\s+from\s+'(.+?)';\s*$", line)
            if m:
                what, target = m.group(1), resolve(m.group(2), module)
                load(target)
                if what.startswith('{'):
                    lines.append(f"const {what} = __m['{target}'];")
                elif re.match(r'^[A-Za-z_$][\w$]*$', what):
                    lines.append(f"const {what} = __m['{target}'].default;")
                else:
                    raise ValueError(f'{module}: unsupported import form: {line}')
                continue
            if line.startswith('import '):
                raise ValueError(f'{module}: unsupported import form: {line}')
            m = re.match(r'^export\s+(?:async\s+)?(?:function\*?|class|const|let)\s+([A-Za-z_$][\w$]*)', line)
            if m:
                exports.append(m.group(1))
                lines.append(re.sub(r'^export\s+', '', line))
                continue
            m = re.match(r'^export\s+default\s+(.*)$', line)
            if m:
                exports.append('default: __default')
                lines.append('const __default = ' + m.group(1))
                continue
            m = re.match(r'^export\s+\{(.+?)\};\s*$', line)
            if m:
                exports += [x.strip() for x in m.group(1).split(',') if x.strip()]
                continue
            if line.startswith('export '):
                raise ValueError(f'{module}: unsupported export form: {line}')
            lines.append(line)
        code[module] = '\n'.join(lines) + '\nreturn { ' + ', '.join(exports) + ' };'
        order.append(module)

    load(ENTRY)
    with open(os.path.join(root, ENTRY), encoding='utf-8') as f:
        match = re.search(r"export const VERSION = '([^']+)'", f.read())
    version = match.group(1) if match else '0.0.0'

    # Fail on malformed saved configs instead of silently omitting them.
    baked = {}
    for path in sorted(glob.glob(os.path.join(root, 'configs', '*.json'))):
        try:
            with open(path, encoding='utf-8') as f:
                baked[os.path.splitext(os.path.basename(path))[0]] = json.load(f)
        except Exception as error:
            raise ValueError(f'configs/{os.path.basename(path)} is not valid JSON: {error}') from error

    # Preserve the historical generated banner byte-for-byte for compatibility.
    out = [f'/* {GLOBAL_NAME} v{version} — bản dựng một tệp của character-skill-build. SINH TỰ ĐỘNG bằng tools/build.py — đừng sửa tay. */',
           f'var {GLOBAL_NAME} = (function () {{', "'use strict';", 'const __m = {};']
    for module in order:
        out.append(f"\n/* ───── {module} ───── */\n__m['{module}'] = (function () {{\n{code[module]}\n}})();")
    out.append(f"\n__m['{ENTRY}'].__setBakedConfigs({json.dumps(baked, ensure_ascii=False)});")
    out.append(f"return __m['{ENTRY}'];\n}})();")
    full = '\n'.join(out) + '\n'
    return {'character.iife.js': full, 'character.slim.js': slim(full)}, version, len(order), len(baked)


def slim(text):
    """Strip standalone comments and blank lines; retain inline comments and SVG URLs."""
    kept, in_block = [text.split('\n', 1)[0]], False
    for line in text.split('\n')[1:]:
        stripped = line.strip()
        if in_block:
            if '*/' in stripped:
                in_block = False
            continue
        if not stripped or stripped.startswith('//'):
            continue
        if stripped.startswith('/*'):
            if '*/' not in stripped:
                in_block = True
            continue
        kept.append(line)
    return '\n'.join(kept) + '\n'


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__.split('\n', 1)[0])
    parser.add_argument('--check', action='store_true', help='fail if generated bundles differ; write nothing')
    args = parser.parse_args(argv)
    try:
        bundles, version, modules, configs = build_bundles()
        dist = os.path.join(ROOT, 'dist')
        if args.check:
            stale = []
            for name, text in bundles.items():
                try:
                    with open(os.path.join(dist, name), 'rb') as f:
                        if f.read() != text.encode('utf-8'):
                            stale.append(name)
                except FileNotFoundError:
                    stale.append(name)
            if stale:
                print('[build] stale or missing: ' + ', '.join(stale), file=sys.stderr)
                return 1
            print('[build] committed bundles match generated output')
            return 0
        os.makedirs(dist, exist_ok=True)
        for name, text in bundles.items():
            with open(os.path.join(dist, name), 'w', encoding='utf-8', newline='\n') as f:
                f.write(text)
        size = lambda name: os.path.getsize(os.path.join(dist, name)) // 1024
        print(f"[build] v{version} · {modules} modules · {configs} baked configs → dist/character.iife.js ({size('character.iife.js')} KB), dist/character.slim.js ({size('character.slim.js')} KB)")
        return 0
    except (OSError, ValueError) as error:
        print(f'[build] {error}', file=sys.stderr)
        return 1


if __name__ == '__main__':
    sys.exit(main())
