/**
 * ReelFlow debug logger
 *
 * Enabled when VITE_DEBUG=true or in Vite dev mode.
 * Set VITE_LOG_LEVEL=debug|info|warn|error to filter (default: debug).
 *
 * In the browser console: window.__REELFLOW_LOGS__ — last 200 entries
 */

const LEVELS = { debug: 0, info: 1, warn: 2, error: 3 };

const ENABLED =
  import.meta.env.VITE_DEBUG === "true" ||
  (import.meta.env.VITE_DEBUG !== "false" && import.meta.env.DEV);

const MIN_LEVEL = LEVELS[import.meta.env.VITE_LOG_LEVEL] ?? LEVELS.debug;

const SENSITIVE_KEYS = /^(password|token|access_token|refresh_token|authorization|api_?key|secret|.*_api_key)$/i;
const MAX_HISTORY = 200;

const history = [];

function timestamp() {
  return new Date().toISOString().slice(11, 23);
}

function sanitize(value, depth = 0) {
  if (value == null || depth > 4) return value;

  if (typeof value === "string") {
    if (value.length > 80 && /^eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/.test(value)) {
      return `${value.slice(0, 12)}…[jwt]`;
    }
    if (/^sk-[A-Za-z0-9]{8,}/.test(value)) return `${value.slice(0, 8)}…[redacted]`;
    return value;
  }

  if (Array.isArray(value)) {
    return value.map((item) => sanitize(item, depth + 1));
  }

  if (typeof value === "object") {
    const out = {};
    for (const [key, val] of Object.entries(value)) {
      out[key] = SENSITIVE_KEYS.test(key) ? "[redacted]" : sanitize(val, depth + 1);
    }
    return out;
  }

  return value;
}

function write(level, scope, message, data) {
  if (!ENABLED || LEVELS[level] < MIN_LEVEL) return;

  const entry = {
    ts: new Date().toISOString(),
    level,
    scope,
    message,
    data: data !== undefined ? sanitize(data) : undefined,
  };

  history.push(entry);
  if (history.length > MAX_HISTORY) history.shift();

  const prefix = `%c[ReelFlow:${scope}]`;
  const styles = {
    debug: "color:#98A0AD",
    info: "color:#2FD3C7",
    warn: "color:#FFB020",
    error: "color:#FF5468;font-weight:bold",
  };

  const args = [prefix, styles[level], message];
  if (data !== undefined) args.push(sanitize(data));

  const fn = level === "error" ? console.error : level === "warn" ? console.warn : console.log;
  fn(`${timestamp()} ${prefix}`, styles[level], message, ...(data !== undefined ? [sanitize(data)] : []));
}

export function createLogger(scope) {
  return {
    debug: (message, data) => write("debug", scope, message, data),
    info: (message, data) => write("info", scope, message, data),
    warn: (message, data) => write("warn", scope, message, data),
    error: (message, data) => write("error", scope, message, data),

    /** Log async operation with duration */
    async timed(label, fn) {
      const start = performance.now();
      write("debug", scope, `${label} → start`);
      try {
        const result = await fn();
        write("info", scope, `${label} → done`, { ms: Math.round(performance.now() - start) });
        return result;
      } catch (err) {
        write("error", scope, `${label} → failed`, {
          ms: Math.round(performance.now() - start),
          error: err?.message || String(err),
        });
        throw err;
      }
    },

    group(label, fn) {
      if (!ENABLED) return fn?.();
      console.groupCollapsed(`[ReelFlow:${scope}] ${label}`);
      try {
        return fn?.();
      } finally {
        console.groupEnd();
      }
    },
  };
}

export const log = createLogger("App");

export function logStartup(config) {
  log.info("ReelFlow starting", {
    debug: ENABLED,
    logLevel: Object.keys(LEVELS).find((k) => LEVELS[k] === MIN_LEVEL) || "debug",
    mode: import.meta.env.MODE,
    ...sanitize(config),
  });

  if (typeof window !== "undefined") {
    window.__REELFLOW_LOGS__ = history;
    window.__REELFLOW_DEBUG__ = { enabled: ENABLED, history, createLogger };
  }
}

export function isDebugEnabled() {
  return ENABLED;
}
