const express = require("express");
const router = express.Router();
const {
	register,
	login,
	verify,
	forgotPassword,
	resetPassword,
} = require("../controllers/authController");
const auth = require("../middleware/auth");

router.post("/register", register);
router.post("/login", login);
router.post("/forgot-password", forgotPassword);
router.put("/reset-password/:token", resetPassword);
router.get("/verify", auth, verify);

module.exports = router;
