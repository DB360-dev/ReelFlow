import React, { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { AutomationProvider } from "./context/AutomationContext";
import { isSupabaseConfigured } from "./lib/supabaseClient";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import SetupRequired from "./components/auth/SetupRequired";
import AppLayout from "./components/layout/AppLayout";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import ForgotPassword from "./pages/ForgotPassword";
import Dashboard from "./pages/Dashboard";
import Ideas from "./pages/Ideas";
import VideoDetail from "./pages/VideoDetail";
import Videos from "./pages/Videos";
import Settings from "./pages/Settings";
import { createLogger } from "./utils/logger";

const log = createLogger("Router");

function RouteLogger() {
  const location = useLocation();
  useEffect(() => {
    log.debug("navigated", { path: location.pathname, search: location.search });
  }, [location.pathname, location.search]);
  return null;
}

function GuestOnly({ children }) {
  const { user, loading } = useAuth();

  if (!isSupabaseConfigured) {
    log.warn("GuestOnly: Supabase not configured");
    return <SetupRequired />;
  }

  if (loading) {
    log.debug("GuestOnly: waiting for auth");
    return (
      <div className="rf-splash">
        <div className="rf-splash-mark" />
      </div>
    );
  }

  if (user) {
    log.debug("GuestOnly: already signed in, redirecting to /");
    return <Navigate to="/" replace />;
  }

  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AutomationProvider>
          <RouteLogger />
          <Routes>
            <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
            <Route path="/signup" element={<GuestOnly><Signup /></GuestOnly>} />
            <Route path="/forgot-password" element={<GuestOnly><ForgotPassword /></GuestOnly>} />

            <Route
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/" element={<Dashboard />} />
              <Route path="/ideas" element={<Ideas />} />
              <Route path="/videos" element={<Videos />} />
              <Route path="/video/:topicId" element={<VideoDetail />} />
              <Route path="/settings" element={<Settings />} />
            </Route>
          </Routes>
        </AutomationProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
