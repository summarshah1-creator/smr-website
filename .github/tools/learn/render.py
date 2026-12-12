#!/usr/bin/env python3
"""Learning Lab explainer renderer: films one explainer (learn/engine.js + comps.js) frame by frame and joins
the frames into an MP4 with ffmpeg. The engine is a pure function of time, so this matches the live app exactly.

  python3 .github/tools/learn/render.py v02 out.mp4            # silent, from learn/seed.json
  python3 .github/tools/learn/render.py v02 out.mp4 --sfx     # with the library's sound stings
  python3 .github/tools/learn/render.py v02 out.mp4 --voice narration.mp3 --music bed.mp3
  options: --src path/to/script-or-seed.json  --fps 30  --scale 0.5 (quick draft)  --log reuse.json

Narration/music files come from the app (made with his ElevenLabs / Lyria keys on the server); this script never
calls a paid API. Writes a reuse log (which library assets the video used) next to the MP4."""
import argparse, json, os, shutil, subprocess, sys, tempfile, threading, functools, http.server

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
LEARN = os.path.join(ROOT, 'learn')


def serve():
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=LEARN)
    h.log_message = lambda *a, **k: None
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), h)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('vid'); ap.add_argument('out')
    ap.add_argument('--src', default='seed.json'); ap.add_argument('--fps', type=int, default=30)
    ap.add_argument('--scale', type=float, default=1.0); ap.add_argument('--sfx', action='store_true')
    ap.add_argument('--voice'); ap.add_argument('--music'); ap.add_argument('--log')
    a = ap.parse_args()
    from playwright.sync_api import sync_playwright
    srv = serve(); port = srv.server_address[1]
    tmp = tempfile.mkdtemp(prefix='llr-')
    src = a.src if a.src.startswith('http') or not os.path.isabs(a.src) else os.path.relpath(a.src, LEARN)
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={'width': 1080, 'height': 1920}, device_scale_factor=a.scale)
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(f'http://127.0.0.1:{port}/render.html?v={a.vid}&src={src}')
        pg.wait_for_function('window.LLP_READY === true', timeout=30000)
        if errs: print('JS errors:', errs, file=sys.stderr); sys.exit(1)
        total = pg.evaluate('LLP.total'); cues = pg.evaluate('LLP.cues'); used = pg.evaluate('LLP.used()')
        n = int(total * a.fps)
        print(f'{a.vid}: {total:.1f}s, {n} frames', flush=True)
        stage = pg.locator('#stage')
        for i in range(n):
            pg.evaluate(f'LLP.seek({i / a.fps})')
            stage.screenshot(path=os.path.join(tmp, f'f{i:05d}.jpg'), type='jpeg', quality=88)
            if i % 150 == 0: print(f'  frame {i}/{n}', flush=True)
        used = pg.evaluate('LLP.used()')
        b.close()
    srv.shutdown()
    video = os.path.join(tmp, 'v.mp4')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(a.fps), '-i', os.path.join(tmp, 'f%05d.jpg'),
                    '-vf', 'scale=1080:1920:flags=lanczos,format=yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20',
                    '-movflags', '+faststart', video], check=True)
    ins, filt, k = [], [], 0
    if a.voice: ins += ['-i', a.voice]; filt.append(f'[{k + 1}:a]volume=1.0[a{k}]'); k += 1
    if a.music: ins += ['-i', a.music]; filt.append(f'[{k + 1}:a]volume=0.18,afade=t=out:st={max(0, total - 2):.2f}:d=2[a{k}]'); k += 1
    if a.sfx:
        for c in cues:
            f = os.path.join(LEARN, 'assets', 'sfx', c['sfx'] + '.mp3')
            if os.path.exists(f):
                ins += ['-i', f]; ms = int(c['t'] * 1000); filt.append(f'[{k + 1}:a]adelay={ms}|{ms},volume=0.5[a{k}]'); k += 1
    if k:
        mix = ''.join(f'[a{i}]' for i in range(k)) + f'amix=inputs={k}:normalize=0,atrim=0:{total:.2f}[aout]'
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', video] + ins + ['-filter_complex', ';'.join(filt + [mix]),
                        '-map', '0:v', '-map', '[aout]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-shortest', a.out], check=True)
    else:
        shutil.copy(video, a.out)
    log = {'video': a.vid, 'seconds': round(total, 2), 'assets_used': sorted(used), 'audio': {'voice': bool(a.voice), 'music': bool(a.music), 'sfx': a.sfx}}
    with open(a.log or os.path.splitext(a.out)[0] + '.reuse.json', 'w') as f: json.dump(log, f, indent=1)
    shutil.rmtree(tmp, ignore_errors=True)
    print('wrote', a.out)


if __name__ == '__main__':
    main()
