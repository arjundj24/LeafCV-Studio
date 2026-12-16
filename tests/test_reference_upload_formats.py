"""Actual fictional PDF upload: source gives content, chosen format stays intact."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright
FIXTURE = str(Path(__file__).resolve().parent / "fixtures" / "fictional-reference-cv.pdf")
ROOT='http://127.0.0.1:3000/'
ITEMS=[('Campus Logo Format','Select format'),('Jake’s 1-Page ATS','Select format'),('IIT / NIT Boxed Table','Select format'),('Deedy 2-Column Modern','Select format'),('Awesome-CV Executive','Select format'),('Custom Format Studio','Select format'),('Software Developer Resume','Use this format'),('Classic Resume','Use this format')]+[(n+' — RenderCV','Analyze & use format') for n in ['Classic','Ember','Engineeringclassic','Engineeringresumes','Harvard','Ink','Moderncv','Opal','Sb2nov']]
with sync_playwright() as p:
 b=p.chromium.launch()
 for title,button in ITEMS:
  page=b.new_page(viewport={'width':1280,'height':900});page.on('dialog', lambda dialog: dialog.accept());page.goto(ROOT,wait_until='networkidle',timeout=60000)
  page.get_by_role('link',name='Browse all formats').click();h=page.get_by_role('heading',name=title,exact=True);h.wait_for(timeout=30000)
  page.locator('article').filter(has=h).get_by_role('button',name=button).click();page.wait_for_url(ROOT,timeout=60000);page.wait_for_load_state('networkidle')
  before=page.evaluate("JSON.parse(localStorage.getItem('leafcv_state_v2'))")
  card=page.locator('div').filter(has=page.get_by_role('heading',name='Upload YOUR Old CV (Details & Projects Only)')).filter(has=page.locator('input[type=file][multiple]')).last
  card.locator('input[type=file][multiple]').first.set_input_files(FIXTURE)
  page.wait_for_function("JSON.parse(localStorage.getItem('leafcv_state_v2')).basics.email === 'morgan.reference@example.com'",timeout=60000)
  after=page.evaluate("JSON.parse(localStorage.getItem('leafcv_state_v2'))")
  assert after['template']==before['template'] and after.get('customFormat')==before.get('customFormat'),(title,'format changed')
  assert after['basics']['fullName'].upper()=='MORGAN EXAMPLE', (title,after['basics'])
  page.get_by_role('button',name='View LaTeX').click()
  assert 'MORGAN EXAMPLE' in page.locator('pre').last.inner_text().upper()
  print('PASS',title,'actual PDF details imported, selected layout unchanged',flush=True);page.close()
 b.close()
