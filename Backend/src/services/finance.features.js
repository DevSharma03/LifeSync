import Expense from "../models/Expense.js";
import TrackerData from "../models/TrackerData.js";
import { applyDerivedFeatures } from "./derived.features.js";

const num = (v) => (Number.isFinite(Number(v)) && v !== null && v !== "" ? Number(v) : 0);
const clamp = (v, lo = 0, hi = 100) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : 0));
const r1 = (v) => Math.round(v * 10) / 10;

/**
 * Pure derivation. Units match lifesync_dataset.csv: money in currency units,
 * everything else 0-100.
 *  budget_limit            = finance.budget_limit (omitted if unset)
 *  total_expense           = sum of this month's expenses
 *  budget_adherence_ratio  = 100 * min(1, limit/spent)          (100 when within budget)
 *  expense_exceeding_ratio = 100 - adherence                    (share of spend over budget)
 *  expense_tracking_score  = distinct days logged this month / days elapsed * 100
 *  savings_ratio           = (income - spent) / income * 100    (income = monthly + extra)
 *  emergency_fund_score    = current / target * 100
 *  debt_pressure_score     = 100 - (debt payment + unpaid bills)/income * 100 * 2
 *                            (higher = healthier; debt at 50% of income -> 0)
 */
export function deriveFinanceFeatures({ expenses = [], finance = {}, bills = [], now = new Date(), trackExpenses = true }) {
  const f = finance && typeof finance === "object" ? finance : {};
  const limit = num(f.budget_limit ?? f.budget);
  const income = num(f.monthly_income ?? f.income) + num(f.extra_income);
  const spent = expenses.reduce((s, e) => s + num(e.amount), 0);

  const adherence = limit > 0 ? (spent <= limit ? 100 : (limit / spent) * 100) : 100;
  const days = new Set(expenses.map((e) => e.date)).size;
  const tracking = (days / Math.max(1, now.getUTCDate())) * 100;
  const savings = income > 0 ? ((income - spent) / income) * 100 : 0;
  const target = num(f.emergency_fund_target);
  const emergency = target > 0 ? (num(f.emergency_fund_current) / target) * 100 : 0;
  const unpaid = (Array.isArray(bills) ? bills : []).filter((b) => !b?.paid).reduce((s, b) => s + num(b?.amount), 0);
  const debt = income > 0 ? 100 - ((num(f.monthly_debt_payment) + unpaid) / income) * 200 : 100;

  // Only derive what the user supplied inputs for; the rest keeps the existing profile value
  // (otherwise one logged expense would zero the cold-start baseline).
  const out = {};
  if (trackExpenses) {
    out.total_expense = r1(spent);
    out.expense_tracking_score = r1(clamp(tracking));
  }
  if (limit > 0) {
    out.budget_limit = limit;
    out.budget_adherence_ratio = r1(clamp(adherence));
    out.expense_exceeding_ratio = r1(clamp(100 - adherence));
  }
  if (income > 0) {
    out.savings_ratio = r1(clamp(savings));
    out.debt_pressure_score = r1(clamp(debt));
  }
  if (target > 0) out.emergency_fund_score = r1(clamp(emergency));
  return out;
}


/** Recompute finance features for a user, merge into profile, rescore. Returns scores or null. */
// forceTrack: a delete of the last expense must still reset total_expense to 0.
export async function refreshFinanceFeatures(userId, { forceTrack = false } = {}) {
  try {
    const now = new Date();
    const month = now.toISOString().slice(0, 7);
    const [expenses, tracker, everLogged] = await Promise.all([
      Expense.find({ userId, date: { $regex: `^${month}` } }).lean(),
      TrackerData.findOne({ userId, key: "finance" }).lean(),
      Expense.exists({ userId }),
    ]);
    const fin = tracker?.data || {};
    const derived = deriveFinanceFeatures({ expenses, finance: fin, bills: fin.bills, now, trackExpenses: forceTrack || !!everLogged });
    return await applyDerivedFeatures(userId, derived);
  } catch (err) {
    console.error("refreshFinanceFeatures failed:", err.message);
    return null;
  }
}
