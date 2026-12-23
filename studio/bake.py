"""Мініатюри фонів: рендер порожніх сцен у app/assets/bg. Потрібні playwright, Chrome і Pillow."""
import base64, functools, http.server, io, os, sys, threading
from PIL import Image
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = R + '/app/assets/bg'; os.makedirs(OUT, exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=R)); threading.Thread(target=s.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    g = b.new_page(); g.set_default_timeout(900000); g.goto(f'http://127.0.0.1:{s.server_port}/README.md')
    for f in ['code/lib/three.min.js', 'app/assets/robot.js', 'app/assets/studio.js']: g.add_script_tag(url='/' + f)
    for i in sys.argv[1:] or ['bg-lesson', 'bg-winter', 'bg-space', 'bg-hell', 'bg-disco']:
        for suf, w, h, size, feet in [('', 640, 640, .625, .8), ('-lb', 720, 676, .686, .863)]:
            d = g.evaluate("async([id,w,h,size,feet])=>(await In4Studio.photo({bg:id},w,h,{size,feet,empty:true,samples:48,ms:1e9})).toDataURL('image/png')", [i, w, h, size, feet])
            Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))).convert('RGB').save(f'{OUT}/{i}{suf}.webp', quality=84, method=6); print(i + suf)
