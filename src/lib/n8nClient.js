import { createLogger } from "../utils/logger";

const log = createLogger("n8n");

const webhookUrl = import.meta.env.VITE_N8N_WEBHOOK_URL;

export const isN8nConfigured = Boolean(webhookUrl);

if (isN8nConfigured) {
  log.debug("Webhook configured", { url: webhookUrl });
} else {
  log.warn("VITE_N8N_WEBHOOK_URL not set — sync disabled");
}

export async function triggerN8nSync({ accessToken, userId, channelId, action = "sync" }) {
  if (!webhookUrl) {
    log.error("Sync aborted — webhook URL missing");
    throw new Error("n8n webhook URL is not configured — add VITE_N8N_WEBHOOK_URL to your .env file.");
  }

  const payload = {
    action,
    user_id: userId,
    channel_id: channelId ?? null,
  };

  log.info("Triggering sync", {
    url: webhookUrl,
    action,
    userId,
    channelId: channelId ?? "(all)",
    tokenPrefix: accessToken ? `${accessToken.slice(0, 12)}…` : null,
  });

  const start = performance.now();

  let response;
  try {
    response = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    log.error("Network error calling webhook", {
      ms: Math.round(performance.now() - start),
      error: err.message,
    });
    throw err;
  }

  const ms = Math.round(performance.now() - start);
  log.debug("Webhook response received", { status: response.status, ms });

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    log.error("Webhook returned error", { status: response.status, ms, body: text.slice(0, 500) });
    throw new Error(text || `Sync failed (${response.status})`);
  }

  const text = await response.text().catch(() => "");
  if (text) {
    try {
      const json = JSON.parse(text);
      log.info("Sync completed", { ms, result: json });
      return json;
    } catch {
      // n8n returned non-JSON text (e.g. "Workflow was started")
      log.info("Sync completed (plain-text response)", { ms, body: text.slice(0, 200) });
      return { ok: true, message: text };
    }
  }

  log.info("Sync completed (empty response)", { ms });
  return { ok: true };
}
