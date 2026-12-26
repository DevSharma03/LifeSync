import express from "express";
import { getProfile, exportMyData, deleteMyAccount } from "../controllers/user.controller.js";
import { protect } from "../middlewares/auth.middleware.js";

const router = express.Router();

router.get("/me", protect, getProfile);
router.get("/export", protect, exportMyData);
router.delete("/me", protect, deleteMyAccount);

export default router;
