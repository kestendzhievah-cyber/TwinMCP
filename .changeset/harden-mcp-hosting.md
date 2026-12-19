---
"@twinmcp/backend": patch
---

Harden multi-tenant MCP hosting: remove the unauthenticated Docker MCP Gateway, journal migrations 0023–0024, cap MCP proxy request bodies at 4 MiB, bind local-agent responses to their link, refuse reserved env names in MCP config, and build from the frozen lockfile.
