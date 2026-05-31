import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import axios from "axios";
import { useToast } from "../context/ToastContext";
import { useSocket } from "../context/SocketContext";
import {
  FiArrowLeft,
  FiCalendar,
  FiMail,
  FiVideo,
  FiMessageCircle,
  FiUsers,
  FiMoreHorizontal,
} from "react-icons/fi";

const Profile = () => {
  const { uid } = useParams();
  const navigate = useNavigate();
  const { user, token: authReduxToken } = useSelector((state) => state.auth);
  const { addToast } = useToast();
  const { socket, onlineUsers } = useSocket();

  const [isLoading, setIsLoading] = useState(true);
  const [profileData, setProfileData] = useState(null);
  const [activeTab, setActiveTab] = useState("videos");

  const [isSubscribed, setIsSubscribed] = useState(false);
  const [localSubscribersCount, setLocalSubscribersCount] = useState(0);
  const [isSubscribing, setIsSubscribing] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      setIsLoading(true);
      try {
        const token = localStorage.getItem("youtweetToken") || authReduxToken;
        // Construct standard GET headers
        const config = token
          ? { headers: { Authorization: `Bearer ${token}` } }
          : {};

        const response = await axios.get(
          `${import.meta.env.VITE_BACKEND_PROD_URL}/users/get-userbyid/${uid}`,
          config,
        );

        if (response.data.success) {
          setProfileData(response.data.data);
          setIsSubscribed(response.data.data.isSubscribed || false);
          setLocalSubscribersCount(response.data.data.subscribersCount || 0);
        } else {
          throw new Error("Failed to load profile");
        }
      } catch (err) {
        console.error("Profile Fetch Error:", err);
        addToast("Failed to load user profile.", "error");
        navigate("/"); // Redirect safely if user not found
      } finally {
        setIsLoading(false);
      }
    };

    if (uid) {
      fetchProfile();
    }
  }, [uid]);

  const formatDate = (dateString) => {
    if (!dateString) return "Unknown";
    const date = new Date(dateString);
    return new Intl.DateTimeFormat("en-US", {
      month: "long",
      year: "numeric",
    }).format(date);
  };

  const handleSubscribeToggle = async () => {
    if (!user) {
      addToast("Please log in to subscribe.", "error");
      return;
    }
    if (user._id === profileData._id) {
      addToast("You cannot subscribe to your own channel.", "error");
      return;
    }
    if (isSubscribing) return;

    setIsSubscribing(true);
    const prevSubscribed = isSubscribed;
    setIsSubscribed(!prevSubscribed);
    setLocalSubscribersCount((prev) =>
      prevSubscribed ? Math.max(0, prev - 1) : prev + 1,
    );

    try {
      const token = localStorage.getItem("youtweetToken") || authReduxToken;
      await axios.post(
        `${import.meta.env.VITE_BACKEND_PROD_URL}/subscriptions/channel/${profileData._id}`,
        {},
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
    } catch (err) {
      console.error(err);
      setIsSubscribed(prevSubscribed);
      setLocalSubscribersCount((prev) =>
        prevSubscribed ? prev + 1 : Math.max(0, prev - 1),
      );
      addToast("Failed to toggle subscription.", "error");
    } finally {
      setIsSubscribing(false);
    }
  };

  if (isLoading) {
    return (
      <div className="w-full min-h-screen animate-pulse bg-background-light dark:bg-background-dark">
        <div className="w-full h-48 sm:h-64 bg-gray-300 dark:bg-slate-800 rounded-b-3xl"></div>
        <div className="max-w-5xl mx-auto px-4 sm:px-6 relative px-4">
          <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-full bg-gray-400 dark:bg-slate-700 border-4 border-background-light dark:border-background-dark -mt-16 sm:-mt-20"></div>
          <div className="mt-4 space-y-3">
            <div className="h-8 bg-gray-300 dark:bg-slate-800 rounded w-1/3"></div>
            <div className="h-5 bg-gray-300 dark:bg-slate-800 rounded w-1/4"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!profileData) return null;

  return (
    <div className="w-full flex-1 flex flex-col bg-background-light dark:bg-background-dark min-h-[80vh] overflow-hidden rounded-2xl border border-border-light dark:border-border-dark shadow-sm">
      {/* Dynamic Cover Image Banner */}
      <div className="relative w-full h-48 sm:h-72 group">
        <img
          src={
            profileData.coverImage ||
            `https://source.unsplash.com/random/1200x400/?abstract,gradient`
          }
          alt="Cover"
          className="w-full h-full object-cover"
          onError={(e) => {
            e.target.src =
              "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=2564&auto=format&fit=crop";
          }}
        />
        {/* Subtle dark overlay for premium feel */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-80"></div>

        {/* Navigation Back Button */}
        <button
          onClick={() => navigate(-1)}
          className="absolute top-4 left-4 sm:top-6 sm:left-6 p-2 rounded-full bg-black/30 hover:bg-black/50 text-white backdrop-blur-md transition-all shadow-sm group-hover:opacity-100"
        >
          <FiArrowLeft className="w-5 h-5 sm:w-6 sm:h-6" />
        </button>
      </div>

      {/* Main Profile Info Section */}
      <div className="max-w-5xl mx-auto px-4 sm:px-8 w-full relative pb-8">
        {/* Header Block with Avatar overlapping */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 sm:gap-6 -mt-16 sm:-mt-20 relative z-10 mb-6 sm:mb-8">
          <div className="flex items-end gap-5">
            <div className="relative">
              <img
                src={
                  profileData.avatar ||
                  `https://ui-avatars.com/api/?name=${profileData.fullname || profileData.username}&background=random`
                }
                alt={profileData.username}
                className="w-32 h-32 sm:w-40 sm:h-40 object-cover rounded-full border-4 sm:border-[6px] border-background-light dark:border-background-dark bg-gray-100 dark:bg-slate-800 shadow-xl transition-transform duration-300 hover:scale-[1.02]"
              />
              {onlineUsers?.includes(profileData._id) && (
                <div
                  className="absolute bottom-2 right-2 sm:bottom-3 sm:right-3 w-4 h-4 sm:w-5 sm:h-5 bg-green-500 rounded-full border-2 sm:border-[3px] border-background-light dark:border-background-dark shadow-sm"
                  title="Online"
                ></div>
              )}
            </div>

            <div className="mb-2 sm:mb-4">
              <h1 className="text-2xl sm:text-4xl font-extrabold text-text-light dark:text-text-dark tracking-tight">
                {profileData.fullname}
              </h1>
              <p className="text-sm sm:text-base font-medium text-text-muted-light dark:text-text-muted-dark flex items-center gap-1.5 mt-0.5">
                @{profileData.username}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:mb-4">
            {profileData?._id !== user?._id && (
              <>
                <button
                  onClick={handleSubscribeToggle}
                  disabled={isSubscribing}
                  className={`flex-1 sm:flex-none px-6 sm:px-8 py-2.5 sm:py-3 rounded-full font-bold shadow-lg transition-all hover:-translate-y-0.5 disabled:opacity-50 disabled:hover:translate-y-0 ${
                    isSubscribed
                      ? "bg-gray-200 dark:bg-slate-800 text-text-light dark:text-text-dark hover:bg-gray-300 dark:hover:bg-slate-700 shadow-none"
                      : "btn-primary shadow-primary/30 hover:shadow-primary/50"
                  }`}
                >
                  {isSubscribed ? "Subscribed" : "Subscribe"}
                </button>
                <button
                  onClick={() => navigate(`/messages/${profileData._id}`)}
                  className="flex items-center gap-2 px-5 sm:px-6 py-2.5 sm:py-3 rounded-full font-bold shadow-sm transition-all hover:-translate-y-0.5 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-text-light dark:text-text-dark border border-border-light dark:border-border-dark whitespace-nowrap"
                >
                  <FiMessageCircle className="w-4 h-4 sm:w-5 sm:h-5" /> Message
                </button>
              </>
            )}
            <button className="p-2.5 sm:p-3 rounded-full border border-border-light dark:border-border-dark text-text-light dark:text-text-dark hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors">
              <FiMoreHorizontal className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>
          </div>
        </div>

        {/* Bio Data Panel */}
        <div className="bg-gray-50/50 dark:bg-slate-800/30 rounded-2xl p-5 sm:p-6 border border-border-light/50 dark:border-border-dark/50 backdrop-blur-sm mb-8">
          <p className="text-text-light dark:text-text-dark leading-relaxed whitespace-pre-wrap font-medium">
            Hey there! Welcome to my official Youtweet profile. Watch my latest
            videos and check out my tweets below.
          </p>

          <div className="flex flex-wrap gap-x-6 gap-y-3 mt-5 text-sm sm:text-base text-text-muted-light dark:text-text-muted-dark font-medium">
            <div className="flex items-center gap-2">
              <FiUsers className="w-4 h-4 sm:w-5 sm:h-5 opacity-80" />
              <span>
                <strong className="text-text-light dark:text-text-dark">
                  {localSubscribersCount}
                </strong>{" "}
                Subscribers
              </span>
            </div>
            <div className="flex items-center gap-2">
              <FiVideo className="w-4 h-4 sm:w-5 sm:h-5 opacity-80" />
              <span>
                Subscribed to{" "}
                <strong className="text-text-light dark:text-text-dark">
                  {profileData.channelsSubscribedToCount || 0}
                </strong>{" "}
                channels
              </span>
            </div>
            <div className="flex items-center gap-2">
              <FiMail className="w-4 h-4 sm:w-5 sm:h-5 opacity-80" />
              <span>{profileData.email}</span>
            </div>
            {profileData.createdAt && (
              <div className="flex items-center gap-2">
                <FiCalendar className="w-4 h-4 sm:w-5 sm:h-5 opacity-80" />
                <span>Joined {formatDate(profileData.createdAt)}</span>
              </div>
            )}
          </div>
        </div>

        {/* Dynamic Content Tabs */}
        <div className="border-b border-border-light dark:border-border-dark mb-6">
          <div className="flex gap-8">
            <button
              onClick={() => setActiveTab("videos")}
              className={`pb-4 flex items-center gap-2 text-sm sm:text-base font-bold transition-all relative ${
                activeTab === "videos"
                  ? "text-primary dark:text-primary-light"
                  : "text-text-muted-light dark:text-text-muted-dark hover:text-text-light dark:hover:text-text-dark"
              }`}
            >
              <FiVideo className="w-5 h-5" /> Videos
              {activeTab === "videos" && (
                <div className="absolute bottom-0 left-0 right-0 h-1 bg-primary dark:bg-primary-light rounded-t-full shadow-[0_-2px_8px_rgba(59,130,246,0.6)]"></div>
              )}
            </button>
            <button
              onClick={() => setActiveTab("tweets")}
              className={`pb-4 flex items-center gap-2 text-sm sm:text-base font-bold transition-all relative ${
                activeTab === "tweets"
                  ? "text-primary dark:text-primary-light"
                  : "text-text-muted-light dark:text-text-muted-dark hover:text-text-light dark:hover:text-text-dark"
              }`}
            >
              <FiMessageCircle className="w-5 h-5" /> Tweets
              {activeTab === "tweets" && (
                <div className="absolute bottom-0 left-0 right-0 h-1 bg-primary dark:bg-primary-light rounded-t-full shadow-[0_-2px_8px_rgba(59,130,246,0.6)]"></div>
              )}
            </button>
          </div>
        </div>

        {/* Content Area Placeholders */}
        <div className="min-h-[40vh]">
          {activeTab === "videos" && (
            <div className="flex flex-col items-center justify-center p-12 text-center rounded-2xl bg-gray-50 dark:bg-slate-800/20 border border-dashed border-border-light dark:border-border-dark">
              <FiVideo className="w-12 h-12 text-gray-300 dark:text-slate-600 mb-4" />
              <h3 className="text-xl font-bold text-text-light dark:text-text-dark mb-2">
                No videos yet
              </h3>
              <p className="text-text-muted-light dark:text-text-muted-dark max-w-sm">
                This channel hasn't uploaded any videos yet. Check back later!
              </p>
            </div>
          )}

          {activeTab === "tweets" && (
            <div className="flex flex-col items-center justify-center p-12 text-center rounded-2xl bg-gray-50 dark:bg-slate-800/20 border border-dashed border-border-light dark:border-border-dark">
              <FiMessageCircle className="w-12 h-12 text-gray-300 dark:text-slate-600 mb-4" />
              <h3 className="text-xl font-bold text-text-light dark:text-text-dark mb-2">
                No tweets yet
              </h3>
              <p className="text-text-muted-light dark:text-text-muted-dark max-w-sm">
                {profileData.fullname} hasn't posted any tweets. Say hello to
                kick things off!
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Profile;
