# P3.6.A/B · Contact et mesure d’audience

Étude du 23 décembre 2026. Documentation officielle et tarifs consultés à cette date, sans compte ni essai activé. Base P3.5.A/B `ad186fe69c08b7d5f89a6d79173ef92f33551175`. La [PR 19](https://github.com/MipeyV/mipeyv.github.io/pull/19) reste indépendante, en attente de contributions humaines.

**Décision proposée · STATIC_PLUS_MANAGED_CONTACT**. Conserver GitHub Pages et LinkedIn. Après accord, essayer Form.taxi Free pour recevoir les demandes volontaires. Ajouter séparément GoatCounter hébergé uniquement si la configuration sans sessions et les conditions de confidentialité sont vérifiées. Coût initial visé de 0 €/mois. Aucun besoin actuel de serveur, de compte visiteur ou de nouvelle interface d’administration.

Le critère décisif est de recevoir une demande même si la personne n’utilise pas LinkedIn. Un simple clic ne permet pas de confirmer l’envoi. La contrainte économique vient du nombre de demandes, bien avant celui des pages vues.

## 1 · Parcours proposé et flux

1. Laisser « Me contacter sur LinkedIn » et ajouter « Signaler mon intérêt » / « Express interest ». Aucun appel au prestataire avant envoi. Un clic ouvre une fiche bilingue, accessible au clavier, indépendante de l’assistant et du matching.
2. Choix entre un signal simple sans coordonnées et une demande de rappel. Pour le rappel uniquement, exiger un email professionnel. Message facultatif limité à 1 000 caractères. Ni nom obligatoire, ni pièce jointe, ni copie de la conversation ou de l’offre. Prévenir de ne pas saisir de données sensibles. Même un signal sans email implique des métadonnées réseau.
3. Afficher finalité, destinataires, durées et droits avant « Envoyer ma demande » / « Send request ». Permettre l’annulation sans envoi. Transmettre uniquement le choix et les champs utiles par HTTPS, sans paramètres d’URL. Ne jamais inclure les champs dans les journaux applicatifs ou statistiques.
4. Désactiver le double envoi. Annoncer « Demande acceptée » après confirmation applicative, sans promettre une lecture ou une livraison email. En cas de délai incertain, l’indiquer sans réessai automatique. Proposer LinkedIn même en cas de refus des statistiques, panne, spam ou quota. Effacer les champs au succès ou à l’annulation.
5. Le propriétaire reçoit une notification de demande, jamais une notification de visite. Préférer un avis minimal si possible. À défaut, traiter le message reçu comme une deuxième copie à purger. Ne pas envoyer de réponse automatique à une adresse non vérifiée.

| Flux futur | Destinataire et données | Conservation proposée |
|---|---|---|
| Navigation → Pages | Fichiers statiques, métadonnées HTTP de l’hébergeur | Pas de journal applicatif ajouté. Les traitements de l’hébergeur restent distincts. |
| Questions, PDF/TXT, matching → navigateur | Mémoire locale uniquement, aucune transmission de contenu | Réinitialisation ou rechargement |
| Action autorisée → GoatCounter | Compteur prédéfini, éventuellement canal grossier. IP et en-têtes nécessairement visibles pendant le transport | Agrégats 90 jours visés, vérifier la purge avant activation |
| Envoi volontaire → Form.taxi → Mailjet → boîte privée | Champs choisis, IP, navigateur, heure, origine et localisation approximative côté formulaire | Régler 30 jours dès le départ. Supprimer plus tôt si inutile. Boîte et corbeille à purger séparément dans les 30 jours après clôture, sauf nécessité documentée. |
| Propriétaire → deux consoles privées | Statistiques agrégées d’un côté, demandes de l’autre | Pas d’identifiant commun, d’export public ni de rapprochement temporel |

## 2 · Architectures et arbitrages

| Option | Exploitation et données | Notification, protection et évolution |
|---|---|---|
| A · [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) + LinkedIn ou mailto | Faible. Pas de base applicative. Pages a une limite indicative de 100 Go/mois. Conservation, localisation et suppression chez le réseau social ou le fournisseur mail. | Notifications selon le compte. Mailto expose l’adresse au spam et dépend du client local. Aucun accusé fiable côté site. Aucun secret, accès privé ou RAG côté serveur possible seul. |
| A · [Form.taxi](https://form.taxi/en/plans) | Faible. 3 formulaires, 40 soumissions/mois, 5 destinataires possibles. Compte propriétaire privé. [Hébergement allemand et envoi Mailjet UE](https://form.taxi/en/privacy). Conservation réglable à 30, 90 ou 365 jours, défaut 365. Effacement manuel possible. | Email et filtre antispam inclus. Une seule destination fixe. Formulaire public susceptible d’abus. Ne fournit pas d’authentification visiteur ou de RAG. |
| A · [Formspree](https://formspree.io/plans/) | Gratuit ciblé test, 50/mois, historique accessible 30 jours. Personal 200/mois. [Traitements aux États-Unis possibles](https://formspree.io/legal/privacy-policy/). Vérifier l’effacement effectif indépendamment de la fenêtre d’affichage. | Email, filtre basique, restriction de domaine. Même limite d’évolution. |
| A · [Web3Forms](https://web3forms.com/pricing) | 250/mois gratuits. [Conservation](https://web3forms.com/privacy) par défaut trois ans, réglable dès sept jours. [Transferts vers l’Inde](https://web3forms.com/dpa) et formalités contractuelles à examiner. | [Antispam serveur](https://docs.web3forms.com/getting-started/customizations/spam-protection), email. Plus de marge gratuite, coût de conformité supérieur. |
| B · [Workers](https://developers.cloudflare.com/workers/platform/pricing/) + [D1](https://developers.cloudflare.com/d1/platform/pricing/) facultatif | Moyen. 100 000 appels/jour, 10 ms CPU/appel. D1 gratuit 5 Go, 5 M lectures et 100 000 écritures de lignes/jour. Choisir la [juridiction UE](https://developers.cloudflare.com/d1/configuration/data-location/) dès création. Elle ne localise pas tout le trafic Worker. | Relais email sans base au début. Validation serveur, limite de débit, dédoublonnage. D1 pour invitations révocables et purge programmée. Passerelle RAG possible, inférence séparée. |
| B/C · [Supabase Edge Functions](https://supabase.com/docs/guides/functions/pricing) avec [Postgres et Auth](https://supabase.com/pricing) | Moyen. Alternative serverless puis backend managé. Gratuit 500 000 appels/mois, base 500 Mo, 50 000 utilisateurs actifs/mois. [Francfort](https://supabase.com/docs/guides/platform/regions) disponible. Pause après une semaine d’inactivité, risque pour le contact. | Fonction de contact et API mail. Accès par ligne fermé par défaut, purge SQL planifiée, invitations et recherche documentaire privées possibles. |
| C · [Firebase](https://firebase.google.com/pricing) | Moyen à élevé. Firestore 1 Gio, 50 000 lectures et 20 000 écritures/jour gratuites. [Paris](https://firebase.google.com/docs/firestore/locations) possible pour Firestore. Examiner Auth et logs séparément. | Auth, règles fermées et fonction de validation avant email. Prévoir Blaze avec facturation pour Cloud Functions, alertes et suppression programmée. RAG via service séparé. |
| D · FastAPI + SQLite sur [Droplet](https://www.digitalocean.com/pricing/droplets) | Élevé. Dès 4 USD/mois pour 512 Mio, 1 vCPU et 10 Gio disque. Sélectionner une région UE, tester la mémoire. Correctifs, TLS, surveillance, sauvegardes chiffrées et purge à gérer. | Proxy avec quotas, relais mail, auth via fournisseur éprouvé. Souplesse Python pour orchestrer un futur RAG. Le petit VPS ne dimensionne pas l’inférence. |

Pour B à D, utiliser un secret serveur et un expéditeur vérifié. [Resend](https://resend.com/pricing) offre 3 000 emails/mois, plafond 100/jour, conservation annoncée 30 jours. Pro dès 20 USD/mois puis 0,90 USD par millier supplémentaire. Vérifier domaine d’envoi, résidence des messages, logs et sous-traitants. Un domaine contrôlé peut être payant. Rien de cela n’est nécessaire avec les notifications incluses de Form.taxi.

## 3 · Mesure d’audience et tableau de bord

| Service hébergé | Fonctions et limites | Conclusion |
|---|---|---|
| [Cloudflare Web Analytics](https://developers.cloudflare.com/web-analytics/about/) | Gratuit, pages, sources et performance, sans changement DNS. [Six mois accessibles, échantillonnage et absence d’événements personnalisés](https://developers.cloudflare.com/web-analytics/faq/). | Insuffisant pour le matching, les CV et l’assistant. |
| [GoatCounter](https://www.goatcounter.com/) | Gratuit par dons pour usage public raisonnable, aucun quota contractuel chiffré retenu. [Événements](https://www.goatcounter.com/help/events), périodes et référents. [Agrégats en Finlande et Allemagne](https://www.goatcounter.com/help/privacy), suppression du compte, sauvegardes résiduelles jusqu’à 30 jours. | Premier choix conditionnel. Désactiver [sessions](https://www.goatcounter.com/help/sessions), vues individuelles, dimensions techniques et partage public. Vérifier la rétention granulaire et le contrat. |
| [Umami Cloud](https://umami.is/pricing) | Hobby gratuit, un site, 100 000 événements/mois, six mois. Pro 20 USD/mois, 1 M puis 0,00003 USD/événement, essai 14 jours. Événements et rapports détaillés. | [Identifiant de session dérivé de l’IP et du navigateur, paramètres URL traités](https://docs.umami.is/docs/metric-definitions). Écarter la configuration standard. |
| [Plausible](https://plausible.io/) | Objectifs et événements, Starter 9 USD/mois à 10 000 unités, essai 30 jours. [Pages et événements cumulés](https://plausible.io/docs/subscription-plans), changement demandé après deux mois consécutifs au-dessus du seuil. | [Empreinte quotidienne dérivée du domaine, de l’IP et du navigateur](https://plausible.io/data-policy). Écarter ce dédoublonnage pour ce mandat. |
| Compteurs propres via Worker | Incréments par jour et nom fermé dans D1. Aucun identifiant visiteur requis. | Repli si le SaaS ne permet pas la minimisation. Nécessite protection contre les faux événements et restitution privée. |

[Ouvrir la maquette hors ligne](dashboard.html) après téléchargement. Les boutons modifient la période et le détail journalier. Les chiffres sont fictifs. L’aperçu rassemble les indicateurs pour décider, sans reproduire exactement une console fournisseur. En exploitation, utiliser la vue native GoatCounter, ses événements et ses sources, puis le compteur de l’archive Form.taxi pour les demandes. Aucun tableau de bord à héberger. Vérifier en navigation privée que les vues, exports et liens partagés sont inaccessibles sans authentification.

| Compteur | Déclenchement proposé |
|---|---|
| `page_view` | Une fois au chargement autorisé, jamais au changement de langue ou d’ancre. Rechargements compris. |
| `cv_download_click` | Activation d’un lien CV, variante fixe FR ou EN. Ne prouve ni téléchargement abouti ni lecture. |
| `assistant_open` | Première ouverture explicite, y compris via suggestion ou saisie directe. |
| `assistant_interaction` | Un tour soumis, sans texte, thème, longueur, identifiant de suggestion ou statut. |
| `matching_open` | Première action sur l’outil déjà visible, saisie ou activation de l’import. Le défilement seul ne compte pas. |
| `matching_completed` | Une analyse terminée, sans score, technologie, fichier ni résultat. Exclure les simples rendus. |
| `project_link_click` | Activation d’un projet, code fixe parmi les trois projets publics. |
| `contact_click` | Activation de LinkedIn ou ouverture du formulaire. Aucune notification. |
| `contact_request_sent` | Demande acceptée confirmée par le service. Compter séparément dans son archive, retirer les spams et doublons connus. Pas de pixel de succès. Ni réception email ni lecture garanties. |

Utiliser les noms fixes comme événements, avec suffixes fermés pour les variantes. Pour l’acquisition, classement local facultatif en LinkedIn, GitHub ou autre/inconnu, sans conserver le référent brut. Aucun UTM. Renoncer au canal si son calcul ou sa transmission introduit une information excessive. Les bloqueurs, refus et robots biaisent ces volumes. Aucune déduction de visiteurs uniques, de profession ou de taux de conversion individuel.

## 4 · Budget mensuel

Hypothèse de planification, sans mesure réelle. Une visite représente un chargement et trois actions en moyenne, avec une demande pour 100 visites. Une notification par demande. Volumes répartis dans le mois, hors spam. Prix mensuels catalogue hors taxes éventuelles, sans conversion de devises, travail humain, domaine, sauvegarde additionnelle ou inférence. Les lignes sont des alternatives.

| Scénario | 100 visites | 1 000 | 10 000 |
|---|---:|---:|---:|
| Unités analytics / demandes | 400 / 1 | 4 000 / 10 | 40 000 / 100 |
| Pages + LinkedIn seuls | 0 € | 0 € | 0 € |
| **Pages + GoatCounter + Form.taxi** | **0 €** | **0 €** | **15 €** |
| Formspree seul, quota minimal | 0 USD | 0 USD | 15 USD |
| Web3Forms seul | 0 | 0 | 0 |
| Cloudflare Analytics, GoatCounter ou Umami Hobby seuls | 0 | 0 | 0 |
| Plausible seul, enveloppe Starter | 9 USD | 9 USD | 19 USD |
| Worker ou Supabase Free + email gratuit | 0 | 0 | 0 |
| Firebase Blaze + email gratuit | ≈ 0 | ≈ 0 | ≈ 0 |
| FastAPI + email gratuit | ≥ 4 USD | ≥ 4 USD | ≥ 4 USD |

- [Form.taxi](https://form.taxi/en/plans) continue de stocker après 40 soumissions mais bloque la consultation du surplus. Vérifier le compteur dès 30, maintenir LinkedIn et couper le formulaire avant saturation si aucune dépense validée. Standard 1 000/mois, 15 € mensuels ou 12 €/mois en annuel. À 10 000 visites et 0,3 % de demandes, 30 envois restent gratuits. À 1 %, le seuil gratuit est atteint dès 4 000 visites. Pas de mise à niveau automatique proposée.
- Web3Forms stoppe les réceptions après 250 jusqu’au mois suivant ou changement de formule. Formspree Personal couvre 200, Professional 2 000 à 30 USD. Aucun dépassement gratuit présumé. Plausible à 40 000 unités est budgété au [palier 100 000](https://ingress.lb.plausible.io/plausible-umami-fathom-simple-analytics), à reconfirmer au devis.
- Les limites journalières priment sur les moyennes. Workers payant dès 5 USD/mois, 10 M requêtes et 30 M ms CPU puis 0,30 et 0,02 USD par million respectivement. Supabase Pro dès 25 USD, 2 M fonctions puis 2 USD/million. Firebase exige une facturation active pour le scénario complet, coûts techniques possibles même à faible trafic. Aucun crédit d’essai intégré aux estimations.

## 5 · Conditions de validation et évolution

**Confidentialité.** La [CNIL](https://www.cnil.fr/fr/cookies-solutions-pour-les-outils-de-mesure-daudience) réserve l’exemption à la mesure strictement nécessaire pour le seul éditeur, avec statistiques anonymes, sans recoupement, suivi intersites ni transmission de données non anonymes à des tiers. Elle recommande information, durée des traceurs limitée par exemple à 13 mois sans prolongation automatique et conservation des informations au plus 25 mois, à réexaminer. Ces durées ne justifient pas de conserver aussi longtemps. Documenter chaque finalité. Les actions de recrutement peuvent dépasser la seule audience. Par défaut, [consentement préalable](https://www.cnil.fr/fr/cookies-et-autres-traceurs/regles/cookies/que-dit-la-loi) pour la mesure facultative, refus aussi simple, retrait accessible, aucune dépendance du contact au consentement. Sans cookie ne signifie pas exempté.

Pour le contact, documenter la base légale adaptée, par exemple intérêt légitime de répondre après mise en balance, ou mesures précontractuelles si réellement applicables. Informer en FR/EN du responsable, des finalités, données facultatives, destinataires, transferts, durées, droits, moyen d’exercice et recours CNIL. Vérifier [RGPD, articles 5, 6, 13, 28, 32 et 44 suivants](https://eur-lex.europa.eu/eli/reg/2016/679/oj/fra), contrats, sous-traitants, boîte destinataire et transferts hors EEE avant toute activation. Toute impossibilité de minimisation conduit à laisser le composant désactivé.

**Contrôle technique.** Le [script GoatCounter](https://www.goatcounter.com/help/js) peut inclure la requête URL par défaut. Exiger envoi manuel, sessions désactivées globalement et par événement, chemin et titre constants, référent neutralisé, aucun identifiant, empreinte, attribut publicitaire ou paramètre libre. Vérifier également l’en-tête HTTP Referer. Préférer un envoi minimal maîtrisé pour éviter de donner à un script tiers accès au DOM contenant les documents. Aucune question, offre, résultat, donnée de santé ou information sur le handicap, même indirecte. Tester avec marqueurs fictifs dans URL, fichier, question et formulaire. Examiner toutes les requêtes avant accord, après refus et retrait, puis vérifier les données réellement conservées. Si les garanties échouent, abandonner le traceur.

**Sécurité.** Activer MFA lorsque disponible, accès propriétaire uniquement. Les identifiants de formulaires publics sont copiables. Vérifier filtrage serveur, restrictions de provenance, taille, types, débit, rejet de pièces jointes, absence de relais vers un destinataire arbitraire et procédure de purge. Les contrôles navigateur ne suffisent pas. Traiter les messages comme texte non fiable. Si le risque d’abus ou la géolocalisation imposée par Form.taxi est inacceptable, conserver LinkedIn puis proposer un Worker avec validation stricte, réponses génériques, limitation temporaire, secrets serveur et logs expurgés. [Recommandations OWASP](https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html).

**Accès futur.** Pour de nouveaux contenus privés uniquement, invitation ponctuelle expirante, révocation, authentification gérée, autorisation côté serveur à chaque accès, stockage privé distinct, aucune inclusion dans Git, le bundle ou un cache public. Vérifier également les droits avant recherche, génération et citation. Ni l’historique GitHub, ni les copies de la KB déjà diffusée ne redeviennent confidentiels. Pour un futur RAG, préférer Supabase si comptes et corpus privés deviennent nécessaires, avec traitement distant distinct soumis à autorisation, quotas et coûts propres. Ne jamais réutiliser automatiquement les conversations ou documents locaux.

**Ordre proposé.** Valider d’abord les flux, prestataires et budget. Après accord distinct, tester le contact en environnement isolé avec données fictives, réception, panne, spam, quota et suppression. Ensuite seulement, tester les compteurs sans sessions et l’accès privé aux consoles. Revoir mensuellement volumes, purges et utilité. Revenir aux seuls liens professionnels en cas d’incident. Envisager un backend seulement si contrôle d’accès, garanties de suppression ou anti-abus le rendent utile.
