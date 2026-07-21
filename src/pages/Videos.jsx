import React, { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { RefreshCw, Sparkles, Play, Filter, Video as VideoIcon, AlertCircle } from "lucide-react";
import StatusPill from "../components/ui/StatusPill";
import ThumbPlaceholder from "../components/ui/ThumbPlaceholder";
import { useVideos } from "../hooks/useVideos";
import { useChannels } from "../hooks/useChannels";
import { useAutomation } from "../hooks/useAutomation";
import { useAutomationContext } from "../context/AutomationContext";
import { useEffect } from "react";
import { STATUS_CONFIG } from "../data/statusConfig";
import { fmtDate, fmtNum } from "../utils/format";
import { createLogger } from "../utils/logger";

const log = createLogger("Videos");

const ALL_STATUSES = Object.keys(STATUS_CONFIG);

export default function Videos() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initChannel = searchParams.get("channel") || "all";

  const { videos: allVideos, loading, error, refetch } = useVideos();
  const { channels } = useChannels();

  const [filterChannel, setFilterChannel] = useState(initChannel);
  const [filterStatus, setFilterStatus] = useState("all");
  const [search, setSearch] = useState("");

  const { setRunning, setGeneratingIdeas } = useAutomationContext();
  const {
    runAutomation,
    generateIdeas,
    running,
    generatingIdeas,
    error: automationError,
  } = useAutomation({ onSuccess: () => refetch() });

  useEffect(() => { setRunning(running); }, [running, setRunning]);
  useEffect(() => { setGeneratingIdeas(generatingIdeas); }, [generatingIdeas, setGeneratingIdeas]);

  const filtered = useMemo(() => {
    let v = allVideos;
    if (filterChannel !== "all") v = v.filter((x) => x.channel === filterChannel);
    if (filterStatus !== "all") v = v.filter((x) => x.status === filterStatus);
    if (search.trim()) {
      const q = search.toLowerCase();
      v = v.filter((x) =>
        (x.topic || "").toLowerCase().includes(q) ||
        (x.yt_title || "").toLowerCase().includes(q) ||
        (x.niche || "").toLowerCase().includes(q) ||
        (x.topic_id || "").toLowerCase().includes(q)
      );
    }
    return v;
  }, [allVideos, filterChannel, filterStatus, search]);

  const channelInfo = (id) => channels.find((c) => c.id === id) || { name: id, color: "var(--text-dim)" };

  const activeChannelObj = channels.find((c) => c.id === filterChannel);

  async function handleGenerateIdeas() {
    const channelId = filterChannel === "all" ? undefined : filterChannel;
    log.info("generate ideas clicked", { channelId });
    await generateIdeas(channelId);
  }

  async function handleRunAutomation() {
    const channelId = filterChannel === "all" ? undefined : filterChannel;
    log.info("run automation clicked", { channelId });
    await runAutomation(channelId);
  }

  return (
    <div className="rf-page">
      {/* Header */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16, marginBottom: 22, flexWrap: "wrap" }}>
        <div>
          <div className="rf-eyebrow" style={{ marginBottom: 6 }}>
            {filterChannel === "all" ? "All channels" : (activeChannelObj?.name || filterChannel)} · {filtered.length} video{filtered.length !== 1 ? "s" : ""}
          </div>
          <h1 className="rf-display" style={{ fontSize: 34 }}>Videos</h1>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <button
            type="button"
            className="rf-btn-ghost"
            disabled={generatingIdeas || channels.length === 0}
            onClick={handleGenerateIdeas}
          >
            {generatingIdeas ? (
              <><RefreshCw size={14} className="rf-spin" /> Generating…</>
            ) : (
              <><Sparkles size={14} /> Generate Ideas{filterChannel !== "all" && activeChannelObj ? ` for ${activeChannelObj.name}` : ""}</>
            )}
          </button>
          <button
            type="button"
            className="rf-btn-primary"
            disabled={running || channels.length === 0}
            onClick={handleRunAutomation}
          >
            {running ? (
              <><RefreshCw size={14} className="rf-spin" /> Running…</>
            ) : (
              <><Play size={14} /> Run Automation</>
            )}
          </button>
        </div>
      </div>

      {automationError && (
        <div className="rf-form-error" style={{ marginBottom: 16 }}>
          <AlertCircle size={14} /> {automationError}
        </div>
      )}

      {/* Filters */}
      <div style={{ display: "flex", gap: 10, marginBottom: 20, flexWrap: "wrap", alignItems: "center" }}>
        <div className="rf-input-wrap" style={{ maxWidth: 280, flex: "1 1 180px" }}>
          <Filter size={13} />
          <input
            type="text"
            placeholder="Search videos…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ background: "transparent", border: "none", outline: "none", color: "var(--text)", fontSize: 13, width: "100%" }}
          />
        </div>

        <select
          className="rf-select"
          value={filterChannel}
          onChange={(e) => setFilterChannel(e.target.value)}
        >
          <option value="all">All channels</option>
          {channels.map((ch) => (
            <option key={ch.id} value={ch.id}>{ch.name}</option>
          ))}
        </select>

        <select
          className="rf-select"
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
        >
          <option value="all">All statuses</option>
          {ALL_STATUSES.map((s) => (
            <option key={s} value={s}>{STATUS_CONFIG[s].label}</option>
          ))}
        </select>
      </div>

      {/* Content */}
      {loading ? (
        <div className="rf-loading">Loading your videos…</div>
      ) : error ? (
        <div className="rf-form-error">Couldn't load videos: {error}</div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: "center", padding: "60px 0", color: "var(--text-faint)" }}>
          <VideoIcon size={40} style={{ marginBottom: 14, opacity: 0.3 }} />
          <p style={{ fontSize: 14, marginBottom: 8 }}>
            {allVideos.length === 0
              ? "No videos yet — run the automation to start the pipeline."
              : "No videos match your filters."}
          </p>
          {allVideos.length === 0 && (
            <button
              type="button"
              className="rf-btn-primary"
              style={{ margin: "0 auto" }}
              onClick={handleRunAutomation}
              disabled={running || channels.length === 0}
            >
              <Play size={14} /> Run Automation
            </button>
          )}
        </div>
      ) : (
        <div className="rf-video-grid">
          {filtered.map((v) => {
            const ch = channelInfo(v.channel);
            return (
              <div
                key={v.id}
                className="rf-video-card"
                onClick={() => navigate(`/video/${v.topic_id}`)}
              >
                <div className="rf-video-card-thumb">
                  <ThumbPlaceholder big color={ch.color} />
                  <div className="rf-video-card-status">
                    <StatusPill status={v.status} />
                  </div>
                </div>
                <div className="rf-video-card-body">
                  <div className="rf-video-card-channel">
                    <span className="rf-channel-dot" style={{ background: ch.color }} />
                    {ch.name}
                    {v.niche && <> · <span className="rf-tag" style={{ fontSize: 10.5 }}>{v.niche}</span></>}
                  </div>
                  <div className="rf-video-card-title">
                    {v.yt_title || v.topic || "Untitled video"}
                  </div>
                  <div className="rf-video-card-meta rf-mono">
                    {v.scheduled_date ? fmtDate(v.scheduled_date) : "Not scheduled"}
                    {v.views_48h != null && <> · {fmtNum(v.views_48h)} views</>}
                    {v.ctr != null && <> · {v.ctr}% CTR</>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
