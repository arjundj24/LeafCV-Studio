# LeafCV Studio — Universal Overleaf LaTeX Resume Builder, Multi-CV Merger & ATS Auditor

[![Next.js](https://img.shields.io/badge/Next.js-14.2-black?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-emerald.svg)](./LICENSE)

**LeafCV Studio** is a full-stack student & software engineering resume platform built with **Next.js 14 (App Router), React 18, TypeScript, and Tailwind CSS**. It eliminates the three biggest headaches students face during internship and campus placement seasons:
1. **Canva / Word PDFs break ATS parsers** due to scrambled multi-column reading order.
2. **College T&P cells & off-campus recruiters require different formats** (Campus Emblem, Jake's 1-Page ATS, IIT/NIT Boxed Academic Tables, Deedy 2-Column).
3. **Writing raw Overleaf LaTeX from scratch is slow and syntax-fragile.**

---

## Key Capabilities

### 1. Multi-Source Smart Importer & Order-Independent CV Merger
* **Single-Box Universal Profile Importer (`/api/import-link`):** Paste links from **GitHub, LinkedIn, LeetCode, HackerRank, Codeforces, Kaggle, Medium, Google Scholar, or Personal Portfolios** one after another in Step 1.
* **Deep GitHub Manifest Scanner:** Automatically inspects `package.json` and `requirements.txt` inside your public repositories to detect real frameworks (`Next.js`, `React`, `Drizzle ORM`, `Tailwind CSS`, `FastAPI`, `Django`, `PostgreSQL`, `OpenAI`), live Vercel deployment URLs, and personal portfolio homepages.
* **Spatial PDF + OCR Multi-CV Extractor (`/api/parse-pdf`):** Upload one or multiple old `.pdf` resumes or `.png`/`.jpg` CV screenshots. Reconstructs visual `(X, Y)` reading order, extracts embedded college logos, and merges multiple CVs + GitHub repos **without duplicating projects, degrees, or achievements**.

### 2. Universal "Any CV Format" Studio & Format Cloner (`/api/clone-format`)
* **5 Built-In Overleaf Presets:** Switch in 1 click between **Campus Logo Format**, **Jake's 1-Page ATS**, **IIT / NIT Placement Boxed Table**, **Deedy 2-Column Modern**, and **Awesome-CV Executive**.
* **Reference PDF / Image Format Cloner:** Upload *any* senior's CV or target sample PDF/screenshot to clone its column structure, header alignment, typography, accent color, and section order—without overwriting your own personal data.
* **Overleaf `.tex` Style Matcher & Live Customizer:** Paste any `.tex` preamble or tweak columns, fonts, section rules, and custom sections live above the interactive WYSIWYG A4 sheet.

### 3. Hybrid AI Bullet Polisher + 100-Point Recruiter & ATS Audit (`/api/ai-polish`)
* **3-Tier Bullet Polishing:** Supports **Groq (`llama-3.3-70b-versatile`)** and **Google Gemini (`gemini-2.0-flash`)** (via server env keys or browser-only BYOK), backed by an instant zero-key deterministic engineering polisher (`smartPolishBullet`).
* **1-Click ATS Auto-Upgrader:** Re-buckets scattered skills into clean engineering categories (`Programming Languages`, `AI & Data Libraries`, `Backend & Databases`, `Developer Tools & Core CS`), normalizes graduation cohorts (`2024–Present (Exp. 2028)`), and audits strong action verbs, metrics, and link proof.

### 4. Zero-Syntax Overleaf `.ZIP` & Direct A4 PDF Export
* Download a complete **Overleaf Project `.ZIP`** (`main.tex` + `college_logo.png` + quickstart guide) ready for **Overleaf → New Project → Upload Project**, copy raw syntax-escaped `main.tex`, or print a crisp A4 PDF directly from the browser.

---

## Tech Stack

* **Framework:** Next.js 14.2 (App Router, Node.js Route Handlers)
* **Language & Styling:** TypeScript 5, React 18, Tailwind CSS, Lucide Icons
* **Document Vision & LaTeX Engine:** Coordinate-aware `pdf.js` spatial parser, `tesseract.js` v7 OCR, `jszip`, Pure Overleaf LaTeX Generator (`tabularx`, `paracol`, `titlesec`)
* **External Integrations:** GitHub REST API (+ repo manifest inspection), LeetCode GraphQL API, HackerRank REST API, Codeforces API, Groq Cloud LLM API, Google Gemini API

---

## Run Locally

```bash
git clone https://github.com/arjundj24/LeafCV-Studio.git
cd LeafCV-Studio
npm install
npm run dev
```

Open **`http://localhost:3000`** in your browser.

---

## Deploy on Vercel (1 Minute)

1. Import **`arjundj24/LeafCV-Studio`** at **[vercel.com/new](https://vercel.com/new)**.
2. *(Optional)* Add any of the environment variables from `.env.example`:
   * `GROQ_API_KEY` — Enables shared Llama-3.3-70B AI bullet rewriting for all visitors.
   * `GEMINI_API_KEY` — Optional Google Gemini 2.0 Flash key.
   * `GITHUB_TOKEN` — Raises GitHub API rate limit from 60 req/hr to 5,000 req/hr on shared serverless IPs.
3. Click **Deploy**.

---

## License

Released under the [MIT License](./LICENSE).

## Author
**Arjun Dev J** — [GitHub](https://github.com/arjundj24) · [LinkedIn](https://www.linkedin.com/in/arjun-dev-j-352b12348/)
