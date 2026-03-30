import { useState, useContext, useRef, useEffect } from "react";
import { AuthContext } from "../context/AuthContext";
import { SocketContext } from "../context/SocketContext";
import api from "../api/axios";
import Picker from "@emoji-mart/react";
import data from "@emoji-mart/data";

export default function MessageInput({
  conversationId,
  setMessages,
  editingMessage,
  setEditingMessage,
  replyMessage,
  setReplyMessage,
}) {
  const { user } = useContext(AuthContext);
  const { socket, isConnected } = useContext(SocketContext);
  const [content, setContent] = useState("");
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const isTypingRef = useRef(false);

  useEffect(() => {
    if (editingMessage) {
      setContent(editingMessage.content || "");
      textareaRef.current?.focus();
    }
  }, [editingMessage]);

  useEffect(() => {
    if (!socket) return;

    const handleMessageError = (payload) => {
      if (payload?.message) {
        alert(payload.message);
      }
    };

    socket.on("message:error", handleMessageError);
    return () => socket.off("message:error", handleMessageError);
  }, [socket]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "24px";
      const scrollHeight = textareaRef.current.scrollHeight;
      // max 4 lines (approx 96px)
      textareaRef.current.style.height = Math.min(scrollHeight, 96) + "px";
    }
  }, [content]);

  const handleKeyDown = (e) => {
    if (!isConnected) return;

    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    } else {
      // Typing logic
      if (!isTypingRef.current) {
        isTypingRef.current = true;
        socket.emit("typing:start", { conversationId });
      }

      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        isTypingRef.current = false;
        socket.emit("typing:stop", { conversationId });
      }, 2000);
    }
  };

  const handleSend = () => {
    if (!content.trim() || !isConnected) return;

    if (editingMessage) {
      socket.emit("message:edit", {
        messageId: editingMessage._id,
        content: content.trim(),
        conversationId,
      });
      setEditingMessage(null);
      setContent("");
      return;
    }

    const tempId = Date.now().toString();

    // 1. Optimistic UI update
    const optimisticMessage = {
      _id: tempId, // temporary
      tempId,
      conversationId,
      sender: user,
      content: content.trim(),
      messageType: "text",
      replyTo: replyMessage || null,
      reactions: [],
      deletedForEveryone: false,
      edited: false,
      status: "sending",
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, optimisticMessage]);

    // 2. Emit event
    socket.emit("message:send", {
      conversationId,
      content: content.trim(),
      messageType: "text",
      replyTo: replyMessage?._id || null,
      tempId,
    });

    // 3. Stop typing and clear input
    clearTimeout(typingTimeoutRef.current);
    isTypingRef.current = false;
    socket.emit("typing:stop", { conversationId });

    setContent("");
    setReplyMessage(null);
    setShowEmojiPicker(false);
    if (textareaRef.current) {
      textareaRef.current.style.height = "24px";
      textareaRef.current.focus();
    }
  };

  const handleEmojiSelect = (emoji) => {
    setContent((prev) => prev + emoji.native);
    textareaRef.current?.focus();
  };

  const handleImagePick = () => {
    if (!isConnected || uploadingImage) return;
    fileInputRef.current?.click();
  };

  const handleImageChange = async (e) => {
    const file = e.target.files[0];
    if (!file || !isConnected) return;

    const tempId = Date.now().toString();
    const localUrl = URL.createObjectURL(file);

    const optimisticMessage = {
      _id: tempId,
      tempId,
      conversationId,
      sender: user,
      content: localUrl,
      messageType: "image",
      replyTo: replyMessage || null,
      reactions: [],
      deletedForEveryone: false,
      edited: false,
      status: "sending",
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, optimisticMessage]);
    setUploadingImage(true);

    try {
      const formData = new FormData();
      formData.append("image", file);
      formData.append("conversationId", conversationId);
      formData.append("tempId", tempId);
      if (replyMessage?._id) {
        formData.append("replyTo", replyMessage._id);
      }

      await api.post("/api/messages/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setReplyMessage(null);
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.tempId !== tempId));
      alert("Image upload failed");
    } finally {
      setUploadingImage(false);
      e.target.value = "";
    }
  };

  return (
    <div className="bg-surfaceElevated p-3 pb-[calc(12px+env(safe-area-inset-bottom))] shrink-0 relative">
      {(editingMessage || replyMessage) && (
        <div className="mb-2 bg-surface border border-border rounded-lg px-3 py-2 text-xs text-textSecondary">
          {editingMessage ? (
            <div className="flex justify-between items-center">
              <div>
                <p className="font-semibold text-textPrimary">Editing message</p>
                <p className="truncate max-w-[230px]">{editingMessage.content}</p>
              </div>
              <button
                onClick={() => {
                  setEditingMessage(null);
                  setContent("");
                }}
                className="text-danger text-xs"
              >
                Cancel
              </button>
            </div>
          ) : (
            <div className="flex justify-between items-center">
              <div>
                <p className="font-semibold text-textPrimary">Replying to</p>
                <p className="truncate max-w-[230px]">
                  {replyMessage.messageType === "image" ? "Image" : replyMessage.content}
                </p>
              </div>
              <button
                onClick={() => setReplyMessage(null)}
                className="text-danger text-xs"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      )}

      <div className="flex items-end gap-2">
        <input
          type="file"
          ref={fileInputRef}
          accept="image/*"
          className="hidden"
          onChange={handleImageChange}
        />

        <button
          onClick={handleImagePick}
          disabled={!isConnected || uploadingImage}
          className="w-11 h-11 rounded-full flex items-center justify-center bg-surface text-textSecondary hover:text-textPrimary border border-border disabled:opacity-50"
        >
          📎
        </button>

        <button
          onClick={() => setShowEmojiPicker((prev) => !prev)}
          disabled={!isConnected}
          className="w-11 h-11 rounded-full flex items-center justify-center bg-surface text-textSecondary hover:text-textPrimary border border-border disabled:opacity-50"
        >
          😊
        </button>

        <div className="flex-1 bg-surface rounded-2xl flex items-end px-4 py-2 shadow-sm border border-transparent focus-within:border-border min-h-[44px]">
          <textarea
            ref={textareaRef}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              isConnected
                ? editingMessage
                  ? "Edit your message"
                  : "Type a message"
                : "You're offline reconnecting..."
            }
            disabled={!isConnected}
            className="w-full bg-transparent resize-none outline-none max-h-24 py-1 text-textPrimary placeholder:text-textMuted"
            rows={1}
            style={{ minHeight: "24px" }}
          />
        </div>

        <button
          onClick={handleSend}
          disabled={!content.trim() || !isConnected}
          className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 transition-colors ${
            content.trim() && isConnected
              ? "bg-accent text-white hover:bg-accentHover shadow-sm cursor-pointer"
              : "bg-surfaceElevated text-textMuted cursor-not-allowed"
          }`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 translate-x-[1px]" viewBox="0 0 20 20" fill="currentColor">
            <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
          </svg>
        </button>
      </div>

      {showEmojiPicker && (
        <div className="absolute bottom-16 left-16 z-40">
          <Picker data={data} onEmojiSelect={handleEmojiSelect} theme="light" />
        </div>
      )}
    </div>
  );
}
