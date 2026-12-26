import mongoose from "mongoose";

const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  title: { type: String, default: "", maxlength: 200 },
  amount: { type: Number, required: true, min: 0 },
  category: { type: String, required: true, maxlength: 60 },
  date: { type: String, required: true }, // YYYY-MM-DD
  createdAt: { type: Date, default: Date.now },
});

export default mongoose.model("Expense", schema);
