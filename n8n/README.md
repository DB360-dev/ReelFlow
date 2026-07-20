# n8n workflows

## Import the frontend sync webhook

1. In n8n: **Workflows → Import from File**
2. Select `reelflow-sync-webhook.json`
3. Open both **Upsert Channels (Supabase)** and **Upsert Videos (Supabase)** nodes
4. Replace `REPLACE_WITH_SUPABASE_SERVICE_ROLE_KEY` with your Supabase **service role** key (Project Settings → API)
5. Confirm the Supabase URL matches your project (`https://qoasoywrvnrcaznldpxz.supabase.co` or yours)
6. **Activate** the workflow
7. Copy the **Production** webhook URL from the **ReelFlow Sync Webhook** node
8. Paste it into your ReelFlow `.env`:

   ```
   VITE_N8N_WEBHOOK_URL=https://your-n8n.example/webhook/reelflow-sync
   ```

## What the webhook does

When the ReelFlow dashboard clicks **Sync from YouTube**, it POSTs:

```json
{
  "action": "sync",
  "user_id": "<supabase-user-uuid>",
  "channel_id": "<channel-slug-or-null>"
}
```

With header: `Authorization: Bearer <supabase-access-token>`

The workflow:

1. Reads all rows from your **Youtube Automation Pipeline** Google Sheet
2. Filters by `channel_id` when provided
3. Maps sheet statuses → ReelFlow statuses
4. Upserts `channels` and `videos` into Supabase for that `user_id`
5. Returns `{ "ok": true, "videos_synced": N, "channels_synced": N }`

## Merge into your existing automation workflow (optional)

Your schedule-driven pipeline (script → voice → footage → etc.) can stay as-is.

Either:

- **Keep two workflows** (recommended): automation pipeline + this sync webhook, or
- Copy the 13 nodes from `reelflow-sync-webhook.json` into your main workflow canvas (they do not connect to the Schedule Trigger branch)

## Status mapping (sheet → dashboard)

| Google Sheet | ReelFlow |
|---|---|
| approved | topic |
| scripted | scripting |
| voiced | voiceover |
| footage_ready | footage |
| assembled | editing |
| ready | scheduled |
| published | published |
| blocked | blocked |
