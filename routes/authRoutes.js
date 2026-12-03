const express = require("express");
const router = express.Router();
const {
  registerUser,
  loginUser,
  getMe,
  demoLogin,
  updateUpiId,
} = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");

router.post("/register", registerUser);
router.post("/login", loginUser);
router.post("/demo", demoLogin);
router.get("/me", protect, getMe);
router.put("/upi", protect, updateUpiId);

module.exports = router;