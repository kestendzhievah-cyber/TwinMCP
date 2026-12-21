# Audit sécurité : 19 classes de vulnérabilités (2026-12-21)

Périmètre : `apps/backend` (Next.js 15.5.15, Drizzle, Supabase), la prod sur le PC
(conteneur Docker `twinmcp-pc-app`, Node 22.24.0) et le tunnel Cloudflare
(`cloudflared` 2026.12.0, ingress `http://app:3000`). Branche coupée depuis
`origin/main` (6d42add).

Verdicts : **non applicable** (la fonction n'existe pas), **protégé** (preuve
fichier:ligne ou mesure), **vulnérable → corrigé** (correctif + test).

## Résumé

| # | Classe | Verdict |
|---|---|---|
| 1 | HTTP/2 Rapid Reset | Non applicable à l'origine (HTTP/1.1 seulement), couvert par Cloudflare |
| 2 | Troncature bcrypt / clé de cache user+mot de passe | Non applicable (pas de bcrypt dans l'app) |
| 3 | Contournement SAML | Non applicable (SAML désactivé, aucun code) |
| 4 | nOAuth (fusion par email non vérifié) | Protégé par Supabase, **porte admin durcie** |
| 5 | Alias GraphQL | Non applicable (aucun GraphQL) ; l'équivalent MCP (lots JSON-RPC) est refusé |
| 6 | Rejeu de code 2FA | Non applicable (pas de 2FA) ; codes à usage unique protégés |
| 7 | ReDoS | Protégé (aucune regex exponentielle ; quadratiques sur entrées bornées) |
| 8 | Confusion d'algorithme JWT | Protégé (aucun JWT maison ; QStash et Supabase vérifiés) |
| 9 | Request smuggling | Protégé (Cloudflare → cloudflared → Node llhttp strict) |
| 10 | Empoisonnement de cache | Protégé (mesuré : HTML non mis en cache, réponses cachées indépendantes des headers) |
| 11 | En-tête IP usurpé | Protégé (vérifié en prod : un `X-Real-IP` forgé est ignoré) |
| 12 | Vues qui contournent le RLS | Non applicable (aucune vue) ; **garde ajoutée** |
| 13 | Jetons `Math.random` | Protégé (tous les secrets via `crypto.randomBytes`) |
| 14 | Attaque temporelle | **Vulnérable → corrigé** (`CRON_SECRET` comparé avec `===` dans 6 routes) |
| 15 | Padding oracle | Protégé (AES-256-GCM, pas de padding) ; **tag GCM tronqué refusé** |
| 16 | Pollution de prototype | Protégé (zod écarte `__proto__`, aucune fusion profonde) |
| 17 | Injection de template | Protégé (aucun moteur de template, HTML des emails échappé) |
| 18 | XXE | Non applicable (aucun parseur XML) |
| 19 | Détournement WebSocket / SSE | Protégé (pas de WebSocket ; SSE authentifié par Bearer seulement) |

## Détail

### 1. HTTP/2 Rapid Reset (CVE-2023-44487)
- L'origine ne parle pas HTTP/2 : `next start` (standalone, `docker-entrypoint.sh:46` `exec node server.js`) est un serveur `node:http` HTTP/1.1.
- `cloudflared` joint l'origine en HTTP/1.1 : `~/.cloudflared/config.yml` (`service: http://app:3000`, pas de `http2Origin`), et la doc Cloudflare indique HTTP/1.1 quand `http2Origin` est faux.
- L'HTTP/2 public est terminé au bord Cloudflare, qui a absorbé et mitigé l'attaque (blog Cloudflare du 2023-10-10).
- L'origine n'est pas joignable sans le tunnel : port publié sur `127.0.0.1:3000` seulement (`docker-compose.pc.yml`, `docker-compose.yml`).

### 2. Nom d'utilisateur de 52 caractères (troncature bcrypt à 72 octets)
- Aucun bcrypt ni dérivation de mot de passe dans l'app (recherche `bcrypt|argon2|scrypt|pbkdf2` : seulement du texte marketing). Les mots de passe sont gérés par Supabase Auth.
- Les caches d'authentification sont indexés sur le SHA-256 du secret complet, jamais sur une concaténation utilisateur + secret : `apps/backend/src/lib/auth.ts:107` et `:111` (clés API), `apps/backend/src/lib/oauth.ts:1092` et `:1094` (jetons OAuth).
- Côté Supabase, GoTrue hache avec le bcrypt de Go, qui refuse un mot de passe de plus de 72 octets au lieu de le tronquer. Ce point n'a pas été testé en prod, pour ne pas créer de compte.

### 3. Contournement SAML
- `GET /auth/v1/settings` du projet de prod `zgxgeg…` : `"saml_enabled": false`.
- Aucun code ni dépendance SAML (recherche dans `src` et `pnpm-lock.yaml`).

### 4. nOAuth (fusion de comptes par email non vérifié)
- Réglages de prod : `"mailer_autoconfirm": false`, fournisseurs `email`, `google`, `github` (Azure désactivé). GoTrue ne lie une identité OAuth à un compte existant que si l'email est vérifié, et refuse par défaut la connexion avec un email fournisseur non vérifié.
- L'app identifie les utilisateurs par l'UUID Supabase, jamais par l'email : `apps/backend/src/lib/session.ts:163` (`ensureUserRow(user.id, …)`).
- **Point faible trouvé** : le rôle admin était accordé sur la seule adresse (`isAdminEmail(user.email)`). Si un réglage Supabase changeait (auto-confirmation, connexions non vérifiées autorisées), quiconque saisit l'adresse d'un admin devenait admin.
- **Correctif** : `isAdminUser` exige une adresse que Supabase garantit (`apps/backend/src/lib/admin.ts:39`), la session porte `emailConfirmed` (`apps/backend/src/lib/session.ts:166`), et `requireAdmin` ainsi que la route stats le vérifient (`apps/backend/src/lib/admin/prospects-lib.ts:15`, `apps/backend/src/app/api/v2/admin/stats/route.ts:54`). Les 7 pages admin et le layout utilisent `isAdminUser(user)`. La règle est la même que pour le crédit d'inscription (`apps/backend/src/lib/auth/email-confirmed.ts`, déplacée sans changement).
- Test : `apps/backend/src/__tests__/admin-gate.test.ts` (identité GitHub non vérifiée refusée, inscription auto-confirmée refusée, session non confirmée → 403).
- L'admin de prod (`ADMIN_EMAILS`) a son adresse confirmée par lien : il n'est pas verrouillé (vérifié en base).

### 5. Alias GraphQL
- Aucun serveur ni dépendance GraphQL. L'extension `pg_graphql` n'est pas installée sur la base de prod (liste des extensions), donc pas d'endpoint `/graphql/v1`.
- L'équivalent pour un proxy MCP serait de regrouper plusieurs `tools/call` dans un lot JSON-RPC pour contourner la limite par requête. C'est refusé : `apps/backend/src/lib/mcp/server-endpoint.ts:362` et `apps/backend/src/app/api/mcp/[serverSlug]/[mcpSlug]/route.ts:237`.

### 6. Rejeu de code 2FA
- Pas de MFA/TOTP dans l'app (recherche `mfa|totp|aal|authenticator`). Les liens magiques et OTP sont vérifiés par GoTrue, qui les consomme à l'usage.
- Codes OAuth maison : réclamation atomique à usage unique (`apps/backend/src/lib/oauth.ts:851`). Un rejeu révoque toute la famille de jetons (`:864`), et la réutilisation d'un refresh token aussi (`:974`).

### 7. ReDoS
- Les 285 regex littérales du code ont été extraites et exécutées sur des chaînes piégées (37 motifs × 5 fins, 5 000 caractères). Résultat : aucune regex exponentielle. Le pire cas est quadratique, environ 40 ms pour 5 000 caractères.
- Les regex quadratiques ne reçoivent que des entrées bornées ou tournent dans le navigateur :
  - l'email des leads est coupé à 200 caractères avant la regex (`apps/backend/src/app/api/v2/leads/route.ts:50`) ;
  - le migrateur Smithery tourne côté client ;
  - l'IP vient d'un header que Cloudflare réécrit (item 11).
- Aucune regex construite depuis une entrée : les deux `new RegExp` ont des sources statiques (`apps/backend/src/lib/vault/refs.ts:18`, `apps/backend/src/lib/wallet/eligibility.ts:52`).

### 8. Confusion d'algorithme JWT
- L'OAuth 2.1 maison n'utilise pas de JWT. Codes et jetons sont des chaînes aléatoires de 256 bits (`apps/backend/src/lib/oauth.ts:112`), stockées sous forme de hash SHA-256 et retrouvées par hash (`:1092`). Aucune variable `OAUTH_JWT_*` n'est lue par le code. La doc qui en parlait (`PROVISIONING.md`, `PRODUCTION.md`, `docs/GO-LIVE.md`) est corrigée.
- Supabase : la session est validée côté GoTrue (`supabase.auth.getUser()`, `apps/backend/src/lib/session.ts:161`), pas décodée localement.
- QStash : `jose.jwtVerify` avec une clé HMAC, qui refuse `alg: none` et tout algorithme asymétrique pour une clé symétrique, avec issuer `Upstash`, sujet égal à l'URL et hash du corps vérifiés (`node_modules/@upstash/qstash/index.js:659`). Sans clé de signature, la route échoue fermée en production (`apps/backend/src/app/api/jobs/run/route.ts:59`).
- Stripe : `constructEvent` (comparaison en temps constant et tolérance de 5 minutes) : `apps/backend/src/app/api/webhooks/stripe/route.ts:143`.

### 9. Request smuggling
- Chaîne de prod : bord Cloudflare (normalise la requête) → `cloudflared` (client HTTP Go, réémet une requête HTTP/1.1 propre) → Node 22.24.0 (llhttp en mode strict ; ni `insecureHTTPParser` ni `--insecure-http-parser`).
- La seule CVE Node de smuggling de 2024-2025 (CVE-2025-23167, llhttp) ne touchait que Node 20.x. Aucun serveur personnalisé ni proxy HTTP/1 maison devant Next.
- Le relais vers les boxes passe par `fetch` (undici), qui construit ses propres requêtes. Il ne retransmet que des headers en liste blanche, jamais `authorization` (`apps/backend/src/app/api/mcp/[serverSlug]/[mcpSlug]/route.ts:362` à `:364`).

### 10. Empoisonnement de cache
Mesures sur `https://twinmcp.fr` via le bord Cloudflare :

| Chemin | `cf-cache-status` | `Cache-Control` |
|---|---|---|
| `/` | DYNAMIC | private, no-store |
| `/robots.txt` | mis en cache | public, max-age=14400 |
| `/icon.png` | mis en cache | public, immutable |

- Le HTML et le JSON ne sont pas mis en cache (pas de règle « Cache Everything »).
- Les réponses mises en cache ne dépendent d'aucun header : `robots.ts` lit `NEXT_PUBLIC_SITE_URL` (`apps/backend/src/app/robots.ts:3`).
- La redirection HTTP→HTTPS de l'origine (qui utilise `X-Forwarded-Host`) est inatteignable :
  - Cloudflare redirige lui-même en 301, avec un `Location` construit sur le vrai host même quand un `X-Forwarded-Host` forgé est envoyé ;
  - Cloudflare écrase `X-Forwarded-Proto` : envoyé en HTTPS avec `X-Forwarded-Proto: http`, aucune redirection ;
  - un 308 n'est de toute façon pas mis en cache par défaut.
- Next.js 15.5.15 n'est pas touché par les CVE de cache connues (CVE-2025-49826 visait 15.1.x) ni par le contournement du middleware (CVE-2025-29927, corrigé en 15.2.3). Les pages ISR ne lisent pas les headers.

### 11. En-tête IP usurpé
- Les limiteurs publics (`/oauth/register|token|revoke`, leads, contact-sales) sont en mémoire et ne dépendent pas de Redis. Ils sont indexés sur `X-Real-Ip`, sinon sur le dernier saut de `X-Forwarded-For` (`apps/backend/src/lib/net/client-ip.ts`), jamais sur le premier (choisi par le client).
- **Vérifié en prod** : 31 POST invalides (400, aucune écriture) avec `X-Real-IP: 203.0.113.77`, puis un 32ᵉ avec une autre IP forgée. Ce dernier répond quand même 429, et le log du limiteur montre la vraie IP de l'émetteur. Un `X-Real-IP` forgé n'arrive donc pas tel quel à l'app ; Cloudflare ajoute l'IP vue en fin de `X-Forwarded-For`.
- Redis en panne (fail-open) ne lève que des limites anti-abus authentifiées ; le portefeuille reste la limite dure (échoue fermé).
- Le commentaire de `client-ip.ts` (qui décrivait encore Traefik) est mis à jour avec cette vérification.
- Risque résiduel : exposer l'app sans Cloudflare ni Traefik devant rendrait ces headers forgeables.

### 12. Vues qui contournent le RLS
- Base de prod : aucune vue ni vue matérialisée hors schémas Supabase. Toutes les tables `public` ont le RLS actif, et anon/authenticated n'y ont aucun droit SELECT (requête sur `pg_class`, 0 ligne).
- `apps/backend/src/db/migrations/0022_lock_data_api.sql` active le RLS sur chaque table et révoque anon/authenticated sur tables, vues, vues matérialisées et séquences, ainsi que les privilèges par défaut.
- **Garde ajoutée** : `apps/backend/src/__tests__/db-views-rls.test.ts` fait échouer toute migration future qui crée une vue sans `security_invoker = on`, une vue matérialisée, ou un `GRANT` vers anon/authenticated/public.

### 13. Jetons `Math.random`
- Secrets générés par `crypto.randomBytes` :
  - clés API : `apps/backend/src/lib/auth.ts:25` ;
  - jetons et codes OAuth : `apps/backend/src/lib/oauth.ts:112` ;
  - `client_id` : `apps/backend/src/lib/oauth.ts:665` ;
  - CSRF du consentement : `apps/backend/src/app/oauth/authorize/route.ts:95` ;
  - secrets de webhook : `apps/backend/src/lib/webhooks/sign.ts:16` et `apps/backend/src/lib/webhooks/policy.ts:42`.
- `Math.random` n'est utilisé que pour du jitter, de l'échantillonnage et un identifiant de conversion publicitaire. Le seul identifiant est un id de requête idempotente admin, en repli quand `crypto.randomUUID` manque, ce qui n'arrive pas en HTTPS ; ce n'est pas un secret.

### 14. Attaque temporelle — **vulnérable → corrigé**
- 6 routes cron (`churn`, `digest`, `meter-boxes`, `nudges`, `wallet-enforce`, `wallet-reminders`) comparaient `Authorization` à `Bearer ${CRON_SECRET}` avec `===`, qui s'arrête au premier caractère différent.
- **Correctif** : un seul helper, `hasCronSecret`, qui compare des empreintes SHA-256 avec `timingSafeEqual` (`apps/backend/src/lib/auth/cron-secret.ts:12` et `:19`). Il est utilisé par les 10 routes cron ; les 4 copies locales sont supprimées.
- Test : `apps/backend/src/__tests__/cron-secret.test.ts`. Il couvre le helper, et une garde statique échoue si une route cron relit `process.env.CRON_SECRET` ou compare avec `=== \`Bearer`. Sur `origin/main`, les 6 routes citées échouent à cette garde.
- Déjà en temps constant : clés API (recherche par hash en base), CSRF OAuth (`apps/backend/src/lib/oauth.ts:116`), signatures de webhooks sortants (`apps/backend/src/lib/webhooks/sign.ts:77`), Stripe et QStash (bibliothèques).

### 15. Padding oracle
- Le seul chiffrement est AES-256-GCM (`apps/backend/src/lib/crypto/config-encryption.ts:3`) : chiffrement authentifié, sans padding, donc sans oracle de padding. Pas de CBC dans le code.
- **Durcissement** : Node acceptait au déchiffrement un tag GCM tronqué à 4 octets (vérifié : déchiffrement réussi), soit 32 bits à deviner au lieu de 128 pour un chiffré forgé. La longueur de 16 octets est maintenant imposée (`apps/backend/src/lib/crypto/config-encryption.ts:11` et `:60`).
- Test : `apps/backend/src/lib/crypto/config-encryption.test.ts` (« rejects a truncated authentication tag »).
- Prod : tous les tags stockés font 16 octets ; les 2 lignes vides correspondent à « pas de jeton » et sont filtrées avant le déchiffrement (`apps/backend/src/lib/mcp/relay.ts:603`).

### 16. Pollution de prototype
- Les corps de requête passent par zod 3.25.76, qui écarte les clés `__proto__` (`node_modules/zod/v3/helpers/parseUtil.js:94`). Vérifié : `{"config":{"__proto__":{…}}}` ne laisse aucune trace et ne pollue pas `Object.prototype`.
- Aucune fusion profonde ni écriture `a[k1][k2] = v` à clés dynamiques. Les affectations `out[k] = v` restent à un niveau, sur des objets locaux.

### 17. Injection de template
- Aucun moteur de template serveur (handlebars, ejs, pug, nunjucks…), ni `eval` ou `new Function`. Le JSX de React échappe les valeurs.
- Les emails HTML échappent les valeurs dynamiques avec `esc()` (`apps/backend/src/lib/email-layout.ts:20`). Le JSON-LD échappe `<` (`apps/backend/src/components/seo/json-ld.tsx:11`).
- Les références de secrets `{{NOM}}` ne sont résolues qu'une fois, sans réinterprétation de la valeur substituée (`apps/backend/src/lib/vault/refs.ts`).

### 18. XXE
- Aucun parseur XML (`DOMParser`, `xml2js`, `fast-xml-parser`, `libxml`…) dans le code ni dans le lockfile. Le seul XML est généré (flux RSS).
- Le seul `formData()` lit le formulaire urlencoded du consentement OAuth (`apps/backend/src/app/oauth/authorize/route.ts:123`). Aucun upload de fichier.

### 19. Détournement WebSocket / SSE
- Aucun serveur WebSocket.
- Les flux SSE (proxy MCP GET, lien agent local) n'acceptent que `Authorization: Bearer`, jamais le cookie de session :
  - `apps/backend/src/app/api/mcp/[serverSlug]/[mcpSlug]/route.ts:145` ;
  - `apps/backend/src/lib/mcp/server-endpoint.ts:339` ;
  - `apps/backend/src/app/api/agent/link/route.ts:72` ;
  - `apps/backend/src/app/api/agent/respond/route.ts:17`.
- Une page tierce ne peut pas poser ce header : `EventSource` n'en envoie pas, et `fetch` déclenche un preflight.
- Le CORS `*` est servi sans `Access-Control-Allow-Credentials` (`apps/backend/src/lib/oauth.ts:91`).
- Les cookies Supabase sont `SameSite=lax` (défaut `@supabase/ssr`). Le formulaire de consentement vérifie Origin/Sec-Fetch-Site plus un CSRF double-submit (`apps/backend/src/app/oauth/authorize/route.ts:104` et `:135`).

## Ce qui reste à faire côté Cloudflare (items 1, 9, 10)

Rien d'obligatoire : « Always Use HTTPS » est actif et le HTML n'est pas mis en
cache. À garder en tête :
1. Ne pas ajouter de règle de cache « Cache Everything » ou « Ignore cache-control » sur `/`, `/dashboard*` ou `/api*`.
2. Ne jamais exposer le port 3000 hors loopback, ni ouvrir l'origine à Internet : tout doit passer par le tunnel.
3. Reconstruire l'image de temps en temps : `node:22-alpine` et `cloudflare/cloudflared:latest` sont des tags flottants qui embarquent les correctifs Node et cloudflared au rebuild.

## Hors liste (suivis possibles)
- `GET /api/debug/sentry-test?run=1` n'est pas authentifié et envoie un événement Sentry à chaque appel. Son commentaire demande de le supprimer après vérification.
- Le formulaire d'inscription n'a pas de longueur maximale de mot de passe : au-delà de 72 octets, Supabase refuse, avec un message peu clair.
