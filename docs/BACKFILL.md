# Historical backfill notes

CSV format for Toggl Track import: `Email,Duration,Start Time,Start Date,Description,Project`
- Description = activity type, Project = Fitness, Duration = elapsed time (HH:MM:SS).
- Start Time / Start Date used Strava local time converted to Berlin wall-clock (UK activities +1h).
- Imported in two-week batches. Entries over 24h (forgotten timers, e.g. Weight Training 21 Sep to 4 Oct) were split into a separate `_over24h` file for manual review.
- Audit (6 months): nothing missing in Toggl; duplicates and errors exist and are left for Peter to clean up.
- The live Worker uses UTC start times, which Toggl displays in the account timezone, so backfilled and live entries should line up.
