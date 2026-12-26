import axios from "axios";
import LifeSyncProfile from "../models/LifeSyncProfile.js";
import { computeScoresFromFeatures, explainScoresFromFeatures, isMlDown, ML_DOWN_MESSAGE, mlUrl } from "../services/score.service.js";
import TrackerData from "../models/TrackerData.js";
import { refreshFinanceFeatures } from "../services/finance.features.js";
import { applyDerivedFeatures, deriveSleepFeatures, deriveProductivityFeatures } from "../services/derived.features.js";
import { normalizeFeatureSchema } from "../services/feature.schema.js";
import { recordSnapshot, getHistory } from "../services/history.service.js";

/**
 * Cold-start profile generation
 * - Takes 15 inputs
 * - ML generates remaining synthetic features
 * - Saves full feature set
 * - Computes & persists scores
 */
export const inferAndSaveLifeSyncProfile = async (req, res) => {
  try {
    const userId = req.user._id;
    const coldInput = req.body;

    // Call ML only for first-time profile
    const mlResponse = await axios.post(
      `${mlUrl()}/infer-profile`,
      coldInput
    );

    const { generated_features } = mlResponse.data;

    if (!generated_features) {
      throw new Error("ML inference failed");
    }

    // Normalize full feature vector
    const fullFeatures = normalizeFeatureSchema(generated_features);

    // Compute scores
    const scores = await computeScoresFromFeatures(fullFeatures);

    // Save ONCE
    await LifeSyncProfile.findOneAndUpdate(
      { userId },
      {
        userId,
        features: fullFeatures,
        scores,
        updatedAt: new Date(),
      },
      { upsert: true }
    );
    await recordSnapshot(userId, scores);

    // Retaking the questionnaire must not drop what the user already tracked
    const reapplied = await reapplyTrackers(userId);

    res.json({ success: true, scores: reapplied || scores });
  } catch (err) {
    console.error("Inference error:", err.message);
    if (isMlDown(err)) return res.status(503).json({ success: false, message: ML_DOWN_MESSAGE });
    res.status(500).json({ success: false, message: "Could not build your profile. Please try again." });
  }
};

/** Re-derive finance / sleep / productivity features from saved trackers. Returns the latest scores, or null if nothing applied. */
async function reapplyTrackers(userId) {
  const rows = await TrackerData.find({ userId, key: { $in: ["sleep", "productivity"] } }).lean();
  const by = Object.fromEntries(rows.map((r) => [r.key, r.data]));
  let scores = await refreshFinanceFeatures(userId);
  scores = (await applyDerivedFeatures(userId, deriveSleepFeatures(by.sleep))) || scores;
  scores = (await applyDerivedFeatures(userId, deriveProductivityFeatures(by.productivity))) || scores;
  return scores;
}

// Dashboard Data
export const getDashboardData = async (req, res) => {
  try {
    const profile = await LifeSyncProfile.findOne({ userId: req.user._id });
    res.json({ scores: profile?.scores || null, updatedAt: profile?.updatedAt });
  } catch (err) {
    console.error("Dashboard error:", err.message);
    res.status(500).json({ success: false });
  }
};

// Score history for trend chart: GET /history?days=30
export const getScoreHistory = async (req, res) => {
  try {
    res.json(await getHistory(req.user._id, req.query.days));
  } catch (err) {
    console.error("History error:", err.message);
    res.status(500).json({ success: false });
  }
};

// "Why this score": GET /explain -> { drivers: { health: [...], ... } }
export const getScoreExplanation = async (req, res) => {
  try {
    const profile = await LifeSyncProfile.findOne({ userId: req.user._id });
    if (!profile) return res.status(404).json({ message: "Profile not found" });
    res.json({ drivers: await explainScoresFromFeatures(profile.features) });
  } catch (err) {
    console.error("Explain error:", err.message);
    res.status(503).json({ message: "Explanations are unavailable right now" });
  }
};

//  Profile fetch (Returns ALL stored features)
export const getUserProfile = async (req, res) => {
  try {
    res.set("Cache-Control", "no-store");
    const profile = await LifeSyncProfile.findOne({ userId: req.user._id });
    if (!profile) return res.json({ features: {} });
    res.json({ features: profile.features, updatedAt: profile.updatedAt });
  } catch (err) {
    console.error("Get profile error:", err.message);
    res.status(500).json({ success: false });
  }
};

export const updateUserProfilePartial = async (req, res) => {
  try {
    const userId = req.user._id;

    // 1️⃣ Fetch existing profile
    const existingProfile = await LifeSyncProfile.findOne({ userId });
    if (!existingProfile) {
      return res.status(404).json({ message: "Profile not found" });
    }

    // 2️⃣ Merge RAW incoming fields (no normalization yet)
    const mergedRawFeatures = {
      ...existingProfile.features,
      ...req.body,
    };

    // 3️⃣ NOW normalize full merged feature set
    const normalizedFeatures = normalizeFeatureSchema(mergedRawFeatures);

    // 4️⃣ Recompute scores from clean merged state
    const scores = await computeScoresFromFeatures(normalizedFeatures);

    // 5️⃣ Persist
    const updatedProfile = await LifeSyncProfile.findOneAndUpdate(
      { userId },
      {
        features: normalizedFeatures,
        scores,
        updatedAt: new Date(),
      },
      { new: true }
    );
    await recordSnapshot(userId, scores);

    res.json({
      success: true,
      scores,
      features: normalizedFeatures,
    });
  } catch (err) {
    console.error("Partial update error:", err.message);
    if (isMlDown(err)) return res.status(503).json({ success: false, message: ML_DOWN_MESSAGE });
    res.status(500).json({ success: false, message: "Could not update your profile. Please try again." });
  }
};
