const mongoose = require("mongoose");

const generateCode = () =>
  Math.random().toString(36).substring(2, 8).toUpperCase();

const flatSchema = new mongoose.Schema(
  {
    flatName: { type: String, required: true },
    inviteCode: {
      type: String,
      unique: true,
      default: generateCode,
    },
    monthlyRent: { type: Number, default: 0 },
    cookMonthlyFee: { type: Number, default: 3000 },
    members: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Flat", flatSchema);