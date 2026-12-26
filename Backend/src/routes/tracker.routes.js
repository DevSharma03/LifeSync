import express from "express";
import { getTracker, putTracker } from "../controllers/tracker.controller.js";
import { protect } from "../middlewares/auth.middleware.js";

const router = express.Router();
router.get("/:key", protect, getTracker);
router.put("/:key", protect, putTracker);
export default router;
