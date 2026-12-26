import ScoreSnapshot from "../models/ScoreSnapshot.js";

const KEYS = ["health_score", "mind_score", "productivity_score", "finance_score", "life_score"];
const dayOf = (d = new Date()) => d.toISOString().slice(0, 10);

/** Upsert today's snapshot. Never throws: history must not break a score update. */
export async function recordSnapshot(userId, scores) {
  try {
    if (!userId || !scores) return;
    const clean = {};
    for (const k of KEYS) if (Number.isFinite(scores[k])) clean[k] = scores[k];
    if (!Object.keys(clean).length) return;
    await ScoreSnapshot.findOneAndUpdate(
      { userId, day: dayOf() },
      { $set: { scores: clean, updatedAt: new Date() } },
      { upsert: true }
    );
  } catch (err) {
    console.error("recordSnapshot failed:", err.message);
  }
}

/** Snapshots for the last `days` days (oldest first) plus delta of latest vs previous snapshot. */
export async function getHistory(userId, days = 30) {
  const n = Math.min(365, Math.max(1, Math.floor(Number(days)) || 30));
  const since = dayOf(new Date(Date.now() - (n - 1) * 86400000));
  const rows = await ScoreSnapshot.find({ userId, day: { $gte: since } }).sort({ day: 1 }).lean();
  const points = rows.map((r) => ({ day: r.day, ...r.scores }));
  let delta = null;
  if (points.length >= 2) {
    const a = points[points.length - 2];
    const b = points[points.length - 1];
    delta = {};
    for (const k of KEYS) {
      if (Number.isFinite(a[k]) && Number.isFinite(b[k])) delta[k] = Math.round((b[k] - a[k]) * 10) / 10;
    }
  }
  return { points, delta, streak: await getStreak(userId) };
}

/** Consecutive UTC days (ending today, or yesterday if today has no activity yet) on which scores were recorded. */
export async function getStreak(userId) {
  const rows = await ScoreSnapshot.find({ userId, day: { $gte: dayOf(new Date(Date.now() - 400 * 86400000)) } }).select("day").lean();
  const days = new Set(rows.map((r) => r.day));
  let cursor = new Date();
  if (!days.has(dayOf(cursor))) cursor = new Date(cursor.getTime() - 86400000);
  let n = 0;
  while (days.has(dayOf(cursor))) {
    n++;
    cursor = new Date(cursor.getTime() - 86400000);
  }
  return n;
}
