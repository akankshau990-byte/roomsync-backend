const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    upiId: { type: String, default: "", trim: true }, 
    flatId: { type: mongoose.Schema.Types.ObjectId, ref: "Flat", default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);