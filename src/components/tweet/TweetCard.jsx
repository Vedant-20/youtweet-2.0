import React, { useState, useEffect } from "react";
import {
  FiMoreHorizontal,
  FiHeart,
  FiMessageCircle,
  FiRepeat,
  FiShare,
  FiBarChart2,
  FiTrash2,
  FiThumbsUp,
} from "react-icons/fi";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { useToast } from "../../context/ToastContext";
import ConfirmationModal from "../ui/ConfirmationModal";
import CreateCommentModal from "./CreateCommentModal";
import UpdateCommentModal from "./UpdateCommentModal";
import UpdateTweetModal from "./UpdateTweetModal";

const formatTimeAgo = (dateString) => {
  const date = new Date(dateString);
  const seconds = Math.floor((new Date() - date) / 1000);

  let interval = Math.floor(seconds / 31536000);
  if (interval >= 1) return interval + "y";
  interval = Math.floor(seconds / 2592000);
  if (interval >= 1) return interval + "m";
  interval = Math.floor(seconds / 86400);
  if (interval >= 1) return interval + "d";
  interval = Math.floor(seconds / 3600);
  if (interval >= 1) return interval + "h";
  interval = Math.floor(seconds / 60);
  if (interval >= 1) return interval + "min";
  return "now";
};

const TweetCard = ({
  tweet,
  onDeleteSuccess,
  onUpdateSuccess,
  onLikeToggle,
  onCommentSuccess,
}) => {
  const { content, owner, createdAt, likes, comments } = tweet;
  const likedByArr = likes?.likedBy || [];
  const likeCount = likedByArr.length;

  const { user, token: authReduxToken } = useSelector((state) => state.auth);
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [localComments, setLocalComments] = useState(comments || []);

  useEffect(() => {
    if (!comments) {
      setLocalComments([]);
      return;
    }
    const formatted = comments.map((c) => {
      let isLiked = false;
      let likesCount = 0;
      if (Array.isArray(c.likes)) {
        likesCount = c.likes.length;
        if (user) {
          isLiked = c.likes.some((like) => like.likedBy?._id === user._id);
        }
      } else {
        likesCount = c.likes || 0;
        isLiked = c.isLiked || false;
      }
      return { ...c, likesCount, isLiked };
    });
    setLocalComments(formatted);
  }, [comments, user]);

  const [isDeleting, setIsDeleting] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isEditTweetModalOpen, setIsEditTweetModalOpen] = useState(false);
  const [isCommentModalOpen, setIsCommentModalOpen] = useState(false);
  const [isLiking, setIsLiking] = useState(false);
  const [commentToDelete, setCommentToDelete] = useState(null);
  const [commentToEdit, setCommentToEdit] = useState(null);
  const [isDeletingComment, setIsDeletingComment] = useState(false);

  const hasLiked = user && likedByArr.some((liker) => liker._id === user._id);

  const handleLikeToggle = async (e) => {
    e.stopPropagation();
    if (isLiking || !user) {
      if (!user) addToast("Please log in to like this tweet", "error");
      return;
    }

    setIsLiking(true);
    try {
      const token = localStorage.getItem("youtweetToken") || authReduxToken;
      const res = await axios.post(
        `${import.meta.env.VITE_BACKEND_PROD_URL}/likes/toggle/t/${tweet._id}`,
        {},
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      if (res.data.success) {
        if (onLikeToggle) {
          onLikeToggle();
        }
      }
    } catch (err) {
      console.error(err);
      addToast(
        err.response?.data?.message || "Failed to toggle like.",
        "error",
      );
    } finally {
      setIsLiking(false);
    }
  };

  const handleDeleteClick = (e) => {
    e.stopPropagation();
    setIsDeleteModalOpen(true);
  };

  const executeDelete = async () => {
    setIsDeleting(true);
    try {
      const token = localStorage.getItem("youtweetToken") || authReduxToken;
      const res = await axios.delete(
        `${import.meta.env.VITE_BACKEND_PROD_URL}/tweets/${tweet._id}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      if (res.data.success) {
        addToast("Tweet deleted successfully!", "success");
        if (onDeleteSuccess) {
          onDeleteSuccess(tweet._id);
        }
      }
    } catch (err) {
      console.error(err);
      addToast(
        err.response?.data?.message || "Failed to delete tweet.",
        "error",
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const executeDeleteComment = async (commentId) => {
    setIsDeletingComment(true);
    try {
      const token = localStorage.getItem("youtweetToken") || authReduxToken;
      const res = await axios.delete(
        `${import.meta.env.VITE_BACKEND_PROD_URL}/comments/c/${commentId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      if (res.data.success) {
        addToast("Comment deleted successfully!", "success");
        if (onCommentSuccess) onCommentSuccess();
      }
    } catch (err) {
      console.error(err);
      addToast(
        err.response?.data?.message || "Failed to delete comment.",
        "error",
      );
    } finally {
      setIsDeletingComment(false);
      setCommentToDelete(null);
    }
  };

  const handleLikeComment = async (commentId) => {
    if (!user) {
      addToast("Please log in to like comments", "error");
      return;
    }

    setLocalComments((prev) =>
      prev.map((c) => {
        if (c._id === commentId) {
          const currentlyLiked = !!c.isLiked;
          return {
            ...c,
            isLiked: !currentlyLiked,
            likesCount: currentlyLiked
              ? Math.max(0, (c.likesCount || 0) - 1)
              : (c.likesCount || 0) + 1,
          };
        }
        return c;
      }),
    );

    try {
      const token = localStorage.getItem("youtweetToken") || authReduxToken;
      await axios.post(
        `${import.meta.env.VITE_BACKEND_PROD_URL}/likes/toggle/c/${commentId}`,
        {},
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      // Removing onCommentSuccess() here prevents global UI re-fetching/stuttering when liking
    } catch (err) {
      console.error(err);

      const revertFormatted = (comments || []).map((c) => {
        let isLiked = false;
        let likesCount = 0;
        if (Array.isArray(c.likes)) {
          likesCount = c.likes.length;
          if (user) {
            isLiked = c.likes.some((like) => like.likedBy?._id === user._id);
          }
        } else {
          likesCount = c.likes || 0;
          isLiked = c.isLiked || false;
        }
        return { ...c, likesCount, isLiked };
      });
      setLocalComments(revertFormatted); // Revert optimistic update

      addToast("Failed to toggle comment like", "error");
    }
  };

  return (
    <div className="w-full bg-white dark:bg-slate-900 border-b border-border-light dark:border-border-dark p-5 sm:p-6 hover:bg-gray-50/50 dark:hover:bg-slate-800/30 transition-all duration-300 cursor-pointer group relative overflow-hidden">
      {/* Optional: Subtle background gradient effect on hover */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"></div>

      <div className="flex gap-4 sm:gap-5 relative z-10">
        {/* Avatar Sidebar */}
        <div className="flex-shrink-0">
          <div
            className="relative cursor-pointer transition-transform hover:scale-105 z-20"
            onClick={(e) => {
              e.stopPropagation();
              if (owner?._id) navigate(`/profile/${owner._id}`);
            }}
          >
            <img
              src={
                owner?.avatar ||
                `https://ui-avatars.com/api/?name=${owner?.fullname || owner?.username || "U"}&background=random`
              }
              alt="Avatar"
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-full object-cover shadow-sm bg-gray-100 dark:bg-slate-800 ring-2 ring-transparent group-hover:ring-primary/20 transition-all"
            />
            {/* Online Indicator Dot (Mocked for social feel) */}
            <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-green-500 border-2 border-white dark:border-slate-900 rounded-full flex-shrink-0"></div>
          </div>
        </div>

        {/* Tweet Main Body */}
        <div className="flex flex-col w-full min-w-0 pt-0.5">
          {/* Header (Names and Timing) */}
          <div className="flex justify-between items-start">
            <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-2 leading-tight">
              <span className="font-bold text-base sm:text-lg text-text-light dark:text-text-dark hover:text-primary dark:hover:text-primary-light transition-colors truncate max-w-[180px] sm:max-w-[250px]">
                {owner?.fullname || owner?.username}
              </span>
              <div className="flex items-center gap-1.5 text-sm text-text-muted-light dark:text-text-muted-dark">
                <span className="truncate max-w-[100px] sm:max-w-none">
                  @{owner?.username}
                </span>
                <span className="font-black text-[10px]">•</span>
                <span className="hover:underline hover:text-text-light dark:hover:text-text-dark transition-colors">
                  {formatTimeAgo(createdAt)}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {user?._id === owner?._id && (
                <>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsEditTweetModalOpen(true);
                    }}
                    className="text-text-muted-light dark:text-text-muted-dark hover:text-blue-500 transition-colors p-2 rounded-full hover:bg-blue-500/10 opacity-0 group-hover:opacity-100 focus:opacity-100 relative z-20"
                    title="Edit Tweet"
                  >
                    <svg
                      stroke="currentColor"
                      fill="none"
                      strokeWidth="2"
                      viewBox="0 0 24 24"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="w-4 h-4"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path d="M12 20h9"></path>
                      <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
                    </svg>
                  </button>
                  <button
                    onClick={handleDeleteClick}
                    disabled={isDeleting}
                    className="text-text-muted-light dark:text-text-muted-dark hover:text-red-500 transition-colors p-2 rounded-full hover:bg-red-500/10 opacity-0 group-hover:opacity-100 focus:opacity-100 disabled:opacity-50 relative z-20"
                    title="Delete Tweet"
                  >
                    <FiTrash2 className="w-4 h-4" />
                  </button>
                </>
              )}
              <button className="text-text-muted-light dark:text-text-muted-dark hover:text-primary transition-colors p-2 -mr-2 rounded-full hover:bg-primary/10 opacity-0 group-hover:opacity-100 focus:opacity-100">
                <FiMoreHorizontal className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="mt-2.5 text-text-light dark:text-text-dark text-base sm:text-[17px] leading-relaxed break-words whitespace-pre-wrap font-medium opacity-90">
            {content}
          </div>

          {/* Liked By UI Block */}
          {likeCount > 0 && (
            <div className="mt-4 flex items-center gap-2 pb-1">
              <div className="flex -space-x-2">
                {likedByArr.slice(0, 3).map((liker, i) => (
                  <img
                    key={liker._id}
                    src={
                      liker.avatar ||
                      `https://ui-avatars.com/api/?name=${liker.fullname || liker.username}&background=random`
                    }
                    alt={liker.username}
                    className="w-6 h-6 rounded-full border-2 border-white dark:border-slate-900 object-cover z-10"
                    style={{ zIndex: 10 - i }}
                  />
                ))}
              </div>
              <span className="text-xs sm:text-sm text-text-muted-light dark:text-text-muted-dark font-medium cursor-pointer hover:underline">
                Liked by{" "}
                <span className="text-text-light dark:text-text-dark font-semibold">
                  {likedByArr[0]?.fullname || likedByArr[0]?.username}
                </span>
                {likeCount > 1 &&
                  ` and ${likeCount - 1} ${likeCount - 1 === 1 ? "other" : "others"}`}
              </span>
            </div>
          )}

          {/* Footer Actions */}
          <div className="flex justify-between items-center mt-4 max-w-md text-text-muted-light dark:text-text-muted-dark shrink-0 pb-1 pr-4 sm:pr-8 border-t border-border-light/50 dark:border-border-dark/50 pt-3">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setIsCommentModalOpen(true);
              }}
              className={`flex items-center gap-2 group/action hover:text-blue-500 transition-colors ${localComments?.length > 0 ? "text-blue-500" : ""}`}
            >
              <div className="p-2 -m-2 rounded-full group-hover/action:bg-blue-500/10 transition-colors">
                <FiMessageCircle className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <span
                className={`text-xs sm:text-sm font-semibold opacity-80 group-hover/action:opacity-100 transition-opacity`}
              >
                {localComments?.length > 0 ? localComments.length : "Reply"}
              </span>
            </button>

            <button className="flex items-center gap-2 group/action hover:text-green-500 transition-colors">
              <div className="p-2 -m-2 rounded-full group-hover/action:bg-green-500/10 transition-colors">
                <FiRepeat className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
            </button>

            <button
              onClick={handleLikeToggle}
              disabled={isLiking}
              className={`flex items-center gap-2 group/action transition-colors ${hasLiked ? "text-rose-500" : "hover:text-rose-500 disabled:opacity-50"}`}
            >
              <div
                className={`p-2 -m-2 rounded-full transition-colors relative ${hasLiked ? "bg-rose-500/10" : "group-hover/action:bg-rose-500/10"}`}
              >
                <FiHeart
                  className={`w-4 h-4 sm:w-5 sm:h-5 transition-colors ${hasLiked ? "fill-rose-500 text-rose-500" : ""}`}
                />
              </div>
              <span
                className={`text-xs sm:text-sm font-semibold transition-colors ${hasLiked ? "text-rose-500" : "group-hover/action:text-rose-500"}`}
              >
                {likeCount > 0 && likeCount}
              </span>
            </button>

            <button className="flex items-center gap-2 group/action hover:text-primary transition-colors">
              <div className="p-2 -m-2 rounded-full group-hover/action:bg-primary/10 transition-colors">
                <FiBarChart2 className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
            </button>

            <button className="flex items-center gap-2 group/action hover:text-primary transition-colors">
              <div className="p-2 -m-2 rounded-full group-hover/action:bg-primary/10 transition-colors">
                <FiShare className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
            </button>
          </div>

          {/* Comments Section */}
          {localComments && localComments.length > 0 && (
            <div className="mt-4 border-t border-border-light/30 dark:border-border-dark/30 pt-4 flex flex-col gap-3 pointer-events-auto">
              {localComments.map((comment) => (
                <div key={comment._id} className="flex gap-2.5 group/comment">
                  <img
                    src={
                      comment.owner?.avatar ||
                      `https://ui-avatars.com/api/?name=${comment.owner?.username}&background=random`
                    }
                    alt={comment.owner?.username}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (comment.owner?._id)
                        navigate(`/profile/${comment.owner._id}`);
                    }}
                    className="w-8 h-8 rounded-full object-cover bg-gray-100 dark:bg-slate-800 shrink-0 shadow-sm cursor-pointer hover:opacity-80 transition-opacity z-20"
                  />
                  <div className="flex flex-col flex-1 min-w-0 bg-gray-50 dark:bg-slate-800/40 rounded-2xl rounded-tl-none p-3 px-4 border border-border-light/50 dark:border-border-dark/50">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-bold text-sm text-text-light dark:text-text-dark hover:underline cursor-pointer truncate">
                        {comment.owner?.username}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] text-text-muted-light dark:text-text-muted-dark whitespace-nowrap font-medium">
                          {formatTimeAgo(comment.createdAt)}
                        </span>
                        {user?._id === comment.owner?._id && (
                          <div className="flex items-center gap-0.5 opacity-0 group-hover/comment:opacity-100 transition-opacity">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setCommentToEdit(comment);
                              }}
                              className="text-text-muted-light dark:text-text-muted-dark hover:text-blue-500 p-1 rounded-full hover:bg-blue-500/10 transition-colors"
                            >
                              <svg
                                stroke="currentColor"
                                fill="none"
                                strokeWidth="2"
                                viewBox="0 0 24 24"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                className="w-3.5 h-3.5"
                                xmlns="http://www.w3.org/2000/svg"
                              >
                                <path d="M12 20h9"></path>
                                <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
                              </svg>
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setCommentToDelete(comment._id);
                              }}
                              className="text-text-muted-light dark:text-text-muted-dark hover:text-red-500 p-1 rounded-full hover:bg-red-500/10 transition-colors"
                            >
                              <FiTrash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                    <p className="mt-0.5 text-[14px] text-text-light dark:text-text-dark break-words leading-relaxed">
                      {comment.content}
                    </p>
                    <div className="flex items-center gap-4 mt-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleLikeComment(comment._id);
                        }}
                        className={`flex items-center gap-1.5 text-[12px] font-semibold transition-colors ${comment.isLiked ? "text-primary dark:text-primary-dark" : "text-text-muted-light dark:text-text-muted-dark hover:text-text-light dark:hover:text-text-dark"}`}
                      >
                        <FiThumbsUp
                          className={`w-3.5 h-3.5 ${comment.isLiked ? "fill-current" : ""}`}
                        />
                        {comment.likesCount > 0 ? comment.likesCount : "Like"}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Absolute Confirmation Intercept Overlay */}
      <ConfirmationModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={executeDelete}
        title="Delete Tweet?"
        message="This can't be undone and it will be removed from your profile, the timeline of any accounts that follow you, and from Youtweet search results."
        confirmText={isDeleting ? "Deleting..." : "Delete"}
        isDestructive={true}
      />

      {/* Absolute Delete Comment Intercept */}
      <ConfirmationModal
        isOpen={!!commentToDelete}
        onClose={() => setCommentToDelete(null)}
        onConfirm={() => executeDeleteComment(commentToDelete)}
        title="Delete Comment?"
        message="This will permanently delete your reply."
        confirmText={isDeletingComment ? "Deleting..." : "Delete"}
        isDestructive={true}
      />

      {/* Absolute Compose Reply Intercept */}
      <CreateCommentModal
        isOpen={isCommentModalOpen}
        onClose={() => setIsCommentModalOpen(false)}
        tweetId={tweet._id}
        onSuccess={() => {
          setIsCommentModalOpen(false);
          if (onCommentSuccess) onCommentSuccess();
        }}
      />

      {/* Absolute Edit Tweet Intercept */}
      <UpdateTweetModal
        isOpen={isEditTweetModalOpen}
        onClose={() => setIsEditTweetModalOpen(false)}
        tweetId={tweet._id}
        initialContent={tweet.content}
        onSuccess={() => {
          setIsEditTweetModalOpen(false);
          if (onUpdateSuccess) onUpdateSuccess();
        }}
      />

      {/* Absolute Edit Comment Intercept */}
      <UpdateCommentModal
        isOpen={!!commentToEdit}
        onClose={() => setCommentToEdit(null)}
        commentId={commentToEdit?._id}
        initialContent={commentToEdit?.content}
        onSuccess={() => {
          setCommentToEdit(null);
          if (onCommentSuccess) onCommentSuccess();
        }}
      />
    </div>
  );
};

export default TweetCard;
