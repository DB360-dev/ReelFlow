import React from "react";
import { useNavigate } from "react-router-dom";
import ThumbPlaceholder from "../ui/ThumbPlaceholder";
import StatusPill from "../ui/StatusPill";
import { fmtNum, fmtDate } from "../../utils/format";

export default function VideoTable({ videos, channels }) {
  const navigate = useNavigate();
  const channelInfo = (id) => channels.find((c) => c.id === id) || { name: id, color: "var(--text-dim)" };

  return (
    <div style={{ overflowX: "auto" }}>
      <table className="rf-table">
        <thead>
          <tr>
            <th>Video</th>
            <th>Niche</th>
            <th>Status</th>
            <th>Scheduled</th>
            <th>Views (48h)</th>
            <th>CTR</th>
          </tr>
        </thead>
        <tbody>
          {videos.map((v) => {
            const ch = channelInfo(v.channel);
            return (
              <tr className="rf-row" key={v.topic_id} onClick={() => navigate(`/video/${v.topic_id}`)}>
                <td>
                  <div className="rf-cell-title">
                    <ThumbPlaceholder color={ch.color} />
                    <div className="rf-cell-title-text">
                      <div className="t">{v.topic}</div>
                      <div className="s">{ch.name} · <span className="rf-mono">{v.topic_id}</span></div>
                    </div>
                  </div>
                </td>
                <td><span className="rf-tag">{v.niche}</span></td>
                <td><StatusPill status={v.status} /></td>
                <td className="rf-mono" style={{ fontSize: 12.5, color: "var(--text-dim)" }}>{fmtDate(v.scheduled_date)}</td>
                <td className="rf-mono" style={{ fontSize: 12.5 }}>{fmtNum(v.views_48h)}</td>
                <td className="rf-mono" style={{ fontSize: 12.5 }}>{v.ctr != null ? `${v.ctr}%` : "—"}</td>
              </tr>
            );
          })}
          {videos.length === 0 && (
            <tr>
              <td colSpan={6} style={{ textAlign: "center", padding: "28px 0", color: "var(--text-faint)", fontSize: 13 }}>
                No videos yet — they'll show up here as soon as your automation queues its first topic.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
