import bcrypt from "bcryptjs";
import User from "../models/user.model.js";
import LifeSyncProfile from "../models/LifeSyncProfile.js";
import TrackerData from "../models/TrackerData.js";
import Expense from "../models/Expense.js";
import ScoreSnapshot from "../models/ScoreSnapshot.js";
import { wipeUser } from "../services/account.service.js";

export const getProfile = async (req, res) => {
  res.status(200).json({
    message: "User profile fetched successfully",
    user: req.user
  });
};

/** GET /api/users/export - everything stored about the caller, as JSON. */
export const exportMyData = async (req, res) => {
  const userId = req.user._id;
  const [profile, trackers, expenses, history] = await Promise.all([
    LifeSyncProfile.findOne({ userId }).lean(),
    TrackerData.find({ userId }).lean(),
    Expense.find({ userId }).lean(),
    ScoreSnapshot.find({ userId }).sort({ day: 1 }).lean(),
  ]);
  res.setHeader("Content-Disposition", 'attachment; filename="lifesync-export.json"');
  res.json({
    exportedAt: new Date().toISOString(),
    user: { id: req.user._id, name: req.user.name, email: req.user.email },
    profile: profile ? { features: profile.features, scores: profile.scores, updatedAt: profile.updatedAt } : null,
    trackers: trackers.map((t) => ({ key: t.key, data: t.data })),
    expenses: expenses.map(({ title, amount, category, date }) => ({ title, amount, category, date })),
    scoreHistory: history.map((h) => ({ day: h.day, ...h.scores })),
  });
};

/** DELETE /api/users/me  body: { password } - permanently removes the account and all its data. */
export const deleteMyAccount = async (req, res) => {
  const { password } = req.body || {};
  if (typeof password !== "string" || !password) {
    return res.status(400).json({ message: "Password is required to delete your account" });
  }
  const user = await User.findById(req.user._id);
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(400).json({ message: "Incorrect password" });
  }
  await wipeUser(user._id);
  res.json({ success: true });
};
