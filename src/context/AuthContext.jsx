import React, { createContext, useContext, useEffect, useState } from "react";
import { supabase, isSupabaseConfigured } from "../lib/supabaseClient";
import { createLogger } from "../utils/logger";

const log = createLogger("Auth");
const AuthContext = createContext(undefined);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      log.warn("AuthProvider: Supabase not configured, skipping session init");
      setLoading(false);
      return;
    }

    log.debug("Initializing auth session");

    supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        log.error("getSession failed", { error: error.message });
      } else if (data.session) {
        log.info("Session restored", {
          userId: data.session.user.id,
          email: data.session.user.email,
        });
      } else {
        log.debug("No active session");
      }
      setSession(data.session);
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, newSession) => {
      log.info("Auth state changed", {
        event,
        userId: newSession?.user?.id ?? null,
        email: newSession?.user?.email ?? null,
      });
      setSession(newSession);
    });

    return () => {
      log.debug("Unsubscribing auth listener");
      listener.subscription.unsubscribe();
    };
  }, []);

  async function signIn(email, password) {
    log.info("signIn attempt", { email });
    if (!supabase) throw new Error("Supabase isn't configured — add your project keys to .env");

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      log.error("signIn failed", { email, error: error.message });
      throw error;
    }
    log.info("signIn success", { userId: data.user?.id, email: data.user?.email });
    return data;
  }

  async function signUp(email, password, fullName) {
    log.info("signUp attempt", { email, fullName });
    if (!supabase) throw new Error("Supabase isn't configured — add your project keys to .env");

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    });
    if (error) {
      log.error("signUp failed", { email, error: error.message });
      throw error;
    }
    log.info("signUp success", {
      userId: data.user?.id,
      email: data.user?.email,
      needsConfirmation: !data.session,
    });
    return data;
  }

  async function signOut() {
    log.info("signOut");
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) log.error("signOut failed", { error: error.message });
    else log.debug("signOut complete");
  }

  async function resetPassword(email) {
    log.info("resetPassword requested", { email });
    if (!supabase) throw new Error("Supabase isn't configured — add your project keys to .env");

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/login`,
    });
    if (error) {
      log.error("resetPassword failed", { email, error: error.message });
      throw error;
    }
    log.info("resetPassword email sent", { email });
  }

  const value = {
    session,
    user: session?.user ?? null,
    loading,
    signIn,
    signUp,
    signOut,
    resetPassword,
    isSupabaseConfigured,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (ctx === undefined) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}
