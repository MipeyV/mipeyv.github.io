# P4.5.C · Exploitation du pilote privé

[Décision de publication](RELEASE.md) · [Qualification initiale](PILOT.md) · [Référence locale P4.5.A](RESULTS.md). Le public reste sur GitHub Pages. Aucun domaine ou service tiers requis.

## 1. Contrôler et protéger le serveur

La commande du propriétaire indique Contabo Cloud VPS 6 en UE, 6 vCPU, 12 Go de RAM, 200 Go SSD, 9,96 € TTC par mois. Vérifier la machine livrée avec `bash platform/vps/host.sh inspect`. Les plafonds cumulés font 10 432 Mio. Sans marge pour l’OS et Docker, commencer en mode règles.

1. Vérifier la clé hôte via la [console Contabo](https://help.contabo.com/en/support/solutions/articles/103000407800-how-to-connect-to-your-server-using-vnc). Depuis WSL, utiliser une clé dédiée hors dépôt et installer uniquement la partie publique avec `ssh-copy-id`. Le propriétaire saisit tout mot de passe dans son propre terminal.
2. Préparer un administrateur non-root avec sudo. Conserver la session initiale et une voie de secours. Dans une seconde session par clé, tester `id -un` et `sudo id -u` avant tout durcissement. Prévoir un retour console si l’accès SSH échoue.
3. Sur Ubuntu 24.04 amd64 neuf, après relecture, exécuter `sudo bash platform/vps/host.sh install`. Le script applique les mises à jour et installe Docker Engine et Compose depuis le [dépôt officiel signé](https://docs.docker.com/engine/install/ubuntu/#install-using-the-apt-repository). Garder Docker derrière sudo.
4. Uniquement après validation de la seconde session et du port 22, lancer `sudo bash platform/vps/host.sh harden verified-admin-session`. Contrôler [UFW](https://ubuntu.com/server/docs/how-to/security/firewalls/) IPv4/IPv6, `sudo fail2ban-client status sshd`, `sudo sshd -T` et une nouvelle connexion. [OpenSSH](https://ubuntu.com/server/docs/how-to/security/openssh-server/) impose la clé et refuse root. [Journald](https://www.freedesktop.org/software/systemd/man/latest/journald.conf.html) est borné à 200 Mio sur disque, 64 Mio en mémoire et 14 jours. Ne jamais fermer l’accès initial avant le contrôle.

## 2. Installer en boucle locale

Utiliser une copie propre du SHA approuvé, détenue par root, dans `/srv/portfolio/app`. Relire les scripts avant exécution sous sudo. Les commandes suivantes partent de la racine du dépôt. Pour une livraison minimale par SSH, transférer une archive du commit qui contient les fichiers de build à la racine, src, public/cv, knowledge, experiments/p34r1/config.json, experiments/p35/{entry,corpus}.ts, les sources de platform, platform/review/reserved.json et platform/vps. Vérifier son empreinte avant extraction. Préserver les répertoires existants lors des mises à jour.

```bash
sudo install -d -m 750 /srv/portfolio /srv/portfolio/backups
sudo install -d -m 750 /srv/portfolio/models/7b
sudo install -m 600 platform/vps/.env.example /srv/portfolio/pilot.env
sudo bash platform/vps/pilot.sh init
sudo bash platform/vps/pilot.sh rules
```

L’initialisation est unique. Elle refuse un dossier de secrets existant. Le fichier privé `/srv/portfolio/secrets/probe` contient l’accès pilote pour curl. Le consulter localement avec précaution, sans le copier dans les logs, la PR ou une ligne de commande. Pour récupérer ce fichier en local, utiliser un flux SSH protégé et un fichier privé hors Git. Pour le navigateur, ouvrir un tunnel `ssh -L 8785:127.0.0.1:8785 utilisateur@hote` puis visiter `http://127.0.0.1:8785`. Ne pas partager le compte.

- Depuis le VPS, `sudo bash platform/vps/pilot.sh fetch 7b` récupère les deux fragments [Qwen officiels](https://huggingface.co/Qwen/Qwen2.5-7B-Instruct-GGUF/tree/bb5d59e06d9551d752d08b292a50eb208b07ab1f). [Le vérificateur](weights.py) contrôle la taille et le SHA-256 avant de rendre un fichier disponible au service. Répéter avec `1.5b` ou `4b` uniquement pour un comparatif. Le [4B officiel](https://huggingface.co/Qwen/Qwen3-4B-GGUF/tree/bc640142c66e1fdd12af0bd68f40445458f3869b) diffère de la conversion communautaire P4.4.2.
- Le mode permanent est **STANDARD**. La commande `rules` construit les images et arrête l’inférence. Pour revenir à ce mode avec les images déjà construites, utiliser `sudo bash platform/vps/pilot.sh standard`. Vérifier `sudo bash platform/vps/pilot.sh status`. Le serveur sert le chat documentaire et l’OCR. L’interface compare les compétences dans le navigateur.
- Pour **AI_ENHANCED**, récupérer les poids avec `fetch 4b` puis lancer `sudo bash platform/vps/pilot.sh enhanced` à la demande de l’opérateur. Rouvrir la section de comparaison. Une inférence simultanée, aucune requête en attente, repli immédiat en cas de saturation. À la fin de la session exécuter `standard`. Le conteneur IA ne redémarre pas au reboot. La commande historique `deploy` active le 7B et reste réservée aux essais privés.
- Au premier démarrage, PostgreSQL initialise un rôle applicatif distinct. FastAPI contrôle les entrées approuvées et synchronise la seule table dédiée `p4_kb` dans une transaction si elle diffère. Contrôler 264 entrées, 132 concepts, 34 sources, 11 fiches et trois lignes annexes. Ne migrer ni environnement local complet ni historique de conversations.
- Vérifier le pilote avec `sudo bash platform/vps/pilot.sh verify`. Tester en plus les PDF natifs, scannés, mixtes, le TXT et la saisie manuelle dans les deux langues. Rejouer les pannes et la charge du [rapport](RESULTS.md) sur le véritable serveur isolé avant toute ouverture.

**Traitement des données.** La lecture native des PDF, les TXT et le matching standard restent dans le navigateur. Un accord distinct autorise la transmission de la question et de cinq questions précédentes au maximum dans la même langue. Effacer retire cet accord. L’OCR transmet uniquement les rendus PNG nécessaires après accord. Le matching assisté envoie le texte après un autre accord. Aucun enregistrement des échanges dans la base ou les journaux applicatifs. Les suggestions du modèle nécessitent confirmation. Sur le VPS, le serveur exclut les 11 fiches du chat et de la recherche même avec un accès au pilote. La base complète reste interne. Vérifier les 170 entrées, 85 concepts et 18 sources accessibles au moteur recruteur.

**Qualification sans trafic utilisateur.** Après `fetch`, utiliser `sudo bash platform/vps/pilot.sh switch 7b` puis `sudo bash platform/vps/pilot.sh qualify`. La première commande arrête le modèle précédent avant de recréer le service. La seconde rejoue les scénarios synthétiques depuis le conteneur API. Surveiller `status` dans une autre session. Interrompre en cas de pression mémoire ou de perte de disponibilité. Revenir à STANDARD après toute comparaison. Pour rejouer les trois tailles avec échantillonnage des cgroups toutes les deux secondes, lancer `sudo bash platform/vps/trial.sh /srv/portfolio/mesures-$(date -u +%Y%m%dT%H%M%SZ)` avec les trois jeux vérifiés et sans trafic utilisateur. Après chaque chargement, le script attend au maximum une minute que la pression mémoire retombe. La série est bornée à dix minutes par modèle. Le garde-fou refuse toute nouvelle requête si la pression mémoire totale dépasse 1 % sur dix secondes ou s’il reste moins de 1 Gio disponible. Le script s’arrête en cas d’erreur. Contrôler le dernier modèle actif et exécuter `standard` après diagnostic. Les valeurs sont agrégées sans texte ni identifiant utilisateur.

Lancer `P4_PROBE=/chemin/prive/probe node platform/browser.mjs` dans WSL avec tunnel actif et fichier d’accès protégé en mode 600. Les captures restent hors Git.

## 3. P4.5.C.1 · HTTPS privé

Voir [la recette et les conditions d’ouverture](HTTPS.md). Le nouveau domaine est indépendant de GitHub Pages. Conserver `P4_ORIGIN=http://127.0.0.1:8785` dans le fichier privé. Le [complément Compose](https.yaml) garde cette écoute de secours et ajoute exclusivement les deux publications TCP IPv4 de Caddy. La [configuration du domaine](https.caddy) importe la même authentification pour le site, ses ressources, les CV et l’API. Elle rejette les origines étrangères avant de transmettre les demandes à l’API interne. Les hôtes de redirection ne servent aucun contenu du portfolio.

1. Après confirmation d’achat et avant modification, conserver la zone complète et sa version dans un espace privé. Vérifier les serveurs de noms délégués. [Infomaniak documente la restauration de la zone](https://faq.infomaniak.com/2051). Ne pas réinitialiser les paramètres mail. Conserver les TTL et valeurs antérieures.
2. En vue simple, modifier uniquement le A de la racine vers l’IPv4 validée du VPS et le CNAME www vers `mickaelvo.fr.`. Préférer un TTL de 300 secondes si proposé. Ne pas ajouter d’AAAA. Résoudre tout conflit existant avant d’agir. Ne pas remplacer un enregistrement indépendant. Vérifier les deux noms et CAA sur deux résolveurs publics. La durée dépend des caches, y compris les réponses négatives. Attendre la délégation et la bonne cible avant ACME.
3. Vérifier les accès, la sauvegarde, l’absence d’autre projet sur 80/443 et le filtrage IPv4/IPv6. Les [ports publiés par Docker](https://docs.docker.com/engine/network/packet-filtering-firewalls/) peuvent contourner UFW. Vérifier les liaisons Docker et le filtrage amont. L’API, la base et le modèle ne publient aucun port. Garder la console et le tunnel disponibles.
4. Mettre à jour la copie root des fichiers relus, dont les deux fichiers Caddy lisibles par le conteneur. Depuis cette copie, lancer `sudo env P4_EXPECTED_IPV4=ADRESSE_VALIDÉE bash platform/vps/private-https.sh enable`, avec l’adresse réelle hors Git. Le script suppose la présence du pilote STANDARD. Il sauvegarde PostgreSQL, recrée uniquement le proxy et contrôle les deux noms avec validation TLS. Le marqueur privé conserve le profil HTTPS pour les commandes ultérieures. Aucun changement de DNS ou de configuration SSH n’est exécuté par ce script.
5. [Caddy gère les certificats et le renouvellement](https://caddyserver.com/docs/automatic-https) avec son stockage persistant. Laisser les validations ACME accessibles. Contrôler périodiquement la chaîne, l’échéance, le renouvellement effectif et le volume. Ne jamais copier le contenu du volume dans le dépôt. Le contrôle automatique de démarrage vérifie aussi le refus 401 sur le domaine lorsque le marqueur est présent.

Depuis un poste extérieur, après validation indépendante des certificats et des cibles, exécuter les contrôles ci-dessous. Le test de quota sature volontairement le budget du pilote privé pendant une minute. Ne pas le lancer pendant une démonstration.

```bash
python3 platform/vps/check_private.py "$P4_PROBE" --rate
P4_PRIVATE_HTTPS=1 P4_PROBE="$P4_PROBE" node platform/browser.mjs
```

En cas d’erreur, `sudo bash platform/vps/private-https.sh rollback` rétablit le proxy en boucle locale et contrôle les ports et les CV. Vérifier depuis l’extérieur que les deux ports publics de l’application ne répondent plus. Restaurer uniquement les enregistrements modifiés, en respectant les éventuels changements intervenus depuis la sauvegarde. Conserver la zone, la base, les secrets et les volumes. Ne pas redémarrer le VPS pour cette opération.

## 4. Exploitation et retour arrière

- Contrôler quotidiennement `status`, `verify`, `sudo docker stats --no-stream`, espace, RAM, redémarrages et expiration TLS. L’absence de logs de contenu limite le diagnostic aux états, codes et compteurs. Une sonde dégradée ne redémarre pas à elle seule un conteneur.
- Chaque jour et avant mise à jour, réaliser une [sauvegarde PostgreSQL](https://www.postgresql.org/docs/16/backup-dump.html) et tester sa restauration avant changement du catalogue.

```bash
archive=/srv/portfolio/backups/kb-$(date -u +%Y%m%dT%H%M%SZ).dump
sudo bash platform/vps/postgres.sh backup "$archive"
sudo bash platform/vps/postgres.sh check "$archive"
```

Pour automatiser sur le serveur, installer les unités depuis une copie détenue par root. Vérifier les chemins avant activation. Le minuteur effectue la sauvegarde et le contrôle quotidiennement entre 04 h 15 et 04 h 30, heure du serveur.

```bash
sudo install -m 644 platform/vps/portfolio45-backup.{service,timer} /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now portfolio45-backup.timer
sudo systemctl start portfolio45-backup.service
sudo systemctl show portfolio45-backup.service -p Result
sudo systemctl list-timers portfolio45-backup.timer
```

La vérification restaure dans une base neuve aléatoire, compare l’empreinte des 267 lignes puis retire uniquement cette base de test. Transférer une copie chiffrée hors serveur et conserver séparément les secrets. Les snapshots fournisseur ne remplacent pas cette sauvegarde indépendante. Tester une recréation de conteneur DB avec le même volume et vérifier l’empreinte **avant** de redémarrer l’API.

- Mise à jour avec un SHA relu et sauvegardé, puis `rules` et `verify`. Conserver l’ancien SHA et ses images privées. En cas de régression, arrêter le pilote, reprendre la copie du SHA précédent et relancer avec la même configuration et les mêmes volumes. Le catalogue approuvé est reconstruit. En cas de corruption, restaurer d’abord dans une base isolée et valider avant toute bascule. Ne jamais utiliser `down -v` ou un nettoyage global.
- Pour retirer le domaine du pilote, utiliser la procédure de retour en boucle locale de la section 3. Vérifier [GitHub Pages](https://mipeyv.github.io/) et les deux CV. Le site existant reste disponible pendant le pilote.

### Contrôle après redémarrage

Conserver la console de secours, vérifier une seconde session par clé et terminer tout benchmark. Avant un redémarrage autorisé, lancer `sudo bash platform/vps/pilot.sh backup` puis `sudo bash platform/vps/pilot.sh verify`. Depuis le poste, rouvrir le tunnel une fois la clé hôte reconnue. Vérifier le nouvel identifiant de démarrage en privé et exécuter les contrôles suivants sur le VPS.

```bash
systemctl --failed
sudo systemctl is-active docker ssh fail2ban portfolio45-backup.timer
sudo sshd -T | grep -E '^(permitrootlogin|passwordauthentication|authenticationmethods|kbdinteractiveauthentication) '
sudo ufw status verbose
sudo fail2ban-client status sshd
sudo bash platform/vps/pilot.sh status
sudo bash platform/vps/pilot.sh verify
```

En STANDARD, attendre trois états sains, l’absence du modèle et la disponibilité de l’OCR, le refus SSH de root et des mots de passe et aucun port applicatif hors boucle locale. Contrôler également le dernier résultat de sauvegarde. Examiner les anomalies `cloud-init` en console privée avant de toucher au réseau ou aux accès. Le contrôle automatique vérifie le profil privé sur boucle locale. Il est lancé par un [minuteur](portfolio45-boot-check.timer) 90 s après démarrage. Installer depuis une copie détenue par root. Ne jamais rattacher le service lui-même à `multi-user.target`.

```bash
sudo install -m644 platform/vps/portfolio45-boot-check.{service,timer} /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemd-analyze verify /etc/systemd/system/portfolio45-boot-check.{timer,service}
sudo systemctl enable --now portfolio45-boot-check.timer
sudo systemctl show portfolio45-boot-check.timer -p LastTriggerUSec
sudo journalctl -b -u portfolio45-boot-check.service --no-pager -o cat
```

Vérifier sur le démarrage courant la séquence datée de `START` à `STANDARD_OK`. L’absence de fin ou un journal vide invalide le contrôle. Si le minuteur a déjà fonctionné, `sudo systemctl start portfolio45-boot-check.service` permet un essai manuel.

### Copie indépendante

Depuis le poste de confiance, vérifier l’empreinte du dump contrôlé après transfert par SSH, le chiffrer avec GnuPG et protéger séparément la clé hors Git. La copie indépendante exige une action distincte après chaque nouveau dump à conserver. Le minuteur journalier ne réalise que la sauvegarde et la restauration de test sur le VPS.

Pour une récupération, utiliser une instance PostgreSQL isolée, un compte local autorisé et une base neuve. GnuPG demande la clé en privé. Ne jamais écrire le mot de passe dans la commande.

```bash
set -o pipefail
createdb portfolio_restore_check
gpg --decrypt "$ARCHIVE" | pg_restore --no-owner --no-acl --exit-on-error --single-transaction -d portfolio_restore_check
psql -XAt -d portfolio_restore_check -c 'SELECT count(*) FROM p4_kb'
```

Comparer chaque entrée avec le catalogue du SHA sauvegardé ou son empreinte de référence avant de basculer. La base d’origine reste disponible pour retour arrière. Ne jamais restaurer directement sur une base en service.

## Checklist avant ouverture

- [ ] SSH par clé, seconde session, pare-feu double pile et seuls ports de Caddy publiés.
- [ ] Projet Compose `portfolio45`, réseaux privés HTTP, SQL et IA, volumes et [secrets](https://docs.docker.com/compose/how-tos/use-secrets/) dédiés. Chaque futur projet a son propre périmètre. Aucun partage de base, de clé ni de socket Docker. Un seul proxy frontal pour 80/443 en cas de mutualisation.
- [ ] Contrôle d’accès sur toute l’application. Revoir séparément les droits de diffusion des témoignages avant un accès public. Ne jamais publier image API, cache de build, sauvegardes ou poids. Rejouer `python3 platform/vps/audit.py` après les deux builds.
- [ ] Consentements OCR et suggestions distincts. Aucune sauvegarde de requête. Pas de fichiers d’offre côté serveur, uniquement mémoire, flux et espaces temporaires volatils. Vérifier aussi les journaux de l’hébergeur et tout proxy ajouté.
- [ ] Limite globale du pilote de 60 POST par minute, six requêtes API actives, une inférence et un OCR à la fois. Excès refusés ou repli. Conserver le filtrage amont contre l’abus de l’authentification. Contrôler les délais, la capacité et la restauration avant décision.
