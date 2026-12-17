-- Add Docker support columns to mcp_servers
-- Allows MCPs to run via `docker run` instead of stdio+supergateway

ALTER TABLE mcp_servers
  ADD COLUMN IF NOT EXISTS docker_image TEXT,
  ADD COLUMN IF NOT EXISTS docker_entrypoint JSONB;

COMMENT ON COLUMN mcp_servers.docker_image IS 'Docker image reference (e.g. "mcp/github@sha256:..."). When set, runs via docker run.';
COMMENT ON COLUMN mcp_servers.docker_entrypoint IS 'Optional override for docker entrypoint as JSON array of strings.';