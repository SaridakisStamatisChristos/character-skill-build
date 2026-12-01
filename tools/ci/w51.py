"""Đợt 51 — GÓC NHÌN CẦM ĐIỆN THOẠI (`"view": { "phone": … }`): khung dọc (màn hình khoá → thông báo → chạm mở → khung chat, nút trả lời nhanh,
tránh dải phụ đề riêng của video), khung ngang (màn hình chính, tay trái, mục `together` có người dẫn, luồng tự viết: chạm một điểm, trả lời, vuốt cuộn);
acting_check đo máy trong khung, chữ ngoài dải phụ đề, tay bám mép máy, ngón cái chạm đúng đích, người cầm máy ẩn rồi hiện lại, thông báo mở ra chat;
tua tới / tua lùi cho cùng một khung; kịch bản chữ ("xem điện thoại", "mở tin nhắn: …"); tệp cảnh sai bị từ chối."""
from .common import *  # noqa: F401,F403

CLINIC = 'PHÒNG KHÁM THÚ Y MẪU'
REMIND = 'Nhắc lịch: bé Mít tiêm mũi 2 ngày 15/12 lúc 9:00. Vui lòng xác nhận giúp phòng khám ạ.'
NEEDLES = ('phone POV', 'the phone is in the frame', 'the screen text is inside the frame and clear of the subtitle bands', 'the hand holds the phone edge',
           'the thumb taps its targets on the screen', 'the fingers on the edge cover no screen text', 'the holder is hidden during the shot and back after', 'the notification opens into the chat')

POV51 = {
    # Khung dọc, phòng khách buổi chiều: điện thoại rung → cúi xem → góc nhìn: thông báo, chạm mở, chat, "Xác nhận" → cắt về.
    'portrait51': {'id': 'portrait51', 'width': 1080, 'height': 1920, 'set': {'preset': 'living-room', 'light': 'evening'},
                   'characters': [{'name': 'chu', 'id': 'girl', 'on': 'sofa', 'x': -300, 'z': -820, 'seated': True, 'holds': 'phone', 'faces': 'mit'},
                                  {'name': 'mit', 'species': 'orange_cat', 'x': 0, 'z': -500, 'faces': 'chu'}],
                   'script': [{'who': 'chu', 'do': [['notify', 'Tin nhắn mới', 1.0], ['readPhone', 0.8]]},
                              {'who': 'chu', 'view': {'phone': {'from': CLINIC, 'messages': [REMIND, 'Gọi 09•• ••• 123 nếu cần đổi lịch.'], 'chip': 'Xác nhận', 'avoid': [1480, 1640]}}},
                              {'who': 'chu', 'say': 'Mít ơi, sắp tới ngày tiêm rồi.', 'dur': 2.2}]},
    # Khung ngang, tay trái, màn hình chính, người dẫn nói trong lúc bà xem máy; luồng tự viết.
    'landscape51': {'id': 'landscape51', 'set': {'preset': 'living-room', 'light': 'evening'},
                    'characters': [{'name': 'loi_dan', 'narrator': True},
                                   {'name': 'ba', 'id': 'granny', 'on': 'sofa', 'x': -300, 'z': -820, 'seated': True, 'holds': 'phone', 'holdsHidden': True, 'faces': 'lu'},
                                   {'name': 'lu', 'species': 'corgi', 'x': 0, 'z': -500, 'faces': 'ba'}],
                    'script': [{'who': 'ba', 'do': [['readPhone', 1]]},
                               {'together': [{'who': 'loi_dan', 'say': 'Tin nhắc lịch tới đúng lúc.', 'dur': 2.4}, {'who': 'ba'}],
                                'view': {'phone': {'holder': 'ba', 'screen': 'home', 'hand': 'left', 'time': '19:30', 'from': 'TRẦN THỊ B',
                                                   'steps': [['wait', 0.5], ['banner', {'text': 'Mai cho bé Lu đi tiêm nhé bà!'}], ['wait', 1], ['open'], ['typing', 0.8],
                                                             ['message', 'Con đặt lịch 9:00 rồi ạ.'], ['wait', 0.6], ['tap', [0.5, 0.6]], ['reply', 'Ừ, bà nhớ rồi.'],
                                                             ['scroll', 0.2], ['wait', 0.8]]}}},
                               {'who': 'lu', 'do': ['wagTail']}]},
}


def _write_build(spec, work, part, tag):
    path = os.path.join(os.path.dirname(STAGE), f'_check_{tag}_{part}.json')
    try:
        json.dump(spec, open(path, 'w', encoding='utf-8'), ensure_ascii=False)
        return build(path, os.path.join(work, part))
    finally:
        if os.path.exists(path): os.remove(path)


@case('pov51', parts=('portrait51', 'landscape51', 'seek51', 'words51', 'bad51'), uses=('readPhone', 'phoneView', 'acting_check', 'script', 'page_eval'))
def pov51(work, problems, part):
    TAG = scratch('pov51')
    if part in POV51:
        done = _write_build(POV51[part], work, part, TAG)
        if done.returncode != 0: problems.append(f'{part}: the scene does not build: ' + done.stderr.strip()[-300:]); return
        html = open(os.path.join(work, part, 'index.html'), encoding='utf-8').read()
        for needle in ('VGCharacter.phoneView(', 'set.hide(', 'eyeAt51(', '"readPhone", Math.max(0.2, pov51_1.duration', '...back51[1]'):
            if needle not in html: problems.append(f'{part}: {needle} is not in the composition')
        done = subprocess.run([sys.executable, os.path.join(HERE, 'acting_check.py'), os.path.join(work, part)], capture_output=True, text=True)
        if done.returncode != 0: problems.append(f'{part}: ' + (done.stdout.strip() or done.stderr.strip())[-900:])
        else:
            for needle in NEEDLES:
                if needle not in done.stdout: problems.append(f'{part}: acting_check did not measure "{needle}":\n' + done.stdout[-400:])
            if part == 'portrait51' and 'bands 326–456, 1480–1640' not in done.stdout: problems.append(f'{part}: the caption band and the "avoid" band are not both checked:\n' + done.stdout[-400:])
    if part == 'seek51':
        # TUA TỚI / TUA LÙI: cùng một lúc trong góc nhìn cho cùng số đo (máy, chữ, đầu ngón cái, máy quay), dù trước đó đã tua đi đâu.
        done = _write_build(POV51['portrait51'], work, part, TAG)
        if done.returncode != 0: problems.append(f'{part}: the scene does not build: ' + done.stderr.strip()[-300:]); return
        script = ("(() => { const tl = window.__timelines['portrait51'], pov = window.__pov51[0], snap = (t) => { tl.seek(t, false); window.__set.update(); const p = pov.probe(), c = window.__set.camera;"
                  " return JSON.stringify([p.shown, p.phone, p.tip, p.texts.map((x) => [x.text, x.y0]), p.chat, p.bubbles, ['x', 'y', 'z', 'yaw', 'pitch', 'lens'].map((k) => +c[k].toFixed(2))]); };"
                  " const mid = (pov.start + pov.end) / 2, tap = pov.start + pov.taps[0].t + 0.07, a = [snap(mid), snap(tap)]; snap(tl.duration() - 0.1); snap(0); snap(pov.start + 0.2);"
                  " const b = [snap(tap), snap(mid)].reverse(); return { same: a[0] === b[0] && a[1] === b[1], a, b }; })()")
        got = page_eval(os.path.join(work, part), script)
        if not isinstance(got, dict): problems.append(f'{part}: could not run the page'); return
        if not got.get('same'): problems.append(f'{part}: the phone shot is not a function of time — {str(got.get("a"))[:300]} vs {str(got.get("b"))[:300]}')
    if part == 'words51':
        # Kịch bản chữ: "[xem điện thoại]" → readPhone (điện thoại cất sẵn), "[mở tin nhắn: người gửi | tin | nút: …]" → góc nhìn cầm điện thoại.
        text = os.path.join(work, 'pov51.txt')
        open(text, 'w', encoding='utf-8').write('bối cảnh: phòng khách · khung: dọc\nchị chủ (girl, ngồi) · mèo Mít (orange_cat)\n\n'
                                                'chị chủ: [xem điện thoại]\nchị chủ: [mở tin nhắn: PHÒNG KHÁM THÚ Y MẪU | Nhắc lịch: bé Mít tiêm mũi 2, ngày 15/12 | nút: Xác nhận | trả lời: Dạ, em cảm ơn]\n'
                                                'chị chủ: Mít ơi, sắp tới ngày tiêm rồi.\n')
        done = subprocess.run([sys.executable, os.path.join(HERE, 'script.py'), text, '--no-build'], capture_output=True, text=True)
        if done.returncode != 0: problems.append('script.py pov51: ' + (done.stderr or done.stdout).strip()[-300:]); return
        made = json.load(open(os.path.join(work, 'pov51.scene.json'), encoding='utf-8'))
        want = [{'who': 'chi_chu', 'do': [['readPhone', 2]]},
                {'who': 'chi_chu', 'view': {'phone': {'from': CLINIC, 'messages': ['Nhắc lịch: bé Mít tiêm mũi 2, ngày 15/12'], 'chip': 'Xác nhận', 'reply': 'Dạ, em cảm ơn'}}}]
        if made['script'][:2] != want: problems.append(f'script.py pov51: script {made["script"][:2]}, want {want}')
        holder = next((c for c in made['characters'] if c['name'] == 'chi_chu'), {})
        if holder.get('holds') != 'phone' or not holder.get('holdsHidden'): problems.append(f'script.py pov51: the holder should get a put-away phone — got {holder}')
        bad = os.path.join(work, 'pov51bad.txt')
        open(bad, 'w', encoding='utf-8').write('bối cảnh: phòng khách\nchị chủ (girl)\n\nchị chủ: [mở tin nhắn: PHÒNG KHÁM THÚ Y MẪU]\n')
        done = subprocess.run([sys.executable, os.path.join(HERE, 'script.py'), bad, '--no-build'], capture_output=True, text=True)
        if done.returncode == 0 or 'requires a sender and at least one message' not in (done.stderr + done.stdout): problems.append('script.py pov51: "[mở tin nhắn: …]" without a message should be refused — got: ' + (done.stderr or done.stdout)[-200:])
    if part == 'bad51':
        base = POV51['portrait51']
        phone = base['script'][1]['view']['phone']
        cases = (('no 3D set', {'set': None}, None, 'add "set" at the top'),
                 ('holder without a phone', {'characters': [dict(base['characters'][0], holds='cup'), base['characters'][1]]}, None, 'must hold a phone'),
                 ('unknown key', None, {'who': 'chu', 'view': {'phone': dict(phone, colour='red')}}, 'unknown key "colour"'),
                 ('screen under the subtitles', None, {'who': 'chu', 'view': {'phone': dict(phone, avoid=[900, 1000])}}, 'runs under the subtitle band 900–1000'),
                 ('unknown step', None, {'who': 'chu', 'view': {'phone': dict(phone, steps=[['banner'], ['swipeLeft']])}}, 'unknown step "swipeLeft"'),
                 ('a pet holds it', None, {'who': 'mit', 'view': {'phone': phone}}, 'needs a person holding a phone'),
                 ('phone off the frame', None, {'who': 'chu', 'view': {'phone': dict(phone, size=0.9, top=0.5)}}, 'does not fit in the 1080 × 1920 frame'),
                 ('other camera keys', None, {'who': 'chu', 'view': {'phone': phone, 'yaw': 10}}, 'with "phone" takes nothing else'),
                 ('no sender', None, {'who': 'chu', 'view': {'phone': {'messages': ['…']}}}, '"view.phone.from"'),
                 ('together without a holder', None, {'together': [{'who': 'chu'}, {'who': 'mit', 'do': ['meow']}, {'who': 'chu2'}], 'view': {'phone': phone}}, 'say whose phone'))
        for label, top, turn, needle in cases:
            bad = json.loads(json.dumps(base))
            if top:
                for key, value in top.items():
                    if value is None: bad.pop(key, None)
                    else: bad[key] = value
                if 'set' in top:
                    for c in bad['characters']: c.pop('on', None); c.pop('z', None); c['x'] = 500 if c['name'] == 'chu' else 800
            if turn:
                if 'together' in turn: bad['characters'].append(dict(base['characters'][0], name='chu2', x=-100, holds='phone'))
                bad['script'][1] = turn
            done = _write_build(bad, work, 'bad51', TAG)
            if done.returncode == 0 or needle not in done.stderr: problems.append(f'bad51 ({label}): should be refused with "{needle}" — got: ' + (done.stderr.strip()[-250:] or 'no error'))
