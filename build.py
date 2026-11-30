# Bundle src/*.js into a single self-contained index.html (module order matters).
import os, subprocess, sys
d=os.path.dirname(os.path.abspath(__file__))
assets=os.path.join(d,'assets','drawn','manifest.json')
if not os.path.exists(assets) or not os.path.exists(os.path.join(d,'src','drawn-assets.js')):
    print('drawn assets missing — running tools/process_drawings.py')
    subprocess.check_call([sys.executable, os.path.join(d,'tools','process_drawings.py')])
ORDER=['platform','config','drawn-assets','drawn','levels','util','storage','account','board','chibi','heroes','sprites','scenes','audio','input','fx','economy','world','skills','player','weapon','enemy','wave','ui','main']
head=open(d+'/src/head.html').read()
js=''.join('/* ===== %s.js ===== */\n'%m+open(d+'/src/%s.js'%m).read()+'\n' for m in ORDER)
open(d+'/index.html','w').write(head+js+open(d+'/src/tail.html').read())
kb=os.path.getsize(d+'/index.html')/1024
print('built %.1f KB'%kb)
if kb>3072: print('WARNING: index.html exceeds 3 MB target', file=sys.stderr)
