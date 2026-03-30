import { useContext, useEffect, useState } from "react";
import { SocketContext } from "../context/SocketContext";
import dayjs from "dayjs";

export default function ChatHeader({
  conversation,
  user,
  onBack,
  onToggleSearch,
  onToggleBlock,
  isBlocked,
}) {
  const { socket } = useContext(SocketContext);
  const [showMenu, setShowMenu] = useState(false);
  
  // Find the the other participant
  const initialContact = conversation.participants.find((p) => p._id !== user._id) || user;
  const [contact, setContact] = useState(initialContact);

  // Update contact state if conversation prop changes
  useEffect(() => {
    setContact(conversation.participants.find((p) => p._id !== user._id) || user);
  }, [conversation, user._id]);

  // Listen for presence updates
  useEffect(() => {
    if (!socket) return;
    const handlePresence = (data) => {
      if (data.userId === contact._id) {
        setContact((prev) => ({
          ...prev,
          isOnline: data.isOnline,
          lastSeen: data.lastSeen,
          showLastSeen:
            typeof data.showLastSeen === "boolean"
              ? data.showLastSeen
              : prev.showLastSeen,
        }));
      }
    };
    socket.on("presence:update", handlePresence);
    return () => socket.off("presence:update", handlePresence);
  }, [socket, contact._id]);

  return (
    <div className="h-16 bg-headerBg flex items-center px-4 border-b border-border flex-shrink-0 z-10 text-headerText shadow-sm">
      {/* Back button for mobile */}
      <button 
        onClick={onBack}
        className="md:hidden mr-2 w-11 h-11 flex items-center justify-center rounded-full hover:bg-black/10 transition-colors cursor-pointer"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
        </svg>
      </button>

      {/* Avatar */}
      <div className="relative flex-shrink-0 cursor-pointer">
        {contact.avatar ? (
          <img
            src={contact.avatar}
            alt={contact.fullName}
            className="w-10 h-10 rounded-full object-cover border border-white/20"
          />
        ) : (
          <div className="w-10 h-10 rounded-full bg-accent text-white flex items-center justify-center font-bold border border-white/20">
            {contact.fullName.charAt(0).toUpperCase()}
          </div>
        )}
        {contact.isOnline && (
          <div className="absolute bottom-0 right-0 w-3 h-3 bg-white rounded-full border-2 border-headerBg"></div>
        )}
      </div>

      {/* Info */}
      <div className="ml-3 flex-1 min-w-0 cursor-pointer">
        <h2 className="text-base font-semibold truncate leading-tight">
          {contact.fullName}
        </h2>
        <p className="text-xs text-headerText/80 truncate">
          {contact.isOnline
            ? "Online"
            : contact.showLastSeen === false
            ? "Last seen: Hidden"
            : contact.lastSeen
            ? `last seen ${dayjs(contact.lastSeen).format("h:mm A")}`
            : "Offline"}
        </p>
      </div>

      {/* Actions */}
      <div className="flex items-center text-headerText/90 relative">
        <button
          onClick={onToggleSearch}
          className="w-11 h-11 flex items-center justify-center hover:text-white rounded-full hover:bg-black/5 transition-colors cursor-pointer"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </button>
        <button
          onClick={() => setShowMenu((prev) => !prev)}
          className="w-11 h-11 flex items-center justify-center hover:text-white rounded-full hover:bg-black/5 transition-colors cursor-pointer"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
          </svg>
        </button>
        {showMenu && (
          <div className="absolute right-0 top-12 bg-surface text-textPrimary border border-border rounded-lg shadow-md min-w-[140px] py-1 z-20">
            <button
              onClick={() => {
                onToggleBlock?.();
                setShowMenu(false);
              }}
              className="w-full text-left px-3 py-2 hover:bg-surfaceElevated text-sm"
            >
              {isBlocked ? "Unblock user" : "Block user"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
