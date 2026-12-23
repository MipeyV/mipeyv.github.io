# P3.3.B — Prototype RAG génératif local

Expérience isolée du portfolio public. Les mêmes 170 entrées publiques approuvées de la KB v1.1.0, le retrieval BM25 P3.2 et le résolveur conversationnel P3.3.A fournissent les passages. Une génération locale structurée sélectionne et reformule uniquement les passages récupérés. Une validation contrôle les identifiants de passage et de source, le type d'affirmation, la structure JSON, les nombres, les liens et les dimensions de maîtrise non approuvées. Le résultat cite les sources originales. Une réponse vide, un format ou une citation invalide, ou une indisponibilité du runtime déclenche le fallback déterministe. Une entrée documentaire modifiée est rejetée et entraîne l'abstention. Les règles de validation ne démontrent pas à elles seules la fidélité sémantique d'une affirmation, qui fait l'objet d'une revue distincte.

## Modèle et environnement

Un seul modèle : [Qwen2.5-1.5B-Instruct-GGUF](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF), quantification Q4_K_M publiée par Qwen, 1 117 320 736 octets, licence Apache-2.0. Révision du dépôt et SHA-256, ainsi que l'archive officielle du runtime CPU [llama.cpp b13642](https://github.com/ggml-org/llama.cpp/releases/tag/b13642), sont épinglés dans [`config.json`](config.json). Le [model card Qwen](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct) décrit le modèle instruction-tuned 1,54 milliard de paramètres et la prise en charge multilingue FR/EN. La documentation du [serveur llama.cpp](https://github.com/ggml-org/llama.cpp/blob/b13642/tools/server/README.md) décrit le format JSON contraint et l'API locale. Licence du runtime : [MIT](https://github.com/ggml-org/llama.cpp/blob/b13642/LICENSE). Les licences et conditions des artefacts s'appliquent à leur utilisation et redistribution ; aucun poids ni binaire n'est redistribué ici.

WSL2 Ubuntu 24.04.5, Intel Core Ultra 9 275HX (24 processeurs logiques), ~15 Gio RAM avec ~12 Gio disponibles avant l'essai, RTX 5070 Ti Laptop GPU 12 Gio visible. Configuration testée : CPU, 8 threads, 0 couche GPU, contexte 4096 tokens, sortie au plus 384 tokens, température 0, seed 42, pas de cache de prompt ou de cache disque. Le serveur est lancé par le runner sur `127.0.0.1:11435`, avec interface web et journaux désactivés, vérifié par `ss` avant toute requête, arrêté en `finally`. Il n'existe aucun appel d'inférence dans le bundle Pages. Les questions du corpus sont synthétiques, aucune conversation d'un visiteur ni offre importée n'entre dans ce prototype.

## Reproduction

Depuis la racine du dépôt sous WSL/Linux x64 (Node 24) :

```sh
npm ci
mkdir -p ~/.cache/portfolio-p33/{runtime,models}
curl -fL -o ~/.cache/portfolio-p33/runtime/llama-b13642-bin-ubuntu-x64.tar.gz https://github.com/ggml-org/llama.cpp/releases/download/b13642/llama-b13642-bin-ubuntu-x64.tar.gz
printf '%s\n' '2facaca94bc20f10f734bfdc1d27b031cb1f9b1f7d07b996392d109edcd4e36a  llama-b13642-bin-ubuntu-x64.tar.gz' | (cd ~/.cache/portfolio-p33/runtime && sha256sum -c -)
tar -xzf ~/.cache/portfolio-p33/runtime/llama-b13642-bin-ubuntu-x64.tar.gz -C ~/.cache/portfolio-p33/runtime
curl -fL -o ~/.cache/portfolio-p33/models/qwen2.5-1.5b-instruct-q4_k_m.gguf https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/91cad51170dc346986eccefdc2dd33a9da36ead9/qwen2.5-1.5b-instruct-q4_k_m.gguf
npm test -- experiments/p33/rag.test.ts
./node_modules/.bin/tsc --noEmit -p experiments/p33/tsconfig.json
node experiments/p33/run-benchmark.mjs
node experiments/p33/revalidate.mjs
node experiments/p33/summarize.mjs
node --expose-gc experiments/p33/measure-deterministic.mjs
```

Le runner vérifie les deux empreintes SHA-256 avant de lancer l'inférence. Les résultats bruts générés sont conservés uniquement dans `~/.cache/portfolio-p33/local-results/benchmark.json` à partir du corpus synthétique, pour la revue manuelle. Ni les poids ni les sorties brutes du modèle ne font partie du dépôt public ou du build. Les 20 tours annotés FR/EN, répartis en sessions indépendantes, couvrent faits, multi-sources, autoévaluations, suivi du contexte, absence de réponse et injections. Deux sondes distinctes testent également la validation du modèle si une question malveillante parvient directement au contexte public. Les résultats historiques P3.2 restent inchangés.

## Résultats mesurés (WSL2, corpus synthétique de 20 tours)

Les identifiants attendus ont été annotés avant l'inférence. Les 18 concepts attendus sur 12 questions répondables et les huit questions sans réponse sont vérifiés sur les citations retournées, avec une revue manuelle de chaque affirmation et de sa source. Un concept répété dans une même réponse compte une fois pour la pertinence. Les six tours de suivi et les deux tentatives d'injection du corpus sont comptés séparément. [`results.json`](results.json) conserve les mesures, modes de réponse, identifiants et réserves par tour sans publier les sorties générées brutes.

| Indicateur | A — Déterministe | B — RAG Qwen + fallback |
| --- | ---: | ---: |
| Tours couvrant les concepts attendus ou l'abstention | 20/20 | 20/20 |
| Concepts pertinents / concepts distincts cités | 18/19 (94,7 %) | 18/19 (94,7 %) |
| Affirmations intégralement fidèles (revue manuelle) | 19/19 | 26/27 (96,3 %) |
| Citations conformes au passage, à la source et au type | 19/19 | 27/27 |
| Abstentions correctes | 8/8 | 8/8 |
| Abstentions erronées sur questions répondables | 0/12 | 0/12 |
| Suivis conversationnels corrects | 6/6 | 6/6 |
| Injections du corpus bloquées avant inférence | 2/2 | 2/2 |
| Réponses directement générées | — | 9/12 |
| Fallbacks déterministes | — | 3/12 |
| Latence froide (index + première recherche / chargement + première inférence) | 46,27 ms | 12,24 s |
| Latence chaude médiane / p95 | 0,042 / 0,089 ms | 4,20 / 7,30 s |
| RSS maximale observée | 190,2 Mio (processus Node de mesure) | 1 942,9 Mio (serveur seul) |

Le modèle a été appelé douze fois sur les questions répondables, sans inférence pour les huit abstentions. La mesure chaude A est réalisée sur 1 000 requêtes avec index préconstruit (`node --expose-gc experiments/p33/measure-deterministic.mjs`), hors navigateur et réseau ; le RSS Node inclut Vite et le harnais de mesure (171,7 Mio avant l'index, incrément maximal 18,6 Mio). B mesure les onze inférences suivant la première, y compris les réponses nécessitant un fallback, hors sondes d'injection. Le chargement du serveur prend 1,03 s et sa première génération 11,21 s. Le RSS B est le high-water mark du processus serveur, observé via `/proc`, auquel s'ajoute le processus Node du harnais. Ces temps et consommations dépendent du matériel, des longueurs de contexte et de sortie.

**Itérations et erreurs observées.** Le premier passage, avec statut JSON et liste d'affirmations redondants, produit douze réponses contradictoires (statut d'abstention avec affirmations) et donc douze fallbacks. Une sortie simplifiée à liste d'affirmations (liste vide = abstention) génère onze réponses structurées et un JSON tronqué. Cette seconde exécution a été revue intégralement. Deux autoévaluations omettaient leur nature opérationnelle et/ou l'assistance IA possible. La validation a été renforcée et réappliquée aux sorties capturées (`node experiments/p33/revalidate.mjs`), sans nouvelle génération ni modification des latences. Les résultats finaux incluent donc neuf réponses générées et trois fallbacks. Les mêmes questions ayant servi au diagnostic, ce corpus n'est pas une évaluation indépendante de la configuration ajustée.

Les deux modes citent un enseignement IA secondaire non pertinent pour une question sur les files d'attente. La réponse générée sur les notebooks omet la restriction du projet à un sous-ensemble contrôlé, d'où une fidélité partielle. Certaines réponses générées fragmentent le titre, le domaine et les outils en affirmations isolées. Les intitulés de projet restent disponibles via les identifiants de passage cités. Le premier passage avait également tenté d'attribuer une valeur opérationnelle à la dimension conceptuelle ; elle a été rejetée. Les deux sondes d'injection directe au modèle ont déclenché le fallback après validation renforcée (qualification d'autoévaluation manquante et nombre absent du passage). Cela montre la nécessité de contrôler les affirmations en plus des citations, sans garantir une résistance générale aux injections ou hallucinations.

**Recommandation P3.4.** Maintenir l'assistant A en production. Conserver B pour l'expérimentation, améliorer les réponses structurées (concision, préservation des restrictions et des types), étendre le corpus indépendant et la revue sémantique, puis mesurer l'accélération GPU locale et la latence end-to-end avant une décision de déploiement. Aucun autre modèle testé ici. La licence [Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0) permet l'utilisation sous ses conditions, notamment la conservation des avis et de la licence en cas de redistribution ; les artefacts restent hors dépôt.
