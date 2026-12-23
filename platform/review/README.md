# P4.4.1 et P4.4.2 · Revue du MVP local

[Ouvrir le portfolio](http://127.0.0.1:8765/) · [Démarrage](../README.md) · [Mesures détaillées](METRICS.md) · [Traces agrégées](results/)

## Revue des parcours

Le profil conserve la présentation, les expériences, les formations, les projets, les compétences, les quatre cartes, LinkedIn et les deux CV publics. Les éléments essentiels sont visibles avant les cartes dépliables. Le chat présente les sources sous chaque passage. Le matching sépare import, correction, synthèse et preuves. Les indicateurs disposent d’un libellé et d’une valeur textuelle. Une valeur inconnue est représentée par un tiret.

### Trois corrections ciblées

- **Recherche en français.** La liste historique de mots grammaticaux contient « mentionne » et omet « mentionnent ». La forme plurielle devenait un critère de recherche. Après une abstention en français uniquement, l’adaptateur local normalise ce mot entier et repasse la question dans les mêmes contrôles éditoriaux. « Quels projets publics mentionnent Python ? » retrouve Notebook-to-Kedro et Financial-MDL. Les 15 autres tours historiques gardent leur réponse initiale. Vérification séparée dans [retrieval.test.ts](retrieval.test.ts).
- **Interruption.** Le texte saisi disparaissait si la génération était interrompue. Le bouton le remet maintenant dans le champ pour correction ou nouvel envoi. L’effacement de la conversation vide toujours le champ.
- **Matching dégradé.** En cas de panne du modèle et de passage filtré dans la même offre, le second avertissement masquait le premier. Les deux messages sont conservés.

Le détail des correspondances est dense sur mobile. Les sources et explications s’allongent avec le nombre d’exigences. L’affichage séparé de la synthèse permet de limiter la lecture. Le texte en plusieurs langues et les noms techniques restent à examiner avec le propriétaire. L’annulation, les erreurs, les suggestions et les contrôles clavier sont testés dans [le parcours Chromium](../browser.mjs).

### Six points à valider par le propriétaire

- [ ] Relire la présentation, les quatre cartes et les deux CV.
- [ ] Poser une question, interrompre l’attente, ajuster la question, puis effacer la conversation.
- [ ] Examiner les sources Python, enchaîner TensorFlow et PyTorch et vérifier une abstention.
- [ ] Contrôler les deux accords distincts pour le scan et le texte envoyé à l’IA.
- [ ] Corriger une compétence et distinguer niveau actuel, potentiel et absence de preuve.
- [ ] Répéter en anglais, au clavier, sur mobile et au zoom de 200 %.

Les vérifications automatiques et la revue IA ne constituent pas une validation humaine. P3.5.C/D demeure `HUMAN_EVALUATION_PENDING`. La PR #19 reste indépendante.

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

La [configuration](protocol.json), le [lot synthétique FR/EN](reserved.json), les identifiants de sources, le moteur compilé avec la correction et les contrôles sont [figés par empreintes](freeze.sha256). Les annotations sont produites par IA. Aucun retour de recruteur n’est simulé. Le lot réservé comprend 12 paires de questions ou suivis et 6 paires d’offres. Le [lot historique](../cases.json) reste distinct et inchangé. Le premier passage de contrôle a révélé un décalage d’une colonne dans la lecture du parent des suivis historiques. Les essais concernés ont été écartés et rejoués. Seul le lecteur de ce champ a été corrigé. Aucun réglage du retrieval, des instructions, des labels ou du barème sur les erreurs réservées.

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
