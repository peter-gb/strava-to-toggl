// Pure helpers: no network, no Cloudflare APIs. Easy to unit test.

export const TYPE_NAMES = {
  Ride: "Ride",
  VirtualRide: "Virtual Ride",
  EBikeRide: "E-Bike Ride",
  MountainBikeRide: "Mountain Bike Ride",
  GravelRide: "Gravel Ride",
  Run: "Run",
  TrailRun: "Trail Run",
  VirtualRun: "Virtual Run",
  Walk: "Walk",
  Hike: "Hike",
  WeightTraining: "Weight Training",
  HighIntensityIntervalTraining: "HIIT",
  Workout: "Workout",
  RockClimbing: "Rock Climbing",
  Swim: "Swim",
  Yoga: "Yoga",
};

// Strava sport type -> Toggl description. Unknown types get spaces added ("StandUpPaddling" -> "Stand Up Paddling").
export const prettyType = (t) => TYPE_NAMES[t] ?? String(t).replace(/([a-z])([A-Z])/g, "$1 $2");

// Date -> RFC3339 without milliseconds.
export const iso = (d) => d.toISOString().replace(".000Z", "Z");

export const togglAuth = (apiToken) => "Basic " + btoa(`${apiToken}:api_token`);

// Which Strava webhook events should trigger a sync?
//  - only activities belonging to our athlete
//  - "create" events
//  - "update" events that include a type change (title/privacy-only updates are ignored)
export function shouldSync(event, env) {
  if (event.object_type !== "activity") return false;
  if (String(event.owner_id) !== String(env.STRAVA_ATHLETE_ID)) return false;
  if (event.aspect_type === "create") return true;
  return Boolean(event.aspect_type === "update" && event.updates && "type" in event.updates);
}

// Strava activity (API v3 shape) -> the data we need for a Toggl entry.
// start_date is UTC; elapsed_time is in seconds (includes stops).
export function buildEntry(activity) {
  const description = prettyType(activity.sport_type || activity.type);
  const start = new Date(activity.start_date);
  const seconds = activity.elapsed_time;
  const stop = new Date(start.getTime() + seconds * 1000);
  return { description, start, stop, seconds };
}
