const FlatTracker = require("../models/FlatTracker");
const Flat = require("../models/Flat");

// @desc    Get Cook Attendance & Grocery List + Auto Cook Salary Summary
// @route   GET /api/tracker
exports.getTrackerData = async (req, res) => {
  try {
    const flatId = req.user.flatId;
    const flat = await Flat.findById(flatId);
    let tracker = await FlatTracker.findOne({ flatId });

    if (!tracker) {
      tracker = await FlatTracker.create({ flatId, cookAttendance: [], groceryItems: [] });
    }

    // Calculate Cook Payable Salary based on attendance (Assuming 30-day standard month)
    const presentDays = tracker.cookAttendance.filter((a) => a.status === "Present").length;
    const halfDays = tracker.cookAttendance.filter((a) => a.status === "Half-Day").length;
    const absentDays = tracker.cookAttendance.filter((a) => a.status === "Absent").length;

    const perDayRate = (flat.cookMonthlyFee || 0) / 30;
    const deductedAmount = Math.round((absentDays * perDayRate + halfDays * 0.5 * perDayRate) * 100) / 100;
    const netCookPayable = Math.max(0, Math.round(((flat.cookMonthlyFee || 0) - deductedAmount) * 100) / 100);
    const perMemberCookShare =
      flat.members.length > 0 ? Math.round((netCookPayable / flat.members.length) * 100) / 100 : 0;

    res.json({
      tracker,
      cookSummary: {
        monthlyBaseFee: flat.cookMonthlyFee || 0,
        presentDays,
        halfDays,
        absentDays,
        deductedAmount,
        netCookPayable,
        perMemberCookShare,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Mark or update Cook Attendance for a specific date ("YYYY-MM-DD")
// @route   POST /api/tracker/attendance
exports.markCookAttendance = async (req, res) => {
  try {
    const { date, status } = req.body;
    const flatId = req.user.flatId;

    if (!date || !["Present", "Absent", "Half-Day"].includes(status)) {
      return res.status(400).json({ message: "Valid date and status required" });
    }

    const tracker = await FlatTracker.findOne({ flatId });
    const existingIdx = tracker.cookAttendance.findIndex((entry) => entry.date === date);

    if (existingIdx > -1) {
      tracker.cookAttendance[existingIdx].status = status;
      tracker.cookAttendance[existingIdx].markedBy = req.user._id;
    } else {
      tracker.cookAttendance.push({ date, status, markedBy: req.user._id });
    }

    await tracker.save();

    const io = req.app.get("io");
    if (io) io.to(flatId.toString()).emit("trackerUpdated");

    res.json(tracker.cookAttendance);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Add item to shared live grocery checklist
// @route   POST /api/tracker/grocery
exports.addGroceryItem = async (req, res) => {
  try {
    const { item, quantity } = req.body;
    const flatId = req.user.flatId;

    if (!item) {
      return res.status(400).json({ message: "Item name is required" });
    }

    const tracker = await FlatTracker.findOne({ flatId });
    tracker.groceryItems.unshift({
      item,
      quantity: quantity || "1",
      addedBy: req.user.name,
      isBought: false,
    });

    await tracker.save();

    const io = req.app.get("io");
    if (io) io.to(flatId.toString()).emit("trackerUpdated");

    res.status(201).json(tracker.groceryItems);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Toggle grocery item bought status
// @route   PUT /api/tracker/grocery/:itemId
exports.toggleGroceryItem = async (req, res) => {
  try {
    const flatId = req.user.flatId;
    const tracker = await FlatTracker.findOne({ flatId });

    const grocery = tracker.groceryItems.id(req.params.itemId);
    if (!grocery) {
      return res.status(404).json({ message: "Grocery item not found" });
    }

    grocery.isBought = !grocery.isBought;
    await tracker.save();

    const io = req.app.get("io");
    if (io) io.to(flatId.toString()).emit("trackerUpdated");

    res.json(tracker.groceryItems);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete grocery item
// @route   DELETE /api/tracker/grocery/:itemId
exports.deleteGroceryItem = async (req, res) => {
  try {
    const flatId = req.user.flatId;
    const tracker = await FlatTracker.findOne({ flatId });

    tracker.groceryItems = tracker.groceryItems.filter(
      (g) => g._id.toString() !== req.params.itemId
    );
    await tracker.save();

    const io = req.app.get("io");
    if (io) io.to(flatId.toString()).emit("trackerUpdated");

    res.json(tracker.groceryItems);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};