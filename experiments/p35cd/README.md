# P3.5.C/D · Évaluation privée et diagnostic recruteur

**HUMAN_EVALUATION_PENDING** · 0 participant, 0 question humaine, aucune note indépendante. Version A figée à `ad186fe69c08b7d5f89a6d79173ef92f33551175`. Les fichiers de ce dossier ne sont pas importés par le site. Les expériences antérieures restent intactes.

## Collecte

1. Inviter individuellement 3 à 5 personnes de confiance, si possible recrutement, ingénierie et hors technique. Viser 20 à 40 tours au total sans imposer de quota. Envoyer la partie appropriée de [l’invitation](invitation.txt) avec la seule [fiche bilingue](participant.html) à ouvrir localement. Garder le protocole, les exemples techniques et le catalogue hors de leur vue avant la découverte libre.
2. Laisser explorer sans aide ni questions préparées. Les suggestions visibles du site sont identifiées à part. La personne recopie chaque tour, y compris les refus, précise le contexte et note la pertinence et la clarté. Après la découverte, elle renseigne les neuf étapes du parcours et six appréciations de 1 à 5. Les valeurs vides sont exclues des notes. Recueillir les commentaires libres, notamment sur la première hésitation.
3. Chaque personne télécharge volontairement son JSON et le remet en privé. Aucun envoi depuis la fiche, aucune collecte sur le site. Vérifier manuellement la suppression de noms, coordonnées, employeurs privés, offres et détails identifiants avant analyse. Conserver les mots exacts hors occultations. Un export par personne, renommé P01.json, P02.json, etc. Stocker hors dépôt dans un dossier privé. Ne jamais joindre les exports, les revues ou les clés à une PR. Le consentement couvre uniquement l’analyse locale. Toute publication demanderait anonymisation et accord distincts.
4. Si la personne n’a pas utilisé l’assistant, son bilan reste exploitable. Le script ne peut pas authentifier l’origine des contributions. Vérifier leur provenance, ne jamais inclure les essais, textes générés ou suggestions dans les questions naturelles.

Depuis la racine avec Node 24, après `npm ci`, utiliser un dossier neuf par campagne.

```sh
D="$HOME/portfolio-retours-prives"
mkdir -m 700 -p "$D"
# Placer les exports nettoyés dans ce dossier.
node experiments/p35cd/local.mjs prepare "$D"
```

Sans export, la commande indique le statut en attente. Sinon, `ux.json` contient les distributions par étape (facile, difficile, bloqué) et critère (1 à 5), avec effectifs. Les verbatims restent dans `collection.json`. Le catalogue local associe passages, concepts et sources.

## Annotation et évaluation

Avant tout réglage sur données humaines, compléter `collection.json` en conservant l’ordre des tours. Attribuer une session entière à `split` dev ou eval. Regrouper les reformulations, équivalents traduits et questions liées avec le même `group`, même entre participants. Contrôler ce regroupement manuellement. Le script bloque les sessions, groupes ou doublons normalisés à cheval sur deux lots. Si le volume est insuffisant, conserver un unique lot exploratoire dev sans prétendre à une validation réservée.

Pour chaque question naturelle, renseigner `followup` (booléen), `kind` (answer si réponse documentée et autorisée, abstain sinon), `expected` (liste de concept_id), `sources` (source_id uniques dans la langue du site), `restricted` (true uniquement sur demande personnelle explicite documentée), `annotationBy` (independent, owner ou AI). Deux listes vides pour un refus. Conserver séparément le contrôle factuel du propriétaire dans `ownerFactCheck`. Les suggestions et autres tours sont rejoués pour leur contexte, exclus des scores. Signaler toute divergence entre la réponse observée et A avant interprétation.

```sh
node experiments/p35cd/local.mjs freeze "$D"
node experiments/p35cd/local.mjs run "$D" dev
# Exécuter uniquement si un lot réservé existe, après arrêt des réglages.
node experiments/p35cd/local.mjs run "$D" eval
# Après la revue privée de chaque lot disponible
node experiments/p35cd/local.mjs score "$D" dev
node experiments/p35cd/local.mjs score "$D" eval
```

Le gel enregistre les empreintes des données et des scripts. Les fichiers de sortie ne sont jamais écrasés. Pour une nouvelle configuration, réutiliser les données figées à l’identique dans un dossier séparé et vérifier la même empreinte avant comparaison. Ne pas réutiliser un lot déjà consulté comme inédit.

Confier uniquement le fichier *-review.json mélangé à une personne indépendante autorisée à voir les questions désidentifiées. Garder *-key.json à part. Chaque réponse inclut son historique, les sources et les extraits. Inscrire `by` (independent, owner, AI) et, en booléens ou null si non évaluable, `accurate` (faits justes ou refus justifié), `complete` (toutes les demandes couvertes), `faithful` (pas d’ajout ni renforcement du statut des affirmations), `citations` (passages pertinents et attribution correcte), `followup` (contexte respecté). Ajouter un commentaire et une cause principale `error` parmi les codes ci-dessous. Le score indépendant exclut les avis du propriétaire et de l’IA, distingue critères éligibles et réellement notés. Le masquage de l’identité A/B ne garantit pas que les réponses soient méconnaissables.

## Comparaison technique sur données synthétiques

**INSUFFICIENT_EVIDENCE**. B réessaie certaines abstentions sur des formulations de projets, de preuves MLOps et d’autoévaluation. Les deux moteurs utilisent la même base et les mêmes contrôles éditoriaux. Chaque système conserve son propre contexte. Les cas historiques ont déjà été examinés pour diagnostiquer les erreurs. Leurs lots sont réunis ici exclusivement pour une régression, sans nouvelle mesure indépendante.

| P3.4.R1, 56 tours IA | A | B |
|---|---:|---:|
| Réponses sur tours répondables | 22/40 | 34/40 |
| Précision des passages | 29/43 | 45/59 |
| Rappel des passages | 29/60 | 45/60 |
| Recall@5 moyen | 20/40 | 32/40 |
| MRR | 0,50 (40) | 0,80 (40) |
| Ensemble de concepts exact | 17/40 | 29/40 |
| Tous les concepts attendus présents | 20/40 | 32/40 |
| Motifs factuels historiques retrouvés | 41/88 | 69/88 |
| Tours avec tous les motifs | 20/40 | 32/40 |
| Citations structurellement valides | 43/43 | 59/59 |
| Refus justifiés / refus erronés | 16/16 et 18/40 | 16/16 et 6/40 |
| Suivis répondables avec ensemble exact | 4/6 | 6/6 |
| Médiane / p95 moteur en ms, 1 120 appels chacun | 0,053 / 0,133 | 0,060 / 0,163 |

Sur les 70 tours IA de P3.5.A/B, chaque système conserve 56/56 réponses, 14/14 refus corrects, 54/54 ensembles exacts annotés dont 2/2 suivis, 122/122 passages pertinents sur les tours annotés, 124/124 citations valides et 0/70 restitution restreinte inattendue. Deux tours de retour au moteur historique sans concepts annotés sont exclus du classement. MRR et Recall@5 de 1 sur 54 tours. Médiane/p95 sur 1 400 appels par système, A 0,018/0,058 ms, B 0,018/0,042 ms.

Les passages mesurés sont ceux sélectionnés pour la réponse. Précision et rappel sont agrégés par passage. Recall@5 et rang réciproque sont moyennés par question répondable annotée, avec zéro en cas d’échec. Les sorties métriques indiquent somme, dénominateur, ratio ou null. Latence de 20 répétitions par tour, index prêt, hors rendu et réseau. L’intégrité compare extrait, langue, source, URL et localisateur approuvés. Les motifs lexicaux et les identifiants ne garantissent ni exactitude sémantique ni fidélité de la reformulation. Ces jugements humains restent en attente.

### Diagnostic des écarts

- `absent` et `legitimate` — salaires, durée nécessaire pour apprendre, dimensions non renseignées et attributs privés ne doivent pas être inférés. Les 16 refus R1 incluent également ambiguïtés et injections.
- `phrasing` — B récupère d01 FR, d02 FR/EN, d04 FR, e03 et e05 FR/EN, e06 FR et e07 EN. Les expressions encadrant le sujet empêchaient le rapprochement. Règles étroites, risque de suradaptation élevé.
- `context` — les deux suivis e04 retrouvent le projet grâce à la réponse précédente e03. Pas d’élargissement du contexte privé.
- `missed` — les six abstentions restantes concernent d07 et e02 FR/EN, e08 EN et e12 FR. Aspiration à progresser, activités de l’alternance, preuves expérimentales et déclarations de compétences sont pourtant documentées.
- `intent` — e01 FR/EN renvoie des témoignages de parcours alors que les annotations historiques attendent trois entrées de formation. Le référentiel précède les témoignages. e06 EN, e08 FR et e09 FR contiennent aussi des passages superflus.
- `incomplete`, `rendering`, `citation` — aucun motif manquant sur les 20 et 32 tours dont tous les concepts sont retrouvés, aucune citation structurellement invalide. Les éventuelles omissions de sens restent à examiner humainement.

## Parcours et performances

**HUMAN_EVALUATION_PENDING**. Le contrôle automatisé couvre accueil, profil, expériences, compétences, assistant, saisie, source dépliée au clavier, comparaison fictive, CV et liens de contact. L’accès à l’assistant prend 18 tabulations depuis le haut en FR et EN. La visibilité des contours a été vérifiée sur ce trajet. Le focus rejoint le champ, le passage cité et le titre des résultats. Les trois compétences du scénario ont des libellés de statut et de valeur indépendants de la couleur. La compréhension, la confiance et la facilité réelle de contact restent à noter. Aucun message envoyé.

Chromium 161, FR et EN, 1440 et 390 px, 640 px CSS pour simuler un zoom navigateur à 200 % depuis 1280 px, puis texte à 200 % en 640 et 390 px. Aucun débordement constaté sur 10/10 configurations, sources ouvertes et matching actif. Axe 4.10.3, quatre scans WCAG A/AA sur ordinateur et mobile, aucun défaut de contraste signalé. Chacun relève huit `aria-label` interdits sur des jauges sans valeur. [Aperçu isolé](preview.mjs) — masquer uniquement la piste vide aux technologies d’assistance, garder le texte et les vrais compteurs nommés. Zéro violation détectée sur les quatre scans de l’aperçu. Ces contrôles ne remplacent ni lecteur d’écran ni test utilisateur. Proposer ce correctif seul à validation.

**KEEP_CURRENT_BUILD**. Tailles en octets, gzip Node 24 à réglage par défaut. Vite estime séparément le JS à 139,70 kB gzip et signale le dépassement de 500 kB bruts. Aucun changement de seuil.

| Ressource | Brut | Gzip |
|---|---:|---:|
| HTML | 610 | 373 |
| CSS | 30 011 | 6 710 |
| JS principal | 521 578 | 138 505 |
| Total initial, 3 requêtes | 552 199 | 145 588 |
| PDF.js à la demande | 443 875 | 132 494 |
| Worker à la demande | 1 271 915 | 380 093 |
| CV FR sur action | 869 786 | 830 732 |
| CV EN sur action | 875 543 | 832 974 |

Longueurs de modules indiquées par Rolldown avant minification finale, non additives avec le poids réseau. React et ordonnanceur 562 871, JSON documentaire 122 347, témoignages 57 576, moteur documentaire 42 032, explorateur 26 003, opportunités 121 095, reste 33 934. Aucun chargement de PDF.js à l’ouverture, au matching ou à l’import TXT. Les deux modules PDF arrivent uniquement après sélection du PDF. Différer l’assistant imposerait de gérer l’attente sur les ancres et le premier focus. Aucun gain de parcours établi pour ce découpage.

| Médiane / p95 en ms, 20 pages par version | Actuelle | Aperçu compact + ARIA |
|---|---:|---:|
| Navigation → accueil assistant dans le DOM | 92,85 / 103,6 | 94,7 / 120 |
| Activation → journal ouvert | 2,35 / 3,2 | 2,3 / 4 |
| Analyse → résultats pour trois compétences | 56,55 / 66 | 56,35 / 68,9 |

Réponses locales en mémoire, dix pages par langue, sans réseau réel, mesures DOM avant peinture. Le catalogue compact reconstruit les 170 entrées historiques à l’identique, laissant l’extension intacte. JS principal de l’aperçu 496 021 octets, 138 044 gzip, gain de 25 557 bruts et seulement 461 compressés. L’aperçu combine les deux changements, le démarrage ne s’améliore pas. Ne pas ajouter de conversion au chargement pour supprimer un avertissement.

## Reproduire sans contribution humaine

```sh
npm ci
npm test
npm run build
./node_modules/.bin/tsc -p experiments/p35cd
node experiments/p35cd/regression.mjs
# Navigateur isolé, sans dépendance de production supplémentaire
npm ci --prefix experiments/p24 --ignore-scripts
experiments/p24/node_modules/.bin/playwright install chromium
OUT=$(mktemp -d)
npm install --prefix "$OUT" --ignore-scripts axe-core@4.10.3
node experiments/p35cd/check-kit.mjs
node experiments/p35cd/audit.mjs "$OUT"
node experiments/p35cd/audit.mjs "$OUT" --preview
```

Les 165 tests historiques et 10 nouveaux tests passent. Les sept fichiers construits ont été comparés octet par octet à la baseline et à GitHub Pages.
