import React from "react";
import { CheckCircle2, AlertTriangle } from "lucide-react";
import { STAGES, STATUS_CONFIG } from "../../data/statusConfig";

export default function PipelineReel({ status }) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.topic;
  const currentStage = cfg.stage;
  const isBlocked = status === "blocked";
  const fillPct = STAGES.length > 1 ? (currentStage / (STAGES.length - 1)) * 100 : 0;

  return (
    <div className="rf-reel">
      <div className="rf-reel-track">
        <div className="rf-reel-line" />
        <div className="rf-reel-line-fill" style={{ width: `calc((100% - 72px) * ${fillPct / 100})` }} />
        {STAGES.map((stage, i) => {
          let state = "todo";
          if (isBlocked && i === currentStage) state = "blocked";
          else if (i < currentStage) state = "done";
          else if (i === currentStage) state = "current";
          return (
            <div className="rf-reel-node" key={stage}>
              <div className={`rf-reel-dot ${state}`}>
                {state === "done" ? <CheckCircle2 size={15} /> : state === "blocked" ? <AlertTriangle size={14} /> : <span className="rf-mono" style={{ fontSize: 12 }}>{i + 1}</span>}
              </div>
              <div className={`rf-reel-label ${state === "current" || state === "blocked" ? "active" : ""}`}>{stage}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
