import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { triggerN8nSync, isN8nConfigured } from "../lib/n8nClient";
import { pollWorkflowExecution, isN8nApiConfigured } from "../lib/n8nApi";
import { supabase } from "../lib/supabaseClient";
import { createLogger } from "../utils/logger";

const log = createLogger("useSync");

const SYNC_WORKFLOW_ID = "78a371ea-84fa-4bb0-8a92-89b2d0df37d2";

export function useSync({ onSuccess, onDone } = {}) {
  const { session, user } = useAuth();
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState(null);
  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const cancelPollRef = useRef(null);

  useEffect(() => {
    return () => cancelPollRef.current?.();
  }, []);

  const sync = useCallback(
    async (channelId) => {
      log.info("sync requested", {
        userId: user?.id,
        channelId: channelId ?? "(all)",
        n8nConfigured: isN8nConfigured,
        hasToken: !!session?.access_token,
      });

      if (!session?.access_token || !user) {
        const msg = "You must be signed in to sync.";
        log.warn("sync blocked — not authenticated");
        setError(msg);
        return false;
      }

      setSyncing(true);
      setError(null);

      try {
        let channelName = null;
        let channelYoutubeId = null;
        if (channelId && supabase) {
          const { data } = await supabase
            .from("channels")
            .select("name, youtube_channel_id")
            .eq("user_id", user.id)
            .eq("id", channelId)
            .maybeSingle();
          if (data) {
            channelName = data.name;
            channelYoutubeId = data.youtube_channel_id;
          }
        }

        const result = await log.timed(`sync channel=${channelId ?? "all"}`, () =>
          triggerN8nSync({
            accessToken: session.access_token,
            userId: user.id,
            channelId,
            channelName,
            channelYoutubeId,
          })
        );

        log.debug("updating last_synced_at in Supabase", { channelId: channelId ?? "(all)" });

        if (channelId && supabase) {
          const { error: updateError } = await supabase
            .from("channels")
            .update({ last_synced_at: new Date().toISOString() })
            .eq("user_id", user.id)
            .eq("id", channelId);
          if (updateError) log.warn("last_synced_at update failed (single channel)", { error: updateError.message });
        } else if (supabase) {
          const { error: updateError } = await supabase
            .from("channels")
            .update({ last_synced_at: new Date().toISOString() })
            .eq("user_id", user.id);
          if (updateError) log.warn("last_synced_at update failed (all channels)", { error: updateError.message });
        }

        const syncedAt = new Date();
        setLastSyncedAt(syncedAt);
        log.info("sync finished", { syncedAt: syncedAt.toISOString(), result });
        onSuccess?.(syncedAt);

        if (isN8nApiConfigured) {
          cancelPollRef.current = pollWorkflowExecution(SYNC_WORKFLOW_ID, {
            onSuccess: () => { setSyncing(false); onDone?.(); },
            onError: (msg) => { setError(msg); setSyncing(false); onDone?.(); },
            onTimeout: () => { setSyncing(false); onDone?.(); },
          });
        } else {
          setSyncing(false);
        }

        return true;
      } catch (err) {
        log.error("sync failed", { error: err.message });
        setError(err.message || "Sync failed.");
        setSyncing(false);
        return false;
      }
    },
    [session?.access_token, user, onSuccess]
  );

  return { sync, syncing, error, lastSyncedAt, isN8nConfigured };
}
