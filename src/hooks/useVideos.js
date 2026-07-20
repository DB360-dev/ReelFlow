import { useCallback, useEffect, useState } from "react";
import { supabase, isSupabaseConfigured } from "../lib/supabaseClient";
import { useAuth } from "../context/AuthContext";
import { createLogger } from "../utils/logger";

const log = createLogger("useVideos");

export function useVideos() {
  const { user } = useAuth();
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchVideos = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase || !user) {
      log.debug("fetch skipped — no user or supabase", { hasUser: !!user });
      setVideos([]);
      setLoading(false);
      return;
    }

    log.debug("fetching videos", { userId: user.id });
    setLoading(true);
    setError(null);

    const start = performance.now();
    const { data, error: fetchError } = await supabase
      .from("videos")
      .select("*")
      .order("scheduled_date", { ascending: true });

    const ms = Math.round(performance.now() - start);

    if (fetchError) {
      log.error("fetch failed", { userId: user.id, ms, error: fetchError.message });
      setError(fetchError.message);
    } else {
      log.info("fetch success", {
        userId: user.id,
        count: data?.length ?? 0,
        ms,
        statuses: (data ?? []).reduce((acc, v) => {
          acc[v.status] = (acc[v.status] || 0) + 1;
          return acc;
        }, {}),
      });
      setVideos(data ?? []);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchVideos();
  }, [fetchVideos]);

  return { videos, loading, error, refetch: fetchVideos };
}
