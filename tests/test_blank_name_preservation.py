"""A partially completed CV with an empty name must survive format selection."""
from playwright.sync_api import sync_playwright
ROOT='http://127.0.0.1:3000/'
with sync_playwright() as p:
 b=p.chromium.launch();page=b.new_page();page.goto(ROOT,wait_until='networkidle')
 page.evaluate("""() => { let c=JSON.parse(localStorage.getItem('leafcv_state_v2')); c.basics.fullName=''; c.basics.email='blank-name@example.com'; c.basics.summary='Unfinished CV summary'; localStorage.setItem('leafcv_state_v2',JSON.stringify(c)); }""")
 page.reload(wait_until='networkidle')
 assert page.evaluate("JSON.parse(localStorage.getItem('leafcv_state_v2')).basics.email")=='blank-name@example.com'
 page.get_by_role('link',name='Browse all formats').click()
 h=page.get_by_role('heading',name='Jake’s 1-Page ATS',exact=True);h.wait_for()
 page.locator('article').filter(has=h).get_by_role('button',name='Select format').click()
 page.wait_for_url(ROOT,timeout=30000);page.wait_for_load_state('networkidle')
 data=page.evaluate("JSON.parse(localStorage.getItem('leafcv_state_v2'))")
 assert data['basics']['fullName']=='' and data['basics']['email']=='blank-name@example.com' and data['basics']['summary']=='Unfinished CV summary',data['basics']
 print('PASS blank-name in-progress CV survives reload and format selection');b.close()
