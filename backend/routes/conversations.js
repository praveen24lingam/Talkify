const express = require("express");
const router = express.Router();
const {
	getConversations,
	createOrGetConversation,
	togglePinConversation,
	toggleMuteConversation,
	deleteConversation,
	toggleBlockUser,
} = require("../controllers/conversationController");
const auth = require("../middleware/auth");

router.get("/", auth, getConversations);
router.post("/", auth, createOrGetConversation);
router.put("/:conversationId/pin", auth, togglePinConversation);
router.put("/:conversationId/mute", auth, toggleMuteConversation);
router.delete("/:conversationId", auth, deleteConversation);
router.put("/block/:targetUserId", auth, toggleBlockUser);

module.exports = router;
