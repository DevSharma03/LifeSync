import LifeSyncProfile from "../models/LifeSyncProfile.js";
import { normalizeFeatureSchema } from "./feature.schema.js";
import { computeScoresFromFeatures } from "./score.service.js";
import { recordSnapshot } from "./history.service.js";

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const r1 = (v) => Math.round(v * 10) / 10;

/** Merge derived features into the user's profile, rescore, save. Returns scores, or null (no profile / ML down). */
export async function applyDerivedFeatures(userId, derived) {
  try {
    const profile = await LifeSyncProfile.findOne({ userId });
    if (!profile || !Object.keys(derived).length) return null;
    const features = normalizeFeatureSchema({ ...profile.features, ...derived });
    const scores = await computeScoresFromFeatures(features);
    profile.features = features;
    profile.scores = scores;
    profile.updatedAt = new Date();
    profile.markModified("features");
    await profile.save();
    await recordSnapshot(userId, scores);
    return scores;
  } catch (err) {
    console.error("applyDerivedFeatures failed:", err.message);
    return null;
  }
}

const mins = (t) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(t ?? ""));
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};

/**
 * Sleep logs [{date, sleep:"HH:MM", wake:"HH:MM"}] ->
 *  sleep_hours         = mean sleep duration (wake before bedtime means next day)
 *  sleep_time_variance = std dev of bedtime in hours (clock measured from noon so 23:00 and 01:00 are close);
 *                        needs 2+ logs, otherwise the existing value is kept.
 */
export function deriveSleepFeatures(logs) {
  const rows = (Array.isArray(logs) ? logs : [])
    .map((l) => ({ s: mins(l?.sleep), w: mins(l?.wake) }))
    .filter((r) => r.s !== null && r.w !== null);
  if (!rows.length) return {};
  const dur = rows.map((r) => (((r.w - r.s) % 1440) + 1440) % 1440 / 60);
  const out = { sleep_hours: r1(clamp(dur.reduce((a, b) => a + b, 0) / dur.length, 0, 24)) };
  if (rows.length > 1) {
    const bed = rows.map((r) => (((r.s - 720) % 1440) + 1440) % 1440 / 60);
    const mean = bed.reduce((a, b) => a + b, 0) / bed.length;
    const sd = Math.sqrt(bed.reduce((a, b) => a + (b - mean) ** 2, 0) / bed.length);
    out.sleep_time_variance = r1(clamp(sd, 0, 10));
  }
  return out;
}

/**
 * To-do items [{task, priority:"High|Medium|Low", done}] ->
 *  tasks_assigned, tasks_completed, task_completion_ratio (% done),
 *  priority_task_completion_ratio (% of High tasks done; falls back to overall % when no High tasks).
 * shortcut: no tasks -> nothing derived (baseline kept); upgrade if per-day task history is needed.
 */
export function deriveProductivityFeatures(tasks) {
  const t = (Array.isArray(tasks) ? tasks : []).filter((x) => x && typeof x === "object");
  if (!t.length) return {};
  const done = t.filter((x) => x.done).length;
  const high = t.filter((x) => x.priority === "High");
  const ratio = (done / t.length) * 100;
  return {
    tasks_assigned: Math.min(200, t.length),
    tasks_completed: Math.min(200, done),
    task_completion_ratio: r1(clamp(ratio, 0, 100)),
    priority_task_completion_ratio: r1(
      clamp(high.length ? (high.filter((x) => x.done).length / high.length) * 100 : ratio, 0, 100)
    ),
  };
}
