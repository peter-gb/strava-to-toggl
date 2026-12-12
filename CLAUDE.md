# CLAUDE.md: Strava -> Toggl Track sync

## What this is
A single Cloudflare Worker (JavaScript, ES modules, no runtime dependencies) that logs time in
Toggl Track whenever the owner (Peter) records an activity on Strava.

- New Strava activity (webhook `activity`/`create`) -> one Toggl Track entry.
- Strava activity **type** changed (`activity`/`update` with `updates.type`) -> a second entry with the
  new type. This duplicate is intentional; the original stays.
- Ignored: title/privacy edits, deletes, athlete events, events for other athletes, start/duration
  edits (Strava sends no webhook for them).

Toggl entry: project **Fitness**, description = activity type (`Ride`, `Virtual Ride`, `E-Bike Ride`,
`Run`, `Hike`, `Weight Training`, `HIIT`...), start = Strava `start_date` (UTC), duration = Strava
`elapsed_time` (not moving time), `billable: false`, `created_with: "strava-sync"`.

## Layout
- `src/index.js`  Worker entry: handshake (GET), event receiver (POST), acks 200 immediately, syncs via `ctx.waitUntil`.
- `src/lib.js`    Pure helpers: `shouldSync`, `buildEntry`, `prettyType`, `iso`. Unit tested.
- `src/strava.js` Token refresh (rotating refresh token kept in KV binding `STATE`) + activity fetch.
- `src/toggl.js`  Duplicate check + create entry (Toggl Track API v9).
- `src/sync.js`   Orchestration: fetch activity -> build entry -> skip if identical exists -> create.
- `test/`         Node built-in test runner (`npm test`). No network: `fetch` and KV are faked.
- `docs/`         Project summary, first-time setup runbook, backfill notes, roadmap.
- `.github/workflows/` `ci.yml` (tests + dry-run on PRs/branches), `deploy.yml` (tests then `wrangler deploy` on push to `main`).

## Commands
- `npm ci` (first time) / `npm install`
- `npm test`  run all tests (must pass before any deploy)
- `npx wrangler deploy --dry-run`  verify it bundles, deploys nothing
- `npm run dev`  local run (needs `.dev.vars`, copy from `.dev.vars.example`)
- `npm run tail`  live production logs (needs `npx wrangler login`)
- Deploy: merge to `main` (GitHub Actions does it). Manual: `npm run deploy`.

## Hard constraints (do not break)
1. **Reply 200 within 2 seconds** to Strava POSTs. Never await the Toggl/Strava calls before responding; keep using `ctx.waitUntil`.
2. **Strava events carry only IDs and are unauthenticated.** Always fetch the real activity with our token; keep the `owner_id` check and the secret `WEBHOOK_PATH`.
3. **Toggl free plan: ~30 API requests/hour per user.** Currently 2 requests per event (list + create). Do not add per-event calls without a reason; handle 402/429 with backoff in any bulk code.
4. **Idempotency.** Strava retries and can send several events per save. The same-start + same-description check in `src/toggl.js` is what prevents accidental duplicates. A type change has a new description, so it passes (intentional).
5. **Strava refresh tokens rotate.** The newest one lives in KV (`STATE`, key `strava_token`); the `STRAVA_REFRESH_TOKEN` secret is only the seed. Never remove the KV write.
6. **Times are UTC** end to end. Do not apply time zone offsets in code.

## Secrets and safety
- Secrets live in Cloudflare (Worker -> Settings -> Variables and Secrets), never in the repo. Names are listed in `wrangler.toml` and `.dev.vars.example`.
- Never print, log, commit or paste secret values. Never commit `.dev.vars` or `.env`.
- GitHub Actions secrets needed for deploy: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` only.
- Ask before: changing `wrangler.toml` (name or KV id), changing the Worker name, deleting/recreating the Strava webhook subscription, anything that writes to the live Toggl workspace.

## Conventions
- Plain JavaScript ES modules, no build step, no runtime dependencies (keep it that way unless there is a strong reason).
- Every behaviour change gets a test in `test/`. Keep network and Cloudflare APIs out of `src/lib.js`.
- Small commits on a branch, open a PR, let CI pass, merge to `main` to deploy.
- Unknown Strava sport types are shown with spaces added to Strava's name; add known ones to `TYPE_NAMES` in `src/lib.js` plus a test.

## Owner preferences
- Peter is not a full-time developer. Give clear, step-by-step explanations; say what each command does before running it.
- Prefer simple and robust over clever. No new services or paid tools without asking.
- Toggl Track is the source of truth for his time analysis. Known data-quality issues in historical Toggl data are listed in `docs/BACKFILL.md`; do not "fix" Toggl data without explicit instruction.

## Status (see docs/ROADMAP.md)
Complete and in production since December 2026; no further development planned. The ideas in
docs/ROADMAP.md were reviewed and declined: do not propose them unless Peter asks. Expect future
work to be small fixes only.
