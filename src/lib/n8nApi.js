import { createLogger } from "../utils/logger";

const log = createLogger("n8nApi");

const API_KEY = import.meta.env.VITE_N8N_API_KEY;
const API_BASE = "/n8n-api";

export const isN8nApiConfigured = Boolean(API_KEY);

/**
 * Get the latest execution for a workflow.
 * Returns null if no execution exists, or on auth failure.
 */
export async function getLatestExecution(workflowId) {
  if (!API_KEY) {
    log.warn("n8n API key not set");
    return null;
  }

  const url = `${API_BASE}/executions?workflowId=${workflowId}&limit=1&includeData=true`;

  log.debug("fetching latest execution", { workflowId });
  const res = await fetch(url, {
    headers: { "X-N8N-API-KEY": API_KEY },
  });

  if (!res.ok) {
    if (res.status === 401) {
      log.warn("n8n API key rejected");
      return null;
    }
    log.error("n8n API error", { status: res.status });
    return null;
  }

  const json = await res.json();
  return json.data?.[0] ?? null;
}

/**
 * Extract a human-readable error message from an n8n execution object.
 * Returns null if the execution succeeded or is still running.
 */
export function getExecutionError(execution) {
  if (!execution) return null;
  if (execution.status === "success") return null;
  if (execution.status === "error") {
    const desc = execution.data?.resultData?.error?.description;
    const msg = execution.data?.resultData?.error?.message;
    return desc || msg || `Workflow failed`;
  }
  return null;
}

/**
 * Poll a workflow execution until it completes, errors, or times out.
 *
 * @param workflowId - n8n workflow ID to poll
 * @param callbacks  - { onSuccess, onError, onTimeout }
 * @param options    - { pollInterval (ms), timeout (ms), initialDelay (ms) }
 * @returns          - a cancel function
 */
export function pollWorkflowExecution(
  workflowId,
  { onSuccess, onError, onTimeout } = {},
  { pollInterval = 5000, timeout = 120000, initialDelay = 3000 } = {}
) {
  let cancelled = false;
  const startTime = Date.now();

  const poll = async () => {
    if (cancelled) return;
    if (Date.now() - startTime > timeout) {
      log.warn("execution poll timed out", { workflowId, timeout });
      onTimeout?.();
      return;
    }

    try {
      const exec = await getLatestExecution(workflowId);
      if (!exec) {
        if (cancelled) return;
        setTimeout(poll, pollInterval);
        return;
      }

      log.debug("execution status", { workflowId, status: exec.status, id: exec.id });

      if (exec.status === "error") {
        const msg = getExecutionError(exec);
        log.warn("execution failed", { workflowId, id: exec.id, error: msg });
        onError?.(msg || "Workflow execution failed");
        return;
      }

      if (exec.status === "success") {
        log.info("execution succeeded", { workflowId, id: exec.id });
        onSuccess?.();
        return;
      }

      // Still running — poll again
      if (!cancelled) setTimeout(poll, pollInterval);
    } catch (err) {
      log.error("execution poll error", { workflowId, error: err.message });
      if (!cancelled) setTimeout(poll, pollInterval);
    }
  };

  setTimeout(poll, initialDelay);

  return () => {
    cancelled = true;
  };
}
