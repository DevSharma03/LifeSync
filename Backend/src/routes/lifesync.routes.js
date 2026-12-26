import express from "express";
import {
  inferAndSaveLifeSyncProfile,
  getDashboardData,
  getScoreHistory,
  getScoreExplanation,
  getUserProfile,
  updateUserProfilePartial,
} from "../controllers/lifesync.controller.js";
import { protect } from "../middlewares/auth.middleware.js";
import { validate } from "../validators/auth.validators.js";
import { profilePatchSchema } from "../validators/profile.validators.js";

const router = express.Router();

router.post("/infer-profile", protect, inferAndSaveLifeSyncProfile);
router.get("/dashboard", protect, getDashboardData);
router.get("/history", protect, getScoreHistory);
router.get("/explain", protect, getScoreExplanation);
router.get("/profile", protect, getUserProfile);
router.post("/update-profile-partial", protect, validate(profilePatchSchema), updateUserProfilePartial);

export default router;
