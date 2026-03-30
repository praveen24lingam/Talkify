import { useState, useEffect, useContext, useRef } from "react";
import axios from "../api/axios";
import { AuthContext } from "../context/AuthContext";
import { SocketContext } from "../context/SocketContext";
import dayjs from "dayjs";
import ChatHeader from "./ChatHeader";
import MessageInput from "./MessageInput";

export default function MessageArea({ conversation, onBack }) {
  const { user, updateUser } = useContext(AuthContext);
  const { socket } = useContext(SocketContext);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [showScrollBtn, setShowScrollBtn] = useState(false);
  const [hoveredMessageId, setHoveredMessageId] = useState(null);
  const [menu, setMenu] = useState(null);
  const [copiedMessageId, setCopiedMessageId] = useState(null);
  const [editingMessage, setEditingMessage] = useState(null);
  const [replyMessage, setReplyMessage] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  
  const scrollRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const otherUser = conversation.participants.find((p) => p._id !== user._id) || user;
  const isBlocked = (user.blockedUsers || []).includes(otherUser._id);

  // Fetch messages and mark as read
  const fetchMessages = async (nextPage = 1, reset = true) => {
    if (reset) {
      setLoading(true);
      setError(false);
    } else {
      setLoadingMore(true);
    }

    const previousHeight = scrollRef.current?.scrollHeight || 0;

    try {
      const res = await axios.get(`/api/messages/${conversation._id}?page=${nextPage}&limit=50`);
      const incoming = res.data.messages || [];

      if (reset) {
        setMessages(incoming);
        setTimeout(scrollToBottom, 30);
      } else {
        setMessages((prev) => [...incoming, ...prev]);
        setTimeout(() => {
          if (!scrollRef.current) return;
          const currentHeight = scrollRef.current.scrollHeight;
          scrollRef.current.scrollTop = currentHeight - previousHeight;
        }, 0);
      }

      setPage(res.data.page || nextPage);
      setHasMore(!!res.data.hasMore);
      if (socket) socket.emit("message:read", { conversationId: conversation._id });
    } catch (err) {
      setError(true);
    } finally {
      if (reset) {
        setLoading(false);
      } else {
        setLoadingMore(false);
      }
    }
  };

  useEffect(() => {
    setPage(1);
    setHasMore(true);
    fetchMessages(1, true);
  }, [conversation._id, socket]);

  // Socket listeners
  useEffect(() => {
    if (!socket) return;
    
    const handleRecv = (msg) => {
      if (msg.conversationId !== conversation._id) return;
      
      setMessages((prev) => {
        // Replace optimistic message if it has a tempId
        if (msg.tempId) {
          const index = prev.findIndex((m) => m.tempId === msg.tempId);
          if (index > -1) {
            const next = [...prev];
            next[index] = msg;
            return next;
          }
        }
        return [...prev, msg];
      });

      // Mark as read immediately since we are looking at them
      if (msg.sender._id !== user._id) {
        socket.emit("message:read", { conversationId: conversation._id });
      }

      // Scroll logic
      const el = scrollRef.current;
      if (el && el.scrollHeight - el.scrollTop - el.clientHeight < 100) {
        setTimeout(scrollToBottom, 50);
      } else {
        setShowScrollBtn(true);
      }
    };

    const handleStatus = ({ messageId, status }) => {
      setMessages((prev) =>
        prev.map((m) => (m._id === messageId ? { ...m, status } : m))
      );
    };

    const handleReactionUpdate = ({ messageId, reactions }) => {
      setMessages((prev) =>
        prev.map((m) => (m._id === messageId ? { ...m, reactions } : m))
      );
    };

    const handleMessageEdited = ({ messageId, content, edited, editedAt }) => {
      setMessages((prev) =>
        prev.map((m) =>
          m._id === messageId ? { ...m, content, edited, editedAt } : m
        )
      );
    };

    const handleMessageDeleted = ({ messageId, deleteType, content, deletedForEveryone }) => {
      if (deleteType === "forMe") {
        setMessages((prev) => prev.filter((m) => m._id !== messageId));
        return;
      }

      setMessages((prev) =>
        prev.map((m) =>
          m._id === messageId
            ? {
                ...m,
                content: content || "This message was deleted",
                deletedForEveryone: !!deletedForEveryone,
                messageType: "text",
                reactions: [],
                replyTo: null,
                edited: false,
                editedAt: null,
              }
            : m
        )
      );
    };

    const handleTypingStart = ({ conversationId, userId }) => {
      if (conversationId === conversation._id && userId !== user._id) {
        setIsTyping(true);
        clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = setTimeout(() => setIsTyping(false), 3000);
      }
    };

    const handleTypingStop = ({ conversationId }) => {
      if (conversationId === conversation._id) setIsTyping(false);
    };

    socket.on("message:receive", handleRecv);
    socket.on("message:status", handleStatus);
    socket.on("message:react:update", handleReactionUpdate);
    socket.on("message:edited", handleMessageEdited);
    socket.on("message:deleted", handleMessageDeleted);
    socket.on("typing:start", handleTypingStart);
    socket.on("typing:stop", handleTypingStop);

    return () => {
      socket.off("message:receive", handleRecv);
      socket.off("message:status", handleStatus);
      socket.off("message:react:update", handleReactionUpdate);
      socket.off("message:edited", handleMessageEdited);
      socket.off("message:deleted", handleMessageDeleted);
      socket.off("typing:start", handleTypingStart);
      socket.off("typing:stop", handleTypingStop);
    };
  }, [socket, conversation._id, user._id]);

  useEffect(() => {
    const closeMenu = () => setMenu(null);
    window.addEventListener("click", closeMenu);
    return () => window.removeEventListener("click", closeMenu);
  }, []);

  const scrollToBottom = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      setShowScrollBtn(false);
    }
  };

  const handleScroll = (e) => {
    const el = e.target;

    if (el.scrollTop < 60 && hasMore && !loadingMore && !loading) {
      fetchMessages(page + 1, false);
    }

    if (el.scrollHeight - el.scrollTop - el.clientHeight < 100) {
      setShowScrollBtn(false);
    }
  };

  // Helper formats
  const renderDate = (date) => {
    const d = dayjs(date);
    if (d.isSame(dayjs(), "day")) return "Today";
    if (d.isSame(dayjs().subtract(1, "day"), "day")) return "Yesterday";
    return d.format("DD/MM/YYYY");
  };

  const getSenderId = (msg) => {
    if (!msg?.sender) return null;
    return typeof msg.sender === "string" ? msg.sender : msg.sender._id;
  };

  const quickReactions = ["👍", "❤️", "😂", "😮", "😢", "😡"];

  const groupReactions = (reactions = []) => {
    const map = {};
    reactions.forEach((r) => {
      map[r.emoji] = (map[r.emoji] || 0) + 1;
    });
    return Object.entries(map);
  };

  const handleReact = (msg, emoji) => {
    if (!socket) return;
    socket.emit("message:react", {
      messageId: msg._id,
      emoji,
      conversationId: conversation._id,
    });
  };

  const handleCopy = async (msg) => {
    if (msg.messageType !== "text") return;
    try {
      await navigator.clipboard.writeText(msg.content || "");
      setCopiedMessageId(msg._id);
      setTimeout(() => setCopiedMessageId(null), 1200);
    } catch (err) {
      console.error("Copy failed", err);
    }
  };

  const handleDelete = (msg, deleteType) => {
    if (!socket) return;
    socket.emit("message:delete", {
      messageId: msg._id,
      conversationId: conversation._id,
      deleteType,
    });
    setMenu(null);
  };

  const jumpToMessage = (messageId) => {
    const node = document.getElementById(`msg-${messageId}`);
    if (node) {
      node.scrollIntoView({ behavior: "smooth", block: "center" });
      node.classList.add("ring-2", "ring-accent");
      setTimeout(() => node.classList.remove("ring-2", "ring-accent"), 800);
    }
  };

  const handleToggleStar = async (msg) => {
    try {
      const res = await axios.put(`/api/messages/${msg._id}/star`);
      setMessages((prev) =>
        prev.map((m) =>
          m._id === msg._id
            ? {
                ...m,
                starredBy: res.data.starred
                  ? [...(m.starredBy || []), user._id]
                  : (m.starredBy || []).filter((id) => id !== user._id),
              }
            : m
        )
      );
    } catch (err) {
      alert("Could not update star");
    }
  };

  const handleForward = async (msg) => {
    try {
      const res = await axios.get("/api/conversations");
      const choices = res.data.filter((c) => c._id !== conversation._id);
      if (!choices.length) {
        alert("No other conversation to forward");
        return;
      }

      const promptText = choices
        .map((c, index) => {
          const other = c.participants.find((p) => p._id !== user._id);
          return `${index + 1}. ${other?.fullName || "Unknown"}`;
        })
        .join("\n");

      const selection = window.prompt(`Forward to:\n${promptText}\n\nEnter number`);
      const index = Number(selection) - 1;
      if (Number.isNaN(index) || index < 0 || index >= choices.length) return;

      await axios.post(`/api/messages/${msg._id}/forward`, {
        conversationId: choices[index]._id,
      });
      alert("Message forwarded");
    } catch (err) {
      alert("Forward failed");
    }
  };

  const handleConversationSearch = async () => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    setSearching(true);
    try {
      const res = await axios.get(
        `/api/messages/${conversation._id}/search?q=${encodeURIComponent(searchQuery.trim())}`
      );
      setSearchResults(res.data);
    } catch (err) {
      alert("Search failed");
    } finally {
      setSearching(false);
    }
  };

  const handleToggleBlock = async () => {
    try {
      const res = await axios.put(`/api/conversations/block/${otherUser._id}`);
      const prevBlocked = user.blockedUsers || [];
      const nextBlocked = res.data.blocked
        ? [...prevBlocked, otherUser._id]
        : prevBlocked.filter((id) => id !== otherUser._id);
      updateUser({ ...user, blockedUsers: nextBlocked });
    } catch (err) {
      alert("Could not update block state");
    }
  };

  return (
    <div className="flex flex-col h-full relative">
      <ChatHeader
        conversation={conversation}
        user={user}
        onBack={onBack}
        onToggleSearch={() => setSearchOpen((prev) => !prev)}
        onToggleBlock={handleToggleBlock}
        isBlocked={isBlocked}
      />

      {searchOpen && (
        <div className="px-4 py-2 bg-surface border-b border-border flex items-center gap-2">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search in conversation"
            className="flex-1 bg-background border border-border rounded-lg px-3 py-2 text-sm outline-none focus:border-accent"
          />
          <button
            onClick={handleConversationSearch}
            className="px-3 py-2 bg-accent text-white rounded-lg text-sm"
          >
            {searching ? "Searching..." : "Search"}
          </button>
        </div>
      )}

      {searchOpen && searchResults.length > 0 && (
        <div className="max-h-36 overflow-y-auto bg-surface border-b border-border px-4 py-2 space-y-2">
          {searchResults.map((result) => (
            <button
              key={result._id}
              onClick={() => jumpToMessage(result._id)}
              className="w-full text-left text-sm bg-background border border-border rounded-md px-2 py-1"
            >
              <span className="font-medium">{result.sender?.fullName}: </span>
              <span className="text-textSecondary">{result.content}</span>
            </button>
          ))}
        </div>
      )}

      <div 
        ref={scrollRef} 
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto p-4 space-y-3 bg-chatBg"
      >
        {loadingMore && (
          <div className="text-center text-xs text-textSecondary">Loading older messages...</div>
        )}

        {loading && messages.length === 0 && (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className={`flex ${i % 2 === 0 ? "justify-end" : "justify-start"}`}>
                <div className={`w-48 h-12 bg-surfaceElevated/80 rounded-2xl animate-pulse ${i % 2 === 0 ? "rounded-tr-sm" : "rounded-tl-sm"}`}></div>
              </div>
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="text-center p-4 bg-surface rounded shadow-sm max-w-sm mx-auto mt-4">
            <p className="text-danger font-medium mb-3">Failed to load messages.</p>
            <button onClick={fetchMessages} className="bg-accent text-white px-4 py-1.5 rounded-lg hover:bg-accentHover transition-colors">
              Try again
            </button>
          </div>
        )}

        {/* Show optimistic messages even if loading */}
        {(messages.length > 0) && messages.map((msg, i) => {
          const isSent = getSenderId(msg) === user._id;
          const showDate = i === 0 || !dayjs(messages[i-1].createdAt).isSame(msg.createdAt, "day");
          const reactionGroups = groupReactions(msg.reactions);
          const isDeleted = msg.deletedForEveryone;
          const isStarred = (msg.starredBy || []).includes(user._id);

          return (
            <div key={msg._id || msg.tempId} id={`msg-${msg._id || msg.tempId}`} className="flex flex-col">
              {showDate && (
                <div className="flex justify-center my-2">
                  <span className="bg-surfaceElevated px-3 py-1 rounded-lg text-xs font-medium text-textSecondary uppercase shadow-sm">
                    {renderDate(msg.createdAt)}
                  </span>
                </div>
              )}
              
              <div
                className={`flex ${isSent ? "justify-end" : "justify-start"}`}
                onMouseEnter={() => setHoveredMessageId(msg._id)}
                onMouseLeave={() => setHoveredMessageId(null)}
                onContextMenu={(e) => {
                  e.preventDefault();
                  setMenu({
                    x: e.clientX,
                    y: e.clientY,
                    messageId: msg._id,
                  });
                }}
              >
                <div 
                  className={`relative px-3 pt-2 pb-6 min-w-[80px] max-w-[70%] shadow-sm ${
                    isSent 
                      ? "bg-sentBubble text-sentBubbleText rounded-2xl rounded-tr-sm ml-auto" 
                      : "bg-surface text-textPrimary rounded-2xl rounded-tl-sm"
                  }`}
                >
                  {msg.replyTo && (
                    <button
                      onClick={() => jumpToMessage(msg.replyTo._id || msg.replyTo)}
                      className="w-full text-left mb-2 p-2 rounded-lg bg-black/10 text-xs"
                    >
                      <p className="font-semibold">
                        {msg.replyTo?.sender?.fullName || "Replied message"}
                      </p>
                      <p className="truncate opacity-80">
                        {msg.replyTo?.deletedForEveryone
                          ? "This message was deleted"
                          : msg.replyTo?.messageType === "image"
                          ? "Image"
                          : msg.replyTo?.content}
                      </p>
                    </button>
                  )}

                  {msg.messageType === "image" && !isDeleted ? (
                    <img
                      src={msg.content}
                      alt="shared"
                      className="max-w-full rounded-lg cursor-pointer"
                      onClick={() => window.open(msg.content, "_blank")}
                    />
                  ) : (
                    <p className={`break-words text-sm leading-relaxed ${isDeleted ? "italic opacity-75" : ""}`}>
                      {msg.content}
                    </p>
                  )}

                  {!isDeleted && msg.edited && (
                    <p className="text-[10px] opacity-70 mt-1">edited</p>
                  )}

                  {isStarred && (
                    <p className="text-[10px] mt-1">⭐ Starred</p>
                  )}

                  {!isDeleted && hoveredMessageId === msg._id && (
                    <div className="absolute -top-9 left-1/2 -translate-x-1/2 bg-surface border border-border rounded-full px-2 py-1 flex items-center gap-1 shadow">
                      {quickReactions.map((emoji) => (
                        <button
                          key={emoji}
                          onClick={() => handleReact(msg, emoji)}
                          className="text-sm hover:scale-110"
                        >
                          {emoji}
                        </button>
                      ))}
                      <button
                        onClick={() => setReplyMessage(msg)}
                        className="text-[11px] px-1 text-textSecondary"
                      >
                        ↩
                      </button>
                    </div>
                  )}

                  {reactionGroups.length > 0 && (
                    <div className="absolute -bottom-5 left-2 flex items-center gap-1 bg-surface border border-border rounded-full px-2 py-0.5 shadow-sm">
                      {reactionGroups.map(([emoji, count]) => (
                        <button
                          key={emoji}
                          onClick={() => handleReact(msg, emoji)}
                          className="text-[11px]"
                        >
                          {emoji} {count}
                        </button>
                      ))}
                    </div>
                  )}
                  
                  <div className="absolute right-2 bottom-1 flex items-center gap-1">
                    <span className="text-[10px] text-black/40">
                      {dayjs(msg.createdAt).format("h:mm A")}
                    </span>
                    {isSent && (
                      <span className={`text-[12px] flex items-center ${msg.status === "read" ? "text-blue-500" : "text-black/30"}`}>
                        {msg.status === "sent" ? "✓" : msg.status === "delivered" || msg.status === "read" ? "✓✓" : "◷"}
                      </span>
                    )}
                  </div>

                  {copiedMessageId === msg._id && (
                    <span className="absolute -right-2 -top-6 text-[11px] bg-surface border border-border rounded px-1.5 py-0.5 shadow">
                      Copied!
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {!loading && !error && messages.length === 0 && (
          <div className="text-center p-4 bg-chatEmptyBg text-chatEmptyText rounded mx-auto max-w-sm shadow-sm text-sm">
            Start your conversation with {conversation.participants.find(p=>p._id!==user._id)?.fullName || "them"}
          </div>
        )}

        {isTyping && (
          <div className="bg-surface w-16 px-3 py-2 rounded-2xl rounded-tl-sm shadow-sm flex items-center gap-1">
            <div className="w-1.5 h-1.5 bg-textMuted rounded-full animate-bounce"></div>
            <div className="w-1.5 h-1.5 bg-textMuted rounded-full animate-bounce" style={{animationDelay: "0.2s"}}></div>
            <div className="w-1.5 h-1.5 bg-textMuted rounded-full animate-bounce" style={{animationDelay: "0.4s"}}></div>
          </div>
        )}
      </div>

      {showScrollBtn && (
        <button 
          onClick={scrollToBottom}
          className="absolute bottom-20 right-4 bg-surface text-textSecondary rounded-full p-2 shadow-lg border border-border flex items-center gap-1 text-sm hover:text-textPrimary"
        >
          New message <span className="text-lg">↓</span>
        </button>
      )}

      {menu && (() => {
        const current = messages.find((m) => m._id === menu.messageId);
        if (!current) return null;
        return (
          <div
            className="fixed z-50 bg-surface border border-border rounded-lg shadow-lg py-1 min-w-[170px]"
            style={{ top: menu.y, left: menu.x }}
            onClick={(e) => e.stopPropagation()}
          >
            {getSenderId(current) === user._id && (
              <button
                onClick={() => {
                  setEditingMessage(current);
                  setReplyMessage(null);
                  setMenu(null);
                }}
                className="w-full text-left px-3 py-2 hover:bg-surfaceElevated text-sm"
              >
                Edit
              </button>
            )}
            <button
              onClick={() => {
                setReplyMessage(current);
                setEditingMessage(null);
                setMenu(null);
              }}
              className="w-full text-left px-3 py-2 hover:bg-surfaceElevated text-sm"
            >
              Reply
            </button>
            <button
              onClick={() => {
                handleCopy(current);
                setMenu(null);
              }}
              className="w-full text-left px-3 py-2 hover:bg-surfaceElevated text-sm"
            >
              Copy
            </button>
            <button
              onClick={() => {
                handleToggleStar(current);
                setMenu(null);
              }}
              className="w-full text-left px-3 py-2 hover:bg-surfaceElevated text-sm"
            >
              {(current.starredBy || []).includes(user._id) ? "Unstar" : "Star"}
            </button>
            <button
              onClick={() => {
                handleForward(current);
                setMenu(null);
              }}
              className="w-full text-left px-3 py-2 hover:bg-surfaceElevated text-sm"
            >
              Forward
            </button>
            <button
              onClick={() => handleDelete(current, "forMe")}
              className="w-full text-left px-3 py-2 hover:bg-surfaceElevated text-sm"
            >
              Delete for me
            </button>
            {getSenderId(current) === user._id && (
              <button
                onClick={() => handleDelete(current, "forEveryone")}
                className="w-full text-left px-3 py-2 hover:bg-surfaceElevated text-sm text-danger"
              >
                Delete for everyone
              </button>
            )}
          </div>
        );
      })()}

      <MessageInput
        conversationId={conversation._id}
        setMessages={setMessages}
        editingMessage={editingMessage}
        setEditingMessage={setEditingMessage}
        replyMessage={replyMessage}
        setReplyMessage={setReplyMessage}
      />
    </div>
  );
}
