"""Обкладинка новорічного подарунка (два роботи на горі Байтсів): python3 studio/bake_gift.py → app/assets/news/ny2027.webp
Потрібні playwright, Chrome, Pillow, node (esbuild і three — як у build.sh)."""
import base64, functools, http.server, io, json, os, subprocess, sys, threading
from PIL import Image
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = os.environ.get('LABDEPS', '/tmp/in4lab')
JS = subprocess.run([D + '/node_modules/.bin/esbuild', 'src/gift.js', '--bundle', '--minify', '--format=iife'], cwd=R + '/studio', env={**os.environ, 'NODE_PATH': D + '/node_modules'}, capture_output=True, text=True, check=True).stdout
POSE = {'arms': [[0, 0, -2.35], [0, 0, 2.35]], 'tilt': .2}
OPT = {'bots': [{'costume': 'costume-elf', 'emotion': 'happy'}, {'costume': 'costume-nicholas', 'emotion': 'cool'}], 'pose': [POSE, POSE], 'd': 79, 'el': 1.08, 'at': [0, 14, -4.5], 'expo': 1.1}
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=R)); threading.Thread(target=s.serve_forever, daemon=True).start()
def bake(out, w=1280, h=720, **o):
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        g = b.new_page(); g.set_default_timeout(900000); g.on('pageerror', lambda e: print('ERR', e)); g.goto(f'http://127.0.0.1:{s.server_port}/README.md')
        for f in ['code/lib/three.min.js', 'app/assets/robot.js']: g.add_script_tag(url='/' + f)
        g.add_script_tag(content=JS); d = g.evaluate('([w,h,o])=>In4Gift(w,h,o)', [w, h, {**OPT, **o}]); b.close()
    Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))).convert('RGB').save(out, quality=86, method=6)
if __name__ == '__main__':
    if len(sys.argv) > 1: bake(sys.argv[1], 960, 540, samples=6, **json.loads(sys.argv[2] if len(sys.argv) > 2 else '{}'))
    else: os.makedirs(R + '/app/assets/news', exist_ok=True); bake(R + '/app/assets/news/ny2027.webp')
