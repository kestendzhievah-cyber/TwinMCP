---
"@twinmcp/backend": patch
---

Remove the temporary, unauthenticated /api/debug/sentry-test route: anyone could call it with ?run=1 to send an event to Sentry on every request.
