import test from "node:test";
import assert from "node:assert/strict";
import { deriveFinanceFeatures } from "../src/services/finance.features.js";
import { normalizeFeatureSchema } from "../src/services/feature.schema.js";
import { profilePatchSchema } from "../src/validators/profile.validators.js";
import { deriveSleepFeatures, deriveProductivityFeatures } from "../src/services/derived.features.js";
import { registerSchema, loginSchema } from "../src/validators/auth.validators.js";

const now = new Date("2026-12-10T00:00:00Z");

test("finance derivation within budget", () => {
  const f = deriveFinanceFeatures({
    now,
    expenses: [{ amount: 1000, date: "2026-12-01" }, { amount: 1000, date: "2026-12-02" }],
    finance: { monthly_income: 40000, extra_income: 10000, budget_limit: 5000, emergency_fund_target: 100000, emergency_fund_current: 40000, monthly_debt_payment: 5000 },
  });
  assert.equal(f.total_expense, 2000);
  assert.equal(f.budget_adherence_ratio, 100);
  assert.equal(f.expense_exceeding_ratio, 0);
  assert.equal(f.expense_tracking_score, 20);
  assert.equal(f.savings_ratio, 96);
  assert.equal(f.emergency_fund_score, 40);
  assert.equal(f.debt_pressure_score, 80);
});

test("over budget, missing fields, clamps", () => {
  const f = deriveFinanceFeatures({ now, expenses: [{ amount: 200, date: "2026-12-01" }], finance: { budget_limit: 100 } });
  assert.equal(f.budget_adherence_ratio, 50);
  assert.equal(f.expense_exceeding_ratio, 50);
  assert.equal(f.savings_ratio, undefined); // no income entered -> keep baseline
  const g = deriveFinanceFeatures({});
  for (const v of Object.values(g)) assert.ok(Number.isFinite(v));
});

test("normalizeFeatureSchema never yields NaN", () => {
  const n = normalizeFeatureSchema({ sleep_hours: "abc", steps_count: 5 });
  assert.equal(n.sleep_hours, 0);
  assert.equal(n.steps_count, 5);
});

test("auth validators", () => {
  assert.ok(registerSchema.safeParse({ name: "A", email: "a@b.co", password: "12345678" }).success);
  assert.ok(!registerSchema.safeParse({ name: "A", email: "bad", password: "12345678" }).success);
  assert.ok(!registerSchema.safeParse({ name: "A", email: "a@b.co", password: "short" }).success);
  assert.ok(!registerSchema.safeParse({ name: "", email: "a@b.co", password: "12345678" }).success);
  assert.ok(!loginSchema.safeParse({ email: "a@b.co" }).success);
});

test("profile patch validation", () => {
  assert.ok(profilePatchSchema.safeParse({ sleep_hours: 7.5, steps_count: 9000 }).success);
  assert.ok(!profilePatchSchema.safeParse({ steps_count: -5 }).success);
  assert.ok(!profilePatchSchema.safeParse({ steps_count: 12.5 }).success);
  assert.ok(!profilePatchSchema.safeParse({ sleep_hours: "abc" }).success);
  assert.ok(!profilePatchSchema.safeParse({ diet_ratio: 150 }).success);
  assert.deepEqual(profilePatchSchema.parse({ daily_step_goal: 9000 }), {}); // unknown keys stripped
});

test("no expenses ever logged keeps baseline expense features", () => {
  const f = deriveFinanceFeatures({ now, expenses: [], finance: { monthly_income: 40000 }, trackExpenses: false });
  assert.equal(f.total_expense, undefined);
  assert.equal(f.expense_tracking_score, undefined);
  assert.equal(f.savings_ratio, 100);
});

test("sleep derivation: duration wraps midnight, variance needs 2 logs", () => {
  const one = deriveSleepFeatures([{ sleep: "23:00", wake: "07:00" }]);
  assert.deepEqual(one, { sleep_hours: 8 });
  const two = deriveSleepFeatures([{ sleep: "23:00", wake: "07:00" }, { sleep: "01:00", wake: "07:00" }]);
  assert.equal(two.sleep_hours, 7); // (8 + 6) / 2
  assert.equal(two.sleep_time_variance, 1); // bedtimes 11h and 13h from noon -> sd 1
  assert.deepEqual(deriveSleepFeatures([]), {});
  assert.deepEqual(deriveSleepFeatures([{ sleep: "bad", wake: "07:00" }]), {});
});

test("productivity derivation", () => {
  const f = deriveProductivityFeatures([
    { priority: "High", done: true }, { priority: "High", done: false },
    { priority: "Low", done: true }, { priority: "Medium", done: true },
  ]);
  assert.deepEqual(f, { tasks_assigned: 4, tasks_completed: 3, task_completion_ratio: 75, priority_task_completion_ratio: 50 });
  assert.equal(deriveProductivityFeatures([{ priority: "Low", done: true }]).priority_task_completion_ratio, 100);
  assert.deepEqual(deriveProductivityFeatures([]), {});
});
