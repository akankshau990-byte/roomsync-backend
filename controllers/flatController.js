const Flat = require("../models/Flat");
const User = require("../models/User");
const FlatTracker = require("../models/FlatTracker");

// @desc    Create a new flat workspace
// @route   POST /api/flats/create
exports.createFlat = async (req, res) => {
  try {
    const { flatName, monthlyRent, cookMonthlyFee } = req.body;

    if (!flatName) {
      return res.status(400).json({ message: "Flat name is required" });
    }

    const flat = await Flat.create({
      flatName,
      members: [req.user._id],
      monthlyRent: Number(monthlyRent) || 0,
      cookMonthlyFee: Number(cookMonthlyFee) || 0,
      createdBy: req.user._id,
    });

    // Initialize empty tracker document for this flat
    await FlatTracker.create({
      flatId: flat._id,
      cookAttendance: [],
      groceryItems: [],
    });

    await User.findByIdAndUpdate(req.user._id, { flatId: flat._id });

    const populatedFlat = await Flat.findById(flat._id).populate("members", "name email upiId");
    res.status(201).json(populatedFlat);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Join an existing flat using 6-digit inviteCode
// @route   POST /api/flats/join
exports.joinFlat = async (req, res) => {
  try {
    const { inviteCode } = req.body;

    if (!inviteCode) {
      return res.status(400).json({ message: "Invite code is required" });
    }

    const flat = await Flat.findOne({ inviteCode: inviteCode.trim().toUpperCase() });
    if (!flat) {
      return res.status(404).json({ message: "Invalid invite code. Please check again." });
    }

    if (!flat.members.includes(req.user._id)) {
      flat.members.push(req.user._id);
      await flat.save();
    }

    await User.findByIdAndUpdate(req.user._id, { flatId: flat._id });

    const populatedFlat = await Flat.findById(flat._id).populate("members", "name email upiId");
    res.json(populatedFlat);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get current user's flat details & members
// @route   GET /api/flats/my-flat
exports.getMyFlat = async (req, res) => {
  try {
    if (!req.user.flatId) {
      return res.status(404).json({ message: "You have not joined any flat yet" });
    }

    const flat = await Flat.findById(req.user.flatId).populate("members", "name email upiId");
    res.json(flat);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};