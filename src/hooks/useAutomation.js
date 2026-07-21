import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { triggerN8nAutomation, triggerN8nGenerateIdeas, isN8nConfigured } from "../lib/n8nClient";
import { pollWorkflowExecution, isN8nApiConfigured } from "../lib/n8nApi";
import { createLogger } from "../utils/logger";

const log = createLogger("useAutomation");

const WORKFLOW_IDS = {
  ideas: "xwK4jFPLynQvYYl4",
  automation: "iXHNbd7d7NX6gfgi",
};

export function useAutomation({ onSuccess, onDone } = {}) {
  const { session, user } = useAuth();
  const [running, setRunning] = useState(false);
  const [generatingIdeas, setGeneratingIdeas] = useState(false);
  const [error, setError] = useState(null);
  const [lastResult, setLastResult] = useState(null);
  const cancelPollRef = useRef(null);

  // Cleanup polling on unmount
  useEffect(() => {
    return () => cancelPollRef.current?.();
  }, []);

  const runAutomation = useCallback(
    async (channelId) => {
      log.info("runAutomation requested", {
        userId: user?.id,
        channelId: channelId ?? "(all)",
        n8nConfigured: isN8nConfigured,
        hasToken: !!session?.access_token,
      });

      if (!session?.access_token || !user) {
        const msg = "You must be signed in to run automation.";
        log.warn("automation blocked — not authenticated");
        setError(msg);
        return false;
      }

      setRunning(true);
      setError(null);

      try {
        const result = await triggerN8nAutomation({
          accessToken: session.access_token,
          userId: user.id,
          channelId,
        });

        log.info("automation triggered", { result });
        setLastResult(result);
        onSuccess?.(result, "runAutomation");

        if (isN8nApiConfigured) {
          cancelPollRef.current = pollWorkflowExecution(WORKFLOW_IDS.automation, {
            onSuccess: () => { setRunning(false); onDone?.(); },
            onError: (msg) => { setError(msg); setRunning(false); onDone?.(); },
            onTimeout: () => { setRunning(false); onDone?.(); },
          });
        } else {
          setRunning(false);
        }

        return true;
      } catch (err) {
        log.error("automation failed", { error: err.message });
        setError(err.message || "Automation failed.");
        setRunning(false);
        return false;
      }
    },
    [session?.access_token, user, onSuccess]
  );

  const generateIdeas = useCallback(
    async (channelId) => {
      log.info("generateIdeas requested", {
        userId: user?.id,
        channelId: channelId ?? "(all)",
        n8nConfigured: isN8nConfigured,
        hasToken: !!session?.access_token,
      });

      if (!session?.access_token || !user) {
        const msg = "You must be signed in to generate ideas.";
        log.warn("generateIdeas blocked — not authenticated");
        setError(msg);
        return false;
      }

      setGeneratingIdeas(true);
      setError(null);

      try {
        const result = await triggerN8nGenerateIdeas({
          accessToken: session.access_token,
          userId: user.id,
          channelId,
        });

        log.info("generateIdeas triggered", { result });
        setLastResult(result);
        onSuccess?.(result, "generateIdeas");

        if (isN8nApiConfigured) {
          cancelPollRef.current = pollWorkflowExecution(WORKFLOW_IDS.ideas, {
            onSuccess: () => { setGeneratingIdeas(false); onDone?.(); },
            onError: (msg) => { setError(msg); setGeneratingIdeas(false); onDone?.(); },
            onTimeout: () => { setGeneratingIdeas(false); onDone?.(); },
          });
        } else {
          setGeneratingIdeas(false);
        }

        return true;
      } catch (err) {
        log.error("generateIdeas failed", { error: err.message });
        setError(err.message || "Idea generation failed.");
        setGeneratingIdeas(false);
        return false;
      }
    },
    [session?.access_token, user, onSuccess]
  );

  return {
    runAutomation,
    generateIdeas,
    running,
    generatingIdeas,
    error,
    lastResult,
    isN8nConfigured,
  };
}
