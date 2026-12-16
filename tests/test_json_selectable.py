"""Test allowlisted JSON Resume approximations using fictional user content."""
import os,subprocess,tempfile
from pathlib import Path
import pymupdf
from playwright.sync_api import sync_playwright
ROOT='http://127.0.0.1:3000/'
THEMES=['Academic Classic','First Role','Harvard Classic']
with sync_playwright() as p:
 b=p.chromium.launch();page=b.new_page(viewport={'width':1440,'height':900});page.on('dialog',lambda d:d.accept());errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(ROOT,wait_until='networkidle',timeout=60000)
 page.wait_for_function("!!localStorage.getItem('leafcv_state_v2')")
 page.evaluate("""() => {let c=JSON.parse(localStorage.getItem('leafcv_state_v2')); c.basics.fullName='Fictional Keeper'; c.basics.email='keeper@example.com'; c.basics.summary='Original content remains'; localStorage.setItem('leafcv_state_v2',JSON.stringify(c));}""")
 page.reload(wait_until='networkidle')
 for name in THEMES:
  page.get_by_role('link',name='Browse all formats').click();page.get_by_label('Filter by source').select_option('jsonresume');page.get_by_label('Filter by availability').select_option('selectable')
  sec=page.locator('section[aria-label="JSON Resume themes"]');sec.get_by_role('heading',name=name,exact=True).wait_for(timeout=30000)
  assert sec.locator('article').count()==3,sec.locator('article').count()
  card=sec.locator('article').filter(has=page.get_by_role('heading',name=name,exact=True))
  card.get_by_role('button',name='View LeafCV version').click();dialog=page.get_by_role('dialog');assert dialog.get_by_text('LeafCV preview with sample content.').count()==1;dialog.get_by_role('button',name='Close').click()
  card.get_by_role('button',name='Use approximate format').click();page.wait_for_url(ROOT,timeout=30000);page.wait_for_load_state('networkidle')
  cv=page.evaluate("JSON.parse(localStorage.getItem('leafcv_state_v2'))");assert cv['basics']['fullName']=='Fictional Keeper' and cv['basics']['email']=='keeper@example.com' and cv['basics']['summary']=='Original content remains',name
  assert cv['template']=='custom-studio';before_format=cv['customFormat']
  card=page.locator('div').filter(has=page.get_by_role('heading',name='Upload YOUR Old CV (Details & Projects Only)')).filter(has=page.locator('input[type=file][multiple]')).last
  with page.expect_response(lambda r: '/api/parse-pdf' in r.url and r.status == 200, timeout=60000):
   card.locator('input[type=file][multiple]').first.set_input_files(str(Path(__file__).parent/'fixtures/fictional-reference-cv.pdf'))
  page.wait_for_timeout(500)
  page.wait_for_function("JSON.parse(localStorage.getItem('leafcv_state_v2')).education.some(e => e.institution.includes('Example University'))",timeout=60000)
  after=page.evaluate("JSON.parse(localStorage.getItem('leafcv_state_v2'))");assert after['customFormat']==before_format and after['basics']['email']=='keeper@example.com',name
  page.get_by_role('button',name='View LaTeX').click();tex=page.locator('pre').last.inner_text();assert 'keeper@example.com' in tex and 'Jane Developer' not in tex
  with tempfile.TemporaryDirectory() as tmp:
   path=Path(tmp)/'cv.tex';path.write_text(tex)
   env=os.environ.copy();env.update(XDG_CONFIG_HOME='/home/user/latex-test-bin/config',XDG_CACHE_HOME='/home/user/latex-test-bin/cache',XDG_DATA_HOME='/home/user/latex-test-bin/data')
   r=subprocess.run(['/home/user/latex-test-bin/tectonic','--untrusted','--outdir',tmp,str(path)],env=env,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,timeout=90)
   assert r.returncode==0,r.stderr
   pdf=pymupdf.open(str(Path(tmp)/'cv.pdf'));assert 'Fictional Keeper' in ''.join(x.get_text() for x in pdf)
  page.get_by_role('button',name='✕ Close').click();print('PASS',name,'preview, selectable filter, user content and compiled PDF',flush=True)
 assert not errors,errors
 b.close()
