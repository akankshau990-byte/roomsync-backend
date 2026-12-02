const mongoose = require("mongoose");
const Expense = require("../models/Expense");
const Flat = require("../models/Flat");
const simplifyDebts = require("../utils/simplifyDebts");

// @desc    Add a new expense (supports Equal or Custom Unequal Split)
// @route   POST /api/expenses
exports.addExpense = async (req, res) => {
  try {
    const { title, amount, category, paidBy, splitBetween } = req.body;
    const flatId = req.user.flatId;

    if (!flatId) {
      return res.status(400).json({ message: "Join or create a flat first" });
    }

    const flat = await Flat.findById(flatId);
    const totalAmount = Number(amount);

    if (!title || !totalAmount || totalAmount <= 0) {
      return res.status(400).json({ message: "Valid title and amount are required" });
    }

    // Default to equal split among all flat members if custom splitBetween not passed
    let finalSplits = splitBetween;
    if (!finalSplits || finalSplits.length === 0) {
      const perPerson = Math.round((totalAmount / flat.members.length) * 100) / 100;
      finalSplits = flat.members.map((memberId) => ({
        user: memberId,
        share: perPerson,
      }));
    }

    const expense = await Expense.create({
      flatId,
      title,
      amount: totalAmount,
      category: category || "Other",
      paidBy: paidBy || req.user._id,
      splitBetween: finalSplits,
    });

    const populated = await Expense.findById(expense._id)
      .populate("paidBy", "name email")
      .populate("splitBetween.user", "name");

    // Emit live update to all roommates in this flat
    const io = req.app.get("io");
    if (io) io.to(flatId.toString()).emit("expenseUpdated");

    res.status(201).json(populated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Record a Settle-Up payment between two roommates
// @route   POST /api/expenses/settle
exports.settleDebt = async (req, res) => {
  try {
    const { toUserId, amount } = req.body;
    const flatId = req.user.flatId;

    if (!toUserId || !amount || Number(amount) <= 0) {
      return res.status(400).json({ message: "Recipient and valid amount required" });
    }

    const settlement = await Expense.create({
      flatId,
      title: "Debt Settlement Payment",
      amount: Number(amount),
      category: "Settlement",
      paidBy: req.user._id,
      splitBetween: [{ user: toUserId, share: Number(amount) }],
    });

    const io = req.app.get("io");
    if (io) io.to(flatId.toString()).emit("expenseUpdated");

    res.status(201).json({ message: "Settlement recorded successfully", settlement });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all expenses, simplified settlements & MongoDB Aggregation category stats
// @route   GET /api/expenses/dashboard
exports.getExpenseDashboard = async (req, res) => {
  try {
    const flatId = req.user.flatId;
    if (!flatId) {
      return res.status(400).json({ message: "No flat associated with user" });
    }

    const flat = await Flat.findById(flatId).populate("members", "name email upiId");
    const expenses = await Expense.find({ flatId })
      .populate("paidBy", "name email")
      .populate("splitBetween.user", "name")
      .sort({ date: -1 });

    // Raw expenses for debt calculation
    const rawExpenses = await Expense.find({ flatId });
    const settlements = simplifyDebts(flat.members, rawExpenses);

    // MongoDB Aggregation Pipeline for Category Breakdown (excluding Settlements)
    const categoryStats = await Expense.aggregate([
      {
        $match: {
          flatId: new mongoose.Types.ObjectId(flatId),
          category: { $ne: "Settlement" },
        },
      },
      {
        $group: {
          _id: "$category",
          totalSpent: { $sum: "$amount" },
          count: { $sum: 1 },
        },
      },
      { $sort: { totalSpent: -1 } },
    ]);

    const totalMonthlySpend = categoryStats.reduce((acc, item) => acc + item.totalSpent, 0);

    res.json({
      expenses,
      settlements,
      categoryStats,
      totalMonthlySpend,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete an expense
// @route   DELETE /api/expenses/:id
exports.deleteExpense = async (req, res) => {
  try {
    const expense = await Expense.findById(req.params.id);
    if (!expense) {
      return res.status(404).json({ message: "Expense not found" });
    }

    await expense.deleteOne();

    const io = req.app.get("io");
    if (io) io.to(expense.flatId.toString()).emit("expenseUpdated");

    res.json({ message: "Expense removed" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};