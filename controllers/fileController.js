const File = require("../models/File");
const fs = require("fs");
const crypto = require("crypto");
const User = require("../models/User");

const { encryptFile, decryptFile } = require("../utils/encryption");

// ================== UPLOAD FILE ==================
const uploadFile = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const inputPath = req.file.path;
    const encryptedPath = inputPath + ".enc";

    // 🔐 Encrypt file
    const { key, iv } = await encryptFile(inputPath, encryptedPath);

    // 👤 Get user
    const user = await User.findById(req.user);

    // 🔐 Encrypt AES key with RSA
    const encryptedKey = crypto.publicEncrypt(
      user.publicKey,
      Buffer.from(key, "hex")
    ).toString("hex");

    // ❌ Delete original file
    fs.unlinkSync(inputPath);

    // 💾 Save metadata
    const file = await File.create({
      user: req.user,
      filename: req.file.originalname, // cleaner name
      path: encryptedPath,
      size: req.file.size,
      iv: iv,
      encryptedKey: encryptedKey,
    });

    res.status(201).json({
      message: "File encrypted & uploaded",
      file,
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ================== GET USER FILES ==================
const getUserFiles = async (req, res) => {
  try {
    const files = await File.find({ user: req.user }).sort({ createdAt: -1 });

    res.json(files);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ================== GENERATE SHARE LINK ==================
const generateShareLink = async (req, res) => {
  try {
    const fileId = req.params.id;

    const file = await File.findById(fileId);

    if (!file) {
      return res.status(404).json({ message: "File not found" });
    }

    const token = crypto.randomBytes(20).toString("hex");
    const expiry = new Date(Date.now() + 60 * 60 * 1000);

    file.shareToken = token;
    file.expiry = expiry;

    await file.save();

    const link = `http://localhost:5000/api/files/download/${token}`;

    res.json({ link, expiry });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ================== DOWNLOAD FILE ==================
const downloadFile = async (req, res) => {
  try {
    const token = req.params.token;

    const file = await File.findOne({ shareToken: token });

    if (!file) {
      return res.status(404).json({ message: "Invalid link" });
    }

    if (file.expiry < new Date()) {
      return res.status(401).json({ message: "Link expired" });
    }

    if (!file.iv || !file.encryptedKey) {
      return res.status(400).json({ message: "Missing encryption data" });
    }

    // 👤 Get owner
    const user = await User.findById(file.user);

    // 🔓 Decrypt AES key
    const decryptedKey = crypto.privateDecrypt(
      user.privateKey,
      Buffer.from(file.encryptedKey, "hex")
    ).toString("hex");

    const decryptedPath = file.path.replace(".enc", "");

    // 🔓 Decrypt file
    await decryptFile(file.path, decryptedPath, decryptedKey, file.iv);

    // 📥 Send file
    res.download(decryptedPath, file.filename, (err) => {
      if (err) console.error(err);

      // 🧹 Cleanup
      if (fs.existsSync(decryptedPath)) {
        fs.unlinkSync(decryptedPath);
      }
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteFile = async (req, res) => {
  try {
    const file = await File.findById(req.params.id);

    if (!file) {
      return res.status(404).json({ message: "File not found" });
    }

    // Only owner can delete
    if (file.user.toString() !== req.user) {
      return res.status(401).json({ message: "Not authorized" });
    }

    // Delete file from disk
    if (fs.existsSync(file.path)) {
      fs.unlinkSync(file.path);
    }

    // Delete from DB
    await File.findByIdAndDelete(req.params.id);

    res.json({ message: "File deleted" });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
module.exports = {
  uploadFile,
  getUserFiles, // ✅ ADDED
  generateShareLink,
  downloadFile,
  deleteFile,
};