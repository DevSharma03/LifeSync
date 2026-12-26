import express from "express";
import { listExpenses, createExpense, deleteExpense } from "../controllers/finance.controller.js";
import { protect } from "../middlewares/auth.middleware.js";

const router = express.Router();
router.get("/expenses", protect, listExpenses);
router.post("/expenses", protect, createExpense);
router.delete("/expenses/:id", protect, deleteExpense);
export default router;
