const express = require("express");
const router = express.Router();
const {
  addExpense,
  settleDebt,
  getExpenseDashboard,
  deleteExpense,
} = require("../controllers/expenseController");
const { protect } = require("../middleware/authMiddleware");

router.get("/dashboard", protect, getExpenseDashboard);
router.post("/", protect, addExpense);
router.post("/settle", protect, settleDebt);
router.delete("/:id", protect, deleteExpense);

module.exports = router;