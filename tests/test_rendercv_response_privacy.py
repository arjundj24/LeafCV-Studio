"""The fixed RenderCV adapter must return appearance only, not source CV content."""
import requests
allowed={'layoutColumns','fontFamily','accentColor','sectionRule','nameCase','bulletStyle','educationStyle','projectTechStyle','hideCollegeSubtitle','density','sectionOrder','headerAlign','sectionHeadingLayout','dateGutter','nameUsesAccent','headingCase','ruleThickness'}
sections={'summary','education','experience','projects','skills','achievements','competencies','currentFocus'}
u='http://127.0.0.1:3000/api/template-sources/rendercv/import'
for name in ['classic','ember','engineeringclassic','engineeringresumes','harvard','ink','moderncv','opal','sb2nov']:
 r=requests.post(u,json={'id':name},timeout=60);r.raise_for_status();body=r.json()
 assert set(body)=={'detectedFormat'} and set(body['detectedFormat'])<=allowed,(name,body)
 assert set(body['detectedFormat']['sectionOrder'])<=sections
 raw=r.text.lower();assert 'john doe' not in raw and '@' not in raw and 'importedcustomtex' not in raw
 print('PASS',name,'returns allowlisted appearance fields only',flush=True)
for id in ['../../secret','https://example.com/a.pdf','toString','']:
 r=requests.post(u,json={'id':id},timeout=15);assert r.status_code==400,(id,r.status_code)
print('PASS arbitrary paths and URLs rejected')
