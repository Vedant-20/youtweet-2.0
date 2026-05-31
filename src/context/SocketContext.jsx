import React, { createContext, useContext, useEffect, useState } from "react";
import { useSelector } from "react-redux";
import io from "socket.io-client";

// Global connection registry
const SocketContext = createContext(null);

export const useSocket = () => {
  return useContext(SocketContext);
};

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const { user, token: authReduxToken } = useSelector((state) => state.auth);

  useEffect(() => {
    const token = localStorage.getItem("youtweetToken") || authReduxToken;

    // Connect universally only if user & token are valid
    if (user && token) {
      const socketInstance = io(import.meta.env.VITE_BASE_URL, {
        auth: { token },
      });

      socketInstance.on("connect", () => {
        console.log("Socket connected:", socketInstance.id);
      });

      socketInstance.on("connect_error", (err) => {
        console.error("Socket Connection Error:", err.message);
      });

      // Track online status globally across the application framework
      socketInstance.on("getOnlineUsers", (users) => {
        setOnlineUsers(users || []);
      });

      socketInstance.on("userOnline", ({ userId }) => {
        setOnlineUsers((prev) => {
          if (prev.includes(userId)) return prev;
          return [...prev, userId];
        });
      });

      socketInstance.on("userOffline", ({ userId }) => {
        setOnlineUsers((prev) => prev.filter((id) => id !== userId));
      });

      setSocket(socketInstance);

      // Cleanup
      return () => {
        socketInstance.disconnect();
      };
    } else {
      // Disconnect universal handler if logout natively throws
      if (socket) {
        socket.disconnect();
        setSocket(null);
        setOnlineUsers([]);
      }
    }
  }, [user, authReduxToken]);

  return (
    <SocketContext.Provider value={{ socket, onlineUsers }}>
      {children}
    </SocketContext.Provider>
  );
};
