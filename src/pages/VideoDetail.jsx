import React, { useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ChevronLeft, Image as ImageIcon, Film, FileText, Mic, Link2,
  Tag, CalendarDays, StickyNote, ExternalLink,
} from "lucide-react";
import ThumbPlaceholder from "../components/ui/ThumbPlaceholder";
import StatusPill from "../components/ui/StatusPill";
import PipelineReel from "../components/ui/PipelineReel";
import RadialGauge from "../components/ui/RadialGauge";
import { useVideos } from "../hooks/useVideos";
import { useChannels } from "../hooks/useChannels";
import { fmtNum, fmtDate } from "../utils/format";
import { createLogger } from "../utils/logger";

const log = createLogger("VideoDetail");

export default function VideoDetail() {
  const { topicId } = useParams();
  const navigate = useNavigate();
  const { videos, loading } = useVideos();
  const { channels } = useChannels();

  const video = videos.find((v) => v.topic_id === topicId);
  const ch = channels.find((c) => c.id === video?.channel) || { name: video?.channel, color: "var(--text-dim)" };

  useEffect(() => {
    log.debug("video lookup", {
      topicId,
      loading,
      found: !!video,
      channel: video?.channel ?? null,
      status: video?.status ?? null,
      totalVideos: videos.length,
    });
    if (!loading && !video) {
      log.warn("video not found", { topicId, availableIds: videos.map((v) => v.topic_id) });
    }
  }, [topicId, loading, video, videos]);

  if (loading) return <div className="rf-page"><div className="rf-loading">Loading video…</div></div>;

  if (!video) {
    return (
      <div className="rf-page">
        <div className="rf-back" onClick={() => navigate("/")}><ChevronLeft size={16} /> Back to dashboard</div>
        <p style={{ color: "var(--text-dim)" }}>No video found for <span className="rf-mono">{topicId}</span>.</p>
      </div>
    );
  }

  return (
    <div className="rf-page">
      <div className="rf-back" onClick={() => navigate("/")}><ChevronLeft size={16} /> Back to dashboard</div>

      <div className="rf-detail-head">
        <div>
          <div className="rf-eyebrow" style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span className="rf-channel-dot" style={{ background: ch.color, display: "inline-block" }} /> {ch.name} · {video.niche} · <span className="rf-mono">{video.topic_id}</span>
          </div>
          <h1 className="rf-detail-title rf-display" style={{ textTransform: "none" }}>{video.yt_title || video.topic}</h1>
          <div className="rf-detail-meta">
            <StatusPill status={video.status} />
            {video.yt_video_id && (
              <a
                className="rf-yt-link"
                href={`https://youtube.com/watch?v=${video.yt_video_id}`}
                target="_blank" rel="noreferrer"
                style={{ textDecoration: "none" }}
              >
                <ExternalLink size={13} /> youtube.com/watch?v={video.yt_video_id}
              </a>
            )}
          </div>
        </div>
      </div>

      <PipelineReel status={video.status} />

      <div className="rf-cards">
        <div className="rf-card">
          <div className="rf-card-head"><ImageIcon size={14} /><span>Thumbnail</span></div>
          <ThumbPlaceholder big color={ch.color} />
          <div className="rf-file-row"><ImageIcon size={14} /><span className="name">{video.thumbnail_file || "not generated yet"}</span></div>
          <div className="rf-file-row"><Film size={14} /><span className="name">{video.video_file || "not rendered yet"}</span></div>
        </div>

        <div className="rf-card rf-card-span2">
          <div className="rf-card-head"><FileText size={14} /><span>Script</span></div>
          <div className="rf-script-preview">
            {video.script || "Script not generated yet — this stage runs once the topic clears research."}
          </div>
        </div>

        <div className="rf-card">
          <div className="rf-card-head"><Mic size={14} /><span>Voice &amp; footage</span></div>
          <div className="rf-file-row"><Mic size={14} /><span className="name">{video.voice_file || "voiceover pending"}</span></div>
          {video.footage_urls?.length > 0 ? (
            video.footage_urls.map((f, i) => (
              <div className="rf-file-row" key={i}><Link2 size={14} /><span className="name">{f}</span></div>
            ))
          ) : (
            <div className="rf-file-row"><Link2 size={14} /><span className="name">no footage sourced yet</span></div>
          )}
        </div>

        <div className="rf-card">
          <div className="rf-card-head"><Tag size={14} /><span>YouTube metadata</span></div>
          <div className="rf-kv">
            <div className="rf-kv-row"><span className="k">Title</span><span className="v">{video.yt_title || "—"}</span></div>
            <div className="rf-kv-row"><span className="k">Video ID</span><span className="v rf-mono">{video.yt_video_id || "—"}</span></div>
          </div>
          {video.yt_description && (
            <p style={{ fontSize: 12.5, color: "var(--text-dim)", lineHeight: 1.6, marginTop: 10 }}>{video.yt_description}</p>
          )}
          {video.yt_tags?.length > 0 && (
            <div className="rf-tags-wrap" style={{ marginTop: 10 }}>
              {video.yt_tags.map((t) => <span className="rf-chip" key={t}>{t}</span>)}
            </div>
          )}
        </div>

        <div className="rf-card">
          <div className="rf-card-head"><CalendarDays size={14} /><span>Schedule &amp; performance</span></div>
          <div className="rf-kv" style={{ marginBottom: 14 }}>
            <div className="rf-kv-row"><span className="k">Scheduled date</span><span className="v">{fmtDate(video.scheduled_date)}</span></div>
          </div>
          <div className="rf-gauges-row">
            <RadialGauge value={video.views_48h} max={300000} display={video.views_48h != null ? fmtNum(video.views_48h) : "—"} label="Views" sublabel="48h window" size={78} stroke={8} colorFrom="var(--amber)" colorTo="var(--amber-deep)" />
            <RadialGauge value={video.ctr} max={20} label="CTR" sublabel="click-through" size={78} stroke={8} colorFrom="var(--cyan)" colorTo="var(--cyan-deep)" suffix="%" />
          </div>
        </div>

        <div className="rf-card rf-card-full">
          <div className="rf-card-head"><StickyNote size={14} /><span>Notes</span></div>
          <div className="rf-notes">{video.notes || "No notes on this video yet."}</div>
        </div>
      </div>
    </div>
  );
}
