const express = require("express");
const router = express.Router();
const multer = require("multer");

const { protect } = require("../middleware/authMiddleware");

const {
  uploadFile,
  getUserFiles, // ✅ IMPORTANT
  generateShareLink,
  downloadFile,
  deleteFile,
} = require("../controllers/fileController");

// ================== MULTER CONFIG ==================
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 }, // ✅ 100MB limit
});

// ================== ROUTES ==================

// Upload file
router.post("/upload", protect, upload.single("file"), uploadFile);

// ✅ FIX: Get all user files (THIS FIXES YOUR 404)
router.get("/", protect, getUserFiles);

// Generate share link
router.get("/share/:id", protect, generateShareLink);

// Download file
router.get("/download/:token", downloadFile);

router.delete("/:id", protect, deleteFile);

// Handle file size error
router.use((err, req, res, next) => {
  if (err.code === "LIMIT_FILE_SIZE") {
    return res.status(400).json({
      message: "File too large. Max size is 50MB",
    });
  }
  next(err);
});
module.exports = router;