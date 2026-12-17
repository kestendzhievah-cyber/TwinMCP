-- MCP Gateway Profiles for VPS-hosted docker/mcp-gateway
-- Each tenant gets a gateway profile with their Docker MCPs and secrets.

CREATE TABLE gateway_profiles (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    config JSONB NOT NULL DEFAULT '{}',
    endpoint_url TEXT,
    status TEXT NOT NULL DEFAULT 'provisioning',
    error TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX gateway_profiles_user_idx ON gateway_profiles (user_id);
CREATE INDEX gateway_profiles_status_idx ON gateway_profiles (status);

CREATE TABLE gateway_profile_servers (
    id TEXT PRIMARY KEY,
    profile_id TEXT NOT NULL REFERENCES gateway_profiles(id) ON DELETE CASCADE,
    mcp_server_id TEXT NOT NULL REFERENCES mcp_servers(id) ON DELETE RESTRICT,
    config JSONB NOT NULL DEFAULT '{}',
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    tool_policy JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX gateway_profile_servers_profile_mcp_idx ON gateway_profile_servers (profile_id, mcp_server_id);
CREATE INDEX gateway_profile_servers_profile_idx ON gateway_profile_servers (profile_id);

CREATE TABLE gateway_profile_secrets (
    id TEXT PRIMARY KEY,
    profile_id TEXT NOT NULL REFERENCES gateway_profiles(id) ON DELETE CASCADE,
    key TEXT NOT NULL,
    value_ciphertext TEXT NOT NULL,
    value_iv TEXT NOT NULL,
    value_tag TEXT NOT NULL,
    server_names JSONB NOT NULL DEFAULT '[]',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX gateway_profile_secrets_profile_key_idx ON gateway_profile_secrets (profile_id, key);
CREATE INDEX gateway_profile_secrets_profile_idx ON gateway_profile_secrets (profile_id);