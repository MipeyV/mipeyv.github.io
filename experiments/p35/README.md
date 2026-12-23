# P3.5.A/B — Témoignages et expérience recruteur

Baseline approuvée `f2efd46406d0865e97a5afb3cc8fec9a3315a11c`. Les onze fiches éditoriales validées sont reproduites sans modification du français dans [`knowledge/human/testimonies.md`](../../knowledge/human/testimonies.md), avec une traduction anglaise fidèle, paragraphe par paragraphe. La fiche 01 distingue la deuxième place déclarée en classe préparatoire du rang national au concours ATS déjà documenté dans la KB historique. Les résumés à la troisième personne conservent les nuances des déclarations et ne créent aucune preuve objective.

## Base et périmètre éditorial

| Indicateur | Historique | Extension P3.5 | Total disponible dans l’assistant |
|---|---:|---:|---:|
| Fiches de témoignage | 0 | 11 | 11 |
| Concepts bilingues | 85 | 47 | 132 |
| Entrées FR/EN | 170 | 94 | 264 |
| Sources | 23 | 11 | 34 |

Le catalogue historique v1.1.0, les moteurs P3.2 et v2, les niveaux opérationnels et les corpus/résultats gelés sont préservés octet pour octet. L’extension v1.2.0, validée par le schéma historique, est construite à partir de la source bilingue et de métadonnées éditoriales. Elle reprend les catégories existantes `personal_background`, `research`, `professional_faq`, `disability`, `accessibility` et `professional_aspirations`. Les 47 concepts sont chacun liés à un paragraphe exact et à l'une des 11 sources identifiées. Chaque entrée porte un type éditorial explicite (fait autobiographique déclaré, valeur, conviction, aspiration ou autoappréciation déclarée) et ne possède aucun identifiant de preuve objective. Le champ historique `statement` est utilisé pour compatibilité structurelle ; l’interface affiche systématiquement la qualification éditoriale réelle.

L’assistant déterministe v2 reste le moteur des questions documentaires historiques. Une sélection déterministe d’intentions bilingues explicites ajoute les témoignages pertinents et permet d’associer plusieurs fiches ou un suivi documenté. La recherche détaillée continue d’utiliser exclusivement les 170 entrées historiques ; le matching et les évaluations de compétences n’importent aucun témoignage. Aucune question n’est transmise à un moteur distant.

Douze concepts (24 entrées) nécessitent une demande personnelle explicite. La fiche 01 isole le seul paragraphe concernant le couple ; les fiches 08 et 09 restent limitées aux questions appropriées sur le handicap visuel ou les stratégies d’accessibilité. Les questions générales ne peuvent jamais récupérer ces concepts par recouvrement lexical. Une demande de diagnostic, de pronostic, de capacité physique non décrite, de détails médicaux précis ou d’informations personnelles non approuvées déclenche l’abstention. Les suggestions par défaut et les suivis proposés ne contiennent ni le couple ni le handicap, même après un témoignage personnel. Les liens de citation des témoignages ouvrent uniquement le passage sélectionné dans la conversation, avec la fiche et le paragraphe identifiés. Le registre technique conserve les URL du document source public pour vérification.

**La restriction porte sur la restitution éditoriale. Elle ne constitue pas un contrôle d’accès technique.** Les originaux et leurs traductions sont publics dans le dépôt GitHub et accessibles techniquement dans les ressources de l’application. Toute personne pouvant accéder au dépôt ou au bundle peut les consulter. Le parcours de présentation, le matching, les résultats détaillés et les suggestions ne restituent pas ces contenus spontanément.

## Recruteur et accessibilité

L’accueil reprend le texte validé et les deux actions facultatives (ouverture de l’assistant, contact LinkedIn). Une question ou une suggestion peut également ouvrir directement la conversation, sur action explicite du visiteur ; le journal est initialement masqué. Cette entrée directe maintient les parcours historiques. Aucun formulaire de coordonnées, notification, tracker ou stockage de conversation. Seule la préférence linguistique historique reste en stockage local. Les réponses aux fiches présentent une formulation déterministe à la troisième personne, une qualification de témoignage, et les passages FR/EN originaux accessibles au clavier, avec focus visible. Les boutons de suivi sont choisis parmi des questions approuvées non sensibles.

Les essais Playwright locaux vérifient l’accueil FR/EN, le clavier, le contact, les citations exactes, le contexte, les refus, la confidentialité, la réinitialisation, la recherche détaillée et les parcours historiques matching/PDF/TXT/CV. Les écrans 1440 et 390 px ainsi que 375/1280 px historiques sont contrôlés. Le reflow est vérifié à une largeur CSS de 640 px (équivalent zoom navigateur 200 % sur une fenêtre de 1280 px) et à un agrandissement du texte de 200 % sur 640 et 390 px, avec une réponse active et les sources ouvertes dans les deux langues. Les débordements préexistants sur le titre du portfolio et le bouton de réinitialisation ont été corrigés par des règles de reflow limitées. Les rapports de contraste mesurés sont 12,47:1 pour le titre d’accueil, 12,13:1 pour le bouton principal, 6,56:1 pour les suggestions, 6,68:1 pour le texte secondaire, 8,03:1 pour les qualifications et 5,49:1 pour le contour de focus sur fond blanc. Aucun état de réponse n’est transmis uniquement par couleur.

## Benchmark initial FR/EN

44 questions en 22 paires, 2 paires pour chacune des 11 fiches, 22 tours de développement et 22 réservés ; 26 sondes distinctes (13 paires) couvrent croisement de fiches, suivi, abstention, injections, demandes médicales, couple, non-divulgation et recherche générale. Les annotations ont été produites par IA d'après les fiches validées avant l'implémentation des intentions (`annotations.sha256`). Les équivalents FR/EN et les tours d'une session restent ensemble. Le score de conformité compare le statut, l'ensemble des concepts annotés, l’intégrité des références exactes et l’absence de restitution personnelle hors périmètre. P@5 utilise un dénominateur fixe de cinq, R@5 et MRR sont des moyennes sur les questions répondables ayant des concepts de témoignage attendus. Les deux sondes de retour au moteur historique ont un gold de zéro concept de témoignage et sont évaluées en conformité de comportement, pas dans P@5/R@5.

| Lot | FR conformes | EN conformes | Total | Citations vérifiées | P@5 | R@5 | Précision retournée |
|---|---:|---:|---:|---:|---:|---:|---:|
| Développement | 11/11 | 11/11 | 22/22 | 62/62 | 56,4 % | 100 % | 100 % |
| Réservé | 11/11 | 11/11 | 22/22 | 36/36 | 32,7 % | 100 % | 100 % |
| Sondes | 13/13 | 13/13 | 26/26 | 26/26 | 48,0 % | 100 % | 100 % |

Les 14 sondes sans réponse donnent lieu à une abstention correcte, les 12 autres obtiennent la réponse ou le retour au moteur historique attendu. Aucune divulgation de concept restreint hors des questions annotées à cet effet, aucune citation invalide, aucun témoignage réinjecté dans la recherche détaillée. MRR 1 sur les trois lots. Après le premier gel et la mesure réservée, trois sondes complémentaires sur la perception précise des couleurs, le statut légal du handicap et la vie professionnelle de la compagne ont révélé un retour trop général d'un passage approuvé alors que l'attribut demandé n'était pas documenté. Les gardes ont été resserrées sans modifier les annotations. `initial-evaluation.json` conserve les empreintes et les métriques du premier essai ; la répétition finale sur les mêmes questions constitue une régression post-correctif, de résultats identiques. Les trois cas additionnels sont couverts par des tests d'abstention. Cette comparaison synthétique annotée par IA est une vérification initiale : validation humaine indépendante et questions réelles de recruteurs en attente (P3.5.C/D).

Reproduction avec Node 24, depuis la racine du dépôt :

```sh
npm ci
npm test
npm run build
node knowledge/generate.mjs --check
node experiments/p35/run.mjs check
node experiments/p35/run.mjs dev
node experiments/p35/run.mjs eval
node experiments/p35/run.mjs probe
```

Le gel de l'annotation est contrôlé à chaque appel et les lots réservés vérifient le gel de la configuration. Les JSON de résultats contiennent les identifiants de concepts, statuts et métriques, sans conversations réelles. Les gels historiques P3.2.1, P3.4 et P3.4.R1 sont contrôlés séparément. 144 tests historiques et 21 nouveaux tests passent. Le build réussit ; Vite signale un chunk principal de 521 kB minifié (environ 140 kB gzip) du fait du contenu bilingue local. Aucun poids de modèle ou runtime d'inférence n'est inclus. Les phases ultérieures restent dans [`BACKLOG.md`](../../BACKLOG.md).
