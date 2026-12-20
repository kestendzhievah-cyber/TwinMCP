---
"@twinmcp/backend": patch
---

Stop the in-box MCP bridge leaking a process per request: run supergateway stateful (one MCP process per session, reaped after 10 min idle), let the relay own bridge sessions (pooled sessions for session-less requests, transparent re-open of an expired client session), stop bridges by process group, and upgrade older boxes on resume.
