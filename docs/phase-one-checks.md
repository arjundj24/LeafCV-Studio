# Phase one: fidelity, content preservation and rights

## Fixes
- Harvard-like `centered-lines` headings now generate symmetric LaTeX rules; the editor remains an approximation of the source.
- Browse/search controls wait until saved CV state is restored. Previously a quick click could write the initial sample state over a saved CV.
- A saved CV is restored even when the user's name is empty, so an unfinished CV is not silently discarded.
- RenderCV's analysis API now explicitly returns only allowlisted format settings and built-in section keys, not extracted source text, images, custom TeX or other inspector fields.
- Added JSON Resume's repository MIT notice and a source-by-source rights inventory. Individual image/theme rights remain unresolved; this is not a legal clearance.

## Sandbox verification
- Content-preservation browser regression covers all 6 built-in formats, 2 curated presets and 9 RenderCV imports, including fictional name/contact, summary, education, experience, projects, skills, achievements, custom sections, links, heading names and visibility. Tests repeat after page reload, including a blank-name case.
- The content regression passed twice in development after the race fix, and once against the production-mode sandbox build.
- All 9 RenderCV imports passed a response allowlist check; arbitrary path and URL inputs were rejected.
- Generated Harvard LaTeX was compiled using Tectonic with `--untrusted`. PDF geometry tests verified centered headings and a rule on each side for Summary, Education and Projects.
- All 9 RenderCV imports passed earlier browser checks for preview, source content retention, displayed LaTeX, ZIP contents and browser-print PDF. This is not a full visual comparison to the source or a guarantee of exact reproduction.
- Production build completed; Next.js reported image optimization warnings.

## Open release gates
- Individually review JSON Resume screenshots, each theme license, RenderCV examples, fonts and assets, privacy and external hotlink terms. No blanket rights clearance is asserted.
- Compare every format's preview to actual compiled output, including dense, long, multilingual and multi-page CVs. Moderncv's date gutter, spacing and typography remain approximate. Harvard's lines were fixed but other visual differences may remain.
- Recheck preservation through actual reference-file upload flows and error/recovery conditions with non-sensitive test data. Browser and network failures, limited storage and migration scenarios require more testing.
- Confirm production canonical domain and perform end-to-end tests against a published catalogue test branch. Sandbox preview uses a local snapshot. No production deployment has been made.
