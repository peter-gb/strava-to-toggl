// Toggl Track API v9 access. Free plan allows ~30 requests/hour: keep calls per event low (currently 2).
import { iso, togglAuth } from "./lib.js";

const BASE = "https://api.track.toggl.com/api/v9";

// True if an entry with the same start (within 1s) and same description already exists.
// This makes retried / repeated Strava events harmless. A type change has a different
// description, so the intentional "edit" duplicate is not blocked.
export async function entryExists(entry, env) {
  const url =
    `${BASE}/me/time_entries` +
    `?start_date=${encodeURIComponent(iso(new Date(entry.start.getTime() - 60000)))}` +
    `&end_date=${encodeURIComponent(iso(new Date(entry.start.getTime() + 60000)))}`;
  const res = await fetch(url, { headers: { Authorization: togglAuth(env.TOGGL_API_TOKEN) } });
  if (!res.ok) {
    console.error(`Toggl duplicate check failed (${res.status}), continuing`);
    return false;
  }
  const existing = (await res.json()) || [];
  return existing.some(
    (e) => e.description === entry.description && Math.abs(new Date(e.start) - entry.start) < 1000
  );
}

export async function createEntry(entry, env) {
  const res = await fetch(`${BASE}/workspaces/${env.TOGGL_WORKSPACE_ID}/time_entries`, {
    method: "POST",
    headers: {
      Authorization: togglAuth(env.TOGGL_API_TOKEN),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      created_with: "strava-sync",
      workspace_id: Number(env.TOGGL_WORKSPACE_ID),
      project_id: Number(env.TOGGL_PROJECT_ID),
      description: entry.description,
      start: iso(entry.start),
      stop: iso(entry.stop),
      duration: entry.seconds,
      billable: false,
    }),
  });
  if (!res.ok) throw new Error(`Toggl create failed (${res.status}): ${await res.text()}`);
}
