import React, { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import axios from "axios";
import { useToast } from "../context/ToastContext";
import { FiPlus } from "react-icons/fi";
import VideoCard from "../components/video/VideoCard";
import TweetCard from "../components/tweet/TweetCard";
import CreateTweetModal from "../components/tweet/CreateTweetModal";

const Home = () => {
  const { token: authReduxToken } = useSelector((state) => state.auth);
  const location = useLocation();
  const [activeTab, setActiveTab] = useState("videos"); // "videos" or "tweets"
  const [videos, setVideos] = useState([]);
  const [tweets, setTweets] = useState([]);
  const [loadingVideos, setLoadingVideos] = useState(true);
  const [loadingTweets, setLoadingTweets] = useState(false);
  const [isTweetModalOpen, setIsTweetModalOpen] = useState(false);
  const { addToast } = useToast();

  useEffect(() => {
    if (activeTab === "videos") {
      fetchVideos();
    } else if (activeTab === "tweets") {
      fetchTweets();
    }
  }, [activeTab, location.key]);

  const fetchVideos = async () => {
    setLoadingVideos(true);
    try {
      const token = localStorage.getItem("youtweetToken") || authReduxToken;
      const response = await axios.get(
        `${import.meta.env.VITE_BACKEND_PROD_URL}/videos/get-all-videos-v2`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );
      if (response.data.success) {
        setVideos(response.data.data);
      } else {
        throw new Error("Failed to load videos");
      }
    } catch (err) {
      console.error(err);
      addToast("Failed to fetch videos. Please try again later.", "error");
    } finally {
      setLoadingVideos(false);
    }
  };

  const fetchTweets = async () => {
    setLoadingTweets(true);
    try {
      const token = localStorage.getItem("youtweetToken") || authReduxToken;
      const response = await axios.get(
        `${import.meta.env.VITE_BACKEND_PROD_URL}/tweets/get-all-tweets-v2`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );
      if (response.data.success) {
        setTweets(response.data.data);
      } else {
        throw new Error("Failed to load tweets");
      }
    } catch (err) {
      console.error(err);
      addToast("Failed to fetch tweets. Please try again later.", "error");
    } finally {
      setLoadingTweets(false);
    }
  };

  return (
    <div className="w-full animate-fade-in flex flex-col">
      {/* Tabs Layout */}
      <div className="sticky top-16 z-40 bg-background-light/95 dark:bg-background-dark/95 backdrop-blur-xl -mx-4 sm:-mx-6 lg:-mx-8 border-b border-border-light dark:border-border-dark mb-6">
        <div className="flex w-full">
          <button
            onClick={() => setActiveTab("videos")}
            className={`flex-1 flex justify-center py-4 text-sm sm:text-base font-semibold transition-all relative ${
              activeTab === "videos"
                ? "text-text-light dark:text-text-dark"
                : "text-text-muted-light dark:text-text-muted-dark hover:text-text-light dark:hover:text-text-dark hover:bg-gray-50 dark:hover:bg-slate-800/50"
            }`}
          >
            Videos
            {activeTab === "videos" && (
              <div className="absolute bottom-0 left-[20%] right-[20%] h-1 bg-primary dark:bg-primary-light rounded-t-full shadow-[0_-2px_10px_rgba(59,130,246,0.5)]"></div>
            )}
          </button>

          <button
            onClick={() => setActiveTab("tweets")}
            className={`flex-1 flex justify-center py-4 text-sm sm:text-base font-semibold transition-all relative ${
              activeTab === "tweets"
                ? "text-text-light dark:text-text-dark"
                : "text-text-muted-light dark:text-text-muted-dark hover:text-text-light dark:hover:text-text-dark hover:bg-gray-50 dark:hover:bg-slate-800/50"
            }`}
          >
            Tweets
            {activeTab === "tweets" && (
              <div className="absolute bottom-0 left-[20%] right-[20%] h-1 bg-primary dark:bg-primary-light rounded-t-full shadow-[0_-2px_10px_rgba(59,130,246,0.5)]"></div>
            )}
          </button>
        </div>
      </div>

      {/* Conditional Rendering corresponding to Tab Config */}
      {activeTab === "videos" && (
        <div className="pb-10">
          {loadingVideos ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="animate-pulse flex flex-col gap-3">
                  <div className="w-full aspect-video bg-gray-200 dark:bg-slate-800 rounded-2xl"></div>
                  <div className="flex gap-3">
                    <div className="w-10 h-10 rounded-full bg-gray-200 dark:bg-slate-800"></div>
                    <div className="flex-1 space-y-2 py-1">
                      <div className="h-4 bg-gray-200 dark:bg-slate-800 rounded w-3/4"></div>
                      <div className="h-3 bg-gray-200 dark:bg-slate-800 rounded w-1/2"></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : videos.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-10">
              {videos.map((video) => (
                <VideoCard key={video._id} video={video} />
              ))}
            </div>
          ) : (
            <div className="flex items-center justify-center min-h-[50vh]">
              <div className="text-center text-text-muted-light dark:text-text-muted-dark">
                <p className="text-xl font-semibold mb-2">No videos found</p>
                <p className="text-sm">
                  Try refreshing the page or check back later.
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === "tweets" && (
        <div className="pb-10 max-w-3xl mx-auto w-full">
          {loadingTweets ? (
            <div className="flex flex-col border-x border-border-light dark:border-border-dark min-h-[50vh]">
              {[...Array(5)].map((_, i) => (
                <div
                  key={i}
                  className="flex gap-4 p-5 border-b border-border-light dark:border-border-dark animate-pulse"
                >
                  <div className="w-12 h-12 rounded-full bg-gray-200 dark:bg-slate-800 shrink-0"></div>
                  <div className="flex-1 space-y-3 py-1">
                    <div className="h-4 bg-gray-200 dark:bg-slate-800 rounded w-1/3"></div>
                    <div className="space-y-2">
                      <div className="h-4 bg-gray-200 dark:bg-slate-800 rounded w-full"></div>
                      <div className="h-4 bg-gray-200 dark:bg-slate-800 rounded w-5/6"></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : tweets.length > 0 ? (
            <div className="flex flex-col border-x border-t border-border-light dark:border-border-dark bg-background-light dark:bg-background-dark min-h-[50vh] shadow-sm">
              {tweets.map((tweet) => (
                <TweetCard
                  key={tweet._id}
                  tweet={tweet}
                  onDeleteSuccess={() => fetchTweets()}
                  onUpdateSuccess={() => fetchTweets()}
                  onLikeToggle={() => fetchTweets()}
                  onCommentSuccess={() => fetchTweets()}
                />
              ))}
            </div>
          ) : (
            <div className="flex items-center justify-center min-h-[50vh] border-x border-border-light dark:border-border-dark">
              <div className="text-center p-10 max-w-md">
                <h2 className="text-xl font-bold mb-2 text-text-light dark:text-text-dark">
                  No Tweets Yet
                </h2>
                <p className="text-text-muted-light dark:text-text-muted-dark">
                  It's pretty quiet around here. Check back later for new
                  content!
                </p>
              </div>
            </div>
          )}

          {/* Floating Action Button for Tweets */}
          <button
            onClick={() => setIsTweetModalOpen(true)}
            className="fixed bottom-6 right-6 sm:bottom-10 sm:right-10 w-14 h-14 bg-primary hover:bg-primary-dark text-white rounded-full shadow-[0_4px_14px_0_rgba(59,130,246,0.39)] hover:shadow-[0_6px_20px_rgba(59,130,246,0.23)] hover:scale-105 transition-all duration-300 flex items-center justify-center z-50 group"
          >
            <FiPlus className="w-6 h-6 group-hover:rotate-90 transition-transform duration-300" />
          </button>
        </div>
      )}

      {/* Tweet Creation Modal */}
      <CreateTweetModal
        isOpen={isTweetModalOpen}
        onClose={() => setIsTweetModalOpen(false)}
        onSuccess={() => {
          setIsTweetModalOpen(false);
          fetchTweets();
        }}
      />
    </div>
  );
};

export default Home;
