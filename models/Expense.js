const mongoose = require("mongoose");

const expenseSchema = new mongoose.Schema(
  {
    flatId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Flat",
      required: true,
    },
    title: { type: String, required: true },
    amount: { type: Number, required: true },
    category: {
      type: String,
      enum: ["Groceries", "Rent", "Utilities", "Cook/Maid", "Settlement", "Other"],
      default: "Groceries",
    },
    paidBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    splitAmong: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        share: { type: Number, required: true },
      },
    ],
    date: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Expense", expenseSchema);