import React from "react";
import { Search, Radio } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

/**
 * Pass automationRunning=true when an n8n call is in-flight
 * so the indicator only lights up for real activity.
 */
export default function Topbar({ automationRunning = false }) {
  const { user } = useAuth();
  const label = user?.user_metadata?.full_name || user?.email || "Signed in";
  const initials = label
    .split(/[\s@]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join("");

  return (
    <div className="rf-topbar">
      <div className="rf-search"><Search size={14} /> Search videos, topics, channels…</div>
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        {automationRunning && (
          <>
            <Radio size={16} color="var(--mint)" className="rf-spin-slow" />
            <span className="rf-mono" style={{ fontSize: 12, color: "var(--mint)" }}>
              Automation running…
            </span>
          </>
        )}
        <div className="rf-avatar" title={label}>{initials || "U"}</div>
      </div>
    </div>
  );
}
