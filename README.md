# Mickaël VO — Portfolio

A bilingual professional portfolio designed to connect skills, experience, interests and learning potential with opportunities — without restricting the profile to a single role or industry.

Target: [mipeyv.github.io](https://mipeyv.github.io).

## Roadmap

| Phase | Scope |
| --- | --- |
| P1 — Portfolio | FR/EN, responsive profile, experience, education, project and skill highlights, validated CVs and professional links, GitHub Pages. |
| P2 — Reverse recruitment | Local PDF/text intake (PDF.js), explainable multi-dimensional matching, acquired/transferable/developing skills, aspirations and learning potential. |
| P3 — Applied AI | Structured knowledge base, semantic retrieval, sourced RAG; compare browser inference, self-hosted Qwen and remote APIs on quality, latency and cost. |

P1 uses React, TypeScript, Vite and Vitest. No server, analytics, PDF parsing or model calls yet. Add PDF.js in P2; evaluate FastAPI only if needed in P3.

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

After content review, merge the P1 PR. In GitHub **Settings → Pages → Build and deployment**, select **GitHub Actions**. The workflow tests and builds each PR, then deploys `dist/` on pushes to `main`. See the Actions tab for status. For this user site Vite uses the root path (`/`).

## Content and privacy

Content lives in `src/profile.ts` with paired FR/EN variants. Only public, approved professional information belongs in this repository, including branches and history. Treat CV files, private links, personal contact details, internal metrics and confidential project data as excluded until explicitly approved.

Approved web CVs are stored under `public/cv/`, with language-specific download links and a professional LinkedIn link in the profile. Replace only with reviewed public versions; verify both files and links before merging. Never commit original private CVs or secrets. P2 will process job descriptions locally by default; P3 must not expose private documents or model credentials to the browser.

## Workflow

Small focused PRs, essential tests, content/privacy review before publishing. Use GitHub's noreply email for local commits.
