# LeafCV — Universal Overleaf LaTeX Resume Studio, Format Cloner & ATS Auditor

**LeafCV** is a full-stack student career & resume engineering platform built with **Next.js 14 (App Router), React 18, TypeScript, and Tailwind CSS**. It solves the exact friction students face when preparing CVs for internships and placements: **Canva PDFs fail ATS parsers, college placement cells demand strict formats, and writing raw Overleaf LaTeX from scratch is error-prone.**

---

## Core Features

1. **Universal "Any CV Format" Studio & Format Cloner (`/api/clone-format`)**
   - **5 Industry & Campus Presets:** Switch in 1 click between **Campus Logo Format**, **Jake's 1-Page ATS Standard**, **IIT / NIT Placement Boxed Table**, **Deedy 2-Column Modern**, and **Awesome-CV Executive**.
   - **Reference PDF Format Cloner:** Upload *any* senior's CV or target sample PDF and LeafCV inspects its columns, typography, boxed tables, and exact section order to clone the layout automatically.
   - **Overleaf `.tex` Style Matcher:** Paste any Overleaf `.tex` template snippet to match its column system (`paracol` / `multicols`), font family, hex accent color, and section dividers.
   - **Visual Custom Format Designer:** Mix and match columns (`1-Column`, `2-Column Left Sidebar`, `2-Column Right Sidebar`), header alignment (`Centered`, `Left`, `Split with Logo`), font family (`Sans`, `Computer Modern Serif`, `Charter`), custom hex accent color, section divider styles (`Shaded Box`, `Thin Line`, `IIT Boxed Table`, `Accent Bar`), density, and custom section ordering — compiling 100% valid Overleaf `main.tex` code for every combination.

2. **Universal Single-Box Profile Link Importer (`/api/import-link`)**
   - Paste **any** profile link into one unified box — **GitHub, LinkedIn, LeetCode, HackerRank, Codeforces, Kaggle, Medium, Portfolio, or Google Scholar**.
   - Pulls live public stats via GitHub REST, LeetCode GraphQL, HackerRank REST, and Codeforces APIs, with smart recruiter-readiness warnings (e.g., warning before adding low-solve coding profiles to header links).

3. **Zero-Syntax Overleaf `.ZIP` & PDF Export**
   - Edit your resume visually in a clean 3-step guided workflow (`1. Start & Import` → `2. Fill CV Details` → `3. ATS Check & Export`) while viewing a live A4 sheet and real-time syntax-escaped LaTeX (`main.tex`).
   - **1-Click Overleaf `.ZIP` Bundle** packages `main.tex`, `college_logo.png`, and quickstart instructions ready for *Overleaf → Upload Project*.

4. **Canva / Legacy PDF Resume Extractor (`/api/parse-pdf`)**
   - Upload an existing `.pdf` resume to inspect its PDF producer metadata (warning students if Canva/Figma scrambled reading order) and automatically extract contact details & links into clean LaTeX.

5. **Real-Time Recruiter & ATS Readiness Score (`0–100`) + AI Bullet Polisher (`/api/ai-polish`)**
   - Live rule engine evaluating strong engineering action verbs, quantified metrics, `.ac.in` email deliverability pitfalls, graduation year clarity (`Present / Exp.`), spelling slips, and verifiable project proof links.
   - Rewrites passive draft bullets into crisp **XYZ-formula engineering statements** using a built-in deterministic engine out-of-the-box, or live **Groq (Llama 3.3 70B)** / **Google Gemini 2.0 Flash** via browser-only BYOK.

---

## Tech Stack

- **Framework:** Next.js 14 (App Router, Serverless Route Handlers)
- **Language:** TypeScript 5
- **Frontend UI:** React 18, Tailwind CSS, Lucide Icons
- **Document & Archive Processing:** `pdf-parse`, `jszip`, Multi-Engine Pure LaTeX Compiler (`tabularx`, `paracol`, `titlesec`), Print-to-A4 CSS Engine
- **APIs & Integrations:** GitHub REST API, LeetCode GraphQL API, HackerRank REST API, Codeforces API, Groq API, Google Gemini API

---

## Run Locally

```bash
git clone https://github.com/arjundj24/leafcv.git
cd leafcv
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

---

## Deploy for Free on Vercel (1 Minute)

1. Push this repository to GitHub (`arjundj24/leafcv`).
2. Import the repository at [vercel.com/new](https://vercel.com/new) — zero configuration required!
3. *(Optional)* Add `GROQ_API_KEY` in Vercel Environment Variables if you want shared server-side AI bullet polishing for all visitors.

---

## Author
**Arjun Dev J** — [GitHub](https://github.com/arjundj24) · [LinkedIn](https://www.linkedin.com/in/arjun-dev-j-352b12348/)
