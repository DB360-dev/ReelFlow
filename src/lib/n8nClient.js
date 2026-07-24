import { createLogger } from "../utils/logger";

const log = createLogger("n8n");

const webhookUrl = import.meta.env.VITE_N8N_WEBHOOK_URL;

export const isN8nConfigured = Boolean(webhookUrl);

if (isN8nConfigured) {
  log.debug("Webhook configured", { url: webhookUrl });
} else {
  log.warn("VITE_N8N_WEBHOOK_URL not set — sync disabled");
}

const WEBHOOK_TIMEOUT_MS = (() => {
  const t = Number(import.meta.env.VITE_N8N_TIMEOUT_MS);
  return !Number.isNaN(t) && t > 0 ? t : 30_000;
})();

/** Internal helper — sends a POST to the n8n webhook with the given payload. */
async function callWebhook({ accessToken, payload, label, url }) {
  const targetUrl = url || webhookUrl;

  if (!targetUrl) {
    log.error(`${label} aborted — webhook URL missing`);
    throw new Error("n8n webhook URL is not configured — add VITE_N8N_WEBHOOK_URL to your .env file.");
  }

  log.info(`Triggering ${label}`, {
    url: targetUrl,
    ...payload,
    tokenPrefix: accessToken ? `${accessToken.slice(0, 12)}…` : null,
  });

  const start = performance.now();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), WEBHOOK_TIMEOUT_MS);

  let response;
  try {
    response = await fetch(targetUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
  } catch (err) {
    clearTimeout(timeout);
    const isTimeout = err.name === "AbortError";
    log.error(`Network error calling webhook (${label})`, {
      ms: Math.round(performance.now() - start),
      error: isTimeout ? `Request timed out after ${WEBHOOK_TIMEOUT_MS}ms` : err.message,
    });
    throw isTimeout ? new Error(`n8n request timed out after ${WEBHOOK_TIMEOUT_MS / 1000}s. Is your n8n server running?`) : err;
  }
  clearTimeout(timeout);

  const ms = Math.round(performance.now() - start);
  log.debug("Webhook response received", { status: response.status, ms });

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    log.error("Webhook returned error", { status: response.status, ms, body: text.slice(0, 500) });
    throw new Error(text || `${label} failed (${response.status})`);
  }

  const text = await response.text().catch(() => "");
  if (text) {
    try {
      const json = JSON.parse(text);
      log.info(`${label} completed`, { ms, result: json });
      return json;
    } catch {
      log.info(`${label} completed (plain-text response)`, { ms, body: text.slice(0, 200) });
      return { ok: true, message: text };
    }
  }

  log.info(`${label} completed (empty response)`, { ms });
  return { ok: true };
}

/** Build a webhook URL by replacing the path component of the base URL. */
function webhookUrlFor(path) {
  if (!webhookUrl) return null;
  return webhookUrl.replace(/\/[^/]+$/, `/${path}`);
}

/** Sync channel data from YouTube via n8n. */
export async function triggerN8nSync({ accessToken, userId, channelId, channelName, channelYoutubeId, action = "sync" }) {
  return callWebhook({
    accessToken,
    label: `sync(${action})`,
    payload: {
      action,
      user_id: userId,
      channel_id: channelId ?? null,
      channel_name: channelName ?? null,
      channel_youtube_id: channelYoutubeId ?? null,
    },
    url: webhookUrl,
  });
}

/** Trigger the full video production automation workflow in n8n. */
export async function triggerN8nAutomation({ accessToken, userId, channelId }) {
  return callWebhook({
    accessToken,
    label: "automate",
    payload: { action: "automate", user_id: userId, channel_id: channelId ?? null },
    url: webhookUrlFor("reelflow-all-flows") || webhookUrl,
  });
}

/** Ask n8n to generate video ideas for a specific channel. */
export async function triggerN8nGenerateIdeas({ accessToken, userId, channelId }) {
  return callWebhook({
    accessToken,
    label: "generate_ideas",
    payload: { action: "generate_ideas", user_id: userId, channel_id: channelId ?? null },
    url: webhookUrlFor("reelflow-ideas") || webhookUrl,
  });
}

