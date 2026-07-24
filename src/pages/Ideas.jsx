import React, { useMemo, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { RefreshCw, Sparkles, Lightbulb, AlertCircle, CheckSquare, Trash2 } from "lucide-react";
import { supabase } from "../lib/supabaseClient";
import { useVideos } from "../hooks/useVideos";
import { useChannels } from "../hooks/useChannels";
import { useAutomation } from "../hooks/useAutomation";
import { useAutomationContext } from "../context/AutomationContext";
import { createLogger } from "../utils/logger";

const log = createLogger("Ideas");

export default function Ideas() {
  const [searchParams] = useSearchParams();
  const activeChannel = searchParams.get("channel") || "all";
  const { videos: allVideos, loading, error, refetch } = useVideos();
  const { channels } = useChannels();
  const { setGeneratingIdeas } = useAutomationContext();
  const [approvingId, setApprovingId] = useState(null);
  const [approveError, setApproveError] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [deleteError, setDeleteError] = useState(null);
  const {
    generateIdeas,
    generatingIdeas,
    error: automationError,
  } = useAutomation({
    onSuccess: () => refetch(),
    onDone: () => refetch(),
  });

  useEffect(() => { setGeneratingIdeas(generatingIdeas); }, [generatingIdeas, setGeneratingIdeas]);

  const ideas = useMemo(
    () => (activeChannel === "all" ? allVideos : allVideos.filter((v) => v.channel === activeChannel))
      .filter((v) => v.status === "idea")
      .sort((a, b) => (b.topic_id || "").localeCompare(a.topic_id || "")),
    [allVideos, activeChannel]
  );

  async function handleApprove(video) {
    if (!supabase) return;
    setApprovingId(video.id);
    setApproveError(null);
    try {
      const { data, error: updateErr } = await supabase
        .from("videos")
        .update({ status: "approved" })
        .eq("id", video.id)
        .select();
      if (updateErr) throw updateErr;
      log.info("idea approved", { topic_id: video.topic_id, result: data });
    } catch (err) {
      log.error("approve failed", err);
      setApproveError(err?.message || "Approval failed");
    } finally {
      setApprovingId(null);
      refetch();
    }
  }

  async function handleDelete(video) {
    if (!supabase) return;
    if (!window.confirm(`Delete idea "${video.topic || "Untitled"}"?`)) return;
    setDeletingId(video.id);
    setDeleteError(null);
    try {
      const { error: deleteErr } = await supabase
        .from("videos")
        .delete()
        .eq("id", video.id);
      if (deleteErr) throw deleteErr;
      log.info("idea deleted", { topic_id: video.topic_id });
    } catch (err) {
      log.error("delete failed", err);
      setDeleteError(err?.message || "Deletion failed");
    } finally {
      setDeletingId(null);
      refetch();
    }
  }

  const channelInfo = (id) => channels.find((c) => c.id === id) || { name: id, color: "var(--text-dim)" };
  const activeChannelObj = channels.find((c) => c.id === activeChannel);

  async function handleGenerateIdeas() {
    const channelId = activeChannel === "all" ? undefined : activeChannel;
    log.info("generate ideas clicked from ideas page", { channelId });
    await generateIdeas(channelId);
  }

  return (
    <div className="rf-page">
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16, marginBottom: 22, flexWrap: "wrap" }}>
        <div>
          <div className="rf-eyebrow" style={{ marginBottom: 6 }}>
            {activeChannel === "all" ? "All channels" : (activeChannelObj?.name || activeChannel)} · {ideas.length} idea{ideas.length !== 1 ? "s" : ""}
          </div>
          <h1 className="rf-display" style={{ fontSize: 34 }}>Ideas</h1>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <button
            type="button"
            className="rf-btn-ghost"
            disabled={generatingIdeas || channels.length === 0}
            onClick={handleGenerateIdeas}
            title={
              channels.length === 0 ? "Add a channel in Settings first"
              : activeChannel === "all" ? "Generate ideas across all channels"
              : `Generate ideas for ${activeChannelObj?.name}`
            }
          >
            {generatingIdeas ? (
              <><RefreshCw size={14} className="rf-spin" /> Generating…</>
            ) : (
              <><Sparkles size={14} /> Generate Ideas{activeChannel !== "all" && activeChannelObj ? ` for ${activeChannelObj.name}` : ""}</>
            )}
          </button>
        </div>
      </div>

      {automationError && (
        <div className="rf-form-error" style={{ marginBottom: 16 }}>
          <AlertCircle size={14} /> {automationError}
        </div>
      )}

      {(approveError || deleteError) && (
        <div className="rf-form-error" style={{ marginBottom: 16 }}>
          <AlertCircle size={14} /> {approveError || deleteError}
        </div>
      )}

      {!loading && channels.length === 0 && (
        <div className="rf-auth-notice" style={{ marginBottom: 16 }}>
          Add your YouTube channels in <a href="/settings" className="rf-link">Settings</a> first.
        </div>
      )}

      {loading ? (
        <div className="rf-loading">Loading ideas…</div>
      ) : error ? (
        <div className="rf-form-error">Couldn't load ideas: {error}</div>
      ) : ideas.length === 0 ? (
        <div style={{ textAlign: "center", padding: "60px 0", color: "var(--text-faint)" }}>
          <Lightbulb size={40} style={{ marginBottom: 14, opacity: 0.3 }} />
          <p style={{ fontSize: 14, marginBottom: 8 }}>
            No ideas yet — hit <strong>Generate Ideas</strong> to have AI suggest Shorts topics.
          </p>
        </div>
      ) : (
        <div className="rf-video-grid">
          {ideas.map((v) => {
            const ch = channelInfo(v.channel);
            return (
              <div key={v.id} className="rf-video-card" style={{ cursor: "default" }}>
                <div className="rf-video-card-body">
                  <div className="rf-video-card-channel">
                    <span className="rf-channel-dot" style={{ background: ch.color }} />
                    {ch.name}
                    {v.niche && <> · <span className="rf-tag" style={{ fontSize: 10.5 }}>{v.niche}</span></>}
                  </div>
                  <div className="rf-video-card-title" style={{ fontSize: 15, marginTop: 8 }}>
                    {v.topic || "Untitled"}
                  </div>
                  {v.hook && (
                    <div style={{ fontSize: 12.5, color: "var(--text-dim)", marginTop: 6, lineHeight: 1.5 }}>
                      <span style={{ color: "var(--text-faint)" }}>Hook: </span>"{v.hook}"
                    </div>
                  )}
                  {v.angle && (
                    <div style={{ fontSize: 12.5, color: "var(--text-dim)", marginTop: 4, lineHeight: 1.5 }}>
                      <span style={{ color: "var(--text-faint)" }}>Angle: </span>{v.angle}
                    </div>
                  )}
                  <div style={{ display: "flex", gap: 6, marginTop: 10 }}>
                    <button
                      type="button"
                      className="rf-btn-primary"
                      style={{ flex: 1 }}
                      disabled={approvingId === v.id || deletingId === v.id}
                      onClick={() => handleApprove(v)}
                    >
                      {approvingId === v.id ? (
                        <><RefreshCw size={13} className="rf-spin" /> Approving…</>
                      ) : (
                        <><CheckSquare size={13} /> Approve</>
                      )}
                    </button>
                    <button
                      type="button"
                      className="rf-btn-ghost rf-btn-danger"
                      disabled={deletingId === v.id || approvingId === v.id}
                      onClick={() => handleDelete(v)}
                      title="Delete idea"
                    >
                      {deletingId === v.id ? (
                        <><RefreshCw size={13} className="rf-spin" /></>
                      ) : (
                        <Trash2 size={13} />
                      )}
                    </button>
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
