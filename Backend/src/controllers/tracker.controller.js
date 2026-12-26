import TrackerData, { TRACKER_KEYS } from "../models/TrackerData.js";
import { refreshFinanceFeatures } from "../services/finance.features.js";
import { applyDerivedFeatures, deriveSleepFeatures, deriveProductivityFeatures } from "../services/derived.features.js";

const MAX_BYTES = 200 * 1024;

export const getTracker = async (req, res) => {
  try {
    const { key } = req.params;
    if (!TRACKER_KEYS.includes(key)) return res.status(400).json({ message: "Unknown tracker key" });
    const doc = await TrackerData.findOne({ userId: req.user._id, key }).lean();
    res.json({ data: doc?.data ?? null, updatedAt: doc?.updatedAt ?? null });
  } catch (err) {
    console.error("Tracker get error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
};

export const putTracker = async (req, res) => {
  try {
    const { key } = req.params;
    if (!TRACKER_KEYS.includes(key)) return res.status(400).json({ message: "Unknown tracker key" });
    if (!req.body || !("data" in req.body)) return res.status(400).json({ message: "Body must be { data }" });
    const { data } = req.body;
    if (Buffer.byteLength(JSON.stringify(data ?? null)) > MAX_BYTES) {
      return res.status(413).json({ message: "Payload too large (max 200KB)" });
    }
    const updatedAt = new Date();
    await TrackerData.findOneAndUpdate(
      { userId: req.user._id, key },
      { data, updatedAt },
      { upsert: true }
    );
    const out = { data, updatedAt };
    if (key === "finance") out.scores = await refreshFinanceFeatures(req.user._id);
    if (key === "sleep") out.scores = await applyDerivedFeatures(req.user._id, deriveSleepFeatures(data));
    if (key === "productivity") out.scores = await applyDerivedFeatures(req.user._id, deriveProductivityFeatures(data));
    res.json(out);
  } catch (err) {
    console.error("Tracker put error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
};
