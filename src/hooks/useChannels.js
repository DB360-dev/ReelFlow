import { useCallback, useEffect, useState } from "react";
import { supabase, isSupabaseConfigured } from "../lib/supabaseClient";
import { useAuth } from "../context/AuthContext";
import { createLogger } from "../utils/logger";

const log = createLogger("useChannels");

export function useChannels() {
  const { user } = useAuth();
  const [channels, setChannels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchChannels = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase || !user) {
      log.debug("fetch skipped — no user or supabase", { hasUser: !!user });
      setChannels([]);
      setLoading(false);
      return;
    }

    log.debug("fetching channels", { userId: user.id });
    setLoading(true);
    setError(null);

    const start = performance.now();
    const { data, error: fetchError } = await supabase
      .from("channels")
      .select("*")
      .order("name");

    const ms = Math.round(performance.now() - start);

    if (fetchError) {
      log.error("fetch failed", { userId: user.id, ms, error: fetchError.message });
      setError(fetchError.message);
    } else {
      log.info("fetch success", {
        userId: user.id,
        count: data?.length ?? 0,
        ms,
        channelIds: (data ?? []).map((c) => c.id),
      });
      setChannels(data ?? []);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchChannels();
  }, [fetchChannels]);

  async function addChannel({ id, name, color, youtube_channel_id }) {
    if (!user) throw new Error("You must be signed in.");

    log.info("addChannel", { userId: user.id, id, name, youtube_channel_id });

    const { error: insertError } = await supabase.from("channels").insert({
      id,
      user_id: user.id,
      name,
      color: color || "var(--amber)",
      youtube_channel_id: youtube_channel_id || null,
    });

    if (insertError) {
      log.error("addChannel failed", { id, error: insertError.message });
      throw insertError;
    }
    log.info("addChannel success", { id });
    await fetchChannels();
  }

  async function removeChannel(channelId) {
    if (!user) throw new Error("You must be signed in.");

    log.info("removeChannel", { userId: user.id, channelId });

    const { error: deleteError } = await supabase
      .from("channels")
      .delete()
      .eq("user_id", user.id)
      .eq("id", channelId);

    if (deleteError) {
      log.error("removeChannel failed", { channelId, error: deleteError.message });
      throw deleteError;
    }
    log.info("removeChannel success", { channelId });
    await fetchChannels();
  }

  return { channels, loading, error, refetch: fetchChannels, addChannel, removeChannel };
}
