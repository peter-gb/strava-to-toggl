# strava-toggl-sync

A small Cloudflare Worker that logs a Toggl Track time entry (project **Fitness**) every time a new activity appears on Strava. Runs free, nothing needs to be running on your own machine.

```
Strava --webhook--> Cloudflare Worker --fetch activity--> Strava API
                         |
                         +--check duplicate / create entry--> Toggl Track API
                         +--token state--> Cloudflare KV
```

## Quick start (developers)
```bash
npm ci
npm test
cp .dev.vars.example .dev.vars   # fill in locally, never commit
npm run dev
```

## Docs
- [docs/PROJECT_SUMMARY.md](docs/PROJECT_SUMMARY.md): purpose, what was achieved, what is in production
- [docs/MIGRATION.md](docs/MIGRATION.md): move from dashboard-managed to GitHub-managed deploys (do this first)
- [docs/SETUP.md](docs/SETUP.md): from-scratch setup runbook (disaster recovery)
- [docs/BACKFILL.md](docs/BACKFILL.md): historical CSV import notes
- [docs/ROADMAP.md](docs/ROADMAP.md): planned improvements
- [CLAUDE.md](CLAUDE.md): instructions that Claude Code reads automatically

## Workflow
Branch -> change + test -> pull request (CI runs) -> merge to `main` -> auto deploy.
