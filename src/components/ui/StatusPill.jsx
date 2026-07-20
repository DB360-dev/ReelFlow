import React from "react";
import { STATUS_CONFIG } from "../../data/statusConfig";

export default function StatusPill({ status }) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.topic;
  return (
    <span
      className="rf-pill"
      style={{
        background: `color-mix(in srgb, ${cfg.color} 16%, transparent)`,
        color: cfg.color,
        border: `1px solid color-mix(in srgb, ${cfg.color} 40%, transparent)`,
      }}
    >
      <span className="rf-pill-dot" style={{ background: cfg.color }} />
      {cfg.label}
    </span>
  );
}
