"""Кадри скрині для Light-версії: python3 studio/bake_chest.py → app/assets/chest/{rarity}-{0,1}.webp (0 — закрита, 1 — відкрита). Потрібні playwright, Chrome і Pillow."""
import functools, http.server, io, os, threading
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = ROOT + '/app/assets/chest'
PAGE = '<meta charset=utf-8><body style="margin:0;background:#07080f"><div id=c style="position:fixed;inset:0"></div><script src="/app/assets/studio.js"></script>'
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=ROOT)); threading.Thread(target=s.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    for r in ('common', 'rare', 'epic', 'legend'):
        g = b.new_page(viewport={'width': 640, 'height': 640}); g.set_default_timeout(120000); g.route('**/bake', lambda q: q.fulfill(body=PAGE, content_type='text/html')); g.goto(f'http://127.0.0.1:{s.server_port}/bake?q=2'.replace('/bake?q=2', '/bake')); g.wait_for_timeout(500)
        g.evaluate("r=>{window.__labManual=1;window.X=In4Studio.chest(document.getElementById('c'),{rarity:r,item:{img:''},wait:9});X.stage.tier=2;X.stage.applyTier()}", r)
        for i, n in enumerate((75, 0)):
            if i: g.evaluate("()=>{X.open();for(let i=0;i<42;i++)X.stage.step(1/30);Object.assign(X.drop.cam,{h:6.6,w:6,y:1.9,el:.26});X.drop.item.visible=false;X.stage.tws=[];X.drop.place();X.stage.draw()}")
            else: g.evaluate("k=>{for(let i=0;i<k;i++)X.stage.step(1/30);Object.assign(X.drop.cam,{h:6.6,w:6,y:1.9});X.drop.place();X.stage.draw()}", n)
            Image.open(io.BytesIO(g.screenshot())).convert('RGB').save(f'{OUT}/{r}-{i}.webp', quality=80, method=6)
        g.close()
    b.close()
