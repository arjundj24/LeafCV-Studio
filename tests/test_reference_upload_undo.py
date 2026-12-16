"""Fictional PDF: cancellation and one-step undo, plus no reference logo copy."""
import base64
from pathlib import Path
from playwright.sync_api import sync_playwright
FIXTURE = str(Path(__file__).resolve().parent / "fixtures" / "fictional-reference-cv.pdf")
ROOT='http://127.0.0.1:3000/'
with sync_playwright() as p:
 b=p.chromium.launch();page=b.new_page();page.goto(ROOT,wait_until='networkidle',timeout=60000)
 page.wait_for_function("!!localStorage.getItem('leafcv_state_v2')",timeout=30000)
 page.evaluate("""() => {let c=JSON.parse(localStorage.getItem('leafcv_state_v2'));c.basics.fullName='User Before Upload';c.basics.email='before@example.com';c.basics.summary='Preserve my text';c.basics.showLogo=true;c.basics.logoDataUrl='data:image/png;base64,bXktbG9nbw==';c.education[0].institution='My Existing School';c.projects[0].title='My Edited Project';localStorage.setItem('leafcv_state_v2',JSON.stringify(c));}""")
 page.reload(wait_until='networkidle');before=page.evaluate("JSON.parse(localStorage.getItem('leafcv_state_v2'))")
 card=page.locator('div').filter(has=page.get_by_role('heading',name='Upload YOUR Old CV (Details & Projects Only)')).filter(has=page.locator('input[type=file][multiple]')).last
 field=card.locator('input[type=file][multiple]').first
 page.once('dialog',lambda d:d.dismiss());field.set_input_files(FIXTURE);page.wait_for_timeout(300)
 assert page.evaluate("JSON.parse(localStorage.getItem('leafcv_state_v2'))")==before
 print('PASS cancelled upload changes nothing')
 page.once('dialog',lambda d:d.accept());field.set_input_files(FIXTURE)
 page.wait_for_function("JSON.parse(localStorage.getItem('leafcv_state_v2')).education.some(e => e.institution.includes('Example University'))",timeout=60000)
 changed=page.evaluate("JSON.parse(localStorage.getItem('leafcv_state_v2'))")
 assert any(e['institution']=='My Existing School' for e in changed['education'])
 assert any(x['title']=='My Edited Project' for x in changed['projects'])
 assert changed['basics']['email']=='before@example.com' and changed['basics']['summary']=='Preserve my text' and changed['basics']['fullName']=='User Before Upload'
 assert changed['basics']['logoDataUrl']==before['basics']['logoDataUrl'] and changed['basics']['showLogo']==True
 assert changed['template']==before['template'] and changed['customFormat']==before['customFormat']
 page.reload(wait_until='networkidle')
 page.once('dialog',lambda d:d.accept())
 page.get_by_role('button',name='Undo latest CV upload').click()
 page.wait_for_function("JSON.parse(localStorage.getItem('leafcv_state_v2')).basics.email === 'before@example.com'")
 after=page.evaluate("JSON.parse(localStorage.getItem('leafcv_state_v2'))");assert before==after
 print('PASS previous content and user logo restored by durable undo after reload');b.close()
