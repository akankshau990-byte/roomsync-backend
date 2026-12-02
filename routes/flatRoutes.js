const express = require("express");
const router = express.Router();
const { createFlat, joinFlat, getMyFlat } = require("../controllers/flatController");
const { protect } = require("../middleware/authMiddleware");

router.post("/create", protect, createFlat);
router.post("/join", protect, joinFlat);
router.get("/my-flat", protect, getMyFlat);

module.exports = router;