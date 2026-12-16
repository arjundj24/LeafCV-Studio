"""Regression: selecting catalogue layouts never replaces saved CV content.
Run against a local server with Playwright Chromium. Fictional data only.
"""
from playwright.sync_api import sync_playwright
ROOT='http://127.0.0.1:3000/'
BUILTINS=['Campus Logo Format','Jake’s 1-Page ATS','IIT / NIT Boxed Table','Deedy 2-Column Modern','Awesome-CV Executive','Custom Format Studio']
CURATED=['Software Developer Resume','Classic Resume']
RENDERS=['Classic','Ember','Engineeringclassic','Engineeringresumes','Harvard','Ink','Moderncv','Opal','Sb2nov']
def content(page):
    data=page.evaluate("JSON.parse(localStorage.getItem('leafcv_state_v2'))")
    data.pop('template',None);data.pop('customFormat',None)
    return data
with sync_playwright() as p:
 b=p.chromium.launch();page=b.new_page(viewport={'width':1400,'height':900})
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(ROOT,wait_until='domcontentloaded',timeout=60000)
 page.wait_for_function("!!localStorage.getItem('leafcv_state_v2')",timeout=30000)
 page.evaluate("""() => {
 const c=JSON.parse(localStorage.getItem('leafcv_state_v2'));
 Object.assign(c.basics,{fullName:'Fictional Content Keeper', email:'keeper@example.com',summary:'Unique summary marker'});
 c.basics.extraLinks=[{id:'link-test',label:'Portfolio marker',url:'https://example.com/portfolio'}];
 c.education=[{id:'edu-test',degree:'Education marker',institution:'Example Institute',period:'2020-2024',score:'First class',details:['Thesis marker']}];
 c.experience=[{id:'exp-test',role:'Role marker',company:'Example Company',period:'2024-2026',location:'Example City',bullets:['Experience marker']}];
 c.projects=[{id:'proj-test',title:'Project marker',techStack:'Example stack',githubUrl:'',liveUrl:'',bullets:['Project bullet marker']}];
 c.skills=[{id:'skill-test',category:'Skill category marker',items:'Skill item marker'}];
 c.achievements=[{id:'ach-test',title:'Achievement marker',description:'Achievement detail marker'}];
 c.customSections=[{id:'custom-test',heading:'Custom section marker',placement:'main',items:[{id:'custom-item',title:'Custom title',description:'Custom detail',bullets:['Custom bullet']}]}];
 c.sectionTitles={experience:'Work history marker'};c.hiddenSections=['skills'];c.softSkills='Soft skill marker';c.currentFocus='Focus marker';
 localStorage.setItem('leafcv_state_v2',JSON.stringify(c));
 }""")
 page.reload(wait_until='domcontentloaded');page.wait_for_function("JSON.parse(localStorage.getItem('leafcv_state_v2')).basics.fullName === 'Fictional Content Keeper'")
 expected=content(page)
 def select(title,button):
    page.get_by_role('link',name='Browse all formats').click()
    h=page.get_by_role('heading',name=title,exact=True);h.wait_for(timeout=40000)
    page.locator('article').filter(has=h).get_by_role('button',name=button).click()
    page.wait_for_url(ROOT,timeout=60000)
    page.wait_for_function("!sessionStorage.getItem('leafcv_pending_format_v1')",timeout=30000)
    try:
     page.wait_for_function("JSON.parse(localStorage.getItem('leafcv_state_v2')).basics.fullName === 'Fictional Content Keeper'",timeout=10000)
    except Exception:
     print('FAIL state:', title, page.evaluate("localStorage.getItem('leafcv_state_v2')"), flush=True)
     raise
    actual=content(page)
    assert actual==expected, (title,actual.get('basics',{}).get('fullName'),[k for k in expected if actual.get(k)!=expected[k]])
    page.reload(wait_until='domcontentloaded')
    page.wait_for_timeout(300)
    assert content(page)==expected,(title,'after reload')
    print('PASS',title,'all content, custom sections and visibility preserved',flush=True)
 for name in BUILTINS:select(name,'Select format')
 for name in CURATED:select(name,'Use this format')
 for name in RENDERS:select(name+' — RenderCV','Analyze & use format')
 assert not errors,errors
 b.close()
