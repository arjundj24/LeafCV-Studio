"""Safe default: no configured provider, no session, no CV-data migration."""
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch();page=b.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto('http://127.0.0.1:3000/',wait_until='networkidle',timeout=60000);page.wait_for_function("!!localStorage.getItem('leafcv_state_v2')")
 page.evaluate("""()=>{let c=JSON.parse(localStorage.getItem('leafcv_state_v2'));c.basics.fullName='Fictional Keeper';localStorage.setItem('leafcv_state_v2',JSON.stringify(c));}""")
 page.get_by_role('link',name='Account',exact=True).click();page.wait_for_load_state('networkidle');page.get_by_text('Account sign-in is not configured in this environment yet.').wait_for()
 assert page.get_by_role('button',name='Continue with Google').is_disabled()
 assert page.get_by_role('button',name='Email me a sign-in link').is_disabled()
 assert page.evaluate("JSON.parse(localStorage.getItem('leafcv_state_v2')).basics.fullName")=='Fictional Keeper'
 r=page.request.get('http://127.0.0.1:3000/api/account/session');assert r.json()=={'authenticated':False,'configured':False};assert 'no-store' in r.headers['cache-control']
 r=page.request.get('http://127.0.0.1:3000/auth/callback?next=https://evil.example',max_redirects=0);assert r.status==307 and r.headers['location'].endswith('/account?result=error') and 'no-store' in r.headers['cache-control']
 assert not errors,errors;print('PASS unconfigured account, no external redirect, private responses, existing CV unchanged');b.close()
