"""Browser + compiled PDF regression for Moderncv education and experience date gutter."""
import os, subprocess, tempfile
from pathlib import Path
import pymupdf
from playwright.sync_api import sync_playwright
ROOT='http://127.0.0.1:3000/'
with sync_playwright() as p:
 b=p.chromium.launch();page=b.new_page(viewport={'width':1440,'height':900});page.on('dialog',lambda d:d.accept())
 page.goto(ROOT,wait_until='networkidle',timeout=60000)
 page.get_by_role('link',name='Browse all formats').click();h=page.get_by_role('heading',name='Moderncv — RenderCV',exact=True);h.wait_for(timeout=30000)
 page.locator('article').filter(has=h).get_by_role('button',name='Analyze & use format').click();page.wait_for_url(ROOT,timeout=60000);page.wait_for_load_state('networkidle')
 assert page.evaluate("JSON.parse(localStorage.getItem('leafcv_state_v2')).customFormat.dateGutter") is True
 card=page.locator('div').filter(has=page.get_by_role('heading',name='Upload YOUR Old CV (Details & Projects Only)')).filter(has=page.locator('input[type=file][multiple]')).last
 card.locator('input[type=file][multiple]').first.set_input_files(str(Path(__file__).parent/'fixtures/fictional-reference-cv.pdf'))
 page.wait_for_function("JSON.parse(localStorage.getItem('leafcv_state_v2')).basics.email === 'morgan.reference@example.com'",timeout=60000)
 page.get_by_role('button',name='View LaTeX').click();tex=page.locator('pre').last.inner_text();assert r'p{.20\textwidth}' in tex
 page.get_by_role('button',name='✕ Close').click()
 page.get_by_role('button',name='ATS Check & Export').click();page.get_by_role('button',name='Save PDF Directly').wait_for(timeout=30000)
 html=page.pdf(format='A4',print_background=True);doc=pymupdf.open(stream=html,filetype='pdf');print('Preview print pages',len(doc))
 page.get_by_role('button',name='Start & Import').click();b.close()
with tempfile.TemporaryDirectory() as tmp:
 path=Path(tmp)/'cv.tex';path.write_text(tex)
 env=os.environ.copy();env.update(XDG_CONFIG_HOME='/home/user/latex-test-bin/config', XDG_CACHE_HOME='/home/user/latex-test-bin/cache', XDG_DATA_HOME='/home/user/latex-test-bin/data')
 run=subprocess.run([os.environ.get('TECTONIC','/home/user/latex-test-bin/tectonic'),'--untrusted','--outdir',tmp,str(path)],env=env,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,timeout=90)
 assert run.returncode==0,run.stderr
 pdf=pymupdf.open(str(Path(tmp)/'cv.pdf'));print('compiled pages',len(pdf));p=pdf[0]
 for date,content in [('2022 - 2025','Data Analyst'),('2022','Example University')]:
  dates=p.search_for(date);titles=p.search_for(content);print(date,dates,content,titles)
  assert any(a.x1 < z.x0 and abs(a.y0-z.y0)<8 for a in dates for z in titles),(date,content,'not in date gutter')
 print('PASS Moderncv dates precede entries in compiled PDF')
 for date,content in [('2022 - 2025','Data Analyst'),('2022','Example University')]:
  dates=doc[0].search_for(date);titles=doc[0].search_for(content)
  assert any(a.x1 < z.x0 and abs(a.y0-z.y0)<12 for a in dates for z in titles),(date,content,'not in preview gutter')
 print('PASS Moderncv dates precede entries in browser print preview')
