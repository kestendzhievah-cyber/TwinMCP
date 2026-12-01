---
"@twinmcp/backend": feature
---

Conversion optimization quick wins:

- Hero v2: single primary CTA "Get €10 free credit", ghost secondary "Browse catalogue", demo video placeholder with animated play button, trust stats bar (70+ MCPs, ~2 min, 0 Dockerfiles, €0), floating trust badges (SOC2, GDPR)
- StepWelcome skip button: "Skip for now" defaults to Cursor with "Default" badge, micro-copy explaining pre-selection
- StepServer provisioning skeleton: 4 animated steps (micro-VM, Docs MCP, endpoint, health checks), real-time progress bar with time remaining, "Continue in background" after 10s
- LockedPill tooltip: explains compute-heavy MCPs require funded account, free credit covers standard MCPs, top up from minTopup to unlock (uses walletFacts constants)
- All gradients removed per design-tokens rules; price literals use wallet-copy constants