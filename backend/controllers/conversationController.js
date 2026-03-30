const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const User = require("../models/User");

// populate helper so we don't repeat it
async function populateConversation(conv) {
  return conv.populate([
    { path: "participants", select: "_id fullName avatar isOnline lastSeen showLastSeen" },
    { path: "lastMessage", select: "content messageType sender createdAt status" },
  ]);
}

async function getConversations(req, res) {
  let convs = await Conversation.find({ participants: req.user.id })
    .populate("participants", "_id fullName avatar isOnline lastSeen showLastSeen")
    .populate("lastMessage", "content messageType sender createdAt status")
    .sort({ lastMessageAt: -1 });

  // Add unreadCount to each conversation
  const result = await Promise.all(
    convs.map(async (conv) => {
      const unreadCount = await Message.countDocuments({
        conversationId: conv._id,
        sender: { $ne: req.user.id },
        status: { $ne: "read" },
      });
      const item = conv.toObject();
      return {
        ...item,
        unreadCount,
        isPinned: (item.pinnedBy || []).map(String).includes(req.user.id),
        isMuted: (item.mutedBy || []).map(String).includes(req.user.id),
      };
    })
  );

  result.sort((a, b) => {
    if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
    return new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime();
  });

  res.json(result);
}

async function createOrGetConversation(req, res) {
  const { participantId } = req.body;

  if (!participantId) {
    return res.status(400).json({ message: "participantId is required" });
  }
  if (participantId === req.user.id) {
    return res.status(400).json({ message: "Cannot start conversation with yourself" });
  }

  const [me, other] = await Promise.all([
    User.findById(req.user.id).select("blockedUsers"),
    User.findById(participantId).select("blockedUsers"),
  ]);

  if (!other) {
    return res.status(404).json({ message: "User not found" });
  }

  const iBlocked = (me?.blockedUsers || []).map(String).includes(participantId);
  const blockedMe = (other.blockedUsers || []).map(String).includes(req.user.id);
  if (iBlocked || blockedMe) {
    return res.status(403).json({ message: "Conversation is blocked" });
  }

  // Check if already exists
  let conv = await Conversation.findOne({
    participants: { $all: [req.user.id, participantId] },
  });

  if (!conv) {
    conv = await Conversation.create({
      participants: [req.user.id, participantId],
    });
  }

  await conv.populate([
    { path: "participants", select: "_id fullName avatar isOnline lastSeen showLastSeen" },
    { path: "lastMessage", select: "content messageType sender createdAt status" },
  ]);

  const item = conv.toObject();
  res.json({
    ...item,
    unreadCount: 0,
    isPinned: (item.pinnedBy || []).map(String).includes(req.user.id),
    isMuted: (item.mutedBy || []).map(String).includes(req.user.id),
  });
}

async function togglePinConversation(req, res) {
  const { conversationId } = req.params;
  const conv = await Conversation.findOne({
    _id: conversationId,
    participants: req.user.id,
  });

  if (!conv) {
    return res.status(404).json({ message: "Conversation not found" });
  }

  const hasPinned = conv.pinnedBy.map(String).includes(req.user.id);
  if (hasPinned) {
    conv.pinnedBy = conv.pinnedBy.filter((id) => id.toString() !== req.user.id);
  } else {
    conv.pinnedBy.push(req.user.id);
  }

  await conv.save();
  res.json({ isPinned: !hasPinned });
}

async function toggleMuteConversation(req, res) {
  const { conversationId } = req.params;
  const conv = await Conversation.findOne({
    _id: conversationId,
    participants: req.user.id,
  });

  if (!conv) {
    return res.status(404).json({ message: "Conversation not found" });
  }

  const hasMuted = conv.mutedBy.map(String).includes(req.user.id);
  if (hasMuted) {
    conv.mutedBy = conv.mutedBy.filter((id) => id.toString() !== req.user.id);
  } else {
    conv.mutedBy.push(req.user.id);
  }

  await conv.save();
  res.json({ isMuted: !hasMuted });
}

async function deleteConversation(req, res) {
  const { conversationId } = req.params;
  const conv = await Conversation.findOne({
    _id: conversationId,
    participants: req.user.id,
  });

  if (!conv) {
    return res.status(404).json({ message: "Conversation not found" });
  }

  await Message.deleteMany({ conversationId: conv._id });
  await Conversation.findByIdAndDelete(conv._id);

  res.json({ message: "Conversation deleted" });
}

async function toggleBlockUser(req, res) {
  const { targetUserId } = req.params;

  if (targetUserId === req.user.id) {
    return res.status(400).json({ message: "Cannot block yourself" });
  }

  const me = await User.findById(req.user.id);
  if (!me) {
    return res.status(404).json({ message: "User not found" });
  }

  const alreadyBlocked = me.blockedUsers.map(String).includes(targetUserId);
  if (alreadyBlocked) {
    me.blockedUsers = me.blockedUsers.filter((id) => id.toString() !== targetUserId);
  } else {
    me.blockedUsers.push(targetUserId);
  }
  await me.save();

  res.json({ blocked: !alreadyBlocked });
}

module.exports = {
  getConversations,
  createOrGetConversation,
  togglePinConversation,
  toggleMuteConversation,
  deleteConversation,
  toggleBlockUser,
};
