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
    category: { type: String, default: "Groceries" },
    paidBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    splitBetween: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        share: { type: Number },
      },
    ],
    splitAmong: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        share: { type: Number },
      },
    ],
    date: { type: Date, default: Date.now },
  },
  { timestamps: true, strict: false }
);

module.exports = mongoose.model("Expense", expenseSchema);