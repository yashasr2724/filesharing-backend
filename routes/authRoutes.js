const express = require("express");
const router = express.Router();

// const { registerUser } = require("../controllers/authController");
const { registerUser, loginUser } = require("../controllers/authController");
// Register route
router.post("/register", registerUser);
router.post("/login", loginUser);
module.exports = router;