import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;
const KEY_LENGTH = 32;
/**
 * Full 128-bit GCM tag, on both sides. Without authTagLength, Node accepts a
 * tag cut down to 4 bytes on decrypt, so a forged ciphertext would only need
 * to guess 32 bits instead of 128.
 */
const TAG_LENGTH = 16;

export type EncryptedPayload = {
  ciphertext: string;
  iv: string;
  tag: string;
};

// Memoized: decrypt runs on every MCP proxy request (box-token decrypt), so the
// expensive parse+validate of the 32-byte key runs once. Keyed on the raw env
// value so a changed/removed key is still re-validated (never happens in prod —
// the env is fixed — but it keeps the missing/malformed-key guards live).
let _key: Buffer | null = null;
let _keyHex: string | undefined;
function getKey(): Buffer {
  const hex = process.env.CONFIG_ENCRYPTION_KEY;
  if (!hex) {
    throw new Error("CONFIG_ENCRYPTION_KEY env var is required (32 bytes hex, 64 chars)");
  }
  if (_key && hex === _keyHex) return _key;
  const key = Buffer.from(hex, "hex");
  if (key.length !== KEY_LENGTH) {
    throw new Error(`CONFIG_ENCRYPTION_KEY must decode to ${KEY_LENGTH} bytes, got ${key.length}`);
  }
  _key = key;
  _keyHex = hex;
  return _key;
}

export function encryptConfig(plaintext: unknown): EncryptedPayload {
  const key = getKey();
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, key, iv, { authTagLength: TAG_LENGTH });
  const json = JSON.stringify(plaintext);
  const encrypted = Buffer.concat([cipher.update(json, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return {
    ciphertext: encrypted.toString("base64"),
    iv: iv.toString("base64"),
    tag: tag.toString("base64"),
  };
}

export function decryptConfig<T = unknown>(payload: EncryptedPayload): T {
  const key = getKey();
  const iv = Buffer.from(payload.iv, "base64");
  const tag = Buffer.from(payload.tag, "base64");
  const ciphertext = Buffer.from(payload.ciphertext, "base64");
  if (tag.length !== TAG_LENGTH) throw new Error("Invalid authentication tag length");
  const decipher = createDecipheriv(ALGORITHM, key, iv, { authTagLength: TAG_LENGTH });
  decipher.setAuthTag(tag);
  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return JSON.parse(decrypted.toString("utf8")) as T;
}

/**
 * Non-throwing readiness probe: true when CONFIG_ENCRYPTION_KEY is set AND
 * decodes to a valid 32-byte key. Lets /api/health report the crypto blocker
 * (a missing/malformed key makes every MCP config + box-token en/decrypt throw)
 * without itself throwing.
 */
export function isConfigEncryptionReady(): boolean {
  const hex = process.env.CONFIG_ENCRYPTION_KEY;
  if (!hex) return false;
  try {
    return Buffer.from(hex, "hex").length === KEY_LENGTH;
  } catch {
    return false;
  }
}
