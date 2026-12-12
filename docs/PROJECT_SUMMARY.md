# Project summary

## Purpose
Peter uses Toggl Track for time analysis and wants exercise to appear there automatically, without manual entry. Strava is where activities are recorded, so a new Strava activity should become a Toggl entry within seconds.

## What was achieved
1. **Historical backfill** (Aug to Nov 2026): Strava activities exported as Toggl Track CSV imports in two-week batches (see BACKFILL.md). A six-month audit found nothing missing in Toggl; duplicates and errors in Toggl are listed for Peter to clean up later (his choice, for time analysis only).
2. **Live sync**: a Cloudflare Worker receives Strava webhooks and creates Toggl entries. Confirmed working end to end.
3. **Productionised repo** (December 2026): modular code, 16 unit tests, CI, auto deploy from GitHub, protected `main` branch, CLAUDE.md (this repo).

The project is complete; no further development is planned (see ROADMAP.md).

## Behaviour
| Strava event | Result |
|---|---|
| New activity | One Toggl entry |
| Type changed | A second entry with the new type (intentional duplicate) |
| Title / privacy edit | Ignored |
| Start time / duration edit | Not detectable (Strava sends no event) |
| Delete | Ignored |

Entry: description = activity type, project = Fitness, start = Strava `start_date` (UTC), duration = `elapsed_time`, not billable.

## What is in production
- Cloudflare Worker `strava-toggl` (free plan), KV namespace `strava-toggl-state` bound as `STATE`.
- Secrets (names only): `STRAVA_CLIENT_ID`, `STRAVA_CLIENT_SECRET`, `STRAVA_REFRESH_TOKEN`, `STRAVA_ATHLETE_ID`, `STRAVA_VERIFY_TOKEN`, `WEBHOOK_PATH`, `TOGGL_API_TOKEN`, `TOGGL_WORKSPACE_ID`, `TOGGL_PROJECT_ID`.
- One Strava webhook subscription pointing at `https://strava-toggl.<subdomain>.workers.dev/<WEBHOOK_PATH>`.
- Code is deployed from this repo: merging a pull request into `main` runs the tests and deploys via GitHub Actions. The earlier single-file version edited in the Cloudflare dashboard has been replaced (same behaviour, split into modules).

## Why it was moved to GitHub, and what remains
Originally the code only existed in the Cloudflare dashboard editor: no history, no tests, no rollback.
That is now resolved (version history in git, tests in CI, rollback via Cloudflare Deployments or a revert PR).

Accepted as-is (see ROADMAP.md for the reasoning):
- No alerting if a sync fails; Worker logs only. Toggl is checked often enough to notice gaps.
- Missed webhooks are not recovered automatically; add the entry by hand.
- Toggl free plan limit of ~30 requests/hour; 2 requests per event is well within it.

## Known limitations
- Edits to start time or duration are not synced.
- Deletes are not synced.
- Historical Toggl data has duplicates/timezone offsets (UK activities +1h in CSVs).
