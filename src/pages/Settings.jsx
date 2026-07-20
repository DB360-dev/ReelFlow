import React, { useEffect, useState } from "react";
import {
  KeyRound, Save, CheckCircle2, AlertCircle, Eye, EyeOff,
  Plus, Trash2, RefreshCw, Youtube, Radio,
} from "lucide-react";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../context/AuthContext";
import { useChannels } from "../hooks/useChannels";
import { useVideos } from "../hooks/useVideos";
import { useSync } from "../hooks/useSync";
import { fmtDate } from "../utils/format";
import { createLogger } from "../utils/logger";

const log = createLogger("Settings");

const KEY_FIELDS = [
  { id: "openai_api_key", label: "OpenAI API key", hint: "Used to generate scripts and titles." },
  { id: "elevenlabs_api_key", label: "ElevenLabs API key", hint: "Used to generate voiceovers." },
  { id: "youtube_api_key", label: "YouTube Data API key", hint: "Used to fetch channel data and upload videos." },
  { id: "stock_footage_api_key", label: "Stock footage API key", hint: "Used to source b-roll (Pexels, Pixabay, etc.)." },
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

  async function handleSave(e) {
    e.preventDefault();
    setStatus(null);
    setSaving(true);
    log.info("saving api_keys", { userId: user.id });

    const { error } = await supabase
      .from("api_keys")
      .upsert({ user_id: user.id, ...values, updated_at: new Date().toISOString() }, { onConflict: "user_id" });

    setSaving(false);
    if (error) {
      log.error("api_keys save failed", { error: error.message });
      setStatus({ type: "error", message: error.message });
    } else {
      log.info("api_keys saved", { userId: user.id });
      setStatus({ type: "success", message: "Keys saved. They're only ever readable by your account." });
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
                  value={channelSlug}
                  placeholder="techpulse"
                  onChange={(e) => setChannelSlug(slugify(e.target.value))}
                />
              </div>
            </label>

            <label className="rf-field">
              <span className="rf-field-label">YouTube channel ID</span>
              <div className="rf-input-wrap">
                <Youtube size={15} />
                <input
                  type="text"
                  value={youtubeChannelId}
                  placeholder="UCxxxxxxxxxxxxxxxx"
                  onChange={(e) => setYoutubeChannelId(e.target.value)}
                />
              </div>
              <span className="rf-field-hint">Used by your n8n workflow to fetch videos and stats from YouTube.</span>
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

      <section>
        <h2 className="rf-panel-title" style={{ marginBottom: 6 }}>API keys</h2>
        <p style={{ fontSize: 13.5, color: "var(--text-dim)", marginBottom: 16, maxWidth: 560 }}>
          Your automation runs on your own accounts. Keys are stored per-user with row-level security — no one else on this platform can read them.
        </p>

        <div className="rf-panel" style={{ maxWidth: 560 }}>
          {loading ? (
            <div className="rf-loading">Loading your keys…</div>
          ) : (
            <form className="rf-form" onSubmit={handleSave}>
              {KEY_FIELDS.map((f) => (
                <label className="rf-field" key={f.id}>
                  <span className="rf-field-label">{f.label}</span>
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
