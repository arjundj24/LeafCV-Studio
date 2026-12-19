"""Simulated Supabase OTP flow; never calls the real provider."""
import json,base64,time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch();ctx=b.new_context();state={'signed':False,'requests':[]};errors=[]
 def session(route):route.fulfill(status=200,content_type='application/json',body=json.dumps({'configured':True,'authenticated':state['signed'],'email':'fictional@example.invalid' if state['signed'] else None}))
 def send(route):state['requests'].append(('send',route.request.post_data_json));route.fulfill(status=200,content_type='application/json',body='{}')
 def verify(route):
  data=route.request.post_data_json;state['requests'].append(('verify',data))
  if data.get('token')!='12345678':route.fulfill(status=403,content_type='application/json',body=json.dumps({'message':'invalid or expired','error_code':'otp_expired'}));return
  state['signed']=True
  enc=lambda x:base64.urlsafe_b64encode(json.dumps(x).encode()).decode().rstrip('=')
  jwt=enc({'alg':'none','typ':'JWT'})+'.'+enc({'sub':'fictional','exp':int(time.time())+3600})+'.x'
  route.fulfill(status=200,content_type='application/json',body=json.dumps({'access_token':jwt,'token_type':'bearer','expires_in':3600,'refresh_token':'fictional-refresh','user':{'id':'fictional','email':'fictional@example.invalid','app_metadata':{},'user_metadata':{},'aud':'authenticated','created_at':'2020-01-01T00:00:00Z'}}))
 ctx.route('**/api/account/session',session);ctx.route('**/auth/v1/otp**',send);ctx.route('**/auth/v1/verify**',verify)
 page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)));page.goto('http://127.0.0.1:3000/account',wait_until='networkidle',timeout=60000)
 page.get_by_label('Email address').fill('fictional@example.invalid');page.get_by_role('button',name='Send sign-in email').click();page.get_by_label('Email verification code').wait_for()
 page.get_by_label('Email verification code').fill('11111111');page.get_by_role('button',name='Verify code and sign in').click();page.get_by_text('That code is invalid or expired.',exact=False).wait_for()
 page.get_by_label('Email verification code').fill('12345678');page.get_by_role('button',name='Verify code and sign in').click();page.get_by_text('Signed in as fictional@example.invalid.').wait_for(timeout=10000)
 assert state['requests'][1][1]['type']=='email' and state['requests'][2][1]['email']=='fictional@example.invalid';assert not errors,errors
 print('PASS simulated email request, invalid code, successful verification and refreshed account display');b.close()
