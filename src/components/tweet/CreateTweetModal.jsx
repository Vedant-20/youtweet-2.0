import React, { useState, useEffect } from "react";
import axios from "axios";
import { FiX, FiImage, FiSmile, FiMapPin, FiCalendar } from "react-icons/fi";
import { useToast } from "../../context/ToastContext";
import { useSelector } from "react-redux";

const CreateTweetModal = ({ isOpen, onClose, onSuccess }) => {
  const [content, setContent] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { addToast } = useToast();
  const { user, token: authReduxToken } = useSelector((state) => state.auth);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
      setContent(""); // Reset on close
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async () => {
    if (!content.trim()) {
      addToast("Tweet cannot be empty.", "error");
      return;
    }

    setIsSubmitting(true);
    try {
      const token = localStorage.getItem("youtweetToken") || authReduxToken;
      const response = await axios.post(
        `${import.meta.env.VITE_BACKEND_PROD_URL}/tweets/create-tweet`,
        { content },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (response.data.success) {
        addToast("Tweet posted successfully!", "success");
        onSuccess();
      } else {
        throw new Error("Failed to post tweet");
      }
    } catch (err) {
      console.error(err);
      addToast(
        err.response?.data?.message || "Failed to post tweet. Try again.",
        "error",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center sm:items-center pt-10 sm:pt-0">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      ></div>

      {/* Modal Container */}
      <div className="relative w-full max-w-xl bg-white dark:bg-slate-900 sm:rounded-2xl shadow-2xl flex flex-col animate-fade-in mx-4">
        {/* Header */}
        <div className="flex justify-between items-center p-4 border-b border-border-light dark:border-border-dark">
          <button
            onClick={onClose}
            className="p-2 text-text-muted-light dark:text-text-muted-dark hover:bg-gray-100 dark:hover:bg-slate-800 rounded-full transition-colors"
          >
            <FiX className="w-5 h-5" />
          </button>
          <div className="flex gap-2">
            <button className="text-primary font-bold text-sm px-4 py-1.5 hover:bg-primary/10 rounded-full transition-colors hidden sm:block">
              Drafts
            </button>
            <button
              onClick={handleSubmit}
              disabled={isSubmitting || !content.trim()}
              className="bg-primary hover:bg-primary-dark text-white font-bold text-sm px-5 py-1.5 rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? "Posting..." : "Tweet"}
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex gap-4 p-5">
          <div className="flex-shrink-0">
            <img
              src={
                user?.avatar ||
                `https://ui-avatars.com/api/?name=${user?.fullname || "U"}&background=random`
              }
              alt="You"
              className="w-12 h-12 rounded-full object-cover bg-gray-100 dark:bg-slate-800 shadow-sm"
            />
          </div>
          <div className="flex-1 min-w-0 flex flex-col">
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="What's happening?"
              className="w-full bg-transparent text-text-light dark:text-text-dark text-lg sm:text-xl placeholder-text-muted-light dark:placeholder-text-muted-dark border-none outline-none resize-none min-h-[120px] pb-4"
              autoFocus
            />
          </div>
        </div>

        {/* Footer actions */}
        <div className="px-5 pb-5 pt-2 flex items-center justify-between border-t border-border-light dark:border-border-dark/50 mr-2 ml-[68px]">
          <div className="flex text-primary gap-1">
            <button
              className="p-2 hover:bg-primary/10 rounded-full transition-colors tooltip"
              aria-label="Media"
            >
              <FiImage className="w-5 h-5" />
            </button>
            <button className="p-2 hover:bg-primary/10 rounded-full transition-colors">
              <FiSmile className="w-5 h-5" />
            </button>
            <button className="p-2 hover:bg-primary/10 rounded-full transition-colors">
              <FiCalendar className="w-5 h-5" />
            </button>
            <button className="p-2 hover:bg-primary/10 rounded-full transition-colors opacity-50 cursor-not-allowed hidden sm:block">
              <FiMapPin className="w-5 h-5" />
            </button>
          </div>

          {/* Character Count Ring Placeholder */}
          <div className="flex items-center gap-3">
            {content.length > 0 && (
              <span
                className={`text-xs font-medium ${content.length > 280 ? "text-red-500" : "text-text-muted-light dark:text-text-muted-dark"}`}
              >
                {content.length}/280
              </span>
            )}
            <div className="w-[1px] h-6 bg-border-light dark:bg-border-dark hidden sm:block"></div>
            {/* Mobile Only Submit Backup inside body instead of header */}
            <button
              onClick={handleSubmit}
              disabled={isSubmitting || !content.trim()}
              className="sm:hidden bg-primary hover:bg-primary-dark text-white font-bold text-sm px-4 py-1.5 rounded-full transition-colors disabled:opacity-50"
            >
              Tweet
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateTweetModal;
