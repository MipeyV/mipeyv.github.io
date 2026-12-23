# P4.5.A · Pilote privé OVHcloud

Préparation uniquement. [Résultats et réserves](RESULTS.md). Attendre l’autorisation P4.5.B avant location, installation distante ou DNS. Aucun changement sur GitHub Pages.

## 1. Choisir et protéger le serveur

La [fiche VPS-3](https://www.ovhcloud.com/fr/vps/) affiche 6 vCores, 12 Go de RAM, 100 Go SSD NVMe et un prix de départ de 12,48 € TTC par mois. La [France](https://www.ovhcloud.com/fr/vps/vps-france/) est proposée. Dans le [configurateur](https://www.ovhcloud.com/fr/vps/configurator/?planCode=vps-2027-model3), contrôler stock du centre français, durée minimale, reconduction, tarif hors promotion, options et total de 10 à 15 € TTC avant commande. Ces conditions précises restent **NON_VERIFIEE**. Choisir Ubuntu Server 24.04 LTS amd64. Vérifier `lscpu`, `free -b`, `df -h /` et `swapon --show`. Si 12 Go sont décimaux, ils représentent environ 11,18 Gio. Les plafonds cumulés font 10 432 Mio. Sans marge pour l’OS et Docker, commencer en mode règles.

1. Injecter uniquement la clé publique Ed25519 du poste. Contrôler l’empreinte hôte via la console OVHcloud. Tester un compte nominatif avec sudo dans une deuxième session et conserver un accès de secours.
2. Selon [Ubuntu OpenSSH](https://ubuntu.com/server/docs/how-to/security/openssh-server/), placer dans `/etc/ssh/sshd_config.d/00-pilot.conf` les directives `PermitRootLogin no`, `PubkeyAuthentication yes`, `PasswordAuthentication no` et `KbdInteractiveAuthentication no`, une par ligne. Contrôler `sudo sshd -t` et `sudo sshd -T`, puis `sudo systemctl reload ssh.service`. Retester avant de fermer la première session.
3. Sur le VPS neuf, appliquer les mises à jour. Autoriser SSH depuis le réseau admin vérifié avant d’activer le pare-feu, par exemple `sudo ufw allow from "$ADMIN_CIDR" to any port 22 proto tcp`, `sudo ufw default deny incoming`, `sudo ufw enable`. Vérifier IPv4 et IPv6, console ouverte. Laisser 80 et 443 fermés à ce stade.
4. Installer curl, ca-certificates, git, openssl, python3, puis suivre les [commandes APT officielles](https://docs.docker.com/engine/install/ubuntu/#install-using-the-apt-repository) pour le trousseau et le dépôt Docker signé. Installer `docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin`. Vérifier `sudo docker info` et `sudo docker compose version` (2.24.4 minimum pour la surcharge de ports). Garder Docker sous sudo. Aucun CUDA.

## 2. Installer en boucle locale

Utiliser une copie propre du SHA approuvé, détenue par root, dans `/srv/portfolio/app`. Relire les scripts avant exécution sous sudo. Les commandes suivantes partent de la racine du dépôt. Préserver les répertoires existants lors des mises à jour.

```bash
sudo install -d -m 750 /srv/portfolio /srv/portfolio/backups
sudo install -d -m 755 /srv/portfolio/models
sudo install -m 600 platform/vps/.env.example /srv/portfolio/pilot.env
sudo bash platform/vps/pilot.sh init
sudo bash platform/vps/pilot.sh rules
```

L’initialisation est unique. Elle refuse un dossier de secrets existant. Le fichier privé `/srv/portfolio/secrets/probe` contient l’accès pilote pour curl. Le consulter localement avec précaution, sans le copier dans les logs, la PR ou une ligne de commande. Pour le navigateur, ouvrir un tunnel `ssh -L 8785:127.0.0.1:8785 utilisateur@hote` puis visiter `http://127.0.0.1:8785`. Ne pas partager le compte.

- Transférer par SFTP les deux fragments Q4_K_M existants dans le seul dossier de poids. À défaut, après autorisation, récupérer uniquement les deux fichiers de la [révision Qwen](https://huggingface.co/Qwen/Qwen2.5-7B-Instruct-GGUF/tree/bb5d59e06d9551d752d08b292a50eb208b07ab1f). Les rendre lisibles pour l’UID 10001, par exemple propriétaire root, groupe 10001 et mode 0640. `sudo python3 platform/vps/weights.py /srv/portfolio/models` contrôle taille et SHA-256 du [manifeste](../../experiments/p34r1/config.json). Aucun autre fichier dans ce montage.
- Lancer `sudo bash platform/vps/pilot.sh deploy`, puis `sudo bash platform/vps/pilot.sh status`. Les images restent privées. `deploy` vérifie les poids, construit les images et teste les services. En cas d’échec de l’IA, relancer `rules`. La pile sert aussi les réponses documentaires si llama.cpp s’arrête.
- Au premier démarrage, PostgreSQL initialise un rôle applicatif distinct. FastAPI contrôle les entrées approuvées et synchronise la seule table dédiée `p4_kb` dans une transaction si elle diffère. Contrôler 264 entrées, 132 concepts, 34 sources, 11 fiches et trois lignes annexes. Ne migrer ni environnement local complet ni historique de conversations.
- Vérifier le pilote avec `sudo bash platform/vps/pilot.sh verify`. Tester en plus les PDF natifs, scannés, mixtes, le TXT et la saisie manuelle dans les deux langues. Rejouer les pannes et la charge du [rapport](RESULTS.md) sur le véritable serveur isolé avant toute ouverture.

## 3. HTTPS uniquement après autorisation distincte

Utiliser un sous-domaine dédié sous contrôle du propriétaire. Ne pas modifier le nom GitHub Pages. Sauvegarder la [zone DNS OVHcloud](https://github.com/ovh/docs/blob/develop/pages/web_cloud/domains/dns_zone_edit/guide.fr-fr.md), ajouter A vers le VPS et AAAA uniquement si IPv6 fonctionne. Vérifier la résolution et les éventuels CAA. Définir `P4_ORIGIN=https://sous-domaine` dans le fichier privé, avec le nom réel sans slash final.

Autoriser uniquement 80 et 443 TCP en plus du SSH restreint. [Les ports Docker peuvent contourner UFW](https://docs.docker.com/engine/network/packet-filtering-firewalls/). Filtrer aussi en amont et, avec le backend iptables, dans [DOCKER-USER](https://docs.docker.com/engine/network/firewall-iptables/) sur l’interface entrante, en conservant les connexions établies. Vérifier depuis un poste extérieur autorisé que seules les interfaces attendues répondent, en IPv4 et IPv6.

Exécuter `sudo bash platform/vps/pilot.sh deploy https`. La surcharge remplace la publication locale. [Caddy](https://caddyserver.com/docs/automatic-https) utilise les ports 80 et 443 pour les certificats et la redirection. Vérifier chaîne, redirection et refus 401 sur le site et l’API sans identifiants. Conserver [l’authentification](https://caddyserver.com/docs/caddyfile/directives/basic_auth). Ajouter `https` aux sous-commandes du pilote tant que cette origine est active.

## 4. Exploitation et retour arrière

- Contrôler quotidiennement `status`, `verify`, `sudo docker stats --no-stream`, espace, RAM, redémarrages et expiration TLS. L’absence de logs de contenu limite le diagnostic aux états, codes et compteurs. Une sonde dégradée ne redémarre pas à elle seule un conteneur.
- Chaque jour et avant mise à jour, réaliser une [sauvegarde PostgreSQL](https://www.postgresql.org/docs/16/backup-dump.html) et tester sa restauration avant changement du catalogue.

```bash
archive=/srv/portfolio/backups/kb-$(date -u +%Y%m%dT%H%M%SZ).dump
sudo bash platform/vps/postgres.sh backup "$archive"
sudo bash platform/vps/postgres.sh check "$archive"
```

La vérification restaure dans une base neuve aléatoire, compare l’empreinte des 267 lignes puis retire uniquement cette base de test. Chiffrer les copies hors serveur et conserver séparément les secrets. Tester une recréation de conteneur DB avec le même volume et vérifier l’empreinte **avant** de redémarrer l’API.

- Mise à jour avec un SHA relu et sauvegardé, puis `deploy` et `verify`. Conserver l’ancien SHA et ses images privées. En cas de régression, arrêter le pilote, reprendre la copie du SHA précédent et relancer avec la même configuration et les mêmes volumes. Le catalogue approuvé est reconstruit. En cas de corruption, restaurer d’abord dans une base isolée et valider avant toute bascule. Ne jamais utiliser `down -v` ou un nettoyage global.
- Pour revenir au public actuel, `sudo bash platform/vps/pilot.sh stop https` si l’origine est HTTPS, fermer les ports du pilote et rétablir les seuls enregistrements modifiés. Vérifier [GitHub Pages](https://mipeyv.github.io/) et les deux CV. Le site existant reste disponible pendant le pilote.

## Checklist avant ouverture

- [ ] SSH par clé, seconde session, pare-feu double pile et seuls ports de Caddy publiés.
- [ ] Projet Compose `portfolio45`, réseaux privés HTTP, SQL et IA, volumes et [secrets](https://docs.docker.com/compose/how-tos/use-secrets/) dédiés. Chaque futur projet a son propre périmètre. Aucun partage de base, de clé ni de socket Docker. Un seul proxy frontal pour 80/443 en cas de mutualisation.
- [ ] Contrôle d’accès sur toute l’application. Revoir séparément les droits de diffusion des témoignages avant un accès public. Ne jamais publier image API, cache de build, sauvegardes ou poids. Rejouer `python3 platform/vps/audit.py` après les deux builds.
- [ ] Consentements OCR et suggestions distincts. Aucune sauvegarde de requête. Pas de fichiers d’offre côté serveur, uniquement mémoire, flux et espaces temporaires volatils. Vérifier aussi les journaux de l’hébergeur et tout proxy ajouté.
- [ ] Limite globale du pilote de 60 POST par minute, six requêtes API actives, une inférence et un OCR à la fois. Excès refusés ou repli. Conserver le filtrage amont contre l’abus de l’authentification. Contrôler les délais, la capacité et la restauration avant décision.
