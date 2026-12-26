import User from "../models/user.model.js";
import LifeSyncProfile from "../models/LifeSyncProfile.js";
import TrackerData from "../models/TrackerData.js";
import Expense from "../models/Expense.js";
import ScoreSnapshot from "../models/ScoreSnapshot.js";

/** Remove a user and everything stored about them. */
export async function wipeUser(userId) {
  await Promise.all([
    LifeSyncProfile.deleteMany({ userId }),
    TrackerData.deleteMany({ userId }),
    Expense.deleteMany({ userId }),
    ScoreSnapshot.deleteMany({ userId }),
  ]);
  await User.deleteOne({ _id: userId });
}

/** Delete demo accounts older than `hours` so public demo clicks do not pile up in the free-tier DB. */
export async function purgeOldDemos(hours = 24) {
  const old = await User.find({ isDemo: true, createdAt: { $lt: new Date(Date.now() - hours * 3600e3) } }).select("_id").lean();
  for (const u of old) await wipeUser(u._id);
  return old.length;
}
