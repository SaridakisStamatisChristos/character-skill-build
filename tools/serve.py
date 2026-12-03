#!/usr/bin/env python3
"""Loopback-only Studio server. Legacy config Save keeps a rollback copy;
Foundry revisions are immutable. python tools/serve.py [port] [--mount=DIR].
"""
import contextlib, functools, hashlib, http.server, json, os, re, secrets, stat
import subprocess, sys, threading, urllib.parse
from pathlib import Path

GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARGS = [a for a in sys.argv[1:] if not a.startswith('--')]
CONG = int(ARGS[0]) if ARGS else 8300
MOUNT = next((os.path.abspath(a.split('=', 1)[1]) for a in sys.argv[1:] if a.startswith('--mount=')), None)
MOUNT_PREFIX = '/__project/'
LIMIT = 200_000
LOCK = threading.RLock()
CONFIG = re.compile(r'/api/character/config/([a-z][a-z0-9_]{0,63})')
DEFINITION = re.compile(r'/api/foundry/definitions/(ace_local_[a-z0-9_]{1,48})/([1-9][0-9]{0,9})')
REVISION = re.compile(r'(ace_local_[a-z0-9_]{1,48})--([1-9][0-9]{0,9})\.json')


class StudioServer(http.server.ThreadingHTTPServer):
    # Six parallel Foundry catalog requests must fit even while accept is
    # briefly descheduled. Keep a bounded queue above the browser's fan-out.
    request_queue_size = 64

# Derived from runtime/schema.js and the exact native registry.
CONTRACT = json.loads("{\"person\":{\"proportions\":[\"neckDrop\",\"headSize\",\"torsoScale\",\"legScale\"],\"arms\":[\"upperArmLength\",\"forearmLength\",\"armThickness\",\"handSize\",\"restUpperArm\",\"restForearm\"],\"sleeves\":[\"sleeveLength\",\"sleeveSlant\",\"sleeveFlare\",\"sleeveHemWidth\",\"sleeveCornerRadius\"],\"legs\":[\"thighLength\",\"shinLength\",\"legThickness\",\"legGap\",\"footSize\"],\"faceShape\":[\"halfWidth\",\"crownHeight\",\"chinLength\",\"widestY\",\"foreheadSquareness\",\"jawSquareness\",\"foreheadWidth\",\"chinWidth\"],\"brows\":[\"halfLength\",\"thickness\",\"arch\",\"taper\",\"slant\"],\"browPosition\":[\"browSpacing\",\"browY\"],\"posture\":[\"stoop\",\"skirtLength\",\"skirtFlare\"],\"features\":[\"eyeSpacing\",\"eyeY\",\"eyeSize\",\"noseOffsetY\",\"noseSize\",\"mouthY\",\"mouthWidth\"],\"restPose\":[\"x\",\"y\",\"opacity\",\"scale\",\"facing\",\"lean\",\"breath\",\"shoulders\",\"headTilt\",\"headX\",\"headY\",\"upperArmL\",\"upperArmR\",\"forearmL\",\"forearmR\",\"armSwingL\",\"armSwingR\",\"thighL\",\"thighR\",\"shinL\",\"shinR\",\"kneeLiftL\",\"kneeLiftR\",\"seat\",\"eyesClosed\",\"lookX\",\"lookY\",\"browL\",\"browR\",\"mouthOpen\",\"pucker\",\"smile\",\"handL\",\"handR\",\"itemL\",\"itemR\"]},\"pet\":{\"shape\":[\"headSize\",\"bodyLength\",\"bodyThickness\",\"legLength\",\"tailLength\",\"tailCurl\",\"earSize\"]},\"hands\":[\"relaxed\",\"fist\",\"thumb\",\"point\"],\"pets\":[\"dog\",\"cat\",\"shiba\",\"orange_cat\",\"rabbit\",\"corgi\",\"poodle\",\"husky\",\"black_dog\",\"white_cat\",\"calico\",\"black_cat\"],\"people\":[\"default\",\"vet\",\"surgeon\",\"nurse\",\"doctor\",\"receptionist\",\"barista\",\"granny\",\"grandpa\",\"clerk\",\"girl\",\"boy\",\"manager\",\"owner_woman\",\"owner_man\",\"mother\",\"pharmacist\"]}")

class RequestError(Exception):
    def __init__(self, status, message):
        super().__init__(message)
        self.status = status

def pairs(items):
    result = {}
    for key, value in items:
        if key in result or key in ('__proto__', 'constructor', 'prototype'):
            raise ValueError('duplicate or unsafe key')
        result[key] = value
    return result

def bad_constant(value):
    raise ValueError('non-finite JSON')

def decode(data):
    return json.loads(data.decode('utf-8'), object_pairs_hook=pairs, parse_constant=bad_constant)

def validate_config(identifier, data):
    if not isinstance(data, dict):
        raise RequestError(400, 'config must be an object')
    kind = 'pet' if identifier in CONTRACT['pets'] or (
        identifier not in CONTRACT['people'] and 'shape' in data) else 'person'
    groups = CONTRACT[kind]
    for group, values in data.items():
        if group not in groups and group != 'colors':
            raise RequestError(400, 'unknown config group')
        if not isinstance(values, dict):
            raise RequestError(400, 'config group must be an object')
        for key, value in values.items():
            if group == 'colors':
                # Native public color maps explicitly allow custom keys.
                if not re.fullmatch(r'[A-Za-z][A-Za-z0-9_]{0,63}', key) or not isinstance(value, str) or not re.fullmatch(r'#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})', value):
                    raise RequestError(400, 'invalid color')
            elif key not in groups[group]:
                raise RequestError(400, 'unknown config property')
            elif group == 'restPose' and key in ('handL', 'handR'):
                if not isinstance(value, str) or value not in CONTRACT['hands']:
                    raise RequestError(400, 'invalid hand shape')
            elif type(value) not in (int, float) or not -1e6 <= value <= 1e6:
                raise RequestError(400, 'invalid numeric value')
    return data

def is_link(info):
    return stat.S_ISLNK(info.st_mode) or bool(getattr(info, 'st_file_attributes', 0) & 0x400)

def safe_directory(name, create=False):
    root = Path(GOC).resolve(strict=True)
    directory = root / name
    if create:
        directory.mkdir(mode=0o700, exist_ok=True)
    info = directory.lstat()
    if is_link(info) or not stat.S_ISDIR(info.st_mode) or directory.resolve(strict=True) != directory:
        raise RequestError(403, 'unsafe storage directory')
    return directory

@contextlib.contextmanager
def storage(name, create=False):
    directory = safe_directory(name, create)
    fd = os.open(directory, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW) if os.name == 'posix' else None
    try:
        yield directory, fd
    finally:
        if fd is not None:
            os.close(fd)

def target(directory, fd, name):
    return name if fd is not None else str(directory / name)

def kw(fd):
    return {'dir_fd': fd} if fd is not None else {}

def inspect(directory, fd, name):
    info = os.stat(target(directory, fd, name), follow_symlinks=False, **kw(fd))
    if is_link(info) or not stat.S_ISREG(info.st_mode):
        raise RequestError(403, 'unsafe storage file')
    return info

def read_file(directory, fd, name):
    try:
        info = inspect(directory, fd, name)
    except FileNotFoundError:
        return None
    if info.st_size > LIMIT:
        raise RequestError(413, 'stored file too large')
    flags = os.O_RDONLY | getattr(os, 'O_NOFOLLOW', 0) | getattr(os, 'O_BINARY', 0)
    with os.fdopen(os.open(target(directory, fd, name), flags, **kw(fd)), 'rb') as stream:
        actual = os.fstat(stream.fileno())
        if not stat.S_ISREG(actual.st_mode) or (info.st_dev, info.st_ino) != (actual.st_dev, actual.st_ino):
            raise RequestError(403, 'storage file changed')
        data = stream.read(LIMIT + 1)
    if len(data) > LIMIT:
        raise RequestError(413, 'stored file too large')
    return data

def atomic_write(directory, fd, name, data, immutable=False):
    tmp = '.ace-' + secrets.token_hex(16) + '.tmp'
    flags = os.O_WRONLY | os.O_CREAT | os.O_EXCL | getattr(os, 'O_BINARY', 0)
    handle = os.open(target(directory, fd, tmp), flags, 0o600, **kw(fd))
    try:
        with os.fdopen(handle, 'wb') as stream:
            stream.write(data)
            stream.flush()
            os.fsync(stream.fileno())
        if fd is None:
            safe_directory(directory.name)
        try:
            inspect(directory, fd, name)
            if immutable:
                raise RequestError(409, 'revision already exists')
        except FileNotFoundError:
            pass
        src, dst = target(directory, fd, tmp), target(directory, fd, name)
        dirs = {'src_dir_fd': fd, 'dst_dir_fd': fd} if fd is not None else {}
        if immutable:
            try:
                os.link(src, dst, **dirs)
            except FileExistsError as exc:
                raise RequestError(409, 'revision already exists') from exc
        else:
            os.replace(src, dst, **dirs)
        if fd is not None:
            os.fsync(fd)
    finally:
        try:
            os.unlink(target(directory, fd, tmp), **kw(fd))
        except FileNotFoundError:
            pass

def etag(data):
    return '"' + hashlib.sha256(data).hexdigest() + '"'

def inventory(directory, fd):
    entries = os.listdir(fd if fd is not None else directory)
    if len(entries) > 4096:
        raise RequestError(409, 'local library capacity exceeded')
    rows = []
    for name in sorted(entries):
        match = REVISION.fullmatch(name)
        if match:
            inspect(directory, fd, name)
            rows.append({'characterId': match[1], 'revision': int(match[2])})
    return rows

def validate_definition(data, identifier, revision):
    if not isinstance(data, dict) or data.get('characterId') != identifier or type(data.get('revision')) is not int or data['revision'] != revision or not 1 <= revision <= 2147483647:
        raise RequestError(400, 'definition identity must match URL')
    try:
        raw = json.dumps(data, ensure_ascii=False, allow_nan=False).encode('utf-8')
    except (ValueError, UnicodeError) as exc:
        raise RequestError(400, 'invalid definition') from exc
    # Fixed local executable and module. User data is stdin, never code/path.
    try:
        result = subprocess.run(['node', str(Path(GOC) / 'foundry' / 'b11-validate.mjs')],
            input=raw, stdout=subprocess.PIPE, stderr=subprocess.PIPE, cwd=GOC,
            timeout=15, check=False)
    except (OSError, subprocess.TimeoutExpired) as exc:
        raise RequestError(503, 'local Foundry validator unavailable') from exc
    if result.returncode == 2:
        raise RequestError(400, 'invalid Foundry definition or capability')
    if result.returncode != 0 or not 0 < len(result.stdout) <= LIMIT:
        raise RequestError(503, 'Foundry assets or validator unavailable')
    validated = decode(result.stdout)
    if validated.get('characterId') != identifier or validated.get('revision') != revision:
        raise RequestError(503, 'validator identity mismatch')
    return result.stdout

class H(http.server.SimpleHTTPRequestHandler):
    # Python's OS-dependent MIME registry can classify .mjs/.js incorrectly on
    # Windows. Module scripts must have a JavaScript MIME type with nosniff.
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                      '.js': 'text/javascript', '.mjs': 'text/javascript',
                      '.json': 'application/json', '.html': 'text/html',
                      '.css': 'text/css', '.svg': 'image/svg+xml'}

    def handle(self):
        try:
            super().handle()
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
            pass  # client closed a preview or connection during response
    def setup(self):
        super().setup()
        self.connection.settimeout(15)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        super().end_headers()

    def log_message(self, *a):
        pass

    def _tra(self, status, value, headers=None):
        self._reply(status, json.dumps(value, ensure_ascii=False, allow_nan=False).encode('utf-8'), headers)

    def _reply(self, status, data, headers=None):
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(data)))
        for key, value in (headers or {}).items():
            self.send_header(key, value)
        self.end_headers()
        if self.command != 'HEAD':
            self.wfile.write(data)

    def _host(self):
        values = self.headers.get_all('Host') or []
        port = self.server.server_port
        permitted = {f'127.0.0.1:{port}', f'localhost:{port}'}
        if port == 80:
            permitted.update(('127.0.0.1', 'localhost'))
        if len(values) != 1 or values[0].lower() not in permitted:
            raise RequestError(403, 'loopback host required')
        return values[0].lower()

    def _write_origin(self):
        host = self._host()
        origins = self.headers.get_all('Origin') or []
        if len(origins) > 1 or (origins and origins[0] != 'http://' + host):
            raise RequestError(403, 'cross-origin write rejected')
        if self.headers.get('Sec-Fetch-Site') not in (None, 'same-origin', 'none'):
            raise RequestError(403, 'cross-site write rejected')

    def translate_path(self, path):
        clean = urllib.parse.unquote(path.split('?', 1)[0].split('#', 1)[0])
        mounted = MOUNT and clean.startswith(MOUNT_PREFIX)
        root = Path(MOUNT if mounted else self.directory).resolve()
        rel = clean[len(MOUNT_PREFIX):] if mounted else clean.lstrip('/')
        invalid = any(p.startswith('.') for p in rel.split('/')) or '\\' in rel or '\x00' in rel
        try:
            resolved = (root / rel).resolve()
            if invalid or not resolved.is_relative_to(root) or any(p.startswith('.') for p in resolved.relative_to(root).parts):
                return str(root / '.ace-denied' / 'not-found')
            return str(resolved)
        except (OSError, ValueError, RuntimeError):
            return str(root / '.ace-denied' / 'not-found')

    def _body(self):
        types = self.headers.get_all('Content-Type') or []
        if len(types) != 1 or not re.fullmatch(r'application/json(?:\s*;\s*charset\s*=\s*utf-8)?', types[0], re.I):
            raise RequestError(415, 'application/json required')
        sizes = self.headers.get_all('Content-Length') or []
        if self.headers.get('Transfer-Encoding') is not None or len(sizes) != 1 or not re.fullmatch(r'[0-9]{1,9}', sizes[0]):
            raise RequestError(400, 'invalid content length')
        size = int(sizes[0])
        if not 0 < size <= LIMIT:
            raise RequestError(413, 'payload size')
        try:
            raw = self.rfile.read(size)
            if len(raw) != size:
                raise RequestError(400, 'truncated payload')
            return decode(raw)
        except (UnicodeError, ValueError, RecursionError, TimeoutError) as exc:
            raise RequestError(400, 'invalid JSON') from exc

    def _read_api(self):
        match, definition = CONFIG.fullmatch(self.path), DEFINITION.fullmatch(self.path)
        if match or definition:
            folder, name = ('configs', match[1] + '.json') if match else (
                'studio-library', definition[1] + '--' + definition[2] + '.json')
            with LOCK:
                try:
                    with storage(folder) as (directory, fd):
                        data = read_file(directory, fd, name)
                except FileNotFoundError:
                    data = None
            if data is None:
                raise RequestError(404, 'not found')
            self._reply(200, data, {'ETag': etag(data)})
            return True
        if self.path == '/api/foundry/definitions':
            with LOCK:
                try:
                    with storage('studio-library') as (directory, fd):
                        rows = inventory(directory, fd)
                except FileNotFoundError:
                    rows = []
            self._tra(200, {'definitions': rows})
            return True
        if self.path.startswith('/api/'):
            raise RequestError(404, 'not found')
        return False

    def _read(self, base):
        try:
            self._host()
            if not self._read_api():
                base()
        except RequestError as exc:
            self._tra(exc.status, {'error': str(exc)})
        except ConnectionError:
            return
        except OSError:
            self._tra(500, {'error': 'local storage error'})

    def do_GET(self):
        self._read(super().do_GET)

    def do_HEAD(self):
        self._read(super().do_HEAD)

    def do_POST(self):
        try:
            self._write_origin()
            match, definition = CONFIG.fullmatch(self.path), DEFINITION.fullmatch(self.path)
            if not match and not definition:
                raise RequestError(404, 'not found')
            data = self._body()
            if match:
                self._save_config(match[1], validate_config(match[1], data))
            else:
                self._save_definition(definition[1], int(definition[2]), data)
        except RequestError as exc:
            self._tra(exc.status, {'error': str(exc)})
        except ConnectionError:
            return
        except (OSError, ValueError, RecursionError):
            self._tra(500, {'error': 'local storage or validation error'})

    def _save_config(self, identifier, data):
        name = identifier + '.json'
        content = (json.dumps(data, ensure_ascii=False, indent=2, allow_nan=False) + '\n').encode('utf-8')
        if len(content) > LIMIT:
            raise RequestError(413, 'serialized config too large')
        with LOCK, storage('configs', create=True) as (directory, fd):
            previous = read_file(directory, fd, name)
            matches = self.headers.get_all('If-Match') or []
            absent = self.headers.get_all('If-None-Match') or []
            if len(matches) > 1 or len(absent) > 1 or (matches and absent):
                raise RequestError(400, 'invalid write precondition')
            if matches and (previous is None or matches[0] != etag(previous)):
                raise RequestError(412, 'config changed; reload before saving')
            if absent and (absent != ['*'] or previous is not None):
                raise RequestError(412, 'config already exists; reload before saving')
            if previous is not None and previous != content:
                atomic_write(directory, fd, name + '.bak', previous)
            atomic_write(directory, fd, name, content)
        self._tra(200, {'status': 'ok', 'file': 'configs/' + name}, {'ETag': etag(content)})

    def _save_definition(self, identifier, revision, data):
        content = validate_definition(data, identifier, revision)
        name = identifier + '--' + str(revision) + '.json'
        with LOCK, storage('studio-library', create=True) as (directory, fd):
            rows = inventory(directory, fd)
            versions = [row['revision'] for row in rows if row['characterId'] == identifier]
            if len(rows) >= 4096 or revision != max(versions, default=0) + 1:
                raise RequestError(409, 'revision must be the next unused version')
            atomic_write(directory, fd, name, content, immutable=True)
        self._tra(201, {'status': 'ok', 'characterId': identifier, 'revision': revision}, {'ETag': etag(content)})

if __name__ == '__main__':
    srv = StudioServer(('127.0.0.1', CONG), functools.partial(H, directory=GOC))
    print(f'studio:  http://127.0.0.1:{srv.server_port}/studio/', flush=True)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        srv.server_close()
