# Mickaël VO — Portfolio

A bilingual professional portfolio designed to connect skills, experience, interests and learning potential with opportunities — without restricting the profile to a single role or industry.

Target: [mipeyv.github.io](https://mipeyv.github.io).

## Roadmap

| Phase | Scope |
| --- | --- |
| P1 — Portfolio | FR/EN, responsive profile, experience, education, project and skill highlights, validated CVs and professional links, GitHub Pages. |
| P2 — Reverse recruitment | Local PDF/text intake (PDF.js), explainable multi-dimensional matching, acquired/transferable/developing skills, aspirations and learning potential. |
| P3 — Applied AI | Structured knowledge base, semantic retrieval, sourced RAG; compare browser inference, self-hosted Qwen and remote APIs on quality, latency and cost. |

P1 uses React, TypeScript, Vite and Vitest. P2 adds browser-local PDF.js text extraction. No server, analytics or model calls; evaluate FastAPI only if needed in P3.

## Run locally

Node 24 (see `.nvmrc`).

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

## Publish

After content review and CI, merge the targeted PR. In GitHub **Settings → Pages → Build and deployment**, select **GitHub Actions**. The workflow tests and builds each PR, then deploys `dist/` on pushes to `main`. See the Actions tab for status. For this user site Vite uses the root path (`/`).

## Content and privacy

Content lives in `src/profile.ts` with paired FR/EN variants. Only public, approved professional information belongs in this repository, including branches and history. Treat CV files, private links, personal contact details, internal metrics and confidential project data as excluded until explicitly approved.

Approved web CVs are stored under `public/cv/`, with language-specific download links and a professional LinkedIn link in the profile. Replace only with reviewed public versions; verify both files and links before merging. Never commit original private CVs or secrets. P2 will process job descriptions locally by default; P3 must not expose private documents or model credentials to the browser.

## Workflow

Small focused PRs, essential tests, content/privacy review before publishing. Use GitHub's noreply email for local commits.

### P2.1 / P2.2 — public profile and local offer intake

The public comparison profile (`src/candidateProfile.ts`) indexes the approved portfolio evidence, declared skills, transferable capabilities and broad aspirations. No health data, private documents, personal contact details or automated hiring decision is included. Capability labels are not numerical proficiency ratings; development targets remain unassigned.

The Opportunities section accepts pasted text, UTF-8 TXT files and PDFs with extractable text. PDF.js and its worker are served by the site; document bytes and extracted text are processed in the browser, held in memory only, and can be cleared. Limits: 10 MiB/file, 30 PDF pages, 100,000 text characters. Scanned/partly scanned, encrypted and unreadable PDFs receive an explicit error. No OCR, backend, LLM or matching score at this stage. Review the extracted text because PDF reading order can differ from layout.

Quick smoke test: run `npm run build && npm run preview`; in both languages paste an offer, import a text PDF and a TXT file, then clear the field and reload. Confirm the document is not retained and the Network panel only shows same-origin GET requests for site assets. Verify password-protected, corrupt, scanned and oversized PDFs give a clear error without replacing existing text.
