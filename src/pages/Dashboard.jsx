import React, { useMemo, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Eye, RefreshCw, Settings as SettingsIcon } from "lucide-react";
import RadialGauge from "../components/ui/RadialGauge";
import StatusDonut from "../components/ui/StatusDonut";
import VideoTable from "../components/videos/VideoTable";
import { useVideos } from "../hooks/useVideos";
import { useChannels } from "../hooks/useChannels";
import { useSync } from "../hooks/useSync";
import { STATUS_CONFIG } from "../data/statusConfig";
import { fmtNum } from "../utils/format";
import { createLogger } from "../utils/logger";

const log = createLogger("Dashboard");

export default function Dashboard() {
  const [searchParams] = useSearchParams();
  const activeChannel = searchParams.get("channel") || "all";
  const { videos: allVideos, loading, error, refetch } = useVideos();
  const { channels } = useChannels();
  const { sync, syncing, error: syncError, isN8nConfigured } = useSync({
    onSuccess: () => refetch(),
  });

  const videos = useMemo(
    () => (activeChannel === "all" ? allVideos : allVideos.filter((v) => v.channel === activeChannel)),
    [allVideos, activeChannel]
  );

  const published = videos.filter((v) => v.status === "published");
  const totalViews = published.reduce((a, v) => a + (v.views_48h || 0), 0);
  const avgCtr = published.length ? published.reduce((a, v) => a + (v.ctr || 0), 0) / published.length : 0;
  const healthy = videos.filter((v) => v.status !== "blocked").length;
  const healthPct = videos.length ? Math.round((healthy / videos.length) * 100) : 0;
  const counts = videos.reduce((acc, v) => {
    acc[v.status] = (acc[v.status] || 0) + 1;
    return acc;
  }, {});

  const channelLabel = activeChannel === "all" ? "All channels" : (channels.find((c) => c.id === activeChannel)?.name || activeChannel);

  useEffect(() => {
    log.debug("dashboard state", {
      activeChannel,
      videoCount: allVideos.length,
      filteredCount: videos.length,
      channelCount: channels.length,
      loading,
      error,
      syncError,
    });
  }, [activeChannel, allVideos.length, videos.length, channels.length, loading, error, syncError]);

  async function handleSync() {
    const channelId = activeChannel === "all" ? undefined : activeChannel;
    log.info("sync clicked from dashboard", { channelId: channelId ?? "(all)" });
    await sync(channelId);
    await refetch();
  }

  return (
    <div className="rf-page">
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16, marginBottom: 22, flexWrap: "wrap" }}>
        <div>
          <div className="rf-eyebrow" style={{ marginBottom: 6 }}>{channelLabel} · {videos.length} videos in pipeline</div>
          <h1 className="rf-display" style={{ fontSize: 34 }}>Production Dashboard</h1>
        </div>
        <button
          type="button"
          className="rf-btn-primary"
          disabled={syncing || !isN8nConfigured || channels.length === 0}
          onClick={handleSync}
          title={!isN8nConfigured ? "Configure VITE_N8N_WEBHOOK_URL in .env" : channels.length === 0 ? "Add a channel in Settings first" : "Pull latest data from YouTube via n8n"}
        >
          {syncing ? "Syncing…" : "Sync from YouTube"} <RefreshCw size={15} className={syncing ? "rf-spin" : ""} />
        </button>
      </div>

      {error && <div className="rf-form-error" style={{ marginBottom: 16 }}>Couldn't load your videos: {error}</div>}
      {syncError && <div className="rf-form-error" style={{ marginBottom: 16 }}>{syncError}</div>}

      {!loading && channels.length === 0 && (
        <div className="rf-auth-notice" style={{ marginBottom: 16 }}>
          Add your YouTube channels and API keys in <Link to="/settings" className="rf-link">Settings</Link>, then sync to pull in your pipeline data.
        </div>
      )}

      {!loading && channels.length > 0 && videos.length === 0 && (
        <div className="rf-auth-notice" style={{ marginBottom: 16 }}>
          No videos yet. Hit <strong>Sync from YouTube</strong> to fetch your channel data via n8n, or check that your workflow writes to the <span className="rf-mono">videos</span> table.
        </div>
      )}

      <div className="rf-stats-row">
        <div className="rf-stat-card">
          <RadialGauge value={healthPct} label="Pipeline health" sublabel="not blocked" size={72} stroke={7} colorFrom="var(--mint)" colorTo="var(--cyan-deep)" suffix="%" />
        </div>
        <div className="rf-stat-card">
          <RadialGauge value={published.length} max={videos.length || 1} label="Published" sublabel={`of ${videos.length} in queue`} size={72} stroke={7} colorFrom="var(--amber)" colorTo="var(--amber-deep)" />
        </div>
        <div className="rf-stat-card">
          <RadialGauge value={Number(avgCtr.toFixed(1))} max={20} label="Avg CTR" sublabel="published videos" size={72} stroke={7} colorFrom="var(--cyan)" colorTo="var(--cyan-deep)" suffix="%" />
        </div>
        <div className="rf-stat-card">
          <div style={{ width: 72, height: 72, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,176,32,0.14), transparent 70%)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <Eye size={22} color="var(--amber)" />
          </div>
          <div className="rf-stat-text">
            <div className="rf-stat-value rf-mono">{fmtNum(totalViews)}</div>
            <div className="rf-stat-label">Total 48h views</div>
            <div className="rf-stat-sub">across {published.length} published</div>
          </div>
        </div>
      </div>

      <div className="rf-grid-2" style={{ marginBottom: 16 }}>
        <div className="rf-panel">
          <div className="rf-panel-head">
            <div>
              <div className="rf-eyebrow">Pipeline</div>
              <div className="rf-panel-title">In production</div>
            </div>
            <Link to="/settings" className="rf-btn-ghost" style={{ textDecoration: "none" }}>
              <SettingsIcon size={14} /> Settings
            </Link>
          </div>
          {loading ? <div className="rf-loading">Loading your videos…</div> : <VideoTable videos={videos} channels={channels} />}
        </div>

        <div className="rf-panel">
          <div className="rf-panel-head">
            <div>
              <div className="rf-eyebrow">Breakdown</div>
              <div className="rf-panel-title">By status</div>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
            <StatusDonut counts={counts} />
            <div className="rf-legend">
              {Object.entries(counts).map(([k, v]) => (
                <div className="rf-legend-row" key={k}>
                  <span className="rf-legend-dot" style={{ background: STATUS_CONFIG[k].color }} />
                  <span className="rf-legend-label">{STATUS_CONFIG[k].label}</span>
                  <span className="rf-legend-val">{v}</span>
                </div>
              ))}
              {videos.length === 0 && <div style={{ fontSize: 12.5, color: "var(--text-faint)" }}>Nothing to show yet — sync your channels to populate this.</div>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
