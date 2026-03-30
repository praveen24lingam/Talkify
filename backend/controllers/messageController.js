const Message = require("../models/Message");
const Conversation = require("../models/Conversation");

async function getMessages(req, res) {
  const { conversationId } = req.params;
  const page = Math.max(parseInt(req.query.page || "1", 10), 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit || "50", 10), 1), 50);
  const skip = (page - 1) * limit;

  // Make sure user is part of this conversation
  const conv = await Conversation.findById(conversationId);
  if (!conv || !conv.participants.map(String).includes(req.user.id)) {
    return res.status(403).json({ message: "Not allowed" });
  }

  const total = await Message.countDocuments({
    conversationId,
    deletedFor: { $nin: [req.user.id] },
  });

  const messages = await Message.find({
    conversationId,
    deletedFor: { $nin: [req.user.id] },
  })
    .populate("sender", "_id fullName avatar")
    .populate({
      path: "replyTo",
      select: "_id content messageType sender deletedForEveryone",
      populate: { path: "sender", select: "_id fullName avatar" },
    })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  res.json({
    messages: messages.reverse(),
    page,
    limit,
    hasMore: total > skip + messages.length,
  });
}

async function uploadMessageImage(req, res) {
  const { conversationId, tempId, replyTo } = req.body;

  if (!req.file) {
    return res.status(400).json({ message: "No image uploaded" });
  }

  const conversation = await Conversation.findOne({
    _id: conversationId,
    participants: req.user.id,
  });

  if (!conversation) {
    return res.status(403).json({ message: "Not allowed" });
  }

  const message = await Message.create({
    conversationId,
    sender: req.user.id,
    content: req.file.path,
    messageType: "image",
    status: "sent",
    replyTo: replyTo || null,
  });

  await Conversation.findByIdAndUpdate(conversationId, {
    lastMessage: message._id,
    lastMessageAt: new Date(),
  });

  await message.populate("sender", "_id fullName avatar");
  await message.populate({
    path: "replyTo",
    select: "_id content messageType sender deletedForEveryone",
    populate: { path: "sender", select: "_id fullName avatar" },
  });

  const io = req.app.get("io");
  io.to(conversationId).emit("message:receive", {
    ...message.toObject(),
    tempId,
  });

  res.json(message);
}

async function searchMessages(req, res) {
  const { conversationId } = req.params;
  const q = (req.query.q || "").trim();

  if (!q) {
    return res.status(400).json({ message: "Search query is required" });
  }

  const conv = await Conversation.findById(conversationId).select("participants");
  if (!conv || !conv.participants.map(String).includes(req.user.id)) {
    return res.status(403).json({ message: "Not allowed" });
  }

  const results = await Message.find({
    conversationId,
    deletedFor: { $nin: [req.user.id] },
    deletedForEveryone: false,
    content: { $regex: q, $options: "i" },
  })
    .populate("sender", "_id fullName avatar")
    .sort({ createdAt: -1 })
    .limit(30);

  res.json(results);
}

async function toggleStarMessage(req, res) {
  const { messageId } = req.params;

  const message = await Message.findById(messageId);
  if (!message) {
    return res.status(404).json({ message: "Message not found" });
  }

  const conv = await Conversation.findById(message.conversationId).select("participants");
  if (!conv || !conv.participants.map(String).includes(req.user.id)) {
    return res.status(403).json({ message: "Not allowed" });
  }

  const hasStarred = message.starredBy.map(String).includes(req.user.id);
  if (hasStarred) {
    message.starredBy = message.starredBy.filter((id) => id.toString() !== req.user.id);
  } else {
    message.starredBy.push(req.user.id);
  }
  await message.save();

  res.json({ messageId: message._id, starred: !hasStarred });
}

async function forwardMessage(req, res) {
  const { messageId } = req.params;
  const { conversationId } = req.body;

  if (!conversationId) {
    return res.status(400).json({ message: "conversationId is required" });
  }

  const original = await Message.findById(messageId);
  if (!original) {
    return res.status(404).json({ message: "Message not found" });
  }

  const [sourceConv, targetConv] = await Promise.all([
    Conversation.findById(original.conversationId).select("participants"),
    Conversation.findById(conversationId).select("participants"),
  ]);

  if (!sourceConv || !sourceConv.participants.map(String).includes(req.user.id)) {
    return res.status(403).json({ message: "Not allowed" });
  }

  if (!targetConv || !targetConv.participants.map(String).includes(req.user.id)) {
    return res.status(403).json({ message: "Target conversation not allowed" });
  }

  const newMessage = await Message.create({
    conversationId,
    sender: req.user.id,
    content: original.content,
    messageType: original.messageType,
    status: "sent",
  });

  await Conversation.findByIdAndUpdate(conversationId, {
    lastMessage: newMessage._id,
    lastMessageAt: new Date(),
  });

  await newMessage.populate("sender", "_id fullName avatar");

  const io = req.app.get("io");
  io.to(conversationId).emit("message:receive", newMessage.toObject());

  res.json(newMessage);
}

module.exports = {
  getMessages,
  uploadMessageImage,
  searchMessages,
  toggleStarMessage,
  forwardMessage,
};
