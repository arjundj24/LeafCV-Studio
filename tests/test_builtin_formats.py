"""Browser smoke checks for LeafCV's six format choices and two curated entries."""
import io, zipfile
from playwright.sync_api import sync_playwright
ROOT='http://127.0.0.1:3000/'
ITEMS=[('Campus Logo Format','campus-emblem'),('Jake’s 1-Page ATS','jakes-ats'),('IIT / NIT Boxed Table','iit-placement'),('Deedy 2-Column Modern','deedy-twocol'),('Awesome-CV Executive','awesome-cv'),('Custom Format Studio','custom-studio')]
with sync_playwright() as p:
 b=p.chromium.launch();page=b.new_page(viewport={'width':1440,'height':900},accept_downloads=True)
 page.route('**/LeafCV-Template-Catalog/main/catalog.json',lambda r:r.fulfill(path='/home/user/LeafCV-Template-Catalog/catalog.json',content_type='application/json'))
 page.goto(ROOT,wait_until='networkidle');page.wait_for_function("!!localStorage.getItem('leafcv_state_v2')")
 page.evaluate("let c=JSON.parse(localStorage.getItem('leafcv_state_v2'));c.basics.fullName='Preview Test User';c.basics.email='test@example.com';localStorage.setItem('leafcv_state_v2',JSON.stringify(c))");page.reload(wait_until='networkidle')
 for title, expected in ITEMS:
  page.get_by_role('link',name='Browse all formats').click(); page.get_by_role('heading',name='Software Developer Resume',exact=True).wait_for(); h=page.get_by_role('heading',name=title,exact=True);h.wait_for();page.locator('article').filter(has=h).get_by_role('button',name='Select format').click();page.wait_for_url(ROOT)
  page.wait_for_function("JSON.parse(localStorage.getItem('leafcv_state_v2')).template === '"+expected+"'")
  data=page.evaluate("JSON.parse(localStorage.getItem('leafcv_state_v2'))");assert data['basics']['fullName']=='Preview Test User' and data['basics']['email']=='test@example.com', (title,data['basics']['fullName'],data['basics']['email'])
  page.get_by_role('button',name='View LaTeX').click();tex=page.locator('pre').last.inner_text();assert 'test@example.com' in tex;page.get_by_role('button',name='✕ Close').click()
  print(title,'selection, details, LaTeX OK',flush=True)
 for title in ['Software Developer Resume','Classic Resume']:
  page.get_by_role('link',name='Browse all formats').click(); page.get_by_role('heading',name='Software Developer Resume',exact=True).wait_for(); h=page.get_by_role('heading',name=title,exact=True);h.wait_for();page.locator('article').filter(has=h).get_by_role('button',name='Use this format').click();page.wait_for_url(ROOT)
  page.wait_for_function("JSON.parse(localStorage.getItem('leafcv_state_v2')).template === 'custom-studio'")
  data=page.evaluate("JSON.parse(localStorage.getItem('leafcv_state_v2'))");assert data['basics']['fullName']=='Preview Test User' and data['basics']['email']=='test@example.com', (title,data['basics']['fullName'],data['basics']['email'])
  print(title,'selection, details OK',flush=True)
 b.close()
