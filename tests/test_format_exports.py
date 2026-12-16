"""RenderCV end-to-end smoke checks against a running local development server.
Checks browser flow, persistence, format color, preview, LaTeX and ZIP contents.
Does not compile LaTeX or judge design fidelity.
"""
import io, zipfile, fitz
from playwright.sync_api import sync_playwright

NAMES=['Classic','Ember','Engineeringclassic','Engineeringresumes','Harvard','Ink','Moderncv','Opal','Sb2nov']
ROOT='http://127.0.0.1:3000/'
with sync_playwright() as p:
    browser=p.chromium.launch()
    page=browser.new_page(viewport={'width':1440,'height':900},accept_downloads=True)
    errors=[]
    page.on('pageerror',lambda error: errors.append(str(error)))
    page.goto(ROOT,wait_until='networkidle',timeout=60000)
    page.wait_for_function("!!localStorage.getItem('leafcv_state_v2')", timeout=30000)
    page.evaluate("let c=JSON.parse(localStorage.getItem('leafcv_state_v2'));c.basics.fullName='Preview Test User';c.basics.email='test@example.com';localStorage.setItem('leafcv_state_v2',JSON.stringify(c))")
    page.reload(wait_until='networkidle')
    for name in NAMES:
        page.get_by_role('link',name='Browse all formats').click()
        heading=page.get_by_role('heading',name=f'{name} — RenderCV',exact=True)
        heading.wait_for(timeout=30000)
        page.locator('article').filter(has=heading).get_by_role('button',name='Analyze & use format').click()
        page.wait_for_url(ROOT,timeout=30000)
        page.locator('#cv-print-sheet').first.wait_for(timeout=30000)
        data=page.evaluate("JSON.parse(localStorage.getItem('leafcv_state_v2'))")
        assert data['template']=='custom-studio' and data['basics']['fullName']=='Preview Test User' and data['basics']['email']=='test@example.com', (name,'selection/details',data['template'])
        accent=data['customFormat']['accentColor'].lstrip('#').lower()
        assert 'Preview Test User' in page.locator('#cv-print-sheet').first.inner_text(), (name,'preview name')
        page.get_by_role('button',name='View LaTeX').click()
        code=page.locator('pre').last.inner_text()
        assert 'Preview Test User' in code and 'test@example.com' in code, (name,'LaTeX content')
        assert accent in code.lower(), (name,'LaTeX accent',accent)
        page.get_by_role('button',name='✕ Close').click()
        with page.expect_download(timeout=10000) as dl_info:
            page.get_by_role('button',name='Overleaf .ZIP').click()
        dl=dl_info.value
        with open(dl.path(),'rb') as f: contents=f.read()
        with zipfile.ZipFile(io.BytesIO(contents)) as z:
            tex=[x for x in z.namelist() if x.endswith('.tex')]
            assert tex, (name,'missing .tex')
            assert 'test@example.com' in z.read(tex[0]).decode(), (name,'ZIP CV content')
        page.reload(wait_until='networkidle')
        data=page.evaluate("JSON.parse(localStorage.getItem('leafcv_state_v2'))")
        assert data['customFormat']['accentColor'].lstrip('#').lower()==accent, (name,'persistence')
        page.get_by_role('button',name='ATS Check & Export').click()
        page.get_by_role('button',name='Save PDF Directly').wait_for()
        pdf=page.pdf(format='A4', print_background=True)
        with fitz.open(stream=pdf,filetype='pdf') as doc:
            text=' '.join(p.get_text() for p in doc)
            assert 'Preview Test User'.lower() in text.lower(), (name,'printed PDF missing name',text[:300])
            assert 'test@example.com' in text, (name,'printed PDF missing email')
        page.evaluate('window.__printCalled = false; window.print = () => { window.__printCalled = true; }')
        page.get_by_role('button',name='Save PDF Directly').click()
        page.wait_for_function('window.__printCalled === true', timeout=5000)
        page.get_by_role('button',name='Start & Import').click()
        print(f'{name}: preview, LaTeX, ZIP, print PDF, persistence OK (accent {accent})',flush=True)
    assert not errors, ('browser page errors',errors)
    browser.close()
