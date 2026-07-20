import React, { useEffect } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { isSupabaseConfigured } from "../../lib/supabaseClient";
import SetupRequired from "./SetupRequired";
import { createLogger } from "../../utils/logger";

const log = createLogger("ProtectedRoute");

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  useEffect(() => {
    log.debug("guard check", {
      configured: isSupabaseConfigured,
      loading,
      authenticated: !!user,
      userId: user?.id ?? null,
    });
  }, [loading, user]);

  if (!isSupabaseConfigured) {
    log.warn("blocking route — Supabase not configured");
    return <SetupRequired />;
  }

  if (loading) {
    return (
      <div className="rf-splash">
        <div className="rf-splash-mark" />
      </div>
    );
  }

  if (!user) {
    log.info("redirecting unauthenticated user to /login");
    return <Navigate to="/login" replace />;
  }

  return children;
}
