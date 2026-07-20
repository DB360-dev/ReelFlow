export const STAGES = ["Topic", "Script", "Voice", "Footage", "Edit", "Thumbnail", "Scheduled", "Published"];

export const STATUS_CONFIG = {
  topic:     { label: "Topic queued",     stage: 0, color: "var(--text-dim)" },
  scripting: { label: "Scripting",        stage: 1, color: "var(--cyan)" },
  voiceover: { label: "Voiceover",        stage: 2, color: "var(--cyan)" },
  footage:   { label: "Sourcing footage", stage: 3, color: "var(--cyan)" },
  editing:   { label: "Editing",          stage: 4, color: "var(--amber)" },
  thumbnail: { label: "Thumbnail",        stage: 5, color: "var(--amber)" },
  scheduled: { label: "Scheduled",        stage: 6, color: "var(--amber)" },
  published: { label: "Published",        stage: 7, color: "var(--mint)" },
  blocked:   { label: "Blocked",          stage: 3, color: "var(--coral)" },
};

export const CHANNEL_COLORS = ["var(--amber)", "var(--cyan)", "var(--mint)", "var(--coral)"];
