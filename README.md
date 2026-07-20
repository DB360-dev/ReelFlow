# ReelFlow — YouTube Automation Dashboard

A multi-tenant dashboard frontend for a YouTube automation SaaS. Each user
signs in, connects their own API keys and YouTube channels, and sees only
their own videos — enforced at the database level with Supabase Row Level
Security. Channel data is pulled via an n8n webhook workflow.

## Stack

- React 18 + Vite
- React Router (client-side routing)
- Supabase (auth + Postgres, with RLS for per-user data isolation)
- n8n (webhook workflow for YouTube sync)
- lucide-react (icons)
- Plain CSS with a small design-token system — no UI framework

## Project structure

```
src/
  components/
    auth/         ProtectedRoute, SetupRequired
    layout/       Sidebar, Topbar, AppLayout
    ui/           RadialGauge, StatusDonut, StatusPill, PipelineReel, ThumbPlaceholder
    videos/       VideoTable
  context/
    AuthContext.jsx  Supabase auth: session, signIn, signUp, signOut, resetPassword
  hooks/
    useVideos.js     Loads the signed-in user's videos (RLS-scoped)
    useChannels.js   Loads / adds / removes the signed-in user's channels
    useSync.js       Triggers the n8n webhook to sync YouTube data
  lib/
    supabaseClient.js
    n8nClient.js
  data/
    statusConfig.js  Pipeline stages + status → color/label map
  pages/
    Login.jsx, Signup.jsx, ForgotPassword.jsx
    Dashboard.jsx, VideoDetail.jsx, Settings.jsx
supabase/
  schema.sql         Tables + Row Level Security policies
```

## Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Create a Supabase project** at [supabase.com](https://supabase.com).

3. **Run the schema.** Open the SQL Editor in your Supabase project and run
   the contents of `supabase/schema.sql`. This creates the `channels`,
   `videos`, and `api_keys` tables, each with Row Level Security so a user
   can only ever read or write their own rows.

4. **Configure environment variables.** Copy `.env.example` to `.env`:

   ```bash
   cp .env.example .env
   ```

   Fill in:
   - `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from Project Settings → API
   - `VITE_N8N_WEBHOOK_URL` — your n8n webhook endpoint (see below)

5. **Run it**

   ```bash
   npm run dev
   ```

Sign up, add your API keys and YouTube channels in Settings, then hit **Sync
from YouTube** on the dashboard to pull pipeline data via n8n.

## n8n webhook contract

The frontend POSTs to `VITE_N8N_WEBHOOK_URL` when the user clicks sync:

```json
{
  "action": "sync",
  "user_id": "<uuid>",
  "channel_id": "<slug or null for all channels>"
}
```

Headers:
- `Authorization: Bearer <supabase_access_token>`
- `Content-Type: application/json`

Your n8n workflow should:

1. Verify the Supabase JWT and resolve `user_id`
2. Read that user's row from `api_keys` (use the Supabase service role key in n8n)
3. Read their channels from `channels` (filter by `channel_id` when provided)
4. Call the YouTube Data API using their `youtube_api_key` and each channel's `youtube_channel_id`
5. Upsert rows into `videos` and update `channels.last_synced_at`
6. Return `200` with optional JSON `{ "ok": true, "videos_synced": N }`

Video rows should match the `videos` table shape (`topic_id`, `channel`, `niche`, `topic`, `status`, `script`, `yt_title`, `yt_video_id`, `scheduled_date`, `views_48h`, `ctr`, etc.).

## How per-user data works

- `signUp` / `signIn` / `signOut` live in `AuthContext` and call Supabase Auth.
- Every table in `schema.sql` has a `user_id` column and an RLS policy of
  `using (auth.uid() = user_id)` — so queries only ever return the signed-in
  user's rows.
- `Settings.jsx` writes to `api_keys` (one row per user) and manages `channels`.
- New users get an empty `api_keys` row via a database trigger on signup.

## Deploying

Any static host works (Vercel, Netlify, Cloudflare Pages): `npm run build`
produces a `dist/` folder. Set all three `VITE_*` environment variables in
your host's dashboard the same way you did in `.env`.
