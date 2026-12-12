# From-scratch setup runbook (disaster recovery)

Use this only if the Worker, KV namespace or Strava subscription must be rebuilt. Never paste secret values into chat or the repo.

1. **Strava API app**: strava.com/settings/api -> note Client ID and Client Secret. Authorise once with scope `activity:read_all` to obtain a refresh token (authorise URL `https://www.strava.com/oauth/authorize?client_id=<ID>&response_type=code&redirect_uri=http://localhost&scope=activity:read_all`, then exchange the `code` at `https://www.strava.com/oauth/token`).
2. **Strava athlete id**: from your profile URL (strava.com/athletes/<id>).
3. **Toggl**: Profile -> API token. Workspace id and the Fitness project id come from the Track API (`GET /api/v9/me/workspaces`, `GET /api/v9/workspaces/{id}/projects`); note these are Track ids, not the Toggl 2.0 ids.
4. **Cloudflare**: create KV namespace `strava-toggl-state`; put its id in `wrangler.toml`.
5. **Deploy** the Worker as `strava-toggl` (`npx wrangler deploy`).
6. **Secrets**: `npx wrangler secret put <NAME>` for each of: `STRAVA_CLIENT_ID`, `STRAVA_CLIENT_SECRET`, `STRAVA_REFRESH_TOKEN`, `STRAVA_ATHLETE_ID`, `STRAVA_VERIFY_TOKEN` (any random string), `WEBHOOK_PATH` (long random string), `TOGGL_API_TOKEN`, `TOGGL_WORKSPACE_ID`, `TOGGL_PROJECT_ID`.
7. **Register the Strava subscription** (only one allowed per app; delete the old one first via `DELETE https://www.strava.com/api/v3/push_subscriptions/<id>`):
   `curl -X POST https://www.strava.com/api/v3/push_subscriptions -F client_id=... -F client_secret=... -F callback_url=https://strava-toggl.<subdomain>.workers.dev/<WEBHOOK_PATH> -F verify_token=<STRAVA_VERIFY_TOKEN>`
   (Strava calls the Worker's GET handshake; a JSON `{"id": ...}` means success.)
8. **Test** with a manual Strava activity.
