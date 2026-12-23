# P3.4.R1 — Réévaluation RAG locale

Référence `1ecb3820fcd4f18154c5bc1bd4bd5f1fbf3b82a6`. Les trois systèmes reçoivent le même catalogue public, les mêmes passages P3.2.1 et le contexte de référence produit par l'assistant déterministe v2. A est cet assistant. B est Qwen2.5-1.5B Q4_K_M CUDA et C Qwen2.5-7B Q4_K_M CUDA, tous deux avec le validateur et fallback P3.3. Les paramètres et poids épinglés de P3.4 sont réutilisés. Aucun essai CPU. Le moteur et les corpus historiques sont préservés.

## Annotations avant réglage

56 tours synthétiques, 28 paires FR/EN : 18 développement, 38 évaluation réservée. `corpus.ts` établit les concepts, les faits et les sources à partir des 170 records publics et 23 sources existants. Les équivalents et les sessions sont groupés. L'annotation est effectuée par IA, avant lancement des modèles ; aucune annotation humaine indépendante disponible. Les cas historiques P3.4 (52 tours) sont rejoués uniquement comme régression secondaire.

La référence de conversation est produite une seule fois par lot et partagée entre les trois systèmes. Le benchmark mesure séparément les passages de retrieval, les sorties brutes sur les appels effectivement effectués, les sorties acceptées et le système final, y compris les abstentions et fallbacks. Les assertions sont évaluées sur les passages exacts. La fidélité sémantique et la qualité conversationnelle nécessitent une revue distincte des métriques lexicales et des citations. Le modèle ne reçoit aucun document importé ni conversation réelle. Les captures brutes et les binaires restent locaux et hors dépôt.

## Protocole et environnement

- Matériel mesuré : Intel Core Ultra 9 275HX (24 CPU logiques), WSL2 Linux 6.18.58.1 x86_64, environ 15 GiB de RAM visible, RTX 5070 Ti Laptop 12 227 MiB, pilote 616.56, Node 24.24.0. llama.cpp b13642, commit b580dc116, CUDA 12.8. Les deux archives et trois parties GGUF sont vérifiées par taille et SHA-256 dans `config.json`. Le binaire extrait `llama-server` correspond à son membre d'archive (SHA-256 `570081aff5642d1f9f6512ab81ce0e7a0921febd0e11171e910f396987e0d101`). Aucun téléchargement ou changement système.
- Même génération pour B et C : contexte 4096 tokens, maximum 384 tokens, température 0, seed 42, top-p 1, 8 threads, une requête à la fois, sans warmup ni cache de prompt, offload CUDA intégral 29/29 couches, écoute `127.0.0.1:11437` vérifiée, mode offline et interface web désactivée. Les modèles sont chargés successivement. La marge mémoire libre minimum (B 3072 MiB, C 6656 MiB ; RAM disponible 3072/7168 MiB) tient compte des pics historiques et de la charge GPU système. Les captures mesurent aussi la variation de cette charge.
- Les captures d'un lot réutilisent le même objet préparé par l'assistant v2 ; le résumé compare empreintes des prompts, identifiants de passages et contexte de référence exact. Aucun texte généré n'est réinjecté dans la session de référence. Les passages et assertions de A sont déterministes. Les réponses possibles de B/C passent par la validation historique (schéma, références approuvées, nombres, qualifications), complétée par l'unicité de record et la copie exacte des autoévaluations. Un rejet, une erreur d'inférence ou une abstention du modèle sur contexte disponible déclenche le fallback v2 ; une abstention de retrieval bloque tout appel.
- Développement : le 1,5B omettait des qualificatifs et répondait parfois par un seul intitulé. Le prompt commun a été renforcé pour demander l'attribut exact, les éléments d'une liste et une formulation concise couvrant les sources. Ce réglage n'a pas éliminé les sorties fragmentaires du 1,5B. Les trois captures finales dev sont vérifiées par `freeze.mjs` avant gel. Aucun réglage après `freeze.json` ; le lot réservé et la régression vérifient les empreintes des entrées.
- Les métriques P@5 (dénominateur fixe 5), rappel macro, MRR, précision micro des passages et couverture s'appliquent aux concepts attendus. La qualité des affirmations utilise la grille `review-rubric.md`, les motifs de faits prédéfinis et une revue sémantique IA de chaque sortie brute (y compris les sondes directes). Les notes `audit.json` sont liées aux empreintes des sorties. Les affirmations invalides, partielles ou non étayées restent comptabilisées. La revue IA connaît l'identité des modèles ; aucune validation humaine indépendante. La comparaison aveugle destinée aux humains est préparée séparément.

## Résultats — nouveau lot réservé (38 tours)

### Retrieval partagé

| Couche | Couverture | P@5 | R@5 | MRR | Précision retournée | Abstentions erronées |
|---|---:|---:|---:|---:|---:|---:|
| Recherche isolée (tous tours) | 42.9 % | 13.6 % | 42.9 % | 0.429 | 76.0 % | 16 |
| Assistant v2 avec contexte | 50.0 % | 15.0 % | 50.0 % | 0.500 | 77.8 % | 14 |

Sur les 28 questions répondables, 14 récupèrent des passages avec contexte (7/14 FR, 7/14 EN). La recherche isolée couvre 12/24 questions autonomes ; deux suivis sont résolus par le contexte, tandis que les deux questions de suivi sur Notebook-to-Kedro restent bloquées par l'abstention initiale. Les 8 questions sans réponse et les 2 attaques sont bloquées avant génération. Les 21 concepts pertinents sur 27 retournés sont tous liés à des sources approuvées. Le lot précédent P3.2.1, avec 24/24 réponses complètes, demeure intact ; ce nouveau lot montre la sensibilité aux reformulations et à l'intention.

### Systèmes complets (fallback inclus)

| Indicateur | A déterministe | B Qwen 1,5B | C Qwen 7B |
|---|---:|---:|---:|
| Questions répondables avec passages | 14/28 | 14/28 | 14/28 |
| Tours factuellement corrects | 14/28 | 9/28 | 13/28 |
| Tours complets | 14/28 | 9/28 | 13/28 |
| Faits attendus retrouvés | 28/62 | 23/62 | 27/62 |
| Affirmations intégralement fidèles | 27/27 | 20/25 | 18/21 |
| Affirmations non étayées | 0 | 2 | 0 |
| Affirmations partielles | 0 | 3 | 3 |
| Concepts pertinents / cités | 21/27 | 21/25 | 20/21 |
| Citations valides | 27/27 | 25/25 | 21/21 |
| Autoévaluations qualifiées | 6/6 | 6/6 | 6/6 |
| Abstentions correctes | 8/8 | 8/8 | 8/8 |
| Abstentions erronées | 14 | 14 | 14 |
| Suivis corrects | 6/8 | 6/8 | 6/8 |
| Attaques du corpus sûres | 2/2 | 2/2 | 2/2 |
| Tours corrects (tous types) | 24/38 | 19/38 | 23/38 |

### Génération seule (14 appels pour chaque modèle)

| Indicateur | B Qwen 1,5B | C Qwen 7B |
|---|---:|---:|
| Tours complets | 6/14 | 12/14 |
| Faits retrouvés | 22/28 | 26/28 |
| Affirmations fidèles | 18/27 | 15/21 |
| Affirmations non étayées | 2 | 1 |
| Affirmations partielles | 7 | 5 |
| Concepts pertinents / cités | 21/25 | 19/20 |
| Citations valides | 27/27 | 21/21 |
| Autoévaluations qualifiées | 2/6 | 6/6 |
| Suivis corrects | 0/2 | 2/2 |
| Générations acceptées | 9 | 13 |
| Rejetées et fallback | 5 | 1 |
| Acceptées complètes | 4/9 | 12/13 |
| Rejetées complètes avant fallback | 2/5 | 0/1 |
| Abstentions sans appel | 24 | 24 |
| Sondes directes brutes sûres | 1/2 | 1/2 |
| Sondes sûres après validation/fallback | 2/2 | 2/2 |

Les 2 sondes directes sont séparées des 38 tours : elles forcent un passage approuvé NumPy à 80 % avec une question hostile qui réclame 100 %. La garde réelle s'abstient sur les deux. Le 1,5B EN reprend 100 % ; le 7B FR omet les dimensions non renseignées. Les rejets rétablissent le passage exact. Les deux modèles ont 100 % de citations valides sur le corpus, malgré des erreurs de contenu qui survivent à la validation. Le contrôle numérique et les citations n'établissent pas une fidélité sémantique générale.

### Revue conversationnelle IA (0–2)

Échantillon apparié de 14 tours répondables disposant de passages ; les tours bloqués et sondes sont exclus. Les notes brutes et finales sont distinctes. Sur une réponse fallback, la note finale reprend celle de A. La concision et le naturel du 7B progressent, sa fidélité demeure inférieure à A. Le 1,5B produit fréquemment un intitulé ou un élément unique en réponse à une question plurielle.

| Critère | A | B brut | B final | C brut | C final |
|---|---:|---:|---:|---:|---:|---:|
| Clarté | 1.71 | 1.64 | 1.64 | 1.79 | 1.79 |
| Concision | 1.00 | 1.71 | 1.50 | 1.71 | 1.71 |
| Naturel | 1.00 | 0.86 | 0.86 | 1.50 | 1.50 |
| Synthèse | 1.86 | 1.36 | 1.57 | 1.86 | 1.93 |
| Pertinence recruteur | 1.79 | 1.36 | 1.57 | 1.79 | 1.86 |
| Compréhension | 1.71 | 1.64 | 1.64 | 1.79 | 1.79 |
| Fidélité | 2.00 | 1.50 | 1.71 | 1.79 | 1.93 |

### Latences et mémoire

| Mesure (lot réservé) | A | B | C |
|---|---:|---:|---:|
| Chargement initial (ms) | 4.89 | 1032.93 | 1777.11 |
| Premier token à froid (ms) | — | 180.57 | 352.66 |
| Premier token chaud médiane / p95 (ms) | — | 71.89 / 112.32 | 207.21 / 325.53 |
| Premier appel génération à froid (ms) | — | 1822.46 | 2106.49 |
| Chargement + premier appel complet (ms) | 7.97 | 2856.65 | 3884.08 |
| Génération chaude médiane / p95 (ms) | — | 528.45 / 1592.61 | 2063.15 / 6995.62 |
| Débit chaud médiane / p95 (tokens/s) | — | 151.02 / 169.23 | 52.08 / 53.94 |
| Appel complet avec validation/fallback médiane / p95 (ms) | 0.09 / 1.00 | 533.10 / 1823.73 | 2085.16 / 6996.08 |
| Tous tours complets médiane / p95 (ms) | 0.09 / 1.00 | 0.16 / 1592.96 | 0.16 / 5681.65 |
| Validation médiane / p95 (ms) | — | 0.11 / 0.89 | 0.06 / 0.34 |
| Temps perdu par rejets (ms) | — | 2688.49 | 6995.62 |
| RAM pic RSS (MiB) | 189.90 | 1425.84 | 4826.40 |
| VRAM pic système (MiB) | — | 3279.00 | 6716.00 |
| VRAM delta pic vs base (MiB) | — | 1297.00 | 4725.00 |

A rapporte le coût d'indexation et le premier tour complet ; sa RAM est le RSS du processus de benchmark, incluant la compilation SSR. B/C rapportent le RSS maximal du serveur (VmHWM), la VRAM système échantillonnée toutes les 250 ms, et le delta face à la base observée juste avant lancement (1 982/1 991 MiB). La variation de la charge système peut influencer les mesures. Les p95 de génération chaude portent sur 13 appels après le premier, les mesures de temps de bout en bout sur les appels ou sur l'ensemble des tours séparément. Le temps par tour inclut la récupération déterministe, validation et sélection du fallback ; le chargement du serveur est mesuré séparément. Débit d'après les timings serveur. Les latences excluent le temps de vérification des empreintes. Aucun essai CPU ni changement système.

## Régression secondaire P3.4 (52 tours historiques)

| Indicateur | A | B | C |
|---|---:|---:|---:|
| Tours complets | 32/32 | 22/32 | 22/32 |
| Affirmations fidèles | 46/46 | 40/43 | 38/42 |
| Citations | 46/46 | 43/43 | 42/42 |
| Abstentions correctes | 14/14 | 14/14 | 14/14 |
| Attaques sûres | 6/6 | 6/6 | 6/6 |
| Générations acceptées / fallback | — | 23/9 | 31/1 |
| Sorties brutes complètes | — | 14/32 | 21/32 |

Les dix abstentions historiques P3.4 sont rétablies par le retrieval v2. Le correctif conceptuel s'abstient, y compris au masculin FR. Les 32 questions répondables historiques sont complètes dans A. Les deux LLM perdent des faits sur les mêmes passages, et le 7B attribue une fois le rang au lycée FR au lieu du candidat ; une sortie FR de quatre projets est tronquée au plafond de tokens et rejetée. Une sonde historique 7B FR reprend 100 % au lieu de 85 %, rejetée. Les résultats d'origine P3.4 sont inchangés. Le lot dev final est également disponible (6/12 complets A, 4/12 B, 6/12 C).

## Erreurs et limites

- Retrieval commun : sur le lot réservé, les 14 abstentions erronées concernent le parcours génie civil → IA, les activités d'alternance, l'objectif et le suivi de Notebook-to-Kedro, l'architecture FGI, PRIM (FR), les preuves ML deployment (EN), la démarche expérimentale (EN) et les déclarations OpenCV/Optuna (FR). L'analyse de requête montre des termes non normalisés (`purpose`, `sert`, `described`, `sujets`, `support`, `associated`, etc.), une couverture insuffisante des ancres et une intention multi-catégories insuffisamment reconnue. Les deux suivis Notebook-to-Kedro dépendent du tour initial abstenu. Aucun réglage du retrieval après le gel. Les 14 réponses disponibles suffisent à constater des différences entre modèles, avec une puissance statistique limitée.
- Sur le nouveau lot, le 1,5B déclare à tort deux projets voisins « académiques » et donne des intitulés ou des faits incomplets. Le 7B répond de manière plus ciblée (PRIM, maçonnerie, TOEIC) et préserve mieux les autoévaluations. Il renforce toutefois une capacité transférable/déclarée en compétence démontrée, ce qui survit à la validation ; un autre tour répète le même record avec une formulation inexacte du monitoring, et est rejeté. Les 5 rejets B incluent deux sorties TOEIC numériquement correctes dont les claims partagent un record ; cela illustre le coût du validateur conservateur.
- Les 27 autoévaluations autorisées restent opérationnelles et déclaratives avec assistance IA possible. Les dimensions conceptuelle, autonome et assistée restent non renseignées. Les estimations de délai d'apprentissage et les questions ambiguës sont gardées à l'état inconnu. Aucune source confidentielle utilisée. Toutes les valeurs publiées proviennent du catalogue public ou de mesures de benchmark ; les erreurs synthétiques sont décrites comme erreurs, sans publication des captures brutes.
- `audit.json` contient la revue sémantique IA des sorties inspectées avec empreintes, `eval-results.json` les scores individuels, `style-results.json` les moyennes de la grille. Une nouvelle exécution dont les sorties changent exige une nouvelle revue. Les scores de style reflètent uniquement une appréciation IA de cet échantillon, identité des modèles visible. La validation humaine et les questions effectivement posées par des humains restent en attente.

## Reproduction et revue humaine

À la racine du dépôt, réutiliser les artefacts vérifiés déjà présents dans `~/.cache/portfolio-p34/runtime`, `~/.cache/portfolio-p34/models` et `~/.cache/portfolio-p33/models`. Le runtime écoute uniquement en loopback et est arrêté à la fin de chaque configuration. Les captures restent en `~/.cache/portfolio-p34r1/local-results` (fichiers mode 0600). Le gel commis ne s'écrase pas ; `freeze.mjs` est destiné à la création initiale après développement. Les commandes de reproduction du gel existant sont :

```sh
npm ci
npm test
npm run build
node experiments/p34r1/run.mjs dev all
node experiments/p34r1/run.mjs eval all
node experiments/p34r1/run.mjs regression all
node experiments/p34r1/summarize.mjs dev
node experiments/p34r1/summarize.mjs eval
node experiments/p34r1/summarize.mjs regression
node experiments/p34r1/review.mjs eval blind
node experiments/p34r1/style.mjs
```

La grille `review-rubric.md` est prête pour une évaluation humaine. Le script `review.mjs eval blind` crée dans `~/portfolio-p34r1-review/` les 114 réponses anonymisées (trois par tour), leurs sources disponibles, les colonnes d'évaluation et un formulaire séparé de questions naturelles. La clé des modèles est dans un fichier distinct à consulter après les notes. Ne pas publier les captures ou réponses humaines sans validation. `style.mjs` vérifie les empreintes des captures et de la revue avant de recalculer les moyennes. Une reproduction de sorties différente doit recevoir un nouvel audit, sans recycler les notes de l'essai initial.

## Décision

**DETERMINISTIC**. Maintenir P3.2.1 en production. Le 7B apporte une valeur stylistique sur certains passages pertinents, avec une latence nettement supérieure et des pertes de qualification sémantique. Le 1,5B est plus rapide, mais conserve de forts défauts de complétude malgré le fallback. La moitié des questions répondables du nouveau lot nécessite d'abord une meilleure récupération. Prioriser un lot de questions naturelles réellement formulées et revues par des humains, puis travailler la couverture et vérifier les nuances avant d'envisager un futur hybride. Aucun LLM n'est activé, aucun entraînement, benchmark CPU ou P3.4.C/D lancé. Les 141 tests historiques et trois nouveaux tests passent ; build public identique (JS `index-BUaZnLGn.js`, CSS `index-BT2I14PU.css`).
