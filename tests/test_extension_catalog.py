"""Sandbox browser checks for data-only source index and independent fallbacks."""
import copy, json
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
INDEX=json.loads((ROOT/'public/catalogue-sandbox/extensions.json').read_text())
def load(page):
    page.goto('http://127.0.0.1:3000/browse',wait_until='domcontentloaded',timeout=60000)

def serve(route, data): route.fulfill(status=200, content_type='application/json', body=json.dumps(data))
with sync_playwright() as p:
    browser=p.chromium.launch()
    page=browser.new_page()
    load(page)
    page.get_by_label('Filter by source').select_option('jsonresume')
    section=page.locator('section[aria-label="JSON Resume themes"]')
    section.get_by_text('Abstract Margin',exact=True).wait_for(timeout=40000)
    assert page.get_by_text('Catalogue source index connected.').count()==1
    assert section.get_by_text('Loaded from catalogue snapshot.').count()==1
    img=section.locator('img').first; img.scroll_into_view_if_needed(); page.wait_for_function('(e)=>e.complete && e.naturalWidth>0',arg=img.element_handle(),timeout=15000)
    assert section.locator('img').count()==24
    section.get_by_role('button',name='View preview').first.click()
    assert page.get_by_role('dialog').get_by_text('Source only · import not yet supported.').count()==1
    print('PASS indexed discovery, official image, source-only modal')
    page.close()

    page=browser.new_page(); disabled=copy.deepcopy(INDEX)
    next(x for x in disabled['extensions'] if x['id']=='jsonresume')['enabled']=False
    requests=[];page.on('request',lambda r:requests.append(r.url))
    page.route('**/catalogue-sandbox/extensions.json', lambda r:serve(r,disabled))
    load(page);page.get_by_label('Filter by source').select_option('jsonresume')
    page.get_by_text('This source is disabled in the catalogue index.').wait_for(timeout=30000)
    assert not any('catalogue-sandbox/jsonresume.json' in x for x in requests)
    print('PASS disabled source is not loaded')
    page.close()

    page=browser.new_page();malicious=copy.deepcopy(INDEX)
    next(x for x in malicious['extensions'] if x['id']=='jsonresume')['manifest']='https://evil.example/execute.js'
    requests=[];page.on('request',lambda r:requests.append(r.url))
    page.route('**/catalogue-sandbox/extensions.json',lambda r:serve(r,malicious))
    load(page);page.get_by_text('Source index unavailable or invalid; using built-in source settings.').wait_for(timeout=30000)
    page.get_by_text('Abstract Margin',exact=True).wait_for(timeout=30000)
    assert not any('evil.example' in x for x in requests)
    print('PASS malformed index rejected; safe defaults load')
    page.close()

    page=browser.new_page();page.route('**/catalogue-sandbox/jsonresume.json',lambda r:r.fulfill(status=503,body='down'))
    load(page);page.get_by_text('Abstract Margin',exact=True).wait_for(timeout=40000)
    assert page.get_by_text('Catalogue snapshot unavailable; showing live discovery fallback.').count()==1
    print('PASS source manifest failure falls back to fixed discovery connector')
    page.close()

    page=browser.new_page(); snapshot=json.loads((ROOT/'public/catalogue-sandbox/jsonresume.json').read_text())
    snapshot['themes'][0]['licenseStatus']='reviewed'
    snapshot['themes'][0]['preview']={'path':'previews/example.png','attribution':'test fixture','licenseUrl':'https://example.org/license','reviewNote':'test fixture'}
    page.route('**/catalogue-sandbox/jsonresume.json',lambda r:serve(r,snapshot))
    load(page); page.get_by_label('Filter by source').select_option('jsonresume')
    first=page.locator('section[aria-label="JSON Resume themes"] img').first;first.wait_for(timeout=30000)
    assert first.get_attribute('src')=='/catalogue-sandbox/previews/example.png', first.get_attribute('src')
    print('PASS reviewed image path follows selected catalogue branch/base')
    page.close()

    page=browser.new_page(); snapshot=json.loads((ROOT/'public/catalogue-sandbox/jsonresume.json').read_text())
    snapshot['themes'][0]['leafcvPreset']='json-first-role' # wrong theme cannot grant itself selection
    page.route('**/catalogue-sandbox/jsonresume.json',lambda r:serve(r,snapshot))
    load(page);page.get_by_label('Filter by source').select_option('jsonresume');page.get_by_label('Filter by availability').select_option('selectable')
    page.get_by_role('heading',name='Academic Classic',exact=True).wait_for(timeout=30000)
    section=page.locator('section[aria-label="JSON Resume themes"]')
    assert section.locator('article').count()==3
    assert section.get_by_role('heading',name='Abstract Margin',exact=True).count()==0
    print('PASS unknown theme/preset pair rejected')
    page.close();browser.close()
