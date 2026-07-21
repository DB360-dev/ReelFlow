import { createLogger } from "../utils/logger";

const log = createLogger("n8nCredentials");

const API_KEY = import.meta.env.VITE_N8N_API_KEY;
const API_BASE = "/n8n-api";

/**
 * Map of ReelFlow Settings key IDs to n8n credential update functions.
 *
 * Each entry defines how a key saved in Settings should be synced to
 * the corresponding n8n credential(s).
 */
const CREDENTIAL_MAP = {
  elevenlabs_api_key: [
    {
      id: "4M8eDpkYLakZqxCU",
      name: "Google Gemini(PaLM) Api account",
      type: "googlePalmApi",
      buildData: (value) => ({
        apiKey: value,
        allowedDomains: "*",
        host: "https://generativelanguage.googleapis.com",
      }),
    },
    {
      id: "PdXCn17M5DuN8u2K",
      name: "Header Auth account",
      type: "httpHeaderAuth",
      buildData: (value) => ({
        name: "x-goog-api-key",
        value,
        allowedDomains: "*",
      }),
    },
    {
      id: "UI4LuhB5z1uc76rz",
      name: "Header Auth account 2",
      type: "httpHeaderAuth",
      buildData: (value) => ({
        name: "x-goog-api-key",
        value,
        allowedDomains: "*",
      }),
    },
  ],
};

/**
 * Sync a single API key value to its mapped n8n credential(s).
 * Returns an array of results ({ id, ok, error }).
 */
export async function syncKeyToN8n(keyName, value) {
  const targets = CREDENTIAL_MAP[keyName];
  if (!targets) {
    log.debug("no n8n credential mapping for", { keyName });
    return [];
  }

  if (!API_KEY) {
    log.warn("n8n API key not set — cannot sync credentials");
    return [];
  }

  const results = [];

  for (const t of targets) {
    try {
      const data = t.buildData(value);

      log.info("syncing credential", { credentialId: t.id, type: t.type });

      const res = await fetch(`${API_BASE}/credentials/${t.id}`, {
        method: "PATCH",
        headers: {
          "X-N8N-API-KEY": API_KEY,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: t.name,
          type: t.type,
          data,
        }),
      });

      if (!res.ok) {
        const text = await res.text().catch(() => "");
        log.error("credential sync failed", {
          credentialId: t.id,
          status: res.status,
          body: text.slice(0, 200),
        });
        results.push({ id: t.id, ok: false, error: `HTTP ${res.status}: ${text.slice(0, 100)}` });
      } else {
        log.info("credential synced", { credentialId: t.id });
        results.push({ id: t.id, ok: true });
      }
    } catch (err) {
      log.error("credential sync error", { credentialId: t.id, error: err.message });
      results.push({ id: t.id, ok: false, error: err.message });
    }
  }

  return results;
}

/**
 * Sync all known API keys from a Settings values object to n8n.
 * Skips empty values.
 */
export async function syncAllKeysToN8n(values) {
  const allResults = [];

  for (const keyName of Object.keys(CREDENTIAL_MAP)) {
    const value = values[keyName];
    if (!value || typeof value !== "string" || !value.trim()) {
      log.debug("skipping empty key", { keyName });
      continue;
    }
    const results = await syncKeyToN8n(keyName, value.trim());
    allResults.push(...results);
  }

  return allResults;
}
