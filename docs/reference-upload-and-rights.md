# Reference upload and source review

## Sandbox work completed

- With an actual fictional PDF, verified 17 selectable formats (6 built-in, 2 curated, 9 RenderCV). The PDF email and name appeared in the app and generated LaTeX while the selected template and custom formatting remained unchanged. This verifies one text-based reference PDF, not all PDFs or OCR cases.
- Content uploads previously could rewrite or discard previous details. Users now receive a warning before processing and can undo the latest successful upload **until the page is reloaded**. Cancel, undo, and retention of an existing user logo were tested. Import still may rewrite/replace existing details; undo is not a durable backup and does not fix all merge behavior.
- Content-only reference uploads do not apply a detected image/logo. The explicit format-cloning feature is separate.
- The catalogue marks RenderCV imports as approximate and specifically flags that Moderncv's date gutter is not reproduced. Comparison of the official Moderncv PDF shows a left date column that the current LeafCV preview/LaTeX do not replicate. A correct general implementation and cross-format visual tests are still needed.
- The production-mode sandbox build passed. Catalogue indexed discovery, invalid-index fallback, disabled-source behavior and source-failure fallback were tested against a local snapshot.

## Review evidence and publication status

- At pinned JSON Resume revision 2b9d939087ebc2dadef673071f01b7c7ed706697, 160 of 213 indexed theme directories contain a standalone LICENSE file. They share one blob containing MIT text; 53 have no file named LICENSE in their own directory, which does not establish their actual license status. All 213 screenshot paths were found. Individual themes, image rights, personal content, font rights and hotlink terms remain unverified. See `catalogue-rights-review.md` and catalogue `reports/jsonresume-license-evidence.json`.
- Public `main` currently returns 404 for both `extensions.json` and `jsonresume.json`; `catalog.json` exists. Consequently a real published-repository integration cannot be verified until a test branch or updated main is published. Existing preview uses a local sandbox snapshot. No GitHub push or deployment was performed.
- Full moderncv and multi-page/layout fidelity, image/OCR uploads, non-destructive merging, durable undo, legal/asset review, and published-branch/Vercel testing remain open.
