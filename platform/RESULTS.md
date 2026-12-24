# Qualification locale P4.1 à P4.4

## Périmètre

Les [cas FR/EN](cases.json) annotés par IA ont été figés [par SHA-256](cases.sha256) avant les mesures. Ce petit échantillon reprend des formulations ou intentions des essais antérieurs et des exemples synthétiques. Il ne constitue pas une validation indépendante. P3.5.C/D reste `HUMAN_EVALUATION_PENDING`.

- 183 tests historiques et 5 nouveaux tests Vitest réussis, build public et compilation locale réussis. Les deux CV, la page HTML, le CSS et le JavaScript servis par GitHub Pages sont identiques au build de `5df0de0`.
- 12 tests Python réussis, dont réimport et reconnexion PostgreSQL, contrôles d’origine et de taille, contenu invalide, panne de base, citations, historique, génération simulée invalide et modèle indisponible sur les 16 questions.
- Chromium en FR et EN, 320, 390, 720 et 1440 px, clavier, annulation, changement de langue, rechargement et essai CSS à 200 % sur les résultats. Aucune violation axe détectée sur les vues contrôlées WCAG A/AA 2.0 et 2.1. La revue visuelle et le test avec technologies d’assistance restent à faire.
- Deux TXT et six PDF synthétiques, natif, scanné et mixte dans chaque langue. Le texte attendu a été retrouvé dans les six PDF. Les quatre pages image ont été traitées après accord. Les deux pages de texte des fichiers mixtes ont été préservées. Aucun appel réseau hors origine locale dans ces parcours. La détection repose sur l’absence de texte. Une page avec un simple numéro et une image, une photo inclinée ou une mise en page complexe peuvent nécessiter une transcription manuelle.

## Protocole

WSL2, Core Ultra 9 275HX, 24 processeurs logiques, 15,3 Gio de RAM, NVIDIA GeForce RTX 5070 Ti Laptop GPU de 12 227 Mio. Empreintes conformes pour les deux archives b13642 et les trois fichiers de poids Q4_K_M. Occupation des poids de 1 117 320 736 octets pour le 1,5B et 4 683 073 632 pour le 7B. Le runtime partagé avec ses archives occupe environ 1,9 Gio, le venv 324 Mio et le site compilé 3,7 Mio.

Les [mesures](results/) incluent une API ASGI dans le processus de test, PostgreSQL 16 natif, Node et llama.cpp dans un même groupe systemd. Le navigateur, le réseau HTTP vers FastAPI, Docker Desktop et l’OCR ne sont pas inclus dans les chronos du chat. CPU limités par affinité et quota, swap du groupe désactivé. Les profils 4, 6 et 8 CPU ont respectivement des plafonds de 8, 12 et 24 Gio. La RAM disponible sous WSL reste inférieure à 24 Gio. Le GPU garde quatre CPU. Chaque mode reprend les mêmes questions et les mêmes paramètres, température nulle, graine 42, deux emplacements de 4096 tokens.

Le chargement mesure le démarrage du serveur de modèle après contrôle des fichiers, sans purge du cache disque. La première réponse suit le chargement. Les médianes et p95 portent sur neuf requêtes avec passages, repli inclus, hors abstentions. Le premier token est mesuré depuis l’appel au modèle. L’affichage attend la validation complète. La paire mesure le délai total de deux requêtes simultanées FR/EN. Un seul passage par configuration, donc p95 fragile.

La RAM indique le maximum échantillonné de `memory.current`, sensible à l’attribution des pages de cache entre groupes. La VRAM représente la variation du total de la carte. La mémoire résidente observée du processus 7B seul a atteint environ 8 Gio sur 4 CPU, malgré une charge de groupe plus faible. Ne pas déduire une garantie de capacité des seuls chiffres du groupe.

## Mesures

Les temps sont en secondes. La dernière colonne indique la VRAM supplémentaire en Mio.

| Modèle | Chargement | Première | Chaud médiane / p95 | Premier token médian | Tokens/s médian | Paire | RAM groupe Mio | VRAM |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Règles CPU 4 | 0 | 0,11 | 0,08 / 0,11 | — | — | 0,09 | 116 | 0 |
| 1,5B CPU 4 | 1,63 | 2,13 | 3,06 / 4,52 | 0,51 | 22,4 | 3,74 | 1188 | 0 |
| 1,5B CPU 6 | 4,31 | 1,85 | 2,56 / 3,33 | 0,46 | 27,9 | 3,26 | 3210 | 0 |
| 1,5B CPU 8 | 1,32 | 1,69 | 2,37 / 3,17 | 0,42 | 30,6 | 3,44 | 1805 | 0 |
| 7B CPU 4 | 5,18 | 15,43 | 14,92 / 17,87 | 2,73 | 5,0 | 21,91 | 3946 | 0 |
| 7B CPU 6 | 3,98 | 11,06 | 10,07 / 15,05 | 1,84 | 7,4 | 17,22 | 4021 | 0 |
| 7B CPU 8 | 5,81 | 10,65 | 8,97 / 11,53 | 1,68 | 8,1 | 15,09 | 5164 | 0 |
| 1,5B GPU | 1,11 | 0,42 | 0,47 / 0,67 | 0,05 | 159,6 | 0,68 | 1327 | 1407 |
| 7B GPU | 1,93 | 1,94 | 1,23 / 1,95 | 0,09 | 54,8 | 2,03 | 1365 | 4937 |

## Qualité et décision

Les trois approches obtiennent les concepts attendus sur 15 des 16 questions. Six abstentions étaient attendues. La septième est une erreur de recherche sur « Quels projets publics mentionnent Python ? ». Les deux projets sont trouvés en anglais. Au total, 10 concepts attendus sur 12 sont retrouvés. Les 10 citations correspondent aux passages en base. La parité avec le mode sans modèle est vérifiée sur les 16 cas en simulant une panne.

| Modèle | Référence brute attendue | Premier paragraphe brut identique | Repli après contrôle |
| --- | ---: | ---: | ---: |
| 1,5B CPU | 9/9 | 4/9 | 3/9 |
| 1,5B GPU | 9/9 | 4/9 | 4/9 |
| 7B CPU ou GPU | 9/9 | 8/9 | 1/9 |

Ces indicateurs mesurent la restitution sous contrainte. Le contrôle autorise parfois la suppression d’une question répétée. L’identité textuelle ne mesure ni la fluidité ni toute la justesse sémantique. Les deux appels simultanés ont abouti pour chaque configuration, avec deux replis pour le petit modèle et deux générations acceptées pour le grand.

Sur 10 offres et 14 compétences attendues, les règles retrouvent 8 compétences sans faux positif. En ajoutant toutes les propositions avant correction humaine, le 1,5B retrouve 10 compétences avec 3 faux positifs, le 7B retrouve les 14 sans faux positif observé. Les deux modèles proposent de corriger « Pyth0n ». Le petit modèle interprète mal les paraphrases. Les deux lignes d’injection sont écartées. Aucune proposition IA ne change un niveau automatiquement.

**Choix local** — Qwen 7B sur GPU pour la fidélité des suggestions et la latence. Pour un futur essai CPU économique, commencer avec le 1,5B sur 6 vCPU et 12 Gio, avec validation explicite des suggestions et repli déterministe. Le 7B sur CPU dépasse la cible de quelques secondes même avec huit processeurs logiques. La comparaison locale ne qualifie aucun VPS partagé. Aucun serveur loué. La pile utilise le moteur lexical historique. Aucun index vectoriel ni orchestrateur supplémentaire. Le contact reste celui de P4.0 et les statistiques externes sont désactivées.
