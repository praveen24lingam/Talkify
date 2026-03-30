import { useState, useEffect, useContext } from "react";
import axios from "../api/axios";
import { AuthContext } from "../context/AuthContext";
import { SocketContext } from "../context/SocketContext";
import dayjs from "dayjs";
import SearchPanel from "./SearchPanel";
import ProfilePanel from "./ProfilePanel";

export default function Sidebar({ activeConversation, onSelectConversation }) {
  const { user } = useContext(AuthContext);
  const { socket } = useContext(SocketContext);
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  
  const [showSearch, setShowSearch] = useState(false);
  const [showProfile, setShowProfile] = useState(false);

  const sortConversations = (list) => {
    return [...list].sort((a, b) => {
      if (!!a.isPinned !== !!b.isPinned) return a.isPinned ? -1 : 1;
      return new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime();
    });
  };

  const fetchConversations = () => {
    setLoading(true);
    setError(false);
    axios
      .get("/api/conversations")
      .then((res) => {
        const sorted = sortConversations(res.data);
        setConversations(sorted);
        localStorage.setItem(
          "mutedConversationIds",
          JSON.stringify(sorted.filter((c) => c.isMuted).map((c) => c._id))
        );
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setError(true);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchConversations();
  }, []);

  // 2. Real-time list updates
  useEffect(() => {
    if (!socket) return;

    const handleMessageReceive = (msg) => {
      setConversations((prev) => {
        const convIndex = prev.findIndex((c) => c._id === msg.conversationId);
        let updatedList = [...prev];

        if (convIndex > -1) {
          const conv = updatedList.splice(convIndex, 1)[0];
          conv.lastMessage = msg;
          conv.lastMessageAt = msg.createdAt;
          if (
            (!activeConversation || activeConversation._id !== conv._id) &&
            msg.sender._id !== user._id
          ) {
            conv.unreadCount = (conv.unreadCount || 0) + 1;
          }
          updatedList.push(conv);
        } else {
          axios.get("/api/conversations").then((res) => setConversations(res.data));
        }
        return sortConversations(updatedList);
      });
    };

    const handlePresenceUpdate = (data) => {
      setConversations((prev) =>
        prev.map((conv) => {
          const otherParticipant = conv.participants.find(
            (p) => p._id === data.userId
          );
          if (otherParticipant) {
            const newParticipants = conv.participants.map((p) =>
              p._id === data.userId
                ? {
                    ...p,
                    isOnline: data.isOnline,
                    lastSeen: data.lastSeen,
                    showLastSeen:
                      typeof data.showLastSeen === "boolean"
                        ? data.showLastSeen
                        : p.showLastSeen,
                  }
                : p
            );
            return { ...conv, participants: newParticipants };
          }
          return conv;
        })
      );
    };

    socket.on("message:receive", handleMessageReceive);
    socket.on("presence:update", handlePresenceUpdate);

    return () => {
      socket.off("message:receive", handleMessageReceive);
      socket.off("presence:update", handlePresenceUpdate);
    };
  }, [socket, activeConversation, user._id]);

  const handleSelect = (conv) => {
    setConversations((prev) =>
      prev.map((c) => (c._id === conv._id ? { ...c, unreadCount: 0 } : c))
    );
    onSelectConversation(conv);
  };

  const handleTogglePin = async (convId) => {
    try {
      const res = await axios.put(`/api/conversations/${convId}/pin`);
      setConversations((prev) =>
        sortConversations(
          prev.map((c) => (c._id === convId ? { ...c, isPinned: res.data.isPinned } : c))
        )
      );
    } catch (err) {
      console.error("Failed to pin conversation", err);
    }
  };

  const handleToggleMute = async (convId) => {
    try {
      const res = await axios.put(`/api/conversations/${convId}/mute`);
      setConversations((prev) => {
        const next = prev.map((c) => (c._id === convId ? { ...c, isMuted: res.data.isMuted } : c));
        const mutedIds = next.filter((c) => c.isMuted).map((c) => c._id);
        localStorage.setItem("mutedConversationIds", JSON.stringify(mutedIds));
        return next;
      });
    } catch (err) {
      console.error("Failed to mute conversation", err);
    }
  };

  const handleDeleteConversation = async (convId) => {
    if (!window.confirm("Delete this conversation and all messages?")) return;
    try {
      await axios.delete(`/api/conversations/${convId}`);
      setConversations((prev) => prev.filter((c) => c._id !== convId));
    } catch (err) {
      alert("Failed to delete conversation");
    }
  };

  return (
    <div className="flex flex-col h-full bg-surface relative">
      {/* Top Header */}
      <div className="h-16 bg-surface flex items-center justify-between px-4 border-b border-border flex-shrink-0 z-10">
        <h1 className="text-xl font-bold tracking-tight text-textPrimary">Chats</h1>
        <div className="flex items-center gap-2">
          <button 
            onClick={() => setShowSearch(true)}
            className="w-11 h-11 flex items-center justify-center text-textSecondary hover:text-textPrimary rounded-full hover:bg-surfaceElevated transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </button>
          <div className="w-11 h-11 flex items-center justify-center">
            {user.avatar ? (
              <img
                src={user.avatar}
                alt="Profile"
                onClick={() => setShowProfile(true)}
                className="w-10 h-10 rounded-full object-cover border border-border cursor-pointer hover:opacity-80 transition-opacity"
              />
            ) : (
              <div 
                onClick={() => setShowProfile(true)}
                className="w-10 h-10 rounded-full bg-accent text-white flex items-center justify-center font-bold border border-border cursor-pointer hover:opacity-80 transition-opacity"
              >
                {user.fullName.charAt(0).toUpperCase()}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="p-4 space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex gap-3 animate-pulse">
                <div className="w-12 h-12 bg-surfaceElevated rounded-full"></div>
                <div className="flex-1 py-1">
                  <div className="h-4 bg-surfaceElevated rounded w-1/3 mb-2"></div>
                  <div className="h-3 bg-surfaceElevated rounded w-2/3"></div>
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="p-6 text-center h-full flex flex-col items-center justify-center">
            <p className="text-danger font-medium mb-4">Failed to load chats.</p>
            <button 
              onClick={fetchConversations}
              className="px-6 py-2 bg-accent text-white rounded-lg hover:bg-accentHover transition-colors shadow-sm"
            >
              Try again
            </button>
          </div>
        ) : conversations.length === 0 ? (
          <div className="p-6 text-center text-textSecondary flex flex-col items-center justify-center h-full">
            <p>No conversations yet.</p>
            <button 
              onClick={() => setShowSearch(true)}
              className="mt-4 px-4 py-2 bg-accent text-white rounded-lg hover:bg-accentHover transition-colors"
            >
              Search for a user
            </button>
          </div>
        ) : (
          conversations.map((conv) => {
            const otherUser = conv.participants.find((p) => p._id !== user._id) || user;
            const isActive = activeConversation && activeConversation._id === conv._id;
            const lastMsg = conv.lastMessage;

            return (
              <div
                key={conv._id}
                onClick={() => handleSelect(conv)}
                className={`flex items-center gap-3 p-3 cursor-pointer transition-colors ${
                  isActive ? "bg-surfaceElevated" : "hover:bg-surfaceElevated"
                }`}
              >
                <div className="relative flex-shrink-0">
                  {otherUser.avatar ? (
                    <img src={otherUser.avatar} alt={otherUser.fullName} className="w-12 h-12 rounded-full object-cover" />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-accent text-white flex items-center justify-center font-bold text-lg">
                      {otherUser.fullName.charAt(0).toUpperCase()}
                    </div>
                  )}
                  {otherUser.isOnline && (
                    <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-success rounded-full border-2 border-surface"></div>
                  )}
                </div>
                <div className="flex-1 min-w-0 border-b border-border/50 pb-2">
                  <div className="flex justify-between items-baseline mb-1">
                    <h3 className="font-semibold text-textPrimary truncate">{otherUser.fullName}</h3>
                    <div className="flex items-center gap-1 ml-2">
                      {conv.isPinned && <span className="text-xs">📌</span>}
                      {conv.isMuted && <span className="text-xs">🔕</span>}
                      <span className="text-xs text-textSecondary flex-shrink-0">
                        {lastMsg ? dayjs(lastMsg.createdAt).format("h:mm A") : ""}
                      </span>
                    </div>
                  </div>
                  <div className="flex justify-between items-center">
                    <p className="text-sm text-textSecondary truncate">{lastMsg ? lastMsg.content : "Click to chat"}</p>
                    {conv.unreadCount > 0 && (
                      <span className="bg-accent text-white text-[11px] font-bold px-1.5 py-0.5 rounded-full min-w-[20px] text-center ml-2">
                        {conv.unreadCount}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 mt-1 text-[11px] text-textSecondary">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleTogglePin(conv._id);
                      }}
                      className="hover:text-textPrimary"
                    >
                      {conv.isPinned ? "Unpin" : "Pin"}
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleMute(conv._id);
                      }}
                      className="hover:text-textPrimary"
                    >
                      {conv.isMuted ? "Unmute" : "Mute"}
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteConversation(conv._id);
                      }}
                      className="hover:text-danger"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {showSearch && (
        <SearchPanel onClose={() => setShowSearch(false)} onSelectConversation={handleSelect} />
      )}
      
      {showProfile && (
        <ProfilePanel onClose={() => setShowProfile(false)} />
      )}
    </div>
  );
}
