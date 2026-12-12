import { test } from "node:test";
import assert from "node:assert/strict";
import { prettyType, iso, shouldSync, buildEntry } from "../src/lib.js";

const env = { STRAVA_ATHLETE_ID: "123" };

test("prettyType maps known Strava types", () => {
  assert.equal(prettyType("VirtualRide"), "Virtual Ride");
  assert.equal(prettyType("EBikeRide"), "E-Bike Ride");
  assert.equal(prettyType("HighIntensityIntervalTraining"), "HIIT");
});

test("prettyType adds spaces to unknown types", () => {
  assert.equal(prettyType("StandUpPaddling"), "Stand Up Paddling");
});

test("iso strips milliseconds", () => {
  assert.equal(iso(new Date("2026-11-04T11:39:24.000Z")), "2026-11-04T11:39:24Z");
});

test("shouldSync: new activity for our athlete", () => {
  assert.equal(shouldSync({ object_type: "activity", aspect_type: "create", owner_id: 123 }, env), true);
});

test("shouldSync: type change", () => {
  const e = { object_type: "activity", aspect_type: "update", owner_id: 123, updates: { type: "Run" } };
  assert.equal(shouldSync(e, env), true);
});

test("shouldSync ignores title-only and privacy-only updates", () => {
  const base = { object_type: "activity", aspect_type: "update", owner_id: 123 };
  assert.equal(shouldSync({ ...base, updates: { title: "New" } }, env), false);
  assert.equal(shouldSync({ ...base, updates: { private: "true" } }, env), false);
});

test("shouldSync ignores deletes, athlete events and other athletes", () => {
  assert.equal(shouldSync({ object_type: "activity", aspect_type: "delete", owner_id: 123 }, env), false);
  assert.equal(shouldSync({ object_type: "athlete", aspect_type: "update", owner_id: 123 }, env), false);
  assert.equal(shouldSync({ object_type: "activity", aspect_type: "create", owner_id: 999 }, env), false);
});

test("buildEntry uses UTC start and elapsed time", () => {
  const e = buildEntry({ sport_type: "Ride", start_date: "2026-11-04T11:39:24Z", elapsed_time: 1330, moving_time: 1050 });
  assert.equal(e.description, "Ride");
  assert.equal(iso(e.start), "2026-11-04T11:39:24Z");
  assert.equal(iso(e.stop), "2026-11-04T12:01:34Z");
  assert.equal(e.seconds, 1330);
});

test("buildEntry falls back to legacy type when sport_type missing", () => {
  const e = buildEntry({ type: "Run", start_date: "2026-11-04T11:39:24Z", elapsed_time: 60 });
  assert.equal(e.description, "Run");
});
