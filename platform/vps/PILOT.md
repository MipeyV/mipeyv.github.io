# P4.5.B · Contabo, qualification du pilote privé

**VPS_NOT_READY** · L’accès SSH par clé dédiée reste à établir. Serveur distant, sécurisation, redémarrage, exposition, sauvegarde externe, captures et mesures Contabo **NON_VERIFIEE**. La production reste P4.0, les cinq ressources comparées à GitHub Pages sont identiques. Aucun basculement prévu dans cette PR.

## Répétition locale sous Docker Desktop

Les deux images applicatives ont été construites depuis le dépôt, sans publication. L’intégration des montages WSL échoue encore. Le test local a remplacé les bind mounts par des volumes Docker dédiés, alimentés par flux privés. Le mode serveur sous Linux utilise les montages directs du [guide](README.md). Mesures sur le PC avec l’image CPU et Qwen2.5 7B Instruct Q4_K_M officiel, contexte 4096, une inférence à la fois, quatre threads, graine 42, température 0, budgets de 200 et 128 tokens et limite de 25 secondes.

| Service | CPU maximum | Plafond mémoire | Pic cgroup local | Accès |
| --- | ---: | ---: | ---: | --- |
| Caddy et React | 0,5 | 192 Mio | 40 Mio | Boucle locale 8785, authentification obligatoire |
| API, Node et OCR | 1,5 | 1 280 Mio | 315 Mio | Réseau HTTP privé |
| PostgreSQL 16 | 0,5 | 512 Mio | 49 Mio | Réseau SQL privé |
| llama.cpp | 3,5 | 8 448 Mio | 4 280 Mio | Réseau IA privé et clé |

Les pics de mémoire cgroup dépendent du cache de fichiers et ne représentent pas toute la mémoire physique. Observation de 349 % CPU sur l’inférence. Aucun OOM. Le premier essai s’est interrompu au seuil de pression mémoire. La reprise a gardé ce seuil avec une seconde entre les offres et deux secondes entre les lots. Les lots de 1, 2 et 3 utilisateurs (un matching et zéro à deux chats) ont terminé en 9,96, 11,41 et 10,86 s, sans repli. Trois chats concurrents sur les deux derniers lots, p95 de 291 ms. Aucune conclusion d’endurance.

## Comparaison 7B

Médiane / p95 en millisecondes. Les colonnes natives reprennent [P4.4.2](../review/METRICS.md) avec son ancien moteur, son runtime et dix générations. La colonne Docker utilise le nouveau moteur, quatre essais de génération sur des questions synthétiques d’établissement et d’employeur, et les mêmes douze offres. Les tailles d’échantillon et limites CPU diffèrent.

| Scénario | GPU local historique | 6 CPU locaux historiques | Docker local | Contabo |
| --- | ---: | ---: | ---: | --- |
| Chat déterministe | — | — | 92 / 243 | NON_VERIFIEE |
| Chat enrichi | 1 282 / 2 131 | 10 109 / 11 962 | 13 430 / 16 545 | NON_VERIFIEE |
| Premier token médian | 76 | 1 781 | 2 719 | NON_VERIFIEE |
| Tokens/s médians | 52,3 | 7,3 | 4,9 | NON_VERIFIEE |
| Extraction et règles | 177 / 364 | 170 / 244 | 230 / 430 | NON_VERIFIEE |
| Matching assisté | 478 / 815 | 6 252 / 9 700 | 10 072 / 17 718 | NON_VERIFIEE |
| F1 avec propositions | 100 % | 98,1 % | 98,1 % | NON_VERIFIEE |

- 24 tours corrects, 22 citations vérifiées, trois amorces validées sur quatre, une réponse documentaire conservée. Le chat enrichi est testé séparément dans le conteneur API. Le parcours courant reste déterministe.
- Sur 12 offres, précision / rappel / F1 des règles de 100 / 69,2 / 81,8 %. Avec propositions, 96,3 / 100 / 98,1 %. Un faux positif. Aucune modification du calcul avant confirmation. Évaluation synthétique sans validation humaine.
- Chromium FR / EN sur boucle locale avec authentification, TXT 29 / 30 ms, PDF natif 125 / 118 ms, PDF scanné 533 / 452 ms, mixte 519 / 501 ms. Les mesures de PDF sont côté navigateur et incluent la validation automatisée de l’OCR. Aucun accès externe, erreur ou violation axe observé. Captures privées hors Git.
- Arrêt du modèle, repli fonctionnel, retour à l’état sain en 5,96 s puis enrichissement confirmé. Les 267 entrées PostgreSQL correspondent à la source. Restauration isolée et persistance après recréation du conteneur DB vérifiées avant relance de l’API. Aucun marqueur des 94 passages personnels dans les fichiers du frontend Docker.
- 191 tests Vitest, 14 tests Python, vérification TypeScript, builds et 130 tours de recherche conformes. Les tests de recherche restent synthétiques. Aucun changement de la base approuvée ni du moteur de scoring.
