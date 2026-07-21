import React from "react";
import { STATUS_CONFIG } from "../../data/statusConfig";

const ORDER = ["published", "scheduled", "editing", "thumbnail", "footage", "voiceover", "scripting", "topic", "idea", "blocked"];

export default function StatusDonut({ counts, size = 150 }) {
  const total = Object.values(counts).reduce((a, b) => a + b, 0) || 1;
  const stroke = 20;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;

  const segs = ORDER.filter((k) => counts[k]).map((k) => {
    const val = counts[k];
    const frac = val / total;
    const seg = { key: k, color: STATUS_CONFIG[k].color, dash: frac * c, offset };
    offset += frac * c;
    return seg;
  });

  return (
    <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
      <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--border)" strokeWidth={stroke} fill="none" />
      {segs.map((s) => (
        <circle
          key={s.key} cx={size / 2} cy={size / 2} r={r} stroke={s.color} strokeWidth={stroke} fill="none"
          strokeDasharray={`${s.dash} ${c - s.dash}`} strokeDashoffset={-s.offset} strokeLinecap="butt"
        />
      ))}
    </svg>
  );
}
