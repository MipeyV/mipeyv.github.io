# P4.1 à P4.5.A · Portfolio local

[Pilote CPU privé OVHcloud](vps/README.md) · [Mesures et réserves](vps/RESULTS.md). La configuration VPS reste distincte du démarrage GPU local.

Branche de revue issue de P4.0 (`5df0de0`). Ouvrir [le portfolio local](http://127.0.0.1:8765/). Le build public reste séparé. La PR #19 reste en attente d’évaluation humaine indépendante.

Pour P4.4.1 et P4.4.2, consulter [la revue locale, la comparaison et les réserves](review/README.md) et [les mesures](review/METRICS.md). Les documents P4.1 à P4.4 sont conservés comme référence historique.

## Démarrer dans WSL2

Depuis la racine du dépôt, avec Node 24, Python 3.12 et venv, OpenSSL, curl, Docker Compose et Tesseract avec les langues fra et eng disponibles.

```bash
./platform/run.sh
./platform/run.sh status
./platform/run.sh stop
```

Le script installe les dépendances manquantes, compile le front et le moteur, démarre PostgreSQL 16, puis llama.cpp et FastAPI. Les installations initiales peuvent nécessiter le réseau. Le fonctionnement courant utilise la boucle locale. Si Docker Desktop est arrêté, le réglage `P4_DB=native` dans `platform/.env` permet de démarrer avec les exécutables PostgreSQL 16 locaux. Arrêter la pile avant de changer de base. Le script détecte également les outils des expériences précédentes dans le cache WSL. Pour changer de configuration, arrêter l’application, copier `platform/.env.example` dans `platform/.env`, modifier les valeurs puis redémarrer.

| Variable | Choix |
| --- | --- |
| P4_DB | `compose` par défaut, ou `native` avec initdb et pg_ctl 16 disponibles |
| P4_MODEL | `small` pour 1,5B, `medium` pour Qwen3 4B, `large` pour 7B (défaut), `off` pour les règles seules |
| P4_DEVICE | `cpu` par défaut, ou `gpu` avec CUDA |
| P4_THREADS | 4 par défaut |

### Modèles facultatifs

Les [références, révisions et SHA-256](../experiments/p34r1/config.json) sont ceux de P3.4.R1. Les cartes officielles de [Qwen 2.5 1,5B](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF) et [Qwen 2.5 7B](https://huggingface.co/Qwen/Qwen2.5-7B-Instruct-GGUF) indiquent Apache 2.0. Utiliser uniquement les fichiers Q4_K_M référencés. Le serveur [llama.cpp b13642](https://github.com/ggml-org/llama.cpp/releases/tag/b13642) utilise les archives Ubuntu CUDA 12.8 épinglées. La machine testée possède déjà ces ressources.

- Placer le GGUF 1,5B dans `~/.cache/portfolio-p33/models/`, les deux fragments 7B dans `~/.cache/portfolio-p34/models/`.
- Garder les deux archives dans `~/.cache/portfolio-p34/runtime/` et les extraire sur place, avec les répertoires `llama-b13642` et `cudart-llama-b13642-bin-ubuntu-cuda-12.8-x64`.
- Vérifier les deux jeux avec `.venv/bin/python platform/model.py verify`. Au démarrage, seuls le jeu choisi et les archives sont vérifiés. Si le modèle manque, le site garde les réponses déterministes.

Le modèle intermédiaire utilise [le GGUF Unsloth Q4_K_M](https://huggingface.co/unsloth/Qwen3-4B-Instruct-2507-GGUF/blob/a06e946bb6b655725eafa393f4a9745d460374c9/Qwen3-4B-Instruct-2507-Q4_K_M.gguf). Le placer dans `~/.cache/portfolio-p442/models/` si nécessaire. Au démarrage, `P4_MODEL=medium` vérifie sa [taille et son empreinte](review/medium.json). Le modèle n’est jamais téléchargé par le site.

## Fonctionnement

- React réutilise le portfolio, les deux CV et les quatre cartes P4.0. Le site local et le moteur Node disposent de sorties Vite séparées sous `.runtime`. Aucun artefact local dans `dist`.
- FastAPI sert le site et `GET /api/health`, `GET /api/profile`, `POST /api/search`, `/api/chat`, `/api/match` et `/api/ocr`. Le moteur TypeScript échange du JSON sur les flux standard. Aucun service Node persistant.
- L’import transactionnel remplace uniquement la table dédiée `p4_kb`. Il conserve les objets approuvés complets et les sources. La recherche lexicale ajoute la normalisation P4.5.A à P3.2.1 et le routage éditorial P3.5.A/B en mémoire. L’API vérifie les passages retenus contre PostgreSQL avant restitution. La recherche et le chat appliquent les mêmes restrictions. Les cinq dernières questions de même langue permettent de reconstruire le contexte sans accepter de références imposées par un client.
- Le chat utilise le moteur documentaire par défaut. Le modèle intervient sur demande pour le matching. Dans les anciens essais de génération, Qwen produit un paragraphe d’ouverture et sa référence en JSON. Le contrôle accepte une restitution intégrale du texte validé, éventuellement avec une courte amorce neutre. Il enlève la question si elle est répétée. Les autres passages sont restitués directement. La citation originale reste consultable, y compris lorsque le texte éditorial est à la troisième personne. Une réponse invalide ou un modèle absent déclenche le repli. Sans passage pertinent, le système s’abstient.
- Le navigateur traite les TXT UTF-8 et le texte natif des PDF. Les pages sans texte déclenchent une demande d’accord avant l’envoi de leur rendu PNG à OpenCV et Tesseract. Le PDF reste dans le navigateur. L’option IA demande un accord séparé pour le texte. Le modèle classe jusqu’à six extraits non reconnus de 240 caractères au plus. Les propositions restent à confirmer. Les corrections, preuves, niveaux et rapprochements sont calculés dans le navigateur avec le moteur historique. Les compétences transversales repérées hors référentiel sont des sujets d’entretien sans score.
- Le niveau relatif est plafonné à 100 % et reste absent si un terme manque. Le potentiel reprend la relation étayée la plus forte du référentiel. Une durée demandée reste à vérifier. Aucun score d’embauche.

## Confidentialité et restauration

PostgreSQL écoute sur 127.0.0.1 au port 15437 via Compose, ou sur socket privé en mode natif. llama.cpp écoute sur 127.0.0.1 au port 11437, sans interface web ni cache persistant, avec une clé locale éphémère au démarrage normal. Ne pas exposer ces services à un réseau. Aucune télémétrie, aucun formulaire activé. Les liens externes s’ouvrent à la demande. Seule la langue est enregistrée par le navigateur.

Les documents, questions et sorties du modèle transitent en mémoire. L’application n’écrit ni historique ni contenu soumis dans ses logs. Les fichiers de configuration et secrets locaux restent ignorés par Git. Deux opérations API simultanées, 35 secondes par requête, 25 secondes pour le modèle, 12 pour Tesseract. Limites de 400 caractères par question, 30 000 par offre, 10 Mo et 30 pages par fichier, 5 Mio et 5 millions de pixels par image OCR. Le filtrage des instructions dans une offre reste heuristique.

En cas d’erreur, arrêter puis relancer le script. PostgreSQL conserve son volume et la base approuvée est reconstruite depuis le dépôt au démarrage. Pour restaurer une sauvegarde sur une base isolée, suivre le guide du pilote. Conserver le fichier local de mot de passe avec le volume. Ne jamais déposer de documents utilisateurs dans le dépôt.

## Contrôles

```bash
npm ci
npm test
npm run build
./platform/run.sh
( . platform/local.sh && pytest -q platform/test_api.py platform/test_pilot.py )
npm install --prefix platform/.runtime playwright@1.66.1 axe-core@4.10.3
platform/.runtime/node_modules/.bin/playwright install chromium
node platform/browser.mjs
./platform/run.sh stop
./platform/qualify.sh
```

Les captures sont dans `platform/.runtime/captures`. La qualification demande systemd utilisateur avec contrôleurs CPU et mémoire, taskset, PostgreSQL natif 16, nvidia-smi, les deux modèles et une carte CUDA. Elle remplace les mesures de `platform/results`. Les [résultats et limites](RESULTS.md) distinguent les suggestions du modèle, la réponse contrôlée et la validation humaine qui reste à faire.
