# Guide d'utilisation — espace Admin

Tout ce que fait la partie admin de TwinMCP, écran par écran, avec les effets de
bord à connaître. Documente le code tel qu'il est aujourd'hui.

---

## Qui y a accès

L'accès admin repose sur une **liste blanche d'emails**, pas sur un rôle en base.

- L'adresse de l'administrateur est **`akestendzhiev@gmail.com`**.
- Variable d'env `ADMIN_EMAILS`, emails séparés par des virgules, insensible à la casse.
- Si elle est **absente**, le code retombe sur cette même adresse, codée en dur
  dans `DEFAULT_ADMIN_EMAILS` — l'accès admin survit donc à une variable oubliée.
- Si elle est **présente**, elle **remplace** totalement ce repli — elle ne s'y
  ajoute pas. Ton adresse doit donc y figurer.
- Source unique de vérité : [admin.ts](../apps/backend/src/lib/admin.ts) → `isAdminEmail()`.

> ⚠️ **À vérifier une fois dans Dokploy.** Comme `ADMIN_EMAILS` **remplace** le
> repli au lieu de s'y ajouter, une valeur mal saisie coupe tout accès admin sans
> message d'erreur&nbsp;: la page redirige simplement vers `/dashboard`. Le digest
> quotidien part lui aussi au premier email de cette liste — une faute de frappe
> l'envoie dans le vide. Confirme que la variable contient bien
> `akestendzhiev@gmail.com`.

Le contrôle est appliqué **deux fois**, côté serveur :

| Couche                          | Comportement si non-admin                 |
| ------------------------------- | ----------------------------------------- |
| Les pages `/dashboard/admin/**` | redirection silencieuse vers `/dashboard` |
| Les routes `/api/v2/admin/**`   | `403 Admins only`                         |

Les liens de navigation sont masqués pour les non-admins, mais **ce masquage n'est
pas la protection** — les deux couches ci-dessus le sont.

---

## Les quatre écrans

Une fois connecté avec un email admin, quatre entrées apparaissent en bas de la
navigation latérale :

| Ordre | Entrée                  | URL                          | À quoi ça sert                 |
| ----- | ----------------------- | ---------------------------- | ------------------------------ |
| 1     | **Admin**               | `/dashboard/admin`           | Les chiffres de la plateforme  |
| 2     | **À traiter** `badge`   | `/dashboard/admin/cockpit`   | Ta to-do du jour, calculée     |
| 3     | **Clients**             | `/dashboard/admin/clients`   | Chaque compte client + actions |
| 4     | **Prospection** `badge` | `/dashboard/admin/prospects` | Le CRM de démarchage           |

Les deux pastilles chiffrées sont calculées à chaque chargement du dashboard, et
ne s'affichent que pour un admin.

> **Commence toujours par « À traiter ».** C'est le seul écran conçu pour être
> consulté tous les jours&nbsp;: il ne montre que ce qui demande une action.

---

## 1. « À traiter » — le cockpit

`/dashboard/admin/cockpit`

Six blocs, qui n'apparaissent que s'ils contiennent quelque chose. Si tout est
vide, l'écran affiche **« Tout est à jour 🎉 »**.

| Bloc                         | Ce qu'il liste                                                                  | Compté dans la pastille |
| ---------------------------- | ------------------------------------------------------------------------------- | ----------------------- |
| **Relances du jour**         | Prospects dont la date de relance est passée et qui ne sont ni gagnés ni perdus | ✅                      |
| **Nouveaux leads · 24 h**    | Prospects créés dans les dernières 24 h                                         | ✅                      |
| **Serveurs en erreur**       | Tout serveur au statut `error`, avec l'email du client                          | ✅                      |
| **Provisioning bloqué**      | Serveurs en `provisioning` depuis **plus de 15 minutes**                        | ✅                      |
| **Clients à risque**         | Signal de churn calculé (voir plus bas)                                         | ❌ informatif           |
| **Nouveaux inscrits · 24 h** | Comptes créés dans les dernières 24 h                                           | ❌ informatif           |

Chaque ligne de serveur, de client à risque ou de nouvel inscrit est cliquable et
mène directement à la fiche client. Les blocs prospects renvoient au CRM.

Chaque bloc est plafonné à **50 lignes**. Au-delà, le compteur reste juste mais
la liste est tronquée — passe par l'écran dédié.

**Deux boutons en haut à droite :**

- **M'envoyer le digest** — expédie immédiatement par email le même contenu que
  cet écran, à `DIGEST_EMAIL` (ou au premier email de `ADMIN_EMAILS`). Pratique
  pour tester que l'envoi automatique fonctionne. Nécessite `RESEND_API_KEY`.
- **↻** — recharge les données. Rien n'est mis en cache, mais l'écran ne se
  rafraîchit pas tout seul&nbsp;: laisse-le ouvert une journée et les chiffres datent.

### Le calcul « client à risque »

C'est la partie la moins évidente, et celle qui pilote aussi les alertes email.
Logique dans [health.ts](../apps/backend/src/lib/admin/health.ts), évaluée dans cet ordre —
le premier cas qui matche gagne :

| Statut     | Condition                                                                                                                                               | Libellé  |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| `new`      | compte créé il y a moins de 7 jours                                                                                                                     | Nouveau  |
| `critical` | client **payant** avec un serveur en erreur, **ou** payant dont l'usage des 7 derniers jours est tombé à 0 alors qu'il y en avait la semaine précédente | Critique |
| `at_risk`  | serveur en erreur (client non payant)                                                                                                                   | À risque |
| `at_risk`  | usage divisé par deux ou plus entre les 7 jours précédents et les 7 derniers                                                                            | À risque |
| `inactive` | possède au moins un serveur, mais zéro requête sur 14 jours                                                                                             | Inactif  |
| `healthy`  | aucun des cas ci-dessus                                                                                                                                 | OK       |

Seuls `critical` et `at_risk` remontent dans « Clients à risque ».

---

## 2. « Clients » — la console B2B

`/dashboard/admin/clients`

### La liste

Quatre compteurs en haut&nbsp;: **Clients**, **Payants**, **Serveurs actifs**,
**MRR estimé**. Puis un tableau, avec une recherche par email ou par nom.

Les colonnes&nbsp;: Client · Plan · Serveurs (`actifs/total`) · MCPs · Requêtes 30 j · MRR.

Deux repères visuels à connaître&nbsp;:

- **La pastille de couleur** devant le nom est le statut de santé du tableau
  ci-dessus. Survole-la, le libellé s'affiche. Vert = OK, ambre = à risque,
  rouge = critique, gris = inactif, bleu = nouveau.
- **Le badge « Client gagné »** signifie que cet email correspond à un prospect
  marqué `won` dans le CRM.

La colonne Serveurs passe en rouge et affiche `(n err)` dès qu'un serveur est en
erreur. **Cliquer n'importe où sur la ligne** ouvre la fiche.

### La fiche client

`/dashboard/admin/clients/<userId>`

En-tête&nbsp;: nom, email, plan, statut d'abonnement, badge **« annulation prévue »**
si la résiliation est programmée, date d'entrée.

Puis quatre compteurs (serveurs, MCPs installés, requêtes 14 j, abonnement) et un
**histogramme d'usage sur 14 jours**. Une barre **rouge** signale un jour qui a
produit des erreurs — survole-la pour le détail `req / err`.

#### Les serveurs : ce que tu peux faire

| Bouton                                 | Effet                                                                                                                                                                          |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Créer un serveur** (en haut du bloc) | Provisionne une box Upstash pour ce client. Nom libre + taille&nbsp;: `small` ≤ 4 MCPs, `medium` ≤ 8, `large` ≤ 16. Le connecteur `twinmcp-docs` est installé automatiquement. |
| **Pack**                               | Déploie un lot de MCPs en un clic (voir la liste ci-dessous)                                                                                                                   |
| **MCP**                                | Installe un connecteur du catalogue à l'unité, avec son formulaire de configuration (les champs marqués `*` sont obligatoires)                                                 |
| **⋮ → Démarrer**                       | Disponible si le serveur est `stopped` ou `error`                                                                                                                              |
| **⋮ → Arrêter**                        | Disponible si le serveur est `running` ou `provisioning`                                                                                                                       |
| **⋮ → Supprimer le serveur**           | **Définitif.** Une confirmation navigateur, puis destruction.                                                                                                                  |

> ⚠️ **Deux choses à avoir en tête.**
>
> 1. **Aucun contrôle de plan ni de quota ne s'applique ici.** Le code le dit
>    explicitement&nbsp;: «&nbsp;No self-serve quota / plan gating here: the founder
>    decides.&nbsp;» Tu peux donner un `large` à un compte Free. C'est voulu (onboarding
>    B2B sur-mesure), mais ça veut dire que rien ne t'arrêtera.
> 2. **Les serveurs `local_agent` n'ont ni Pack, ni MCP, ni démarrage/arrêt** —
>    ils tournent sur la machine du client, pas dans le cloud. Seule la
>    suppression reste possible.

#### Les packs disponibles

| Pack            | Contenu                                                                                        |
| --------------- | ---------------------------------------------------------------------------------------------- |
| **Essentiel**   | `fetch`, `time`, `sequential-thinking`, `memory` — recherche web, heure, mémoire, raisonnement |
| **Développeur** | `git`, `filesystem`, `sqlite`                                                                  |
| **Recherche**   | `duckduckgo`, `wikipedia`, `arxiv`                                                             |
| **Data**        | `duckdb`, `postgres` (la chaîne de connexion reste à renseigner ensuite)                       |
| **Finance**     | `yahoo-finance`, `coingecko`, `calculator`                                                     |

L'installation d'un pack **ne plante jamais à moitié**. Chaque connecteur du lot
est ignoré silencieusement s'il est absent du catalogue, non public, en mode
`local`, déjà installé, au-delà de la capacité de la box, ou s'il exige une
configuration. Le message de confirmation te donne le compte exact&nbsp;:
`Pack déployé : 3 installé(s) · 1 ignoré(s)`. **Lis-le** — c'est le seul endroit
où l'information apparaît.

#### Les MCPs installés

Des pastilles, avec un point vert si le connecteur répond réellement, gris sinon.
La croix désinstalle (avec confirmation). **`twinmcp-docs` n'a pas de croix** —
c'est le connecteur système, il n'est pas désinstallable depuis cette interface.

#### Clés API et activité

- **Clés API** — préfixe, nom, badge `révoquée`, dernière utilisation. Lecture
  seule&nbsp;: on ne peut pas créer ni révoquer une clé pour un client d'ici.
- **Activité récente** — les dernières entrées du journal d'audit de ce client,
  toutes origines confondues (ses actions comme les tiennes).

---

## 3. « Prospection » — le CRM

`/dashboard/admin/prospects`

### Les compteurs

**Prospects** · **Pipeline ouvert** · **Prévision pondérée** · **Gagné** ·
**À relancer**.

La carte **À relancer** est un **filtre cliquable** — un clic n'affiche plus que
les prospects en retard, un second clic le désactive. C'est le raccourci le plus
utile de l'écran.

La **prévision pondérée** est la somme des valeurs estimées multipliées par une
probabilité par étape&nbsp;:

| Statut    | Probabilité |
| --------- | ----------- |
| Nouveau   | 10 %        |
| Contacté  | 20 %        |
| A répondu | 35 %        |
| RDV       | 60 %        |
| Gagné     | 100 %       |
| Perdu     | 0 %         |

### Trois vues

- **Liste** — le tableau, avec recherche (entreprise, contact, email) et filtre
  par statut. Le statut se change directement dans la cellule, sans ouvrir la
  fiche. Un badge **« Inscrit »** apparaît quand l'email du prospect correspond
  déjà à un compte TwinMCP — c'est ton signal de conversion.
- **Kanban** — une colonne par statut. **Glisse une carte** d'une colonne à
  l'autre pour changer le statut. Le filtre de statut est ignoré ici (toutes les
  colonnes s'affichent), mais la recherche et « à relancer » s'appliquent.
- **Analytics** — prévision pondérée, taux de closing, deals actifs, entonnoir de
  conversion et répartition par statut.

### Les cinq actions par ligne

| Icône | Action                                                                                                   | Effets de bord                                                                                                             |
| ----- | -------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| ✉️    | **Email** — quatre modèles&nbsp;: _Premier contact_, _Relance 1_, _Relance 2 (dernière)_, _Après un RDV_ | Ouvre ton client mail pré-rempli, **écrit une ligne dans la timeline**, et fait passer un prospect `Nouveau` en `Contacté` |
| 💬    | **WhatsApp**                                                                                             | Envoie le modèle Meta approuvé. Même bascule automatique `Nouveau → Contacté`. Grisé sans numéro.                          |
| 🕐    | **Historique / notes**                                                                                   | Ouvre la timeline&nbsp;: tout l'historique + ajout de notes libres                                                         |
| ✏️    | **Modifier**                                                                                             | Le formulaire complet                                                                                                      |
| 🗑️    | **Supprimer**                                                                                            | Définitif, avec confirmation                                                                                               |

Les modèles d'email sont dans
[prospects-shared.ts](../apps/backend/src/app/dashboard/admin/prospects/prospects-shared.ts) —
c'est là qu'on modifie le texte, pas dans l'interface.

### 🎉 L'effet de bord le plus important du produit

**Passer un prospect au statut « Gagné » déclenche un provisionnement
automatique.** Si son email correspond à un compte TwinMCP existant et que ce
compte n'a encore aucun serveur vivant, le système&nbsp;:

1. crée un serveur `small` nommé **« Production »**,
2. installe le pack **Essentiel**,
3. écrit une note dans la timeline du prospect confirmant ce qui a été fait.

Si ça échoue, la timeline te le dit aussi&nbsp;: _« l'onboarding auto a échoué&nbsp;;
provisionnez manuellement depuis la fiche Client. »_ Rien ne se passe si le
prospect n'a pas de compte, ou s'il a déjà un serveur — dans ce cas la timeline
l'indique également.

Ce n'est jamais bloquant&nbsp;: le passage en « Gagné » est enregistré même si le
provisionnement échoue. Logique dans [onboard.ts](../apps/backend/src/lib/admin/onboard.ts).

### Import et export

- **Importer** — colle un CSV ou choisis un fichier. Les en-têtes sont reconnus
  en français comme en anglais&nbsp;:

  | Champ      | En-têtes acceptés                                                        |
  | ---------- | ------------------------------------------------------------------------ |
  | Entreprise | `company`, `entreprise`, `société`, `societe`                            |
  | Contact    | `contact`, `contactname`, `nom`, `name`                                  |
  | Email      | `email`, `mail`, `e-mail`, `courriel`                                    |
  | Téléphone  | `phone`, `téléphone`, `telephone`, `tel`, `mobile`, `numéro`, `whatsapp` |
  | Rôle       | `role`, `rôle`, `poste`, `title`, `fonction`                             |
  | Source     | `source`                                                                 |
  | Valeur     | `value`, `valeur`, `montant`, `estimatedvalueeur`                        |

  Sans ligne d'en-tête reconnaissable, les colonnes sont lues **dans cet ordre**&nbsp;:
  entreprise, contact, email, téléphone, rôle, source, valeur. Les lignes sans
  entreprise sont écartées.

- **Exporter** — télécharge `prospects.csv`, avec un BOM UTF-8 pour qu'Excel
  affiche correctement les accents.

### ⚠️ Prospection WhatsApp : la règle à ne pas oublier

Le démarchage à froid sur WhatsApp n'est possible qu'avec un **modèle approuvé
par Meta**. Même bien fait, envoyer à des gens qui n'ont rien demandé peut
déclencher des signalements et **faire bannir ton numéro**. Un contact à la fois,
ciblé. Jamais de masse. Détails dans [WHATSAPP-SETUP.md](WHATSAPP-SETUP.md).

Si les variables WhatsApp ne sont pas configurées, l'API répond proprement
`503 WhatsApp non configuré` — rien n'est envoyé, rien n'est cassé.

---

## 4. « Admin » — les chiffres de la plateforme

`/dashboard/admin`

Le seul écran encore en anglais. Lecture seule, tout vient directement de la base.

- **Six compteurs** — total utilisateurs, payants + MRR estimé, serveurs actifs,
  requêtes API 24 h, taux d'erreur 24 h, requêtes runtime MCP 7 j.
- **Deux courbes** — inscriptions sur 30 jours, requêtes API sur 14 jours.
- **Deux répartitions** — utilisateurs par plan, serveurs par statut.
- **Top endpoints · 24 h** — requêtes, erreurs et latence moyenne par route.
  C'est ici qu'on repère une route lente ou qui rate.
- **Derniers inscrits** et **activité récente** de la plateforme.

C'est un tableau de bord d'observation. Aucune action n'y est possible.

---

## 5. Les automatismes

Deux tâches planifiables. Un appel programmé utilise `GET` ou `POST` avec
l'en-tête `Authorization: Bearer <CRON_SECRET>`. Un admin connecté peut aussi
les lancer à la main, mais **en `POST` uniquement** (bouton du cockpit, ou
`fetch` depuis la console) : un `GET` authentifié par cookie pourrait être
déclenché par n'importe quel lien.

| Route              | Ce qu'elle fait                                                                                                                |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| `/api/cron/digest` | Envoie par email le contenu de « À traiter ». Destinataire&nbsp;: `DIGEST_EMAIL`, à défaut le premier email de `ADMIN_EMAILS`. |
| `/api/cron/churn`  | Repère les clients `critical` / `at_risk` et envoie une alerte avec un lien direct vers chaque fiche.                          |

L'alerte churn est **dédoublonnée sur 7 jours**&nbsp;: un client déjà signalé ne
revient pas dans l'email de la semaine. Le dédoublonnage s'appuie sur les entrées
`admin.churn.alert` du journal d'audit, sans table supplémentaire.

> **Planification intégrée.** En production, le planificateur interne
> (`src/lib/scheduler`) lance le digest chaque jour à 07:00 UTC et l'alerte churn
> à 08:10 UTC, dès que `RESEND_API_KEY` et `DIGEST_EMAIL` (ou `ADMIN_EMAILS`) sont
> posés. Aucun cron externe n'est nécessaire. `INTERNAL_SCHEDULER_SKIP=digest,churn`
> les désactive ; si un cron externe tape déjà ces URL, supprimez-le pour éviter un
> double envoi. L'état de chaque tâche est visible dans le bloc `scheduler` de
> `/api/health`. Le bouton **« M'envoyer le digest »** du cockpit reste disponible.

---

## 6. Ce qui est tracé — et ce qui ne l'est pas

Les actions d'administration écrivent dans le journal d'audit, **sous le compte du
client concerné**, avec l'identifiant de l'admin qui a agi dans `metadata.actorAdminId`.

Actions enregistrées&nbsp;:

```
admin.server.create      admin.mcp.install
admin.server.start       admin.mcp.uninstall
admin.server.stop        admin.churn.alert
admin.server.delete
```

Elles apparaissent dans le bloc « Activité récente » de la fiche client, et dans
le journal d'audit du client lui-même.

> ⚠️ **La consultation n'est pas tracée.** Ouvrir la fiche d'un client, lire son
> usage, ses clés ou son activité ne laisse aucune trace. Seules les écritures
> sont journalisées. C'est acceptable pour des métadonnées techniques&nbsp;; ça ne le
> sera pas le jour où l'admin pourra lire des conversations clients — voir
> [SOCIAL-INBOX-PLAN.md](SOCIAL-INBOX-PLAN.md) §6.

Les actions du CRM (email, WhatsApp, changement de statut, notes) n'écrivent pas
dans le journal d'audit mais dans la **timeline du prospect**, qui est le journal
équivalent côté prospection.

---

## 7. Configuration requise

| Variable                   | Obligatoire           | Rôle                                                                                                                                                              | Dans `.env.example` |
| -------------------------- | --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| `ADMIN_EMAILS`             | recommandé            | Qui est admin — `akestendzhiev@gmail.com`. Absente, le repli codé en dur prend le relais&nbsp;; définie, elle le remplace, donc elle doit contenir cette adresse. | ✅                  |
| `WHATSAPP_PHONE_NUMBER_ID` | pour WhatsApp         | Numéro expéditeur Meta                                                                                                                                            | ✅                  |
| `WHATSAPP_ACCESS_TOKEN`    | pour WhatsApp         | Jeton système permanent                                                                                                                                           | ✅                  |
| `RESEND_API_KEY`           | pour le digest        | Envoi des emails admin                                                                                                                                            | ✅                  |
| `EMAIL_FROM`               | pour le digest        | Expéditeur                                                                                                                                                        | ✅                  |
| `CRON_SECRET`              | pour la planification | Authentifie les appels programmés du digest et du churn                                                                                                           | ❌ **absente**      |
| `DIGEST_EMAIL`             | optionnel             | Destinataire du digest (défaut&nbsp;: premier `ADMIN_EMAILS`)                                                                                                     | ❌ **absente**      |

> `CRON_SECRET` et `DIGEST_EMAIL` sont lues par le code mais **ne sont documentées
> nulle part** dans `.env.example`. À ajouter, sinon la planification du digest
> sera oubliée au prochain déploiement.

---

## 8. Dépannage

| Symptôme                                                               | Cause probable                                                                                                              | Quoi faire                                                                             |
| ---------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Les entrées admin n'apparaissent pas dans la navigation                | Ton email n'est pas dans `ADMIN_EMAILS`, ou la variable a été définie sans t'inclure (elle **remplace** le défaut)          | Corriger `ADMIN_EMAILS`, redéployer, se reconnecter                                    |
| `/dashboard/admin` renvoie vers `/dashboard`                           | Idem                                                                                                                        | Idem                                                                                   |
| « Provisioning bloqué » se remplit                                     | Les jobs de provisionnement ne tournent pas — sans QStash ils s'exécutent en direct et un redémarrage du conteneur les perd | Vérifier `QSTASH_TOKEN` + `APP_URL`, puis relancer le serveur depuis la fiche client   |
| Le bouton WhatsApp renvoie 503                                         | Variables WhatsApp absentes côté serveur                                                                                    | Voir [WHATSAPP-SETUP.md](WHATSAPP-SETUP.md)                                            |
| « M'envoyer le digest » échoue                                         | `RESEND_API_KEY` absente ou domaine non vérifié                                                                             | Configurer Resend                                                                      |
| Un pack s'installe « à moitié »                                        | Comportement normal&nbsp;: les connecteurs non éligibles sont ignorés                                                       | Lire le compte `installé(s) / ignoré(s)` du message, installer les manquants à l'unité |
| Le badge « À traiter » reste à zéro alors qu'il y a des choses à faire | Le comptage exclut volontairement les clients à risque et les nouveaux inscrits                                             | Normal&nbsp;: ouvrir l'écran                                                           |
| Les chiffres d'un écran semblent figés                                 | Aucun rafraîchissement automatique                                                                                          | Bouton ↻                                                                               |

---

## 9. La routine conseillée

**Chaque jour** — ouvrir **À traiter**. Traiter dans cet ordre&nbsp;: serveurs en
erreur, provisioning bloqué, relances dues, nouveaux leads. Si l'écran affiche
« Tout est à jour », la journée admin est finie.

**Chaque semaine** — parcourir **Clients**, trier mentalement par pastille de
santé, ouvrir les critiques et les à-risque. Puis l'onglet **Analytics** du CRM
pour vérifier que le taux de closing et l'entonnoir ne se dégradent pas.

**Chaque mois** — **Admin** pour la tendance de fond&nbsp;: inscriptions, MRR, taux
d'erreur API, endpoints lents.

**Au fil de l'eau** — dès qu'un prospect signe, le passer en **Gagné**&nbsp;: son
environnement se crée tout seul. Vérifier ensuite sa fiche client pour confirmer
que le serveur est bien passé en `running`.
