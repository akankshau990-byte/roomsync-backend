const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Flat = require("../models/Flat");
const Expense = require("../models/Expense");
const FlatTracker = require("../models/FlatTracker");

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "30d" });
};

// @desc    Register a new user
// @route   POST /api/auth/register
exports.registerUser = async (req, res) => {
  try {
    const { name, email, password, upiId } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "Please provide name, email, and password" });
    }

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: "User already exists with this email" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      upiId: upiId || "",
    });

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      upiId: user.upiId,
      flatId: user.flatId,
      token: generateToken(user._id),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Login user
// @route   POST /api/auth/login
exports.loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });

    if (user && (await bcrypt.compare(password, user.password))) {
      return res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        upiId: user.upiId,
        flatId: user.flatId,
        token: generateToken(user._id),
      });
    }

    return res.status(401).json({ message: "Invalid email or password" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get current logged in user
// @route   GET /api/auth/me
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select("-password").populate("flatId");
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    1-Click Guest Demo Login (Auto-seeds realistic 4-roommate PG data)
// @route   POST /api/auth/demo
exports.demoLogin = async (req, res) => {
  try {
    const demoEmail = "akanksha.demo@roomsync.app";
    let demoUser = await User.findOne({ email: demoEmail });

    if (!demoUser) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash("Demo@1234", salt);

      demoUser = await User.create({
        name: "Akanksha (Demo)",
        email: demoEmail,
        password: hashedPassword,
        upiId: "akanksha@okaxis",
      });

      const r2 = await User.create({
        name: "Priya",
        email: "priya.demo@roomsync.app",
        password: hashedPassword,
        upiId: "priya@okicici",
      });
      const r3 = await User.create({
        name: "Neha",
        email: "neha.demo@roomsync.app",
        password: hashedPassword,
        upiId: "neha@oksbi",
      });
      const r4 = await User.create({
        name: "Riya",
        email: "riya.demo@roomsync.app",
        password: hashedPassword,
        upiId: "riya@okhdfc",
      });

      const members = [demoUser._id, r2._id, r3._id, r4._id];

      const demoFlat = await Flat.create({
        flatName: "PG Room 304 - Knowledge Park",
        inviteCode: "DEMO26",
        members,
        monthlyRent: 20000,
        cookMonthlyFee: 4000,
        createdBy: demoUser._id,
      });

      await User.updateMany({ _id: { $in: members } }, { flatId: demoFlat._id });
      demoUser.flatId = demoFlat._id;

      // Seed sample expenses so debt-simplification & charts work immediately
      await Expense.insertMany([
        {
          flatId: demoFlat._id,
          title: "Monthly Flat Rent",
          amount: 20000,
          category: "Rent",
          paidBy: demoUser._id,
          splitBetween: members.map((id) => ({ user: id, share: 5000 })),
        },
        {
          flatId: demoFlat._id,
          title: "Groceries & Milk (Blinkit)",
          amount: 2400,
          category: "Groceries",
          paidBy: r2._id,
          splitBetween: members.map((id) => ({ user: id, share: 600 })),
        },
        {
          flatId: demoFlat._id,
          title: "Wi-Fi & Electricity Bill",
          amount: 1600,
          category: "Utilities",
          paidBy: r3._id,
          splitBetween: members.map((id) => ({ user: id, share: 400 })),
        },
      ]);

      await FlatTracker.create({
        flatId: demoFlat._id,
        cookAttendance: [
          { date: "2026-12-01", status: "Present", markedBy: demoUser._id },
          { date: "2026-12-02", status: "Present", markedBy: demoUser._id },
        ],
        groceryItems: [
          { item: "Amul Milk (2L)", quantity: "2 packets", addedBy: "Akanksha", isBought: false },
          { item: "Aashirvaad Atta", quantity: "5 kg", addedBy: "Priya", isBought: false },
          { item: "Paneer & Tomatoes", quantity: "500g", addedBy: "Neha", isBought: true },
        ],
      });
    }

    res.json({
      _id: demoUser._id,
      name: demoUser.name,
      email: demoUser.email,
      upiId: demoUser.upiId,
      flatId: demoUser.flatId,
      token: generateToken(demoUser._id),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update user's UPI ID
// @route   PUT /api/auth/upi
exports.updateUpiId = async (req, res) => {
  try {
    const { upiId } = req.body;
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { upiId: upiId ? upiId.trim() : "" },
      { new: true }
    ).select("-password");

    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};