const express = require("express");
const router = express.Router();
const {
	getMessages,
	uploadMessageImage,
	searchMessages,
	toggleStarMessage,
	forwardMessage,
} = require("../controllers/messageController");
const auth = require("../middleware/auth");
const { messageUpload } = require("../config/cloudinary");

router.get("/:conversationId", auth, getMessages);
router.get("/:conversationId/search", auth, searchMessages);
router.put("/:messageId/star", auth, toggleStarMessage);
router.post("/:messageId/forward", auth, forwardMessage);
router.post("/upload", auth, messageUpload.single("image"), uploadMessageImage);

module.exports = router;
