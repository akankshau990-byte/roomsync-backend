const express = require("express");
const router = express.Router();
const {
  getTrackerData,
  markCookAttendance,
  addGroceryItem,
  toggleGroceryItem,
  deleteGroceryItem,
} = require("../controllers/trackerController");
const { protect } = require("../middleware/authMiddleware");

router.get("/", protect, getTrackerData);
router.post("/attendance", protect, markCookAttendance);
router.post("/grocery", protect, addGroceryItem);
router.put("/grocery/:itemId", protect, toggleGroceryItem);
router.delete("/grocery/:itemId", protect, deleteGroceryItem);

module.exports = router;