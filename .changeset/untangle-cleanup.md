---
"@twinmcp/backend": patch
---

Cleanup and fixes:

- Security: API keys can no longer delete the account; admin access needs a confirmed email; all cron routes check CRON_SECRET in constant time and accept an admin session on POST only.
- Wallet: auto-recharge receipts are no longer lost on a Stripe retry; refunds and disputes are clawed back even when the Stripe customer no longer maps to a user; a won dispute restores the credit to the right wallet; expired promo credit no longer delays auto-recharge retries.
- Hosting: transient box-status errors no longer flip healthy servers to error; the TwinMCP Docs logs tab shows real calls; the playground caps request bodies.
- Hosting: changing an MCP's config (a new API key) now restarts it with the new env: each bridge runs in its own process group and stopping it kills the whole group, plus any old bridge still on its port.
- Hosting: Upstash box names now carry a piece of the server id, so a reused slug can no longer fail provisioning with "Box name ... is already in use".
- Hosting: the catalogue seed that runs at container start sends 100 MCPs per query instead of one, so a restart no longer keeps the site down longer with each batch.
- Fix: the dashboard marketplace showed only the 200 newest MCPs; it now lists the whole catalogue. The home page and sign-up counts follow it (380+).
- Marketplace: a sixteenth batch of 20 MCPs (Google Classroom, Google Forms, Google Jules, Gravatar, Honeybadger, IKEA, Langflow, Livewire Docs, Medusa, OpenStreetMap, Postiz, Preact Docs, Rakuten, Sketchfab, Snowflake, Squarespace, Threads, Trakt, Ultralytics, VueUse Docs) with their logos.
- Marketplace: a fifteenth batch of 20 MCPs (Blogger, Camunda 7, Checkmarx One, CodeChef, Coze, daisyUI, Django Docs, Dovetail, Eraser, Facebook Pages, Faker, Filament Docs, Firewalla, Fish Audio, Freelancer, OpenTelemetry, Pine Script, protocols.io, Semrush, Untappd) with their logos.
- Marketplace: a fourteenth batch of 20 MCPs (AfterShip, Airbrake, Apache Druid, Buy Me a Coffee, Campaign Monitor, Google Ads, HiBob, Intercom, jsDelivr, Noun Project, OpenCritic, Openverse, Penpot, PrestaShop, Qiita, Sefaria, Sonatype Nexus, start.gg, Ticketmaster, Turso) with their logos.
- Marketplace: the Odoo entry now works without the MCP Server module (new optional ODOO_YOLO setting).
- Marketplace: a thirteenth batch of 20 MCPs (Brandfetch, Buffer, bunny.net, CiviCRM, Civo, Cloudron, Dataiku, Drone CI, GoCD, Grav, Instatus, Invoice Ninja, LanguageTool, Mercado Pago, NATS, Personio, Pterodactyl, Ravelry, Rundeck, SimpleLocalize) with their logos.
- Marketplace: a twelfth batch of 20 MCPs (Asana, PostHog, Railway, LeetCode, Zoom, TickTick, OpenTofu, Phabricator, Modrinth, osu!, Splunk, Bandcamp, CoinMarketCap, GoDaddy, Kaggle, HackMD, Syncthing, HackerOne, DEV Community, Cloudflare) with their logos.
- Marketplace: an eleventh batch of 20 niche MCPs (Thunderstore, CurseForge, Grocy, Qualys, MikroTik, Temporal, OpenWrt, SiYuan, TeamSpeak, Matrix, MQTT, Valorant, Scopus, Duplicati, Hostinger, FACEIT, Google Fonts, Tangled, Keenetic, Kiwix) with their logos.
- Marketplace: a tenth batch of 20 niche MCPs (AntV Chart, Vuetify, Chakra UI, shadcn/ui, Tailscale, Google Tag Manager, TestRail, Hashnode, Sumo Logic, Codemagic, Printables, PythonAnywhere, Roboflow, SRG SSR, Favro, Transmission, Simplenote, Nginx Proxy Manager, INSPIRE HEP, Hevy) with their logos. Server pages now show the right package name and pinned version for `uvx --with` and `uvx --python` commands.
- Marketplace: a ninth batch of 20 niche MCPs (Codacy, Unsplash, MainWP, ONLYOFFICE DocSpace, Kibana, AppSignal, PageSpeed Insights, CrateDB, Ghostfolio, GreptimeDB, LimeSurvey, Mastodon, Deutsche Bahn, NixOS, Nextcloud, Porkbun, Scaleway, Migadu, ORCID, changedetection.io) with their logos.
- Marketplace: an eighth batch of 20 niche MCPs (Pixabay, FlightAware, Koyeb, Iconify, wallabag, Stack Overflow, PyPI, PubMed, npm, Mendeley, Malt, Dropbox, Docker Hub, Airbyte, Wise, Zenodo, Pinboard, Gerrit, Audiobookshelf, Caddy) with their logos.
- Marketplace: a seventh batch of 20 niche MCPs (Product Hunt, Better Stack, Square, Make, Zulip, Terraform Registry, SonarQube, Google Gemini, Lemon Squeezy, Databricks, Last.fm, Lichess, Pi-hole, OPNsense, GIPHY, Cal.com, MyAnimeList, Typeform, Uptime Kuma, Mixpanel) with their logos.
- Marketplace: a sixth batch of 20 niche MCPs (Shortcut, Canvas LMS, LangSmith, Tripadvisor, SurrealDB, GitBook, AccuWeather, Okta, ArangoDB, Trino, TimescaleDB, Moodle, Hasura, PocketBase, Strapi, DeepSeek, Redmine, Codecov, X, Forgejo) with their logos.
- Marketplace: a fifth batch of 19 niche MCPs (Upstash, SNCF, Pexels, Sonarr, Radarr, OpenProject, TeamCity, Octopus Deploy, Opsgenie, New Relic, Jaeger, Rancher, Loops, Telegram, Mistral AI, Emby, Dynatrace, Vonage, Pusher) with their logos.
- Marketplace: a fourth batch of 20 niche MCPs (Apache Superset, Mattermost, CockroachDB, Jenkins, Hetzner Cloud, Traefik, Vultr, Semantic Scholar, Rocket.Chat, Wiki.js, OctoPrint & 3D printers, Gumroad, Wolfram|Alpha, Firefly III, Calendly, ntfy, Ollama, Consul, Matomo, Graylog) with their logos.
- Marketplace: a third batch of 20 niche MCPs (Metabase, Redash, Brevo, Plex, ERPNext, Twenty, Twitch, listmonk, Node-RED, Nomad, MLflow, Portainer, authentik, Mailchimp, AdGuard Home, Clockify, WooCommerce, FreshRSS, Prefect, Toggl Track) with their logos.
- Marketplace: 20 more niche MCPs, mostly self-hosted apps (Adyen, Roam Research, Coda, Help Scout, Coolify, BookStack, Actual Budget, Immich, TrueNAS, Chatwoot, Apache Airflow, RabbitMQ, Outline, Paperless-ngx, Unraid, Vikunja, Mealie, Gitea, pfSense, Proxmox VE) with their logos.
- Marketplace: 20 niche MCPs (Ghost, Directus, Plausible, DeepL, Webflow, Plane, VirusTotal, TMDB, Discogs, Strava, Home Assistant, Zendesk, Prismic, MusicBrainz, Jellyfin, AniList, Umami, Steam, Pulumi, Karakeep) with their logos.
- Marketplace: 19 more MCPs with their brand logo — Hugging Face, Mailgun, CircleCI, Datadog, InfluxDB, Paddle, Xero, Argo CD, Cloudinary, Bitbucket, Mailtrap, Rollbar, PagerDuty, Couchbase, OpenSearch, Appwrite, Zotero, Jupyter, Grafana. Jupyter (runs code) needs a funded wallet, like Shell.
- Marketplace: 8 new MCPs with their brand logo — Mapbox, Resend, Contentful, Postman, MySQL, Jira & Confluence, Odoo, Meilisearch.
- Pricing: tool calls €0.40 per 1,000 (was €0.10), small-box CPU-hour €0.99 (was €0.92); compute has its own multiplier, set by WALLET_CPU_HOUR_EUR.
- Database: no more freeze past 10 concurrent queries (postgres.js pipelining hung the Supabase transaction pooler); pool of 15 by default.
- Onboarding: the wizard is offered at sign-up only; once opened, sign-ins and dashboard visits no longer send the account back to it (still reachable from the activation checklist).
- Auth: redirects after sign-in (Google, GitHub, email links) and billing go to the public site, not the container bind address (0.0.0.0:3000).
- Auth: "Continue with GitHub" next to Google; each button shows once its provider is enabled in Supabase.
- Onboarding: a server whose provisioning failed now shows an error with a "Try again" button instead of spinning on "Health checks passing" forever.
- `/api/v2/context?type=json` returns snippets, so the SDK's default `getContext()` and `twinmcp docs --json` work.
- Removed about 4,300 lines of dead code; the site origin is defined once.
