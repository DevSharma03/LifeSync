import mongoose from "mongoose";
import { z } from "zod";
import Expense from "../models/Expense.js";
import { refreshFinanceFeatures } from "../services/finance.features.js";

const expenseSchema = z.object({
  title: z.string().trim().max(200).optional().default(""),
  amount: z.coerce.number().finite().min(0).max(1e9),
  category: z.string().trim().min(1).max(60),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

const out = (e) => ({ id: e._id, title: e.title, amount: e.amount, category: e.category, date: e.date });

export const listExpenses = async (req, res) => {
  try {
    const docs = await Expense.find({ userId: req.user._id }).sort({ date: -1, createdAt: -1 }).limit(1000);
    res.json({ expenses: docs.map(out) });
  } catch (err) {
    console.error("List expenses error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
};

export const createExpense = async (req, res) => {
  try {
    const r = expenseSchema.safeParse(req.body);
    if (!r.success) return res.status(400).json({ message: "Validation failed", errors: r.error.issues.map((i) => ({ field: i.path.join("."), message: i.message })) });
    const date = r.data.date || new Date().toISOString().slice(0, 10);
    const doc = await Expense.create({ ...r.data, date, userId: req.user._id });
    const scores = await refreshFinanceFeatures(req.user._id);
    res.status(201).json({ expense: out(doc), scores });
  } catch (err) {
    console.error("Create expense error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
};

export const deleteExpense = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return res.status(400).json({ message: "Invalid id" });
    const del = await Expense.findOneAndDelete({ _id: id, userId: req.user._id });
    if (!del) return res.status(404).json({ message: "Not found" });
    const scores = await refreshFinanceFeatures(req.user._id, { forceTrack: true });
    res.json({ success: true, scores });
  } catch (err) {
    console.error("Delete expense error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
};
