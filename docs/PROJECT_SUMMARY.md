# Project summary

## Purpose
Peter uses Toggl Track for time analysis and wants exercise to appear there automatically, without manual entry. Strava is where activities are recorded, so a new Strava activity should become a Toggl entry within seconds.

## What was achieved
1. **Historical backfill** (Aug to Nov 2026): Strava activities exported as Toggl Track CSV imports in two-week batches (see BACKFILL.md). A six-month audit found nothing missing in Toggl; duplicates and errors in Toggl are listed for Peter to clean up later (his choice, for time analysis only).
2. **Live sync**: a Cloudflare Worker receives Strava webhooks and creates Toggl entries. Confirmed working end to end.
3. **Productionised repo**: modular code, 16 unit tests, CI, auto deploy, CLAUDE.md (this repo).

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
- Code deployed so far from the Cloudflare dashboard (single-file version). This repo contains the same logic split into modules.

## Why it was considered fragile
- Code only existed in a dashboard editor: no history, no tests, no rollback.
- No alerting if a sync fails (only Worker logs).
- Missed webhooks are never recovered.
- Toggl free plan limit of 30 requests/hour; 2 requests per event.

## Known limitations
- Edits to start time or duration are not synced.
- Deletes are not synced.
- Historical Toggl data has duplicates/timezone offsets (UK activities +1h in CSVs).
