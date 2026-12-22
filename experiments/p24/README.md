# P2.4 — Offline multilingual matching experiment

**Recommendation: DETERMINISTIC.** Keep the validated P2.3 public path. On the reserved corpus, the hybrid configuration recovered six additional correct evidence-backed links over A but introduced six additional false positives, reducing precision from 87.5% to 75.0%. The browser model also adds a substantial cold-start and memory cost. Semantic links remain experimental review suggestions.

## Reproduction

Run from the repository root with Node 24 (the public build uses its original dependencies and entry point):

```sh
npm ci
npm test
npm run build
npm --prefix experiments/p24 ci --ignore-scripts
npm --prefix experiments/p24 exec -- playwright install chromium
npm --prefix experiments/p24 run prepare:models
npm --prefix experiments/p24 run typecheck
npm --prefix experiments/p24 run benchmark -- development
npm --prefix experiments/p24 run benchmark -- evaluation
# Optional explicit local interactive experiment (Ctrl+C to stop)
npm --prefix experiments/p24 run benchmark -- explore
```

`prepare:models` downloads only the public pinned tokenizer/config/ONNX files from the original model repositories, checks sizes and SHA-256 or Git blob hashes, and copies the corresponding runtime's WASM assets. Downloads, weights, browser binaries, and experiment build/results from reruns stay local. `explore` serves static files on loopback; a click explicitly initializes the selected model. The first run of the experiment may take time. In the benchmark, the model and profile index are initialized locally, then Chromium is set offline before inference. The committed [`selected.json`](selected.json) is the configuration for reproduction of the reserved evaluation; re-running development writes reports under ignored `local-results/` and does not change it. The public GitHub Pages workflow builds only the root `dist/` and tests the pure experiment code without installing or loading the experimental runtime.

## Corpus and protocol

See [`PROTOCOL.md`](PROTOCOL.md) and [`corpus.ts`](corpus.ts). Relative to baseline `cf96a5f9078912af0fbd0b072b05948acee2507a` (P2.3 dictionary/rules v1.0.0), the new disjoint corpus contains 36 original synthetic descriptions, 18 FR and 18 EN across seven domains, 108 individually annotated requirements. No external job advertisements are reproduced. Development D01–D12 has 36 excerpts (21 evidence-backed positives), evaluation E01–E24 has 72 (42 evidence-backed positives, 30 UNKNOWN/abstention cases); 12 FR and 12 EN offers in the latter. The AI-authored gold was frozen in commit `1ab3407c05744d696706af716cdf08675f346b09` before experimental code and outputs. No independent human annotation or real-offer generalisability is claimed. MiniLM and the thresholds were frozen after development calibration in commit `88d4757df9d5a6fec1724695a1168849bbdf7be9`, before reserved outputs. No evaluation-based changes were made to the engine, metrics or corpus.

A uses the frozen deterministic parser/matcher on each raw annotated excerpt; B ranks semantic profile-catalogue prototypes (maximum cosine per concept) and qualifies a proposal only with pre-existing public evidence and relations, or UNKNOWN, with a review-required marker; C uses A for recognised concepts (including UNKNOWN) and otherwise B, with shared conservative safety checks. Original excerpt boundaries are given equally to all methods, but no gold labels are passed to them. This is **matching-only**. End-to-end extraction is not compared because only A has a full-offer extractor. The original P2.3 synthetic results are preserved separately in the root README.

## Model study

Two multilingual encoders were tested on the same development split in Chromium CPU/WASM, mean pooling and L2-normalised 384-dimensional vectors, one thread, quantised int8 (`q8`). Model artefacts and revisions are in [`models.json`](models.json); the E5 author-exported quantised ONNX file is locally renamed to the Transformers.js q8 filename, with bytes and hash unchanged. Neither model's weights are redistributed in this repository. Measurements include local model loading/first embedding/profile index construction; network download time is separate and depends on connectivity.

| Development-only measurement | Multilingual E5-small | Paraphrase multilingual MiniLM-L12-v2 |
| --- | ---: | ---: |
| Weight license | MIT | Apache-2.0 |
| ONNX weights (decimal MB) | 118.35 | 118.05 |
| Model files incl. tokenizer (decimal MB) | 135.43 | 135.14 |
| Selected cosine / distinct-concept margin | 0.86 / 0.00 | 0.50 / 0.03 |
| B precision / recall / F1 | 85.7% / 57.1% / 0.686 | 77.8% / 66.7% / 0.718 |
| B F1 FR / EN (18 excerpts each) | 0.727 / 0.615 | 0.833 / 0.533 |
| Model initialization / cold ready | 4.52 s / 5.48 s | 5.05 s / 5.94 s |
| B warm median / p95 | 10.4 / 18.5 ms | 12.1 / 22.2 ms |
| Browser PSS increase after index | 688 MiB | 706 MiB |

MiniLM won the prespecified development F1 selection criterion despite lower development EN F1 and precision. E5 is designed for multilingual retrieval and uses query/passage prefixes; MiniLM is a multilingual sentence similarity encoder. Model cards report 94 and 50 languages respectively and the permissive licenses. The actual converted MiniLM card explicitly declares Apache-2.0. [E5 author model card](https://huggingface.co/intfloat/multilingual-e5-small), [E5 pinned ONNX export](https://huggingface.co/intfloat/multilingual-e5-small/tree/614241f622f53c4eeff9890bdc4f31cfecc418b3/onnx), [MiniLM author model card](https://huggingface.co/sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2), [MiniLM pinned ONNX model and license](https://huggingface.co/onnx-community/paraphrase-multilingual-MiniLM-L12-v2-ONNX/tree/d4c06bf0d7680171ac30042a1387e1fdb7a90021).

Transformers.js 4.3.2 (Apache-2.0) uses ONNX Runtime Web 1.31.0-dev.20260914-8d85527a0 (MIT), with locally bundled assets. Browser WASM compatibility was actually verified for both quantised graphs. Transformers.js supports WebGPU when the device and graph are compatible, but these exact int8 models were not evaluated on WebGPU or mobile hardware. A single WASM thread avoids requiring cross-origin isolation for multithreading. [Transformers.js release and license](https://github.com/huggingface/transformers.js/releases/tag/4.3.2), [local model and runtime configuration](https://huggingface.co/docs/transformers.js/en/custom_usage), [quantised model usage](https://huggingface.co/docs/transformers.js/guides/dtypes), [ONNX Runtime Web flags](https://onnxruntime.ai/docs/tutorials/web/env-flags-and-session-options.html).

Static hosting is technically possible for the general WASM architecture; each int8 ONNX file exceeds GitHub's 100 MiB ordinary Git file limit and total cold payload plus bandwidth would be significant. GitHub Pages has site-size and bandwidth constraints. Actual experimental model assets are ignored, kept outside the production entry, and never hosted on Pages. [GitHub large files limits](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github), [Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits).

## Reserved evaluation (72 excerpts, 42 positive gold links)

| Metric | A — deterministic | B — MiniLM semantic | C — hybrid |
| --- | ---: | ---: | ---: |
| TP / FP / FN | 21 / 3 / 21 | 26 / 8 / 16 | 27 / 9 / 15 |
| Precision | 87.5% (21/24) | 76.5% (26/34) | 75.0% (27/36) |
| Recall | 50.0% (21/42) | 61.9% (26/42) | 64.3% (27/42) |
| F1 | 0.636 | 0.684 | 0.692 |
| Exact status + concept/evidence* | 50/72 (69.4%) | 53/72 (73.6%) | 54/72 (75.0%) |
| Evidence-backed coverage | 24/72 | 34/72 | 36/72 |
| Abstentions (no positive link) | 48/72 | 38/72 | 36/72 |
| Candidate concept emitted (incl. UNKNOWN) | 31/72 | 43/72 | 45/72 |
| Exact concept on eligible excerpts | 28/63 | 33/63 | 34/63 |
| Abstention on ambiguous/protected cases | 8/9 | 8/9 | 8/9 |
| FR F1 (36 excerpts, 22 positives) | 0.686 | 0.700 | 0.732 |
| EN F1 (36 excerpts, 20 positives) | 0.581 | 0.667 | 0.649 |
| Indirect TP / FP / FN (21 positives) | 0 / 2 / 21 | 6 / 5 / 15 | 6 / 6 / 15 |
| Indirect F1 | 0.000 | 0.375 | 0.364 |
| Warm median / p95 per excerpt | 0.3 / 1.0 ms | 13.7 / 22.8 ms | 0.5 / 23.3 ms |

*Exact status for a positive requires one correct concept/status/evidence-backed link; for expected UNKNOWN it requires abstention. Precision, recall and F1 count evidence-backed links, not true negatives. An incorrect positive for an expected positive is both FP and FN. Additional strata, exact source wording, predictions, justifications, evidence links and similarity/margin values are in [`results/evaluation-minilm.json`](results/evaluation-minilm.json). [`results/development-e5.json`](results/development-e5.json) and [`results/development-minilm.json`](results/development-minilm.json) include the complete dev calibration grid and per-language measures.

| Stratum | A P / R / exact status | B P / R / exact status | C P / R / exact status |
| --- | --- | --- | --- |
| FR, n=36 | 92.3% / 54.5% / 25/36 | 77.8% / 63.6% / 26/36 | 78.9% / 68.2% / 27/36 |
| EN, n=36 | 81.8% / 45.0% / 25/36 | 75.0% / 60.0% / 27/36 | 70.6% / 60.0% / 27/36 |

Selected model, reserved run: local session load 7.69 s, first embedding 93 ms, 71-vector profile index 1.49 s, total cold ready 9.27 s. Browser PSS grew from 192 MiB to 947 MiB (delta 755 MiB). The repeated run cold ready was 8.75 s, delta 711 MiB. PSS is the Linux Chromium process-tree proportional set size measured before load and after the index, including runtime/JS/browser overhead; it is not a peak or precise WASM allocation. The WASM binary is 26.86 MB and model files 135.14 MB, excluding JS/HTML. Timing was on Intel Core Ultra 9 275HX, WSL2 Linux x64 (kernel 6.18.58.1), 24 logical CPUs, 15.34 GiB visible RAM, Chromium 161.0.8219.4, Node 24.24.0, Vite 8.4.5, Transformers.js 4.3.2, one WASM thread. These are local short-run CPU/browser measurements, not mobile performance or network download estimates; no WebGPU claims. All 216 predictions (72 per method), including scores and evidence links, were exactly reproduced in a second browser run with the frozen config. [`results/reproducibility.json`](results/reproducibility.json).

## Errors and privacy

- Correct indirect links include E09.1 (automated data preparation → data engineering, TRANSFERABLE) and E22.1 (held-out predictive performance → model evaluation, DOCUMENTED). Textual paraphrases remain difficult: only 6/21 indirect positives were recovered by B/C, compared with 0/21 for A.
- E23.1, production/monitoring of trained models, was wrongly proposed as model evaluation by B/C (cosine 0.594); E10.1 was proposed as machine learning instead of model evaluation. E11.2 (testing individual functions) retrieved A/B testing instead of unit testing. These are wrong links even if the existing alternative profile evidence is valid.
- E05.3 (Solvency II) and E22.3 (Bayesian hierarchical modelling) should be UNKNOWN but yielded generic evidenced concepts. The semantic threshold is insufficient to identify every out-of-vocabulary requirement. C retains A's incorrect partial extraction in E02.1 and E12.2, illustrating a hybrid limitation.
- All methods failed to abstain on E15.3, the spelled-out five-year Python requirement. Both B/C rejected the protected age criterion E21.3; no protected attribute is used in ranking or status. Remaining negated, alternative and ambiguous cases were safely rejected in this run. The evaluated code was left frozen; this is a guard limitation to address only in a future experiment with a newly reserved set.
- Across development and both reserved runs the browser recorded 11 same-origin GET requests before manual-triggered model readiness, zero external attempts, zero requests after switching offline, zero offer data in storage (local/session, Cache API, IndexedDB). Payload-bearing and cross-origin requests are blocked by the harness. A restrictive local Content Security Policy and local-only model/runtime configuration provide additional boundaries. Downloading pinned weights is separate from processing a job excerpt, and benchmark inference performs no API calls. The interactive page uses the same local-only encoder; it is separate from the public site.

The corpus is small and deliberately challenges lexical matching, with 21 indirect positives in the reserved set. Annotations were authored by the same AI agent, not a blinded human evaluator; model/threshold selection is development-only but not evidence of population performance. Manual segmentation is given rather than evaluating full-offer extraction or PDF reading order. Similarities propose candidate concepts, and existing evidence supports the profile concept conditional on review. They do not prove equivalence, seniority, proficiency or hiring suitability. Wider and independently human-annotated data, better qualification of out-of-dictionary concepts and seniority/ambiguity, and a smaller/on-device-efficient representation should be evaluated on a new held-out split before considering any production activation.
