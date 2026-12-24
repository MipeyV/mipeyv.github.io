# Mickaël VO — Portfolio

A bilingual professional portfolio designed to connect skills, experience, interests and learning potential with opportunities — without restricting the profile to a single role or industry.

Target: [mipeyv.github.io](https://mipeyv.github.io).

## P4.0 — Public portfolio

The current [portfolio](src/Portfolio.tsx) presents a bilingual interactive CV, projects, skills, professional links and four expandable [More about me cards](src/More.tsx). Only the language preference is stored locally. LinkedIn is the contact channel. Form.taxi, GoatCounter, PDF.js, job matching, document search, the assistant and the knowledge base are outside the public import graph. The public CV PDFs remain downloadable.

Old links to `#explore-profile` now lead to `#more`. Links to `#opportunities` and `#personal-skills-matrix` lead to `#skills`. Removing content from the interface does not remove it from the public GitHub repository, its history or previous downloads.

The original P3.6 [App](src/App.tsx) remains available to historical UI tests. P1 checks in `src/App.test.tsx` now render Portfolio and check its new navigation, name and translated introduction. The P2 intake check still mounts the historical App. Additional cases cover all four cards, bilingual content, privacy and old links. No engine tests or frozen experiments changed. To reproduce earlier browser experiments, use their corresponding revisions (P3.6 at `7ac758c`). P3.5.C/D remains HUMAN_EVALUATION_PENDING.

Production builds on Node 24, Vite 8.4.5, compared with `7ac758c`:

| Asset | Before | P4.0 |
| --- | ---: | ---: |
| Main JS, bytes | 531,679 | 241,380 |
| Main JS, gzip bytes (Node default) | 142,244 | 75,456 |
| CSS, bytes | 31,538 | 8,845 |
| Deferred PDF.js and worker, bytes | 1,715,790 | 0 |

No personal photos ship in P4.0. Before filling the optional topic photos, confirm publication rights and third-party consent, remove sensitive metadata, optimise size and supply accurate captions and alt text in both languages.

## Roadmap

| Phase | Scope |
| --- | --- |
| P1 — Portfolio | FR/EN, responsive profile, experience, education, project and skill highlights, validated CVs and professional links, GitHub Pages. |
| P2 — Reverse recruitment | Local PDF/text intake (PDF.js), explainable multi-dimensional matching, acquired/transferable/developing skills, aspirations and learning potential. |
| P3 — Applied AI | Structured knowledge base, semantic retrieval, sourced RAG; compare browser inference, self-hosted Qwen and remote APIs on quality, latency and cost. |
| P4.0 | Simplified public experience on GitHub Pages. |
| P4.1–P4.4 | Local full-stack development. |
| P4.5.A | [Private CPU pilot preparation](platform/vps/README.md) and [local evaluation](platform/vps/RESULTS.md). No remote migration. |
| P4.5.B | [Private Contabo pilot](platform/vps/PILOT.md), with SSH access and no change to Pages. |
| P4.6 | Reintroduction of AI features after validation. |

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

Approved web CVs are stored under `public/cv/`, with language-specific download links and a professional LinkedIn link in the profile. Replace only with reviewed public versions; verify both files and links before merging. Never commit original private CVs or secrets. P2 processes job descriptions locally; P3 must not expose private documents or model credentials to the browser.

## Workflow

Small focused PRs, essential tests, content/privacy review before publishing. Use GitHub's noreply email for local commits.

## Historical implementations

The sections below describe their respective releases. Their experimental controls and service activation instructions do not apply to the P4.0 public page.

### P2.1 / P2.2 — public profile and local offer intake

The public comparison profile (`src/candidateProfile.ts`) indexes the approved portfolio evidence, declared skills, transferable capabilities and broad aspirations. No health data, private documents, personal contact details or automated hiring decision is included in the comparison profile. Capability labels are not numerical proficiency ratings; development targets remain unassigned.

The Opportunities section accepts pasted text, UTF-8 TXT files and PDFs with extractable text. PDF.js and its worker are served by the site; document bytes and extracted text are processed in the browser, held in memory only, and can be cleared. Limits: 10 MiB/file, 30 PDF pages, 100,000 text characters. Scanned/partly scanned, encrypted and unreadable PDFs receive an explicit error. No OCR, backend or LLM. Review the extracted text because PDF reading order can differ from layout.

Quick smoke test: run `npm run build && npm run preview`; in both languages paste an offer, import a text PDF and a TXT file, then clear the field and reload. Confirm the document is not retained and the Network panel only shows same-origin GET requests for site assets. Verify password-protected, corrupt, scanned and oversized PDFs give a clear error without replacing existing text.

### P2.3 — deterministic matching

In Opportunities, enter or import a job description, detect requirements, review the extracted excerpts and priority (required, preferred, unspecified), then run the comparison. Change a dictionary skill or priority, deselect an uncertain mention, or add a dictionary requirement with an exact source excerpt. Terms outside the dictionary remain visible as uninterpreted excerpts. Editing the offer invalidates the review and results. Language changes retain them in memory. All processing is local.

`src/matchingRules.ts` versions the bilingual dictionary and explicit evidence/transfer/learning relations (both v1.0.0). `src/matching.ts` isolates deterministic extraction and comparison from React. Technical proportions use distinct, confirmed, recognised skills as the denominator **per priority**, with excluded, uninterpreted and protected excerpts reported separately. Statuses are DOCUMENTED, DECLARED, TRANSFERABLE and UNKNOWN. The transfer and development views link public evidence; UNKNOWN indicates insufficient evidence. Aspirations compare explicit thematic mentions only with the approved public interests. No global rating, hiring decision, estimated learning duration or success probability.

**Initial synthetic benchmark (v1):** `npm test -- --reporter=verbose --silent=false src/matching.test.ts`. `src/matchingBenchmark.ts` contains 12 manually annotated fictional FR/EN descriptions across six roles (Data Scientist, ML Engineer, Applied Scientist, Software Engineer, Business Analyst, industrial maintenance technician). Gold labels include 60 distinct affirmative skill requirements, with negated/alternative mentions annotated separately. Precision = TP/(TP+FP), recall = TP/(TP+FN); status and priority accuracy are conditional on correctly extracted skills. Results from Node 24, Vitest/jsdom, extraction + comparison only (20 repetitions per offer):

| Measure | Result |
| --- | --- |
| Extraction precision | 58/58 (100%) |
| Extraction recall | 58/60 (96.7%) |
| Status accuracy | 58/58 (100%) |
| Priority accuracy | 58/58 (100%) |
| Reproducibility | 240/240 repeated evaluations identical |
| Analysis time | median ~0.46 ms, p95 ~1.13 ms (local run; hardware-dependent) |

COBOL was deliberately outside the v1 dictionary and missed in both languages; the original excerpts remain available for review. An early title-only false positive in “Machine Learning Engineer” was corrected. The benchmark is small, synthetic and authored alongside the rules; it cannot establish performance on actual job descriptions. Sentence and heading heuristics can miss complex scope, negation, qualifications, equivalence, unfamiliar technology names and irregular PDF reading order. Protected-characteristic cues exclude affected excerpts conservatively. Review each proposed requirement; explicit source links establish the public basis, while proficiency, years of experience and context require human verification. Aspirations are limited to the approved broad interests, and absence of an explicit theme leaves insufficient information.

Smoke test in both languages with a fictional offer such as `Required: Python, SQL, Docker. Preferred: A/B testing.` Check review, source links, four dimensions, correction, refresh/clear, mobile layout and network traffic. Verify both public CV links and PDF/TXT imports as above.

### P2.4 — reserved experimental evaluation

The P2.3 deterministic matcher remains the public production feature. A separate local experiment and new frozen corpus, model comparison, privacy verification, reproducible commands and measured results are documented in [experiments/p24/README.md](experiments/p24/README.md). Experimental dependencies, model downloads and builds are isolated from the portfolio build.

### P2.3.1 — experience duration (deterministic rules v1.0.1)

The original P2.3 engine is preserved byte-for-byte in `src/matchingV1.ts`; the historical benchmark and the P2.4 experiment use that frozen module. The public matcher (`src/matching.ts`, rules v1.0.1, dictionary v1.0.0) detects common numerical and written FR/EN durations, minimum/maximum bounds and ranges, and retains exact excerpts. Duration constraints remain separate from the technical skill denominator. An evidenced skill can be documented while requested seniority is explicitly **unverified**. Career dates do not establish duration of use of a technology. Vague, conflicting, alternative or multi-skill scope is flagged for review, and unrelated versions, dates or time quantities are not treated as experience requirements. The parser is heuristic; unfamiliar wording may require review. The corpus, configurations and results of P2.4 are preserved. Regression tests: `npm test -- src/experienceDuration.test.tsx`.

### P3.1 — bilingual public knowledge base

The versioned [knowledge base](knowledge/README.md) contains approved public records and source references in JSON, including reviewed visible supplements from the two public CVs. `node knowledge/generate.mjs --check` validates reproducibility; `npm test` checks integrity and FR/EN consistency. At P3.1 the knowledge catalog was kept outside the production web build. P3.2 bundles the approved catalogue for local retrieval; the deterministic matcher remains in production.

### P2.3.2 — Skills and learning potential dashboard

Run analysis directly after entering an offer. The compact review and the uninterpreted excerpts/metadata can be expanded for correction. The dashboard extends the vocabulary locally (70 skills), recognises preferred-skill headings in both languages and keeps the v1.0.1 status rules. Public CV references from P3.1 supplement the personal matrix separately. Filters, sorting and domain summaries operate on distinct included skills.

- **Expected proficiency:** explicit local FR/EN qualifiers map to 20 (notions), 30 (familiarity), 40 (knowledge/academic practice), 60 (operational use), 80 (mastery/autonomy), or 100 (advanced expertise). Unspecified or contradictory levels remain unknown. The expected level is the 100% reference. When both levels are known, relative fit = `min(100, current / expected × 100)`. This is a conventional indicator. Experience durations remain separate and unverified.
- **Personal matrix:** `src/skillsPotential.ts` contains 42 personal skills supported by public portfolio/CV references, with related skill IDs and P3.1-compatible source identifiers. All approved levels, dates and technology-specific durations start empty. Optional local simulation accepts intermediate numeric values, is explicitly labelled, and stays in memory until disabled, cleared or reloaded. Owner-approved assessments require an explicit editorial update.
- **Learning potential:** 29 directed and individually justified relationships link public evidence to related skills. The strongest evidenced edge gives 80 (close), 50 (partial), or 25 (indirect). Missing evidence yields “Not assessed”. Relations are hypotheses and do not propagate transitively or change the core status or proficiency. Examples include applied mathematics → stochastic optimisation, PySpark → Spark, Databricks/PySpark → Fabric, MLOps → Docker/Kubernetes/monitoring/orchestration, and PyTorch/deep learning → computer vision/NLP/multimodal methods. Technical context: [PySpark](https://spark.apache.org/docs/latest/api/python/), [Fabric runtime](https://learn.microsoft.com/en-us/fabric/data-engineering/runtime), [Kubernetes](https://kubernetes.io/docs/concepts/overview/), [PyTorch](https://docs.pytorch.org/tutorials/intro.html). No success probability, learning time or overall hiring score is calculated.

**Initial personal matrix (42 skills, P2.3.2):**

| Domain | Skills |
| --- | --- |
| Software engineering | Python, Git, pytest, Java, TypeScript, C++, C |
| Data & MLOps | SQL, MLOps, PySpark, Databricks, Kedro, MLflow, Azure DevOps, CI/CD, ML monitoring |
| Data science & AI | Machine learning, Predictive modelling, Model evaluation, Deep learning, Multimodal deep learning, scikit-learn, XGBoost, CatBoost, PyTorch, TensorFlow, Computer vision, NLP, Optuna, OpenCV, LangChain, Ollama, NumPy, pandas |
| Mathematics & methods | Statistics, Optimization, Applied mathematics, Experimentation, Probability, Time series |
| Engineering & business analysis | Problem-solving, Civil engineering |

Tests: `npm test -- src/skillsPotential.test.tsx`. The fictional bilingual Data Scientist / ML Engineer offer verifies seven skills, preferred-heading and metadata handling, five-year duration, explicit levels, unknown values, transfer evidence, sorting/filtering and local simulation. The parser is heuristic and vocabulary-limited; review complex or ambiguous excerpts. P2.4, P3.1 and archived rules are preserved.

### P2.3.3 — Personal skills calibration

The owner approved 27 operational self-assessments (9 Data & MLOps, 18 Data Science & AI) in `src/personalAssessments.ts`. The other 15 personal levels remain unknown. These indicative declarations allow for possible AI assistance. Conceptual, autonomous and AI-assisted proficiency have separate optional fields, currently empty, and optional Personal Engineering Academy references. No assessment dates or technology durations were provided. The matching bars use the approved operational value, or an explicitly local simulated override. Public evidence and the 29 transfer relations remain separate. Knowledge base v1.1.0 adds 54 FR/EN records with `claim_type: self_assessment` and a dedicated public matrix source, with empty objective evidence IDs. It now contains 170 entries, 85 concepts and 23 sources.

### P3.2 — Public profile exploration and retrieval

“Explorer mon profil” / “Explore my profile” searches the browser-local approved bilingual catalogue using lexical BM25 over deduplicated concepts, explicit aliases and filters. It returns up to five exact source passages, with category, claim type, linked source and locator, or a clear abstention. The pure `createRetrieval` API is ready to supply retrieved records to a later RAG stage. No questions are stored or transmitted. The [retrieval benchmark](knowledge/README.md#benchmark-p32) documents the 40 annotated bilingual questions, development/evaluation splits, retrieval and citation metrics, first evaluation and regression results, and limitations.

### P3.3.A — Deterministic conversational assistant

“Explore my profile” includes a session-local documentary conversation, reusing P3.2 retrieval. Answers use cited public passages, with a limited deterministic transformation of the published first-person profile into third-person attribution. The assistant retains the previous documented concept IDs, category and recognized skill (including declared-level intent) to resolve explicit follow-ups, e.g. AI projects → finance → Financial-MDL, or MLOps experience → its declared level. Unsupported, ambiguous, private and instruction-injection questions trigger abstention. Each answer distinguishes the KB claim type and links to the original source, with exact passages and locators in expandable citations. The detailed P3.2 search remains available. Conversations are transient React state and can be reset. No language model or inference request is used by the public assistant.

### P3.2.1 — Bilingual retrieval coverage

The public documentary assistant and detailed search use the local P3.2.1 BM25 engine with explicit FR/EN lexical aliases, intent-specific document selection, collective subject coverage and expansion through approved evidence references. Conceptual proficiency, autonomy without AI and AI-assisted engineering proficiency remain unprovided. The 27 approved levels are operational self-assessments with possible AI assistance. The historical P3.2/P3.3 engines and frozen experimental datasets remain available. The [P3.2.1 comparison](experiments/p321/README.md) documents the regression, held-out synthetic evaluation, metrics and frozen reproducibility protocol.

### P3.3.B — Experimental local generative RAG

The isolated [P3.3 experiment](experiments/p33/README.md) runs one pinned Qwen2.5-1.5B-Instruct Q4_K_M model via local llama.cpp, with approved retrieval passages, schema/citation validation and deterministic fallback. The benchmark compares the deterministic assistant and validated generative prototype on 20 synthetic FR/EN turns, with contextual follow-ups and adversarial probes. The model, runtime and raw synthetic outputs remain outside the repository and production build. The public assistant remains deterministic.

### P3.5.A/B — Human Knowledge Base and Recruiter Experience

The deterministic assistant now offers a bilingual welcome and optional professional LinkedIn contact, sourced owner-approved third-person answers, exact original testimony passages and contextual follow-up questions. The separately versioned extension includes 11 approved editorial testimonies, 47 bilingual concepts and 94 new records. The historical catalogue and matching remain intact. Couple and visual-impairment testimonies are delivered only on explicitly relevant conversational questions; editorial scoping is not technical access control, and the sources and bundle remain public. Conversations are local and transient. See the [P3.5 report and benchmark](experiments/p35/README.md) and [backlog](BACKLOG.md).

### P3.6 — Contact and optional statistics

The [study](experiments/p36-study/README.md) compares alternatives. Two public identifiers in [serviceConfig.ts](src/serviceConfig.ts) control the integrations independently. Empty values disable each service. Only LinkedIn is available for contact until the form qualifies. The assistant and matching still process all content locally. Hosting and external services see network metadata including IP addresses. Never place a destination email, API key, personal message or credential in source, screenshots, build variables or tickets.

**Form.taxi.** Use the [Free plan](https://form.taxi/en/plans) with one private verified notification recipient, email forwarding only, no attachments or autoresponse. Set retention to 30 days **before** testing (365 by default), remove test records and purge mailbox copies separately. Under Setup → [Spam Shield](https://docs.form.taxi/en/spam-protection), enable filtering and allow only mipeyv.github.io. This check can be skipped if no host is sent. Test origin-only referrers. Check archive and export access signed out. Confirm the [processor agreement and metadata](https://form.taxi/en/privacy), including IP, browser, origin, time and approximate location, German hosting and EU email via Mailjet. Confirm the owner's legitimate-interest assessment and deletion schedule.

Only the public segment after /s/ in the [submission URL](https://docs.form.taxi/en/javascript) belongs in formCode. Test in an unpublished local build with the approved destination and one synthetic submission. Verify HTTP 200 and JSON success strictly true, email arrival, archive and spam folder. Record a redacted acknowledgment separately. Acceptance does not prove delivery. No silent retries. Check usage monthly and before any real test. At 30/40, check frequently and suspend before exhaustion. Excess submissions can still be accepted and stored but inaccessible without payment. A browser cannot infer remaining quota from a successful response. Keep LinkedIn and never upgrade automatically.

**GoatCounter.** Use only the public subdomain label in counterSite. [Donation-supported hosting](https://www.goatcounter.com/) is free for reasonable public use without a stated fixed allowance. Require owner-only dashboard, no public sharing, signed-out access checks, no API tokens in the app. In Settings → Data collection turn off [sessions](https://www.goatcounter.com/help/sessions), individual pageviews, locations, languages, screen widths, browsers and operating systems. Verify these switches and remaining mandatory processing in the account. The service still sees HTTP headers, IP and request time. [Provider policy](https://www.goatcounter.com/help/privacy) describes operation from Ireland, Hetzner storage in Germany and Finland, account deletion and up to 30 days of residual backups. Confirm contractual terms, current processors and ability to delete aggregates on the agreed schedule (target 90 days). Document the verified period in the visitor notice before enabling. Keep disabled if any requirement cannot be established.

No exemption is assumed under [CNIL audience guidelines](https://www.cnil.fr/fr/cookies-solutions-pour-les-outils-de-mesure-daudience). Choice is optional per page load, with equal accept and decline actions and withdrawal at the top. No pre-consent queue or persistent identifier. The [standard script](https://github.com/arp242/goatcounter/blob/master/public/count.js) can send URL query and screen width. We load no third-party script. The isolated counter uses only fixed path/event names, the FR/EN CV variant and the no-session flag. Check actual provider compatibility and dashboard counts with synthetic traffic before enabling. No referrer, cross-service identifier, submitted value, topic, URL parameter, file content or matching result is included. Accepted requests count provider acknowledgments only. Statistics do not establish identities, recruiter status, document reading or delivery. Rights requests go to the portfolio owner via Contact.

**Release and shutdown.** Qualify each provider separately with the other code empty. Use a private local build, check no requests before opt-in or after withdrawal, and validate redacted evidence before a focused PR. After CI and squash, check Pages with each qualified service alone and then together. Do not send repeated test messages. To stop one integration, clear its code alone in serviceConfig.ts, rebuild and redeploy via PR. Verify on a fresh page with the Network panel. For urgent revocation also suspend the form or counter at the provider since old tabs and cached builds can remain active. No account or provider switch is operated by this repository.

**Local verification** (Node 24, from root)

```sh
npm ci
npm test
npm run build
npm ci --prefix experiments/p24 --ignore-scripts
experiments/p24/node_modules/.bin/playwright install chromium
node experiments/p36/check.mjs
```

[Browser checks](experiments/p36/check.mjs) use in-memory builds, intercepted requests and synthetic markers. Eight combinations cover both languages, desktop/mobile, both switches on/off independently, consent, refusal, withdrawal, contact without consent, duplicate submission, offline, 429, 503, rejected and accepted JSON, matching with TXT and PDF, assistant, links and browser storage. The checks expect 0, 8 or 9 allowed events per scenario and no form markers in counters. They cannot verify a provider account, real reception, quotas or signed-out dashboard access.
