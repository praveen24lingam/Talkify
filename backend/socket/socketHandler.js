const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");

const socketToUser = {};
const userConnections = {};

async function notifyContacts(userId, io, data) {
  const profile = await User.findById(userId).select("showLastSeen");
  const canShowLastSeen = profile ? profile.showLastSeen : true;
  const conversations = await Conversation.find({ participants: userId });
  conversations.forEach((c) => {
    const otherId = c.participants.find((p) => p.toString() !== userId);
    if (otherId) {
      io.to(otherId.toString()).emit("presence:update", {
        userId,
        isOnline: data.isOnline,
        lastSeen: canShowLastSeen ? data.lastSeen : null,
        showLastSeen: canShowLastSeen,
      });
    }
  });
}

function initSocket(io) {
  // Authentication middleware
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) return next(new Error("Unauthorized"));

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id;
      next();
    } catch (err) {
      next(new Error("Unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    // 1. Track socket
    socketToUser[socket.id] = socket.userId;
    userConnections[socket.userId] = (userConnections[socket.userId] || 0) + 1;

    // 2. Mark online in DB
    User.findByIdAndUpdate(socket.userId, { isOnline: true }).exec();

    // 3. Join conversation rooms
    Conversation.find({ participants: socket.userId }).then((conversations) => {
      conversations.forEach((c) => socket.join(c._id.toString()));
    });

    // 4. Join personal room
    socket.join(socket.userId);

    // 5. Notify contacts
    notifyContacts(socket.userId, io, { isOnline: true, lastSeen: null });

    // Handle sending a message
    socket.on("message:send", async (data) => {
      const { conversationId, content, messageType, tempId, replyTo } = data;
      console.log(`[Socket] message:send from ${socket.userId} to conv ${conversationId}`);
      const conversation = await Conversation.findOne({
        _id: conversationId,
        participants: socket.userId,
      });
      if (!conversation) return;

      const recipientId = conversation.participants.find(
        (p) => p.toString() !== socket.userId
      );

      const [senderProfile, recipientProfile] = await Promise.all([
        User.findById(socket.userId).select("blockedUsers"),
        recipientId ? User.findById(recipientId).select("blockedUsers") : null,
      ]);

      const senderBlockedRecipient = (senderProfile?.blockedUsers || [])
        .map(String)
        .includes(recipientId?.toString());
      const recipientBlockedSender = (recipientProfile?.blockedUsers || [])
        .map(String)
        .includes(socket.userId);
      if (senderBlockedRecipient || recipientBlockedSender) {
        socket.emit("message:error", { message: "You cannot message this user" });
        return;
      }

      const message = await Message.create({
        conversationId,
        sender: socket.userId,
        content,
        messageType,
        replyTo: replyTo || null,
        status: "sent",
      });

      const populatePaths = [{ path: "sender", select: "_id fullName avatar" }];
      if (replyTo) {
        populatePaths.push({
          path: "replyTo",
          select: "_id content messageType sender deletedForEveryone",
          populate: { path: "sender", select: "_id fullName avatar" },
        });
      }

      const [populatedMessage] = await Promise.all([
        message.populate(populatePaths),
        Conversation.findByIdAndUpdate(conversationId, {
          lastMessage: message._id,
          lastMessageAt: new Date(),
        }),
      ]);

      io.to(conversationId).emit("message:receive", {
        ...populatedMessage.toObject(),
        tempId,
      });

      if (recipientId && userConnections[recipientId.toString()] > 0) {
        const deliveredAt = new Date();
        io.to(socket.userId).emit("message:status", {
          messageId: message._id,
          status: "delivered",
          deliveredAt,
        });
        Message.findByIdAndUpdate(message._id, {
          status: "delivered",
          deliveredAt,
        }).exec();
      }
    });

    // Handle reading messages
    socket.on("message:read", async ({ conversationId }) => {
      const reader = await User.findById(socket.userId).select("showReadReceipts");
      if (!reader || !reader.showReadReceipts) {
        return;
      }

      const messages = await Message.find({
        conversationId,
        sender: { $ne: socket.userId },
        status: { $ne: "read" },
      }).select("_id sender");

      if (messages.length === 0) return;

      const readAt = new Date();
      await Message.updateMany(
        { _id: { $in: messages.map((m) => m._id) } },
        { $set: { status: "read", readAt } }
      );

      for (const msg of messages) {
        io.to(msg.sender.toString()).emit("message:status", {
          messageId: msg._id,
          status: "read",
          readAt,
        });
      }
    });

    // handle typing status
    socket.on("typing:start", ({ conversationId }) => {
      socket.to(conversationId).emit("typing:start", {
        userId: socket.userId,
        conversationId,
      });
    });

    socket.on("typing:stop", ({ conversationId }) => {
      socket.to(conversationId).emit("typing:stop", {
        userId: socket.userId,
        conversationId,
      });
    });

    socket.on("message:react", async ({ messageId, emoji, conversationId }) => {
      const conv = await Conversation.findOne({
        _id: conversationId,
        participants: socket.userId,
      });
      if (!conv) return;

      const message = await Message.findById(messageId);
      if (!message) return;

      const existingIndex = message.reactions.findIndex(
        (r) => r.userId.toString() === socket.userId
      );

      if (existingIndex > -1) {
        const existing = message.reactions[existingIndex];
        if (existing.emoji === emoji) {
          message.reactions.splice(existingIndex, 1);
        } else {
          message.reactions[existingIndex].emoji = emoji;
        }
      } else {
        message.reactions.push({ emoji, userId: socket.userId });
      }

      await message.save();

      io.to(conversationId).emit("message:react:update", {
        messageId,
        reactions: message.reactions,
      });
    });

    socket.on("message:edit", async ({ messageId, content, conversationId }) => {
      const conv = await Conversation.findOne({
        _id: conversationId,
        participants: socket.userId,
      });
      if (!conv) return;

      const message = await Message.findById(messageId);
      if (!message) return;
      if (message.sender.toString() !== socket.userId) return;
      if (message.deletedForEveryone) return;
      if (!content || !content.trim()) return;

      message.content = content.trim();
      message.edited = true;
      message.editedAt = new Date();
      await message.save();

      io.to(conversationId).emit("message:edited", {
        messageId,
        content: message.content,
        edited: message.edited,
        editedAt: message.editedAt,
      });
    });

    socket.on("message:delete", async ({ messageId, conversationId, deleteType }) => {
      const conv = await Conversation.findOne({
        _id: conversationId,
        participants: socket.userId,
      });
      if (!conv) return;

      const message = await Message.findById(messageId);
      if (!message) return;

      if (deleteType === "forMe") {
        await Message.findByIdAndUpdate(messageId, {
          $addToSet: { deletedFor: socket.userId },
        });
        io.to(socket.userId).emit("message:deleted", {
          messageId,
          deleteType: "forMe",
        });
        return;
      }

      if (deleteType === "forEveryone") {
        if (message.sender.toString() !== socket.userId) return;

        message.deletedForEveryone = true;
        message.content = "This message was deleted";
        message.messageType = "text";
        message.edited = false;
        message.editedAt = null;
        message.replyTo = null;
        message.reactions = [];
        await message.save();

        io.to(conversationId).emit("message:deleted", {
          messageId,
          deleteType: "forEveryone",
          content: message.content,
          deletedForEveryone: true,
        });
      }
    });

    // Handle disconnect
    socket.on("disconnect", async () => {
      delete socketToUser[socket.id];
      userConnections[socket.userId] = (userConnections[socket.userId] || 1) - 1;

      if (userConnections[socket.userId] <= 0) {
        delete userConnections[socket.userId];
        const now = new Date();
        await User.findByIdAndUpdate(socket.userId, {
          isOnline: false,
          lastSeen: now,
        });
        notifyContacts(socket.userId, io, { isOnline: false, lastSeen: now });
      }
    });
  });
}

module.exports = { initSocket };
