const mongoose = require("mongoose");

const flatSchema = new mongoose.Schema(
  {
    flatName: { type: String, required: true },
    inviteCode: { type: String, required: true, unique: true },
    monthlyRent: { type: Number, default: 0 },
    cookMonthlyFee: { type: Number, default: 3000 },
    members: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Flat", flatSchema);