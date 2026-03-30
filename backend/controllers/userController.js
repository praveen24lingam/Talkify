const User = require("../models/User");
const bcrypt = require("bcryptjs");
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");

async function searchUsers(req, res) {
  const { query } = req.query;

  const me = await User.findById(req.user.id).select("blockedUsers");
  const blockedUsers = (me?.blockedUsers || []).map((id) => id.toString());
  const blockedMeUsers = await User.find({ blockedUsers: req.user.id }).select("_id");
  const blockedMeIds = blockedMeUsers.map((u) => u._id.toString());

  if (!query || query.length < 2) {
    return res.status(400).json({ message: "Query must be at least 2 characters" });
  }

  const users = await User.find({
    fullName: { $regex: query, $options: "i" },
    _id: { $nin: [req.user.id, ...blockedUsers, ...blockedMeIds] },
  })
    .select("_id fullName email avatar isOnline")
    .limit(10);

  res.json(users);
}
async function updateProfile(req, res) {
  const { fullName } = req.body;
  const user = await User.findById(req.user.id);
  if (!user) return res.status(404).json({ message: "User not found" });
  if (fullName) user.fullName = fullName.trim();
  await user.save();
  const { password, ...rest } = user.toObject();
  res.json(rest);
}

async function updateSettings(req, res) {
  const { showLastSeen, showReadReceipts, soundEnabled } = req.body;
  const user = await User.findById(req.user.id);

  if (!user) return res.status(404).json({ message: "User not found" });

  if (typeof showLastSeen === "boolean") {
    user.showLastSeen = showLastSeen;
  }
  if (typeof showReadReceipts === "boolean") {
    user.showReadReceipts = showReadReceipts;
  }
  if (typeof soundEnabled === "boolean") {
    user.soundEnabled = soundEnabled;
  }

  await user.save();
  const { password, ...rest } = user.toObject();
  res.json(rest);
}

async function deleteAccount(req, res) {
  const { password } = req.body;

  if (!password) {
    return res.status(400).json({ message: "Password is required" });
  }

  const user = await User.findById(req.user.id);
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    return res.status(400).json({ message: "Password is incorrect" });
  }

  const conversations = await Conversation.find({ participants: req.user.id }).select("_id");
  const conversationIds = conversations.map((c) => c._id);

  await Message.deleteMany({
    $or: [{ sender: req.user.id }, { conversationId: { $in: conversationIds } }],
  });
  await Conversation.deleteMany({ participants: req.user.id });
  await User.updateMany(
    { blockedUsers: req.user.id },
    { $pull: { blockedUsers: req.user.id } }
  );
  await User.findByIdAndDelete(req.user.id);

  res.json({ message: "Account deleted" });
}

async function updatePassword(req, res) {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res
      .status(400)
      .json({ message: "currentPassword and newPassword are required" });
  }

  if (newPassword.length < 6) {
    return res.status(400).json({ message: "New password must be at least 6 characters" });
  }

  const user = await User.findById(req.user.id);
  if (!user) return res.status(404).json({ message: "User not found" });

  const isMatch = await bcrypt.compare(currentPassword, user.password);
  if (!isMatch) {
    return res.status(400).json({ message: "Current password is incorrect" });
  }

  user.password = await bcrypt.hash(newPassword, 10);
  await user.save();

  res.json({ message: "Password updated successfully" });
}

async function uploadAvatar(req, res) {
  if (!req.file) return res.status(400).json({ message: "No file uploaded" });
  const user = await User.findByIdAndUpdate(
    req.user.id,
    { avatar: req.file.path },
    { new: true }
  ).select("-password");
  res.json(user);
}

module.exports = {
  searchUsers,
  updateProfile,
  updateSettings,
  updatePassword,
  uploadAvatar,
  deleteAccount,
};
