const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");
require("dotenv").config();

const authRoutes = require("./routes/authRoutes");
const fileRoutes = require("./routes/fileRoutes");
const startCleanupJob = require("./utils/cleanup");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/files", fileRoutes);

// Test Route
app.get("/", (req, res) => {
  res.send("🚀 Secure File Sharing API is running");
});

// Start Server
const startServer = async () => {
  try {
    // ✅ Connect DB ONCE
    await connectDB();

    // ✅ Start cleanup AFTER DB
    startCleanupJob();

    const PORT = process.env.PORT || 5000;

    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
    });

  } catch (error) {
    console.error("❌ Server failed to start:", error.message);
  }
};

startServer();