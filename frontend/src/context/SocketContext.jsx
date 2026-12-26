import { createContext, useContext, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { AuthContext } from "./AuthContext";

export const SocketContext = createContext();

export function SocketProvider({ children }) {
  const { token, user } = useContext(AuthContext);
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef(null);

  useEffect(() => {
    // Only connect if we have a token and user is logged in
    if (token && user) {
      if (!socketRef.current) {
        // Create socket connection
        const socket = io(import.meta.env.VITE_API_URL || "http://localhost:5000", {
          auth: { token },
          transports: ["websocket", "polling"],
        });

        socket.on("connect", () => {
          setIsConnected(true);
        });

        socket.on("disconnect", () => {
          setIsConnected(false);
        });

        socketRef.current = socket;
      }
    } else {
      // Disconnect if user logs out
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
        setIsConnected(false);
      }
    }

    // Cleanup on unmount
    return () => {
      // We don't disconnect here on every render, only if token changes to null
    };
  }, [token, user]);

  return (
    <SocketContext.Provider value={{ socket: socketRef.current, isConnected }}>
      {children}
    </SocketContext.Provider>
  );
}
