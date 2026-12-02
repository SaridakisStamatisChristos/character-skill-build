#!/usr/bin/env python3
"""Verify checkout bytes against Git blobs, independent of the bundle builder."""
import hashlib
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SCOPES = ('runtime', 'characters', 'dist', 'vendor', 'configs', 'foundry')

def main():
    raw = subprocess.check_output(['git', 'ls-tree', '-r', '-z', 'HEAD', '--', *SCOPES], cwd=ROOT)
    count = 0
    mismatches = []
    for row in raw.split(b'\0'):
        if not row:
            continue
        meta, name = row.split(b'\t', 1)
        mode, kind, expected = meta.decode('ascii').split()
        path = ROOT / name.decode('utf-8')
        if kind != 'blob' or mode not in ('100644', '100755'):
            raise RuntimeError(f'unexpected tracked object: {path}')
        data = path.read_bytes()
        actual = hashlib.sha1(f'blob {len(data)}\0'.encode('ascii') + data).hexdigest()
        count += 1
        if actual != expected:
            mismatches.append(str(path.relative_to(ROOT)))
    if not count or mismatches:
        raise RuntimeError(f'checkout bytes differ from Git: {mismatches}; count={count}')
    print(f'[checkout] {count} integrity-sensitive files match committed Git blob bytes')

if __name__ == '__main__':
    main()
