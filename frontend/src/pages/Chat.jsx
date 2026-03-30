import { useState, useContext, useEffect } from "react";
import Sidebar from "../components/Sidebar";
import MessageArea from "../components/MessageArea";
import { SocketContext } from "../context/SocketContext";
import { AuthContext } from "../context/AuthContext";

export default function Chat() {
  const [activeConversation, setActiveConversation] = useState(null);
  const [showSidebar, setShowSidebar] = useState(true);
  const [tabUnreadCount, setTabUnreadCount] = useState(0);
  const { isConnected } = useContext(SocketContext);
  const { socket } = useContext(SocketContext);
  const { user } = useContext(AuthContext);

  const handleSelectConversation = (conv) => {
    setActiveConversation(conv);
    setShowSidebar(false);
  };

  const handleBackToSidebar = () => {
    setShowSidebar(true);
    setActiveConversation(null);
  };

  useEffect(() => {
    document.title = tabUnreadCount > 0 ? `(${tabUnreadCount}) ChatApp` : "ChatApp";
  }, [tabUnreadCount]);

  useEffect(() => {
    const onVisible = () => {
      if (!document.hidden) setTabUnreadCount(0);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  useEffect(() => {
    if (!socket || !user) return;

    const handleIncoming = (msg) => {
      if (!msg?.sender?._id || msg.sender._id === user._id) return;

      const mutedIds = JSON.parse(localStorage.getItem("mutedConversationIds") || "[]");
      const isMuted = mutedIds.includes(msg.conversationId);

      const isActiveConversation = activeConversation?._id === msg.conversationId;
      if (document.hidden || !isActiveConversation) {
        setTabUnreadCount((prev) => prev + 1);
      }

      if (!isMuted && document.hidden && "Notification" in window && Notification.permission === "granted") {
        new Notification(msg.sender.fullName || "New message", {
          body: msg.messageType === "image" ? "Sent an image" : msg.content,
          icon: msg.sender.avatar || undefined,
        });
      }

      if (!isMuted && user.soundEnabled) {
        const context = new window.AudioContext();
        const oscillator = context.createOscillator();
        const gainNode = context.createGain();
        oscillator.type = "sine";
        oscillator.frequency.value = 880;
        gainNode.gain.value = 0.04;
        oscillator.connect(gainNode);
        gainNode.connect(context.destination);
        oscillator.start();
        oscillator.stop(context.currentTime + 0.12);
      }
    };

    socket.on("message:receive", handleIncoming);
    return () => socket.off("message:receive", handleIncoming);
  }, [socket, user, activeConversation]);

  useEffect(() => {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, []);

  return (
    <div className="flex flex-col h-screen w-full bg-background overflow-hidden relative">
      {/* Connection Banner */}
      {!isConnected && (
        <div className="bg-yellow-100 text-yellow-800 text-sm font-medium py-1.5 px-4 text-center z-50 flex-shrink-0 border-b border-yellow-200">
          You're offline. Reconnecting...
        </div>
      )}

      <div className="flex flex-1 overflow-hidden relative">
        {/* Sidebar */}
        <div 
          className={`${showSidebar ? "flex" : "hidden"} md:flex w-full md:w-[350px] flex-shrink-0 bg-surface border-r border-border flex-col h-full z-10`}
        >
          <Sidebar 
            activeConversation={activeConversation} 
            onSelectConversation={handleSelectConversation} 
          />
        </div>

        {/* Chat Area */}
        <div 
          className={`${!showSidebar ? "flex" : "hidden"} md:flex flex-1 flex-col h-full bg-background min-w-0`}
        >
          {activeConversation ? (
            <MessageArea 
              conversation={activeConversation} 
              onBack={handleBackToSidebar} 
            />
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-4 bg-surfaceElevated border-b-[6px] border-accent">
              <div className="w-16 h-16 bg-surfaceElevated rounded-full flex items-center justify-center mb-6 text-accent">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              </div>
              <h2 className="text-3xl font-light text-textPrimary mb-4">WhatsApp Web</h2>
              <p className="text-textSecondary text-sm max-w-sm leading-relaxed">
                Send and receive messages without keeping your phone online.<br/>
                Use WhatsApp on up to 4 linked devices and 1 phone at the same time.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
