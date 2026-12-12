// Strava API access. The refresh token rotates, so the latest one is kept in KV (binding: STATE).

export async function stravaToken(env) {
  const saved = await env.STATE.get("strava_token", "json");
  const now = Math.floor(Date.now() / 1000);
  if (saved && saved.expires_at - 300 > now) return saved.access_token;

  const res = await fetch("https://www.strava.com/oauth/token", {
    method: "POST",
    body: new URLSearchParams({
      client_id: env.STRAVA_CLIENT_ID,
      client_secret: env.STRAVA_CLIENT_SECRET,
      grant_type: "refresh_token",
      // Latest token from KV wins; the STRAVA_REFRESH_TOKEN secret is only the starting value.
      refresh_token: saved?.refresh_token ?? env.STRAVA_REFRESH_TOKEN,
    }),
  });
  if (!res.ok) throw new Error(`Strava token refresh failed (${res.status})`);
  const t = await res.json();
  await env.STATE.put(
    "strava_token",
    JSON.stringify({
      access_token: t.access_token,
      refresh_token: t.refresh_token,
      expires_at: t.expires_at,
    })
  );
  return t.access_token;
}

export async function getActivity(activityId, env) {
  const token = await stravaToken(env);
  const res = await fetch(`https://www.strava.com/api/v3/activities/${activityId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`Strava activity fetch failed (${res.status})`);
  return res.json();
}
