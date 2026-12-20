# Stoichio test report

20 December 2026 · Local Python server and headless Chromium 133 on Linux. Source comparison confirmed that backup/original.html matches the uploaded file byte for byte.

## Passed

| Area | What was exercised |
| --- | --- |
| Original website | Opened all six lesson renderers, navigated Practise, Tools, Elements and About, answered a practice question, selected an element and checked a YouTube topic link. |
| Chemistry | Propane combustion yielded coefficients 1, 5, 3, 4. Ca(OH)₂ and CuSO₄·5H₂O gave approximately 74.09 and 249.68 g/mol. Methane combustion prediction returned CO₂ and H₂O. Rejected malformed brackets and zero subscripts. |
| Practice | Opened and answered bank questions for viscosity, metallic bonding, stoichiometry, electrolysis, organic chemistry and chromatography. Bookmarks persisted after reload. An incorrect metallic bonding answer expanded a three-step lesson to four checks. |
| Assessments | Answered a worksheet, navigated forward and submitted early. Advanced the test clock to verify timed exam submission. A 50-question viscosity worksheet and separate key rendered as 13 and 11 A4 pages respectively in Chromium. Pagination depends on printer and fonts. |
| Notes | Imported generated PDF, DOCX, PPTX and TXT files, verified actual extracted words and imported PNG data. HTML in pasted material did not execute. |
| Revision | Converted a saved definition into a card, flipped it, rated it and checked the review count. Verified equivalence pH 7.00 and a mean experimental slope of 3. |
| Local profiles | Created, locked and unlocked a password profile. Confirmed a private note was absent from plaintext storage and returned after unlock. |
| Layout | Checked main views and workspace sections at 375, 768 and 1280 CSS pixels for horizontal page overflow. Inspected desktop home and session builder. No uncaught page errors during the browser run. |
| Backend | Cross-origin POST rejected, server source path denied and malformed document rejected. Unavailable model produced an explicit error. Transport test checked local URL, history and JPEG encoding with an isolated test double. Validated 40 task/format schema combinations. |

## Limits and remaining verification

- No model weights were installed here. The local AI code is included, but a successful live conversation, vision interpretation, generation, model marking and actual model compatibility remain unverified. JSON schema validation tests the contract only. A model can still make scientific mistakes, skip citations, repeat ideas or produce a response the client rejects. Check generated answers against class materials. No generated mark is official.
- Run a live acceptance check after installation. Ask about a metal, send a follow-up hint request and check that it stays on topic. Attach a cropped handwritten question. Import a short PDF with a distinctive example and ask for its page. Generate two calculation questions, try an incorrect written answer, check the rubric and request marking. Verify the result manually before attempting longer papers. Try a three-step AI lesson, a graph question and an exam at the intended level.
- Many offline banks contain fewer than 50 distinct questions. Viscosity supports a 50-item set. Some original calculation templates remain in the Study Hub. The new builder filters numerical variants, so it can return fewer items. Offline matching is broad. Chromatography uses separation questions. Curriculum tailoring and free-topic generation require AI. An offline Learn step may review the wider topic and only adds practice when a spare question exists.
- In the original site some questions were padded by prefixing the same prompt, practice sets repeated via modulo, mismatched formula brackets could slip through and the element insertion field was hidden. These paths were adjusted. The existing product predictor remains a small rule database. No comprehensive audit of original reference values, question accuracy or diagram behaviour was performed.
- Only the new sessions resume at question level. The original Practise screen records individual answers. Original Study Hub quick questions are separate. Accuracy counts fully correct responses among marked attempts, including retries. Unmarked written responses are excluded. Reviews are historical, so old errors stay available after a successful retry. These are descriptive statistics, not a mastery diagnosis.
- Flashcards use due timestamps. Again schedules ten minutes, Hard grows slowly, Good starts at one day, Easy starts at four. Later successful reviews use the card's ease and interval. Editing resets that card. Long-term retention has not been evaluated.
- Molecular models cover four molecules. The titration assumes a strong monoprotic acid and base at 25 °C. Graphs connect supplied measurements. A general molecular editor, arbitrary 3D structures, advanced mechanisms and full orbital simulations are outside this release.
- No live GitHub deployment, public multi-user AI, synced accounts, cloud recovery, external authentication, dedicated OCR, load test, independent security audit, physical device or Safari testing. Local profiles protect data at rest and do not authenticate network users. Avoid opening private materials on a shared or untrusted device.

## Re-run the checks

Install the server requirements and the optional test packages with the same Python interpreter. Run from the Stoichio folder.

```sh
python -m pip install playwright reportlab python-docx python-pptx jsonschema
python -m playwright install chromium
python tests/contracts.py
python tests/print_check.py
python tests/check.py
```

Start server/app.py first for check.py. Leave the model stopped to exercise the failure path. Set CHROME to a Chromium executable if using a separately installed browser. Test files are generated in a temporary folder.
