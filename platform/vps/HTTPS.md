# P4.5.C.1 · Recette HTTPS privée

**HTTPS_PRIVATE_BLOCKED** · La préparation est terminée. L’acquisition n’est pas confirmée. L’Afnic ne trouve pas d’enregistrement dans WHOIS et RDAP. Google Public DNS et Cloudflare ont répondu NXDOMAIN le 24 décembre 2026. Aucune modification DNS, ouverture de port ou commande de certificat public. Le site GitHub Pages reste la référence. Le pilote STANDARD fonctionne par tunnel.

## Domaine

Le [tarif .fr d’Infomaniak](https://www.infomaniak.com/fr/domaines/tarifs/fr) affiché depuis le poste en France est de 6,12 € TTC pour la première année puis 8,40 € TTC par an. Ce montant diffère du relevé précédent. Vérifier la devise, la promotion et le total au panier avant paiement. Commander seulement le domaine. Un résultat négatif du registre ne garantit pas la disponibilité commerciale.

Après confirmation de l’acquisition, sauvegarder la zone complète hors dépôt et relever la version du Manager avant de modifier les deux noms. Le [guide d’exploitation](README.md#3-p45c1--https-privé) décrit la procédure, la protection des accès, le certificat et le retour arrière.

| Type | Nom | Valeur prévue |
| --- | --- | --- |
| A | @ | IPv4 validée du VPS, conservée hors dépôt |
| CNAME | www | `mickaelvo.fr.` |

Aucun AAAA avant qualification IPv6. Conserver les autres enregistrements et ne pas créer de sous-domaines supplémentaires. Garder les nouvelles cibles indépendantes de GitHub Pages. Vérifier la zone autoritative, les réponses de Google et Cloudflare, les éventuels CAA et la fin du cache négatif avant activation.

## Contrôles effectués

- Configuration `349cdc3` transférée dans un dossier inactif, empreinte vérifiée. Le rendu Compose publie uniquement les deux ports TCP IPv4 80 et 443 de Caddy et la boucle locale de secours sur 8785. Aucun port de l’API, de PostgreSQL ni de llama.cpp. Le pilote en service reste celui de P4.5.C.
- [Recette Caddy isolée](check_https.py) sans réseau externe ni publication de port. Certificats pour les deux noms avec autorité privée, redirections HTTP et www avec conservation du chemin, protection de la page, des ressources et de l’API, réponses 401 et 200, en-tête anti-indexation, rejet des origines étrangères, suppression des identifiants avant transmission à l’API et maintien du tunnel. Les mêmes assertions réussissent après redémarrage de Caddy. Le retrait du complément rétablit uniquement l’accès authentifié en boucle locale.
- [Recette applicative](check_private.py) depuis le poste via le tunnel SSH authentifié. 24 tours conformes, 14 citations et 94 passages exclus. Refus des accès anonymes, des requêtes hors origine, des données sans consentement et des dépassements des limites. Le quota renvoie 429, la santé reste accessible, le budget de requêtes se rétablit après une minute. OCR, PDF natifs, scannés et mixtes, TXT, saisie manuelle, matching, potentiel, clavier, zoom et affichages FR/EN contrôlés dans Chromium. Un fichier dépassant 10 Mio a été rejeté avant envoi. Aucune erreur, requête tierce ni violation axe observée. Les 44 captures du tunnel restent privées.
- Tests locaux réussis, 191 Vitest, 15 Python, 130 tours de recherche historiques, TypeScript, build et audit des deux frontends. Les cinq ressources publiques, dont les deux CV, restent identiques. Les autorisations éditoriales et la configuration du modèle restent inchangées.
- Les minuteurs de démarrage et de sauvegarde sont actifs. Conserver les [preuves de récupération et la réserve cloud-init](RELEASE.md). Aucun redémarrage du VPS pour cette étape.

## Conditions avant ouverture

- [ ] Confirmer l’achat, sauvegarder la zone et vérifier les DNS depuis plusieurs résolveurs.
- [ ] Contrôler les ports et le filtrage réels, la validité des deux certificats et leur chaîne depuis l’extérieur. Confirmer le volume persistant, les validations ACME et le suivi de l’expiration.
- [ ] Vérifier les redirections, les refus 401 et les en-têtes sur le domaine réel. Rejouer les tests authentifiés des deux langues, des quotas et des imports puis conserver les captures HTTPS en privé.
- [ ] Confirmer le tunnel de secours, les sauvegardes et le retour en boucle locale. Vérifier séparément les droits de diffusion et les limites en charge. Maintenir les 11 fiches hors du périmètre recruteur.
- [ ] Obtenir une autorisation distincte pour tout retrait de l’authentification, changement de production ou fusion.
