import React from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { setActiveVideo } from "../../store/videoSlice";
import { FiMoreVertical } from "react-icons/fi";

const formatDuration = (seconds) => {
  const min = Math.floor(seconds / 60);
  const sec = Math.floor(seconds % 60);
  return `${min}:${sec.toString().padStart(2, "0")}`;
};

const formatTimeAgo = (dateString) => {
  const date = new Date(dateString);
  const seconds = Math.floor((new Date() - date) / 1000);
  
  let interval = Math.floor(seconds / 31536000);
  if (interval >= 1) return interval + " years ago";
  interval = Math.floor(seconds / 2592000);
  if (interval >= 1) return interval + " months ago";
  interval = Math.floor(seconds / 86400);
  if (interval >= 1) return interval + " days ago";
  interval = Math.floor(seconds / 3600);
  if (interval >= 1) return interval + " hours ago";
  interval = Math.floor(seconds / 60);
  if (interval >= 1) return interval + " minutes ago";
  return Math.floor(seconds) + " seconds ago";
};

const VideoCard = ({ video }) => {
  const { thumbnail, title, duration, views, createdAt, owner } = video;
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleVideoClick = () => {
    dispatch(setActiveVideo(video));
    navigate(`/video/${video._id}`);
  };

  return (
    <div 
      onClick={handleVideoClick}
      className="flex flex-col gap-3 group cursor-pointer w-full"
    >
      {/* Thumbnail Container */}
      <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-gray-200 dark:bg-slate-800">
        <img
          src={thumbnail}
          alt={title}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        {/* Duration Badge */}
        <div className="absolute bottom-2 right-2 bg-black/80 text-white text-xs font-medium px-2 py-1 rounded-md">
          {formatDuration(duration)}
        </div>
      </div>

      {/* Info Container */}
      <div className="flex gap-3 items-start px-1">
        {/* Placeholder for Channel Avatar - If owner population isn't full, provide standard UI */}
        <div 
          className="flex-shrink-0 pt-1 cursor-pointer hover:scale-105 transition-transform relative z-10"
          onClick={(e) => {
            e.stopPropagation();
            if (owner?._id) navigate(`/profile/${owner._id}`);
          }}
        >
          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-primary/80 to-purple-500/80 p-[2px]">
            <img 
              src={owner?.avatar || `https://ui-avatars.com/api/?name=${owner?.fullname || owner?.username || 'U'}&background=random`} 
              alt="Channel Avatar" 
              className="w-full h-full rounded-full border-2 border-background-light dark:border-background-dark object-cover" 
            />
          </div>
        </div>

        {/* Text details */}
        <div className="flex flex-col flex-1 overflow-hidden">
          <h3 className="text-base font-semibold text-text-light dark:text-text-dark line-clamp-2 leading-tight group-hover:text-primary dark:group-hover:text-primary-light transition-colors">
            {title}
          </h3>
          <p className="text-sm text-text-muted-light dark:text-text-muted-dark mt-1 line-clamp-1">
            {owner?.fullname || owner?.username || "Unknown Channel"}
          </p>
          <div className="flex items-center text-xs text-text-muted-light dark:text-text-muted-dark mt-0.5">
            <span>{views} views</span>
            <span className="mx-1.5">•</span>
            <span>{formatTimeAgo(createdAt)}</span>
          </div>
        </div>

        {/* Options */}
        <button className="flex-shrink-0 text-gray-400 hover:text-text-light dark:hover:text-text-dark mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <FiMoreVertical className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};

export default VideoCard;
