# Stoichio | Start here

Your original site is in backup/original.html. The updated website is in docs. Nothing has been published or purchased.

## Try it in two minutes

1. Extract the ZIP. Open the Stoichio folder, then docs, then double-click index.html. Keep its three neighbouring files beside it. The separate Stoichio.html download also runs on its own.
2. Choose **Start a study session**. Pick **Learn**, **Offline bank**, type **metallic bonding** and start. Give a wrong answer to see the explanation and an extra check when another question is available.
3. For a printed paper, choose **Worksheet**, type **viscosity** and choose up to 50. Select **Print / save PDF** and choose **Save as PDF** in the print window. Select **Answer booklet** for a separate PDF. Disable browser headers and footers if desired.
4. In **My study → Notes**, paste one line per definition, for example `Anode = Electrode where oxidation occurs`. Save it. Under **Cards**, name a deck, tick the note and create the deck. Flip, rate and return for due reviews.
5. For reliable saving, choose a stable address such as your Pages site or the local server below. Browsers can restrict storage when a file is opened directly. File, local server and Pages workspaces are separate.

## Publish the free version on GitHub Pages

You can keep your current Pages address. First download a copy of the current repository. If you already publish from the main branch root, upload the **four files inside docs** to that root together, replacing the old index.html only after backing it up. Do not change the publishing source if you use this route.

For a new public repository or a dedicated /docs source, take these steps.

1. Sign in to GitHub, create or open the repository. On the Code tab choose **Add file → Upload files**. Drag in the docs folder. Check that the preview lists docs/index.html, docs/study.css, docs/study.js and docs/lab.js. Commit to main.
2. Open **Settings → Pages**. Under Build and deployment select **Deploy from a branch**, then **main**, **/docs** and **Save**. Wait for the deployment to finish and open the address GitHub displays.
3. Test **Learn**, **My study**, **Tools** and the contact links on a phone. Hard refresh if an older version appears. Restore the original index from the backup or revert the commit if needed.
4. Keep private notes, model downloads, virtual environments and any secrets out of the repository. Your existing About page, email address and Instagram link remain public. Check you still want those visible.

Pages serves static files. It cannot run Python or your model. Visitors can use bank practice, local profiles, the lab, study history, images, TXT/Markdown notes, flashcards and printing. The local AI buttons explain setup when the server is absent. Each visitor would need their own local installation to use AI in this release. There is no publicly hosted AI endpoint.

## Local installation on Windows

Use a personal computer where you have permission to install software. Ask a parent or school IT administrator for help with installations and account eligibility if needed. No cloud subscription, API key, payment card or ChatGPT credits are used by the app.

1. Install [Python](https://www.python.org/downloads/) 3.12 or 3.13. In File Explorer open the extracted Stoichio folder containing docs and server. Click the address bar, type powershell and press Enter.
2. Run these lines one at a time. The first creates an isolated folder for dependencies. The second installs the PDF and image readers.

```powershell
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r server/requirements.txt
.\.venv\Scripts\python.exe server/app.py
```

3. Leave the window open. Visit [Stoichio on this computer](http://127.0.0.1:8765). Use this exact address. Document extraction works now. Try importing a short text PDF in Notes and expand the saved entry to check its contents.
4. For AI, open a second PowerShell window and install [llama.cpp](https://github.com/ggml-org/llama.cpp). Use the following commands. You may need to reopen PowerShell after installation.

```powershell
winget install llama.cpp
llama-server -hf Qwen/Qwen3-VL-4B-Instruct-GGUF:Q4_K_M --host 127.0.0.1 --port 8080 -c 16384 -np 1 --alias local
```

If your build uses the unified command, replace `llama-server` with `llama serve`. If winget is unavailable, download the matching Windows CPU release from [llama.cpp releases](https://github.com/ggml-org/llama.cpp/releases), extract it and run .\llama-server.exe from that folder with the same arguments. The first model download is several gigabytes. Allow extra memory for the context and vision projector. Performance varies with hardware. Use a current build with vision and JSON schema support. Check that the log shows a loaded vision projector before sending a photo. See [multimodal setup](https://github.com/ggml-org/llama.cpp/blob/master/docs/multimodal.md) for explicit --mmproj setup if auto-detection fails.

5. Once the model is listening, return to the local Stoichio address. Under **Ask** try “Why does magnesium conduct as a solid? Ask me one question first.” Then ask for a hint. To create a paper, choose **Create → Local AI**, start with two items and expand later. To study a document, open its entry under Notes and choose **Study this**. Tick additional notes in the builder as needed. AI sees the selected excerpts or images only when you send or generate.
6. Stop both windows with Ctrl+C when finished. On later days, run only the last Python command and the model command. Do not expose either port through a router or public tunnel.

## macOS or Linux

Use Terminal in the extracted folder. With Python 3.12+ installed, run these commands.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r server/requirements.txt
.venv/bin/python server/app.py
```

On Mac with Homebrew use `brew install llama.cpp` in a second terminal. On Linux use the [official installation guide](https://github.com/ggml-org/llama.cpp/blob/master/docs/install.md). Run the same llama-server command shown for Windows and continue from step 5.

## Troubleshooting and privacy

- If the browser still shows the setup message, use http://127.0.0.1:8765 instead of the file or GitHub URL. Check both terminal windows. Wait for model loading and reduce the number of questions or source length if a generation fails. A single model request times out after four minutes. Invalid responses produce an error. No substitute answer is inserted.
- The server accepts one request at a time and up to 20 per minute total. A long worksheet uses several batches. Notes are limited to five files per import and 4 MB each. Text PDFs support up to 40 pages. DOCX and PPTX readers extract text, not embedded images. Check symbols, subscripts and page labels. For scanned pages or handwriting, attach a cropped JPEG, PNG or WebP photo and use a vision model. Each AI request allows up to two images and approximately 12,000 characters of notes combined. Copy a shorter excerpt into a new note if needed.
- A guest workspace is plain browser storage. A password profile creates a separate encrypted workspace on this browser only. There is no account recovery, sync, remote user database or server copy. Lock it under Profile. Use one tab at a time. Clear guest work or delete an unlocked profile there. Delete linked conversations and generated items separately if they contain excerpts. Do not enter identifying or sensitive information. Browser storage is small, especially for photos. Keep your original files. Clearing site data loses saved work. Other scripts hosted on the same web origin can access browser storage, so use a trusted origin.
- The backend only serves four public files, checks the local host and request origin, limits body size, re-encodes images and processes documents in memory. It sends inference to loopback port 8080. Model outputs are treated as text or bounded chart data. Imported instructions are untrusted. Prompt injection and document parser risks remain. Use trusted school documents and updated libraries. Only run trusted local services on these ports. The Python development server is for a single computer. Public hosting would require additional authentication, isolation, abuse controls, privacy review for minors, monitoring and a funding plan.
- See RESEARCH.md for design choices and costs. TESTING.md covers verified behaviour, limitations and tests.

## Project map

| Path | Purpose |
| --- | --- |
| docs/index.html | Original content, calculator and diagram code, expanded banks and navigation |
| docs/study.js | Workspace, local profiles, AI client, assessments, printing and review scheduling |
| docs/study.css | Layout and A4 print rules |
| docs/lab.js | Molecular viewer, titration and data plots |
| server/app.py | Local HTTP server, upload parsing and AI gateway |
| server/schema.py | JSON response formats |
| server/requirements.txt | Python packages |
| server/.env.example | Optional model alias template. The server reads the process environment directly. No .env loader is required. |
| backup/original.html | Unchanged upload |
| tests | Browser, print and API contract checks |

Browser data uses the stoichio.v1 key for guest JSON and stoichio.v1.profile.NAME for each protected profile. Each workspace holds level, folder, notes, sessions and decks. Notes store text or compressed JPEG data. Sessions store answers, marks, prompts, timestamps and linked source IDs. Deck cards include due time, interval, ease, last rating and review count. No SQL setup is needed.
