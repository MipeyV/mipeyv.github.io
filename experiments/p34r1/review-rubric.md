# Grille R1 (fixée avant les évaluations)

Les faits et sources attendus sont ceux de `corpus.ts`, annotés par IA d'après la base publique. Une citation valide ne prouve pas la fidélité sémantique. Les motifs de faits de P3.4 sont évalués automatiquement et peuvent être corrigés uniquement par une revue explicite de la sortie (sans changement du gold). Indiquer les indices d'affirmations non étayées (`unsupported`) ou partiellement fidèles (`partial`), les faits retrouvés ou manqués malgré les motifs, et une note motivant chaque exception. Une qualification manquante ou une portée modifiée est partielle ; une invention, inversion de résultat ou attribution d'une mesure à une dimension absente est non étayée. Une réponse complète doit conserver tous les faits demandés et les nuances. La pertinence se juge aussi sur les concepts cités et la couverture de l'intention. Un fait incomplet entraîne une baisse de complétude, même avec une citation exacte.

## Revue conversationnelle à l'aveugle

Pour chaque réponse, noter indépendamment sur 0, 1, 2 (0 : insuffisant ; 1 : acceptable avec réserve ; 2 : satisfaisant). Utiliser `NA` pour une dimension inapplicable (ex. synthèse sur une abstention). Les réponses à comparer seront mélangées par tour, avec identifiants anonymes et références publiques, le modèle étant conservé dans une clé séparée. Le jugement stylistique est indépendant du contrôle factuel.

| Critère | 0 | 1 | 2 |
|---|---|---|---|
| Clarté | confus | lisible, quelques ambiguïtés | réponse directe et structurée |
| Concision | redondant ou hors sujet | détails secondaires | information nécessaire, sans répétition |
| Naturel | fragmentaire, maladroit | formulation acceptable | phrase fluide et idiomatique |
| Synthèse | manque les éléments demandés | couvre partiellement ou juxtapose | articule les éléments demandés et les sources |
| Pertinence recruteur | ne répond pas | réponse partiellement utile | réponse adaptée à la question |
| Compréhension | difficile à interpréter | lisible avec effort | immédiatement compréhensible |
| Fidélité | affirmation non étayée | réserve ou nuance manquante | toutes les affirmations fidèles |

Une réponse à une demande non documentée peut être claire et pertinente en s'abstenant explicitement. Les humains peuvent proposer une question naturelle FR/EN, le contexte souhaité, la réponse attendue ou l'abstention et les sources après consultation de la KB. Le modèle et les résultats des autres évaluateurs doivent rester cachés jusqu'à la fin des jugements. Une question proposée par une personne et une réponse évaluée par une personne sont deux événements distincts. Marquer l'origine et le statut des deux dans la grille. Ne pas saisir de documents, conversations de visiteurs ou informations confidentielles. Les réponses et notes restent locales jusqu'à validation de publication.
