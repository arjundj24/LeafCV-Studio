"""Select Harvard, compile LeafCV's generated .tex, and check heading rules geometrically.
Requires Chromium, PyMuPDF, and a Tectonic binary (TECTONIC env var).
"""
import os, subprocess, tempfile
from pathlib import Path
import pymupdf
from playwright.sync_api import sync_playwright
root='http://127.0.0.1:3000/'
with sync_playwright() as p:
 b=p.chromium.launch();page=b.new_page(viewport={'width':1400,'height':900})
 page.goto(root,wait_until='networkidle',timeout=60000)
 page.get_by_role('link',name='Browse all formats').click()
 heading=page.get_by_role('heading',name='Harvard — RenderCV',exact=True);heading.wait_for(timeout=30000)
 page.locator('article').filter(has=heading).get_by_role('button',name='Analyze & use format').click()
 page.wait_for_url(root,timeout=60000);page.wait_for_load_state('networkidle')
 page.get_by_role('button',name='View LaTeX').click();tex=page.locator('pre').last.inner_text()
 assert r'\leafsectionlines' in tex, 'generated LaTeX did not select centered rule layout'
 b.close()
with tempfile.TemporaryDirectory() as tmp:
 path=Path(tmp)/'cv.tex';path.write_text(tex)
 binary=os.environ.get('TECTONIC','/home/user/latex-test-bin/tectonic')
 env=os.environ.copy();env.update(XDG_CONFIG_HOME='/home/user/latex-test-bin/config', XDG_CACHE_HOME='/home/user/latex-test-bin/cache', XDG_DATA_HOME='/home/user/latex-test-bin/data')
 subprocess.run([binary,'--untrusted','--outdir',tmp,str(path)],env=env,check=True,stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=90)
 doc=pymupdf.open(str(Path(tmp)/'cv.pdf')); page=doc[0]
 for title in ['Summary','Education','Projects']:
  matches=page.search_for(title);assert matches, f'Missing heading {title}'
  text=matches[0]
  horizontal=[x['rect'] for x in page.get_drawings() if x['rect'].width>30 and x['rect'].height<2 and text.y0-2 <= x['rect'].y0 <= text.y1+2]
  left=[r for r in horizontal if r.x1<text.x0];right=[r for r in horizontal if r.x0>text.x1]
  assert left and right, (title,'expected line on each side',horizontal)
  assert abs(max(left,key=lambda r:r.width).width-max(right,key=lambda r:r.width).width)<3,(title,'not centered')
  print('PASS compiled PDF centered heading and two rules:',title)
