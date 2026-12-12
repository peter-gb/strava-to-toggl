// Orchestration: Strava activity id -> Toggl entry (unless an identical one exists).
import { buildEntry } from "./lib.js";
import { getActivity } from "./strava.js";
import { entryExists, createEntry } from "./toggl.js";

export async function sync(activityId, env) {
  const activity = await getActivity(activityId, env);
  const entry = buildEntry(activity);
  if (await entryExists(entry, env)) return "skipped";
  await createEntry(entry, env);
  return "created";
}
