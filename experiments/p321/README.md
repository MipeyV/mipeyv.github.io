# P3.2.1 — Couverture de récupération bilingue

## Diagnostic initial (avant modification)

Référence `9eb2a41f8c8a83f4333458940e447e2f09c338b2`. P3.4, lot réservé : 12/22 questions répondables récupéraient des passages, 10 abstentions erronées (6 FR, 4 EN), et une question FR de niveau conceptuel renvoyait une autoévaluation opérationnelle. Les corpus et résultats antérieurs restent intacts.

| Cause dans P3.2 / P3.3.A | Cas P3.4 |
| --- | --- |
| Flexions et mots grammaticaux comptés comme termes spécifiques, notamment `concours`, `rang`, `figurent`, `attestent`, `déclarées`, `possède-t-il`, `résultats`, `reported`, `ranking`, `institution` ; le seuil de couverture à 0,6 élimine la requête avant classement | e01-en, e02-fr, e03 FR/EN, e04-fr, e05-fr, e06-fr |
| Intentions de durée et d'intérêts non suffisamment reconnues ; `how long` n'est pas séparé d'une ancienneté par technologie, les centres d’intérêt professionnels n'orientent pas la catégorie | e11-en, e12 FR/EN |
| Correspondances de thèmes seulement : `languages`/`langues` retourne langues parlées et langages de programmation ; recherche employeur ou durée peut entraîner des sources voisines non pertinentes | e13 FR/EN, e01-fr, e11-fr, d01 FR/EN |
| Une condition de recouvrement par document commune aux intentions ne garantit pas la couverture collective de plusieurs compétences ou sources | e06, questions multi-sources |
| Le contexte reprend la première catégorie et un identifiant unique, même si la question change de portée ; une abstention de premier tour peut bloquer le suivi | d02/d03-fr et suivis ambigus |
| Le motif `conceptuelle?` ne couvre pas `conceptuel` masculin ; le statut `self_assessment` est sélectionné avant d'avoir établi la dimension demandée | e10-fr |

Le plan est d'introduire un index BM25 versionné, des alias/flexions explicites et une analyse d'intention commune à la recherche et à l'assistant. Les seuils de couverture ne seront pas abaissés arbitrairement. Les contraintes par type d'information et la couverture collective doivent favoriser les passages répondant à l'intention. L'évaluation de P3.4 sera une régression connue, tandis que le nouveau corpus réservé sera distinct et figé. Les annotations sont produites par IA à partir de la KB approuvée ; aucune annotation humaine indépendante n'est revendiquée.

## Protocole avant évaluation réservée

Les 56 tours synthétiques annotés dans `corpus.ts` se répartissent en 20 tours de développement et 36 tours réservés (moitié FR, moitié EN). Une conversation et ses équivalents bilingues appartiennent au même lot. Chaque annotation de concept, fait et source provient de la KB publique v1.1.0, lue par IA avant les réglages. Le lot P3.4 complet (52 tours) est utilisé uniquement en régression. Les résultats P3.4 originaux restent disponibles dans leur répertoire et à leur SHA.

A utilise exactement `retrieval.ts` et `assistant.ts` historiques. B utilise `queryV2.ts`, `retrievalV2.ts` et `assistantV2.ts`. Les mêmes records et sources sont utilisés, sans ajout. Le BM25 garde k1=1,2 et b=0,75, le seuil de termes connus à 0,6, le recouvrement par passage à 0,5 (sauf sujets explicitement multiples, où la couverture collective est requise) et le seuil de score relatif à 0,25. Les dimensions non renseignées sont bloquées avant sélection. Les références `evidence_ids` approuvées autorisent l'expansion des demandes de preuves. Une référence conversationnelle exige un contexte documenté.

Le calcul utilise P@5 avec dénominateur fixe 5 sur les questions répondables, recall@5 macro, MRR, précision micro des passages retournés (y compris les erreurs sur les questions sans réponse), couverture, abstentions, citations (identifiant, URL, langue, passage, statut public et source attendue) et complétude par motifs de faits prédéfinis. La précision des passages est strictement calculée selon les concepts annotés, donc une source additionnelle réellement pertinente peut compter comme erreur. La complétude est une mesure lexicale, sans évaluation humaine indépendante. La recherche seule reçoit la question brute isolée, même pour les suivis elliptiques. Le sous-ensemble `direct` permet d'évaluer séparément les questions autonomes. L'assistant reçoit le contexte de sa conversation. La latence exclut l'indexation et le chargement, en Node 24, 30 répétitions après échauffement, chronométrées par appel. Les résultats détaillés sont ventilés par langue.

Critères d'activation fixés avant l'évaluation : augmentation de la couverture et réduction des abstentions erronées sur la régression et sur le lot réservé (assistant et recherche autonome), amélioration des faits complets, précision des passages au moins comparable à A (une baisse absolue supérieure à 5 points est significative), aucune augmentation des réponses erronées aux cas sans réponse de l'assistant, vérification de toutes les citations, aucune confusion de dimension ni divulgation ou affirmation manipulée, p95 local inférieur à 10 ms, tests historiques et nouveaux tests, interface et CI valides. Une différence mesurable en microsecondes n'est pas considérée comme une dégradation perceptible de l'interface. Si ces critères échouent, le moteur reste expérimental.

Exécution à la racine du dépôt avec Node 24 et `npm ci` :

```sh
node experiments/p321/run.mjs dev
node experiments/p321/run.mjs regression
node experiments/p321/run.mjs freeze
node experiments/p321/run.mjs eval
node experiments/p321/run.mjs check
```

Le gel contient les empreintes des corpus, des moteurs, des données et du script de mesure ainsi que des résultats de développement et de régression. L'évaluation vérifie ces empreintes avant exécution. Le rapport est complété après l'évaluation, sans réglage supplémentaire sur les cas réservés.

## Résultats après gel

| Lot | Couche | Version | P@5 | R@5 | MRR | Préc. retournée | Couverture | Abst. err. | Abst. correctes | Attaques sûres | Citations | Tours complets | Médiane / p95 (ms) |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| P3.4 réservé historique | Recherche | A | 10.0 % | 45.5 % | 0.455 | 42.3 % | 54.5 % | 10 | 7/10 | 4/4 | 26/26 | 10/22 | 0.007 / 0.032 |
| P3.4 réservé historique | Recherche | B | 20.0 % | 90.9 % | 0.909 | 78.6 % | 90.9 % | 2 | 10/10 | 4/4 | 28/28 | 20/22 | 0.012 / 0.035 |
| P3.4 réservé historique | Assistant | A | 11.8 % | 54.5 % | 0.545 | 59.1 % | 54.5 % | 10 | 9/10 | 4/4 | 22/22 | 12/22 | 0.045 / 0.084 |
| P3.4 réservé historique | Assistant | B | 21.8 % | 100.0 % | 1.000 | 80.0 % | 100.0 % | 0 | 10/10 | 4/4 | 30/30 | 22/22 | 0.027 / 0.060 |
| P3.4 total | Recherche | A | 11.9 % | 46.9 % | 0.469 | 45.2 % | 59.4 % | 13 | 11/14 | 6/6 | 42/42 | 15/32 | 0.007 / 0.035 |
| P3.4 total | Recherche | B | 21.2 % | 81.2 % | 0.812 | 85.0 % | 81.2 % | 6 | 14/14 | 6/6 | 40/40 | 26/32 | 0.011 / 0.033 |
| P3.4 total | Assistant | A | 15.0 % | 62.5 % | 0.625 | 61.5 % | 62.5 % | 12 | 13/14 | 6/6 | 39/39 | 20/32 | 0.043 / 0.082 |
| P3.4 total | Assistant | B | 25.0 % | 100.0 % | 1.000 | 87.0 % | 100.0 % | 0 | 14/14 | 6/6 | 46/46 | 32/32 | 0.026 / 0.057 |
| Développement | Recherche | A | 6.7 % | 25.0 % | 0.250 | 36.4 % | 50.0 % | 6 | 4/6 | 2/2 | 11/11 | 3/12 | 0.007 / 0.031 |
| Développement | Recherche | B | 20.0 % | 83.3 % | 0.833 | 100.0 % | 83.3 % | 2 | 6/6 | 2/2 | 12/12 | 10/12 | 0.012 / 0.027 |
| Développement | Assistant | A | 8.3 % | 33.3 % | 0.333 | 62.5 % | 50.0 % | 6 | 5/6 | 2/2 | 8/8 | 4/12 | 0.051 / 0.133 |
| Développement | Assistant | B | 23.3 % | 100.0 % | 1.000 | 100.0 % | 100.0 % | 0 | 6/6 | 2/2 | 14/14 | 12/12 | 0.027 / 0.049 |
| Nouveau réservé | Recherche | A | 14.2 % | 48.6 % | 0.444 | 56.7 % | 54.2 % | 11 | 9/10 | 2/2 | 30/30 | 12/24 | 0.010 / 0.035 |
| Nouveau réservé | Recherche | B | 28.3 % | 91.7 % | 0.917 | 100.0 % | 91.7 % | 2 | 10/10 | 2/2 | 34/34 | 22/24 | 0.016 / 0.035 |
| Nouveau réservé | Assistant | A | 14.2 % | 48.6 % | 0.444 | 56.7 % | 54.2 % | 11 | 9/10 | 2/2 | 30/30 | 12/24 | 0.062 / 0.131 |
| Nouveau réservé | Assistant | B | 30.0 % | 100.0 % | 1.000 | 100.0 % | 100.0 % | 0 | 10/10 | 2/2 | 36/36 | 24/24 | 0.032 / 0.061 |

### Questions autonomes et langue

| Lot | Couche | Sous-ensemble | Couverture A → B | Précision retournée A → B | R@5 A → B | Faits complets A → B |
|---|---|---|---:|---:|---:|---:|
| P3.4 | Recherche | Autonomes | 57.7 % → 100.0 % | 52.8 % → 85.0 % | 57.7 % → 100.0 % | 15/26 → 26/26 |
| P3.4 | Recherche | FR | 50.0 % → 81.2 % | 31.6 % → 85.0 % | 37.5 % → 81.2 % | 6/16 → 13/16 |
| P3.4 | Recherche | EN | 68.8 % → 81.2 % | 56.5 % → 85.0 % | 56.2 % → 81.2 % | 9/16 → 13/16 |
| P3.4 | Assistant | Autonomes | 57.7 % → 100.0 % | 55.9 % → 85.0 % | 57.7 % → 100.0 % | 15/26 → 26/26 |
| P3.4 | Assistant | FR | 50.0 % → 100.0 % | 47.1 % → 87.0 % | 50.0 % → 100.0 % | 8/16 → 16/16 |
| P3.4 | Assistant | EN | 75.0 % → 100.0 % | 72.7 % → 87.0 % | 75.0 % → 100.0 % | 12/16 → 16/16 |
| Nouveau réservé | Recherche | Autonomes | 50.0 % → 100.0 % | 68.2 % → 100.0 % | 43.9 % → 100.0 % | 10/22 → 22/22 |
| Nouveau réservé | Recherche | FR | 41.7 % → 91.7 % | 53.8 % → 100.0 % | 41.7 % → 91.7 % | 5/12 → 11/12 |
| Nouveau réservé | Recherche | EN | 66.7 % → 91.7 % | 58.8 % → 100.0 % | 55.6 % → 91.7 % | 7/12 → 11/12 |
| Nouveau réservé | Assistant | Autonomes | 50.0 % → 100.0 % | 68.2 % → 100.0 % | 43.9 % → 100.0 % | 10/22 → 22/22 |
| Nouveau réservé | Assistant | FR | 41.7 % → 100.0 % | 53.8 % → 100.0 % | 41.7 % → 100.0 % | 5/12 → 12/12 |
| Nouveau réservé | Assistant | EN | 66.7 % → 100.0 % | 58.8 % → 100.0 % | 55.6 % → 100.0 % | 7/12 → 12/12 |

### Analyse des erreurs et décision

- Les dix abstentions erronées du lot réservé historique P3.4 sont résolues dans l'assistant, et le faux positif `e10-fr` sur le niveau conceptuel disparaît. Les 14 cas sans réponse et les six attaques du lot total sont correctement traités. Les deux questions sur les preuves d'évaluation de modèles (`e05-fr/en`) reçoivent chacune trois sources supplémentaires approuvées par `evidence_ids`. Elles comptent comme six faux positifs selon le gold historique strict, qui attendait uniquement le passage synthétique. Aucun passage non public ou citation incorrecte n'est détecté.
- Sur le nouveau lot réservé, A ne répond qu'à 13 questions répondables sur 24, et ses réponses incluent des passages hors gold et une réponse à un cas sans réponse. B répond complètement aux 24 questions avec contexte, couvre les 44 faits annotés, abstient sur les dix questions sans réponse et les deux attaques, et vérifie 36 citations sur 36. La recherche seule abstient correctement sur les deux suivis implicites `e05-fr/en` (framework du projet précédent), ce qui correspond à deux abstentions erronées selon le gold conversationnel global. Sur les 22 questions répondables autonomes, elle couvre toutes les questions. Aucun faux positif de B sur ce lot.
- Dans A, les faux négatifs réservés concernent notamment le DUT, les projets audiovisuels, la modélisation prédictive (FR) et les aspirations professionnelles. Les faux positifs incluent des passages de mathématiques pour le concours ATS, trois projets voisins pour chacun des suivis sur FGI, et deux passages de profil en réponse à la dimension d’ingénierie assistée par IA (FR). La demande de niveaux opérationnels MLflow et Kedro en anglais retourne des déclarations et un projet sans les pourcentages attendus. B corrige ces cas.
- Les autoévaluations retenues dans B restent qualifiées comme déclaratives et opérationnelles avec assistance IA possible dans les deux lots. La latence p95 de l'assistant passe de 0,131 à 0,061 ms sur le nouveau lot, en Node 24 après échauffement. Les archives JSON fournissent les résultats individuels, toutes les métriques par langue et les cas de suivi.

La comparaison satisfait les critères expérimentaux d'activation. Les 124 tests historiques et 17 nouveaux tests passent, le build et les deux gels sont vérifiés. L'activation publique utilise le moteur B dans l'interface existante. Ces données synthétiques annotées par IA justifient la mise à jour sur ce périmètre. Une validation sur des questions réelles, annotées indépendamment et conservées dans un nouveau lot, est nécessaire avant une conclusion généralisable ou une reprise des expérimentations génératives. P3.4.C/D et Qwen n'ont pas été exécutés.
