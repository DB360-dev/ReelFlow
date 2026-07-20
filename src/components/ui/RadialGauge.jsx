import React from "react";

export default function RadialGauge({
  value, max = 100, size = 88, stroke = 9, label, sublabel,
  colorFrom = "var(--amber)", colorTo = "var(--amber-deep)", gradId, suffix = "", display,
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const numeric = typeof value === "number" ? value : null;
  const pct = numeric == null ? 0 : Math.max(0, Math.min(1, max ? numeric / max : 0));
  const gid = gradId || `g-${label}`.replace(/\s+/g, "");
  const centerText = display !== undefined ? display : (numeric == null ? "—" : `${numeric}${suffix}`);

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
      <div style={{ position: "relative", width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
          <defs>
            <linearGradient id={gid} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={colorFrom} />
              <stop offset="100%" stopColor={colorTo} />
            </linearGradient>
          </defs>
          <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--border)" strokeWidth={stroke} fill="none" />
          <circle
            cx={size / 2} cy={size / 2} r={r}
            stroke={`url(#${gid})`} strokeWidth={stroke} fill="none"
            strokeDasharray={c} strokeDashoffset={c * (1 - pct)} strokeLinecap="round"
          />
        </svg>
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div className="rf-mono" style={{ fontSize: size > 70 ? 15 : 13, fontWeight: 600 }}>{centerText}</div>
        </div>
      </div>
      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: 12.5, fontWeight: 600 }}>{label}</div>
        {sublabel && <div style={{ fontSize: 10.5, color: "var(--text-faint)" }}>{sublabel}</div>}
      </div>
    </div>
  );
}
