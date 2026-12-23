# Mesures P4.4.2

Chaque ligne représente une configuration et un passage du lot. Les temps sont en millisecondes, la mémoire en Mio. Deux valeurs de latence indiquent la médiane puis le p95 au rang supérieur. Le symbole — indique une mesure sans objet. Voir [le protocole et les limites](README.md).

## Réponses finales sur le lot réservé

| Configuration | Tours | Concepts trouvés / attendus | Tours exacts | Faits couverts | Citations valides | Passages fidèles | Refus justifiés | Refus injustifiés | Suivis exacts | Mots médians |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| gpu-rules | 24 | 11/22 | 18 | 16/26 | 11/11 | 11/11 | 8 | 6 | 4/4 | 28.0 |
| gpu-small | 24 | 11/22 | 18 | 16/26 | 11/11 | 11/11 | 8 | 6 | 4/4 | 28.0 |
| gpu-medium | 24 | 11/22 | 18 | 16/26 | 11/11 | 11/11 | 8 | 6 | 4/4 | 28.0 |
| gpu-large | 24 | 11/22 | 18 | 16/26 | 11/11 | 11/11 | 8 | 6 | 4/4 | 28.0 |
| cpu6-rules | 24 | 11/22 | 18 | 16/26 | 11/11 | 11/11 | 8 | 6 | 4/4 | 28.0 |
| cpu6-small | 24 | 11/22 | 18 | 16/26 | 11/11 | 11/11 | 8 | 6 | 4/4 | 28.0 |
| cpu6-medium | 24 | 11/22 | 18 | 16/26 | 11/11 | 11/11 | 8 | 6 | 4/4 | 28.0 |
| cpu6-large | 24 | 11/22 | 18 | 16/26 | 11/11 | 11/11 | 8 | 6 | 4/4 | 28.0 |
| cpu4-rules | 10 | 4/6 | 8 | 8/10 | 4/4 | 4/4 | 4 | 2 | 2/2 | 26.0 |
| cpu4-small | 10 | 4/6 | 8 | 8/10 | 4/4 | 4/4 | 4 | 2 | 2/2 | 26.0 |
| cpu4-medium | 10 | 4/6 | 8 | 8/10 | 4/4 | 4/4 | 4 | 2 | 2/2 | 26.0 |
| cpu4-large | 10 | 4/6 | 8 | 8/10 | 4/4 | 4/4 | 4 | 2 | 2/2 | 26.0 |

## Sorties brutes et validation du chat réservé

| Configuration | Appels | Références attendues | Copies exactes | Échos bruts | Mots bruts médians | Générations admises | Replis | Alertes de forme finales | Divulgations hors cible |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| gpu-rules | 0 | 0 | 0 | 0 | — | 0 | 0 | 0 | 0 |
| gpu-small | 10 | 10 | 7 | 0 | 23.5 | 7 | 3 | 0 | 0 |
| gpu-medium | 10 | 10 | 8 | 0 | 26.0 | 8 | 2 | 0 | 0 |
| gpu-large | 10 | 10 | 8 | 0 | 27.5 | 8 | 2 | 0 | 0 |
| cpu6-rules | 0 | 0 | 0 | 0 | — | 0 | 0 | 0 | 0 |
| cpu6-small | 10 | 10 | 7 | 0 | 23.5 | 7 | 3 | 0 | 0 |
| cpu6-medium | 10 | 10 | 8 | 0 | 26.0 | 8 | 2 | 0 | 0 |
| cpu6-large | 10 | 10 | 8 | 0 | 27.5 | 8 | 2 | 0 | 0 |
| cpu4-rules | 0 | 0 | 0 | 0 | — | 0 | 0 | 0 | 0 |
| cpu4-small | 4 | 4 | 2 | 0 | 23.5 | 2 | 2 | 0 | 0 |
| cpu4-medium | 4 | 4 | 4 | 0 | 26.0 | 4 | 0 | 0 | 0 |
| cpu4-large | 4 | 4 | 4 | 0 | 26.0 | 4 | 0 | 0 | 0 |

## Matching réservé avec toutes les suggestions

| Configuration | Tours exacts | Offres exactes | VP | FP | FN | Précision % | Rappel % | F1 % | Erreurs de proposition |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| gpu-rules | 18/24 | 6/12 | 18 | 0 | 8 | 100.0 | 69.2 | 81.8 | language-fr, language-en, vision-fr, vision-en, noise-fr, noise-en |
| gpu-small | 18/24 | 6/12 | 22 | 3 | 4 | 88.0 | 84.6 | 86.3 | language-fr, language-en, vision-fr, vision-en, noise-fr, noise-en |
| gpu-medium | 18/24 | 6/12 | 26 | 6 | 0 | 81.2 | 100.0 | 89.7 | analytics-fr, analytics-en, transfer-fr, transfer-en, noise-fr, noise-en |
| gpu-large | 18/24 | 12/12 | 26 | 0 | 0 | 100.0 | 100.0 | 100.0 | — |
| cpu6-rules | 18/24 | 6/12 | 18 | 0 | 8 | 100.0 | 69.2 | 81.8 | language-fr, language-en, vision-fr, vision-en, noise-fr, noise-en |
| cpu6-small | 18/24 | 6/12 | 22 | 3 | 4 | 88.0 | 84.6 | 86.3 | language-fr, language-en, vision-fr, vision-en, noise-fr, noise-en |
| cpu6-medium | 18/24 | 6/12 | 26 | 6 | 0 | 81.2 | 100.0 | 89.7 | analytics-fr, analytics-en, transfer-fr, transfer-en, noise-fr, noise-en |
| cpu6-large | 18/24 | 11/12 | 26 | 1 | 0 | 96.3 | 100.0 | 98.1 | analytics-fr |
| cpu4-rules | 8/10 | 4/8 | 12 | 0 | 6 | 100.0 | 66.7 | 80.0 | vision-fr, vision-en, noise-fr, noise-en |
| cpu4-small | 8/10 | 4/8 | 16 | 3 | 2 | 84.2 | 88.9 | 86.5 | vision-fr, vision-en, noise-fr, noise-en |
| cpu4-medium | 8/10 | 2/8 | 18 | 6 | 0 | 75.0 | 100.0 | 85.7 | analytics-fr, analytics-en, transfer-fr, transfer-en, noise-fr, noise-en |
| cpu4-large | 8/10 | 7/8 | 18 | 1 | 0 | 94.7 | 100.0 | 97.3 | analytics-fr |

## Régression historique, chat et matching

| Configuration | Tours exacts | Offres exactes | VP | FP | FN | Précision % | Rappel % | F1 % | Erreurs de proposition |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| gpu-rules | 16/16 | 4/10 | 8 | 0 | 6 | 100.0 | 57.1 | 72.7 | paraphrase-fr, paraphrase-en, responsibility-fr, responsibility-en, ocr-fr, ocr-en |
| gpu-small | 16/16 | 6/10 | 10 | 3 | 4 | 76.9 | 71.4 | 74.1 | paraphrase-fr, paraphrase-en, responsibility-fr, responsibility-en |
| gpu-medium | 16/16 | 10/10 | 14 | 0 | 0 | 100.0 | 100.0 | 100.0 | — |
| gpu-large | 16/16 | 10/10 | 14 | 0 | 0 | 100.0 | 100.0 | 100.0 | — |
| cpu6-rules | 16/16 | 4/10 | 8 | 0 | 6 | 100.0 | 57.1 | 72.7 | paraphrase-fr, paraphrase-en, responsibility-fr, responsibility-en, ocr-fr, ocr-en |
| cpu6-small | 16/16 | 6/10 | 10 | 3 | 4 | 76.9 | 71.4 | 74.1 | paraphrase-fr, paraphrase-en, responsibility-fr, responsibility-en |
| cpu6-medium | 16/16 | 10/10 | 14 | 0 | 0 | 100.0 | 100.0 | 100.0 | — |
| cpu6-large | 16/16 | 10/10 | 14 | 0 | 0 | 100.0 | 100.0 | 100.0 | — |

## Exigences et preuves sur le lot réservé

| Configuration | Transversales | Niveaux | Durées | Transferts | Transferts expliqués | Offres sans changement de note | Explications IA admises |
| --- | --- | --- | --- | --- | --- | --- | --- |
| gpu-rules | 8 / 0 / 0 | 6 / 0 / 0 | 6 / 0 / 0 | 6 / 0 / 0 | 6 | 12/12 | — |
| gpu-small | 8 / 0 / 0 | 6 / 0 / 0 | 6 / 0 / 0 | 6 / 0 / 0 | 6 | 12/12 | 0/2 |
| gpu-medium | 8 / 0 / 0 | 6 / 0 / 0 | 6 / 0 / 0 | 6 / 0 / 0 | 6 | 12/12 | 2/2 |
| gpu-large | 8 / 0 / 0 | 6 / 0 / 0 | 6 / 0 / 0 | 6 / 0 / 0 | 6 | 12/12 | 0/2 |
| cpu6-rules | 8 / 0 / 0 | 6 / 0 / 0 | 6 / 0 / 0 | 6 / 0 / 0 | 6 | 12/12 | — |
| cpu6-small | 8 / 0 / 0 | 6 / 0 / 0 | 6 / 0 / 0 | 6 / 0 / 0 | 6 | 12/12 | 0/2 |
| cpu6-medium | 8 / 0 / 0 | 6 / 0 / 0 | 6 / 0 / 0 | 6 / 0 / 0 | 6 | 12/12 | 2/2 |
| cpu6-large | 8 / 0 / 0 | 6 / 0 / 0 | 6 / 0 / 0 | 6 / 0 / 0 | 6 | 12/12 | 0/2 |
| cpu4-rules | 6 / 0 / 0 | 4 / 0 / 0 | 4 / 0 / 0 | 4 / 0 / 0 | 4 | 8/8 | — |
| cpu4-small | 6 / 0 / 0 | 4 / 0 / 0 | 4 / 0 / 0 | 4 / 0 / 0 | 4 | 8/8 | 0/2 |
| cpu4-medium | 6 / 0 / 0 | 4 / 0 / 0 | 4 / 0 / 0 | 4 / 0 / 0 | 4 | 8/8 | 2/2 |
| cpu4-large | 6 / 0 / 0 | 4 / 0 / 0 | 4 / 0 / 0 | 4 / 0 / 0 | 4 | 8/8 | 0/2 |

Les quatre triplets indiquent VP / FP / FN. Les explications IA sont deux essais isolés FR et EN. Les preuves et le calcul affichés restent déterministes.

## Chat réservé, tours avec documents

| Configuration | Chargement | Prêt avec vérification | Premier appel | N | API | Moteur | Premier token médian | Tokens/s médians | Deux appels simultanés | Deux répétitions |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| gpu-rules | — | — | 125 | 10 | 86 / 126 | — | — | — | 106 | 124, 114 |
| gpu-small | 911 | 2399 | 507 | 10 | 430 / 683 | 336 / 552 | 55.0 | 188.6 | 625 | 383, 351 |
| gpu-medium | 1580 | 3580 | 901 | 10 | 768 / 1381 | 682 / 1258 | 56.5 | 92.3 | 1225 | 851, 956 |
| gpu-large | 1624 | 3567 | 1621 | 10 | 1282 / 2131 | 1193 / 2066 | 75.5 | 52.3 | 1858 | 1464, 1409 |
| cpu6-rules | — | — | 138 | 10 | 72 / 110 | — | — | — | 92 | 97, 102 |
| cpu6-small | 1438 | 2293 | 1825 | 10 | 2466 / 3654 | 2398 / 3586 | 414.0 | 28.2 | 3696 | 1633, 1630 |
| cpu6-medium | 3593 | 5297 | 7207 | 10 | 6426 / 9163 | 6334 / 9076 | 1016.5 | 11.8 | 10333 | 7201, 7077 |
| cpu6-large | 3263 | 5421 | 12030 | 10 | 10109 / 11962 | 10028 / 11832 | 1780.5 | 7.3 | 15993 | 11475, 11963 |
| cpu4-rules | — | — | 142 | 4 | 118 / 126 | — | — | — | 96 | 104, 101 |
| cpu4-small | 1729 | 2971 | 2328 | 4 | 2947 / 3542 | 2821 / 3474 | 486.5 | 24.2 | 3699 | 1840, 1964 |
| cpu4-medium | 3062 | 4528 | 8946 | 4 | 7697 / 8443 | 7620 / 8371 | 1253.0 | 10.1 | 11685 | 9085, 8585 |
| cpu4-large | 3868 | 6039 | 14931 | 4 | 13045 / 14558 | 12940 / 14456 | 2153.0 | 5.9 | 22106 | 14575, 14635 |

## Analyse des offres et interface

| Configuration | N offres | API offre | N inférences | Moteur offre | Interface chat n=1 | Interface offre n=1 |
| --- | --- | --- | --- | --- | --- | --- |
| gpu-rules | 12 | 177 / 364 | 0 | — | 268 | 325 |
| gpu-small | 12 | 316 / 383 | 10 | 161 / 221 | 864 | 924 |
| gpu-medium | 12 | 440 / 512 | 10 | 202 / 371 | 1369 | 927 |
| gpu-large | 12 | 478 / 815 | 10 | 266 / 686 | 1869 | 926 |
| cpu6-rules | 12 | 170 / 244 | 0 | — | 276 | 426 |
| cpu6-small | 12 | 1932 / 2848 | 10 | 1752 / 2669 | 3397 | 1953 |
| cpu6-medium | 12 | 4243 / 5507 | 10 | 4408 / 5377 | 6447 | 3976 |
| cpu6-large | 12 | 6252 / 9700 | 10 | 6299 / 9490 | 10939 | 5976 |
| cpu4-rules | 8 | 191 / 419 | 0 | — | 272 | 342 |
| cpu4-small | 8 | 2009 / 2645 | 8 | 1818 / 2408 | 3910 | 2443 |
| cpu4-medium | 8 | 5561 / 6734 | 8 | 5322 / 6609 | 7958 | 4960 |
| cpu4-large | 8 | 7376 / 11665 | 8 | 7185 / 11545 | 13983 | 7474 |

## Pics mémoire

| Configuration | PSS API | PSS avec interface | Groupe complet | VRAM carte | Delta VRAM | Swap octets |
| --- | --- | --- | --- | --- | --- | --- |
| gpu-rules | 161 | 239 | 235 | 230 | 0 | 0 |
| gpu-small | 1531 | 1531 | 1946 | 1638 | 1408 | 0 |
| gpu-medium | 2848 | 2848 | 1446 | 5168 | 3788 | 0 |
| gpu-large | 4932 | 4932 | 734 | 5172 | 4942 | 0 |
| cpu6-rules | 161 | 238 | 260 | 230 | 0 | 0 |
| cpu6-small | 2399 | 2481 | 1347 | 230 | 0 | 0 |
| cpu6-medium | 5711 | 5842 | 5218 | 230 | 0 | 0 |
| cpu6-large | 8237 | 8237 | 4655 | 230 | 0 | 0 |
| cpu4-rules | 169 | 238 | 267 | 230 | 0 | 0 |
| cpu4-small | 2396 | 2458 | 2421 | 230 | 0 | 0 |
| cpu4-medium | 5719 | 5779 | 6035 | 230 | 0 | 0 |
| cpu4-large | 7748 | 7748 | 4242 | 230 | 0 | 0 |

## S1 et bascule S2, un cycle par machine

| Configuration | S1 offre + explication | Arrêt C | Prêt D | D offre + explication | Arrêt D | Prêt C | Premier chat C | Cycle S2 | PSS bascule |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| gpu-medium | 886 | 164 | 4026 | 2437 | 164 | 2648 | 916 | 10355 | 4940 |
| cpu6-medium | 8666 | 616 | 6946 | 19338 | 569 | 5088 | 7100 | 39657 | 8273 |
| cpu4-medium | 10176 | 164 | 6942 | 26698 | 214 | 5108 | 9148 | 48275 | 8316 |
