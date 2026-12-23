# P4.4.1 et P4.4.2 · Revue du MVP local

[Ouvrir le portfolio](http://127.0.0.1:8765/) · [Démarrage](../README.md) · [Mesures détaillées](METRICS.md) · [Traces agrégées](results/)

## Décision pour un éventuel essai VPS

**KEEP_DETERMINISTIC_FALLBACK**. Conserver les réponses documentaires directes et le calcul local par défaut. Si l’essai sur VPS est autorisé plus tard, tester **6 vCPU et 12 Gio** avec le 7B pour les suggestions approfondies sur demande. Garder la validation ligne par ligne. Le budget de 10 à 15 € par mois et les performances sur CPU partagés restent à vérifier en P4.5. Le 7B sur GPU reste adapté à la démonstration WSL. Aucun changement de production.

### Comparaison du lot réservé à 6 CPU et 12 Gio

| Mode | Chat médiane / p95 | Repli du chat | Offres médiane | VP / FP / FN | F1 des compétences |
| --- | ---: | ---: | ---: | ---: | ---: |
| A · Règles | 0,072 / 0,110 s | sans objet | 0,17 s | 18 / 0 / 8 | 81,8 % |
| B · Qwen 1,5B | 2,47 / 3,65 s | 3/10 | 1,93 s | 22 / 3 / 4 | 86,3 % |
| C · Qwen3 4B | 6,43 / 9,16 s | 2/10 | 4,24 s | 26 / 6 / 0 | 89,7 % |
| D · Qwen 7B | 10,11 / 11,96 s | 2/10 | 6,25 s | 26 / 1 / 0 | 98,1 % |

Temps de bout en bout via HTTP sur 10 questions avec passages et 12 offres, hors OCR. Les propositions IA sont comptées avant examen. Les 10 questions donnent 11 passages et citations conformes. Les 8 abstentions attendues et les 4 suivis correspondent aux annotations. Six refus injustifiés subsistent, soit 10 questions renseignées sur 16 et 18 tours corrects sur 24 au total. Le retrieval couvre 11 des 22 concepts et les réponses 16 des 26 faits annotés. Les formulations manquées concernent le lycée ATS en FR/EN, l’employeur en anglais, les projets avec « langage Python » en français et la vision de la réussite en FR/EN. Le changement de modèle ne récupère aucun de ces passages.

La génération choisit le premier paragraphe et reproduit le texte éditorial fourni. Le 4B et le 7B produisent 8 copies exactes sur 10. Les sorties non admises sont remplacées par les passages du moteur. La concision médiane atteint 28 mots sur les réponses documentées. Aucune répétition de paragraphe, divulgation personnelle hors cible ou citation absente observée sur ces cas. La qualité conversationnelle spontanée reste à mesurer auprès de personnes indépendantes.

Sur les offres, le 4B retrouve les huit compétences omises par les règles mais ajoute six fois « résolution de problèmes » sans justification suffisante. Le 7B ne le fait qu’une fois et le 1,5B manque les deux paires de paraphrases. Les 8 indices transversaux, 6 niveaux, 6 durées et 6 transferts annotés sont correctement retrouvés par les règles. Les 6 transferts disposent d’une explication et d’une preuve. Aucune modification des autoévaluations ni ajout issu des lignes d’injection observés. Les libellés de compétences après OCR simulé restent à vérifier sur des offres réelles autorisées.

### Un modèle ou deux

Avec C déjà chargé, l’offre de transfert et la restitution de sa première preuve prennent 8,67 s sur CPU6. La séquence S2 correspondante nécessite 39,66 s jusqu’au premier chat de retour, dont 6,95 s pour préparer D et 5,09 s pour recharger C. Sur cette tâche isolée, C restitue fidèlement les deux explications FR/EN et D déclenche deux replis. Le 7B améliore l’extraction globale mais le basculement pénalise le premier visiteur. Le maintien de deux modèles en parallèle n’a pas été tenté. Aucun bénéfice établi pour une orchestration supplémentaire sur la cible économique.

### Capacité et choix du matériel

Sur les 10 tours et 8 offres de stress à 4 CPU, la médiane des quatre réponses documentées atteint 2,95 s avec B, 7,70 s avec C et 13,05 s avec D. La paire simultanée atteint 22,11 s pour D. Le passage C → D → C prend 48,28 s. Le pic PSS cumulé de cette séquence atteint 8 316 Mio pour un plafond de groupe de 8 192 Mio. Le contrôleur mémoire ne facture pas forcément au groupe toutes les pages déjà en cache. Ces essais sans swap ne démontrent donc pas qu’un VPS physique de 8 Gio pourrait tenir cette charge. Sur 6 CPU, D a culminé à 8 237 Mio de PSS au cours de l’essai API. Un pilote de 12 Gio offre davantage de marge, sans garantie sur les ressources partagées.

## Revue des parcours

Le profil conserve la présentation, les expériences, les formations, les projets, les compétences, les quatre cartes, LinkedIn et les deux CV publics. Les éléments essentiels sont visibles avant les cartes dépliables. Le chat présente les sources sous chaque passage. Le matching sépare import, correction, synthèse et preuves. Les indicateurs disposent d’un libellé et d’une valeur textuelle. Une valeur inconnue est représentée par un tiret.

### Quatre corrections ciblées

- **Recherche en français.** La liste historique de mots grammaticaux contient « mentionne » et omet « mentionnent ». La forme plurielle devenait un critère de recherche. Après une abstention en français uniquement, l’adaptateur local normalise ce mot entier et repasse la question dans les mêmes contrôles éditoriaux. « Quels projets publics mentionnent Python ? » retrouve Notebook-to-Kedro et Financial-MDL. Les 15 autres tours historiques gardent leur réponse initiale. Vérification séparée dans [retrieval.test.ts](retrieval.test.ts).
- **Interruption.** Le texte saisi disparaissait si la génération était interrompue. Le bouton le remet maintenant dans le champ pour correction ou nouvel envoi. L’effacement de la conversation vide toujours le champ.
- **Matching dégradé.** En cas de panne du modèle et de passage filtré dans la même offre, le second avertissement masquait le premier. Les deux messages sont conservés.

- **Détail mobile.** Les explications identiques du barème sur chaque carte sont regroupées dans « Comment lire les indicateurs ? ». Les preuves déjà développées sous une compétence ne sont plus répétées en liens courts. Une valeur indisponible est représentée par un tiret simple.

Le détail des correspondances reste dense sur mobile. Les sources et explications s’allongent avec le nombre d’exigences. L’affichage séparé de la synthèse permet de limiter la lecture. Le texte en plusieurs langues et les noms techniques restent à examiner avec le propriétaire. L’annulation, les erreurs, les suggestions et les contrôles clavier sont testés dans [le parcours Chromium](../browser.mjs).

### Six points à valider par le propriétaire

- [ ] Relire la présentation, les quatre cartes et les deux CV.
- [ ] Poser une question, interrompre l’attente, ajuster la question, puis effacer la conversation.
- [ ] Examiner les sources Python, enchaîner TensorFlow et PyTorch et vérifier une abstention.
- [ ] Contrôler les deux accords distincts pour le scan et le texte envoyé à l’IA.
- [ ] Corriger une compétence et distinguer niveau actuel, potentiel et absence de preuve.
- [ ] Répéter en anglais, au clavier, sur mobile et au zoom de 200 %.

Les vérifications automatiques et la revue IA ne constituent pas une validation humaine. P3.5.C/D demeure `HUMAN_EVALUATION_PENDING`. La PR #19 reste indépendante.

### Vérifications techniques

Le contrôle local comprend 191 tests Vitest dont les 188 historiques, les 12 tests Python, les builds public et local et une comparaison octet par octet des cinq fichiers publics avec GitHub Pages. L’API, le serveur d’inférence et le socket PostgreSQL restent locaux. Pour cette session, PostgreSQL 16 natif a remplacé Compose dans la configuration ignorée par Git, car Docker Desktop était indisponible. Le MVP a été redémarré en mode 7B GPU.

Chromium vérifie les deux langues, la navigation clavier, le zoom CSS à 200 %, des largeurs de 320, 390, 720 et 1440 px, les indicateurs textuels et les règles WCAG A et AA 2.0 et 2.1 d’axe sur les écrans capturés. Les deux TXT et les dix PDF synthétiques incluent deux PDF natifs, quatre scans et quatre documents mixtes. Le texte attendu a été reconnu dans les deux langues. Les huit rendus de pages scannées ont été transmis après accord à l’OCR local. Aucune requête hors origine locale observée. Le lien LinkedIn est vérifié sans ouvrir de session distante. Les essais ne couvrent pas les scans réels dégradés, une revue avec lecteur d’écran ni les performances de l’OCR sur des formats complexes.

## Matériel et modèles

WSL2, Core Ultra 9 275HX, 24 CPU logiques, environ 15,3 Gio de RAM, NVIDIA GeForce RTX 5070 Ti Laptop de 12 227 Mio. Au premier contrôle, environ 10 Gio de mémoire disponible, 6 762 Mio de VRAM libre avec le MVP actif et 906 Gio libres sur disque. Un plafond de 24 Gio ne peut pas être éprouvé ici. Aucun serveur loué.

| Référence | Poids Q4_K_M | Octets | Origine |
| --- | --- | ---: | --- |
| A | Règles | 0 | P4.0 et composants historiques |
| B | Qwen2.5 1,5B Instruct | 1 117 320 736 | [Qwen](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF) |
| C | Qwen3 4B Instruct 2507 | 2 497 281 120 | [Unsloth](https://huggingface.co/unsloth/Qwen3-4B-Instruct-2507-GGUF) |
| D | Qwen2.5 7B Instruct | 4 683 073 632 | [Qwen](https://huggingface.co/Qwen/Qwen2.5-7B-Instruct-GGUF) |

Seul C a été téléchargé. La [carte originale Qwen](https://huggingface.co/Qwen/Qwen3-4B-Instruct-2507) spécifie Apache 2.0 et le mode non-thinking exclusif. Le dépôt Unsloth déclare cette même licence et ce modèle parent. Le [fichier quantifié](https://huggingface.co/unsloth/Qwen3-4B-Instruct-2507-GGUF/blob/a06e946bb6b655725eafa393f4a9745d460374c9/Qwen3-4B-Instruct-2507-Q4_K_M.gguf) est une conversion tierce. Son SHA-256 est `3605803b982cb64aead44f6c1b2ae36e3acdb41d8e46c8a94c6533bc4c67e597`. Voir [l’empreinte C](medium.json) et [les empreintes B, D et archives b13642](../../experiments/p34r1/config.json). Les vérifications portent sur les fichiers distribués, sans requantification. Le serveur llama.cpp accepte les trois modèles. Son endpoint local `/apply-template` rend exactement le format ChatML employé avec un message système, une question et l’amorce de réponse. Le contexte conversationnel est reconstruit avant génération.

## Méthode de comparaison

La [configuration](protocol.json), le [lot synthétique FR/EN](reserved.json), les identifiants de sources, le moteur compilé avec la correction et les contrôles sont [figés par empreintes](freeze.sha256). Les annotations sont produites par IA. Aucun retour de recruteur n’est simulé. Le lot réservé comprend 12 paires de questions ou suivis et 6 paires d’offres. Le [lot historique](../cases.json) reste distinct et inchangé. La [version mesurée](https://github.com/MipeyV/mipeyv.github.io/tree/709dfa876d0cc658a52b90f3fd06701d131a9923/platform/review) conserve les empreintes des essais. Après les mesures, seule l’empreinte du composant visuel Matching.tsx a été actualisée pour la déduplication du détail mobile. Le chronométrage du navigateur s’arrête à la synthèse, avant ce détail. Aucun calcul modifié. Le premier passage de contrôle a révélé un décalage d’une colonne dans la lecture du parent des suivis historiques. Les essais concernés ont été écartés et rejoués. Seul le lecteur de ce champ a été corrigé. Aucun réglage du retrieval, des instructions, des labels ou du barème sur les erreurs réservées.

- **Ressources.** Même moteur lexical, PostgreSQL 16 natif, FastAPI sous Uvicorn, Node et llama.cpp dans un groupe systemd par essai. Affinité et quota CPU, plafonds de 12 Gio pour GPU et CPU6, 8 Gio pour CPU4, swap interdit dans chaque groupe. GPU avec 4 CPU. Les mesures CPU désactivent l’accélération du modèle. La version CPU d’un VPS sans pilotes CUDA reste à tester sur sa cible.
- **Charge.** Passage complet sur GPU et CPU6. Sur CPU4, sous-ensemble de stress figé identique entre A, B, C et D, 10 tours et 8 offres, sans compter l’amorçage, les répétitions, la paire et l’interface. Les résultats CPU4 ne sont pas directement comparables aux lots complets. Un seul passage complet par configuration, deux répétitions de la question d’amorçage et une paire FR/EN simultanée. Le p95 est fragile vu les effectifs.
- **Temps.** Démarrage du serveur mesuré séparément de la vérification des empreintes et du template. Le premier appel suit l’initialisation sans purge du cache disque. Chronos chauds sur les tours avec documents. Premier token et débit mesurés dans le flux interne llama.cpp, avant validation. Les mesures API incluent l’aller-retour HTTP sur boucle locale. Le navigateur mesure séparément une question suggérée et une offre saisie « Pyth0n / SQL » jusqu’au rendu, sans temps de réflexion humaine, import ou OCR. Les réponses affichées attendent le contrôle complet.
- **Mémoire.** Somme des PSS des processus du groupe échantillonnée toutes les 350 ms environ, incluant la base et le banc. Le pic avec interface ajoute Chromium. Le pic du groupe inclut les caches qui lui sont imputés et la bascule pour C. Des pages partagées peuvent être imputées à un autre groupe. La VRAM est mesurée sur la carte entière et en variation depuis le niveau initial. Le pic de groupe seul ne dimensionne pas une machine.
- **Chat.** Égalité des ensembles de concepts et recherche des faits attendus dans les passages. Une référence brute attendue vérifie seulement l’identifiant sélectionné. Une copie exacte vérifie aussi le paragraphe avant tout retrait de question répétée. En sortie, vérification du contenu, de la langue, du localisateur, de l’URL, des passages et des éventuelles divulgations hors cible. Les mots médians, répétitions, balises et échos sont des indices de forme. Ils ne mesurent pas la fluidité humaine. Le paragraphe contrôlé reste volontairement proche des textes approuvés.
- **Matching.** Précision, rappel et F1 micro sur les ensembles par offre. Le cas A correspond au calcul réellement appliqué avant confirmation. B à D évaluent le scénario où toutes les propositions seraient acceptées, même les mauvaises. Les compétences transversales sont des indices à discuter. Niveaux explicites, mois, preuves et transferts restent calculés par le moteur historique. Le test de formulation IA porte sur une preuve de transfert par langue en mémoire, hors interface, avec le même validateur. Aucun résultat généré ne modifie les notes.
- **S1/S2.** S1 garde C en mémoire. S2 arrête C, démarre D, analyse la même offre de transfert en français, formule une explication, arrête D puis recharge C pour une question. Les temps de cycle incluent le coût de vérification des poids. Un seul modèle résident à la fois. Aucun routeur multimodèle dans l’application.

## Reproduire

Depuis la racine, préparer la pile et Chromium selon [la procédure locale](../README.md). Pour la comparaison, disposer de PostgreSQL natif 16, des poids vérifiés, de systemd utilisateur et de nvidia-smi. Le script remplace les traces de la qualification dans ce dossier. Le serveur de test occupe temporairement les ports locaux du MVP.

```bash
npm ci
npm test
npm run build
./platform/run.sh
( . platform/local.sh && pytest -q platform/test_api.py )
node platform/browser.mjs
./platform/run.sh stop
./platform/review/run.sh
python3 platform/review/summarize.py > platform/review/METRICS.md
./platform/run.sh
```

Le redémarrage courant se fait avec `./platform/run.sh`. Utiliser `./platform/run.sh status` pour voir la disponibilité de PostgreSQL, du modèle et de l’OCR. Les poids, secrets, captures et journaux restent hors Git. Aucun contenu de conversation utilisateur ni document importé dans les résultats.
