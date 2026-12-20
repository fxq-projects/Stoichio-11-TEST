"""Check a large bank worksheet using real browser PDF rendering."""
import os
from playwright.sync_api import sync_playwright
from pypdf import PdfReader
from io import BytesIO
from pathlib import Path
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox'])
    p=b.new_page()
    p.goto((Path(__file__).resolve().parents[1]/'docs/index.html').as_uri())
    p.get_by_text('Start a study session →').click()
    p.select_option('#kind','Worksheet')
    p.fill('#topic','viscosity')
    p.fill('#count','50')
    p.get_by_text('Start session',exact=True).click()
    assert 'of 50' in p.inner_text('#desk')
    p.evaluate("""()=>{window.print=()=>window.paperCopy=document.querySelector('#paper').cloneNode(true)}""")
    for label,answers in [('Print / save PDF',False),('Answer booklet',True)]:
        p.get_by_text(label,exact=True).click()
        p.evaluate("""()=>{document.body.classList.add('printing');document.body.append(window.paperCopy)}""")
        assert p.locator('#paper article').count()==50
        reader=PdfReader(BytesIO(p.pdf(format='A4')))
        text=' '.join(page.extract_text() for page in reader.pages)
        assert ('WORKED ANSWERS' in text)==answers and 'STOICHIO' in text
        print(label,len(reader.pages),'pages')
        p.evaluate("""()=>{document.body.classList.remove('printing');document.querySelector('#paper').remove()}""")
    b.close()
