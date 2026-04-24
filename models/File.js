const mongoose = require("mongoose");

const fileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    filename: String,
    path: String,
    size: Number,
    shareToken: String,
    expiry: Date,
    iv: String,
    encryptedKey: String,
    expiresAt: {
  type: Date,
  default: () => new Date(Date.now() + 90 * 60 * 1000) // 1.5 hours
},
  },
  { timestamps: true }
);

module.exports = mongoose.model("File", fileSchema);