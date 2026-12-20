"""Start server/app.py first. Requires Playwright, Chromium, reportlab and python-docx/python-pptx."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os,tempfile,sys,shutil
from reportlab.pdfgen import canvas
from docx import Document
from pptx import Presentation
import io,urllib.request,urllib.error,json
URL='http://127.0.0.1:8765'
tmp=tempfile.TemporaryDirectory()
folder=Path(tmp.name)
pdf=canvas.Canvas(str(folder/'notes.pdf'));pdf.drawString(40,750,'VISCOSITY');pdf.showPage();pdf.save()
d=Document();d.add_paragraph('ELECTROLYSIS');d.save(folder/'notes.docx')
d=Presentation();d.slides.add_slide(d.slide_layouts[0]).shapes.title.text='CHROMATOGRAPHY';d.save(folder/'notes.pptx')
(folder/'notes.txt').write_text('Metallic bond = attraction between positive ions and delocalised electrons\n<img src=x onerror=alert(1)>')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox'])
 p=b.new_page();p.set_default_timeout(3000);errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('dialog',lambda d:d.accept())
 p.goto(URL)
 def click(t):p.get_by_role('button',name=t,exact=True).first.click()
 def fill(k,t):p.fill('#'+k,t)
 def tab(t):p.locator('#tabs').get_by_role('button',name=t,exact=True).click()
 ev=p.evaluate
 print('errors',errors,ev("document.querySelector('#out').textContent.slice(0,80)"))
 print(ev("STUDY_TOPIC_RULES.map(([k])=>[k,getStudyQuestionPool(k).length])"))
 assert ev("balance('C3H8 + O2 -> CO2 + H2O').balanced")=='C3H8 + 5 O2 → 3 CO2 + 4 H2O'
 assert abs(ev("analyze('Ca(OH)2').mass")-74.09)<.02
 assert abs(ev("analyze('CuSO4·5H2O').mass")-249.68)<.05
 assert ev("predictProducts('CH4 + O2').products.join()")=='CO2,H2O'
 for x in ['Na)','(Ca]','H0O','H2O)']:
  assert ev("s=>{try{analyze(s);return false}catch{return true}}",x)
 for k in ev('Object.keys(LESSONS)'):ev("k=>{showView('learn');openLesson(k)}",k)
 click('Practise');click('Start quiz');p.locator('#active-options button').first.click()
 click('Tools');fill('notes-input','intermolecular forces & viscosity');click('Find Study Materials')
 assert 'viscosity' in p.locator('.video-search-link').first.get_attribute('href')
 click('Elements');p.locator('.el:not(.empty)').first.click();click('About')
 click('My study');tab('Create')
 for t in ['viscosity','metallic bonding','stoichiometry','electrolysis','organic chemistry','chromatography']:
  tab('Create');fill('topic',t);click('Start session')
  print(t,p.inner_text('#notice'),p.inner_text('#desk')[:90])
  p.locator('.choice').first.click();click('Check answer');click('Bookmark')
 p.reload();click('My study');assert 'Bookmarks (6)' in p.inner_text('#desk')
 tab('Create');p.select_option('#kind','Learn');p.select_option('#engine','Offline bank');fill('topic','metallic bonding');click('Start session')
 wrong=ev("""()=>{const q=JSON.parse(localStorage['stoichio.v1']).sessions[0].items[0];return q.options.findIndex(x=>!q.correct.includes(x))}""")
 p.locator('.choice').nth(wrong).click();click('Check answer')
 assert 'of 4' in p.inner_text('#desk')
 click('Next question');assert 'Question 2 of 4' in p.inner_text('#desk')
 tab('Notes');p.set_input_files('#files',[str(x) for x in folder.iterdir()]);click('Import selected files');p.wait_for_timeout(700)
 print('import',p.inner_text('#notice'))
 text=ev("JSON.parse(localStorage['stoichio.v1']).notes.map(n=>n.text).join()")
 for term in ['VISCOSITY','ELECTROLYSIS','CHROMATOGRAPHY','Metallic bond']:assert term in text
 assert not p.locator('#desk img').count()
 tab('Notes');p.locator('#desk').screenshot(path=str(folder/'notes.png'));p.set_input_files('#files',str(folder/'notes.png'));click('Import selected files');p.wait_for_selector('#desk img',state='attached')
 tab('Cards');fill('deck','Bonding')
 for c in p.locator('#desk input[type=checkbox]').all():c.check()
 click('Create deck');click('Review due');p.locator('.flip').click();click('Good');assert '1 reviews' in p.inner_text('#desk')
 tab('Lab');click('Jump to equivalence');assert '7.00' in p.inner_text('#curve')
 fill('points','0,0\n1,4\n2,6');click('Plot and find mean rate');assert '= 3' in p.inner_text('#plot')
 tab('Create');p.select_option('#kind','Worksheet');fill('topic','electrolysis');click('Start session')
 ev("()=>window.print=()=>window.printed=document.querySelector('#paper').innerText")
 click('Print / save PDF');assert 'Name' in ev('printed')
 click('Answer booklet');assert 'WORKED ANSWERS' in ev('printed')
 p.locator('.choice').first.click();click('Next question');click('Submit early');assert 'marks' in p.inner_text('#desk')
 tab('Create');p.select_option('#kind','Exam');fill('topic','viscosity');click('Start session')
 ev("Date.now=()=>new Date().getTime()+3600000");p.wait_for_timeout(650);assert 'Time is up' in p.inner_text('#notice')
 p.reload();click('My study');tab('Profile');fill('user','tester');fill('pw','example only');click('Create empty profile');p.wait_for_timeout(500)
 print('profile',p.inner_text('#notice'));tab('Notes');fill('paste','unique private test');click('Save note');tab('Profile');click('Lock profile')
 assert not ev("JSON.stringify(localStorage).includes('unique private test')")
 tab('Profile');fill('user','tester');fill('pw','example only');click('Unlock');p.wait_for_timeout(500);tab('Notes');assert p.input_value('#edit0')=='unique private test'
 tab('Ask');fill('topic','Why is syrup viscous?');click('Send question');p.wait_for_timeout(300);print('AI status',p.inner_text('#notice'))
 for w in [375,768,1280]:
  p.set_viewport_size({'width':w,'height':850})
  for t in ['Home','Practise','Learn','Tools','Elements','About','My study','Library','Create','Notes','Cards','Lab','Profile']:
   if t in ['Library','Create','Notes','Cards','Lab','Profile']:tab(t)
   else:click(t)
   assert ev('document.documentElement.scrollWidth<=innerWidth'),(w,t,ev('document.documentElement.scrollWidth'))
 print('errors',errors);assert not errors
 b.close()
for path,origin,status in [('/ai','https://example.org',403),('/../server/app.py',URL,404),('/extract',URL,422)]:
 try:
  urllib.request.urlopen(urllib.request.Request(URL+path,None if status==404 else b'{}',{'Origin':origin,'Content-Type':'application/json'}))
  assert False
 except urllib.error.HTTPError as e:assert e.code==status
print('PASS')
