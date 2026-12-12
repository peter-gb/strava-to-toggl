import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";
import { sync } from "../src/sync.js";

class FakeKV {
  constructor() { this.m = new Map(); }
  async get(k, type) { const v = this.m.get(k); return v === undefined ? null : type === "json" ? JSON.parse(v) : v; }
  async put(k, v) { this.m.set(k, v); }
}

const makeEnv = () => ({
  STATE: new FakeKV(),
  WEBHOOK_PATH: "secretpath",
  STRAVA_VERIFY_TOKEN: "vt",
  STRAVA_ATHLETE_ID: "123",
  STRAVA_CLIENT_ID: "cid",
  STRAVA_CLIENT_SECRET: "cs",
  STRAVA_REFRESH_TOKEN: "rt0",
  TOGGL_API_TOKEN: "tt",
  TOGGL_WORKSPACE_ID: "111",
  TOGGL_PROJECT_ID: "222",
});

const realFetch = globalThis.fetch;
let calls;
let togglExisting;
beforeEach(() => {
  calls = [];
  togglExisting = [];
  globalThis.fetch = async (url, opts = {}) => {
    const u = String(url);
    calls.push({ url: u, opts });
    if (u.includes("/oauth/token"))
      return Response.json({ access_token: "at", refresh_token: "rt1", expires_at: Math.floor(Date.now() / 1000) + 3600 });
    if (u.includes("strava.com/api/v3/activities"))
      return Response.json({ sport_type: "Ride", start_date: "2026-11-04T11:39:24Z", elapsed_time: 1330 });
    if (u.includes("/me/time_entries")) return Response.json(togglExisting);
    if (u.includes("/time_entries") && opts.method === "POST") return Response.json({ id: 1 });
    throw new Error("unexpected fetch " + u);
  };
});
// restore after the file's tests
import { after } from "node:test";
after(() => { globalThis.fetch = realFetch; });

const ctx = () => { const p = []; return { waitUntil: (x) => p.push(x), done: () => Promise.all(p) }; };

test("wrong path -> 404", async () => {
  const r = await worker.fetch(new Request("https://x/other"), makeEnv(), ctx());
  assert.equal(r.status, 404);
});

test("handshake echoes hub.challenge", async () => {
  const r = await worker.fetch(
    new Request("https://x/secretpath?hub.mode=subscribe&hub.verify_token=vt&hub.challenge=abc"), makeEnv(), ctx());
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { "hub.challenge": "abc" });
});

test("handshake with wrong token -> 403", async () => {
  const r = await worker.fetch(
    new Request("https://x/secretpath?hub.mode=subscribe&hub.verify_token=nope&hub.challenge=abc"), makeEnv(), ctx());
  assert.equal(r.status, 403);
});

test("POST create event acks immediately and creates a Toggl entry", async () => {
  const env = makeEnv(); const c = ctx();
  const r = await worker.fetch(new Request("https://x/secretpath", { method: "POST",
    body: JSON.stringify({ object_type: "activity", aspect_type: "create", object_id: 9, owner_id: 123 }) }), env, c);
  assert.equal(r.status, 200);
  await c.done();
  const post = calls.find((x) => x.opts.method === "POST" && x.url.includes("/time_entries"));
  assert.ok(post, "expected a Toggl POST");
  const body = JSON.parse(post.opts.body);
  assert.equal(body.description, "Ride");
  assert.equal(body.project_id, 222);
  assert.equal(body.start, "2026-11-04T11:39:24Z");
  assert.equal(body.stop, "2026-11-04T12:01:34Z");
  assert.equal(body.duration, 1330);
  // rotated refresh token is persisted
  assert.equal((await env.STATE.get("strava_token", "json")).refresh_token, "rt1");
});

test("ignored events make no network calls", async () => {
  const c = ctx();
  const r = await worker.fetch(new Request("https://x/secretpath", { method: "POST",
    body: JSON.stringify({ object_type: "activity", aspect_type: "update", object_id: 9, owner_id: 123, updates: { title: "x" } }) }), makeEnv(), c);
  assert.equal(r.status, 200);
  await c.done();
  assert.equal(calls.length, 0);
});

test("sync skips when identical entry already exists", async () => {
  togglExisting = [{ description: "Ride", start: "2026-11-04T11:39:24+00:00" }];
  const result = await sync(9, makeEnv());
  assert.equal(result, "skipped");
  assert.equal(calls.some((x) => x.opts.method === "POST" && x.url.includes("/time_entries")), false);
});

test("sync still creates when existing entry has a different description (type-change duplicate)", async () => {
  togglExisting = [{ description: "Walk", start: "2026-11-04T11:39:24+00:00" }];
  assert.equal(await sync(9, makeEnv()), "created");
});
