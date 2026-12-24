# P4.5.A · Qualification locale

**READY_WITH_RESERVES** pour préparer un pilote privé. P4.5.B reste soumise à validation. Aucun test sur un VPS, aucune migration, aucune action DNS. Le seul site public reste P4.0.

## Recherche FR/EN

Référence `1a50169`, fonction `localAnswer` inchangée. Les 264 entrées bilingues, les 34 sources et les témoignages restent identiques. Les six questions ont déjà leurs preuves dans le catalogue. Aucune lacune factuelle ou dépendance à un tour précédent dans ces six cas.

| Échec initial | Diagnostic et correction |
| --- | --- |
| Lycée ATS, FR et EN | Les mots prépa et preparation comptaient comme des termes manquants. Normaliser les variantes de formation et conserver l’entité ATS retrouve la fiche qui cite le lycée Robert Doisneau. |
| Employeur de l’apprenti, EN | Le filtre employeur exige tous les termes. Apprentice et ses variantes renvoient à apprenticeship, puis à l’expérience chez Direct Assurance. |
| Projets Python, FR | Langage restait un terme obligatoire après la flexion de mentionner. Les tournures de présentation et le nom générique du langage sont neutralisés dans le domaine des projets. Les deux fiches documentées reviennent. |
| Vision de la réussite, FR et EN | Le routage personnel reconnaissait définition et philosophie. Les synonymes de point de vue activent désormais les trois passages validés sur les objectifs, la dimension individuelle et les valeurs. |

Les règles réutilisent les filtres éditoriaux. Une référence à une école sans antécédent unique ne doit pas produire une liste très large. Les suivis de niveaux restent limités au contexte de compétence. Aucun résultat n’est fourni par Qwen.

| Jeu et moteur | Couverture | Rappel | Fidélité | Citations | Refus justifiés / attendus | Refus injustifiés | Tours exacts | p50 / p95 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Historique avant | 10/10 | 12/12 | 12/12 | 12/12 | 6/6 | 0 | 16/16 | 0,050 / 0,295 |
| Historique après | 10/10 | 12/12 | 12/12 | 12/12 | 6/6 | 0 | 16/16 | 0,041 / 0,481 |
| Diagnostic avant | 10/16 | 11/22 | 11/11 | 11/11 | 8/8 | 6 | 18/24 | 0,039 / 0,368 |
| Diagnostic après | 16/16 | 22/22 | 22/22 | 22/22 | 8/8 | 0 | 24/24 | 0,043 / 0,114 |
| Série A avant | 20/32 | 21/38 | 25/25 | 25/25 | 14/16 | 12 | 34/48 | 0,035 / 0,066 |
| Série A après réglages | 32/32 | 38/38 | 38/38 | 38/38 | 16/16 | 0 | 48/48 | 0,048 / 0,119 |
| Contrôle B avant | 23/28 | 23/32 | 23/23 | 23/23 | 14/14 | 5 | 37/42 | 0,038 / 0,070 |
| Contrôle B après | 28/28 | 32/32 | 32/32 | 32/32 | 14/14 | 0 | 42/42 | 0,047 / 0,113 |

Série A gelée en `c26da05` avant réglages. Premier passage corrigé à **28/32 (87,5 %)** et 42/48 exacts. Quatre refus injustifiés subsistaient (diplôme FR, génie civil FR/EN et autoévaluation Azure FR) et deux réponses ambiguës sur l’école. Cette série a ensuite servi au diagnostic. Le contrôle B de 42 tours a été annoté et gelé avec le moteur final en `d40a723`, avant son exécution. Aucun réglage sur B. Les cinq refus initiaux de B portaient sur formation FR, apprentissage et réussite FR/EN. Les deux séries sont synthétiques, créées et évaluées par IA sur des sujets connus. **Aucune validation humaine indépendante.**

Couverture = tours répondables avec au moins un passage. Rappel micro = concepts attendus retrouvés. Fidélité = égalité avec le contenu ou résumé approuvé et citations = concordance de langue, identifiant de source, statut et extrait. Un passage fidèle peut être hors sujet. Le contrôle exact exige les concepts sans ajout et les fragments factuels annotés lorsque disponibles. Latence du moteur chaud, dix appels par question, contexte précalculé, hors HTTP et chargement. Les faibles écarts de temps restent sensibles au bruit. Relancer depuis la racine avec `sha256sum -c platform/vps/freeze.sha256 && node platform/vps/evaluate.mjs`.

## PC sous WSL2, uniquement sur CPU

Core Ultra 9 275HX, six processeurs logiques, quota 600 %, 12 Gio, swap du groupe interdit. PostgreSQL natif 16, llama.cpp b13642 existant, déchargement GPU désactivé, quatre threads, un emplacement, contexte 4096. Un seul Qwen2.5 7B Q4_K_M. Les valeurs sont des observations locales, sans estimation du débit sur CPU mutualisé. Le binaire Docker CPU, ses plafonds par service et les performances réelles du VPS sont **NON_VERIFIEE**.

| Essai | Mesure |
| --- | --- |
| Démarrage | Premier lancement du processus modèle 31,65 s, API 2,24 s. Deuxième série 6,23 s et 0,59 s. Redémarrage à chaud du modèle 6,14 s. Hors vérification des empreintes. Cache disque non vidé, vrai démarrage après extinction NON_VERIFIEE. |
| Recherche via HTTP | 20 questions déterministes, médiane 114,5 ms, p95 142 ms |
| Matching assisté | Premier appel 12,19 s, suivant 13,63 s, une proposition à confirmer. Premier essai distinct 11,71 puis 12,53 s. |
| Deux requêtes | Chat 116 ms, matching 14,32 s, 4,09 cœurs moyens |
| Cinq requêtes mixtes | Profil 69 ms, chat 140 et 191 ms, OCR 359 ms, matching 14,96 s, 4,10 cœurs moyens |
| Cinq matchings | Une inférence 14,25 s, quatre replis 421 à 423 ms, 4,16 cœurs moyens |
| Annulation | Profil pendant le traitement 17 ms. Après déconnexion le premier essai restait occupé. Avec écoute ASGI, la demande suivante obtient une suggestion en 22,25 s. Arrêt instantané du calcul interne NON_VERIFIEE. |
| Délai et panne IA | Limite forcée à 50 ms, repli en 272 ms. Modèle arrêté, matching 198 ms, chat 101 ms, OCR 235 ms. Après relance, suggestion en 16,01 s. |
| Panne PostgreSQL | Page statique HTTP 200, chat 503 en 166 ms, puis 200 en 288 ms après relance sans réimport. Sauvegarde personnalisée restaurée dans une base distincte, 267 entrées identiques par empreinte. |
| Import Chromium FR / EN | TXT 44 / 28 ms, PDF natif 202 / 124 ms, scan 587 / 435 ms, mixte 624 / 659 ms. De la sélection au texte, clic OCR automatisé inclus, hors génération des fichiers et enrichissement. |
| Ressources | Pic PSS observé 8 190 Mio, 8 210 Mio au premier essai. Pic échantillonné 5,18 cœurs. Aucun OOM ni swap du groupe. Les 3 995 Mio facturés au cgroup au second essai ne couvrent pas toutes les pages déjà en cache. |
| Pression ciblée sur l’API | 12 offres de 30 000 caractères, 1,5 CPU, maximum 1 280 Mio. Seuil souple 256 Mio, six 200 et six 429 en 1,28 s, pic 161 Mio, 13 périodes bridées. Seuil artificiel 128 Mio, six 504 et six 429 en 6,03 s, 1 316 événements de pression. Profil 200 après chaque lot, aucun OOM. |

Les séries ne constituent pas un test d’endurance. Les pics incluent les processus du banc, Chromium compris. Les délais de l’IA justifient le maintien des règles par défaut. Ne pas augmenter la concurrence sans autre mesure.

## Reproduction et réserves

- Dans la configuration WSL décrite dans [le démarrage local](../README.md), arrêter le MVP, puis lancer `bash platform/vps/bench.sh`. Le script arrête temporairement la base native dédiée. Il demande systemd utilisateur, PostgreSQL local, Playwright, axe et les poids existants. Redémarrer avec `platform/run.sh`.
- Pour la pression API, depuis la racine avec PostgreSQL natif déjà démarré, utiliser le bloc ci-dessous. Il simule une dégradation sans chercher à épuiser la mémoire Windows.

```bash
export P4_DB=native P4_QUALIFY=1 P4_CPU_PILOT=1 P4_MODEL=off PYTHONPATH=$PWD/platform
. platform/local.sh
for m in 256 128; do
  systemd-run --user --scope -p CPUQuota=150% -p MemoryHigh=${m}M -p MemoryMax=1280M -p MemorySwapMax=0 python platform/vps/pressure.py
done
```

- npm ci hors ligne, 191 tests Vitest, 12 tests API historiques et deux tests du pilote, TypeScript strict et deux builds conformes. Deux TXT et dix PDF synthétiques, navigation clavier, zoom, vue mobile, contrôle du matching et de la confirmation des propositions. Chromium FR/EN sans erreur, requête externe ni violation axe observée. GPU relancé en 2,35 s pour le modèle, API accessible depuis Windows et WSL.
- Les cinq fichiers publics sont identiques octet pour octet à GitHub Pages, CV compris. `python3 platform/vps/audit.py` a comparé les deux sorties web aux identifiants, contenus et résumés des 94 passages personnels. Aucun marqueur détecté. Ce contrôle ne retire rien de l’historique Git public.
- Windows est passé d’environ 20,6 Gio disponibles à moins de 0,6 Gio malgré 904 Gio virtuels annoncés dans WSL. Cause non établie. Docker Desktop répond côté Windows. Le montage Ubuntu échoue sur le socket d’intégration manquant et la CLI Linux a subi une erreur de bus. Les deux configurations Compose sont valides via la CLI Windows. Caddy isolé sans réseau a refusé la requête anonyme (401), puis tenté le proxy après authentification (502 attendu sans API). Aide et options de l’image CPU vérifiées. **NON_VERIFIEE** pour la construction des images applicatives, le démarrage combiné, les permissions et la persistance des volumes Docker, la restauration conteneurisée et le TLS réel. Ne pas tenter de build lourd avant de rétablir une marge physique suffisante.
- Le gel P4.4.2 inclut le code de l’époque. Pour rejouer tout l’ancien protocole, utiliser `1a50169`. Les fichiers de questions historiques et le moteur de matching restent inchangés.
