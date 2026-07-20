import { createClient } from "@supabase/supabase-js";
import { createLogger } from "../utils/logger";

const log = createLogger("Supabase");

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

if (!isSupabaseConfigured) {
  log.warn("Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY — copy .env.example to .env and restart.");
} else {
  log.debug("Client configured", {
    url: supabaseUrl,
    anonKeyPrefix: supabaseAnonKey?.slice(0, 12) + "…",
  });
}

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;
