import React from "react";
import { NavLink, useNavigate, useSearchParams, useLocation } from "react-router-dom";
import { LayoutDashboard, Video, Settings, Film, Sparkles, LogOut, Lightbulb } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useChannels } from "../../hooks/useChannels";
import { useVideos } from "../../hooks/useVideos";
import { createLogger } from "../../utils/logger";

const log = createLogger("Sidebar");

export default function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const activeChannel = searchParams.get("channel") || "all";
  const { channels, loading, error } = useChannels();
  const { videos } = useVideos();
  const { user, signOut } = useAuth();

  const counts = channels.reduce((acc, ch) => {
    acc[ch.id] = videos.filter((v) => v.channel === ch.id).length;
    return acc;
  }, {});

  function goToChannel(id) {
    log.debug("channel filter changed", { channel: id });
    navigate(id === "all" ? "/" : `/?channel=${id}`);
  }

  async function handleSignOut() {
    log.info("sign out clicked");
    await signOut();
    navigate("/login");
  }

  return (
    <aside className="rf-sidebar">
      <div className="rf-brand">
        <div className="rf-brand-mark"><Film size={16} color="#241701" /></div>
        <div className="rf-brand-name rf-display">REEL<span>FLOW</span></div>
      </div>

      <nav className="rf-nav">
        <NavLink to="/" end className={({ isActive }) => `rf-nav-item ${isActive ? "active" : ""}`}>
          <LayoutDashboard size={16} /> Dashboard
        </NavLink>
        <NavLink to="/videos" className={({ isActive }) => `rf-nav-item ${isActive || location.pathname.startsWith("/video") ? "active" : ""}`}>
          <Video size={16} /> Videos
        </NavLink>
        <NavLink to="/ideas" className={({ isActive }) => `rf-nav-item ${isActive ? "active" : ""}`}>
          <Lightbulb size={16} /> Ideas
        </NavLink>
        <NavLink to="/settings" className={({ isActive }) => `rf-nav-item ${isActive ? "active" : ""}`}>
          <Settings size={16} /> Settings
        </NavLink>

        <div className="rf-nav-label">Channels</div>
        <div className={`rf-channel-item ${activeChannel === "all" ? "active" : ""}`} onClick={() => goToChannel("all")}>
          <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span className="rf-channel-dot" style={{ background: "var(--text-faint)" }} /> All channels
          </span>
          <span className="rf-channel-count">{videos.length}</span>
        </div>
        {channels.map((ch) => (
          <div key={ch.id} className={`rf-channel-item ${activeChannel === ch.id ? "active" : ""}`} onClick={() => goToChannel(ch.id)}>
            <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span className="rf-channel-dot" style={{ background: ch.color }} /> {ch.name}
            </span>
            <span className="rf-channel-count">{counts[ch.id] ?? 0}</span>
          </div>
        ))}
      </nav>

      <div className="rf-sidebar-foot">
        <Sparkles size={13} color="var(--amber)" style={{ marginBottom: 4 }} />
        <div>Connect your own API keys in Settings to run this pipeline on your channels.</div>
      </div>

      {user && (
        <div className="rf-nav-item" onClick={handleSignOut} style={{ cursor: "pointer" }}>
          <LogOut size={16} /> Sign out
        </div>
      )}
    </aside>
  );
}
