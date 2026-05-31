import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import axios from "axios";
import { useSocket } from "../context/SocketContext";
import { useToast } from "../context/ToastContext";
import EmojiPicker from "emoji-picker-react";
import {
  FiSend,
  FiArrowLeft,
  FiCheck,
  FiCheckCircle,
  FiSmile,
} from "react-icons/fi";

// Native Preloaded Stickers Mapping
const NATIVE_STICKERS = [
  "https://api.dicebear.com/7.x/fun-emoji/svg?seed=Happy",
  "https://api.dicebear.com/7.x/fun-emoji/svg?seed=Wink",
  "https://api.dicebear.com/7.x/fun-emoji/svg?seed=Laugh",
  "https://api.dicebear.com/7.x/fun-emoji/svg?seed=Love",
  "https://api.dicebear.com/7.x/fun-emoji/svg?seed=Cool",
  "https://api.dicebear.com/7.x/fun-emoji/svg?seed=Wow",
  "https://api.dicebear.com/7.x/fun-emoji/svg?seed=Sad",
  "https://api.dicebear.com/7.x/fun-emoji/svg?seed=Angry",
  "https://api.dicebear.com/7.x/fun-emoji/svg?seed=Shy",
  "https://api.dicebear.com/7.x/bottts/svg?seed=Robot1",
  "https://api.dicebear.com/7.x/bottts/svg?seed=Robot2",
  "https://api.dicebear.com/7.x/bottts/svg?seed=Robot3",
];

const ChatLayout = () => {
  const { uid } = useParams(); // 'uid' is the actively focused receiverId
  const navigate = useNavigate();
  const { user, token: authReduxToken } = useSelector((state) => state.auth);
  const { socket } = useSocket();
  const { addToast } = useToast();

  const [conversations, setConversations] = useState([]);
  const [activeChatMessages, setActiveChatMessages] = useState([]);
  const [activePartnerData, setActivePartnerData] = useState(null);
  const [draft, setDraft] = useState("");

  const [typingUsers, setTypingUsers] = useState(new Set());
  const [onlineUsers, setOnlineUsers] = useState(new Set());
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [pickerTab, setPickerTab] = useState("emoji");

  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const emojiPickerRef = useRef(null);

  // Click outside listener for emoji picker
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        emojiPickerRef.current &&
        !emojiPickerRef.current.contains(event.target)
      ) {
        setShowEmojiPicker(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Auto-scroll on new message
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };
  useEffect(() => {
    scrollToBottom();
  }, [activeChatMessages, typingUsers]);

  // Load Historical Conversations Side-Panel
  const fetchConversations = async () => {
    try {
      const token = localStorage.getItem("youtweetToken") || authReduxToken;
      const res = await axios.get(
        `${import.meta.env.VITE_BACKEND_PROD_URL}/chat/conversations`,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      if (res.data.success) {
        setConversations(res.data.data || []);
      }
    } catch (err) {
      console.error("Failed to load conversations:", err);
    }
  };

  useEffect(() => {
    fetchConversations();
    // Poll loosely every 30s to catch structural changes if no socket event natively triggers it
    const interval = setInterval(fetchConversations, 30000);
    return () => clearInterval(interval);
  }, []);

  // Fetch Message Thread when UID changes
  useEffect(() => {
    if (!uid) {
      setActiveChatMessages([]);
      setActivePartnerData(null);
      return;
    }

    const fetchThread = async () => {
      try {
        const token = localStorage.getItem("youtweetToken") || authReduxToken;
        const res = await axios.get(
          `${import.meta.env.VITE_BACKEND_PROD_URL}/chat/${uid}?limit=100`,
          {
            headers: { Authorization: `Bearer ${token}` },
          },
        );
        if (res.data.success) {
          // APIs typically return oldest first chronologically mapped, so we drop it directly in.
          const history = Array.isArray(res.data.data)
            ? res.data.data
            : res.data.data.messages || [];
          setActiveChatMessages(history);

          // Identify the partner's data from the first message, or we can fetch their profile
          // A robust way mapping from conversations array:
          const targetConvo = conversations.find(
            (c) => c.userId === uid || (c.partner && c.partner._id === uid),
          );
          if (targetConvo) {
            setActivePartnerData({
              _id: targetConvo.userId || targetConvo.partner?._id,
              fullname: targetConvo.fullname || targetConvo.partner?.fullname,
              username: targetConvo.username || targetConvo.partner?.username,
              avatar: targetConvo.avatar || targetConvo.partner?.avatar,
            });
          } else {
            // Unidirectional edge case: fetch their profile dynamically
            const profileRes = await axios.get(
              `${import.meta.env.VITE_BACKEND_PROD_URL}/users/get-userbyid/${uid}`,
              {
                headers: { Authorization: `Bearer ${token}` },
              },
            );
            if (profileRes.data.success) {
              setActivePartnerData(profileRes.data.data);
            }
          }

          // Mark Conversation as Read organically
          await axios.patch(
            `${import.meta.env.VITE_BACKEND_PROD_URL}/chat/read/${uid}`,
            {},
            {
              headers: { Authorization: `Bearer ${token}` },
            },
          );
          fetchConversations(); // refresh unread badges natively
        }
      } catch (err) {
        console.error("Failed to load active thread:", err);
      }
    };
    fetchThread();
  }, [uid]);

  // Handle Dynamic Socket Listeners
  useEffect(() => {
    if (!socket) return;

    const handleReceiveMessage = (message) => {
      // If the incoming message belongs to our active active thread window
      if (
        message.sender === uid ||
        message.sender?._id === uid ||
        message.receiver === uid ||
        message.receiver?._id === uid
      ) {
        // Prevent strictly duping message renders
        setActiveChatMessages((prev) => {
          if (prev.find((m) => m._id === message._id)) return prev;
          return [...prev, message];
        });

        // Soft-Emit a read confirmation natively if looking at screen
        if (message.sender === uid || message.sender?._id === uid) {
          socket.emit("messageRead", {
            messageId: message._id,
            receiverId: uid,
          });
        }
      }

      // Universally update sidebar data
      fetchConversations();
    };

    const handleMessageReadReceipt = ({ messageId }) => {
      setActiveChatMessages((prev) =>
        prev.map((msg) =>
          msg._id === messageId ? { ...msg, isRead: true } : msg,
        ),
      );
    };

    const handleUserTyping = ({ userId }) => {
      setTypingUsers((prev) => new Set(prev).add(userId));
    };

    const handleUserStoppedTyping = ({ userId }) => {
      setTypingUsers((prev) => {
        const next = new Set(prev);
        next.delete(userId);
        return next;
      });
    };

    const handleUserOnline = ({ userId }) => {
      setOnlineUsers((prev) => new Set(prev).add(userId));
    };

    const handleUserOffline = ({ userId }) => {
      setOnlineUsers((prev) => {
        const next = new Set(prev);
        next.delete(userId);
        return next;
      });
    };

    socket.on("receiveMessage", handleReceiveMessage);
    socket.on("messageSent", handleReceiveMessage); // Usually backend echoes personal message back
    socket.on("messageReadReceipt", handleMessageReadReceipt);
    socket.on("userTyping", handleUserTyping);
    socket.on("userStoppedTyping", handleUserStoppedTyping);
    socket.on("userOnline", handleUserOnline);
    socket.on("userOffline", handleUserOffline);

    return () => {
      socket.off("receiveMessage", handleReceiveMessage);
      socket.off("messageSent", handleReceiveMessage);
      socket.off("messageReadReceipt", handleMessageReadReceipt);
      socket.off("userTyping", handleUserTyping);
      socket.off("userStoppedTyping", handleUserStoppedTyping);
      socket.off("userOnline", handleUserOnline);
      socket.off("userOffline", handleUserOffline);
    };
  }, [socket, uid]);

  // Input & Transmit Triggers
  const handleTyping = (e) => {
    setDraft(e.target.value);
    if (!socket || !uid) return;

    socket.emit("typing", { receiverId: uid });

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit("stopTyping", { receiverId: uid });
    }, 2000);
  };

  const transmitMessage = async (contentStr) => {
    if (!contentStr.trim() || !uid) return;

    if (socket) socket.emit("stopTyping", { receiverId: uid });

    try {
      const token = localStorage.getItem("youtweetToken") || authReduxToken;
      // REST API usage prevents dropping messages during brief connectivity hiccups
      const res = await axios.post(
        `${import.meta.env.VITE_BACKEND_PROD_URL}/chat/${uid}`,
        { content: contentStr },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      if (res.data.success) {
        const newMsg = res.data.data;
        setActiveChatMessages((prev) => {
          if (prev.find((m) => m._id === newMsg._id)) return prev;
          return [...prev, newMsg];
        });
        fetchConversations();
        scrollToBottom();
      }
    } catch (err) {
      console.error(err);
      addToast("Message failed to send", "error");
      throw err; // Propagate up for form reversion if needed
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!draft.trim()) return;

    const payloadContent = draft;
    setDraft(""); // Optimistic clear
    setShowEmojiPicker(false);

    try {
      await transmitMessage(payloadContent);
    } catch (err) {
      setDraft(payloadContent); // Revert
    }
  };

  const handleSendSticker = async (stickerUrl) => {
    setShowEmojiPicker(false);
    await transmitMessage(stickerUrl);
  };

  const formatMessageTime = (dateStr) => {
    const d = new Date(dateStr);
    return new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "2-digit",
    }).format(d);
  };

  return (
    <div className="flex w-full h-[85vh] sm:h-[80vh] bg-background-light dark:bg-background-dark rounded-xl sm:rounded-2xl border border-border-light dark:border-border-dark overflow-hidden shadow-sm">
      {/* LEFT SIDEBAR: CONVERSATIONS */}
      <div
        className={`${uid ? "hidden md:flex" : "flex"} flex-col w-full md:w-80 lg:w-96 border-r border-border-light dark:border-border-dark bg-white/50 dark:bg-slate-900/50`}
      >
        <div className="p-4 sm:p-5 border-b border-border-light dark:border-border-dark flex items-center justify-between">
          <h2 className="text-xl font-extrabold text-text-light dark:text-text-dark tracking-tight">
            Messages
          </h2>
        </div>
        <div className="flex-1 overflow-y-auto scrollbar-hide p-2 sm:p-3 space-y-1">
          {conversations.length === 0 ? (
            <p className="text-center text-text-muted-light dark:text-text-muted-dark mt-10 text-sm font-medium">
              No active conversations.
            </p>
          ) : (
            conversations.map((c) => {
              // Gracefully handle flat mappings vs generic nested schemas
              const partner = {
                _id: c.userId || c.partner?._id || c.user?._id,
                fullname: c.fullname || c.partner?.fullname || c.user?.fullname,
                username: c.username || c.partner?.username || c.user?.username,
                avatar: c.avatar || c.partner?.avatar || c.user?.avatar,
              };

              if (!partner._id) return null;

              const isPartnerOnline = onlineUsers.has(partner._id);
              const isUnread = c.unreadCount > 0;
              const isActiveRoute = uid === partner._id;

              return (
                <div
                  key={c._id || partner._id}
                  onClick={() => navigate(`/messages/${partner._id}`)}
                  className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-colors ${
                    isActiveRoute
                      ? "bg-primary/10 dark:bg-primary/20"
                      : "hover:bg-gray-100 dark:hover:bg-slate-800"
                  }`}
                >
                  <div className="relative shrink-0">
                    <img
                      src={
                        partner.avatar ||
                        `https://ui-avatars.com/api/?name=${partner.fullname}&background=random`
                      }
                      alt={partner.fullname}
                      className="w-12 h-12 rounded-full object-cover shrink-0 bg-gray-200 dark:bg-slate-800"
                    />
                    {isPartnerOnline && (
                      <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-green-500 rounded-full border-2 border-white dark:border-slate-900"></div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-baseline">
                      <h4
                        className={`text-[15px] truncate font-bold ${isActiveRoute || isUnread ? "text-text-light dark:text-text-dark" : "text-gray-700 dark:text-gray-300"}`}
                      >
                        {partner.fullname}
                      </h4>
                    </div>
                    {c.lastMessage && (
                      <p
                        className={`text-sm truncate mt-0.5 ${isUnread ? "font-semibold text-text-light dark:text-text-dark" : "text-text-muted-light dark:text-text-muted-dark font-medium"}`}
                      >
                        {typeof c.lastMessage === "string"
                          ? `Active ${formatMessageTime(c.lastMessage)}`
                          : `${c.lastMessage.sender === user?._id ? "You: " : ""}${c.lastMessage.content}`}
                      </p>
                    )}
                  </div>
                  {isUnread && (
                    <div className="w-5 h-5 bg-primary text-white text-[11px] font-bold rounded-full flex items-center justify-center shrink-0 shadow-sm">
                      {c.unreadCount}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* RIGHT PANE: ACTIVE CHAT */}
      <div
        className={`${!uid ? "hidden md:flex items-center justify-center" : "flex"} flex-col flex-1 bg-white dark:bg-slate-900 relative`}
      >
        {!uid ? (
          <div className="text-center p-8 max-w-sm mx-auto">
            <h3 className="text-2xl font-bold text-text-light dark:text-text-dark mb-2">
              Select a message
            </h3>
            <p className="text-text-muted-light dark:text-text-muted-dark">
              Choose from your existing conversations, start a new one, or just
              keep swimming.
            </p>
          </div>
        ) : (
          <>
            {/* Thread Header */}
            <div className="flex items-center gap-3 p-3 sm:p-4 border-b border-border-light dark:border-border-dark bg-white/80 dark:bg-slate-900/80 backdrop-blur-md sticky top-0 z-10">
              <button
                onClick={() => navigate("/messages")}
                className="md:hidden p-2 -ml-2 rounded-full hover:bg-gray-100 dark:hover:bg-slate-800 text-text-light dark:text-text-dark"
              >
                <FiArrowLeft className="w-5 h-5" />
              </button>

              {activePartnerData && (
                <div
                  className="flex items-center gap-3 cursor-pointer group"
                  onClick={() => navigate(`/profile/${uid}`)}
                >
                  <img
                    src={
                      activePartnerData.avatar ||
                      `https://ui-avatars.com/api/?name=${activePartnerData.fullname}&background=random`
                    }
                    alt={activePartnerData.fullname}
                    className="w-10 h-10 rounded-full object-cover shrink-0 bg-gray-200 dark:bg-slate-800 group-hover:opacity-80 transition-opacity"
                  />
                  <div>
                    <h3 className="text-[16px] font-bold text-text-light dark:text-text-dark group-hover:underline leading-tight">
                      {activePartnerData.fullname}
                    </h3>
                    <p className="text-[12px] text-text-muted-light dark:text-text-muted-dark font-medium">
                      @{activePartnerData.username}{" "}
                      {onlineUsers.has(uid) ? " • Online" : ""}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Messages Scroll Area */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-[#f8fafc] dark:bg-[#0b1120] scrollbar-hide">
              {activeChatMessages.map((msg, index) => {
                // Ensure ID checks align gracefully
                const isMine =
                  msg.sender === user?._id || msg.sender?._id === user?._id;

                return (
                  <div
                    key={msg._id || index}
                    className={`flex ${isMine ? "justify-end" : "justify-start"} group w-full`}
                  >
                    <div
                      className={`max-w-[75%] sm:max-w-[65%] flex flex-col ${isMine ? "items-end" : "items-start"}`}
                    >
                      {msg.content.startsWith("http") &&
                      (msg.content.includes("dicebear") ||
                        msg.content.match(/\.(jpeg|jpg|gif|png|webp|svg)/i)) ? (
                        <div className="bg-transparent shadow-none">
                          <img
                            src={msg.content}
                            alt="Sticker"
                            className={`w-28 h-28 sm:w-32 sm:h-32 object-contain filter drop-shadow-md hover:drop-shadow-xl transition-all duration-300 ${isMine ? "drop-shadow-[0_4px_8px_rgba(59,130,246,0.3)]" : ""}`}
                            loading="lazy"
                          />
                        </div>
                      ) : (
                        <div
                          className={`rounded-2xl px-4 py-2 text-[15px] font-medium leading-relaxed break-words shadow-sm ${
                            isMine
                              ? "bg-primary text-white rounded-br-sm"
                              : "bg-white dark:bg-slate-800 text-text-light dark:text-text-dark border border-gray-100 dark:border-slate-700 rounded-bl-sm"
                          }`}
                        >
                          {msg.content}
                        </div>
                      )}
                      <div className="flex items-center gap-1.5 mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <span className="text-[11px] font-medium text-text-muted-light dark:text-text-muted-dark">
                          {formatMessageTime(msg.createdAt)}
                        </span>
                        {isMine && (
                          <span className="text-primary dark:text-primary-light">
                            {msg.isRead ? (
                              <FiCheckCircle className="w-3.5 h-3.5" />
                            ) : (
                              <FiCheck className="w-3.5 h-3.5" />
                            )}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Typing Indicator Bubble */}
              {typingUsers.has(uid) && (
                <div className="flex justify-start w-full animate-fade-in slide-in-from-bottom-2">
                  <div className="bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 px-4 py-3.5 rounded-2xl rounded-bl-sm shadow-sm flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                    <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                    <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"></span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} className="h-1 pb-2"></div>
            </div>

            {/* Input Draft Panel */}
            <div className="p-3 sm:p-4 bg-white dark:bg-slate-900 border-t border-border-light dark:border-border-dark relative">
              {/* Emoji/Sticker Picker Overlay */}
              {showEmojiPicker && (
                <div
                  ref={emojiPickerRef}
                  className="absolute bottom-full left-4 sm:left-6 mb-2 z-50 shadow-2xl rounded-xl overflow-hidden bg-white dark:bg-slate-900 border border-border-light dark:border-border-dark flex flex-col w-[320px] sm:w-[350px]"
                >
                  {/* Picker Header Tabs */}
                  <div className="flex bg-gray-50 dark:bg-slate-800/50 border-b border-border-light dark:border-border-dark shadow-sm">
                    <button
                      type="button"
                      onClick={() => setPickerTab("emoji")}
                      className={`flex-1 py-3 text-sm font-bold transition-all relative ${pickerTab === "emoji" ? "text-primary dark:text-primary-light" : "text-text-muted-light dark:text-text-muted-dark hover:text-text-light dark:hover:text-text-dark"}`}
                    >
                      Emojis
                      {pickerTab === "emoji" && (
                        <div className="absolute bottom-0 left-0 right-0 h-1 bg-primary rounded-t-full"></div>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPickerTab("sticker")}
                      className={`flex-1 py-3 text-sm font-bold transition-all relative ${pickerTab === "sticker" ? "text-primary dark:text-primary-light" : "text-text-muted-light dark:text-text-muted-dark hover:text-text-light dark:hover:text-text-dark"}`}
                    >
                      Stickers
                      {pickerTab === "sticker" && (
                        <div className="absolute bottom-0 left-0 right-0 h-1 bg-primary rounded-t-full"></div>
                      )}
                    </button>
                  </div>

                  {/* Picker Body Display */}
                  <div className="h-[350px] overflow-hidden custom-scrollbar bg-white dark:bg-[#0f172a]">
                    {pickerTab === "emoji" ? (
                      <EmojiPicker
                        onEmojiClick={(emojiObj) =>
                          setDraft((prev) => prev + emojiObj.emoji)
                        }
                        theme="auto"
                        width="100%"
                        height="350px"
                        lazyLoadEmojis={true}
                        searchDisabled={false}
                        skinTonesDisabled={true}
                      />
                    ) : (
                      <div className="grid grid-cols-4 sm:grid-cols-4 gap-4 p-5 overflow-y-auto h-full place-items-center bg-gray-50/50 dark:bg-slate-900">
                        {NATIVE_STICKERS.map((sticker, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => handleSendSticker(sticker)}
                            className="bg-white dark:bg-slate-800 rounded-2xl p-2.5 shadow-sm hover:scale-110 hover:-translate-y-1 hover:shadow-lg hover:bg-primary/5 dark:hover:bg-primary/10 transition-all border border-transparent hover:border-primary/30 active:scale-95 duration-200"
                          >
                            <img
                              src={sticker}
                              alt="Sticker"
                              className="w-14 h-14 sm:w-16 sm:h-16 object-contain pointer-events-none drop-shadow-sm"
                              loading="lazy"
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              <form
                onSubmit={handleSendMessage}
                className="flex items-center gap-1 sm:gap-2 bg-gray-100 dark:bg-slate-800/80 rounded-full px-3 py-1 border border-transparent focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/20 transition-all"
              >
                <button
                  type="button"
                  onClick={() => setShowEmojiPicker((prev) => !prev)}
                  className="p-2 text-text-muted-light dark:text-text-muted-dark hover:text-primary dark:hover:text-primary transition-colors shrink-0"
                >
                  <FiSmile className="w-5 h-5 sm:w-6 sm:h-6" />
                </button>
                <input
                  type="text"
                  placeholder="Start a new message"
                  value={draft}
                  onChange={handleTyping}
                  className="flex-1 bg-transparent border-none outline-none py-2.5 text-[15px] font-medium text-text-light dark:text-text-dark placeholder-gray-500 dark:placeholder-gray-400"
                />
                <button
                  type="submit"
                  disabled={!draft.trim()}
                  className="p-2 sm:p-2.5 bg-primary hover:bg-primary-dark text-white rounded-full transition-transform hover:scale-105 active:scale-95 disabled:opacity-50 disabled:hover:scale-100 flex items-center justify-center shrink-0"
                >
                  <FiSend className="w-4 h-4 sm:w-5 sm:h-5 -ml-0.5 mt-0.5" />
                </button>
              </form>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default ChatLayout;
