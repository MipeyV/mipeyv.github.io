# P4.5.B.1 et P4.5.C · Revue du 24 décembre 2026

**PASS_WITH_RESERVES pour le VPS. READY_WITH_RESERVES pour la préparation publique.** Le candidat `341cacc` fonctionne en STANDARD derrière authentification sur boucle locale. Les changements suivants concernent la qualification et le guide. Maintenir le site GitHub Pages et réserver toute mise en ligne à une décision séparée. [Exploitation](README.md) · [Mesures historiques](PILOT.md).

## Démarrage et récupération

Le contrôle manuel initial a confirmé les quatre conteneurs sains, les journaux Docker désactivés et les protections SSH. L’ancien service attendait `cloud-final.service`, lui-même ordonné après `multi-user.target` qui attendait le contrôle. Le nouveau [minuteur](portfolio45-boot-check.timer) démarre le [service](portfolio45-boot-check.service) 90 secondes après le démarrage sans l’inscrire parmi les prérequis de cette cible.

- Console de secours et deuxième accès par clé contrôlés avant modification. Sauvegarde et restauration avant le redémarrage confirmé par le propriétaire. L’identifiant de démarrage a changé. Déclenchement le 24 décembre à 09 h 45 min 25 s UTC, fin à 09 h 45 min 32 s. Le marqueur de succès du démarrage courant a été écrit après exécution du [contrôle](boot-check.sh). Aucune unité en échec.
- Clé obligatoire, root et mots de passe SSH refusés. UFW IPv4/IPv6, Fail2ban et minuteur de sauvegarde actifs. PostgreSQL, API et Caddy sains, journaux Docker désactivés, modèle arrêté, santé OCR, deux CV et requêtes FR/EN validés. Caddy écoute uniquement en boucle locale. Le tunnel fonctionne depuis Windows et WSL.
- La commande finale de `bootcmd` issue des données NoCloud tentait de signaler un démon SSH encore absent. La correction locale, précédée d’une copie de secours, vérifie que le service est actif puis valide sa configuration avant rechargement. Aucune modification du réseau ni désactivation permanente de cloud-init. Au redémarrage, [le générateur](https://docs.cloud-init.io/en/24.2/howto/status.html) n’a trouvé aucune source et a ignoré cloud-init. La commande corrigée n’a donc pas été exécutée à ce démarrage. Quatre simulations isolées ont vérifié l’absence de service, le succès, la configuration invalide et l’échec du rechargement. Contrôler à nouveau si la source réapparaît ou si l’hébergeur régénère sa configuration. Ne pas forcer une réinitialisation.
- Sauvegarde quotidienne et restauration isolée contrôlées. La copie GnuPG hors serveur a été déchiffrée et restaurée dans un PostgreSQL local temporaire. Ses 267 entrées correspondent à la source. Une nouvelle copie a été vérifiée par empreinte. Les transferts hors serveur restent manuels. Les étapes de récupération figurent dans le guide.

## Profils mesurés sur le VPS

[Protocole](profiles.py) sur données synthétiques, trois lots de 1, 2 et 3 chats, puis deux offres identiques entre profils. Les latences incluent le proxy sur le VPS. Le CPU moyen cumule les conteneurs du portfolio. La RAM système est le maximum des relevés ponctuels de RAM totale moins disponible, hors chargement. Les offres sont envoyées à l’API par le banc de test uniquement. Le matching standard réel est exécuté dans le navigateur.

| Profil | Chat médian / max | Deux appels matching | CPU moyen | RAM système |
| --- | ---: | ---: | ---: | ---: |
| STANDARD | 569 / 727 ms | 796 / 534 ms | 1,33 vCPU | 774 Mio |
| STANDARD avec charge isolée | 397 / 505 ms | 846 / 536 ms | 1,22 vCPU | 3 615 Mio |
| AI_ENHANCED, 4B | 461 / 572 ms | 23,74 / 20,14 s | 3,40 vCPU | 3 135 Mio |

L’activation du 4B officiel a pris 23,63 s avec vérification des poids, dont 13,00 s pour recréer le service et obtenir une sonde positive. Les deux appels ont abouti sans repli. Après une pause contrôlée de 15 s, le déchargement a pris 1,03 s. La RAM système est revenue à 770 Mio. L’activation est réservée à l’opérateur. Le test simule la période d’inactivité, sans démon permanent ni droit Docker accordé au navigateur. Les poids 1,5B et 7B restent disponibles pour essais privés.

**Choix recommandé.** STANDARD en continu. L’assistant reste documentaire. L’analyse approfondie est proposée uniquement lorsque le modèle est disponible. L’utilisateur peut continuer sans attendre. Une seule inférence, aucune file en attente, repli en cas de saturation ou d’erreur, limite de génération de 25 s, requête API bornée à 35 s. Les propositions restent soumises à confirmation. Sur les douze offres historiques, le F1 avec propositions du 4B atteignait 89,4 % avec trois replis. Ce jeu restreint ne permet pas de généraliser ce classement.

**Cohébergement.** Avec 6 vCPU et 11 960 Mio, les plafonds STANDARD de 2,5 vCPU et 1 984 Mio et ceux d’un second MVP de 2 vCPU et 4 096 Mio laissent 1,5 vCPU et 5 880 Mio avant le système. La charge synthétique a utilisé 2 vCPU et 2 828 Mio sous plafond de 4 Gio, dans une unité temporaire sans réseau partagé et sous utilisateur dynamique. Le portfolio est resté disponible. Cette courte série ne prouve ni gain de vitesse sous charge ni tenue à 4 Gio ou en endurance. Ne pas cumuler un budget CPU garanti pour le second projet avec le profil IA actuel. Avant cohébergement, tester la charge réelle et vérifier séparément limites, sauvegardes et isolation. Prévoir un projet Compose, un réseau interne, une base, des volumes et des secrets distincts par application. Aucun autre projet déployé.

## Périmètre recruteur

- Proposer à la validation les CV publics FR/EN, le profil professionnel, les expériences, formations, projets, compétences, autoévaluations identifiées, liens professionnels et explications du matching. La vue serveur autorise uniquement les sources CV et portfolio approuvées, soit 170 entrées sur 85 concepts et 18 sources. Les 11 fiches personnelles et 94 passages restent exclus de la recherche et du chat, y compris derrière l’authentification du pilote. Le détail de revue est remis en privé au propriétaire. Ne pas publier les images internes, la base, les données d’administration ou les captures du pilote.
- Accord distinct pour le chat et son historique récent, l’OCR et l’analyse facultative. PDF natif et TXT lus localement. Pas de stockage applicatif des conversations, annonces ou rendus. La langue seule persiste dans le navigateur. Aucun appel tiers observé. Les contrôles portent sur l’application et ses conteneurs, sans audit des systèmes du fournisseur.
- Après redémarrage, 7 chemins refusés sans identifiants, 3 contrôlés en 200 avec accès. 24/24 tours conformes au périmètre recruteur, dont quatre refus de contenu personnel et 14 citations contrôlées. Chat séquentiel par tunnel, médiane 265 ms et p95 341 ms. Tests des deux routes de recherche, des demandes hors périmètre, de l’origine, des consentements et de la non-reprise des données dans les erreurs. Aucun marqueur des témoignages dans les deux builds web vérifiés.
- Chromium FR/EN, mobile et bureau, clavier, zoom et axe. Saisie, TXT, PDF natif, scanné, mixte, OCR, validation et potentiel d’apprentissage. Aucune erreur ni violation axe observée. 44 captures privées. Tests locaux réussis, 191 Vitest, 15 Python, 130 tours de recherche historiques, TypeScript et builds. Les cinq ressources GitHub Pages sont identiques, CV inclus.

## Domaine et décision de publication

Privilégier un domaine personnel court en .fr, sans accent. Conserver la racine pour le portfolio, rediriger www vers la racine et réserver des sous-domaines par projet. Les tarifs TTC affichés ont été relevés le 24 décembre 2026. Vérifier la disponibilité, les conditions de promotion et la fiscalité au panier avant décision.

| Bureau d’enregistrement | Première année | Renouvellement annuel | Total sur trois ans à prix constant |
| --- | ---: | ---: | ---: |
| [Infomaniak](https://www.infomaniak.com/fr/domaines/tarifs/fr) | 5,10 € | 7,00 € | 19,10 € |
| [OVHcloud](https://www.ovhcloud.com/fr/domains/tld/fr/) | 5,99 € | 9,35 € | 24,69 € |

1. Valider le nom, le budget, les droits de diffusion des contenus et le mode STANDARD. Sauvegarder la zone DNS et la configuration en service. Préserver GitHub Pages à son adresse actuelle.
2. Après autorisation, créer A à la racine vers le VPS, AAAA seulement après validation IPv6 et CNAME www vers la racine. Déclarer explicitement chaque nom dans Caddy. Pour www, ajouter un bloc séparé sur le modèle ci-dessous en remplaçant les deux noms réservés. Aucun joker, routage générique ou interface d’administration publiée.

   ```caddyfile
   www.example.org {
       redir https://example.org{uri} permanent
   }
   ```

3. Suivre la procédure [HTTPS](README.md) en préproduction protégée. Seul Caddy reçoit 80/443. Le [test isolé](check_https.py) avec autorité privée, nom réservé et sans port publié a validé la chaîne locale, la redirection 308, le refus 401 sur quatre chemins et la réponse authentifiée 200 sans cache. La résolution publique, ACME, le renouvellement et le filtrage depuis Internet restent à vérifier. L’API limite les POST à 60 par minute au total et six appels actifs. Un OCR à la fois, rendus limités à 5 Mio et 5 millions de pixels. Navigateur limité à 10 Mo, 30 pages et 30 000 caractères. Compléter le filtrage en amont et le tester avant de retirer l’authentification.
4. Après revue distincte seulement, autoriser le trafic public sur la vue recruteur. Tester le nouveau nom, la redirection, les deux CV, les refus et les parcours. En cas d’incident, remettre l’authentification, fermer les ports du pilote, restaurer la zone précédente et reprendre la version privée sur boucle locale. Orienter vers GitHub Pages pendant le retour arrière. Ne pas pointer directement un domaine non configuré vers Pages.
