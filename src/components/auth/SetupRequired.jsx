import React from "react";
import { Film } from "lucide-react";

export default function SetupRequired() {
  return (
    <div className="rf-auth-page">
      <div className="rf-auth-card" style={{ maxWidth: 520 }}>
        <div className="rf-auth-brand">
          <div className="rf-brand-mark"><Film size={16} color="#241701" /></div>
          <div className="rf-brand-name rf-display">REEL<span>FLOW</span></div>
        </div>

        <h1 className="rf-display" style={{ fontSize: 26, marginBottom: 8 }}>Setup required</h1>
        <p style={{ fontSize: 13.5, color: "var(--text-dim)", lineHeight: 1.65, marginBottom: 16 }}>
          ReelFlow needs Supabase credentials before it can handle sign-in and per-user data.
        </p>

        <ol style={{ fontSize: 13.5, color: "var(--text-dim)", lineHeight: 1.7, paddingLeft: 20, marginBottom: 16 }}>
          <li>Copy <span className="rf-mono">.env.example</span> to <span className="rf-mono">.env</span></li>
          <li>Add your <span className="rf-mono">VITE_SUPABASE_URL</span> and <span className="rf-mono">VITE_SUPABASE_ANON_KEY</span></li>
          <li>Run <span className="rf-mono">supabase/schema.sql</span> in the Supabase SQL editor</li>
          <li>Add your n8n webhook URL as <span className="rf-mono">VITE_N8N_WEBHOOK_URL</span></li>
          <li>Restart the dev server</li>
        </ol>
      </div>
    </div>
  );
}
