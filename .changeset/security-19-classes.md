---
"@twinmcp/backend": patch
---

Security audit of 19 vulnerability classes: compare CRON_SECRET in constant time in every cron route, grant admin only to an email Supabase vouches for, refuse truncated AES-GCM authentication tags, and guard migrations against views that bypass RLS.
