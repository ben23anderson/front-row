# Draws every button picture and saves art/thumbs.webp and js/thumbs.js. Needs Playwright.   thumbs.py <game folder>
import subprocess,time,json,base64,sys
from playwright.sync_api import sync_playwright
ROOT=sys.argv[1]; q=sys.argv[2] if len(sys.argv)>2 else ''
srv=subprocess.Popen(['python3','-m','http.server','8141','-d',ROOT],stderr=subprocess.DEVNULL,stdout=subprocess.DEVNULL); time.sleep(.7)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); g=b.new_page(viewport={'width':400,'height':400}); g.on('pageerror',lambda e:print('ERR',e)); g.goto('http://127.0.0.1:8141/tools/thumbs.html'+('?only='+q if q else '')); g.wait_for_function("document.title=='ok'",timeout=1500000)
    url=g.evaluate("o.toDataURL('image/webp',.86)"); open(ROOT+'/art/thumbs.webp','wb').write(base64.b64decode(url.split(',')[1])); i=g.evaluate('index'); w,h=g.evaluate('[o.width,o.height]')
    open(ROOT+'/js/thumbs.js','w').write('/* Where each button picture is on art/thumbs.webp. Made by tools/thumbs.py. */\nconst THUMBS = { across: 13, rows: %d, at: %s };\n'%(h//165,json.dumps(i))); print(len(i),w,h)
finally: srv.kill()
