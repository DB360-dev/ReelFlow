import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Film, Mail, Lock, User, ArrowRight, AlertCircle, CheckCircle2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { isSupabaseConfigured } from "../lib/supabaseClient";
import SetupRequired from "../components/auth/SetupRequired";
import { createLogger } from "../utils/logger";

const log = createLogger("Signup");

export default function Signup() {
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  if (!isSupabaseConfigured) return <SetupRequired />;

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      log.warn("signup rejected — password too short");
      setError("Use at least 8 characters for your password.");
      return;
    }

    setSubmitting(true);
    log.info("form submit", { email, fullName });
    try {
      const { session } = await signUp(email, password, fullName);
      if (session) {
        log.info("signup with immediate session, navigating to /");
        navigate("/");
      } else {
        log.info("signup pending email confirmation", { email });
        setDone(true);
      }
    } catch (err) {
      log.error("signup failed", { email, error: err.message });
      setError(err.message || "Couldn't create your account — try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <div className="rf-auth-page">
        <div className="rf-auth-card" style={{ textAlign: "center" }}>
          <CheckCircle2 size={30} color="var(--mint)" style={{ marginBottom: 12 }} />
          <h1 className="rf-display" style={{ fontSize: 24, marginBottom: 8 }}>Check your inbox</h1>
          <p style={{ fontSize: 13.5, color: "var(--text-dim)", lineHeight: 1.6 }}>
            We sent a confirmation link to <strong style={{ color: "var(--text)" }}>{email}</strong>. Confirm your email, then sign in to reach your dashboard.
          </p>
          <Link to="/login" className="rf-btn-primary" style={{ marginTop: 20, textDecoration: "none", justifyContent: "center" }}>
            Back to sign in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="rf-auth-page">
      <div className="rf-auth-card">
        <div className="rf-auth-brand">
          <div className="rf-brand-mark"><Film size={16} color="#241701" /></div>
          <div className="rf-brand-name rf-display">REEL<span>FLOW</span></div>
        </div>

        <h1 className="rf-display" style={{ fontSize: 26, marginBottom: 4 }}>Create your account</h1>
        <p style={{ fontSize: 13.5, color: "var(--text-dim)", marginBottom: 22 }}>
          Your channels, your API keys, your own dashboard.
        </p>

        <form onSubmit={handleSubmit} className="rf-form">
          <label className="rf-field">
            <span className="rf-field-label">Full name</span>
            <div className="rf-input-wrap">
              <User size={15} />
              <input
                type="text" required value={fullName} placeholder="Jordan Smith"
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>
          </label>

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
                type="password" required value={password} placeholder="At least 8 characters"
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </label>

          {error && (
            <div className="rf-form-error"><AlertCircle size={14} /> {error}</div>
          )}

          <button type="submit" className="rf-btn-primary" disabled={submitting}>
            {submitting ? "Creating account…" : "Create account"} <ArrowRight size={15} />
          </button>
        </form>

        <p className="rf-auth-foot">
          Already have an account? <Link to="/login" className="rf-link">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
