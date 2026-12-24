# P4.5.B · Contabo, qualification du pilote privé

> Historique conservé. Voir la [qualification P4.5.B.1 et P4.5.C](RELEASE.md) pour le profil actif, les réserves et les décisions de publication.

**VPS_READY_WITH_RESERVES** · Le pilote privé est opérationnel par tunnel après redémarrage. Maintenir le matching standard par défaut. Réexaminer la latence du 7B et l’alerte système avant toute ouverture. GitHub Pages reste en P4.0. Aucun changement de DNS ni ouverture du site. [Exploitation et retour arrière](README.md).

## Pilote distant

- Ubuntu 24.04 LTS, KVM, AMD EPYC x86-64 AVX2/FMA, 6 vCPU, sans GPU. 11 960 Mio de RAM dont 11 449 disponibles au départ, sans swap. Volume de 192,69 Gio dont 190,51 libres avant installation et environ 179 après. Zlib sur blocs synthétiques, un fil, 374,4 Mio/s. La capacité disponible est inférieure au plafond de 12 Gio de la [simulation locale](RESULTS.md). Les plafonds cumulés des conteneurs laissent 1 528 Mio au système.
- Docker Engine 29.10.2 et Compose 5.8.1. Application du commit `95f75de`. Caddy sur boucle locale uniquement, contrôle d’accès aussi sur les ressources et l’API. FastAPI, PostgreSQL et llama.cpp sans port publié. Trois modèles officiels Q4_K_M contrôlés par taille et SHA-256, chargés successivement. Un seul modèle actif, 7B pour les suggestions. Chat documentaire déterministe.
- Base approuvée de 264 entrées et trois lignes annexes. Empreinte vérifiée après recréation du conteneur PostgreSQL avant relance de l’API et après restauration isolée. Copie indépendante chiffrée, déchiffrement et empreinte contrôlés. Le transfert hors serveur et la rotation restent manuels.
- Les mises à jour ont été appliquées. Accès par clé non-root, pare-feu IPv4/IPv6 et limitation des connexions en place. Après confirmation du propriétaire dans le lanceur, deux nouvelles connexions réussies par clé. Accès SSH root et mots de passe désactivés, Fail2ban actif et journaux bornés. Minuteur quotidien actif, première sauvegarde avec restauration réussie.

Le VPS a redémarré sur le noyau mis à jour. La clé hôte est restée identique. Après plus de six heures sans tunnel, les contrôles Windows et WSL ont retrouvé le pilote, les deux CV, la base, le modèle et l’OCR. Les deux parcours Chromium et la restauration quotidienne planifiée ont réussi. L’unité de vérification ponctuelle n’a pas démarré automatiquement en raison d’un cycle entre `cloud-final.service` et `multi-user.target`. Le guide prévoit désormais un contrôle manuel. Les valeurs initiales de succès de l’unité ne prouvent pas son exécution lorsque les horodatages sont vides et son journal sans contenu. Les états Docker internes et la configuration SSH effective après redémarrage restent à confirmer sous privilèges. Le service `cloud-init` signale encore un échec de `bootcmd`, présent avant installation. Identifier en console la commande fautive avant toute ouverture. Aucun changement de la configuration réseau du fournisseur.

## Mesures Contabo

Scénarios synthétiques FR/EN de [qualification](qualify.py). Les neuf fichiers de mesures et de démarrage récupérés après redémarrage sont identiques aux originaux. Les séries ont été exécutées avant redémarrage. Valeurs en ms, médiane / p95, avec le premier appel entre parenthèses. Le démarrage va de la recréation du conteneur à sa sonde positive, sans purge du cache disque. Il est distinct de la première génération. Quatre essais d’enrichissement dans le conteneur API, douze offres et 24 tours documentaires par série complète. Paramètres identiques à la répétition Docker ci-dessous. Le 4B officiel diffère de la conversion utilisée pour P4.4.2.

| Mesure | Qwen2.5 1,5B | Qwen3 4B | Qwen2.5 7B |
| --- | ---: | ---: | ---: |
| Démarrage | 6 416 | 6 509 | 11 478 |
| Chat documentaire | 241 / 347 (213) | 250 / 375 (709) | 247 / 430 (460) |
| Chat enrichi, repli inclus | 6 190 / 8 648 (5 236) | 15 517 / 25 727 (25 727) | 21 950 / 25 465 (25 465) |
| Premier token | 2 241 / 2 454 (2 108) | 7 243 / 14 461 (14 461) | 10 898 / 17 898 (17 898) |
| Tokens/s médians, flux mesurés | 17,09 sur 4 | 9,14 sur 3 | 6,04 sur 2 |
| Extraction et règles | 440 / 775 (374) | 452 / 740 (432) | 513 / 1 214 (421) |
| Matching assisté, repli inclus | 8 314 / 10 874 (7 163) | 20 360 / 25 677 (21 738) | 25 521 / 25 913 (24 509) |
| Amorces sourcées acceptées | 3/4 | 3/4 | 1/4 |
| Replis matching | 0/12 | 3/12 | 10/12 |
| Précision / rappel / F1 avec propositions, % | 88 / 84,6 / 86,3 | 100 / 80,8 / 89,4 | 100 / 69,2 / 81,8 |
| Lot mixte à 1 / 2 / 3 utilisateurs, s | 9,12 / 9,20 / 8,99 | 23,88 / 24,74 / 20,16 | 25,79 (repli) |
| Pics web / API / DB / IA, Mio | 16 / 147 / 27 / 856 | 16 / 143 / 29 / 2 421 | 15 / 226 / 51 / 4 134 |
| Pic système utilisé, Mio | 1 797 | 3 346 | 4 358 |
| vCPU IA moyens / pic | 2,60 / 3,52 | 3,08 / 3,52 | 3,38 / 3,54 |

- Les trois séries complètes donnent 24/24 tours exacts et 22 citations vérifiées chacune. Règles seules sur les offres, 18 vrais positifs, 0 faux positif, 8 omissions, soit 100 / 69,2 / 81,8 %. Le 1,5B ajoute quatre bonnes propositions et trois erreurs, le 4B trois bonnes propositions sans erreur supplémentaire. Les suggestions ne changent aucun score avant confirmation. Ce petit échantillon ne mesure ni satisfaction humaine ni endurance.
- Un lot mixte contient un matching et jusqu’à deux chats simultanés. Arrêt au premier repli en charge. La première sonde 7B par tunnel a donné un repli à 24 789 ms dès le premier utilisateur. Une série distincte à un utilisateur a enregistré neuf replis sur dix offres avant son arrêt volontaire au démarrage de la reprise côté serveur. Ces résultats partiels sont exclus des statistiques du tableau. À la fin des essais 4B, le chargement du 7B a déclenché le seuil de pression mémoire avant la première question. Aucun processus tué par manque de mémoire. Après stabilisation, le test 7B a repris sur le modèle déjà chargé avec le même seuil. Seule la durée maximale de la série est passée de sept à dix minutes. Les durées et limites des requêtes sont inchangées. Les statistiques de génération ne portent que sur les flux ayant fourni la mesure.
- Échantillonnage des cgroups toutes les deux secondes, pics incluant le cache. Le système est mesuré par différence entre RAM totale et disponible. Les pics ne sont pas additionnables. Limite de 25 s pour l’inférence, hors extraction et transport. Le 1,5B répond plus vite et propose davantage de faux positifs. Le 4B atteint déjà la limite sur certaines offres. Le pilote conserve le 7B. Ses 10 replis sur 12 et son F1 identique aux règles limitent son intérêt sur ce CPU. Les paliers 2 et 3 ont été annulés pour ce modèle. Pour une future ouverture, préférer les règles et réévaluer le 4B en option.

## Décision de mise en production

Conserver le pilote privé et le site public actuel. Une première version publique pourrait se limiter au chat documentaire, au matching standard et à l’OCR sur consentement. Les règles traitent correctement les 24 tours du corpus et leur F1 sur les offres égale celui du 7B dans ces conditions. Le 4B améliore le F1 de 7,6 points sur cet échantillon mais reste trop lent pour en faire un passage obligé. Le 1,5B ajoute trois faux positifs. Garder les suggestions facultatives derrière une validation humaine.

Avant toute ouverture, résoudre l’alerte de démarrage, confirmer les accès et le filtrage après redémarrage, vérifier les droits de diffusion des contenus et tester HTTPS, les abus et la charge sur la configuration retenue. La diffusion reste soumise à une décision séparée du propriétaire.

### Capacité de cohébergement

Au contrôle après redémarrage, 7 845 Mio de mémoire disponible et 178,55 Gio de disque libre. La mémoire disponible inclut du cache récupérable. Sur une lecture du groupe mémoire de llama.cpp après chargement du 7B, environ 3 391 Mio étaient anonymes et 4 419 Mio associés à des fichiers. Les pages des poids peuvent être évincées puis relues. Ce relevé diffère des pics pendant la série comparative, où les modèles ont été chargés successivement.

| Profil | Somme des plafonds CPU | Somme des plafonds RAM | Solde théorique avant OS et autres services |
| --- | ---: | ---: | ---: |
| Pilote avec inférence | 6 vCPU | 10 432 Mio | 0 vCPU et 1 528 Mio |
| Pilote sans inférence | 2,5 vCPU | 1 984 Mio | 3,5 vCPU et 9 976 Mio |

Ces plafonds ne réservent pas de ressources. Avec le 7B actif, aucune capacité CPU dédiée à un autre projet ne peut être garantie. Sans inférence et après un essai en charge conjointe, un second service limité à 2 vCPU et 4 Gio laisserait 1,5 vCPU et 5 880 Mio pour le système et les pointes. Ce scénario n’a pas été déployé. Prévoir des volumes, réseaux et secrets indépendants et surveiller la croissance des sauvegardes.

## Poste du propriétaire et confidentialité

- Depuis Windows et WSL par tunnel privé, santé vérifiée. Après redémarrage, la page, la santé et le profil répondent en 401 sans identifiants et en 200 avec authentification. Les deux CV sont identiques aux originaux. Les essais Chromium ont été rejoués dans les deux langues après redémarrage, sans erreur, requête tierce ni violation axe observée. Les quatre processus et les quatre groupes de conteneurs sont présents, sans arrêt par manque de mémoire. Chat via le tunnel, 24/24 tours et 22 références, médiane / p95 de 247 / 321 ms. Lots de 1, 2 et 3 chats, maximum par lot de 316, 404 et 664 ms. Repli déterministe contrôlé moteur arrêté.
- Chromium FR / EN sur le pilote distant, saisie manuelle et imports. TXT 28 / 25 ms, PDF natif 959 / 467 ms, scanné 1 368 / 1 274 ms, mixte 1 994 / 1 293 ms. Mesures côté navigateur, validation automatisée de l’OCR comprise. Contrôles mobile, clavier et zoom. Aucune erreur, requête tierce ni violation axe observée. Captures réservées au propriétaire.
- PDF natif, TXT et matching standard dans le navigateur. Questions et historique récent traités sur le VPS. Rendus PNG pour OCR et texte pour analyse assistée après accords distincts. Aucune conservation applicative prévue des documents ou échanges. Journaux Docker désactivés, aucun marqueur des 94 passages personnels détecté dans les fichiers frontend vérifiés. Les réponses sourcées peuvent reprendre les seuls passages approuvés derrière authentification.
- Refus 401 sans accès sur neuf chemins. Requêtes d’une autre origine et OCR sans accord refusés en 403. Analyse sans accord, image invalide ou question trop longue refusées en 422, sans reprise du texte dans les erreurs. Aucun cookie observé. Les cinq ressources publiques, dont les deux CV, restent identiques à GitHub Pages.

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

Médiane / p95 en millisecondes. Les colonnes natives reprennent [P4.4.2](../review/METRICS.md) avec son ancien moteur, son runtime et dix générations. Les essais Docker locaux et distants utilisent le nouveau moteur, quatre essais de génération sur des questions synthétiques d’établissement et d’employeur, et les mêmes douze offres. Les tailles d’échantillon et limites CPU diffèrent.

| Scénario | GPU local historique | 6 CPU locaux historiques | Docker local | Contabo |
| --- | ---: | ---: | ---: | --- |
| Chat déterministe | — | — | 92 / 243 | 247 / 430 |
| Chat enrichi | 1 282 / 2 131 | 10 109 / 11 962 | 13 430 / 16 545 | 21 950 / 25 465 |
| Premier token médian | 76 | 1 781 | 2 719 | 10 898 |
| Tokens/s médians | 52,3 | 7,3 | 4,9 | 6,04 |
| Extraction et règles | 177 / 364 | 170 / 244 | 230 / 430 | 513 / 1 214 |
| Matching assisté | 478 / 815 | 6 252 / 9 700 | 10 072 / 17 718 | 25 521 / 25 913 |
| F1 avec propositions | 100 % | 98,1 % | 98,1 % | 81,8 % |

### Résultats Docker locaux

- 24 tours corrects, 22 citations vérifiées, trois amorces validées sur quatre, une réponse documentaire conservée. Le chat enrichi est testé séparément dans le conteneur API. Le parcours courant reste déterministe.
- Sur 12 offres, précision / rappel / F1 des règles de 100 / 69,2 / 81,8 %. Avec propositions, 96,3 / 100 / 98,1 %. Un faux positif. Aucune modification du calcul avant confirmation. Évaluation synthétique sans validation humaine.
- Chromium FR / EN sur boucle locale avec authentification, TXT 29 / 30 ms, PDF natif 125 / 118 ms, PDF scanné 533 / 452 ms, mixte 519 / 501 ms. Les mesures de PDF sont côté navigateur et incluent la validation automatisée de l’OCR. Aucun accès externe, erreur ou violation axe observé. Captures privées hors Git.
- Arrêt du modèle, repli fonctionnel, retour à l’état sain en 5,96 s puis enrichissement confirmé. Les 267 entrées PostgreSQL correspondent à la source. Restauration isolée et persistance après recréation du conteneur DB vérifiées avant relance de l’API. Aucun marqueur des 94 passages personnels dans les fichiers du frontend Docker.
- 191 tests Vitest, 14 tests Python, vérification TypeScript, builds et 130 tours de recherche conformes. Les tests de recherche restent synthétiques. Aucun changement de la base approuvée ni du moteur de scoring.
