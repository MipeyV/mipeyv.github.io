# P3.1 — Base documentaire publique v1.0.0

Base bilingue destinée aux futures recherches et citations. Elle contient **116 entrées autonomes (58 FR, 58 EN), 58 concepts, 22 sources**. Le portfolio public au commit `ac290970bfa1e78eb028800c41ff412d8dff22f2` constitue la source initiale de vérité. Les documents JSON sont accessibles dans le dépôt GitHub public. Ils ne sont pas importés par React ni copiés dans `dist/`.

## Sources et unité documentaire

| Catégorie | FR | EN |
| --- | ---: | ---: |
| professional_profile | 4 | 4 |
| experience | 3 | 3 |
| education | 5 | 5 |
| technical_skills | 34 | 34 |
| transferable_skills | 3 | 3 |
| public_projects | 4 | 4 |
| professional_aspirations | 2 | 2 |
| interests | 3 | 3 |

- 15 sources de sections ou éléments du portfolio, dérivées de `src/profile.ts` et `src/candidateProfile.ts`, avec ancres navigables.
- 2 CV publics FR/EN (une page chacun), lus et vérifiés visuellement le 23 décembre 2026. `cvSupplement.ts` contient une sélection des compléments effectivement visibles et concordants : compétences techniques déclarées supplémentaires, enseignements, langues, description générique du PRIM et centres d'intérêt publics. La source et la rubrique de chaque complément sont précisées. Aucun CV privé, coordonnées directes ou contenu masqué n'a été importé. Les empreintes SHA-256 des deux PDF imposent une nouvelle revue éditoriale si un CV change.
- 5 liens professionnels approuvés : les trois dépôts projets [Financial-MDL](https://github.com/MipeyV/financial-mdl), [FGI Deepfake Detection](https://github.com/MipeyV/fgi-deepfake-detection-pytorch), [Notebook-to-Kedro](https://github.com/MipeyV/notebook-to-kedro) et le [profil GitHub](https://github.com/MipeyV) ont répondu comme ressources publiques lors du contrôle. Le [lien LinkedIn](https://www.linkedin.com/in/micka%C3%ABl-vo/) reste celui déjà approuvé; le contrôle automatisé HEAD a renvoyé HTTP 405. Aucune information issue du contenu des dépôts ou du profil externe n'a été ingérée.

Le contenu structuré est la source principale. Les compléments CV sont des déclarations ou énoncés explicitement attribués au PDF (par exemple Java est **déclaré dans le CV public**, qui est distinct du périmètre des compétences du matcher P2.3.1). Une compétence déclarée ne prouve ni maîtrise ni ancienneté. Les capacités transférables sont uniquement les relations documentées dans l'index public existant. Les dates de parcours sont reproduites sans en inférer une durée pour une technologie.

## Structure et utilisation

- [`records.json`](records.json) : catalogue versionné, avec `id = concept_id:language`, catégorie, titre, contenu court, source principale, localisateur, références aux preuves et liens associés, statut `approved_public`, type d'affirmation et version. Une même paire FR/EN partage le `concept_id` et ses références aux preuves. Les unités sont autonomes et citables.
- [`sources.json`](sources.json) : registre source (`source_id` référence `id`), URL, type, langue, provenance dans le code ou le CV, identifiants de preuves publiques et empreinte pour les CV. `evidence_ids` renvoie aux identifiants de `candidateProfile.ts` associés à une source du registre. Un tableau vide signifie qu'aucune preuve indexée P2 n'est associée, même si le document possède sa propre source primaire. `related_source_ids` relie des sources complémentaires. Pour une ancre du portfolio, choisir la langue de l'entrée avant de vérifier le passage.
- [`schema.ts`](schema.ts) : catégories et types, validation stricte des identifiants, versions, statuts publics, URLs, paires FR/EN et références. Les catégories `personal_background`, `accessibility`, `disability`, `research` et `professional_faq` sont prévues et actuellement vides.
- [`build.ts`](build.ts), [`cvSupplement.ts`](cvSupplement.ts), [`generate.mjs`](generate.mjs) : génération déterministe à partir des sources structurées, avec compléments CV sélectionnés manuellement. Le générateur utilise Vite pour compiler les modules TypeScript en mémoire, sans serveur ni appels réseau, et vérifie les empreintes des CV. Les sorties sont triées par identifiant stable.

À la racine du dépôt (Node 24) :

```sh
npm ci
node knowledge/generate.mjs             # générer les deux catalogues
node knowledge/generate.mjs --check     # vérifier l'identité octet par octet
./node_modules/.bin/tsc --noEmit -p knowledge/tsconfig.json
npm test                                # intégrité, reproduction et historique P1/P2
npm run build
```

Après modification approuvée d'une source, re-vérifier le contenu, mettre à jour la version et le commit de référence dans le schéma selon le changement, mettre à jour les compléments et empreintes des CV concernés après revue, puis régénérer et contrôler le diff des deux JSON. Une modification non approuvée ne doit jamais être introduite dans le dépôt public. L'index documentaire se prête aux filtres par langue/catégorie, à la recherche lexicale ou sémantique future et à la citation de `source_url` + `source_locator`. L'absence de source justifiant une affirmation implique l'abstention. Aucun embedding, moteur vectoriel, chatbot, LLM, backend ou API n'est utilisé par P3.1.

## Contenus à valider avant enrichissement

- Durées précises et niveaux d'utilisation de chaque technologie, responsabilités et résultats additionnels dont la publication est autorisée par les employeurs, et rôle/contributions précis pour les projets.
- État et résultats publics vérifiés des travaux de recherche (notamment PRIM), références bibliographiques, publications et éventuelles licences ou droits de citation. Le contenu actuel ne présente aucun projet en cours comme achevé.
- Questions/réponses professionnelles, préférences détaillées, contraintes de mobilité ou de modalités de travail à renseigner par le propriétaire si souhaité.
- Éventuel `personal_background`, `accessibility` ou `disability` uniquement sur initiative et validation explicite du propriétaire; ces catégories ne contiennent aucune donnée dans cette version. Les informations confidentielles ou documents privés restent hors du dépôt.

Ces points sont des besoins documentaires potentiels, pas des lacunes de compétences. Pour P3.2, la prochaine étape recommandée est une recherche sur unités textuelles versionnées et filtrées avec tests de pertinence, de citation et d'abstention, puis une comparaison reproductible des représentations sémantiques avant toute activation publique.

## v1.1.0 — P2.3.3

Sur la base du commit `487097f01159ff5344b888c5db893ca05f1aa0f3`, ajout de 27 autoévaluations opérationnelles déclaratives explicitement approuvées par le propriétaire, avec assistance IA possible. Le catalogue contient désormais **170 entrées (85 FR, 85 EN), 85 concepts et 23 sources**. Les 116 entrées initiales conservent leurs contenus. Chaque `assessment:<skill>` est une affirmation `self_assessment`, citant le référentiel personnel public avec un localisateur par compétence et sans identifiant de preuve objective. Les trois dimensions individuelles, dates et anciennetés restent non renseignées. Les 15 niveaux personnels non approuvés restent absents des déclarations.
