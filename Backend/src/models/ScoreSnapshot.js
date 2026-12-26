import mongoose from "mongoose";

// One document per user per day (latest scores of that day win).
const ScoreSnapshotSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  day: { type: String, required: true }, // YYYY-MM-DD (UTC)
  scores: {
    health_score: Number,
    mind_score: Number,
    productivity_score: Number,
    finance_score: Number,
    life_score: Number,
  },
  updatedAt: { type: Date, default: Date.now },
});

ScoreSnapshotSchema.index({ userId: 1, day: 1 }, { unique: true });

export default mongoose.model("ScoreSnapshot", ScoreSnapshotSchema);
