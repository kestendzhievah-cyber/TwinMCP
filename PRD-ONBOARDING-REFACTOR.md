# PRD: Onboarding Refactor — Time to First Tool Call < 5 min

**Owner:** Product/Engineering  
**Status:** Draft v1.0  
**Target:** Sprint 1-2 (2 weeks)  
**North Star Metric:** `first_tool_call` completion rate

---

## 1. Problème actuel

### Funnel réel (estimé)
| Étape | Conversion | Drop-off |
|-------|------------|----------|
| Landing → CTA click | ~8% | — |
| CTA → Signup submit | ~60% | 40% |
| Signup → Email confirm | ~70% | 30% |
| Email → Onboarding start | ~50% | 50% |
| Step 1 (IDE) → Step 2 | ~75% | 25% |
| Step 2 (Server) → Step 3 | ~65% | 35% |
| Step 3 (MCP) → Step 4 | ~60% | 40% |
| Step 4 (Connect) → Test pass | ~45% | 55% |
| **Test pass → First tool call** | **~30%** | **70%** |

**Total: ~0.3% des visiteurs → premier tool call réussi**

### Points de douleur identifiés
1. **Step 1 (IDE) bloquant** — 8 options, pas de skip, `disabled={!selected}` sur Next
2. **Step 2 (Server) passif** — 15-30s d'attente sans feedback visuel riche
3. **Ordre illogique** — IDE avant serveur (le serveur = valeur, IDE = config)
4. **Test connexion trop tard** — Étape 4 seulement, après tout l'investissement
5. **Pas de "instant win"** — Rien de concret avant email confirmation
6. **MCP locks frustrants** — "Unlocks with first top-up" sans contexte

---

## 2. Vision cible

### Nouveau parcours (5 min max)

```
Landing
  → CTA "Get €10 free credit" (unique, primary)
  
/signup
  → Email + password only (no name, no IDE choice)
  → Auto-create "Demo Server" en background (hidden)
  
/auth/callback → /onboarding
  → Step 1: Server name (pré-rempli "my-mcp") + provisioning START
  → Step 2: MCP picker (default: twinmcp-docs, zero-config) → INSTALL AUTO
  → Step 3: Connection test AUTO-RUN (initialize + tools/list)
  → Step 4: Config snippet + "Go to server" (DONE)

Dashboard → First tool call dans l'IDE (guided)
```

### Principes directeurs
1. **Valeur d'abord, config après** — Serveur + MCP avant IDE
2. **Defaults intelligents** — Cursor + small box + twinmcp-docs
3. **Feedback continu** — Progress bar, steps animés, temps restant
4. **Skip everywhere** — Tout est optionnel, modifiable plus tard
5. **Auto-test** — Test connexion lancé automatiquement

---

## 3. Spécifications détaillées

### 3.1 Réordonnancement des étapes

| Ancien | Nouveau | Raison |
|--------|---------|--------|
| 1. IDE choice | 1. Server name + provisioning | Serveur = valeur核心 |
| 2. Server create | 2. MCP picker (pre-select docs) | MCP = utilité immédiate |
| 3. MCP install | 3. Connection test (auto) | Validation technique précoce |
| 4. Connect + test | 4. Config snippet + finish | Dernière étape = copy-paste |

### 3.2 Step 1 — Server (fusion Welcome + Server)

```tsx
// Nouveau StepServerProps
interface StepServerProps {
  // Plus d'existingServer check ici (géré en amont)
  onReady: (server: Server) => void;
  onBack: () => void;
  prefillName?: string; // "my-mcp"
}
```

**UI :**
- Titre : "Name your server" (pré-rempli)
- Box size : Small (locked, badge "Free tier")
- **Provisioning démarre IMMÉDIATEMENT** au clic "Create"
- Progress steps animés (4 étapes visuelles)
- Bouton "Continue in background" dès 10s
- Skip possible → server créé en background, passe à Step 2

### 3.3 Step 2 — MCP Picker (fusion MCP + Connect partiel)

```tsx
// Nouveau StepMcpProps
interface StepMcpProps {
  serverId: string;
  serverName: string;
  onInstalled: (mcpSlug: string) => void;
  onSkip: () => void; // "Use twinmcp-docs only"
  onBack: () => void;
  preselectedMcp?: "twinmcp-docs"; // default
}
```

**UI :**
- Deux sections : "Popular apps" (need key) + "Instant (no key)"
- **twinmcp-docs pré-sélectionné** (premier dans "Instant")
- Badge "Already installing…" sur twinmcp-docs
- Auto-install au mount (pas de clic "Install" requis)
- Skip button : "Just docs for now" → passe à Step 3
- Tooltip sur locks : "Requires first top-up (€5 min). Free credit covers standard MCPs."

### 3.4 Step 3 — Connection Test (NOUVEAU, auto)

```tsx
// Nouveau StepConnectProps (simplifié)
interface StepConnectProps {
  serverId: string;
  serverName: string;
  serverSlug: string;
  mcpSlug: string; // twinmcp-docs ou celui installé
  ide: IdePreference; // pré-rempli depuis metadata ou "cursor"
  onFinish: () => void;
  onBack: () => void;
}
```

**UI :**
- **Test connexion AUTO-LANCE** au mount
- Pendant test : spinner + "Testing your connection…"
- Succès : 🎉 "Connection works!" + snippet config + prompt suggéré
- Échec : diagnostic + "Retry" + "Open server anyway"
- Tabs IDE (Cursor, Claude Code, etc.) pour changer snippet
- Bouton primary : "Go to my server" (finish onboarding)

### 3.5 Progress Indicator (GLOBAL)

```tsx
// Composant ProgressBar affiché en haut de CHAQUE étape
const STEPS = [
  { id: 1, label: "Server", href: "/onboarding?step=1" },
  { id: 2, label: "MCP", href: "/onboarding?step=2" },
  { id: 3, label: "Test", href: "/onboarding?step=3" },
  { id: 4, label: "Done", href: "/onboarding?step=4" },
];

// Visuel : bar 4 segments, étape active = brand, passées = success, futures = muted
// Mobile : steps compacts (cercles), Desktop : labels complets
```

---

## 4. Changements techniques

### 4.1 Onboarding Page (`app/onboarding/page.tsx`)

- Supprimer `step-welcome` de l'import
- Ordre wizard : `StepServer` → `StepMcp` → `StepConnect`
- Passer `serverId`/`serverName`/`serverSlug` entre étapes via wizard state
- Pré-remplir `ide` depuis `user.metadata.ide_preference` ou "cursor"

### 4.2 Wizard Component (`components/onboarding/wizard.tsx`)

- State global : `{ server?, mcpSlug?, ide? }`
- Navigation : `next()`, `back()`, `skip()`, `finish()`
- Persistance : `sessionStorage` pour survive refresh
- Progress bar rendu en haut (sticky)

### 4.3 API — Provisioning async

- `POST /api/v2/servers` retourne `{ id, slug, status: "provisioning" }` immédiatement
- Polling `/api/v2/servers/{id}/health` existant OK
- Ajouter `GET /api/v2/servers/{id}/provisioning-status` pour steps détaillés

### 4.4 MCP Auto-install

- Au mount de StepMcp : `POST /api/v2/servers/{id}/mcps` pour twinmcp-docs
- Si déjà installé (revisit) → skip silencieux
- `justInstalled` flag passé à StepConnect

---

## 5. Métriques de succès

| Métrique | Baseline | Target | Mesure |
|----------|----------|--------|--------|
| `onboarding_started` | 100% | 100% | Event |
| `step_1_complete` (server created) | ~65% | **>85%** | Event |
| `step_2_complete` (mcp installed) | ~40% | **>70%** | Event |
| `step_3_complete` (test passed) | ~18% | **>50%** | Event |
| `onboarding_completed` | ~12% | **>40%** | Event |
| `first_tool_call` (24h) | ~5% | **>20%** | Event |
| **Time to first tool call** | ~12 min | **< 5 min** | Timestamp diff |
| Drop-off Step 1 | 35% | **< 15%** | Funnel |
| Drop-off Step 2 | 40% | **< 20%** | Funnel |

---

## 6. Plan d'exécution (2 semaines)

### Semaine 1 — Core Flow

| Jour | Livrable |
|------|----------|
| Lundi | ProgressBar component + Wizard state management |
| Mardi | StepServer refactor (progress steps, auto-start provisioning) |
| Mercredi | StepMcp refactor (default twinmcp-docs, auto-install) |
| Jeudi | StepConnect refactor (auto-test, snippet tabs) |
| Vendredi | Intégration wizard + navigation + persistance |

### Semaine 2 — Polish & Edge Cases

| Jour | Livrable |
|------|----------|
| Lundi | Skip flows, back navigation, refresh survival |
| Mardi | Error states (provisioning failed, install failed, test failed) |
| Mercredi | Existing server detection (revisit onboarding) |
| Jeudi | Accessibility audit + mobile testing |
| Vendredi | QA, bug fixes, deploy staging |

---

## 7. Risques & Mitigations

| Risque | Probabilité | Impact | Mitigation |
|--------|-------------|--------|------------|
| Provisioning > 30s fréquent | Haute | Abandon | "Continue in background" dès 10s, server créé async |
| twinmcp-docs install fail | Moyenne | Bloquant | Fallback silencieux → StepConnect avec `isDocsDefault=true` |
| User revient sur onboarding (refresh) | Moyenne | Perte état | `sessionStorage` + `?force=1` reset |
| Existing server + new MCP | Faible | Confusion | Détection server existant → skip StepServer |
| Mobile UX dégradée | Moyenne | Conversion | Test mobile-first, progress bar compact |

---

## 8. Rollout Strategy

1. **Feature flag** : `NEW_ONBOARDING=1` (env var)
2. **Canary** : 10% traffic (internal + beta users)
3. **Ramp** : 25% → 50% → 100% sur 5 jours
4. **Rollback** : `NEW_ONBOARDING=0` instantané
5. **Monitoring** : Dashboard funnel temps réel (PostHog)

---

## 9. Définition de "Done"

- [ ] Tous les 4 steps fonctionnels end-to-end
- [ ] Progress bar visible et accurate
- [ ] Skip/back/refresh fonctionnent
- [ ] Auto-install twinmcp-docs + auto-test
- [ ] Métriques PostHog trackées à chaque step
- [ ] Mobile testé (375px, 414px)
- [ ] Accessibilité : focus visible, ARIA labels, color contrast
- [ ] Documentation mise à jour (README onboarding)
- [ ] Code review approuvée

---

## 10. Post-Launch (Semaine 3-4)

- A/B test : nouveau vs ancien onboarding (50/50)
- Analyse drop-off par step (PostHog funnel)
- Itération sur copy/UX selon données
- Email nurture J+1/J+3/J+7 pour non-completers
- Referral program : "Give €10, get €10" après premier tool call

---

*Document vivant — mettre à jour à chaque itération.*