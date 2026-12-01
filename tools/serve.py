#!/usr/bin/env python3
"""Local development server for Studio and verification pages.

    python3 tools/serve.py
    python3 tools/serve.py 8400
    python3 tools/serve.py 8400 --mount=/path/to/project

The server disables HTTP caching for edited ES modules. Studio's Save button
posts JSON to /api/character/config/<id>, writing configs/<id>.json.
A separately mounted project is served under /__project/.
Listen on 127.0.0.1 only; do not expose this development server remotely.
"""
import functools, http.server, json, os, re, sys, urllib.parse

GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARGS = [a for a in sys.argv[1:] if not a.startswith('--')]
CONG = int(ARGS[0]) if ARGS else 8300
# Mount a directory outside the repository at /__project/ so tools/peek.sh can inspect another project.
MOUNT = next((os.path.abspath(a.split('=', 1)[1]) for a in sys.argv[1:] if a.startswith('--mount=')), None)
MOUNT_PREFIX = '/__project/'

class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def log_message(self, *a): pass

    def translate_path(self, path):
        clean = path.split('?', 1)[0].split('#', 1)[0]
        if MOUNT and clean.startswith(MOUNT_PREFIX):
            target = os.path.normpath(os.path.join(MOUNT, urllib.parse.unquote(clean[len(MOUNT_PREFIX):])))
            # Disallow traversal outside the mounted directory using "..".
            return target if target == MOUNT or target.startswith(MOUNT + os.sep) else os.path.join(MOUNT, '__outside__')
        return super().translate_path(path)

    def _tra(self, ma, noi_dung):
        than = json.dumps(noi_dung, ensure_ascii=False).encode()
        self.send_response(ma)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(than)))
        self.end_headers()
        self.wfile.write(than)

    def do_POST(self):
        m = re.fullmatch(r'/api/character/config/([a-z][a-z0-9_]{0,63})', self.path)
        if not m: return self._tra(404, {'error': 'not found'})
        dai = int(self.headers.get('Content-Length') or 0)
        if not 0 < dai <= 200_000: return self._tra(400, {'error': 'payload size'})
        try: du_lieu = json.loads(self.rfile.read(dai))
        except Exception: return self._tra(400, {'error': 'invalid JSON'})
        if not isinstance(du_lieu, dict): return self._tra(400, {'error': 'config must be an object'})
        os.makedirs(os.path.join(GOC, 'configs'), exist_ok=True)
        with open(os.path.join(GOC, 'configs', m.group(1) + '.json'), 'w', encoding='utf-8') as f:
            json.dump(du_lieu, f, ensure_ascii=False, indent=2); f.write('\n')
        self._tra(200, {'status': 'ok', 'file': f'configs/{m.group(1)}.json'})

if __name__ == '__main__':
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', CONG), functools.partial(H, directory=GOC))
    print(f'studio:  http://127.0.0.1:{CONG}/studio/', flush=True)
    try: srv.serve_forever()
    except KeyboardInterrupt: pass
