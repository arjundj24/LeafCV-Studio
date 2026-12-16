"""Sandbox integration test: run against a local LeafCV dev server on port 3000.
Requires Python Playwright and an installed Chromium browser.
"""
from playwright.sync_api import sync_playwright

IDS = ['Classic', 'Ember', 'Engineeringclassic', 'Engineeringresumes', 'Harvard', 'Ink', 'Moderncv', 'Opal', 'Sb2nov']
ROOT = 'http://127.0.0.1:3000'

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={'width': 1280, 'height': 900})
    page.goto(ROOT, wait_until='networkidle', timeout=60000)
    page.evaluate("let c=JSON.parse(localStorage.getItem('leafcv_state_v2'));c.basics.fullName='Preview Test User';c.basics.email='test@example.com';localStorage.setItem('leafcv_state_v2',JSON.stringify(c))")
    page.reload(wait_until='networkidle')
    for name in IDS:
        page.get_by_role('link', name='Browse all formats').click()
        heading = page.get_by_role('heading', name=f'{name} — RenderCV', exact=True)
        heading.wait_for(timeout=30000)
        card = page.locator('article').filter(has=heading)
        card.get_by_role('button', name='Analyze & use format').click()
        page.wait_for_url(ROOT + '/', timeout=30000)
        page.wait_for_timeout(300)
        result = page.evaluate("let c=JSON.parse(localStorage.getItem('leafcv_state_v2'));returnValue=[c.template,c.basics.fullName,c.basics.email,c.customFormat.accentColor];returnValue")
        assert result[0] == 'custom-studio', (name, result)
        assert result[1:3] == ['Preview Test User', 'test@example.com'], (name, result)
        print(f'{name}: selected; details preserved; accent {result[3]}', flush=True)
    browser.close()
