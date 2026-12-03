const mongoose = require("mongoose");

const flatTrackerSchema = new mongoose.Schema(
  {
    flatId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Flat",
      required: true,
      unique: true,
    },
    cookAttendance: [
      {
        date: { type: String, required: true },
        status: {
          type: String,
          enum: ["Present", "Half-Day", "Absent"],
          default: "Present",
        },
        markedBy: { type: String },
      },
    ],
    groceryItems: [
      {
        item: { type: String, required: true },
        quantity: { type: String, default: "1" },
        addedBy: { type: String },
        isBought: { type: Boolean, default: false },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model("FlatTracker", flatTrackerSchema);