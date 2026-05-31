import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import axios from "axios";
import { useToast } from "../context/ToastContext";
import {
  FiThumbsUp,
  FiMessageSquare,
  FiShare2,
  FiMoreHorizontal,
  FiTrash2,
} from "react-icons/fi";
import ConfirmationModal from "../components/ui/ConfirmationModal";
import UpdateCommentModal from "../components/tweet/UpdateCommentModal";

const formatViews = (views) => {
  if (views >= 1000000) return (views / 1000000).toFixed(1) + "M views";
  if (views >= 1000) return (views / 1000).toFixed(1) + "K views";
  return views + " views";
};

const formatTimeAgo = (dateString) => {
  const date = new Date(dateString);
  const seconds = Math.floor((new Date() - date) / 1000);

  let interval = Math.floor(seconds / 31536000);
  if (interval >= 1) return interval + "y ago";
  interval = Math.floor(seconds / 2592000);
  if (interval >= 1) return interval + "mo ago";
  interval = Math.floor(seconds / 86400);
  if (interval >= 1) return interval + "d ago";
  interval = Math.floor(seconds / 3600);
  if (interval >= 1) return interval + "h ago";
  interval = Math.floor(seconds / 60);
  if (interval >= 1) return interval + "min ago";
  return "just now";
};

const VideoDetails = () => {
  const { videoId } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const { activeVideo } = useSelector((state) => state.video);
  const { user, token: authReduxToken } = useSelector((state) => state.auth);
  const { addToast } = useToast();

  const [comments, setComments] = useState([]);
  const [loadingComments, setLoadingComments] = useState(true);
  const [newCommentContent, setNewCommentContent] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [likeCount, setLikeCount] = useState(
    Array.isArray(activeVideo?.likes) ? activeVideo.likes.length : 0,
  );
  const [isLiked, setIsLiked] = useState(
    user && Array.isArray(activeVideo?.likes)
      ? activeVideo.likes.some((like) => like.likedBy?._id === user._id)
      : false,
  );
  const [isLikingVideo, setIsLikingVideo] = useState(false);

  const [subscriberCount, setSubscriberCount] = useState(
    activeVideo?.subscribers?.length || 0,
  );
  const [isSubscribed, setIsSubscribed] = useState(
    user && activeVideo?.subscribers
      ? activeVideo.subscribers.some((sub) => sub._id === user._id)
      : false,
  );
  const [isSubscribing, setIsSubscribing] = useState(false);

  const [commentToEdit, setCommentToEdit] = useState(null);
  const [commentToDelete, setCommentToDelete] = useState(null);
  const [isDeletingComment, setIsDeletingComment] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    // Secure fallback: if activeVideo is missing from Redux (e.g., hard URL refresh direct to /video/x),
    // kick user back to active dashboard mapping instead of crashing UI mappings.
    if (!activeVideo) {
      navigate("/");
    }
  }, [activeVideo, navigate]);

  const fetchComments = async () => {
    try {
      const token = localStorage.getItem("youtweetToken") || authReduxToken;
      const res = await axios.get(
        `${import.meta.env.VITE_BACKEND_PROD_URL}/comments/${videoId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      if (res.data.success) {
        setComments(res.data.data?.docs || res.data.data || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingComments(false);
    }
  };

  useEffect(() => {
    if (videoId && activeVideo) {
      fetchComments();
    }
  }, [videoId, activeVideo]);

  const handlePostComment = async (e) => {
    e.preventDefault();
    if (!newCommentContent.trim()) return;

    setIsSubmitting(true);
    try {
      const token = localStorage.getItem("youtweetToken") || authReduxToken;
      const response = await axios.post(
        `${import.meta.env.VITE_BACKEND_PROD_URL}/comments/${videoId}`,
        { content: newCommentContent },
        { headers: { Authorization: `Bearer ${token}` } },
      );

      if (response.data.success) {
        setNewCommentContent("");
        addToast("Comment posted!", "success");
        fetchComments();
      }
    } catch (err) {
      console.error(err);
      addToast(
        err.response?.data?.message || "Failed to post comment",
        "error",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const executeDeleteComment = async (cId) => {
    setIsDeletingComment(true);
    try {
      const token = localStorage.getItem("youtweetToken") || authReduxToken;
      const res = await axios.delete(
        `${import.meta.env.VITE_BACKEND_PROD_URL}/comments/c/${cId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      if (res.data.success) {
        addToast("Comment deleted", "success");
        fetchComments();
      }
    } catch (err) {
      console.error(err);
      addToast("Failed to delete", "error");
    } finally {
      setIsDeletingComment(false);
      setCommentToDelete(null);
    }
  };

  const handleLikeComment = async (commentId) => {
    if (!user) {
      addToast("Please log in to like comments.", "error");
      return;
    }

    // Optimistically update nested array layout mapping
    setComments((prev) =>
      prev.map((c) => {
        if (c._id === commentId) {
          const currentlyLiked = !!c.isLiked;
          return {
            ...c,
            isLiked: !currentlyLiked,
            likes: currentlyLiked
              ? Math.max(0, (c.likes || 0) - 1)
              : (c.likes || 0) + 1,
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
    } catch (err) {
      console.error(err);
      fetchComments(); // Clean fallback on failure natively reversing payload mismatch
      addToast("Failed to toggle comment like.", "error");
    }
  };

  const handleLikeVideo = async () => {
    if (!user) {
      addToast("Please log in to like videos.", "error");
      return;
    }
    if (isLikingVideo) return;

    // Optimistic UI Update: Modify local state instantly avoiding global Store reloads
    // explicitly ensuring the <video> tag never re-renders or stutters playbacks
    setIsLikingVideo(true);
    const previousLiked = isLiked;
    setIsLiked(!previousLiked);
    setLikeCount((prev) => (previousLiked ? Math.max(0, prev - 1) : prev + 1));

    try {
      const token = localStorage.getItem("youtweetToken") || authReduxToken;
      await axios.post(
        `${import.meta.env.VITE_BACKEND_PROD_URL}/likes/toggle/v/${videoId}`,
        {},
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
    } catch (err) {
      console.error(err);
      // Revert Optimistic UI on failure
      setIsLiked(previousLiked);
      setLikeCount((prev) =>
        previousLiked ? prev + 1 : Math.max(0, prev - 1),
      );
      addToast("Failed to toggle like.", "error");
    } finally {
      setIsLikingVideo(false);
    }
  };

  const handleSubscribeToggle = async () => {
    if (!user) {
      addToast("Please log in to subscribe.", "error");
      return;
    }
    // Safeguard preventing subscribing to yourself
    if (user._id === activeVideo.owner._id) {
      addToast("You cannot subscribe to your own channel.", "error");
      return;
    }
    if (isSubscribing) return;

    // Optimistic UI mapping overriding the layout organically
    setIsSubscribing(true);
    const prevSubscribed = isSubscribed;
    setIsSubscribed(!prevSubscribed);
    setSubscriberCount((prev) =>
      prevSubscribed ? Math.max(0, prev - 1) : prev + 1,
    );

    try {
      const token = localStorage.getItem("youtweetToken") || authReduxToken;
      await axios.post(
        `${import.meta.env.VITE_BACKEND_PROD_URL}/subscriptions/channel/${activeVideo.owner._id}`,
        {},
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
    } catch (err) {
      console.error(err);
      setIsSubscribed(prevSubscribed); // Revert Optimistic state
      setSubscriberCount((prev) =>
        prevSubscribed ? prev + 1 : Math.max(0, prev - 1),
      );
      addToast("Failed to toggle subscription.", "error");
    } finally {
      setIsSubscribing(false);
    }
  };

  if (!activeVideo) return null;

  return (
    <div className="flex flex-col lg:flex-row gap-6 w-full pb-10">
      {/* Primary Column (Video + Info + Comments) */}
      <div className="flex-1 w-full min-w-0">
        {/* Video Player */}
        <div className="w-full aspect-video bg-black rounded-xl sm:rounded-2xl overflow-hidden shadow-lg border border-border-light dark:border-border-dark relative">
          <video
            src={activeVideo.videoFile}
            poster={activeVideo.thumbnail}
            controls
            autoPlay
            className="w-full h-full object-contain"
          ></video>
        </div>

        {/* Video Metadata */}
        <div className="mt-4 px-1">
          <h1 className="text-xl sm:text-2xl font-bold text-text-light dark:text-text-dark line-clamp-2">
            {activeVideo.title}
          </h1>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mt-3 pb-4 border-b border-border-light/50 dark:border-border-dark/50">
            {/* Owner Block */}
            <div className="flex items-center gap-3">
              <img
                src={
                  activeVideo.owner?.avatar ||
                  `https://ui-avatars.com/api/?name=${activeVideo.owner?.fullname}&background=random`
                }
                alt={activeVideo.owner?.fullname}
                onClick={(e) => {
                  e.stopPropagation();
                  if (activeVideo.owner?._id)
                    navigate(`/profile/${activeVideo.owner._id}`);
                }}
                className="w-10 h-10 sm:w-12 sm:h-12 rounded-full object-cover shrink-0 cursor-pointer shadow-sm hover:opacity-80 transition-opacity"
              />
              <div className="flex flex-col">
                <span className="font-bold text-base text-text-light dark:text-text-dark cursor-pointer hover:underline truncate">
                  {activeVideo.owner?.fullname}
                </span>
                <span className="text-xs sm:text-sm text-text-muted-light dark:text-text-muted-dark">
                  {subscriberCount}{" "}
                  {subscriberCount === 1 ? "subscriber" : "subscribers"}
                </span>
              </div>
              {user?._id !== activeVideo.owner?._id && (
                <button
                  onClick={handleSubscribeToggle}
                  disabled={isSubscribing}
                  className={`ml-3 font-bold px-4 py-1.5 rounded-full text-sm transition-colors disabled:opacity-50 ${
                    isSubscribed
                      ? "bg-gray-200 dark:bg-slate-800 text-text-light dark:text-text-dark hover:bg-gray-300 dark:hover:bg-slate-700"
                      : "bg-text-light dark:bg-white text-white dark:text-text-light hover:opacity-90"
                  }`}
                >
                  {isSubscribed ? "Subscribed" : "Subscribe"}
                </button>
              )}
            </div>

            {/* Actions Block */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 scrollbar-hide">
              <div className="flex items-center bg-gray-100 dark:bg-slate-800 rounded-full font-medium text-sm">
                <button
                  onClick={handleLikeVideo}
                  disabled={isLikingVideo}
                  className={`flex items-center gap-2 px-4 py-2 hover:bg-gray-200 dark:hover:bg-slate-700 rounded-l-full transition-colors border-r border-gray-300 dark:border-slate-600 ${isLiked ? "text-primary dark:text-primary-dark" : "text-text-light dark:text-text-dark"}`}
                >
                  <FiThumbsUp
                    className={`w-4 h-4 ${isLiked ? "fill-current" : ""}`}
                  />
                  {likeCount > 0 ? likeCount : "Like"}
                </button>
                <button className="flex items-center gap-2 px-3 py-2 text-text-light dark:text-text-dark hover:bg-gray-200 dark:hover:bg-slate-700 rounded-r-full transition-colors">
                  <svg
                    stroke="currentColor"
                    fill="none"
                    strokeWidth="2"
                    viewBox="0 0 24 24"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="w-4 h-4 transform rotate-180"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"></path>
                  </svg>
                </button>
              </div>
              <button className="flex items-center gap-2 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-text-light dark:text-text-dark font-medium text-sm px-4 py-2 rounded-full transition-colors">
                <FiShare2 className="w-4 h-4" /> Share
              </button>
              <button className="bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-text-light dark:text-text-dark p-2 rounded-full transition-colors shrink-0">
                <FiMoreHorizontal className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Description Box */}
          <div className="bg-gray-100 dark:bg-slate-800/60 rounded-xl p-3 sm:p-4 mt-4 cursor-pointer hover:bg-gray-200 dark:hover:bg-slate-700/60 transition-colors">
            <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-text-light dark:text-text-dark">
              <span>{formatViews(activeVideo.views)}</span>
              <span>•</span>
              <span>{formatTimeAgo(activeVideo.createdAt)}</span>
            </div>
            <p className="mt-2 text-sm text-text-light dark:text-text-dark break-words whitespace-pre-wrap leading-relaxed">
              {activeVideo.description || "No description provided."}
            </p>
          </div>
        </div>

        {/* Comments Section */}
        <div className="mt-6 px-1">
          <h3 className="font-bold text-lg sm:text-xl text-text-light dark:text-text-dark flex items-center gap-2">
            {comments.length} Comments
          </h3>

          {/* Comment Engine (Input) */}
          <div className="flex gap-3 sm:gap-4 mt-6">
            <img
              src={
                user?.avatar ||
                `https://ui-avatars.com/api/?name=${user?.fullname || "U"}&background=random`
              }
              alt="You"
              className="w-10 h-10 rounded-full object-cover shrink-0 shadow-sm"
            />
            <form
              onSubmit={handlePostComment}
              className="flex flex-col flex-1 min-w-0"
            >
              <input
                type="text"
                value={newCommentContent}
                onChange={(e) => setNewCommentContent(e.target.value)}
                placeholder="Add a comment..."
                className="w-full bg-transparent border-b border-border-light dark:border-border-dark pb-1 text-text-light dark:text-text-dark placeholder-text-muted-light dark:placeholder-text-muted-dark focus:border-primary dark:focus:border-primary outline-none transition-colors text-sm sm:text-base"
              />
              {newCommentContent.trim() && (
                <div className="flex justify-end gap-2 mt-3 animate-in fade-in slide-in-from-top-1">
                  <button
                    type="button"
                    onClick={() => setNewCommentContent("")}
                    className="px-4 py-2 text-sm font-medium hover:bg-gray-100 dark:hover:bg-slate-800 rounded-full transition-colors text-text-light dark:text-text-dark"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="bg-primary hover:bg-primary-dark text-white text-sm font-medium px-4 py-2 rounded-full transition-colors disabled:opacity-50"
                  >
                    {isSubmitting ? "Posting..." : "Comment"}
                  </button>
                </div>
              )}
            </form>
          </div>

          {/* Comment List */}
          <div className="mt-8 flex flex-col gap-6">
            {loadingComments ? (
              <div className="flex justify-center p-4">
                <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : (
              comments.map((comment) => (
                <div key={comment._id} className="flex gap-3 sm:gap-4 group">
                  <img
                    src={
                      comment.avatar ||
                      comment.owner?.avatar ||
                      `https://ui-avatars.com/api/?name=${comment.username || comment.owner?.username || "U"}&background=random`
                    }
                    alt={comment.username || comment.owner?.username}
                    onClick={(e) => {
                      e.stopPropagation();
                      const targetId = comment.owner?._id || comment.owner;
                      if (targetId) navigate(`/profile/${targetId}`);
                    }}
                    className="w-10 h-10 rounded-full object-cover shrink-0 shadow-sm bg-gray-100 dark:bg-slate-800 cursor-pointer hover:opacity-80 transition-opacity"
                  />
                  <div className="flex flex-col flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 sm:gap-2">
                        <span className="font-bold text-[13px] sm:text-[14px] text-text-light dark:text-text-dark hover:underline cursor-pointer truncate">
                          {comment.username}
                        </span>
                        <span className="text-[12px] text-text-muted-light dark:text-text-muted-dark font-medium whitespace-nowrap">
                          {formatTimeAgo(comment.createdAt)}
                        </span>
                      </div>

                      {/* Modification UI */}
                      {user?.username === comment.username && (
                        <div className="flex items-center gap-1 opacity-100 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => setCommentToEdit(comment)}
                            className="p-1.5 text-text-muted-light dark:text-text-muted-dark hover:text-blue-500 hover:bg-blue-500/10 rounded-full transition-colors"
                          >
                            <svg
                              stroke="currentColor"
                              fill="none"
                              strokeWidth="2"
                              viewBox="0 0 24 24"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              className="w-3.5 h-3.5"
                            >
                              <path d="M12 20h9"></path>
                              <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
                            </svg>
                          </button>
                          <button
                            onClick={() => setCommentToDelete(comment._id)}
                            className="p-1.5 text-text-muted-light dark:text-text-muted-dark hover:text-red-500 hover:bg-red-500/10 rounded-full transition-colors"
                          >
                            <FiTrash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                    <p className="mt-1 text-[14px] sm:text-[15px] text-text-light dark:text-text-dark break-words leading-relaxed">
                      {comment.content}
                    </p>
                    <div className="flex items-center gap-4 mt-2">
                      <button
                        onClick={() => handleLikeComment(comment._id)}
                        className={`flex items-center gap-1.5 text-xs font-semibold transition-colors ${comment.isLiked ? "text-primary dark:text-primary-dark" : "text-text-muted-light dark:text-text-muted-dark hover:text-text-light dark:hover:text-text-dark"}`}
                      >
                        <FiThumbsUp
                          className={`w-3.5 h-3.5 ${comment.isLiked ? "fill-current" : ""}`}
                        />
                        {comment.likes > 0 ? comment.likes : "Like"}
                      </button>
                      <button className="flex items-center gap-1.5 text-text-muted-light dark:text-text-muted-dark hover:text-text-light dark:hover:text-text-dark transition-colors text-xs font-semibold">
                        <svg
                          stroke="currentColor"
                          fill="none"
                          strokeWidth="2"
                          viewBox="0 0 24 24"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="w-3.5 h-3.5 transform rotate-180"
                        >
                          <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"></path>
                        </svg>
                      </button>
                      <button className="text-xs font-semibold text-text-light dark:text-text-dark hover:bg-gray-200 dark:hover:bg-slate-700 px-3 py-1.5 rounded-full transition-colors -ml-2">
                        Reply
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Suggested Sidebar (Mocked for structural parity) */}
      <div className="w-full lg:w-[380px] shrink-0">
        <h3 className="font-bold text-lg mb-4 text-text-light dark:text-text-dark">
          Up next
        </h3>
        <div className="flex flex-col gap-3">
          <div className="text-sm text-text-muted-light dark:text-text-muted-dark p-4 border border-border-light dark:border-border-dark rounded-xl bg-gray-50 dark:bg-slate-800/40 text-center hover:bg-gray-100 transition-colors">
            Recommendations feed will spawn here dynamically.
          </div>
        </div>
      </div>

      {/* Intercept Overlays */}
      <ConfirmationModal
        isOpen={!!commentToDelete}
        onClose={() => setCommentToDelete(null)}
        onConfirm={() => executeDeleteComment(commentToDelete)}
        title="Delete Comment"
        message="Delete your comment permanently?"
        confirmText={isDeletingComment ? "Deleting..." : "Delete"}
        isDestructive={true}
      />

      <UpdateCommentModal
        isOpen={!!commentToEdit}
        onClose={() => setCommentToEdit(null)}
        commentId={commentToEdit?._id}
        initialContent={commentToEdit?.content}
        onSuccess={() => {
          setCommentToEdit(null);
          fetchComments();
        }}
      />
    </div>
  );
};

export default VideoDetails;
