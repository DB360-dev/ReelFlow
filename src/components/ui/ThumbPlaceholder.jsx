import React from "react";
import { Play } from "lucide-react";

export default function ThumbPlaceholder({ big = false, color = "var(--amber)" }) {
  return (
    <div
      className={big ? "rf-thumb-lg" : "rf-thumb"}
      style={{ background: `linear-gradient(135deg, color-mix(in srgb, ${color} 22%, var(--ink-elevated)), var(--ink-elevated) 70%)` }}
    >
      <div
        style={{
          position: "absolute", inset: 0, opacity: 0.5,
          backgroundImage: "repeating-linear-gradient(115deg, transparent 0 6px, rgba(255,255,255,0.035) 6px 7px)",
        }}
      />
      <Play size={big ? 30 : 14} color={color} fill={color} style={{ opacity: 0.9 }} />
    </div>
  );
}
