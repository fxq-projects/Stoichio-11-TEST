# Design decisions and cost notes

Reviewed 20 December 2026. Follow the linked providers for current availability and eligibility before deployment.

## Study experience

- [Thea](https://www.theastudy.com/features) and [Quizlet Learn](https://quizlet.com/gb/features/learn) informed the transition from material to active recall, checks, review and retry. Stoichio keeps its original lessons and uses short explanations with follow-up checks. [Study Mode](https://chatgpt.com/features/study-mode/) informed the hint, guided question and worked-example controls.
- [PhET](https://phet.colorado.edu/) inspired changing one parameter and inspecting what happens. [MolView](https://molview.org/) inspired rotating the same molecular geometry to see depth. [Chemguide](https://www.chemguide.co.uk/) informed the emphasis on definitions, exceptions and worked reasoning. The visualisations are original simplified models.
- The attached site already had unrestricted YouTube search links. Keeping them preserves real searches without collecting API credentials. The [YouTube API quota page](https://developers.google.com/youtube/data/determine_quota_cost) lists a default allocation of 100 search calls per day. Embedded search would add project credentials, quota management and additional student privacy considerations.

## Hosting and eligibility

| Choice | Practical implications |
| --- | --- |
| [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) | Public repositories can use GitHub Free. [GitHub terms](https://docs.github.com/en/site-policy/github-terms/github-terms-of-service) require at least 13 and any higher local minimum. Existing site hosting can continue. |
| [llama.cpp](https://github.com/ggml-org/llama.cpp) with [Qwen3-VL 4B](https://huggingface.co/Qwen/Qwen3-VL-4B-Instruct-GGUF) | The model card lists Apache 2.0. Inference runs locally with no per-request API fee. The owner supplies memory, storage, electricity and download data. No hosted AI account is built into the app. [Hugging Face terms](https://huggingface.co/terms-of-service) list 13 as the minimum to create an account and require capacity to accept the terms. Use guardian support where required. |
| [Gemini API terms](https://aistudio.google.com/docs/terms) | The 18+ rule also excludes likely under-18 audiences. An adult holding the key would not solve that audience restriction. No Gemini integration. |
| [Ollama services](https://ollama.com/terms) | The hosted service terms specify 18+. The selected runtime avoids depending on that service. |
| [Cloudflare Workers AI](https://developers.cloudflare.com/workers-ai/platform/pricing/) | The free allocation is 10,000 neurons daily across an account. This is compute usage, not 10,000 guaranteed answers. Some models require paid access. A future hosted service would need an eligible operator, separate review of child-facing use and hard caps before launch. |
| [Supabase](https://supabase.com/pricing) | The free plan lists 500 MB database, 1 GB file storage and 50,000 monthly active users. Student records, sign-in emails, permissions and deletion make a shared database a separate privacy commitment. No Supabase signup, billing method or cloud storage is needed here. |
| [pypdf](https://pypdf.readthedocs.io/), Python ZIP/XML, [Pillow](https://python-pillow.org/) | Local parsing avoids uploading class material to a third-party OCR service. [PDF.js](https://github.com/mozilla/pdf.js) is another browser option. The current local approach keeps document dependencies off Pages. |
| Browser PDF printing | No keys, hosted PDF service or extra font bundle. Browser print styles preserve selectable text and SVG. [jsPDF](https://github.com/parallax/jsPDF) is an alternative if direct PDF downloads become important. |

No paid services were enabled. Public AI for a whole school would require centrally hosted inference or student devices capable of running a model. Cost would depend on concurrent sessions, image volume, model size and context length. Never place API secrets in docs or a public repository.
