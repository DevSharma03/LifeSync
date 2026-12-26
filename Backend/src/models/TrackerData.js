import mongoose from "mongoose";

export const TRACKER_KEYS = ["sleep", "cycle", "journal", "fitness", "finance", "mealplan", "mindplan", "productivity"];

const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  key: { type: String, required: true, enum: TRACKER_KEYS },
  data: mongoose.Schema.Types.Mixed,
  updatedAt: { type: Date, default: Date.now },
});
schema.index({ userId: 1, key: 1 }, { unique: true });

export default mongoose.model("TrackerData", schema);
