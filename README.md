# Strava → Toggl Track sync

Every time I record an activity on Strava, a matching time entry appears in Toggl Track within
seconds, with no manual logging. It runs as a single, free Cloudflare Worker and needs nothing
running on my own machine.

**Status:** complete and running in production (December 2026). No further development is planned;
see [docs/ROADMAP.md](docs/ROADMAP.md) for ideas that were considered and set aside.

---

## What it does

| On Strava | In Toggl Track |
|---|---|
| New activity saved | One new entry |
| Activity **type** changed (e.g. Ride → Virtual Ride) | A second entry with the new type (intentional; the original stays) |
| Title, description or privacy edited | Nothing |
| Start time or duration edited | Nothing (Strava does not report these changes) |
| Activity deleted | Nothing |

Each Toggl entry looks like this:

| Field | Value |
|---|---|
| Project | **Fitness** |
| Description | Activity type, readable: `Ride`, `Virtual Ride`, `E-Bike Ride`, `Run`, `Hike`, `Weight Training`, `HIIT`, … |
| Start | Strava start time (UTC; Toggl shows it in your local time) |
| Duration | Strava **elapsed** time (not moving time) |
| Billable | No |

Duplicates are prevented: if an entry with the same start time and description already exists, no new
one is created. This matters because Strava sometimes sends the same event more than once.

## How it works

```
 Strava ──webhook──▶ Cloudflare Worker ──"give me activity X"──▶ Strava API
 (only an ID)            │
                         ├──check for duplicate / create entry──▶ Toggl Track API
                         └──read/save latest Strava token──────▶ Cloudflare KV (STATE)
```

1. Strava calls the Worker's secret URL with just an activity ID.
2. The Worker replies "OK" immediately (Strava requires an answer within 2 seconds), then carries on
   in the background.
3. It checks the event is for my athlete account and is a new activity or a type change.
4. It fetches the full activity from Strava with my own token (webhook calls themselves are not
   trusted).
5. It looks for an identical entry in Toggl and creates one if none exists.

Strava access tokens expire and the refresh token changes each time it is used, so the newest one is
stored in Cloudflare KV. That is why the sync keeps working indefinitely without re-authorising.

## Where things live

| What | Where |
|---|---|
| Code | This repository (`main` = what is live) |
| Running Worker | Cloudflare dashboard → Workers & Pages → `strava-toggl` |
| Secrets (API tokens, IDs) | Cloudflare → `strava-toggl` → Settings → Variables and Secrets. **Never in this repo.** |
| Stored Strava token | Cloudflare KV namespace `strava-toggl-state` |
| Logs | Cloudflare → `strava-toggl` → Logs, or `npm run tail` |
| Deploy history / rollback | Cloudflare → `strava-toggl` → Deployments |
| Webhook subscription | Strava API (one subscription pointing at the Worker) |

## If something goes wrong

**An activity didn't appear in Toggl**
1. Wait a minute and refresh Toggl.
2. Look at the logs (Cloudflare → `strava-toggl` → Logs) around the time the activity was saved.
3. If it is a one-off, add the entry in Toggl by hand.

**Nothing syncs any more**
- Check the logs for errors from Strava (401 = token problem) or Toggl (403 = token problem,
  402/429 = rate limit).
- If a recent deploy caused it: Cloudflare → `strava-toggl` → Deployments → roll back to the
  previous version.
- Rebuilding from scratch (new webhook, new tokens): follow [docs/SETUP.md](docs/SETUP.md).

## Making a change

You only need this if something has to change. Requires [Node.js](https://nodejs.org) 20 or newer.

```bash
npm ci          # install tools (first time only)
npm test        # run the tests (no network, no real accounts touched)
```

The workflow is:

1. Create a branch, make the change, add or update a test in `test/`.
2. Push the branch and open a pull request. GitHub Actions runs the tests and a dry-run build.
3. When the **test** check is green, merge. `main` is protected, so merging is the only way in.
4. Merging to `main` deploys to Cloudflare automatically (Actions tab → **Deploy**).

To run the Worker locally: `cp .dev.vars.example .dev.vars`, fill in values (never commit this file),
then `npm run dev`.

### Code layout

| File | Purpose |
|---|---|
| `src/index.js` | Entry point: Strava handshake (GET) and event receiver (POST) |
| `src/sync.js` | Fetch activity → build entry → skip if duplicate → create |
| `src/lib.js` | Pure helpers (which events to sync, entry format, type names) |
| `src/strava.js` | Token refresh and activity fetch |
| `src/toggl.js` | Duplicate check and entry creation (Toggl API v9) |
| `test/` | Unit tests (Node's built-in test runner) |
| `.github/workflows/` | `ci.yml` (tests on PRs), `deploy.yml` (deploy on merge to `main`) |
| `archive/` | Earlier Python polling prototype, kept for reference only |

New Strava sport types work automatically (`TrailRun` becomes `Trail Run`). To give one a custom name,
add it to `TYPE_NAMES` in `src/lib.js` with a test.

## Limits

- Start-time and duration edits on Strava are not synced (Strava sends no event for them).
- Deletes are not synced.
- Toggl's free plan allows about 30 API requests per hour; each activity uses 2.

## Documentation

- [docs/PROJECT_SUMMARY.md](docs/PROJECT_SUMMARY.md): background, what was built and why
- [docs/SETUP.md](docs/SETUP.md): rebuild everything from scratch (disaster recovery)
- [docs/BACKFILL.md](docs/BACKFILL.md): how historical activities were imported, and known issues in old Toggl data
- [docs/MIGRATION.md](docs/MIGRATION.md): one-off move from dashboard editing to GitHub deploys (done December 2026)
- [docs/ROADMAP.md](docs/ROADMAP.md): ideas considered and set aside
- [CLAUDE.md](CLAUDE.md): instructions for the Claude Code assistant

## License

MIT, see [LICENSE](LICENSE).
