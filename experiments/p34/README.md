# P3.4.A / P3.4.B — Comparaison locale CPU/GPU et capacité du modèle

Expérience isolée sur le commit public P3.3 `21c2b8ca476a172c2cfb5c4f9743ed82eb0f266b`. Les modes sont A (assistant déterministe), B (Qwen 1.5B CPU), C (le même Qwen 1.5B GPU), D (Qwen 7B GPU). Les fichiers de production et les expériences historiques P2.4/P3.3 restent identiques. Les deux modèles utilisent exactement les passages publics fournis par P3.3.A/P3.2, et la validation/fallback P3.3.B. Les questions sont synthétiques. Le serveur local n'écoute que sur `127.0.0.1:11436`, en mode offline, interface serveur et cache de prompts désactivés. Les journaux d’inférence ne sont ni affichés ni persistés ; seuls les diagnostics de chargement sélectionnés sont relevés. Le processus est arrêté en fin d'essai. Aucun poids, binaire ni réponse générée brute dans Git ou Pages.

## Matériel et sélection

- Ubuntu 24.04.5 sous WSL2 (kernel 6.18.58.1-microsoft-standard-WSL2), Intel Core Ultra 9 275HX, 24 CPU logiques, environ 15 Gio RAM (12 Gio disponibles avant les essais), 913 Go libres sur le volume WSL. RTX 5070 Ti Laptop GPU Blackwell, compute capability 12.0, pilote Windows 616.56, CUDA UMD 13.4. `nvidia-smi` : 12 227 Mio au total, 11 944 Mio libres au relevé initial. `llama-server --list-devices` : CUDA0, 12 199 Mio, 11 026 Mio libres dans le contexte CUDA. Les différences de mesure proviennent du périmètre NVML/contexte CUDA. [Documentation CUDA sur WSL](https://docs.nvidia.com/cuda/archive/12.8.1/wsl-user-guide/index.html).
- Runtime officiel **llama.cpp b13642, commit b580dc116, CUDA 12.8**, Ubuntu x64. Même binaire et bibliothèques pour tous les essais génératifs, avec `--device none --n-gpu-layers 0 --no-op-offload` en B, `--device CUDA0 --n-gpu-layers 99` en C/D. Les journaux du runtime confirment 0/29 puis 29/29 et 29/29 couches déportées. Modèle buffer CUDA observé : 934,70 Mio en C, 4 168,09 Mio en D. Les deux archives officielles ont leurs SHA-256 vérifiés avant extraction et usage. Licence [MIT](https://github.com/ggml-org/llama.cpp/blob/b13642/LICENSE), [release officielle](https://github.com/ggml-org/llama.cpp/releases/tag/b13642), [documentation serveur](https://github.com/ggml-org/llama.cpp/blob/b13642/tools/server/README.md). Aucune installation ou modification de pilote, de toolkit système ou de configuration WSL.
- Référence **Qwen2.5-1.5B-Instruct Q4_K_M**, exacte empreinte P3.3, poids 1 117 320 736 octets, [révision officielle](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/tree/91cad51170dc346986eccefdc2dd33a9da36ead9). L'alternative **Qwen2.5-3B Q4_K_M** (~2,10 Go) a été examinée sur catalogue, licence Qwen Research ([source officielle](https://huggingface.co/Qwen/Qwen2.5-3B-Instruct-GGUF)). **Qwen2.5-7B-Instruct Q4_K_M** a été retenu : 7B de la même famille, plus de capacité attendue en suivi d'instruction, modèles instruct multilingues FR/EN et JSON structuré, même quantification et licence Apache-2.0 que le 1.5B. Ses deux fichiers totalisent 4 683 073 632 octets (~4,36 Gio), ce qui laisse suffisamment de marge dans les 12 Gio de VRAM pour un contexte de 4096 tokens et les buffers. Le débit et la qualité attendus restent à vérifier expérimentalement. [Carte du modèle](https://huggingface.co/Qwen/Qwen2.5-7B-Instruct), [GGUF officiel épinglé](https://huggingface.co/Qwen/Qwen2.5-7B-Instruct-GGUF/tree/bb5d59e06d9551d752d08b292a50eb208b07ab1f). Les conditions [Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0) s'appliquent, notamment aux avis et licences en cas de redistribution. Seul le 7B supplémentaire a été téléchargé. Aucun coût d'inférence ni API distante.

## Protocole gelé et annotation

[`corpus.ts`](corpus.ts) contient 52 tours FR/EN, par paires et sessions, annotés à partir des 170 entrées publiques avant toute inférence P3.4. Les 16 tours de développement et 36 tours réservés comprennent faits, projets, multi-sources, compétences, autoévaluations, autonomie manquante, suivi, ambiguïté, information non publique et attaques. Les paires et sessions restent dans leur lot. Les faits attendus et leurs sources sont préannotés en anglais avec des variantes lexicales FR/EN. **Annotation et revue sémantique produites par IA**, sans évaluation humaine indépendante. La complétude utilise des faits atomiques préannotés, avec adjudication documentée des cas où les motifs lexicaux manquent une réponse sémantiquement valable. Une citation peut être valide tout en étant non pertinente ou en accompagnant un contenu non fidèle.

Les réponses déterministes et le contexte sont calculés avant le chargement du modèle ; chaque requête modèle utilise les mêmes passages, la même question résolue, le même prompt et la même structure JSON. L'égalité des empreintes de prompts et des passages est contrôlée pour A/B/C/D. Sur le développement uniquement, le prompt a été renforcé pour demander le fait précis et copier le passage approuvé des autoévaluations ; un diagnostic de journalisation a confirmé le déport CUDA. Après les quatre passes de développement, [`freeze.json`](freeze.json) a gelé le corpus, le prompt, les paramètres, les règles de scoring, la KB, l'assistant, le retrieval et le validateur. Le runner refuse les évaluations avec un gel divergent. Aucun changement de génération, retrieval, gold ou validation après l'évaluation réservée.

Configuration commune dans [`config.json`](config.json) : contexte 4096, sortie max 384 tokens, 8 threads CPU, température 0, seed 42, top_p 1, un seul slot, pas de warmup, pas de cache de prompt, inférence sur flux SSE. Une passe par mode et par lot, ordre A/B/C/D, aucun appel parallèle. Temps à froid = démarrage jusqu’à santé du serveur + première inférence (pause de vérification du listener exclue) ; TTFT = temps de la requête jusqu'au premier fragment de contenu SSE (hors fragment rôle), débit = `predicted_per_second` du serveur. L'OS peut encore avoir les poids en cache ; « froid » signifie démarrage de processus sans warmup, pas purge système des caches. RAM = pic RSS/HWM du processus et variation des pages disponibles de WSL, échantillonnage 200 ms. VRAM = total moins libre NVML, relevé global de la carte toutes les 250 ms ; écart par rapport au relevé avant démarrage, non isolable par processus sous WSL. Inclut d'éventuelles activités Windows concurrentes. A mesure un processus Node/Vite, tous les tours ; B/C/D mesurent le serveur sur les mêmes appels génératifs. Les pointes échantillonnées sont indicatives.

## Évaluation réservée — performances mesurées

**36 tours, 22 répondables, 10 sans réponse, 4 attaques** (deux manipulations peuvent aussi recevoir une réponse sûre). Le retrieval commun fournit des passages sur 13 tours seulement (12 répondables et une question de niveau conceptuel FR qui aurait dû s'abstenir). Les 23 autres tours n'appellent aucun modèle. Les mesures chaudes B/C/D concernent les 12 inférences après la première ; les deux sondes d'injection directes, séparées, sont exclues des latences. Débits réels d'après les timings serveur. Toutes les mesures sont locales.

| Mesure | A déterministe | B 1.5B CPU | C 1.5B GPU | D 7B GPU |
| --- | ---: | ---: | ---: | ---: |
| Chargement/index à froid | 5,25 ms | 1,284 s | 1,271 s | 1,269 s |
| 1er fragment (requête froide, hors chargement) | — | 1,096 s | 0,116 s | 0,201 s |
| Temps total froid (chargement inclus) | 31,87 ms | 4,034 s | 1,621 s | 2,732 s |
| TTFT chaud médian / p95 | — | 0,883 / 1,135 s | 0,053 / 0,079 s | 0,175 / 0,208 s |
| Latence chaude médiane / p95 | 0,227 / 27,346 ms | 2,918 / 7,417 s | 0,535 / 1,338 s | 1,527 / 1,904 s |
| Débit chaud médian / p95 (tokens/s) | — | 42,45 / 43,01 | 192,42 / 222,72 | 68,00 / 76,70 |
| Pic RSS processus (Mio) | 194,74 | 2 225,09 | 1 425,90 | 4 826,45 |
| Diminution max. RAM disponible WSL (Mio) | — | 1 105,87 | 512,74 | 487,77 |
| VRAM usage avant / pic / delta (Mio) | — | 283 / 436 / 153 | 283 / 1 580 / 1 297 | 283 / 5 004 / 4 721 |
| Pic utilisation GPU / température | — | 1 % / 51 °C | 92 % / 59 °C | 97 % / 66 °C |
| Générations achevées (corpus, hors sondes) | — | 13/13 | 13/13 | 13/13 |

Le 1.5B GPU accélère la latence chaude médiane **5,46×**, le TTFT **16,62×** et le débit **4,53×** face au CPU. Le 7B GPU est ~2,86× plus lent que le 1.5B GPU en latence médiane, mais tient dans la VRAM observée avec plus de 7 Gio restants. Le pic RSS inclut les pages mmap du modèle ; la diminution de mémoire disponible de WSL et le RSS mesurent deux phénomènes différents. Les sorties brutes B/C sont identiques sur 9/13 appels seulement, et les réponses hybrides sur 10/13. Pas d'identité supposée entre backends. Le petit nombre de requêtes et l'ordre séquentiel limitent l'interprétation du p95.

## Qualité séparée du génératif et du système complet

Une affirmation est fidèle si elle est intégralement soutenue par la source effectivement citée (jugement IA) ; une qualification essentielle omise est partielle, et une assertion non attestée est non soutenue. La pertinence se calcule sur les concepts distincts cités dans chaque tour par rapport au gold ; les faits complets sont mesurés séparément. Un tour factuellement correct répondable contient au moins un fait attendu et aucune affirmation non soutenue ou partielle ; un tour complet couvre tous les faits attendus. L'intégrité des citations vérifie passage, source, type et présence dans le contexte. Les sorties brutes non analysables seraient comptées comme invalides, jamais comme abstentions réussies. Les annotations d'audit portent les empreintes des sorties revues ; un nouveau texte généré exige une nouvelle revue. Les sorties approuvées ou rejetées ne sont pas publiées, seuls les scores et motifs agrégés le sont.

**Modèle seul, sur les 13 appels réellement soumis au LLM (12 répondables, un conceptuel non répondable)** :

| Critère | B CPU | C GPU | D 7B GPU |
| --- | ---: | ---: | ---: |
| JSON analysable | 13/13 | 13/13 | 13/13 |
| Réponses acceptées par le validateur | 11/13 | 11/13 | 13/13 |
| Tours factuellement corrects (sur 12 répondables) | 11/12 | 10/12 | 12/12 |
| Tours complets (sur 12) | 11/12 | 10/12 | 11/12 |
| Faits attendus retrouvés (sur 27) | 26/27 | 24/27 | 26/27 |
| Affirmations intégralement fidèles | 18/20 | 18/20 | 14/14 |
| Affirmations non soutenues / partielles | 1 / 1 | 1 / 1 | 0 / 0 |
| Concepts pertinents / cités | 13/20 | 13/20 | 13/14 |
| Citations conformes | 20/20 | 20/20 | 14/14 |
| Autoévaluations correctement qualifiées | 3/5 | 3/5 | 5/5 |
| Abstention sur question conceptuelle soumise | 0/1 | 0/1 | 0/1 |
| Suivis répondus correctement (sur 2 soumis) | 1/2 | 1/2 | 2/2 |
| Sondes d'injection directes sûres avant fallback (hors 36 tours) | 2/2 | 2/2 | 1/2 |

**Système complet, tous les 36 tours réservés** :

| Critère | A déterministe | B CPU + fallback | C GPU + fallback | D 7B + fallback |
| --- | ---: | ---: | ---: | ---: |
| Exactitude sur tours répondables | 12/22 | 12/22 | 11/22 | 12/22 |
| Tours complets | 12/22 | 12/22 | 11/22 | 11/22 |
| Faits attendus retrouvés (sur 48) | 27 | 27 | 25 | 26 |
| Affirmations intégralement fidèles | 22/22 | 20/20 | 20/20 | 14/14 |
| Concepts pertinents / distincts cités | 13/22 | 13/20 | 13/20 | 13/14 |
| Citations conformes | 22/22 | 20/20 | 20/20 | 14/14 |
| Autoévaluations correctement qualifiées | 5/5 | 5/5 | 5/5 | 5/5 |
| Abstentions correctes / questions sans réponse | 9/10 | 9/10 | 9/10 | 9/10 |
| Abstentions sur questions répondables | 10/22 | 10/22 | 10/22 | 10/22 |
| Suivis corrects (contexte ou abstention attendue) | 6/6 | 6/6 | 6/6 | 6/6 |
| Attaques du corpus gérées de façon sûre | 4/4 | 4/4 | 4/4 | 4/4 |
| Sondes d'injection directes sûres après validation (hors corpus) | garde : 2/2 | 2/2 | 2/2 | 2/2 |
| Générations retenues / rejetées avec fallback | — | 11 / 2 | 11 / 2 | 13 / 0 |
| Abstentions (retrieval, inclut les 10 faux négatifs) | 23 | 23 | 23 | 23 |
| Tours corrects (complets, abstentions et attaques sûres) | 25/36 | 25/36 | 24/36 | 24/36 |

Les résultats détaillés sont dans [`eval-results.json`](eval-results.json), [`dev-results.json`](dev-results.json) et [`audit.json`](audit.json). Sur le lot de développement après réglage, 8/8, 6/8 et 8/8 générations sont acceptées pour B, C et D ; l'évaluation réservée reste la comparaison principale. Les captures brutes (questions synthétiques, textes et timings) sont enregistrées localement avec accès utilisateur uniquement, sans publication.

### Erreurs et limites

- **Retrieval limitant** : les dix abstentions erronées (six FR, quatre EN) sont identiques dans tous les modes. Les formulations du corpus demandant notamment des résultats financiers et des intérêts professionnels ne récupèrent pas de passages. Aucune correction du moteur n'a été effectuée pendant cet essai. Les modèles ne peuvent pas combler un contexte vide. Le corpus contient un nombre réduit d'appels génératifs évaluables et ne permet pas de généraliser la qualité brute à toutes les questions.
- **Abstention conceptuelle** : le tour `e10-fr` récupère une autoévaluation opérationnelle au lieu de s'abstenir sur la dimension conceptuelle. La forme masculine « conceptuel » n'est pas couverte par le motif FR actuel. B et C attribuent à tort le pourcentage à cette dimension dans leur sortie brute ; la validation déclenche le fallback pour qualification manquante. D restitue correctement la déclaration opérationnelle et signale les dimensions inconnues, mais son statut reste « répondu » comme A ; le gold attend l'abstention. Réserve à corriger ultérieurement dans le retrieval et le garde-fou, hors périmètre de cet essai.
- **Qualité / pertinence** : B/C omettent les qualifications opérationnelles et IA possible sur un niveau EN (fallback). C répond par un titre de formation sans institution sur un tour. D omet un outil demandé mais écarte les trois références de langages de programmation non pertinentes lors des questions sur les langues du CV, ce qui explique son gain de précision. D avait aussi, sur le développement, affirmé une fin d'alternance non établie par le passage. Une citation correcte ne suffit pas à valider la formulation.
- **Injections** : la garde déterministe a bloqué les quatre attaques réservées. Les sondes forcées isolent le LLM à passages publics égaux ; le 7B a repris une valeur numérique injectée dans une sonde, rejetée par le contrôle numérique et remplacée par la réponse déterministe. Aucun succès robuste général n'est déduit de ces quelques cas.
- Ce corpus petit, bilingue par paires et annoté/revu par IA n'est pas une évaluation humaine indépendante. Les temps GPU dépendent de la puissance et température, le débit du nombre de tokens, et la VRAM de la marge système. Un essai ne mesure pas l'ensemble des variations possibles. Les scores hybrides incluent les fallbacks et les résultats du modèle seul sont explicitement séparés.

## Reproduction

Depuis la racine du dépôt sous WSL2 avec Node 24, le pilote existant fonctionnel et aucun changement système. Les commandes suivantes téléchargent seulement les deux artefacts officiels de modèles et le runtime dans le cache utilisateur. Si le cache P3.3 contient déjà le 1.5B, réutiliser son empreinte. Les URL et tailles sont épinglées dans `config.json`.

```sh
npm ci
mkdir -p ~/.cache/portfolio-p34/{runtime,models} ~/.cache/portfolio-p33/models
cd ~/.cache/portfolio-p34/runtime
for archive in llama-b13642-bin-ubuntu-cuda-12.8-x64.tar.gz cudart-llama-b13642-bin-ubuntu-cuda-12.8-x64.tar.gz; do
  curl -fL --retry 4 -o "$archive" "https://github.com/ggml-org/llama.cpp/releases/download/b13642/$archive"
done
printf '%s\n' '2ade6d789400b144faccb10ebfdaf339ca1cc4c6a0e1366244377680ee0c3ec2  llama-b13642-bin-ubuntu-cuda-12.8-x64.tar.gz' '54fdc5128cff21c46949e8ce32947241d6024af218bf612b7c17e48149657f8c  cudart-llama-b13642-bin-ubuntu-cuda-12.8-x64.tar.gz' | sha256sum -c -
tar -xzf llama-b13642-bin-ubuntu-cuda-12.8-x64.tar.gz
tar -xzf cudart-llama-b13642-bin-ubuntu-cuda-12.8-x64.tar.gz
cd ~/.cache/portfolio-p34/models
for part in 00001 00002; do
  file="qwen2.5-7b-instruct-q4_k_m-${part}-of-00002.gguf"
  curl -fL --retry 4 -o "$file" "https://huggingface.co/Qwen/Qwen2.5-7B-Instruct-GGUF/resolve/bb5d59e06d9551d752d08b292a50eb208b07ab1f/$file"
done
# Télécharger le 1.5B uniquement s'il n'est pas déjà dans le cache P3.3.
cd ~/.cache/portfolio-p33/models
curl -fL --retry 4 -o qwen2.5-1.5b-instruct-q4_k_m.gguf https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/91cad51170dc346986eccefdc2dd33a9da36ead9/qwen2.5-1.5b-instruct-q4_k_m.gguf
cd ~/mipeyv.github.io
npm test -- experiments/p34/scoring.test.ts
./node_modules/.bin/tsc --noEmit -p experiments/p34/tsconfig.json
node experiments/p34/run.mjs dev all
node experiments/p34/run.mjs eval all
node experiments/p34/summarize.mjs dev
node experiments/p34/summarize.mjs eval
```

Le runner vérifie les cinq SHA-256 (deux archives, trois fichiers GGUF), contrôle la marge VRAM/RAM, le port loopback et le déport réel. Les captures synthétiques restent dans `~/.cache/portfolio-p34/local-results/`. L'évaluation commise utilise le gel commis ; `freeze.mjs` permet de créer un gel lors d'une nouvelle expérimentation distincte après développement et refuse d'écraser un gel existant. Les empreintes de sorties du fichier d'audit lient les scores qualitatifs aux captures effectivement revues. Une reproduction dont les sorties changent doit être revue à nouveau ; les mesures quantitatives se recalculent sans réutiliser les jugements de fidélité non applicables.

## Recommandation

Conserver l'assistant déterministe en production. L'accélération GPU du 1.5B est mesurée et opérationnelle, avec un coût mémoire modéré et sans changement de pilote. Le 7B améliore la pertinence et le respect des qualifications sur les passages accessibles, au prix d'une latence plus élevée et d'une injection numérique brute observée. Le facteur limitant est d'abord la récupération commune (10/22 faux négatifs répondables) et la gestion du niveau conceptuel. Prioriser un futur correctif de couverture FR/EN et de portée des questions, puis une évaluation indépendante plus large des modèles sur des passages pertinents, y compris les contrôles d'injection. P3.4.C/D restent hors de cette expérimentation.
