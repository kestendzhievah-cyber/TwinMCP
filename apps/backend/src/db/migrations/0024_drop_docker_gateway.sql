-- Remove the leftovers of the Docker MCP Gateway experiment (Dec 2026).
--
-- Its migrations (docker_image columns, gateway_profile* tables) were never in
-- the Drizzle journal, so most databases never had them. Where they were
-- applied by hand, gateway_profile_servers.config holds the tenants' MCP
-- configuration DECRYPTED (API tokens, connection strings): it must not stay
-- at rest. The feature is removed from the code; drop what it left behind.
-- Idempotent (IF EXISTS everywhere).
DROP TABLE IF EXISTS "gateway_profile_secrets";
--> statement-breakpoint
DROP TABLE IF EXISTS "gateway_profile_servers";
--> statement-breakpoint
DROP TABLE IF EXISTS "gateway_profiles";
--> statement-breakpoint
ALTER TABLE "mcp_servers" DROP COLUMN IF EXISTS "docker_image";
--> statement-breakpoint
ALTER TABLE "mcp_servers" DROP COLUMN IF EXISTS "docker_entrypoint";
