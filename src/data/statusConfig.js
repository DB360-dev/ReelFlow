export const STAGES = ["Idea", "Topic", "Script", "Voice", "Footage", "Edit", "Thumbnail", "Scheduled", "Published"];

export const STATUS_CONFIG = {
  idea:      { label: "Idea generated",   stage: 0, color: "var(--text-faint)" },
  approved:  { label: "Approved",         stage: 0, color: "var(--mint)" },
  topic:     { label: "Topic queued",     stage: 1, color: "var(--text-dim)" },
  scripting: { label: "Scripting",        stage: 2, color: "var(--cyan)" },
  voiceover: { label: "Voiceover",        stage: 3, color: "var(--cyan)" },
  footage:   { label: "Sourcing footage", stage: 4, color: "var(--cyan)" },
  editing:   { label: "Editing",          stage: 5, color: "var(--amber)" },
  thumbnail: { label: "Thumbnail",        stage: 6, color: "var(--amber)" },
  scheduled: { label: "Scheduled",        stage: 7, color: "var(--amber)" },
  published: { label: "Published",        stage: 8, color: "var(--mint)" },
  blocked:   { label: "Blocked",          stage: 4, color: "var(--coral)" },
};

export const CHANNEL_COLORS = ["var(--amber)", "var(--cyan)", "var(--mint)", "var(--coral)"];
