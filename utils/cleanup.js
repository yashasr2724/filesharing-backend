const File = require("../models/File");
const fs = require("fs");

// Run every 5 minutes
const startCleanupJob = () => {
  setInterval(async () => {
    try {
      const expiredFiles = await File.find({
        expiresAt: { $lt: new Date() },
      });

      for (let file of expiredFiles) {
        // Delete file from disk
        if (fs.existsSync(file.path)) {
          fs.unlinkSync(file.path);
        }

        // Delete from DB
        await File.findByIdAndDelete(file._id);

        console.log("Deleted expired file:", file.filename);
      }
    } catch (err) {
      console.error("Cleanup error:", err.message);
    }
  }, 5 * 60 * 1000); // every 5 minutes
};

module.exports = startCleanupJob;