"""UI sync simulation: verified session endpoint is mocked, not real auth."""
import json
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch();context=b.new_context();state={'signed':False};errors=[]
 def respond(route):
  route.fulfill(status=200,content_type='application/json',headers={'Cache-Control':'private, no-store'},body=json.dumps({'configured':True,'authenticated':state['signed'],'email':'fictional@example.invalid' if state['signed'] else None}))
 context.route('**/api/account/session',respond)
 a=context.new_page();a.on('pageerror',lambda e:errors.append(str(e)))
 a.goto('http://127.0.0.1:3000/account',wait_until='networkidle',timeout=60000);a.get_by_role('button',name='Email me a sign-in link').wait_for()
 a.evaluate("localStorage.setItem('fictional_cv_test','keep me')")
 other=context.new_page();other.goto('http://127.0.0.1:3000/account',wait_until='networkidle');state['signed']=True
 a.bring_to_front();a.evaluate("window.dispatchEvent(new Event('focus'))");a.get_by_text('Signed in as fictional@example.invalid.').wait_for(timeout=10000)
 assert a.get_by_role('button',name='Email me a sign-in link').count()==0
 other.bring_to_front();other.evaluate("window.dispatchEvent(new Event('focus'))");other.get_by_text('Signed in as fictional@example.invalid.').wait_for(timeout=10000);state['signed']=False
 a.bring_to_front();a.evaluate("window.dispatchEvent(new Event('focus'))");a.get_by_role('button',name='Email me a sign-in link').wait_for(timeout=10000)
 assert a.evaluate("localStorage.getItem('fictional_cv_test')")=='keep me';assert not errors,errors
 print('PASS revalidate when returning to tab after simulated sign-in and sign-out; local data preserved');b.close()
