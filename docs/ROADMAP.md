# Roadmap

**Status: complete (December 2026).** The sync does what it was built for and is running in
production. No further development is planned.

## Considered and out of scope
These ideas were reviewed on 2026-12-12 and deliberately **not** pursued. They are kept here so the
reasoning is not lost; none of them is a missing feature or a known bug.

| Idea | Why it is out of scope |
|---|---|
| Tag type-change duplicates with `strava-edit` | Not needed; type changes are rare and easy to spot. |
| Failure alerts (email/ntfy) | Toggl is checked often enough that a gap would be noticed. Cloudflare logs stay on (`npm run tail`). |
| Daily reconcile job for missed webhooks | Not needed in practice; a missed activity can be added by hand. |
| Retry with backoff on Toggl 429/402 | 2 requests per activity is far below the ~30/hour free-plan limit. |
| Detect start/duration edits (snapshot compare) | Such edits are too infrequent to justify the extra complexity. |
| Sync Strava deletes to Toggl | Toggl is the source of truth; deleting entries automatically is undesirable. |
| Staging Worker + Toggl test project | Only useful for ongoing development, which is not planned. |

If one of these becomes necessary later, treat it as a new piece of work: branch, change + test,
pull request, merge to `main` (see [README](../README.md#making-a-change)).
