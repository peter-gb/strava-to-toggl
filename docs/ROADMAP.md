# Roadmap (suggested order)

1. **Tag type-change duplicates** with `strava-edit` so they are easy to filter in Toggl. Small change in `src/toggl.js` + test.
2. **Failure alerts**: notify (e.g. email/ntfy) when sync throws; at minimum keep Cloudflare observability on.
3. **Daily reconcile** (Cron Trigger): list last 48h of Strava activities, create any missing Toggl entries. Covers missed webhooks and Toggl rate-limit failures.
4. **Retry on Toggl 429/402** with backoff via a KV queue.
5. **Detect start/duration edits** via scheduled snapshot compare (store activity id -> start/elapsed in KV).
6. **Delete handling** (optional): decide policy first.
7. **Staging**: second Worker + Toggl test project for safe experiments.
