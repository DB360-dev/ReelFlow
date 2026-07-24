import React, { useEffect, useState } from "react";
import {
  KeyRound, Save, CheckCircle2, AlertCircle, Eye, EyeOff,
  Plus, Trash2, RefreshCw, Youtube, Radio, Brain, Zap,
} from "lucide-react";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../context/AuthContext";
import { useChannels } from "../hooks/useChannels";
import { useVideos } from "../hooks/useVideos";
import { useSync } from "../hooks/useSync";
import { syncAllKeysToN8n } from "../lib/n8nCredentials";
import { fmtDate } from "../utils/format";
import { createLogger } from "../utils/logger";

const log = createLogger("Settings");

// Removed: elevenlabs_api_key (using Kokoro Server via n8n instead)
// Added: gemini_api_key, ai_provider toggle
const KEY_FIELDS = [
  {
    id: "openai_api_key",
    label: "OpenAI API key",
    hint: "Used by n8n to generate scripts, titles, and descriptions with GPT.",
    provider: "openai",
  },
  {
    id: "elevenlabs_api_key",
    label: "Google Gemini API key",
    hint: "Used by n8n to generate content with Gemini Pro / Flash.",
    provider: "gemini",
  },
  {
    id: "youtube_api_key",
    label: "YouTube Data API key",
    hint: "Used by your n8n workflow to read channel stats, video data, and upload videos to YouTube.",
  },
  {
    id: "stock_footage_api_key",
    label: "Stock footage API key",
    hint: "Used to source b-roll clips (Pexels, Pixabay, etc.).",
  },
];

const CHANNEL_COLORS = ["var(--amber)", "var(--cyan)", "var(--mint)", "var(--rose)", "var(--violet)"];

function slugify(name) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export default function Settings() {
  const { user } = useAuth();
  const { channels, loading: channelsLoading, addChannel, removeChannel, refetch: refetchChannels } = useChannels();
  const { refetch: refetchVideos } = useVideos();
  const { sync, syncing, error: syncError, isN8nConfigured } = useSync({
    onSuccess: async () => {
      await Promise.all([refetchChannels(), refetchVideos()]);
    },
  });

  const [values, setValues] = useState({});
  const [reveal, setReveal] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState(null);

  // AI provider: "openai" | "gemini"
  const aiProvider = values.ai_provider || "openai";

  const [channelName, setChannelName] = useState("");
  const [channelSlug, setChannelSlug] = useState("");
  const [youtubeChannelId, setYoutubeChannelId] = useState("");
  const [channelColor, setChannelColor] = useState(CHANNEL_COLORS[0]);
  const [channelStatus, setChannelStatus] = useState(null);
  const [addingChannel, setAddingChannel] = useState(false);

  useEffect(() => {
    if (!user) {
      log.debug("api_keys load skipped — no user");
      setLoading(false);
      return;
    }
    log.debug("loading api_keys", { userId: user.id });
    supabase
      .from("api_keys")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error) log.error("api_keys load failed", { error: error.message });
        else log.info("api_keys loaded", { userId: user.id, hasKeys: !!data });
        if (data) setValues(data);
        setLoading(false);
      });
  }, [user]);

  function handleChange(id, val) {
    setValues((prev) => ({ ...prev, [id]: val }));
  }

  function toggleAiProvider() {
    const next = aiProvider === "openai" ? "gemini" : "openai";
    setValues((prev) => ({ ...prev, ai_provider: next }));
  }

  async function handleSave(e) {
    e.preventDefault();
    setStatus(null);
    setSaving(true);

    // Exclude ai_provider — saved separately, not part of api_keys table
    const { ai_provider: _, ...apiKeyValues } = values;
    log.info("saving api_keys", { userId: user.id, ai_provider: values.ai_provider });

    const { error } = await supabase
      .from("api_keys")
      .upsert(
        { user_id: user.id, ...apiKeyValues, updated_at: new Date().toISOString() },
        { onConflict: "user_id" }
      );

    setSaving(false);
    if (error) {
      log.error("api_keys save failed", { error: error.message });
      setStatus({ type: "error", message: error.message });
    } else {
      log.info("api_keys saved", { userId: user.id });

      // Sync keys to n8n so workflows use the updated values
      const syncResults = await syncAllKeysToN8n(values).catch((e) => {
        log.error("n8n credential sync failed", { error: e.message });
        return null;
      });

      const synced = syncResults?.filter((r) => r.ok).length ?? 0;
      const failed = syncResults?.filter((r) => !r.ok).length ?? 0;
      const syncNote = syncResults
        ? ` Synced ${synced} credential${synced !== 1 ? "s" : ""} to n8n${failed ? ` (${failed} failed).` : "."}`
        : "";

      setStatus({ type: "success", message: `Keys saved.${syncNote}` });
    }
  }

  async function handleAddChannel(e) {
    e.preventDefault();
    setChannelStatus(null);

    const id = channelSlug.trim() || slugify(channelName);
    if (!id) {
      setChannelStatus({ type: "error", message: "Enter a channel name." });
      return;
    }

    setAddingChannel(true);
    log.info("adding channel", { id, name: channelName.trim() });
    try {
      await addChannel({
        id,
        name: channelName.trim(),
        color: channelColor,
        youtube_channel_id: youtubeChannelId.trim() || null,
      });
      setChannelName("");
      setChannelSlug("");
      setYoutubeChannelId("");
      setChannelStatus({ type: "success", message: "Channel added." });
    } catch (err) {
      log.error("add channel failed", { id, error: err.message });
      setChannelStatus({ type: "error", message: err.message || "Couldn't add channel." });
    } finally {
      setAddingChannel(false);
    }
  }

  async function handleRemoveChannel(channelId) {
    setChannelStatus(null);
    log.info("remove channel clicked", { channelId });
    try {
      await removeChannel(channelId);
      setChannelStatus({ type: "success", message: "Channel removed." });
    } catch (err) {
      setChannelStatus({ type: "error", message: err.message || "Couldn't remove channel." });
    }
  }

  async function handleSync(channelId) {
    setChannelStatus(null);
    log.info("sync clicked from settings", { channelId: channelId ?? "(all)" });
    const ok = await sync(channelId);
    if (ok) {
      setChannelStatus({
        type: "success",
        message: channelId ? "Channel synced from YouTube." : "All channels synced from YouTube.",
      });
    }
  }

  return (
    <div className="rf-page">
      <div className="rf-eyebrow" style={{ marginBottom: 6 }}>Settings</div>
      <h1 className="rf-display" style={{ fontSize: 34, marginBottom: 22 }}>Account &amp; integrations</h1>

      {/* ── YouTube channels ── */}
      <section style={{ marginBottom: 32 }}>
        <h2 className="rf-panel-title" style={{ marginBottom: 6 }}>YouTube channels</h2>
        <p style={{ fontSize: 13.5, color: "var(--text-dim)", marginBottom: 16, maxWidth: 640 }}>
          Add your YouTube channels here. ReelFlow calls your n8n workflow to pull pipeline data for each channel using your saved API keys.
        </p>

        {!isN8nConfigured && (
          <div className="rf-auth-notice" style={{ marginBottom: 16, maxWidth: 640 }}>
            Add <span className="rf-mono">VITE_N8N_WEBHOOK_URL</span> to your <span className="rf-mono">.env</span> to enable syncing.
          </div>
        )}

        <div className="rf-panel" style={{ maxWidth: 640, marginBottom: 16 }}>
          {channelsLoading ? (
            <div className="rf-loading">Loading channels…</div>
          ) : channels.length === 0 ? (
            <p style={{ fontSize: 13, color: "var(--text-faint)" }}>No channels yet — add one below to get started.</p>
          ) : (
            <div className="rf-channel-list">
              {channels.map((ch) => (
                <div className="rf-channel-row" key={ch.id}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                    <span className="rf-channel-dot" style={{ background: ch.color, flexShrink: 0 }} />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: 13.5 }}>{ch.name}</div>
                      <div className="rf-mono" style={{ fontSize: 11.5, color: "var(--text-faint)" }}>
                        {ch.youtube_channel_id || ch.id}
                        {ch.last_synced_at ? ` · synced ${fmtDate(ch.last_synced_at)}` : " · never synced"}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
                    <button
                      type="button"
                      className="rf-btn-ghost"
                      disabled={syncing || !isN8nConfigured}
                      onClick={() => handleSync(ch.id)}
                    >
                      <RefreshCw size={14} className={syncing ? "rf-spin" : ""} /> Sync
                    </button>
                    <button
                      type="button"
                      className="rf-btn-ghost rf-btn-danger"
                      onClick={() => handleRemoveChannel(ch.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {channels.length > 0 && (
            <button
              type="button"
              className="rf-btn-primary"
              style={{ marginTop: 14 }}
              disabled={syncing || !isN8nConfigured}
              onClick={() => handleSync()}
            >
              {syncing ? "Syncing…" : "Sync all channels"} <RefreshCw size={15} className={syncing ? "rf-spin" : ""} />
            </button>
          )}
        </div>

        <div className="rf-panel" style={{ maxWidth: 640 }}>
          <form className="rf-form" onSubmit={handleAddChannel}>
            <label className="rf-field">
              <span className="rf-field-label">Channel name</span>
              <div className="rf-input-wrap">
                <Youtube size={15} />
                <input
                  type="text"
                  required
                  value={channelName}
                  placeholder="TechPulse"
                  onChange={(e) => {
                    setChannelName(e.target.value);
                    if (!channelSlug) setChannelSlug(slugify(e.target.value));
                  }}
                />
              </div>
            </label>

            <label className="rf-field">
              <span className="rf-field-label">Slug (internal ID)</span>
              <div className="rf-input-wrap">
                <Radio size={15} />
                <input
                  type="text"
                  required
                  value={channelSlug}
                  placeholder="techpulse"
                  onChange={(e) => setChannelSlug(slugify(e.target.value))}
                />
              </div>
              <span className="rf-field-hint">
                Identifies your channel's niche across n8n workflows.
              </span>
            </label>

            <label className="rf-field">
              <span className="rf-field-label">YouTube channel ID</span>
              <div className="rf-input-wrap">
                <Youtube size={15} />
                <input
                  type="text"
                  required
                  value={youtubeChannelId}
                  placeholder="UCxxxxxxxxxxxxxxxx"
                  onChange={(e) => setYoutubeChannelId(e.target.value)}
                />
              </div>
              <span className="rf-field-hint">
                Find it at youtube.com → Your Channel → About. Required for n8n to fetch video data.
              </span>
            </label>

            <label className="rf-field">
              <span className="rf-field-label">Color</span>
              <div className="rf-color-picker">
                {CHANNEL_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`rf-color-swatch ${channelColor === c ? "active" : ""}`}
                    style={{ background: c }}
                    onClick={() => setChannelColor(c)}
                    aria-label={`Select color ${c}`}
                  />
                ))}
              </div>
            </label>

            {channelStatus && (
              <div className={channelStatus.type === "success" ? "rf-form-success" : "rf-form-error"}>
                {channelStatus.type === "success" ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />} {channelStatus.message}
              </div>
            )}
            {syncError && (
              <div className="rf-form-error"><AlertCircle size={14} /> {syncError}</div>
            )}

            <button type="submit" className="rf-btn-primary" disabled={addingChannel}>
              {addingChannel ? "Adding…" : "Add channel"} <Plus size={15} />
            </button>
          </form>
        </div>
      </section>

      {/* ── API keys ── */}
      <section>
        <h2 className="rf-panel-title" style={{ marginBottom: 6 }}>API keys</h2>
        <p style={{ fontSize: 13.5, color: "var(--text-dim)", marginBottom: 16, maxWidth: 560 }}>
          Your automation runs on your own accounts. Keys are stored per-user with row-level security — no one else on this platform can read them.
          Voiceovers are handled by your Kokoro Server — no ElevenLabs key needed.
        </p>

        <div className="rf-panel" style={{ maxWidth: 560 }}>
          {loading ? (
            <div className="rf-loading">Loading your keys…</div>
          ) : (
            <form className="rf-form" onSubmit={handleSave}>

              {/* ── AI Provider toggle ── */}
              <div className="rf-field" style={{ marginBottom: 18 }}>
                <span className="rf-field-label">AI provider</span>
                <div className="rf-provider-toggle">
                  <button
                    type="button"
                    className={`rf-provider-btn ${aiProvider === "openai" ? "active" : ""}`}
                    onClick={() => setValues((p) => ({ ...p, ai_provider: "openai" }))}
                  >
                    <Zap size={14} /> OpenAI
                  </button>
                  <button
                    type="button"
                    className={`rf-provider-btn ${aiProvider === "gemini" ? "active" : ""}`}
                    onClick={() => setValues((p) => ({ ...p, ai_provider: "gemini" }))}
                  >
                    <Brain size={14} /> Gemini
                  </button>
                </div>
                <span className="rf-field-hint">
                  Your n8n workflow will use the <strong>{aiProvider === "openai" ? "OpenAI" : "Gemini"}</strong> key for all content generation. Both keys are saved — switch anytime.
                </span>
              </div>

              {/* Key fields — show active provider's key first */}
              {KEY_FIELDS
                .slice()
                .sort((a, b) => {
                  // Active provider key rises to top
                  if (a.provider === aiProvider) return -1;
                  if (b.provider === aiProvider) return 1;
                  return 0;
                })
                .map((f) => (
                  <label
                    className="rf-field"
                    key={f.id}
                    style={
                      f.provider && f.provider !== aiProvider
                        ? { opacity: 0.45 }
                        : undefined
                    }
                  >
                    <span className="rf-field-label">
                      {f.label}
                      {f.provider === aiProvider && (
                        <span
                          style={{
                            marginLeft: 8,
                            fontSize: 10,
                            fontWeight: 700,
                            background: "var(--amber)",
                            color: "#000",
                            borderRadius: 4,
                            padding: "1px 6px",
                            verticalAlign: "middle",
                          }}
                        >
                          ACTIVE
                        </span>
                      )}
                    </span>
                    <div className="rf-input-wrap">
                      <KeyRound size={15} />
                      <input
                        type={reveal[f.id] ? "text" : "password"}
                        value={values[f.id] || ""}
                        placeholder="sk-…"
                        onChange={(e) => handleChange(f.id, e.target.value)}
                      />
                      <button
                        type="button"
                        className="rf-input-icon-btn"
                        onClick={() => setReveal((r) => ({ ...r, [f.id]: !r[f.id] }))}
                        aria-label={reveal[f.id] ? "Hide key" : "Show key"}
                      >
                        {reveal[f.id] ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>
                    <span className="rf-field-hint">{f.hint}</span>
                  </label>
                ))}

              {status && (
                <div className={status.type === "success" ? "rf-form-success" : "rf-form-error"}>
                  {status.type === "success" ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />} {status.message}
                </div>
              )}

              <button type="submit" className="rf-btn-primary" disabled={saving}>
                {saving ? "Saving…" : "Save keys"} <Save size={15} />
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
