# A/B Test Plan — Onboarding & Landing Conversion

**Owner:** Product/Growth  
**Status:** Ready for review  
**Target:** Launch with new onboarding (feature flag `NEW_ONBOARDING=1`)

---

## 1. Objectifs

### North Star
**Augmenter `first_tool_call` (premier tool call réussi dans les 24h) de 5% → 20%**

### Métriques secondaires
| Métrique | Baseline | Target | Minimum Detectable Effect (MDE) |
|----------|----------|--------|--------------------------------|
| Signup → Email confirm | 70% | 75% | +5pp |
| Onboarding start → Step 1 complete | 65% | 85% | +20pp |
| Onboarding completed | 12% | 40% | +28pp |
| Time to first tool call | 12 min | < 5 min | -7 min |
| Paid top-up (30 jours) | 3% | 5% | +2pp |

---

## 2. Hypothèses & Variantes

### Test A : Landing Page Hero (CTA Strategy)

| Variante | Description | Hypothèse |
|----------|-------------|-----------|
| **Control (A)** | Hero actuel : 2 CTA (Primary "Get €10", Secondary "Browse") + ConfigCard droite | Baseline |
| **Treatment (B)** | Hero v2 : 1 CTA primary "Get €10 free credit", Ghost "Browse catalogue", Demo video placeholder, Trust stats bar | **H1**: CTA unique + demo visuel + trust stats → +15% CTR sur primary CTA |

**Métrique primaire :** `landing_cta_click{location=hero_primary}` / `landing_view`

---

### Test B : Onboarding Flow (Core)

| Variante | Description | Hypothèse |
|----------|-------------|-----------|
| **Control (A)** | Onboarding actuel : 4 étapes (IDE → Server → MCP → Connect), IDE obligatoire, test manuel étape 4 | Baseline |
| **Treatment (B)** | Nouvel onboarding : 3 étapes (Server → MCP auto → Test auto), Skip IDE, twinmcp-docs défaut, auto-test | **H2**: Réordonnancement + defaults + auto-test → +300% onboarding completion (12% → 40%) |

**Métrique primaire :** `onboarding_completed` / `onboarding_started`

**Métriques secondaires par étape :**
- `step_1_complete` (server created)
- `step_2_complete` (mcp installed)  
- `step_3_complete` (test passed)

---

### Test C : Marketplace Lock Tooltips (Copy)

| Variante | Description | Hypothèse |
|----------|-------------|-----------|
| **Control (A)** | LockedPill : "Unlocks with first top-up" (pas de tooltip) | Baseline |
| **Treatment (B)** | LockedPill + Tooltip : "Compute-heavy MCPs require funded account. Free credit covers standard MCPs. Top up from €5 to unlock." | **H3**: Contexte clair → -50% frustration clicks sur billing, +10% top-up initiation |

**Métrique primaire :** `marketplace_lock_click` → `topup_initiated{source=marketplace}`

---

### Test D : Signup Form Fields (Friction)

| Variante | Description | Hypothèse |
|----------|-------------|-----------|
| **Control (A)** | Email + Password + Name (3 champs) | Baseline |
| **Treatment (B)** | Email + Password seulement (2 champs), Name optionnel plus tard | **H4**: -1 champ → +10% signup submit rate |

**Métrique primaire :** `signup_submitted` / `signup_started`

---

## 3. Design Expérimental

### Randomisation
- **Unit :** User ID (cookie `ab_test_id` persisté 90 jours)
- **Allocation :** 50/50 par test, indépendant
- **Stratification :** Par source (direct, organic, paid, referral) via `utm_source`

### Durée & Puissance

| Test | Baseline Rate | MDE | Alpha | Power | Sample/Variante | Durée estimée |
|------|---------------|-----|-------|-------|-----------------|---------------|
| A (Hero CTA) | 8% CTR | +1.2pp (15%) | 0.05 | 0.80 | 8,500 | 2 semaines |
| B (Onboarding) | 12% completion | +3.6pp (30%) | 0.05 | 0.90 | 1,200 | 3 semaines |
| C (Lock tooltip) | 2% click→topup | +0.2pp (10%) | 0.05 | 0.80 | 45,000 | 4 semaines |
| D (Signup fields) | 60% submit | +6pp (10%) | 0.05 | 0.80 | 2,000 | 2 semaines |

**Note :** Test B (onboarding) nécessite moins d'échantillon car effect size énorme attendu.

### Séquencement
1. **Semaine 1-2** : Tests A + D (landing + signup) — quick wins
2. **Semaine 2-4** : Test B (onboarding) — core, plus long
3. **Semaine 3-5** : Test C (marketplace) — plus long (trafic faible)

---

## 4. Implémentation Technique

### Feature Flags (env vars)
```bash
# Landing
NEW_HERO=1                    # Test A
SIMPLE_SIGNUP=1               # Test D

# Onboarding  
NEW_ONBOARDING=1              # Test B

# Marketplace
LOCK_TOOLTIPS=1               # Test C
```

### Assignment Logic (`lib/ab-test.ts`)
```typescript
function getVariant(userId: string, testId: string): 'control' | 'treatment' {
  const hash = hashString(`${userId}:${testId}`);
  return hash % 2 === 0 ? 'control' : 'treatment';
}

// Persistance dans cookie + localStorage pour cohérence cross-device
```

### Event Tracking (PostHog)
```typescript
// Automatique via wrapper
track('experiment_view', {
  experiment: 'hero_cta',
  variant: 'treatment',
  user_id: userId,
});

// Métriques de conversion
track('landing_cta_click', { location: 'hero_primary', variant: 'treatment' });
track('signup_submitted', { variant: 'treatment' });
track('onboarding_step_complete', { step: 1, variant: 'treatment' });
track('onboarding_completed', { variant: 'treatment' });
track('first_tool_call', { variant: 'treatment', time_to_first_call_ms: 180000 });
```

---

## 5. Règles de Décision

### Arrêt anticipé (Sequential Testing)
- **O'Brien-Fleming boundaries** : Analyse intermédiaire à 50% échantillon
- **Arrêt pour efficacité** : p < 0.001 à l'intermédiaire
- **Arrêt pour futilité** : Probabilité de succès < 10% (Bayesian)

### Décision finale
| Résultat | Action |
|----------|--------|
| p < 0.05 **ET** lift ≥ MDE | **Ship** treatment à 100% |
| p < 0.05 **MAIS** lift < MDE | **Itérer** — test variante améliorée |
| p ≥ 0.05 | **Keep control** — documenter apprentissage |

### Garde-fous (Guardrails)
- **Revenue impact** : Si `topup_completed` baisse > 5% → arrêt immédiat
- **Error rate** : Si `onboarding_error` > 2x control → arrêt
- **Mobile regression** : Si conversion mobile < control - 10% → arrêt

---

## 6. Segments d'Analyse (Post-hoc)

| Segment | Pourquoi |
|---------|----------|
| `utm_source=paid` vs `organic` | Paid traffic plus impatient |
| `device=mobile` vs `desktop` | UX différente, progress bar critique mobile |
| `locale=fr` vs `en` | Copy FR plus long, skip button plus visible |
| `returning_visitor` vs `new` | Returning connaissent déjà le produit |
| `has_existing_server` | Skip StepServer change tout |

---

## 7. Reporting & Communication

### Dashboard Temps Réel (PostHog)
- Funnel par variante (temps réel)
- Significativité statistique (mise à jour horaire)
- Garde-fous (alertes automatiques)

### Cadence
- **Quotidien** : Slack #growth-alerts (si garde-fou déclenché)
- **Hebdomadaire** : Note interne avec graphiques + décision recommandée
- **Final** : Rapport complet + apprentissages + prochaines itérations

### Template Rapport Final
```
## Test [A/B/C/D] — [Nom] — [Dates]

### Résultats
| Métrique | Control | Treatment | Diff | p-value | Significatif? |
|----------|---------|-----------|------|---------|---------------|
| Primaire | X% | Y% | +Zpp | 0.0XX | ✅/❌ |

### Segments notables
- Mobile: +XXpp (p=0.0X)
- Paid: +YYpp (p=0.0X)

### Décision
[SHIP / ITERATE / KEEP CONTROL]

### Apprentissages
- [Insight 1]
- [Insight 2]

### Prochaines étapes
- [Action 1]
- [Action 2]
```

---

## 8. Checklist Pré-Lancement

- [ ] Feature flags créés et testés en staging
- [ ] Event tracking validé (PostHog debug)
- [ ] Randomisation testée (50/50 ± 2%)
- [ ] Garde-fous configurés (alertes Slack)
- [ ] Durée minimale calculée et bloquée au calendrier
- [ ] Stakeholders notifiés (Product, Eng, Marketing)
- [ ] Rollback plan documenté (feature flag off = instantané)

---

*Document version 1.0 — Mettre à jour à chaque itération de test.*