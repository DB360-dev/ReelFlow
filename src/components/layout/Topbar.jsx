import React, { useState, useRef, useEffect } from "react";
import { Search, Radio, LogOut } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

export default function Topbar({ automationRunning = false }) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  const label = user?.user_metadata?.full_name || user?.email || "Signed in";
  const initials = label
    .split(/[\s@]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join("");

  useEffect(() => {
    function handleClick(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    }
    if (menuOpen) document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [menuOpen]);

  async function handleSignOut() {
    setMenuOpen(false);
    await signOut();
    navigate("/login");
  }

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
        <div className="rf-avatar-wrapper" ref={menuRef}>
          <div
            className="rf-avatar"
            title={label}
            onClick={() => setMenuOpen((o) => !o)}
            style={{ cursor: "pointer" }}
          >
            {initials || "U"}
          </div>
          {menuOpen && (
            <div className="rf-avatar-dropdown">
              <div className="rf-dropdown-item" onClick={handleSignOut}>
                <LogOut size={14} /> Sign out
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
