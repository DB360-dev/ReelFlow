import React, { useMemo, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Eye, RefreshCw, Settings as SettingsIcon, Play, Sparkles, AlertCircle, CheckCircle2, Lightbulb, CheckSquare } from "lucide-react";
import RadialGauge from "../components/ui/RadialGauge";
import StatusDonut from "../components/ui/StatusDonut";
import VideoTable from "../components/videos/VideoTable";
import { useVideos } from "../hooks/useVideos";
import { useChannels } from "../hooks/useChannels";
import { useSync } from "../hooks/useSync";
import { useAutomation } from "../hooks/useAutomation";
import { useAutomationContext } from "../context/AutomationContext";
import { STATUS_CONFIG } from "../data/statusConfig";
import { fmtNum } from "../utils/format";
import { createLogger } from "../utils/logger";

const log = createLogger("Dashboard");

export default function Dashboard() {
  const [searchParams] = useSearchParams();
  const activeChannel = searchParams.get("channel") || "all";
  const { videos: allVideos, loading, error, refetch } = useVideos();
  const { channels } = useChannels();
  const [actionMsg, setActionMsg] = useState(null);
  const ideaCountRef = useRef(null);
  const { sync, syncing, error: syncError, isN8nConfigured } = useSync({
    onSuccess: () => {
      refetch();
      setActionMsg({ type: "success", text: "Sync completed! Pipeline data refreshed." });
    },
    onDone: () => refetch(),
  });
  const { setRunning, setGeneratingIdeas } = useAutomationContext();

  // Auto-dismiss action messages
  useEffect(() => {
    if (!actionMsg || actionMsg.type === "error") return;
    const t = setTimeout(() => setActionMsg(null), actionMsg.type === "success" ? 10000 : 8000);
    return () => clearTimeout(t);
  }, [actionMsg]);

  // Track idea count changes — show success when new ideas appear
  useEffect(() => {
    const ideaCount = allVideos.filter((v) => v.status === "idea").length;
    if (ideaCountRef.current !== null && ideaCount > ideaCountRef.current) {
      setActionMsg({ type: "success", text: `${ideaCount - ideaCountRef.current} new idea${ideaCount - ideaCountRef.current !== 1 ? "s" : ""} generated!` });
    }
    ideaCountRef.current = ideaCount;
  }, [allVideos]);

  const {
    runAutomation,
    generateIdeas,
    running,
    generatingIdeas,
    error: automationError,
  } = useAutomation({
    onSuccess: (result, action) => {
      refetch();
      if (action === "generateIdeas") {
        setActionMsg({ type: "info", text: "Ideas generation triggered! Ideas should appear in ~1 minute." });
      } else if (action === "runAutomation") {
        setActionMsg({ type: "info", text: "Automation triggered! Pipeline is running." });
      }
    },
    onDone: () => refetch(),
  });



  // Keep global context in sync so Topbar indicator updates
  useEffect(() => { setRunning(running); }, [running, setRunning]);
  useEffect(() => { setGeneratingIdeas(generatingIdeas); }, [generatingIdeas, setGeneratingIdeas]);

  const channelFiltered = useMemo(
    () => (activeChannel === "all" ? allVideos : allVideos.filter((v) => v.channel === activeChannel)),
    [allVideos, activeChannel]
  );

  const ideas = useMemo(
    () => channelFiltered.filter((v) => v.status === "idea" || v.status === "approved"),
    [channelFiltered]
  );

  const videos = useMemo(
    () => channelFiltered.filter((v) => v.status !== "idea" && v.status !== "approved"),
    [channelFiltered]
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

  const activeChannelObj = channels.find((c) => c.id === activeChannel);
  const channelLabel = activeChannel === "all" ? "All channels" : (activeChannelObj?.name || activeChannel);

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

  async function handleRunAutomation() {
    const channelId = activeChannel === "all" ? undefined : activeChannel;
    log.info("run automation clicked", { channelId: channelId ?? "(all)" });
    await runAutomation(channelId);
  }

  async function handleGenerateIdeas() {
    const channelId = activeChannel === "all" ? undefined : activeChannel;
    log.info("generate ideas clicked", { channelId: channelId ?? "(all)" });
    await generateIdeas(channelId);
  }

  return (
    <div className="rf-page">
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16, marginBottom: 22, flexWrap: "wrap" }}>
        <div>
          <div className="rf-eyebrow" style={{ marginBottom: 6 }}>{channelLabel} · {videos.length} videos in pipeline</div>
          <h1 className="rf-display" style={{ fontSize: 34 }}>Production Dashboard</h1>
        </div>

        {/* Action buttons */}
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          {/* Generate Ideas — per channel or all */}
          <button
            type="button"
            className="rf-btn-ghost"
            disabled={generatingIdeas || !isN8nConfigured || channels.length === 0}
            onClick={handleGenerateIdeas}
            title={
              !isN8nConfigured ? "Configure VITE_N8N_WEBHOOK_URL in .env"
              : channels.length === 0 ? "Add a channel in Settings first"
              : activeChannel === "all" ? "Generate ideas across all channels"
              : `Generate ideas for ${channelLabel}`
            }
          >
            {generatingIdeas ? (
              <><RefreshCw size={14} className="rf-spin" /> Generating…</>
            ) : (
              <><Sparkles size={14} /> Generate Ideas{activeChannel !== "all" && activeChannelObj ? ` for ${activeChannelObj.name}` : ""}</>
            )}
          </button>

          {/* Sync from YouTube */}
          <button
            type="button"
            className="rf-btn-ghost"
            disabled={syncing || !isN8nConfigured || channels.length === 0}
            onClick={handleSync}
            title={!isN8nConfigured ? "Configure VITE_N8N_WEBHOOK_URL in .env" : channels.length === 0 ? "Add a channel in Settings first" : "Pull latest data from YouTube via n8n"}
          >
            {syncing ? "Syncing…" : "Sync from YouTube"} <RefreshCw size={14} className={syncing ? "rf-spin" : ""} />
          </button>

          {/* Run Automation — primary CTA */}
          <button
            type="button"
            className="rf-btn-primary"
            disabled={running || !isN8nConfigured || channels.length === 0}
            onClick={handleRunAutomation}
            title={
              !isN8nConfigured ? "Configure VITE_N8N_WEBHOOK_URL in .env"
              : channels.length === 0 ? "Add a channel in Settings first"
              : "Trigger full video production automation via n8n"
            }
          >
            {running ? (
              <><RefreshCw size={15} className="rf-spin" /> Running…</>
            ) : (
              <><Play size={15} /> Run Automation</>
            )}
          </button>
        </div>
      </div>

      {error && <div className="rf-form-error" style={{ marginBottom: 16 }}>Couldn't load your videos: {error}</div>}
      {syncError && <div className="rf-form-error" style={{ marginBottom: 16 }}>{syncError}</div>}
      {automationError && (
        <div className="rf-form-error" style={{ marginBottom: 16 }}>
          <AlertCircle size={14} /> {automationError}
        </div>
      )}

      {actionMsg && (
        <div className={actionMsg.type === "error" ? "rf-form-error" : "rf-form-success"} style={{ marginBottom: 16 }}>
          {actionMsg.type === "info" ? <RefreshCw size={14} className="rf-spin" /> : actionMsg.type === "success" ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
          {actionMsg.text}
        </div>
      )}

      {!loading && channels.length === 0 && (
        <div className="rf-auth-notice" style={{ marginBottom: 16 }}>
          Add your YouTube channels and API keys in <Link to="/settings" className="rf-link">Settings</Link>, then sync to pull in your pipeline data.
        </div>
      )}

      {!loading && channels.length > 0 && videos.length === 0 && (
        <div className="rf-auth-notice" style={{ marginBottom: 16 }}>
          No videos yet. Hit <strong>Run Automation</strong> to start the pipeline, or <strong>Sync from YouTube</strong> to fetch existing data. Make sure your n8n workflow writes to the <span className="rf-mono">videos</span> table.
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

      {ideas.length > 0 && (
        <div className="rf-panel" style={{ marginTop: 4 }}>
          <div className="rf-panel-head">
            <div>
              <div className="rf-eyebrow">Ideas</div>
              <div className="rf-panel-title">
                {ideas.filter((v) => v.status === "approved").length} approved · {ideas.filter((v) => v.status === "idea").length} pending
              </div>
            </div>
            <Link to="/ideas" className="rf-btn-ghost" style={{ textDecoration: "none" }}>
              <Lightbulb size={14} /> Manage Ideas
            </Link>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {ideas.slice(0, 5).map((v) => {
              const ch = channels.find((c) => c.id === v.channel) || { name: v.channel, color: "var(--text-dim)" };
              return (
                <div key={v.id} style={{
                  display: "flex", alignItems: "center", gap: 12,
                  padding: "10px 12px", borderRadius: 8,
                  background: v.status === "approved" ? "var(--bg-subtle)" : "transparent",
                  border: "1px solid var(--border-subtle)"
                }}>
                  <div style={{
                    width: 28, height: 28, borderRadius: 6, flexShrink: 0,
                    background: ch.color, display: "flex", alignItems: "center", justifyContent: "center"
                  }}>
                    {v.status === "approved" ? <CheckSquare size={14} color="white" /> : <Lightbulb size={14} color="white" />}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {v.topic || "Untitled"}
                    </div>
                    <div style={{ fontSize: 11.5, color: "var(--text-dim)", marginTop: 2 }}>
                      {ch.name} · {v.niche}
                    </div>
                  </div>
                  <span style={{
                    fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 4,
                    background: v.status === "approved" ? "var(--mint)" : "var(--text-faint)",
                    color: "white"
                  }}>
                    {v.status === "approved" ? "Approved" : "Pending"}
                  </span>
                </div>
              );
            })}
            {ideas.length > 5 && (
              <Link to="/ideas" className="rf-link" style={{ textAlign: "center", fontSize: 12.5, padding: 6 }}>
                View all {ideas.length} ideas →
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
