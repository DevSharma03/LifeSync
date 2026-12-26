import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import mongoose from "mongoose";
import { setup } from "./helpers.js";

const skip = process.env.SKIP_DB_TESTS ? "SKIP_DB_TESTS set" : false;
let ctx, token;

before(async () => {
  if (skip) return;
  ctx = await setup();
}, { timeout: 180000 });
after(async () => { if (ctx) await ctx.stop(); });

const auth = () => ({ Authorization: `Bearer ${token}` });

test("health", { skip }, async () => {
  const r = await request(ctx.app).get("/health");
  assert.equal(r.status, 200);
  assert.equal(r.body.db, true);
  const spec = await request(ctx.app).get("/openapi.yaml");
  assert.equal(spec.status, 200);
  assert.match(spec.text, /openapi: 3\.0\.3/);
});

test("register/login validation", { skip }, async () => {
  let r = await request(ctx.app).post("/api/auth/register").send({ name: "T", email: "nope", password: "12345678" });
  assert.equal(r.status, 400);
  r = await request(ctx.app).post("/api/auth/register").send({ name: "T", email: "t@x.io", password: "short" });
  assert.equal(r.status, 400);
  r = await request(ctx.app).post("/api/auth/register").send({ name: "T", email: "t@x.io", password: "password123" });
  assert.equal(r.status, 201);
  token = r.body.token;
  r = await request(ctx.app).post("/api/auth/login").send({ email: "t@x.io", password: "wrongpass1" });
  assert.equal(r.status, 400);
  r = await request(ctx.app).post("/api/auth/login").send({ email: "t@x.io", password: "password123" });
  assert.equal(r.status, 200);
});

test("protect 401", { skip }, async () => {
  assert.equal((await request(ctx.app).get("/api/tracker/sleep")).status, 401);
  assert.equal((await request(ctx.app).get("/api/tracker/sleep").set("Authorization", "Bearer junk")).status, 401);
  const jwt = (await import("jsonwebtoken")).default;
  const ghost = jwt.sign({ id: new mongoose.Types.ObjectId().toString() }, process.env.JWT_SECRET);
  assert.equal((await request(ctx.app).get("/api/tracker/sleep").set("Authorization", `Bearer ${ghost}`)).status, 401);
});

test("tracker put/get", { skip }, async () => {
  let r = await request(ctx.app).get("/api/tracker/sleep").set(auth());
  assert.deepEqual(r.body.data, null);
  r = await request(ctx.app).put("/api/tracker/sleep").set(auth()).send({ data: { logs: [1, 2] } });
  assert.equal(r.status, 200);
  r = await request(ctx.app).get("/api/tracker/sleep").set(auth());
  assert.deepEqual(r.body.data, { logs: [1, 2] });
  assert.equal((await request(ctx.app).get("/api/tracker/bogus").set(auth())).status, 400);
  const big = await request(ctx.app).put("/api/tracker/journal").set(auth()).send({ data: "x".repeat(210 * 1024) });
  assert.equal(big.status, 413);
});

test("expenses create/list/delete + scores", { skip }, async () => {
  let r = await request(ctx.app).post("/api/finance/expenses").set(auth()).send({ amount: 50, category: "Food" });
  assert.equal(r.status, 201);
  assert.equal(r.body.scores, null); // no profile yet
  assert.equal((await request(ctx.app).post("/api/finance/expenses").set(auth()).send({ amount: -1, category: "Food" })).status, 400);
  const id = r.body.expense.id;

  const { default: Profile } = await import("../src/models/LifeSyncProfile.js");
  const me = await request(ctx.app).post("/api/auth/login").send({ email: "t@x.io", password: "password123" });
  await Profile.create({ userId: me.body.user.id, features: { sleep_hours: 7 } });

  r = await request(ctx.app).post("/api/finance/expenses").set(auth()).send({ title: "x", amount: 25, category: "Fun" });
  assert.equal(r.body.scores.life_score, 69);
  const prof = await Profile.findOne({ userId: me.body.user.id });
  assert.equal(prof.features.total_expense, 75);
  assert.ok(ctx.ml.calls.includes("/predict-scores"));

  r = await request(ctx.app).get("/api/finance/expenses").set(auth());
  assert.equal(r.body.expenses.length, 2);
  r = await request(ctx.app).delete(`/api/finance/expenses/${id}`).set(auth());
  assert.equal(r.body.success, true);
  assert.equal((await request(ctx.app).delete(`/api/finance/expenses/${id}`).set(auth())).status, 404);
});


test("score history records snapshots and reports delta", { skip }, async () => {
  let r = await request(ctx.app).get("/api/lifesync/history").set(auth());
  assert.equal(r.status, 200);
  // the expense test above already rescored once today -> exactly one snapshot for today
  assert.equal(r.body.points.length >= 1, true);
  assert.equal(r.body.points.at(-1).life_score, 69);
  assert.equal((await request(ctx.app).get("/api/lifesync/history")).status, 401);

  // two distinct days -> delta of latest vs previous
  const { default: Snap } = await import("../src/models/ScoreSnapshot.js");
  const me = await request(ctx.app).post("/api/auth/login").send({ email: "t@x.io", password: "password123" });
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  await Snap.create({ userId: me.body.user.id, day: yesterday, scores: { life_score: 60, health_score: 70 } });
  r = await request(ctx.app).get("/api/lifesync/history?days=7").set(auth());
  assert.equal(r.body.points.length, 2);
  assert.equal(r.body.delta.life_score, 9);
  assert.equal(r.body.delta.health_score, 0);
  assert.equal(r.body.streak, 2); // today + yesterday
});

test("explain returns drivers from the ML service; 404 without a profile", { skip }, async () => {
  let r = await request(ctx.app).get("/api/lifesync/explain").set(auth());
  assert.equal(r.status, 200);
  assert.ok(r.body.drivers);
  assert.equal((await request(ctx.app).get("/api/lifesync/explain")).status, 401);
  const fresh = await request(ctx.app).post("/api/auth/register").send({ name: "N", email: "noprof@x.io", password: "password123" });
  r = await request(ctx.app).get("/api/lifesync/explain").set({ Authorization: `Bearer ${fresh.body.token}` });
  assert.equal(r.status, 404);
  const { wipeUser } = await import("../src/services/account.service.js");
  await wipeUser(fresh.body.user.id);
});

test("demo account is seeded, usable, and purgeable", { skip }, async () => {
  const r = await request(ctx.app).post("/api/auth/demo");
  assert.equal(r.status, 201);
  assert.equal(r.body.user.isDemo, true);
  const h = { Authorization: `Bearer ${r.body.token}` };
  assert.ok((await request(ctx.app).get("/api/lifesync/dashboard").set(h)).body.scores);
  const hist = await request(ctx.app).get("/api/lifesync/history").set(h);
  assert.ok(hist.body.points.length >= 7);
  assert.ok(hist.body.streak >= 7);
  const exp = await request(ctx.app).get("/api/finance/expenses").set(h);
  assert.ok(exp.body.expenses.length >= 5);
  // old demos are purged, fresh ones kept
  const { default: User } = await import("../src/models/user.model.js");
  const { purgeOldDemos } = await import("../src/services/account.service.js");
  assert.equal(await purgeOldDemos(24), 0);
  // createdAt is immutable in mongoose, so age the row through the raw collection
  await User.collection.updateOne({ _id: new mongoose.Types.ObjectId(r.body.user.id) }, { $set: { createdAt: new Date(Date.now() - 48 * 3600e3) } });
  assert.equal(await purgeOldDemos(24), 1);
  assert.equal((await request(ctx.app).get("/api/users/me").set(h)).status, 401);
});

test("retaking the questionnaire keeps tracked finance data", { skip }, async () => {
  await request(ctx.app).put("/api/tracker/finance").set(auth()).send({ data: { monthly_income: 50000, budget_limit: 30000 } });
  let r = await request(ctx.app).post("/api/lifesync/infer-profile").set(auth()).send({});
  assert.equal(r.status, 200);
  r = await request(ctx.app).get("/api/lifesync/profile").set(auth());
  assert.equal(r.body.features.budget_limit, 30000);
});

test("ML service down gives a clear 503, not a bare 500", { skip }, async () => {
  const real = process.env.ML_URL;
  process.env.ML_URL = "http://127.0.0.1:1"; // nothing listens here
  try {
    let r = await request(ctx.app).post("/api/lifesync/update-profile-partial").set(auth()).send({ steps_count: 5000 });
    assert.equal(r.status, 503);
    assert.match(r.body.message, /scoring service/i);
    r = await request(ctx.app).post("/api/lifesync/infer-profile").set(auth()).send({});
    assert.equal(r.status, 503);
  } finally {
    process.env.ML_URL = real;
  }
});

test("export returns own data only", { skip }, async () => {
  const r = await request(ctx.app).get("/api/users/export").set(auth());
  assert.equal(r.status, 200);
  assert.equal(r.body.user.email, "t@x.io");
  assert.ok(Array.isArray(r.body.expenses));
  assert.ok(r.body.scoreHistory.length >= 1);
  assert.equal(JSON.stringify(r.body).includes("password"), false);
  assert.equal((await request(ctx.app).get("/api/users/export")).status, 401);
});

test("delete account needs the right password and wipes data", { skip }, async () => {
  let r = await request(ctx.app).delete("/api/users/me").set(auth()).send({});
  assert.equal(r.status, 400);
  r = await request(ctx.app).delete("/api/users/me").set(auth()).send({ password: "wrongpass1" });
  assert.equal(r.status, 400);
  r = await request(ctx.app).delete("/api/users/me").set(auth()).send({ password: "password123" });
  assert.equal(r.status, 200);
  assert.equal((await request(ctx.app).get("/api/users/me").set(auth())).status, 401);
  const login = await request(ctx.app).post("/api/auth/login").send({ email: "t@x.io", password: "password123" });
  assert.equal(login.status, 400);
  const { default: Snap } = await import("../src/models/ScoreSnapshot.js");
  assert.equal(await Snap.countDocuments({}), 0);
});
