import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Film, Mail, Lock, ArrowRight, AlertCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { isSupabaseConfigured } from "../lib/supabaseClient";
import SetupRequired from "../components/auth/SetupRequired";
import { createLogger } from "../utils/logger";

const log = createLogger("Login");

export default function Login() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const from = location.state?.from?.pathname || "/";

  if (!isSupabaseConfigured) return <SetupRequired />;

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    log.info("form submit", { email, redirectTo: from });
    try {
      await signIn(email, password);
      log.info("login success, navigating", { to: from });
      navigate(from, { replace: true });
    } catch (err) {
      log.error("login failed", { email, error: err.message });
      setError(err.message || "Couldn't sign you in — check your details and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="rf-auth-page">
      <div className="rf-auth-card">
        <div className="rf-auth-brand">
          <div className="rf-brand-mark"><Film size={16} color="#241701" /></div>
          <div className="rf-brand-name rf-display">REEL<span>FLOW</span></div>
        </div>

        <h1 className="rf-display" style={{ fontSize: 26, marginBottom: 4 }}>Welcome back</h1>
        <p style={{ fontSize: 13.5, color: "var(--text-dim)", marginBottom: 22 }}>
          Sign in to see how your channels are running.
        </p>

        <form onSubmit={handleSubmit} className="rf-form">
          <label className="rf-field">
            <span className="rf-field-label">Email</span>
            <div className="rf-input-wrap">
              <Mail size={15} />
              <input
                type="email" required value={email} placeholder="you@studio.com"
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </label>

          <label className="rf-field">
            <span className="rf-field-label">Password</span>
            <div className="rf-input-wrap">
              <Lock size={15} />
              <input
                type="password" required value={password} placeholder="••••••••"
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </label>

          <div style={{ display: "flex", justifyContent: "flex-end", marginTop: -6 }}>
            <Link to="/forgot-password" className="rf-link-quiet">Forgot password?</Link>
          </div>

          {error && (
            <div className="rf-form-error"><AlertCircle size={14} /> {error}</div>
          )}

          <button type="submit" className="rf-btn-primary" disabled={submitting}>
            {submitting ? "Signing in…" : "Sign in"} <ArrowRight size={15} />
          </button>
        </form>

        <p className="rf-auth-foot">
          New to ReelFlow? <Link to="/signup" className="rf-link">Create an account</Link>
        </p>
      </div>
    </div>
  );
}
