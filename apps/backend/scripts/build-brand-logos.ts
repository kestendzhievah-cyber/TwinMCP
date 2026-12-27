// Builds src/components/brand/logos.generated.ts: the third-party brand marks
// the UI may show ("works with / connect to / in the catalogue" only; see
// docs/DESIGN.md "Logos and trademark rules").
//
// Source: simple-icons@16.35.0 (published 2026-10-11), pinned. The drawings are
// CC0-1.0 except Git (CC-BY-3.0, credit Jason Long), Umami (MIT, credit
// Umami Software), Apache Airflow and Apache Superset (Apache-2.0, credit
// the ASF), Jenkins (CC-BY-SA-3.0, credit the Jenkins project), Redmine
// (CC-BY-SA-2.5, credit Martin Herr), Forgejo (CC-BY-SA-4.0, credit the
// Forgejo authors), Iconify (MIT, credit Iconify OÜ), NixOS (CC-BY-4.0,
// credit Tim Cuthbertson and the NixOS project), Vuetify (MIT, credit the
// Vuetify team), Kiwix (CC-BY-SA-4.0, credit the Kiwix project), Airbrake
// (Apache-2.0, credit Airbrake), Apache Druid (Apache-2.0, credit the ASF),
// OpenTelemetry (CC-BY-4.0, credit the OpenTelemetry Authors), Zig
// (CC-BY-SA-4.0, credit the Zig Software Foundation), Angular (CC-BY-4.0,
// credit Google) and Apache ECharts, Apache Maven and Apache Doris
// (Apache-2.0, credit the ASF).
// The trademarks remain the
// property of their owners. There is NO npm dependency and NO runtime/CI CDN
// call: this script is run by hand and its output file is committed.
//
// Usage (from apps/backend):
//   npx tsx scripts/build-brand-logos.ts             # fetch the pinned files from jsDelivr
//   npx tsx scripts/build-brand-logos.ts <local-dir> # read <dir>/data.json + <dir>/svg/<slug>.svg
//   npx prettier --write src/components/brand/logos.generated.ts
//
// <local-dir> is a folder holding a copy of the package's data/simple-icons.json
// (as data.json) and its icons/ folder (as svg/), e.g. a pre-downloaded copy.
//
// To add a logo: add a row to LOGOS below (key = an IdeKey from
// lib/mcp/client-config.ts or a catalogue slug from lib/servers/seed-catalog.ts),
// re-run the script, and keep src/__tests__/brand-logos.test.ts green. Never add
// a key from the deny-list in that test (Microsoft, Slack, NASA, Autodesk,
// Airbnb, YouTube, GitHub).

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SI_VERSION = "16.35.0";
const CDN = `https://cdn.jsdelivr.net/npm/simple-icons@${SI_VERSION}`;
const OUT = fileURLToPath(new URL("../src/components/brand/logos.generated.ts", import.meta.url));

interface LogoSpec {
  /** Simple Icons slug. */
  si: string;
  /**
   * Fill colour. Omitted: the Simple Icons hex. `null`: render in currentColor
   * (black-only marks, marks whose brand forbids colour, and light marks that
   * vanish on white / light blue). A string: a brand-mandated override.
   */
  hex?: string | null;
  /** Display title override (the Simple Icons title otherwise). */
  title?: string;
  /** Attribution required by the drawing's licence. */
  credit?: string;
}

// Key → Simple Icons slug. Order = output order.
const LOGOS: Record<string, LogoSpec> = {
  // AI clients (IdeKey). No "vscode": Microsoft forbids the icon (text only).
  cursor: { si: "cursor", hex: null }, // black or white only
  "claude-desktop": { si: "claude" }, // Clay D97757, never recoloured
  "claude-code": { si: "claudecode" }, // Clay D97757, never recoloured
  windsurf: { si: "windsurf", hex: null }, // "Do not apply color to symbol"
  cline: { si: "cline", hex: null },
  zed: { si: "zedindustries", hex: "1348DC", title: "Zed" }, // zed.dev/brand blue
  other: { si: "modelcontextprotocol", hex: null }, // the MCP mark

  // Catalogue MCPs (seed-catalog.ts slug → Simple Icons slug).
  notion: { si: "notion", hex: null },
  linear: { si: "linear" },
  stripe: { si: "stripe" }, // blurple; Stripe allows slate, blurple or white
  sentry: { si: "sentry" },
  postgres: { si: "postgresql" },
  supabase: { si: "supabase" },
  mongodb: { si: "mongodb" },
  redis: { si: "redis" },
  figma: { si: "figma" },
  gitlab: { si: "gitlab" },
  hubspot: { si: "hubspot" },
  "brave-search": { si: "brave" },
  "google-maps": { si: "googlemaps" },
  airtable: { si: "airtable" },
  todoist: { si: "todoist" },
  perplexity: { si: "perplexity" },
  elasticsearch: { si: "elasticsearch" },
  neon: { si: "neon" },
  qdrant: { si: "qdrant" },
  elevenlabs: { si: "elevenlabs", hex: null },
  replicate: { si: "replicate", hex: null },
  clickhouse: { si: "clickhouse", hex: null }, // yellow vanishes on light grounds
  trello: { si: "trello" },
  "shopify-dev": { si: "shopify" },
  kubernetes: { si: "kubernetes" },
  reddit: { si: "reddit" },
  clickup: { si: "clickup" },
  discord: { si: "discord" },
  prometheus: { si: "prometheus" },
  kagi: { si: "kagi" },
  neo4j: { si: "neo4j" },
  milvus: { si: "milvus" },
  netlify: { si: "netlify" },
  digitalocean: { si: "digitalocean" },
  searxng: { si: "searxng" },
  git: {
    si: "git",
    credit:
      "Git Logo by Jason Long, licensed under CC BY 3.0 (https://git-scm.com/downloads/logos)",
  },
  sqlite: { si: "sqlite" },
  duckdb: { si: "duckdb", hex: null }, // yellow vanishes on light grounds
  duckduckgo: { si: "duckduckgo" },
  wikipedia: { si: "wikipedia", hex: null },
  arxiv: { si: "arxiv" },
  blender: { si: "blender" },
  mapbox: { si: "mapbox", hex: null }, // black mark
  resend: { si: "resend", hex: null }, // black mark
  contentful: { si: "contentful" },
  postman: { si: "postman" },
  mysql: { si: "mysql" },
  atlassian: { si: "atlassian" },
  odoo: { si: "odoo" },
  meilisearch: { si: "meilisearch" },
  huggingface: { si: "huggingface" },
  mailgun: { si: "mailgun" },
  circleci: { si: "circleci", hex: null },
  datadog: { si: "datadog" },
  influxdb: { si: "influxdb" },
  paddle: { si: "paddle", hex: null },
  xero: { si: "xero" },
  argocd: { si: "argo" },
  cloudinary: { si: "cloudinary" },
  bitbucket: { si: "bitbucket" },
  mailtrap: { si: "mailtrap" },
  rollbar: { si: "rollbar" },
  pagerduty: { si: "pagerduty" },
  couchbase: { si: "couchbase" },
  opensearch: { si: "opensearch" },
  appwrite: { si: "appwrite" },
  zotero: { si: "zotero" },
  jupyter: { si: "jupyter" },
  grafana: { si: "grafana" },
  ghost: { si: "ghost", hex: null },
  directus: { si: "directus", hex: null },
  plausible: { si: "plausibleanalytics" },
  deepl: { si: "deepl", hex: null },
  webflow: { si: "webflow" },
  plane: { si: "plane", hex: null },
  virustotal: { si: "virustotal" },
  tmdb: { si: "themoviedatabase" },
  discogs: { si: "discogs", hex: null },
  strava: { si: "strava" },
  "home-assistant": { si: "homeassistant" },
  zendesk: { si: "zendesk", hex: null },
  prismic: { si: "prismic" },
  musicbrainz: { si: "musicbrainz" },
  jellyfin: { si: "jellyfin" },
  anilist: { si: "anilist" },
  umami: {
    si: "umami",
    hex: null,
    credit:
      "Umami logo by Umami Software, licensed under MIT (https://github.com/umami-software/umami)",
  },
  steam: { si: "steam", hex: null },
  pulumi: { si: "pulumi" },
  karakeep: { si: "karakeep", hex: null },
  adyen: { si: "adyen" },
  "roam-research": { si: "roamresearch", hex: null },
  coda: { si: "coda" },
  "help-scout": { si: "helpscout" },
  coolify: { si: "coolify" },
  bookstack: { si: "bookstack" },
  "actual-budget": { si: "actualbudget" },
  immich: { si: "immich" },
  truenas: { si: "truenas" },
  chatwoot: { si: "chatwoot" },
  airflow: {
    si: "apacheairflow",
    credit:
      "Apache Airflow logo by The Apache Software Foundation, licensed under Apache-2.0 (https://airflow.apache.org)",
  },
  rabbitmq: { si: "rabbitmq" },
  outline: { si: "outline", hex: null },
  paperless: { si: "paperlessngx" },
  unraid: { si: "unraid" },
  vikunja: { si: "vikunja" },
  mealie: { si: "mealie" },
  gitea: { si: "gitea" },
  pfsense: { si: "pfsense", hex: null },
  proxmox: { si: "proxmox" },
  metabase: { si: "metabase" },
  redash: { si: "redash" },
  brevo: { si: "brevo" },
  plex: { si: "plex" },
  erpnext: { si: "erpnext" },
  twenty: { si: "twenty", hex: null },
  twitch: { si: "twitch" },
  listmonk: { si: "listmonk" },
  "node-red": { si: "nodered" },
  nomad: { si: "nomad" },
  mlflow: { si: "mlflow" },
  portainer: { si: "portainer" },
  authentik: { si: "authentik" },
  mailchimp: { si: "mailchimp" },
  "adguard-home": { si: "adguard" },
  clockify: { si: "clockify" },
  woocommerce: { si: "woocommerce" },
  freshrss: { si: "freshrss" },
  prefect: { si: "prefect", hex: null },
  toggl: { si: "toggl" },
  superset: {
    si: "apachesuperset",
    credit:
      "Apache Superset logo by The Apache Software Foundation, licensed under Apache-2.0 (https://superset.apache.org)",
  },
  mattermost: { si: "mattermost" },
  cockroachdb: { si: "cockroachlabs" },
  jenkins: {
    si: "jenkins",
    credit:
      "Jenkins logo by the Jenkins project, licensed under CC-BY-SA-3.0 (https://www.jenkins.io/artwork/)",
  },
  hetzner: { si: "hetzner" },
  traefik: { si: "traefikproxy" },
  vultr: { si: "vultr" },
  "semantic-scholar": { si: "semanticscholar" },
  "rocket-chat": { si: "rocketdotchat" },
  wikijs: { si: "wikidotjs" },
  octoprint: { si: "octoprint" },
  gumroad: { si: "gumroad" },
  "wolfram-alpha": { si: "wolfram" },
  "firefly-iii": { si: "fireflyiii" },
  calendly: { si: "calendly" },
  ntfy: { si: "ntfy" },
  ollama: { si: "ollama", hex: null },
  consul: { si: "consul" },
  matomo: { si: "matomo" },
  graylog: { si: "graylog" },
  upstash: { si: "upstash" },
  sncf: { si: "sncf" },
  pexels: { si: "pexels" },
  sonarr: { si: "sonarr" },
  radarr: { si: "radarr" },
  openproject: { si: "openproject" },
  teamcity: { si: "teamcity", hex: null },
  "octopus-deploy": { si: "octopusdeploy" },
  opsgenie: { si: "opsgenie", hex: null },
  "new-relic": { si: "newrelic" },
  jaeger: { si: "jaeger" },
  rancher: { si: "rancher" },
  loops: { si: "loops" },
  telegram: { si: "telegram" },
  mistral: { si: "mistralai" },
  emby: { si: "emby" },
  dynatrace: { si: "dynatrace" },
  vonage: { si: "vonage", hex: null },
  pusher: { si: "pusher", hex: null },
  shortcut: { si: "shortcut" },
  "canvas-lms": { si: "canvas" },
  langsmith: { si: "langchain" },
  tripadvisor: { si: "tripadvisor" },
  surrealdb: { si: "surrealdb" },
  gitbook: { si: "gitbook" },
  accuweather: { si: "accuweather" },
  okta: { si: "okta" },
  arangodb: { si: "arangodb" },
  trino: { si: "trino" },
  timescaledb: { si: "timescale" },
  moodle: { si: "moodle" },
  hasura: { si: "hasura" },
  pocketbase: { si: "pocketbase" },
  strapi: { si: "strapi" },
  deepseek: { si: "deepseek" },
  redmine: {
    si: "redmine",
    credit:
      "Redmine logo by Martin Herr, licensed under CC-BY-SA-2.5 (https://www.redmine.org/projects/redmine/wiki/Logo)",
  },
  codecov: { si: "codecov" },
  "x-twitter": { si: "x", hex: null },
  forgejo: {
    si: "forgejo",
    credit:
      "Forgejo logo by the Forgejo authors, licensed under CC-BY-SA-4.0 (https://codeberg.org/forgejo/meta)",
  },
  producthunt: { si: "producthunt" },
  "better-stack": { si: "betterstack", hex: null },
  square: { si: "square" },
  make: { si: "make" },
  zulip: { si: "zulip" },
  "terraform-registry": { si: "terraform" },
  sonarqube: { si: "sonarqubeserver" },
  gemini: { si: "googlegemini" },
  "lemon-squeezy": { si: "lemonsqueezy" },
  databricks: { si: "databricks" },
  lastfm: { si: "lastdotfm" },
  lichess: { si: "lichess", hex: null },
  "pi-hole": { si: "pihole" },
  opnsense: { si: "opnsense" },
  giphy: { si: "giphy" },
  "cal-com": { si: "caldotcom" },
  myanimelist: { si: "myanimelist" },
  typeform: { si: "typeform" },
  "uptime-kuma": { si: "uptimekuma" },
  mixpanel: { si: "mixpanel" },
  pixabay: { si: "pixabay" },
  flightaware: { si: "flightaware" },
  koyeb: { si: "koyeb", hex: null },
  iconify: {
    si: "iconify",
    credit: "Iconify logo by Iconify OÜ, licensed under MIT (https://github.com/iconify)",
  },
  wallabag: { si: "wallabag" },
  "stack-overflow": { si: "stackoverflow" },
  pypi: { si: "pypi" },
  pubmed: { si: "pubmed" },
  npm: { si: "npm" },
  mendeley: { si: "mendeley" },
  malt: { si: "malt" },
  dropbox: { si: "dropbox" },
  "docker-hub": { si: "docker" },
  airbyte: { si: "airbyte" },
  wise: { si: "wise" },
  zenodo: { si: "zenodo" },
  pinboard: { si: "pinboard" },
  gerrit: { si: "gerrit", hex: null },
  audiobookshelf: { si: "audiobookshelf" },
  caddy: { si: "caddy" },
  codacy: { si: "codacy", hex: null },
  unsplash: { si: "unsplash", hex: null },
  mainwp: { si: "mainwp" },
  "onlyoffice-docspace": { si: "onlyoffice", hex: null },
  kibana: { si: "kibana" },
  appsignal: { si: "appsignal" },
  "pagespeed-insights": { si: "pagespeedinsights" },
  cratedb: { si: "cratedb" },
  ghostfolio: { si: "ghostfolio" },
  greptimedb: { si: "greptimedb" },
  limesurvey: { si: "limesurvey" },
  mastodon: { si: "mastodon" },
  "deutsche-bahn": { si: "deutschebahn" },
  nixos: {
    si: "nixos",
    credit:
      "NixOS logo by Tim Cuthbertson and the NixOS project, licensed under CC BY 4.0 (https://brand.nixos.org)",
  },
  nextcloud: { si: "nextcloud" },
  porkbun: { si: "porkbun" },
  scaleway: { si: "scaleway" },
  migadu: { si: "migadu" },
  orcid: { si: "orcid" },
  changedetection: { si: "changedetection" },
  "antv-chart": { si: "antv" },
  vuetify: {
    si: "vuetify",
    credit:
      "Vuetify logo by the Vuetify team, licensed under MIT (https://vuetifyjs.com/resources/brand-kit)",
  },
  "chakra-ui": { si: "chakraui" },
  "shadcn-ui": { si: "shadcnui", hex: null },
  tailscale: { si: "tailscale", hex: null },
  "google-tag-manager": { si: "googletagmanager" },
  testrail: { si: "testrail" },
  hashnode: { si: "hashnode" },
  "sumo-logic": { si: "sumologic" },
  codemagic: { si: "codemagic" },
  printables: { si: "printables" },
  pythonanywhere: { si: "pythonanywhere" },
  roboflow: { si: "roboflow" },
  "srg-ssr": { si: "srgssr" },
  favro: { si: "favro" },
  transmission: { si: "transmission" },
  simplenote: { si: "simplenote" },
  "nginx-proxy-manager": { si: "nginxproxymanager" },
  "inspire-hep": { si: "inspire" },
  hevy: { si: "hevy", hex: null },
  thunderstore: { si: "thunderstore" },
  curseforge: { si: "curseforge" },
  grocy: { si: "grocy" },
  qualys: { si: "qualys" },
  mikrotik: { si: "mikrotik", hex: null },
  temporal: { si: "temporal", hex: null },
  siyuan: { si: "siyuan" },
  teamspeak: { si: "teamspeak" },
  matrix: { si: "matrix", hex: null },
  mqtt: { si: "mqtt" },
  valorant: { si: "valorant" },
  scopus: { si: "scopus" },
  duplicati: { si: "duplicati" },
  hostinger: { si: "hostinger" },
  faceit: { si: "faceit" },
  "google-fonts": { si: "googlefonts" },
  tangled: { si: "tangled", hex: null },
  keenetic: { si: "keenetic" },
  openwrt: { si: "openwrt" },
  asana: { si: "asana" },
  posthog: { si: "posthog", hex: null },
  railway: { si: "railway", hex: null },
  leetcode: { si: "leetcode" },
  zoom: { si: "zoom" },
  ticktick: { si: "ticktick" },
  opentofu: { si: "opentofu" },
  phabricator: { si: "phabricator" },
  modrinth: { si: "modrinth" },
  osu: { si: "osu" },
  splunk: { si: "splunk", hex: null },
  coinmarketcap: { si: "coinmarketcap", hex: null },
  godaddy: { si: "godaddy" },
  kaggle: { si: "kaggle" },
  hackmd: { si: "hackmd" },
  syncthing: { si: "syncthing" },
  hackerone: { si: "hackerone" },
  devto: { si: "devdotto", hex: null },
  cloudflare: { si: "cloudflare" },
  bandcamp: { si: "bandcamp" },
  tomtom: { si: "tomtom" },
  mui: { si: "mui" },
  angular: {
    si: "angular",
    hex: null,
    credit: "Angular logo by Google, licensed under CC BY 4.0 (https://angular.dev/press-kit)",
  },
  alchemy: { si: "alchemy", hex: null },
  "apache-echarts": {
    si: "apacheecharts",
    credit:
      "Apache ECharts logo by the Apache Software Foundation, licensed under Apache-2.0 (https://echarts.apache.org)",
  },
  "apache-maven": {
    si: "apachemaven",
    credit:
      "Apache Maven logo by the Apache Software Foundation, licensed under Apache-2.0 (https://maven.apache.org)",
  },
  apifox: { si: "apifox" },
  atomgit: { si: "atomgit" },
  socket: { si: "socket" },
  icloud: { si: "icloud" },
  mdn: { si: "mdnwebdocs", hex: null },
  minio: { si: "minio" },
  openzeppelin: { si: "openzeppelin" },
  "radix-ui": { si: "radixui", hex: null },
  retool: { si: "retool", hex: null },
  ups: { si: "ups", hex: null },
  vercel: { si: "vercel", hex: null },
  "apache-doris": {
    si: "apachedoris",
    credit:
      "Apache Doris logo by the Apache Software Foundation, licensed under Apache-2.0 (https://doris.apache.org)",
  },
  "league-of-legends": { si: "leagueoflegends" },
  teradata: { si: "teradata" },
  "bambu-lab": { si: "bambulab" },
  basecamp: { si: "basecamp", hex: null },
  cardano: { si: "cardano" },
  codeforces: { si: "codeforces" },
  "apache-kafka": {
    si: "apachekafka",
    hex: null,
    credit:
      "Apache Kafka logo by the Apache Software Foundation, licensed under Apache-2.0 (https://kafka.apache.org)",
  },
  igdb: { si: "igdb" },
  line: { si: "line" },
  looker: { si: "looker" },
  mantine: {
    si: "mantine",
    credit:
      "Mantine logo by Vitaly Rtishchev, licensed under MIT (https://github.com/mantinedev/mantine)",
  },
  polars: { si: "polars" },
  solana: { si: "solana" },
  spinnaker: { si: "spinnaker" },
  "starling-bank": { si: "starlingbank" },
  steamdb: { si: "steamdb", hex: null },
  storyblok: { si: "storyblok" },
  svgo: { si: "svgo" },
  tidal: { si: "tidal", hex: null },
  wakatime: { si: "wakatime", hex: null },
  wasabi: { si: "wasabi" },
  "apache-flink": {
    si: "apacheflink",
    credit: "Apache Flink logo by the Apache Software Foundation, Apache License 2.0",
  },
  conan: { si: "conan" },
  groupme: { si: "groupme" },
  mixcloud: { si: "mixcloud" },
  modelscope: { si: "modelscope" },
  pastebin: { si: "pastebin", hex: null },
  "stack-exchange": { si: "stackexchange" },
  tablecheck: { si: "tablecheck" },
  "app-store": { si: "appstore" },
  unity: { si: "unity", hex: null },
  mariadb: { si: "mariadb", hex: null },
  picnic: { si: "picnic" },
  padlet: { si: "padlet" },
  overleaf: { si: "overleaf" },
  "akamai-cloud": { si: "akamai" },
  adonisjs: { si: "adonisjs" },
  siemens: { si: "siemens" },
  celery: { si: "celery" },
  blazemeter: { si: "blazemeter" },
  plurk: { si: "plurk" },
  "meta-ads": { si: "meta" },
  "display-video-360": { si: "googledisplayandvideo360" },
  "ant-design": { si: "antdesign" },
  "tailwind-css": { si: "tailwindcss" },
  tidb: { si: "tidb" },
  xendit: { si: "xendit" },
  phonepe: { si: "phonepe" },
  svelte: { si: "svelte" },
  vk: { si: "vk" },
  kakaotalk: { si: "kakaotalk" },
  sympy: { si: "sympy" },
  numpy: { si: "numpy", hex: null },
  zig: {
    si: "zig",
    credit: "Zig logo by the Zig Software Foundation, CC BY-SA 4.0",
  },
  "apple-podcasts": { si: "applepodcasts" },
  openrouter: { si: "openrouter" },
  drupal: { si: "drupal" },
  "1password": { si: "1password" },
  bilibili: { si: "bilibili" },
  scrapy: { si: "scrapy" },
  dailymotion: { si: "dailymotion", hex: null },
  gmail: { si: "gmail" },
  "google-drive": { si: "googledrive" },
  velog: { si: "velog" },
  telegraph: { si: "telegraph", hex: null },
  "google-sheets": { si: "googlesheets" },
  instagram: { si: "instagram" },
  "pinterest-ads": { si: "pinterest" },
  "tiktok-ads": { si: "tiktok", hex: null },
  graphql: { si: "graphql" },
  bluesky: { si: "bluesky" },
  "addy-io": { si: "addydotio", hex: null },
  fortran: { si: "fortran" },
  aparat: { si: "aparat" },
  swarm: { si: "swarm" },
  imdb: { si: "imdb" },
  modal: { si: "modal" },
  qiskit: { si: "qiskit" },
  frappe: { si: "frappe" },
  patreon: { si: "patreon", hex: null },
  swagger: { si: "swagger" },
  primereact: { si: "primereact" },
  gsap: { si: "gsap" },
  activitypub: { si: "activitypub" },
  etsy: { si: "etsy" },
  "google-tasks": { si: "googletasks" },
  "google-chat": { si: "googlechat" },
  stackblitz: { si: "stackblitz" },
  viber: { si: "viber" },
  vtex: { si: "vtex" },
  stellar: { si: "stellar" },
  substack: { si: "substack" },
  tanstack: { si: "tanstack", hex: null },
  "bigcommerce-docs": { si: "bigcommerce", hex: null },
  binance: { si: "binance" },
  salla: { si: "salla", hex: null },
  brex: { si: "brex", hex: null },
  "ui5-web-components": { si: "sap" },
  "snapchat-ads": { si: "snapchat" },
  ifood: { si: "ifood" },
  buefy: { si: "buefy" },
  gravatar: { si: "gravatar" },
  "google-forms": { si: "googleforms" },
  "google-classroom": { si: "googleclassroom" },
  "google-jules": { si: "googlejules" },
  honeybadger: { si: "honeybadger" },
  langflow: { si: "langflow", hex: null },
  livewire: { si: "livewire" },
  medusa: { si: "medusa", hex: null },
  postiz: { si: "postiz" },
  rakuten: { si: "rakuten" },
  ikea: { si: "ikea" },
  openstreetmap: { si: "openstreetmap" },
  sketchfab: { si: "sketchfab" },
  snowflake: { si: "snowflake" },
  squarespace: { si: "squarespace", hex: null },
  threads: { si: "threads", hex: null },
  trakt: { si: "trakt" },
  ultralytics: { si: "ultralytics" },
  vueuse: { si: "vueuse" },
  preact: { si: "preact" },
  opentelemetry: {
    si: "opentelemetry",
    hex: null,
    credit:
      "OpenTelemetry logo by the OpenTelemetry Authors, licensed under CC-BY-4.0 (https://github.com/cncf/artwork)",
  },
  "pine-script": { si: "pinescript" },
  "protocols-io": { si: "protocolsdotio" },
  "facebook-pages": { si: "facebook" },
  coze: { si: "coze" },
  camunda: { si: "camunda" },
  dovetail: { si: "dovetail", hex: null },
  daisyui: { si: "daisyui" },
  firewalla: { si: "firewalla" },
  eraser: { si: "eraser" },
  codechef: { si: "codechef" },
  django: { si: "django", hex: null },
  filament: { si: "filament" },
  faker: { si: "faker" },
  blogger: { si: "blogger" },
  untappd: { si: "untappd" },
  semrush: { si: "semrush" },
  checkmarx: { si: "checkmarx" },
  freelancer: { si: "freelancer" },
  "fish-audio": { si: "fishaudio" },
  aftership: { si: "aftership" },
  airbrake: {
    si: "airbrake",
    credit: "Airbrake logo by Airbrake, licensed under Apache-2.0 (https://github.com/airbrake)",
  },
  "apache-druid": {
    si: "apachedruid",
    credit:
      "Apache Druid logo by the Apache Software Foundation, licensed under Apache-2.0 (https://druid.apache.org)",
  },
  "buy-me-a-coffee": { si: "buymeacoffee" },
  "campaign-monitor": { si: "campaignmonitor", hex: null },
  "google-ads": { si: "googleads" },
  hibob: { si: "hibob" },
  intercom: { si: "intercom" },
  jsdelivr: { si: "jsdelivr" },
  "noun-project": { si: "nounproject", hex: null },
  opencritic: { si: "opencritic" },
  openverse: { si: "openverse" },
  penpot: { si: "penpot", hex: null },
  prestashop: { si: "prestashop" },
  qiita: { si: "qiita" },
  sefaria: { si: "sefaria", hex: null },
  "sonatype-nexus": { si: "sonatype", hex: null },
  "start-gg": { si: "startdotgg" },
  ticketmaster: { si: "ticketmaster" },
  turso: { si: "turso" },
  brandfetch: { si: "brandfetch" },
  buffer: { si: "buffer", hex: null },
  bunny: { si: "bunnydotnet" },
  civicrm: { si: "civicrm" },
  civo: { si: "civo" },
  cloudron: { si: "cloudron" },
  dataiku: { si: "dataiku" },
  drone: { si: "drone", hex: null },
  gocd: { si: "gocd" },
  grav: { si: "grav", hex: null },
  instatus: { si: "instatus" },
  "invoice-ninja": { si: "invoiceninja", hex: null },
  languagetool: { si: "languagetool" },
  "mercado-pago": { si: "mercadopago" },
  nats: { si: "natsdotio" },
  personio: { si: "personio", hex: null },
  pterodactyl: { si: "pterodactyl" },
  ravelry: { si: "ravelry" },
  rundeck: { si: "rundeck" },
  simplelocalize: { si: "simplelocalize", hex: null },
  kiwix: {
    si: "kiwix",
    hex: null,
    credit:
      "Kiwix logo by the Kiwix project, licensed under CC-BY-SA-4.0 (https://wiki.kiwix.org/wiki/Logo)",
  },
};

interface SiEntry {
  title: string;
  slug: string;
  hex: string;
  license?: { type: string };
}

const localDir = process.argv[2] ? resolve(process.argv[2]) : null;

async function loadData(): Promise<SiEntry[]> {
  if (localDir) return JSON.parse(await readFile(join(localDir, "data.json"), "utf8"));
  const res = await fetch(`${CDN}/data/simple-icons.json`);
  if (!res.ok) throw new Error(`simple-icons.json: HTTP ${res.status}`);
  return (await res.json()) as SiEntry[];
}

async function loadSvg(slug: string): Promise<string> {
  if (localDir) return readFile(join(localDir, "svg", `${slug}.svg`), "utf8");
  const res = await fetch(`${CDN}/icons/${slug}.svg`);
  if (!res.ok) throw new Error(`${slug}.svg: HTTP ${res.status}`);
  return res.text();
}

function extractPath(slug: string, svg: string): string {
  if (!/viewBox="0 0 24 24"/.test(svg)) throw new Error(`${slug}: unexpected viewBox`);
  const paths = [...svg.matchAll(/<path\b[^>]*\bd="([^"]+)"/g)].map((m) => m[1]);
  if (paths.length !== 1 || !paths[0].trim()) {
    throw new Error(`${slug}: expected exactly one <path d>, found ${paths.length}`);
  }
  return paths[0];
}

const HEX = /^[0-9A-F]{6}$/;

async function main() {
  const data = await loadData();
  const bySlug = new Map(data.map((e) => [e.slug, e]));
  const lines: string[] = [];

  for (const [key, spec] of Object.entries(LOGOS)) {
    const entry = bySlug.get(spec.si);
    if (!entry) throw new Error(`${key}: "${spec.si}" is not in simple-icons@${SI_VERSION}`);
    const license = entry.license?.type ?? "CC0-1.0";
    if (license !== "CC0-1.0" && !spec.credit) {
      throw new Error(`${key}: licence ${license} needs a credit line`);
    }
    const hex = spec.hex === undefined ? entry.hex.toUpperCase() : spec.hex;
    if (hex !== null && !HEX.test(hex)) throw new Error(`${key}: bad hex ${hex}`);
    const path = extractPath(spec.si, await loadSvg(spec.si));
    const fields = [
      `title: ${JSON.stringify(spec.title ?? entry.title)}`,
      `hex: ${hex === null ? "null" : JSON.stringify(hex)}`,
      `path: ${JSON.stringify(path)}`,
    ];
    if (spec.credit) fields.push(`credit: ${JSON.stringify(spec.credit)}`);
    lines.push(`  ${JSON.stringify(key)}: { ${fields.join(", ")} },`);
  }

  const out = `// GENERATED FILE: do not edit by hand. Re-run scripts/build-brand-logos.ts.
// simple-icons-version: ${SI_VERSION}
//
// Paths from Simple Icons (https://simpleicons.org), CC0-1.0, except Git
// (Git Logo by Jason Long, CC BY 3.0). All logos are trademarks of their
// respective owners; their use does not imply endorsement. Show them only in a
// "works with / connect to / available in the catalogue" sense, unmodified and
// never tinted with theme colours. hex === null renders in currentColor.

export interface BrandLogoDef {
  title: string;
  /** Brand fill without "#", or null to render in currentColor. */
  hex: string | null;
  /** Single SVG path in a 0 0 24 24 viewBox. */
  path: string;
  /** Attribution required by the drawing's licence. */
  credit?: string;
}

export const BRAND_LOGOS: Readonly<Record<string, BrandLogoDef>> = {
${lines.join("\n")}
};
`;
  await mkdir(dirname(OUT), { recursive: true });
  await writeFile(OUT, out, "utf8");
  console.log(`Wrote ${Object.keys(LOGOS).length} logos to ${OUT}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
