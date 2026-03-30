const express = require("express");
const router = express.Router();
const {
	searchUsers,
	updateProfile,
	updateSettings,
	updatePassword,
	uploadAvatar,
	deleteAccount,
} = require("../controllers/userController");
const auth = require("../middleware/auth");
const { upload } = require("../config/cloudinary");

router.get("/search", auth, searchUsers);
router.put("/profile", auth, updateProfile);
router.put("/settings", auth, updateSettings);
router.put("/password", auth, updatePassword);
router.post("/avatar", auth, upload.single("avatar"), uploadAvatar);
router.delete("/account", auth, deleteAccount);

module.exports = router;
