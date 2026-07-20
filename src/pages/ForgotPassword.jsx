import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Film, Mail, ArrowRight, AlertCircle, CheckCircle2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { isSupabaseConfigured } from "../lib/supabaseClient";
import SetupRequired from "../components/auth/SetupRequired";
import { createLogger } from "../utils/logger";

const log = createLogger("ForgotPassword");

export default function ForgotPassword() {
  const { resetPassword } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  if (!isSupabaseConfigured) return <SetupRequired />;

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    log.info("reset password requested", { email });
    try {
      await resetPassword(email);
      log.info("reset email sent", { email });
      setDone(true);
    } catch (err) {
      log.error("reset password failed", { email, error: err.message });
      setError(err.message || "Couldn't send reset email — try again.");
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
            If an account exists for <strong style={{ color: "var(--text)" }}>{email}</strong>, we sent a password reset link.
          </p>
          <button type="button" className="rf-btn-primary" style={{ marginTop: 20 }} onClick={() => navigate("/login")}>
            Back to sign in
          </button>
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

        <h1 className="rf-display" style={{ fontSize: 26, marginBottom: 4 }}>Reset password</h1>
        <p style={{ fontSize: 13.5, color: "var(--text-dim)", marginBottom: 22 }}>
          Enter your email and we'll send a reset link.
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

          {error && (
            <div className="rf-form-error"><AlertCircle size={14} /> {error}</div>
          )}

          <button type="submit" className="rf-btn-primary" disabled={submitting}>
            {submitting ? "Sending…" : "Send reset link"} <ArrowRight size={15} />
          </button>
        </form>

        <p className="rf-auth-foot">
          Remember your password? <Link to="/login" className="rf-link">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
