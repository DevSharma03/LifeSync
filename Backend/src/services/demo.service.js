import axios from "axios";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import User from "../models/user.model.js";
import LifeSyncProfile from "../models/LifeSyncProfile.js";
import TrackerData from "../models/TrackerData.js";
import Expense from "../models/Expense.js";
import ScoreSnapshot from "../models/ScoreSnapshot.js";
import { mlUrl, computeScoresFromFeatures } from "./score.service.js";
import { normalizeFeatureSchema } from "./feature.schema.js";
import { refreshFinanceFeatures } from "./finance.features.js";
import { applyDerivedFeatures, deriveSleepFeatures, deriveProductivityFeatures } from "./derived.features.js";
import { purgeOldDemos } from "./account.service.js";

const ANSWERS = {
  sleep_quality: 70, physical_activity_consistency: 40, diet_quality: 70, daily_energy_level: 70, sedentary_level: 70,
  stress_level: 40, anxiety_level: 40, mood_stability: 70, mindfulness_habit: 40, social_support: 70,
  focus_ability: 70, task_completion_reliability: 70, distraction_level: 40, financial_discipline: 70, financial_stress: 40,
};

const dayStr = (offset) => new Date(Date.now() - offset * 86400000).toISOString().slice(0, 10);

/** Throws if the ML service is unreachable: a demo without scores is useless. */
export async function createDemoUser() {
  await purgeOldDemos().catch((e) => console.error("demo purge failed:", e.message));

  const { data } = await axios.post(`${mlUrl()}/infer-profile`, ANSWERS, { timeout: 10000 });
  const features = normalizeFeatureSchema(data.generated_features);
  const scores = await computeScoresFromFeatures(features);

  const id = crypto.randomBytes(6).toString("hex");
  const password = crypto.randomBytes(16).toString("hex"); // never shown: demo users only get a token
  const user = await User.create({
    name: "Demo User",
    email: `demo-${id}@demo.lifesync.invalid`,
    password: await bcrypt.hash(password, 4),
    isDemo: true,
  });
  const userId = user._id;

  await LifeSyncProfile.create({ userId, features, scores });

  const today = new Date().toISOString().slice(0, 10);
  const month = today.slice(0, 7);
  const dom = Math.max(1, new Date().getUTCDate());
  const spend = [["Rent", 12000, "Rent"], ["Groceries", 3200, "Groceries"], ["Bus pass", 900, "Travel"], ["Electricity", 1800, "Utilities"], ["Dinner out", 1400, "Food"], ["Gym", 1500, "Health"]];
  await Expense.insertMany(spend.map(([title, amount, category], i) => ({
    userId, title, amount, category, date: `${month}-${String(Math.max(1, dom - i)).padStart(2, "0")}`,
  })));

  await TrackerData.insertMany([
    { userId, key: "finance", data: { monthly_income: 60000, extra_income: 5000, budget_limit: 40000, savings_goal: 10000, planned_saving: 8000, emergency_fund_target: 100000, emergency_fund_current: 35000, monthly_debt_payment: 3000, bills: [{ id: 1, name: "Internet", amount: 800, dueDay: 5, paid: true }, { id: 2, name: "Phone", amount: 500, dueDay: 25, paid: false }] } },
    { userId, key: "productivity", data: [{ id: 1, task: "Plan the week", priority: "High", done: true }, { id: 2, task: "Finish report", priority: "High", done: true }, { id: 3, task: "Book dentist", priority: "Medium", done: false }, { id: 4, task: "Inbox zero", priority: "Low", done: true }] },
    { userId, key: "sleep", data: [0, 1, 2, 3, 4].map((i) => ({ date: dayStr(i), sleep: i % 2 ? "23:30" : "23:00", wake: "06:45" })) },
  ]);

  await refreshFinanceFeatures(userId);
  await applyDerivedFeatures(userId, deriveSleepFeatures((await TrackerData.findOne({ userId, key: "sleep" }).lean()).data));
  await applyDerivedFeatures(userId, deriveProductivityFeatures((await TrackerData.findOne({ userId, key: "productivity" }).lean()).data));

  // Back-dated history so the trend chart and streak have something to show. Today's row was written by the calls above.
  const final = (await LifeSyncProfile.findOne({ userId }).lean()).scores;
  // Per-score drift so the trend and the day-over-day change look like a real week, not one number repeated.
  const drift = { health_score: 1.3, mind_score: 0.6, productivity_score: -0.4, finance_score: 0.9, life_score: 0.7 };
  const wobble = (k, v, i) => Math.max(0, Math.min(100, Math.round((v - (drift[k] ?? 0.5) * i + ((i * 7) % 3) * 0.3) * 10) / 10));
  await ScoreSnapshot.insertMany([1, 2, 3, 4, 5, 6].map((i) => ({
    userId, day: dayStr(i),
    scores: Object.fromEntries(Object.entries(final).filter(([, v]) => Number.isFinite(v)).map(([k, v]) => [k, wobble(k, v, i)])),
  })), { ordered: false }).catch(() => {});

  return user;
}
